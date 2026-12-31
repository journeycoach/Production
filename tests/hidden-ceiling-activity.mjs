import assert from 'node:assert/strict';
import {questionTimer} from '../js/hidden-ceiling-activity.js';
import {validActivity,storeActivity} from '../api/_hidden-ceiling-activity.js';
import {VERSION} from '../js/hidden-ceiling-core.js';
import {demoDatabase} from './hidden-ceiling-activity-preview.mjs';

let now=0;
const clock=questionTimer(null,()=>now);
clock.enter(1);
now=70000;
clock.visible(false);
now+=20000;
clock.visible(true);
now+=1500;
clock.advance();
clock.enter(2);
const early=clock.snapshot();
assert.equal(early.questions[0].ms,61500);
assert(validActivity(early));
assert(!validActivity({...early,email:'test@example.invalid'}));
assert(!validActivity({...early,questions:early.questions.map(q=>({...q,answer:'head'}))}));
const restored=questionTimer(early,()=>now);
restored.enter(2);
now+=2000;
restored.enter(1);
restored.edit();
now+=3000;
const next=restored.snapshot();
assert(next.resumed && next.questions[0].changed);
assert.deepEqual(next.questions.map(q=>[q.visits,q.ms]),[[2,64500],[1,2000]]);
if(process.env.HC_PREVIEW_PGLITE){
  const {sql,report,db}=await demoDatabase();
  try {
    const id=crypto.randomUUID();
    const row=async question=>(await report()).performance.find(r=>r.days===30 && r.question===question);
    await sql`INSERT INTO leader_funnel(attempt,version,completed_at) VALUES (${crypto.randomUUID()},${VERSION},NOW())`;
    assert.equal(await row(0),undefined);
    await storeActivity(sql,id,VERSION,early);
    assert.equal((await row(0)).reached,1);
    assert.equal((await row(0)).stopped,0);
    await sql`UPDATE leader_funnel SET last_seen_at=NOW()-INTERVAL '49 hours' WHERE attempt=${id}`;
    await storeActivity(sql,id,VERSION,early);
    assert.equal((await row(2)).stopped,1);
    assert.equal((await row(2)).average,null);
    assert.equal((await row(1)).stopped,0);
    await storeActivity(sql,id,VERSION,next);
    await storeActivity(sql,id,VERSION,early);
    assert.equal((await row(0)).stopped,0);
    assert.equal((await row(1)).median,64500);
    for(let i=2;i<=9;i++){restored.enter(i);restored.advance();}
    await storeActivity(sql,id,VERSION,restored.snapshot(),true);
    await storeActivity(sql,id,VERSION,restored.snapshot());
    assert.equal((await row(0)).answered,1);
    assert.equal((await row(0)).average,66500);
  } finally {await db.close();}
}
console.log('Question activity checks passed');
