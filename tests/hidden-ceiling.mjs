import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ASSESSMENT_FORM, scoreAssessment, preferenceCount } from '../js/hidden-ceiling-core.js';
import { resultView, buildResultEmail, sectionsHtml } from '../js/hidden-ceiling-presentation.js';
import { sealResult, openResult } from '../api/_hidden-ceiling-result.js';
const qs = ASSESSMENT_FORM.questions;
const keys = ['head','heart','action'];
assert.equal(preferenceCount,9);
assert.deepEqual(qs.map(q=>q.id), Array.from({length:9},(_,i)=>'q'+(i+1)));
for (const q of qs) assert.deepEqual(q.options.map(o=>o.center).sort(), [...keys].sort());
for (const k of keys) for(let i=0;i<3;i++) assert.equal(qs.filter(q=>q.options[i].center===k).length,3);
for (let i=0;i<9;i+=3) {
  const group=qs.slice(i,i+3);
  assert.equal(new Set(group.map(q=>q.section)).size,1);
  for (let j=0;j<3;j++) assert.deepEqual(group.map(q=>q.options[j].center).sort(),[...keys].sort());
}
assert.equal(new Set(qs.map(q=>q.section)).size,3);
import { bindRanking } from '../js/hidden-ceiling-ranking.js';
const rank=most=>({most,least:(most+1)%3});
const answersFor = choices => Object.fromEntries(qs.map((q,i)=>[q.id,rank(q.options.findIndex(o=>o.center===choices[i]))]));
const allHeart = answersFor(Array(9).fill('heart'));
for (const q of qs) {
  const partial={...allHeart}; delete partial[q.id]; assert.equal(scoreAssessment(partial),null);
  for(const value of [null,undefined,-1,3,1.5,'0',true,{},0,{most:1},{least:2},{most:0,least:0},{most:2,least:3},{most:'1',least:0},'length','__proto__']) assert.equal(scoreAssessment({...allHeart,[q.id]:value}),null);
}
for (const bad of [null,[],{}, {...allHeart,q10:1}]) assert.equal(scoreAssessment(bad),null);
const seen = new Set();
for(let n=0;n<3**9;n++){
  const choices = qs.map((_,i)=>keys[Math.floor(n/3**i)%3]);
  const result = scoreAssessment(answersFor(choices));
  assert.deepEqual(Object.keys(result).sort(),['center','leastScores','scores','version']);
  for(const k of keys) assert.equal(result.scores[k],choices.filter(x=>x===k).length);
  const view = resultView(result);
  const top = Math.max(...Object.values(result.scores));
  const close = keys.filter(k=>top-result.scores[k]<=1);
  assert.equal(result.center,close.length===3?'inconclusive':close.join('_'));
  assert.equal(view.focus.total,9);
  if(seen.has(result.center)) continue;
  seen.add(result.center);
  const mail=buildResultEmail('<John>',result);
  assert.match(mail,/&lt;John&gt;/);
  assert.equal(view.sections.length,4);
  for (const [title,copy] of view.sections) {
    assert.ok(mail.includes(title) && sectionsHtml(view).includes(title));
    assert.ok(mail.includes(copy) && sectionsHtml(view).includes(copy));
  }
  assert.match(view.sections[3][1],/\?$/);
  assert.doesNotMatch(mail,/confidence|you reported|past 90 days|recurring ceiling|diagnos/i);
  assert.equal(view.guides.length,1);
  assert.deepEqual(mail.match(/\/assets\/downloads\/[^"]+\.pdf/g),[view.guides[0].url]);
  if(result.center==='inconclusive'){
    assert.equal(view.guides[0].label,'Head + Heart + Action leadership guide');
    assert.equal(view.guides[0].url,'/assets/downloads/hidden_ceiling_head_heart_action.pdf');
  }
  for(const g of view.guides) assert.ok(fs.existsSync(new URL('..'+g.url,import.meta.url)));
}
assert.equal(seen.size,7);
const sample=scoreAssessment(answersFor(['heart','heart','heart','heart','heart','head','action','action','action']));
assert.equal(sample.center,'heart');
assert.match(resultView(sample).focus.detail,/5 of 9 situations \(56% of your Most selections\)/);
assert.match(resultView(sample).focus.title,/Heart/);
assert.match(resultView({scores:{head:4,heart:4,action:1}}).focus.detail,/tied/);
assert.match(resultView({scores:{head:4,heart:3,action:2}}).focus.detail,/one choice/);
assert.match(resultView({scores:{head:3,heart:3,action:3}}).focus.detail,/No single focus/);
const pick={},status={};
const buttons=['most','least'].flatMap(kind=>[0,1,2].map(index=>({
  dataset:{kind,index:String(index)},setAttribute(k,v){this[k]=v}
})));
const container={querySelectorAll:()=>buttons,querySelector:()=>status};
let ready;
const restore=()=>bindRanking(container,qs[0],pick,v=>{ready=v});
assert.equal(restore(),false);
buttons[0].onclick();
assert.equal(restore(),false);
assert.equal(buttons[0]['aria-pressed'],'true');
buttons[3].onclick();
assert.deepEqual(pick,{least:0});
assert.equal(ready,false);
buttons[1].onclick();
assert.equal(ready,true);
assert.equal(restore(),true);
assert.equal(status.textContent,'Middle choice: '+qs[0].options[2].text);
buttons[1].onclick();
assert.equal(ready,false);
for (const most of keys) for (const least of keys.filter(k=>k!==most)) {
  const r=scoreAssessment(Object.fromEntries(qs.map(q=>[q.id,{
    most:q.options.findIndex(o=>o.center===most),least:q.options.findIndex(o=>o.center===least)
  }])));
  assert.equal(r.center,most);
  assert.equal(r.leastScores[least],9);
  assert.deepEqual(resultView(r).ranks.map(row=>row.slice(1)),keys.map(k=>k===most?[9,0,0]:k===least?[0,0,9]:[0,9,0]));
}
const secret='test-only-secret';
const token=sealResult(sample,secret);
assert.deepEqual(openResult(token,secret),sample);
assert.equal(openResult(token,'other-secret'),null);
assert.equal(openResult(token.slice(0,10)+(token[10]==='a'?'b':'a')+token.slice(11),secret),null);
assert.throws(()=>sealResult(sample,null));
console.log('PASS 19,683 answer sets, seven profiles, 5/9 = 56%, ties, close scores, invalid answers, answer order, guide paths, shared email/page reflections and result tokens.');
