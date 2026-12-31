import vm from 'node:vm';
// Local-only, no database, CAPTCHA service or email provider.
// node tests/hidden-ceiling-preview.mjs  (then visit http://127.0.0.1:8765/leaders-hidden-ceiling.html)
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildResultEmail, resultView } from "../js/hidden-ceiling-presentation.js";
import { ASSESSMENT_FORM, VERSION, configSignature, describeProfile, scoreAssessment } from '../js/hidden-ceiling-core.js';
import { sealResult, openResult } from '../api/_hidden-ceiling-result.js';
import crypto from 'node:crypto';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const secret = crypto.randomBytes(32);
const json = (res, code, value) => { res.writeHead(code, {'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(value)); };
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg', '.woff2':'font/woff2', '.pdf':'application/pdf', '.svg':'image/svg+xml', '.ico':'image/x-icon' };
// Fixed fictional rankings let reviewers compare different patterns with identical totals.
const samples = [
  ['Heart + Action + Head · Head under pressure','fffaaahhh','hhhhffaaa'],
  ['Head · Both observations', 'hhhhhfaaa','fffaaafff'],
  ['Head + Action · Same Most, different Middle', 'hhhhhfaaa','fffffahhh'],
  ['Heart · Least natural', 'ffhffafha','hhahhhhah'],
  ['Action · Mixed rankings', 'aaaahhhfa','hhhhfaahh'],
  ['All three · 10–9–8', 'hfhafhfah','ahfhafahf'],
  ['Head + Action · Tied', 'hahaafhah','affffhfff'],
  ['Heart + Action · Two leading centers', 'fafafaaff','hhhhhhhhh'],
  ['Head + Heart + Action · Pressure', 'hhhfffaaa','fffaaahhh'],
  ['Head · 11–9–7', 'hhhhfffaa','fffaaaahh'],
  ['Head + Heart · 12–10–5','hhhhffffa','fffaaaaah'],
  ['Heart leads · Head first most often','hhhhhfffa','aaaaahhhh'],
  ['All three · Same positions','hfaahffah','fahfahahf']
];
const center = {h:'head', f:'heart', a:'action'};
function sampleAnswers([label,most,least]) {
  const answers = Object.fromEntries(ASSESSMENT_FORM.questions.map((q,i) => {
    const at = id => q.options.findIndex(o=>o.center===center[id]);
    return [q.id,{most:at(most[i]),least:at(least[i])}];
  }));
  return answers;
}
function sampleResult(sample) {
  const [label] = sample;
  const result = scoreAssessment(sampleAnswers(sample));
  if (!result) throw new Error('Invalid sample '+label);
  return result;
}
const examples = samples.map(sampleResult);
const server = http.createServer(async (req,res) => {
  try {
    const url=new URL(req.url,'http://127.0.0.1');
    if(url.pathname==='/review'){
      res.writeHead(200,{'Content-Type':mime['.html'],'Cache-Control':'no-store'});
      return res.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Hidden Ceiling · Local review</title>
      <style>body{margin:0;height:100dvh;display:flex;flex-direction:column;background:#223a42}header{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;padding:9px;color:#f1d6a2;font:600 14px system-ui}select,a{min-width:0;max-width:100%;font:14px system-ui;padding:8px;border:0;border-radius:5px;color:#173c34;background:#fcfaf4}iframe{border:none;width:100%;flex:1;background:white}</style>
      <header>Local review · No email sent<select id="outcome" aria-label="Example">${samples.map(([label])=>'<option>'+label+'</option>').join('')}</select>
      <select id="mode" aria-label="Format"><option>Results</option><option>Email</option><option>PDF guide</option></select>
      <a href="/leaders-hidden-ceiling.html" target="_blank">Try all nine questions ↗</a><a href="/admin-review" target="_blank">Admin report ↗</a></header>
      <iframe title="Assessment preview"></iframe><script>
        const view=document.querySelector('iframe'), choice=document.querySelector('#outcome'), format=document.querySelector('#mode');
        function render(){view.src='/sample?i='+choice.selectedIndex+'&mode='+format.selectedIndex}
        choice.onchange=format.onchange=render;render()
      </script>`);
    }
    if(url.pathname==='/sample'){
      const result=examples[Number(url.searchParams.get('i'))], mode=url.searchParams.get('mode');
      if(!result)return json(res,404,{error:'Invalid example'});
      if(mode==='1'){
        res.writeHead(200,{'Content-Type':mime['.html'],'Cache-Control':'no-store'});
        return res.end(buildResultEmail('Alex',result,'#preview').replaceAll('https://www.journeycoach.co/','/').replace('href="#preview"','aria-disabled="true"'));
      }
      res.writeHead(302,{Location:mode==='2'?resultView(result).guides[0].url:'/results.html?v=2&tok='+sealResult(result,secret),'Cache-Control':'no-store'});
      return res.end();
    }
    if (url.pathname==='/admin-review') {
      const read=file=>fs.readFile(path.join(root,'admin',file),'utf8');
      const html=await read('subscribers.html');
      const start=html.indexOf('<section class="page-tab-panel card is-active" data-panel="leader-assessments">');
      const rows=examples.map((result,i)=>{
        const answers=sampleAnswers(samples[i]);
        const responses=ASSESSMENT_FORM.questions.map(q=>{
          const {most,least}=answers[q.id];
          return {question:q.title,most:q.options[most],least:q.options[least],middle:q.options[3-most-least]};
        });
        return {name:'Example '+(i+1),email:'example'+i+'@example.invalid',completed_at:new Date(Date.now()-i*3600000),
          result,result_center:result.center,responses,source:'Local preview',attribution:{},email_status:'Simulated'};
      });
      const original=rows[10], scores=original.result.mostScores;
      const legacy={version:'hc-2',scores,leastScores:original.result.leastScores,center:describeProfile(scores).center};
      rows.push({...original,result:legacy,result_center:legacy.center,completed_at:'2026-01-01'});
      const funnel=[[7,6,4,3],[30,16,12,9],[90,18,13,10],[365,18,13,10]].map(
        ([days,starts,completions,downloads])=>({version:VERSION,days,starts,completions,downloads}));
      const admin=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Local assessment reporting</title><style>${await read('css/admin.css')}</style>
        ${html.match(/<style>[^]*?<\/style>/)[0]}
        <main style="max-width:1380px;margin:auto;padding:16px"><p>Local preview · Fictional attempts only · <a href="/review">View results</a></p>
        ${html.slice(start,html.indexOf('</section>',start)+10)}</main>
        <script>const adminFetch=async()=>({ok:true,json:async()=>({rows:${JSON.stringify(rows)},funnel:${JSON.stringify(funnel)}})});
        ${await read('js/leader-assessments.js')}
        window.loadLeaderAssessments();</script>`;
      res.writeHead(200,{'Content-Type':mime['.html'],'Cache-Control':'no-store'});
      return res.end(admin);
    }
    if (url.pathname==='/ranking' && req.method==='GET') {
      const html=await fs.readFile(path.join(root,'tests','hidden-ceiling-ranking.html'));
      res.writeHead(200,{'Content-Type':mime['.html'],'Cache-Control':'no-store'});
      return res.end(html);
    }
    if (url.pathname==='/api/contact' && req.method==='POST') {
      let raw=''; for await(const chunk of req) {raw+=chunk;if(raw.length>50000)return json(res,413,{error:'Too large'});}
      const body=JSON.parse(raw);
      if(['track_click','hc_metrics'].includes(body.action)) return json(res,200,{ok:true});
      if(body.assessment_version!==VERSION || body.config_sig!==configSignature())return json(res,409,{error:'Refresh',code:'config_mismatch'});
      const result=scoreAssessment(body.answers);
      if(!result)return json(res,400,{error:'Complete all questions'});
      return json(res,200,{ok:true,result,scores:result.scores,resultToken:sealResult(result,secret),emailSent:false});
    }
    if(url.pathname==='/api/contact' && url.searchParams.get('action')==='verify_result_v2'){
      const result=openResult(url.searchParams.get('token'),secret);
      return json(res,200,{valid:!!result,result});
    }
    if(url.pathname==='/api/contact' && url.searchParams.get('action')==='leadership-center-preview'){
      const text=await fs.readFile(path.join(root,'api/contact.js'),'utf8');
      const literal=text.split('const DEFAULT_ASSESSMENT_FORM = ')[1].split('\n};')[0]+'\n}';
      return json(res,200,vm.runInNewContext('('+literal+')',{}, {timeout:100}));
    }
    if(url.pathname.startsWith('/api/'))return json(res,200,{});
    const name=url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname);
    // Serve only public assessment pages and static assets, no config, backups or private files.
    if(!/^\/(?:Hidden-Ceiling\.html|leaders-hidden-ceiling\.html|leadership-center-assessment\.html|index\.html|results\.html|favicon\.ico|(?:js|css|assets)\/[\w./-]+)$/.test(name)||name.split('/').includes('..'))return json(res,404,{error:'Not found'});
    const file=path.join(root,name);
    let data=await fs.readFile(file);
    if(name.endsWith('.html')){
      const banner='<div style="pointer-events:none;background:#263444;color:white;text-align:center;padding:8px;z-index:99999;font:14px sans-serif">Local review only. Use fictional details. Progress stays in this browser. No email is sent.</div>';
      const stub='<script>window.turnstile={render(s,o){window.__previewCaptcha=o; o.callback("local-review");return 1;},reset(){window.__previewCaptcha?.callback("local-review");}};</script>';
      data=data.toString().replace(/<link[^>]+rel="preconnect"[^>]*>/g,'')
        .replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="default-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; form-action 'none'">`)
        .replace('</head>',`<script>document.addEventListener('click',e=>{const a=e.target.closest('a');if(a && a.origin!==location.origin){e.preventDefault();alert('External links are off in this local review.')}} ,true)</script></head>`)
        .replace(/<script[^>]+src="https:\/\/challenges\.cloudflare\.com[^"]+"[^>]*><\/script>/g,'').replace(/<script[^>]+src="js\/(?:gtm|visit-tracker)\.js[^"]*"[^>]*><\/script>/g,'').replace('</head>',stub+'</head>').replace('</body>',banner+'</body>');
    }
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
  }catch{json(res,404,{error:'Not found'});}
});
const port = Number(process.env.HC_PREVIEW_PORT || 8765);
server.listen(port,'127.0.0.1',()=>console.log(`Local-only assessment review: http://127.0.0.1:${port}/leaders-hidden-ceiling.html`));
