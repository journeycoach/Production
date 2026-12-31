// Regenerate the offline editorial walkthrough from the participant modules.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const moduleText = name => fs.readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8')
  .replace(/^import .*;$/gm,'').replace(/^export /gm,'');
const script = moduleText('hidden-ceiling-core') + '\n' + moduleText('hidden-ceiling-presentation') + '\n' + moduleText('hidden-ceiling-ranking') + `
const root=document.getElementById('review');
let index=0, answers={};
const examples=[[1,5,3],[5,1,3],[1,2,6],[4,4,1],[4,1,4],[1,4,4],[3,3,3],[4,3,2]];
function show(r){
  const v=resultView(r);
  root.innerHTML='<h1 tabindex="-1">Your leadership focus</h1><h2>'+v.focus.title+'</h2><p>'+v.focus.detail+'</p><strong>'+v.focus.counts+'</strong><p>'+v.limitation+'</p>'+sectionsHtml(v)+'<p><a href="..'+v.guides[0].url+'">'+v.guides[0].label+' (PDF)</a></p><button id="return">Review answers</button>';
  document.getElementById('return').onclick=render;
  root.querySelector('h1').focus();
}
function render(){
  const q=ASSESSMENT_FORM.questions[index];
  root.innerHTML='<p>Question '+(index+1)+' of 9 · '+q.section+'</p><h1 id="prompt" tabindex="-1">'+q.title+'</h1><p>'+(index===0?ASSESSMENT_FORM.intro.copy:'Choose one Most natural and one Least natural response.')+'</p><form>'+rankingCards(q)+'<button type="button" id="back" '+(index?'':'disabled')+'>Back</button> <button type="submit">'+(index===8?'See my result':'Continue')+'</button></form>';
  document.getElementById('back').onclick=()=>{if(index){index--;render()}};
  const form=root.querySelector('form');
  const next=root.querySelector('[type=submit]');
  next.disabled=!bindRanking(form,q,answers[q.id]??={},complete=>{next.disabled=!complete});
  form.onsubmit=e=>{e.preventDefault();if(next.disabled)return;if(index===8)show(scoreAssessment(answers));else{index++;render()}};
  root.querySelector('h1').focus();
}
document.getElementById('samples').innerHTML=examples.map(([head,heart,action],i)=>{
  const v=resultView({scores:{head,heart,action}});
  return '<button data-i="'+i+'">'+v.focus.title+' ('+[head,heart,action].join('/')+')</button>';
}).join('');
document.getElementById('samples').onclick=e=>{
  const row=examples[e.target.dataset.i];if(!row)return;
  const [head,heart,action]=row;
  show({scores:{head,heart,action}});
};
document.getElementById('restart').onclick=()=>{index=0;answers={};render()};
render();`;
const page = fs.readFileSync(new URL('../leaders-hidden-ceiling.html',import.meta.url),'utf8');
const about = page.match(/<details open class="about">[\s\S]*?<\/div>([\s\S]*?)<\/details>/)[1]
  .replace(/<svg[\s\S]*?<\/svg>/g,'').trim();
assert.ok(about.includes('Your Head Center') && about.includes('all three centers'));
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hidden Ceiling | Offline review</title>
<style>body{font:17px/1.55 system-ui;color:#233837;background:#f6f3ec;margin:auto;max-width:750px;padding:4vw}main,details{background:white;padding:clamp(16px,4vw,40px);border-radius:14px;margin:18px 0}h1,h2{font-family:Georgia,serif;line-height:1.2}h1{font-size:clamp(26px,5vw,36px)}h2{font-size:23px}section{border-top:1px solid #dcd7c9;margin-top:24px}label,button{cursor:pointer;font:inherit;border-radius:8px;padding:14px;margin:8px 0}label{display:flex;gap:12px;align-items:baseline;border:1px solid #a6b6af}label:has(:checked){background:#e2efe9}button{color:white;background:#224744;border:0}button:disabled{opacity:.45}summary{cursor:pointer;font-weight:600}#samples button{display:block;text-align:left;width:100%}input{accent-color:#224744}label:focus-within,button:focus-visible{outline:3px solid #97630f}.hc-choice{border:1px solid #a6b6af;padding:12px;margin:10px 0;border-radius:8px}
${fs.readFileSync(new URL('../css/hidden-ceiling-ranking.css',import.meta.url),'utf8')}</style></head>
<body><strong>YOUR JOURNEY COACH</strong> · Offline review<h1>The Leader’s Hidden Ceiling Assessment</h1><p>Try the nine questions or open a sample result. Your choices stay in this window.</p><details><summary>About this assessment</summary>${about}</details><details><summary>Compare sample results</summary><p>Counts appear in Head / Heart / Action order.</p><div id="samples"></div></details><main id="review"></main><button id="restart">Start over</button><script>${script}</script></body></html>`;
const elements={};
const get=id=>elements[id]??={focus(){},querySelector:get,querySelectorAll:()=>[]};
const context=vm.createContext({document:{getElementById:get}});
vm.runInContext(script,context);
assert.match(get('review').innerHTML,/Question 1 of 9/);
for(let i=0;i<8;i++){
  get('samples').onclick({target:{dataset:{i}}});
  assert.match(get('review').innerHTML,/A question to begin your exploration/);
}
get('restart').onclick();
assert.match(get('review').innerHTML,/Question 1 of 9/);
fs.writeFileSync(new URL('../docs/Hidden-Ceiling-Review.html',import.meta.url),html);
console.log('PASS offline review generation, initial question, eight examples and restart');
