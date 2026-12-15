import {
  ensureUsersSchema,
  ensureProjectsSchema,
  verifyClerkAuth,
  resolveUserEmail,
  claimPendingAccess,
  resolveOrganizationAccess,
  canManageProject,
  canEditProject,
  normalizeAccessRole,
  roleRank,
  AccessRole
} from './ga4/_shared';
import { escapeHtml, isValidEmail } from './_security';
import { sendBrevoEmail } from './_email';

async function sendOrgMemberInviteEmail(
  env: any,
  recipientEmail: string,
  inviterEmail: string,
  orgName: string,
  orgId: string,
  role: string
) {
  if (!env?.BREVO_API_KEY) return;
  try {
    const safeOrg = escapeHtml(orgName);
    const safeInviter = escapeHtml(inviterEmail || 'An administrator');
    const safeRecipient = escapeHtml(recipientEmail);
    const safeRole = escapeHtml(role.toUpperCase());

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#0F172A; color:#F8FAFC; padding:28px; border-radius:12px; max-width:560px; margin:0 auto;">
        <h2 style="margin:0 0 8px; color:#00F0FF;">GTMObserver Organization Access Granted</h2>
        <p style="margin:0 0 16px; color:#CBD5E1; line-height:1.5;">
          <strong>${safeInviter}</strong> added you to <strong>${safeOrg}</strong> with <strong>${safeRole}</strong> access across all organization websites.
        </p>
        <a href="https://app.gtmobserver.com/organizations/${encodeURIComponent(orgId)}" style="display:inline-block; background:#00F0FF; color:#020617; font-weight:700; padding:11px 20px; border-radius:8px; text-decoration:none;">
          Open ${safeOrg} Dashboard &rarr;
        </a>
        <p style="margin:20px 0 0; font-size:12px; color:#64748B;">
          Sign in with <strong>${safeRecipient}</strong> on app.gtmobserver.com to access your organization workspace.
        </p>
      </div>
    `;

    await sendBrevoEmail(env, {
      fromEmail: 'alerts@gtmobserver.com',
      fromName: 'GTMObserver',
      to: [recipientEmail],
      subject: `Organization Access Granted: ${orgName} on GTMObserver`,
      html
    });
  } catch (_) {}
}

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export async function onRequest(context: any) {
  const { env, request } = context;
  const auth = await verifyClerkAuth(request, env);
  if (!auth) {
    return json({ error: 'Unauthorized' }, 401);
  }

  try {
    await ensureUsersSchema(env.DB);
    await ensureProjectsSchema(env.DB);

    const userEmail = auth.email || (await resolveUserEmail(env.DB, auth.userId));
    auth.email = userEmail || auth.email;
    await claimPendingAccess(env.DB, auth.userId, userEmail);

    const url = new URL(request.url);

    if (request.method === 'GET') {
      const clerkOrgNameParam = (url.searchParams.get('clerkOrgName') || '').trim();

      const ensureClerkOrgMirror = async (
        clerkOrgId: string,
        clerkOrgName: string,
        clerkRoleStr: string | null | undefined,
        ownerFallbackId: string
      ) => {
        if (!clerkOrgId) return;
        const existingMirror: any = await env.DB.prepare(
          'SELECT id, name, owner_user_id FROM organizations WHERE clerk_org_id = ? LIMIT 1'
        )
          .bind(clerkOrgId)
          .first();

        const isAdminRole = String(clerkRoleStr || '').toLowerCase().includes('admin');
        if (!existingMirror) {
          const newOrgId = 'org_clk_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
          const resolvedName = clerkOrgName || 'Organization';
          await env.DB.prepare(
            `INSERT INTO organizations (id, clerk_org_id, name, slug, description, owner_user_id)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
            .bind(
              newOrgId,
              clerkOrgId,
              resolvedName,
              slugify(resolvedName) || newOrgId,
              'Synced from Clerk Organization',
              ownerFallbackId
            )
            .run();

          if (userEmail) {
            const memId = 'om_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
            const role: AccessRole = isAdminRole ? 'owner' : 'editor';
            await env.DB.prepare(
              `INSERT OR IGNORE INTO organization_members (id, organization_id, user_id, email, role, invited_by, status)
               VALUES (?, ?, ?, ?, ?, ?, 'active')`
            )
              .bind(memId, newOrgId, auth.userId, userEmail, role, auth.userId)
              .run();
          }
        } else {
          if (clerkOrgName && existingMirror.name !== clerkOrgName) {
            await env.DB.prepare('UPDATE organizations SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
              .bind(clerkOrgName, existingMirror.id)
              .run();
          }

          if (userEmail) {
            const existingMem: any = await env.DB.prepare(
              `SELECT id, role FROM organization_members
               WHERE organization_id = ? AND (user_id = ? OR LOWER(email) = LOWER(?))
               LIMIT 1`
            )
              .bind(existingMirror.id, auth.userId, userEmail)
              .first();

            const mappedRole: AccessRole =
              existingMirror.owner_user_id === auth.userId ? 'owner' : isAdminRole ? 'admin' : 'editor';

            if (!existingMem) {
              const memId = 'om_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
              await env.DB.prepare(
                `INSERT OR IGNORE INTO organization_members (id, organization_id, user_id, email, role, invited_by, status)
                 VALUES (?, ?, ?, ?, ?, ?, 'active')`
              )
                .bind(memId, existingMirror.id, auth.userId, userEmail, mappedRole, auth.userId)
                .run();
            } else {
              await env.DB.prepare(
                `UPDATE organization_members
                 SET user_id = ?, status = 'active'
                 WHERE id = ? AND (user_id IS NULL OR user_id != ? OR status != 'active')`
              )
                .bind(auth.userId, existingMem.id, auth.userId)
                .run();
            }
          }
        }
      };

      // Auto-sync ALL Clerk Organization memberships for this user so invited/accepted orgs always appear
      if (env?.CLERK_SECRET_KEY) {
        try {
          const memListRes = await fetch(
            `https://api.clerk.com/v1/users/${encodeURIComponent(auth.userId)}/organization_memberships?limit=100`,
            {
              headers: {
                Authorization: `Bearer ${env.CLERK_SECRET_KEY}`,
                Accept: 'application/json'
              },
              signal: AbortSignal.timeout(4000)
            }
          );
          if (memListRes.ok) {
            const memListJson: any = await memListRes.json().catch(() => ({}));
            const memItems: any[] = Array.isArray(memListJson?.data)
              ? memListJson.data
              : Array.isArray(memListJson)
              ? memListJson
              : [];
            for (const m of memItems) {
              const cOrgId = String(m?.organization?.id || '').trim();
              if (!cOrgId) continue;
              const cOrgName = String(m?.organization?.name || '').trim() || 'Organization';
              const cRole = String(m?.role || '');
              const ownerFallback = cRole.toLowerCase().includes('admin') ? auth.userId : 'clerk_external';
              await ensureClerkOrgMirror(cOrgId, cOrgName, cRole, ownerFallback);
            }
          }
        } catch (_) {}
      }

      // Also ensure active session auth.orgId is mirrored
      if (auth.orgId) {
        await ensureClerkOrgMirror(auth.orgId, clerkOrgNameParam || 'Clerk Organization', auth.orgRole, auth.userId);
      }

      const [ownedOrgs, memberOrgs, clerkOrgs] = await Promise.all([
        env.DB.prepare('SELECT * FROM organizations WHERE owner_user_id = ? ORDER BY created_at DESC')
          .bind(auth.userId)
          .all(),
        env.DB.prepare(
          `SELECT o.*, om.role AS member_role
           FROM organizations o
           INNER JOIN organization_members om ON om.organization_id = o.id
           WHERE om.user_id = ? OR (? != '' AND LOWER(om.email) = LOWER(?))
           ORDER BY o.created_at DESC`
        )
          .bind(auth.userId, userEmail, userEmail)
          .all(),
        auth.orgId
          ? env.DB.prepare('SELECT * FROM organizations WHERE clerk_org_id = ?')
              .bind(auth.orgId)
              .all()
          : Promise.resolve({ results: [] })
      ]);

      const orgMap = new Map<string, { org: any; role: AccessRole }>();

      for (const o of ownedOrgs.results || []) {
        orgMap.set(o.id, { org: o, role: 'owner' });
      }
      for (const o of memberOrgs.results || []) {
        const r = normalizeAccessRole(o.member_role);
        const existing = orgMap.get(o.id);
        if (!existing || roleRank(r) > roleRank(existing.role)) {
          orgMap.set(o.id, { org: o, role: r });
        }
      }
      for (const o of clerkOrgs.results || []) {
        const r: AccessRole = auth.orgRole?.toLowerCase().includes('admin') ? 'admin' : 'editor';
        const existing = orgMap.get(o.id);
        if (!existing || roleRank(r) > roleRank(existing.role)) {
          orgMap.set(o.id, { org: o, role: r });
        }
      }

      const orgEntries = Array.from(orgMap.values());
      const orgIds = orgEntries.map(({ org }) => org.id);
      const countByOrg = new Map<string, { active: number; trashed: number }>();
      const membersByOrg = new Map<string, any[]>();

      if (orgIds.length > 0) {
        const placeholders = orgIds.map(() => '?').join(', ');
        const [projCountRes, memAllRes]: any[] = await Promise.all([
          env.DB.prepare(
            `SELECT organization_id,
                    SUM(CASE WHEN status IS NULL OR status = 'active' THEN 1 ELSE 0 END) AS active_cnt,
                    SUM(CASE WHEN status = 'trashed' THEN 1 ELSE 0 END) AS trashed_cnt
             FROM projects
             WHERE organization_id IN (${placeholders})
             GROUP BY organization_id`
          )
            .bind(...orgIds)
            .all()
            .catch(() => ({ results: [] })),
          env.DB.prepare(
            `SELECT id, organization_id, user_id, email, role, status, created_at
             FROM organization_members
             WHERE organization_id IN (${placeholders})
             ORDER BY created_at ASC`
          )
            .bind(...orgIds)
            .all()
            .catch(() => ({ results: [] }))
        ]);

        for (const r of projCountRes?.results || []) {
          countByOrg.set(r.organization_id, {
            active: Number(r.active_cnt || 0),
            trashed: Number(r.trashed_cnt || 0)
          });
        }
        for (const m of memAllRes?.results || []) {
          const list = membersByOrg.get(m.organization_id) || [];
          list.push(m);
          membersByOrg.set(m.organization_id, list);
        }
      }

      const organizations = orgEntries.map(({ org, role }) => {
        const counts = countByOrg.get(org.id) || { active: 0, trashed: 0 };
        const members = membersByOrg.get(org.id) || [];
        return {
          ...org,
          role,
          projectCount: counts.active,
          trashedCount: counts.trashed,
          memberCount: members.length,
          members
        };
      });

      return json({ organizations }, 200);
    }

    if (request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (!name) {
        return json({ error: 'Organization name is required.' }, 400);
      }

      const description = typeof body.description === 'string' ? body.description.trim() : '';
      const clerkOrgId = typeof body.clerkOrgId === 'string' && body.clerkOrgId.trim() ? body.clerkOrgId.trim() : null;
      if (!clerkOrgId) {
        return json({ error: 'Organizations must be created through the organization switcher.' }, 400);
      }
      const orgId = 'org_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);

      await env.DB.prepare(
        `INSERT INTO organizations (id, clerk_org_id, name, slug, description, owner_user_id)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
        .bind(orgId, clerkOrgId, name, slugify(name) || orgId, description || null, auth.userId)
        .run();

      if (userEmail) {
        const memId = 'om_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        await env.DB.prepare(
          `INSERT OR IGNORE INTO organization_members (id, organization_id, user_id, email, role, invited_by, status)
           VALUES (?, ?, ?, ?, 'owner', ?, 'active')`
        )
          .bind(memId, orgId, auth.userId, userEmail, auth.userId)
          .run();
      }

      const created = await env.DB.prepare('SELECT * FROM organizations WHERE id = ?').bind(orgId).first();
      return json(
        {
          success: true,
          organization: {
            ...created,
            role: 'owner',
            projectCount: 0,
            trashedCount: 0,
            memberCount: userEmail ? 1 : 0,
            members: []
          }
        },
        201
      );
    }

    if (request.method === 'PATCH' || request.method === 'PUT') {
      const body = await request.json().catch(() => ({}));
      const action = body.action || 'update';

      // Bulk assign multiple projects to an organization (or Personal = null)
      if (action === 'assign_projects') {
        const projectIds: string[] = Array.isArray(body.projectIds) ? body.projectIds.filter(Boolean) : [];
        const targetOrgId =
          typeof body.organizationId === 'string' && body.organizationId.trim()
            ? body.organizationId.trim()
            : null;

        if (projectIds.length === 0) {
          return json({ error: 'Select at least one project to assign.' }, 400);
        }

        if (targetOrgId) {
          const orgAccess = await resolveOrganizationAccess(env.DB, auth, targetOrgId);
          if (!orgAccess || !canEditProject(orgAccess.role)) {
            return json({ error: 'You do not have permission on the target organization.' }, 403);
          }
        }

        let updatedCount = 0;
        for (const pid of projectIds) {
          const pRow: any = await env.DB.prepare('SELECT id, user_id, organization_id FROM projects WHERE id = ?')
            .bind(pid)
            .first();
          if (!pRow) continue;
          const isOwner = pRow.user_id === auth.userId;
          let canMove = isOwner;
          if (!canMove && pRow.organization_id) {
            const curOrgAcc = await resolveOrganizationAccess(env.DB, auth, pRow.organization_id);
            if (curOrgAcc && canManageProject(curOrgAcc.role)) canMove = true;
          }
          if (canMove) {
            await env.DB.prepare(
              'UPDATE projects SET organization_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
            )
              .bind(targetOrgId, pid)
              .run();
            updatedCount++;
          }
        }

        return json({ success: true, updatedCount }, 200);
      }

      const orgId = body.id || body.organizationId || url.searchParams.get('id');
      if (!orgId) {
        return json({ error: 'Missing organization id' }, 400);
      }

      const access = await resolveOrganizationAccess(env.DB, auth, orgId);
      if (!access) {
        return json({ error: 'Organization not found' }, 404);
      }
      if (!canManageProject(access.role)) {
        return json({ error: 'Only organization owners or admins can perform this action.' }, 403);
      }

      if (action === 'add_member') {
        const rawEmail = typeof body.email === 'string' ? body.email.toLowerCase().trim() : '';
        if (!isValidEmail(rawEmail)) {
          return json({ error: 'Valid member email is required.' }, 400);
        }
        const role = normalizeAccessRole(body.role || 'editor');
        const safeRole = role === 'owner' ? 'admin' : role;

        const userRow: any = await env.DB.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1')
          .bind(rawEmail)
          .first();

        const memId = 'om_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        await env.DB.prepare(
          `INSERT INTO organization_members (id, organization_id, user_id, email, role, invited_by, status)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(organization_id, email) DO UPDATE SET
             role = excluded.role,
             user_id = COALESCE(excluded.user_id, organization_members.user_id)`
        )
          .bind(memId, orgId, userRow?.id || null, rawEmail, safeRole, auth.userId, userRow?.id ? 'active' : 'invited')
          .run();

        const skipCustomEmail = Boolean(body.skipCustomEmail);
        let clerkInvitationSent = false;
        let clerkError: string | undefined;

        if (!skipCustomEmail && access.organization.clerk_org_id && env?.CLERK_SECRET_KEY) {
          try {
            const clerkRole = safeRole === 'admin' ? 'org:admin' : 'org:member';
            const clerkHeaders = {
              Authorization: `Bearer ${env.CLERK_SECRET_KEY}`,
              'Content-Type': 'application/json',
              Accept: 'application/json'
            };

            // Revoke stale pending invitations for this email so Clerk sends a fresh link
            const pendRes = await fetch(
              `https://api.clerk.com/v1/organizations/${encodeURIComponent(access.organization.clerk_org_id)}/invitations?status=pending&limit=50`,
              { headers: clerkHeaders }
            );
            if (pendRes.ok) {
              const pendData: any = await pendRes.json().catch(() => ({}));
              const pendItems: any[] = Array.isArray(pendData?.data) ? pendData.data : [];
              for (const inv of pendItems) {
                if (String(inv?.email_address || '').toLowerCase().trim() === rawEmail && inv?.id) {
                  await fetch(
                    `https://api.clerk.com/v1/organizations/${encodeURIComponent(access.organization.clerk_org_id)}/invitations/${encodeURIComponent(inv.id)}/revoke`,
                    {
                      method: 'POST',
                      headers: clerkHeaders,
                      body: JSON.stringify({ requesting_user_id: auth.userId })
                    }
                  ).catch(() => {});
                }
              }
            }

            const clerkInvRes = await fetch(
              `https://api.clerk.com/v1/organizations/${encodeURIComponent(access.organization.clerk_org_id)}/invitations`,
              {
                method: 'POST',
                headers: clerkHeaders,
                body: JSON.stringify({
                  email_address: rawEmail,
                  inviter_user_id: auth.userId,
                  role: clerkRole,
                  redirect_url: 'https://app.gtmobserver.com/sign-up'
                })
              }
            );
            if (clerkInvRes.ok) {
              clerkInvitationSent = true;
            } else {
              const errJson: any = await clerkInvRes.json().catch(() => ({}));
              const msg = String(errJson?.errors?.[0]?.long_message || errJson?.errors?.[0]?.message || '');
              if (msg.toLowerCase().includes('already a member') || msg.toLowerCase().includes('already belongs')) {
                clerkInvitationSent = true;
                if (userRow?.id) {
                  await fetch(
                    `https://api.clerk.com/v1/organizations/${encodeURIComponent(access.organization.clerk_org_id)}/memberships/${encodeURIComponent(userRow.id)}`,
                    {
                      method: 'PATCH',
                      headers: clerkHeaders,
                      body: JSON.stringify({ role: clerkRole })
                    }
                  ).catch(() => {});
                }
              } else if (msg) {
                clerkError = msg;
              }
            }
          } catch (_) {}
        }

        if (!skipCustomEmail && !clerkInvitationSent && rawEmail !== userEmail && !access.organization.clerk_org_id) {
          await sendOrgMemberInviteEmail(
            env,
            rawEmail,
            userEmail,
            access.organization.name,
            orgId,
            safeRole
          );
        }

        const memRows = await env.DB.prepare(
          'SELECT id, organization_id, user_id, email, role, status, created_at FROM organization_members WHERE organization_id = ? ORDER BY created_at ASC'
        )
          .bind(orgId)
          .all();

        return json({ success: true, clerkInvitationSent, clerkError, members: memRows.results || [] }, 200);
      }

      if (action === 'update_member') {
        const memberId = body.memberId;
        const nextRole = normalizeAccessRole(body.role);
        if (!memberId) return json({ error: 'Missing memberId' }, 400);
        const safeRole = nextRole === 'owner' ? 'admin' : nextRole;
        await env.DB.prepare(
          'UPDATE organization_members SET role = ? WHERE id = ? AND organization_id = ?'
        )
          .bind(safeRole, memberId, orgId)
          .run();
        const memRows = await env.DB.prepare(
          'SELECT id, organization_id, user_id, email, role, status, created_at FROM organization_members WHERE organization_id = ? ORDER BY created_at ASC'
        )
          .bind(orgId)
          .all();
        return json({ success: true, members: memRows.results || [] }, 200);
      }

      if (action === 'remove_member') {
        const memberId = body.memberId;
        if (!memberId) return json({ error: 'Missing memberId' }, 400);
        await env.DB.prepare(
          "DELETE FROM organization_members WHERE id = ? AND organization_id = ? AND role != 'owner'"
        )
          .bind(memberId, orgId)
          .run();
        const memRows = await env.DB.prepare(
          'SELECT id, organization_id, user_id, email, role, status, created_at FROM organization_members WHERE organization_id = ? ORDER BY created_at ASC'
        )
          .bind(orgId)
          .all();
        return json({ success: true, members: memRows.results || [] }, 200);
      }

      // Default: update organization name / description / clerkOrgId
      if (typeof body.name === 'string' && !body.name.trim()) {
        return json({ error: 'Organization name cannot be empty.' }, 400);
      }
      const nextName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : access.organization.name;
      const nextDesc =
        body.description !== undefined
          ? (typeof body.description === 'string' && body.description.trim() ? body.description.trim() : null)
          : access.organization.description;
      const nextClerkOrgId =
        body.clerkOrgId !== undefined ? (body.clerkOrgId || null) : access.organization.clerk_org_id;

      // Sync organization name change to Clerk via Backend API so switcher/invitations match
      if (nextClerkOrgId && env?.CLERK_SECRET_KEY && nextName !== access.organization.name) {
        try {
          const clerkPatchRes = await fetch(
            `https://api.clerk.com/v1/organizations/${encodeURIComponent(nextClerkOrgId)}`,
            {
              method: 'PATCH',
              headers: {
                Authorization: `Bearer ${env.CLERK_SECRET_KEY}`,
                'Content-Type': 'application/json',
                Accept: 'application/json'
              },
              body: JSON.stringify({ name: nextName })
            }
          );
          if (!clerkPatchRes.ok && clerkPatchRes.status !== 404) {
            const errJson: any = await clerkPatchRes.json().catch(() => ({}));
            const errMsg =
              errJson?.errors?.[0]?.long_message ||
              errJson?.errors?.[0]?.message ||
              `Clerk failed to rename organization (${clerkPatchRes.status})`;
            return json({ error: errMsg }, 502);
          }
        } catch (clerkErr: any) {
          return json({ error: clerkErr?.message || 'Failed to rename organization in Clerk.' }, 502);
        }
      }

      await env.DB.prepare(
        `UPDATE organizations
         SET name = ?, slug = ?, description = ?, clerk_org_id = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`
      )
        .bind(nextName, slugify(nextName) || orgId, nextDesc, nextClerkOrgId, orgId)
        .run();

      const updated = await env.DB.prepare('SELECT * FROM organizations WHERE id = ?').bind(orgId).first();
      return json({ success: true, organization: updated }, 200);
    }

    if (request.method === 'DELETE') {
      const orgId = url.searchParams.get('id');
      if (!orgId) return json({ error: 'Missing organization id' }, 400);

      const access = await resolveOrganizationAccess(env.DB, auth, orgId);
      if (!access) return json({ error: 'Organization not found' }, 404);
      if (!canManageProject(access.role)) {
        return json({ error: 'Only organization owners or admins can delete an organization.' }, 403);
      }

      // Delete the organization in Clerk via Backend API (bypasses frontend session reverification)
      if (access.organization.clerk_org_id && env?.CLERK_SECRET_KEY) {
        try {
          const clerkDelRes = await fetch(
            `https://api.clerk.com/v1/organizations/${encodeURIComponent(access.organization.clerk_org_id)}`,
            {
              method: 'DELETE',
              headers: {
                Authorization: `Bearer ${env.CLERK_SECRET_KEY}`,
                Accept: 'application/json'
              }
            }
          );
          if (!clerkDelRes.ok && clerkDelRes.status !== 404) {
            const errJson: any = await clerkDelRes.json().catch(() => ({}));
            const errMsg =
              errJson?.errors?.[0]?.long_message ||
              errJson?.errors?.[0]?.message ||
              `Clerk failed to delete organization (${clerkDelRes.status})`;
            return json({ error: errMsg }, 502);
          }
        } catch (clerkErr: any) {
          return json({ error: clerkErr?.message || 'Failed to delete organization in Clerk.' }, 502);
        }
      }

      // Safely unassign projects back to Personal Workspace rather than deleting user websites!
      await env.DB.prepare(
        'UPDATE projects SET organization_id = NULL, updated_at = CURRENT_TIMESTAMP WHERE organization_id = ?'
      )
        .bind(orgId)
        .run();
      await env.DB.prepare('DELETE FROM organization_members WHERE organization_id = ?').bind(orgId).run();
      await env.DB.prepare('DELETE FROM organizations WHERE id = ?').bind(orgId).run();

      return json({ success: true }, 200);
    }

    return json({ error: 'Method not allowed' }, 405);
  } catch (err: any) {
    return json({ error: err.message || 'Internal server error' }, 500);
  }
}
