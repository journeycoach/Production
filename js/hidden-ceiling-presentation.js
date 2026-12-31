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
  const ranking = view.ranks ? `<section class="results-card"><h2 class="results-card-label">How you ranked your responses</h2>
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
    <h2 style="margin:0;${label};color:#845f2c">How you ranked your responses</h2>
    <table aria-label="Most natural responses. ${e(v.focus.counts)}" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;border-collapse:collapse;text-align:center;font:15px/1.4 Arial,sans-serif;color:#203e36">
      <thead><tr bgcolor="#20483f" style="color:#ffffff">${['Focus','Most','Middle','Least'].map(t=>`<th scope="col" style="padding:10px 3px">${t}</th>`).join('')}</tr></thead>
      <tbody>${v.ranks.map(([title,...values],i)=>`<tr bgcolor="${i%2?'#f6f4ee':'#fcfbf8'}">
        <th scope="row" style="padding:10px 3px">${e(title)}</th>
        ${values.map((n,j)=>`<td style="padding:10px 3px;${j===0?'background:#e1eee6;font-weight:bold;font-size:18px':''}">${n}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
    <p style="margin:0;color:#54675f;font-size:14px">Your focus reflects the responses you chose as most natural in each of the nine situations.</p>` : '';
  const [prompt,question] = v.sections[3];
  const guide = v.guides[0];
  const icons = ['focus','overlook','ceiling'];
  const table = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Your leadership focus</title></head><body style="margin:0;background:#ecebe6">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all">See where your attention goes and choose one shift to try this week.</div>
  <table ${table} bgcolor="#ecebe6"><tr><td align="center">
  <!--[if mso]><table role="presentation" width="620"><tr><td><![endif]-->
  <table ${table} bgcolor="#fdfbf7" style="max-width:620px;text-align:left">
    <tr><td bgcolor="#143c35" style="padding:15px 6%;font:bold 21px ${serif};color:white">
      <img src="https://www.journeycoach.co/assets/images/logo.png" width="39" height="39" alt="" style="vertical-align:middle"> Your Journey Coach
    </td></tr>
    <tr><td bgcolor="#f6efe1" style="padding:24px 6%;border-bottom:1px solid #e7dcc9;${body}">
      <p style="margin:0 0 15px;${label};color:#845f2c">The Leader’s Hidden Ceiling Assessment</p>
      <p style="margin:0;overflow-wrap:anywhere">${e(name)}, your leadership focus is</p>
      <h1 style="margin:8px 0;font:bold 36px/1.15 ${serif};color:#143c35">${e(focus)}</h1>
      <p style="margin:0 0 15px;font:italic 22px/1.35 ${serif};color:#406056">${e(subtitle)}</p>
      <p style="margin:0">${e(v.focus.detail)}</p>
      ${button('https://www.journeycoach.co'+guide.url,'Download your guide (PDF) ↓','#1b5146','#ffffff')}
    </td></tr>
    <tr><td style="padding:24px 6%;${body}">
      ${rankings}
      ${v.sections.slice(0,3).map(([title,copy],i)=>`
        <table ${table} style="margin-top:14px"><tr><td bgcolor="#ffffff" style="padding:16px;border:1px solid #e8dfd3;border-radius:10px;${body}">
          <table ${table}><tr>
            <td width="37"><img src="https://www.journeycoach.co/assets/images/hc-email-${icons[i]}.png" width="27" height="27" alt="" style="display:block"></td>
            <td><h2 style="margin:0;font:bold 18px/1.3 Arial,sans-serif;color:#143c35">${e(title)}</h2></td>
          </tr></table>
          <p style="margin:8px 0 0">${e(copy)}</p>
        </td></tr></table>`).join('')}
      <p style="margin:12px 0 20px;color:#54675f;font-size:14px">${e(v.limitation)}</p>
      <table ${table}><tr><td bgcolor="#f6efe1" style="padding:18px;border-left:4px solid #be9555">
        <h2 style="margin:0 0 10px;${label};color:#845f2c">${e(prompt)}</h2>
        <p style="margin:0;font:italic 22px/1.35 ${serif};color:#143c35">${e(question)}</p>
      </td></tr></table>
      <p style="margin:14px 0 0">${e(v.next)}</p>
    </td></tr>
    ${calendlyUrl ? `<tr><td bgcolor="#143c35" style="padding:24px 6%;${body};color:#ffffff">
      <h2 style="${heading};color:white;font-size:25px">Explore your next step</h2>
      <p style="margin:0">In a 20-minute alignment call, we can talk through a recent leadership decision and what your responses might help you notice.</p>
      ${button(calendlyUrl,'Schedule an Alignment Call →','#d5ad6e','#143c35')}
    </td></tr>` : ''}
    <tr><td style="padding:24px 6%;${body}">With respect,<br>
      <strong style="font:bold 20px/1.5 ${serif};color:#143c35">John Paine</strong><br>Executive Coach · Your Journey Coach
    </td></tr>
  </table>
  <!--[if mso]></td></tr></table><![endif]-->
  </td></tr></table></body></html>`;
}
