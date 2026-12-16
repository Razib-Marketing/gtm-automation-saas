import { resolveGoogleTokenContext, getErrorStatus } from './_utils';
import { isValidGtmAccountId } from '../_security';

export async function onRequest(context) {
  const { env, request } = context;
  const url = new URL(request.url);
  const accountId = (url.searchParams.get('accountId') || '').trim();
  const projectId = (url.searchParams.get('projectId') || '').trim() || null;
  const organizationId = (url.searchParams.get('organizationId') || '').trim() || null;

  if (!isValidGtmAccountId(accountId)) {
    return new Response(JSON.stringify({ error: 'Valid numeric accountId is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const { accessToken } = await resolveGoogleTokenContext(env, request, {
      projectId,
      organizationId,
      requireEdit: false
    });

    const response = await fetch(`https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    const data = await response.json();
    return new Response(JSON.stringify(data), {
      status: response.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || 'Failed to fetch GTM containers' }), {
      status: getErrorStatus(e, 500),
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
