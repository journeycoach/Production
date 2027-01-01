import {ensureCampaignFields, campaignStats, campaignLanding, recordLanding} from '../api/_hidden-ceiling-campaigns.js';
import vm from 'node:vm';
import {launchStats} from '../api/_hidden-ceiling-launch.js';
// Local-only, no external database, CAPTCHA service or email provider.
// Set HC_PREVIEW_PGLITE to a local @electric-sql/pglite module to enable interactive metrics.
import {seededActivity} from './hidden-ceiling-activity-preview.mjs';
import {storeActivity} from '../api/_hidden-ceiling-activity.js';
const local=process.env.HC_PREVIEW_PGLITE ? await seededActivity() : null;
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
const simulatedAttempts = new Map();
if(local){
  await local.db.exec("CREATE TABLE page_visits(page_key TEXT,path TEXT,visitor_key TEXT,visited_at TIMESTAMPTZ DEFAULT now())");
  await ensureCampaignFields(local.sql);
  await local.db.exec(`WITH attempts AS (
    SELECT attempt,started_at,row_number() OVER(ORDER BY started_at DESC) AS n FROM leader_funnel
  )
  INSERT INTO page_visits(page_key,path,visitor_key,visited_at,hc_landing,hc_channel,hc_campaign,hc_content)
  SELECT 'assessment','/leaders-hidden-ceiling.html', 'browser-'||CASE WHEN n=2 THEN 1 WHEN n>34 THEN n-30 ELSE n END,
    coalesce(started_at - interval '2 minutes', now()-n*interval '5 hours'),
    coalesce(attempt,gen_random_uuid()),CASE WHEN n%2=1 OR n>27 THEN 'LinkedIn' ELSE 'Email' END,
    CASE WHEN n%7=0 THEN 'winter_series' ELSE 'new_year_2027' END,
    CASE WHEN n%2=0 AND n<=27 THEN 'newsletter' WHEN n%3=0 THEN 'reflection' ELSE 'launch_post' END
    FROM generate_series(1,50) AS series(n) LEFT JOIN attempts USING(n)`);
}
const json = (res, code, value) => { res.writeHead(code, {'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(value)); };
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg', '.woff2':'font/woff2', '.pdf':'application/pdf', '.svg':'image/svg+xml', '.ico':'image/x-icon' };
// Fixed fictional rankings let reviewers compare different patterns with identical totals.
const samples = [
  ['Heart + Action + Head · Head under pressure','fffaaahhh','hhhhffaaa'],
  ['Head · Both observations', 'hhhhhfaaa','fffaaafff'],
  ['Head + Action · Same Most, different Neutral', 'hhhhhfaaa','fffffahhh'],
  ['Heart · Least natural', 'ffhffafha','hhahhhhah'],
  ['Action · Mixed rankings', 'aaaahhhfa','hhhhfaahh'],
  ['All three · 10–9–8', 'hfhafhfah','ahfhafahf'],
  ['Head + Action · Tied', 'hahaafhah','affffhfff'],
  ['Heart + Action · Two leading centers', 'fafafaaff','hhhhhhhhh'],
  ['Head + Heart + Action · Pressure', 'hhhfffaaa','fffaaahhh'],
  ['Head · 11–9–7', 'hhhhfffaa','fffaaaahh'],
  ['Head + Heart · 12–10–5','hhhhffffa','fffaaaaah'],
  ['Heart leads · Head first most often','hhhhhfffa','aaaaahhhh'],
  ['All three · Equal mixed rankings','hfaahffah','fahfahahf']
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
    if(local && url.pathname==='/preview-campaigns'){
      const from=url.searchParams.get('from'), to=url.searchParams.get('to');
      return json(res,200,await campaignStats(local.sql,new Date(from).toISOString(),new Date(Date.parse(to)+86400000).toISOString()));
    }
    if(local && url.pathname==='/api/content' && url.searchParams.get('type')==='page-visit'){
      let raw=''; for await(const chunk of req){raw+=chunk;if(raw.length>4096)return json(res,413,{});}
      const body=JSON.parse(raw), landing=campaignLanding(body);
      if(landing && body.visitorKey)await recordLanding(local.sql,body.visitorKey,landing);
      return json(res,200,{});
    }
    if(local && url.pathname==='/preview-launch') return json(res,200,await launchStats(local.sql,new Date(url.searchParams.get('since')).toISOString()));
    if (url.pathname==='/preview-activity' && local) return json(res,200,await local.report());
    if(url.pathname==='/review'){
      res.writeHead(200,{'Content-Type':mime['.html'],'Cache-Control':'no-store'});
      return res.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Hidden Ceiling · Local review</title>
      <style>body{margin:0;height:100dvh;display:flex;flex-direction:column;background:#223a42}header{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;padding:9px;color:#f1d6a2;font:600 14px system-ui}select,a{min-width:0;max-width:100%;font:14px system-ui;padding:8px;border:0;border-radius:5px;color:#173c34;background:#fcfaf4}iframe{border:none;width:100%;flex:1;background:white}</style>
      <header>Local review · No email sent<select id="outcome" aria-label="Example">${samples.map(([label])=>'<option>'+label+'</option>').join('')}</select>
      <select id="mode" aria-label="Format"><option>Results</option><option>Email</option><option>PDF guide</option></select>
      <a href="/leaders-hidden-ceiling.html" target="_blank">Try all nine questions ↗</a><a href="/admin-review" target="_blank">Admin report ↗</a>
      <a href="/" target="_blank">Homepage</a><a href="/assets/images/hidden-ceiling-share.jpg" target="_blank">Social graphic ↗</a>
      <a href="/reporting" target="_blank">Reporting ↗</a><a href="/results.html?tok=expired&amp;v=2" target="_blank">Link recovery ↗</a>
      <a href="/leaders-hidden-ceiling.html?demo=check" target="_blank">Security check demo ↗</a><a href="/leaders-hidden-ceiling.html?demo=retry" target="_blank">Retry demo ↗</a></header>
      <iframe title="Assessment preview"></iframe><script>
        const view=document.querySelector('iframe'), choice=document.querySelector('#outcome'), format=document.querySelector('#mode');
        function render(){view.src='/sample?i='+choice.selectedIndex+'&mode='+format.selectedIndex}
        choice.selectedIndex=Number(new URLSearchParams(location.search).get('sample'))||0;
        format.selectedIndex=Number(new URLSearchParams(location.search).get('mode'))||0;
        choice.onchange=format.onchange=render;render()
      </script>`);
    }
    if(url.pathname==='/sample'){
      const result=examples[Number(url.searchParams.get('i'))], mode=url.searchParams.get('mode');
      if(!result)return json(res,404,{error:'Invalid example'});
      if(mode==='1'){
        res.writeHead(200,{'Content-Type':mime['.html'],'Cache-Control':'no-store'});
        return res.end(buildResultEmail('Alex',result,'#preview',sealResult(result,secret)).replaceAll('https://www.journeycoach.co/','/').replace('href="#preview"','aria-disabled="true"'));
      }
      res.writeHead(302,{Location:mode==='2'?resultView(result).guides[0].url:'/results.html?v=2&tok='+sealResult(result,secret),'Cache-Control':'no-store'});
      return res.end();
    }
    if (url.pathname==='/admin-review' || url.pathname==='/reporting') {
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
      rows.forEach((r,i)=>{
        const channel=['linkedin','newsletter','facebook'][i%3];
        Object.assign(r,{id:crypto.randomUUID(),is_test:i===11,
          completed_at:new Date(Date.now()-i*86400000),
          clicked_at:i%3===0?new Date():null,booked_at:i===3?new Date():null,
          attribution:{firstSource:channel,source:channel,referralSource:'journeycoach.co',campaignSource:channel,utmCampaign:'new_year_2027'},
          email_status:i===1?'bounced':i===2?'failed':i===5?'sent':'delivered',
          delivery_note:i===1?'Example only · mailbox unavailable':null});
      });
      const original=rows[10], scores=original.result.mostScores;
      const legacy={version:'hc-2',scores,leastScores:original.result.leastScores,center:describeProfile(scores).center};
      rows.push({...original,result:legacy,result_center:legacy.center,completed_at:'2026-01-01'});
      const funnel=[[7,6,4,3],[30,16,12,9],[90,18,13,10],[365,18,13,10]].map(
        ([days,starts,completions,downloads])=>({version:VERSION,days,starts,completions,downloads}));
      if (url.pathname==='/reporting') {
        const page=await read('lead-dashboard.html');
        const weeks=['2026-12-07','2026-12-14','2026-12-21','2026-12-28'];
        const hiddenCeiling=rows.map((r,i)=>({week:weeks[i%4],version:r.result.version,outcome:r.result_center,
          completions:1,clicks:i%3===0?1:0,bookings:i%6===0?1:0}));
        const data={hiddenCeiling,subscribersOverTime:weeks.map(week=>({week}))};
        res.writeHead(200,{'Content-Type':mime['.html'],'Cache-Control':'no-store'});
        return res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
          <title>Reporting · Local preview</title><style>${await read('css/admin.css')}</style>
          ${page.slice(page.indexOf('<style>'),page.indexOf('</style>')+8)}
          <main style="max-width:1150px;margin:auto;padding:20px"><p>Local reporting preview · Four weeks of fictional attempts · <a style="color:#28493e;text-decoration:underline" href="/admin-review">Assessment details</a></p>
          <section id="tab-analytics" style="display:block;margin-top:30px"><div id="hc-report"></div></section>
          <h2>Subscribers and contacts</h2><p>Legacy subscriber data stays separate. This preview displays only the updated Hidden Ceiling report.</p></main>
          <script>${page.slice(page.indexOf('function anWeekLabel'),page.indexOf('function anPeriodLabel'))}
          ${page.slice(page.indexOf('function renderHiddenCeilingReport'),page.indexOf('function renderAnalyticsDashboard'))}
          mountHiddenCeiling(${JSON.stringify(data)});</script>`);
      }
      const admin=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Local assessment reporting</title><style>${await read('css/admin.css')}</style>
        ${html.match(/<style>[^]*?<\/style>/)[0]}
        <main style="max-width:1380px;margin:auto;padding:16px"><p>Local preview · Fictional records · <a href="/review">View results</a> · <a href="/leaders-hidden-ceiling.html" target="_blank">Try the assessment</a></p>
        ${html.slice(start,html.indexOf('</section>',start)+10)}</main>
        <script>const demoRows=${JSON.stringify(rows)};
        const adminFetch=async(url,options={})=>{
          if(options.method==='POST'){
            const b=JSON.parse(options.body),r=demoRows.find(row=>row.id===b.id);
            if(b.operation==='domain')return {ok:true,json:async()=>({simulated:true,domain:'No provider contacted',records:['SPF unverified','DKIM unverified']})};
            if(b.operation==='test')r.is_test=b.test;else r.email_status='sent';
            return {ok:true,json:async()=>({simulated:true})};
          }
          if(url.includes('&campaigns=1'))return fetch('/preview-campaigns?'+url.split('?')[1]);
          if(url.includes('&since='))return fetch('/preview-launch?since='+url.split('&since=')[1]);
          return {ok:true,json:async()=>({rows:demoRows,funnel:${JSON.stringify(funnel)},...${local ? "await (await fetch('/preview-activity')).json()" : '{}'}})};};
        ${(await read('js/leader-assessments.js')).replace('https://www.journeycoach.co/leaders-hidden-ceiling.html','http://127.0.0.1:'+port+'/leaders-hidden-ceiling.html')}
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
      const tracked=local && body.analyticsConsent===true && body.assessment_version===VERSION &&
        /^[a-f0-9-]{36}$/i.test(body.analyticsAttempt||'');
      if(tracked && body.action==='hc_metrics'){
        if(body.event==='pdf') await local.sql`UPDATE leader_funnel SET pdf_clicked_at=NOW() WHERE attempt=${body.analyticsAttempt} AND completed_at IS NOT NULL AND pdf_clicked_at IS NULL`;
        else await storeActivity(local.sql,body.analyticsAttempt,VERSION,body.activity);
      }
      if(['track_click','hc_metrics'].includes(body.action)) return json(res,200,{ok:true});
      if(body.assessment_version!==VERSION || body.config_sig!==configSignature())return json(res,409,{error:'Refresh',code:'config_mismatch'});
      const result=scoreAssessment(body.answers);
      if(!result)return json(res,400,{error:'Complete all questions'});
      const id=body.submissionId;
      if (id && simulatedAttempts.has(id)) return json(res,200,simulatedAttempts.get(id));
      if(tracked) await storeActivity(local.sql,body.analyticsAttempt,VERSION,body.activity,true);
      const response={ok:true,result,scores:result.scores,resultToken:sealResult(result,secret),emailSent:false};
      if (id) simulatedAttempts.set(id,response);
      if (req.headers['x-preview-retry']==='1') return json(res,503,{error:'We couldn’t confirm your submission. Your answers are still here. Check your connection and try again.'});
      return json(res,200,response);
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
    if(!/^\/(?:Hidden-Ceiling\.html|leaders-hidden-ceiling\.html|leadership-center-assessment\.html|index\.html|privacy\.html|results\.html|favicon\.ico|(?:js|css|assets)\/[\w./-]+)$/.test(name)||name.split('/').includes('..'))return json(res,404,{error:'Not found'});
    const file=path.join(root,name);
    let data=await fs.readFile(file);
    if(name==='/js/gtm.js')data=data.toString().replace('if (granted) loadGoogleTag();','');
    if(name.endsWith('.html')){
      const banner='<div style="pointer-events:none;background:#263444;color:white;text-align:center;padding:8px;z-index:99999;font:14px sans-serif">Local review only. Use fictional details. Progress stays in this browser. No email is sent.</div>';
      const stub='<script>window.turnstile={render(s,o){window.__previewCaptcha=o; o.callback("local-review");return 1;},reset(){window.__previewCaptcha?.callback("local-review");}};</script>';
      if(url.searchParams.get('demo')==='check') data=data.toString().replace('</head>',`<script>window.turnstile={render(s,o){window._demo=o;setTimeout(()=>o['error-callback'](),250);return 1},reset(){window._demo?.callback('demo')}}</script></head>`);
      if(name==='/index.html'||name==='/leaders-hidden-ceiling.html')data=data.toString().replace('<head>',`<head><script>if(new URLSearchParams(location.search).has('firstvisit'))localStorage.removeItem('yjc_analytics_consent')</script>`);
      const retryDemo = name==='/leaders-hidden-ceiling.html' && url.searchParams.get('demo')==='retry';
      if(retryDemo) data=data.toString().replace('</head>',`<script>
        const originalFetch=window.fetch;
        window.fetch=(url,options)=>{if(url==='/api/contact' && options?.body?.includes('hidden_ceiling'))options.headers['X-Preview-Retry']='1';return originalFetch(url,options)};
        </script></head>`);
      data=data.toString().replace(/<link[^>]+rel="preconnect"[^>]*>/g,'')
        .replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="default-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; form-action 'none'">`)
        .replace('</head>',`<script>document.addEventListener('click',e=>{const a=e.target.closest('a');if(a && a.origin!==location.origin){e.preventDefault();alert('External links are off in this local review.')}} ,true)</script></head>`)
        .replace(/<script[^>]+src="https:\/\/challenges\.cloudflare\.com[^"]+"[^>]*><\/script>/g,'').replace(/<script[^>]+src="js\/(?:visit-tracker)\.js[^"]*"[^>]*><\/script>/g,local?'$&':'').replace('</head>',(url.searchParams.get('demo')==='check'?'':stub)+'</head>').replace('</body>',(retryDemo ? banner.replace('Local review only.', 'Retry demo · The first submission will simulate a lost confirmation. Select Try again.') : banner)+'</body>');
    }
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
  }catch{json(res,404,{error:'Not found'});}
});
const port = Number(process.env.HC_PREVIEW_PORT || 8765);
server.listen(port,'127.0.0.1',()=>console.log(`Local-only assessment review: http://127.0.0.1:${port}/leaders-hidden-ceiling.html`));
