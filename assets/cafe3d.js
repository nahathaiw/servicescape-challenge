// The exploded café: a tiny hand-rolled 3D renderer on <canvas>, no libraries.
// Five layers, one per servicescape dimension, drift apart and click back together.
// Big screen: follows the mouse. Phones: tilt or drag. Anyone can "poke" it.
import { DIMENSIONS } from './content.js?v=5';

const K = '#111111', Y = '#FFD600', C = '#F4F1E9', C2 = '#E9E4D6', GREY = '#6b6658';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const ENABLED = !new URLSearchParams(location.search).has('no3d') && !!document.createElement('canvas').getContext;

/* ---------- geometry builders (y up, room 4 wide × 3 deep × 2.2 tall) ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const avg = pts => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length, s[2] + p[2] / pts.length], [0, 0, 0]);

function solid(faces, center, fill, layer) {
  // Orient every face outward so back faces can be culled.
  return faces.map(pts => {
    const n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
    if (dot(n, sub(avg(pts), center)) < 0) pts = pts.slice().reverse();
    return { t: 'poly', pts, fill, layer, cull: true };
  });
}
function box(x0, y0, z0, x1, y1, z1, fill, layer) {
  const v = (x, y, z) => [x, y, z];
  const f = [
    [v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1)], [v(x0, y0, z0), v(x0, y1, z0), v(x1, y1, z0), v(x1, y0, z0)],
    [v(x0, y1, z0), v(x0, y1, z1), v(x1, y1, z1), v(x1, y1, z0)], [v(x0, y0, z0), v(x1, y0, z0), v(x1, y0, z1), v(x0, y0, z1)],
    [v(x1, y0, z0), v(x1, y1, z0), v(x1, y1, z1), v(x1, y0, z1)], [v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1), v(x0, y1, z0)],
  ];
  return solid(f, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], fill, layer);
}
function prism(cx, cz, y0, y1, r0, r1, n, fill, layer) {
  const ring = (y, r) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), y, cz + r * Math.sin((i / n) * Math.PI * 2)]);
  const a = ring(y0, r0), b = ring(y1, r1), f = [a.slice(), b.slice()];
  for (let i = 0; i < n; i++) f.push([a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]]);
  return solid(f, [cx, (y0 + y1) / 2, cz], fill, layer);
}
const quad = (pts, fill, layer, extra = {}) => ({ t: 'poly', pts, fill, layer, ...extra });
const line = (pts, layer, w = 1) => ({ t: 'line', pts, layer, w });
const head = (p, layer, mood = 'smile') => ({ t: 'head', p, r: 0.14, layer, mood });
const note = (p, layer) => ({ t: 'note', p, layer });

function person(x, z, layer, { seated = false, mood = 'smile', apron = false } = {}) {
  const base = seated ? 0.48 : 0, out = [];
  if (!seated) out.push(line([[x - 0.08, 0, z], [x - 0.08, 0.5, z]], layer), line([[x + 0.08, 0, z], [x + 0.08, 0.5, z]], layer));
  out.push(...box(x - 0.19, base + (seated ? 0.02 : 0.5), z - 0.11, x + 0.19, base + (seated ? 0.52 : 1.0), z + 0.11, apron ? Y : C, layer));
  out.push(head([x, base + (seated ? 0.7 : 1.18), z], layer, mood));
  return out;
}

function buildCafe() {
  const L = { amb: 0, lay: 1, sig: 2, emp: 3, cus: 4 };
  const s = [];
  // Room shell (doesn't move)
  s.push(quad([[-2, 0, -1.5], [2, 0, -1.5], [2, 2.2, -1.5], [-2, 2.2, -1.5]], C2, -1, { stroke: false }));
  s.push(quad([[-2, 0, -1.5], [-2, 0, 1.5], [-2, 2.2, 1.5], [-2, 2.2, -1.5]], '#EFEBDF', -1, { stroke: false }));
  s.push(line([[-2, 2.2, 1.5], [-2, 2.2, -1.5], [2, 2.2, -1.5]], -1), line([[-2, 0, -1.5], [-2, 2.2, -1.5]], -1));

  // 2 · Spatial layout & functionality: floor, counter, tables, chairs, machine
  s.push(...box(-2, -0.06, -1.5, 2, 0, 1.5, C, L.lay));
  s.push(...box(-1.85, 0, -1.3, -0.55, 0.9, -0.75, C, L.lay));
  s.push(...box(-1.6, 0.9, -1.2, -1.25, 1.2, -0.9, C, L.lay), ...box(-1.05, 0.9, -1.1, -0.9, 1.0, -0.95, C, L.lay));
  for (const [tx, tz] of [[0.55, 0.35], [1.35, -0.85]]) {
    s.push(...prism(tx, tz, 0, 0.72, 0.05, 0.05, 6, C, L.lay), ...prism(tx, tz, 0.72, 0.78, 0.46, 0.46, 14, C, L.lay));
    s.push(...prism(tx - 0.12, tz + 0.05, 0.78, 0.86, 0.06, 0.06, 8, C, L.lay));
  }
  for (const [cx, cz] of [[0.0, 0.35], [1.1, 0.35], [1.35, -0.25]]) s.push(...box(cx - 0.17, 0, cz - 0.17, cx + 0.17, 0.46, cz + 0.17, C, L.lay));

  // 5 · Other customers
  s.push(...person(0.0, 0.35, L.cus, { seated: true }), ...person(1.1, 0.35, L.cus, { seated: true }), ...person(1.35, -0.25, L.cus, { seated: true, mood: 'flat' }));
  s.push(...person(-0.3, -0.35, L.cus));

  // 4 · Employees: barista behind the counter, server with a tray
  s.push(...person(-1.2, -1.32, L.emp, { apron: true }));
  s.push(...person(0.9, 1.05, L.emp, { apron: true }), ...prism(0.55, 1.05, 1.0, 1.04, 0.22, 0.22, 10, C, L.emp), ...prism(0.55, 1.05, 1.04, 1.16, 0.12, 0.05, 8, Y, L.emp));

  // 3 · Signs, symbols & artifacts: framed art, arrow sign, menu board, plant
  s.push(quad([[0.1, 1.15, -1.49], [0.75, 1.15, -1.49], [0.75, 1.65, -1.49], [0.1, 1.65, -1.49]], C, L.sig));
  s.push(line([[0.18, 1.22, -1.48], [0.35, 1.45, -1.48], [0.47, 1.33, -1.48], [0.6, 1.52, -1.48], [0.68, 1.22, -1.48]], L.sig));
  s.push(quad([[1.0, 1.35, -1.49], [1.75, 1.35, -1.49], [1.75, 1.6, -1.49], [1.0, 1.6, -1.49]], Y, L.sig));
  s.push(line([[1.12, 1.475, -1.48], [1.6, 1.475, -1.48]], L.sig, 1.4), line([[1.5, 1.54, -1.48], [1.6, 1.475, -1.48], [1.5, 1.41, -1.48]], L.sig, 1.4));
  s.push(quad([[-1.9, 1.35, -1.49], [-0.6, 1.35, -1.49], [-0.6, 1.95, -1.49], [-1.9, 1.95, -1.49]], K, L.sig));
  for (let i = 0; i < 3; i++) s.push({ t: 'line', pts: [[-1.75, 1.8 - i * 0.15, -1.48], [-0.95 + (i % 2) * 0.15, 1.8 - i * 0.15, -1.48]], layer: L.sig, w: 1.2, color: Y });
  s.push(...prism(1.75, 1.2, 0, 0.32, 0.14, 0.18, 8, C, L.sig));
  s.push(line([[1.75, 0.32, 1.2], [1.6, 0.85, 1.25]], L.sig), line([[1.75, 0.32, 1.2], [1.8, 0.95, 1.15]], L.sig), line([[1.75, 0.32, 1.2], [1.95, 0.75, 1.2]], L.sig));

  // 1 · Ambient conditions: pendant lamps, light, speaker, music
  for (const [lx, lz] of [[0.55, 0.35], [1.35, -0.85]]) {
    s.push(line([[lx, 2.2, lz], [lx, 1.72, lz]], L.amb));
    s.push(...prism(lx, lz, 1.55, 1.72, 0.24, 0.07, 10, Y, L.amb));
    const r = 0.62, y = 0.8;
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2;
      s.push(quad([[lx + 0.24 * Math.cos(a0), 1.55, lz + 0.24 * Math.sin(a0)], [lx + 0.24 * Math.cos(a1), 1.55, lz + 0.24 * Math.sin(a1)],
        [lx + r * Math.cos(a1), y, lz + r * Math.sin(a1)], [lx + r * Math.cos(a0), y, lz + r * Math.sin(a0)]], Y, L.amb, { alpha: 0.16, stroke: false, glow: true }));
    }
  }
  s.push(...box(-0.35, 1.6, -1.5, -0.05, 1.95, -1.38, K, L.amb));
  s.push(note([0.05, 2.0, -1.3], L.amb), note([-0.55, 1.85, -1.2], L.amb), note([0.2, 1.75, -1.0], L.amb));
  return s;
}

const SCENE = buildCafe();
// Where each layer floats to when exploded (bottom → top), and where its label points.
const LIFT = [3.05, 0, 2.2, 1.5, 0.8];
const ANCHOR = [[1.6, 1.6, -0.85], [1.9, 0.0, 1.4], [1.75, 1.6, -1.5], [0.9, 1.3, 1.05], [1.35, 0.85, -0.25]];

/* ---------- shared input: phone tilt + pokes ---------- */
const live = new Set();
let tilt = null;
function onOrient(e) {
  if (e.gamma == null) return;
  tilt = [Math.max(-1, Math.min(1, e.gamma / 35)), Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 35))];
}
export const tiltNeedsPermission = () => typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
let tiltOn = false;
export async function enableTilt() {
  try {
    if (tiltNeedsPermission() && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return false;
  } catch { return false; }
  if (!tiltOn) { addEventListener('deviceorientation', onOrient); tiltOn = true; }
  return true;
}
if (!tiltNeedsPermission() && 'ondeviceorientation' in window && matchMedia('(pointer: coarse)').matches) enableTilt();
export const tiltEnabled = () => tiltOn;

addEventListener('ssc-poke', e => live.forEach(v => v.poke(e.detail?.name)));
export function poke(name) { dispatchEvent(new CustomEvent('ssc-poke', { detail: { name } })); }

let mouse = [0, 0];
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]; }, { passive: true });

/* ---------- a view ---------- */
// opts: { mode: 'breathe' | 'open' | 'closed', hl: layer index or -1, labels: bool, small: bool }
export function mountCafe(canvas, opts = {}) {
  const ctx = canvas.getContext('2d');
  const o = { mode: 'breathe', hl: -1, labels: true, small: false, ...opts };
  const st = { e: o.mode === 'open' ? 1 : 0, hlA: 0, yaw: 0, pitch: 0, yawV: 0, drag: null, dragOff: [0, 0],
    jig: [0, 0, 0, 0, 0], jigV: [0, 0, 0, 0, 0], bursts: [], t0: performance.now() };
  let W = 0, H = 0, raf = 0, last = performance.now();

  // Size from the parent box (never from the canvas itself), so the canvas can't feed back into its own size.
  const box = canvas.parentElement;
  Object.assign(canvas.style, { position: 'absolute', inset: '0', display: 'block', width: '100%', height: '100%' });
  if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
  if (!box.clientHeight) box.style.minHeight = `${Math.round((box.clientWidth || 300) * 0.66)}px`;
  const size = () => {
    const lw = box.clientWidth, lh = box.clientHeight, r = box.getBoundingClientRect();
    if (!lw || !lh) return;
    const ratio = Math.min(2.5, Math.max(0.5, (r.width / lw) * (devicePixelRatio || 1)));
    const pw = Math.min(4096, Math.round(lw * ratio)), ph = Math.min(4096, Math.round(lh * ratio));
    if (canvas.width === pw && canvas.height === ph && W === lw && H === lh) return;
    W = lw; H = lh; canvas.width = pw; canvas.height = ph;
    ctx.setTransform(pw / lw, 0, 0, ph / lh, 0, 0);
  };
  const ro = new ResizeObserver(size); ro.observe(box); size();

  // Drag to rotate (phones without tilt, or anyone who likes dragging).
  canvas.addEventListener('pointerdown', e => { st.drag = [e.clientX, e.clientY, ...st.dragOff]; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!st.drag) return;
    st.dragOff = [st.drag[2] + (e.clientX - st.drag[0]) / 120, Math.max(-0.6, Math.min(0.6, st.drag[3] + (e.clientY - st.drag[1]) / 200))];
  });
  const end = () => { st.drag = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  const api = {
    set(next) { Object.assign(o, next); },
    poke(name) {
      if (REDUCED) return;
      const l = Math.floor(Math.random() * 5);
      st.yawV += (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.6);
      st.jigV[l] += 2.2 + Math.random();
      if (name && !o.small) st.bursts.push({ name: String(name).slice(0, 16), l, t: 0, dx: Math.random() * 0.6 - 0.3 });
      if (st.bursts.length > 12) st.bursts.shift();
    },
  };
  live.add(api);

  function frame(now) {
    if (!canvas.isConnected) { live.delete(api); ro.disconnect(); return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - st.t0) / 1000;
    if (!W) size();
    if (!W) return;

    // Explode target: breathe in and out, or hold open / closed.
    const target = o.mode === 'open' ? 1 : o.mode === 'closed' ? 0
      : REDUCED ? 1 : (Math.sin(t * 0.55 - 1.2) > -0.2 ? 1 : 0);
    st.e += (target - st.e) * Math.min(1, dt * 2.2);
    st.hlA += ((o.hl >= 0 ? 1 : 0) - st.hlA) * Math.min(1, dt * 3);

    // Where to look: mouse on the big screen, tilt or drag on phones, plus a slow idle sway.
    const inp = o.small ? (tilt || [0, 0]) : mouse;
    const idle = REDUCED ? 0 : Math.sin(t * 0.35) * 0.28;
    st.yawV *= Math.pow(0.12, dt);
    st.yaw += st.yawV * dt;
    st.yaw *= Math.pow(0.5, dt);
    const yaw = -0.62 + idle + inp[0] * 0.55 + st.dragOff[0] + st.yaw;
    const pitch = 0.42 + inp[1] * 0.18 + st.dragOff[1];
    for (let i = 0; i < 5; i++) { st.jigV[i] += (-40 * st.jig[i] - 5 * st.jigV[i]) * dt; st.jig[i] += st.jigV[i] * dt; }

    draw(t, yaw, pitch, dt);
  }

  function draw(t, yaw, pitch, dt) {
    const e = st.e, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const D = 11, yc = 1.0 + e * (o.hl >= 0 ? 0.7 : 1.55);
    const lift = l => (l < 0 ? 0 : (o.hl >= 0 ? (l === o.hl ? 1.5 : 0) : LIFT[l]) * e + st.jig[l] * 0.25 + (REDUCED ? 0 : Math.sin(t * 1.3 + l * 1.7) * 0.035 * e));
    // Raw perspective coordinates; the camera then zooms and pans to frame them.
    const R = (p, l) => {
      const x = p[0], y = p[1] + lift(l) - yc, z = p[2];
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp, zc = D - z2;
      return [x1 / zc, -y2 / zc, z2, zc];
    };
    const raw = [];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const it of SCENE) {
      const pts = it.t === 'poly' || it.t === 'line' ? it.pts.map(q => R(q, it.layer)) : [R(it.p, it.layer)];
      raw.push(pts);
      for (const q of pts) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
    }
    const fsK = Math.max(10, Math.min(15, W / 42));
    const keyFull = o.hl >= 0 ? (DIMENSIONS[o.hl][0].length + 4) * fsK * 0.62 + 46 : 300;
    const keyW = o.labels && !o.small ? Math.min(W * 0.42, keyFull) * Math.min(1, e * 1.6) : 0;
    const m = Math.min(W, H) * (o.small ? 0.05 : 0.06);
    const fT = Math.min((W - keyW - 2 * m) / (x1 - x0), (H - 2 * m) / (y1 - y0));
    const oxT = m + (W - keyW - 2 * m) / 2 - fT * (x0 + x1) / 2, oyT = H / 2 - fT * (y0 + y1) / 2;
    if (!st.f) { st.f = fT; st.ox = oxT; st.oy = oyT; }
    const k = Math.min(1, dt * 4);
    st.f += (fT - st.f) * k; st.ox += (oxT - st.ox) * k; st.oy += (oyT - st.oy) * k;
    const f = st.f;
    const S = q => [st.ox + f * q[0], st.oy + f * q[1], q[2], q[3]];
    const P = (p, l) => S(R(p, l));

    ctx.clearRect(0, 0, W, H);
    const lw = Math.max(1.2, Math.min(2.6, W / 260));
    const items = [];
    SCENE.forEach((it, idx) => {
      const pts = raw[idx].map(S);
      if (it.cull) {
        const a = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]);
        if (a > 0) return;
      }
      items.push({ it, pts, z: pts.reduce((s2, q) => s2 + q[2], 0) / pts.length + (it.t === 'head' || it.t === 'note' ? 0.2 : 0) });
    });
    items.sort((a, b) => a.z - b.z);

    const hl = o.hl, hA = st.hlA;
    for (const { it, pts } of items) {
      const mine = hl >= 0 && it.layer === hl;
      const dim = hl >= 0 && it.layer !== hl && it.layer >= 0 ? 1 - 0.7 * hA : 1;
      ctx.globalAlpha = dim * (it.alpha ?? 1) * (it.glow && !REDUCED ? 0.75 + 0.25 * Math.sin(t * 2) : 1);
      if (it.t === 'poly') {
        ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
        ctx.fillStyle = mine && it.fill === C && hA > 0.5 ? Y : it.fill; ctx.fill();
        if (it.stroke !== false) { ctx.lineWidth = lw * (mine ? 1.5 : 1); ctx.strokeStyle = K; ctx.lineJoin = 'round'; ctx.stroke(); }
      } else if (it.t === 'line') {
        ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
        ctx.lineWidth = lw * (it.w || 1); ctx.strokeStyle = it.color || K; ctx.lineCap = 'round'; ctx.stroke();
      } else if (it.t === 'head') {
        const [x, y, , zc] = pts[0], r = (f * it.r) / zc;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = mine && hA > 0.5 ? Y : C; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = K; ctx.stroke();
        if (r > 6) {
          ctx.fillStyle = K;
          ctx.beginPath(); ctx.arc(x - r * 0.33, y - r * 0.12, r * 0.11, 0, 7); ctx.arc(x + r * 0.33, y - r * 0.12, r * 0.11, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.lineWidth = Math.max(1, lw * 0.7);
          if (it.mood === 'smile') ctx.arc(x, y + r * 0.12, r * 0.32, 0.15 * Math.PI, 0.85 * Math.PI);
          else { ctx.moveTo(x - r * 0.25, y + r * 0.35); ctx.lineTo(x + r * 0.25, y + r * 0.35); }
          ctx.stroke();
        }
      } else if (it.t === 'note') {
        const [x, y, , zc] = pts[0], s = (f * 0.2) / zc, bob = REDUCED ? 0 : Math.sin(t * 2.4 + x) * s * 0.25;
        ctx.fillStyle = K; ctx.strokeStyle = K; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.ellipse(x, y + bob, s * 0.32, s * 0.24, -0.4, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + s * 0.28, y + bob); ctx.lineTo(x + s * 0.28, y + bob - s * 1.1); ctx.lineTo(x + s * 0.7, y + bob - s * 0.85); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Labels: an exploded-diagram key on the right.
    if (o.labels && !o.small && e > 0.15) {
      const a = Math.min(1, (e - 0.15) / 0.5);
      const fs = Math.max(10, Math.min(15, W / 42)), padX = fs * 0.7, rows = [];
      for (let l = 0; l < 5; l++) { const q = P(ANCHOR[l], l); rows.push({ l, ax: q[0], ay: q[1], y: q[1] }); }
      rows.sort((p, q) => p.y - q.y);
      const gap = fs * 2.3;
      for (let i = 1; i < rows.length; i++) rows[i].y = Math.max(rows[i].y, rows[i - 1].y + gap);
      const over = rows[rows.length - 1].y - (H - fs * 1.5);
      if (over > 0) rows.forEach(r => { r.y -= over; });
      ctx.font = `700 ${fs}px "JetBrains Mono", "DejaVu Sans Mono", monospace`;
      const labelX = W - 6;
      for (const r of rows) {
        if (hl >= 0 && r.l !== hl) continue; // at a reveal, only the winner gets a label
        const text = `${r.l + 1} · ${DIMENSIONS[r.l][0].toUpperCase()}`;
        const tw = ctx.measureText(text).width, bx = labelX - tw - padX * 2, isH = hl === r.l;
        const dim = hl >= 0 && !isH ? 1 - 0.6 * hA : 1;
        ctx.globalAlpha = a * dim;
        ctx.strokeStyle = K; ctx.lineWidth = 1.2; ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.moveTo(r.ax, r.ay); ctx.lineTo(bx, r.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = K; ctx.beginPath(); ctx.arc(r.ax, r.ay, 3, 0, 7); ctx.fill();
        ctx.fillStyle = isH ? Y : K; ctx.fillRect(bx, r.y - fs * 0.85, tw + padX * 2, fs * 1.7);
        if (isH) { ctx.strokeStyle = K; ctx.lineWidth = 2; ctx.strokeRect(bx, r.y - fs * 0.85, tw + padX * 2, fs * 1.7); }
        ctx.fillStyle = isH ? K : Y; ctx.textBaseline = 'middle'; ctx.fillText(text, bx + padX, r.y + 1);
      }
      ctx.globalAlpha = 1;
    }

    // Poke bursts: the poker's name floats up from a layer.
    ctx.textBaseline = 'middle';
    for (const b of st.bursts) {
      b.t += dt;
      const q = P(ANCHOR[b.l], b.l), k = b.t / 1.8;
      if (k >= 1) continue;
      const fs = Math.max(11, W / 40);
      ctx.font = `700 ${fs}px "Archivo Narrow", "Liberation Sans Narrow", sans-serif`;
      const tw = ctx.measureText(b.name).width, x = q[0] + b.dx * W * 0.2, y = q[1] - k * H * 0.22;
      ctx.globalAlpha = 1 - k * k;
      ctx.fillStyle = Y; ctx.fillRect(x - tw / 2 - 6, y - fs * 0.7, tw + 12, fs * 1.4);
      ctx.strokeStyle = K; ctx.lineWidth = 1.5; ctx.strokeRect(x - tw / 2 - 6, y - fs * 0.7, tw + 12, fs * 1.4);
      ctx.fillStyle = K; ctx.fillText(b.name, x - tw / 2, y + 1);
    }
    st.bursts = st.bursts.filter(b => b.t < 1.8);
    ctx.globalAlpha = 1;
  }

  raf = requestAnimationFrame(frame);
  return api;
}

// Start a view on every <canvas data-c3d> inside root that doesn't have one yet.
export function attach3D(root) {
  if (!ENABLED) return;
  root.querySelectorAll('canvas[data-c3d]').forEach(c => {
    const o = { mode: c.dataset.mode || 'breathe', hl: +(c.dataset.hl ?? -1), labels: c.dataset.labels !== '0', small: c.dataset.c3d === 'phone' };
    if (c._cafe) c._cafe.set(o); else c._cafe = mountCafe(c, o);
  });
}
export { GREY };
