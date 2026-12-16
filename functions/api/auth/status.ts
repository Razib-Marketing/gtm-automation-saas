import { verifyClerkAuth } from '../_security';
import {
  ensureProjectsSchema,
  resolveProjectAccess,
  resolveOrganizationAccess
} from '../ga4/_shared';
import {
  findValidRefreshToken,
  getUserEffectiveTier,
  higherTier,
  EffectiveTier
} from '../gtm/_utils';

export async function onRequest(context: any) {
  const { request, env } = context;

  const auth = await verifyClerkAuth(request, env);
  if (!auth || !auth.userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const url = new URL(request.url);
    const projectId = (url.searchParams.get('projectId') || '').trim();
    const organizationId = (url.searchParams.get('organizationId') || '').trim();

    const personalFound = await findValidRefreshToken(env.DB, [auth.userId]);
    const hasPersonalAuth = Boolean(personalFound);

    let hasProjectAuth = false;
    let hasOrgAuth = false;
    let accessRole: string | null = null;
    let ownerTier: EffectiveTier = await getUserEffectiveTier(env.DB, auth.userId, auth.email);

    if (projectId && env.DB) {
      await ensureProjectsSchema(env.DB);
      const access = await resolveProjectAccess(env.DB, auth, projectId);
      if (access) {
        accessRole = access.role;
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
        const sharedFound = await findValidRefreshToken(env.DB, [
          access.project.google_owner_user_id,
          access.project.user_id,
          orgOwnerId
        ]);
        hasProjectAuth = Boolean(sharedFound);

        const pTier = await getUserEffectiveTier(
          env.DB,
          access.project.user_id,
          access.project.user_id === auth.userId ? auth.email : null
        );
        const oTier = orgOwnerId
          ? await getUserEffectiveTier(
              env.DB,
              orgOwnerId,
              orgOwnerId === auth.userId ? auth.email : null
            )
          : 'free';
        ownerTier = higherTier(pTier, oTier);
      }
    } else if (organizationId && env.DB) {
      await ensureProjectsSchema(env.DB);
      const orgAccess = await resolveOrganizationAccess(env.DB, auth, organizationId);
      if (orgAccess) {
        accessRole = orgAccess.role;
        const orgOwnerId = orgAccess.organization.owner_user_id;
        const orgFound = await findValidRefreshToken(env.DB, [orgOwnerId]);
        hasOrgAuth = Boolean(orgFound);
        ownerTier = await getUserEffectiveTier(
          env.DB,
          orgOwnerId,
          orgOwnerId === auth.userId ? auth.email : null
        );
      }
    }

    const hasAuth = hasPersonalAuth || hasProjectAuth || hasOrgAuth;
    const usingSharedConnection = Boolean((hasProjectAuth || hasOrgAuth) && !hasPersonalAuth);

    return new Response(
      JSON.stringify({
        hasAuth,
        hasPersonalAuth,
        hasProjectAuth,
        hasOrgAuth,
        usingSharedConnection,
        accessRole,
        ownerTier
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  } catch (error: any) {
    console.error('GET /api/auth/status error:', error);
    return new Response(JSON.stringify({ error: 'Failed to check Google connection status' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
