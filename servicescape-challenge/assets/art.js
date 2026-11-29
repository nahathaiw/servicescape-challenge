// Line-art illustrations in the deck's style: black strokes, cream fills, yellow accents.
// Each function returns an <svg> string. Small CSS animations make them feel alive (GIF-like).

const K = '#111111', Y = '#FFD600', C = '#F4F1E9';

const wrap = (inner, cls = '') =>
  `<svg class="art ${cls}" viewBox="0 0 400 300" fill="none" stroke="${K}" stroke-width="3"
     stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg" role="img">${inner}</svg>`;

// A standing person whose feet touch footY. mood: 'smile' | 'frown' | 'flat'
function standing(x, footY, { mood = 'smile', cls = '', armTo = null, cross = false } = {}) {
  const sh = footY - 88, waist = footY - 40, hy = footY - 104;
  const arm = armTo ? `<path d="M${armTo[0] < x ? x - 16 : x + 16} ${sh + 8} L${armTo[0]} ${armTo[1]}"/>` : '';
  const crossed = cross ? `<path d="M${x - 14} ${sh + 22} H${x + 14}"/><path d="M${x - 14} ${sh + 28} H${x + 14}"/>` : '';
  return `<g class="${cls}">
    <path d="M${x - 8} ${waist} L${x - 10} ${footY}"/><path d="M${x + 8} ${waist} L${x + 10} ${footY}"/>
    <path d="M${x - 18} ${waist} V${sh + 10} Q${x - 18} ${sh} ${x - 8} ${sh} H${x + 8} Q${x + 18} ${sh} ${x + 18} ${sh + 10} V${waist} Z" fill="${C}"/>
    ${crossed}${arm}
    ${head(x, hy, mood)}
  </g>`;
}

// A seated person whose torso ends at tableY (table drawn on top later).
function seated(x, tableY, mood = 'smile') {
  const sh = tableY - 38, hy = tableY - 54;
  return `<g>
    <path d="M${x - 18} ${tableY + 2} V${sh + 10} Q${x - 18} ${sh} ${x - 8} ${sh} H${x + 8} Q${x + 18} ${sh} ${x + 18} ${sh + 10} V${tableY + 2}" fill="${C}"/>
    ${head(x, hy, mood)}
  </g>`;
}

function head(x, y, mood) {
  const mouth = mood === 'smile' ? `<path d="M${x - 5} ${y + 4} Q${x} ${y + 8} ${x + 5} ${y + 4}" stroke-width="2"/>`
    : mood === 'frown' ? `<path d="M${x - 5} ${y + 7} Q${x} ${y + 3} ${x + 5} ${y + 7}" stroke-width="2"/>`
    : `<path d="M${x - 4} ${y + 5} H${x + 4}" stroke-width="2"/>`;
  return `<circle cx="${x}" cy="${y}" r="13" fill="${C}"/>
    <circle cx="${x - 4.5}" cy="${y - 2}" r="1.6" fill="${K}" stroke="none"/>
    <circle cx="${x + 4.5}" cy="${y - 2}" r="1.6" fill="${K}" stroke="none"/>${mouth}`;
}

const label = (x, y, text, size = 13, fill = K, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-family="JetBrains Mono, DejaVu Sans Mono, monospace" font-weight="700"
     font-size="${size}" letter-spacing="1.5" fill="${fill}" stroke="none" text-anchor="${anchor}">${text}</text>`;

const tag = (x, y, letter) =>
  `<rect x="${x}" y="${y}" width="30" height="30" fill="${K}"/>${label(x + 15, y + 21, letter, 16, Y)}`;

const lamp = (x, top = 0, coneTo = 200, spread = 85) => `
  <path d="M${x} ${top} V${top + 38}"/>
  <polygon class="glow" points="${x - 24},${top + 56} ${x + 24},${top + 56} ${x + spread},${coneTo} ${x - spread},${coneTo}" fill="${Y}" stroke="none" opacity=".35"/>
  <path d="M${x - 14} ${top + 38} H${x + 14} L${x + 24} ${top + 56} H${x - 24} Z" fill="${Y}"/>`;

const table = (x, y, w) => `
  <rect x="${x - w / 2}" y="${y}" width="${w}" height="8" fill="${C}"/>
  <path d="M${x} ${y + 8} V270"/><path d="M${x - 22} 270 H${x + 22}"/>`;

const STYLE = `<style>
  .art .walk{animation:bob 1.1s ease-in-out infinite}
  .art .nudge{animation:nudge 1.4s ease-in-out infinite}
  .art .glow{animation:glow 2.6s ease-in-out infinite}
  .art .blink{animation:blink 1.8s steps(1) infinite}
  .art .blink2{animation:blink 1.8s steps(1) .6s infinite}
  .art .float{animation:float 2.4s ease-in-out infinite}
  .art .pop{animation:pop 2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
  @keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
  @keyframes nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(8px)}}
  @keyframes glow{0%,100%{opacity:.25}50%{opacity:.5}}
  @keyframes blink{0%{opacity:1}50%{opacity:.25}}
  @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
  @keyframes pop{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}
  @media (prefers-reduced-motion:reduce){.art *{animation:none!important}}
</style>`;

export const ART = {
  // Q1 — airport wayfinding
  airport: () => wrap(`${STYLE}
    <path d="M10 20 H390"/><path d="M10 270 H390"/>
    <path d="M110 20 V48"/><path d="M290 20 V48"/>
    <rect x="90" y="48" width="220" height="58" fill="${Y}"/>
    <g class="nudge">${label(124, 87, '→', 28)}</g>${label(226, 85, 'GATE D12', 20)}
    <rect x="28" y="128" width="96" height="40" fill="${C}"/>${label(76, 154, '← BAGS', 13)}
    <rect x="262" y="124" width="112" height="76" fill="${K}"/>
    ${label(318, 142, 'DEPARTURES', 9, Y)}
    <path class="blink" d="M276 158 H300 M310 158 H360" stroke="${Y}" stroke-width="4"/>
    <path class="blink2" d="M276 172 H300 M310 172 H350" stroke="${Y}" stroke-width="4"/>
    <path class="blink" d="M276 186 H300 M310 186 H356" stroke="${Y}" stroke-width="4"/>
    <g class="walk">
      ${standing(190, 270, { armTo: [222, 214] })}
      <rect x="214" y="222" width="30" height="44" rx="4" fill="${Y}"/>
      <path d="M222 222 V212 H236 V222"/>
      <circle cx="220" cy="268" r="3" fill="${K}"/><circle cx="238" cy="268" r="3" fill="${K}"/>
    </g>`),

  // Q2 — restaurant staff
  restaurant: () => wrap(`${STYLE}
    <path d="M10 270 H390"/>
    ${lamp(190, 0, 196, 90)}
    ${seated(130, 200)}${seated(250, 200)}
    ${table(190, 200, 190)}
    <rect x="114" y="190" width="26" height="10" fill="${C}"/><rect x="236" y="190" width="26" height="10" fill="${C}"/>
    <g class="float">
      ${standing(335, 270, { armTo: [297, 194] })}
      <path d="M268 194 H306"/><path d="M274 194 Q287 174 300 194" fill="${Y}"/>
    </g>`),

  // Q3 — the big lesson: goals decide
  lesson: () => wrap(`${STYLE}
    ${[[20, 'NAVIGATE'], [145, 'ENJOY'], [270, 'BE SERVED']].map(([x, t]) =>
      `<rect x="${x}" y="30" width="110" height="130" fill="${C}"/>${label(x + 55, 192, t, 12)}`).join('')}
    <rect class="nudge" x="38" y="78" width="74" height="34" fill="${Y}"/>${label(75, 102, '→', 22)}
    <path d="M200 30 V54"/><path d="M188 54 H212 L222 72 H178 Z" fill="${Y}"/>
    <polygon class="glow" points="178,72 222,72 244,150 156,150" fill="${Y}" stroke="none" opacity=".35"/>
    <g class="float"><circle cx="232" cy="118" r="6" fill="${K}"/><path d="M238 118 V92 L248 96"/></g>
    <g transform="translate(320 160) scale(.62) translate(-320 -270)">${standing(335, 270, { armTo: [297, 194] })}<path d="M268 194 H306"/><path d="M274 194 Q287 174 300 194" fill="${Y}"/></g>
    <path d="M30 236 H370" stroke-dasharray="2 8"/>
    ${label(200, 268, 'GOAL  →  WHAT MATTERS MOST', 15)}`),

  // Poll — beautiful room + rude staff vs plain room + great staff
  twoRooms: () => wrap(`${STYLE}
    <rect x="10" y="14" width="184" height="256" fill="${C}"/><rect x="206" y="14" width="184" height="256" fill="${C}"/>
    ${tag(10, 14, 'A')}${tag(206, 14, 'B')}
    <path d="M102 14 V36"/><path d="M76 46 H128"/><path d="M76 46 V56 M102 36 V58 M128 46 V56"/>
    <circle class="blink" cx="76" cy="60" r="5" fill="${Y}"/><circle cx="102" cy="62" r="5" fill="${Y}"/><circle class="blink2" cx="128" cy="60" r="5" fill="${Y}"/>
    <rect x="40" y="88" width="44" height="34" fill="${Y}"/><path d="M48 116 L60 102 L68 110 L76 100"/>
    <path d="M160 246 Q150 214 168 196 M160 246 Q172 218 156 204"/><rect x="150" y="246" width="22" height="20" fill="${C}"/>
    ${standing(110, 266, { mood: 'frown', cross: true })}
    <circle cx="350" cy="58" r="16" fill="${C}"/><path d="M350 48 V58 H358"/>
    <g class="float">${standing(300, 266, { armTo: [262, 190] })}<path d="M232 190 H270"/><path d="M238 190 Q251 170 264 190" fill="${Y}"/></g>
    <g class="pop"><path d="M326 132 l4 9 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6 l9 -1 z" fill="${Y}"/></g>`),

  // Poll — attentive staff vs leave-me-alone staff
  serviceStyle: () => wrap(`${STYLE}
    <rect x="10" y="14" width="184" height="256" fill="${C}"/><rect x="206" y="14" width="184" height="256" fill="${C}"/>
    ${tag(10, 14, 'A')}${tag(206, 14, 'B')}
    ${seated(60, 210, 'flat')}${table(80, 210, 90)}
    ${standing(140, 266)}
    <g class="float"><rect x="86" y="62" width="100" height="40" rx="6" fill="${Y}"/><path d="M128 102 L134 114 L140 102" fill="${Y}"/>${label(136, 88, 'ALL GOOD?', 12)}</g>
    ${seated(258, 210)}${table(278, 210, 90)}
    <g class="pop"><path d="M296 210 Q296 196 306 196 Q316 196 316 210 Z" fill="${Y}"/><circle cx="306" cy="192" r="3" fill="${K}"/></g>
    <g transform="translate(362 270) scale(.55) translate(-362 -270)">${standing(362, 270, { mood: 'flat' })}</g>`),

  // Word cloud — walking out for good
  walkout: () => wrap(`${STYLE}
    <path d="M10 270 H390"/>
    <rect x="262" y="66" width="96" height="204" fill="${C}"/><rect x="276" y="80" width="68" height="190" fill="${K}"/>
    <rect class="blink" x="276" y="34" width="68" height="24" fill="${Y}"/>${label(310, 51, 'EXIT', 13)}
    <g class="walk">${standing(210, 270, { mood: 'frown' })}</g>
    <path class="nudge" d="M226 236 H252 M244 228 L252 236 L244 244"/>
    ${table(80, 200, 100)}<rect x="56" y="188" width="30" height="12" fill="${C}"/>
    <path d="M100 200 Q108 186 116 200" fill="${C}"/>
    <g class="float"><circle cx="150" cy="96" r="30" fill="${C}"/><circle cx="178" cy="132" r="6" fill="${C}"/><circle cx="192" cy="148" r="4" fill="${C}"/>
    ${label(150, 106, '✗', 28)}</g>`),

  // Leaderboard — podium
  podium: () => wrap(`${STYLE}
    <path d="M30 270 H370"/>
    <rect x="80" y="180" width="80" height="90" fill="${C}"/>${label(120, 236, '2', 34)}
    <rect x="160" y="140" width="80" height="130" fill="${Y}"/>${label(200, 216, '1', 40)}
    <rect x="240" y="205" width="80" height="65" fill="${C}"/>${label(280, 250, '3', 30)}
    <g class="pop"><path d="M200 70 l9 19 l21 3 l-15 14 l4 21 l-19 -10 l-19 10 l4 -21 l-15 -14 l21 -3 z" fill="${Y}"/></g>`),

  // Lobby — phone joining
  phone: () => wrap(`${STYLE}
    <rect x="148" y="26" width="104" height="210" rx="16" fill="${C}"/>
    <path d="M186 42 H214"/>
    <g class="pop"><circle cx="200" cy="130" r="30" fill="${Y}"/><path d="M186 130 L196 140 L215 120"/></g>
    <path class="blink" d="M272 92 Q290 110 272 128"/><path class="blink2" d="M286 80 Q312 110 286 140"/>
    <path class="blink" d="M128 92 Q110 110 128 128"/><path class="blink2" d="M114 80 Q88 110 114 140"/>
    ${label(200, 270, 'SCAN · JOIN · PLAY', 14)}`),

  // Closing — the café scene from the cover
  cafe: () => wrap(`${STYLE}
    <path d="M10 270 H390"/>
    <rect x="24" y="40" width="58" height="44" fill="${C}"/><path d="M32 76 L48 58 L58 68 L70 54 L78 76"/>
    <rect x="104" y="48" width="70" height="28" fill="${C}"/><path class="nudge" d="M118 62 H160 M152 55 L160 62 L152 69"/>
    ${standing(84, 270, { armTo: [110, 196] })}
    <rect x="30" y="196" width="130" height="74" fill="${C}"/><rect x="116" y="178" width="26" height="18" fill="${C}"/>
    ${lamp(290, 0, 206, 80)}
    ${seated(240, 206)}${seated(340, 206)}${table(290, 206, 150)}
    <rect x="276" y="196" width="16" height="10" fill="${C}"/>`),
};
