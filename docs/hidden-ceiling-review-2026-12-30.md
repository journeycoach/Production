# Hidden Ceiling assessment revision — local review, December 30, 2026

## Update before deployment

This is the earlier review record. The current local version uses Head, Heart and Action, seven individual PDFs, a separate completion table and a dedicated admin report. See the latest HANDOFF.md entry for the revised URLs and verification status. The original implementation notes below are historical.

## Purpose

John approved a nine-question exploration of attention. A leader can use the result to start a conversation about a possible blind spot. Identifying a specific Hidden Ceiling requires further exploration of behavior and impact. The earlier twelve-item working draft was never published.

## Audit of the actual repository

- The relevant assessment is `Hidden-Ceiling.html`, not the separate Leadership Lens or Identity Hidden Ceiling assessments.
- Before revision, fallback questions existed in both `js/hidden-ceiling.js` and `api/contact.js`; the database setting `assessment_form_config` could override both through `GET /api/contact?action=config`. The live database setting was not read or changed; this audit establishes the checked-out implementation, not exactly what a visitor saw in production.
- Each of nine questions assigned one point to Head, Heart or Action. Q5 explicitly asked what contribution the respondent valued, not what they did. Q7's critical-feedback choices described constructive relational reflection, improvement or comparison with data; none directly established overuse or a consequence. Q8 asked where attention went before a difficult decision; Q9 asked what the leader trusted under pressure. Neither established delay, avoidance, control, or consequences.
- Old scoring explicitly handled exact two-way ties, an exact three-way tie, and a one-point lead with a third center at least two points below second. This was not entirely missing, although the three-way result encouraged retaking and over-interpreted an equal split.
- For Heart 5, Head 1, Action 3, the old rule selected Heart. The result page calculated Math.round(5/9*100) = 56%; its confidence rules then labeled 50%+ with a lead of 2+ as Clear confidence. The arithmetic was correct, but there was no validation evidence that this was confidence. A blended result could also display the combined share of its two centers, not confidence.
- Heart result copy suggested softening hard decisions until the moment passed; Head suggested over-analysis and a dependence on certainty. Neither conclusion was independently supported by a behavior/impact item. Copies existed in browser preview, results page, server email and admin settings. Admin result fields and email templates could override the defaults. The old tie path skipped the result email. The API only tested the configuration signature if one was supplied.
- No dedicated Hidden Ceiling scoring/route tests were found in the tests folder. Leadership Lens tests exist but exercise a different assessment.

## Current review

Open `docs/Hidden-Ceiling-Review.html` directly in a browser. It embeds the same questions, scoring and reflection text, with a simplified layout and no contact capture or network requests. Regenerate it with `node tests/hidden-ceiling-review.mjs`.

The revised groups cover natural attention, internal experience and attention under pressure. Each group has three questions with Thinking, Feeling and Action appearing once in each answer position per group. Internal identifiers head, heart and action preserve compatibility. No Enneagram types or center stack are inferred. Each question requires distinct Most natural and Least natural selections. The third option falls in the middle. Only Most contributes to the focus profile. The page and email show all three counts. The encrypted result carries Most and Least totals, while the database retains Most totals only. The local /ranking preview also compares 2/1/0 points for review only. An exact top tie or a one-choice difference between the two highest scores shows both perspectives. Three equal counts receive their own reflection. Percentages describe the share of Most selections.

The page and email share seven sets of coaching prompts covering focus, attention, what may be overlooked, an example of a possible Hidden Ceiling and a question to explore. No frequency, impact or ceiling score is collected. The framework and close-score rule are editorial choices. No psychometric validation is implied.

## Integration and verification

The versioned form in js/hidden-ceiling-core.js replaces the old admin configuration for revised submissions. Existing local review safeguards remain in place. Old admin fields are retained for reference, automatic legacy campaign enrollment excludes hc-2, and immediate summaries still go out for all profiles in the application. Subscriber storage includes a nullable assessment_version column. Review existing PDF language, the old campaign and admin editing before a release. No database changes, outgoing email or publication were performed during review.

Run node tests/hidden-ceiling.mjs for all 19,683 combinations, balanced positions, incomplete answers, guides and result wording. Run node tests/hidden-ceiling-route.mjs for the mocked contact handler. For full page layout testing use node tests/hidden-ceiling-preview.mjs on a machine permitting loopback and visit http://127.0.0.1:8765/Hidden-Ceiling.html with fictional details. Browser rendering, responsive layout and live integrations remain unverified.
