// 🎨 The meme pictures we drew for 3 Ring Circus, as SVG (800 × 600). Their names are in db/memeArt.js on the server:
// each id here needs a name there. The caption goes across the bottom, so the joke is in the top two thirds.

const INK = '#26222e';
const LINE = `stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"`;

const rect = (x, y, w, h, fill, r = 0, extra = LINE) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const oval = (x, y, rx, ry, fill, extra = LINE) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const shape = (d, fill, extra = LINE) => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, width = 7, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const words = (x, y, size, text, fill = INK) => `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-weight="900" font-size="${size}" text-anchor="middle" fill="${fill}">${text}</text>`;
const flat = '';   // no outline

// Two eyes: `look` moves the pupils, `lid` droops the top lids (0 to 1), `brow` is 'mad' or 'sad'
const eyes = (x, y, gap, r, { look = [0, 0], lid = 0, brow = null, white = '#fff', pupil = 0.45 } = {}) => [-1, 1].map((side) => {
    const cx = x + side * gap;
    let art = oval(cx, y, r, r, white, `stroke="${INK}" stroke-width="5"`) + oval(cx + look[0] * r * 0.45, y + look[1] * r * 0.45, r * pupil, r * pupil, INK, flat);
    if (lid) art += `<path d="M${cx - r - 2} ${y} A${r + 2} ${r + 2} 0 0 1 ${cx + r + 2} ${y} L${cx + r + 2} ${y - r + 2 * r * lid} L${cx - r - 2} ${y - r + 2 * r * lid} Z" fill="${INK}" opacity="0.85"/>`;
    if (brow) {
        const inner = brow === 'mad' ? 6 : -14;
        const outer = brow === 'mad' ? -14 : 6;
        art += line(`M${cx - side * r} ${y - r - 8 + inner} L${cx + side * r} ${y - r - 8 + outer}`, 9);
    }
    return art;
}).join('');

const smile = (x, y, w, h = w * 0.5) => line(`M${x - w} ${y} Q${x} ${y + h * 2} ${x + w} ${y}`);
const grin = (x, y, w, h = w * 0.8) => shape(`M${x - w} ${y} H${x + w} Q${x + w * 0.9} ${y + h} ${x} ${y + h} Q${x - w * 0.9} ${y + h} ${x - w} ${y} Z`, '#7d2233') + `<path d="M${x - w * 0.9} ${y + 3} H${x + w * 0.9} L${x + w * 0.8} ${y + h * 0.3} H${x - w * 0.8} Z" fill="#fff"/>`;
const frown = (x, y, w, h = w * 0.5) => line(`M${x - w} ${y + h} Q${x} ${y - h} ${x + w} ${y + h}`);
const gasp = (x, y, rx, ry) => oval(x, y, rx, ry, '#7d2233');
const wavy = (x, y, w) => line(`M${x - w} ${y} q${w / 4} -16 ${w / 2} 0 t${w / 2} 0 t${w / 2} 0 t${w / 2} 0`);
const tear = (x, y, s = 1) => `<path d="M${x} ${y} q${14 * s} ${22 * s} 0 ${32 * s} q${-14 * s} ${-10 * s} 0 ${-32 * s} Z" fill="#6cc4f5" stroke="${INK}" stroke-width="4"/>`;
const sweat = (x, y) => tear(x, y, 0.9);
const room = (wall, floor, y = 430) => rect(0, 0, 800, 600, wall, 0, flat) + rect(0, y, 800, 600 - y, floor, 0, flat) + line(`M0 ${y} H800`, 6);
const sky = (top, ground, y = 420) => rect(0, 0, 800, 600, top, 0, flat) + rect(0, y, 800, 600 - y, ground, 0, flat) + line(`M0 ${y} H800`, 6);
const cloud = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" stroke="${INK}" stroke-width="6">${'<path d="M-70 20 a34 34 0 0 1 14 -62 a48 48 0 0 1 88 -10 a38 38 0 0 1 36 72 Z"/>'}</g>`;
const sun = (x, y, r, face = '') => [...Array(12)].map((_, i) => { const a = (i * Math.PI) / 6; return line(`M${x + Math.cos(a) * (r + 18)} ${y + Math.sin(a) * (r + 18)} L${x + Math.cos(a) * (r + 48)} ${y + Math.sin(a) * (r + 48)}`, 11, '#f4a11f'); }).join('') + oval(x, y, r, r, '#ffd34d') + face;
const steam = (x, y) => line(`M${x} ${y} q-16 -22 0 -44 t0 -44`, 7, '#8b8694');
const stars = (list) => list.map(([x, y, r]) => oval(x, y, r, r, '#fff', flat)).join('');

// A cat's head
const cat = (x, y, r, fur, face) => shape(`M${x - r} ${y - r * 0.2} L${x - r * 0.95} ${y - r * 1.25} L${x - r * 0.35} ${y - r * 0.85} Z`, fur) + shape(`M${x + r} ${y - r * 0.2} L${x + r * 0.95} ${y - r * 1.25} L${x + r * 0.35} ${y - r * 0.85} Z`, fur)
    + oval(x, y, r, r * 0.9, fur) + face + shape(`M${x - 12} ${y + r * 0.18} h24 l-12 14 Z`, '#f08aa0')
    + [-1, 1].map((s) => line(`M${x + s * r * 0.5} ${y + r * 0.3} l${s * r * 0.7} ${-r * 0.1} M${x + s * r * 0.5} ${y + r * 0.42} l${s * r * 0.7} ${r * 0.08}`, 4)).join('');

const SCENES = {
    'cat-laptop': () => room('#cfe6f5', '#c99a6b', 400)
        + rect(60, 380, 680, 60, '#9a6a3f', 10)
        + shape('M220 130 H580 L600 340 H200 Z', '#3d4658') + shape('M240 150 H560 L577 320 H223 Z', '#8fd0ff') + words(400, 215, 40, 'asdfghjkl;;;;;', '#1d3f63') + words(400, 265, 40, 'kkkkkkkkkkkkk', '#1d3f63')
        + shape('M190 340 H610 L660 392 H140 Z', '#5a6579')
        + oval(400, 330, 190, 66, '#f2a14b') + line('M585 320 q70 -10 66 -80 q-2 -30 -30 -24', 24, '#f2a14b')
        + oval(300, 372, 40, 22, '#f2a14b') + oval(500, 372, 40, 22, '#f2a14b')
        + cat(290, 260, 82, '#f2a14b', eyes(290, 248, 34, 18, { lid: 0.5, look: [0.4, 0.4] }) + smile(290, 292, 26, 12))
        + line('M250 196 l10 22 M290 188 v24 M330 196 l-10 22', 8, '#b86a1c'),

    'dog-meeting': () => room('#e8e2d5', '#8a7a66', 430)
        + rect(60, 60, 200, 130, '#fff', 8) + line('M90 160 L130 120 L160 140 L230 85', 8, '#d9442f') + rect(560, 60, 170, 130, '#a7d8f0', 8) + line('M645 60 V190 M560 125 H730', 6)
        + rect(90, 420, 620, 60, '#6b4a30', 10)
        + shape('M270 430 Q270 300 400 300 Q530 300 530 430 Z', '#2f4a7a') + shape('M360 305 L400 420 L440 305 Z', '#fff') + shape('M388 320 h24 l10 80 l-22 22 l-22 -22 Z', '#c9303f')
        + oval(400, 215, 115, 105, '#d9a866') + shape('M295 150 Q230 160 248 270 Q290 270 310 190 Z', '#8f5f2c') + shape('M505 150 Q570 160 552 270 Q510 270 490 190 Z', '#8f5f2c')
        + eyes(400, 190, 44, 24, { look: [0, 0.3] }) + oval(400, 262, 60, 44, '#f3dcb6') + oval(400, 238, 24, 16, INK, flat) + line('M400 254 V278 M400 278 q-20 14 -34 2 M400 278 q20 14 34 2', 6)
        + rect(560, 360, 130, 70, '#3d4658', 6) + rect(120, 370, 60, 60, '#fff', 8) + line('M180 385 q30 10 0 34', 7) + steam(150, 360),

    'goose-chase': () => sky('#bfe4ff', '#8ecb6a', 400) + cloud(150, 110, 0.9) + cloud(640, 90, 0.7)
        + oval(560, 200, 46, 50, '#f0c49a') + shape('M510 185 Q560 110 612 185 Z', '#2f5ea8') + line('M600 186 h34', 12, '#2f5ea8') + eyes(566, 196, 16, 11, { look: [-1, 0] }) + gasp(572, 228, 14, 18)
        + shape('M520 250 Q560 240 602 250 L612 350 H512 Z', '#3f74c9') + line('M520 270 L450 230 M600 270 L660 210', 22, '#3f74c9') + line('M545 350 L490 420 M580 350 L650 400', 24, '#26324a') + rect(590, 265, 80, 70, '#c98f4b', 8)
        + `<g fill="#fff" stroke="${INK}" stroke-width="5"><rect x="640" y="120" width="60" height="40" transform="rotate(15 670 140)"/><rect x="700" y="200" width="56" height="38" transform="rotate(-20 728 219)"/><rect x="420" y="130" width="56" height="38" transform="rotate(-14 448 149)"/></g>`
        + oval(210, 310, 110, 74, '#fff') + shape('M130 300 Q200 220 300 270 Q240 340 150 340 Z', '#e8e8ee') + line('M290 280 Q330 230 318 170', 46, INK) + line('M290 280 Q330 230 318 170', 33, '#fff')
        + oval(326, 150, 42, 36, '#fff') + shape('M358 136 L430 130 L360 156 Z', '#f28c28') + shape('M358 156 L420 182 L352 172 Z', '#f28c28') + oval(334, 140, 8, 8, INK, flat) + line('M316 122 L350 132', 8)
        + line('M180 380 L150 430 h30 M240 380 L262 430 h30', 10, '#f28c28') + line('M60 260 h60 M40 310 h70 M66 356 h50', 8, '#fff'),

    'trash-king': () => sky('#28305a', '#4a4a58', 440) + stars([[90, 70, 4], [180, 130, 3], [300, 50, 4], [640, 80, 4], [720, 160, 3], [540, 50, 3], [60, 210, 3]]) + oval(690, 110, 50, 50, '#fdf3c4', flat)
        + shape('M240 330 H560 L530 560 H270 Z', '#8b97a5') + line('M310 350 L322 545 M400 350 V545 M490 350 L478 545', 7) + oval(400, 330, 172, 36, '#5f6a78')
        + shape('M270 320 Q280 270 330 300 Q350 250 400 300 Z', '#7bb04e') + shape('M470 320 Q490 260 540 310 Z', '#e0c068')
        + oval(400, 270, 92, 74, '#8d8f98') + shape('M316 190 L322 120 L370 160 Z', '#6b6d76') + shape('M484 190 L478 120 L430 160 Z', '#6b6d76')
        + oval(400, 200, 92, 78, '#9ea0a9') + shape('M318 190 Q350 160 400 196 Q450 160 482 190 Q470 236 400 224 Q330 236 318 190 Z', '#3a3b44') + eyes(400, 196, 38, 17, { look: [0, -0.2] }) + oval(400, 232, 15, 11, INK, flat) + smile(400, 246, 26, 12)
        + shape('M330 130 L318 60 L362 92 L400 46 L438 92 L482 60 L470 130 Z', '#ffd34d') + oval(400, 108, 10, 10, '#d9442f', flat)
        + line('M480 290 L560 220', 24, '#8d8f98') + shape('M545 225 Q560 150 600 140 Q610 200 575 232 Z', '#f3dcb6'),

    'sloth-race': () => sky('#bfe4ff', '#d97848', 400) + cloud(130, 90, 0.8) + line('M0 470 H800 M0 540 H800', 8, '#fff')
        + line('M150 60 V420 M650 60 V420', 14) + rect(150, 60, 500, 84, '#fff', 4) + words(400, 124, 64, 'FINISH') + shape('M150 144 h62 v30 h-62 Z M274 144 h62 v30 h-62 Z M398 144 h62 v30 h-62 Z M522 144 h62 v30 h-62 Z', INK, flat)
        + oval(400, 372, 120, 92, '#9b7a55') + line('M300 350 L220 250 M500 350 L580 250', 34, '#9b7a55') + line('M220 250 l-16 -20 M220 250 l4 -26 M580 250 l16 -20 M580 250 l-4 -26', 8)
        + oval(400, 260, 92, 78, '#9b7a55') + oval(400, 268, 70, 56, '#ead7b4') + shape('M338 262 Q350 232 384 254 Q378 284 346 288 Z', '#5d4630', flat) + shape('M462 262 Q450 232 416 254 Q422 284 454 288 Z', '#5d4630', flat) + eyes(400, 260, 34, 13, { lid: 0.45 }) + oval(400, 286, 15, 10, INK, flat) + smile(400, 298, 34, 13)
        + oval(400, 400, 44, 44, '#ffd34d') + words(400, 418, 52, '1') + line('M372 366 L344 320 M428 366 L456 320', 10, '#d9442f')
        + oval(680, 440, 34, 24, '#b9763d') + line('M712 432 q24 -16 14 -40', 10, '#b9763d'),

    'penguin-beach': () => rect(0, 0, 800, 600, '#8fdcff', 0, flat) + rect(0, 300, 800, 90, '#2fa7d6', 0, flat) + rect(0, 380, 800, 220, '#f4dda0', 0, flat) + sun(680, 100, 56)
        + line('M190 420 L210 160', 14, '#8f5f2c') + shape('M60 180 Q210 60 360 180 Q320 160 285 180 Q250 160 210 180 Q170 160 135 180 Q100 160 60 180 Z', '#e0455a') + shape('M135 180 Q210 60 285 180 Q250 160 210 180 Q170 160 135 180 Z', '#fff')
        + shape('M300 480 L360 330 L400 330 L390 480 Z', '#3f74c9') + shape('M300 480 H640 L660 440 H390 Z', '#5f94e9')
        + oval(470, 360, 96, 110, '#2a2f3d') + oval(470, 376, 66, 84, '#fff') + oval(470, 240, 78, 70, '#2a2f3d') + oval(470, 262, 54, 42, '#fff')
        + rect(402, 214, 62, 36, '#141018', 14) + rect(478, 214, 62, 36, '#141018', 14) + line('M464 224 h14', 8) + shape('M448 262 h44 l-22 22 Z', '#f28c28')
        + line('M560 340 L630 300', 26, '#2a2f3d') + shape('M610 220 h60 l-12 80 h-36 Z', '#ffb84d') + line('M640 220 L662 170', 6, '#d9442f') + oval(672, 226, 20, 20, '#d9442f')
        + shape('M410 460 q30 -20 60 4 Z', '#f28c28') + shape('M490 460 q30 -20 60 4 Z', '#f28c28'),

    'ghost-mouse': () => room('#5b4a7a', '#3a2d4f', 440) + rect(80, 70, 130, 170, '#2a2140', 60) + line('M145 70 V240 M80 160 H210', 6) + oval(120, 120, 18, 18, '#fdf3c4', flat)
        + rect(470, 300, 90, 140, '#8f5f2c', 6) + rect(460, 280, 180, 34, '#a8743b', 8) + rect(590, 300, 34, 140, '#8f5f2c', 6)
        + shape('M470 290 Q450 60 560 56 Q670 60 650 290 L620 262 L590 292 L560 262 L530 292 L500 262 Z', '#fff') + eyes(556, 140, 32, 24, { look: [-0.9, 0.8] }) + gasp(548, 206, 24, 30) + line('M478 190 q-40 -20 -50 -66 M640 190 q40 -20 44 -70', 26, '#fff')
        + oval(230, 420, 64, 44, '#b5b1bf') + oval(180, 392, 34, 30, '#b5b1bf') + oval(196, 360, 22, 22, '#e9a3b4') + oval(160, 366, 20, 20, '#e9a3b4') + oval(172, 388, 6, 6, INK, flat) + oval(150, 400, 8, 7, '#e9a3b4') + smile(172, 406, 12, 6) + line('M290 430 q60 10 70 -40', 9, '#e9a3b4')
        + words(250, 320, 64, 'hi', '#fff'),

    'dino-bed': () => room('#d8e9c9', '#b98d63', 430) + rect(40, 60, 150, 110, '#fff', 6) + sun(115, 115, 24)
        + rect(60, 300, 40, 220, '#8f5f2c', 8) + rect(360, 360, 34, 160, '#8f5f2c', 8) + rect(80, 400, 300, 80, '#fff', 12) + shape('M130 390 Q250 340 400 420 L420 500 Q260 440 130 480 Z', '#e0455a') + oval(130, 392, 60, 30, '#f4f4fb')
        + shape('M470 560 Q430 380 540 320 Q660 320 700 430 Q760 470 790 560 Z', '#6fae4f') + shape('M520 560 Q500 420 560 390 Q610 420 600 560 Z', '#cfe6a8', flat)
        + shape('M500 270 Q500 330 530 370 L640 370 Q620 300 600 240 Z', '#6fae4f') + oval(510, 210, 120, 84, '#6fae4f') + shape('M392 226 H520 Q530 268 470 278 Q400 282 392 226 Z', '#4f8a36') + line('M400 240 l14 18 l14 -18 l14 18 l14 -18 l14 18 l14 -18', 6, '#fff')
        + eyes(520, 178, 30, 20, { look: [-0.6, 0.7], brow: 'sad' }) + sweat(610, 130) + oval(412, 196, 6, 6, INK, flat)
        + line('M520 360 L470 372 l-14 -12 M470 372 l-16 8', 18, '#5f9a42') + line('M540 400 L492 420 l-14 -10 M492 420 l-14 10', 18, '#5f9a42')
        + shape('M600 140 l20 -34 l16 40 l28 -22 l4 44 l32 -8 l-10 44 Z', '#e8b23d'),

    'robot-milk': () => room('#f1e6d2', '#d9b98c', 430) + line('M0 150 H800 M0 290 H800', 4, '#dccfb6')
        + oval(520, 500, 220, 50, '#fff') + shape('M610 470 L700 430 L716 470 L630 510 Z', '#bfe4ff')
        + rect(250, 300, 180, 160, '#9fb0c2', 18) + oval(340, 380, 34, 34, '#e0455a') + rect(264, 440, 46, 70, '#75869a', 8) + rect(370, 440, 46, 70, '#75869a', 8)
        + line('M250 340 L180 430 M430 340 L500 440', 26, '#75869a') + rect(230, 130, 220, 160, '#b9c8d8', 26) + line('M340 130 V84', 9) + oval(340, 74, 16, 16, '#ffd34d') + rect(252, 160, 176, 100, '#22364d', 16)
        + oval(300, 196, 20, 20, '#8fe3ff', flat) + oval(380, 196, 20, 20, '#8fe3ff', flat) + frown(340, 226, 30, 18).replace(INK, '#8fe3ff') + line('M272 166 L320 178 M408 166 L360 178', 8, '#8fe3ff')
        + tear(290, 222, 1.2) + tear(392, 224, 1.2) + tear(286, 270, 0.9) + tear(402, 276, 0.9),

    'pizza-run': () => sky('#ffe1b8', '#8d8794', 430) + rect(40, 130, 200, 300, '#c9564a', 0) + rect(70, 170, 60, 70, '#fdf3c4') + rect(150, 170, 60, 70, '#fdf3c4') + rect(80, 300, 90, 130, '#6b4a30') + rect(40, 250, 200, 40, '#fff') + words(140, 282, 34, 'PIZZA', '#c9303f')
        + line('M300 260 h70 M280 320 h80 M310 380 h60', 9, '#fff')
        + shape('M420 150 Q540 90 660 150 L548 410 Z', '#ffcf5c') + shape('M406 154 Q540 70 674 154 Q670 190 640 176 Q540 120 440 176 Q410 188 406 154 Z', '#c98b3f') + oval(480, 220, 26, 24, '#c9303f') + oval(596, 224, 26, 24, '#c9303f') + oval(552, 330, 20, 18, '#c9303f')
        + eyes(540, 230, 26, 20, { look: [-0.9, 0] }) + gasp(546, 282, 20, 22) + line('M470 270 L410 230 M620 270 L680 240', 14, '#c98b3f') + line('M530 390 L470 460 h-34 M566 390 L630 440 l26 -18', 14, '#c98b3f') + sweat(660, 100),

    'burnt-toast': () => room('#fff0c9', '#d98f5c', 430) + rect(0, 300, 800, 10, '#e6cf98', 0, flat)
        + rect(60, 380, 680, 70, '#a8743b', 12) + oval(520, 366, 150, 30, '#fff') + shape('M440 350 V250 Q430 200 480 206 Q520 190 560 206 Q610 200 600 250 V350 Z', '#2c2420') + line('M470 260 l30 20 M540 250 l24 34 M490 320 l40 -14', 7, '#4d423c') + steam(470, 180) + steam(530, 170) + steam(580, 182)
        + shape('M120 400 Q130 290 240 290 Q350 290 360 400 Z', '#fff') + oval(240, 220, 80, 84, '#e0a878') + oval(190, 96, 44, 40, '#fff') + oval(290, 96, 44, 40, '#fff') + oval(240, 78, 50, 46, '#fff') + rect(172, 112, 136, 46, '#fff', 4)
        + eyes(240, 200, 30, 17, { look: [0.5, 0.1] }) + grin(240, 236, 44, 40) + line('M176 226 q-10 14 4 22 M304 226 q10 14 -4 22', 5, '#c97f55') + line('M340 340 L420 320', 30, '#fff') + line('M400 320 l34 -8', 24, '#e0a878') + line('M190 224 q20 12 46 2 q26 10 50 -2', 10, '#5d3a22'),

    'snowman-sun': () => sky('#8fdcff', '#7fc95f', 420) + sun(640, 130, 84, eyes(640, 118, 28, 15, { look: [-0.8, 0.4] }) + grin(640, 146, 32, 26))
        + oval(290, 470, 230, 44, '#bfe8ff') + oval(280, 400, 120, 92, '#fff') + shape('M180 440 q20 50 40 10 q20 60 50 8 q30 60 60 -4 q30 40 46 -20 Z', '#fff') + oval(274, 230, 92, 86, '#fff')
        + eyes(274, 206, 32, 18, { look: [0.9, -0.5], brow: 'sad' }) + shape('M262 236 L350 250 L262 258 Z', '#f28c28') + wavy(270, 284, 36) + sweat(180, 170) + sweat(366, 190) + sweat(156, 250)
        + rect(196, 110, 150, 24, '#2a2f3d', 6) + `<g transform="rotate(-10 270 80)">${rect(222, 46, 100, 70, '#2a2f3d', 6)}</g>` + line('M170 380 L90 300 M384 370 L470 440', 14, '#8f5f2c') + oval(280, 360, 10, 10, INK, flat) + oval(284, 400, 10, 10, INK, flat),

    'cow-moon': () => rect(0, 0, 800, 600, '#1b1c3d', 0, flat) + stars([[60, 60, 4], [140, 200, 3], [260, 70, 5], [420, 40, 3], [600, 160, 4], [740, 60, 4], [700, 260, 3], [500, 110, 3]]) + oval(660, 110, 66, 66, '#4fa3d9') + shape('M620 80 q30 -30 60 0 q-10 40 -50 30 Z', '#6fbf5a', flat)
        + shape('M0 440 Q400 340 800 440 V600 H0 Z', '#c9c6d4') + oval(140, 470, 60, 20, '#a8a5b5', flat) + oval(620, 500, 80, 24, '#a8a5b5', flat)
        + line('M570 400 V180', 9) + shape('M570 180 H690 V250 H570 Z', '#fff') + words(630, 230, 44, 'MOO', '#d9442f')
        + oval(330, 350, 140, 84, '#fff') + shape('M260 300 q50 -30 70 10 q-10 50 -60 36 Z', INK, flat) + shape('M390 370 q40 -30 60 10 q-20 30 -50 16 Z', INK, flat) + line('M250 420 V470 M300 430 V480 M370 430 V480 M420 420 V470', 26, '#fff') + line('M250 470 V476 M300 480 V484 M370 480 V484 M420 470 V476', 28, INK)
        + oval(220, 240, 120, 112, 'rgba(190, 230, 255, 0.35)') + oval(220, 240, 70, 64, '#fff') + shape('M172 196 q-30 -10 -40 14 q20 24 44 8 Z', '#fff') + shape('M268 196 q30 -10 40 14 q-20 24 -44 8 Z', '#fff') + eyes(220, 226, 28, 16, { lid: 0.3 }) + oval(220, 280, 56, 34, '#f5b5c0') + oval(200, 278, 6, 8, INK, flat) + oval(240, 278, 6, 8, INK, flat) + smile(220, 296, 18, 6),

    'bear-tent': () => sky('#23305c', '#35593a', 420) + stars([[80, 60, 4], [200, 110, 3], [520, 60, 4], [700, 110, 3], [620, 40, 3]])
        + line('M690 420 V150', 30, '#6b4a30') + shape('M690 40 L790 200 H590 Z', '#2f7a4a') + eyes(680, 150, 26, 18, { look: [-0.8, 0.5] }) + gasp(684, 192, 14, 14)
        + shape('M80 440 L320 120 L560 440 Z', '#f0963c') + shape('M180 440 L320 200 L460 440 Z', '#3a2d1f') + line('M320 120 V200', 8)
        + oval(320, 420, 92, 70, '#8a5a34') + oval(270, 282, 26, 26, '#8a5a34') + oval(370, 282, 26, 26, '#8a5a34') + oval(320, 324, 76, 66, '#8a5a34') + rect(258, 304, 54, 34, '#fff', 16) + rect(328, 304, 54, 34, '#fff', 16) + line('M312 318 h16', 7) + oval(286, 322, 8, 8, INK, flat) + oval(354, 322, 8, 8, INK, flat) + oval(320, 356, 34, 24, '#d9b98c') + oval(320, 346, 13, 9, INK, flat) + smile(320, 360, 14, 6)
        + shape('M240 400 L320 420 L400 400 V470 L320 490 L240 470 Z', '#4f86d9') + line('M320 420 V490', 6) + oval(248, 440, 26, 22, '#8a5a34') + oval(392, 440, 26, 22, '#8a5a34'),

    'phone-hospital': () => room('#d9f0ea', '#9fc9c0', 440) + rect(40, 70, 130, 90, '#22364d', 8) + line('M50 116 h24 l12 -30 l16 56 l12 -26 h44', 6, '#6fe39a') + line('M690 90 V420', 9) + rect(650, 80, 80, 90, '#bfe8ff', 14) + line('M690 170 q0 90 -90 110', 6)
        + rect(120, 400, 560, 50, '#8b97a5', 10) + line('M160 450 V530 M640 450 V530', 14) + rect(120, 300, 30, 130, '#6f7b88', 8) + rect(180, 350, 480, 70, '#fff', 24) + oval(220, 350, 70, 36, '#f4f4fb')
        + `<g transform="rotate(-16 300 270)">${rect(220, 150, 150, 240, '#2a2f3d', 24)}${rect(234, 176, 122, 188, '#e9f4ff', 10)}${eyes(295, 232, 26, 14, { lid: 0.55 })}${wavy(295, 276, 30)}${rect(262, 310, 60, 30, '#fff', 6)}${rect(264, 312, 8, 26, '#d9442f', 2, flat)}</g>`
        + words(500, 220, 84, '1%', '#d9442f') + shape('M320 400 Q440 340 660 380 V420 H320 Z', '#6fb7d9'),

    'wizard-frog': () => room('#4a3a6b', '#2f2547', 440) + stars([[90, 80, 5], [700, 90, 5], [640, 200, 4], [130, 240, 4], [420, 60, 4]])
        + shape('M120 560 Q120 320 230 310 Q340 320 340 560 Z', '#3f5fc9') + oval(230, 250, 72, 74, '#f0c49a') + shape('M130 196 L250 10 L330 196 Z', '#3f5fc9') + stars([[230, 140, 9], [262, 100, 6], [210, 176, 6]]) + shape('M166 270 Q230 250 294 270 Q290 400 230 420 Q170 400 166 270 Z', '#fff') + eyes(230, 226, 28, 18, { look: [0.9, 0.5] }) + gasp(230, 296, 18, 18)
        + line('M320 360 L420 320', 34, '#3f5fc9') + line('M410 324 L490 270', 9, '#8f5f2c') + line('M500 250 l10 -30 M516 268 l32 -10 M506 290 l26 18', 8, '#ffd34d')
        + oval(600, 440, 110, 70, '#6fc95f') + oval(560, 350, 40, 40, '#6fc95f') + oval(640, 350, 40, 40, '#6fc95f') + oval(600, 396, 92, 62, '#6fc95f') + eyes(600, 346, 40, 22, { lid: 0.4 }) + line('M540 410 H660', 8) + shape('M560 440 L600 454 L640 440 L640 470 L600 456 L560 470 Z', '#d9442f') + oval(530, 496, 40, 18, '#6fc95f') + oval(670, 496, 40, 18, '#6fc95f'),

    'grandma-guitar': () => rect(0, 0, 800, 600, '#3a1f4f', 0, flat) + shape('M100 0 L260 440 H-40 Z', 'rgba(255, 211, 77, 0.35)', flat) + shape('M700 0 L860 440 H520 Z', 'rgba(255, 120, 180, 0.35)', flat) + rect(0, 440, 800, 160, '#241233', 0, flat) + rect(60, 300, 110, 160, '#16101f', 8) + oval(115, 350, 30, 30, '#4a4a58') + oval(115, 420, 22, 22, '#4a4a58') + rect(630, 300, 110, 160, '#16101f', 8) + oval(685, 350, 30, 30, '#4a4a58') + oval(685, 420, 22, 22, '#4a4a58')
        + shape('M300 520 Q300 320 400 320 Q500 320 500 520 Z', '#c95f9a') + oval(400, 220, 84, 82, '#f0c49a') + oval(400, 110, 50, 42, '#e4e2ea') + shape('M312 220 Q306 120 400 122 Q494 120 488 220 Q470 160 400 164 Q330 160 312 220 Z', '#e4e2ea') + oval(364, 216, 28, 26, '#22202a') + oval(436, 216, 28, 26, '#22202a') + line('M392 212 h16', 7) + grin(400, 252, 36, 32)
        + `<g transform="rotate(-24 400 420)">${rect(440, 402, 260, 26, '#6b4a30', 6)}${oval(400, 416, 90, 62, '#d9442f')}${oval(330, 416, 70, 56, '#d9442f')}${oval(390, 416, 24, 24, '#3a1010')}${rect(690, 392, 46, 46, '#6b4a30', 6)}</g>`
        + line('M310 380 L350 440 M490 360 L580 330', 28, '#f0c49a') + line('M340 60 l-20 -30 M400 46 v-36 M460 60 l20 -30', 9, '#ffd34d'),

    'fish-cat': () => room('#ffe6ef', '#c9a27a', 430) + rect(120, 400, 560, 60, '#8f5f2c', 12)
        + oval(300, 270, 160, 140, '#d6f1ff') + shape('M152 240 Q300 210 448 240 Q470 330 400 390 H200 Q130 330 152 240 Z', '#6cc4f5', flat) + oval(300, 148, 92, 18, '#eefaff') + oval(290, 300, 64, 44, '#f28c28') + shape('M232 300 L176 264 V336 Z', '#f28c28') + eyes(312, 290, 20, 15, { look: [0.8, 0], brow: 'mad' }) + line('M302 322 h34', 7) + oval(380, 250, 9, 9, '#fff', `stroke="${INK}" stroke-width="3"`) + oval(370, 216, 6, 6, '#fff', `stroke="${INK}" stroke-width="3"`)
        + cat(590, 260, 96, '#6d6a7a', eyes(590, 246, 40, 26, { look: [-0.9, 0.2], white: '#d8f07a', pupil: 0.6 }) + gasp(590, 306, 12, 10)) + shape('M510 400 Q520 330 590 340 Q660 330 670 400 Z', '#6d6a7a') + oval(540, 396, 30, 18, '#6d6a7a') + oval(640, 396, 30, 18, '#6d6a7a'),

    'wall-artist': () => room('#f6f1e2', '#c99a6b', 440) + `<g fill="none" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path d="M60 120 q60 -70 120 0 t120 0 t120 0" stroke="#d9442f"/><path d="M90 220 l50 -60 l50 60 Z" stroke="#3f74c9"/><circle cx="300" cy="200" r="46" stroke="#2f9a5a"/><path d="M400 250 l30 -90 l30 90 l-76 -56 h92 Z" stroke="#b34fc9"/><path d="M60 320 h60 v-50 h60 v70 h60 v-40 h70" stroke="#f28c28"/><path d="M360 330 q30 -50 60 0 t60 0" stroke="#3f74c9"/></g>`
        + shape('M540 540 Q530 380 620 380 Q710 380 700 540 Z', '#ffd34d') + oval(620, 290, 92, 88, '#e0a878') + shape('M530 270 Q540 190 620 196 Q700 190 710 270 Q670 226 620 232 Q570 226 530 270 Z', '#5d3a22') + eyes(620, 284, 34, 20, { look: [0, 0] }) + grin(620, 318, 34, 28) + oval(566, 320, 14, 10, '#f08a8a', flat) + oval(674, 320, 14, 10, '#f08a8a', flat)
        + line('M550 430 L480 360', 28, '#e0a878') + line('M486 366 L452 322', 16, '#d9442f') + line('M690 430 L740 350', 28, '#e0a878') + line('M740 350 L760 300', 16, '#3f74c9') + line('M590 232 l-8 -30 M624 226 l4 -34 M654 236 l16 -26', 8, '#5d3a22'),

    'alien-sign': () => sky('#23204a', '#c98f5c', 430) + stars([[80, 70, 4], [220, 40, 3], [400, 80, 4], [560, 50, 3], [740, 120, 4]]) + oval(640, 130, 120, 36, '#9fb0c2') + oval(640, 110, 60, 44, 'rgba(160, 240, 255, 0.8)') + oval(570, 136, 10, 10, '#ffd34d', flat) + oval(640, 146, 10, 10, '#ffd34d', flat) + oval(710, 136, 10, 10, '#ffd34d', flat)
        + shape('M150 540 Q160 370 230 370 Q300 370 310 540 Z', '#6fc95f') + oval(230, 250, 110, 124, '#7fdc6a') + oval(186, 250, 36, 50, '#16101f') + oval(274, 250, 36, 50, '#16101f') + oval(196, 232, 10, 14, '#fff', flat) + oval(284, 232, 10, 14, '#fff', flat) + line('M206 336 h48', 7) + line('M190 136 q-20 -50 -50 -56 M270 136 q20 -50 50 -56', 8) + oval(136, 78, 13, 13, '#7fdc6a') + oval(324, 78, 13, 13, '#7fdc6a')
        + line('M300 430 L400 400', 24, '#6fc95f') + line('M410 560 V380', 14, '#8f5f2c') + rect(340, 190, 280, 200, '#fff', 8) + words(480, 258, 46, 'TAKE ME') + words(480, 312, 46, 'TO YOUR') + words(480, 366, 46, 'WI-FI'),

    'giant-sandwich': () => room('#ffd9c2', '#a8743b', 430) + rect(40, 420, 720, 60, '#8a5a34', 12) + oval(480, 410, 230, 28, '#fff')
        + rect(330, 356, 300, 44, '#e0b070', 20) + shape('M320 356 q40 30 70 0 q40 30 80 0 q40 30 80 0 q40 30 90 0 Z', '#6fbf5a') + rect(326, 318, 308, 36, '#d9606a', 16) + rect(330, 288, 300, 28, '#ffd34d', 6) + shape('M320 286 q40 26 70 0 q40 26 80 0 q40 26 80 0 q40 26 90 0 Z', '#6fbf5a') + rect(326, 246, 308, 36, '#b9633f', 16) + rect(330, 214, 300, 28, '#ffd34d', 6) + rect(326, 176, 308, 36, '#d9606a', 16) + shape('M320 176 Q330 80 480 80 Q630 80 640 176 Z', '#e0b070') + `<g fill="#fff2d6"><ellipse cx="420" cy="120" rx="12" ry="7"/><ellipse cx="480" cy="104" rx="12" ry="7"/><ellipse cx="540" cy="122" rx="12" ry="7"/></g>` + line('M480 80 V30', 8, '#8f5f2c') + oval(480, 36, 16, 16, '#7f9c3a')
        + shape('M90 430 Q100 340 170 340 Q240 340 250 430 Z', '#3f9ac9') + oval(170, 264, 80, 82, '#c98a5c') + shape('M92 250 Q90 170 170 174 Q250 170 248 250 Q220 206 170 210 Q120 206 92 250 Z', '#2a1a12') + eyes(170, 252, 30, 20, { look: [0.9, -0.5] }) + gasp(176, 306, 24, 24) + line('M240 390 L300 350', 26, '#c98a5c'),

    'chicken-suitcase': () => sky('#ffd2a8', '#6b6674', 360) + sun(660, 130, 56) + rect(0, 360, 800, 240, '#6b6674', 0, flat) + line('M0 470 H120 M200 470 H320 M400 470 H520 M600 470 H720', 14, '#ffd34d') + shape('M70 360 L120 220 L170 360 Z', '#2f7a4a') + shape('M180 360 L220 260 L260 360 Z', '#2f7a4a')
        + oval(400, 340, 120, 96, '#fff') + shape('M300 320 q-50 -30 -60 -80 q40 0 60 24 q0 -40 30 -60 q20 30 10 70 Z', '#fff') + oval(470, 220, 66, 64, '#fff') + shape('M434 160 q10 -44 34 -14 q16 -44 36 -4 q34 -10 14 36 Z', '#d9442f') + shape('M530 214 L590 232 L530 246 Z', '#f28c28') + oval(524, 262, 14, 22, '#d9442f') + eyes(482, 210, 20, 14, { look: [0.8, 0] }) + line('M452 182 L486 190 M496 190 L526 182', 7)
        + line('M370 430 V490 l-24 14 M370 490 l22 14 M440 430 V490 l-24 14 M440 490 l22 14', 11, '#f28c28') + rect(540, 350, 150, 110, '#8f5f2c', 10) + line('M590 350 v-24 h50 v24 M540 396 h150', 9) + line('M470 350 q60 -4 100 -14', 30, INK) + line('M470 350 q60 -4 100 -14', 18, '#fff') + rect(560, 408, 50, 34, '#d9442f', 4) + words(624, 436, 24, '✈', '#fff'),

    'octopus-busy': () => room('#bfe0f2', '#5f8ab0', 430) + rect(40, 420, 720, 50, '#8a5a34', 10)
        + line('M320 380 Q200 400 160 300 M300 350 Q180 330 110 200 M480 380 Q600 400 640 300 M500 350 Q620 330 690 200 M350 400 Q300 440 240 400 M450 400 Q500 440 560 400 M320 320 Q240 200 260 110 M480 320 Q560 200 540 110', 40, INK) + line('M320 380 Q200 400 160 300 M300 350 Q180 330 110 200 M480 380 Q600 400 640 300 M500 350 Q620 330 690 200 M350 400 Q300 440 240 400 M450 400 Q500 440 560 400 M320 320 Q240 200 260 110 M480 320 Q560 200 540 110', 28, '#c95fb0')
        + shape('M290 360 Q270 170 400 170 Q530 170 510 360 Q460 420 400 400 Q340 420 290 360 Z', '#c95fb0') + eyes(400, 270, 44, 30, { look: [0.2, 0.4], brow: 'sad' }) + wavy(400, 336, 40) + sweat(500, 190) + sweat(300, 196)
        + rect(80, 120, 70, 90, '#2a2f3d', 12) + rect(90, 132, 50, 60, '#8fd0ff', 4) + rect(130, 260, 70, 60, '#fff', 8) + steam(165, 250) + rect(660, 130, 80, 80, '#ffd34d', 4) + line('M674 152 h52 M674 172 h52 M674 192 h30', 6) + rect(606, 260, 90, 60, '#3d4658', 8) + shape('M230 60 h64 l-8 70 h-48 Z', '#d9442f') + shape('M520 110 L552 40 L580 110 Z', '#e8e8ee') + rect(200, 380, 70, 40, '#6fbf5a', 6) + oval(570, 398, 34, 22, '#f28c28'),

    'desk-papers': () => room('#d5dbe6', '#7d6a58', 440) + rect(60, 420, 680, 70, '#8a5a34', 10) + oval(690, 110, 60, 60, '#fff') + line('M690 110 V70 M690 110 L716 124', 8)
        + [[130, 0], [134, 1], [124, 2], [138, 3], [128, 4], [132, 5], [122, 6], [136, 7]].map(([x, i]) => rect(x, 396 - i * 34, 170, 28, i % 2 ? '#fff' : '#f1ead8', 3)).join('') + [[520, 0], [526, 1], [516, 2], [530, 3], [520, 4], [526, 5]].map(([x, i]) => rect(x, 396 - i * 34, 170, 28, i % 2 ? '#f1ead8' : '#fff', 3)).join('')
        + oval(410, 330, 82, 84, '#f0c49a') + shape('M328 320 Q330 240 410 246 Q490 240 492 320 Q460 276 410 282 Q360 276 328 320 Z', '#8a3a1c') + line('M350 250 l-14 -26 M400 242 l4 -30 M450 250 l16 -24', 9, '#8a3a1c') + eyes(410, 322, 32, 22, { look: [0, -0.3] }) + oval(378, 356, 14, 6, '#b98a9a', flat) + oval(442, 356, 14, 6, '#b98a9a', flat) + wavy(410, 380, 28) + rect(312, 396, 200, 34, '#fff', 3)
        + `<g transform="rotate(12 400 130)">${rect(350, 90, 110, 70, '#fff', 3)}</g><g transform="rotate(-18 250 70)">${rect(330, 40, 90, 60, '#fff', 3)}</g>` + shape('M470 120 h30 v60 h24 l-39 44 l-39 -44 h24 Z', '#d9442f'),

    'sock-dryer': () => room('#e3f2ec', '#b3c9c0', 440) + rect(200, 90, 400, 400, '#fff', 26) + rect(220, 110, 360, 60, '#e3e6ee', 12) + oval(270, 140, 20, 20, '#8b97a5') + rect(440, 124, 110, 32, '#22364d', 6) + words(495, 150, 26, '0:01', '#6fe39a')
        + oval(400, 330, 150, 140, '#9fb0c2') + oval(400, 330, 118, 108, '#22364d') + eyes(400, 270, 46, 26, { look: [0.6, 0.2], brow: 'mad' }) + shape('M310 330 Q400 350 490 330 Q480 410 400 414 Q320 410 310 330 Z', '#7d2233') + shape('M326 336 l14 22 l14 -18 l14 22 l14 -18 l14 22 l14 -18 l14 22 l14 -18 l14 22 l14 -24 Z', '#fff', flat)
        + shape('M400 372 q60 0 66 60 l6 50 q40 0 44 26 q-40 22 -88 6 l-14 -70 Z', '#e0455a') + line('M410 400 l50 -10 M420 440 l46 -8', 9, '#fff')
        + shape('M90 470 V360 h44 v70 q50 0 54 34 q-50 24 -98 6 Z', '#4f86d9') + eyes(112, 384, 12, 9, { look: [0.8, 0] }) + line('M104 412 q8 -8 16 0', 5) + tear(128, 396, 0.7) + steam(640, 180) + steam(670, 230),

    'bird-alarm': () => room('#39406e', '#2b2f52', 440) + rect(500, 60, 220, 190, '#ffc98a', 6) + line('M610 60 V250 M500 155 H720', 7) + oval(610, 250, 60, 40, '#ffd34d', flat) + line('M500 250 H720', 9)
        + oval(660, 230, 34, 30, '#4fa3d9') + oval(684, 206, 22, 20, '#4fa3d9') + shape('M704 200 L736 186 L706 212 Z', '#f28c28') + shape('M704 214 L732 224 L700 220 Z', '#f28c28') + oval(688, 200, 5, 5, INK, flat) + words(570, 110, 40, '♪ ♫', '#d9442f')
        + rect(60, 250, 40, 260, '#8f5f2c', 8) + rect(80, 400, 520, 110, '#fff', 20) + oval(190, 372, 110, 50, '#f4f4fb') + oval(220, 340, 78, 72, '#f0c49a') + line('M160 290 l-24 -26 M200 272 l-6 -36 M246 274 l14 -34 M286 296 l28 -24', 11, '#5d3a22') + shape('M146 330 Q150 270 220 272 Q290 270 294 330 Q260 296 220 300 Q180 296 146 330 Z', '#5d3a22') + eyes(220, 338, 30, 20, { look: [0.8, -0.3], lid: 0.35, brow: 'mad' }) + line('M196 378 h46', 8) + oval(190, 366, 13, 5, '#b98a9a', flat) + oval(250, 366, 13, 5, '#b98a9a', flat)
        + shape('M270 410 Q420 360 600 400 V510 H270 Z', '#6f7bd9') + line('M330 400 q10 50 -6 100 M430 386 q10 60 -2 120 M520 390 q10 60 0 118', 6, '#5560b8') + oval(440, 320, 46, 46, '#e0455a') + oval(440, 320, 32, 32, '#fff') + line('M440 320 V298 M440 320 L456 326', 6) + oval(412, 276, 14, 12, '#ffd34d') + oval(468, 276, 14, 12, '#ffd34d') + words(440, 250, 34, '5:00', '#fff'),
};

const made = new Map();

/** Is this one of our drawings? ("art:cat-laptop") */
export const isMemeArt = (url) => typeof url === 'string' && url.startsWith('art:');

/** The picture for a meme: our drawing, or the link to an admin's picture */
export function memePicture(url) {
    if (!isMemeArt(url)) return url;
    const scene = SCENES[url.slice(4)];
    if (!scene) return '';
    if (!made.has(url)) made.set(url, `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">${scene()}</svg>`)}`);
    return made.get(url);
}

export const MEME_ART_IDS = Object.keys(SCENES);
