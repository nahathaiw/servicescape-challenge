// Rendering for the big screen (stage) and the phone. Pure string templates.
// Each view is rebuilt only when its "key" (slide + phase + local state) changes;
// between rebuilds, live bits (timer, counts, names, words) are patched in place
// so the animated pictures never restart.
import { ART } from './art.js?v=5';
import { LETTERS, DIMENSIONS, CORR_NOTE, PAPER, esc } from './content.js?v=5';
import { ENABLED as HAS3D, attach3D, tiltNeedsPermission, tiltEnabled } from './cafe3d.js?v=5';

const pic = (art, cls = '') => `<div class="pic ${cls}"><div class="frame">${ART[art]()}</div></div>`;
// The exploded 3D café (falls back to a drawing when 3D is off).
const pic3d = (fallback, { mode = 'breathe', hl = -1, cap = 'Five dimensions, one café', cls = '' } = {}) => HAS3D
  ? `<div class="pic c3d ${cls}"><div class="frame"><canvas data-c3d="stage" data-mode="${mode}" data-hl="${hl}"></canvas></div><div class="cap mono">${esc(cap)}</div></div>`
  : pic(fallback, cls);
const pct = (n, total) => (total ? Math.round((100 * n) / total) : 0);

function mount(el, key, build, patch) {
  if (el._key !== key) {
    el._key = key;
    el.innerHTML = build();
    attach3D(el);
    el._fresh = true; // let bars start at 0 so they animate in
    requestAnimationFrame(() => requestAnimationFrame(() => { el._fresh = false; patch(el); }));
  }
  patch(el);
}
function setLive(el, name, html) {
  const n = el.querySelector(`[data-live="${name}"]`);
  if (n && n._h !== html) { n._h = html; n.innerHTML = html; }
}
function setBars(el, counts, show) {
  const total = counts.reduce((a, b) => a + b, 0), max = Math.max(1, ...counts);
  el.querySelectorAll('[data-i]').forEach(row => {
    const i = +row.dataset.i, bar = row.querySelector('.bar'), n = row.querySelector('.n');
    if (bar) bar.style.width = show && !el._fresh ? `${(counts[i] / max) * 66}%` : '0';
    if (n) n.textContent = show ? `${counts[i]} · ${pct(counts[i], total)}%` : '';
  });
}

/* ============================== BIG SCREEN ============================== */

export function renderStage(el, c) {
  const s = c.slide, key = `${s.id}|${c.phase}|${c.mode}`;
  const top = `<div class="top mono"><span>${esc(s.kicker)}</span><span>${c.mode === 'solo'
    ? 'Solo · simulated class' : `Room ${esc(c.room)}`} ✱ The Servicescape Challenge</span></div>`;
  const foot = right => `<div class="foot mono"><span data-live="foot"></span><span>${right}</span></div>`;
  const where = c.mode === 'solo' ? `${c.idx} / ${c.total - 1}` : esc(c.joinShort || '');
  const B = BUILD[s.type];
  mount(el, key, () => top + B.html(c) + foot(where), (node, first) => {
    setLive(node, 'foot', B.foot ? B.foot(c) : '');
    B.patch?.(node, c, first);
  });
}

const timerBox = c => c.phase === 'question'
  ? `<div class="timer ${c.left <= 5 ? 'hot' : ''}"><b>${c.left}</b><span class="mono">seconds</span></div>`
  : c.phase === 'reveal' ? `<div class="timer hot"><b>✓</b><span class="mono">answer</span></div>`
  : `<div class="timer"><b>${c.slide.time}</b><span class="mono">seconds</span></div>`;

const BUILD = {
  lobby: {
    html: c => `
      <div class="headrow"><div><h1>${esc(c.slide.head)}</h1><div class="sub">${esc(c.slide.sub)}</div></div></div>
      <div class="body lobby">
        ${c.mode === 'solo' ? `<div class="qrbox solo"><div class="qr">${ART.phone()}</div><div>
          <div class="mono k">Solo mode</div><div class="code sm">You + 24 classmates</div>
          <p class="how">You play on the phone. The other players are simulated so you can try the whole game alone.
          In class, everyone joins by scanning a QR code here.</p></div></div>` : `<div class="qrbox">
          <div class="qr">${c.qrSvg || '<div class="noqr mono">QR loads online</div>'}</div>
          <div><div class="mono k">Room code</div><div class="code">${esc(c.room)}</div>
          <div class="mono url">${esc(c.joinShort || '')}</div>
          <p class="how">Open your camera, scan, pick a nickname. No app, no sign-up.</p></div>
        </div>`}
        <div class="players ${HAS3D ? 'with3d' : ''}"><div class="mono k" data-live="pcount"></div>
          ${HAS3D ? '<div class="lob3d"><canvas data-c3d="stage" data-mode="breathe"></canvas></div>' : ''}
          <div class="chips" data-live="chips"></div></div>
      </div>`,
    foot: c => c.mode === 'host' ? 'Press → to start the quiz' : 'Pick a nickname on the phone to begin',
    patch: (el, c) => {
      setLive(el, 'pcount', `${c.players.length} ${c.players.length === 1 ? 'player' : 'players'} joined`);
      setLive(el, 'chips', c.players.length
        ? c.players.map(p => `<span class="chip">${esc(p.name)}</span>`).join('')
        : HAS3D ? '<span class="mono muted">Waiting for the first player… tap “Poke” on your phone once you’re in</span>'
        : `<div class="waiting">${ART.phone()}<span class="mono">Waiting for the first player…</span></div>`);
    },
  },

  quiz: {
    html: c => {
      const s = c.slide, rev = c.phase === 'reveal';
      const opts = s.opts.map((t, i) => `
        <div class="opt ${rev ? (i === s.correct ? 'correct' : 'wrong') : ''}" data-i="${i}">
          <div class="bar"></div><div class="l">${LETTERS[i]}</div><div class="t">${esc(t)}</div>
          ${rev && i === s.correct ? '<span class="tick">✓</span>' : ''}<span class="n"></span>
        </div>`).join('');
      const dimQ = s.opts.length === 5;
      const right = rev
        ? `<div class="col">${dimQ ? pic3d(s.art, { mode: 'open', hl: s.correct, cap: `Winner: ${s.opts[s.correct]}`, cls: 'grow' }) : pic(s.art, 'grow')}
             <div class="explain"><div class="rho">${esc(s.rho)}</div><p><span class="mono">${esc(s.explainK)}</span>${esc(s.explain)}</p></div></div>`
        : c.phase === 'ready' ? pic3d(s.art, { cap: 'Five dimensions, one café · get ready' }) : pic(s.art);
      return `
        <div class="headrow"><div><h1>${esc(s.head)}</h1><div class="sub">${esc(s.sub)}</div></div><div data-live="timer"></div></div>
        ${c.phase === 'question' ? '<div class="timeline"><i></i></div>' : ''}
        <div class="body"><div class="opts ${s.opts.length > 4 ? 'five' : ''}">${opts}</div>${right}</div>`;
    },
    foot: c => c.phase === 'ready' ? (c.mode === 'host' ? 'Read the question aloud · press → to start the timer' : 'Read the question · then start the timer')
      : c.phase === 'question' ? `<span class="pill">${c.answered} / ${c.players.length} answered</span>`
      : esc(c.slide.source),
    patch: (el, c) => {
      setLive(el, 'timer', timerBox(c));
      const tl = el.querySelector('.timeline i');
      if (tl) tl.style.width = `${(c.leftExact / c.slide.time) * 100}%`;
      setBars(el, c.counts, c.phase === 'reveal');
    },
  },

  poll: {
    html: c => {
      const s = c.slide, rev = c.phase === 'reveal';
      return `
        <div class="headrow"><div><h1>${esc(s.head)}</h1><div class="sub">Vote on your phone. Results appear when everyone's in.</div></div></div>
        <div class="body">
          <div class="col">
            <div class="opts two">${s.opts.map((t, i) => `
              <div class="opt ${rev ? 'shown' : ''}" data-i="${i}"><div class="bar"></div><div class="l">${LETTERS[i]}</div>
              <div class="t">${esc(t)}</div><span class="n"></span></div>`).join('')}</div>
            ${rev ? `<div class="explain discuss"><p><span class="mono">Discuss</span>${esc(s.discuss)}
              <small>${esc(s.link)}</small></p></div>` : ''}
          </div>
          ${pic(s.art)}
        </div>`;
    },
    foot: c => c.phase === 'question' ? `<span class="pill">${c.answered} / ${c.players.length} voted</span>` : 'No right answer · just your preference',
    patch: (el, c) => setBars(el, c.counts, c.phase === 'reveal'),
  },

  board: {
    html: c => `
      <div class="headrow"><div><h1>${esc(c.slide.head)}</h1><div class="sub">Points for correct answers, plus a bonus for speed.</div></div></div>
      <div class="body board">
        <div class="podium" data-live="podium"></div>
        <div class="col"><div class="ranks" data-live="ranks"></div>
          <div class="explain"><p><span class="mono">Remember</span>${esc(CORR_NOTE)}</p></div></div>
      </div>`,
    foot: () => 'Source ✱ Wang et al. 2025',
    patch: (el, c) => {
      const b = c.board, slot = (r, cls) => {
        const p = b[r];
        return `<div class="step ${cls}"><div class="who">${p ? esc(p.name) : '—'}</div>
          <div class="pts mono">${p ? p.pts.toLocaleString() + ' pts' : ''}</div><div class="block"><b>${r + 1}</b></div></div>`;
      };
      setLive(el, 'podium', slot(1, 'second') + slot(0, 'first') + slot(2, 'third'));
      setLive(el, 'ranks', b.slice(3, 8).map((p, i) => `<div class="rk"><b>${i + 4}</b><span>${esc(p.name)}</span><span class="mono">${p.pts.toLocaleString()}</span></div>`).join('')
        || '<div class="rk muted"><span class="all">Everyone else is still in the race. Two polls to go.</span></div>');
    },
  },

  cloud: {
    html: c => `
      <div class="headrow"><div><h1>${esc(c.slide.head)}</h1><div class="sub">${esc(c.slide.sub)}</div></div></div>
      <div class="body">
        <div class="cloud" data-live="cloud"></div>
        <div class="col">${pic(c.slide.art, 'grow')}
          <div class="dims">${DIMENSIONS.map(([d], i) => `<span class="mono">${i + 1} · ${esc(d)}</span>`).join('')}</div>
          <div class="explain discuss"><p><span class="mono">Discuss</span>${esc(c.slide.discuss)}</p></div></div>
      </div>`,
    foot: c => `<span class="pill">${c.words.reduce((a, w) => a + w.count, 0)} answers</span>${c.mode === 'host' ? ' &nbsp; Click a word to hide it' : ''}`,
    patch: (el, c) => {
      const ws = c.words.filter(w => !c.hidden?.has(w.key));
      const max = Math.max(1, ...ws.map(w => w.count));
      setLive(el, 'cloud', ws.length ? ws.map((w, i) => {
        const size = 26 + 52 * (w.count / max) ** 0.8;
        return `<span class="w ${w.count === max && max > 1 ? 'top' : ''} ${i % 3 === 1 ? 'tilt' : ''}" data-k="${esc(w.key)}" style="font-size:${size.toFixed(0)}px">${esc(w.text)}</span>`;
      }).join('') : '<span class="mono muted">Answers will float in here…</span>');
    },
  },

  end: {
    html: c => `
      <div class="headrow"><div><h1>${esc(c.slide.head)}</h1><div class="sub">${esc(c.slide.sub)}</div></div></div>
      <div class="body">
        <div class="col recap">
          ${[['Airport', 'Navigate', 'Signs, symbols & artifacts', 'ρ 0.76'], ['Retail', 'Enjoy', 'Ambient conditions', 'ρ 0.79'],
             ['Restaurant', 'Be served', 'Employees', 'ρ 0.80']].map(([a, g, d, r]) => `
            <div class="opt"><div class="l sm">${a}</div><div class="t"><span class="mono g">Goal: ${g} →</span> ${d}</div><span class="n">${r}</span></div>`).join('')}
          <div class="explain"><p><span class="mono">Thanks for playing</span><span data-live="winner"></span><small>${esc(CORR_NOTE)}</small></p></div>
        </div>
        ${pic3d(c.slide.art, { cap: 'Same space, different goals, different result' })}
      </div>`,
    foot: () => 'Source ✱ Wang, Wu, Gao & Mattila (2025), Psychology & Marketing',
    patch: (el, c) => setLive(el, 'winner', c.board[0] ? `Today's top scorer: <b>${esc(c.board[0].name)}</b> with ${c.board[0].pts.toLocaleString()} pts.` : 'Customers are goal-driven: design for what they came to do.'),
  },
};

/* ================================ PHONE ================================ */
// p = { joined, name, room, slide, phase, left, leftExact, myAnswer, myWords[], result:{pts}, rank, of, total,
//       counts, mode, canNext, nextLabel }
// h = { join(name), answer(i), word(text), next() }

export function renderPhone(el, p, h) {
  const s = p.slide;
  const key = [p.joined, s?.id, p.phase, p.myAnswer, p.myWords?.length, p.result ? 1 : 0, p.canNext, p.mode, tiltEnabled()].join('|');
  mount(el, key, () => phoneHTML(p), node => {
    setLive(node, 'clock', p.phase === 'question' && s?.type === 'quiz' ? `${p.left}s` : '');
    const bar = node.querySelector('.ptimer i');
    if (bar && s?.time) bar.style.width = `${(p.leftExact / s.time) * 100}%`;
    setLive(node, 'standing', p.of ? `You're #${p.rank} of ${p.of} · ${p.total.toLocaleString()} pts` : '');
    if (s && (s.type === 'poll' || s.type === 'quiz') && p.phase === 'reveal') setBars(node, p.counts, true);
  });
  el.querySelectorAll('[data-answer]').forEach(b => { b.onclick = () => h.answer(+b.dataset.answer); });
  const f = el.querySelector('form');
  if (f) f.onsubmit = e => {
    e.preventDefault();
    const v = f.querySelector('input').value.trim().replace(/\s+/g, ' ');
    if (!v) return;
    f.dataset.kind === 'join' ? h.join(v.slice(0, 16)) : h.word(v.slice(0, 30));
  };
  const n = el.querySelector('[data-next]');
  if (n) n.onclick = () => h.next();
  const pk = el.querySelector('[data-poke]');
  if (pk) pk.onclick = () => { h.poke?.(); pk.classList.remove('hit'); void pk.offsetWidth; pk.classList.add('hit'); };
  const tb = el.querySelector('[data-tilt]');
  if (tb) tb.onclick = () => h.tilt?.();
}

function phoneHTML(p) {
  const s = p.slide;
  const bar = `<div class="pbar mono"><span>Servicescape ✱ Challenge</span>${p.joined ? `<span class="me">${esc(p.name)}</span>` : ''}</div>`;
  const next = p.canNext ? `<button class="go" data-next>${esc(p.nextLabel || 'Next →')}</button>` : '';
  const standing = '<div class="k mono foot" data-live="standing"></div>';
  const play3d = fallback => HAS3D ? `<div class="thumb t3d"><canvas data-c3d="phone" data-mode="breathe"></canvas></div>
    ${tiltNeedsPermission() && !tiltEnabled() ? '<button class="tiltbtn mono" data-tilt>Tilt your phone to look around · tap to allow</button>' : '<div class="k mono hint3d">Tilt or drag to look around</div>'}
    <button class="poke" data-poke>✱ Poke the big screen</button>` : `<div class="thumb">${ART[fallback]()}</div>`;
  const miniBars = (opts, ok = -1) => `<div class="mbars">${opts.map((t, i) => `<div class="mrow ${i === ok ? 'ok' : ''}" data-i="${i}"><div class="bar"></div>
      <span class="ml">${LETTERS[i]}</span><span class="mt">${esc(t)}</span><span class="n"></span></div>`).join('')}</div>`;

  if (!p.joined) return `${bar}
    <div class="k mono">Room ${esc(p.room)}</div><h2>Join the game</h2>
    <div class="thumb">${ART.phone()}</div>
    <form data-kind="join" autocomplete="off"><label class="k mono" for="nick">Your nickname</label>
      <input class="input" id="nick" maxlength="16" placeholder="e.g. Naha" autofocus>
      <button class="go" type="submit">Join →</button></form>
    <p class="fine">Your nickname shows on the big screen. Answers are anonymous except for the top-3 leaderboard.</p>`;

  if (!s) return `${bar}<h2>Connecting…</h2>`;
  const head = `${bar}<div class="k mono">${esc(s.kicker)} <span data-live="clock"></span></div>`;

  switch (s.type) {
    case 'lobby':
      return `${head}<div class="big yes"><span class="mono">You're in</span><b>${esc(p.name)}</b></div>
        ${play3d('phone')}<p class="q">Watch the big screen. The quiz starts soon.</p>${next}`;

    case 'quiz': {
      if (p.phase === 'ready') return `${head}<h2>Get ready…</h2><div class="thumb">${ART[s.art]()}</div>
        <p class="q">${esc(s.sub)}</p>${next || '<div class="k mono foot">Answers appear when the timer starts</div>'}`;
      if (p.phase === 'question') {
        if (p.myAnswer == null) return `${head}<p class="q"><b>${esc(s.head)}</b></p>
          <div class="pbtns">${s.opts.map((t, i) => `<button class="pbtn" data-answer="${i}"><span class="l">${LETTERS[i]}</span><span class="t">${esc(t)}</span></button>`).join('')}</div>
          <div class="ptimer"><i></i></div>`;
        return `${head}<div class="big yes"><span class="mono">Locked in</span><b>${LETTERS[p.myAnswer]}</b><span>${esc(s.opts[p.myAnswer])}</span></div>
          <p class="q">Look up at the big screen.</p><div class="ptimer"><i></i></div>`;
      }
      const ok = p.myAnswer === s.correct;
      return `${head}
        ${ok ? `<div class="big yes"><span class="mono">Correct</span><b>Nice!</b><span class="pts">+${(p.result?.pts || 0).toLocaleString()} pts</span></div>`
             : `<div class="big no"><span class="mono">${p.myAnswer == null ? "Time's up" : 'Not quite'}</span><b>${LETTERS[s.correct]}</b><span>${esc(s.opts[s.correct])}</span></div>`}
        <div class="rholine"><span class="rho">${esc(s.rho)}</span><span>${esc(s.explain)}</span></div>
        ${miniBars(s.opts, s.correct)}${standing}${next}`;
    }

    case 'board':
      return `${head}<div class="big ${p.rank && p.rank <= 3 ? 'yes' : 'no'}"><span class="mono">${p.rank && p.rank <= 3 ? 'Top 3!' : 'Your rank'}</span>
        <b>#${p.rank || '–'}</b><span class="pts">${(p.total || 0).toLocaleString()} pts</span></div>
        ${play3d('podium')}<p class="q">Polls are next. No right answers, just your opinion.</p>${next}`;

    case 'poll':
      if (p.phase === 'question' && p.myAnswer == null) return `${head}<div class="thumb">${ART[s.art]()}</div>
        <p class="q"><b>${esc(s.head)}</b></p>
        <div class="pbtns">${s.opts.map((t, i) => `<button class="pbtn" data-answer="${i}"><span class="l">${LETTERS[i]}</span><span class="t">${esc(t)}</span></button>`).join('')}</div>`;
      if (p.phase === 'question') return `${head}<div class="big yes"><span class="mono">Vote sent</span><b>${LETTERS[p.myAnswer]}</b><span>${esc(s.opts[p.myAnswer])}</span></div>
        <p class="q">Results appear on the big screen.</p>${next}`;
      return `${head}<p class="q"><b>${esc(s.head)}</b></p>${miniBars(s.opts)}
        <div class="big no"><span class="mono">Discuss</span><span>${esc(s.discuss)}</span></div>${next}`;

    case 'cloud': {
      const sent = p.myWords || [];
      const canSend = p.phase === 'question' && sent.length < 3;
      return `${head}<div class="thumb">${ART[s.art]()}</div><p class="q"><b>${esc(s.head)}</b></p>
        ${canSend ? `<form data-kind="word" autocomplete="off"><input class="input" maxlength="30" placeholder="${sent.length ? 'Another one?' : 'e.g. rude staff'}" aria-label="Your answer">
          <button class="go" type="submit">Send</button></form>` : ''}
        ${sent.length ? `<div class="sent">${sent.map(w => `<span class="chip">${esc(w)}</span>`).join('')}</div>` : ''}
        <p class="fine">${canSend ? `Up to 3 short answers · ${3 - sent.length} left` : 'Thanks! Watch the cloud grow on the big screen.'}</p>${next}`;
    }

    case 'end':
      return `${head}<div class="big yes"><span class="mono">Final score</span><b>${(p.total || 0).toLocaleString()}</b><span>${p.of ? `#${p.rank} of ${p.of}` : 'pts'}</span></div>
        ${play3d('cafe')}<p class="q">${esc(s.head)} ${esc(s.sub)}</p>
        <p class="fine">Based on ${esc(PAPER.cite)}</p>
        <a class="go link" href="./">About this project →</a>${next}`;
  }
  return bar;
}
