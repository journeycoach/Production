# Handoff log

Newest entries first. Each assistant (Claude or Codex) adds an entry at the end of a session: date, who, what changed, what is live vs. waiting to deploy, and open items. Keep entries short.

---

## 2027-01-01 · Codex, shared admin button contrast

- Approved for GitHub and Vercel production deployment. Admin CSS v5 covers selected Reporting tabs, Dashboard hover, Preview controls, Site sample, disabled states and keyboard focus. No public theme, data or assessment changes.
- Added npm test and GitHub Actions. Local Chrome checked all 13 layouts at 390 and 1280px under default and legacy settings. Dynamic templates sampled offline. Authenticated account-specific states and arbitrary public CTA colors were not exercised.


## 2027-01-01 · Codex, Getting Started correction

- Matched the Neutral sentence and blue label to the Most and Least rows. Cache versions CSS 5 and JS 32. Production follow-up to 8436a2f. No scoring or data changes.

## 2027-01-01 · Codex, Hidden Ceiling Neutral terminology

- Approved release for GitHub and Vercel. Updated rank labels in results, shared email renderer, all 15 PDFs, admin reports and CSV. Added a blue Neutral instruction to Getting Started.
- Preserved the internal middle key, form signature, scoring and historical data. No migration. Compared all 271 reachable weighted score triples to the previous release and checked admin CSV and instructions at 320, 390 and 1280px.

## 2027-01-01 · Codex, New Year campaign links

- Added permanent LinkedIn and email URLs above Campaign conversions in Assessments, with copy buttons and manual selection fallback. The saved production URLs stay independent of the editable generator. Release via GitHub and Vercel. No database changes.

## 2027-01-01 · Codex, Hidden Ceiling campaign report release

- Approved for GitHub and production deployment. The existing migration runner adds the campaign fields on first use. Additive page_visits fields join consented tagged arrivals to anonymous activity by UUID. No participant join or historical backfill.
- Run tests/hidden-ceiling-preview.mjs with HC_PREVIEW_PGLITE set to the PGlite module and HC_PREVIEW_PORT=8848. Open /admin-review for fictional data and a local link generator. Production URLs retain linkedin/social and newsletter/email. Optional utm_content distinguishes posts.
- Review campaign totals by arrival date separately from participant coaching actions by completion date. Local PGlite campaign, launch, route, scoring, activity, admin and theme checks passed.

## 2027-01-01 · Codex, Hidden Ceiling ranking controls

- Approved production release. Deploy this commit with Vercel. The assessment uses self-hosted Nunito Sans, nine progress segments and Most / Neutral / Least. Selecting two fills the third. Completed rankings still use most and least, preserving scoring and existing records.
- Checked scoring, route, activity, launch and local Chrome at 320, 390 and 1280px including saved Neutral and Back. No database migration or changes to reports, emails or guides.

## 2026-12-31 · Codex, Hidden Ceiling Phase 1 local review

- Shared admin standards 7f74cda deployed. New launch work is local only. No changes to scoring, questions, answer order or historical records.
- Local preview uses tests/hidden-ceiling-preview.mjs with HC_PREVIEW_PGLITE pointing to a local PGlite module. /admin-review has fictional records. /review?mode=1 opens sample emails. /leaders-hidden-ceiling.html?practice=1 skips collection. Use ?demo=check for simulated recovery.
- Admin launch date defaults to the last 30 calendar days UTC and is remembered per browser. Tests are excluded from participant reports. Anonymous activity cannot be linked retroactively. Provider status requires Resend domain read permission. Do not resend to bounced or suppressed addresses.
- Checked mobile entry, retry, print, 13 result and email pairs, dashboard filters, simulated duplicate resend, and contrast at 320, 390 and 1280 pixels. Provider authentication, earlier bounce reason, live delivery and CAPTCHA remain unverified. No push or deployment without review.

## 2026-12-31 · Codex, shared admin contrast

- Homepage fix a188cdb is live. Publishing the approved shared theme, template, permanent development rules and tests/admin-theme.mjs together to GitHub and Vercel. Admin tool cards now have an independent pale blue surface. Saved colors incompatible with light surfaces fall back to defaults without rewriting stored settings.
- Checked field colors on six local admin screens with default and simulated legacy colors. Leadership Lens passed contrast checks at 1400px and 390px. Verified keyboard focus on the first tool link. Other states were not exhaustively tested. External chart and sorting libraries were blocked in the isolated preview.

## 2026-12-31 · Codex, mobile homepage

- Hidden Ceiling release 9cb7a48 is live. Verified all 15 PDFs and eight web assets on production.
- Mobile homepage now shows only the rounded assessment button through 640px, with smaller text on short screens. Checked nine viewport sizes in Chrome. Desktop unchanged. Approved for GitHub and Vercel production. Assessment answer order stays unchanged.

## 2026-12-31 · Codex, Hidden Ceiling launch updates

- Release includes Phase 1 submission and recovery improvements, consent-based Question Performance, admin reporting, shorter results emails and Your Leadership Stretch across seven profiles and 15 ordered PDFs. Historical attempts have no timing backfill.
- Verified locally with scoring, route, PostgreSQL activity and admin tests, desktop and phone result/email checks, and PDF rendering. Publishing this release to main and Vercel together. No live participant submissions or outbound test messages planned.

## 2026-12-31 · Codex, Hidden Ceiling ordered reports and activity metrics live

- Published 7b54462 to GitHub and Vercel. Scores now order participant reports and 15 guide variants across seven outcomes. Added pressure comparisons and simplified the introduction.
- Admin activity includes consented starts, completions, completion rate and first results-page PDF clicks. No backfill or email download tracking. All suites and local PostgreSQL checks passed. Verified live assets and API safeguards without a live submission. Pilot and real delivery checks remain before wider promotion.


## 2026-12-31 · Codex, Hidden Ceiling weighted scoring live

- Released 9929ebb to GitHub main and Vercel production. hc-5 uses 2/1/0 weighting with separation, updated questions, observations, results, email and seven guides. Admin reports default to hc-5. Select All versions for earlier attempts. No historical scores changed.
- All three test suites passed. Verified live pages, scripts, guides, configuration, redirect and admin access control. No live submission or email sent. No deployment pending.


## 2026-12-30 · Codex, Leader’s Hidden Ceiling release

- John approved the assessment for GitHub and production after local review. Keep the unapproved November Leadership Lens styling separate. For release verification check the homepage CTA, redirect, inactive archive, seven PDF links, results API and authenticated admin route. No live test participant or email is required.

## 2026-12-30 · Codex, Leader’s Hidden Ceiling local review

- Local only. John requires review and approval before any push or deployment. The homepage and former URL lead to /leaders-hidden-ceiling.html. The inactive /leadership-center-assessment.html has read-only admin previews. The local review server uses the default archived questions and fictional report data.
- Start with HC_PREVIEW_PORT=8791 node tests/hidden-ceiling-preview.mjs. Review /, /admin-review and /leadership-center-assessment.html?preview=1. The actual authenticated report lives at /admin/subscribers.html?tab=leader-assessments.
- One leader_assessments row per completion with answers and attribution. No subscriber upsert or campaign enrollment. The immediate email includes one guide. Resend events use message ID. Tagged Calendly bookings use attempt ID and matching email. Untagged bookings retain existing behavior.
- Passed offline Chrome walkthroughs at 390 and 1366px, mocked assessment and report routes, booking, scoring and offline previews. Before deployment verify migration, historical configuration, real provider callbacks, CAPTCHA and transactional delivery in an approved environment. Separate unrelated changes. PDF generator now included in tests/hidden-ceiling-guides.py.

## 2026-12-30 · Codex, Hidden Ceiling terminology

- Local only. Updated the introduction, labels and seven result subtitles to Head, Heart and Action, including shared email copy and offline review. Scoring unchanged. Assessment, route and review tests passed. Updated all seven two-page guide PDFs from shared results copy with tailored exercises using ../tools/hidden-ceiling-guides.py. Checked renders, embedded URLs and guide paths offline. Even splits now receive only the Head + Heart + Action guide.

## 2026-11-12 · Codex, scenario styling revision

- **Participant page styling** changed participant scenario context from a slate-filled box to a white box with stronger slate-colored text and a subtle slate border. Reduced only the “Leadership Lens, Part #” headings with a responsive `1.9rem–2.6rem` size; the introduction and result titles are unchanged. The approved gold question headers and green/red selected controls are unchanged. Participant CSS is `v=12` and participant JS is `v=25`.

## 2026-11-12 · Codex, three-page Leadership Lens release

- **Live now:** reorganized the six questions into three participant pages with two questions each. Page 1 contains the important-disagreement pair, Page 2 contains the team-initiative pair, and Page 3 contains the separate pressure questions. Hidden Head/Heart/Gut mappings remain in data only and are not rendered in participant questions or answers.
- **Balanced answer wording:** refined Questions 1–4 so options are parallel and similarly desirable; all Question 2 answers now begin with “Whether.” Question 5 uses Clarity, Connection, and Choice. Question 6 uses Uncertainty / Ambiguity, Disconnection / Separation, and Constraint / Restriction. IDs and hidden mappings are unchanged.
- **Structure and safeguards:** participant answers continue to shuffle independently for every question and render as separate stacked question blocks. Core, Admin, and guarded publishing validation now require three parts with two questions each. Answer cards use a compact desktop row for the answer text and Most/Least controls, while mobile keeps stacked controls and 44px tap targets. Selecting Most or Least changes only that radio control, never the entire answer row; selected Most uses forest green and selected Least uses muted clay red. Question headings use the site’s soft gold background and deeper gold accent border. Scenario context uses a cool slate background. Fallback content, Admin guidance, cache versions, tests, and internal documentation were updated together.
- **Code, content, and deploy:** release commit `4736c75` is pushed to `journeycoach/Production` main. Vercel production deployment `dpl_8t6SV1FpfvocqQe8Y5s5nX3xmFUU` is READY and assigned to `https://www.journeycoach.co`. Saved draft and published database content match under guarded writes; published SHA-256 is `9c755c466240199077e10d06390843a9328948178e29d517e344103b1eba7431`. Existing profiles, tiebreaker, title, intro, instructions, and alignment were preserved.
- **Verified:** all five Leadership Lens scoring, pattern, contact, Admin, and route suites pass, including 40,000 ranked answer sets. The isolated guarded-SQL suite also passes. Protected-stage asset checks matched the exact release. The public API returns three parts, six questions, and the approved wording. A live browser completed all six questions and rendered the Analytical profile at 12/12 with 18 total points. Production error scan returned 0 records in the 10-minute post-release window.
- No deployment is needed for this handoff-only documentation commit.

## 2026-11-11 · Codex, six-question Leadership Lens production release

- **Live now:** replaced the nine-question assessment with the approved six questions in two parts while preserving Most like me / Least like me, shuffled participant answer order, hidden Head/Heart/Gut mappings, result profiles, lowest-lens content, contact handoff, and the tie-only final reflection. Ranked scoring is now 18 total points, 12 maximum per lens; a 4+ lead is Strong, 3 is Clear, and 0–2 is Moderate. Leads of 1–2 retain the higher profile and show the close explanation.
- **Admin and content:** Assessment Studio and the guarded Admin API now require two parts with three questions each. Both `leadership_lens_draft_v1` and `leadership_lens_published_v1` were updated under exact draft/live baseline guards. Published SHA-256: `3909cb2894fac6bc003995bb6f76c242cc277f6c09ebfa790b23f18045b47f44`. Fallback content matches the published six-question structure; existing profiles and tiebreaker content were preserved.
- **Code and deploy:** commits `c815c00` and `ca331c9` are pushed to `journeycoach/Production` main. Final Vercel production deployment `dpl_4YpMkA4bGfxPWfuvJ1bTwePB3HEm` is READY and assigned to `https://www.journeycoach.co`.
- **Verified:** all Leadership Lens scoring, pattern, contact, Admin, route, and isolated guarded-SQL tests pass, including 40,000 ranked answer sets. Local browser tests covered a 12/6/0 clear result and a 6/6/6 tie resolved by the final reflection. The public browser completed all six questions and rendered the Relational profile at 12/12 with 18 total points. Public API returns version 3, two parts, six exact questions, one Head/Heart/Gut answer per question, and the corrected scoring note. Production error scan returned 0 records in the 10-minute post-release window.
- No deployment is needed for this handoff-only documentation commit.

## 2026-10-29 · Claude, centers only

- John asked that questions and answers link only to the three centers, not Enneagram type numbers. Live content and code already carry only `center` (head/heart/gut); no type numbers appear on the site. Updated AGENTS.md and docs/leadership-lens.md design principle 3 from "type coverage" to "center focus only". Removed type mappings from John's Claude Doc answer key. No deploy needed (docs only).

## 2026-10-27 · Claude, lowest-lens panel on every result

- **Code (needs deploy):** "What You Likely Miss" now appears on every result. A lowest score within 1 point of the next lens adds "Your scores are close, so treat this as a lighter signal." A three-way tie shows all three texts with an even-scores note. "Where Your Attention Goes" card gets a sand tint (#f4f1ea, border #8a7a5c). pattern v6, results v15, CSS v7. Tests updated; all five suites pass.

## 2026-10-27 · Claude, result card colors

- **Code (needs deploy):** High Side (gold #f7efdd / #a27e3e), Low Side (clay #f6ebe4 / #a5654a) and What You Likely Miss (slate #edf0f2 / #5f7480) cards get tinted backgrounds with a 4px left border, matching the existing sage Opportunity card. Classes `high-side` and `low-side` added in js/leadership-lens-results.js (v14); CSS v=6.

## 2026-10-27 · Claude, spacing fix

- **Code (needs deploy):** 26px gap below the "What You Likely Miss" panel so it no longer touches "Your Leadership Opportunity" (css/leadership-lens-results.css, now v=5). Open: John is choosing background colors for the High Side, Low Side and What You Likely Miss cards.

## 2026-10-27 · Claude, "What You Likely Miss" panel

- **Code (needs deploy):** results page adds a "What You Likely Miss" panel for the lowest-scoring lens (`describeLowest` and `DEFAULT_MISSED` in js/leadership-lens-pattern.js). Hidden when the lowest is within 1 point of the next lens or all three tie; shows both when two tie for lowest. Admin editor gains a "What you likely miss" field per result profile. Cache bumps: pattern v5, results v13, admin leadership-lens.js v22, fallback v=missed-20261027. New tests in tests/leadership-lens-pattern.mjs; all five suites pass.
- **Published (live, harmless before deploy):** each result profile now has a `missed` text (same as DEFAULT_MISSED). Stored published SHA-256 63ccaa37...; fallback matches exactly.
- Not yet checked in a browser: the panel renders only after deploy. After `vercel --prod`, preview any profile at /leadership-lens-results.html?lens=head (illustrative scores put the other two lenses tied lowest, so both panels show).

## 2026-10-27 · Claude, answer balance pass

- **Published (live, no deploy):** eight wording changes so every answer is equally easy to mark Most or Least. Head answers in the scenarios now carry their own cost (reorg-q2-head, reorg-q3-head, challenge-q1-head, challenge-q3-head); challenge-q1-heart reframed from image to confidence; reorg-q3-heart shortened and "looked" removed; pattern-q3-heart no longer reads as a humblebrag; tie-head "Fear of..." softened to "Concern about...". Removed repeated signal words ("scenarios", "replaying", third Heart "looked").
- Stored published setting SHA-256 cbc8f9e6...; fallback data/leadership-lens-draft.js matches it exactly; fallback cache version v=balance-20261027.
- Confirmed John's deploy of the tie-only rule is live (core v9 served; the content API now returns the tie-only scoringNotes via upgradeConfig).
- All five test suites pass.

## 2026-10-27 · Claude, final reflection on ties only

- **Published (live, no deploy):** final reflection Gut answer is now "Frustration when something is not right or not in my control." (was "Anger at..."), because few leaders will choose "anger" and it was steering close Gut results away from Gut. Intro box note now reads "A short follow-up may appear to help clarify which perspective to explore." Public API SHA-256 b19a3e62...; fallback matches exactly.
- **Code (needs deploy):** ranked results now show the final reflection only on an exact tie for the top score (`closeGap` 0). Leads of 1 or 2 keep the higher-scoring profile and still show the "Two perspectives are close" panel via a new `close` flag (`nearGap` 2); the panel no longer says the reflection overrode a higher score. Legacy single-choice rules unchanged. Default panel note and scoring notes updated. Cache bumps: core v9, pattern v4, leadership-lens.js v20 (admin v21), results v12, fallback v=ties-20261027.
- Tests updated for the tie-only rule and the close panel; all five suites pass. Simulation: reflection now appears in about 13% of random results (was 57%).
- Prompted by John's result: Instinctive 11, Analytical 10, reflection picked Analytical.

## 2026-10-27 · Claude, new scenarios published

John asked to replace the live questions with the version developed in his Claude Doc "Leadership Lens Assessment Answer Key" (scenario version) and to verify the results logic.

- **Published (live now, no deploy needed):** three sections. 1) "A reorganization is announced" (reorg-q1 to q3), 2) "Your numbers are challenged" (challenge-q1 to q3), 3) "Looking back" (pattern-q1 to q3: reaction to manage, best contribution, most common criticism). New final reflection: fear / how I am seen / anger at what is not right. Panel note updated to "Two scenarios and a look back at your working life, three questions each." Intro, instructions, intro box title/body and all three result profiles unchanged. Contractions removed per site style.
- Published through the guarded Admin API: saved draft first, confirmed draft matched and published was unchanged, then published. Public API now matches the tested config exactly (SHA-256 90a876e0...).
- **Verified:** all five test suites pass; 300,000 random ranked answer sets all resolve to a primary lens (with the final reflection when needed); consistent answer patterns score 18/18 Strong for the intended lens; random answering splits evenly across lenses. Walked the live page twice: consistent Gut answers gave The Instinctive Lens 18/18 Strong; Head 14 / Heart 13 triggered the final reflection with only those two options, and choosing Heart showed The Relational Lens with the close-score explanation.
- **Code (needs deploy):** data/leadership-lens-draft.js now equals the published wording exactly; cache version bumped to v=scenarios-20261027 in Leadership-Lens.html, leadership-lens-results.html, admin/leadership-lens.html. tests/leadership-lens-scoring.mjs: the invalid-mapping check now duplicates another answer's center instead of assuming the first answer is not Head.
- **Open for John:** the eyebrow still reads "Scenario 3 of 3" on the Looking back section; the Gut result profile's High Side still uses "clarity" and "momentum," which lean away from the instinct/boundaries focus of the new questions; the intro box body has a typo ("this assessments offers"). Older editor tabs will now get a 409 and must reload.

## 2026-10-25 · Codex, cleanup release

John explicitly requested all updates published. Pulled main (already current, clean). Deployed an isolated git archive of c7df3ac, so shared editor files were not overwritten. Production READY: dpl_E65pN4aTdjNvUrfLBj4aywEyQKab, https://www.journeycoach.co. Confirmed saved draft exactly matched approved October 24 snapshot; published it with guardedAssessmentWrite using both original draft/live baselines. Public API now exactly matches the approved snapshot, and fetched assessment/editor/results assets match the release. All five cleanup items are live; nothing remains pending from this release. Reload existing Admin tabs before editing (older clients now receive 409 rather than overwrite newer content). This handoff-only commit needs no deployment.

## 2026-10-24 · Codex, five approved cleanup items

Started from clean, current main at 242d7d4. Implemented all five John approved: guarded Admin saves/publishes compare both loaded draft/live snapshots under PostgreSQL row locks (old clients without baselines receive 409); preserves unsaved edits and instructs export/reload/merge on conflict. Admin preview now uses Most/Least selections and clears the opposite choice on the same answer. Participant and preview rank controls include answer text in accessible labels. Results explain 2/1/0, 18 maximum per lens, 27 total and contact percentage denominator. Cache versions bumped.

Five targeted Gut answers refined around autonomy, holding ground, and quiet resistance. Saved ONLY to the latest production Admin draft with an exact prior-value guard; published wording was NOT changed. Snapshot: docs/leadership-lens-cleanup-draft-2026-10-24.json. Fallback and legacy third-scenario upgrade wording also updated, preserving all other wording and mappings. Do not republish an older editor tab.

Code is committed/pushed but NOT deployed. John should close existing editors, then run `vercel --prod` from Production. After deployment reload the Admin editor, review the saved draft, and Publish wording when ready. Until deployment, production still uses the older editor without conflict protection.

All four normal suites pass, plus tests/leadership-lens-settings-route.mjs. Integration test `node --env-file=.env.local tests/leadership-lens-settings.mjs` passes guarded write/conflict cases in an automatically dropped TEMP table; no production rows touched by that test. No manual browser walkthrough of these latest changes yet. Full rewrite or scoring changes were not made.

## 2026-10-24 · Codex

Read-only assessment review requested by John. Pulled origin/main (already current at 55c6652); working tree was clean. Downloaded live assessment sources separately into /tmp/leadership-review-live-20261024 and public wording into /tmp/leadership-live-review-20261024.json. Eight assessment/editor source files matched the local checkout. Production deployment: dpl_6ie39HnW1gFLTWJmLAtztNanxihC. All four documented test suites pass (including 40,000 ranked cases). No application code, database wording, or deployment changed.

Review findings: stale editor publishing remains last-write-wins with no revision check; ranked radios have repeated Most/Least labels without the associated answer text in their accessible names; Admin Preview still renders single-choice inputs despite ranked instructions. Editorial concern: Q7 Gut wording (lead/set direction/make something strong happen) conflicts with the original boundary/autonomy focus, and several calm/peace/direct-conversation answers identify behavior more than motivation. Intro naming Head/Heart/Gut remains an optional priming concern already flagged by Claude. Recommend conflict protection first, then accessibility/preview fixes, then user-reviewed wording refinement. No deployment needed for this internal note.

## 2026-10-23 · Claude

**State at end of session: everything live, GitHub and the Mac folder in sync, nothing waiting to deploy.**

- Restored the October 19 question rewrite in the editor. Sometime between October 19 and 23, an editor tab with older wording was published and reverted the questions, answers, final reflection and instructions. John's newer intro and intro box edits were kept.
- Added `AGENTS.md`, `CLAUDE.md` and this log so Claude and Codex can hand work to each other.
- Open: Vercel still does not deploy from GitHub pushes (see `AGENTS.md`, Deploying).
- Open: the intro box now names the Head, Heart and Gut centers before people answer. It came in with John's intro edits; he has not said whether he wants it. The October 19 bias review had moved that naming to the Results page. Ask John before changing it.

## 2026-10-20 · Claude

- Hid `docs/`, `tests/` and `exports/` from the live site via `.vercelignore`.
- Removed four unused hero images. Only `assets/leadership-lens-hero-v5.png` is used.
- Rewrote `docs/leadership-lens.md` for the current scoring.
- Tested whether GitHub pushes deploy: they do not yet.

## 2026-10-19 · Claude

- Switched scoring to Most like me / Least like me (2/1/0 points, 27 total, 18 max per lens). Updated results, close-score panel, contact summary and tests.
- Rewrote all nine questions and the final reflection for balance and Enneagram type coverage.
- Moved Head/Heart/Gut naming from the intro to the Results page.
- Language cleanup on results (removed "triad", reduced hedging), new three-lens illustration (magnifying glass, spectacles, compass).
- Brought GitHub up to date with everything deployed since October 15.

## 2026-10-16 to 2026-10-17 · Codex

- Added the third scenario ("An opportunity to shape something new"), close-score final reflection, contact form prefill from results, collapsible sections in the editor, and the language review in `docs/leadership-lens-language-review-2026-10-16.md`.

## 2026-10-15 · Claude

- Shipped the Leadership Lens assessment, results page and admin editor that Codex started; added formatting tools, floating Save/Publish, editable intro box, and the Resources page card.
