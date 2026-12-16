import {
  ensureUsersSchema,
  ensureMonitorsSchema,
  ensureAlertsSchema,
  ensureProjectsSchema,
  verifyClerkAuth,
  resolveProjectAccess,
  canEditProject,
  isValidTimeHHMM,
  sanitizeTimezone,
  fetchGa4MetricLookups,
  evaluateConditions,
  buildGa4MonitorEmail,
  formatCleanPropertyName,
  EvaluatedCondition,
  MonitorConditionInput,
  DateRangeSummary
} from './_shared';
import { findValidRefreshToken } from '../gtm/_utils';
import { isValidGa4PropertyId } from '../_security';
import { sendBrevoEmail, resolveBrevoSender } from '../_email';
import { renderPdfFromHtml, responseToBase64, sanitizeFilename } from '../_pdf';
import { buildGa4AlertReportPdfHtml } from '../_pdfTemplates';

export async function onRequest(context: any) {
  const { env, request } = context;

  // Verify Auth
  const auth = await verifyClerkAuth(request, env);
  if (!auth) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { monitorId, monitorIds, includePdf = true } = body || {};

    const requestedIds: string[] = Array.isArray(monitorIds) && monitorIds.length > 0
      ? monitorIds.map((x: unknown) => String(x || '').trim()).filter(Boolean)
      : monitorId
        ? [String(monitorId).trim()]
        : [];

    if (requestedIds.length === 0) {
      return new Response(JSON.stringify({ error: 'Missing monitorId' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    await ensureUsersSchema(env.DB);
    await ensureMonitorsSchema(env.DB);
    await ensureAlertsSchema(env.DB);
    await ensureProjectsSchema(env.DB);

    const loadedMonitors: any[] = [];
    for (const id of requestedIds) {
      const m: any = await env.DB.prepare(
        `SELECT m.*, u.schedule_time AS user_schedule_time, u.schedule_timezone AS user_schedule_timezone,
                p.user_id AS project_owner_id,
                p.google_owner_user_id AS project_google_owner_id,
                o.owner_user_id AS org_owner_user_id
         FROM ga4_monitors m
         LEFT JOIN users u ON m.user_id = u.id
         LEFT JOIN projects p ON m.project_id = p.id
         LEFT JOIN organizations o ON p.organization_id = o.id
         WHERE m.id = ?`
      ).bind(id).first();

      if (!m) {
        return new Response(JSON.stringify({ error: `Monitor not found (${id})` }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      let canAccess = m.user_id === auth.userId;
      if (!canAccess && m.project_id) {
        const access = await resolveProjectAccess(env.DB, auth, m.project_id);
        if (access) {
          if (!canEditProject(access.role)) {
            return new Response(JSON.stringify({ error: 'Viewers cannot trigger or test GA4 monitor alerts.' }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' }
            });
          }
          canAccess = true;
        }
      } else if (m.project_id) {
        const access = await resolveProjectAccess(env.DB, auth, m.project_id);
        if (access && !canEditProject(access.role)) {
          return new Response(JSON.stringify({ error: 'Viewers cannot trigger or test GA4 monitor alerts.' }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      if (!canAccess) {
        return new Response(JSON.stringify({ error: 'Monitor not found or access denied' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      loadedMonitors.push(m);
    }

    const primaryMonitor = loadedMonitors[0];

    // 1. Resolve Google Refresh Token (OWNER-FIRST so shared collaborators inherit project owner's OAuth token)
    const foundToken = await findValidRefreshToken(env.DB, [
      primaryMonitor.project_google_owner_id,
      primaryMonitor.project_owner_id,
      primaryMonitor.org_owner_user_id,
      primaryMonitor.user_id,
      auth.userId
    ]);

    if (!foundToken) {
      return new Response(JSON.stringify({
        error: 'Google account not connected or missing refresh token. Please ask the project owner to connect Google on the Dashboard.'
      }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    // 2. Exchange for Access Token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        refresh_token: foundToken.refreshToken,
        grant_type: 'refresh_token'
      })
    });

    const tokenData: any = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      const detail = tokenData.error_description || tokenData.error || JSON.stringify(tokenData);
      return new Response(JSON.stringify({
        error: `Failed to refresh Google token (${detail}). Please re-authenticate your Google account.`
      }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    const accessToken = tokenData.access_token;

    const resolvedTimezone = sanitizeTimezone(primaryMonitor.schedule_timezone || primaryMonitor.user_schedule_timezone || 'UTC');
    const resolvedTime = isValidTimeHHMM(primaryMonitor.schedule_time)
      ? primaryMonitor.schedule_time.trim()
      : isValidTimeHHMM(primaryMonitor.user_schedule_time)
        ? primaryMonitor.user_schedule_time.trim()
        : '08:00';
    const rawFreq = (primaryMonitor.schedule_frequency || 'daily').toLowerCase();
    const resolvedFrequency = ['daily', 'weekly', 'monthly'].includes(rawFreq) ? rawFreq : 'daily';

    const combinedEvaluatedConditions: EvaluatedCondition[] = [];
    const combinedTriggeredConditions: EvaluatedCondition[] = [];
    let anyMonitorTriggered = false;
    let primaryDateInfo: DateRangeSummary | null = null;
    const recipientSet = new Map<string, string>();

    for (let idx = 0; idx < loadedMonitors.length; idx++) {
      const monitor = loadedMonitors[idx];
      const monTimezone = sanitizeTimezone(monitor.schedule_timezone || monitor.user_schedule_timezone || 'UTC');

      if (!isValidGa4PropertyId(monitor.property_id)) {
        return new Response(JSON.stringify({ error: 'Invalid GA4 property format on monitor' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      const rawProp = monitor.property_id.trim();
      const propertyId = rawProp.startsWith('properties/') ? rawProp : `properties/${rawProp}`;

      let parsedConditions: MonitorConditionInput[] = [];
      if (monitor.conditions) {
        try {
          parsedConditions = JSON.parse(monitor.conditions);
        } catch (_) {}
      }
      if (!parsedConditions || parsedConditions.length === 0) {
        parsedConditions = [
          {
            metric: monitor.metric || 'sessions',
            source: 'all',
            medium: 'all',
            device: 'all',
            conditionType: monitor.condition_type || 'drops_below',
            thresholdPercentage: monitor.threshold_percentage ?? -20
          }
        ];
      }

      const matchType: 'ALL' | 'ANY' = monitor.match_type === 'ALL' ? 'ALL' : 'ANY';
      const defaultPeriod = monitor.comparison_period || 'yesterday_vs_last_week';

      const lookupRes = await fetchGa4MetricLookups({
        accessToken,
        propertyId,
        parsedConditions,
        defaultPeriod,
        timeZone: monTimezone
      });

      if (!('currentValLookup' in lookupRes)) {
        return new Response(JSON.stringify({ error: lookupRes.error }), {
          status: lookupRes.status,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      if (!primaryDateInfo) {
        primaryDateInfo = lookupRes.primaryDateInfo;
      }

      const { evaluatedConditions, triggeredAlertConditions, isTriggered } = evaluateConditions(
        parsedConditions,
        lookupRes.currentValLookup,
        lookupRes.pastValLookup,
        matchType,
        defaultPeriod,
        lookupRes.dateInfoByPeriod
      );

      if (isTriggered) anyMonitorTriggered = true;

      const fallbackGroup = loadedMonitors.length > 1 ? `Monitor #${idx + 1} (${lookupRes.primaryDateInfo.label})` : undefined;
      for (const c of evaluatedConditions) {
        combinedEvaluatedConditions.push({
          ...c,
          ...(c.groupName ? {} : fallbackGroup ? { groupName: fallbackGroup } : {})
        });
      }
      if (isTriggered) {
        for (const c of triggeredAlertConditions) {
          combinedTriggeredConditions.push({
            ...c,
            ...(c.groupName ? {} : fallbackGroup ? { groupName: fallbackGroup } : {})
          });
        }
      }

      const monEmails = monitor.alert_email
        ? monitor.alert_email.split(/[,;\s]+/).map((e: string) => e.trim()).filter((e: string) => e.length > 0 && e.includes('@'))
        : [];
      for (const em of monEmails) {
        const low = em.toLowerCase();
        if (!recipientSet.has(low)) recipientSet.set(low, em);
      }
    }

    const recipients = recipientSet.size > 0
      ? Array.from(recipientSet.values())
      : (primaryMonitor.alert_email ? [String(primaryMonitor.alert_email).trim()] : []);

    const dateInfo = primaryDateInfo!;
    const matchType: 'ALL' | 'ANY' = primaryMonitor.match_type === 'ALL' ? 'ALL' : 'ANY';
    const isTriggered = anyMonitorTriggered;
    const triggeredConditions = combinedEvaluatedConditions.filter(c => c.isTriggered);
    const primaryCond = combinedEvaluatedConditions[0] || { percentChange: 0, currentVal: 0, pastVal: 0 };
    const cleanName = formatCleanPropertyName(primaryMonitor.property_name);

    const comparedDatesLabel = `${dateInfo.currentRange.startDate} to ${dateInfo.currentRange.endDate} vs ${dateInfo.previousRange.startDate} to ${dateInfo.previousRange.endDate}`;
    const scheduleLabel = `${resolvedFrequency.charAt(0).toUpperCase() + resolvedFrequency.slice(1)} at ${resolvedTime} (${resolvedTimezone})`;

    const conditionsForDispatch =
      isTriggered && combinedTriggeredConditions.length > 0
        ? combinedTriggeredConditions
        : combinedEvaluatedConditions;

    const { subject, htmlBody } = buildGa4MonitorEmail({
      cleanName,
      isTriggered,
      isManual: true,
      matchType,
      comparisonLabel: dateInfo.label,
      comparedDatesLabel,
      scheduleLabel,
      evaluatedConditions: conditionsForDispatch,
      combinedRuleCount: loadedMonitors.length
    });

    let emailStatus = 'Not sent';
    let emailError: string | null = null;
    let successfulRecipients: string[] = [];
    const failedRecipients: Array<{ email: string; reason: string }> = [];
    const sandboxRestricted = false;
    let verifiedDomainName: string | null = null;
    let emailDelivered = false;
    const brevoApiKey = env.BREVO_API_KEY;
    let pdfAttachments: Array<{ filename: string; content: string }> | undefined;

    if (brevoApiKey && includePdf !== false && env.BROWSER) {
      try {
        const pdfHtml = buildGa4AlertReportPdfHtml({
          propertyName: cleanName,
          isTriggered,
          matchType,
          comparisonLabel: dateInfo.label,
          comparedDatesLabel,
          scheduleLabel,
          conditions: conditionsForDispatch
        });
        const pdfRes = await renderPdfFromHtml(env.BROWSER, {
          title: `GA4 Observer: ${cleanName}`,
          subtitle: isTriggered ? 'Anomaly Alert Report' : 'Monitor Health Check',
          bodyHtml: pdfHtml
        });
        const base64Pdf = await responseToBase64(pdfRes);
        pdfAttachments = [
          {
            filename: `ga4-observer-${sanitizeFilename(cleanName, 'report')}.pdf`,
            content: base64Pdf
          }
        ];
      } catch (pdfErr: any) {
        console.error('GA4 test PDF generation failed (sending HTML email without attachment):', pdfErr?.message || pdfErr);
      }
    }

    // 1. Try Brevo
    if (brevoApiKey && recipients.length > 0) {
      try {
        const sender = resolveBrevoSender(env, {
          fromEmail: 'alerts@gtmobserver.com',
          fromName: 'GTMObserver'
        });
        verifiedDomainName = sender.email.split('@')[1] || null;

        const brevoRes = await sendBrevoEmail(env, {
          fromEmail: sender.email,
          fromName: sender.name,
          to: recipients,
          subject,
          html: htmlBody,
          ...(pdfAttachments ? { attachments: pdfAttachments } : {})
        });

        if (brevoRes.ok) {
          emailStatus = `Sent via Brevo (${recipients.length} recipient${recipients.length > 1 ? 's' : ''})`;
          successfulRecipients = [...recipients];
          emailError = null;
          emailDelivered = true;
        } else if (recipients.length > 1) {
          for (const r of recipients) {
            const singleRes = await sendBrevoEmail(env, {
              fromEmail: sender.email,
              fromName: sender.name,
              to: [r],
              subject,
              html: htmlBody,
              ...(pdfAttachments ? { attachments: pdfAttachments } : {})
            });
            if (singleRes.ok) {
              successfulRecipients.push(r);
            } else {
              failedRecipients.push({ email: r, reason: singleRes.error || 'Delivery failed' });
            }
          }

          if (successfulRecipients.length > 0) {
            emailDelivered = true;
            emailStatus = `Delivered to ${successfulRecipients.length}/${recipients.length} recipient(s) via Brevo`;
            if (failedRecipients.length > 0) {
              emailError = `Some recipients failed: ${failedRecipients.map(f => `${f.email} (${f.reason})`).join(', ')}`;
            }
          } else {
            emailError = `Brevo (${brevoRes.status}): ${brevoRes.error || 'Delivery failed'}`;
          }
        } else {
          emailError = `Brevo (${brevoRes.status}): ${brevoRes.error || 'Delivery failed'}`;
        }
      } catch (err: any) {
        emailError = `Brevo error: ${err.message}`;
      }
    }

    // 2. Cloudflare Native Email binding if Brevo didn't send
    if (!emailDelivered && recipients.length > 0 && env.EMAIL && typeof env.EMAIL.send === 'function') {
      try {
        for (const recipient of recipients) {
          await env.EMAIL.send({
            to: recipient,
            from: { email: 'alerts@gtm-automation-saas.ovi-e69.workers.dev', name: 'GA4 Observer' },
            subject: subject,
            html: htmlBody,
            text: `GA4 Observer: ${primaryMonitor.property_name} status update.`
          });
        }
        emailStatus = `Sent via Cloudflare Email Service (${recipients.length} recipients)`;
        emailError = null;
        emailDelivered = true;
      } catch (err: any) {
        if (!emailError) emailError = `Cloudflare Email Service: ${err.message}`;
      }
    }

    // 3. Cloudflare MailChannels outbound relay (fallback)
    if (!emailDelivered && recipients.length > 0) {
      try {
        const mcRes = await fetch('https://api.mailchannels.net/tx/v1/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            personalizations: [{ to: recipients.map((r: string) => ({ email: r })) }],
            from: { email: 'alerts@gtm-automation-saas.ovi-e69.workers.dev', name: 'GA4 Observer' },
            subject: subject,
            content: [
              { type: 'text/html', value: htmlBody },
              { type: 'text/plain', value: `GA4 Observer: ${primaryMonitor.property_name} status update.` }
            ]
          })
        });
        if (mcRes.ok) {
          emailStatus = 'Sent via Cloudflare (MailChannels Relay)';
          emailError = null;
          emailDelivered = true;
        } else {
          const mcErr = await mcRes.text().catch(() => '');
          if (!emailError) emailError = `Cloudflare Relay (${mcRes.status}): ${mcErr || mcRes.statusText}`;
        }
      } catch (mcErr: any) {
        if (!emailError) emailError = `Cloudflare Relay failed: ${mcErr.message}`;
      }
    }

    // Log manual report to ga4_alerts
    try {
      const alertId = 'alert_manual_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
      const summaryMetric = isTriggered
        ? `Manual Report: ${conditionsForDispatch.length} Issue(s) Triggered`
        : `Manual Health Check: All ${combinedEvaluatedConditions.length} Condition(s) OK`;
      const conditionTypeSummary = isTriggered ? 'anomaly' : 'stable';
      const primaryChange = (triggeredConditions[0] || combinedEvaluatedConditions[0])?.percentChange || 0;
      const statusValue = isTriggered ? 'anomaly' : 'stable';
      const recipientsStr = recipients.join(', ');

      try {
        await env.DB.prepare(
          `INSERT INTO ga4_alerts (id, monitor_id, user_id, project_id, property_name, metric, condition_type, percent_change, alert_type, status, recipients)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'manual', ?, ?)`
        ).bind(
          alertId,
          primaryMonitor.id,
          primaryMonitor.project_owner_id || primaryMonitor.user_id,
          primaryMonitor.project_id || null,
          primaryMonitor.property_name,
          summaryMetric,
          conditionTypeSummary,
          primaryChange,
          statusValue,
          recipientsStr
        ).run();
      } catch (_) {
        await env.DB.prepare(
          `INSERT INTO ga4_alerts (id, monitor_id, user_id, property_name, metric, condition_type, percent_change)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          alertId,
          primaryMonitor.id,
          primaryMonitor.project_owner_id || primaryMonitor.user_id,
          primaryMonitor.property_name,
          summaryMetric,
          conditionTypeSummary,
          primaryChange
        ).run();
      }
    } catch (insertErr) {
      console.error('Failed to log manual test report:', insertErr);
    }

    return new Response(JSON.stringify({
      success: true,
      isTriggered,
      matchType,
      combinedMonitorCount: loadedMonitors.length,
      conditions: combinedEvaluatedConditions,
      percentChange: primaryCond.percentChange,
      currentVal: primaryCond.currentVal,
      pastVal: primaryCond.pastVal,
      emailStatus,
      emailError,
      pdfAttached: Boolean(pdfAttachments?.length),
      recipients,
      successfulRecipients,
      failedRecipients,
      sandboxRestricted,
      verifiedDomainName,
      propertyName: primaryMonitor.property_name,
      comparisonPeriod: primaryMonitor.comparison_period,
      dateRangeSummary: {
        label: dateInfo.label,
        current: dateInfo.currentRange,
        previous: dateInfo.previousRange
      },
      schedule: {
        time: resolvedTime,
        timezone: resolvedTimezone,
        frequency: resolvedFrequency
      }
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
