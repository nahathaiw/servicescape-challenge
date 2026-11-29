// Tiny realtime store with two backends behind one API:
//  • Firebase Realtime Database (live classroom, every phone connected)
//  • Demo mode (no setup): localStorage + BroadcastChannel, so several tabs
//    on one computer can play together. Used automatically until a Firebase
//    config is filled in, or forced with ?demo in the URL.
import { firebaseConfig } from './firebase-config.js?v=5';

const params = new URLSearchParams(location.search);
export const DEMO = params.has('demo') || !firebaseConfig.apiKey;
export const TS = '__SERVER_TIME__';
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';

function fill(v, ts) {
  if (v === TS) return ts();
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v)) o[k] = fill(v[k], ts);
    return o;
  }
  return v;
}

export function connect(room) {
  return DEMO ? demoStore(room) : firebaseStore(room);
}

async function firebaseStore(room) {
  const [{ initializeApp }, A, D] = await Promise.all([
    import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-database.js`)]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  await auth.authStateReady(); // reuse the same anonymous identity after a reload
  const user = auth.currentUser || (await A.signInAnonymously(auth)).user;
  const db = D.getDatabase(app);
  let offset = 0;
  D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { offset = s.val() || 0; });
  const r = p => D.ref(db, p ? `rooms/${room}/${p}` : `rooms/${room}`);
  const fx = v => fill(v, D.serverTimestamp);
  return {
    uid: user.uid, room, demo: false,
    get: async p => (await D.get(r(p))).val(),
    set: (p, v) => D.set(r(p), fx(v)),
    update: (p, v) => D.update(r(p), fx(v)),
    remove: p => D.remove(r(p)),
    on: (p, cb) => D.onValue(r(p), s => cb(s.val())),
    onConnection: cb => D.onValue(D.ref(db, '.info/connected'), s => cb(!!s.val())),
    now: () => Date.now() + offset,
    // Pokes are kept outside the room, so phones never download everyone's taps.
    poke: n => D.set(D.ref(db, `pokes/${room}/${user.uid}`), { n, at: D.serverTimestamp() }),
    onPokes: cb => D.onValue(D.ref(db, `pokes/${room}`), s => cb(s.val() || {})),
  };
}

function demoStore(room) {
  const KEY = `ssc-demo-${room}`;
  let uid;
  try { uid = sessionStorage.getItem('ssc-uid'); } catch { /* private mode */ }
  if (!uid) {
    uid = 'u' + Math.random().toString(36).slice(2, 10);
    try { sessionStorage.setItem('ssc-uid', uid); } catch { /* ignore */ }
  }
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel(KEY) : null;
  const subs = new Set(), pokeSubs = new Set();
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const parts = p => (p ? p.split('/').filter(Boolean) : []);
  const getAt = (t, p) => { let o = t; for (const k of parts(p)) { if (o == null) return null; o = o[k]; } return o ?? null; };
  const setAt = (t, p, v) => {
    const ks = parts(p); if (!ks.length) return v ?? {};
    let o = t;
    for (const k of ks.slice(0, -1)) { if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}; o = o[k]; }
    const last = ks[ks.length - 1];
    if (v === null || v === undefined) delete o[last]; else o[last] = v;
    return t;
  };
  const fire = () => { const t = read(); subs.forEach(s => s.cb(structuredClone(getAt(t, s.p)))); };
  const write = t => { localStorage.setItem(KEY, JSON.stringify(t)); bc?.postMessage(1); fire(); };
  if (bc) bc.onmessage = fire;
  addEventListener('storage', e => { if (e.key === KEY) fire(); });
  const fx = v => fill(v, () => Date.now());
  return Promise.resolve({
    uid, room, demo: true,
    get: async p => structuredClone(getAt(read(), p)),
    set: async (p, v) => write(setAt(read(), p, fx(v))),
    update: async (p, obj) => { let t = read(); for (const k of Object.keys(obj)) t = setAt(t, [p, k].filter(Boolean).join('/'), fx(obj[k])); write(t); },
    remove: async p => write(setAt(read(), p, null)),
    on: (p, cb) => { const s = { p, cb }; subs.add(s); setTimeout(() => cb(structuredClone(getAt(read(), p))), 0); return () => subs.delete(s); },
    onConnection: cb => cb(true),
    now: () => Date.now(),
    poke: n => {
      const k = `${KEY}-pokes`, t = (() => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } })();
      t[uid] = { n, at: Date.now() }; localStorage.setItem(k, JSON.stringify(t)); bc?.postMessage('p'); pokeSubs.forEach(f => f(t));
    },
    onPokes: cb => {
      const k = `${KEY}-pokes`, read = () => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
      pokeSubs.add(cb);
      addEventListener('storage', e => { if (e.key === k) cb(read()); });
      setTimeout(() => cb(read()), 0);
    },
  });
}

export function newRoomCode() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 5 }, () => A[Math.floor(Math.random() * A.length)]).join('');
}

// In-memory store with the same API, for solo mode (nothing leaves the browser).
export function memoryStore(uid = 'you') {
  let tree = {};
  const subs = new Set();
  const parts = p => (p ? p.split('/').filter(Boolean) : []);
  const getAt = p => { let o = tree; for (const k of parts(p)) { if (o == null) return null; o = o[k]; } return o ?? null; };
  const setAt = (p, v) => {
    const ks = parts(p); if (!ks.length) { tree = v ?? {}; return; }
    let o = tree;
    for (const k of ks.slice(0, -1)) { if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}; o = o[k]; }
    const last = ks[ks.length - 1];
    if (v === null || v === undefined) delete o[last]; else o[last] = v;
  };
  let queued = false;
  const fire = () => {
    if (queued) return; queued = true;
    queueMicrotask(() => { queued = false; subs.forEach(s => s.cb(structuredClone(getAt(s.p)))); });
  };
  const fx = v => fill(v, () => Date.now());
  return {
    uid, room: 'SOLO', demo: true,
    get: async p => structuredClone(getAt(p)),
    set: async (p, v) => { setAt(p, fx(v)); fire(); },
    update: async (p, obj) => { for (const k of Object.keys(obj)) setAt([p, k].filter(Boolean).join('/'), fx(obj[k])); fire(); },
    remove: async p => { setAt(p, null); fire(); },
    on: (p, cb) => { const s = { p, cb }; subs.add(s); queueMicrotask(() => cb(structuredClone(getAt(p)))); return () => subs.delete(s); },
    onConnection: cb => cb(true),
    now: () => Date.now(),
  };
}
