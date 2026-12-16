import { resolveGoogleTokenContext, getErrorStatus } from '../gtm/_utils';
import { ensureProjectsSchema, verifyClerkAuth, resolveProjectAccess } from './_shared';
import { isValidGa4PropertyId } from '../_security';

const ANALYTICS_SNAPSHOT_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

function parseSnapshotRow(snap: any) {
  if (!snap) return null;
  try {
    const chartData = JSON.parse(snap.chart_data_json || '[]');
    const topEvents = JSON.parse(snap.top_events_json || '[]');
    const summary = JSON.parse(snap.summary_json || '{}');
    return { chartData, topEvents, summary };
  } catch (_) {
    return null;
  }
}

export async function onRequestGet(context: any) {
  const { env, request } = context;
  const url = new URL(request.url);
  const propertyIdParam = url.searchParams.get('propertyId');
  const projectIdParam = (url.searchParams.get('projectId') || '').trim();
  const forceRefresh = url.searchParams.get('refresh') === 'true';

  if (!propertyIdParam || !isValidGa4PropertyId(propertyIdParam)) {
    return new Response(JSON.stringify({ error: 'Missing or invalid propertyId' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const cleanPropParam = propertyIdParam.trim();
  const propertyId = cleanPropParam.startsWith('properties/')
    ? cleanPropParam
    : `properties/${cleanPropParam}`;

  let existingSnapRow: any = null;
  let parsedExisting: { chartData: any[]; topEvents: any[]; summary: any } | null = null;
  let callerUserId: string | null = null;

  try {
    if (projectIdParam && env.DB) {
      await ensureProjectsSchema(env.DB);
      const authCtx = await verifyClerkAuth(request, env);
      if (!authCtx || !authCtx.userId) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      callerUserId = authCtx.userId;

      const access = await resolveProjectAccess(env.DB, authCtx, projectIdParam);
      if (!access) {
        return new Response(JSON.stringify({ error: 'Project not found or access denied' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      existingSnapRow = await env.DB.prepare(
        `SELECT property_id, summary_json, chart_data_json, top_events_json, synced_at
         FROM project_analytics_snapshots
         WHERE project_id = ? AND property_id = ?
         LIMIT 1`
      )
        .bind(projectIdParam, propertyId)
        .first()
        .catch(() => null);

      parsedExisting = parseSnapshotRow(existingSnapRow);
      if (parsedExisting && !forceRefresh && existingSnapRow?.synced_at) {
        const syncedTime = Date.parse(String(existingSnapRow.synced_at).replace(' ', 'T') + (String(existingSnapRow.synced_at).includes('Z') ? '' : 'Z'));
        if (!Number.isNaN(syncedTime) && Date.now() - syncedTime < ANALYTICS_SNAPSHOT_TTL_MS) {
          return new Response(
            JSON.stringify({
              ...parsedExisting,
              source: 'database',
              cached: true,
              syncedAt: existingSnapRow.synced_at
            }),
            {
              status: 200,
              headers: { 'Content-Type': 'application/json' }
            }
          );
        }
      }
    }

    const tokenCtx = await resolveGoogleTokenContext(env, request, {
      projectId: projectIdParam || null,
      requireEdit: false
    });
    const accessToken = tokenCtx.accessToken;
    callerUserId = tokenCtx.auth.userId;

    // Fetch last 30 days of daily data
    const dailyReportRes = await fetch(`https://analyticsdata.googleapis.com/v1beta/${propertyId}:runReport`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        dateRanges: [{ startDate: '30daysAgo', endDate: 'today' }],
        dimensions: [{ name: 'date' }],
        metrics: [
          { name: 'sessions' },
          { name: 'keyEvents' },
          { name: 'totalRevenue' }
        ],
        orderBys: [{ dimension: { dimensionName: 'date' } }]
      })
    });

    const dailyData: any = await dailyReportRes.json().catch(() => ({}));
    if (!dailyReportRes.ok) {
      throw new Error(dailyData.error?.message || `Failed to fetch daily GA4 data (${dailyReportRes.status})`);
    }

    // Fetch summary metrics (totals)
    const summaryReportRes = await fetch(`https://analyticsdata.googleapis.com/v1beta/${propertyId}:runReport`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        dateRanges: [{ startDate: '30daysAgo', endDate: 'today' }],
        metrics: [
          { name: 'sessions' },
          { name: 'activeUsers' },
          { name: 'keyEvents' },
          { name: 'totalRevenue' }
        ]
      })
    });

    const summaryData: any = await summaryReportRes.json().catch(() => ({}));
    if (!summaryReportRes.ok) {
      throw new Error(summaryData.error?.message || `Failed to fetch GA4 summary (${summaryReportRes.status})`);
    }

    // Fetch top events
    const eventsReportRes = await fetch(`https://analyticsdata.googleapis.com/v1beta/${propertyId}:runReport`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        dateRanges: [{ startDate: '30daysAgo', endDate: 'today' }],
        dimensions: [{ name: 'eventName' }],
        metrics: [{ name: 'eventCount' }],
        orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }],
        limit: 10
      })
    });

    const eventsData: any = await eventsReportRes.json().catch(() => ({}));

    const chartData = (dailyData.rows || []).map((row: any) => {
      const dateStr = row.dimensionValues?.[0]?.value || '';
      const formattedDate =
        dateStr.length === 8
          ? `${dateStr.substring(4, 6)}/${dateStr.substring(6, 8)}`
          : dateStr;

      return {
        date: formattedDate,
        sessions: parseInt(row.metricValues?.[0]?.value || '0', 10),
        conversions: parseInt(row.metricValues?.[1]?.value || '0', 10),
        revenue: parseFloat(row.metricValues?.[2]?.value || '0')
      };
    });

    const topEvents = (eventsData.rows || []).map((row: any) => ({
      name: row.dimensionValues?.[0]?.value || 'unknown',
      count: parseInt(row.metricValues?.[0]?.value || '0', 10)
    }));

    const summaryRow = summaryData.rows?.[0]?.metricValues || [
      { value: '0' },
      { value: '0' },
      { value: '0' },
      { value: '0' }
    ];
    const summary = {
      sessions: parseInt(summaryRow[0]?.value || '0', 10),
      activeUsers: parseInt(summaryRow[1]?.value || '0', 10),
      conversions: parseInt(summaryRow[2]?.value || '0', 10),
      revenue: parseFloat(summaryRow[3]?.value || '0')
    };

    const syncedAtIso = new Date().toISOString();

    if (projectIdParam && env.DB) {
      try {
        await env.DB.prepare(
          `INSERT INTO project_analytics_snapshots
           (project_id, property_id, summary_json, chart_data_json, top_events_json, synced_by_user_id, synced_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           ON CONFLICT(project_id) DO UPDATE SET
             property_id = excluded.property_id,
             summary_json = excluded.summary_json,
             chart_data_json = excluded.chart_data_json,
             top_events_json = excluded.top_events_json,
             synced_by_user_id = excluded.synced_by_user_id,
             synced_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP`
        )
          .bind(
            projectIdParam,
            propertyId,
            JSON.stringify(summary),
            JSON.stringify(chartData),
            JSON.stringify(topEvents),
            callerUserId
          )
          .run();
      } catch (_) {}
    }

    return new Response(
      JSON.stringify({
        chartData,
        topEvents,
        summary,
        source: projectIdParam ? 'live_synced' : 'live',
        cached: false,
        syncedAt: syncedAtIso
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  } catch (e: any) {
    if (parsedExisting && existingSnapRow) {
      return new Response(
        JSON.stringify({
          ...parsedExisting,
          source: 'database',
          cached: true,
          staleFallback: true,
          syncWarning: e?.message || 'Live GA4 sync unavailable; showing last saved D1 snapshot.',
          syncedAt: existingSnapRow.synced_at
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    return new Response(JSON.stringify({ error: e?.message || 'Failed to fetch GA4 report' }), {
      status: getErrorStatus(e, 500),
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
