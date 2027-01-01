import { names, describeProfile, getGuide } from './hidden-ceiling-core.js?v=16';

export const escapeHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Each profile offers a line of inquiry. No behavior, motive or consequence is scored.
const profiles = {
  head: [
    'Head · Understanding and Anticipation',
    'You often look for gaps in an explanation, question assumptions and anticipate what might happen next. This can help a team see possibilities as well as risks.',
    'While making sense of a complex situation, you may miss a shift in the room or your own sense that it’s time to take a stand.',
    'The search for a fuller picture can keep a decision open long after the team needs direction. Sometimes what’s missing is a conversation no amount of analysis can replace.',
    'What do you already understand well enough to act on, and what might you be overlooking while you continue to think it through?'
  ],
  heart: [
    'Heart · Connection and Significance',
    'You often notice the meaning people attach to an exchange, including what it means to you. That sensitivity can help you build trust and recognize unspoken concerns.',
    'When a decision feels personal, you may overlook other explanations for someone’s response.',
    'Concern about how others will receive or value your contribution may influence what you say, what you soften or what you leave unsaid.',
    'What might you say or decide differently if you were less concerned about how your contribution would be received?'
  ],
  action: [
    'Action · Instinct and Agency',
    'You often sense when to step in, hold your ground or give a situation space. That instinct can help you recognize when a boundary matters.',
    'A strong instinct to act or resist can draw attention away from what someone else is trying to protect or what remains unclear.',
    'If your first instinct becomes difficult to reconsider, you may move ahead or resist a change before hearing what others see.',
    'When has your first instinct served you well, and when might a pause have revealed something equally important?'
  ],
  head_heart: [
    'Head + Heart · Understanding People and Possibilities',
    'You often consider both the complexity of a decision and its impact on people. This can help a team make thoughtful, inclusive decisions.',
    'As you consider implications and listen to concerns, you may miss the point when people need a clear direction.',
    'If you feel responsible for addressing every concern before setting a direction, people may appreciate being heard while still wondering what you’ve decided.',
    'Where might the people you lead benefit from greater clarity, even while some questions and concerns remain unresolved?'
  ],
  head_action: [
    'Head + Action · Turning Insight into Direction',
    'You often notice what the facts imply and where your instincts point you. That combination can help a team move through complexity.',
    'The clarity of your own thinking can make it easy to miss how much of the decision others are still processing.',
    'A plan can make sense to everyone in the meeting while the people responsible for carrying it out remain privately unconvinced.',
    'Where might you be interpreting agreement as commitment?'
  ],
  heart_action: [
    'Heart + Action · Mobilizing and Supporting People',
    'You often recognize what people are experiencing and feel a pull to respond. That energy can help you build loyalty, advocate for others and mobilize a team.',
    'An immediate need can draw your attention away from what keeps producing the problem.',
    'If you step in before understanding the situation, you may find yourself resolving the same concern again and again.',
    'What might become clearer if you paused to understand the pattern before responding to the immediate need?'
  ],
  inconclusive: [
    'Head + Heart + Action · Exploring All Three Perspectives',
    'Reasoning, emotional experience and instinct received similar weight in your rankings. Consider what brings each perspective to the foreground.',
    'A close result across nine situations leaves open what you might miss in any one moment. Think of a recent decision and what someone else saw that you missed.',
    'Expectations or pressure may sometimes shape your first response before you consider what the situation requires. Look for a recurring example in your own leadership.',
    'When the stakes are highest, which perspective tends to take over, and which becomes more difficult to access?'
  ]
};

const invitations = {
  head: 'What might you discover by questioning the first explanation that makes sense to you?',
  heart: 'Whose experience would be useful to understand before you move forward?',
  action: 'What first step could you take with what you already know?'
};
const pressurePrompts = {
  head: 'When you’re looking for an explanation, what helps you notice the impact on people or the need to act?',
  heart: 'When a relationship feels at stake, what helps you check your assumptions and decide where you stand?',
  action: 'When you feel a pull to respond or hold your ground, what helps you hear another perspective?'
};

// Pilot rules describe observed choices only. They never select an outcome.
function observations({ points, scores, leastScores, pressureScores }) {
  const items = [];
  const keys = Object.keys(names);
  const leader = values => keys.filter(k => values[k] === Math.max(...Object.values(values)));
  const pressure = keys.find(k => pressureScores?.[k] === 3);
  if (pressure) {
    const earlier = scores[pressure] - 3;
    const top = points ? leader(points) : [];
    const contrast = top.length === 1 && top[0] !== pressure;
    const comparison = contrast ? {
      title: names[top[0]] + ' overall, ' + names[pressure] + ' under pressure',
      text: `${names[top[0]]} earned the most points across all nine situations. You chose ${names[pressure]} as most natural in ${earlier || 'none'} of the first six situations and in all three pressure scenarios.`,
      prompt: `Think of a recent high-pressure decision. What did your ${names[pressure]} Center help you notice? What might your ${names[top[0]]} Center have added?`
    } : null;
    items.push({
      kind: 'pressure', title: 'What you noticed under pressure',
      text: 'You chose ' + names[pressure] + ' as most natural in all three pressure scenarios ' +
        (earlier ? 'and in ' + earlier + ' of the first six situations.' : 'and in none of the first six situations.') +
        ' Think about whether this pattern also shows up in your work.',
      prompt: pressurePrompts[pressure], contrast, ...comparison
    });
  }
  if (points) {
    const first = leader(scores), overall = leader(points);
    if (first.length === 1 && overall.length === 1 && first[0] !== overall[0]) {
      items.push({ kind:'first', title:'What caught your attention first',
        text: `You chose ${names[first[0]]} as Most natural more often than any other center (${scores[first[0]]} of nine). When middle rankings also count, ${names[overall[0]]} has the highest total.`,
        prompt:'When does your first response differ from the perspective you return to?' });
    }
  }
  const mixedCenters = keys.filter(k => scores[k] >= 3 && leastScores?.[k] >= 3);
  const least = mixedCenters.sort((a,b) => leastScores[b]-leastScores[a])[0] || keys.find(k => leastScores?.[k] >= 5);
  const tied = mixedCenters.filter(k=>leastScores[k] === leastScores[least]);
  if (tied.length > 1) {
    const subject = tied.length === 3 ? 'all three centers' : tied.map(k=>names[k]).join(' and ');
    items.push({
      kind:'least', title:'How your focus varies by situation',
      text:`You ranked ${subject} as both most natural and least natural in different situations. Each appeared as your least natural choice in ${leastScores[least]} of nine situations.`,
      prompt:'Think of two situations where you responded differently. What drew your attention in each, and what might you have missed?'
    });
  } else if (least) {
    const count = leastScores[least], most = scores[least];
    const mixed = most >= 3;
    items.push({
      kind: 'least', title: mixed ? 'A perspective that varies by situation' : 'A perspective worth inviting in',
      text: 'You ranked ' + names[least] + ' least natural in ' + count + ' of nine situations' +
        (mixed ? ' and most natural in ' + most + '. Consider what was different about those situations.'
          : '. You may use this center skillfully even if it rarely comes first.'),
      prompt: mixed ? 'What brings your ' + names[least] + ' Center to the foreground, and when does it recede?' : invitations[least]
    });
  }
  return items;
}

function focusDetail(focus, scores) {
  const [a,b,c] = Object.values(scores).sort((x,y) => y-x);
  if (a === 4 && b === 3 && c === 2) {
    const [x,y] = focus.center.split('_').sort((x,y) => scores[y]-scores[x]);
    return 'Your choices were closely distributed. You chose ' + names[x] + ' four times and ' + names[y] +
      ' three times, with the remaining two choices going to ' + names[Object.keys(names).find(k => scores[k] === c)] +
      '. Consider how the situation influences what you notice first.';
  }
  if (a === 3) return 'You chose each center three times. What determines which perspective comes to the foreground in a particular moment?';
  if (a === 4 || b === 4) return focus.detail + ' Together, these two perspectives accounted for ' + (a+b) + ' of your nine choices.';
  const emphasis = a >= 7 ? 'This perspective stood out across these situations.' :
    a === 6 ? 'This perspective came to the foreground fairly consistently.' :
    'You also drew on other perspectives in four situations.';
  return focus.detail + ' ' + emphasis;
}

// The same practice appears in the printable guide. Only the personal cue uses rankings.
const stretches = {
  head: [
    'Before you settle on a recommendation this week, ask someone affected by it how they see the decision. Listen before explaining your reasoning.',
    'What did I learn about their experience that I couldn’t see in the facts alone?'
  ],
  heart: [
    'When you sense hesitation this week, write down what you saw or heard. Then ask the other person what was on their mind.',
    'What did I observe, and what did I assume it meant?'
  ],
  action: [
    'The next time you feel ready to act this week, pause. Invite a colleague to offer a different view and repeat it back before you decide.',
    'What did the pause help me see, and how did it affect my next step?'
  ],
  head_heart: [
    'This week, choose a decision you’ve been discussing. Before the meeting ends, agree on one small step, who will take it and when you’ll check back.',
    'What can we try now that will teach us something useful?'
  ],
  head_action: [
    'Before you put a plan into motion this week, ask someone who will carry it out what excites them and what worries them.',
    'How might I adjust the plan in light of what I heard?'
  ],
  heart_action: [
    'When you feel an urge to fix a problem for someone this week, ask what they’ve already tried and what help they want.',
    'Which assumption about what they needed did I check before stepping in?'
  ],
  inconclusive: [
    'This week, choose a routine decision. Name one fact, one person’s experience and one possible next step. Try it again when the pressure rises.',
    'Which perspective was hardest to bring to mind under pressure, and what did it add?'
  ]
};

function leadershipStretch(center, result) {
  const [practice, prompt] = stretches[center];
  const keys = Object.keys(names);
  const pressure = keys.find(k => result.pressureScores?.[k] === 3);
  const least = keys.filter(k => result.leastScores?.[k] >= 5)[0];
  let cue = '';
  if (pressure) {
    cue = {
      head: 'Try this when you feel the pull to analyze a decision under pressure.',
      heart: 'Try this when you find yourself reading the room under pressure.',
      action: 'Try this when pressure makes you want to act right away.'
    }[pressure];
  } else if (least) {
    cue = {
      head: 'As you practice, check one assumption against the facts.',
      heart: 'As you practice, notice whose experience you may be missing.',
      action: 'As you practice, name one step you’re ready to take.'
    }[least];
  }
  return {title:'Your Leadership Stretch', practice, prompt, cue};
}

export function resultView(result) {
  const focus = describeProfile(result.scores, result.version);
  const [profileTitle, attention, overlooked, ceiling, question] = profiles[focus.center];
  // Keep the outcome key stable. Stable sorting preserves Head, Heart, Action for ties.
  const order = Object.keys(names).sort((a,b)=>result.scores[b]-result.scores[a]);
  const selected = order.filter(k=>focus.center === 'inconclusive' || focus.center.split('_').includes(k));
  const label = selected.map(k=>names[k]).join(' + ');
  const title = label + ' · ' + profileTitle.split(' · ')[1];
  const guide = getGuide(focus.center, order);
  if (focus.weighted) {
    focus.shares = order.map(k=>names[k]+' '+Math.round(result.scores[k]*100/focus.total)+'%').join(' · ');
    focus.counts = order.map(k=>names[k]+' '+result.scores[k]).join(' · ');
  }
  let detail = focus.weighted ? focus.detail : focusDetail(focus, result.scores);
  if (focus.weighted && selected.length === 3 && result.scores[order[0]] > result.scores[order[2]]) {
    detail = `${names[order[0]]} scored highest, followed by ${names[order[1]]} and ${names[order[2]]}. Just two points separate all three. Notice how your focus shifts with the situation.`;
  }
  const mostCounts = result.mostScores || result.scores;
  const scoring = focus.weighted
    ? 'Most natural earns 2 points, Middle earns 1 and Least natural earns 0. Nine situations add up to 27 points, with up to 18 for any one center.'
    : 'Your focus reflects your Most selections. The remaining response in each situation falls in the middle.';
  const sharesNote = 'Percentages show each center’s share of 27 points. They reflect preferences. They don’t measure skill. Rounding can make the total slightly above or below 100%.';
  let rule = '';
  if (focus.weighted && result.version !== 'hc-4') {
    if (focus.center === 'inconclusive') {
      rule = 'All three centers appear together when the highest and lowest scores are within 2 points of each other.';
    } else if (focus.center.includes('_')) {
      rule = 'Two centers share the lead when their scores are within 2 points, the gap to third place is larger, and the full range exceeds 2 points.';
    } else {
      rule = 'A lead of 3 or more points gives a single-center result. With scores of 11, 9 and 7, the even gaps suggest a slight preference for the leading center.';
    }
  }
  const points = focus.weighted ? order.map(k => result.scores[k]) : null;
  return {
    focus: { ...focus, title, detail: result.leastScores
      ? detail.replace('of your choices', 'of your Most selections') : detail },
    order, selected, label, scoring, points, rule, sharesNote: focus.weighted ? sharesNote : '',
    stretch: leadershipStretch(focus.center, result),
    observations: observations({ ...result, points: focus.weighted && result.scores, scores: mostCounts }),
    ranks: result.leastScores && order.map(k => {
      const most = mostCounts[k], least = result.leastScores[k];
      return [names[k], most, 9 - most - least, least];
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
    <p>${e(view.scoring)} ${e(view.sharesNote)}</p><p>${e(view.rule)}</p>
    <table style="width:100%;text-align:center;margin:1em 0;font-size:0.9em">
    <thead><tr><th scope="col">Focus</th><th scope="col">Most</th><th scope="col">Middle</th><th scope="col">Least</th></tr></thead>
    <tbody>${view.ranks.map(([label,m,s,l]) => `<tr><th scope="row">${label}</th><td>${m}</td><td>${s}</td><td>${l}</td></tr>`).join('')}</tbody></table>
    <p>Least means less natural among these options. Think of a recent decision. What might you have seen if you had started with a perspective you ranked last?</p></section>` : '';
  const extra = view.observations.map(item => `
    <section class="results-card"><h2>${e(item.title)}</h2>
    <p>${e(item.text)}</p><p>${e(item.prompt)}</p></section>`).join('');
  return view.sections.map(([heading,body],i) => `
    ${i === 3 ? extra : ''}<section class="results-card"><h2 class="results-card-label">${e(heading)}</h2>
    <p>${e(body)}</p>${i === 3 ? `<p style="margin-top:1em">${e(view.next)}</p>` : ''}</section>`).join('') + ranking +
    `<section class="results-card"><h2>${e(view.stretch.title)}</h2><p>${e(view.stretch.practice)}</p>
    ${view.stretch.cue ? `<p>${e(view.stretch.cue)}</p>` : ''}<p><em>${e(view.stretch.prompt)}</em></p></section>`;
}

// Inline styles and presentation tables keep the message usable without web fonts or external images.
export function buildResultEmail(name, result, calendlyUrl = '', resultToken = '') {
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
    <table aria-label="Rankings by center" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;border-collapse:collapse;text-align:center;font:15px/1.4 Arial,sans-serif;color:#203e36">
      <thead><tr bgcolor="#20483f" style="color:#ffffff">${['Center','Most','Middle','Least',...(v.points ? ['Points'] : [])].map(t=>`<th scope="col" style="padding:10px 3px">${t}</th>`).join('')}</tr></thead>
      <tbody>${v.ranks.map(([title,...values],i)=>`<tr bgcolor="${i%2?'#f6f4ee':'#fcfbf8'}">
        <th scope="row" style="padding:10px 3px">${e(title)}</th>
        ${values.map((n,j)=>`<td style="padding:10px 3px;${j===0 && !v.focus.weighted?'background:#e1eee6;font-weight:bold;font-size:18px':''}">${n}</td>`).join('')}${v.points ? `<td style="font-weight:bold;background:#e1eee6">${v.points[i]}</td>` : ''}</tr>`).join('')}</tbody>
    </table>` : '';
  const [prompt,question] = v.sections[3];
  const guide = v.guides[0];
  const [observation] = v.observations;
  const insight = observation ? `<h2 style="${heading}">${e(observation.title)}</h2>
      <p style="margin:0 0 8px">${e(observation.text)}</p>
      <p style="margin:0 0 18px;font:italic 18px/1.4 ${serif};color:#143c35">${e(observation.prompt)}</p>` : '';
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
      ${resultToken ? `${button('https://www.journeycoach.co/results.html?v=2&tok='+encodeURIComponent(resultToken),'View My Full Results','#143c35','#ffffff')}
      <p style="font-size:14px;margin:10px 0 16px">This private link works for 30 days. Anyone with this link can see your results. Please keep it confidential.</p>` : ''}
      ${button('https://www.journeycoach.co'+guide.url,'Download your guide (PDF) ↓','#1b5146','#ffffff')}
    </td></tr>
    <tr><td style="padding:24px 6%;${body}">
      ${v.focus.weighted ? `<p style="margin:0 0 16px;font-weight:bold;color:#143c35">${e(v.focus.shares)}</p>` : ''}
      ${observation?.contrast ? `<table ${table} style="margin:0 0 20px"><tr><td bgcolor="#eef5f0" style="padding:18px 18px 2px;border-left:4px solid #347365">${insight}</td></tr></table>` : ''}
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
      ${!observation?.contrast ? insight : ''}
      <table ${table}><tr><td bgcolor="#f6efe1" style="padding:18px;border-left:4px solid #be9555">
        <h2 style="margin:0 0 10px;${label};color:#845f2c">${e(prompt)}</h2>
        <p style="margin:0;font:italic 22px/1.35 ${serif};color:#143c35">${e(question)}</p>
      </td></tr></table>
      <table ${table} style="margin-top:20px"><tr><td bgcolor="#e9f2ed" style="padding:18px;border-left:4px solid #347365">
        <h2 style="${heading}">${e(v.stretch.title)}</h2>
        <p style="margin:0">${e(v.stretch.practice)}</p>
        ${v.stretch.cue ? `<p style="margin:8px 0 0">${e(v.stretch.cue)}</p>` : ''}
        <p style="margin:12px 0 0;font:italic 19px/1.4 ${serif};color:#143c35">${e(v.stretch.prompt)}</p>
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
