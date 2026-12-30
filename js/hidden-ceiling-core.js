// Shared by the form and the scoring API. Only the focus of attention is scored.
export const VERSION = 'hc-2';
const centers = ['head', 'heart', 'action'];
const sections = ['Natural attention', 'Internal experience', 'Attention under pressure'];
const question = (id, title, choices) => ({
  id, title, section: sections[Math.floor((Number(id.slice(1)) - 1) / 3)], options: choices.map(([center, text]) => ({ center, text }))
});

export const ASSESSMENT_FORM = {
  version: VERSION,
  format: 'most-least',
  intro: {
    eyebrow: 'Start here',
    title: 'Where should I send your results?',
    copy: 'As you consider each of the nine situations, notice where your attention goes before you decide how to respond. Choose the response that feels most natural and the one that feels least natural. The remaining response falls in the middle. There are no right or wrong answers.'
  },
  questions: [
    question('q1', 'A project you expected to go well falls behind. Which question comes to mind first?', [
      ['head', 'What is contributing to the delay?'],
      ['action', 'What needs to happen to regain momentum?'],
      ['heart', 'How is this affecting the people involved?']
    ]),
    question('q2', 'You walk into a meeting where a decision has stalled. What is the first thing you notice?', [
      ['heart', 'The tension between two people who usually work well together.'],
      ['head', 'The different assumptions people are making about the same issue.'],
      ['action', 'The hesitation over who has the authority to make the call.']
    ]),
    question('q3', 'You are presented with an unexpected opportunity. What captures your attention first?', [
      ['action', 'My instinctive sense of whether to pursue it.'],
      ['heart', 'How personally meaningful this opportunity could be.'],
      ['head', 'The possibilities and implications I begin to see.']
    ]),
    question('q4', 'You leave a meeting where your proposal received little response. Which question stays with you?', [
      ['action', 'What would it take to move this forward?'],
      ['head', 'What might I have overlooked in my proposal?'],
      ['heart', 'How did my proposal land with the group?']
    ]),
    question('q5', 'Your team accomplishes something that initially seemed out of reach. What stands out to you most?', [
      ['head', 'Discovering what made the breakthrough possible.'],
      ['heart', 'Seeing what the accomplishment meant to the team.'],
      ['action', 'Overcoming the obstacles that stood in the way.']
    ]),
    question('q6', 'A highly valued member of your leadership team unexpectedly announces their resignation. What occupies your attention first?', [
      ['heart', 'How their departure will affect the relationships within the team.'],
      ['action', 'What needs to be addressed to maintain continuity.'],
      ['head', 'What may have led to their decision to leave.']
    ]),
    question('q7', 'A colleague challenges your judgment in front of your team. What do you notice first in yourself?', [
      ['heart', 'A sense of being personally exposed.'],
      ['head', 'A sense of doubt about my judgment.'],
      ['action', 'An instinctive urge to push back.']
    ]),
    question('q8', 'An important decision affecting your area of responsibility is made without your involvement. What is most unsettling?', [
      ['action', 'The loss of influence over something I am responsible for.'],
      ['heart', 'What my exclusion might suggest about how I am valued.'],
      ['head', 'The uncertainty about the implications of the decision.']
    ]),
    question('q9', 'A key stakeholder asks for a commitment before you are ready to give one. What weighs on you most?', [
      ['head', 'The uncertainty of what I am agreeing to.'],
      ['action', 'The pressure of having my options restricted.'],
      ['heart', 'The possibility of disappointing someone who matters to me.']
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
  const leastScores = { ...scores };
  for (const q of ASSESSMENT_FORM.questions) {
    const pick = answers[q.id];
    if (!Object.hasOwn(answers,q.id) || !completeRanking(q,pick)) return null;
    scores[q.options[pick.most].center]++;
    leastScores[q.options[pick.least].center]++;
  }
  return { version: VERSION, center: describeProfile(scores).center, scores, leastScores };
}

export const names = { head: 'Head', heart: 'Heart', action: 'Action' };
export function describeProfile(scores) {
  const [first, second, third] = [...centers].sort((a,b) => scores[b] - scores[a]);
  const a = scores[first], b = scores[second], c = scores[third];
  const total = a + b + c;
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
export function getGuide(center) {
  return guideFiles[center] ? { url: `/assets/downloads/hidden_ceiling_${guideFiles[center]}.pdf`, label: `${(center === 'inconclusive' ? centers : center.split('_')).map(k => names[k]).join(' + ')} leadership guide` } : null;
}
