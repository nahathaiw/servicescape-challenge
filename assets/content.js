// Everything the game says. Findings come from Wang, Wu, Gao & Mattila (2025),
// Psychology & Marketing 42(3), 799–816 — Tables 2–4. Nothing here is invented.

export const PAPER = {
  cite: 'Wang, P., Wu, L., Gao, L., & Mattila, A. S. (2025). The servicescape and its impact on consumer satisfaction: A meta-analysis. Psychology & Marketing, 42(3), 799–816.',
  doi: 'https://doi.org/10.1002/mar.22152',
};

export const CORR_NOTE =
  'ρ values are corrected correlations pooled from 80 studies. They show how strongly each dimension is linked to satisfaction, not proof of cause, and some sectors rest on only a few studies.';

export const DIMENSIONS = [
  ['Ambient conditions', 'Lighting, music, temperature, scent'],
  ['Spatial layout & functionality', 'How the space is arranged, and whether it works'],
  ['Signs, symbols & artifacts', 'Directions, brand cues, décor and art'],
  ['Employees', 'The social atmosphere staff create'],
  ['Other customers', 'Who shares the space, and how crowded it feels'],
];

export const SLIDES = [
  { id: 'lobby', type: 'lobby', kicker: 'Part 3 · The Servicescape Challenge',
    head: 'The Servicescape Challenge', sub: 'Scan the code with your phone camera to join.', art: 'phone' },

  { id: 'q1', type: 'quiz', n: 1, kicker: 'Quiz · Question 1 of 3', time: 20, art: 'airport',
    head: 'What matters most at the airport?',
    sub: 'Travellers mostly want to get from A to B. Which dimension had the strongest link with their satisfaction?',
    opts: ['Ambient conditions', 'Spatial layout & functionality', 'Signs, symbols & artifacts', 'Employees', 'Other customers'], correct: 2,
    rho: 'ρ 0.76', explainK: 'In the study · Airports',
    explain: 'Signs, symbols & artifacts had the strongest link. Spatial layout & functionality was close behind (ρ 0.71).',
    source: 'Source ✱ Wang et al. 2025, Table 3' },

  { id: 'q2', type: 'quiz', n: 2, kicker: 'Quiz · Question 2 of 3', time: 20, art: 'restaurant',
    head: 'What matters most in a restaurant?',
    sub: 'Diners come for a mix of things: taste, atmosphere and company. Which dimension had the strongest link with their satisfaction?',
    opts: ['Ambient conditions', 'Spatial layout & functionality', 'Signs, symbols & artifacts', 'Employees', 'Other customers'], correct: 3,
    rho: 'ρ 0.80', explainK: 'In the study · Restaurants',
    explain: 'Employees had the strongest effect in the whole study. Other customers came in at ρ 0.57.',
    source: 'Source ✱ Wang et al. 2025, Table 3' },

  { id: 'q3', type: 'quiz', n: 3, kicker: 'Quiz · Question 3 of 3', time: 20, art: 'lesson',
    head: "What's the big lesson?",
    sub: 'Which conclusion does the paper support?',
    opts: ['Employees are always most important', 'Physical design beats social interaction',
      "It depends on customers' goals and context", 'Invest equally in all five dimensions'], correct: 2,
    rho: 'Goal → fit', explainK: 'The main finding',
    explain: 'Every dimension raises satisfaction, but none wins everywhere. The one that best helps customers reach their main goal matters most.',
    source: 'Source ✱ Wang et al. 2025' },

  { id: 'board', type: 'board', kicker: 'Leaderboard · After 3 questions', head: 'Top 3', art: 'podium' },

  { id: 'p1', type: 'poll', kicker: 'Poll 1 of 2 · No right answer', art: 'twoRooms',
    head: 'Same food, same price. Which restaurant?',
    opts: ['Beautiful interior, rude staff', 'Ordinary interior, excellent staff'],
    discuss: 'Would your answer change on a first date?',
    link: 'In the study, employees had the strongest link with restaurant satisfaction (ρ 0.80).' },

  { id: 'p2', type: 'poll', kicker: 'Poll 2 of 2 · No right answer', art: 'serviceStyle',
    head: 'Which service style do you prefer?',
    opts: ['Staff check on you often and offer help', 'Staff leave you alone unless you ask'],
    discuss: 'Should global chains adapt their service to each country, or keep it the same everywhere?',
    link: 'Culture shifts this: employees mattered more in high power distance cultures (r 0.40).' },

  { id: 'cloud', type: 'cloud', kicker: 'Word cloud · Your turn', art: 'walkout',
    head: 'What would make you never go back?',
    sub: 'One thing that would make you never return to a restaurant. Keep it short.',
    discuss: 'Which answers fit the five dimensions, and which fall outside them, like food or price?' },

  { id: 'end', type: 'end', kicker: 'The takeaway', art: 'cafe',
    head: 'No single dimension wins everywhere.',
    sub: "Customers' goals and context decide what matters most." },
];

export const QUIZ_IDS = SLIDES.filter(s => s.type === 'quiz').map(s => s.id);
export const LETTERS = ['A', 'B', 'C', 'D', 'E'];

// Kahoot-style scoring: 1000 for an instant correct answer, down to 500 at the buzzer.
export function scoreFor(elapsedMs, timeS) {
  const f = Math.min(1, Math.max(0, elapsedMs / (timeS * 1000)));
  return Math.round(1000 - 500 * f);
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
