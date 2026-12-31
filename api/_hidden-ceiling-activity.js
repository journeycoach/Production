// Allow only aggregate counters, never selections or participant identifiers.
export function validActivity(value) {
  const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  const q=value?.questions;
  return Array.isArray(q) && integer(q.length,1,9) && Object.keys(value).length===4 &&
    integer(value.last,1,q.length) && integer(value.seq,1,2147483647) && typeof value.resumed==='boolean' &&
    q.every(row=>row && Object.keys(row).length===4 && integer(row.ms,0,172800000) &&
      integer(row.visits,1,100000) && typeof row.changed==='boolean' && typeof row.done==='boolean');
}

// Completion can only be supplied by the server after the assessment is saved.
export async function storeActivity(sql,id,version,stats,completed=false) {
  if (!validActivity(stats)) return false;
  await sql`INSERT INTO leader_funnel(attempt,version,activity,last_seen_at,completed_at)
    VALUES (${id},${version},${JSON.stringify(stats)}::jsonb,NOW(),CASE WHEN ${completed} THEN NOW() END)
    ON CONFLICT (attempt) DO UPDATE SET activity=EXCLUDED.activity,
      last_seen_at=NOW(),completed_at=EXCLUDED.completed_at
    WHERE leader_funnel.version=EXCLUDED.version AND leader_funnel.completed_at IS NULL
      AND (EXCLUDED.completed_at IS NOT NULL OR
        (EXCLUDED.activity->>'seq')::int > COALESCE((leader_funnel.activity->>'seq')::int,0))`;
  return true;
}

// Row zero summarizes entire attempts. Rows 1–9 measure one question per attempt.
// Only finished questions contribute durations, including time spent revisiting.
export function readPerformance(sql) {
  return sql`WITH attempts AS (
    SELECT version, started_at, activity, completed_at IS NOT NULL AS finished,
      completed_at IS NULL AND last_seen_at <= NOW()-INTERVAL '48 hours' AS abandoned,
      (activity->>'last')::int AS last_q, (activity->>'resumed')::boolean AS resumed
    FROM leader_funnel WHERE activity IS NOT NULL AND started_at >= NOW()-INTERVAL '365 days'
  ), expanded AS (
    SELECT version, started_at,finished,abandoned,resumed,last_q,q.i AS question,
      (q.rowdata->>'ms')::int AS ms, (q.rowdata->>'done')::boolean AS done,
      (q.rowdata->>'changed')::boolean AS changed, (q.rowdata->>'visits')::int>1 AS revisited
    FROM attempts CROSS JOIN LATERAL jsonb_array_elements(activity->'questions') WITH ORDINALITY q(rowdata,i)
    UNION ALL
    SELECT version,started_at,finished,abandoned,resumed,last_q,0,
      (SELECT SUM((item->>'ms')::int) FROM jsonb_array_elements(activity->'questions') item),
      finished,false,false FROM attempts
  )
  SELECT version,days,question::int AS question,count(*)::int AS reached,
    count(*) FILTER(WHERE done)::int AS answered,
    count(*) FILTER(WHERE abandoned AND (question=0 OR question=last_q))::int AS stopped,
    count(*) FILTER(WHERE resumed)::int AS resumed,
    count(*) FILTER(WHERE changed)::int AS changed,
    count(*) FILTER(WHERE revisited)::int AS revisited,
    round(avg(ms) FILTER(WHERE done))::int AS average,
    round(percentile_cont(0.5) WITHIN GROUP(ORDER BY ms) FILTER(WHERE done))::int AS median
  FROM expanded CROSS JOIN (VALUES (7),(30),(90),(365)) windows(days)
  WHERE started_at >= NOW()-days*INTERVAL '1 day'
  GROUP BY version,days,question ORDER BY version,days,question`;
}
