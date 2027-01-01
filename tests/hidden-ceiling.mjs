import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describeProfile, ASSESSMENT_FORM, scoreAssessment, preferenceCount } from '../js/hidden-ceiling-core.js';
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
  assert.deepEqual(Object.keys(result).sort(),['center','leastScores','mostScores','pressureScores','scores','version']);
  for(const k of keys) assert.equal(result.mostScores[k],choices.filter(x=>x===k).length);
  for (const k of keys) assert.equal(result.pressureScores[k],choices.slice(6).filter(x=>x===k).length);
  const view = resultView(result);
  assert.equal(view.observations.some(x=>x.kind==='pressure'),new Set(choices.slice(6)).size===1);
  assert.equal(view.observations.some(x=>x.kind==='least'),keys.some(k=>result.leastScores[k]>=5 || (result.leastScores[k]>=3 && result.mostScores[k]>=3)));
  const top = Math.max(...Object.values(result.scores));
  const [low,mid] = Object.values(result.scores).sort((a,b)=>a-b);
  const close = keys.filter(k=>top-low<=2 || result.scores[k]===top ||
    (result.scores[k]===mid && top-mid<=2 && 2*mid>top+low));
  assert.equal(result.center,close.length===3?'inconclusive':close.join('_'));
  assert.equal(view.focus.total,27);
  const expectedOrder=[...keys].sort((a,b)=>result.scores[b]-result.scores[a]);
  assert.deepEqual(view.order,expectedOrder);
  assert.deepEqual(view.points,expectedOrder.map(k=>result.scores[k]));
  for (const [i,k] of expectedOrder.entries()) {
    const [,most,middle,least] = view.ranks[i];
    assert.equal(most+middle+least,9);
    assert.equal(result.scores[k],2*most+middle);
    assert.equal(result.scores[k],9+result.mostScores[k]-result.leastScores[k]);
  }
  if(seen.has(result.center)) continue;
  seen.add(result.center);
  const mail=buildResultEmail('<John>',result);
  assert.match(mail,/&lt;John&gt;/);
  assert.match(view.scoring,/Most earns 2 points, Neutral earns 1 and Least earns 0/);
  for (const html of [mail,sectionsHtml(view)]) {
    assert.match(html,/>Neutral<\/th>/);
    assert.doesNotMatch(html.replace(/<[^>]*>/g,' '),/\bmiddle\b/i);
  }
  for(const line of Object.values(view.stretch)) {
    assert.ok(mail.includes(line) && sectionsHtml(view).includes(line));
  }
  assert.ok(view.stretch.practice && view.stretch.prompt.endsWith('?'));
  assert.equal(view.sections.length,4);
  assert.equal(view.points.reduce((a,b)=>a+b),27);
  assert.ok(view.rule && !mail.includes(view.rule) && !mail.includes(view.scoring) && !mail.includes(view.sharesNote) && !mail.includes('Why this result?'));
  assert.ok(mail.includes('<th scope="col" style="padding:10px 3px">Points</th>'));
  for (const [title,copy] of view.sections) {
    assert.ok(mail.includes(title) && sectionsHtml(view).includes(title));
    assert.ok(mail.includes(copy) && sectionsHtml(view).includes(copy));
  }
  assert.match(view.sections[3][1],/\?$/);
  assert.doesNotMatch(mail,/confidence|you reported|past 90 days|recurring ceiling|diagnos/i);
  assert.equal(view.guides.length,1);
  assert.deepEqual(mail.match(/\/assets\/downloads\/[^"]+\.pdf\?v=[a-f0-9]+/g),[view.guides[0].url]);
  if(result.center==='inconclusive'){
    assert.equal(view.guides[0].label,view.label+' leadership guide');
    assert.ok(view.guides[0].url.split('?')[0].endsWith(expectedOrder.join('_')+'.pdf'));
  }
  for(const g of view.guides) assert.ok(fs.existsSync(new URL('..'+g.url,import.meta.url)));
}
assert.equal(seen.size,7);
const sample=scoreAssessment(answersFor(['heart','heart','heart','heart','heart','head','action','action','action']));
assert.equal(sample.center,'heart_action');
assert.match(resultView(sample).focus.detail,/tied at 10 points/);
assert.match(resultView(sample).focus.title,/Heart/);
assert.match(resultView({scores:{head:4,heart:4,action:1}}).focus.detail,/tied/);
assert.match(resultView({scores:{head:4,heart:3,action:2}}).focus.detail,/closely distributed/);
assert.match(resultView({scores:{head:3,heart:3,action:3}}).focus.detail,/each center three times/);
const pick={},status={};
const buttons=['most','least','middle'].flatMap(kind=>[0,1,2].map(index=>({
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
assert.match(status.textContent,/All three ranked/);
assert.equal(buttons[8]['aria-pressed'],'true');
for (const a of buttons) for (const b of buttons) {
  if (a.dataset.index===b.dataset.index || a.dataset.kind===b.dataset.kind) continue;
  const response={};
  bindRanking(container,qs[0],response,()=>{});
  a.onclick();
  assert.equal(bindRanking(container,qs[0],response,()=>{}),false);
  b.onclick();
  assert.equal(a['aria-pressed'],'true');
  assert.equal(b['aria-pressed'],'true');
  for (const swap of buttons) {
    swap.onclick();
    assert.equal(swap['aria-pressed'],'true');
    assert.equal(buttons.filter(btn=>btn['aria-pressed']==='true').length,3);
    assert.deepEqual(Object.keys(response).sort(),['least','most']);
    assert.notEqual(response.most,response.least);
    assert.ok(scoreAssessment({...allHeart,[qs[0].id]:response}));
  }
}
for (const most of keys) for (const least of keys.filter(k=>k!==most)) {
  const r=scoreAssessment(Object.fromEntries(qs.map(q=>[q.id,{
    most:q.options.findIndex(o=>o.center===most),least:q.options.findIndex(o=>o.center===least)
  }])));
  assert.equal(r.center,most);
  assert.equal(r.leastScores[least],9);
  assert.equal(r.scores[least],0);
  assert.equal(r.scores[most],18);
  assert.equal(r.scores[keys.find(k=>k!==most && k!==least)],9);
  assert.deepEqual(resultView(r).ranks.map(row=>row.slice(1)),resultView(r).order.map(k=>k===most?[9,0,0]:k===least?[0,0,9]:[0,9,0]));
}
const secret='test-only-secret';
const token=sealResult(sample,secret);
assert.deepEqual(openResult(token,secret),sample);
assert.equal(openResult(token,'other-secret'),null);
assert.equal(openResult(token.slice(0,10)+(token[10]==='a'?'b':'a')+token.slice(11),secret),null);
assert.throws(()=>sealResult(sample,null));
console.log('PASS 19,683 answer sets, seven profiles, 2/1/0 points, ties, close scores, invalid answers, answer order, guide paths, shared email/page reflections and result tokens.');

const legacy = {...sample, scores:sample.mostScores, center:'heart', version:'hc-2'};
delete legacy.mostScores;
assert.equal(resultView(legacy).focus.center,'heart');
delete legacy.pressureScores;
assert.deepEqual(openResult(sealResult(legacy, secret), secret),legacy);
assert(!resultView(legacy).observations.some(o=>o.kind==='pressure'));
const sameMost = {head:5,heart:1,action:3};
const combined = {scores:sameMost,leastScores:{head:3,heart:5,action:1},pressureScores:{head:0,heart:0,action:3}};
const both = resultView(combined);
assert.deepEqual(both.observations.map(o=>o.kind),['pressure','least']);
const mail = buildResultEmail('Alex',combined);
assert(mail.includes(both.observations[0].text) && !mail.includes(both.observations[1].text));
const spread = resultView({scores:sameMost,leastScores:{head:4,heart:4,action:1},pressureScores:{head:2,heart:0,action:1}});
assert.deepEqual(spread.focus,both.focus);
assert.match(spread.observations[0].title,/varies/);
for(const [head,heart,action,expected] of [[9,9,9,'inconclusive'],[10,9,8,'inconclusive'],[11,9,7,'head'],[12,10,5,'head_heart'],[13,11,3,'head_heart'],[14,12,1,'head_heart']]){
  assert.equal(describeProfile({head,heart,action}).center,expected);
}
assert.equal(describeProfile({head:12,heart:10,action:5},'hc-4').center,'head');
const mixed = resultView({scores:{head:3,heart:1,action:5},leastScores:{head:6,heart:1,action:2}});
assert.match(mixed.observations[0].text,/most natural in 3/);
console.log('PASS observation thresholds, mixed rankings, email priority and prior result links.');

const guideUrls = new Set();
for (const first of keys) for (const second of keys.filter(k=>k!==first)) {
  const third = keys.find(k=>k!==first && k!==second);
  for (const [a,b,c,length] of [[14,8,5,1],[12,10,5,2],[10,9,8,3]]) {
    const scores = {[first]:a,[second]:b,[third]:c};
    const v = resultView({scores});
    const expected = [first,second,third].slice(0,length).map(k=>k[0].toUpperCase()+k.slice(1)).join(' + ');
    assert.equal(v.label,expected);
    assert.equal(v.guides[0].label,expected+' leadership guide');
    assert.ok(fs.existsSync(new URL('..'+v.guides[0].url,import.meta.url)));
    guideUrls.add(v.guides[0].url);
  }
}
assert.equal(guideUrls.size,15);
const comparison = {scores:{head:8,heart:10,action:9},mostScores:{head:3,heart:3,action:3},
  leastScores:{head:4,heart:2,action:3},pressureScores:{head:3,heart:0,action:0}};
const preview=resultView(comparison);
assert.equal(preview.focus.shares,'Heart 37% · Action 33% · Head 30%');
assert.equal(preview.observations[0].title,'Heart overall, Head under pressure');
assert.ok(buildResultEmail('Alex',comparison).includes(preview.observations[0].title));
assert.equal(resultView({...comparison,scores:{action:9,heart:9,head:9}}).observations[0].contrast,false);
assert.equal(resultView({...comparison,pressureScores:{head:0,heart:3,action:0}}).observations[0].contrast,false);
console.log('PASS ordered titles, 15 PDF variants and pressure contrast.');

const evenResult={scores:{head:9,heart:9,action:9},mostScores:{head:3,heart:3,action:3},leastScores:{head:3,heart:3,action:3}};
assert.match(resultView(evenResult).observations[0].text,/all three centers/);
assert.match(resultView({scores:{head:8,heart:9,action:10},mostScores:{head:3,heart:4,action:2},leastScores:{head:4,heart:4,action:1}}).observations.find(o=>o.kind==='least').text,/Head and Heart/);
assert.equal(openResult(sealResult(sample,secret,Date.now()-31*86400000),secret),null);
assert.deepEqual(openResult(sealResult(sample,secret,Date.now()-29*86400000),secret),sample);
console.log('PASS mixed ties, versioned guides and private link lifetime');
