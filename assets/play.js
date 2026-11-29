import { connect, DEMO, TS } from './store.js?v=5';
import { derive, rankOf } from './game.js?v=5';
import { renderPhone } from './views.js?v=5';
import { esc } from './content.js?v=5';
import { poke, enableTilt } from './cafe3d.js?v=5';

const params = new URLSearchParams(location.search);
const room = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const el = document.getElementById('phone');

if (!room) {
  el.innerHTML = `<div class="pbar mono"><span>Servicescape ✱ Challenge</span></div><h2>Join a game</h2>
    <form id="code" autocomplete="off"><label class="k mono" for="c">Room code from the big screen</label>
    <input class="input" id="c" maxlength="6" placeholder="e.g. K7Q2M" style="text-transform:uppercase" autofocus>
    <button class="go">Join →</button></form><a class="fine" href="./">What is this?</a>`;
  document.getElementById('code').onsubmit = e => {
    e.preventDefault();
    const c = document.getElementById('c').value.trim().toUpperCase();
    if (c) location.search = `?room=${encodeURIComponent(c)}${params.has('demo') ? '&demo' : ''}`;
  };
} else start();

async function start() {
  let store;
  try { store = await connect(room); } catch (e) {
    el.innerHTML = `<h2>Couldn't connect</h2><p class="q">${esc(e.message || e)}</p>`; return;
  }
  if (!(await store.get('owner'))) {
    el.innerHTML = `<div class="pbar mono"><span>Servicescape ✱ Challenge</span></div><h2>Room ${esc(room)} not found</h2>
      <p class="q">Check the code on the big screen.</p><a class="go link" href="play.html${DEMO && params.has('demo') ? '?demo' : ''}">Try another code</a>`;
    return;
  }
  let data = {};
  const local = {}; // optimistic answers before the server echoes them back
  const buzz = p => { try { navigator.vibrate?.(p); } catch { /* not supported */ } };
  let lastReveal = '';

  const draw = () => {
    const d = derive(data, store.now());
    const me = data.players?.[store.uid];
    const id = d.slide.id;
    const mine = d.answers[store.uid]?.c ?? local[id] ?? null;
    const r = rankOf(d.board, store.uid);
    if (d.st.phase === 'reveal' && d.slide.type === 'quiz' && lastReveal !== id) {
      lastReveal = id; buzz(mine === d.slide.correct ? [30, 40, 30] : 120);
    }
    renderPhone(el, {
      joined: !!me, name: me?.name, room, slide: d.slide, phase: d.st.phase, left: d.left, leftExact: d.leftExact,
      myAnswer: mine, myWords: Object.values(data.words?.[store.uid] || {}),
      result: d.st.phase === 'reveal' ? { pts: data.points?.[id]?.[store.uid] || 0 } : null,
      counts: d.counts, mode: 'play', ...(r || {}),
    }, handlers);
  };

  const handlers = {
    join: name => store.set(`players/${store.uid}`, { name, joinedAt: TS }),
    answer: i => {
      const d = derive(data, store.now());
      if (d.st.phase !== 'question' || local[d.slide.id] != null) return;
      if (d.slide.type === 'quiz' && d.leftExact <= 0) return;
      local[d.slide.id] = i; draw(); buzz(15);
      store.set(`answers/${d.slide.id}/${store.uid}`, { c: i, t: TS }).catch(() => { delete local[d.slide.id]; draw(); });
    },
    word: text => {
      const n = Object.keys(data.words?.[store.uid] || {}).length;
      if (n < 3) store.set(`words/${store.uid}/w${n}`, text);
    },
    next: () => {},
    poke: () => {
      const now = Date.now();
      if (now - lastPoke < 450) return;
      lastPoke = now; pokes += 1; buzz(8);
      poke(); // wiggle my own café too
      Promise.resolve(store.poke(pokes)).catch(() => {});
    },
    tilt: async () => { await enableTilt(); el._key = null; draw(); },
  };
  let lastPoke = 0, pokes = 0;

  let queued = false;
  const redraw = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; draw(); }); };
  store.on('', v => { data = v || {}; redraw(); });
  setInterval(() => { if (derive(data, store.now()).st.phase === 'question') draw(); }, 250);
}
