// Solo mode: the real game engine, running in memory, with simulated classmates.
// Bot answers and words are made up for the demo; the questions and findings are real.
import { SLIDES } from './content.js?v=5';
import { memoryStore, TS } from './store.js?v=5';
import { derive, makeHost, rankOf } from './game.js?v=5';
import { renderStage, renderPhone } from './views.js?v=5';
import { poke, enableTilt } from './cafe3d.js?v=5';

const BOTS = ['Mei', 'Arun', 'Ploy', 'Kai', 'Yu-Ting', 'Sam', 'Hao', 'Nina', 'Jun', 'Lucas', 'Aiko', 'Ben',
  'Fah', 'Wei', 'Omar', 'Lena', 'Tao', 'Mira', 'Jia', 'Noah', 'Pim', 'Ravi', 'Chen', 'Ana'];
const WEIGHTS = { q1: [2, 4, 14, 2, 2], q2: [3, 2, 2, 14, 3], q3: [3, 3, 15, 3], p1: [5, 19], p2: [9, 15] };
const WORDS = ['rude staff', 'dirty toilet', 'slow service', 'cockroach', 'rude staff', 'bad smell', 'cold food',
  'overpriced', 'too loud', 'rude staff', 'hair in food', 'dirty', 'long wait', 'ignored', 'sticky tables',
  'slow service', 'dirty toilet', 'bad food'];

const store = memoryStore('you');
const host = makeHost(store, () => data);
const stage = document.getElementById('stage');
const phone = document.getElementById('phone');
const box = document.getElementById('stagebox');
let data = {};
const timers = new Set();
const later = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
const clearAll = () => { timers.forEach(clearTimeout); timers.clear(); };
const pick = w => { let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return i; return 0; };
const rand = (a, b) => a + Math.random() * (b - a);

await store.set('owner', 'host');
await store.set('state', { i: 0, id: 'lobby', phase: 'ready' });

let seen = '', pendingBots = [], autoPoll = '', lastPoke = 0;
function onState() {
  const d = derive(data, store.now()), id = d.slide.id, key = `${id}|${d.st.phase}`;
  if (key === seen) return;
  seen = key; clearAll(); pendingBots = [];
  const bots = d.players.filter(p => p.uid !== 'you');
  if (d.slide.type === 'quiz' && d.st.phase === 'question') {
    // Bots answer over the 20 seconds; right answers tend to come a little faster.
    pendingBots = bots.map(b => {
      const c = pick(WEIGHTS[id]);
      const ms = c === d.slide.correct ? rand(2500, 12000) : rand(4000, 17000);
      return { b, c, ms, t: later(ms, () => answerBot(id, b.uid, c, d.st.startedAt + ms)) };
    });
  }
  if (d.slide.type === 'poll' && d.st.phase === 'question')
    bots.forEach(b => later(rand(600, 5000), () => answerBot(id, b.uid, pick(WEIGHTS[id]))));
  if (d.slide.type === 'cloud')
    bots.slice(0, 16).forEach((b, i) => later(rand(500, 7000), () => store.set(`words/${b.uid}/w0`, WORDS[i % WORDS.length])));
}
function answerBot(id, uid, c, t = TS) {
  const d = derive(data, store.now());
  if (d.slide.id === id && d.st.phase === 'question' && !d.answers[uid]) store.set(`answers/${id}/${uid}`, { c, t });
}

const handlers = {
  join: async name => {
    await store.set('players/you', { name, joinedAt: TS });
    BOTS.forEach((n, i) => later(250 + i * 140, () => store.set(`players/b${i}`, { name: n, joinedAt: TS })));
    // A few simulated classmates poke the screen while everyone waits.
    for (let i = 0; i < 9; i++) later(rand(1500, 16000), () => { if (derive(data, store.now()).slide.type === 'lobby') poke(BOTS[Math.floor(Math.random() * BOTS.length)]); });
  },
  poke: () => {
    const now = Date.now();
    if (now - lastPoke < 300) return;
    lastPoke = now; poke(data.players?.you?.name);
  },
  tilt: async () => { await enableTilt(); phone._key = null; draw(); },
  answer: i => {
    const d = derive(data, store.now());
    if (d.st.phase !== 'question' || d.answers.you) return;
    store.set(`answers/${d.slide.id}/you`, { c: i, t: TS });
    // Don't make a solo player wait for 24 bots: the rest answer within ~1.5 s.
    if (d.slide.type === 'quiz') pendingBots.forEach(p => { clearTimeout(p.t); later(rand(200, 1500), () => answerBot(d.slide.id, p.b.uid, p.c, d.st.startedAt + p.ms)); });
  },
  word: text => {
    const n = Object.keys(data.words?.you || {}).length;
    if (n < 3) store.set(`words/you/w${n}`, text);
  },
  next: () => {
    const d = derive(data, store.now());
    if (d.slide.type === 'end') return location.reload();
    host.next();
  },
};

function nextFor(d, me) {
  const s = d.slide, ph = d.st.phase;
  if (!me) return null;
  if (s.type === 'lobby') return d.players.length > 1 ? 'Start the quiz →' : null;
  if (s.type === 'quiz') return ph === 'ready' ? 'Start the timer →' : ph === 'reveal' ? (s.n === 3 ? 'See the leaderboard →' : 'Next question →') : null;
  if (s.type === 'board') return 'On to the polls →';
  if (s.type === 'poll') return ph === 'reveal' ? 'Next →' : null;
  if (s.type === 'cloud') return Object.keys(data.words?.you || {}).length ? 'Next →' : 'Skip →';
  if (s.type === 'end') return 'Play again ↺';
  return 'Next →';
}

function fit() { stage.style.transform = `scale(${box.clientWidth / 1600})`; }
addEventListener('resize', fit);

function draw() {
  const d = derive(data, store.now());
  const me = data.players?.you;
  renderStage(stage, { ...d, phase: d.st.phase, idx: d.st.i, total: SLIDES.length, mode: 'solo', room: 'SOLO', hidden: new Set() });
  const label = nextFor(d, me), r = rankOf(d.board, 'you');
  renderPhone(phone, {
    joined: !!me, name: me?.name, room: 'SOLO', slide: d.slide, phase: d.st.phase, left: d.left, leftExact: d.leftExact,
    myAnswer: d.answers.you?.c ?? null, myWords: Object.values(data.words?.you || {}),
    result: d.st.phase === 'reveal' ? { pts: data.points?.[d.slide.id]?.you || 0 } : null,
    counts: d.counts, mode: 'solo', canNext: !!label, nextLabel: label, ...(r || {}),
  }, handlers);
  document.getElementById('progress').style.width = `${(d.st.i / (SLIDES.length - 1)) * 100}%`;
  fit();
}

store.on('', v => { data = v || {}; onState(); draw(); });
setInterval(() => {
  host.tick();
  const d = derive(data, store.now());
  // Polls: show results a moment after everyone (you + bots) has voted.
  if (d.slide.type === 'poll' && d.st.phase === 'question' && d.answers.you && d.answered >= d.players.length && autoPoll !== d.slide.id) {
    autoPoll = d.slide.id; later(900, () => host.next());
  }
  if (d.st.phase === 'question') draw();
}, 200);
