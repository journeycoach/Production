import {validActivity,storeActivity} from '../api/_hidden-ceiling-activity.js';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { getGuide, ASSESSMENT_FORM, VERSION, configSignature, scoreAssessment } from '../js/hidden-ceiling-core.js';
import { buildResultEmail } from '../js/hidden-ceiling-presentation.js';
import { sealResult, openResult } from '../api/_hidden-ceiling-result.js';
const source=fs.readFileSync(new URL('../api/contact.js',import.meta.url),'utf8')
  .replace(/^import .*;\n/gm,'').replace('export default async function handler','async function handler').replace('export function getResultMetaConfig','function getResultMetaConfig');
const metrics=[];let failMetrics=false;
let updates=[],storageFailure=false,writes=[],emails=[],captchaCalls=0, emailFailure=false, captchaValid=true;
const context=vm.createContext({
  validActivity,storeActivity,console:{warn(){},error(){},log(){}}, crypto, Buffer, URL, URLSearchParams, VERSION, ASSESSMENT_FORM, configSignature, scoreAssessment, buildResultEmail, sealResult, openResult,
  process:{env:{ADMIN_JWT_SECRET:'unit-test-key', RESEND_API_KEY:'mock', CALENDLY_URL:'https://example.com/call'}},
  runMigrations:async()=>{},
  sql:async (parts,...values)=>{
    const query=parts.join('?');
    if(query.includes('rate_limit_disabled'))return [{setting_value:'true'}];
    if(query.includes('leader_funnel')){
      if(failMetrics)throw Error('metrics offline');
      metrics.push({query,values});return [];
    }
    if(query.includes('FROM leader_assessments WHERE submission_id')){
      const prior=writes.find(w=>w.values[8]===values[3]);
      if(!prior)return [];
      return [{id:prior.values[0],email_status:'sent',completed_at:new Date(),
        matches:prior.values[2]===values[0] && prior.values[1]===values[1] && prior.values[5]===values[2]}];
    }
    if(query.includes('INSERT INTO leader_assessments')){
      if(values[8] && writes.some(w=>w.values[8]===values[8]))return [];
      if(storageFailure)throw Error('offline');
      writes.push({query,values});return [{id:values[0]}];
    }
    if(query.includes('UPDATE leader_assessments')){updates.push({query,values});return [{id:values.at(-1)}];}
    throw Error('Unexpected DB access: '+query);
  },
  Resend:class {emails={send:async message=>{emails.push(message);return emailFailure?{error:{message:'mock failure'}}:{data:{id:'mock'}};}};},
  fetch:async()=>{captchaCalls++;return {json:async()=>({success:captchaValid})};}
});
vm.runInContext(source,context);
async function request(method,body={},query={}) {
  const res={setHeader(){},status(code){this.code=code;return this;},json(data){this.body=data;return this;}};
  await context.handler({method,body,query,headers:{}},res);
  return res;
}
const rank=most=>({most,least:(most+1)%3});
const answers=Object.fromEntries(ASSESSMENT_FORM.questions.map(q=>[q.id,rank(q.options.findIndex(o=>o.center==='heart'))]));

const payload={action:'hidden_ceiling',name:'Sample Leader',email:'sample@example.invalid',answers,assessment_version:VERSION,config_sig:configSignature(),'cf-turnstile-response':'test'};
assert.equal((await request('POST',{...payload,assessment_version:undefined})).code,409);
assert.equal((await request('POST',{...payload,config_sig:'old'})).code,409);
assert.equal((await request('POST',{...payload,answers:{...answers,q9:null}})).code,400);
assert.equal(writes.length,0);assert.equal(emails.length,0);assert.equal(captchaCalls,0);
captchaValid=false;
assert.equal((await request('POST',payload)).code,400);
assert.equal(writes.length,0);assert.equal(emails.length,0);
captchaValid=true;
const tracking={analyticsConsent:true,analyticsAttempt:crypto.randomUUID()};
const event={action:'hc_metrics',event:'start',assessment_version:VERSION,...tracking};
for(const bad of [{event:'complete'},{analyticsConsent:false},{analyticsAttempt:'bad'},{assessment_version:'old'}])
  assert.equal((await request('POST',{...event,...bad})).code,400);
assert.equal(metrics.length,0);
assert.equal((await request('POST',event)).code,200);
assert.match(metrics.at(-1).query,/ON CONFLICT .* DO NOTHING/);
const response=await request('POST',{...payload,...tracking});
assert.match(metrics.at(-1).query,/completed_at IS NULL/);
assert.equal((await request('POST',{...event,event:'pdf'})).code,200);
assert.match(metrics.at(-1).query,/completed_at IS NOT NULL AND pdf_clicked_at IS NULL/);
assert.ok(metrics.every(m=>m.values.every(v=>v===VERSION || v===tracking.analyticsAttempt)));
const metricCount=metrics.length;
assert.equal(response.code,200);assert.equal(response.body.emailSent,true);
assert.equal(response.body.result.center,'heart');
assert.equal(writes.length,1);assert.equal(emails.length,1);
assert.equal(writes[0].values[3],'heart');assert.equal(JSON.parse(writes[0].values[4]).scores.heart,18);
assert.equal(JSON.parse(writes[0].values[4]).version,VERSION);
assert.equal(JSON.parse(writes[0].values[5]).length,9);
assert.equal(updates[0].values[1],'sent');
assert.ok(emails[0].html.includes('lhc-'+writes[0].values[0]));
assert.ok(emails[0].html.includes('View My Full Results'));
assert.ok(emails[0].html.includes('tok='+response.body.resultToken));
const click={action:'track_click',email:payload.email,clickToken:response.body.clickToken};
assert.equal((await request('POST',click)).code,200);
assert.equal(updates.at(-1).values[0],writes[0].values[0]);
assert.equal((await request('POST',{...click,email:'different@example.invalid'})).code,401);
assert.equal(emails[0].subject,'Your Hidden Ceiling assessment results and guide');
assert.match(emails[0].html,/Sample, your leadership focus is/);
assert.match(emails[0].html,/Schedule an Alignment Call/);
assert.match(emails[0].html,/Where your attention goes/);
assert.match(emails[0].html,/Where a Hidden Ceiling may emerge/);
assert.match(emails[0].html,/Heart 67%/);
assert.match(emails[0].html,/How you ranked/);
const verified=await request('GET',{}, {action:'verify_result_v2',token:response.body.resultToken});
assert.equal(verified.body.valid,true);
assert.deepEqual(verified.body.result,response.body.result);
assert.equal((await request('GET',{}, {action:'verify_result_v2',token:'bad'})).body.valid,false);
emailFailure=true;
const failed=await request('POST',payload);
assert.equal(failed.code,200);assert.equal(failed.body.emailSent,false);assert.ok(failed.body.resultToken);
const even=Object.fromEntries(ASSESSMENT_FORM.questions.map((q,i)=>[q.id,{most:q.options.findIndex(o=>o.center===['head','heart','action'][i%3]),least:q.options.findIndex(o=>o.center===['heart','action','head'][i%3])}]));
emailFailure=false;
const tie=await request('POST',{...payload,answers:even});
assert.equal(tie.body.result.center,'inconclusive');assert.equal(tie.body.emailSent,true);
assert.deepEqual(emails.at(-1).html.match(/\/assets\/downloads\/[^"]+\.pdf\?v=[a-f0-9]+/g),[getGuide('inconclusive').url]);
assert.equal(new Set(writes.map(w=>w.values[0])).size,3);
assert.ok(updates.some(u=>u.values[1]==='failed'));
assert.equal(metrics.length,metricCount);
failMetrics=true;
assert.equal((await request('POST',{...payload,...tracking})).body.emailSent,true);
failMetrics=false;
storageFailure=true;
assert.equal((await request('POST',{...payload,...tracking})).code,503);
assert.equal(emails.length,4);assert.equal(metrics.length,metricCount);
console.log('PASS: actual contact route with mocked CAPTCHA, database and email: invalid/stale answers rejected, focus-only copy, versioned storage, authenticated result, email failure and tie.');

storageFailure=false;
const retry={...payload,submissionId:crypto.randomUUID()};
const countBefore=writes.length, sentBefore=emails.length;
const pair=await Promise.all([request('POST',retry),request('POST',retry)]);
for (const r of [...pair,await request('POST',retry)]) {
  assert.equal(r.code,200);
  assert.equal(openResult(r.body.resultToken,'unit-test-key').center,'heart');
  assert.equal(r.body.clickToken.split('.')[0],writes.at(-1).values[0]);
}
assert.equal((await request('POST',{...retry,email:'different@example.invalid'})).code,409);
assert.equal((await request('POST',{...retry,answers:even})).code,409);
assert.equal(writes.length,countBefore+1);
assert.equal(emails.length,sentBefore+1);
console.log('PASS repeated and concurrent requests create one result and send one email.');

const limits=[];
context.sql=async(parts,...values)=>{
  const query=parts.join('?');
  if(query.includes('rate_limit_disabled'))return [];
  if(query.includes('COUNT(*)'))return [{count:limits.shift()}];
  return [];
};
async function rate(ip,person) {
  limits.push(ip);
  if(ip<120) limits.push(person);
  return (await context.enforceSubmissionRateLimit({headers:{}},'hidden_ceiling','demo@example.invalid',
    {maxPerHour:120,maxPerDayPerEmail:6})).allowed;
}
assert.equal(await rate(119,5),true);
assert.equal(await rate(120,0),false);
assert.equal(await rate(30,6),false);
console.log('PASS shared network and individual email limits.');
