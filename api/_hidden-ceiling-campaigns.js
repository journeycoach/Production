// A tagged landing and its anonymous attempt share a random UUID. Never join to participants.
export async function ensureCampaignFields(sql) {
  await sql`ALTER TABLE page_visits
    ADD COLUMN IF NOT EXISTS hc_landing UUID,
    ADD COLUMN IF NOT EXISTS hc_channel TEXT,
    ADD COLUMN IF NOT EXISTS hc_campaign TEXT,
    ADD COLUMN IF NOT EXISTS hc_content TEXT`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS page_visits_hc_landing ON page_visits(hc_landing)
    WHERE hc_landing IS NOT NULL`;
}

export function campaignLanding(body) {
  const tag = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_. -]{0,79}$/i.test(value)
    ? value.trim().toLowerCase() : '';
  const source = tag(body.source);
  const channel = source === 'linkedin' ? 'LinkedIn' : ['newsletter','email'].includes(source) ? 'Email' : '';
  if (body.pageKey !== 'assessment' || body.path !== '/leaders-hidden-ceiling.html' ||
      body.analyticsConsent !== true || !channel || typeof body.landing !== 'string' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.landing)) return null;
  return {id:body.landing,channel,campaign:tag(body.campaign),content:tag(body.content)};
}

export async function recordLanding(sql, visitor, landing) {
  await sql`INSERT INTO page_visits(page_key,path,visitor_key,hc_landing,hc_channel,hc_campaign,hc_content)
    VALUES ('assessment','/leaders-hidden-ceiling.html',${visitor},${landing.id},${landing.channel},${landing.campaign},${landing.content})
    ON CONFLICT DO NOTHING`;
}

// Cohort by arrival date. Collapse repeat visits separately at every reporting level.
export async function campaignStats(sql, from, through) {
  return sql`WITH browsers AS (
    SELECT hc_campaign AS campaign,hc_channel AS channel,hc_content AS content,visitor_key,
      count(*) AS views, bool_or(f.attempt IS NOT NULL) AS started,
      bool_or(f.completed_at IS NOT NULL) AS finished,
      bool_or(f.pdf_clicked_at IS NOT NULL) AS guide,
      max(coalesce(f.last_seen_at,f.started_at)) AS last_seen
    FROM page_visits v LEFT JOIN leader_funnel f ON f.attempt=v.hc_landing
    WHERE v.hc_landing IS NOT NULL AND v.visitor_key IS NOT NULL
      AND v.visited_at >= ${from}::timestamptz AND v.visited_at < ${through}::timestamptz
      AND v.visited_at >= now()-interval '365 days'
    GROUP BY GROUPING SETS (
      (visitor_key),(visitor_key,hc_channel),(visitor_key,hc_campaign),
      (visitor_key,hc_campaign,hc_channel),(visitor_key,hc_campaign,hc_channel,hc_content)
    )
  )
  SELECT campaign,channel,content,sum(views)::int AS views,count(*)::int AS visitors,
    count(*) FILTER (WHERE started)::int AS starts,
    count(*) FILTER (WHERE finished)::int AS completions,
    count(*) FILTER (WHERE guide AND finished)::int AS guides,
    count(*) FILTER (WHERE started AND NOT finished AND last_seen <= now()-interval '48 hours')::int AS abandoned
  FROM browsers GROUP BY campaign,channel,content ORDER BY campaign,channel,content`;
}
