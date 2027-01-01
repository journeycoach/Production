import {campaignStats} from '../_hidden-ceiling-campaigns.js';
import {launchStats,manageResult} from '../_hidden-ceiling-launch.js';
import { readPerformance } from '../_hidden-ceiling-activity.js';
import crypto from 'crypto';
import { sql } from '../_db.js';
import { requireAuth } from '../_auth.js';
import { runMigrations } from '../_migrate.js';
import { Resend } from 'resend';

// ── Analytics helper (consolidated from api/admin/analytics.js) ──────────────
const ALLOWED_WEEKS = new Set([4, 12, 26]);

async function handleAnalytics(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const rawWeeks = parseInt(req.query.weeks, 10);
  const weeks = ALLOWED_WEEKS.has(rawWeeks) ? rawWeeks : 12;
  try {
    const visitDaily = await sql`
      SELECT pages.page_key AS page_key,
        TO_CHAR(gs.day_start, 'YYYY-MM-DD') AS period,
        COUNT(pv.id)::int AS count,
        COUNT(DISTINCT pv.visitor_key)::int AS unique_count
      FROM generate_series(
        DATE_TRUNC('day', NOW()) - '29 days'::interval,
        DATE_TRUNC('day', NOW()),
        '1 day'::interval
      ) AS gs(day_start)
      CROSS JOIN (VALUES ('home'), ('assessment')) AS pages(page_key)
      LEFT JOIN page_visits pv
        ON pv.page_key = pages.page_key
       AND DATE_TRUNC('day', pv.visited_at AT TIME ZONE 'UTC') = gs.day_start
      GROUP BY pages.page_key, gs.day_start
      ORDER BY gs.day_start, pages.page_key`;
    const visitWeekly = await sql`
      SELECT pages.page_key AS page_key,
        TO_CHAR(gs.week_start, 'YYYY-MM-DD') AS period,
        COUNT(pv.id)::int AS count,
        COUNT(DISTINCT pv.visitor_key)::int AS unique_count
      FROM generate_series(
        DATE_TRUNC('week', NOW()) - '11 weeks'::interval,
        DATE_TRUNC('week', NOW()),
        '1 week'::interval
      ) AS gs(week_start)
      CROSS JOIN (VALUES ('home'), ('assessment')) AS pages(page_key)
      LEFT JOIN page_visits pv
        ON pv.page_key = pages.page_key
       AND DATE_TRUNC('week', pv.visited_at AT TIME ZONE 'UTC') = gs.week_start
      GROUP BY pages.page_key, gs.week_start
      ORDER BY gs.week_start, pages.page_key`;
    const visitMonthly = await sql`
      SELECT pages.page_key AS page_key,
        TO_CHAR(gs.month_start, 'YYYY-MM-DD') AS period,
        COUNT(pv.id)::int AS count,
        COUNT(DISTINCT pv.visitor_key)::int AS unique_count
      FROM generate_series(
        DATE_TRUNC('month', NOW()) - '11 months'::interval,
        DATE_TRUNC('month', NOW()),
        '1 month'::interval
      ) AS gs(month_start)
      CROSS JOIN (VALUES ('home'), ('assessment')) AS pages(page_key)
      LEFT JOIN page_visits pv
        ON pv.page_key = pages.page_key
       AND DATE_TRUNC('month', pv.visited_at AT TIME ZONE 'UTC') = gs.month_start
      GROUP BY pages.page_key, gs.month_start
      ORDER BY gs.month_start, pages.page_key`;
    const visitTotals = await sql`
      SELECT page_key, COUNT(*)::int AS count, COUNT(DISTINCT visitor_key)::int AS unique_count
      FROM page_visits
      WHERE page_key IN ('home', 'assessment')
      GROUP BY page_key`;
    const visitUserTypes = await sql`
      WITH per_visitor_page AS (
        SELECT page_key, visitor_key, COUNT(*)::int AS visit_count
        FROM page_visits
        WHERE page_key IN ('home', 'assessment') AND visitor_key IS NOT NULL
        GROUP BY page_key, visitor_key
      )
      SELECT pages.page_key AS page_key,
        COUNT(pvp.visitor_key) FILTER (WHERE pvp.visit_count = 1)::int AS first_time_count,
        COUNT(pvp.visitor_key) FILTER (WHERE pvp.visit_count > 1)::int AS returning_count
      FROM (VALUES ('home'), ('assessment')) AS pages(page_key)
      LEFT JOIN per_visitor_page pvp ON pvp.page_key = pages.page_key
      GROUP BY pages.page_key
      ORDER BY pages.page_key`;
    const visitDayOfWeek = await sql`
      WITH days(dow, label, sort_order) AS (
        VALUES
          (0, 'Sun', 0), (1, 'Mon', 1), (2, 'Tue', 2), (3, 'Wed', 3),
          (4, 'Thu', 4), (5, 'Fri', 5), (6, 'Sat', 6)
      )
      SELECT pages.page_key AS page_key,
        days.label AS label,
        days.sort_order AS sort_order,
        COUNT(pv.id)::int AS count,
        COUNT(DISTINCT pv.visitor_key)::int AS unique_count
      FROM days
      CROSS JOIN (VALUES ('home'), ('assessment')) AS pages(page_key)
      LEFT JOIN page_visits pv
        ON pv.page_key = pages.page_key
       AND EXTRACT(DOW FROM pv.visited_at AT TIME ZONE 'America/Chicago')::int = days.dow
      GROUP BY pages.page_key, days.label, days.sort_order
      ORDER BY days.sort_order, pages.page_key`;
    const visitHourOfDay = await sql`
      SELECT pages.page_key AS page_key,
        hours.hour AS hour,
        COUNT(pv.id)::int AS count,
        COUNT(DISTINCT pv.visitor_key)::int AS unique_count
      FROM generate_series(0, 23) AS hours(hour)
      CROSS JOIN (VALUES ('home'), ('assessment')) AS pages(page_key)
      LEFT JOIN page_visits pv
        ON pv.page_key = pages.page_key
       AND EXTRACT(HOUR FROM pv.visited_at AT TIME ZONE 'America/Chicago')::int = hours.hour
      GROUP BY pages.page_key, hours.hour
      ORDER BY hours.hour, pages.page_key`;
    const subscribersOverTime = await sql`
      SELECT TO_CHAR(DATE_TRUNC('week', gs.week_start), 'YYYY-MM-DD') AS week, COUNT(s.id)::int AS count
      FROM generate_series(DATE_TRUNC('week', NOW()) - (${weeks - 1} || ' weeks')::interval, DATE_TRUNC('week', NOW()), '1 week'::interval) AS gs(week_start)
      LEFT JOIN subscribers s ON DATE_TRUNC('week', s.created_at AT TIME ZONE 'UTC') = gs.week_start
      GROUP BY gs.week_start ORDER BY gs.week_start`;
    // Completed attempts, including those without analytics consent. Keep subscriber data separate.
    const hiddenCeiling = await sql`
      SELECT to_char(date_trunc('week',completed_at AT TIME ZONE 'UTC'),'YYYY-MM-DD') AS week,
        result->>'version' AS version, result_center AS outcome, count(*)::int AS completions,
        count(clicked_at)::int AS clicks, count(booked_at)::int AS bookings
      FROM leader_assessments
      WHERE NOT is_test AND completed_at >= (date_trunc('week', NOW() AT TIME ZONE 'UTC') -
        (${weeks-1} * INTERVAL '1 week')) AT TIME ZONE 'UTC'
      GROUP BY 1,2,3 ORDER BY 1`;
    const assessmentsOverTime = await sql`
      SELECT TO_CHAR(DATE_TRUNC('week', gs.week_start), 'YYYY-MM-DD') AS week, COUNT(s.id)::int AS count
      FROM generate_series(DATE_TRUNC('week', NOW()) - (${weeks - 1} || ' weeks')::interval, DATE_TRUNC('week', NOW()), '1 week'::interval) AS gs(week_start)
      LEFT JOIN subscribers s ON DATE_TRUNC('week', s.created_at AT TIME ZONE 'UTC') = gs.week_start AND s.result_center IS NOT NULL
      GROUP BY gs.week_start ORDER BY gs.week_start`;
    const contactsOverTime = await sql`
      SELECT TO_CHAR(DATE_TRUNC('week', gs.week_start), 'YYYY-MM-DD') AS week, COUNT(c.id)::int AS count
      FROM generate_series(DATE_TRUNC('week', NOW()) - (${weeks - 1} || ' weeks')::interval, DATE_TRUNC('week', NOW()), '1 week'::interval) AS gs(week_start)
      LEFT JOIN contact_submissions c ON DATE_TRUNC('week', c.submitted_at AT TIME ZONE 'UTC') = gs.week_start
      GROUP BY gs.week_start ORDER BY gs.week_start`;
    const bookingsOverTime = await sql`
      SELECT TO_CHAR(DATE_TRUNC('week', gs.week_start), 'YYYY-MM-DD') AS week, COUNT(s.id)::int AS count
      FROM generate_series(DATE_TRUNC('week', NOW()) - (${weeks - 1} || ' weeks')::interval, DATE_TRUNC('week', NOW()), '1 week'::interval) AS gs(week_start)
      LEFT JOIN subscribers s ON DATE_TRUNC('week', s.booked_call_at AT TIME ZONE 'UTC') = gs.week_start AND s.has_booked_call = true AND s.booked_call_at IS NOT NULL
      GROUP BY gs.week_start ORDER BY gs.week_start`;
    const resultCenterRows = await sql`SELECT result_center, COUNT(*)::int AS count FROM subscribers WHERE result_center IS NOT NULL GROUP BY result_center`;
    const resultCenterCounts = { heart: 0, head: 0, action: 0, head_heart: 0, head_action: 0, heart_action: 0, inconclusive: 0 };
    for (const row of resultCenterRows) {
      const key = String(row.result_center).toLowerCase();
      if (key in resultCenterCounts) resultCenterCounts[key] = row.count;
    }
    const dripStepDistribution = await sql`SELECT drip_step AS step, COUNT(*)::int AS count FROM subscribers WHERE drip_step IS NOT NULL GROUP BY drip_step ORDER BY drip_step`;
    return res.status(200).json({ hiddenCeiling, subscribersOverTime, assessmentsOverTime, contactsOverTime, bookingsOverTime, resultCenterCounts, dripStepDistribution, visitDaily, visitWeekly, visitMonthly, visitTotals, visitUserTypes, visitDayOfWeek, visitHourOfDay });
  } catch (err) {
    console.error('analytics GET error:', err);
    return res.status(500).json({ error: 'Database error' });
  }
}

// ── Segment send helper (consolidated from api/admin/subscribers/send.js) ────
function makeUnsubToken(id) {
  return crypto.createHmac('sha256', process.env.ADMIN_JWT_SECRET).update(String(id)).digest('hex');
}

async function handleSegmentSend(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { subject, body_html, filters = {} } = req.body || {};
  if (!subject?.trim()) return res.status(400).json({ error: 'subject is required' });
  if (!body_html?.trim()) return res.status(400).json({ error: 'body_html is required' });
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return res.status(500).json({ error: 'RESEND_API_KEY not configured' });
  const { result_center, lead_status, is_unsubscribed } = filters;
  if (is_unsubscribed === true || is_unsubscribed === 'true') {
    return res.status(400).json({ error: 'Cannot send bulk email to unsubscribed users.' });
  }
  const conditions = ['is_unsubscribed IS NOT TRUE'];
  const params = [];
  if (result_center && result_center !== '') { params.push(result_center); conditions.push(`result_center = $${params.length}`); }
  if (lead_status && lead_status !== '')     { params.push(lead_status);   conditions.push(`lead_status = $${params.length}`); }
  let subscribers;
  try {
    subscribers = await sql.query(`SELECT id, email, name FROM subscribers WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC`, params);
  } catch (err) {
    console.error('segment send fetch error:', err);
    return res.status(500).json({ error: 'Database error' });
  }
  const total = subscribers.length;
  const toSend = subscribers.slice(0, 100);
  const resend = new Resend(resendKey);
  let sent = 0;
  for (const sub of toSend) {
    const token = makeUnsubToken(sub.id);
    const unsubUrl = `https://www.journeycoach.co/api/contact?action=unsubscribe&id=${sub.id}&token=${token}`;
    const firstName = (sub.name || '').trim().split(/\s+/)[0] || 'there';
    const footer = `<div style="margin-top:40px;padding-top:20px;border-top:1px solid #eee;font-size:0.78rem;color:#999;text-align:center;"><p style="margin:0 0 6px;">You received this email because you subscribed at journeycoach.co.</p><p style="margin:0;"><a href="${unsubUrl}" style="color:#999;">Unsubscribe</a></p></div>`;
    try {
      await resend.emails.send({ from: 'John Paine | Your Journey Coach <hello@journeycoach.co>', to: sub.email, subject: subject.trim(), html: body_html.replace(/\{\{\s*firstName\s*\}\}/g, firstName) + footer });
      sent++;
    } catch (err) { console.error(`segment send error for ${sub.email}:`, err); }
  }
  return res.status(200).json({ sent, skipped: total - toSend.length, total });
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!requireAuth(req, res)) return;
  await runMigrations();

  if (req.query.type === 'leader-assessments') {
    res.setHeader('Cache-Control','private, no-store');
    if(req.method==='POST') {
      if(!req.headers['content-type']?.startsWith('application/json')) return res.status(415).json({error:'JSON required'});
      return manageResult(req,res,sql,Resend);
    }
    if (req.method !== 'GET') return res.status(405).json({error:'Method not allowed'});
    if(req.query.campaigns==='1') {
      const {from,to}=req.query;
      const valid=d=>typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
        Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;
      if(!valid(from)||!valid(to)||from>to) return res.status(400).json({error:'Invalid dates'});
      const through=new Date(Date.parse(to)+86400000).toISOString();
      return res.status(200).json(await campaignStats(sql,new Date(from).toISOString(),through));
    }
    if(req.query.since) {
      const day=req.query.since;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) ||
          new Date(day).toISOString().slice(0,10)!==day) return res.status(400).json({error:'Invalid date'});
      return res.status(200).json(await launchStats(sql,new Date(day).toISOString()));
    }
    const cursor = req.query.before || null;
    if (cursor && !/^[a-f0-9-]{36}$/.test(cursor)) return res.status(400).json({error:'Invalid cursor'});
    const rows = await sql`
      SELECT id,completed_at,name,email,result_center,result,responses,source,attribution,
             email_status,email_status_at,clicked_at,booked_at,is_test,delivery_note,resend_at,message_id FROM leader_assessments
      WHERE ${cursor}::uuid IS NULL OR (completed_at,id) <
        (SELECT completed_at,id FROM leader_assessments WHERE id=${cursor}::uuid)
      ORDER BY completed_at DESC,id DESC LIMIT 100`;
    let funnel,performance;
    if (!cursor) {
      try {
        funnel = await sql`
          SELECT version, days, COUNT(*)::int AS starts,
            COUNT(completed_at)::int AS completions, COUNT(pdf_clicked_at)::int AS downloads
          FROM leader_funnel CROSS JOIN (VALUES (7),(30),(90),(365)) AS windows(days)
          WHERE started_at >= NOW() - days * INTERVAL '1 day'
          GROUP BY version, days`;
      } catch { funnel = null; }
      try { performance=await readPerformance(sql); } catch { performance=null; }
    }
    return res.status(200).json({rows,funnel,performance,next:rows.length===100 ? rows[99].id : null});
  }

  // Analytics sub-resource
  if (req.query.type === 'analytics') return handleAnalytics(req, res);

  // Segment send sub-resource
  if (req.query.action === 'send') return handleSegmentSend(req, res);

  // Subscriber sub-resource
  if (req.query.type === 'subscribers') {
    if (req.method === 'GET') {
      try {
        const rows = await sql`
          SELECT s.id, s.email, s.name, s.source, s.source_history, s.created_at, s.result_center,
            s.score_heart, s.score_head, s.score_action, s.assessment_version, s.drip_step, s.last_email_sent_at,
            s.attribution_source, s.first_attribution_source, s.landing_page, s.referrer,
            s.utm_source, s.utm_medium, s.utm_campaign, s.utm_term, s.utm_content, s.attribution,
            s.assessment_scores,
            s.notes, s.email_status, s.email_status_at, s.is_unsubscribed, s.lead_status, s.has_booked_call, s.booked_call_at,
            s.assessment_call_clicked_at,
            EXISTS(SELECT 1 FROM contact_submissions c WHERE LOWER(c.email) = LOWER(s.email)) AS has_contact
          FROM subscribers s
          ORDER BY s.created_at DESC
        `;
        return res.status(200).json({ data: rows });
      } catch (err) {
        console.error('subscribers GET error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
    }
    if (req.method === 'PATCH') {
      const { id } = req.query;
      const { prepend_source, prepend_at, attribution_source, notes, lead_status, has_booked_call } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });

      // Set attribution source manually
      if (attribution_source !== undefined) {
        try {
          const val = attribution_source === '' ? null : attribution_source;
          await sql`UPDATE subscribers SET attribution_source = ${val} WHERE id = ${id}`;
          return res.status(200).json({ ok: true });
        } catch (err) {
          console.error('subscribers PATCH attribution error:', err);
          return res.status(500).json({ error: 'Database error' });
        }
      }

      // Save notes
      if (notes !== undefined) {
        try {
          await sql`UPDATE subscribers SET notes = ${notes || null} WHERE id = ${id}`;
          return res.status(200).json({ ok: true });
        } catch (err) {
          console.error('subscribers PATCH notes error:', err);
          return res.status(500).json({ error: 'Database error' });
        }
      }

      // Save lead status
      if (lead_status !== undefined) {
        try {
          const val = lead_status === '' ? null : lead_status;
          await sql`UPDATE subscribers SET lead_status = ${val} WHERE id = ${id}`;
          return res.status(200).json({ ok: true });
        } catch (err) {
          console.error('subscribers PATCH lead_status error:', err);
          return res.status(500).json({ error: 'Database error' });
        }
      }

      // Save booked call
      if (has_booked_call !== undefined || req.body.booked_call_at !== undefined) {
        try {
          let bookedCallAt = null;
          if (req.body.booked_call_at) {
            bookedCallAt = new Date(req.body.booked_call_at).toISOString();
          } else if (has_booked_call) {
            bookedCallAt = new Date().toISOString();
          }
          const hasBooked = has_booked_call !== undefined ? has_booked_call : !!bookedCallAt;
          await sql`UPDATE subscribers SET has_booked_call = ${hasBooked}, booked_call_at = ${bookedCallAt} WHERE id = ${id}`;
          return res.status(200).json({ ok: true });
        } catch (err) {
          console.error('subscribers PATCH booked_call error:', err);
          return res.status(500).json({ error: 'Failed to update booked call status' });
        }
      }

      // Prepend a historical source entry (for backfilling funnel transitions)
      if (!prepend_source) return res.status(400).json({ error: 'prepend_source or attribution_source required' });
      const at = prepend_at || new Date().toISOString();
      try {
        const entry = JSON.stringify({ source: prepend_source, at });
        await sql`
          UPDATE subscribers
          SET source_history = jsonb_build_array(${entry}::jsonb) || COALESCE(source_history, '[]'::jsonb)
          WHERE id = ${id}
        `;
        return res.status(200).json({ ok: true });
      } catch (err) {
        console.error('subscribers PATCH error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
    }
    if (req.method === 'DELETE') {
      const { id } = req.query;
      if (!id) return res.status(400).json({ error: 'id required' });
      try {
        await sql`DELETE FROM subscribers WHERE id = ${id}`;
        return res.status(200).json({ ok: true });
      } catch (err) {
        console.error('subscribers DELETE error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
    }
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (req.method === 'GET') {
    try {
      const rows = await sql`
        SELECT id, name, email, phone, interest, message, is_read, submitted_at,
          attribution_source, first_attribution_source, landing_page, referrer,
          utm_source, utm_medium, utm_campaign, utm_term, utm_content, attribution,
          email_status, email_status_at, lead_status, has_booked_call, booked_call_at
        FROM contact_submissions
        ORDER BY submitted_at DESC
      `;
      return res.status(200).json({ data: rows });
    } catch (err) {
      console.error('contacts GET error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
  }

  if (req.method === 'PUT') {
    const { id, is_read, lead_status, has_booked_call, booked_call_at } = req.body || {};
    if (!id) return res.status(400).json({ error: 'id is required' });

    // Update lead_status
    if (lead_status !== undefined) {
      try {
        const val = lead_status === '' ? null : lead_status;
        await sql`UPDATE contact_submissions SET lead_status = ${val} WHERE id = ${id}`;
        return res.status(200).json({ ok: true });
      } catch (err) {
        console.error('contacts PUT lead_status error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
    }

    // Update has_booked_call / booked_call_at
    if (has_booked_call !== undefined || booked_call_at !== undefined) {
      try {
        let callAt = null;
        if (booked_call_at) {
          callAt = new Date(booked_call_at).toISOString();
        } else if (has_booked_call) {
          callAt = new Date().toISOString();
        }
        const hasBooked = has_booked_call !== undefined ? has_booked_call : !!callAt;
        await sql`UPDATE contact_submissions SET has_booked_call = ${hasBooked}, booked_call_at = ${callAt} WHERE id = ${id}`;
        return res.status(200).json({ ok: true });
      } catch (err) {
        console.error('contacts PUT booked_call error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
    }

    // Update is_read
    try {
      const rows = await sql`
        UPDATE contact_submissions SET is_read = ${is_read} WHERE id = ${id} RETURNING *
      `;
      if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
      return res.status(200).json({ data: rows[0] });
    } catch (err) {
      console.error('contacts PUT error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
  }

  if (req.method === 'DELETE') {
    const { id } = req.body || {};
    if (!id) return res.status(400).json({ error: 'id is required' });
    try {
      await sql`DELETE FROM contact_submissions WHERE id = ${id}`;
      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error('contacts DELETE error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
