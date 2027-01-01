import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {demoDatabase} from './hidden-ceiling-activity-preview.mjs';
import {manageResult,launchStats} from '../api/_hidden-ceiling-launch.js';
import {openResult} from '../api/_hidden-ceiling-result.js';
import {scoreAssessment,ASSESSMENT_FORM} from '../js/hidden-ceiling-core.js';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const storage=new Map();
function visit(url,referrer='',allowed=true){
  const location=new URL('https://www.journeycoach.co/'+url);
  const window={location,addEventListener(){},yjcAnalyticsAllowed:()=>allowed};
  vm.runInNewContext(read('js/attribution.js'),{window,location,URL,URLSearchParams,document:{referrer},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  return window.getYjcAttribution();
}
assert.equal(visit('', '',false),null);
assert.equal(storage.size,0);
visit('?utm_source=linkedin&utm_campaign=newyear');
const second=visit('leaders-hidden-ceiling.html','https://www.journeycoach.co/');
assert.equal(second.source,'linkedin');
assert.equal(second.referral_source,'journeycoach.co');
assert.equal(second.utm_campaign,'newyear');
const next=visit('leaders-hidden-ceiling.html?utm_source=newsletter');
assert.equal(next.first_source,'linkedin');
assert.equal(next.source,'newsletter');
assert.equal(next.utm_campaign,'');
console.log('PASS consent and campaign continuity');
if(process.env.HC_PREVIEW_PGLITE){
  process.env.RESEND_API_KEY='local-only';
  process.env.ADMIN_JWT_SECRET='local-test';
  const {db,sql}=await demoDatabase();
  try {
    for(const [,q] of read('api/_migrate.js').matchAll(/sql`([^`]*leader_assessments[^`]*)`/g))await db.exec(q);
    await db.exec("CREATE TABLE page_visits(page_key TEXT,path TEXT,visitor_key TEXT,visited_at TIMESTAMPTZ)");
    const id=crypto.randomUUID();
    const result=scoreAssessment(Object.fromEntries(ASSESSMENT_FORM.questions.map(q=>[q.id,{most:0,least:1}])));
    await sql`INSERT INTO leader_assessments(id,completed_at,name,email,result_center,result,responses,source,attribution,email_status,message_id)
    VALUES (${id},now()-interval '1 hour','Alex','alex@example.invalid',${result.center},${JSON.stringify(result)}::jsonb,'[]','test','{}','failed','old')`;
    const sent=[];
    class Fake {
      emails={send:async m=>{sent.push(m);return {data:{id:'new'}}}};
      domains={list:async()=>({data:{data:[{name:'journeycoach.co',id:'demo'}]}}),get:async()=>({data:{status:'verified',records:[{record:'SPF',type:'TXT',status:'verified'}]}})};
    }
    const run=async(operation,test)=>{
      const res={status(status){this.code=status;return this},json(value){return {...value,code:this.code}}};
      return manageResult({body:{id,operation,test,email:'wrong@example.invalid'}},res,sql,Fake);
    };
    assert.equal((await run('domain')).domain,'verified');
    assert.equal((await run('test',true)).code,200);
    assert.equal((await run('resend')).code,409);
    assert.equal((await run('test',false)).code,200);
    const attempts=await Promise.all([run('resend'),run('resend')]);
    assert.deepEqual(attempts.map(a=>a.code).sort(),[200,409]);
    assert.equal(sent.length,1);
    assert.equal(sent[0].to,'alex@example.invalid');
    assert.deepEqual(openResult(sent[0].html.match(/tok=([\w-]+)/)[1],process.env.ADMIN_JWT_SECRET),result);
    const [r]=await sql`SELECT * FROM leader_assessments`;
    assert.deepEqual(r.prior_message_ids,['old']);
    await sql`UPDATE leader_assessments SET email_status='bounced',resend_at=NULL`;
    assert.equal((await run('resend')).code,409);
    assert.equal((await launchStats(sql,'2026-01-01')).visits.views,0);
    console.log('PASS local schema, domain check, test exclusion, duplicate resend prevention, private link and bounce guard');
  }finally{await db.close()}
}
