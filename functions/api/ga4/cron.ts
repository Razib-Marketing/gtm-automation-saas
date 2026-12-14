import {
  ensureUsersSchema,
  ensureMonitorsSchema,
  ensureAlertsSchema,
  ensureProjectsSchema,
  isMonitorDue,
  fetchGa4MetricLookups,
  evaluateConditions,
  buildGa4MonitorEmail,
  formatCleanPropertyName,
  EvaluatedCondition,
  MonitorConditionInput,
  DateRangeSummary
} from './_shared';
import { renderPdfFromHtml, responseToBase64, sanitizeFilename } from '../_pdf';
import { buildGa4AlertReportPdfHtml } from '../_pdfTemplates';
import { isValidGa4PropertyId, timingSafeEqualStr } from '../_security';
import { sendBrevoEmail } from '../_email';

const MAX_BROWSER_CONCURRENCY = 3;

function createLimiter(maxConcurrency: number) {
  let active = 0;
  const queue: Array<() => void> = [];

  return async function limit<T>(task: () => Promise<T>): Promise<T> {
    if (active >= maxConcurrency) {
      await new Promise<void>(resolve => queue.push(resolve));
    }
    active++;
    try {
      return await task();
    } finally {
      active--;
      const next = queue.shift();
      if (next) next();
    }
  };
}

interface EvaluatedMonitorResult {
  monitor: any;
  dueCheck: {
    due: boolean;
    reason?: string;
    localDate: string;
    targetTime: string;
    timeZone: string;
    frequency: string;
  };
  cleanName: string;
  matchType: 'ALL' | 'ANY';
  primaryDateInfo: DateRangeSummary;
  comparedDatesLabel: string;
  scheduleLabel: string;
  evaluatedConditions: EvaluatedCondition[];
  triggeredAlertConditions: EvaluatedCondition[];
  isTriggered: boolean;
  recipients: string[];
}

export async function onRequestGet(context: any) {
  const { env, request } = context;

  // Fail closed: cron endpoint requires configured CRON_SECRET and constant-time match
  if (!env.CRON_SECRET) {
    return new Response(JSON.stringify({ error: 'CRON_SECRET is not configured' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const url = new URL(request.url);
  const authHeader = request.headers.get('Authorization');
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const queryToken = url.searchParams.get('token') || '';
  const providedSecret = bearerToken || queryToken;

  if (!providedSecret || !timingSafeEqualStr(providedSecret, String(env.CRON_SECRET))) {
    return new Response('Unauthorized', { status: 401 });
  }

  const forceRun = url.searchParams.get('force') === 'true';
  const attachPdf = url.searchParams.get('attachPdf') !== 'false';
  const nowUtc = new Date();
  const limitMonitor = createLimiter(MAX_BROWSER_CONCURRENCY);
  const limitBrowser = createLimiter(MAX_BROWSER_CONCURRENCY);

  try {
    await ensureUsersSchema(env.DB);
    await ensureMonitorsSchema(env.DB);
    await ensureAlertsSchema(env.DB);
    await ensureProjectsSchema(env.DB);

    const { results: monitors } = await env.DB.prepare(
      `SELECT m.*, u.schedule_time AS user_schedule_time, u.schedule_timezone AS user_schedule_timezone,
              p.user_id AS project_owner_id
       FROM ga4_monitors m
       LEFT JOIN users u ON m.user_id = u.id
       LEFT JOIN projects p ON m.project_id = p.id
       WHERE (m.status IS NULL OR m.status = 'active')
         AND (m.project_id IS NULL OR (p.id IS NOT NULL AND (p.status IS NULL OR p.status = 'active')))
         AND NOT (
           m.project_id IS NULL
           AND EXISTS (
             SELECT 1 FROM projects tp
             WHERE tp.user_id = m.user_id AND tp.ga4_property_id = m.property_id AND tp.status = 'trashed'
           )
           AND NOT EXISTS (
             SELECT 1 FROM projects ap
             WHERE ap.user_id = m.user_id AND ap.ga4_property_id = m.property_id AND (ap.status IS NULL OR ap.status = 'active')
           )
         )`
    ).all();

    const logs: string[] = [];
    const evaluatedResults: EvaluatedMonitorResult[] = [];

    const processMonitor = async (monitor: any) => {
      try {
        const dueCheck = isMonitorDue(monitor, nowUtc, forceRun);
        if (!dueCheck.due) {
          logs.push(`Skipped ${monitor.id} (${monitor.property_name}): ${dueCheck.reason} [target ${dueCheck.targetTime} ${dueCheck.timeZone}]`);
          return;
        }

        // 1. Get User's Refresh Token (fallback to project owner if shared collaborator created monitor)
        let userConn = await env.DB.prepare(
          'SELECT encrypted_refresh_token FROM gtm_connections WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
        ).bind(monitor.user_id).first();

        if (
          (!userConn || !userConn.encrypted_refresh_token || userConn.encrypted_refresh_token === 'no_refresh_token_provided') &&
          monitor.project_owner_id &&
          monitor.project_owner_id !== monitor.user_id
        ) {
          userConn = await env.DB.prepare(
            'SELECT encrypted_refresh_token FROM gtm_connections WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
          ).bind(monitor.project_owner_id).first();
        }

        if (!userConn || !userConn.encrypted_refresh_token || userConn.encrypted_refresh_token === 'no_refresh_token_provided') {
          logs.push(`Skipped ${monitor.id} (${monitor.property_name}): missing Google refresh token`);
          return;
        }

        // 2. Exchange for Access Token
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: env.GOOGLE_CLIENT_ID,
            client_secret: env.GOOGLE_CLIENT_SECRET,
            refresh_token: userConn.encrypted_refresh_token,
            grant_type: 'refresh_token'
          })
        });

        const tokenData: any = await tokenRes.json();
        const accessToken = tokenData.access_token;
        if (!accessToken) {
          logs.push(`Skipped ${monitor.id} (${monitor.property_name}): failed to refresh access token`);
          return;
        }

        // 3. Parse monitor conditions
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

        if (!isValidGa4PropertyId(monitor.property_id)) {
          logs.push(`Skipped ${monitor.id}: invalid property_id format`);
          return;
        }
        const rawPropId = monitor.property_id.trim();
        const propertyId = rawPropId.startsWith('properties/')
          ? rawPropId
          : `properties/${rawPropId}`;

        // 4. Query GA4 (supports mixed periods + filters cleanly)
        const lookupRes = await fetchGa4MetricLookups({
          accessToken,
          propertyId,
          parsedConditions,
          defaultPeriod,
          timeZone: dueCheck.timeZone,
          nowUtc
        });

        if (!('currentValLookup' in lookupRes)) {
          logs.push(`GA4 API error on monitor ${monitor.id}: ${lookupRes.error}`);
          return;
        }

        // 5. Evaluate all conditions & per-group compound logic
        const { evaluatedConditions, triggeredAlertConditions, isTriggered } = evaluateConditions(
          parsedConditions,
          lookupRes.currentValLookup,
          lookupRes.pastValLookup,
          matchType,
          defaultPeriod,
          lookupRes.dateInfoByPeriod
        );

        await env.DB.prepare(
          'UPDATE ga4_monitors SET last_checked_at = CURRENT_TIMESTAMP, last_run_local_date = ? WHERE id = ?'
        ).bind(dueCheck.localDate, monitor.id).run();

        const rawEmails = monitor.alert_email
          ? monitor.alert_email.split(/[,;\s]+/).map((e: string) => e.trim()).filter((e: string) => e.length > 0 && e.includes('@'))
          : [];
        const recipients = rawEmails.length > 0 ? rawEmails : (monitor.alert_email ? [String(monitor.alert_email).trim()] : []);

        const primaryDateInfo = lookupRes.primaryDateInfo;
        const cleanName = formatCleanPropertyName(monitor.property_name);
        const comparedDatesLabel = `${primaryDateInfo.currentRange.startDate} to ${primaryDateInfo.currentRange.endDate} vs ${primaryDateInfo.previousRange.startDate} to ${primaryDateInfo.previousRange.endDate}`;
        const scheduleLabel = `${dueCheck.frequency.charAt(0).toUpperCase() + dueCheck.frequency.slice(1)} at ${dueCheck.targetTime} (${dueCheck.timeZone})`;

        evaluatedResults.push({
          monitor,
          dueCheck,
          cleanName,
          matchType,
          primaryDateInfo,
          comparedDatesLabel,
          scheduleLabel,
          evaluatedConditions,
          triggeredAlertConditions,
          isTriggered,
          recipients
        });
      } catch (err: any) {
        logs.push(`Error checking monitor ${monitor.id}: ${err.message}`);
      }
    };

    await Promise.all((monitors || []).map((monitor: any) => limitMonitor(() => processMonitor(monitor))));

    // Consolidate evaluated monitors into ONE email per property scope & shared recipient set
    const scopeMap = new Map<string, EvaluatedMonitorResult[]>();
    for (const res of evaluatedResults) {
      const scopeKey = `${res.monitor.project_id || res.monitor.user_id}:::${res.monitor.property_id}`;
      const list = scopeMap.get(scopeKey) || [];
      list.push(res);
      scopeMap.set(scopeKey, list);
    }

    const loggedMonitors = new Set<string>();

    for (const scopeItems of scopeMap.values()) {
      const recipientOriginalCasing = new Map<string, string>();
      const recipientItemsMap = new Map<string, EvaluatedMonitorResult[]>();

      for (const item of scopeItems) {
        for (const r of item.recipients) {
          const rLow = r.toLowerCase();
          if (!recipientOriginalCasing.has(rLow)) {
            recipientOriginalCasing.set(rLow, r);
          }
          const arr = recipientItemsMap.get(rLow) || [];
          arr.push(item);
          recipientItemsMap.set(rLow, arr);
        }
      }

      // Group recipients sharing the exact same monitor ID signature into one consolidated dispatch
      const batchMap = new Map<string, { recipients: string[]; items: EvaluatedMonitorResult[] }>();
      for (const [rLow, rItems] of recipientItemsMap.entries()) {
        const sig = rItems.map(x => String(x.monitor.id)).sort().join('|');
        const existingBatch = batchMap.get(sig);
        const origEmail = recipientOriginalCasing.get(rLow) || rLow;
        if (existingBatch) {
          existingBatch.recipients.push(origEmail);
        } else {
          batchMap.set(sig, { recipients: [origEmail], items: rItems });
        }
      }

      for (const batch of batchMap.values()) {
        const anyTriggered = batch.items.some(item => item.isTriggered);
        const primaryItem = batch.items[0];
        if (!primaryItem) continue;

        if (!anyTriggered) {
          logs.push(
            `Checked ${batch.items.map(i => i.monitor.id).join(',')} (${primaryItem.cleanName}): stable [${primaryItem.dueCheck.targetTime} ${primaryItem.dueCheck.timeZone}]`
          );
          continue;
        }

        // Combine ONLY triggered conditions across firing monitors/groups in this batch (omit OK conditions)
        const combinedConditions: EvaluatedCondition[] = [];
        batch.items.forEach((item, idx) => {
          if (!item.isTriggered || item.triggeredAlertConditions.length === 0) return;
          const fallbackGroup =
            batch.items.length > 1
              ? `Monitor #${idx + 1} (${item.primaryDateInfo.label})`
              : undefined;
          for (const cond of item.triggeredAlertConditions) {
            combinedConditions.push({
              ...cond,
              ...(cond.groupName ? {} : fallbackGroup ? { groupName: fallbackGroup } : {})
            });
          }
        });

        if (combinedConditions.length === 0) {
          continue;
        }

        const { subject, htmlBody } = buildGa4MonitorEmail({
          cleanName: primaryItem.cleanName,
          isTriggered: true,
          isManual: false,
          matchType: primaryItem.matchType,
          comparisonLabel: primaryItem.primaryDateInfo.label,
          comparedDatesLabel: primaryItem.comparedDatesLabel,
          scheduleLabel: primaryItem.scheduleLabel,
          evaluatedConditions: combinedConditions,
          combinedRuleCount: batch.items.length
        });

        const recipients = batch.recipients;
        let emailSent = false;
        const brevoApiKey = env.BREVO_API_KEY;
        let pdfAttachments: Array<{ filename: string; content: string }> | undefined;

        if (brevoApiKey && attachPdf && env.BROWSER && recipients.length > 0) {
          try {
            pdfAttachments = await limitBrowser(async () => {
              const pdfHtml = buildGa4AlertReportPdfHtml({
                propertyName: primaryItem.cleanName,
                isTriggered: true,
                matchType: primaryItem.matchType,
                comparisonLabel: primaryItem.primaryDateInfo.label,
                comparedDatesLabel: primaryItem.comparedDatesLabel,
                scheduleLabel: primaryItem.scheduleLabel,
                conditions: combinedConditions
              });
              const pdfRes = await renderPdfFromHtml(env.BROWSER, {
                title: `GA4 Anomaly Alert: ${primaryItem.cleanName}`,
                subtitle: `${batch.items.length > 1 ? `Consolidated (${batch.items.length} monitors)` : `Match ${primaryItem.matchType}`} • ${primaryItem.primaryDateInfo.label}`,
                bodyHtml: pdfHtml
              });
              const base64Pdf = await responseToBase64(pdfRes);
              return [
                {
                  filename: `ga4-alert-${sanitizeFilename(primaryItem.cleanName, 'report')}.pdf`,
                  content: base64Pdf
                }
              ];
            });
          } catch (pdfErr: any) {
            console.error('Cron PDF generation failed (continuing with HTML email):', pdfErr?.message || pdfErr);
          }
        }

        // 1. Try Brevo
        if (brevoApiKey && recipients.length > 0) {
          try {
            const brevoRes = await sendBrevoEmail(env, {
              fromEmail: 'alerts@gtmobserver.com',
              fromName: 'GTMObserver',
              to: recipients,
              subject,
              html: htmlBody,
              ...(pdfAttachments ? { attachments: pdfAttachments } : {})
            });
            if (brevoRes.ok) {
              emailSent = true;
            } else if (recipients.length > 1) {
              for (const r of recipients) {
                const sRes = await sendBrevoEmail(env, {
                  fromEmail: 'alerts@gtmobserver.com',
                  fromName: 'GTMObserver',
                  to: [r],
                  subject,
                  html: htmlBody,
                  ...(pdfAttachments ? { attachments: pdfAttachments } : {})
                });
                if (sRes.ok) emailSent = true;
              }
            }
          } catch (_) {}
        }

        // 2. Try Cloudflare Email Service binding if available
        if (!emailSent && recipients.length > 0 && env.EMAIL && typeof env.EMAIL.send === 'function') {
          try {
            for (const r of recipients) {
              await env.EMAIL.send({
                to: r,
                from: { email: 'alerts@gtm-automation-saas.ovi-e69.workers.dev', name: 'GTMObserver' },
                subject: subject,
                html: htmlBody,
                text: `GA4 Alert: ${primaryItem.cleanName}`
              });
            }
            emailSent = true;
          } catch (_) {}
        }

        // 3. Cloudflare MailChannels outbound relay (fallback)
        if (!emailSent && recipients.length > 0) {
          try {
            const mcRes = await fetch('https://api.mailchannels.net/tx/v1/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                personalizations: [{ to: recipients.map((r: string) => ({ email: r })) }],
                from: { email: 'alerts@gtm-automation-saas.ovi-e69.workers.dev', name: 'GTMObserver' },
                subject: subject,
                content: [
                  { type: 'text/html', value: htmlBody },
                  { type: 'text/plain', value: `GA4 Alert: ${primaryItem.cleanName}` }
                ]
              })
            });
            if (mcRes.ok) emailSent = true;
          } catch (_) {}
        }

        logs.push(
          `Alerted ${recipients.join(', ')} in 1 consolidated email for ${primaryItem.cleanName} (${batch.items.length} monitor(s), ${combinedConditions.length} condition(s))`
        );

        // Log each triggered condition to Database once per triggered monitor
        for (const item of batch.items) {
          if (!item.isTriggered || loggedMonitors.has(item.monitor.id)) continue;
          loggedMonitors.add(item.monitor.id);
          const triggeredConds = item.evaluatedConditions.filter(c => c.isTriggered);
          for (const cond of triggeredConds) {
            const alertId = 'alt_' + Date.now() + Math.random().toString(36).substring(2, 9);
            let metricDisplay = cond.metric;
            const segParts: string[] = [];
            if (cond.source !== 'All' && cond.medium !== 'All') {
              segParts.push(`${cond.source} / ${cond.medium}`);
            } else if (cond.source !== 'All') {
              segParts.push(cond.source);
            } else if (cond.medium !== 'All') {
              segParts.push(`Medium: ${cond.medium}`);
            }
            if (cond.device !== 'All') {
              segParts.push(`Device: ${cond.device}`);
            }
            if (segParts.length > 0) {
              metricDisplay = `${cond.metric} [${segParts.join(' • ')}]`;
            }

            try {
              await env.DB.prepare(
                `INSERT INTO ga4_alerts (id, monitor_id, user_id, project_id, property_name, metric, condition_type, percent_change, alert_type, status, recipients)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'automated', 'anomaly', ?)`
              ).bind(
                alertId,
                item.monitor.id,
                item.monitor.user_id,
                item.monitor.project_id || null,
                item.monitor.property_name,
                metricDisplay,
                cond.conditionType,
                cond.percentChange,
                item.recipients.join(', ')
              ).run();
            } catch (_) {
              await env.DB.prepare(
                'INSERT INTO ga4_alerts (id, monitor_id, user_id, property_name, metric, condition_type, percent_change) VALUES (?, ?, ?, ?, ?, ?, ?)'
              ).bind(alertId, item.monitor.id, item.monitor.user_id, item.monitor.property_name, metricDisplay, cond.conditionType, cond.percentChange).run();
            }
          }
        }
      }
    }

    return new Response(JSON.stringify({ status: 'ok', logs }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500 });
  }
}
