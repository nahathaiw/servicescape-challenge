import { SLIDES } from './content.js?v=5';
import { connect, DEMO, TS, newRoomCode } from './store.js?v=5';
import { derive, makeHost } from './game.js?v=5';
import { renderStage } from './views.js?v=5';
import { qrSvg } from './qr.js?v=5';
import { poke } from './cafe3d.js?v=5';

const params = new URLSearchParams(location.search);
let room = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
if (!room) { room = newRoomCode(); params.set('room', room); history.replaceState(null, '', `?${params}`); }

const stage = document.getElementById('stage');
const $ = id => document.getElementById(id);
const fit = () => {
  const s = Math.min(innerWidth / 1600, innerHeight / 900);
  stage.style.transform = `translate(${(innerWidth - 1600 * s) / 2}px,${(innerHeight - 900 * s) / 2}px) scale(${s})`;
};
addEventListener('resize', fit); fit();

const fail = msg => { $('notice').innerHTML = msg; $('notice').hidden = false; };

let store;
try { store = await connect(room); } catch (e) {
  fail(`<b>Couldn't connect.</b> ${e.message || e}<br>Check the Firebase setup in the README, or <a href="host.html?demo">try demo mode</a>.`);
  throw e;
}

const owner = await store.get('owner');
if (!owner) {
  await store.set('owner', store.uid);
  await store.set('createdAt', TS);
  await store.set('state', { i: 0, id: 'lobby', phase: 'ready' });
} else if (owner !== store.uid) {
  fail(`Room <b>${room}</b> is run by another host. <a href="host.html${DEMO ? '?demo' : ''}">Start your own room →</a>`);
  throw new Error('not owner');
}

document.querySelector('.ctl a').href = params.has('demo') ? 'host.html?demo' : 'host.html';
const join = new URL(`play.html?room=${room}${DEMO ? '&demo' : ''}`, location.href);
const joinShort = `${join.host}${join.pathname}`;
const qr = qrSvg(join.href);
if (DEMO) { $('demo').hidden = false; $('phoneLink').href = join.href; }

let data = {};
const hidden = new Set();
const host = makeHost(store, () => data);

function draw() {
  const d = derive(data, store.now());
  renderStage(stage, {
    ...d, slide: d.slide, phase: d.st.phase, idx: d.st.i, total: SLIDES.length, mode: 'host',
    room, joinShort, qrSvg: qr, hidden,
  });
  const label = host.nextLabel();
  $('next').textContent = label ? `${label} →` : 'End';
  $('next').disabled = !label;
  $('prev').disabled = d.st.i === 0;
  $('pos').textContent = `${d.st.i + 1} / ${SLIDES.length}`;
}

let queued = false;
const redraw = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; draw(); }); };
store.on('', v => { data = v || {}; redraw(); });

// Pokes from phones jiggle the 3D café and float the poker's name up.
let seenPokes = null;
store.onPokes(all => {
  const first = !seenPokes; seenPokes ||= {};
  for (const [uid, p] of Object.entries(all)) {
    const prev = seenPokes[uid] ?? (first ? p.n : 0);
    seenPokes[uid] = p.n;
    for (let i = 0; i < Math.min(3, p.n - prev); i++) setTimeout(() => poke(data.players?.[uid]?.name), i * 120);
  }
});
store.onConnection(ok => { $('net').classList.toggle('off', !ok); $('net').title = ok ? 'Connected' : 'Reconnecting…'; });
setInterval(() => { host.tick(); if (derive(data, store.now()).st.phase === 'question') draw(); }, 200);

$('next').onclick = () => host.next();
$('prev').onclick = () => host.prev();
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
addEventListener('keydown', e => {
  if (e.target.closest('input,textarea')) return;
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); host.next(); }
  if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); host.prev(); }
  if (e.key === 'f' || e.key === 'F') $('full').click();
});
stage.addEventListener('click', e => {
  const w = e.target.closest('.cloud .w');
  if (!w) return;
  hidden.has(w.dataset.k) ? hidden.delete(w.dataset.k) : hidden.add(w.dataset.k);
  draw();
});

let idle = setTimeout(() => document.body.classList.remove('awake'), 5000);
document.body.classList.add('awake');
addEventListener('mousemove', () => {
  document.body.classList.add('awake'); clearTimeout(idle);
  idle = setTimeout(() => document.body.classList.remove('awake'), 2500);
});
