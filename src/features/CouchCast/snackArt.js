// 🍔 Snack Attack's crew, drawn: the deck's fast-food mascot parodies (Trendy Burns, the Bun King, Box O'Bones,
// Grinald, Out-of-Order Otto and Lil' Spicy), the burger couch and the drive-thru that pops up beside it.
// Ported from the concept page (the "Snack Attack crew" artifact), so these build SVG markup as strings: the
// cel shading clips every shape with its own clipPath, which would be a lot of JSX by hand. SnackCrew.jsx puts
// them on screen and CouchCrew.jsx runs the show; the animation classes (sa-*) are in styles/snackdeck.css.
//
// Units: feet at (0, 0), up is negative y; a mascot here is about 230 to 280 units tall, so SnackCrew.jsx shrinks
// each one to the crew's size. Every id starts with "sa" so nothing clashes with the rest of the page.
// No web fonts on the TV, so the lettering is a heavy system font.

const ground = () => '';   // the concept's floor shadows: the lobby's floor has its own

const K = '#25161e';
const SW = 3;
const st = (w = SW) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const G = n => `url(#sa-g-${n})`;
const R = n => `url(#sa-r-${n})`;
const P = (d, f, w = SW, x = '') => `<path d="${d}" fill="${f}" ${w ? st(w) : ''} ${x}/>`;
const E = (cx, cy, rx, ry, f, w = SW, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${w ? st(w) : ''} ${x}/>`;
const O = (cx, cy, r, f, w = SW, x = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${w ? st(w) : ''} ${x}/>`;
const RR = (x, y, w, h, r, f, sw = SW, ex = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${sw ? st(sw) : ''} ${ex}/>`;
const F = (d, f, o = 1) => `<path d="${d}" fill="${f}" opacity="${o}"/>`;
const shade = (d, o = .13) => F(d, K, o);
const shine = (cx, cy, rx, ry, rot = -30, o = .6) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="#fff" opacity="${o}"/>`;
const L = (d, w = SW, c = K, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const T = (x, y, s, size, fill = K, ex = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" font-family="system-ui,-apple-system,'Segoe UI',Roboto,sans-serif" font-weight="900" ${ex}>${s}</text>`;
const M = (x, y, s, size, fill = K, ex = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" font-family="'Marker Felt','Chalkboard SE','Comic Sans MS',cursive" font-weight="700" ${ex}>${s}</text>`;
const f1 = n => +n.toFixed(1);
const mirror = s => `<g transform="scale(-1 1)">${s}</g>`;
const PAL = {
  skin: ['#ffe6d2', '#f7c7a3', '#d9926c'], plastic: ['#fffaf2', '#f3dcc1', '#cc9f78'], egg: ['#ffffff', '#f6f1e8', '#cbbca6'],
  mint: ['#d6fbe9', '#86e3c3', '#3aa985'], lime: ['#e6fb9e', '#a8dc3c', '#629a12'], purple: ['#cba8f6', '#8b55d6', '#552698'],
  mustard: ['#ffe993', '#f6c133', '#c4880a'], fry: ['#fff2b4', '#f8cd4f', '#d0962a'], cheese: ['#fff3a8', '#ffcd38', '#e09600'],
  red: ['#ff8c7c', '#ea3a33', '#a31b21'], navy: ['#6172a6', '#2f3d6b', '#172142'], white: ['#ffffff', '#f2eee8', '#c9c1b5'],
  steel: ['#ffffff', '#d2dae4', '#7f8c9e'], grey: ['#f3f5f8', '#c4cbd5', '#858f9e'], black: ['#62626f', '#2b2b35', '#111117'],
  brown: ['#d49c6a', '#9a5f33', '#5c3417'], kraft: ['#ecc893', '#cd9a5c', '#93623a'], crust: ['#fad28c', '#e3a24f', '#aa6724'],
  denim: ['#93bbeb', '#4d7fc4', '#284d8a'], cream: ['#fffef9', '#fff1d6', '#e3c99c'], bun: ['#ffd28d', '#eca04a', '#b2631d'],
  patty: ['#a0613b', '#683a1f', '#3a1c0d'], lettuce: ['#c6f28c', '#6cc63a', '#3a8a1b'], tomato: ['#ff8d7c', '#e8483a', '#a62820'],
  teal: ['#78e6de', '#17aaa3', '#0a6b67'], gold: ['#fff4b2', '#f4c430', '#b0820a'], pink: ['#ffd3e4', '#ff96c1', '#d1528a'],
  ruby: ['#ff9bb6', '#e8285e', '#9a0b38'], cow: ['#ffffff', '#f5f2ed', '#cbc3b7'], tan: ['#fff3e0', '#f2d2a2', '#c4945a'],
  orange: ['#ffc886', '#f7932f', '#c05d0d'], blue: ['#abdaff', '#4aa6ee', '#1d69ad'], cola: ['#a8664a', '#5b2a1c', '#2d120a'], cheddar: ['#ffd889', '#ffa62b', '#d27300'],
  royal: ['#8fa6ff', '#3654d1', '#1b2b80'], grape: ['#dcc2ff', '#9d64ea', '#5f2ca8'], wig: ['#a6f2e8', '#45c9bb', '#1a8f84'],
};
const defsHTML = () => Object.entries(PAL).map(([n, [a, b, c]]) =>
  `<linearGradient id="sa-g-${n}" x1=".15" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".36" stop-color="${b}"/><stop offset=".78" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>` +
  `<radialGradient id="sa-r-${n}" cx=".36" cy=".3" r=".82"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset=".86" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`).join('') +
  `<linearGradient id="sa-g-over" x1=".1" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>` +
  `<pattern id="sa-p-pin" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#2f3d6b"/><rect x="3" width=".9" height="7" fill="#7486bb"/></pattern>` +
  `<pattern id="sa-p-awning" width="40" height="10" patternUnits="userSpaceOnUse"><rect width="40" height="10" fill="#fff4dc"/><rect width="20" height="10" fill="#e8352f"/></pattern>` +
  `<filter id="sa-f-glow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

// ---------- high-detail kit: cel shading clipped inside each shape ----------
// light comes from the upper left, so every shape gets a shadow band on its lower right,
// soft highlights, an optional rim light on the shadow edge, and colored fold lines
let _u = 0;
const uid = p => `sa${p}_${(++_u).toString(36)}`;   // the underscore keeps these clear of the page's own ids
const MAT = {
  skin: { b: '#fdc8a2', s: '#eb9b7f', l: '#ffe6d3', d: '#bd6b55' },
  ginger: { b: '#e8452b', s: '#ad2a1a', l: '#ff9466', d: '#6d150e', r: '#ff7a4c' },
  mustard: { b: '#f9c63a', s: '#da8f20', l: '#ffe68f', d: '#99590b' },
  white: { b: '#fdfbf7', s: '#d9d3e3', l: '#ffffff', d: '#9f97b3' },
  red: { b: '#e8362f', s: '#a71d2b', l: '#ff8577', d: '#650e18', r: '#ff6d62' },
  royal: { b: '#3a5bd8', s: '#243296', l: '#86a0ff', d: '#121a58', r: '#9fb3ff' },
  gold: { b: '#f7c733', s: '#c98912', l: '#fff4b4', d: '#7c4f08', r: '#ffe27a' },
  plastic: { b: '#f8e4ca', s: '#ddb090', l: '#fffbf4', d: '#a5735a', r: '#ffeedd' },
  curl: { b: '#8f5530', s: '#5e3318', l: '#c8895a', d: '#36190a' },
  black: { b: '#302e3a', s: '#1b1a22', l: '#55526a', d: '#0b0a10', r: '#6f6b88' },
  bone: { b: '#f5f0e6', s: '#cfc5b4', l: '#fff', d: '#9a8e7c' },
  ball: { b: '#fcfaf6', s: '#d4d2de', l: '#fff', d: '#a29fb5', r: '#eaf0ff' },
  orange: { b: '#f8922c', s: '#c4590e', l: '#ffc47c', d: '#753305' },
  bun: { b: '#eea24c', s: '#b8661f', l: '#ffd697', d: '#783d0d' },
  patty: { b: '#6f3f23', s: '#44220f', l: '#a2683f', d: '#24100a' },
  lettuce: { b: '#78ca42', s: '#3f8f1e', l: '#c9f290', d: '#25600d' },
  cheese: { b: '#ffcd38', s: '#e39300', l: '#fff1a2', d: '#a86400' },
  tomato: { b: '#ea4b3b', s: '#a92a1e', l: '#ff9b8a', d: '#6a120c' },
  ruby: { b: '#d9265b', s: '#8e0d36', l: '#ff86a6', d: '#53041d', r: '#ff5f8a' },
  cream: { b: '#fff4de', s: '#e5cca4', l: '#fff', d: '#b89462' },
  pickle: { b: '#8fbf3e', s: '#5a8b1c', l: '#d2ec92', d: '#36560b' },
  paint: { b: '#fdfaf7', s: '#e2d9d2', l: '#fff', d: '#b5a79c' },
  steel: { b: '#dfe5ec', s: '#97a2b3', l: '#fff', d: '#5d6878' },
  leather: { b: '#a2602f', s: '#6c3816', l: '#d89660', d: '#3c1b08' },
  denim: { b: '#4d7fc4', s: '#2e568f', l: '#93bbeb', d: '#16325e' },
  screen: { b: '#2b2b39', s: '#17161f', l: '#4f4e66', d: '#0b0a10' },
  cheddar: { b: '#ffa733', s: '#dc741a', l: '#ffd68c', d: '#8f4407', r: '#ffc46a' },
  teal: { b: '#22b3aa', s: '#0f7c76', l: '#7fe8df', d: '#08504c', r: '#5fd9cf' },
  cola: { b: '#5c2c17', s: '#3b170b', l: '#8c4c2b', d: '#1f0a04', r: '#a8603c' },
  clear: { b: '#e4f1f6', s: '#b4ccd8', l: '#ffffff', d: '#7d98a6', r: '#f4fbff' },
  kiosk: { b: '#f6f7fa', s: '#cfd3de', l: '#ffffff', d: '#8d93a6', r: '#e6f4ff' },
  coat: { b: '#5e3a2b', s: '#3f251b', l: '#86604e', d: '#1e100a', r: '#9a7360' },
  fawn: { b: '#e39a52', s: '#bb7232', l: '#f8c48d', d: '#7a4214', r: '#f5b574' },
  pink: { b: '#f4a3b4', s: '#d97c90', l: '#ffd0da', d: '#9c4558', r: '#ffc0cc' },
  icedcoffee: { b: '#b98250', s: '#8f5a30', l: '#dcae7c', d: '#4f2a10', r: '#e6bd90' },
  hivis: { b: '#ff7a1a', s: '#d9540a', l: '#ffb36b', d: '#7a2a02', r: '#ff9a4a' },
  flannel: { b: '#c8322f', s: '#8e1d22', l: '#ee6a5e', d: '#4a0a10', r: '#e2554c' },
  suede: { b: '#d8a865', s: '#ad7a3a', l: '#f2cd92', d: '#6a4512', r: '#e9bd7c' },
  frosting: { b: '#ff8fbc', s: '#e2609a', l: '#ffc4dc', d: '#9a2a5c', r: '#ffb0d0' },
  pblue: { b: '#1d4fae', s: '#123a85', l: '#4f7fd6', d: '#0a2258', r: '#6d98e6' },
  bacon: { b: '#d9573f', s: '#9c2e22', l: '#ffb39a', d: '#5d150c' },
};
const ellD = (cx, cy, rx, ry) => `M ${f1(cx - rx)} ${cy} A ${rx} ${ry} 0 1 0 ${f1(cx + rx)} ${cy} A ${rx} ${ry} 0 1 0 ${f1(cx - rx)} ${cy} Z`;
const rrD = (x, y, w, h, r) => `M ${x + r} ${y} H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r} V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
const mat = m => typeof m === 'string' ? MAT[m] : m;
// a cel-shaded shape. o.sh = [dx, dy] shadow band width, o.rim = rim-light width on the shadow edge,
// o.in = extra paint clipped inside (folds, highlights), o.w = ink width (0 for none), o.fill = base override
const S = (d, m, o = {}) => {
  const M = mat(m), id = uid('k'), [dx, dy] = o.sh || [4, 5], w = o.w ?? 3.2;
  const under = o.rim
    ? `<path d="${d}" fill="${M.r || M.l}"/><path d="${d}" fill="${M.s}" transform="translate(${-o.rim} ${-o.rim * 1.1})"/>`
    : `<path d="${d}" fill="${M.s}"/>`;
  const lit = dx || dy ? `<path d="${d}" fill="${o.fill || M.b}" transform="translate(${-dx} ${-dy})"/>` : '';
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${under}${lit}${o.in || ''}</g>` +
    (w ? `<path d="${d}" fill="none" ${st(w)}/>` : '');
};
const SE = (cx, cy, rx, ry, m, o = {}) => S(ellD(cx, cy, rx, ry), m, o);
// soft paint: highlight, contact shadow, blush (radial gradients, no filters)
const glow = (cx, cy, rx, ry, rot = 0, o = 1, g = 'k-hl') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#sa-${g})" opacity="${o}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}/>`;
const ao = (cx, cy, rx, ry, o = .55, rot = 0) => glow(cx, cy, rx, ry, rot, o, 'k-ao');
const rosy = (cx, cy, rx, ry = rx * .62, o = .7) => glow(cx, cy, rx, ry, 0, o, 'k-pink');
// a hard specular: a little white shape that says "this is shiny"
const spec = (cx, cy, rx, ry, rot = -30, o = .85) => shine(cx, cy, rx, ry, rot, o);
// a fold or seam line in the material's own dark color
const fold = (d, m, w = 1.6, o = 1) => L(d, w, mat(m).d, o < 1 ? `opacity="${o}"` : '');
// a detailed eye. o.look = [dx, dy] where the iris points; o.lid = 0 open .. 1 shut (upper lid with skin);
// o.low = lower lid pushed up (0..1); o.iris = iris color; o.ir = iris size; o.pr = pupil size of the iris
const eye2 = (x, y, rx, ry, o = {}) => {
  const { look = [0, 0], lid = 0, low = 0, iris = '#4b8fe2', ir = .66, pr = .48, skin = MAT.skin, w = 2.6, lash = 0, tilt = 0, white = '#fff' } = o;
  const id = uid('e'), d = ellD(x, y, rx, ry);
  const ix = f1(x + look[0]), iy = f1(y + look[1]), irx = f1(rx * ir), iry = f1(ry * ir * 1.04);
  let s = `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${white}"/>` +
    `<ellipse cx="${x}" cy="${f1(y - ry * .95)}" rx="${f1(rx * 1.3)}" ry="${f1(ry * .55)}" fill="#bdb6d6" opacity=".55"/>`;
  if (ir > 0) s += `<ellipse cx="${ix}" cy="${iy}" rx="${irx}" ry="${iry}" fill="${iris}"/>` +
    `<ellipse cx="${ix}" cy="${f1(iy + iry * .35)}" rx="${f1(irx * .7)}" ry="${f1(iry * .5)}" fill="#fff" opacity=".28"/>` +
    `<ellipse cx="${ix}" cy="${f1(iy - iry * .45)}" rx="${irx}" ry="${f1(iry * .6)}" fill="${K}" opacity=".3"/>` +
    `<ellipse cx="${ix}" cy="${iy}" rx="${irx}" ry="${iry}" fill="none" stroke="${K}" stroke-width="1.3" opacity=".8"/>` +
    `<ellipse cx="${ix}" cy="${iy}" rx="${f1(irx * pr)}" ry="${f1(iry * pr)}" fill="${K}"/>` +
    O(f1(ix - irx * .38), f1(iy - iry * .38), f1(Math.max(1, irx * .32)), '#fff', 0) + O(f1(ix + irx * .34), f1(iy + iry * .36), f1(Math.max(.6, irx * .14)), '#fff', 0, 'opacity=".9"');
  // upper lid: skin coming down, with a soft shadow line under it
  if (lid > 0) {
    const ly = f1(y - ry + 2 * ry * lid);
    s += `<path d="M ${f1(x - rx - 2)} ${f1(y - ry - 2)} H ${f1(x + rx + 2)} V ${f1(ly - tilt)} Q ${x} ${f1(ly + ry * .18)} ${f1(x - rx - 2)} ${f1(ly + tilt)} Z" fill="${skin.b}"/>` +
      `<path d="M ${f1(x - rx - 2)} ${f1(ly + tilt)} Q ${x} ${f1(ly + ry * .18)} ${f1(x + rx + 2)} ${f1(ly - tilt)} V ${f1(ly - tilt + 3)} Q ${x} ${f1(ly + ry * .18 + 3)} ${f1(x - rx - 2)} ${f1(ly + tilt + 3)} Z" fill="${skin.s}" opacity=".45"/>`;
  }
  if (low > 0) {
    const by = f1(y + ry - 2 * ry * low);
    s += `<path d="M ${f1(x - rx - 2)} ${f1(y + ry + 2)} H ${f1(x + rx + 2)} V ${by} Q ${x} ${f1(by - ry * .3)} ${f1(x - rx - 2)} ${by} Z" fill="${skin.b}"/>`;
  }
  s += `</g>`;
  if (lid > 0) {
    // only the part of the eye below the lid gets an outline, plus a thin crease above it and the heavy lid line
    const ly = f1(y - ry + 2 * ry * lid), hw = f1(rx * Math.sqrt(Math.max(0, 1 - ((ly - y) / ry) ** 2)) + .4);
    const a = [f1(x - hw), f1(ly + tilt)], b = [f1(x + hw), f1(ly - tilt)];
    s += L(`M ${a} A ${rx} ${ry} 0 ${ly < y ? 1 : 0} 0 ${b}`, f1(w * .62)) +
      L(`M ${f1(x - rx * .78)} ${f1(Math.min(ly - 3, y - ry * .7))} Q ${x} ${f1(Math.min(ly - 3, y - ry * .7) - ry * .4)} ${f1(x + rx * .78)} ${f1(Math.min(ly - 3, y - ry * .7))}`, 1.3, skin.d, 'opacity=".75"') +
      L(`M ${a} Q ${x} ${f1(ly + ry * .18)} ${b}`, w + .8);
    if (lash) { const [ex, ey] = lash > 0 ? b : a; s += L(`M ${ex} ${ey} q ${f1(lash * 3.4)} -.4 ${f1(lash * 5.4)} -4.2 M ${f1(ex - lash * 1.4)} ${f1(ey - .6)} q ${f1(lash * 2.2)} -1.8 ${f1(lash * 2.8)} -5.6`, 1.9); }
  } else {
    s += `<path d="${d}" fill="none" stroke="${K}" stroke-width="${f1(w * .62)}"/>` + L(`M ${f1(x - rx)} ${f1(y - ry * .1)} A ${rx} ${ry} 0 0 1 ${f1(x + rx)} ${f1(y - ry * .1)}`, w + .6);
    if (lash) { const ex = f1(x + lash * rx * .96), ey = f1(y - ry * .3); s += L(`M ${ex} ${ey} q ${f1(lash * 3.4)} -1 ${f1(lash * 5)} -5 M ${f1(ex - lash * 2)} ${f1(ey - ry * .4)} q ${f1(lash * 2)} -2 ${f1(lash * 2.4)} -6`, 1.9); }
  }
  if (low > 0) {
    const by = f1(y + ry - 2 * ry * low), hw = f1(rx * Math.sqrt(Math.max(0, 1 - ((by - y) / ry) ** 2)));
    s += L(`M ${f1(x - hw)} ${by} Q ${x} ${f1(by - ry * .3)} ${f1(x + hw)} ${by}`, w * .7);
  }
  return s;
};
const hqDefs = () =>
  `<radialGradient id="sa-k-hl"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".55" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="sa-k-ao"><stop offset="0" stop-color="#2a0c1c" stop-opacity=".55"/><stop offset=".6" stop-color="#2a0c1c" stop-opacity=".22"/><stop offset="1" stop-color="#2a0c1c" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="sa-k-pink"><stop offset="0" stop-color="#ff5c7e" stop-opacity=".6"/><stop offset=".6" stop-color="#ff5c7e" stop-opacity=".25"/><stop offset="1" stop-color="#ff5c7e" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="sa-k-iris-blue" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#9fe0ff"/><stop offset=".55" stop-color="#3f8ee6"/><stop offset="1" stop-color="#1d4fa8"/></radialGradient>` +
  `<radialGradient id="sa-k-iris-green" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#d6ff9c"/><stop offset=".55" stop-color="#5fb43a"/><stop offset="1" stop-color="#2b6a17"/></radialGradient>` +
  `<radialGradient id="sa-k-iris-brown" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#ffc77f"/><stop offset=".55" stop-color="#a45a23"/><stop offset="1" stop-color="#5a2b0c"/></radialGradient>` +
  `<radialGradient id="sa-k-screen" cx=".3" cy=".2" r="1"><stop offset="0" stop-color="#5d4bff"/><stop offset=".6" stop-color="#2c1d8f"/><stop offset="1" stop-color="#160c4d"/></radialGradient>` +
  `<radialGradient id="sa-k-flame" cx=".5" cy=".85" r=".9"><stop offset="0" stop-color="#fff6a8"/><stop offset=".35" stop-color="#ffc13b"/><stop offset=".75" stop-color="#ff5a1f"/><stop offset="1" stop-color="#d4241b"/></radialGradient>` +
  `<radialGradient id="sa-k-ember"><stop offset="0" stop-color="#ffe06b" stop-opacity=".95"/><stop offset=".5" stop-color="#ff9b2e" stop-opacity=".55"/><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="sa-k-smoke"><stop offset="0" stop-color="#d9d3e3" stop-opacity=".9"/><stop offset="1" stop-color="#d9d3e3" stop-opacity="0"/></radialGradient>` +
  `<pattern id="sa-k-check" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#fffaf2"/><rect width="4.5" height="4.5" fill="#e8483a"/><rect x="4.5" y="4.5" width="4.5" height="4.5" fill="#e8483a"/><rect x="4.5" width="4.5" height="4.5" fill="#f7b4a8" opacity=".35"/><rect y="4.5" width="4.5" height="4.5" fill="#f7b4a8" opacity=".35"/></pattern>` +
  `<pattern id="sa-k-ermine" width="16" height="13" patternUnits="userSpaceOnUse"><rect width="16" height="13" fill="none"/><path d="M 4 3 l 1.3 -2.8 l 1.3 2.8 l -1.3 3.6 Z M 12 9.5 l 1.3 -2.8 l 1.3 2.8 l -1.3 3.6 Z" fill="${K}"/></pattern>` +
  `<pattern id="sa-k-velvet" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="6" height="6" fill="none"/><rect width="1" height="6" fill="#fff" opacity=".03"/></pattern>` +
  `<pattern id="sa-k-hat" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><rect width="16" height="16" fill="#f8922c"/><rect width="16" height="6" fill="#26242e"/></pattern>` +
  `<pattern id="sa-k-tile" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(4)"><rect width="8" height="8" fill="#fbf8f2"/><rect width="4" height="4" fill="#2b2a33"/><rect x="4" y="4" width="4" height="4" fill="#2b2a33"/></pattern>` +
  `<linearGradient id="sa-k-kiosk" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#1d2a6b"/><stop offset=".55" stop-color="#2a1a5e"/><stop offset="1" stop-color="#140d33"/></linearGradient>` +
  `<radialGradient id="sa-k-smudge"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
  `<pattern id="sa-k-terry" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r=".8" fill="#000" opacity=".08"/></pattern>`;
// move every absolute point of a path (relative commands ride along)
const moveD = (d, dx, dy) => {
  const t = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g); let cmd = '', n = 0, first = true;
  return t.map(tok => {
    if (/[A-Za-z]/.test(tok)) { cmd = tok; n = 0; return tok; }
    const v = +tok, i = n++;
    const rel = cmd === cmd.toLowerCase() && !(first && cmd === 'm' && i < 2);
    if (i >= 1 || cmd !== 'M' && cmd !== 'm') first = false;
    if (rel || cmd === 'Z' || cmd === 'z') return tok;
    if (cmd === 'H') return f1(v + dx);
    if (cmd === 'V') return f1(v + dy);
    if (cmd === 'A') { const k = i % 7; return k === 5 ? f1(v + dx) : k === 6 ? f1(v + dy) : tok; }
    return f1(v + (i % 2 ? dy : dx));
  }).join(' ');
};
// a patterned shape with a see-through shadow band, for prints like a deli check
const SP = (d, fill, o = {}) => {
  const id = uid('k'), [dx, dy] = o.sh || [4, 5], w = o.w ?? 3.2;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${fill}"/>` +
    `<path d="${d} ${moveD(d, -dx, -dy)}" fill-rule="evenodd" fill="${o.shade || '#3b1020'}" opacity="${o.so ?? .22}"/>${o.in || ''}</g>` +
    (w ? `<path d="${d}" fill="none" ${st(w)}/>` : '');
};
// a cel-shaded tube along a path: arms, legs, braids of rope
const tube = (d, m, w = 10, ink = 2.8) => {
  const M = mat(m), k = w * .2;
  return L(d, w + ink * 2, K) + L(d, w, M.s) + L(moveD(d, -k, -k * 1.1), w * .58, M.b) + L(moveD(d, -k * 1.7, -k * 1.9), w * .16, M.l, 'opacity=".45"');
};
// a puffy cloud (fur, ruffles): one clean ink outline round all the circles, each circle shaded on its own
const puff2 = (cs, m, w = 6, sh = .32) => `<g ${st(w)} fill="${K}">${cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>` +
  cs.map(([x, y, r]) => SE(x, y, r, r, m, { sh: [f1(r * sh), f1(r * sh)], w: 0 })).join('');



function trendy() {
  const H = MAT.ginger, Sk = MAT.skin;
  // a braided pigtail on the right; mirrored for the left
  const pig = () => {
    const lobes = [[47, -160, 9.5, 8, -18], [57, -165, 9, 7.4, -22], [66, -170.5, 8.4, 7, -26], [74, -176.5, 7.6, 6.4, -32]];
    const tip = 'M 76 -171 C 84 -173 88 -182 86 -192 C 91 -188 94 -182 93 -175 C 97 -179 99 -186 98 -193 C 104 -184 103 -172 95 -166 C 99 -167 102 -170 104 -174 C 104 -164 96 -158 86 -160 C 81 -161 77 -165 76 -171 Z';
    return S(tip, H, { sh: [3, 4], in: glow(94, -176, 12, 14, 0, .9, 'k-ember') + fold('M 86 -165 Q 92 -172 93 -184', H, 1.3) + fold('M 82 -164 Q 87 -170 86 -180', H, 1.1) }) +
      lobes.slice().reverse().map(([x, y, rx, ry, a]) => `<g transform="rotate(${a} ${x} ${y})">${SE(x, y, rx, ry, H, { sh: [2.2, 2.8], w: 2.6,
        in: fold(`M ${x - rx * .7} ${y - 1} Q ${x} ${y + 2.5} ${x + rx * .7} ${y - 1}`, H, 1.3) + spec(x - 2, y - ry * .45, rx * .45, 1.4, 0, .45) })}</g>`).join('') +
      // she's so hot right now: the tips smoke a little
      `<g class="sa-smoke">${glow(96, -202, 6.5, 6.5, 0, 1, 'k-smoke')}${glow(91, -213, 5, 5, 0, .85, 'k-smoke')}${glow(97, -222, 3.6, 3.6, 0, .7, 'k-smoke')}</g>`;
  };
  const bow = () => `<g transform="rotate(-18 46 -157)">` +
    S('M 45 -157 C 38 -166 36 -172 40 -175 C 44 -177 47 -168 46.5 -159 Z', 'white', { sh: [1.4, 1.8], w: 2.2, in: fold('M 42 -171 Q 44 -166 45 -160', 'white', 1) }) +
    S('M 47 -157 C 54 -164 59 -166 61 -162 C 62 -157 55 -156 48 -155.5 Z', 'white', { sh: [1.4, 1.8], w: 2.2, in: fold('M 57 -161.6 Q 53 -159 48.6 -157', 'white', 1) }) +
    S('M 45.4 -155.6 L 42 -146 L 45.6 -147.4 L 47.6 -144.2 L 47.6 -155 Z', 'white', { sh: [1, 1.2], w: 2 }) + SE(46.4, -157, 3.2, 3, 'white', { sh: [1, 1], w: 2 }) + `</g>`;
  const fringe = 'M 45 -150 Q 43 -165 34 -174 Q 31 -167 23 -166 Q 25 -173 19 -179 Q 15 -169 6 -168 Q 8 -175 2 -180 Q -3 -170 -12 -169 Q -11 -176 -16 -180 Q -21 -171 -30 -170 Q -29 -175 -33 -177 Q -40 -169 -41 -159 Q -44 -155 -45 -150 C -53 -186 -37 -213 0 -213 C 37 -213 53 -186 45 -150 Z';
  const face = rrD(-35, -190, 70, 73, 28);
  const dress = 'M -20 -118 C -28 -100 -41 -74 -51 -47 Q -26 -37 0 -39 Q 26 -37 51 -47 C 41 -74 28 -100 20 -118 Q 0 -122 -20 -118 Z';
  const apron = 'M -15 -101 L 15 -101 L 22 -55 Q 0 -49 -22 -55 Z';
  const shoe = 'M -27 -6 C -27 -14 -19 -16 -12 -14 C -6 -12 -3 -8 -3 -4 C -3 -1 -7 0 -15 0 C -23 0 -27 -2 -27 -6 Z';
  const seeds = [[-23, -134, 25], [-17.5, -131, -15], [-26, -129, 5], [-12, -134.6, 40], [23, -134, -25], [17.5, -131, 15], [26, -129, -5], [12, -134.6, -40]];
  const head =
    // back of the bob, and both braids
    S('M -44 -150 C -51 -182 -38 -209 0 -210 C 38 -209 51 -182 44 -150 Q 40 -140 32 -141 L -32 -141 Q -40 -140 -44 -150 Z', H, { sh: [3, 3] }) +
    pig() + mirror(pig()) +
    // neck, with the chin's shadow on it
    S(rrD(-8, -126, 16, 14, 4), Sk, { sh: [2, 0], w: 2.6, in: ao(0, -126, 14, 6, .75) }) +
    // the face, with the fringe's shadow across the forehead
    S(face, Sk, { sh: [5, 6], in: `<path d="${moveD(fringe, 1.5, 5)}" fill="${Sk.s}" opacity=".75"/>` + glow(-14, -140, 16, 10, -10, .55) + ao(0, -118, 26, 8, .35) }) +
    // the fringe and crown of her hair, glossy on top
    S(fringe, H, { sh: [3, 4], in:
      `<path d="M -33 -192 Q 0 -211 33 -192 Q 34 -188 31 -188 Q 0 -203 -31 -186 Q -34 -188 -33 -192 Z" fill="${H.l}" opacity=".85"/>` +
      spec(-14, -199, 6, 1.6, -14, .9) + spec(12, -200, 3, 1.2, 12, .7) +
      fold('M 30 -178 Q 26 -190 16 -200', H, 1.3) + fold('M 12 -172 Q 10 -186 2 -199', H, 1.3) + fold('M -6 -170 Q -8 -184 -14 -196', H, 1.3) + fold('M -22 -171 Q -26 -182 -30 -190', H, 1.3) }) +
    bow() + mirror(bow()) +
    // eyes: half shut, blue, looking you up and down
    eye2(-14.5, -146, 8.6, 10, { look: [-1.6, 1.8], lid: .4, iris: 'url(#sa-k-iris-blue)', ir: .72, tilt: .8, lash: -1 }) +
    eye2(14.5, -146, 8.6, 10, { look: [-1.6, 1.8], lid: .4, iris: 'url(#sa-k-iris-blue)', ir: .72, tilt: -.8, lash: 1 }) +
    // one brow flat and bored, one way up
    P('M -24.5 -157.6 Q -15 -161 -5.6 -158.4 Q -15 -158.8 -24.5 -155.6 Z', H.d, 2.2) + P('M 5.6 -160.6 Q 15 -168 25.4 -163 Q 15 -165.6 5.6 -158.6 Z', H.d, 2.2) +
    // nose, sesame-seed freckles, cheeks
    L('M 1 -137.6 Q 4.4 -134.6 .4 -132.4', 2) + spec(-1.4, -137, 1.6, .9, -30, .8) +
    seeds.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="2.2" ry="1.15" fill="#c9824d" transform="rotate(${r} ${x} ${y})"/>`).join('') +
    rosy(-24, -131, 10) + rosy(24, -131, 10) +
    // the smirk: flat on one side, curled up on the other
    L('M -8 -125.4 Q 2 -123.4 9 -126 Q 12.6 -127.6 14.6 -131', 2.6) + L('M 15.6 -133.4 Q 18 -131 16 -127.8', 1.8) +
    L('M -1 -120.6 Q 3 -119.6 6.4 -121', 1.6, Sk.d);
  return ground(52) +
    // legs, knee socks, mary janes (the right foot turned out)
    `<g class="crew-leg crew-leg-l">` + tube('M -13 -46 L -14 -10', 'skin', 9) +
    S('M -19 -29 L -9 -29 L -9.5 -9 L -18.5 -9 Z', 'white', { sh: [2, 0], w: 2.4, in: fold('M -18.6 -25 H -9.4', 'white', 1.3) }) +
    S(shoe, 'red', { sh: [2.4, 2.6], rim: 1, in: spec(-20, -9, 4, 1.6, -12, .8) }) + L('M -21 -12.6 Q -15 -10 -8 -12', 1.8) + O(-8.6, -11.6, 1.4, '#fff', 0) + `</g>` +
    `<g class="crew-leg crew-leg-r">` + tube('M 13 -46 Q 15 -28 18 -10', 'skin', 9) +
    S('M 9.5 -29 L 19 -30 L 22.5 -10 L 13.5 -9 Z', 'white', { sh: [2, 0], w: 2.4, in: fold('M 10 -25.5 L 19.6 -26.4', 'white', 1.3) }) +
    `<g transform="translate(37 0) rotate(-14 -15 -4) scale(-1 1) translate(15 0)">${S(shoe, 'red', { sh: [-2.4, 2.6], rim: 0, in: spec(-10, -9, 4, 1.6, 12, .8) })}${L('M -21 -12.6 Q -15 -10 -8 -12', 1.8)}</g>` + `</g>` +
    // a white petticoat edge, the mustard dress, its folds
    S('M -50 -49 Q -25 -37 0 -39 Q 25 -37 50 -49 L 51 -44 Q 47 -41 44 -44 Q 40 -38 35 -42 Q 30 -36 25 -40 Q 19 -35 13 -38 Q 7 -34 1 -37 Q -5 -34 -11 -38 Q -17 -35 -23 -40 Q -29 -36 -34 -42 Q -39 -38 -43 -44 Q -47 -41 -51 -44 Z', 'white', { sh: [0, 2], w: 2.2 }) +
    S(dress, 'mustard', { sh: [7, 5], rim: 1.6, in:
      fold('M -10 -88 Q -19 -66 -27 -44', 'mustard', 1.8, .8) + fold('M 12 -88 Q 22 -66 31 -45', 'mustard', 1.8, .8) + fold('M -36 -62 Q -40 -54 -41 -45', 'mustard', 1.5, .6) +
      glow(-26, -64, 10, 26, 18, .5) + `<path d="M -50 -47 Q -26 -37 0 -39 Q 26 -37 50 -47 L 50 -51 Q 26 -42 0 -44 Q -26 -42 -50 -51 Z" fill="${MAT.mustard.d}" opacity=".35"/>` }) +
    // the deli-check apron with a ketchup packet in the pocket
    L('M -15 -101 L -19 -116', 3.4, K) + L('M -15 -101 L -19 -116', 1.4, '#e8483a') + L('M 15 -101 L 19 -116', 3.4, K) + L('M 15 -101 L 19 -116', 1.4, '#e8483a') +
    SP(apron, 'url(#sa-k-check)', { sh: [4, 3], w: 2.6, in: glow(-6, -88, 9, 14, 0, .4) }) +
    `<g transform="rotate(-12 -4 -86)">${S(rrD(-9, -94, 9, 13, 1.8), 'red', { sh: [1.6, 1.6], w: 1.8, in: L('M -7 -90 h 5', 1, '#fff') })}</g>` +
    S(rrD(-14, -84, 18, 12, 2.4), 'white', { sh: [2, 2], w: 2.2, in: fold('M -12 -81.6 H 2', 'white', 1, .7) }) +
    // Peter Pan collar and puffed sleeves
    S('M -1 -119 Q -14 -122 -15 -114 Q -14 -106 -3 -108 Q 1 -112 -1 -119 Z', 'white', { sh: [1.6, 2], w: 2.4 }) +
    S('M 1 -119 Q 14 -122 15 -114 Q 14 -106 3 -108 Q -1 -112 1 -119 Z', 'white', { sh: [1.6, 2], w: 2.4 }) +
    // hand on her hip
    tube('M -27 -107 Q -46 -98 -44 -84 Q -42 -76 -33 -73', 'skin', 9) +
    S('M -36 -79 C -31 -82 -25 -80 -25 -75 C -25 -70 -30 -67 -35 -68 C -39 -69 -40 -76 -36 -79 Z', 'skin', { sh: [1.6, 1.6], w: 2.4, in: fold('M -33 -77 Q -29 -76 -27 -73 M -34 -73.4 Q -30 -72.4 -28 -69.6', 'skin', 1.1) }) +
    SE(-25, -110, 11, 9, 'mustard', { sh: [3, 3], in: fold('M -31 -114 Q -26 -108 -27 -102 M -21 -117 Q -19 -111 -21 -103', 'mustard', 1.2, .7) }) +
    SE(25, -110, 11, 9, 'mustard', { sh: [3, 3], in: fold('M 31 -114 Q 26 -108 27 -102 M 21 -117 Q 19 -111 21 -103', 'mustard', 1.2, .7) }) +
    // the head, tilting a little
    `<g class="sa-tilt">${head}</g>` +
    // her phone, held up so you can see who she's roasting
    tube('M 28 -106 Q 38 -96 46 -86 Q 51 -94 55 -101', 'skin', 9) +
    `<g transform="rotate(9 56 -129)">` +
    // fingers behind the phone, poking out on the right
    [-128, -121, -114].map(y => S(rrD(64, y, 9, 6.4, 3.2), 'skin', { sh: [1, 1.2], w: 2.2 })).join('') +
    S(rrD(43, -153, 26, 47, 6), 'screen', { sh: [2.4, 2.4], w: 2.8, rim: 1 }) +
    `<rect x="46" y="-148.5" width="20" height="37" rx="3" fill="url(#sa-k-screen)"/>` + RR(52, -151.2, 8, 1.6, .8, '#0b0a10', 0) +
    `<path d="M 56 -144 C 48.5 -137 49.5 -128 56 -125.6 C 62.5 -128 63.5 -135 59 -140.6 C 59 -137 57.6 -135 56 -135 C 57.2 -138.6 57.2 -141.6 56 -144 Z" fill="url(#sa-k-flame)" stroke="#ffd36b" stroke-width=".6"/>` +
    T(56, -116.4, 'RATIO', 6.6, '#fff', 'letter-spacing=".3"') + RR(48.6, -114.2, 14.8, .8, .4, '#fff', 0, 'opacity=".45"') +
    spec(48.6, -142, 1.3, 7, 18, .35) +
    // the palm under it and a thumb on the front
    S('M 44 -109 C 44 -104 50 -99 57 -99 C 64 -99 69 -103 69 -108 C 63 -106 50 -106 44 -109 Z', 'skin', { sh: [1.4, 1.6], w: 2.4 }) +
    S('M 41.6 -121 C 39.4 -121 39 -114 41 -111 C 42.6 -109 46.6 -109.6 47 -112 C 47.4 -115 46 -120 44 -121.4 Z', 'skin', { sh: [1, 1.2], w: 2.2, in: spec(42, -117, .8, 2, 0, .6) }) +
    `<g class="sa-ping">${SE(68, -152, 7.6, 6.6, 'red', { sh: [1.4, 1.4], w: 2 })}${T(68, -149.4, '99+', 6.2, '#fff')}</g></g>`;
}

function kingHead() {
  const Pl = MAT.plastic;
  const curls = [[-43, -204, 9], [-49, -190, 9.5], [-51, -175, 8.5], [-48, -161, 7]];
  const curlSet = () => puff2(curls, 'curl', 5, .34) +
    curls.map(([x, y, r]) => fold(`M ${f1(x + r * .5)} ${f1(y - r * .15)} A ${f1(r * .42)} ${f1(r * .42)} 0 1 0 ${f1(x - r * .1)} ${f1(y + r * .5)}`, 'curl', 1.4) +
      spec(f1(x - r * .4), f1(y - r * .45), f1(r * .3), f1(r * .14), -30, .55)).join('');
  const tips = [[-40, -256], [-18, -262], [0, -266], [18, -262], [40, -256]];
  const head = 'M -48 -186 C -50 -218 -28 -234 0 -234 C 28 -234 50 -218 48 -186 C 47 -150 32 -126 0 -122 C -32 -126 -47 -150 -48 -186 Z';
  const hair = 'M -45 -204 Q -40 -232 0 -233 Q 40 -232 45 -204 Q 36 -218 22 -213 Q 11 -222 0 -215 Q -11 -222 -22 -213 Q -36 -218 -45 -204 Z';
  const stache = 'M 0 -158 C -6 -165 -18 -166 -26 -160 C -31 -156 -35 -159 -36 -165 C -39 -157 -33 -150 -24 -153 C -15 -156 -7 -155 0 -154 Z';
  const crown = 'M -34 -222 L -40 -256 L -27 -238 L -18 -262 L -9 -240 L 0 -266 L 9 -240 L 18 -262 L 27 -238 L 40 -256 L 34 -222 Q 0 -213 -34 -222 Z';
  const band = 'M -35 -231 Q 0 -223 35 -231 L 34 -222 Q 0 -213 -34 -222 Z';
  const mouth = 'M -30 -154 Q 0 -146 30 -154 Q 26 -128 0 -126 Q -26 -128 -30 -154 Z';
  const teethD = 'M -28 -152.6 Q 0 -144.8 28 -152.6 L 26.6 -146 Q 0 -138 -26.6 -146 Z';
  const top = x => -152.6 + 3.9 * (1 - (x / 28) ** 2), bot = x => -146 + 4 * (1 - (x / 26.6) ** 2);
  const brow = 'M -32 -206 Q -21 -217 -8 -209 Q -9 -205.6 -11 -206 Q -21 -211 -30 -203.4 Z';
  return curlSet() + mirror(curlSet()) +
    SE(-49, -168, 7, 10, Pl, { sh: [2, 2], w: 2.4, in: fold('M -50 -174 Q -46 -168 -49 -162', Pl, 1.3) }) +
    SE(49, -168, 7, 10, Pl, { sh: [2, 2], w: 2.4, in: fold('M 50 -174 Q 46 -168 49 -162', Pl, 1.3) }) +
    // the huge plastic head: hard gloss, a mould seam down each side, nothing moves
    S(head, Pl, { sh: [8, 7], rim: 2.2, in:
      glow(-22, -176, 22, 30, -10, .55) + spec(-39, -183, 3.4, 11, -12, .7) + spec(-31, -168, 6, 2.4, -30, .55) + spec(-10, -131, 6, 1.6, 8, .5) +
      fold('M -46.6 -196 Q -45 -166 -35 -143', Pl, 1.1, .55) + fold('M 46.6 -196 Q 45 -166 35 -143', Pl, 1.1, .55) + ao(0, -213, 40, 9, .35) }) +
    // sculpted plastic hair
    S(hair, 'curl', { sh: [3, 3], in: fold('M -36 -214 Q -30 -224 -16 -226', 'curl', 1.4) + fold('M 36 -214 Q 30 -224 16 -226', 'curl', 1.4) +
      fold('M -6 -219 Q -2 -227 8 -229', 'curl', 1.4) + spec(-24, -226, 9, 2, -12, .55) }) +
    // painted eyes that never blink, brows painted high
    eye2(-19, -189, 9.4, 11.6, { ir: .42, pr: .55, iris: 'url(#sa-k-iris-brown)', skin: Pl }) + eye2(19, -189, 9.4, 11.6, { ir: .42, pr: .55, iris: 'url(#sa-k-iris-brown)', skin: Pl }) +
    S(brow, 'curl', { sh: [1, 1.4], w: 2 }) + mirror(S(brow, 'curl', { sh: [1, 1.4], w: 2 })) +
    rosy(-34, -159, 12, 8, .8) + rosy(34, -159, 12, 8, .8) + O(-34, -159.5, 6.4, '#ff6f8e', 0, 'opacity=".25"') + O(34, -159.5, 6.4, '#ff6f8e', 0, 'opacity=".25"') +
    // the grin, held since the eighties
    fold('M -33 -158 Q -40 -146 -33 -136', Pl, 1.6, .8) + fold('M 33 -158 Q 40 -146 33 -136', Pl, 1.6, .8) +
    S(mouth, { b: '#6a1528', s: '#3f0a17', l: '#93304a', d: '#24050c' }, { sh: [0, -4], w: 2.8, in:
      S('M -16 -126 Q -14 -136 0 -136.6 Q 14 -136 16 -126 Z', { b: '#ff8fa3', s: '#e2647e', l: '#ffc2cf', d: '#a33a52' }, { sh: [2, 2], w: 1.6 }) +
      S(teethD, 'white', { sh: [0, 1.6], w: 1.2, in: L([-19, -9.6, 0, 9.6, 19].map(x => `M ${x} ${f1(top(x) + .6)} V ${f1(bot(x) - .4)}`).join(' '), 1, MAT.white.d) +
        spec(-12, -149.6, 4, .9, 4, .7) + spec(6, -149.2, 3, .8, -2, .6) }) }) +
    L('M -33 -157 q -4.5 2 -3.6 7', 2) + L('M 33 -157 q 4.5 2 3.6 7', 2) +
    S(stache, 'curl', { sh: [1.4, 2], w: 2.2, in: fold('M -4 -158 Q -14 -162 -24 -157', 'curl', 1.1) + spec(-14, -160.4, 5, 1.1, 8, .5) }) +
    mirror(S(stache, 'curl', { sh: [1.4, 2], w: 2.2, in: fold('M -4 -158 Q -14 -162 -24 -157', 'curl', 1.1) + spec(-14, -160.4, 5, 1.1, 8, .5) })) +
    SE(0, -170, 8.6, 7.6, Pl, { sh: [2.4, 2.4], w: 2.4, in: spec(-3, -173, 3.2, 1.8, -20, .95) + O(2, -165.6, 1.4, '#fff', 0, 'opacity=".6"') }) +
    // a red velvet cap inside the crown, then the gold
    S('M -33 -226 C -34 -250 -18 -258 0 -258 C 18 -258 34 -250 33 -226 Z', 'ruby', { sh: [4, 3], w: 2.4, in: glow(-12, -246, 10, 6, -10, .4) }) +
    S(crown, 'gold', { sh: [5, 4], rim: 1.4, in: spec(-25, -243, 2, 8, 22, .8) + spec(-6, -249, 1.6, 6.4, 10, .7) + spec(13, -246, 1.4, 5.6, -14, .45) }) +
    S(band, 'gold', { sh: [3, 2.4], rim: 1, w: 2.2, in: L('M -33 -227 Q 0 -219.6 33 -227', 1, MAT.gold.d, 'stroke-dasharray="1.2 3" opacity=".8"') + spec(-24, -228, 6, 1, 6, .7) }) +
    SE(-19, -224.5, 3.8, 3, 'ruby', { sh: [1, 1], w: 1.4, in: spec(-20, -225.6, 1.4, .8, -20, .95) }) +
    SE(0, -222.6, 4.4, 3.4, 'royal', { sh: [1.2, 1.2], w: 1.4, in: spec(-1.2, -223.8, 1.6, .9, -20, .95) }) +
    SE(19, -224.5, 3.8, 3, 'lettuce', { sh: [1, 1], w: 1.4, in: spec(18, -225.6, 1.4, .8, -20, .95) }) +
    tips.map(([x, y]) => SE(x, y, 3.8, 3.8, 'gold', { sh: [1.2, 1.2], w: 2, in: spec(x - 1.2, y - 1.3, 1.3, .8, -30, .95) })).join('');
}

function king() {
  const robe = 'M -32 -120 C -50 -92 -64 -52 -68 -10 Q -34 -2 0 -4 Q 34 -2 68 -10 C 64 -52 50 -92 32 -120 Z';
  const hem = 'M -68 -14 Q -34 -6 0 -8 Q 34 -6 68 -14 L 69 -3 Q 34 5 0 3 Q -34 5 -69 -3 Z';
  const lapel = 'M -24 -118 C -30 -90 -36 -56 -38 -10 L -27 -9 C -25 -56 -21 -90 -13 -116 Z';
  const slipper = 'M -4 -14 C -8 -19 -22 -19 -30 -13 C -36 -9 -43 -11 -47 -18 C -48 -8 -41 0 -28 0 L -6 0 C -2 -3 -1 -10 -4 -14 Z';
  const tunic = 'M -24 -118 L 24 -118 L 30 -40 Q 0 -34 -30 -40 Z';
  const collar = [[-34, -122, 8], [-24, -118, 9], [-12, -116, 9], [0, -115, 9], [12, -116, 9], [24, -118, 9], [34, -122, 8]];
  const cushion = 'M -54 -72 Q -45 -80 0 -79 Q 45 -80 54 -72 Q 58 -63 54 -54 Q 45 -49 0 -50 Q -45 -49 -54 -54 Q -58 -63 -54 -72 Z';
  const ermineIn = d => `<path d="${d}" fill="url(#sa-k-ermine)"/>`;
  const tassel = x => S(`M ${x} -65 L ${x - 4.6} -52 Q ${x} -49 ${x + 4.6} -52 Z`, 'gold', { sh: [1.4, 1], w: 1.8, in: L(`M ${x - 2} -60 L ${x - 3} -51 M ${x} -60 V -50 M ${x + 2} -60 L ${x + 3} -51`, .9, MAT.gold.d) }) +
    SE(x, -65, 3, 3, 'gold', { sh: [1, 1], w: 1.6, in: spec(x - 1, -66, 1, .6, -30, .9) });
  let lettuce = 'M -29 -98 ';
  for (let i = 0; i < 7; i++) lettuce += `Q ${f1(-29 + i * 8.3 + 4.1)} ${i % 2 ? -91.6 : -92.8} ${f1(-29 + (i + 1) * 8.3)} -97.4 `;
  lettuce += 'L 29 -100 L -29 -100 Z';
  const seeds = [[-14, -112, 20], [-5, -116, -10], [5, -116, 15], [14, -112, -25], [0, -108, 0], [-19, -104, 30], [19, -104, -30], [-9, -104, 10], [9, -105, -12]];
  return ground(70) +
    // royal-blue velvet robe with an ermine hem
    S(robe, 'royal', { sh: [10, 6], rim: 2.2, in: `<path d="${robe}" fill="url(#sa-k-velvet)"/>` +
      fold('M -46 -62 Q -50 -36 -54 -12', 'royal', 1.8, .7) + fold('M 47 -64 Q 52 -38 57 -12', 'royal', 1.8, .7) + fold('M -58 -38 Q -61 -24 -62 -11', 'royal', 1.6, .5) +
      glow(-50, -56, 7, 30, 12, .35) + glow(52, -40, 5, 22, -10, .2) }) +
    S(hem, 'white', { sh: [0, 3], w: 2.4, in: ermineIn(hem) }) +
    // white hose and curly velvet slippers with bells on
    `<g class="crew-leg crew-leg-l">` +
    S('M -17 -44 L -16 -12 L -5 -12 L -4 -44 Z', 'white', { sh: [2.4, 0], w: 2.4 }) + S(slipper, 'royal', { sh: [2, 2.4], rim: 1, in: spec(-33, -8, 5, 1.4, -8, .55) }) +
    SE(-47, -18, 3.2, 3.2, 'gold', { sh: [1, 1], w: 1.6, in: spec(-48, -19, 1, .6, -30, .9) }) + S(rrD(-21, -10, 8, 6, 1.4), 'gold', { sh: [1, 1], w: 1.4 }) + `</g>` +
    `<g class="crew-leg crew-leg-r">` +
    S('M 17 -44 L 16 -12 L 5 -12 L 4 -44 Z', 'white', { sh: [2.4, 0], w: 2.4 }) + mirror(S(slipper, 'royal', { sh: [-2, 2.4], rim: 1 })) +
    SE(47, -18, 3.2, 3.2, 'gold', { sh: [1, 1], w: 1.6, in: spec(46, -19, 1, .6, -30, .9) }) + S(rrD(13, -10, 8, 6, 1.4), 'gold', { sh: [1, 1], w: 1.4 }) + `</g>` +
    // cream tunic with a gold placket, ermine down the front edges
    S(tunic, 'cream', { sh: [5, 4], w: 2.6, in: fold('M -10 -96 Q -14 -70 -18 -42', 'cream', 1.4, .6) + fold('M 12 -96 Q 16 -70 20 -42', 'cream', 1.4, .6) }) +
    [-104, -92, -80].map(y => SE(0, y, 2.6, 2.6, 'gold', { sh: [.8, .8], w: 1.3, in: spec(-.8, y - .9, .8, .5, -30, .9) })).join('') +
    S(lapel, 'white', { sh: [2.4, 2], w: 2.4, in: ermineIn(lapel) }) + mirror(S(lapel, 'white', { sh: [-2.4, 2], w: 2.4, in: ermineIn(lapel) })) +
    puff2(collar, 'white', 6, .3) + `<g opacity=".9">${[[-30, -117], [-16, -112], [-1, -111], [14, -112], [28, -117]].map(([x, y]) => P(`M ${x} ${y} l 1.3 -2.8 l 1.3 2.8 l -1.3 3.6 Z`, K, 0)).join('')}</g>` +
    // velvet sleeves reaching forward, ermine cuffs
    tube('M -30 -114 Q -50 -98 -43 -74', 'royal', 13) + tube('M 30 -114 Q 50 -98 43 -74', 'royal', 13) +
    SE(-43, -71, 10, 5.4, 'white', { sh: [0, 1.6], w: 2.2, in: ermineIn(ellD(-43, -71, 10, 5.4)) }) + SE(43, -71, 10, 5.4, 'white', { sh: [0, 1.6], w: 2.2, in: ermineIn(ellD(43, -71, 10, 5.4)) }) +
    // the head, tilting very slowly
    `<g class="sa-tilt">${kingHead()}</g>` +
    // a burger on a velvet cushion, offered with both hands
    SE(-45, -61, 6.6, 6.6, 'skin', { sh: [1.6, 1.6], w: 2.4 }) + SE(45, -61, 6.6, 6.6, 'skin', { sh: [1.6, 1.6], w: 2.4 }) +
    S(cushion, 'ruby', { sh: [4, 5], rim: 1.4, in: `<path d="${cushion}" fill="url(#sa-k-velvet)"/>` + glow(-24, -70, 22, 4, 0, .45) +
      L('M -51 -70 Q 0 -77 51 -70', 1.4, MAT.gold.b, 'opacity=".9"') + L('M -51 -56.6 Q 0 -52.6 51 -56.6', 1.4, MAT.gold.b, 'opacity=".9"') +
      [-30, 30].map(x => O(x, -63, 1.9, MAT.ruby.d, 0)).join('') }) +
    tassel(-53) + tassel(53) +
    SE(-46, -71, 4.6, 3.2, 'skin', { sh: [1, 1], w: 1.8 }) + SE(46, -71, 4.6, 3.2, 'skin', { sh: [1, 1], w: 1.8 }) +
    S(rrD(-25, -87, 50, 10, 5), 'bun', { sh: [2.4, 2.4], w: 2.4, in: spec(-14, -84.6, 6, 1, 0, .5) }) +
    S('M -28 -91 Q -29 -86 -25 -85.4 Q -12 -84.4 0 -84.6 Q 12 -84.4 25 -85.4 Q 29 -86 28 -91 Q 29 -96 25 -96.6 Q 0 -98 -25 -96.6 Q -29 -96 -28 -91 Z', 'patty', { sh: [2, 2.4], w: 2.4,
      in: [[-20, -89], [-8, -87.6], [6, -88.6], [18, -87.6]].map(([x, y]) => O(x, y, 1, MAT.patty.l, 0, 'opacity=".6"')).join('') }) +
    S('M -27 -95.4 H 27 L 25.6 -92 Q 23 -87 20.4 -92 L 8 -92 Q 5.2 -84.6 2.4 -92 L -12 -92 Q -15 -87.6 -18 -92 L -26 -92 Z', 'cheese', { sh: [1.4, 1.4], w: 1.8, in: spec(4.8, -89, .8, 1.6, 0, .7) }) +
    S(lettuce, 'lettuce', { sh: [1.4, 1.4], w: 1.8 }) +
    S('M -29 -98.6 Q -31 -123 0 -123 Q 31 -123 29 -98.6 Q 0 -95.6 -29 -98.6 Z', 'bun', { sh: [4, 3.4], rim: 1.2, in: spec(-14, -115, 9, 3, -14, .7) + glow(-8, -111, 14, 8, -10, .45) +
      seeds.map(([x, y, r]) => `<g transform="rotate(${r} ${x} ${y - 1})">${E(x, y - 1, 2.4, 1.3, '#fff8e6', .7)}${E(x + .5, y - .6, 1.6, .6, '#e5cca4', 0)}</g>`).join('') });
}

function boxo() {
  const B = '#f1ece2', Bk = MAT.black;
  // one printed bone: a bar with a knob at each corner, the print a little worn
  const bp = (x1, y1, x2, y2, w = 3) => {
    const dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy), nx = -dy / n * w * .55, ny = dx / n * w * .55;
    return `<g opacity=".95">` + L(`M ${x1} ${y1} L ${x2} ${y2}`, w, B) + [[x1, y1], [x2, y2]].map(([x, y]) =>
      O(f1(x + nx), f1(y + ny), f1(w * .62), B, 0) + O(f1(x - nx), f1(y - ny), f1(w * .62), B, 0)).join('') + `</g>`;
  };
  const leg = 'M -21 -72 L -20 -16 L -8 -16 L -3 -72 Z';
  const torso = 'M -27 -122 C -31 -104 -29 -86 -25 -68 Q 0 -62 25 -68 C 29 -86 31 -104 27 -122 Q 0 -128 -27 -122 Z';
  const smile = 'M -28 -159 Q 0 -150 28 -159 Q 25 -134 0 -133 Q -25 -134 -28 -159 Z';
  const top = x => -158 + 4.4 * (1 - (x / 27) ** 2), mid = x => -148.6 + 5 * (1 - (x / 25.5) ** 2);
  const hat = 'M -27 -207 L -7 -262 L 13 -209 Q -7 -201 -27 -207 Z';
  const fry = d => L(d, 7, K) + L(d, 4.4, MAT.mustard.s) + L(moveD(d, -.7, -.8), 2.2, MAT.mustard.b) + L(moveD(d, -1.1, -1.3), .7, MAT.mustard.l);
  const bandage = rot => `<g transform="rotate(${rot} 22 -199)">${S(rrD(8, -204.5, 28, 11, 5), { b: '#f2c690', s: '#d6a066', l: '#ffe2b8', d: '#a8723c' }, { sh: [1.2, 1.6], w: 2 })}` +
    S(rrD(17.6, -203, 8.8, 8, 1.6), { b: '#fbe6c8', s: '#e8c79b', l: '#fff', d: '#b99064' }, { sh: [.8, .8], w: 0 }) +
    [11.6, 14, 29.6, 32].map(x => O(x, -199, .55, '#a8723c', 0)).join('') + `</g>`;
  return ground(58) +
    // office shoes and pinstripe cuffs, because the suit is still on underneath
    // office shoes and pinstripe cuffs, because the suit is still on underneath, and the skeleton onesie
    `<g class="crew-leg crew-leg-l">` +
    SE(-15, -6, 14.6, 6.8, Bk, { sh: [2.4, 2], rim: 1, in: spec(-21, -8.6, 5, 1.6, -8, .7) }) + L('M -15 -11.6 l 4 1 M -14 -9.4 l 3.6 1', .9, '#8a87a0') +
    SP(rrD(-22, -21, 15, 10, 2), 'url(#sa-p-pin)', { sh: [2, 0], w: 2.2 }) + S(leg, Bk, { sh: [3, 0], rim: 1.2, w: 2.6 }) +
    bp(-12.5, -64, -12.5, -46) + bp(-13, -39, -13.5, -24) + L('M -19 -44 Q -14 -42 -6 -44', 1.2, Bk.l, 'opacity=".9"') + `</g>` +
    `<g class="crew-leg crew-leg-r">` +
    SE(15, -6, 14.6, 6.8, Bk, { sh: [2.4, 2], rim: 1, in: spec(9, -8.6, 5, 1.6, -8, .7) }) + L('M 13 -11.6 l 4 1 M 14 -9.4 l 3.6 1', .9, '#8a87a0') +
    SP(rrD(7, -21, 15, 10, 2), 'url(#sa-p-pin)', { sh: [2, 0], w: 2.2 }) + mirror(S(leg, Bk, { sh: [-3, 0], rim: 0, w: 2.6 })) +
    bp(12.5, -64, 12.5, -46) + bp(13, -39, 13.5, -24) + L('M 19 -44 Q 14 -42 6 -44', 1.2, Bk.l, 'opacity=".9"') + `</g>` +
    S(torso, Bk, { sh: [8, 4], rim: 2, in: glow(-14, -100, 10, 20, 0, .12) +
      L('M -22 -76 Q -14 -72 -8 -76 M 8 -76 Q 14 -72 22 -76 M -25 -96 Q -21 -92 -22 -86', 1.3, Bk.l, 'opacity=".9"') }) +
    L('M 0 -101 V -88', 3.6, B) +
    [-104, -97, -90].map(y => L(`M -2 ${y} Q -14 ${y - 4} -18.6 ${y + 5}`, 2.7, B) + L(`M 2 ${y} Q 14 ${y - 4} 18.6 ${y + 5}`, 2.7, B)).join('') +
    [-84, -79, -74].map(y => RR(-2.8, y, 5.6, 3.4, 1.6, B, 0)).join('') +
    P('M -13 -70 Q -15 -62 -6 -62.5 Q 0 -66 6 -62.5 Q 15 -62 13 -70 Q 0 -66 -13 -70 Z', B, 0) +
    // unzipped at the neck: shirt collar and tie, zip pull hanging
    S('M -9.5 -123 L 0 -105 L 9.5 -123 Z', 'white', { sh: [1.4, 1.6], w: 2.2 }) +
    S('M -3.2 -121 L 3.2 -121 L 4.6 -113 L 0 -106 L -4.6 -113 Z', 'red', { sh: [1.2, 1.4], w: 1.8, in: L('M -3 -116 L 3 -119 M -4 -111 L 4 -115', 1.1, MAT.red.l, 'opacity=".7"') }) +
    L('M -1.6 -104 L 0 -100 L 1.6 -104', 1, '#97a2b3') + S(rrD(-2, -104, 4, 6.4, 1), 'steel', { sh: [.8, .8], w: 1.1 }) +
    // briefcase arm, with the costume's price tag still on
    tube('M -27 -116 Q -42 -98 -43 -71', Bk, 11) + bp(-31, -110, -37, -95, 2.4) + bp(-40, -89, -42, -76, 2.4) +
    L('M -37 -96 Q -45 -94 -49 -88', 1.1, '#9a8f86') +
    `<g transform="rotate(-16 -54 -83)">${S('M -63 -88 H -46 L -43 -83 L -46 -78 H -63 Z', 'white', { sh: [1, 1.2], w: 1.4 })}${O(-46.4, -83, 1, K, 0)}${T(-54.6, -80.4, '$19.99', 5.4, '#a31b21')}</g>` +
    S(rrD(-64, -57, 38, 28, 4), 'leather', { sh: [3, 3], rim: 1.2, w: 2.6, in: L('M -61 -54 H -29 V -32 H -61 Z', .9, MAT.leather.l, 'stroke-dasharray="1.6 1.6" opacity=".7"') + spec(-57, -54, 8, 1.4, 0, .45) }) +
    L('M -52 -57 V -62 H -38 V -57', 4.6, K) + L('M -52 -57 V -62 H -38 V -57', 2, MAT.leather.b) +
    L('M -64 -46 H -26', 1.4, MAT.leather.d) +
    S(rrD(-58, -49.6, 6, 5, 1), 'gold', { sh: [1, 1], w: 1.2 }) + S(rrD(-38, -49.6, 6, 5, 1), 'gold', { sh: [1, 1], w: 1.2 }) +
    SE(-44, -63, 6.6, 6.6, Bk, { sh: [1.6, 1.6], w: 2.4 }) + L('M -47.5 -61 l -1 4 M -44 -60 v 4.5 M -40.5 -61 l 1 4', 1.2, B) +
    // the other hand holds a pumpkin bucket of curly fries
    tube('M 27 -116 Q 46 -112 51 -93', Bk, 11) + bp(32, -115, 42, -111, 2.4) + bp(47, -106, 50, -97, 2.4) +
    SE(52, -58, 20, 17.4, 'orange', { sh: [4, 4], rim: 1.4, w: 2.8, in: fold('M 40 -72 Q 33.6 -58 40 -43', 'orange', 1.5, .7) + fold('M 64 -72 Q 70.4 -58 64 -43', 'orange', 1.5, .7) +
      fold('M 52 -75 V -41', 'orange', 1.2, .4) + spec(43.6, -67.6, 6, 2.4, -24, .8) +
      P('M 42.6 -59.6 L 46.6 -67 L 50.4 -59.6 Z', K, 0) + P('M 53.6 -59.6 L 57.6 -67 L 61.4 -59.6 Z', K, 0) +
      P('M 41.6 -52.6 L 45.6 -49.6 L 49.4 -52.6 L 53 -49.4 L 56.6 -52.6 L 60.4 -49.6 L 63.4 -52.6 Q 52.6 -41.6 41.6 -52.6 Z', K, 0) }) +
    SE(52, -73, 14.4, 3.8, { b: '#9b4708', s: '#6d2f03', l: '#c66b1d', d: '#3f1a01' }, { sh: [0, -1.4], w: 2 }) +
    fry('M 42 -73.4 C 38 -80 44 -87 47.4 -83 C 50.4 -79 44.6 -76.6 44.4 -81') + fry('M 60 -73.4 C 64 -81 58 -88 56 -83 C 54 -79 60 -77.6 60 -82') +
    fry('M 51 -73.4 Q 50 -80 53.4 -86') + fry('M 47 -73.4 Q 44 -79 40.6 -80.4') +
    L('M 34.6 -64 C 34.6 -89 69.4 -89 69.4 -64', 4.6, K) + L('M 34.6 -64 C 34.6 -89 69.4 -89 69.4 -64', 1.8, '#4a4858') +
    SE(52, -88, 6.6, 6.6, Bk, { sh: [1.6, 1.6], w: 2.4 }) + L('M 48.5 -86 l -1 4 M 52 -85 v 4.5 M 55.5 -86 l 1 4', 1.2, B) +
    // the ball head, wobbling on its neck
    `<g class="sa-tilt">` + S(rrD(-6.4, -134, 12.8, 13, 3), Bk, { sh: [2, 0], w: 2.4, in: ao(0, -134, 10, 5, .8) }) +
    SE(0, -172, 42, 42, 'ball', { sh: [9, 9], rim: 2.6, in: glow(-14, -186, 24, 22, -30, .9) + ao(0, -131, 30, 9, .35) }) +
    spec(-20, -197, 12.6, 5.6, -35, .95) + spec(-33, -178, 2.6, 6.6, -20, .7) + spec(-6, -209, 2.2, 1.2, -10, .8) +
    eye2(-15, -181, 8.2, 9.8, { look: [.8, .8], ir: .62, pr: .52, iris: 'url(#sa-k-iris-brown)', skin: MAT.ball }) +
    eye2(15, -181, 8.2, 9.8, { look: [.8, .8], ir: .62, pr: .52, iris: 'url(#sa-k-iris-brown)', skin: MAT.ball }) +
    L('M -24 -197 Q -15 -203 -6 -198', 2.6) + L('M 6 -198 Q 15 -203 24 -197', 2.6) +
    // the big corporate smile, all teeth
    S(smile, 'white', { sh: [2, 3], w: 2.8, in:
      `<path d="M -28 -148.6 Q 0 -138 28 -148.6 V -130 H -28 Z" fill="${MAT.white.s}" opacity=".55"/>` +
      L('M -26 -149 Q 0 -138.6 26 -149', 1.5, MAT.bone.d) +
      L([-16, -8, 0, 8, 16].map(x => `M ${x} ${f1(top(x) + .9)} V ${f1(mid(x) - .8)}`).join(' ') + ' ' +
        [-12, -4, 4, 12].map(x => `M ${x} ${f1(mid(x) + .8)} V ${f1(mid(x) + 6.4)}`).join(' '), 1.1, MAT.bone.d) +
      spec(-12, -155, 5, 1, 4, .8) + spec(8, -154.6, 3.6, .9, -3, .7) }) +
    L('M -32 -161 q -3.4 3 0 7.4', 2) + L('M 32 -161 q 3.4 3 0 7.4', 2) +
    rosy(-31, -162, 8, 5, .6) + rosy(31, -162, 8, 5, .6) +
    bandage(38) + bandage(-38) +
    // party hat, Halloween stripes, a little crushed
    `<g transform="rotate(-14 -8 -208)">${SP(hat, 'url(#sa-k-hat)', { sh: [5, 0], so: .28, w: 2.6, in: glow(-14, -224, 4, 14, 20, .35) })}` +
    S('M -27.6 -208 Q -7 -201.6 13.6 -210 L 14.6 -206.6 Q -7 -197.4 -28.6 -204.4 Z', 'gold', { sh: [1, 1], w: 1.8 }) +
    puff2([[-7, -265, 5.6], [-11.6, -268, 4.2], [-2.4, -269, 4.2], [-7, -271, 4]], Bk, 4, .3) + `</g>` + `</g>`;
}

function grinald() {
  const Pt = MAT.paint, H = MAT.ginger;
  const head = 'M 0 -254 C 27 -254 41 -236 42 -210 C 43 -190 45 -172 40 -158 C 33 -143 18 -136 0 -136 C -18 -136 -33 -143 -40 -158 C -45 -172 -43 -190 -42 -210 C -41 -236 -27 -254 0 -254 Z';
  // bare scalp down to the greasepaint line
  const dome = 'M -41.6 -224 C -39 -242 -25 -254 0 -254 C 25 -254 39 -242 41.6 -224 Q 32 -231 22 -227 Q 12 -233 0 -228 Q -12 -233 -22 -227 Q -32 -231 -41.6 -224 Z';
  const tufts = [[-41, -228, 9], [-50, -219, 11], [-56, -206, 12], [-58, -192, 11.5], [-55, -179, 10], [-47, -169, 8]];
  const strand = d => L(d, 3.2, K) + L(d, 1.4, H.b);
  const paint = 'M -40 -196 C -42 -176 -36 -158 -20 -151 Q 0 -146 20 -151 C 36 -158 42 -176 40 -196 C 37 -190 33 -187.6 29 -187 Q 0 -170.6 -29 -187 C -33 -187.6 -37 -190 -40 -196 Z';
  const mouth = 'M -32 -184 Q 0 -164 32 -184 C 31 -166 18 -154 0 -154 C -18 -154 -31 -166 -32 -184 Z';
  const upTop = x => -184 + 10 * (1 - (x / 32) ** 2);   // the upper lip's curve
  const teethTop = Array.from({ length: 11 }, (_, i) => f1(-26 + i * 5.2));
  const teethBot = Array.from({ length: 7 }, (_, i) => f1(-15.6 + i * 5.2));
  const shoe = 'M -4 -8 C -4 -15 -14 -18 -27 -17 C -43 -16 -51 -11 -51 -5 C -51 1 -39 2 -25 2 C -12 2 -4 0 -4 -8 Z';
  const jacket = 'M -24 -124 C -27 -108 -27 -86 -25 -62 L -6 -58 L 0 -66 L 6 -58 L 25 -62 C 27 -86 27 -108 24 -124 Q 0 -130 -24 -124 Z';
  const pickle = (x, y) => SE(x, y, 4.4, 4.4, 'pickle', { sh: [1.2, 1.2], w: 1.6, in: O(x, y, 2.8, MAT.pickle.l, 0, 'opacity=".7"') +
    [0, 72, 144, 216, 288].map(a => O(f1(x + 1.7 * Math.cos(a * Math.PI / 180)), f1(y + 1.7 * Math.sin(a * Math.PI / 180)), .55, MAT.pickle.d, 0)).join('') });
  const glove = (x, y) => SE(x, y, 7.4, 7, 'white', { sh: [1.8, 1.8], w: 2.4 });
  const ruff = [];
  for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8), x = f1(-27 * Math.cos(a)), y = f1(-124 - 5 * Math.sin(a)); ruff.push([x, y, i % 2 ? 7.6 : 8.6]); }
  // the burger box he's offering, lid open
  const box = `<g transform="rotate(-6 -60 -90)">` +
    S('M -80 -97 L -40 -97 L -36 -116 L -84 -116 Z', 'cream', { sh: [2, 2], w: 2.4, in: fold('M -82 -112 H -38', 'cream', 1, .5) + glow(-70, -108, 8, 4, 0, .5) }) +
    S('M -74 -96 Q -76 -114 -60 -114 Q -44 -114 -46 -96 Z', 'bun', { sh: [3, 2.4], rim: 1, w: 2.4, in: spec(-66, -109, 5, 1.6, -14, .75) +
      [[-66, -104], [-59, -108], [-52, -104.6], [-60, -101.6]].map(([x, y]) => E(x, y, 1.6, .9, '#fff8e6', 0)).join('') }) +
    S('M -76 -97 Q -70 -92.4 -64 -95.6 Q -58 -92 -52 -95.6 Q -47 -92.4 -44 -97 L -44 -94 L -76 -94 Z', 'lettuce', { sh: [0, 1], w: 1.6 }) +
    S('M -81 -96 L -39 -96 L -43 -79 L -77 -79 Z', 'cream', { sh: [3, 2.4], w: 2.6, in: fold('M -80 -92.6 H -40', 'cream', 1.2, .7) + glow(-70, -88, 8, 4, 0, .6) }) + `</g>`;
  const headG =
    // the head: greasepaint face, bare scalp
    S(head, Pt, { sh: [7, 6], rim: 2, in:
      S(paint, { b: '#e8362f', s: '#b8202b', l: '#ff6f62', d: '#650e18' }, { sh: [2, 2.4], w: 0 }) +
      S(dome, 'skin', { sh: [5, 3], w: 0, in: spec(-14, -244, 9, 3.4, -18, .9) + spec(6, -248, 2.4, 1.2, 10, .8) }) +
      fold('M -41.6 -224 Q -32 -231 -22 -227 Q -12 -233 0 -228 Q 12 -233 22 -227 Q 32 -231 41.6 -224', Pt, 1.2, .6) +
      glow(-18, -205, 16, 18, -10, .5) + ao(-15.5, -188, 12, 4.4, .28) + ao(16, -187.6, 13, 4.6, .28) }) +
    // comb-over, three hairs, doing their best
    strand('M -38 -231 C -28 -246 -6 -248 4 -250 C 12 -252 18 -248 22 -244') + strand('M -40 -226 C -30 -238 -14 -240 -4 -241 C 4 -242 9 -240 12 -237') + strand('M -41 -229 C -31 -243 -12 -246 0 -246') + strand('M -3 -253.6 C -6 -262 1 -267 4.6 -260.6') +
    puff2(tufts, H, 5, .3) + mirror(puff2(tufts, H, 5, .3)) +
    tufts.map(([x, y, r]) => fold(`M ${f1(x + r * .4)} ${f1(y - r * .25)} a ${f1(r * .4)} ${f1(r * .4)} 0 1 0 ${f1(-r * .5)} ${f1(r * .6)}`, H, 1.2, .8)).join('') +
    mirror(tufts.map(([x, y, r]) => fold(`M ${f1(x + r * .4)} ${f1(y - r * .25)} a ${f1(r * .4)} ${f1(r * .4)} 0 1 0 ${f1(-r * .5)} ${f1(r * .6)}`, H, 1.2, .8)).join('')) +
    // painted brows, way too high
    L('M -28 -215 Q -16 -231 -4 -216', 5.4, K) + L('M -28 -215 Q -16 -231 -4 -216', 2.6, MAT.red.b) +
    L('M 4 -216 Q 16 -232 29 -215', 5.4, K) + L('M 4 -216 Q 16 -232 29 -215', 2.6, MAT.red.b) +
    // wide-open eyes with tiny pupils; the cheeks push up under them, the eyes don't join in
    eye2(-15.5, -201, 10.4, 12, { ir: .34, pr: .62, iris: 'url(#sa-k-iris-green)', low: .1, skin: Pt }) +
    `<g class="sa-twitch">${eye2(16, -201.6, 11.2, 12.8, { ir: .32, pr: .62, iris: 'url(#sa-k-iris-green)', low: .1, skin: Pt })}</g>` +
    // the grin: gums, two full rows of teeth, and it goes right up to the ears
    S(mouth, { b: '#5e0f22', s: '#350611', l: '#8a2a40', d: '#1d0309' }, { sh: [0, -3], w: 2.8, in:
      `<path d="M -32 -184 Q 0 -164 32 -184 L 32 -177.6 Q 0 -157.6 -32 -177.6 Z" fill="#ff8fa6"/>` +
      teethTop.map(x => { const t = upTop(x); return S(rrD(f1(x - 2.3), f1(t + 4.2), 4.6, 6.2, 1.8), 'white', { sh: [0, 1.2], w: 1 }); }).join('') +
      teethBot.map(x => { const b = -154 - 6 * (x / 18) ** 2; return S(rrD(f1(x - 2.3), f1(b - 6.4), 4.6, 7, 1.8), 'white', { sh: [0, 1.2], w: 1 }); }).join('') +
      spec(-12, -171, 3, .8, 6, .6) }) +
    L('M -33.6 -186.6 q -3.6 -.4 -5 -4.6', 2) + L('M 33.6 -186.6 q 3.6 -.4 5 -4.6', 2) +
    // the nose
    SE(0, -184, 9.4, 8.8, 'red', { sh: [2.6, 2.6], rim: 1.4, w: 2.6, in: spec(-3.4, -187.6, 3.6, 2, -25, .95) + O(2.6, -179.6, 1.2, '#fff', 0, 'opacity=".5"') });
  return ground(60) +
    // shoes the size of canoes
    // shoes the size of canoes, high-water trousers in diner-floor check, white socks, very thin ankles
    `<g class="crew-leg crew-leg-l">` +
    S(shoe, 'red', { sh: [2.6, 3], rim: 1.2, w: 2.8, in: spec(-34, -12, 7, 2, -6, .8) + fold('M -18 -15 Q -14 -9 -16 -3', 'red', 1.3, .7) }) +
    S('M -15 -25 L -14.6 -9 L -6.6 -9 L -7 -25 Z', 'white', { sh: [1.6, 0], w: 2.2, in: fold('M -14.8 -20 Q -11 -18.4 -7 -20 M -14.8 -15 Q -11 -13.4 -7 -15', 'white', 1, .8) }) +
    SP('M -15.6 -66 L -17 -23 L -5 -23 L -1.6 -66 Z', 'url(#sa-k-tile)', { sh: [3, 0], so: .3, w: 2.6 }) + `</g>` +
    `<g class="crew-leg crew-leg-r">` +
    mirror(S(shoe, 'red', { sh: [-2.6, 3], rim: 0, w: 2.8, in: spec(-34, -12, 7, 2, 6, .8) + fold('M -18 -15 Q -14 -9 -16 -3', 'red', 1.3, .7) })) +
    S('M 15 -25 L 14.6 -9 L 6.6 -9 L 7 -25 Z', 'white', { sh: [1.6, 0], w: 2.2, in: fold('M 14.8 -20 Q 11 -18.4 7 -20 M 14.8 -15 Q 11 -13.4 7 -15', 'white', 1, .8) }) +
    SP('M 15.6 -66 L 17 -23 L 5 -23 L 1.6 -66 Z', 'url(#sa-k-tile)', { sh: [3, 0], so: .3, w: 2.6 }) + `</g>` +
    // the presenting arm (behind the jacket at the shoulder)
    tube('M -23 -118 Q -36 -104 -44 -92 Q -50 -84 -58 -82', 'cheddar', 10) +
    // cheddar-orange jacket, pickle-slice buttons, a name tag
    S(jacket, 'cheddar', { sh: [7, 4], rim: 1.6, in: fold('M -18 -70 Q -14 -66 -10 -70', 'cheddar', 1.2, .7) + fold('M 20 -98 Q 22 -84 20 -70', 'cheddar', 1.3, .6) + glow(-14, -100, 8, 20, 0, .25) }) +
    S('M -9 -124 L 0 -98 L 9 -124 Z', 'white', { sh: [1.6, 1.6], w: 2.2 }) +
    L('M -12 -124 L -1 -96 M 12 -124 L 1 -96', 2.4) +
    pickle(0, -88) + pickle(0, -75) +
    `<g transform="rotate(-6 17 -99)">${S(rrD(6, -106, 23, 14, 2), 'white', { sh: [1.2, 1.4], w: 1.8 })}${RR(6, -106, 23, 4.4, 1.6, '#e8362f', 0)}` +
    T(17.5, -102.6, 'HELLO', 3.4, '#fff', 'letter-spacing=".4"') + T(17.5, -95.4, 'GRINALD', 5, K) + `</g>` +
    // a lettuce ruff and a bacon bow tie
    puff2(ruff, 'lettuce', 5, .34) + ruff.map(([x, y, r]) => fold(`M ${x} ${f1(y + r * .5)} L ${x} ${f1(y - r * .4)}`, 'lettuce', 1, .6)).join('') +
    S('M 0 -119 C -6 -126 -14 -127 -15 -121 C -15 -115 -6 -114 0 -119 Z', 'bacon', { sh: [1.2, 1.4], w: 2, in: L('M -13 -122.4 Q -9 -120 -5 -122 Q -2 -120.6 0 -121', 1.2, '#ffd7c6', 'opacity=".9"') }) +
    S('M 0 -119 C 6 -126 14 -127 15 -121 C 15 -115 6 -114 0 -119 Z', 'bacon', { sh: [1.2, 1.4], w: 2, in: L('M 13 -122.4 Q 9 -120 5 -122 Q 2 -120.6 0 -121', 1.2, '#ffd7c6', 'opacity=".9"') }) +
    SE(0, -119.4, 3.4, 3.6, 'bacon', { sh: [.8, .8], w: 1.8 }) +
    // the head, tilting a little too far, a little too slowly
    `<g class="sa-creep">${headG}</g>` +
    // "For you."
    box + SE(-61, -79, 11, 5.6, 'white', { sh: [1.6, 1.6], w: 2.4, in: L('M -66 -81 v 3 M -61.6 -81.6 v 3.4 M -57 -81 v 3', 1, MAT.white.d) }) +
    `<g transform="rotate(-20 -81 -88)">${S(rrD(-84.4, -95, 6.8, 11, 3.4), 'white', { sh: [1, 1], w: 2.2 })}</g>` +
    // the waving arm: elbow out, glove up by his face, fingers spread
    tube('M 23 -118 Q 40 -112 46 -118 Q 52 -126 56 -136', 'cheddar', 10) +
    `<g class="sa-jazz">` +
    S('M 50 -140 C 48 -150 52 -156 58 -156 C 66 -156 68 -148 66 -140 C 64 -134 52 -134 50 -140 Z', 'white', { sh: [1.6, 1.6], w: 2.4 }) +
    [[-20, 50.4, -152], [-4, 55.4, -157], [12, 61, -156], [30, 65.6, -150]].map(([a, x, y]) =>
      `<g transform="rotate(${a} ${x} ${y})">${S(rrD(f1(x - 2.6), f1(y - 11), 5.2, 13, 2.6), 'white', { sh: [1, 1], w: 2.2 })}</g>`).join('') +
    `<g transform="rotate(-62 50 -142)">${S(rrD(47.4, -152, 5.2, 11, 2.6), 'white', { sh: [1, 1], w: 2.2 })}</g>` +
    L('M 55 -148 v 6 M 58.6 -148 v 6 M 62 -147.4 v 5.6', 1, MAT.white.d) + `</g>` +
    SE(56, -134, 7.6, 4.4, 'white', { sh: [0, 1.4], w: 2.2 });
}

function otto() {
  const id = uid('scr');
  const scr = rrD(-37, -234, 74, 116, 2.5);
  const tape = (x, y, r) => `<rect x="${x - 6}" y="${y - 2.4}" width="12" height="4.8" fill="#f3ead2" opacity=".85" transform="rotate(${r} ${x} ${y})"/>`;
  const dots = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return O(f1(15 + 6.4 * Math.cos(a)), f1(-192 + 6.4 * Math.sin(a)), 1.7, '#7ff3ff', 0, `opacity="${f1(.15 + i * .11)}"`); }).join('');
  const receipt = 'M -33 -101 L -13 -101 C -12 -80 -14 -52 -13 -32 C -12 -18 -17 -9 -28 -7 L -70 -7 C -76 -7 -77 -13 -71 -14.6 L -40 -15 C -34 -17 -33 -24 -33 -36 C -33 -58 -34 -80 -33 -101 Z';
  const junk = ['#@!%', '%?&amp;*', 'ERR 7', '!!@#', '????', '$#%!'];
  return ground(50) +
    // the receipt he can't stop printing, all the way onto the floor
    S(receipt, 'white', { sh: [2, 0], w: 2.2, in: junk.map((t, i) => `<text x="-23" y="${-92 + i * 12}" font-size="5" text-anchor="middle" fill="#8d93a6" font-family="ui-monospace,Menlo,monospace">${t}</text>`).join('') +
      [-86, -74, -62, -50, -38].map(y => L(`M -30 ${y} H -16`, .8, '#b9bdcb', 'stroke-dasharray="2 1.4"')).join('') + L('M -64 -11 H -36', .8, '#b9bdcb', 'stroke-dasharray="2 1.4"') }) +
    // base, pedestal and the cable nobody tidied
    S(rrD(-38, -14, 76, 12, 6), 'black', { sh: [2, 2], rim: 1, w: 2.6, in: spec(-24, -11, 8, 1.2, 0, .45) }) +
    SE(-30, -1.6, 4, 2, 'black', { sh: [0, 0], w: 1.8 }) + SE(30, -1.6, 4, 2, 'black', { sh: [0, 0], w: 1.8 }) +
    L('M 10 -20 C 26 -16 34 -30 26 -40 C 20 -48 12 -46 11 -58', 4.4, K) + L('M 10 -20 C 26 -16 34 -30 26 -40 C 20 -48 12 -46 11 -58', 2, '#4e4b5c') +
    S(rrD(-11, -74, 22, 62, 3), 'steel', { sh: [4, 0], w: 2.6, in: spec(-6, -44, 1.6, 22, 0, .6) }) +
    // the housing
    S(rrD(-47, -246, 94, 178, 12), 'kiosk', { sh: [7, 5], rim: 1.8, in: spec(-42, -150, 1.8, 60, 0, .7) + RR(-20, -244, 40, 3, 1.5, '#4fe3ff', 0, 'opacity=".9"') + glow(0, -243, 24, 5, 0, .6) }) +
    // the screen, which is his face, which is glitching
    S(rrD(-41, -238, 82, 124, 6), 'screen', { sh: [2, 2], w: 2.8 }) +
    `<clipPath id="${id}"><path d="${scr}"/></clipPath><g clip-path="url(#${id})">` +
    `<path d="${scr}" fill="url(#sa-k-kiosk)"/>` +
    `<g class="sa-flicker">` +
    RR(-37, -234, 74, 13, 0, '#ff5a3c', 0) + T(2, -224.6, 'ORDER HERE', 8, '#fff', 'letter-spacing=".6"') +
    `<g class="sa-glitch">${RR(-37, -229, 74, 4, 0, '#ff5a3c', 0)}${T(7, -224.6, 'ORDER HERE', 8, '#3ff', 'opacity=".55" letter-spacing=".6"')}</g>` +
    // the face: one worried pixel eye, one loading wheel, a wobbly mouth
    `<g filter="url(#sa-f-glow)">` +
    L('M -25 -203 L -8 -209', 2.6, '#7ff3ff') + L('M 7 -209 L 24 -203', 2.6, '#7ff3ff') +
    RR(-22, -200, 14, 17, 3, '#e9fdff', 0) + RR(-17.4, -195, 6, 7, 1, '#140d33', 0) +
    `<g class="sa-spin">${dots}</g>` +
    L('M -16 -168 l 4 -3 l 4 3 l 4 -3 l 4 3 l 4 -3 l 4 3 l 4 -3', 2.4, '#7ff3ff') + `</g>` +
    `<g class="sa-glitch" style="animation-delay:-1.1s">${RR(-37, -201, 74, 3, 0, '#ff3fb4', 0, 'opacity=".55"')}${RR(-19, -186, 56, 2, 0, '#3ff', 0, 'opacity=".5"')}${RR(-37, -176, 30, 4, 0, '#7f5cff', 0, 'opacity=".6"')}</g>` +
    L('M 27 -221 V -118', 1.4, '#39ff88', 'opacity=".75"') +
    // the error box
    RR(-29, -158, 58, 32, 3, '#f6f7fa', 1.4) + RR(-29, -158, 58, 8, 3, '#e8362f', 0) + RR(-29, -153, 58, 3, 0, '#e8362f', 0) +
    T(0, -152, '⚠ ERROR', 6, '#fff', 'letter-spacing=".4"') + T(0, -141.4, 'PLEASE SEE CASHIER', 5.2, '#2b2a33') +
    RR(-10, -137.6, 20, 7.4, 2, '#cfd3de', 1) + T(0, -131.8, 'OK', 5, '#2b2a33') + `</g>` +
    // greasy fingerprints and glare
    glow(-20, -146, 9, 8, 0, 1, 'k-smudge') + glow(14, -212, 8, 7, 0, 1, 'k-smudge') +
    `<g fill="none" stroke="#fff" stroke-width=".5" opacity=".2">${[2, 4, 6].map(r => `<ellipse cx="-20" cy="-146" rx="${r}" ry="${r * 1.2}"/><ellipse cx="14" cy="-212" rx="${r}" ry="${r * 1.2}"/>`).join('')}</g>` +
    `<path d="M -37 -180 L 2 -234 L 14 -234 L -37 -164 Z" fill="#fff" opacity=".07"/>` + `</g>` +
    // OUT OF ORDER, taped across his ORDER HERE banner
    `<g transform="rotate(-12 -20 -232)">${S(rrD(-51, -242, 62, 18, 1.4), 'white', { sh: [1.2, 1.6], w: 1.8 })}${M(-20, -229.4, 'OUT OF ORDER', 7.6, '#c41d26')}${tape(-49, -241, -30)}${tape(9, -241, 30)}</g>` +
    `<g transform="rotate(9 34 -238)">${S(rrD(24, -248, 21, 20, 1), { b: '#ffe86b', s: '#e8c23a', l: '#fff7b8', d: '#9c7a10' }, { sh: [1.4, 1.4], w: 1.6 })}${M(34.6, -239.6, 'sorry!!', 5.6, '#2f3d6b')}${M(34.6, -232.4, ':(', 6, '#2f3d6b')}</g>` +
    // receipt slot and card reader with its blinking light
    S(rrD(-35, -106, 24, 6, 2), 'black', { sh: [0, 1], w: 1.8 }) +
    S(rrD(6, -110, 32, 34, 4), 'black', { sh: [2, 2], rim: 1, w: 2.4, in: RR(10, -106, 24, 9, 1.5, '#1d6b4a', 0) + T(22, -99.6, 'INSERT', 4.6, '#7dffb5', 'letter-spacing=".3"') +
      [0, 1, 2].map(r => [0, 1, 2].map(c => RR(11 + c * 8, -93 + r * 5.4, 6, 3.6, 1, '#55526a', 0)).join('')).join('') }) +
    `<g class="sa-blink">${O(34, -114, 2.2, '#ff3b3b', 1.2)}${glow(34, -114, 6, 6, 0, .8, 'k-pink')}</g>` +
    S(rrD(-38, -84, 34, 7, 2), 'kiosk', { sh: [0, 1.2], w: 1.6, in: T(-21, -78.8, 'TAP TO START', 4.4, '#8d93a6') });
}

function spicy() {
  const C = MAT.coat;
  // the left ear, with a bite out of it; the right one is the same shape flipped, and whole
  // big bat ears, set wide and angled out; the left one has a bite out of it
  const mx = d => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, a, b) => `${f1(-a)} ${b}`);
  const earL = 'M -35 -150 C -44 -156 -50 -163 -55 -170 Q -51 -174 -55.6 -178.4 Q -59 -177.4 -61 -180.6 C -67 -190 -74 -202 -81 -214 C -58 -212 -33 -198 -16 -182 Z';
  const earR = mx('M -35 -150 C -48 -158 -64 -184 -81 -214 C -58 -212 -33 -198 -16 -182 Z');
  const inL = 'M -33 -158 C -48 -168 -61 -188 -72 -207 C -53 -204 -35 -193 -23 -182 Z';
  const tuft = 'M -31 -164 l -7 -2 M -37 -172 l -6 -3 M -44 -181 l -5 -4';
  const ear = (d, inner, tufts) => S(d, C, { sh: [3, 2], rim: 1.2, w: 2.8, in: S(inner, 'pink', { sh: [-2, 2], w: 0 }) + L(tufts, 1.2, MAT.fawn.l, 'opacity=".8"') });
  const head = 'M 0 -187 C 30 -187 42 -169 41 -149 C 40 -131 31 -117 19 -110 Q 0 -104 -19 -110 C -31 -117 -40 -131 -41 -149 C -42 -169 -30 -187 0 -187 Z';
  const torso = 'M -18 -101 C -26 -85 -24 -59 -16 -43 Q 0 -37 16 -43 C 24 -59 26 -85 18 -101 Q 0 -107 -18 -101 Z';
  const vestL = 'M -19.4 -102 C -27.4 -85 -25.4 -60 -17.4 -43.4 L -8.6 -45.6 C -9.6 -62 -9 -84 -4.6 -100 Z';
  const vestR = 'M 19.4 -102 C 27.4 -85 25.4 -60 17.4 -43.4 L 8.6 -45.6 C 9.6 -62 9 -84 4.6 -100 Z';
  const studs = [[-6.4, -96], [-7.6, -88], [-8.2, -80], [-8.6, -72], [-9, -64], [-9.2, -56], [-9.2, -49]];
  const spikes = [-14, -8.4, -2.8, 2.8, 8.4, 14].map(x => { const y = f1(-101.6 + (x / 17) ** 2 * 5); return `<path d="M ${x - 2.4} ${y} L ${x} ${f1(y + 5.2)} L ${x + 2.4} ${y} Z" fill="${MAT.steel.l}" ${st(1.3)}/>`; }).join('');
  const veins = (x, y, s) => L(`M ${x + s * 10} ${y + 2} l ${-s * 3.4} -1 M ${x + s * 10} ${y + 5} l ${-s * 3} .8 M ${x + s * 9.6} ${y + 3.4} l ${-s * 2} -2.2`, .7, '#e0505a', 'opacity=".75"');
  return ground(44) +
    `<g class="sa-shiver">` +
    // skinny legs, tiny feet
    `<g class="crew-leg crew-leg-l">` + tube('M -9 -37 C -11 -27 -11 -16 -10.4 -7', 'fawn', 8, 2.6) +
    SE(-11.6, -4.6, 8.2, 4.8, 'fawn', { sh: [1.6, 1.6], w: 2.4, in: L('M -14 -6 v 3 M -10.4 -6.4 v 3', 1, MAT.fawn.d) }) + `</g>` +
    `<g class="crew-leg crew-leg-r">` + tube('M 9 -37 C 11 -27 11 -16 10.4 -7', 'fawn', 8, 2.6) +
    SE(11.6, -4.6, 8.2, 4.8, 'fawn', { sh: [1.6, 1.6], w: 2.4, in: L('M 14 -6 v 3 M 10.4 -6.4 v 3', 1, MAT.fawn.d) }) + `</g>` +
    `<g transform="translate(0 8)">` +
    // a skinny tail, straight up and stiff with rage
    tube('M 15 -52 C 28 -58 34 -72 31 -86 C 30 -92 26 -94 24 -90', C, 5.6, 2.4) +
    // body: dark coat, a tan chest
    S(torso, C, { sh: [5, 3], rim: 1.4, w: 2.8, in: `<path d="M -10 -100 C -14 -80 -12 -58 -8 -44 Q 0 -41 8 -44 C 12 -58 14 -80 10 -100 Z" fill="${MAT.fawn.b}"/>` +
      L('M -4 -92 l 2 3 M 3 -86 l -2 3 M -3 -78 l 2 3 M 4 -70 l -2 3', 1, MAT.fawn.s) }) +
    // a studded denim vest with a chili patch
    S(vestL, 'denim', { sh: [-2, 3], w: 2.6, in: L('M -21 -96 C -26 -82 -25 -62 -19 -47', 1, MAT.denim.l, 'stroke-dasharray="2 1.6" opacity=".8"') +
      `<g transform="rotate(-14 -16 -60)">${S('M -21 -58 C -18 -66 -12 -66 -10 -63 C -13 -62 -16 -59 -18 -54 C -19 -52 -21 -54 -21 -58 Z', 'red', { sh: [-1, 1], w: 1.4 })}${L('M -10.4 -63.4 q 1.6 -1.6 3.4 -1', 1.6, MAT.lettuce.s)}</g>` }) +
    S(vestR, 'denim', { sh: [2, 3], w: 2.6, in: L('M 21 -96 C 26 -82 25 -62 19 -47', 1, MAT.denim.l, 'stroke-dasharray="2 1.6" opacity=".8"') }) +
    studs.map(([x, y]) => O(x, y, 1.3, MAT.steel.l, .9) + O(-x, y, 1.3, MAT.steel.l, .9)).join('') +
    // arms crossed, tight
    tube('M 17 -95 C 23 -84 15 -76 -9 -75.6', C, 8, 2.6) + SE(-12.4, -75.6, 4.8, 4.2, 'fawn', { sh: [1, 1], w: 2.2 }) +
    tube('M -17 -95 C -23 -82 -12 -71.6 11 -72', C, 8.6, 2.6) + SE(13.4, -72.2, 5.2, 4.4, 'fawn', { sh: [1, 1], w: 2.2, in: L('M 14 -74.4 v 3 M 16.4 -73.8 v 3', .9, MAT.fawn.d) }) +
    // the head: ears, a big dark apple dome, tan muzzle and brows
    ao(0, -104, 22, 6, .6) +
    // a spiked collar
    S('M -18 -108 Q 0 -100 18 -108 L 18 -101.4 Q 0 -93.4 -18 -101.4 Z', 'black', { sh: [0, 2], w: 2.2, in: L('M -18 -104.6 Q 0 -96.6 18 -104.6', .8, '#5a5560') }) + spikes +
    SE(0, -92.4, 3.8, 3.8, 'gold', { sh: [1, 1], w: 1.6 }) +
    `<g transform="translate(0 -104) scale(1.1) translate(0 104)">` +
    ear(earL, inL, tuft) + `<g class="sa-ear">${ear(earR, mx(inL), mx(tuft))}</g>` +
    S(head, C, { sh: [6, 4], rim: 1.6, w: 3, in:
      `<path d="M -31 -128 C -25 -141 -11 -139 0 -135 C 11 -139 25 -141 31 -128 C 33 -116 19 -106 0 -105 C -19 -106 -33 -116 -31 -128 Z" fill="${MAT.fawn.b}"/>` +
      `<path d="M -31 -128 C -25 -141 -11 -139 0 -135 C 11 -139 25 -141 31 -128 C 32 -124 31 -120 29 -117 C 26 -127 12 -129 0 -126 C -12 -129 -26 -127 -29 -117 C -31 -120 -32 -124 -31 -128 Z" fill="${MAT.fawn.l}" opacity=".45"/>` +
      L('M -38 -131 l 4 2 M -39 -137 l 4 1.4 M 38 -131 l -4 2 M 39 -137 l -4 1.4', 1.2, C.l) +
      glow(-14, -176, 16, 7, -10, .35) + spec(-22, -176, 5, 1.8, -20, .35) +
      // angry tan brows (the black-and-tan pips), pulled down in the middle
      `<path d="M -28 -167 Q -18 -171 -6 -160 Q -9 -157 -14 -159 Q -22 -162 -28 -164 Z" fill="${MAT.fawn.b}"/>` +
      `<path d="M 28 -167 Q 18 -171 6 -160 Q 9 -157 14 -159 Q 22 -162 28 -164 Z" fill="${MAT.fawn.b}"/>` +
      L('M -3.4 -168 q 3.4 -2.4 6.8 0 M -2.4 -173 q 2.4 -1.8 4.8 0', 1.2, C.l, 'opacity=".9"') }) +
    // a scar, stitched
    L('M -27 -180 L -15.6 -164', 2.2, '#e8c7b0') + L('M -25.6 -175 l 3 -2 M -22.6 -171 l 3 -2 M -19.8 -167.2 l 3 -2', .9, '#9c6a58') +
    // bulging, bloodshot, furious
    eye2(-17, -146, 13, 13.8, { look: [1.4, 1.8], lid: .3, tilt: -3.6, iris: 'url(#sa-k-iris-brown)', ir: .52, pr: .52, skin: C, w: 2.6 }) + veins(-18, -146, -1) +
    `<g class="sa-twitch">${eye2(17, -146, 13, 13.8, { look: [-1.4, 1.8], lid: .27, tilt: 3.6, iris: 'url(#sa-k-iris-brown)', ir: .52, pr: .52, skin: C, w: 2.6 })}${veins(18, -146, 1)}</g>` +
    // nose, snarl, underbite and two snaggle fangs
    SE(0, -129.4, 6.6, 4.6, 'black', { sh: [1.4, 1.4], w: 2, in: spec(-2.2, -131, 2, .9, -10, .8) + L('M -1.6 -127.4 q 1.6 1 3.2 0', .8, '#000') }) +
    L('M 0 -124.8 V -121', 1.6) +
    S('M -13 -118.6 Q -6 -122.4 0 -121 Q 7 -123.4 13.6 -119.6 Q 15.4 -113.4 10.4 -110.6 Q 0 -108.4 -10.4 -110.6 Q -15 -113 -13 -118.6 Z', { b: '#5a1420', s: '#3a0a12', l: '#7e2430', d: '#1a0306' }, { sh: [0, -2], w: 2.4, in:
      [-8, -4, 0, 4, 8].map(x => S(rrD(x - 1.8, f1(-114.6 + Math.abs(x) * .1), 3.6, 5, 1.2), 'white', { sh: [0, 1], w: .9 })).join('') +
      `<path d="M 6 -121 Q 10 -123 13.6 -119.6 L 12 -117.4 Q 9.4 -119 6.4 -118.4 Z" fill="#f2efe6"/>` }) +
    `<path d="M -10.6 -112 L -9.4 -121.4 L -7 -112.4 Z" fill="#fffdf6" ${st(1.4)}/>` +
    `<path d="M 7.4 -112.4 L 10.2 -123.6 L 12 -113 Z" fill="#fffdf6" ${st(1.4)}/>` +
    L('M -17 -119 q 2 -1.4 3.6 .4', 1.6) + L('M 13 -121.6 q 2.4 -1.8 4.4 .4', 1.6) +
    [[-8, -124], [-11, -125.4], [-6, -125.8], [8, -124.6], [11, -125.8]].map(([x, y]) => O(x, y, .7, C.s, 0)).join('') +
    // the toothpick
    `<g class="sa-pick">${L('M 14 -116.4 L 33 -124.6', 3.4)}${L('M 14 -116.4 L 33 -124.6', 1.6, '#ecd29e')}</g>` +
    `</g></g></g>`;
}
const burgerCouch = () => {
  const seeds = [[-70, -98, 20], [-44, -106, -10], [-16, -102, 30], [12, -107, -20], [38, -102, 15], [64, -99, -30], [-58, -82, 0], [80, -82, 40], [-84, -76, -30], [24, -86, 10], [-28, -88, -15], [50, -86, 25]]
    .map(([x, y, r]) => E(x, y, 3.4, 1.7, '#fff8e6', .9, `transform="rotate(${r} ${x} ${y})"`)).join('');
  let lettuce = 'M -104 -38 ';
  for (let i = 0; i < 16; i++) lettuce += 'q 6.5 9 13 0 ';
  let cheese = 'M -108 -58 H 108 V -51 ';
  [[96, -38], [70, -44], [40, -34], [8, -46], [-24, -36], [-58, -45], [-90, -37]].forEach(([x, y]) => {
    cheese += `L ${x + 8} -51 Q ${x + 6} ${y} ${x} ${y} Q ${x - 6} ${y} ${x - 8} -51 `;
  });
  cheese += 'L -108 -51 Z';
  const leg = x => RR(x - 5, -24, 10, 24, 2, G('fry'), 2.2) + L(`M ${x - 5} -12 l 2 -2 l 2 2 l 2 -2 l 2 2 l 2 -2`, 1.1, '#d0962a');
  const pickle = x => O(x, -60, 19, G('lettuce'), 2.4) + O(x, -60, 13, '#b5e07a', 0) +
    [0, 60, 120, 180, 240, 300].map(a => { const r = a * Math.PI / 180; return E(f1(x + 7.5 * Math.cos(r)), f1(-60 + 7.5 * Math.sin(r)), 2, 1.2, '#f2f7d2', .6); }).join('');
  return {
    legs: [-86, -30, 30, 86].map(leg),
    back: P('M -102 -56 Q -102 -120 -50 -120 H 50 Q 102 -120 102 -56 Z', G('bun'), 3) + seeds +
      shine(-50, -108, 30, 5, -4, .45) + shade('M 64 -118 Q 102 -114 102 -56 H 82 Q 86 -106 64 -118 Z', .12),
    front: RR(-106, -36, 212, 18, 9, G('bun'), 2.6) + P(`${lettuce}V -30 H -104 Z`, G('lettuce'), 1.8) +
      RR(-110, -64, 220, 30, 14, G('patty'), 2.8) + L('M -80 -52 l 14 -6 M -40 -52 l 14 -6 M 0 -52 l 14 -6 M 40 -52 l 14 -6', 2, '#3a1c0d') +
      P(cheese, G('cheese'), 2.2) + pickle(-98) + pickle(98) + shine(-70, -60, 22, 2.6, 0, .25),
  };
};

// 🏪 The drive-thru, which pushes up out of the parking lot beside the couch (in place of Sasquatch's mountain)
// so Grinald can come out of the door to say hello. 200 units wide and 160 tall, standing on (0, 0).
function booth() {
  const scallops = Array.from({ length: 9 }, () => 'q -9.78 11 -19.56 0').join(' ');
  const neon = (x, y, text, size, color) => `<text x="${x}" y="${y}" font-size="${size}" fill="#fff" stroke="${color}" stroke-width="2.4" paint-order="stroke" ` +
    `text-anchor="middle" font-family="system-ui,-apple-system,'Segoe UI',Roboto,sans-serif" font-weight="900" letter-spacing="1" filter="url(#sa-f-glow)">${text}</text>`;
  return `<ellipse cx="0" cy="2" rx="94" ry="8" fill="#000" opacity=".28"/>` +
    // the wall and its checkered skirt
    `<rect x="-80" y="-104" width="160" height="104" fill="url(#sa-booth-wall)" ${st(3)}/>` +
    `<rect x="-80" y="-20" width="160" height="20" fill="url(#sa-k-check)" ${st(2.6)}/>` +
    // a glowing window with an OPEN sign that can't quite stay lit
    `<rect x="-72" y="-84" width="42" height="50" rx="3" fill="url(#sa-booth-window)" ${st(2.6)}/>` +
    `<path d="M -51 -84 V -34" stroke="${K}" stroke-width="2.4"/>` +
    neon(-51, -55, 'OPE<tspan class="sa-flick">N</tspan>', 12, '#3fd0ff') +
    // the pick-up window, with a bell on the ledge
    `<rect x="30" y="-84" width="42" height="46" rx="3" fill="#9fd4ff" ${st(2.6)}/>` +
    `<path d="M 36 -42 L 56 -80 M 46 -42 L 64 -74" stroke="#fff" stroke-width="4" opacity=".45"/>` +
    `<rect x="26" y="-40" width="50" height="6" rx="2" fill="${G('steel')}" ${st(2)}/>` +
    `<path d="M 62 -40 Q 62 -47 67 -47 Q 72 -47 72 -40 Z" fill="${G('gold')}" ${st(1.6)}/>` +
    // the door, which swings open (inside: a warm, empty dining room)
    `<rect x="-20" y="-80" width="40" height="80" fill="#3b2412" ${st(2.6)}/>` +
    `<ellipse cx="0" cy="-6" rx="18" ry="8" fill="#ffb35c" opacity=".55"/>` +
    `<g class="snack-booth-door"><rect x="-20" y="-80" width="40" height="80" fill="#cfeaff" ${st(2.6)}/>` +
    `<rect x="-15" y="-74" width="30" height="66" fill="#9fd4ff"/><path d="M -12 -14 L 10 -70" stroke="#fff" stroke-width="4" opacity=".5"/>` +
    `<rect x="-16" y="-44" width="32" height="5" rx="2.5" fill="${G('steel')}" ${st(1.6)}/></g>` +
    // a striped awning
    `<path d="M -88 -112 H 88 V -98 ${scallops} Z" fill="url(#sa-p-awning)" ${st(2.6)}/>` +
    `<path d="M -88 -112 H 88 V -106 H -88 Z" fill="#000" opacity=".12"/>` +
    // and on the roof, the sign
    `<rect x="-62" y="-120" width="7" height="9" fill="${K}"/><rect x="55" y="-120" width="7" height="9" fill="${K}"/>` +
    `<rect x="-88" y="-156" width="176" height="38" rx="8" fill="#241a3a" ${st(3)}/>` +
    neon(0, -130, 'SNACK ATTAC<tspan class="sa-flick">K</tspan>', 21, '#ff4f8b');
}

// Every gradient, pattern and filter the drawings above use: one copy, in the crew's own <svg>
const snackDefs = () => defsHTML() + hqDefs() +
  `<linearGradient id="sa-booth-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7e6c8"/><stop offset="1" stop-color="#dcbd92"/></linearGradient>` +
  `<linearGradient id="sa-booth-window" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#ffb35c"/></linearGradient>`;

export { snackDefs, trendy, king, boxo, grinald, otto, spicy, burgerCouch, booth };
