import { names, describeProfile, getGuide } from './hidden-ceiling-core.js?v=10';

export const escapeHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Each profile offers a line of inquiry. No behavior, motive or consequence is scored.
const profiles = {
  head: [
    'Head · Understanding and Anticipation',
    'Your choices suggest that you often notice gaps in an explanation, question assumptions and imagine what might happen next. That can help a team see possibilities as well as risks.',
    'As you think ahead, you might miss a change in the mood of the room or your own instinct that it is time to take a stand.',
    'One possibility to explore is whether the search for a fuller picture sometimes leaves others waiting for a decision. Your answers alone cannot tell us whether that happens.',
    'Think of a recent decision. What did you learn by waiting, and what did others need from you in the meantime?'
  ],
  heart: [
    'Heart · Connection and Significance',
    'Your choices suggest that you often notice your own emotional response, how others relate to one another and what an exchange means to you. That sensitivity can help you pick up on an unspoken concern.',
    'When a response feels personal, it can be easy to overlook other explanations for what happened.',
    'Imagine interpreting silence as disapproval and then softening a recommendation the team needed to hear. If that happens repeatedly, what might it cost you and the team?',
    'Think of a moment when you felt overlooked. What did you assume it meant, and how did that shape what you said next?'
  ],
  action: [
    'Action · Instinct and Agency',
    'Your choices suggest that you often register a gut response, a burst of energy or a shift in who has a say. That awareness can help you recognize when to step in or hold a boundary.',
    'When you feel a strong pull to act or resist, you might miss what someone else is trying to protect or what remains unclear.',
    'One possibility to explore is whether you sometimes push back so quickly that others stop bringing you ideas that challenge your direction.',
    'Think of a recent disagreement. What did your first instinct pick up, and what became clearer after you heard the other person out?'
  ],
  head_heart: [
    'Head + Heart · Understanding People and Possibilities',
    'Your choices draw attention to both the reasoning behind a decision and how it will affect people.',
    'While gathering information and hearing concerns, you may miss the point when the team has enough to take a first step.',
    'If decisions repeatedly stay open while you seek more input, people may be waiting for direction. A recent example can help you see whether this fits.',
    'When did another round of input improve a recent decision, and when would a small experiment have taught you more?'
  ],
  head_action: [
    'Head + Action · Turning Insight into Direction',
    'Your choices suggest that you notice both what the facts imply and where your instincts point you.',
    'A sound plan with a clear owner can make it easy to miss reservations that people have yet to voice.',
    'If you regularly move from analysis to assignments before hearing concerns, you may find that agreement in the meeting gives way to resistance afterward.',
    'Whose perspective might have changed a recent plan if you had heard it before assigning the work?'
  ],
  heart_action: [
    'Heart + Action · Mobilizing and Supporting People',
    'Your choices suggest that you notice emotional shifts and feel a pull to respond to them.',
    'When the team needs help quickly, you may give less attention to what keeps producing the problem.',
    'If solving the immediate problem for someone becomes a habit, the same issue may keep coming back to you.',
    'Think of a problem someone has brought you twice. What could you ask that would help them understand and address the cause?'
  ],
  inconclusive: [
    'Head + Heart + Action · Exploring All Three Perspectives',
    'You chose responses about reasoning, emotional experience and instinct equally often. Your focus may depend on the situation.',
    'An even split leaves open what slips out of view in any one moment. Consider what you noticed first the last time you felt under pressure.',
    'A Hidden Ceiling may emerge when the same behavior repeatedly limits your impact. Look for a specific example before deciding which pattern, if any, fits.',
    'In your last difficult meeting, what held your attention, and what did someone else notice that you missed?'
  ]
};

export function resultView(result) {
  const focus = describeProfile(result.scores);
  const [title, attention, overlooked, ceiling, question] = profiles[focus.center];
  const guide = getGuide(focus.center);
  return {
    focus: { ...focus, title, detail: result.leastScores
      ? focus.detail.replace('of your choices', 'of your Most selections') : focus.detail },
    ranks: result.leastScores && Object.keys(names).map(k => {
      const most = result.scores[k], least = result.leastScores[k];
      return [names[k], most, focus.total - most - least, least];
    }),
    sections: [
      ['Where your attention goes', attention],
      ['What you may overlook', overlooked],
      ['Where a Hidden Ceiling may emerge', ceiling],
      ['A question to begin your exploration', question]
    ],
    limitation: 'These choices suggest where your attention may go first. They cannot establish a specific blind spot or its impact.',
    next: 'Ask a colleague who was there what they noticed. In coaching, we can compare examples and explore whether a pattern is limiting your leadership.',
    guides: [guide]
  };
}

export function sectionsHtml(view, email = false) {
  const e = escapeHtml;
  const ranking = view.ranks ? `<section class="results-card"><h2 class="results-card-label">How you ranked the responses</h2>
    <p>Your focus reflects your Most selections. The remaining response in each situation falls in the middle.</p>
    <table style="width:100%;text-align:center;margin:1em 0;font-size:0.9em">
    <thead><tr><th scope="col">Focus</th><th scope="col">Most</th><th scope="col">Middle</th><th scope="col">Least</th></tr></thead>
    <tbody>${view.ranks.map(([label,m,s,l]) => `<tr><th scope="row">${label}</th><td>${m}</td><td>${s}</td><td>${l}</td></tr>`).join('')}</tbody></table>
    <p>Least means less natural among these options. Think of a recent decision. What might you have seen if you had started with a perspective you ranked last?</p></section>` : '';
  return ranking + view.sections.map(([heading,body],i) => `
    <section class="results-card"><h2 class="results-card-label"${email ? ' style="font-size:19px"' : ''}>${e(heading)}</h2>
    <p>${e(body)}</p>${i === 3 ? `<p style="margin-top:1em">${e(view.next)}</p>` : ''}</section>`).join('');
}

export function buildResultEmail(name, result, calendlyUrl = '') {
  const v = resultView(result), e = escapeHtml;
  return `<div style="font-family:Georgia,serif;max-width:620px;margin:auto;color:#1a1d1e;line-height:1.6;padding:24px">
  <p>Hi ${e(name)},</p><h1>Your leadership focus</h1>
  <p><strong>${e(v.focus.title)}</strong></p><p>${e(v.focus.detail)}</p><p>${e(v.focus.counts)}</p>
  <p>${e(v.limitation)}</p>${sectionsHtml(v,true)}
  <p>For further reflection</p>${v.guides.map(g => `<p><a href="https://www.journeycoach.co${g.url}">${e(g.label)}</a></p>`).join('')}
  ${calendlyUrl ? `<p><a href="${e(calendlyUrl)}">Book an alignment call</a></p>` : ''}
  <p>With respect,<br>John Paine<br>Your Journey Coach</p></div>`;
}
