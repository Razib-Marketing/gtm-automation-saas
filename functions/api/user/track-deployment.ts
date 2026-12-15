import { isValidGtmAccountId, verifyClerkAuth } from '../_security';

export async function onRequestPost(context: any) {
  const { request, env } = context;

  const auth = await verifyClerkAuth(request, env);
  if (!auth || !auth.userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const body: any = await request.json().catch(() => ({}));
    const accountId = typeof body?.accountId === 'string' ? body.accountId.trim() : String(body?.accountId || '');
    if (!isValidGtmAccountId(accountId)) {
      return new Response(JSON.stringify({ error: 'Missing or invalid accountId' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS user_deployed_accounts (
        user_id TEXT NOT NULL,
        account_id TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, account_id)
      )`
    ).run();

    await env.DB.prepare(
      'INSERT OR IGNORE INTO user_deployed_accounts (user_id, account_id) VALUES (?, ?)'
    )
      .bind(auth.userId, accountId)
      .run();

    const result: any = await env.DB.prepare(
      'SELECT COUNT(*) as cnt FROM user_deployed_accounts WHERE user_id = ?'
    )
      .bind(auth.userId)
      .first();

    const distinctCount = Number(result?.cnt || 0);
    await env.DB.prepare('UPDATE users SET account_deployment_count = ? WHERE id = ?')
      .bind(distinctCount, auth.userId)
      .run();

    return new Response(JSON.stringify({ success: true, account_deployment_count: distinctCount }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error('POST /api/user/track-deployment error:', err);
    return new Response(JSON.stringify({ error: 'Failed to track deployment' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
