// results-page.js — Handles results displaying and validation client-side
(function () {
    function escHtml(s) {
        return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }
    const BLENDED_HEAD_HEART_GUIDE_URL = '/assets/downloads/hidden_ceiling_blended_head_heart_leader.pdf';
    const BLENDED_HEAD_ACTION_GUIDE_URL = '/assets/downloads/hidden_ceiling_blended_head_action_leader.pdf';
    const BLENDED_HEART_ACTION_GUIDE_URL = '/assets/downloads/hidden_ceiling_blended_heart_action_leader.pdf';
    const FALLBACK_CALENDLY_URL = 'https://calendly.com/johnpaine/alignment-call';

    const RESULT_META = {
        heart: {
            centerLabel: 'Heart Center',
            title: 'You lead like a Connection-Oriented Leader',
            summary: 'Your responses point to a leadership pattern that instinctively tracks people, morale, and the emotional temperature of the room.',
            description: 'You are often the person who can sense the undercurrent nobody else is naming. That makes you a stabilizing presence in culture, trust, and relationship repair.',
            blindspot: 'Under pressure, that same strength can turn into over-identifying with how others are feeling, over-functioning relationally, or softening hard decisions until the moment has passed.',
            nextSteps: [
                'Notice where harmony is becoming more important than clarity.',
                "Name the decision before you manage everyone's reaction to it.",
                'Use the guide to spot the situations where connection quietly turns into self-protection.'
            ],
            guideUrl: '/assets/downloads/hidden_ceiling_connection_oriented_leader.pdf',
            guideLabel: 'Leadership Center Guide for the Connection-Oriented Leader'
        },
        head: {
            centerLabel: 'Head Center',
            title: 'You lead like a Thinking-Oriented Leader',
            summary: 'Your responses point to a leadership pattern that instinctively searches for clarity, logic, and the cleanest explanation of what is happening.',
            description: 'You likely bring rigor, objectivity, and strong pattern recognition to complex systems. People rely on you to see risk, ask the smart question, and think around corners.',
            blindspot: 'Under pressure, that strength can become over-analysis, emotional distance, or a subtle dependence on certainty before moving. The room can feel managed by logic but not fully led through tension.',
            nextSteps: [
                'Watch for the moment information-gathering becomes a delay tactic.',
                'Pair your analysis with a visible relational read on the team.',
                'Use the guide to identify where objectivity is protecting you from discomfort rather than serving the decision.'
            ],
            guideUrl: '/assets/downloads/hidden_ceiling_thinking_oriented_leader.pdf',
            guideLabel: 'Leadership Center Guide for the Thinking-Oriented Leader'
        },
        action: {
            centerLabel: 'Action Center',
            title: 'You lead like an Action-Oriented Leader',
            summary: 'Your responses point to a leadership pattern that instinctively values movement, decisiveness, and the ability to convert energy into results.',
            description: 'You likely create traction quickly. People experience you as someone who can cut through noise, set direction, and keep a team from stalling out in uncertainty.',
            blindspot: 'Under pressure, that strength can harden into impatience, over-control, or the urge to move faster than the system around you can metabolize. Speed starts solving anxiety instead of solving the right problem.',
            nextSteps: [
                'Notice where urgency is outrunning reflection or buy-in.',
                'Slow down long enough to separate momentum from reactivity.',
                'Use the guide to spot where force and clarity are getting conflated inside your leadership.'
            ],
            guideUrl: '/assets/downloads/hidden_ceiling_action_oriented_leader.pdf',
            guideLabel: 'Leadership Center Guide for the Action-Oriented Leader'
        },
        head_heart: {
            centerLabel: 'Head + Heart Blend',
            title: 'You lead like a Thinking-Connection Blended Leader',
            summary: 'Your responses point to a leadership pattern that moves between careful understanding and relational attunement.',
            description: 'You likely notice both the logic of a situation and the way people are experiencing it. That blend can help you see risks, patterns, trust dynamics, and alignment needs at the same time.',
            blindspot: 'Under pressure, this blend can become a loop between analyzing what is true and managing how people will feel. The ceiling appears when clarity and connection both matter, but neither fully moves into action.',
            nextSteps: [
                'Notice when gathering more perspective is becoming a way to delay the next move.',
                'Name both the truth of the situation and the relational impact it is creating.',
                'Use the guide to see where thinking and connection can work together without slowing your leadership.'
            ],
            guideUrl: BLENDED_HEAD_HEART_GUIDE_URL,
            guideLabel: 'Leadership Center Guide for the Blended Head-Heart Leader'
        },
        head_action: {
            centerLabel: 'Head + Action Blend',
            title: 'You lead like a Thinking-Action Blended Leader',
            summary: 'Your responses point to a leadership pattern that moves between careful analysis and decisive forward motion.',
            description: 'You likely see structure, risk, and next steps quickly. That blend can help you make sense of complexity while still moving people and work toward practical outcomes.',
            blindspot: 'Under pressure, this blend can become a cycle of tightening control: think harder, move faster, and leave less room for the human signals that would help the decision land.',
            nextSteps: [
                'Notice when the need for certainty is pairing with urgency.',
                'Separate the next responsible action from the impulse to force resolution.',
                'Use the guide to see where clear thinking and decisive movement can serve the system without overrunning it.'
            ],
            guideUrl: BLENDED_HEAD_ACTION_GUIDE_URL,
            guideLabel: 'Leadership Center Guide for the Blended Head-Action Leader'
        },
        heart_action: {
            centerLabel: 'Heart + Action Blend',
            title: 'You lead like a Connection-Action Blended Leader',
            summary: 'Your responses point to a leadership pattern that moves between relational awareness and decisive forward motion.',
            description: 'You likely sense how decisions affect people while also wanting movement, clarity, and practical traction. That blend can help teams feel both cared for and mobilized.',
            blindspot: 'Under pressure, this blend can become a push-pull between keeping people with you and getting things moving. The ceiling appears when urgency and relational responsibility start competing instead of collaborating.',
            nextSteps: [
                'Notice when momentum is trying to outrun trust.',
                'Name the relational impact and the next action in the same conversation.',
                'Use the guide to see where connection and action can reinforce each other instead of pulling your leadership in two directions.'
            ],
            guideUrl: BLENDED_HEART_ACTION_GUIDE_URL,
            guideLabel: 'Leadership Center Guide for the Blended Heart-Action Leader'
        }
    };

    function isPrimaryScore(center, key) {
        return center === key || center.split('_').includes(key);
    }

    (async function init() {
        const params = new URLSearchParams(window.location.search);
        const center = params.get('center');
        const name   = params.get('name') || 'Leader';
        const sh     = parseInt(params.get('sh'), 10) || 0;
        const sd     = parseInt(params.get('sd'), 10) || 0;
        const sa     = parseInt(params.get('sa'), 10) || 0;
        const tok    = params.get('tok');
        const emailSent = params.get('em') === '1';
        const resultEmail = (() => { try { return sessionStorage.getItem('hc_result_email') || ''; } catch(_) { return ''; } })();

        // Fetch dynamic configuration first (contains RESULT_META updates)
        try {
            const configRes = await fetch('/api/contact?action=config', { cache: 'no-store' });
            const configData = await configRes.json().catch(() => ({}));
            if (configRes.ok && configData.result_meta) {
                Object.assign(RESULT_META, configData.result_meta);
            }
        } catch (_) {}

        // Verify token first — redirect fabricated URLs back to assessment
        if (tok) {
            try {
                const vRes = await fetch(`/api/contact?action=verify_result&center=${encodeURIComponent(center)}&sh=${sh}&sd=${sd}&sa=${sa}&token=${encodeURIComponent(tok)}`);
                const vData = await vRes.json();
                if (!vData.valid) {
                    window.location.replace('/Hidden-Ceiling.html');
                    return;
                }
                if (vData.calendly_url) {
                    try { sessionStorage.setItem('hc_calendly_url', vData.calendly_url); } catch (_) {}
                }
            } catch (_) { /* network error — allow through rather than block a real result */ }
        } else {
            // No token → redirect (covers direct URL fabrication)
            window.location.replace('/Hidden-Ceiling.html');
            return;
        }

        // Three-way tie — redirect to dedicated inconclusive page
        if (center === 'inconclusive') {
            const ip = new URLSearchParams({ sh, sd, sa, name });
            window.location.replace(`/inconclusive.html?${ip.toString()}`);
            return;
        }

        if (!center || !RESULT_META[center]) {
            document.getElementById('results-loading').style.display = 'none';
            document.getElementById('results-error').style.display = 'block';
            return;
        }

        // Fetch DB-configured result content (admin overrides)
        let result_content = null;
        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                cache: 'no-store',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'hidden_ceiling', preview: center })
            });
            const data = await res.json();
            if (data.ok && data.result_content) result_content = data.result_content;
        } catch (_) {}

        const defaults = RESULT_META[center];
        const rc = result_content || {};
        const meta = {
            centerLabel: rc.centerLabel || defaults.centerLabel,
            title:       rc.title       || defaults.title,
            summary:     rc.summary     || defaults.summary,
            description: rc.description || defaults.description,
            blindspot:   rc.blindspot   || defaults.blindspot,
            nextSteps:   (rc.nextSteps && rc.nextSteps.length) ? rc.nextSteps : defaults.nextSteps,
            guideUrl:    defaults.guideUrl,
            guideLabel:  defaults.guideLabel
        };

        // Update page meta for sharing
        document.title = `${meta.title} | Your Journey Coach`;
        const ogTitleMeta = document.querySelector('meta[property="og:title"]');
        if (ogTitleMeta) ogTitleMeta.setAttribute('content', `${meta.title} | Your Journey Coach`);
        const ogDescMeta = document.querySelector('meta[property="og:description"]');
        if (ogDescMeta) ogDescMeta.setAttribute('content', meta.summary);
        const ogImageMeta = document.querySelector('meta[property="og:image"]');
        if (ogImageMeta) ogImageMeta.setAttribute('content', `https://www.journeycoach.co/assets/images/og-${center}.png`);

        const total = sh + sd + sa;
        const scoreValues = { heart: sh, head: sd, action: sa };
        const scores = [
            { label: 'Heart',  value: sh, key: 'heart' },
            { label: 'Head',   value: sd, key: 'head' },
            { label: 'Action', value: sa, key: 'action' }
        ];
        const resultKeys = center.split('_').filter(key => scoreValues[key] !== undefined);
        const resultScore = resultKeys.reduce((sum, key) => sum + scoreValues[key], 0);
        const resultPercent = total > 0 ? Math.round((resultScore / total) * 100) : 0;
        const resultScoreLabel = resultKeys.length > 1 ? 'Combined match score' : 'Match score';
        const resultScoreDetail = resultKeys.length > 1
            ? `${resultScore} of ${total} responses matched the centers in your blended result.`
            : `${resultScore} of ${total} responses matched your primary result center.`;

        function getConfidence() {
            const sorted = [sh, sd, sa].sort((a, b) => b - a);
            const gap = sorted[0] - sorted[1];
            if (resultKeys.length > 1) {
                const selectedScores = resultKeys.map(key => scoreValues[key] || 0);
                const outsideScores = Object.entries(scoreValues)
                    .filter(([key]) => !resultKeys.includes(key))
                    .map(([, value]) => value);
                const outsideMax = outsideScores.length ? Math.max(...outsideScores) : 0;
                const blendGap = Math.min(...selectedScores) - outsideMax;
                if (resultPercent >= 70 && blendGap >= 2) return { label: 'High confidence', className: 'strong' };
                if (resultPercent >= 60 && blendGap >= 0) return { label: 'Clear confidence', className: 'clear' };
                return { label: 'Moderate confidence', className: 'moderate' };
            }
            if (resultPercent >= 60 && gap >= 3) return { label: 'High confidence', className: 'strong' };
            if (resultPercent >= 50 && gap >= 2) return { label: 'Clear confidence', className: 'clear' };
            return { label: 'Moderate confidence', className: 'moderate' };
        }
        const confidence = getConfidence();

        // Strip the email-sent flag from shared URLs — it's only meaningful
        // for the original submitter and would show a confusing message to anyone
        // who follows the link.
        const shareUrlObj = new URL(window.location.href);
        shareUrlObj.searchParams.delete('em');
        const pageUrl = encodeURIComponent(shareUrlObj.toString());
        const shareText = encodeURIComponent(`I just took the Leadership Center assessment by @journeycoach — ${meta.title}`);

        document.getElementById('results-content').innerHTML = `
            <p class="results-eyebrow">${escHtml(meta.centerLabel)} · ${escHtml(name)}'s Result</p>
            <h1 class="results-title">${escHtml(meta.title)}</h1>
            <p class="results-summary">${escHtml(meta.summary)}</p>

            ${emailSent ? `
            <p class="email-confirm">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                Your guide${resultEmail ? ` is on its way to <strong>${escHtml(resultEmail)}</strong>` : ' has been sent'} — check your inbox.
            </p>` : ''}

            <div class="result-score-metric">
                <div>
                    <div class="results-card-label">${resultScoreLabel}</div>
                    <div class="result-score-value-row">
                        <div class="result-score-value">${resultPercent}<span>%</span></div>
                        <span class="confidence-badge ${confidence.className}">${escHtml(confidence.label)}</span>
                    </div>
                </div>
                <p class="result-score-detail">
                    ${escHtml(resultScoreDetail)}
                    This indicates ${escHtml(confidence.label.toLowerCase())} in your ${escHtml(meta.centerLabel)} result.
                </p>
            </div>

            <div class="score-grid">
                ${scores.map(s => `
                    <div class="score-card ${isPrimaryScore(center, s.key) ? 'is-primary' : ''}">
                        <strong>${escHtml(s.label)}</strong>
                        <span>${s.value}</span>
                        <div class="score-bar-track">
                            <div class="score-bar-fill" style="width:${total > 0 ? Math.round((s.value / total) * 100) : 0}%"></div>
                        </div>
                    </div>`).join('')}
            </div>

            <div class="results-card">
                <div class="results-card-label">Your Leadership Pattern</div>
                <p>${escHtml(meta.description)}</p>
            </div>

            <div class="results-card">
                <div class="results-card-label">Your Blindspot Under Pressure</div>
                <p>${escHtml(meta.blindspot)}</p>
            </div>

            <div class="results-card">
                <div class="results-card-label">Next Steps</div>
                <ul class="results-steps">
                    ${meta.nextSteps.map(s => `<li>${escHtml(s)}</li>`).join('')}
                </ul>
            </div>

            <div class="results-card" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;">
                <div>
                    <div class="results-card-label">Your Guide</div>
                    <p style="margin:0;">${escHtml(meta.guideLabel)}</p>
                </div>
                <a href="${escHtml(meta.guideUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="white-space:nowrap;">Download Guide</a>
            </div>

            <div class="cta-block">
                <h3>Ready to break through your ceiling?</h3>
                <p>A 20-minute alignment call gives us a clear picture of where you are, what is limiting your impact, and whether coaching is the right next step for you.</p>
                <a href="${FALLBACK_CALENDLY_URL}" id="results-calendly-btn" class="btn-primary" style="display:inline-flex;" target="_blank" rel="noopener noreferrer">Schedule an Alignment Call</a>
            </div>

            <div class="share-row">
                <span class="share-label">Share your result</span>
                <a href="https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}" target="_blank" rel="noopener noreferrer" class="share-btn share-btn-linkedin">
                    <svg viewBox="0 0 24 24" fill="currentColor" style="width:14px;height:14px;"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14zM7.12 20.45H3.55V9h3.57v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.46C23.21 24 24 23.23 24 22.28V1.72C24 .77 23.21 0 22.23 0z"/></svg>
                    LinkedIn
                </a>
                <a href="https://twitter.com/intent/tweet?text=${shareText}&url=${pageUrl}" target="_blank" rel="noopener noreferrer" class="share-btn share-btn-x">
                    <svg viewBox="0 0 24 24" fill="currentColor" style="width:14px;height:14px;"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.259 5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                    Share on X
                </a>
                <button class="share-btn share-btn-copy" id="copy-link-btn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    Copy Link
                </button>
            </div>

            <p class="retake-link"><a href="/Hidden-Ceiling.html">Retake the assessment</a></p>
        `;

        document.getElementById('results-loading').style.display = 'none';
        document.getElementById('results-content').style.display = 'block';

        // Copy link
        document.getElementById('copy-link-btn').addEventListener('click', function() {
            navigator.clipboard.writeText(window.location.href).then(() => {
                this.textContent = '✓ Copied!';
                this.classList.add('copied');
                setTimeout(() => { this.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;display:inline;vertical-align:middle;margin-right:4px;"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy Link'; this.classList.remove('copied'); }, 2000);
            }).catch(() => {});
        });

        // Prefer the server-provided Calendly URL from a verified assessment,
        // but keep a public fallback so the results CTA always works.
        try {
            let calendlyUrl = sessionStorage.getItem('hc_calendly_url') || FALLBACK_CALENDLY_URL;
            if (calendlyUrl) {
                const email = sessionStorage.getItem('hc_result_email') || '';
                const clickToken = sessionStorage.getItem('hc_click_token') || '';
                
                // Prefill user details, custom answers (scores summary), and UTM tags for tracking
                try {
                    const urlObj = new URL(calendlyUrl);
                    if (name && name !== 'Leader') {
                        urlObj.searchParams.set('name', name);
                    }
                    if (email) {
                        urlObj.searchParams.set('email', email);
                    }
                    
                    const centerLabel = (RESULT_META[center] && RESULT_META[center].centerLabel) || center;
                    const a1Value = `Center: ${centerLabel} (Scores - Heart: ${sh}, Head: ${sd}, Action: ${sa})`;
                    urlObj.searchParams.set('a1', a1Value);
                    
                    urlObj.searchParams.set('utm_source', 'assessment');
                    urlObj.searchParams.set('utm_medium', 'results_page');
                    urlObj.searchParams.set('utm_campaign', center);
                    
                    calendlyUrl = urlObj.toString();
                } catch (_) {}

                const btn = document.getElementById('results-calendly-btn');
                if (btn) {
                    btn.href = calendlyUrl;
                    btn.style.display = 'inline-flex';
                    if (email && clickToken) {
                        btn.addEventListener('click', () => {
                            fetch('/api/contact', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                keepalive: true,
                                body: JSON.stringify({ action: 'track_click', email, clickToken })
                            }).catch(() => {});
                        });
                    }
                }
            }
        } catch (_) {}
    })();
})();
