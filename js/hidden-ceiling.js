import { questionTimer } from './hidden-ceiling-activity.js?v=1';
import { rankingCards, bindRanking } from './hidden-ceiling-ranking.js?v=12';
import { completeRanking, ASSESSMENT_FORM, VERSION, configSignature, scoreAssessment } from './hidden-ceiling-core.js?v=17';
import { resultView, sectionsHtml } from './hidden-ceiling-presentation.js?v=20';
(function () {
    const ASSESSMENT_STEPS = [{ id: 'intro', type: 'intro', ...ASSESSMENT_FORM.intro }, ...ASSESSMENT_FORM.questions];

    const practice = new URLSearchParams(location.search).get('practice') === '1';
    const state = {
        stepIndex: 0,
        firstName: '',
        lastName: '',
        email: '',
        company: '',
        answers: Object.fromEntries(ASSESSMENT_FORM.questions.map(q => [q.id, null]))
    };

    // --- localStorage progress save/restore ---
    const HC_STORAGE_KEY = 'hc_progress_v3';

    // A fresh ID per attempt, independent of identity and site visitor tracking.
    let analyticsAttempt = null;
    let submissionId = crypto.randomUUID();
    let resumeAt = 0;
    let expiryTimer;
    const progressLifetime = 48 * 60 * 60 * 1000;
    const clearBtn = document.getElementById('hc-clear');
    function scheduleExpiry(saved) {
        clearTimeout(expiryTimer);
        expiryTimer = setTimeout(() => {
            try {
                const current = JSON.parse(localStorage.getItem(HC_STORAGE_KEY));
                if (current?.submissionId === saved.submissionId && current.expiresAt <= Date.now()) {
                    clearProgress();
                    if (!nextBtn.disabled) location.reload();
                }
            } catch {}
        }, Math.max(0,saved.expiresAt-Date.now()));
    }
    function trackedAttempt() {
        try {
            return window.yjcAnalyticsAllowed?.() && localStorage.getItem('yjc_analytics_consent') === 'granted'
                ? analyticsAttempt : null;
        } catch { return null; }
    }
    let timer=null, lastSent=0;
    function report(event='progress') {
        if (!timer || !trackedAttempt()) return;
        const activity=timer.snapshot();
        if (!activity.last) return;
        const total=activity.questions.reduce((sum,q)=>sum+q.ms,0);
        if (event==='heartbeat' && total===lastSent) return;
        lastSent=total;
        try {
            const draft=JSON.parse(localStorage.getItem(HC_STORAGE_KEY));
            if (draft?.submissionId===submissionId) {
                draft.activity=activity;
                localStorage.setItem(HC_STORAGE_KEY,JSON.stringify(draft));
            }
        } catch {}
        fetch('/api/contact', {
            method:'POST',keepalive:true,referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({action:'hc_metrics',event:event==='start'?'start':'progress',
                assessment_version:VERSION,analyticsConsent:true,analyticsAttempt,activity})
        }).catch(()=>{});
    }
    function enterQuestion(resuming=false) {
        timer?.enter(state.stepIndex);
        timer?.visible(!document.hidden && !nextBtn.disabled);
        saveProgress();
        report(!resuming && state.stepIndex===1 && lastSent===0?'start':'progress');
    }
    function startTimer(draft) {
        if (practice || !window.yjcAnalyticsAllowed?.()) return;
        analyticsAttempt = draft?.analyticsAttempt || window.hcLandingId || crypto.randomUUID();
        delete window.hcLandingId;
        if (!trackedAttempt()) { analyticsAttempt=null; return; }
        // A draft started before question tracking can't provide a complete timing history.
        if (!draft || draft.activity) {
            try { timer=questionTimer(draft?.activity); } catch { timer=null; }
        }
    }
    function stopTracking() { analyticsAttempt=null;timer=null; }
    window.addEventListener('storage',e=>{
        if (e.key==='yjc_analytics_consent' && !trackedAttempt()) stopTracking();
    });
    window.addEventListener('yjc-consent-change',()=>{ if(!trackedAttempt()) stopTracking(); });
    for (const event of ['pointerdown','keydown','scroll']) window.addEventListener(event,()=>timer?.touch(),{passive:true});
    document.addEventListener('visibilitychange',()=>{
        timer?.visible(!document.hidden && !nextBtn.disabled);
        if(document.hidden) report();
    });
    window.addEventListener('pagehide',()=>{ timer?.visible(false); report(); });
    window.addEventListener('pageshow',()=>timer?.visible(!document.hidden && !nextBtn.disabled));
    setInterval(()=>{if(timer && !document.hidden && state.stepIndex && !nextBtn.disabled) report('heartbeat');},30000);

    function saveProgress() {
        if (practice) return;
        const saved = {
            submissionId, expiresAt:Date.now()+progressLifetime, stepIndex: state.stepIndex,
            analyticsAttempt:trackedAttempt(), activity:trackedAttempt() && timer?.snapshot(), answers:state.answers, configSig:configSignature()
        };
        clearBtn.hidden = false;
        try {
            localStorage.setItem(HC_STORAGE_KEY, JSON.stringify(saved));
            scheduleExpiry(saved);
            sessionStorage.setItem('hc_contact',JSON.stringify({submissionId,firstName:state.firstName,lastName:state.lastName,email:state.email}));
        } catch {}
    }

    function clearProgress() {
        clearTimeout(expiryTimer);
        timer=null;
        clearBtn.hidden = true;
        try { localStorage.removeItem(HC_STORAGE_KEY); } catch {}
        try { sessionStorage.removeItem('hc_contact'); } catch {}
    }

    function loadSavedProgress() {
        try {
            const saved = JSON.parse(localStorage.getItem(HC_STORAGE_KEY));
            if (!saved || !Number.isInteger(saved.stepIndex) || saved.stepIndex < 0 ||
                saved.stepIndex >= ASSESSMENT_STEPS.length || !saved.submissionId ||
                !Number.isFinite(saved.expiresAt) || saved.expiresAt <= Date.now() ||
                saved.configSig !== configSignature()) {
                clearProgress();
                return null;
            }
            scheduleExpiry(saved);
            return saved;
        } catch { clearProgress(); return null; }
    }

    const shell = document.getElementById('hc-assessment-shell');
    if (!shell) return;

    const form = document.getElementById('hc-assessment-form');
    const stepContainer = document.getElementById('hc-step-container');
    const errorEl = document.getElementById('hc-form-error');
    const nextBtn = document.getElementById('hc-next-btn');
    const backBtn = document.getElementById('hc-back-btn');
    const progressLabel = document.getElementById('hc-progress-label');
    const progressCaption = document.getElementById('hc-progress-caption');
    const progressBar = document.getElementById('hc-progress-bar');
    const resultCard = document.getElementById('hc-result-card');
    const instinctHint = document.getElementById('hc-instinct-hint');

    const phone = matchMedia('(max-width:640px)');
    const introPanels = document.querySelectorAll('.hc-page details');
    function layoutIntro() {
        introPanels.forEach(panel => { panel.open = !phone.matches; });
    }
    layoutIntro();
    phone.addEventListener('change',layoutIntro);
    document.getElementById('hc-begin').onclick = () => {
        shell.setAttribute('tabindex','-1');
        shell.focus({preventScroll:true});
        shell.scrollIntoView({block:'start',behavior:'instant'});
    };

    function render({ focusIntro = true } = {}) {
        const step = ASSESSMENT_STEPS[state.stepIndex];
        const totalSteps = ASSESSMENT_STEPS.length;
        const questionCount = totalSteps - 1; // intro step doesn't count

        if (step.type === 'intro') {
            progressLabel.textContent = 'Getting started';
            progressCaption.textContent = '';
        } else {
            progressLabel.textContent = `Question ${state.stepIndex} of ${questionCount}`;
            progressCaption.textContent = step.section;
        }
        function drawProgress() {
            progressBar.replaceChildren(...ASSESSMENT_STEPS.slice(1).map((q, i) => {
                const segment = document.createElement('i');
                if (completeRanking(q, state.answers[q.id])) segment.className = 'done';
                else if (i+1 === state.stepIndex) segment.className = 'current';
                return segment;
            }));
        }
        drawProgress();
        errorEl.textContent = '';

        const isLast = state.stepIndex === totalSteps - 1;
        window._hcIsLastStep = isLast && !practice;
        document.getElementById('hc-retry-check').hidden=true;
        nextBtn.hidden = false;
        backBtn.hidden = state.stepIndex === 0 || (practice && state.stepIndex===1);
        shell.classList.toggle('is-intro', step.type === 'intro');
        nextBtn.textContent = step.type === 'intro' ? 'Begin My Assessment →' : isLast ? 'Get My Results' : 'Continue';

        const turnstileEl = document.getElementById('hc-assessment-turnstile');
        if (turnstileEl) {
            if (isLast && !practice) {
                turnstileEl.style.display = 'block';
                // Re-renders on this step (e.g. changing the Q9 answer) must not
                // reset an already-solved check; only a missing token triggers one.
                if (typeof window.renderAssessmentTurnstile === 'function') {
                    window.renderAssessmentTurnstile();
                }
            } else {
                turnstileEl.style.display = 'none';
            }
        }


        if (instinctHint) {
            instinctHint.hidden = step.type === 'intro';
            instinctHint.textContent = 'Choose a different rank for each response. We’ll fill in the last one.';
        }

        if (step.type === 'intro') {
            stepContainer.innerHTML = `
                <h2 class="hc-step-title">${escapeAttr(step.title)}</h2>
                <div class="guide">
                    <strong>How to complete your assessment</strong>
                    <p>For each of the nine situations, read all three responses. Think about your first reaction. There are no right or wrong answers.</p>
                    <p><b>Most</b> feels most like you.</p>
                    <p class="hc-neutral-instruction">Choose <b>Neutral</b> for the response that falls between Most and Least, even if all three sound like you.</p>
                    <p><b class="red">Least</b> feels least like you.</p>
                    <p>Choose a different rank for each response. Once you choose two, we’ll fill in the third. You can change your choices before continuing.</p>
                </div>
                <div class="hc-field-grid">
                    <div class="hc-field">
                        <label for="hc-firstName">First name</label>
                        <input class="hc-input" id="hc-firstName" type="text" value="${escapeAttr(state.firstName)}" autocomplete="given-name" placeholder="First name">
                    </div>
                    <div class="hc-field">
                        <label for="hc-lastName">Last name</label>
                        <input class="hc-input" id="hc-lastName" type="text" value="${escapeAttr(state.lastName)}" autocomplete="family-name" placeholder="Last name">
                    </div>
                    <div class="hc-field" style="grid-column: 1 / -1;">
                        <label for="hc-email">Email</label>
                        <input class="hc-input" id="hc-email" type="email" value="${escapeAttr(state.email)}" autocomplete="email" placeholder="you@example.com">
                    </div>
                </div>
                <p class="hc-step-copy">Your name, email and ranked responses are saved for coaching review. You’ll receive your results and guide by email. This assessment does not enroll you in follow-up emails. Unfinished answers expire after 48 hours. You can clear them at any time.</p>
            `;
            if (resumeAt) nextBtn.textContent = 'Continue to question ' + resumeAt;
            if (focusIntro) document.getElementById('hc-firstName')?.focus();
            return;
        }

        const pick = state.answers[step.id] ??= {};
        stepContainer.innerHTML = `
            <h3 class="hc-step-title" id="hc-question-title" tabindex="-1">${escapeAttr(step.title)}</h3>
            <div class="hc-choice-list">${rankingCards(step)}</div>`;
        bindRanking(stepContainer, step, pick, (_,changed) => {
            drawProgress();
            if (changed) timer?.edit();
            errorEl.textContent = '';
            saveProgress();
        });
        const title = document.getElementById('hc-question-title');
        if (phone.matches) {
            title.focus({preventScroll:true});
            shell.scrollIntoView({block:'start',behavior:'instant'});
        } else title.focus();
    }

    function validateCurrentStep() {
        const step = ASSESSMENT_STEPS[state.stepIndex];
        errorEl.textContent = '';

        if (step.type === 'intro') {
            const firstNameInput = document.getElementById('hc-firstName');
            const lastNameInput = document.getElementById('hc-lastName');
            const emailInput = document.getElementById('hc-email');
            const companyInput = document.getElementById('hc-company');
            state.firstName = firstNameInput.value.trim();
            state.lastName = lastNameInput.value.trim();
            state.email = emailInput.value.trim();
            state.company = companyInput?.value?.trim() || '';

            if (state.company) return false;
            if (!state.firstName || !state.lastName) {
                errorEl.textContent = 'Please enter your first and last name.';
                if (!state.firstName) firstNameInput.focus();
                else lastNameInput.focus();
                return false;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email)) {
                errorEl.textContent = 'Please enter a valid email address.';
                emailInput.focus();
                return false;
            }
            return true;
        }

        if (!completeRanking(step, state.answers[step.id])) {
            errorEl.textContent = 'Choose two different ranks on two different responses to continue.';
            return false;
        }
        return true;
    }

    function finalActivity() {
        const stats=timer?.snapshot();
        if (stats?.questions.length===9) stats.questions[8].done=true;
        return stats;
    }

    async function submitAssessment() {
        if (!validateCurrentStep()) return;

        if (!scoreAssessment(state.answers)) {
            const firstMissing = ASSESSMENT_STEPS.findIndex(step => step.options && (!completeRanking(step, state.answers[step.id])));
            if (firstMissing > 0) { state.stepIndex = firstMissing; render(); }
            errorEl.textContent = 'Please answer every question before submitting.';
            return;
        }

        if (practice) {
            renderPreview(state.answers);
            resultCard.scrollIntoView({block:'start'});
            return;
        }
        // Wait for a valid check before disabling the form.
        // and show the loading state. If expired, reset the widget and prompt user.
        const turnstileToken = window._hcAssessmentTurnstileToken || '';
        if (!turnstileToken) {
            if (!document.getElementById('hc-retry-check').hidden) {
                window.hcCheckMessage('offline');
                return;
            }
            window.hcCheckMessage?.(window.turnstile ? 'waiting' : 'offline');
            return;
        }

        if (nextBtn.disabled) return;
        timer?.visible(false);
        clearBtn.disabled = true;
        nextBtn.disabled = true;
        backBtn.disabled = true;
        stepContainer.innerHTML = `
            <div style="text-align:center;padding:2.5rem 1rem;">
                <div style="width:36px;height:36px;border:3px solid rgba(201,169,110,0.2);border-top-color:var(--color-accent-gold);border-radius:50%;animation:hc-spin 0.7s linear infinite;margin:0 auto 1.25rem;"></div>
                <p style="color:var(--color-text-muted);font-size:0.9rem;margin:0;">Scoring your results…</p>
            </div>`;

        const controller = new AbortController();
        const timeout = setTimeout(()=>controller.abort(),30000);
        try {
            const response = await fetch('/api/contact', {
                signal:controller.signal,
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'hidden_ceiling', submissionId,
                    ...(trackedAttempt() ? {analyticsConsent:true, analyticsAttempt, activity:finalActivity()} : {}),
                    assessment_version: VERSION,
                    name: `${state.firstName} ${state.lastName}`.trim(),
                    email: state.email,
                    company: state.company,
                    source: new URLSearchParams(window.location.search).get('source') || 'leaders-hidden-ceiling',
                    attribution: window.getYjcAttribution ? window.getYjcAttribution() : null,
                    answers: state.answers,
                    config_sig: configSignature(),
                    'cf-turnstile-response': turnstileToken
                })
            });

            const data = await response.json();
            if (!response.ok) {
                if (data.code === 'config_mismatch') clearProgress();
                throw new Error(data.error || 'Unable to process your assessment right now.');
            }

            if (!data.resultToken) throw new Error('Could not retrieve your result. Please try again.');
            // Clear saved progress before redirecting
            clearProgress();

            // Store email and Calendly URL in sessionStorage.
            // The Calendly URL is gated here — only set after a real captcha-
            // verified assessment submission so the public config endpoint
            // doesn't have to expose it.
            try {
                sessionStorage.setItem('hc_result_email', state.email);
                sessionStorage.setItem('hc_click_token', data.clickToken || '');
                sessionStorage.setItem('hc_result_name', state.firstName);
                sessionStorage.setItem('hc_metrics_attempt', trackedAttempt() || '');
                sessionStorage.setItem('hc_result_token', data.resultToken || '');
                if (data.calendly_url) sessionStorage.setItem('hc_calendly_url', data.calendly_url);
                else sessionStorage.removeItem('hc_calendly_url');
            } catch (_) {}

            const params = new URLSearchParams({ v: '2', tok: data.resultToken });
            if (data.emailSent) params.set('em', '1');
            window.location.href = `/results.html?${params.toString()}`;

        } catch (error) {
            if (timer) timer.visible(!document.hidden);
            clearBtn.disabled = false;
            nextBtn.disabled = false;
            backBtn.disabled = false;
            render();
            // render() clears the error line, so set the message after it.
            errorEl.textContent = error instanceof TypeError || error instanceof SyntaxError || error.name === 'AbortError'
                ? 'We couldn’t confirm your submission. Your answers are still here. Check your connection and try again.'
                : error.message || 'We couldn’t confirm your submission. Please try again.';
            nextBtn.textContent = 'Try again';
            if (typeof window.resetAssessmentTurnstile === 'function') {
                window.resetAssessmentTurnstile();
            }
        } finally { clearTimeout(timeout); }
    }

    // Illustrative preview only. The actual results page verifies server-generated results.
    function showPreview(center) {
        const keys = center === 'inconclusive' ? ['head','heart','action'] : center.split('_');
        if (!keys.every(k => ['head','heart','action'].includes(k))) return false;
        const answers = Object.fromEntries(ASSESSMENT_FORM.questions.map((q, i) => {
            const most = q.options.findIndex(o => o.center === keys[i % keys.length]);
            return [q.id, { most, least: q.options.findIndex(o => keys.length === 3 ? o.center === keys[(i+1)%3] : !keys.includes(o.center)) }];
        }));
        return renderPreview(answers);
    }

    function renderPreview(answers) {
        const view = resultView(scoreAssessment(answers));
        progressLabel.textContent = 'Illustrative result';
        resultCard.innerHTML = `<div class="hc-result-top"><h3>Your leadership focus</h3>
            <p>${escapeAttr(view.focus.title)}</p><p>${escapeAttr(view.focus.shares)}</p>
            <p>${escapeAttr(view.focus.detail)} ${escapeAttr(view.limitation)}</p></div>
            <div class="hc-result-panel">${sectionsHtml(view)}<p><a href="${escapeAttr(view.guides[0].url)}">${escapeAttr(view.guides[0].label)} (PDF)</a></p></div>`;
        form.hidden = true;
        resultCard.classList.add('is-visible');
        return true;
    }

    clearBtn.addEventListener('click', () => {
        if (!window.confirm('Clear your saved answers on this device and start over?')) return;
        report();
        clearProgress();
        location.reload();
    });

    backBtn.addEventListener('click', () => {
        if (state.stepIndex > 0) { state.stepIndex--; enterQuestion(); render(); }
    });

    nextBtn.addEventListener('click', async () => {
        if (!validateCurrentStep()) return;
        if (state.stepIndex < ASSESSMENT_STEPS.length - 1) {
            if (!state.stepIndex && !analyticsAttempt && !resumeAt) startTimer();
            if (state.stepIndex) timer?.advance();
            state.stepIndex = resumeAt || state.stepIndex+1;
            enterQuestion(!!resumeAt);
            resumeAt = 0;
            render();
        } else {
            await submitAssessment();
        }
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        nextBtn.click();
    });

    async function initializeAssessment() {
        if (practice) {
            const note=document.createElement('p');
            note.textContent='Practice mode · Answers stay on this page. No records, tracking or email.';
            shell.prepend(note);
            state.stepIndex=1;
            render();
            return;
        }
        const previewCenter = new URLSearchParams(window.location.search).get('preview');
        if (previewCenter && showPreview(previewCenter)) return;
        {
            // Check for saved progress — offer to restore if past the intro step
            const saved = loadSavedProgress();
            if (saved) {
                stepContainer.innerHTML = `
                    <div style="text-align:center;padding:2rem 1rem;">
                        <p style="font-size:1.05rem;color:var(--color-text-primary);margin:0 0 0.5rem;font-weight:600;">Continue where you left off?</p>
                        <p style="font-size:0.9rem;color:var(--color-text-secondary);margin:0 0 1.5rem;">Your unfinished answers are saved for 48 hours. You may need to re-enter your contact details.</p>
                        <div style="display:flex;gap:0.75rem;justify-content:center;flex-wrap:wrap;">
                            <button type="button" id="hc-restore-yes" class="hc-btn hc-btn-primary">Continue Assessment</button>
                            <button type="button" id="hc-restore-no" class="hc-btn hc-btn-secondary" style="background:transparent;border:1px solid rgba(255,255,255,0.15);color:var(--color-text-secondary);">Clear saved progress</button>
                        </div>
                    </div>`;
                nextBtn.hidden = true;
                document.getElementById('hc-restore-yes').addEventListener('click', () => {
                    if (saved.expiresAt <= Date.now()) {
                        clearProgress(); render(); errorEl.textContent='Your saved answers have expired. Please start again.'; return;
                    }
                    submissionId = saved.submissionId;
                    let contact;
                    try { contact = JSON.parse(sessionStorage.getItem('hc_contact')); } catch {}
                    if (contact?.submissionId !== submissionId) contact = null;
                    resumeAt = contact ? 0 : saved.stepIndex;
                    clearBtn.hidden = false;
                    if (saved.analyticsAttempt && window.yjcAnalyticsAllowed?.()) {
                        startTimer(saved);
                    }
                    Object.assign(state, {
                        stepIndex: contact ? saved.stepIndex : 0,
                        firstName: contact?.firstName || '',
                        lastName:  contact?.lastName  || '',
                        email:     contact?.email     || '',
                        answers:   Object.fromEntries(ASSESSMENT_FORM.questions.map(q => [q.id, Object.fromEntries(
                            ['most','middle','least'].flatMap(k => {
                                const i = saved.answers?.[q.id]?.[k];
                                return Number.isInteger(i) && q.options[i] ? [[k,i]] : [];
                            })
                        )]))
                    });
                    if (state.stepIndex) enterQuestion(true);
                    nextBtn.hidden = false;
                    render();
                });
                document.getElementById('hc-restore-no').addEventListener('click', () => {
                    clearProgress();
                    nextBtn.hidden = false;
                    render();
                });
            } else {
                render({ focusIntro: false });
            }
        }
    }

    initializeAssessment();

    function escapeAttr(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }
})();

// --- Cloudflare Turnstile Verification ---
(function () {
    const SITEKEY = '0x4AAAAAACt13j1xYnpJgcv2';
    let _assessWidgetId, _assessToken = '';

    const retry=document.getElementById('hc-retry-check');
    const feedback=document.getElementById('hc-form-error');
    let slow;
    window.hcCheckMessage = reason => {
        if (!window._hcIsLastStep || _assessToken) return;
        feedback.textContent = reason==='waiting'
            ? 'We’re completing a quick security check. Your answers are still here. Please wait a moment and try again.'
            : 'The security check couldn’t finish. Check your connection and retry. Your answers are still here.';
        retry.hidden=false;
    };
    retry.onclick=()=>{
        if (!window.turnstile) {
            let saved=false;
            try { saved=JSON.parse(localStorage.getItem(HC_STORAGE_KEY))?.submissionId===submissionId; } catch {}
            if (confirm(saved?'Reload to reconnect? You can resume your saved answers after reloading.':'No saved draft is available. Reloading will discard your answers. Reload?')) location.reload();
            return;
        }
        window.hcCheckMessage('waiting');
        renderAssessmentTurnstile();
    };
    function renderAssessmentTurnstile() {
        clearTimeout(slow);
        slow=setTimeout(()=>window.hcCheckMessage('offline'),15000);
        if (!window.turnstile) return;
        const container = document.getElementById('hc-assessment-turnstile');
        if (!container) return;

        container.style.display = 'block';

        if (_assessWidgetId === undefined) {
            _assessWidgetId = window.turnstile.render('#hc-assessment-turnstile', {
                sitekey: SITEKEY,
                size: 'compact',
                appearance: 'interaction-only',
                callback(t) {
                    clearTimeout(slow);
                    _assessToken = t; window._hcAssessmentTurnstileToken = t;
                    if (!retry.hidden) feedback.textContent='Security check complete. Select Get My Results.';
                    retry.hidden=true;
                },
                'expired-callback'() { _assessToken = ''; window._hcAssessmentTurnstileToken = ''; window.hcCheckMessage('waiting'); },
                'error-callback'() { _assessToken = ''; window._hcAssessmentTurnstileToken = ''; window.hcCheckMessage('offline'); return true; },
            });
        } else if (!_assessToken) {
            // No valid token (expired, errored, or already spent): get a fresh one.
            window.turnstile.reset(_assessWidgetId);
        }
    }
    window.renderAssessmentTurnstile = renderAssessmentTurnstile;

    // Turnstile tokens are single-use. After any submit attempt reaches the
    // server, discard the token and fetch a new one before the next attempt.
    function resetAssessmentTurnstile() {
        _assessToken = '';
        window._hcAssessmentTurnstileToken = '';
        if (window.turnstile && _assessWidgetId !== undefined) {
            window.turnstile.reset(_assessWidgetId);
        }
    }
    window.resetAssessmentTurnstile = resetAssessmentTurnstile;

    function initWidget() {
        if (!window.turnstile) return;
        if (_assessWidgetId === undefined && document.getElementById('hc-assessment-turnstile')) {
            if (window._hcIsLastStep) {
                renderAssessmentTurnstile();
            }
        }
    }
    window.initHcTurnstile = initWidget;
    if (window.turnstile) initWidget();
})();
