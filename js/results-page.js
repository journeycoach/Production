import { supportedResultVersion, names } from './hidden-ceiling-core.js?v=17';
import { resultView, escapeHtml as esc } from './hidden-ceiling-presentation.js?v=20';

const icons = [
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12l9-9m-4 0v4h4"/></svg>`,
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"/></svg>`,
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M2 5h20M3 20l6-9 4 5 3-4 5 8ZM7 14l2 1 2-1"/></svg>`,
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M21 11a9 8 0 0 1-9 8l-3-.4L4 21l1-5A9 8 0 1 1 21 11ZM9.5 9a2.5 2.5 0 1 1 4 2l-1.5 1v1m0 2.5h.01"/></svg>`,
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M9 21v-4H5v-4H3l2-5a8 8 0 1 1 14 7v6M14 7a2 2 0 1 0-3 3l1 2h2l1-2a2 2 0 0 0-1-3M12 14h2"/></svg>`,
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M12 21 3 12C-3 4 7-1 12 6 17-1 27 4 21 12Z"/></svg>`,
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M14 2 4 14h7l-1 8 10-12h-7Z"/></svg>`
];

const FALLBACK_CALENDLY_URL = 'https://calendly.com/johnpaine/alignment-call';
function session(key) { try { return sessionStorage.getItem(key) || ''; } catch { return ''; } }
function error(unavailable = false) {
  document.getElementById('results-reason').textContent = unavailable
    ? 'We couldn’t reach your results. Check your connection and try again. You don’t need to retake the assessment.'
    : 'This private link is incomplete or has expired. Try the original link or contact John for help.';
  document.getElementById('results-loading').style.display = 'none';
  document.getElementById('results-error').style.display = 'block';
}

async function init() {
  const params = new URLSearchParams(location.search);
  const tok = params.get('tok');
  if (!tok) return error();
  const newVersion = params.get('v') === '2';
  let result, calendly = FALLBACK_CALENDLY_URL;
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),15000);
  try {
    const query = newVersion
      ? new URLSearchParams({ action: 'verify_result_v2', token: tok })
      : new URLSearchParams({ action: 'verify_result', center: params.get('center') || '', sh: params.get('sh') || '', sd: params.get('sd') || '', sa: params.get('sa') || '', token: tok });
    const response = await fetch('/api/contact?' + query, { cache: 'no-store', signal:controller.signal });
    if (!response.ok) return error(true);
    const verified = await response.json();
    if (!verified.valid) return error();
    if (newVersion) {
      result = verified.result;
      if (!result || !supportedResultVersion(result.version) || Object.values(result.scores).reduce((a,b) => a+b,0) !== (['hc-4','hc-5'].includes(result.version) ? 27 : 9)) return error();
    } else {
      const scores = { heart: Number(params.get('sh')), head: Number(params.get('sd')), action: Number(params.get('sa')) };
      if (Object.values(scores).some(v => !Number.isInteger(v) || v < 0) || Object.values(scores).reduce((a,b) => a+b, 0) !== 9) return error();
      result = { scores };
    }
    calendly = verified.calendly_url || calendly;
  } catch { return error(true); } finally { clearTimeout(timeout); }

  const v = resultView(result);
  const ownResult = newVersion && session('hc_result_token') === tok;
  const name = ownResult ? session('hc_result_name') : '';
  const email = ownResult ? session('hc_result_email') : '';
  const clickToken = ownResult ? session('hc_click_token') : '';
  const emailSent = ownResult && params.get('em') === '1';
  const [focus, subtitle] = v.focus.title.split(' · ');
  const [prompt, question] = v.sections[3];
  const guide = v.guides[0];
  const maximum = v.focus.weighted ? 27 : 9;
  const scores = v.order.map(key => [names[key],result.scores[key],Object.keys(names).indexOf(key)+4]);
  const shareUrl = encodeURIComponent(new URL('/leaders-hidden-ceiling.html', location.origin).toString());
  const shareText = encodeURIComponent('Explore your leadership focus and possible Hidden Ceilings with Your Journey Coach.');
  document.title = 'Your Leadership Focus | Your Journey Coach';
  function insights(featured) {
    const items = v.observations.filter(item=>Boolean(item.contrast) === featured);
    return items.length ? `<div class="observations${featured?' contrast':''}">
      ${items.map(item=>`<article><h2>${esc(item.title)}</h2><p>${esc(item.text)}</p>
        <p class="invitation">${esc(item.prompt)}</p></article>`).join('')}
    </div>` : '';
  }
  const container = document.getElementById('results-content');
  container.innerHTML = `
 <div class="focus-banner"><div class="wrap">
 <div><p class="kicker">${name ? esc(name) + '’s' : 'Your'} leadership focus</p><h1>${esc(focus)}</h1><p class="sub">${esc(subtitle)}</p><p class="detail">${esc(v.focus.detail)}</p>
    ${emailSent ? '<p class="email-confirm">Your results have been emailed. Check your inbox.</p>' : ownResult ? '<p class="email-confirm">An automatic email was not confirmed. Your result and guide links are available on this page.</p>' : ''}
    ${ownResult ? '<p class="detail">Keep this link private. It works for 30 days after submission.</p>' : ''}
    ${!newVersion ? '<p class="detail">These counts come from the earlier nine questions. The reflections below use the revised wording.</p>' : ''}
    </div>
 <section class="scores"><p class="kicker">${v.focus.weighted ? 'Share of 27 points' : v.ranks ? 'Most natural responses' : 'Focus responses'}</p>
 ${scores.map(([key,n,icon])=>`<div class="score">${icons[icon]}<strong>${esc(key)}</strong><span><i style="width:${n*100/maximum}%"></i></span><b>${v.focus.weighted ? Math.round(n*100/maximum)+'%' : n+' <small>/ 9</small>'}</b></div>`).join('')}
 ${v.ranks ? `<details><summary>${v.points ? 'How your result was calculated' : 'How you ranked all responses'}</summary><table><thead><tr><th>Center</th><th>Most</th><th>Neutral</th><th>Least</th>${v.points ? '<th>Points</th>' : ''}</tr></thead><tbody>${v.ranks.map(([k,...nums],i)=>`<tr><th>${k}</th>${nums.map(n=>'<td>'+n+'</td>').join('')}${v.points ? '<td><strong>'+v.points[i]+'</strong></td>' : ''}</tr>`).join('')}</tbody></table>
 <p>${esc(v.scoring)} ${esc(v.sharesNote)}</p>
 ${v.rule ? `<p><strong>Why this result?</strong> ${esc(v.rule)}</p>` : ''}</details>` : ''}</section></div></div>
 <div class="insights"><p class="kicker assessment-label">${newVersion ? 'The Leader’s Hidden Ceiling Assessment' : 'Leadership Center Assessment'}</p>
 ${insights(true)}
 <div class="cards">${v.sections.slice(0,3).map(([h,t],i)=>`<article>${icons[i]}<h2>${esc(h)}</h2><p>${esc(t)}</p></article>`).join('')}</div>
 <p class="note">${esc(v.limitation)}</p>
 ${insights(false)}
 <section class="reflection"><div class="row">${icons[3]}<p class="kicker">${esc(prompt)}</p></div><h2>${esc(question)}</h2></section>
 <div class="observations contrast"><article>
   <h2>${esc(v.stretch.title)}</h2><p>${esc(v.stretch.practice)}</p>
   ${v.stretch.cue ? `<p style="margin-top:10px">${esc(v.stretch.cue)}</p>` : ''}
   <p class="invitation">${esc(v.stretch.prompt)}</p>
 </article></div>
 <p class="note">${esc(v.next)}</p>
 <div class="observations"><article><h2>Keep your results</h2>
 <p>Save a copy now, even if your email hasn’t arrived. Choose Save as PDF in the print window. Keep your personal copy private.</p>
 <button type="button" class="button" id="hc-print">Print or save my results</button></article></div>
 <div class="next"><article class="guide"><img src="/assets/images/hidden-ceiling-guide.webp" alt=""><div><h2>${esc(guide.label)}</h2><p>Three practices and a seven-day worksheet for your leadership stretch.</p><a class="button pdf" href="${esc(guide.url)}" download>Download guide (PDF) ↓</a></div></article>
 <article class="gold"><h2>Explore your next step</h2><p>A 20-minute alignment call is an opportunity to consider what these responses may mean in your leadership context.</p><a class="button" href="${esc(calendly)}" id="results-calendly-btn" target="_blank" rel="noopener noreferrer">Schedule an Alignment Call →</a></article></div>
    <div class="result-links"><div class="actions"><span class="share-label">Share the assessment (not your responses)</span>
      <a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" target="_blank" rel="noopener noreferrer" class="share-btn share-btn-linkedin">LinkedIn</a>
      <a href="https://twitter.com/intent/tweet?text=${shareText}&amp;url=${shareUrl}" target="_blank" rel="noopener noreferrer" class="share-btn share-btn-x">Share on X</a>
      <button class="share-btn share-btn-copy" id="copy-link-btn">Copy Assessment Link</button><span id="copy-status" role="status"></span>
    </div>
    <p class="retake-link"><a href="/leaders-hidden-ceiling.html">Retake the assessment</a></p></div></div>`;
  document.getElementById('results-loading').style.display = 'none';
  container.style.display = 'block';
  document.getElementById('hc-print').onclick=()=>window.print();
  // Read the existing choice locally. Never load an analytics tag on a private result URL.
  const analyticsAttempt = ownResult && session('hc_metrics_attempt');
  if (analyticsAttempt) container.querySelector('.pdf').addEventListener('click', () => {
    try {
      if (localStorage.getItem('yjc_analytics_consent') !== 'granted') return;
      fetch('/api/contact', {method:'POST',keepalive:true,referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'hc_metrics',event:'pdf',analyticsAttempt,
          analyticsConsent:true,assessment_version:result.version})}).catch(()=>{});
    } catch { /* The download works without storage or analytics. */ }
  });

  document.getElementById('copy-link-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(decodeURIComponent(shareUrl));
      document.getElementById('copy-status').textContent = 'Assessment link copied.';
    } catch { document.getElementById('copy-status').textContent = 'Unable to copy. Use the assessment link above.'; }
  });
  const btn = document.getElementById('results-calendly-btn');
  try {
    const url = new URL(calendly);
    url.searchParams.set('utm_source', 'assessment');
    url.searchParams.set('utm_medium', 'results_page');
    url.searchParams.set('utm_campaign', 'hidden-ceiling');
    if (clickToken) url.searchParams.set('utm_content', 'lhc-' + clickToken.split('.')[0]);
    btn.href = url.toString();
  } catch {}
  if (email && clickToken) btn.addEventListener('click', () => {
    fetch('/api/contact', { method: 'POST', headers: {'Content-Type':'application/json'}, keepalive:true, body:JSON.stringify({action:'track_click',email,clickToken}) }).catch(() => {});
  });
}

init();
