import { resolveGoogleTokenContext, getErrorStatus } from './_utils';
import { isValidGtmWorkspacePath } from '../_security';

export async function onRequest(context) {
  const { env, request } = context;

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  try {
    const { type, containerPath, payload, projectId } = await request.json();

    if (!type || !isValidGtmWorkspacePath(containerPath) || !payload) {
      return new Response(JSON.stringify({ error: 'Missing or invalid required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const cleanProjectId = typeof projectId === 'string' ? projectId.trim() || null : null;
    const { accessToken } = await resolveGoogleTokenContext(env, request, {
      projectId: cleanProjectId,
      requireEdit: Boolean(cleanProjectId)
    });
    const apiHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };

    let url = '';
    if (type === 'variable') url = `https://tagmanager.googleapis.com/tagmanager/v2/${containerPath}/variables`;
    else if (type === 'trigger') url = `https://tagmanager.googleapis.com/tagmanager/v2/${containerPath}/triggers`;
    else if (type === 'tag') url = `https://tagmanager.googleapis.com/tagmanager/v2/${containerPath}/tags`;
    else return new Response(JSON.stringify({ error: 'Invalid type' }), { status: 400 });

    const res = await fetch(url, {
      method: 'POST',
      headers: apiHeaders,
      body: JSON.stringify(payload)
    });

    const data: any = await res.json().catch(() => ({}));

    if (!res.ok) {
      if (data.error?.message?.includes('already exists')) {
        return new Response(JSON.stringify({ success: true, message: 'Already exists', data }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response(JSON.stringify({ error: data.error?.message || 'Deploy failed', details: data }), {
        status: res.status,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ success: true, data }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (e: any) {
    console.error('Internal Server Error:', e?.message);
    return new Response(JSON.stringify({ error: e?.message || 'Deploy failed' }), {
      status: getErrorStatus(e, 500),
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
