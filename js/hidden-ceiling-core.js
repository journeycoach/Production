// Shared by the form and the scoring API. Each question awards 2, 1 and 0 points across the three centers.
export const VERSION = 'hc-5';
export const supportedResultVersion = version => [VERSION, 'hc-4', 'hc-3', 'hc-2'].includes(version);
const centers = ['head', 'heart', 'action'];
const sections = ['Where Your Attention Goes', 'What Stays With You', 'What Surfaces Under Pressure'];
const question = (id, title, choices) => ({
  id, title, section: sections[Math.floor((Number(id.slice(1)) - 1) / 3)], options: choices.map(([center, text]) => ({ center, text }))
});

export const ASSESSMENT_FORM = {
  version: VERSION,
  format: 'most-least',
  intro: {
    eyebrow: 'Start here',
    title: 'Where should I send your results?',
    copy: 'Think about how you actually respond. Your first reaction may be different from the response you have learned to show as a leader. Choose the response that feels most natural and the one that feels least natural. Most natural earns 2 points, the middle response earns 1 and Least natural earns 0. There are no right or wrong answers.'
  },
  questions: [
    question('q1', 'A project you expected to go well falls behind. Which question comes to mind first?', [
      ['head', 'What is contributing to the delay?'],
      ['action', 'What needs to happen to regain momentum?'],
      ['heart', 'How is this affecting the people involved?']
    ]),
    question('q2', 'You join a meeting where an important decision has stalled. What draws your attention first?', [
      ['heart', 'The tension I sense between the people in the room.'],
      ['head', 'The different assumptions people are making about the issue.'],
      ['action', 'The moment when someone needs to take a stand and move the decision forward.']
    ]),
    question('q3', 'An unexpected opportunity presents itself. What captures your attention first?', [
      ['action', 'My instinctive sense of whether to pursue it.'],
      ['heart', 'How the opportunity connects with what matters to me.'],
      ['head', 'The possibilities and implications I begin to see.']
    ]),
    question('q4', 'You leave a meeting where your proposal received little response. Which question stays with you?', [
      ['action', 'Do I need to press the issue or give it more space?'],
      ['head', 'What might I have overlooked in my proposal?'],
      ['heart', 'How did my proposal land with the group?']
    ]),
    question('q5', 'Your team accomplishes something that initially seemed out of reach. As you reflect on the experience, what stands out most?', [
      ['head', 'The insight that changed how we approached the challenge.'],
      ['heart', 'What the accomplishment meant to the people involved.'],
      ['action', 'The moment we committed ourselves and moved forward despite the uncertainty.']
    ]),
    question('q6', 'A valued member of your leadership team unexpectedly resigns. What occupies your attention first?', [
      ['heart', 'How the departure will affect the people and relationships on the team.'],
      ['action', 'Where I need to step in to provide stability.'],
      ['head', 'What I may have missed that could help explain the decision.']
    ]),
    question('q7', 'A colleague challenges your judgment in front of your team. What is the first reaction you notice in yourself?', [
      ['heart', 'I become aware of how I am being perceived in the room.'],
      ['head', 'I begin examining whether there is something I have missed.'],
      ['action', 'I feel an immediate pull to hold my ground or respond.']
    ]),
    question('q8', 'An important decision affecting your area of responsibility is made without your involvement. What is most unsettling to you?', [
      ['action', 'Having less say in something I am responsible for.'],
      ['heart', 'What being left out might mean about my relationship with those involved.'],
      ['head', 'Not knowing the reasoning behind the decision or where it may lead.']
    ]),
    question('q9', 'A key stakeholder presses you for an immediate commitment. What weighs on you most?', [
      ['head', 'Whether I understand enough to make a sound commitment.'],
      ['action', 'Whether I am being pushed beyond what I am willing to agree to.'],
      ['heart', 'How my response might affect a relationship that matters to me.']
    ])
  ]
};
export const configSignature = () => JSON.stringify(ASSESSMENT_FORM);
export const preferenceCount = ASSESSMENT_FORM.questions.length;

export function completeRanking(q, pick) {
  return !!pick && typeof pick === 'object' && !Array.isArray(pick) &&
    Object.keys(pick).length === 2 && ['most','least'].every(k =>
      Object.hasOwn(pick,k) && Number.isInteger(pick[k]) && !!q.options[pick[k]]) &&
    pick.most !== pick.least;
}

export function scoreAssessment(answers) {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers) ||
      Object.keys(answers).length !== preferenceCount) return null;
  const scores = { head: 0, heart: 0, action: 0 };
  const mostScores = { ...scores };
  const leastScores = { ...scores };
  const pressureScores = { ...scores };
  for (const q of ASSESSMENT_FORM.questions) {
    const pick = answers[q.id];
    if (!Object.hasOwn(answers,q.id) || !completeRanking(q,pick)) return null;
    const first = q.options[pick.most].center;
    mostScores[first]++;
    scores[first] += 2;
    const middle = q.options[3 - pick.most - pick.least];
    scores[middle.center]++;
    if (q.section === sections[2]) pressureScores[first]++;
    leastScores[q.options[pick.least].center]++;
  }
  return { version: VERSION, center: describeProfile(scores).center, scores, mostScores, leastScores, pressureScores };
}

export const names = { head: 'Head', heart: 'Heart', action: 'Action' };
export function describeProfile(scores, version = VERSION) {
  const [first, second, third] = [...centers].sort((a,b) => scores[b] - scores[a]);
  const a = scores[first], b = scores[second], c = scores[third];
  const total = a + b + c;
  if (total === 27) {
    const counts = centers.map(k => names[k] + ' ' + scores[k]).join(' · ');
    const shares = centers.map(k => names[k] + ' ' + Math.round(100 * scores[k] / total) + '%').join(' · ');
    const base = { total, counts, shares, weighted: true };
    // hc-4 links retain the one-point rule used in the first weighted pilot.
    if (version !== 'hc-4') {
      const gap = a - b;
      if (a - c <= 2) return { ...base, center:'inconclusive', detail: a === c
        ? 'All three centers received the same number of points. Different rankings can lead to this tie.'
        : 'Just two points separate your highest and lowest scores. Explore how your focus shifts with the situation.' };
      if (gap <= 2 && b - c > gap) {
        const pair = centers.filter(k => k !== third);
        const detail = gap === 0 ? `${names[first]} and ${names[second]} tied at ${a} points each.`
          : `${names[first]} and ${names[second]} finished ${gap === 1 ? 'one point' : 'two points'} apart, with a wider gap to ${names[third]}.`;
        return { ...base, center:pair.join('_'), detail: detail + ' Explore how these two perspectives work together.' };
      }
      return { ...base, center:first, detail: gap <= 2
        ? `Your rankings suggest a slight preference for ${names[first]}. Notice when you draw on the other centers.`
        : `${names[first]} stood out across your rankings. Think about when this perspective serves you best.` };
    }
    if (a === c) return { ...base, center: 'inconclusive', detail: 'Each center received 9 points. Equal totals can come from different rankings. What brings each perspective to the foreground?' };
    if (a - b <= 1 && b > c) {
      const pair = centers.filter(k => k !== third);
      const detail = a === b
        ? `${names[first]} and ${names[second]} tied at ${a} points each.`
        : `${names[first]} earned ${a} points and ${names[second]} earned ${b}. Only one point separates them.`;
      return { ...base, center: pair.join('_'), detail: detail + (b - c === 1
        ? ` ${names[third]} was close behind at ${c}. Consider how the situation changes your focus.`
        : ' Explore how these two perspectives work together.') };
    }
    return { ...base, center:first, detail: `${names[first]} earned ${a} of 18 possible points, ${a-b} points ahead of ${b === c ? 'both other centers' : names[second]}.` };
  }
  // Earlier links contain nine Most selections, not weighted points.
  const counts = centers.map(k => `${names[k]}: ${scores[k]} of ${total}`).join(' · ');
  const base = { total, counts };
  if (a === c) return { ...base, center: 'inconclusive', detail: 'You chose each focus three times. No single focus stood out across these situations.' };
  if (a - b <= 1 && b > c) {
    const pair = centers.filter(k => k !== third);
    return { ...base, center: pair.join('_'), detail: a === b
      ? `${names[first]} and ${names[second]} tied with ${a} choices each. Explore both perspectives.`
      : `You chose ${names[first]} ${a} times and ${names[second]} ${b} times. With just one choice between them, both are worth exploring.` };
  }
  return { ...base, center: first, detail: `You chose ${names[first]} in ${a} of ${total} situations (${Math.round(a / total * 100)}% of your choices).` };
}

const guideFiles = {
  head: 'thinking_oriented_leader', heart: 'connection_oriented_leader', action: 'action_oriented_leader',
  head_heart: 'blended_head_heart_leader', head_action: 'blended_head_action_leader', heart_action: 'blended_heart_action_leader',
  inconclusive: 'head_heart_action'
};
// Bump with every guide release. The generator refreshes this revision.
const guideRevision = 'ef382226de1a';
export function getGuide(center, order = centers) {
  if (!guideFiles[center]) return null;
  const canonical = center === 'inconclusive' ? centers : center.split('_');
  const selected = order.filter(k => canonical.includes(k));
  const key = selected.join('_');
  const file = key === canonical.join('_') ? guideFiles[center] :
    selected.length === 2 ? 'blended_' + key + '_leader' : key;
  return { url: '/assets/downloads/hidden_ceiling_'+file+'.pdf?v='+guideRevision, label: selected.map(k=>names[k]).join(' + ') + ' leadership guide' };
}
