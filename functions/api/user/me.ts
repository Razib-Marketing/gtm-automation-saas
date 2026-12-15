import {
  ensureUsersSchema,
  ensureMonitorsSchema,
  ensureProjectsSchema,
  verifyClerkAuth,
  claimPendingAccess,
  isPlaceholderEmail,
  prepareSafeUserEmail,
  isValidTimeHHMM,
  isValidTimezone,
  sanitizeTimezone
} from '../ga4/_shared';
import {
  isValidEmail,
  isUnlimitedAdminEmail,
  resolveClerkVerifiedEmail,
  UNLIMITED_WORKSPACE_LIMIT
} from '../_security';
import {
  findActivePolarSubscriptionByEmail,
  syncPolarCustomerExternalId
} from '../polar/_shared';

export async function onRequestGet(context: any) {
  const { request, env } = context;

  const auth = await verifyClerkAuth(request, env);
  if (!auth || !auth.userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const clerkUserId = auth.userId;
  const rawEmail = (new URL(request.url).searchParams.get('email') || '').toLowerCase().trim();
  const safeQueryEmail = isValidEmail(rawEmail) ? rawEmail : '';

  try {
    await ensureUsersSchema(env.DB);
    await ensureProjectsSchema(env.DB);

    let dbResult: any = await env.DB.prepare(
      `SELECT email, subscription_tier, account_deployment_count, schedule_time, schedule_timezone,
              workspace_limit, polar_customer_id, polar_subscription_id
       FROM users WHERE id = ?`
    )
      .bind(clerkUserId)
      .first();

    let verifiedEmail = (auth.email || '').toLowerCase().trim();
    if (!verifiedEmail && env?.CLERK_SECRET_KEY) {
      verifiedEmail = (await resolveClerkVerifiedEmail(clerkUserId, env)) || '';
    }

    if (!dbResult) {
      const candidateEmail = verifiedEmail || safeQueryEmail;
      const initialEmail = await prepareSafeUserEmail(
        env.DB,
        clerkUserId,
        candidateEmail,
        Boolean(verifiedEmail)
      );
      const initialIsAdmin = isUnlimitedAdminEmail(verifiedEmail || (!isPlaceholderEmail(initialEmail) ? initialEmail : ''));
      const initialTier = initialIsAdmin ? 'custom' : 'free';
      const initialLimit = initialIsAdmin ? UNLIMITED_WORKSPACE_LIMIT : 1;

      await env.DB.prepare(
        `INSERT INTO users (id, email, subscription_tier, workspace_limit, schedule_time, schedule_timezone)
         VALUES (?, ?, ?, ?, '08:00', 'UTC')`
      )
        .bind(clerkUserId, initialEmail, initialTier, initialLimit)
        .run();

      dbResult = {
        email: initialEmail,
        subscription_tier: initialTier,
        account_deployment_count: 0,
        workspace_limit: initialLimit,
        schedule_time: '08:00',
        schedule_timezone: 'UTC',
        polar_customer_id: null,
        polar_subscription_id: null
      };
    } else if (
      (verifiedEmail || safeQueryEmail) &&
      isPlaceholderEmail(dbResult.email)
    ) {
      // Populate email only if user row currently lacks a real one and verified/safe email is available
      const candidateEmail = verifiedEmail || (isUnlimitedAdminEmail(safeQueryEmail) ? '' : safeQueryEmail);
      if (candidateEmail) {
        try {
          const safeEmailToStore = await prepareSafeUserEmail(
            env.DB,
            clerkUserId,
            candidateEmail,
            Boolean(verifiedEmail)
          );
          if (!isPlaceholderEmail(safeEmailToStore)) {
            await env.DB.prepare('UPDATE users SET email = ? WHERE id = ?')
              .bind(safeEmailToStore, clerkUserId)
              .run();
            dbResult.email = safeEmailToStore;
          }
        } catch (_) {}
      }
    }

    const trustedEmail = (verifiedEmail || (!isPlaceholderEmail(dbResult.email) ? dbResult.email : '') || '').toLowerCase().trim();
    const isAdmin = isUnlimitedAdminEmail(trustedEmail);

    if (isAdmin) {
      dbResult.subscription_tier = 'custom';
      dbResult.account_deployment_count = 0;
      dbResult.workspace_limit = Math.max(Number(dbResult.workspace_limit || 0), UNLIMITED_WORKSPACE_LIMIT);
      try {
        await env.DB.prepare(
          "UPDATE users SET subscription_tier = 'custom', workspace_limit = MAX(COALESCE(workspace_limit, 0), ?) WHERE id = ?"
        )
          .bind(UNLIMITED_WORKSPACE_LIMIT, clerkUserId)
          .run();
      } catch (_) {}
    } else if (
      verifiedEmail &&
      (dbResult.subscription_tier || 'free').toLowerCase() === 'free' &&
      env?.POLAR_ACCESS_TOKEN
    ) {
      // Self-heal subscriptions purchased in Polar under a prior Clerk user ID
      const polarSub = await findActivePolarSubscriptionByEmail(env, verifiedEmail).catch(() => null);
      if (polarSub) {
        try {
          await env.DB.prepare(
            `UPDATE users
             SET subscription_tier = ?,
                 workspace_limit = ?,
                 polar_subscription_id = COALESCE(?, polar_subscription_id),
                 polar_customer_id = COALESCE(?, polar_customer_id),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`
          )
            .bind(
              polarSub.tier,
              polarSub.workspaceLimit,
              polarSub.subscriptionId,
              polarSub.customerId,
              clerkUserId
            )
            .run();

          dbResult.subscription_tier = polarSub.tier;
          dbResult.workspace_limit = polarSub.workspaceLimit;
          dbResult.polar_subscription_id = dbResult.polar_subscription_id || polarSub.subscriptionId;
          dbResult.polar_customer_id = dbResult.polar_customer_id || polarSub.customerId;

          if (!polarSub.externalId || polarSub.externalId !== clerkUserId) {
            context.waitUntil(syncPolarCustomerExternalId(env, polarSub.customerId, clerkUserId));
          }
        } catch (_) {}
      }
    }

    const [, auditRow, projRow, sharedGrant, orgMem, orgOwned, clerkOrgRow]: any[] = await Promise.all([
      claimPendingAccess(env.DB, clerkUserId, trustedEmail),
      env.DB.prepare('SELECT COUNT(*) as cnt FROM audit_logs WHERE user_id = ?')
        .bind(clerkUserId)
        .first()
        .catch(() => null),
      env.DB.prepare("SELECT COUNT(*) as cnt FROM projects WHERE user_id = ? AND (status IS NULL OR status = 'active')")
        .bind(clerkUserId)
        .first()
        .catch(() => null),
      env.DB.prepare(
        `SELECT 1 FROM project_access
         WHERE granted_to_user_id = ? OR (? != '' AND LOWER(granted_to_email) = LOWER(?))
         LIMIT 1`
      )
        .bind(clerkUserId, trustedEmail, trustedEmail)
        .first()
        .catch(() => null),
      env.DB.prepare(
        `SELECT 1 FROM organization_members
         WHERE user_id = ? OR (? != '' AND LOWER(email) = LOWER(?))
         LIMIT 1`
      )
        .bind(clerkUserId, trustedEmail, trustedEmail)
        .first()
        .catch(() => null),
      env.DB.prepare('SELECT 1 FROM organizations WHERE owner_user_id = ? LIMIT 1')
        .bind(clerkUserId)
        .first()
        .catch(() => null),
      auth.orgId
        ? env.DB.prepare('SELECT 1 FROM organizations WHERE clerk_org_id = ? LIMIT 1')
            .bind(auth.orgId)
            .first()
            .catch(() => null)
        : Promise.resolve(null)
    ]);

    const auditCount = auditRow ? auditRow.cnt || 0 : 0;
    const projectCount = projRow ? projRow.cnt || 0 : 0;
    const hasSharedAccess = Boolean(sharedGrant || orgMem || orgOwned || clerkOrgRow || auth.orgId);

    const activeTier = (dbResult.subscription_tier || 'free').toLowerCase();
    const fallbackLimit = activeTier === 'custom' ? 25 : activeTier === 'pro' ? 10 : 1;
    const workspaceLimit =
      Number(dbResult.workspace_limit || 0) > 0
        ? Number(dbResult.workspace_limit)
        : fallbackLimit;

    return new Response(
      JSON.stringify({
        email: dbResult.email,
        subscription_tier: dbResult.subscription_tier || 'free',
        account_deployment_count: dbResult.account_deployment_count || 0,
        workspace_limit: isAdmin ? UNLIMITED_WORKSPACE_LIMIT : workspaceLimit,
        is_unlimited: isAdmin,
        has_polar_customer: Boolean(dbResult.polar_customer_id),
        has_polar_subscription: Boolean(dbResult.polar_subscription_id),
        audit_count: auditCount,
        project_count: projectCount,
        has_shared_access: hasSharedAccess,
        has_active_subscription: activeTier === 'pro' || activeTier === 'custom' || isAdmin,
        schedule_time: isValidTimeHHMM(dbResult.schedule_time) ? dbResult.schedule_time : '08:00',
        schedule_timezone: sanitizeTimezone(dbResult.schedule_timezone)
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('GET /api/user/me error:', err);
    return new Response(JSON.stringify({ error: 'Failed to load user profile' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function onRequestPost(context: any) {
  const { request, env } = context;
  const auth = await verifyClerkAuth(request, env);
  const userId = auth?.userId || null;

  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const rawTime = typeof body.scheduleTime === 'string' ? body.scheduleTime.trim() : '';
    const rawTz = typeof body.scheduleTimezone === 'string' ? body.scheduleTimezone.trim() : 'UTC';
    const applyToExistingMonitors = Boolean(body.applyToExistingMonitors);

    if (!isValidTimeHHMM(rawTime)) {
      return new Response(
        JSON.stringify({
          error: 'Invalid scheduleTime. Expected HH:MM in 24-hour format (e.g. 09:30).'
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (rawTz && !isValidTimezone(rawTz)) {
      return new Response(
        JSON.stringify({ error: `Invalid IANA timezone: ${rawTz}` }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const safeTz = sanitizeTimezone(rawTz);

    await ensureUsersSchema(env.DB);
    await ensureMonitorsSchema(env.DB);

    const existing = await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(userId).first();
    const rawBodyEmail =
      auth?.email ||
      (typeof body.email === 'string' && isValidEmail(body.email) ? body.email.trim().toLowerCase() : '');

    if (!existing) {
      const safeEmail = await prepareSafeUserEmail(env.DB, userId, rawBodyEmail, Boolean(auth?.email));
      const postIsAdmin = isUnlimitedAdminEmail(auth?.email || (!isPlaceholderEmail(safeEmail) ? safeEmail : ''));
      await env.DB.prepare(
        'INSERT INTO users (id, email, subscription_tier, workspace_limit, schedule_time, schedule_timezone) VALUES (?, ?, ?, ?, ?, ?)'
      )
        .bind(
          userId,
          safeEmail,
          postIsAdmin ? 'custom' : 'free',
          postIsAdmin ? UNLIMITED_WORKSPACE_LIMIT : 0,
          rawTime,
          safeTz
        )
        .run();
    } else {
      await env.DB.prepare(
        'UPDATE users SET schedule_time = ?, schedule_timezone = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
      )
        .bind(rawTime, safeTz, userId)
        .run();
    }

    if (applyToExistingMonitors) {
      await env.DB.prepare(
        'UPDATE ga4_monitors SET schedule_time = ?, schedule_timezone = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?'
      )
        .bind(rawTime, safeTz, userId)
        .run();
    }

    return new Response(
      JSON.stringify({
        success: true,
        schedule_time: rawTime,
        schedule_timezone: safeTz,
        updatedMonitors: applyToExistingMonitors
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('POST /api/user/me error:', err);
    return new Response(JSON.stringify({ error: 'Failed to update schedule settings' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
