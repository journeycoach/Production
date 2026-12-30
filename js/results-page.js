import { VERSION, names } from './hidden-ceiling-core.js?v=10';
import { resultView, sectionsHtml, escapeHtml as esc } from './hidden-ceiling-presentation.js?v=10';

const FALLBACK_CALENDLY_URL = 'https://calendly.com/johnpaine/alignment-call';
function session(key) { try { return sessionStorage.getItem(key) || ''; } catch { return ''; } }
function error() {
  document.getElementById('results-loading').style.display = 'none';
  document.getElementById('results-error').style.display = 'block';
}

async function init() {
  const params = new URLSearchParams(location.search);
  const tok = params.get('tok');
  if (!tok) return error();
  const newVersion = params.get('v') === '2';
  let result, calendly = FALLBACK_CALENDLY_URL;
  try {
    const query = newVersion
      ? new URLSearchParams({ action: 'verify_result_v2', token: tok })
      : new URLSearchParams({ action: 'verify_result', center: params.get('center') || '', sh: params.get('sh') || '', sd: params.get('sd') || '', sa: params.get('sa') || '', token: tok });
    const response = await fetch('/api/contact?' + query, { cache: 'no-store' });
    if (!response.ok) return error();
    const verified = await response.json();
    if (!verified.valid) return error();
    if (newVersion) {
      result = verified.result;
      if (!result || result.version !== VERSION || Object.values(result.scores).reduce((a,b) => a+b,0) !== 9) return error();
    } else {
      const scores = { heart: Number(params.get('sh')), head: Number(params.get('sd')), action: Number(params.get('sa')) };
      if (Object.values(scores).some(v => !Number.isInteger(v) || v < 0) || Object.values(scores).reduce((a,b) => a+b, 0) !== 9) return error();
      result = { scores };
    }
    calendly = verified.calendly_url || calendly;
  } catch { return error(); }

  const v = resultView(result);
  const ownResult = newVersion && session('hc_result_token') === tok;
  const name = ownResult ? session('hc_result_name') : '';
  const email = ownResult ? session('hc_result_email') : '';
  const clickToken = ownResult ? session('hc_click_token') : '';
  const emailSent = ownResult && params.get('em') === '1';
  const total = v.focus.total;
  const scores = ['heart', 'head', 'action'].map(key => ({ key, label: names[key], value: result.scores[key] }));
  const shareUrl = encodeURIComponent(new URL('/leaders-hidden-ceiling.html', location.origin).toString());
  const shareText = encodeURIComponent('Explore your leadership focus and possible Hidden Ceilings with Your Journey Coach.');
  document.title = 'Your Leadership Focus | Your Journey Coach';
  const container = document.getElementById('results-content');
  container.innerHTML = `
    <p class="results-eyebrow">${newVersion ? "The Leader’s Hidden Ceiling Assessment" : "Leadership Center Assessment"}${name ? ' · ' + esc(name) + '’s result' : ''}</p>
    <h1 class="results-title">Your leadership focus</h1>
    <p class="results-summary">${esc(v.focus.title)}</p>
    ${emailSent ? '<p class="email-confirm">Your results have been emailed. Check your inbox.</p>' : ownResult ? '<p class="email-confirm">An automatic email was not confirmed. Your result and guide links are available on this page.</p>' : ''}
    ${!newVersion ? '<p class="results-summary">These counts come from the earlier nine questions. The reflections below use the revised wording.</p>' : ''}
    <div class="result-score-metric">
      <div><div class="results-card-label">${v.ranks ? 'Most natural responses' : 'Focus responses'}</div><div class="result-score-value">${total}<span> choices</span></div></div>
      <p class="result-score-detail">${esc(v.focus.detail)} ${esc(v.limitation)}</p>
    </div>
    <div class="score-grid">
      ${scores.map(s => `<div class="score-card ${v.focus.center.split('_').includes(s.key) ? 'is-primary' : ''}">
        <strong>${esc(s.label)}</strong><span>${s.value} <small style="font-size:1rem">/ ${total}</small></span>
        <div class="score-bar-track" aria-hidden="true"><div class="score-bar-fill" style="width:${s.value / total * 100}%"></div></div>
      </div>`).join('')}
    </div>
    ${sectionsHtml(v)}
    <aside class="results-card"><h2 class="results-card-label">For further reflection</h2>
      <p>Use this guide to explore examples from your own experience.</p>
      ${v.guides.map(g => `<p style="margin-top:1rem"><a href="${esc(g.url)}" target="_blank" rel="noopener noreferrer">${esc(g.label)} (PDF)</a></p>`).join('')}
    </aside>
    <div class="cta-block"><h3>Explore your next step</h3><p>A 20-minute alignment call is an opportunity to consider what these responses may mean in your leadership context.</p><a href="${esc(calendly)}" id="results-calendly-btn" class="btn-primary" target="_blank" rel="noopener noreferrer">Schedule an Alignment Call</a></div>
    <div class="share-row"><span class="share-label">Share the assessment (not your responses)</span>
      <a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" target="_blank" rel="noopener noreferrer" class="share-btn share-btn-linkedin">LinkedIn</a>
      <a href="https://twitter.com/intent/tweet?text=${shareText}&amp;url=${shareUrl}" target="_blank" rel="noopener noreferrer" class="share-btn share-btn-x">Share on X</a>
      <button class="share-btn share-btn-copy" id="copy-link-btn">Copy Assessment Link</button><span id="copy-status" role="status"></span>
    </div>
    <p class="retake-link"><a href="/leaders-hidden-ceiling.html">Retake the assessment</a></p>`;
  if (v.ranks) {
    const phone = matchMedia('(max-width:640px)');
    const metric = container.querySelector('.result-score-metric');
    const scoresGrid = container.querySelector('.score-grid');
    const table = container.querySelector('table').closest('section');
    const insight = table.nextElementSibling;
    const details = document.createElement('details');
    details.className = 'hc-rankings';
    const summary = document.createElement('summary');
    summary.textContent = 'View scores and response rankings';
    details.append(summary);
    function layoutResults() {
      if (phone.matches) {
        insight.after(details);
        details.append(metric,scoresGrid,table);
      } else if (details.isConnected) {
        insight.before(metric,scoresGrid,table);
        details.remove();
      }
    }
    layoutResults();
    phone.addEventListener('change',layoutResults);
  }
  document.getElementById('results-loading').style.display = 'none';
  container.style.display = 'block';
  container.querySelector('h1').setAttribute('tabindex','-1');
  container.querySelector('h1').focus();
  document.getElementById('copy-link-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(decodeURIComponent(shareUrl));
      document.getElementById('copy-status').textContent = 'Assessment link copied.';
    } catch { document.getElementById('copy-status').textContent = 'Unable to copy. Use the assessment link above.'; }
  });
  const btn = document.getElementById('results-calendly-btn');
  try {
    const url = new URL(calendly);
    if (name) url.searchParams.set('name', name);
    if (email) url.searchParams.set('email', email);
    url.searchParams.set('a1', `Leadership focus responses: ${v.focus.counts}`);
    url.searchParams.set('utm_source', 'assessment');
    url.searchParams.set('utm_medium', 'results_page');
    url.searchParams.set('utm_campaign', v.focus.center);
    if (clickToken) url.searchParams.set('utm_content', 'lhc-' + clickToken.split('.')[0]);
    btn.href = url.toString();
  } catch {}
  if (email && clickToken) btn.addEventListener('click', () => {
    fetch('/api/contact', { method: 'POST', headers: {'Content-Type':'application/json'}, keepalive:true, body:JSON.stringify({action:'track_click',email,clickToken}) }).catch(() => {});
  });
}

init();
