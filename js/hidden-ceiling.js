import { rankingCards, bindRanking } from './hidden-ceiling-ranking.js?v=8';
import { completeRanking, ASSESSMENT_FORM, VERSION, configSignature, scoreAssessment } from './hidden-ceiling-core.js?v=14';
import { resultView, sectionsHtml } from './hidden-ceiling-presentation.js?v=15';
(function () {
    const ASSESSMENT_STEPS = [{ id: 'intro', type: 'intro', ...ASSESSMENT_FORM.intro }, ...ASSESSMENT_FORM.questions];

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
    function trackedAttempt() {
        try {
            return window.yjcAnalyticsAllowed?.() && localStorage.getItem('yjc_analytics_consent') === 'granted'
                ? analyticsAttempt : null;
        } catch { return null; }
    }
    function recordStart() {
        try {
            if (!window.yjcAnalyticsAllowed?.()) return;
            analyticsAttempt ||= window.crypto.randomUUID();
            if (!trackedAttempt()) { analyticsAttempt = null; return; }
            fetch('/api/contact', {
                method:'POST', keepalive:true, headers:{'Content-Type':'application/json'},
                body:JSON.stringify({action:'hc_metrics', event:'start', assessment_version:VERSION,
                    analyticsConsent:true, analyticsAttempt})
            }).catch(()=>{});
        } catch { analyticsAttempt = null; }
    }

    function saveProgress() {
        try {
            localStorage.setItem(HC_STORAGE_KEY, JSON.stringify({
                stepIndex: state.stepIndex,
                analyticsAttempt: trackedAttempt(),
                firstName: state.firstName,
                lastName:  state.lastName,
                email:     state.email,
                answers:   state.answers,
                configSig: configSignature()
            }));
        } catch (_) {}
    }

    function clearProgress() {
        try { localStorage.removeItem(HC_STORAGE_KEY); } catch (_) {}
    }

    function loadSavedProgress() {
        try {
            const raw = localStorage.getItem(HC_STORAGE_KEY);
            if (!raw) return null;
            const saved = JSON.parse(raw);
            if (!saved || !Number.isInteger(saved.stepIndex) || saved.stepIndex < 0 || saved.stepIndex >= ASSESSMENT_STEPS.length) return null;
            if (saved.configSig !== configSignature()) {
                localStorage.removeItem(HC_STORAGE_KEY);
                return null;
            }
            return saved;
        } catch (_) { return null; }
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

        let progressPercent = 0;
        if (step.type === 'intro') {
            progressPercent = 5;
            progressLabel.textContent = 'Getting started';
            progressCaption.textContent = '';
        } else {
            progressPercent = 10 + Math.round(((state.stepIndex - 1) / (questionCount - 1)) * 80);
            progressLabel.textContent = `Question ${state.stepIndex} of ${questionCount}`;
            progressCaption.textContent = step.section;
        }
        progressBar.style.width = `${progressPercent}%`;
        errorEl.textContent = '';

        const isLast = state.stepIndex === totalSteps - 1;
        window._hcIsLastStep = isLast;
        nextBtn.hidden = false;
        backBtn.hidden = state.stepIndex === 0;
        shell.classList.toggle('is-intro', step.type === 'intro');
        nextBtn.textContent = step.type === 'intro' ? 'Begin My Assessment →' : isLast ? 'Get My Results' : 'Continue';

        const turnstileEl = document.getElementById('hc-assessment-turnstile');
        if (turnstileEl) {
            if (isLast) {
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
            instinctHint.textContent = 'Choose one Most natural and one Least natural response.';
        }

        if (step.type === 'intro') {
            stepContainer.innerHTML = `
                <h2 class="hc-step-title">${escapeAttr(step.title)}</h2>
                <div class="guide">
                    <strong>How to complete your assessment</strong>
                    <p>Think about how you actually respond. Your first reaction may be different from the response you’ve learned to show as a leader.</p>
                    <p>For each of the nine situations, choose what feels most and least natural, even when another response seems more desirable.</p>
                    <p><b>Most natural</b> — the response that feels most like you.</p>
                    <p><b class="red">Least natural</b> — the response that feels least like you.</p>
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
                <p class="hc-step-copy">Your name, email and ranked responses are saved for coaching review. You’ll receive your results and guide by email. This assessment does not enroll you in follow-up emails.</p>
            `;
            // Save intro fields on input so progress restores them
            ['hc-firstName','hc-lastName','hc-email'].forEach(id => {
                document.getElementById(id)?.addEventListener('input', (e) => {
                    if (id === 'hc-firstName') state.firstName = e.target.value;
                    else if (id === 'hc-lastName') state.lastName = e.target.value;
                    else state.email = e.target.value;
                    saveProgress();
                });
            });
            if (focusIntro) document.getElementById('hc-firstName')?.focus();
            return;
        }

        const pick = state.answers[step.id] ??= {};
        stepContainer.innerHTML = `
            <h3 class="hc-step-title" id="hc-question-title" tabindex="-1">${escapeAttr(step.title)}</h3>
            <div class="hc-choice-list">${rankingCards(step)}</div>`;
        bindRanking(stepContainer, step, pick, () => {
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
            errorEl.textContent = 'Select a different response for Most natural and Least natural before continuing.';
            return false;
        }
        return true;
    }

    async function submitAssessment() {
        if (!validateCurrentStep()) return;

        if (!scoreAssessment(state.answers)) {
            const firstMissing = ASSESSMENT_STEPS.findIndex(step => step.options && (!completeRanking(step, state.answers[step.id])));
            if (firstMissing > 0) { state.stepIndex = firstMissing; render(); }
            errorEl.textContent = 'Please answer every question before submitting.';
            return;
        }

        // Fix #1: Check for expired Turnstile token before we disable the button
        // and show the loading state. If expired, reset the widget and prompt user.
        const turnstileToken = window._hcAssessmentTurnstileToken || '';
        if (!turnstileToken) {
            if (typeof window.renderAssessmentTurnstile === 'function') {
                window.renderAssessmentTurnstile();
            } else if (window.turnstile) {
                window.turnstile.reset(document.getElementById('hc-assessment-turnstile'));
            }
            errorEl.textContent = 'The security check expired — please complete it above and try again.';
            return;
        }

        nextBtn.disabled = true;
        backBtn.disabled = true;
        stepContainer.innerHTML = `
            <div style="text-align:center;padding:2.5rem 1rem;">
                <div style="width:36px;height:36px;border:3px solid rgba(201,169,110,0.2);border-top-color:var(--color-accent-gold);border-radius:50%;animation:hc-spin 0.7s linear infinite;margin:0 auto 1.25rem;"></div>
                <p style="color:var(--color-text-muted);font-size:0.9rem;margin:0;">Scoring your results…</p>
            </div>`;

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'hidden_ceiling',
                    ...(trackedAttempt() ? {analyticsConsent:true, analyticsAttempt} : {}),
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

            const data = await response.json().catch(() => ({}));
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
            nextBtn.disabled = false;
            backBtn.disabled = false;
            render();
            // render() clears the error line, so set the message after it.
            errorEl.textContent = error.message || 'Something went wrong while submitting your assessment.';
            if (typeof window.resetAssessmentTurnstile === 'function') {
                window.resetAssessmentTurnstile();
            }
        }
    }

    // Illustrative preview only. The actual results page verifies server-generated results.
    function showPreview(center) {
        const keys = center === 'inconclusive' ? ['head','heart','action'] : center.split('_');
        if (!keys.every(k => ['head','heart','action'].includes(k))) return false;
        const answers = Object.fromEntries(ASSESSMENT_FORM.questions.map((q, i) => {
            const most = q.options.findIndex(o => o.center === keys[i % keys.length]);
            return [q.id, { most, least: q.options.findIndex(o => keys.length === 3 ? o.center === keys[(i+1)%3] : !keys.includes(o.center)) }];
        }));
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

    backBtn.addEventListener('click', () => {
        if (state.stepIndex > 0) { state.stepIndex--; saveProgress(); render(); }
    });

    nextBtn.addEventListener('click', async () => {
        if (!validateCurrentStep()) return;
        if (state.stepIndex < ASSESSMENT_STEPS.length - 1) {
            if (state.stepIndex === 0) recordStart();
            state.stepIndex += 1;
            saveProgress();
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
        const previewCenter = new URLSearchParams(window.location.search).get('preview');
        if (previewCenter && showPreview(previewCenter)) return;
        {
            // Check for saved progress — offer to restore if past the intro step
            const saved = loadSavedProgress();
            if (saved && saved.stepIndex > 0) {
                stepContainer.innerHTML = `
                    <div style="text-align:center;padding:2rem 1rem;">
                        <p style="font-size:1.05rem;color:var(--color-text-primary);margin:0 0 0.5rem;font-weight:600;">Continue where you left off?</p>
                        <p style="font-size:0.9rem;color:var(--color-text-secondary);margin:0 0 1.5rem;">You started the assessment earlier. Your answers have been saved.</p>
                        <div style="display:flex;gap:0.75rem;justify-content:center;flex-wrap:wrap;">
                            <button type="button" id="hc-restore-yes" class="hc-btn hc-btn-primary">Continue Assessment</button>
                            <button type="button" id="hc-restore-no" class="hc-btn hc-btn-secondary" style="background:transparent;border:1px solid rgba(255,255,255,0.15);color:var(--color-text-secondary);">Start Over</button>
                        </div>
                    </div>`;
                nextBtn.hidden = true;
                document.getElementById('hc-restore-yes').addEventListener('click', () => {
                    if (saved.analyticsAttempt && window.yjcAnalyticsAllowed?.()) {
                        analyticsAttempt = saved.analyticsAttempt;
                        recordStart();
                    }
                    Object.assign(state, {
                        stepIndex: saved.stepIndex,
                        firstName: saved.firstName || '',
                        lastName:  saved.lastName  || '',
                        email:     saved.email     || '',
                        answers:   Object.fromEntries(ASSESSMENT_FORM.questions.map(q => [q.id, Object.fromEntries(
                            ['most','least'].flatMap(k => {
                                const i = saved.answers?.[q.id]?.[k];
                                return Number.isInteger(i) && q.options[i] ? [[k,i]] : [];
                            })
                        )]))
                    });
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

    function renderAssessmentTurnstile() {
        if (!window.turnstile) return;
        const container = document.getElementById('hc-assessment-turnstile');
        if (!container) return;

        container.style.display = 'block';

        if (_assessWidgetId === undefined) {
            _assessWidgetId = window.turnstile.render('#hc-assessment-turnstile', {
                sitekey: SITEKEY,
                size: 'compact',
                appearance: 'interaction-only',
                callback(t) { _assessToken = t; window._hcAssessmentTurnstileToken = t; },
                'expired-callback'() { _assessToken = ''; window._hcAssessmentTurnstileToken = ''; },
                'error-callback'() { _assessToken = ''; window._hcAssessmentTurnstileToken = ''; },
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
