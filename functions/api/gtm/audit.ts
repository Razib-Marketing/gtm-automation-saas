import { resolveGoogleTokenContext, getErrorStatus } from './_utils';
import { isValidGtmWorkspacePath } from '../_security';
import { canEditProject, ensureProjectsSchema, verifyClerkAuth, resolveProjectAccess } from '../ga4/_shared';

export async function onRequest(context) {
  const { env, request } = context;

  if (request.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  try {
    const url = new URL(request.url);
    const containerPath = (url.searchParams.get('containerPath') || '').trim();
    const projectId = (url.searchParams.get('projectId') || '').trim() || null;

    if (!isValidGtmWorkspacePath(containerPath)) {
      return new Response(JSON.stringify({ error: 'Missing or invalid GTM workspace path' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // If Viewer requests a project audit, serve cached D1 snapshot if present, otherwise block live scan
    if (projectId && env.DB) {
      await ensureProjectsSchema(env.DB);
      const authCtx = await verifyClerkAuth(request, env);
      if (authCtx) {
        const access = await resolveProjectAccess(env.DB, authCtx, projectId);
        if (access && !canEditProject(access.role)) {
          const snap: any = await env.DB.prepare(
            `SELECT tags_json, triggers_json, variables_json, synced_at
             FROM project_gtm_snapshots
             WHERE project_id = ?
             LIMIT 1`
          )
            .bind(projectId)
            .first()
            .catch(() => null);

          if (snap) {
            return new Response(
              JSON.stringify({
                tags: JSON.parse(snap.tags_json || '[]'),
                triggers: JSON.parse(snap.triggers_json || '[]'),
                variables: JSON.parse(snap.variables_json || '[]'),
                source: 'database',
                syncedAt: snap.synced_at
              }),
              {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
              }
            );
          }

          return new Response(
            JSON.stringify({
              error: 'Viewers cannot trigger live GTM scans. Ask an Editor or Admin to run a workspace audit.'
            }),
            { status: 403, headers: { 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    const tokenCtx = await resolveGoogleTokenContext(env, request, {
      projectId,
      requireEdit: Boolean(projectId)
    });

    if (tokenCtx.ownerTier === 'free') {
      const ownerId = tokenCtx.project?.user_id || tokenCtx.auth.userId;
      const auditCountRow: any = projectId
        ? await env.DB.prepare(
            'SELECT COUNT(*) as count FROM audit_logs WHERE project_id = ? OR user_id = ?'
          )
            .bind(projectId, ownerId)
            .first()
        : await env.DB.prepare('SELECT COUNT(*) as count FROM audit_logs WHERE user_id = ?')
            .bind(ownerId)
            .first();

      const count = auditCountRow?.count || 0;
      if (count >= 5) {
        return new Response(
          JSON.stringify({
            error:
              'Free tier limit reached. You have used all 5 free GTM workspace audits. Upgrade to Pro in Billing for unlimited audits.'
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    const accessToken = tokenCtx.accessToken;

    // Fetch Tags
    const tagsRes = await fetch(`https://tagmanager.googleapis.com/tagmanager/v2/${containerPath}/tags`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    // Fetch Triggers
    const triggersRes = await fetch(`https://tagmanager.googleapis.com/tagmanager/v2/${containerPath}/triggers`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    // Fetch Variables
    const variablesRes = await fetch(`https://tagmanager.googleapis.com/tagmanager/v2/${containerPath}/variables`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    const tagsData: any = await tagsRes.json();
    const triggersData: any = await triggersRes.json();
    const variablesData: any = await variablesRes.json();

    if (!tagsRes.ok) {
      return new Response(JSON.stringify({ error: tagsData.error?.message || 'Failed to fetch tags' }), {
        status: tagsRes.status || 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const tags = tagsData.tag || [];
    const triggers = triggersData.trigger || [];
    const variables = variablesData.variable || [];

    if (projectId && env.DB) {
      try {
        await env.DB.prepare(
          `INSERT INTO project_gtm_snapshots
           (project_id, container_path, gtm_public_id, tags_json, triggers_json, variables_json, synced_by_user_id, synced_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           ON CONFLICT(project_id) DO UPDATE SET
             container_path = excluded.container_path,
             gtm_public_id = excluded.gtm_public_id,
             tags_json = excluded.tags_json,
             triggers_json = excluded.triggers_json,
             variables_json = excluded.variables_json,
             synced_by_user_id = excluded.synced_by_user_id,
             synced_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP`
        )
          .bind(
            projectId,
            containerPath,
            tokenCtx.project?.gtm_container_public_id || null,
            JSON.stringify(tags),
            JSON.stringify(triggers),
            JSON.stringify(variables),
            tokenCtx.auth.userId
          )
          .run();
      } catch (_) {}
    }

    return new Response(
      JSON.stringify({
        tags,
        triggers,
        variables,
        source: 'live',
        syncedAt: new Date().toISOString()
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || 'Failed to audit GTM workspace' }), {
      status: getErrorStatus(e, 500),
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
