import vm from 'node:vm';
// Local-only, no database, CAPTCHA service or email provider.
// node tests/hidden-ceiling-preview.mjs  (then visit http://127.0.0.1:8765/leaders-hidden-ceiling.html)
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION, configSignature, scoreAssessment } from '../js/hidden-ceiling-core.js';
import { sealResult, openResult } from '../api/_hidden-ceiling-result.js';
import crypto from 'node:crypto';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const secret = crypto.randomBytes(32);
const json = (res, code, value) => { res.writeHead(code, {'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(value)); };
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg', '.woff2':'font/woff2', '.pdf':'application/pdf', '.svg':'image/svg+xml', '.ico':'image/x-icon' };
const server = http.createServer(async (req,res) => {
  try {
    const url=new URL(req.url,'http://127.0.0.1');
    if (url.pathname==='/admin-review') {
      const admin=await fs.readFile(path.join(root,'docs','Leader-Admin-Review.html'));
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
      if(body.action==='track_click') return json(res,200,{ok:true});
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
      const banner='<div style="position:fixed;pointer-events:none;bottom:0;left:0;right:0;background:#263444;color:white;text-align:center;padding:8px;z-index:99999;font:14px sans-serif">Local review only. Use fictional details. Progress stays in this browser. No email is sent.</div>';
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
