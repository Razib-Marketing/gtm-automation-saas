import { resolveGoogleTokenContext, getErrorStatus } from './_utils';
import { isValidGtmContainerPath } from '../_security';

export async function onRequest(context) {
  const { env, request } = context;
  const url = new URL(request.url);
  const rawContainerPath = url.searchParams.get('containerPath');
  const accountId = url.searchParams.get('accountId');
  const containerId = url.searchParams.get('containerId');
  const projectId = (url.searchParams.get('projectId') || '').trim() || null;
  const organizationId = (url.searchParams.get('organizationId') || '').trim() || null;
  const containerPath = (
    rawContainerPath ||
    (accountId && containerId ? `accounts/${accountId}/containers/${containerId}` : '')
  ).trim();

  if (!isValidGtmContainerPath(containerPath)) {
    return new Response(
      JSON.stringify({ error: 'Valid containerPath (accounts/<id>/containers/<id>) is required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const { accessToken } = await resolveGoogleTokenContext(env, request, {
      projectId,
      organizationId,
      requireEdit: false
    });

    const response = await fetch(`https://tagmanager.googleapis.com/tagmanager/v2/${containerPath}/workspaces`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    const data = await response.json();
    return new Response(JSON.stringify(data), {
      status: response.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || 'Failed to fetch GTM workspaces' }), {
      status: getErrorStatus(e, 500),
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
