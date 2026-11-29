// Game logic shared by the live host, the phones and solo mode.
import { SLIDES, QUIZ_IDS, scoreFor } from './content.js?v=5';
import { TS } from './store.js?v=5';

export function derive(data, now) {
  const st = data?.state || { i: 0, id: 'lobby', phase: 'ready' };
  const slide = SLIDES[st.i] || SLIDES[0];
  const players = Object.entries(data?.players || {})
    .map(([uid, p]) => ({ uid, name: p.name, at: p.joinedAt || 0 }))
    .sort((a, b) => a.at - b.at);
  const answers = data?.answers?.[slide.id] || {};
  const counts = (slide.opts || []).map((_, i) => Object.values(answers).filter(a => a.c === i).length);
  const answered = Object.keys(answers).length;
  let leftExact = slide.time || 0;
  if (slide.type === 'quiz' && st.phase === 'question' && st.startedAt)
    leftExact = Math.max(0, (st.startedAt + slide.time * 1000 - now) / 1000);
  if (slide.type === 'quiz' && st.phase === 'reveal') leftExact = 0;
  const totals = {};
  for (const id of QUIZ_IDS)
    for (const [uid, pts] of Object.entries(data?.points?.[id] || {})) if (uid !== '_r') totals[uid] = (totals[uid] || 0) + pts;
  const board = players.map(p => ({ uid: p.uid, name: p.name, pts: totals[p.uid] || 0 }))
    .sort((a, b) => b.pts - a.pts || a.at - b.at);
  const agg = new Map();
  for (const ws of Object.values(data?.words || {}))
    for (const w of Object.values(ws || {})) {
      const key = String(w).toLowerCase().trim().replace(/\s+/g, ' ').replace(/[.!?,]+$/, '');
      if (!key) continue;
      const e = agg.get(key) || { key, text: key, count: 0 };
      e.count++; agg.set(key, e);
    }
  // Biggest words in the middle of the cloud.
  const sorted = [...agg.values()].sort((a, b) => b.count - a.count).slice(0, 36);
  const words = [];
  sorted.forEach((w, i) => (i % 2 ? words.push(w) : words.unshift(w)));
  return { st, slide, players, answers, counts, answered, leftExact, left: Math.ceil(leftExact), totals, board, words };
}

export function rankOf(board, uid) {
  const i = board.findIndex(b => b.uid === uid);
  return i < 0 ? null : { rank: i + 1, of: board.length, total: board[i].pts };
}

// Host controls: works with any store (Firebase, demo or memory).
export function makeHost(store, getData) {
  let busy = false, allInSince = 0;
  const setState = s => store.set('state', s);
  const phaseOn = (i, back) => {
    const s = SLIDES[i], d = getData();
    if (s.type === 'quiz') return back && d?.points?.[s.id] ? 'reveal' : 'ready';
    if (s.type === 'poll') return back ? 'reveal' : 'question';
    if (s.type === 'cloud') return 'question';
    return 'show';
  };
  const goTo = (i, back = false) => {
    if (i < 0 || i >= SLIDES.length) return;
    return setState({ i, id: SLIDES[i].id, phase: phaseOn(i, back) });
  };
  const guard = fn => async (...a) => { if (busy) return; busy = true; try { await fn(...a); } finally { busy = false; } };

  const start = guard(async (st, s) => {
    await store.remove(`answers/${s.id}`);
    await store.remove(`points/${s.id}`);
    await setState({ i: st.i, id: s.id, phase: 'question', startedAt: TS });
  });
  const reveal = guard(async () => {
    const { st, slide: s, answers } = derive(getData(), store.now());
    if (s.type !== 'quiz' || st.phase !== 'question') return;
    const pts = { _r: 0 };
    for (const [uid, a] of Object.entries(answers)) {
      const elapsed = a.t - st.startedAt;
      if (a.c === s.correct && elapsed <= s.time * 1000 + 1500) pts[uid] = scoreFor(elapsed, s.time);
    }
    await store.set(`points/${s.id}`, pts);
    await setState({ ...st, phase: 'reveal' });
  });

  return {
    next: () => {
      const { st, slide } = derive(getData(), store.now());
      if (slide.type === 'quiz' && st.phase === 'ready') return start(st, slide);
      if (slide.type === 'quiz' && st.phase === 'question') return reveal();
      if (slide.type === 'poll' && st.phase === 'question') return setState({ ...st, phase: 'reveal' });
      return goTo(st.i + 1);
    },
    prev: () => goTo(derive(getData(), store.now()).st.i - 1, true),
    restart: () => goTo(0),
    nextLabel: () => {
      const { st, slide } = derive(getData(), store.now());
      if (slide.type === 'quiz') return { ready: 'Start timer', question: 'Reveal answer' }[st.phase] || 'Next';
      if (slide.type === 'poll' && st.phase === 'question') return 'Show results';
      return st.i >= SLIDES.length - 1 ? '' : 'Next';
    },
    // Called often: reveals a quiz answer when time runs out or everyone has answered.
    tick: () => {
      const d = derive(getData(), store.now());
      if (d.slide.type !== 'quiz' || d.st.phase !== 'question') { allInSince = 0; return; }
      const allIn = d.players.length > 0 && d.answered >= d.players.length;
      if (allIn && !allInSince) allInSince = Date.now();
      if (!allIn) allInSince = 0;
      if (d.leftExact <= 0 || (allInSince && Date.now() - allInSince > 900)) reveal();
    },
  };
}
