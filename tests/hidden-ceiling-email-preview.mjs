import fs from 'node:fs';
import {ASSESSMENT_FORM,scoreAssessment} from '../js/hidden-ceiling-core.js';
import {buildResultEmail,resultView} from '../js/hidden-ceiling-presentation.js';
const samples=[[5,3,1],[1,5,3],[3,1,5],[4,4,1],[4,1,4],[1,4,4],[3,3,3]].map(([head,heart,action])=>{
  const sequence=['head','heart','action'].flatMap((key,i)=>Array([head,heart,action][i]).fill(key));
  const answers=Object.fromEntries(ASSESSMENT_FORM.questions.map((q,i)=>{
    const most=q.options.findIndex(o=>o.center===sequence[i]);
    return [q.id,{most,least:(most+1+i%2)%3}];
  }));
  const result=scoreAssessment(answers);
  return {title:resultView(result).focus.title,html:buildResultEmail('Alex',result,'#example')};
});
const preview=`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8">
<title>Local results email preview</title><style>body{background:#f4f1ea;margin:0;font:15px system-ui;color:#163d36}header{padding:12px;text-align:center}select{font:inherit;max-width:100%;padding:6px}iframe{border:0;width:100%;display:block}</style>
<header>Local email preview · Sample data · Links disabled<br><select aria-label="Sample outcome"></select></header>
<iframe title="Results email" sandbox="allow-same-origin"></iframe>
<script>
const samples=${JSON.stringify(samples)}, menu=document.querySelector('select'), frame=document.querySelector('iframe');
samples.forEach((s,i)=>menu.add(new Option(s.title,i)));
function size(){frame.style.height=frame.contentDocument.body.offsetHeight+'px'}
frame.onload=()=>{frame.contentDocument.onclick=e=>e.preventDefault();size()};
window.onresize=size;
menu.onchange=()=>frame.srcdoc=samples[menu.value].html;
menu.onchange();
</script></html>`;
fs.writeFileSync(new URL('../docs/Hidden-Ceiling-Email-Review.html',import.meta.url),preview);
