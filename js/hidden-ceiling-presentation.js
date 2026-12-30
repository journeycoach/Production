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

export function sectionsHtml(view) {
  const e = escapeHtml;
  const ranking = view.ranks ? `<section class="results-card"><h2 class="results-card-label">How you ranked the responses</h2>
    <p>Your focus reflects your Most selections. The remaining response in each situation falls in the middle.</p>
    <table style="width:100%;text-align:center;margin:1em 0;font-size:0.9em">
    <thead><tr><th scope="col">Focus</th><th scope="col">Most</th><th scope="col">Middle</th><th scope="col">Least</th></tr></thead>
    <tbody>${view.ranks.map(([label,m,s,l]) => `<tr><th scope="row">${label}</th><td>${m}</td><td>${s}</td><td>${l}</td></tr>`).join('')}</tbody></table>
    <p>Least means less natural among these options. Think of a recent decision. What might you have seen if you had started with a perspective you ranked last?</p></section>` : '';
  return ranking + view.sections.map(([heading,body],i) => `
    <section class="results-card"><h2 class="results-card-label">${e(heading)}</h2>
    <p>${e(body)}</p>${i === 3 ? `<p style="margin-top:1em">${e(view.next)}</p>` : ''}</section>`).join('');
}

// Inline styles and presentation tables keep the message usable without web fonts or external images.
export function buildResultEmail(name, result, calendlyUrl = '') {
  const v = resultView(result), e = escapeHtml;
  const [focus, subtitle] = v.focus.title.split(' · ');
  const serif = 'Georgia,Times New Roman,serif';
  const body = 'font:16px/1.6 Arial,Helvetica,sans-serif;color:#303e39';
  const heading = `margin:0 0 8px;font:bold 22px/1.25 ${serif};color:#19453e`;
  const label = 'font:bold 12px/1.5 Arial,sans-serif;letter-spacing:1.6px;text-transform:uppercase';
  const button = (href, text, bg, fg) => `
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 0">
      <tr><td bgcolor="${bg}" style="border-radius:6px;text-align:center;mso-padding-alt:14px 20px">
        <a href="${e(href)}" style="display:block;padding:14px 20px;font:bold 16px/1.35 Arial,sans-serif;text-decoration:none;color:${fg}">${e(text)}</a>
      </td></tr>
    </table>`;
  const rankings = v.ranks ? `
    <h2 style="${heading}">How you ranked the responses</h2>
    <p style="margin:0">Your focus reflects your Most selections. The remaining response in each situation falls in the middle.</p>
    <table width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;border-collapse:collapse;text-align:center;font:15px/1.4 Arial,sans-serif;color:#203e36">
      <thead><tr bgcolor="#20483f" style="color:#ffffff">${['Focus','Most','Middle','Least'].map(t=>`<th scope="col" style="padding:10px 3px">${t}</th>`).join('')}</tr></thead>
      <tbody>${v.ranks.map(([title,...values],i)=>`<tr bgcolor="${i%2?'#f6f4ee':'#fcfbf8'}">
        <th scope="row" style="padding:10px 3px">${e(title)}</th>
        ${values.map((n,j)=>`<td style="padding:10px 3px;${j===0?'background:#e1eee6;font-weight:bold;font-size:18px':''}">${n}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
    <p style="margin:0;color:#53605a;font-size:15px">Least means less natural among these options. Think of a recent decision. What might you have seen if you had started with a perspective you ranked last?</p>` : '';
  const [prompt,question] = v.sections[3];
  const guide = v.guides[0];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Your leadership focus</title></head><body style="margin:0;background:#f4f1ea">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f4f1ea"><tr><td align="center" style="padding:20px 8px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:620px;text-align:left">
    <tr><td bgcolor="#163d36" style="padding:28px 6% 32px;border-top:5px solid #c5a065">
      <p style="margin:0 0 25px;${label};color:#ebca92">Your Journey Coach</p>
      <h1 style="margin:0 0 6px;font:normal 22px/1.3 ${serif};color:#e1ede7">Your leadership focus</h1>
      <p style="margin:0;font:bold 36px/1.15 ${serif};color:#ffffff">${e(focus)}</p>
      <p style="margin:8px 0 0;font:italic 20px/1.35 ${serif};color:#ebca92">${e(subtitle)}</p>
    </td></tr>
    <tr><td style="padding:26px 6%;${body}">
      <p style="margin:0 0 10px">Hi ${e(name)},</p>
      <p style="margin:0 0 12px">${e(v.focus.detail)}</p>
      <p style="margin:0 0 14px;color:#19453e;font-size:15px;font-weight:bold">${e(v.focus.counts)}</p>
      <p style="margin:0;color:#53605a;font-size:15px">${e(v.limitation)}</p>
      ${v.sections.slice(0,3).map(([title,copy])=>`
        <h2 style="${heading};margin-top:24px">${e(title)}</h2>
        <p style="margin:0">${e(copy)}</p>`).join('')}
    </td></tr>
    <tr><td bgcolor="#faf3e5" style="padding:24px 6%;border-left:5px solid #c5a065">
      <p style="margin:0 0 10px;${label};color:#795526">${e(prompt)}</p>
      <p style="margin:0;font:italic 21px/1.45 ${serif};color:#173c34">${e(question)}</p>
    </td></tr>
    <tr><td style="padding:26px 6%;${body}">
      <p style="margin:0">${e(v.next)}</p>
      ${button('https://www.journeycoach.co'+guide.url,guide.label+' (PDF)','#20483f','#ffffff')}
    </td></tr>
    <tr><td style="padding:24px 6%;border-top:1px solid #e6e0d4;${body}">${rankings}</td></tr>
    <tr><td bgcolor="#eaf1ec" style="padding:24px 6%;${body}">
      ${calendlyUrl ? `<h2 style="${heading}">Explore your next step</h2>
      <p style="margin:0">A 20-minute alignment call is an opportunity to consider what these responses may mean in your leadership context.</p>
      ${button(calendlyUrl,'Book an alignment call','#dbb679','#172f29')}` : ''}
      <p style="margin:22px 0 0">With respect,<br><strong style="font:bold 20px/1.5 ${serif};color:#19453e">John Paine</strong><br>Your Journey Coach</p>
    </td></tr>
  </table></td></tr></table></body></html>`;
}
