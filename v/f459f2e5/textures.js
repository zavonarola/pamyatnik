// Материалы: всё нарисовано кодом на холстах. Цвета мозаик взяты с цветных таблиц книги Султанова.
import * as T from './three.module.min.js';
import { RULERS, FRIEZE, DOME } from './data.js';
import { domeRows } from './geometry.js';

let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
let Q = 1, ANISO = 8;                                           // Q: доля разрешения (на телефоне меньше)
const TAU = Math.PI * 2;
function canvas(w, h, draw, q = Q) {
  const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w * q)); c.height = Math.max(2, Math.round(h * q));
  const x = c.getContext('2d'); x.scale(c.width / w, c.height / h); x.lineCap = x.lineJoin = 'round'; draw(x, w, h); return c;
}
function texture(c, srgb = true, wrap = true) {
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = ANISO; return t;
}
const std = o => new T.MeshStandardMaterial(o);
const GOLD = '#c08a34', GOLDL = '#e8bf6c', GOLDD = '#5b3812';

/* ---------- камень */
function speckle(x, w, h, base, cols, n, a = 1.2, b = 3.4) { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; const s = a + rnd() * (b - a); x.fillRect(rnd() * w, rnd() * h, s, s * (.6 + rnd() * .8)); } }
const PINK = ['#71403b', ['#542b2a', '#855048', '#371d1e', '#9b685c', '#633531', '#b08474']], GREY = ['#aaa8a3', ['#8d8b87', '#c6c3bd', '#6f6e6b', '#b7b3ac', '#dedbd4']], GREEN = ['#4d5b4e', ['#38443a', '#67766a', '#2a332c', '#7d8a7c']], STONE = ['#ddd3bd', ['#d3c8b0', '#e6ddc9', '#cfc3aa', '#e2d8c4']];
function blot(x, w, h, col, n, r) { for (let i = 0; i < n; i++) { const X = rnd() * w, Y = rnd() * h, R = r * (.4 + rnd()); for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const g = x.createRadialGradient(X + dx, Y + dy, 0, X + dx, Y + dy, R); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X + dx - R, Y + dy - R, R * 2, R * 2); } } }
const graniteC = P => canvas(512, 512, (x, w, h) => { speckle(x, w, h, P[0], P[1], 15000); });
const tile = (c, sx, sy, o) => { const t = texture(c); t.repeat.set(1 / sx, 1 / sy); return std({ map: t, ...o }); };

/* ---------- кисти для рельефа: рисуем три раза (тень, тело, блик) */
function relief(x, draw, body, light, dark, d = 2.2) {
  x.save(); x.translate(d, d); x.fillStyle = x.strokeStyle = dark; draw(x); x.restore();
  x.fillStyle = x.strokeStyle = body; draw(x);
  x.save(); x.globalCompositeOperation = 'source-atop'; x.restore();
  x.save(); x.translate(-d * .45, -d * .45); x.scale(1, 1); x.globalAlpha = .55; x.fillStyle = x.strokeStyle = light; x.lineScale = .4; draw(x, .42); x.restore();
}
function leaf(x, X, Y, a, l, w) { x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * .2, -w, l * .7, -w * .9, l, 0); x.bezierCurveTo(l * .7, w * .5, l * .3, w * .7, 0, 0); x.fill(); x.restore(); }
function curl(x, X, Y, r, a, dir, turns, lw, k) { x.lineWidth = lw; x.beginPath(); const n = 40; for (let i = 0; i <= n; i++) { const t = i / n, q = a + dir * t * TAU * turns, R = r * (1 - t * .86); const u = X + R * Math.cos(q), v = Y + R * Math.sin(q); i ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); for (let i = 0; i < 5; i++) { const q = a + dir * (i / 5) * TAU * .82, R = r * (1 - i / 5 * .5); leaf(x, X + R * Math.cos(q), Y + R * Math.sin(q), q - dir * .5, r * .62 * (k || 1), r * .2 * (k || 1)); } }
function rosette(x, X, Y, r, n) { for (let i = 0; i < n; i++) leaf(x, X, Y, i / n * TAU, r, r * .34); x.beginPath(); x.arc(X, Y, r * .24, 0, TAU); x.fill(); }
const mirror = (x, w, f) => { f(); x.save(); x.translate(w, 0); x.scale(-1, 1); f(); x.restore(); };
function rinceau(x, w, h, n, k) { const s = w / n, m = h / 2; x.lineWidth = h * .055 * (k || 1); x.beginPath(); for (let i = 0; i <= n * 24; i++) { const t = i / 24, u = t * s, v = m + Math.sin(t * Math.PI) * h * .3; i ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); for (let i = -1; i <= n; i++) { const d = i % 2 ? -1 : 1, X = (i + .5) * s, Y = m - d * h * .03; curl(x, X, Y, h * .33, d > 0 ? Math.PI / 2 : -Math.PI / 2, -d, 1.15, h * .05 * (k || 1)); rosette(x, X, Y, h * .15, 6); leaf(x, i * s, m, d * .9, h * .34, h * .1); leaf(x, i * s, m, Math.PI - d * .9, h * .3, h * .09); } }
function shieldPath(x, X, Y, w, h) { x.beginPath(); x.moveTo(X - w * .42, Y - h * .5); x.quadraticCurveTo(X, Y - h * .38, X + w * .42, Y - h * .5); x.quadraticCurveTo(X + w * .62, Y - h * .1, X + w * .4, Y + h * .22); x.quadraticCurveTo(X + w * .2, Y + h * .45, X, Y + h * .55); x.quadraticCurveTo(X - w * .2, Y + h * .45, X - w * .4, Y + h * .22); x.quadraticCurveTo(X - w * .62, Y - h * .1, X - w * .42, Y - h * .5); x.closePath(); }
function candelabrum(x, w, h, n, k) { const c = w / 2, s = h / n; mirror(x, w, () => { for (let i = 0; i < n; i++) { const y = h - (i + .5) * s; curl(x, c + w * .21, y, w * .19, Math.PI, i % 2 ? 1 : -1, 1.1, w * .035 * (k || 1)); leaf(x, c, y + s * .32, -.5, w * .4, w * .1); leaf(x, c, y - s * .26, -1.15, s * .34, w * .1); rosette(x, c + w * .21, y, w * .09, 5); } }); for (let i = 0; i < n; i++) { const y = h - (i + .5) * s; x.beginPath(); x.ellipse(c, y, w * .055, s * .22, 0, 0, TAU); x.fill(); x.fillRect(c - w * .012, y - s * .5, w * .024, s); rosette(x, c, y - s * .46, w * .11, 6); } }
function key(x, w, h, n, lw) { const s = w / n, a = h * .14, b = h * .86; x.lineWidth = lw; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.beginPath(); for (let i = 0; i < n; i++) { const o = i * s; x.moveTo(o, b); x.lineTo(o + s * .1, b); x.lineTo(o + s * .1, a); x.lineTo(o + s * .8, a); x.lineTo(o + s * .8, h * .62); x.lineTo(o + s * .42, h * .62); x.lineTo(o + s * .42, h * .4); x.moveTo(o + s * .1, b); x.moveTo(o + s * .8, h * .55); x.moveTo(o + s * .1, b - lw * .0); x.moveTo(o + s, b); } x.stroke(); x.beginPath(); for (let i = 0; i < n; i++) { x.moveTo(i * s + s * .97, b); x.lineTo(i * s + s * 1.12, b); } x.stroke(); }

// комплект карт для орнамента: цвет, металличность с шероховатостью, рельеф
function ornament(w, h, draw, o = {}) {
  const P = o.stone ? STONE : PINK, c = canvas(w, h, x => { speckle(x, w, h, P[0], P[1], w * h / 20, 1.2, 3); if (o.under) o.under(x, w, h); relief(x, (q, k) => draw(q, w, h, k), o.stone ? '#e6ddc9' : GOLD, o.stone ? '#fffaf0' : GOLDL, o.stone ? 'rgba(96,78,52,.75)' : 'rgba(26,8,6,.8)', o.d || h / 110 + 1); if (o.over) o.over(x, w, h); });
  const m = { map: texture(c), roughness: 1, metalness: 1 };
  if (o.stone) { m.roughness = .88; m.metalness = 0; } else {
    const r = texture(canvas(w, h, x => { x.fillStyle = 'rgb(0,96,0)'; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = 'rgb(0,92,230)'; draw(x, w, h); }, Q * .5), false); m.roughnessMap = m.metalnessMap = r;
  }
  m.bumpMap = texture(canvas(w, h, x => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.filter = `blur(${h / 170}px)`; x.fillStyle = x.strokeStyle = '#fff'; draw(x, w, h); }, Q * .5), false); m.bumpScale = o.bump || 2.2;
  if (o.rep) for (const k of ['map', 'roughnessMap', 'metalnessMap', 'bumpMap']) if (m[k]) m[k].repeat.set(...o.rep);
  return std(m);
}

/* ---------- мозаики */
const TEAL = '#4f7173', TESS = (x, w, h, n = 9000) => { for (let i = 0; i < n; i++) { x.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; x.fillRect(rnd() * w, rnd() * h, 3, 3); } };
const MG = '#c9a354', WH = '#eee8d8', NAVY = '#1f2a5c', RED = '#a83a2c';
function daisy(x, X, Y, r) { x.fillStyle = MG; for (let i = 0; i < 8; i++) { x.save(); x.translate(X, Y); x.rotate(i * Math.PI / 4); x.beginPath(); x.ellipse(r * .62, 0, r * .36, r * .13, 0, 0, TAU); x.fill(); x.restore(); } x.fillStyle = WH; x.beginPath(); x.arc(X, Y, r * .2, 0, TAU); x.fill(); }
function wheel(x, X, Y, r) { x.fillStyle = MG; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); for (let i = 0; i < 18; i++) { x.fillStyle = WH; x.save(); x.translate(X, Y); x.rotate(i / 18 * TAU); x.beginPath(); x.moveTo(r * .62, -r * .07); x.lineTo(r * .97, -r * .13); x.lineTo(r * .97, r * .13); x.lineTo(r * .62, r * .07); x.fill(); x.restore(); } for (const [k, c] of [[.6, '#6d8f7c'], [.5, WH], [.42, NAVY], [.3, MG]]) { x.fillStyle = c; x.beginPath(); x.arc(X, Y, r * k, 0, TAU); x.fill(); } x.strokeStyle = NAVY; x.lineWidth = r * .07; x.beginPath(); x.moveTo(X - r * .2, Y); x.lineTo(X + r * .2, Y); x.moveTo(X, Y - r * .2); x.lineTo(X, Y + r * .2); x.stroke(); }
const field = (x, w, h, s) => { x.fillStyle = TEAL; x.fillRect(0, 0, w, h); const nx = Math.round(w / s), ny = Math.round(h / s), a = w / nx, b = h / ny; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const X = i * a, Y = j * b; if ((i + j) % 2 === 0) daisy(x, X, Y, s * .36); else if (i % 2) wheel(x, X, Y, s * .4); else { wheel(x, X, Y, s * .34); } x.fillStyle = MG; x.beginPath(); x.arc(X + a / 2, Y + b / 2, s * .06, 0, TAU); x.fill(); } TESS(x, w, h); };
function keyBand(x, X, Y, w, h, n) { x.save(); x.translate(X, Y); x.fillStyle = RED; x.fillRect(0, 0, w, h); x.fillStyle = WH; x.fillRect(0, h * .1, w, h * .8); x.fillStyle = MG; x.fillRect(0, h * .14, w, h * .72); x.translate(0, h * .18); x.strokeStyle = NAVY; key(x, w, h * .64, n, h * .13); x.restore(); }

export function slav(x, ch, X, Y, s) {                         // в шрифте нет ять и фиты: дорисовываем
  const k = ch === 'Ѣ' ? 'Ь' : ch === 'Ѳ' ? 'О' : ch; if (ch === '✚') { x.save(); x.translate(X, Y - s * .34); x.fillRect(-s * .07, -s * .27, s * .14, s * .54); x.fillRect(-s * .27, -s * .07, s * .54, s * .14); x.restore(); return; }
  x.fillText(k, X, Y); const w = x.measureText(k).width; if (ch === 'Ѣ') x.fillRect(X - w * .62, Y - s * .56, w * .75, s * .075); if (ch === 'Ѳ') x.fillRect(X - w * .36, Y - s * .37, w * .72, s * .075);
}
const slavW = (x, ch, s) => ch === '✚' ? s * .75 : ch === ' ' ? s * .3 : x.measureText(ch === 'Ѣ' ? 'Ь' : ch === 'Ѳ' ? 'О' : ch).width + s * .035;

function medallion(x, X, Y, R, d) {
  const [title, name, y1, y2, , p] = d, ring = (r, c) => { x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); };
  ring(R, WH); ring(R * .975, RED); ring(R * .94, MG); ring(R * .925, NAVY); ring(R * .735, MG); ring(R * .72, WH); ring(R * .705, RED); ring(R * .685, MG);
  // надпись по кольцу
  const s = R * .165, str = (title + ' ✚ ' + y2 + ' ✚ ' + name + ' ✚ ' + y1 + ' ✚ ').split(''); x.font = `${s}px "Ruslan Display"`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#e2c27a';
  const rr = R * .775, ws = str.map(c => slavW(x, c, s)), tot = ws.reduce((a, b) => a + b, 0), k = TAU * rr / tot, tw = title.split('').reduce((a, c) => a + slavW(x, c, s), 0);
  let a = -Math.PI / 2 - tw * k / rr / 2; str.forEach((c, i) => { a += ws[i] * k / rr / 2; x.save(); x.translate(X + rr * Math.cos(a), Y + rr * Math.sin(a)); x.rotate(a + Math.PI / 2); x.scale(Math.min(k, 1.35), 1); slav(x, c, 0, 0, s); x.restore(); a += ws[i] * k / rr / 2; });
  x.save(); x.beginPath(); x.arc(X, Y, R * .68, 0, TAU); x.clip(); x.translate(X, Y); x.scale(R / 100, R / 100); portrait(x, p); x.restore();
}
function portrait(x, p) {                                       // условный портрет: по головному убору, бороде, одежде и предмету в руках
  const E = (X, Y, a, b, c, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, a, b, r, 0, TAU); x.fill(); }, P = (c, pts) => { x.fillStyle = c; x.beginPath(); pts.forEach((q, i) => q.length > 2 ? x.quadraticCurveTo(...q) : i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.fill(); };
  const g = x.createLinearGradient(0, -70, 0, 70); g.addColorStop(0, '#d8b768'); g.addColorStop(1, '#b28b42'); x.fillStyle = g; x.fillRect(-72, -72, 144, 144);
  const skin = p.w ? '#e3b795' : '#d3a07c', sh = 'rgba(70,30,20,.28)', dk = 'rgba(0,0,0,.28)';
  if (p.halo) { x.strokeStyle = '#7d3a22'; x.lineWidth = 2; x.beginPath(); x.arc(0, -14, 41, 0, TAU); x.stroke(); E(0, -14, 40, 40, '#e8cc86'); }
  if (p.a === 'banner') { P('#17130f', [[-66, -66], [-24, -58], [-28, -8], [-66, -14]]); x.strokeStyle = MG; x.lineWidth = 2; x.strokeRect(-60, -56, 28, 34); x.fillStyle = '#5a4028'; x.fillRect(-27, -70, 4, 130); }
  if (p.a === 'spear') { x.fillStyle = '#5a4028'; x.fillRect(38, -70, 4, 140); P('#aeb4b8', [[40, -70], [47, -52], [40, -42], [33, -52]]); }
  // плечи
  P(p.r, [[-64, 72], [-58, 34, -30, 26], [-14, 18], [14, 18], [30, 26], [58, 34, 64, 72]]); P(dk, [[10, 72], [16, 40, 14, 20], [30, 26], [58, 34, 64, 72]]);
  x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 2; for (const q of [-40, -24, 26, 42]) { x.beginPath(); x.moveTo(q * .6, 34); x.quadraticCurveTo(q, 50, q * 1.1, 72); x.stroke(); }
  E(0, 20, 13, 16, skin); E(4, 22, 10, 14, sh);
  if (p.a === 'barmy' || p.a === 'cross' || p.a === 'book' || p.a === 'scroll' || p.a === 'church' || !p.a && !p.w) { x.strokeStyle = '#ead9a8'; x.lineWidth = 11; x.beginPath(); x.arc(0, 4, 37, .55, Math.PI - .55); x.stroke(); x.strokeStyle = '#8c6a2a'; x.lineWidth = 1.6; for (const r of [31.5, 42.5]) { x.beginPath(); x.arc(0, 4, r, .5, Math.PI - .5); x.stroke(); } for (let i = 0; i < 7; i++) { const a = .7 + i * .29; E(37 * Math.cos(a), 4 + 37 * Math.sin(a), 3, 3, i % 2 ? '#a02c2c' : '#2f5f7a'); } }
  if (p.a === 'fur') { x.strokeStyle = '#5b4330'; x.lineWidth = 13; x.beginPath(); x.moveTo(-15, 22); x.quadraticCurveTo(-12, 48, -8, 74); x.moveTo(15, 22); x.quadraticCurveTo(12, 48, 8, 74); x.stroke(); }
  if (p.a === 'mail' || p.h === 'helm') { x.strokeStyle = '#8d979e'; x.lineWidth = 8; x.beginPath(); x.arc(0, -8, 28, .1, Math.PI - .1); x.stroke(); x.strokeStyle = 'rgba(30,36,40,.5)'; x.lineWidth = 1; for (let i = 0; i < 14; i++) { const a = .15 + i * .21; x.beginPath(); x.arc(28 * Math.cos(a), -8 + 28 * Math.sin(a), 2.4, 0, TAU); x.stroke(); } }
  if (p.a === 'armour') { P('#98a4ae', [[-34, 72], [-30, 34, -10, 26], [10, 26], [30, 34, 34, 72]]); x.strokeStyle = '#4c5860'; x.lineWidth = 2; for (const q of [40, 52, 64]) { x.beginPath(); x.moveTo(-31, q); x.quadraticCurveTo(0, q + 9, 31, q); x.stroke(); } P('#2f5c9a', [[-20, 28], [-10, 26], [30, 72], [14, 72]]); }
  if (p.a === 'epaulet' || p.a === 'sash') { P('#1d2a24', [[-13, 14], [13, 14], [15, 28], [-15, 28]]); x.fillStyle = '#c23a30'; x.fillRect(-13, 14, 26, 6); for (const s of [-1, 1]) { E(s * 45, 34, 15, 6, '#d9b45a'); x.strokeStyle = '#b98f35'; x.lineWidth = 2; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(s * (34 + i * 4.4), 37); x.lineTo(s * (35 + i * 4.6), 48); x.stroke(); } } P('#3f79b8', [[-34, 34], [-22, 29], [26, 72], [6, 72]]); E(-16, 58, 5, 5, '#e8d08a'); }
  if (p.w) { P(skin, [[-24, 30], [-10, 20], [10, 20], [24, 30], [16, 50, 0, 52], [-16, 50, -24, 30]]); x.strokeStyle = '#f3eee2'; x.lineWidth = 3; x.beginPath(); x.moveTo(-26, 30); x.quadraticCurveTo(0, 64, 26, 30); x.stroke(); P('#3f79b8', [[-34, 36], [-26, 30], [24, 72], [6, 72]]); for (let i = 0; i < 9; i++) E(-16 + i * 4, 25 + 5 * Math.sin(i / 8 * Math.PI), 2, 2, '#fbf7ee'); }
  // волосы сзади
  if (p.h === 'long') { E(-20, 0, 13, 32, p.c); E(20, 0, 13, 32, p.c); } if (p.h === 'wig') { E(-19, -6, 9, 17, p.c); E(19, -6, 9, 17, p.c); E(0, 26, 9, 5, '#22201e'); } if (p.w) { E(0, -30, 26, 24, p.c); E(-21, 2, 7, 22, p.c); E(21, 2, 7, 22, p.c); } if (p.h === 'bare') { E(-20, -10, 9, 22, p.c); E(20, -10, 9, 22, p.c); }
  if (['crown', 'cap', 'mono'].includes(p.h)) { E(-19, -6, 6, 17, p.c); E(19, -6, 6, 17, p.c); }
  // лицо
  E(0, -12, 19, 25, skin); x.save(); x.beginPath(); x.ellipse(0, -12, 19, 25, 0, 0, TAU); x.clip(); E(12, -8, 12, 27, sh); E(-7, -4, 5, 4, 'rgba(190,80,60,.2)'); x.restore();
  x.strokeStyle = '#3a2418'; x.lineWidth = 2; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 3.5, -19.5); x.quadraticCurveTo(s * 8, -22.5, s * 13, -19); x.stroke(); if (p.blind) { x.beginPath(); x.moveTo(s * 4.5, -14); x.lineTo(s * 11, -13.5); x.stroke(); } else { E(s * 7.6, -14.5, 3.7, 2.1, '#f4efe6'); E(s * 7.6, -14.5, 1.9, 1.9, '#2a1c14'); } }
  x.strokeStyle = 'rgba(110,55,35,.75)'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(1, -17); x.lineTo(3.4, -4.5); x.lineTo(-1.5, -3.6); x.stroke(); x.strokeStyle = '#8d3f34'; x.lineWidth = 2; x.beginPath(); x.moveTo(-5, 3); x.quadraticCurveTo(0, 5, 5, 3); x.stroke();
  // борода и усы
  if (p.b) { const L = [0, 22, 34, 48][p.b], W = [0, 17, 19, 21][p.b]; P(p.c, [[-18, -8], [-W - 1, 10, -W * .55, L], [0, L + 9, W * .55, L], [W + 1, 10, 18, -8], [12, 1, 6, 0], [0, -2, -6, 0], [-12, 1, -18, -8]]); x.strokeStyle = 'rgba(0,0,0,.2)'; x.lineWidth = 1.4; for (let i = -3; i < 4; i++) { x.beginPath(); x.moveTo(i * 4, 6); x.quadraticCurveTo(i * 4.6, L * .6, i * 2.6, L); x.stroke(); } E(0, 4, 4, 1.4, '#9d4d40'); }
  if (p.m || p.b) { x.strokeStyle = p.c; x.lineWidth = 4; x.beginPath(); x.moveTo(-12, 2); x.quadraticCurveTo(-5, -3, 0, -.4); x.quadraticCurveTo(5, -3, 12, 2); x.stroke(); }
  if (p.s) { E(-17, -4, 4, 11, p.c); E(17, -4, 4, 11, p.c); }
  // головной убор
  const fur = (y, c) => { for (let i = 0; i < 11; i++) E(-21 + i * 4.2, y + (i % 2), 4.2, 5.2, c); };
  if (p.h === 'crown') { P('#c79a45', [[-24, -28], [-26, -48], [26, -48], [24, -28]]); x.fillStyle = '#eddcae'; x.fillRect(-25, -33, 50, 4); for (let i = 0; i < 5; i++) { E(-18 + i * 9, -40, 3, 4, ['#a02c2c', '#2f5f7a', '#3c7a4c'][i % 3]); } for (let i = 0; i < 7; i++) E(-24 + i * 8, -49, 2.6, 2.6, '#f6f1e4'); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) E(s * (23 - i * .3), -25 + i * 5.2, 2.3, 2.3, '#f6f1e4'); }
  if (p.h === 'cap') { E(0, -44, 21, 15, '#7e2c30'); E(6, -44, 13, 14, dk); fur(-33, '#4a3526'); E(0, -58, 3, 3, MG); }
  if (p.h === 'mono') { P('#c79a45', [[-22, -34], [-20, -58, 0, -62], [20, -58, 22, -34]]); x.strokeStyle = '#7c5a22'; x.lineWidth = 1.6; for (const q of [-10, 0, 10]) { x.beginPath(); x.moveTo(q * 1.5, -36); x.quadraticCurveTo(q * 1.4, -54, 0, -61); x.stroke(); } for (let i = 0; i < 4; i++) E(-13 + i * 8.6, -44, 2.6, 3.2, i % 2 ? '#a02c2c' : '#2f6a5a'); fur(-32, '#4a3526'); x.fillStyle = '#e8cf8c'; x.fillRect(-1.3, -71, 2.6, 10); x.fillRect(-4, -68.5, 8, 2.4); }
  if (p.h === 'helm') { P('#b9b2a0', [[-22, -26], [-20, -46, 0, -70], [20, -46, 22, -26]]); P(dk, [[4, -26], [6, -48, 0, -70], [20, -46, 22, -26]]); x.fillStyle = MG; x.fillRect(-23, -31, 46, 6); x.fillRect(-2, -31, 4, 17); }
  if (p.h === 'bare') { P(p.c, [[-20, -14], [-26, -44, 0, -42], [26, -44, 20, -14], [14, -32, 0, -31], [-14, -32, -20, -14]]); }
  if (p.h === 'long') P(p.c, [[-20, -10], [-26, -46, 0, -43], [26, -46, 20, -10], [15, -34, 2, -34], [-14, -34, -20, -10]]);
  if (p.h === 'wig') { P(p.c, [[-20, -14], [-24, -46, 0, -44], [24, -46, 20, -14], [15, -33, 0, -33], [-15, -33, -20, -14]]); for (const s of [-1, 1]) for (const q of [-12, -3]) E(s * 20, q, 6, 4, p.c); }
  if (p.h === 'short') P(p.c, [[-19, -14], [-22, -40, -2, -40], [22, -42, 19, -14], [16, -28, 8, -31], [-8, -33, -19, -14]]);
  if (p.w) { P(p.c, [[-19, -14], [-24, -44, 0, -42], [24, -44, 19, -14], [12, -31, 0, -31], [-12, -31, -19, -14]]); P('#dcbb62', [[-15, -44], [-16, -56], [-8, -50], [0, -62], [8, -50], [16, -56], [15, -44]]); for (const q of [-15, 0, 15]) E(q, q ? -57 : -63, 2.2, 2.2, '#fbf7ee'); }
  // предмет в руках
  if (p.a === 'cross') { x.fillStyle = '#efe3bd'; x.strokeStyle = '#7c5a22'; x.lineWidth = 1.2; for (const r of [[-3, 14, 6, 52], [-15, 28, 30, 6], [-9, 19, 18, 5]]) { x.fillRect(...r); x.strokeRect(...r); } E(6, 58, 9, 6, skin); }
  if (p.a === 'book') { x.save(); x.translate(26, 48); x.rotate(.35); x.fillStyle = '#5a5f66'; x.fillRect(-9, -18, 18, 36); x.fillStyle = '#ded5bd'; x.fillRect(9, -16, 3, 32); x.restore(); E(18, 56, 11, 6, skin, -.4); }
  if (p.a === 'scroll') { x.save(); x.translate(20, 48); x.rotate(.12); x.fillStyle = '#efe7cf'; x.fillRect(-7, -20, 14, 42); x.fillStyle = '#b8aa84'; x.fillRect(-8, -22, 16, 4); x.restore(); E(12, 58, 10, 6, skin); }
  if (p.a === 'church') { x.fillStyle = '#f1ead8'; x.fillRect(-15, 40, 30, 26); P('#f1ead8', [[-15, 40], [-10, 32, -5, 40], [0, 32, 5, 40], [10, 32, 15, 40]]); x.fillRect(-4, 24, 8, 14); E(0, 23, 6, 5, MG); x.fillStyle = MG; x.fillRect(-.8, 12, 1.6, 8); x.fillStyle = '#5b5348'; for (const q of [-9, -1.5, 6]) x.fillRect(q, 48, 3, 10); }
  if (p.a === 'purse') { P('#7c4a26', [[14, 44], [34, 44], [40, 66, 24, 68], [8, 66, 14, 44]]); x.strokeStyle = '#e4cc8c'; x.lineWidth = 2; x.beginPath(); x.arc(24, 44, 7, Math.PI, 0); x.stroke(); }
}

/* ---------- двуглавый орёл для парусов купола */
function eaglePendentive(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d5b264'); g.addColorStop(1, '#a98240'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const c = w / 2, u = w / 512; x.save(); x.translate(c, h * .3); x.scale(u, u);
  for (const s of [-1, 1]) { x.save(); x.scale(s, 1); for (const [n, a0, a1, r0, r1, col] of [[9, -.95, .5, 60, 235, '#1d2433'], [8, -.88, .42, 55, 180, '#4d6c8f'], [8, -.8, .36, 50, 130, '#c9b06a'], [7, -.7, .3, 40, 92, '#241d18']]) for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1); x.fillStyle = col; leaf(x, 26, 6, a, r1 * (1 - .32 * i / n), 13); } x.strokeStyle = '#1b1714'; x.lineWidth = 17; x.beginPath(); x.moveTo(8, 10); x.quadraticCurveTo(6, -46, 34, -66); x.stroke(); x.fillStyle = '#1b1714'; x.beginPath(); x.ellipse(42, -70, 14, 10, -.2, 0, TAU); x.fill(); x.fillStyle = '#d9a03a'; leaf(x, 52, -70, .25, 20, 6); x.fillStyle = '#c23a30'; x.beginPath(); x.arc(44, -72, 2.6, 0, TAU); x.fill(); x.fillStyle = '#e2c069'; x.fillRect(32, -92, 20, 9); x.beginPath(); x.arc(42, -94, 8, Math.PI, 0); x.fill(); x.fillStyle = '#1b1714'; leaf(x, 14, 78, 1.1, 60, 9); x.strokeStyle = '#d9a03a'; x.lineWidth = 5; x.beginPath(); x.moveTo(38, 122); x.lineTo(66, s > 0 ? 96 : 100); x.stroke(); x.restore(); }
  x.fillStyle = '#1b1714'; x.beginPath(); x.ellipse(0, 40, 36, 66, 0, 0, TAU); x.fill(); for (let i = -4; i <= 4; i++) { x.fillStyle = i % 2 ? '#4d6c8f' : '#241d18'; leaf(x, 0, 96, Math.PI / 2 + i * .13, 104, 9); }
  x.fillStyle = '#a92f2a'; shieldPath(x, 0, 32, 46, 60); x.fill(); x.strokeStyle = '#e2c069'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#f0ead9'; x.beginPath(); x.ellipse(0, 36, 13, 7, 0, 0, TAU); x.fill(); x.fillRect(-2, 18, 5, 16); x.fillRect(-10, 40, 3, 13); x.fillRect(8, 40, 3, 13); leaf(x, 10, 32, -.6, 12, 4);
  x.fillStyle = '#e2c069'; x.beginPath(); x.moveTo(-20, -112); x.lineTo(-24, -136); x.lineTo(-9, -124); x.lineTo(0, -144); x.lineTo(9, -124); x.lineTo(24, -136); x.lineTo(20, -112); x.fill(); x.fillRect(-1.5, -156, 3, 14); x.fillRect(-5, -152, 10, 3);
  x.fillStyle = '#d9a03a'; x.beginPath(); x.arc(-70, 112, 12, 0, TAU); x.fill(); x.fillRect(-71.5, 90, 3, 12); x.fillRect(62, 66, 5, 66); x.restore(); TESS(x, w, h, 5000);
}

/* купол: рисунок с цветной таблицы книги 1898 года */
const DK = '#16110e', SAL = '#b9503f', SLATE = '#4f6a80', DG = '#c99f4c', PALE = '#efe8d6';
const disc = (x, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); };
function vine(x, R, h, n) {                                       // чёрная лоза по кольцу: пары листьев, между ними ягоды
  x.save(); x.fillStyle = x.strokeStyle = DK; x.lineWidth = h * .17; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.stroke(); const L = TAU * R / n;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    x.save(); x.rotate(i / n * TAU); x.translate(R, 0); x.scale(s, 1); x.save(); x.translate(h * .04, -L * .12); x.rotate(s > 0 ? .62 : .5); const l = L * .6, w = h * .56; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-w * .42, l * .22, -w * .02, l * .74, w * .36, l); x.bezierCurveTo(w * .62, l * .86, w * 1.42, l * .5, w * 1.02, l * .06); x.bezierCurveTo(w * .8, -l * .16, w * .3, -l * .1, 0, 0); x.fill(); x.restore();
    x.save(); x.rotate((s > 0 ? .54 : .44) * TAU / n * s); x.lineWidth = h * .09; x.beginPath(); x.moveTo(0, -h * .2); x.lineTo(h * .5, h * .06); x.stroke(); x.beginPath(); x.arc(h * .56, h * .1, h * .145, 0, TAU); x.fill(); x.restore(); x.restore();
  } x.restore();
}
function rays(x, n, a, a2, b, off, lw) {                          // солнце: длинные и короткие лучи с тонким контуром
  x.fillStyle = DG; x.strokeStyle = DK; x.lineWidth = lw; x.lineJoin = 'miter'; x.beginPath(); for (let i = 0; i < n * 2; i++) { const q = off + i * Math.PI / n, r = i % 2 ? a2 : a, v = q + Math.PI / n / 2; x.lineTo(r * Math.cos(q), r * Math.sin(q)); x.lineTo(b * Math.cos(v), b * Math.sin(v)); } x.closePath(); x.fill(); x.stroke(); x.lineJoin = 'round';
}
function scallop(x, n, rc, rw, rb, inner, off) { for (const [r, c, k] of [[rw + .008, DK, inner + .03], [rw, PALE, inner + .024], [rb + .006, DK, inner + .004], [rb, SLATE, inner]]) { x.fillStyle = c; x.beginPath(); for (let i = 0; i < n; i++) { const q = off + i / n * TAU; x.moveTo(rc * Math.cos(q) + r, rc * Math.sin(q)); x.arc(rc * Math.cos(q), rc * Math.sin(q), r, 0, TAU); } x.moveTo(k, 0); x.arc(0, 0, k, 0, TAU); x.fill(); } }
function domeMedal(x, w) {                                        // медальон ряда: лоза, десять фестонов, звезда
  const R = w / 2; x.translate(R, R); x.scale(R, R); for (const [r, c] of [[1, DK], [.985, PALE], [.945, DK], [.905, DG], [.632, DK], [.594, SAL]]) disc(x, r, c); vine(x, .768, .137, 14);
  scallop(x, 10, .415, .16, .13, .42, .3); rays(x, 10, .515, .37, .21, .3, .008);
}
function domeCrown(x, w) {                                        // вершина: императорская корона в солнце с 32 лучами
  const R = w / 2; x.translate(R, R); x.scale(R, R); for (const [r, c] of [[1.01, PALE], [.985, DK], [.955, DG], [.76, DK], [.73, SAL]]) disc(x, r, c); vine(x, .858, .098, 24);
  const off = Math.PI / 16; scallop(x, 16, .588, .124, .094, .578, off); rays(x, 16, .672, .56, .352, off, .0055); disc(x, .33, DG);
  x.save(); x.scale(.000905, .000905); x.translate(0, -250); imperialCrown(x); x.restore();
}
function imperialCrown(x) {                                       // начало координат: ось короны, верх опоясья около y = 400
  const shape = (c, d, lw = 6) => { const p = new Path2D(d); if (c) { x.fillStyle = c; x.fill(p); } if (lw) { x.strokeStyle = DK; x.lineWidth = lw; x.stroke(p); } return p; };
  const gem = (X, Y, w, h, a, c = PALE) => { x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * .28); x.fillStyle = c; x.fill(); x.strokeStyle = DK; x.lineWidth = 5; x.stroke(); x.restore(); };
  const pearl = (X, Y, r, c = PALE) => { x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fillStyle = c; x.fill(); x.strokeStyle = DK; x.lineWidth = 5; x.stroke(); };
  shape(SAL, 'M-150 126Q0 104 150 126L132 360L0 420L-132 360Z');
  for (const s of [-1, 1]) {                                      // две половины: сетка из алмазов, жемчуг по краю
    x.save(); x.scale(s, 1); const half = shape(DG, 'M132 78L186 86Q262 118 298 200Q322 268 314 348Q302 412 266 462L112 400Z', 8);
    x.save(); x.clip(half); const c = 46; for (let j = 1; j < 9; j++) for (let i = 2; i < 8; i++) { const X = i * c, Y = 34 + j * c, m = c / 2; x.fillStyle = PALE; for (const t of (i + j) % 2 ? [[0, 0, m, 0, m, m], [c, c, m, c, m, m], [0, c, 0, m, m, m]] : [[c, 0, c, m, m, m], [0, c, m, c, m, m], [0, 0, 0, m, m, m]]) { x.beginPath(); x.moveTo(X + t[0], Y + t[1]); x.lineTo(X + t[2], Y + t[3]); x.lineTo(X + t[4], Y + t[5]); x.fill(); } x.strokeStyle = DK; x.lineWidth = 3.4; x.beginPath(); for (const q of [[0, 0, c, c], [c, 0, 0, c], [m, 0, m, c], [0, m, c, m]]) { x.moveTo(X + q[0], Y + q[1]); x.lineTo(X + q[2], Y + q[3]); } x.stroke(); } x.restore();
    for (const [X, Y, a] of [[212, 106, .55], [258, 146, .85], [290, 200, 1.12], [308, 262, 1.36], [314, 326, 1.6]]) gem(X, Y, 46, 27, a);
    [[150, 96], [146, 134], [141, 172], [135, 210], [129, 247], [123, 283], [117, 318]].forEach(p => pearl(p[0], p[1], 19));
    shape(PALE, 'M0 396Q136 400 262 458L300 402L312 352Q286 384 262 352Q236 326 222 358Q244 398 208 402Q166 398 146 350Q126 338 116 356Q126 388 92 390Q48 386 26 350L0 350Z', 6);
    x.strokeStyle = DK; x.lineWidth = 6; x.beginPath(); x.moveTo(60, 356); x.quadraticCurveTo(96, 372, 108, 340); x.moveTo(168, 366); x.quadraticCurveTo(206, 384, 204, 344); x.stroke(); pearl(166, 330, 25, PALE); pearl(166, 330, 13, DG); x.save(); x.translate(250, 366); x.rotate(.35); shape(DG, 'M0 -30L26 0L0 30L-26 0Z', 5); x.restore(); x.restore();
  }
  shape(DG, 'M-62 58L62 58L32 268L-32 268Z', 7); shape(PALE, 'M-50 62L-38 62L-22 264L-30 264Z', 3); shape(PALE, 'M50 62L38 62L22 264L30 264Z', 3); gem(0, 80, 54, 34, 0); gem(0, 124, 48, 40, 0); gem(0, 170, 42, 36, 0); gem(0, 211, 34, 30, 0);
  shape(PALE, 'M-14 290Q-26 352 -96 344Q-112 322 -78 304Q-44 296 -14 318ZM14 290Q26 352 96 344Q112 322 78 304Q44 296 14 318Z', 6); shape(DG, 'M-34 320L-62 308L-86 326L-60 338ZM34 320L62 308L86 326L60 338Z', 4); shape(PALE, 'M-15 300L15 300L18 400L-18 400Z', 5); shape(DG, 'M0 218L36 266L0 314L-36 266Z', 7); shape(PALE, 'M0 240L18 266L0 292L-18 266Z', 3);
  shape(DG, 'M-264 452Q-136 392 0 390Q136 392 264 452L230 512Q120 446 0 446Q-120 446 -230 512Z', 7); for (const [X, Y, a] of [[0, 418, 0], [78, 422, .1], [150, 436, .24], [208, 458, .4], [248, 484, .6]]) for (const s of X ? [-1, 1] : [1]) gem(s * X, Y, 44, 30, s * a);
  x.save(); x.beginPath(); x.ellipse(0, 513, 228, 66, 0, 0, TAU); x.fillStyle = SAL; x.fill(); x.strokeStyle = DK; x.lineWidth = 8; x.stroke(); x.restore();
  shape(PALE, 'M-14 -74L14 -74L20 -44L-20 -44Z', 5); pearl(0, 6, 53, DG); x.fillStyle = PALE; x.beginPath(); x.ellipse(-20, -18, 13, 8, -.6, 0, TAU); x.fill(); shape(DK, 'M-64 -8L64 -8L64 24L-64 24Z', 4); for (const X of [-44, -22, 22, 44]) gem(X, 8, 16, 15, 0); pearl(0, 8, 11);
  for (let i = 0; i < 4; i++) { x.save(); x.translate(0, -104); x.rotate(i * Math.PI / 2); shape(DG, 'M-8 -10L-34 -60Q0 -50 34 -60L8 -10Z', 5); x.restore(); } pearl(0, -104, 16);
}
function domeSector(D) {                                          // одна из 16 долей купола; ряд за рядом переносим медальон с поправкой на сужение
  return (x, w, h) => {
    const len = D.total - D.r0, Y = l => (l - D.r0) / len * h, K = l => w * 16 / (TAU * D.at(l)[0]); x.fillStyle = DG; x.fillRect(0, 0, w, h); const m = canvas(640, 640, domeMedal), n = m.width, S = 220;
    const loz = (l, r) => { for (const X of [0, w]) for (const [k, c] of [[1, DK], [.7, SAL], [.53, DK], [.5, '#76937c']]) { const a = r * k, kx = K(l), ky = h / len; x.save(); x.translate(X, Y(l)); x.scale(kx, ky); x.fillStyle = c; x.beginPath(); x.moveTo(0, -a); x.quadraticCurveTo(a * .36, -a * .36, a, 0); x.quadraticCurveTo(a * .36, a * .36, 0, a); x.quadraticCurveTo(-a * .36, a * .36, -a, 0); x.quadraticCurveTo(-a * .36, -a * .36, 0, -a); x.fill(); if (k === .5) { x.fillStyle = DG; x.strokeStyle = DK; x.lineWidth = r * .03; x.beginPath(); for (let i = 0; i < 16; i++) { const q = i * Math.PI / 8, R = i % 2 ? r * .13 : i % 4 ? r * .27 : r * .46; x.lineTo(R * Math.sin(q), -R * Math.cos(q)); } x.closePath(); x.fill(); x.stroke(); } x.restore(); } };
    D.rows.forEach(([l, r]) => { const R = r * .985; for (let i = 0; i < S; i++) { const a = l - R + 2 * R * i / S, y = Y(a), k = K(a + R / S) * R * 2; x.drawImage(m, 0, i / S * n, n, n / S, w / 2 - k / 2, y, k, 2 * R / S / len * h + .6); } });
    D.rows.forEach(([l, r], i) => { const q = D.rows[i + 1]; if (q) loz(l + r + r * .13, r * .5); else loz(D.total - .15, r * .4); }); loz(D.r0 + D.rows[0][1] * .06, D.rows[0][1] * .34);
    let e = D.total - .15; for (const [d, c] of [[.024, DK], [.014, DG], [.024, PALE], [.006, DK], [.03, SAL], [.006, DK], [.02, PALE], [.03, DG]]) { x.fillStyle = c; x.fillRect(0, Y(e), w, d / len * h + 1); e += d; }
  };
}
function star(x, X, Y, a, b, n) { x.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? b : a, q = i / (n * 2) * TAU; i ? x.lineTo(X + r * Math.cos(q), Y + r * Math.sin(q)) : x.moveTo(X + r, Y); } x.closePath(); x.fill(); }

function horseman(x, w) { x.save(); x.scale(w / 200, w / 200); x.beginPath(); x.ellipse(98, 112, 38, 19, -.08, 0, TAU); x.fill(); x.beginPath(); x.moveTo(126, 104); x.quadraticCurveTo(142, 70, 150, 62); x.lineTo(168, 74); x.lineTo(160, 84); x.lineTo(148, 84); x.quadraticCurveTo(142, 108, 126, 122); x.fill(); x.lineWidth = 8; for (const p of [[70, 122, 58, 148, 66, 166], [82, 126, 84, 148, 74, 164], [120, 124, 142, 136, 134, 152], [128, 118, 152, 122, 156, 138]]) { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[2], p[3]); x.lineTo(p[4], p[5]); x.stroke(); } x.beginPath(); x.moveTo(62, 104); x.quadraticCurveTo(38, 100, 34, 130); x.lineWidth = 7; x.stroke(); x.beginPath(); x.ellipse(98, 80, 12, 20, .1, 0, TAU); x.fill(); x.beginPath(); x.arc(101, 54, 9, 0, TAU); x.fill(); x.beginPath(); x.moveTo(90, 66); x.quadraticCurveTo(50, 62, 40, 92); x.quadraticCurveTo(64, 82, 92, 94); x.fill(); x.lineWidth = 4; x.beginPath(); x.moveTo(74, 44); x.lineTo(136, 164); x.stroke(); x.lineWidth = 8; x.beginPath(); x.moveTo(52, 172); x.quadraticCurveTo(80, 160, 100, 174); x.quadraticCurveTo(122, 186, 142, 168); x.stroke(); x.restore(); }
function griffin(x, w) { x.save(); x.scale(w / 200, w / 200); x.lineWidth = 11; x.beginPath(); x.ellipse(98, 116, 22, 38, .35, 0, TAU); x.fill(); x.beginPath(); x.ellipse(112, 72, 17, 24, .2, 0, TAU); x.fill(); x.beginPath(); x.arc(120, 48, 13, 0, TAU); x.fill(); leaf(x, 128, 48, .35, 22, 7); leaf(x, 114, 38, -1.9, 16, 5); for (let i = 0; i < 6; i++) leaf(x, 96, 84, Math.PI + .1 + i * .24, 66 - i * 5, 9); for (const p of [[84, 142, 66, 158, 76, 178], [104, 146, 112, 164, 102, 180], [122, 84, 148, 78, 152, 92], [118, 94, 142, 102, 140, 116]]) { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[2], p[3]); x.lineTo(p[4], p[5]); x.stroke(); } x.lineWidth = 5; x.beginPath(); x.moveTo(82, 140); x.quadraticCurveTo(40, 150, 44, 118); x.stroke(); x.beginPath(); x.moveTo(150, 88); x.lineTo(166, 36); x.stroke(); x.beginPath(); x.arc(142, 112, 14, 0, TAU); x.fill(); x.restore(); }

/* ---------- надписи накладными буквами */
function letters(w, h, draw, col = GOLD) {
  const c = canvas(w, h, x => { x.save(); x.translate(1.6, 1.8); x.fillStyle = 'rgba(30,14,8,.95)'; draw(x); x.restore(); x.fillStyle = col; draw(x); x.save(); x.translate(-.7, -.8); x.globalAlpha = .4; x.fillStyle = '#ffe9b0'; draw(x); x.restore(); }, Math.max(Q, .75));
  return std({ map: texture(c, true, false), transparent: true, alphaTest: .08, roughness: .42, metalness: .55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}

export async function materials(opt = {}) {
  Q = opt.q || 1; ANISO = opt.aniso || 8; const M = {}, step = opt.step || (() => {});
  try { await Promise.all(['16px "Ruslan Display"', '16px "Old Standard TT"', '700 16px "Old Standard TT"'].map(f => document.fonts.load(f, 'АбѢ1'))); } catch (e) {}
  const S = { roughness: .86, metalness: 0 };
  M.granite = tile(graniteC(PINK), .95, .95, { roughness: .36 }); M.greyGranite = tile(graniteC(GREY), 1.3, 1.3, { roughness: .72 }); M.greenGranite = tile(graniteC(GREEN), 1.3, 1.3, { roughness: .55 });
  M.sandstone = tile(canvas(512, 512, (x, w, h) => { speckle(x, w, h, STONE[0], STONE[1], 9000, 1, 3); blot(x, w, h, 'rgba(150,126,88,.10)', 14, 120); blot(x, w, h, 'rgba(255,250,236,.16)', 12, 110); }), 2.2, 2.2, S);
  await step(.08);
  const br = canvas(512, 512, (x, w, h) => { x.fillStyle = '#3a1a17'; x.fillRect(0, 0, w, h); const bw = w / 4, bh = h / 8; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const v = rnd(), X = i * bw + (j % 2) * bw / 2; x.fillStyle = `rgb(${96 + v * 30 | 0},${34 + v * 14 | 0},${28 + v * 11 | 0})`; x.fillRect(X + 2, j * bh + 2, bw - 4, bh - 4); x.fillStyle = 'rgba(255,190,160,.09)'; x.fillRect(X + 2, j * bh + 2, bw - 4, 4); } });
  M.brick = tile(br, 1.04, .6, { roughness: .58 });
  const oct = (x, X, Y, s, c) => { const k = s * .27; x.fillStyle = c; x.beginPath(); [[k, 0], [s - k, 0], [s, k], [s, s - k], [s - k, s], [k, s], [0, s - k], [0, k]].forEach((p, i) => i ? x.lineTo(X + p[0], Y + p[1]) : x.moveTo(X + p[0], Y + p[1])); x.closePath(); x.fill(); x.strokeStyle = 'rgba(40,36,32,.6)'; x.lineWidth = 2.4; x.stroke(); };
  const pave = (a, b, d) => canvas(512, 512, (x, w) => { x.fillStyle = d; x.fillRect(0, 0, w, w); const s = w / 2; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) oct(x, i * s + s / 2, j * s + s / 2, s, (i + j) % 2 ? a : b); for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.13)'; const q = 1 + rnd() * 2; x.fillRect(rnd() * w, rnd() * w, q, q); } });
  M.paving = tile(pave('#b9b6b0', '#8f5a54', '#4d5b4e'), 1.18, 1.18, { roughness: .5 }); M.paveGal = tile(pave('#bdb9b1', '#a8a49c', '#6b4a45'), 1.18, 1.18, { roughness: .6 });
  M.oak = tile(canvas(256, 256, (x, w, h) => { x.fillStyle = '#7b5532'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = rnd() < .5 ? 'rgba(40,20,8,.16)' : 'rgba(230,180,120,.12)'; x.fillRect(0, rnd() * h, w, 1 + rnd() * 2); } }), 1.2, .4, { roughness: .62 });
  M.gold = std({ color: '#d09a3e', metalness: .92, roughness: .36 }); M.iron = std({ color: '#20262a', metalness: .5, roughness: .55 }); M.dark = std({ color: '#0d0a09', roughness: 1 });
  M.glass = std({ color: '#fff3d0', emissive: '#ffdf9a', emissiveIntensity: .35, roughness: .25 });
  await step(.16);
  // орнаменты сени: розовый гранит с золочёной бронзовой листвой
  const cart = (X, k) => (x, w, h) => { shieldPath(x, X * w, h * .5, h * .5 * k, h * .72 * k); x.fill(); };
  M.ornShield = ornament(384, 300, (x, w, h, k) => { mirror(x, w, () => { curl(x, w * .24, h * .34, h * .24, .4, 1, 1.1, h * .04); curl(x, w * .24, h * .74, h * .18, -.6, -1, 1.1, h * .035); }); shieldPath(x, w / 2, h * .48, h * .42, h * .74); x.fill(); x.lineWidth = 7; x.strokeRect(5, 5, w - 10, h - 10); }, { over: (x, w, h) => { shieldPath(x, w / 2, h * .48, h * .3, h * .56); x.fillStyle = '#8f5f22'; x.fill(); x.fillStyle = '#e4bd6e'; x.save(); x.translate(w / 2 - h * .15, h * .3); horseman(x, h * .3); x.restore(); } });
  M.ornStrip = ornament(768, 192, (x, w, h, k) => rinceau(x, w, h, 6, k), {}); M.ornBand = ornament(512, 160, (x, w, h, k) => { rinceau(x, w, h, 4, k); x.fillRect(0, 0, w, 7); x.fillRect(0, h - 7, w, 7); }, {});
  M.ornPilaster = ornament(200, 1024, (x, w, h, k) => { candelabrum(x, w, h, 7, k); x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10); }, {});
  M.ornSpandrel = ornament(512, 512, (x, w, h, k) => { }, {});
  M.ornSpandrel = ornament(512, 512, (x, w, h, k) => { mirror(x, w, () => { shieldPath(x, w * .86, h * .16, h * .13, h * .2); x.fill(); curl(x, w * .8, h * .3, h * .07, 0, 1, 1.1, 6); curl(x, w * .7, h * .13, h * .075, 0, -1, 1.1, 6); curl(x, w * .9, h * .42, h * .06, 0, -1, 1.1, 5); curl(x, w * .58, h * .07, h * .045, 0, 1, 1, 5); leaf(x, w * .92, h * .52, 1.5, h * .16, 10); }); }, {});
  M.ornFrieze = ornament(512, 224, (x, w, h, k) => { for (let i = 0; i < 2; i++) { const X = (i + .5) * w / 2; shieldPath(x, X, h * .5, h * .42, h * .74); x.fill(); } x.lineWidth = h * .11; for (let i = -1; i < 2; i++) { x.beginPath(); x.moveTo((i + .66) * w / 2, h * .2); x.quadraticCurveTo((i + 1) * w / 2, h * .95, (i + 1.34) * w / 2, h * .2); x.stroke(); for (let j = 0; j < 7; j++) { const t = j / 6, X = (i + .66 + t * .68) * w / 2, Y = h * (.2 + .72 * 4 * t * (1 - t) * .56); leaf(x, X, Y, 1.2 + j * .2, h * .2, h * .07); } } }, {});
  M.ornShaft = ornament(512, 512, (x, w, h, k) => { for (let i = 0; i < 4; i++) { x.save(); x.translate(i * w / 4, 0); candelabrum(x, w / 4, h, 3, k); x.restore(); } }, { bump: 2.6 });
  M.capital = std({ color: '#c3923f', metalness: .9, roughness: .42, bumpScale: 5, bumpMap: texture(canvas(512, 192, (x, w, h) => { x.fillStyle = '#333'; x.fillRect(0, 0, w, h); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const X = (i + r * .5) * w / 8, H = h * (r ? .5 : .78); const g = x.createLinearGradient(0, h, 0, h - H); g.addColorStop(0, '#444'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.beginPath(); x.moveTo(X - 26, h); x.quadraticCurveTo(X - 34, h - H * .8, X, h - H); x.quadraticCurveTo(X + 34, h - H * .8, X + 26, h); x.fill(); x.fillStyle = '#222'; x.fillRect(X - 1.5, h - H * .85, 3, H * .8); } }), false) });
  M.flute = (() => { const c = canvas(512, 64, (x, w, h) => { for (let i = 0; i < 20; i++) { const X = i * w / 20, g = x.createLinearGradient(X, 0, X + w / 20, 0); g.addColorStop(0, '#fff'); g.addColorStop(.2, '#555'); g.addColorStop(.5, '#111'); g.addColorStop(.8, '#555'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(X, 0, w / 20, h); } }); const d = canvas(512, 64, (x, w, h) => { speckle(x, w, h, PINK[0], PINK[1], 2600); for (let i = 0; i < 20; i++) { x.fillStyle = 'rgba(20,6,6,.42)'; x.fillRect((i + .22) * w / 20, 0, w / 36, h); } }); return std({ map: texture(d), bumpMap: texture(c, false), bumpScale: 3, roughness: .36 }); })();
  M.keyGold = std({ metalness: .9, roughness: .38, color: '#d2a04a', map: texture(canvas(256, 128, (x, w, h) => { x.fillStyle = '#6e4a1c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff1c8'; key(x, w, h, 2, 13); x.fillStyle = '#fff1c8'; x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6); })) });
  M.ribbon = std({ metalness: .9, roughness: .36, color: '#d2a04a', map: (() => { const t = texture(canvas(256, 256, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7a5520'; x.lineWidth = 34; for (const o of [-256, 0, 256]) { x.beginPath(); x.moveTo(o, h); x.lineTo(o + w, 0); x.stroke(); } })); t.repeat.set(1 / .62, 1 / .5); return t; })() });
  await step(.36);
  // белокаменная резьба входов
  M.ornStone = ornament(512, 160, (x, w, h, k) => { rinceau(x, w, h, 4, k); x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6); }, { stone: 1 }); M.ornStonePil = ornament(160, 1024, (x, w, h, k) => { candelabrum(x, w, h, 8, k); x.lineWidth = 6; x.strokeRect(4, 4, w - 8, h - 8); }, { stone: 1 });
  M.ornStoneFrieze = ornament(768, 280, (x, w, h, k) => rinceau(x, w, h, 4, k), { stone: 1 }); M.ornBoss = ornament(192, 192, (x, w, h) => { rosette(x, w / 2, h / 2, w * .42, 8); x.lineWidth = 9; x.beginPath(); x.arc(w / 2, h / 2, w * .45, 0, TAU); x.stroke(); }, { stone: 1 });
  // узкая полоса у арки входа: розетки в кольцах и косые перья между ними, по фотографии с часовым. Счётчик случайных чисел возвращается, чтобы остальные рисунки не поменялись
  { const s0 = seed; M.ornStoneRos = ornament(180, 804, (x, w, h, k) => { for (let i = 0; i < 2; i++) { const s = h / 2, y = (i + .5) * s, r = w * .42; rosette(x, w / 2, y, r * .82, 8); x.lineWidth = 9 * (k || 1); x.beginPath(); x.arc(w / 2, y, r * .94, 0, TAU); x.stroke(); for (const o of [0, -h, h]) { const Y = y + s * .255 + o; for (const [dy, a, l, b] of [[0, 1.02, 1.12, .17], [.02, .80, .92, .13], [.17, .72, .62, .13], [.25, .42, .50, .11], [.31, .12, .38, .09]]) leaf(x, w * .09, Y + s * dy, a, w * l, w * b); } } x.lineWidth = 6; x.beginPath(); x.moveTo(4, 0); x.lineTo(4, h); x.moveTo(w - 4, 0); x.lineTo(w - 4, h); x.stroke(); }, { stone: 1, d: 4 }); seed = s0; }
  M.capStone = ornament(320, 288, (x, w, h) => { mirror(x, w, () => { curl(x, w * .86, h * .24, h * .15, Math.PI, -1, 1.3, 12); for (let i = 0; i < 3; i++) leaf(x, w * (.55 + i * .17), h * .97, -Math.PI / 2 + i * .14, h * (.62 - i * .1), 22); }); x.fillRect(0, 0, w, 16); x.fillRect(0, h - 12, w, 12); }, { stone: 1 });
  M.ornStone2 = ornament(256, 384, (x, w, h) => { x.save(); x.translate(w * .16, h * .22); horseman(x, w * .68); x.restore(); }, { stone: 1 });
  M.panel = std({ ...S, map: texture(canvas(384, 128, (x, w, h) => { speckle(x, w, h, STONE[0], STONE[1], 3000); x.lineWidth = 5; x.strokeStyle = 'rgba(96,78,52,.55)'; x.strokeRect(8, 8, w - 16, h - 16); x.strokeStyle = 'rgba(255,250,236,.8)'; x.strokeRect(13, 13, w - 26, h - 26); })) });
  await step(.46);
  // кровли: бронзовая черепица двух сортов, золочёная и зелёная, «в узор»
  const roofD = mr => (x, w, h) => { const n = 5; x.fillStyle = mr ? 'rgb(0,150,60)' : '#2c3b30'; x.fillRect(0, 0, w, h); const a = w / n, b = h / n; for (let j = -1; j <= n * 2; j++) for (let i = -1; i <= n; i++) { const X = (i + (j % 2 ? .5 : 0)) * a + a / 2, Y = j * b / 2, p = ((i + (j % 2 ? .5 : 0) + .5) / n + (j / 2) / n), q = ((i + (j % 2 ? .5 : 0) + .5) / n - (j / 2) / n), f = v => ((Math.round(v * n * 2) / 2) % n + n) % n, g = f(p) < .6 || f(q) < .6 || (Math.abs(f(p) - n / 2) < .8 && Math.abs(f(q) - n / 2) < .8); if (mr) x.fillStyle = g ? 'rgb(0,96,225)' : 'rgb(0,150,70)'; else { const v = rnd() * 16 - 8; x.fillStyle = g ? `rgb(${196 + v | 0},${146 + v | 0},${62 + v | 0})` : `rgb(${76 + v | 0},${108 + v | 0},${84 + v | 0})`; } x.beginPath(); x.moveTo(X, Y - b * .5); x.lineTo(X + a * .5, Y); x.lineTo(X, Y + b * .5); x.lineTo(X - a * .5, Y); x.closePath(); x.fill(); if (!mr) { x.lineWidth = 2; x.strokeStyle = 'rgba(16,18,12,.6)'; x.beginPath(); x.moveTo(X - a * .5, Y); x.lineTo(X, Y + b * .5); x.lineTo(X + a * .5, Y); x.stroke(); x.strokeStyle = 'rgba(255,246,210,.3)'; x.beginPath(); x.moveTo(X - a * .46, Y - 1); x.lineTo(X, Y - b * .46); x.lineTo(X + a * .46, Y - 1); x.stroke(); } } };
  { const a = texture(canvas(420, 520, roofD(0))), b = texture(canvas(420, 520, roofD(1), Q * .5), false); for (const t of [a, b]) t.repeat.set(1 / .72, 1 / .92); M.roof = std({ map: a, roughnessMap: b, metalnessMap: b, roughness: 1, metalness: 1, side: T.DoubleSide }); }
  const tentD = mr => (x, w, h) => { const gd = mr ? 'rgb(0,86,235)' : '#cf9c42', gl = mr ? 'rgb(0,86,235)' : '#f0cf85', en = mr ? 'rgb(0,80,40)' : '#1d3a2e', en2 = mr ? 'rgb(0,80,40)' : '#2f5a45'; x.fillStyle = en; x.fillRect(0, 0, w, h); for (let j = -1; j < 4; j++) for (let i = -1; i < 3; i++) { const X = (i + (j % 2 ? .5 : 0)) * w + (j % 2 ? 0 : w / 2) + (j % 2 ? w / 2 : 0), Y = j * h / 2 + h * .25, A = w / 2, Bq = h / 2; for (const [k, c] of [[1, gd], [.9, en], [.8, gd], [.76, en2]]) { x.fillStyle = c; x.beginPath(); x.moveTo(X, Y - Bq * k); for (const s of [1, -1]) { x.bezierCurveTo(X + s * A * .12 * k, Y - s * Bq * .62 * k, X + s * A * k, Y - s * Bq * .6 * k, X + s * A * k, Y); x.bezierCurveTo(X + s * A * k, Y + s * Bq * .6 * k, X + s * A * .12 * k, Y + s * Bq * .62 * k, X, Y + s * Bq * k); } x.closePath(); x.fill(); } for (const [k, c] of [[.56, gd], [.48, en], [.4, gd], [.24, en2], [.17, gl]]) { x.fillStyle = c; x.beginPath(); x.arc(X, Y, A * k, 0, TAU); x.fill(); } x.fillStyle = gl; for (let q = 0; q < 8; q++) { const a = q / 8 * TAU; x.beginPath(); x.arc(X + A * .32 * Math.cos(a), Y + A * .32 * Math.sin(a), A * .055, 0, TAU); x.fill(); } for (const s of [-1, 1]) { x.beginPath(); x.arc(X, Y + s * Bq * .72, A * .07, 0, TAU); x.fill(); } } };
  { const a = texture(canvas(384, 688, tentD(0))), b = texture(canvas(384, 688, tentD(1), Q * .5), false); M.tent = std({ map: a, roughnessMap: b, metalnessMap: b, roughness: 1, metalness: 1 }); }
  await step(.56);
  const MO = { roughness: .42, metalness: .08, side: T.DoubleSide };
  M.mosaicVault = std({ ...MO, map: texture(canvas(640, 960, (x, w, h) => { field(x, w, h, 160); for (const X of [-26, w - 26]) { x.save(); x.translate(X + 52, 0); x.rotate(Math.PI / 2); keyBand(x, 0, 0, h, 52, 14); x.restore(); } })) });
  M.mosaicWall = tile(canvas(512, 512, (x, w, h) => field(x, w, h, 128)), 1.3, 1.3, MO);
  M.mosaicKey = std({ ...MO, map: texture(canvas(256, 64, (x, w, h) => keyBand(x, 0, 0, w, h, 2))), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  await step(.62);
  { const n = 6, c = canvas(2304, 2304, () => {}), x = c.getContext('2d'), s = 384; x.scale(1, 1); for (let i = 0; i < 33; i++) { medallion(x, (i % n + .5) * s, (Math.floor(i / n) + .5) * s, s * .492, RULERS[i]); if (i % 6 === 5) await step(.62 + i / 33 * .2); } M.portraits = std({ roughness: .4, metalness: .06, map: texture(c, true, false), side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); M.portraits.userData.canvas = c; }
  { const D = domeRows(), lit = m => { m.emissive = new T.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = .16; return m; };
    M.dome = lit(std({ roughness: .4, metalness: .1, map: texture(canvas(512, 1408, domeSector(D))), side: T.DoubleSide })); M.dome.map.wrapT = T.ClampToEdgeWrapping; M.domeCrown = lit(std({ roughness: .4, metalness: .1, map: texture(canvas(1280, 1280, domeCrown), true, false), side: T.DoubleSide })); }
  M.pendentive = std({ roughness: .4, metalness: .15, map: texture(canvas(768, 768, eaglePendentive), true, false), side: T.DoubleSide });
  M.domeText = std({ roughness: .4, metalness: .1, side: T.DoubleSide, map: texture(canvas(4096, 114, (x, w, h) => { x.fillStyle = '#3f5f76'; x.fillRect(0, 0, w, h); x.fillStyle = MG; x.fillRect(0, 0, w, 7); x.fillRect(0, h - 7, w, 7); x.fillStyle = RED; x.fillRect(0, 9, w, 4); x.fillRect(0, h - 13, w, 4); const s = 74; x.font = `${s}px "Ruslan Display"`; x.textAlign = 'center'; x.fillStyle = '#ecd08a'; const cs = [...DOME], ws = cs.map(c => slavW(x, c, s)), k = w / ws.reduce((a, b) => a + b, 0); let X = 0; cs.forEach((c, i) => { X += ws[i] * k / 2; x.save(); x.translate(X, h * .74); x.scale(Math.min(k, 1.3), 1); slav(x, c, 0, 0, s); x.restore(); X += ws[i] * k / 2; }); }, Math.max(Q, .75)), true) });
  await step(.88);
  M.inscription = letters(880, 800, x => { x.textAlign = 'center'; for (const [t, y, s] of [['ИМПЕРАТОРУ', 230, 92], ['АЛЕКСАНДРУ II', 410, 116], ['ЛЮБОВІЮ НАРОДА', 570, 82]]) { x.font = `700 ${s}px "Old Standard TT",serif`; x.fillText(t, 440, y, 820); } });
  ['left', 'back', 'right'].forEach((k, i) => { M['frieze_' + k] = letters(4096, 52, x => { x.font = '700 47px "Old Standard TT",serif'; const cs = [...FRIEZE[i]], ws = cs.map(c => x.measureText(c).width), sum = ws.reduce((a, b) => a + b, 0), gap = (4040 - sum) / (cs.length - 1); let X = 28; x.textAlign = 'left'; cs.forEach((c, j) => { x.fillText(c, X, 39); X += ws[j] + gap; }); }, '#8a5c1e'); });
  M.crest = std({ color: '#d2a04a', metalness: .85, roughness: .4, side: T.DoubleSide, alphaTest: .45, map: texture(canvas(128, 136, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 7; x.fillRect(0, h - 16, w, 7); const P = (X, H, k) => { x.fillRect(X - 3, h - H, 6, H); for (const a of [-2.35, -1.95, -1.57, -1.19, -.79]) leaf(x, X, h - H * .62, a, H * .42 * k, 8 * k); x.beginPath(); x.arc(X, h - H * .5, 6, 0, TAU); x.fill(); }; P(w * .25, h * .96, 1); P(w * .75, h * .62, .8); for (const X of [.02, .5]) { x.beginPath(); x.arc(X * w + w * .23, h - 20, w * .2, Math.PI, 0); x.stroke(); } }), true) }); M.crest.map.wrapT = T.ClampToEdgeWrapping;
  const armsM = f => std({ color: '#d6a448', metalness: .85, roughness: .36, alphaTest: .4, side: T.DoubleSide, map: texture(canvas(256, 256, (x, w) => { x.fillStyle = x.strokeStyle = '#fff'; f(x, w); }), true, false) }); M.armsGeorge = armsM(horseman); M.armsGriffin = armsM(griffin);
  M.door = std({ metalness: .75, roughness: .45, map: texture(canvas(256, 420, (x, w, h) => { x.fillStyle = '#5a4326'; x.fillRect(0, 0, w, h); for (let j = 0; j < 20; j++) for (let i = 0; i < 12; i++) { const X = (i + .5) * w / 12, Y = (j + .5) * h / 20; if (i > 2 && i < 9 && (j > 3 && j < 9 || j > 10 && j < 16)) continue; x.fillStyle = '#2e2010'; x.fillRect(X - 7, Y - 7, 15, 15); x.fillStyle = '#a8803f'; x.fillRect(X - 6, Y - 6, 11, 11); x.fillStyle = '#d3a95c'; x.fillRect(X - 6, Y - 6, 5, 5); } for (const Y of [h * .325, h * .675]) { x.fillStyle = '#7c5d30'; x.fillRect(w * .27, Y - h * .115, w * .46, h * .23); x.strokeStyle = '#c69a4e'; x.lineWidth = 5; x.strokeRect(w * .27, Y - h * .115, w * .46, h * .23); x.beginPath(); x.arc(w / 2, Y, w * .17, 0, TAU); x.stroke(); x.fillStyle = '#c69a4e'; rosette(x, w / 2, Y, w * .13, 8); } }), true, false) });
  M.statue = std({ color: '#5a6452', metalness: .48, roughness: .47 });
  await step(.95); return M;
}
export { canvas, texture, speckle, blot, rnd, tile, std, leaf };
