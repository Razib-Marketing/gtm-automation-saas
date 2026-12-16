import { verifyClerkAuth, ClerkAuthContext, isUnlimitedAdminEmail } from '../_security';
import {
  ensureProjectsSchema,
  resolveProjectAccess,
  resolveOrganizationAccess,
  canEditProject,
  AccessRole
} from '../ga4/_shared';

export type EffectiveTier = 'free' | 'pro' | 'custom';

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'HttpError';
  }
}

export function getErrorStatus(err: unknown, fallback = 500): number {
  if (err instanceof HttpError) return err.status;
  const msg = String((err as any)?.message || '');
  if (msg.includes('Missing Clerk Authorization') || msg.includes('Invalid or expired Clerk')) return 401;
  return fallback;
}

export function normalizeEffectiveTier(raw?: string | null): EffectiveTier {
  const t = (raw || '').toLowerCase().trim();
  if (t === 'custom') return 'custom';
  if (t === 'pro') return 'pro';
  return 'free';
}

export function higherTier(a: EffectiveTier, b: EffectiveTier): EffectiveTier {
  const rank = (t: EffectiveTier) => (t === 'custom' ? 3 : t === 'pro' ? 2 : 1);
  return rank(a) >= rank(b) ? a : b;
}

export async function getUserEffectiveTier(
  db: any,
  userId: string | null | undefined,
  jwtEmail?: string | null
): Promise<EffectiveTier> {
  if (isUnlimitedAdminEmail(jwtEmail)) return 'custom';
  if (!db || !userId) return 'free';
  try {
    const row: any = await db
      .prepare('SELECT email, subscription_tier FROM users WHERE id = ? LIMIT 1')
      .bind(userId)
      .first();
    if (isUnlimitedAdminEmail(row?.email)) return 'custom';
    return normalizeEffectiveTier(row?.subscription_tier);
  } catch (_) {
    return 'free';
  }
}

export async function findValidRefreshToken(
  db: any,
  candidateUserIds: Array<string | null | undefined>
): Promise<{ userId: string; refreshToken: string } | null> {
  if (!db) return null;
  const seen = new Set<string>();
  const orderedIds: string[] = [];
  for (const id of candidateUserIds) {
    const trimmed = typeof id === 'string' ? id.trim() : '';
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      orderedIds.push(trimmed);
    }
  }

  for (const uid of orderedIds) {
    try {
      const row: any = await db
        .prepare(
          `SELECT encrypted_refresh_token
           FROM gtm_connections
           WHERE user_id = ?
           ORDER BY created_at DESC LIMIT 1`
        )
        .bind(uid)
        .first();
      if (
        row?.encrypted_refresh_token &&
        row.encrypted_refresh_token !== 'no_refresh_token_provided'
      ) {
        return { userId: uid, refreshToken: row.encrypted_refresh_token };
      }
    } catch (_) {}
  }

  return null;
}

export async function exchangeRefreshTokenForAccessToken(env: any, refreshToken: string): Promise<string> {
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });

  const tokenData: any = await tokenResponse.json().catch(() => ({}));
  if (!tokenResponse.ok || !tokenData?.access_token) {
    const detail = tokenData?.error_description || tokenData?.error || JSON.stringify(tokenData);
    throw new HttpError(
      401,
      `Failed to refresh Google token (${detail}). Please re-authenticate your Google account on the Dashboard.`
    );
  }

  return tokenData.access_token;
}

export async function requireClerkAuth(request: Request, env?: any): Promise<ClerkAuthContext> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new HttpError(401, 'Missing Clerk Authorization header. Please sign in or refresh your session.');
  }

  const verified = await verifyClerkAuth(request, env);
  if (!verified || !verified.userId) {
    throw new HttpError(401, 'Invalid or expired Clerk authentication token. Please sign in again.');
  }
  return verified;
}

export async function extractClerkUserId(request: Request, env?: any): Promise<string> {
  const auth = await requireClerkAuth(request, env);
  return auth.userId;
}

export interface GoogleTokenContext {
  auth: ClerkAuthContext;
  access: { project: any; role: AccessRole; source: 'owner' | 'organization' | 'shared' } | null;
  accessToken: string;
  tokenOwnerUserId: string;
  ownerTier: EffectiveTier;
  role: AccessRole;
  project: any | null;
}

/**
 * Resolves a Google OAuth access token using OWNER-FIRST priority so invited
 * organization/project teammates inherit the owner's GTM/GA4 credentials via D1
 * without needing personal access to client Google accounts.
 */
export async function resolveGoogleTokenContext(
  env: any,
  request: Request,
  options?: { projectId?: string | null; organizationId?: string | null; requireEdit?: boolean }
): Promise<GoogleTokenContext> {
  const auth = await requireClerkAuth(request, env);
  const projectId = typeof options?.projectId === 'string' ? options.projectId.trim() : '';
  const organizationId = typeof options?.organizationId === 'string' ? options.organizationId.trim() : '';

  if (projectId) {
    if (!env?.DB) {
      throw new HttpError(503, 'Database binding is not configured.');
    }
    await ensureProjectsSchema(env.DB);
    const access = await resolveProjectAccess(env.DB, auth, projectId);
    if (!access) {
      throw new HttpError(404, 'Project not found or access denied');
    }
    if (options?.requireEdit && !canEditProject(access.role)) {
      throw new HttpError(403, 'Viewers have read-only access to this project.');
    }

    let orgOwnerId: string | null = null;
    if (access.project.organization_id) {
      try {
        const orgRow: any = await env.DB.prepare(
          'SELECT owner_user_id FROM organizations WHERE id = ? LIMIT 1'
        )
          .bind(access.project.organization_id)
          .first();
        orgOwnerId = orgRow?.owner_user_id || null;
      } catch (_) {}
    }

    // OWNER-FIRST candidate resolution
    const candidates = [
      access.project.google_owner_user_id,
      access.project.user_id,
      orgOwnerId,
      auth.userId
    ];

    const projectOwnerTier = await getUserEffectiveTier(
      env.DB,
      access.project.user_id,
      access.project.user_id === auth.userId ? auth.email : null
    );
    const orgOwnerTier = orgOwnerId
      ? await getUserEffectiveTier(
          env.DB,
          orgOwnerId,
          orgOwnerId === auth.userId ? auth.email : null
        )
      : 'free';
    const ownerTier = higherTier(projectOwnerTier, orgOwnerTier);

    const found = await findValidRefreshToken(env.DB, candidates);
    if (!found) {
      throw new HttpError(
        400,
        'Project owner Google account is not connected. Ask the project owner to connect Google OAuth.'
      );
    }

    const accessToken = await exchangeRefreshTokenForAccessToken(env, found.refreshToken);
    return {
      auth,
      access,
      accessToken,
      tokenOwnerUserId: found.userId,
      ownerTier,
      role: access.role,
      project: access.project
    };
  }

  if (organizationId) {
    if (!env?.DB) {
      throw new HttpError(503, 'Database binding is not configured.');
    }
    await ensureProjectsSchema(env.DB);
    const orgAccess = await resolveOrganizationAccess(env.DB, auth, organizationId);
    if (!orgAccess) {
      throw new HttpError(403, 'Organization access denied');
    }
    if (options?.requireEdit && !canEditProject(orgAccess.role)) {
      throw new HttpError(403, 'Viewers cannot modify organization resources.');
    }

    const orgOwnerId = orgAccess.organization.owner_user_id;
    const candidates = [orgOwnerId, auth.userId];
    const ownerTier = await getUserEffectiveTier(
      env.DB,
      orgOwnerId,
      orgOwnerId === auth.userId ? auth.email : null
    );

    const found = await findValidRefreshToken(env.DB, candidates);
    if (!found) {
      throw new HttpError(
        400,
        'Organization owner Google account is not connected. Ask the organization owner to connect Google OAuth.'
      );
    }

    const accessToken = await exchangeRefreshTokenForAccessToken(env, found.refreshToken);
    return {
      auth,
      access: null,
      accessToken,
      tokenOwnerUserId: found.userId,
      ownerTier,
      role: orgAccess.role,
      project: null
    };
  }

  // Unscoped personal request
  const found = await findValidRefreshToken(env.DB, [auth.userId]);
  if (!found) {
    throw new HttpError(
      400,
      'Google account not connected or missing refresh token. Please re-authenticate Google on the Dashboard.'
    );
  }
  const ownerTier = await getUserEffectiveTier(env.DB, auth.userId, auth.email);
  const accessToken = await exchangeRefreshTokenForAccessToken(env, found.refreshToken);
  return {
    auth,
    access: null,
    accessToken,
    tokenOwnerUserId: found.userId,
    ownerTier,
    role: 'owner',
    project: null
  };
}

export async function getGoogleAccessToken(
  env: any,
  request: Request,
  preferredOwnerUserId?: string | null
) {
  const clerkUserId = await extractClerkUserId(request, env);
  const candidates = preferredOwnerUserId
    ? [preferredOwnerUserId, clerkUserId]
    : [clerkUserId];

  const found = await findValidRefreshToken(env.DB, candidates);
  if (!found) {
    throw new HttpError(
      400,
      'Google account not connected or missing refresh token. Please re-authenticate Google on the Dashboard.'
    );
  }

  return exchangeRefreshTokenForAccessToken(env, found.refreshToken);
}
