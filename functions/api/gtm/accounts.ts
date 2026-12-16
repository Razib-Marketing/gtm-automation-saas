import { resolveGoogleTokenContext, getErrorStatus } from './_utils';

export async function onRequest(context) {
  const { env, request } = context;

  try {
    const url = new URL(request.url);
    const projectId = (url.searchParams.get('projectId') || '').trim() || null;
    const organizationId = (url.searchParams.get('organizationId') || '').trim() || null;

    const { accessToken } = await resolveGoogleTokenContext(env, request, {
      projectId,
      organizationId,
      requireEdit: false
    });

    const response = await fetch('https://tagmanager.googleapis.com/tagmanager/v2/accounts', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    const data = await response.json();
    return new Response(JSON.stringify(data), {
      status: response.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || 'Failed to fetch GTM accounts' }), {
      status: getErrorStatus(e, 500),
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
