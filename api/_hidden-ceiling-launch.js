import {sealResult} from './_hidden-ceiling-result.js';
import {buildResultEmail} from '../js/hidden-ceiling-presentation.js';

// Launch aggregates never join an anonymous attempt to a participant.
export async function launchStats(sql, since) {
  const [visits] = await sql`SELECT count(*)::int AS views,
    count(DISTINCT visitor_key)::int AS visitors FROM page_visits
    WHERE page_key='assessment' AND path='/leaders-hidden-ceiling.html'
    AND visited_at >= ${since}::timestamptz`;
  const activity = await sql`SELECT version,count(*)::int AS starts,
    count(completed_at)::int AS completions,count(pdf_clicked_at)::int AS downloads
    FROM leader_funnel WHERE started_at >= ${since}::timestamptz GROUP BY version`;
  return {visits,activity};
}

export async function manageResult(req,res,sql,Resend) {
  const {id,operation,test}=req.body || {};
  const fail=(status,error)=>res.status(status).json({error});
  if(operation==='domain'){
    if(!process.env.RESEND_API_KEY)return fail(503,'Sender check unavailable.');
    try {
      const client=new Resend(process.env.RESEND_API_KEY);
      const list=await client.domains.list();
      const domain=list.data?.data?.find(item=>item.name==='journeycoach.co');
      if(!domain)return fail(503,'Sender domain unavailable. Check read access in Resend.');
      const {data}=await client.domains.get(domain.id);
      if(!data) return fail(503,'No domain status returned.');
      return res.status(200).json({domain:data.status,records:data.records
        .filter(r=>['SPF','DKIM'].includes(r.record)).map(r=>[r.record,r.type,r.status].join(' '))});
    } catch {return fail(503,'Sender check unavailable. Review Resend settings.');}
  }
  if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return fail(400,'Invalid record.');
  if(operation==='test' && typeof test==='boolean') {
    const rows=await sql`UPDATE leader_assessments SET is_test=${test} WHERE id=${id} RETURNING id`;
    return rows.length ? res.status(200).json({ok:true}) : fail(404,'Record unavailable.');
  }
  if(operation!=='resend') return fail(400,'Unknown operation.');
  if(!process.env.RESEND_API_KEY || !process.env.ADMIN_JWT_SECRET) return fail(503,'Email service unavailable.');
  // Reserve one send atomically. Never accept a recipient, address change or message from the client.
  const [row]=await sql`UPDATE leader_assessments SET resend_at=now()
    WHERE id=${id} AND NOT is_test AND email_status IN ('failed','delivered','sent','opened','clicked')
    AND (resend_at IS NULL OR resend_at < NOW()-interval '5 minutes')
    AND completed_at < NOW()-interval '1 minute'
    RETURNING name,email,result,message_id,resend_at`;
  if(!row) return fail(409,'Check the delivery status and wait five minutes between resends. Test, pending, bounced, suppressed and complaint records cannot be resent.');
  const url=new URL(process.env.CALENDLY_URL || 'https://calendly.com/johnpaine/alignment-call');
  url.searchParams.set('utm_content','lhc-'+id);
  url.searchParams.set('utm_medium','results_email');
  const token=sealResult(row.result,process.env.ADMIN_JWT_SECRET);
  let sent;
  try {
    sent=await new Resend(process.env.RESEND_API_KEY).emails.send({
      from:'John Paine | Your Journey Coach <hello@journeycoach.co>',to:row.email,
      subject:'Your Hidden Ceiling assessment results and guide',
      html:buildResultEmail(row.name.trim().split(/\s+/)[0],row.result,url.href,token)
    });
    if(!sent?.data?.id || sent.error) throw Error();
  } catch {
    return fail(502,'Resend could not be confirmed. Check the email provider before retrying.');
  }
  const updated=await sql`UPDATE leader_assessments SET
    prior_message_ids=array_append(prior_message_ids,message_id),
    message_id=${sent.data.id}, email_status='sent',email_status_at=now(),delivery_note=NULL
    WHERE id=${id} AND email_status NOT IN ('bounced','complained','suppressed') RETURNING id`;
  if(!updated.length) return fail(409,'Message accepted but status changed. Review the provider log.');
  return res.status(200).json({ok:true});
}
