// Create a standalone local review using the actual report and fictional attempts.
import fs from 'node:fs';
import {ASSESSMENT_FORM,scoreAssessment} from '../js/hidden-ceiling-core.js';
const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const panel=read('admin/subscribers.html').match(/<section class="page-tab-panel card" data-panel="leader-assessments">[\s\S]*?<\/section>/)[0];
const rows=['hhhhhaaff','fffffahha','aaaaaffhh','hhhhffffa','hhhhaaaaf','ffffaaaah','hhhfffaaa'].map((seq,i)=>{
  const answers={},responses=ASSESSMENT_FORM.questions.map((q,j)=>{
    const most=q.options.findIndex(o=>o.center===({h:'head',f:'heart',a:'action'})[seq[j]]);
    answers[q.id]={most,least:(most+1)%3};
    return {question:q.title,most:q.options[most],middle:q.options[(most+2)%3],least:q.options[(most+1)%3]};
  });
  const result=scoreAssessment(answers), name=['Alex','Blair','Casey','Drew','Erin','Finn','Alex'][i];
  const time='2026-12-'+(28-i)+'T12:00:00Z';
  return {name:name+' Example',email:name.toLowerCase()+'@example.invalid',result,responses,result_center:result.center,completed_at:time,
    email_status:i===2?'failed':'delivered',email_status_at:time,source:'leaders-hidden-ceiling',attribution:{source:i%2?'newsletter':'direct'},
    clicked_at:i<2?time:null,booked_at:i===0?time:null};
});
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Leader’s Hidden Ceiling · Local admin preview</title>
<style>body{margin:4vw;background:#f5f5ee;font:16px/1.5 system-ui;color:#163e40}section{background:white;padding:3vw;border-radius:14px}input,select,button{font:inherit;padding:9px;border:1px solid #a7beb8;border-radius:6px}button{background:#165458;color:white;cursor:pointer}button:disabled{opacity:.5}td,th{padding:12px;border-bottom:1px solid #d8e4dd}#lhc-distribution div{background:#eaf4f1;padding:10px}</style>
<p>LOCAL ADMIN PREVIEW · Fictional participants only</p>${panel}
<script>const adminFetch=async()=>({ok:true,json:async()=>({rows:${JSON.stringify(rows)}})});</script>
<script>${read('admin/js/leader-assessments.js')}</script><script>loadLeaderAssessments()</script></html>`;
fs.writeFileSync(new URL('../docs/Leader-Admin-Review.html',import.meta.url),html);
