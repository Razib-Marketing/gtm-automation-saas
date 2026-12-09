import { verifyClerkAuth } from '../../_security';

export async function onRequest(context: any) {
  const { env, request } = context;

  if (request.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed. Use POST /api/auth/google/disconnect.' }),
      { status: 405, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const auth = await verifyClerkAuth(request, env);
  if (!auth || !auth.userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const rowsResult: any = await env.DB.prepare(
      'SELECT encrypted_refresh_token FROM gtm_connections WHERE user_id = ?'
    )
      .bind(auth.userId)
      .all();

    const rows: any[] = Array.isArray(rowsResult?.results) ? rowsResult.results : [];
    for (const row of rows) {
      const token = row?.encrypted_refresh_token;
      if (token && token !== 'no_refresh_token_provided') {
        try {
          await fetch('https://oauth2.googleapis.com/revoke', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ token }).toString()
          });
        } catch (_) {
          // Best-effort revocation with Google; always remove local D1 connection regardless
        }
      }
    }

    await env.DB.prepare('DELETE FROM gtm_connections WHERE user_id = ?')
      .bind(auth.userId)
      .run();

    return new Response(JSON.stringify({ disconnected: true, hasAuth: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    console.error('POST /api/auth/google/disconnect error:', error);
    return new Response(JSON.stringify({ error: 'Failed to disconnect Google account' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
