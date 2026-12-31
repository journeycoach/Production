import {readPerformance} from '../api/_hidden-ceiling-activity.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {Readable} from 'node:stream';
import {requireAuth,createToken} from '../api/_auth.js';
process.env.ADMIN_JWT_SECRET='local-report-test';
const sqlCalls=[];
function handler(file) {
  const script=fs.readFileSync(new URL('../api/'+file,import.meta.url),'utf8')
    .replace(/^import .*;$/gm,'').replace('export default async function handler','async function handler')
    .replace('export const config','const config');
  const context=vm.createContext({readPerformance,crypto,Buffer,console,requireAuth,process:{env:{CALENDLY_WEBHOOK_SECRET:'mock'}},
    runMigrations:async()=>{},sql:async(parts,...values)=>{sqlCalls.push([parts.join('?'),values]);return [{name:'Sample'}]}});
  vm.runInContext(script,context);
  return context.handler;
}
const admin=handler('admin/contacts.js');
const res={status(n){this.code=n;return this},json(data){this.body=data},setHeader(k,v){this[k]=v}};
const req={method:'GET',headers:{},query:{type:'leader-assessments'}};
await admin(req,res);
assert.equal(res.code,401);assert.equal(sqlCalls.length,0);
req.headers.authorization='Bearer '+createToken();
await admin(req,res);assert.equal(res.code,200);
assert.match(res['Cache-Control'],/no-store/);assert.match(sqlCalls[0][0],/FROM leader_assessments/);
assert.equal(res.body.rows[0].name,'Sample');
assert.match(sqlCalls[1][0],/FROM leader_funnel/);
assert.match(sqlCalls[1][0],/COUNT\(pdf_clicked_at\)/);
assert.ok(Array.isArray(res.body.funnel));
assert.ok(Array.isArray(res.body.performance));
assert.match(sqlCalls[2][0],/percentile_cont/);
assert.match(sqlCalls[2][0],/48 hours/);
const book=handler('webhooks/calendly.js'),id=crypto.randomUUID();
const raw=JSON.stringify({event:'invitee.created',payload:{email:'Alex@Example.invalid',tracking:{utm_content:'lhc-'+id}}});
const ts=Math.floor(Date.now()/1000);
const sig=crypto.createHmac('sha256','mock').update(ts+'.'+raw).digest('hex');
const booking=Object.assign(Readable.from([Buffer.from(raw)]),{method:'POST',headers:{'calendly-webhook-signature':'t='+ts+',v1='+sig}});
await book(booking,res);
assert.equal(res.code,200);assert.equal(sqlCalls.length,4);assert.match(sqlCalls[3][0],/UPDATE leader_assessments/);
assert.deepEqual(sqlCalls[3][1],[id,'alex@example.invalid']);
console.log('PASS authenticated reporting and tagged booking with no campaign or follow-up');
