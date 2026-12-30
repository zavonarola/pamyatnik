// Окружение памятника. Места зданий сняты с генерального плана в книге Султанова (рис. 2), сами здания условные: только объём.
import * as T from './three.module.min.js';
import { Builder, L, TALL } from './geometry.js';
import { tallLamp, gardenLamp } from './lamps.js';
import { np, cathedral, ivan, spasskaya, dome, palace, chudov, chAt, convent } from './kremlin.js';
import { bkd } from './bkd.js';
import { kremlinTowers, basil, elena } from './towers.js';
import { senateSquare, NIK, UGL, TRO, FOLK } from './senat.js';
import { post, pylons } from './post.js';

const TAU = Math.PI * 2, G0 = L.plaza;
let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;

/* ------------------------------------------------------------- рельеф */
export const BROW = [[447.5, 222.5], [436.5, 186.5], [410, 160], [330, 130], [132, 50], [60, 24], [19.6, 10.4], [-19.6, 10.4], [-57, 10], [-118, 41], [-147, 78], [-158, 115], [-174, 146], [-196, 160], [-204, 182], [-222, 280]];   // бровка холма, справа налево
/* ось стены замкнутым кольцом. Башни у реки и на западе по карте и по длинам прясел 1912 года: Благовещенская, Тайницкая, (сгиб), Безымянные, ..., Троицкая, места Комендантской, Оружейной, Боровицкой и Водовзводной */
export const WALL = [[373, 55.5], [192, 15], [160, -.5], [127, -16], [48, -57], [-2.7, -77], [-45, -107], [-108, -147.5], [-155, 14], [-172, 86], [-195, 172], [-163, 325], NIK, UGL, [23.6, 492.8], TRO, [329.2, 286.5], [453.8, 209.2], [496.2, 173.3], [494, 57.8], [373, 55.5]];
const WALL0 = [[330, 78], [205, 20], [173, 3], [127, -16], [48, -57], [-2.7, -77], [-45, -107], [-108, -147.5], [-155, 14], [-172, 86], [-195, 172], [-163, 325], NIK, UGL];      // прежняя линия: по ней когда-то расставлены деревья, и места их не меняются
const RB = [204.5, -47.7], RN = [.502, -.865];                   // берег Москвы-реки: точка и нормаль от Кремля
/* к западу берег заворачивает, точки с карты. Ломаная от востока к западу и насколько набережная заходит от неё к стене */
const BANK = [[-657.7, -548.3], RB, [256.4, -25.5], [404.8, 13.7], [556.3, 35.2], [790, 68.4]], QUAY = [34, 34, 34, 33, 24, 24], BNK = BANK.slice(1).map((q, i) => { const p = BANK[i], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); return [dz / l, -dx / l]; });
export const river = (x, z) => { let r = 1e9; for (let i = 0; i < BNK.length; i++) r = Math.min(r, (x - BANK[i + 1][0]) * BNK[i][0] + (z - BANK[i + 1][1]) * BNK[i][1]); return r; };
const shore = (i, d) => { const a = BNK[Math.max(0, i - 1)], b = BNK[Math.min(BNK.length - 1, i)], k = d / (1 + a[0] * b[0] + a[1] * b[1]); return [BANK[i][0] + (a[0] + b[0]) * k, BANK[i][1] + (a[1] + b[1]) * k]; };      // точка ломаной, отодвинутая поперёк реки на d
const NEAR = { i: 0, t: 0 };                                     // ближайшее звено последней ломаной и место на нём
function signed(P, x, z) {                                       // расстояние до ломаной, плюс снаружи холма
  let b = 1e9, s = 1, c = 0;
  for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez; if (d > b + 1e-7) continue; const q = dx * (z - az) - dz * (x - ax), k = q * q / l; if (d < b - 1e-7 || k > c) { b = d; c = k; s = q > 0 ? 1 : -1; NEAR.i = i; NEAR.t = t; } }      // у острого угла сторону решает то звено, от прямой которого точка дальше
  return Math.sqrt(b) * s;
}
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* у церкви Константина и Елены земля неровная: к северному крыльцу выше на 1,3 м, к алтарю на 0,6 (по чертежам фасадов и снимку 1883 года). x к западу от середины храма */
export const HILL = [-58.1, -15.52, -41.5]; const HN = [[-36, .9], [-20, 1.2], [-12, 1.3], [-4, 1.38], [4, 1.3], [8, 1.12], [12, .85], [17, .5], [21.7, .12], [27, .02], [38, -.1]], HS = [[-36, .6], [-20, .95], [-12.5, .65], [-7, .28], [-2, .12], [5, .06], [17, .0], [26, -.04], [38, -.15]];
const on = (T, u) => { let i = 0; while (i < T.length - 2 && u > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]], t = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
function lift(x, z, y) { const u = x - HILL[0], v = z - HILL[2]; if (u < -38 || u > 38 || v < -30 || v > 60) return y; const w = sm(-38, -20, u) * (1 - sm(27, 38, u)) * sm(-30, -15, v), t = sm(-6, 6.5, v); return Math.max(y, y + (HILL[1] + on(HS, u) * (1 - t) + on(HN, u) * t - y) * w); }
const meet = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / (k || 1); return Math.max(a, b) + h * h * k * .25; };      // склон плавно переходит в пригорок у церкви: раньше у подошвы оставался ров с отвесной стенкой до полутора метров
/* земля у подошвы стены снаружи: доля пути по участку ломаной и уровень. Уровень хода минус высота стены из таблицы Бартенева 1912 года */
const FOOTL = [...Array(7).fill([[0, -19.6], [1, -19.6]]), [[0, -19.6], [.3, -19.3], [.55, -18.0], [1, -13.9]], [[0, -13.9], [.5, -8.8], [1, -4.9]], [[0, -4.9], [.72, -2.6], [1, -2.6]], [[0, -2.6], [1, -2.8]], [[0, -2.8], [1, -3.2]], [[0, -3.2], [.5, -5.2], [1, -8.6]], [[0, -8.6], [.5, -10.4], [1, -7.6]], [[0, -7.6], [.5, -11.0], [1, -13.4]], [[0, -13.4], [1, -15.0]], [[0, -15.0], [.5, -13.4], [1, -9.2]], [[0, -9.2], [1, -15.0]], [[0, -15.0], [.5, -17.8], [.9, -19.6], [1, -19.6]], [[0, -19.6], [1, -19.6]]];
/* и внутри восточной стены, z вдоль неё к северу */
const EAST_IN = [[-60, -16.2], [6, -14.6], [21, -12.2], [52, -6.8], [80, -5.0], [93, -2.3], [112, -.785], [160, -.785]];
export function ground(x, z, side = 0) {                        // side: на самой оси стены спросить высоту внутри (-1) или снаружи (1)
  const d = signed(BROW, x, z); let y = d <= 0 ? G0 : d < 29.8 ? d < 20 ? G0 - d * (G0 - L.garden) / 29.8 : (b => meet(G0 - d * (G0 - L.garden) / 29.8, b, Math.min(.7, b - L.garden)))(lift(x, z, L.garden)) : lift(x, z, L.garden - (d - 29.8) * .006); if (d > 0 && d < 30 && z < -17.2 && x > -25 && x < 25) { const q = Math.abs(x); y = L.garden + (y - L.garden) * (q < 18.9 ? (z < -18.2 ? 0 : 1) : Math.max(sm(18.9, 24, q), sm(-19.2, -17.2, z))); }      // перед лицом памятника земля ровная до самого цоколя
  let w = signed(WALL, x, z); if (side) w = side * 1e-6;
  if (w <= 0 && x < -104 && z > -24 && z < 165) { const k = sm(-24, 40, z) * sm(104, 128, -x); if (k > 0 && d > 0) { const b = Math.max(0, -w - 2), t = d / (d + b + .01), e = G0 + (on(EAST_IN, z) - G0) * t; if (e > y) y += (e - y) * k; } }      // между бровкой и стеной ровный спуск вдоль стены, а не ров
  if (w > 0) { const out = on(FOOTL[NEAR.i], NEAR.t); y = out; const r = river(x, z); if (r > -26) y = out - 11 * sm(-26, -4, r); if (r > 108) y = -30.5 + 10.8 * sm(108, 132, r) + Math.max(0, r - 140) * .018; }
  return y;
}
/* план церкви для карты и для деревьев: к западу и к северу от середины четверика */
export const ELENA = [[-12.15, -3.22], [-8.83, -4.72], [-5.88, -4.72], [-5.88, -5.91], [-2.08, -5.91], [-2.08, -12.56], [2.54, -12.56], [2.54, -5.91], [5.88, -5.68], [17.4, -5.68], [17.4, -2.66], [21.88, -2.66], [21.88, 6.04], [5.88, 6.04], [2, 5.91], [2, 10.32], [-3.52, 10.32], [-3.52, 5.91], [-5.88, 5.91], [-5.88, 4.72], [-8.83, 4.72], [-12.15, 3.22]].map(([a, b]) => [HILL[0] + a, HILL[2] + b]);
/* дорожки у церкви и площадка перед западной дверью, от середины храма к западу и к северу: песок рисует elena.js, здесь по ним расставлены деревья */
export const WAYS = [[[47, -8.4], [40, -9.1], [34.2, -12.3], [29, -15.4], [22, -16.3], [10, -16.2], [-4, -16.1], [-10.2, -13.9], [-15, -10.2], [-17.9, -5.0], [-18.8, 1.6], [-18.9, 7.5], [-20, 12.5], [-22.5, 17]], [[36, 5], [28, 10.6], [20, 11.9], [13, 11.7], [7.6, 12.7], [3, 14.6], [-3, 15.2], [-9, 14.2], [-15, 13.8], [-20.5, 16.4], [-25, 20.6], [-31, 25]]];
export const APRON = [[21.6, 14], [21.6, -13.4], [28.9, -13.4], [29, -15], [34, -12], [39, -9], [39.6, -5.6], [37.6, -2.8], [40, .2], [44, 3.6], [49, 8], [52, 10.4], [52, 14]];
const near = (x, z) => { const u = x - HILL[0], v = z - HILL[2]; return u > -21 && u < 40 && v > -29 && v < 17; };
export const garden = (x, z) => signed(BROW, x, z) > .6 && signed(WALL, x, z) < -5.4;      // внизу, между бровкой и стеной
function terrain() {
  const ax = (a, b, fine, lim) => { const v = []; for (let q = 0; q <= lim; q += fine) v.push(q); let s = fine; while (v[v.length - 1] < b) { s *= 1.12; v.push(v[v.length - 1] + s); } let w = [0], n = fine; const u = []; for (let q = 0; q <= lim; q += fine) u.push(-q); s = fine; while (u[u.length - 1] > a) { s *= 1.12; u.push(u[u.length - 1] - s); } return [...u.slice(1).reverse(), ...v]; };
  const span = (a, b, st) => Array.from({ length: Math.round((b - a) / st) + 1 }, (_, i) => a + i * st), uniq = a => [...new Set(a.map(q => +q.toFixed(2)))].sort((p, q) => p - q);
  const xs = uniq([...ax(-520, 780, 1.6, 40), ...span(240, 520, 7), -18.8, -18.35, 18.35, 18.8, -4.5, 4.5, -10.9, 10.9, -14.9, 14.9, -15.3, 15.3, ...span(-200, -42, 2), ...span(42, 232, 2.4)]), zs = uniq([...ax(-620, 660, 1.6, 40), -18.5, -18.3, -17.9, -19.3, -19.42, 10.05, 10.35, 14.55, 14.2, ...span(-66, -42, 1.6), ...span(392, 592, 8), ...span(44, 300, 8)]);
  const P = [], N = [], C = [], U = [], I = [], V9 = [], W = xs.length, col = new T.Color(), c2 = new T.Color();
  const hid = (x, z) => (Math.abs(x) < 18.5 && z > -18.1 && z < 10.2) || (Math.abs(x) < 14.95 && z >= 10.2 && z < 14.4) || (Math.abs(x) < 4.6 && z > -19.36 && z <= -18.1);
  for (const z of zs) for (const x of xs) {
    const y = ground(x, z) - (hid(x, z) ? 2.6 : 0); P.push(x, y, z); U.push(x, z);
    const e = .6, sd = Math.abs(signed(WALL, x, z)) < 1.2 ? Math.sign(NEAR.i + 1 && signed(WALL, x, z)) || 1 : 0, nx = ground(x - e, z, sd) - ground(x + e, z, sd), nz = ground(x, z - e, sd) - ground(x, z + e, sd), l = Math.hypot(nx, 2 * e, nz); N.push(nx / l, 2 * e / l, nz / l);
    const d9 = signed(BROW, x, z), d = Math.abs(x) < 19.4 && z < -18.2 ? Math.max(d9, 30) : d9, w = signed(WALL, x, z), ni = NEAR.i, r = V9.push(w || -1e-6) && river(x, z), n = Math.sin(x * .21 + z * .13) * .5 + Math.sin(x * .07 - z * .11) * .5;
    if (w > 0) { col.set(r > 104 ? '#94906c' : '#a89f8c'); if (ni > 12 && ni < 19 && w < 48 && r < -36 && x < 518) { col.set('#7d8b48'); col.lerp(c2.set('#69793f'), .4 + .3 * n); } } /* вдоль западной стены Александровский сад */ else if (d <= .3) { col.set('#c9bea6'); col.lerp(c2.set('#b8ab90'), .3 + .3 * n); } else if (d < 29.6) { col.set('#7a8748'); col.lerp(c2.set('#98955a'), .25 + .25 * n); } else if (x < HILL[0] + 24 ? x < HILL[0] - 19 && d > 33 && d < 41 + n : d < 43 + n * 1.5) col.set('#cbbd9c'); else { col.set('#7d8b48'); col.lerp(c2.set('#69793f'), .4 + .3 * n); const p = Math.abs(d - 62 - Math.sin(x * .03) * 5 - (near(x, z) ? 1e3 : 0)); if (p < 2.4) col.set('#c4b694'); }
    C.push(col.r, col.g, col.b);
  }
  /* клетку под стеной режет её ось: внутри земля доходит до оси на своём уровне, снаружи на своём, перепад прячется в толще стены */
  const mid = (a, b, side) => { const t = V9[a] / (V9[a] - V9[b]), o = side * V9[a] > 0 ? a : b, x = P[a * 3] + (P[b * 3] - P[a * 3]) * t, z = P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * t; P.push(x, ground(x, z, side), z); U.push(x, z); N.push(N[o * 3], N[o * 3 + 1], N[o * 3 + 2]); C.push(C[o * 3], C[o * 3 + 1], C[o * 3 + 2]); return P.length / 3 - 1; };
  const tri = (a, b, c) => { const s = [a, b, c].map(i => V9[i] > 0 ? 1 : -1); if (s[0] === s[1] && s[1] === s[2]) { I.push(a, b, c); return; } while (s[0] === s[1] || s[0] === s[2]) { [a, b, c] = [b, c, a]; s.push(s.shift()); } const q = s[0]; I.push(a, mid(a, b, q), mid(a, c, q)); const e = mid(a, b, -q), f = mid(a, c, -q); I.push(b, c, f, b, f, e); };      // a один по свою сторону
  for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < W; i++) { const a = j * W + i; tri(a, a + W, a + 1); tri(a + 1, a + W, a + W + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

/* ------------------------------------------------------------- здания */
function onion(B, m, x, y, z, r, seg = 16) {                      // луковица с крестом
  B.lathe(m, x, z, [[r * .8, y], [r * .98, y + r * .22], [r * 1.12, y + r * .6], [r * 1.08, y + r * .95], [r * .8, y + r * 1.35], [r * .42, y + r * 1.7], [r * .16, y + r * 2.0], [.06, y + r * 2.3]], seg, { smooth: 1, seg: 40 });
  const h = r * .95 + .8, Y = y + r * 2.3, t = Math.max(.09, r * .035); B.box('cGold', x - t, x + t, Y - .2, Y + h, z - t, z + t, { seg: 9 }); B.box('cGold', x - h * .3, x + h * .3, Y + h * .55, Y + h * .55 + t * 2, z - t, z + t, { seg: 9 }); B.box('cGold', x - h * .16, x + h * .16, Y + h * .78, Y + h * .78 + t * 1.6, z - t, z + t, { seg: 9 });
}
export const FOOT = [];                                           // контуры домов на плацу: сквозь них не пройти
function block(B, m, pts, y0, y1, roof, rh = 3) {                 // дом по контуру с окнами и вальмовой кровлей
  if (y0 === G0) FOOT.push(pts);   B.prism(m, pts, y0, y1, { seg: 200, top: roof }); const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], s = (a, k) => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k], e = 1.02, o = a => [c[0] + (a[0] - c[0]) * e, c[1] + (a[1] - c[1]) * e], P = o(p), R = o(q), p1 = s(p, .28), q1 = s(q, .28), n = [q[1] - p[1], 0, p[0] - q[0]], sg = Math.sign(n[0] * (p[0] - c[0]) + n[2] * (p[1] - c[1])) || 1; if (rh) B.quad(roof, [P[0], y1, P[1]], [R[0], y1, R[1]], [q1[0], y1 + rh, q1[1]], [p1[0], y1 + rh, p1[1]], [n[0] * sg, Math.hypot(n[0], n[2]) * .6, n[2] * sg], { seg: 200 }); });
  if (rh) { const t = pts.map(p => [p[0] + (c[0] - p[0]) * .28, p[1] + (c[1] - p[1]) * .28]); B.prism(roof, t, y1 + rh - .05, y1 + rh, { seg: 200 }); }
}
const rect = (cx, cz, w, d, a) => { const c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [cx + u * w / 2 * c - v * d / 2 * s, cz + u * w / 2 * s + v * d / 2 * c]); };
function church(B, x, y, z, w, h, r, m, a = .3) {                  // пятиглавый собор
  block(B, 'cWhite', rect(x, z, w * 1.25, w, a), y, y + h, 'cGreen', 1.4); const c = Math.cos(a), s = Math.sin(a), D = (u, v, k, R, mm) => { const X = x + u * c - v * s, Z = z + u * s + v * c; B.lathe('cWhite', X, Z, [[R * .82, y + h], [R * .82, y + h + k]], 14, { seg: 40 }); onion(B, mm, X, y + h + k, Z, R); };
  D(0, 0, r * 2, r, m); for (const u of [-1, 1]) for (const v of [-1, 1]) D(u * w * .36, v * w * .3, r * 1.25, r * .62, m === 'cGold' ? 'cGold' : 'cSilver');
}

function walls(B) {                                              // сами стены в steny.js, здесь башни
  kremlinTowers(B); { const i = FOOT.length; spasskaya(B, FOOT, -195, 172, { a: Math.PI / 2 - .35 }); for (let j = i; j < FOOT.length; j++) FOOT[j].tag = 'spasskaya'; }
}

export const across = (a, d) => [RB[0] + RN[0] * d + RN[1] * a, RB[1] + RN[1] * d - RN[0] * a];   // a вдоль берега к востоку, d поперёк реки
function banks(B) {                                              // набережные: полоса мостовой и каменная стенка
  const y = -19.45; for (let i = 0; i + 1 < BANK.length; i++) for (const [a, b, e, s] of [[-QUAY[i], 0, 0, 1], [104, 142, 104, -1]]) { const p = (k, d, h) => { const q = shore(k, d); return [q[0], h, q[1]]; }, a1 = s > 0 ? -QUAY[i + 1] : a; B.quad('cQuay', p(i, a, y), p(i + 1, a1, y), p(i + 1, b, y), p(i, b, y), [0, 1, 0], { seg: 60 }); B.quad('cStone', p(i, e, y - 7), p(i + 1, e, y - 7), p(i + 1, e, y), p(i, e, y), [BNK[i][0] * s, 0, BNK[i][1] * s], { seg: 60 }); }
}
export function waterGeo() {                                     // гладь реки между берегами, рябь вдоль течения
  const P = [], N = [], U = [], I = []; let l = 0; BANK.forEach((p, i) => { if (i) l += Math.hypot(p[0] - BANK[i - 1][0], p[1] - BANK[i - 1][1]); for (const d of [-7, 111]) { const q = shore(i, d); P.push(q[0], 0, q[1]); N.push(0, 1, 0); U.push(l / 1800, (d + 7) / 118); } if (i) { const k = i * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
function houses(B) {                                             // Замоскворечье: дома и колокольни
  const cols = ['hA', 'hB', 'hC', 'hD'];
  for (let i = 0; i < 420; i++) { const a = -210 + rnd() * 900, d = 124 + Math.pow(rnd(), .75) * 330, [x, z] = across(a, d); const w = 9 + rnd() * 16, q = 8 + rnd() * 9, h = 5 + rnd() * 9, y = ground(x, z) - .5, an = Math.atan2(-RN[0], RN[1]) + (rnd() - .5) * .25, rh = 1.6 + rnd() * 1.6; if (river(x, z) > 126) block(B, cols[i % 4], rect(x, z, w, q, an), y, y + h, i % 3 ? 'hR' : 'cGreen', rh); }
  for (let i = 0; i < 9; i++) { const a = -120 + i * 82 + rnd() * 26, d = 150 + rnd() * 170, [x, z] = across(a, d), y = ground(x, z), r = 2 + rnd(); if (river(x, z) < 130) continue; np(B, i % 2 ? 'cWhite' : 'hB', x, z, [[3.2, y], [3.2, y + 15], [2.5, y + 15.5], [2.5, y + 24], [2, y + 24.5], [2, y + 30]], 4, .4); B.lathe('cGold', x, z, [[1.6, y + 30], [.9, y + 34], [.12, y + 41]], 8, { seg: 40 }); block(B, i % 2 ? 'cWhite' : 'hB', rect(x - 13, z - 7, 18, 12, .5), y, y + 10, 'cGreen', 1); B.lathe('cWhite', x - 13, z - 7, [[r * .8, y + 11], [r * .8, y + 15]], 10, { seg: 40 }); onion(B, i % 3 ? 'cGreen' : 'cGold', x - 13, y + 15, z - 7, r); }
}

/* --------------------------------------------------- деревья и люди */
let TREES = null; export const treeSpots = () => TREES ||= plant();       // один и тот же список и для рисунка, и для столкновений
function plant() { const t = []; for (let i = 0; i < 900 && t.length < 120; i++) { const x = -150 + rnd() * 330, z = -150 + rnd() * 190, d = signed(BROW, x, z), w = signed(WALL0, x, z); if (d < 46 || w > -6 || Math.abs(d - 62) < 6) continue; if (Math.hypot(x + 66, z + 35) < 26) continue; if (Math.abs(x) < 24 && d < 60) continue; if (t.some(p => Math.hypot(p[0] - x, p[1] - z) < 6)) continue; t.push([x, z, .75 + rnd() * .6, rnd() * 6]); }
  for (const x of [-34, -27, -12, -4, 5, 13, 28, 36]) t.push([x, -36 - Math.abs(x) * .1, .33 + rnd() * .06, x]);
  for (let i = t.length; i--;) if (t[i][0] < HILL[0] + 45 && t[i][0] !== -12) t.splice(i, 1);      // у церкви и восточнее на снимках 1898, 1904 и 1905 годов открытый газон с молодыми саженцами, большие деревья только на склоне к северу от неё
  let q = 19; const r = () => (q = q * 16807 % 2147483647) / 2147483647, [hx, , hz] = HILL, own = (a, b, s) => t.push([hx + a, hz + b, s, a * 1.7 + b]), W0 = WAYS[0], way = (a, b) => Math.min(...WAYS.map((w, i) => Math.abs(signed(w, a, b)) - i * 1.2));
  for (const [a, b, s] of [[20.4, -14.7, .42], [16, -14.7, .44], [12, -14.7, .47], [7.2, -14.7, .43], [3.4, -14.8, .48], [-3.2, -14.6, .46], [-8.2, -12.6, .42], [20.7, 18.2, .60], [16.1, 17.7, .56], [10.6, 17.7, .52], [6.9, 18.0, .50], [25.6, 20.6, .62], [31, 21.8, .58]]) own(a, b, s);
  const L = []; for (let k = 3; k < 12; k++) { const [p, e] = [W0[k], W0[k + 1]], l = Math.hypot(e[0] - p[0], e[1] - p[1]), n = Math.max(1, Math.round(l / 7)); for (let i = 0; i < n; i++) { const f = (i + .5) / n; L.push([p[0] + (e[0] - p[0]) * f + (e[1] - p[1]) / l * 3.5 * -1, p[1] + (e[1] - p[1]) * f + (e[0] - p[0]) / l * 3.5]); } }
  const row = L.length; for (let b = 8; b > -96; b -= 12.5) for (let a = 41; a > -84; a -= 12.5) L.push([a + r() * 6 - 3, b + r() * 6 - 3]);
  const done = []; for (const [i, [a, b]] of L.entries()) { const x = hx + a, z = hz + b, d = signed(BROW, x, z), s = (i < row ? .34 : .28) + r() * .09; if (d < 45 || signed(WALL0, x, z) > -6 || way(a, b) < 3 || inside(APRON, a, b) || (a > -18 && a < 31 && b > -15.6) || Math.abs(d - 62 - Math.sin(x * .03) * 5) < 3.6 || done.some(p => Math.hypot(p[0] - a, p[1] - b) < 5.6) || t.some(p => Math.hypot(p[0] - x, p[1] - z) < 5)) continue; done.push([a, b]); own(a, b, s); }
  for (const [u, v, k] of [[27, 46, .92], [33, 55, .85], [40, 59, .7], [24, 38, .75], [79, 18, .8], [84, 29, .72], [86.5, 34.5, .62], [93, 45.5, .40], [96.5, 43, .44], [100.5, 45.5, .40], [97.5, 48, .37], [91.5, 74, .5], [95.5, 78, .46]]) t.push([...chAt(u, v), k, u]);      // двор Чудова монастыря: на снимках 1897 и 1900-х годов у келий большие деревья, у собора молодой палисадник
  for (const [u, v, k] of [[121.5, -25.5, .62], [127.5, -21.0, .85], [123.0, -17.5, .74], [131.5, -16.0, .70], [118.5, -12.0, .82], [126.5, -9.5, .66]]) t.push([...chAt(u, v), k, v]);      // сад у Николаевского дворца за решёткой: деревья со снимков 1884 и 1900-х годов
  for (const p of t) for (let k = 0; k < 6 && Math.abs(p[0]) < 260; k++) { const w = signed(WALL, p[0], p[1]); if (w < -6.3 || w > 3) break; const gx = signed(WALL, p[0] + .2, p[1]) - w, gz = signed(WALL, p[0], p[1] + .2) - w, l = Math.hypot(gx, gz) || 1; p[0] -= gx / l * (w + 6.5); p[1] -= gz / l * (w + 6.5); }      // от стены не ближе шести метров
  return t; }
const inside = (P, a, b) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > b) !== (P[j][1] > b) && a < (P[j][0] - P[i][0]) * (b - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export function treeGeometry(n1 = 10, n2 = 7) {
  const B = new Builder(); np(B, 'trunk', 0, 0, [[.24, -.5], [.16, 3.2], [.1, 5]], 6, 0);
  const b = [[0, 6.2, 0, 2.5], [1.5, 5.2, .6, 1.8], [-1.4, 5.4, -.6, 1.9], [.2, 5, 1.5, 1.7], [-.3, 4.9, -1.5, 1.7], [.4, 7.9, .1, 1.6]]; const w = (a, q, r) => 1 + .13 * Math.sin(a * 5 + r) * Math.cos(q * 6 + r * 2);
  for (const [x, y, z, r] of b) B.patch('leaves', n1, n2, (s, t) => { const a = s * TAU, q = Math.PI * (t - .5), k = r * w(a, q, r * 9), n = [Math.cos(a) * Math.cos(q), Math.sin(q), Math.sin(a) * Math.cos(q)]; return { p: [x + n[0] * k, y + n[1] * k * .85, z + n[2] * k], n, uv: [s * 3, t * 2] }; }); return B.geometries();
}
function man(B, x, y, z, a, o = {}) {                            // фигуры для масштаба, рост 1,72 м
  const c = Math.cos(a), s = Math.sin(a), C = o.c || 'pDark', k = o.k || 1, A = (u, v, w) => [x + (u * c + w * s) * k, y + v * k, z + (-u * s + w * c) * k], tube = (m, p, r, q = 8, h = 1) => { for (let i = 0; i + 1 < p.length; i++) B.patch(m, q, 1, (S, t) => { const f = S * TAU, R = [r[i][0] + (r[i + 1][0] - r[i][0]) * t, r[i][1] + (r[i + 1][1] - r[i][1]) * t], P = p[i].map((h, j) => h + (p[i + 1][j] - h) * t), n = [Math.cos(f), 0, Math.sin(f)], N = A(n[0], 0, n[2]), O = A(0, 0, 0); return { p: A(P[0] + R[0] * n[0], P[1], P[2] + R[1] * n[2]), n: [h * (N[0] - O[0]) / k, h * .12, h * (N[2] - O[2]) / k] }; }); }, lid = (m, v, a, b) => tube(m, [[0, v, 0], [0, v + .001, 0]], [[0, 0], [a, b]], 12, -1), ball = (m, u, v, w, r) => { const p = A(u, v, w); B.ball(m, ...p, r * k, 8, 1.12); };
  const shoe = (u, w0, l) => B.patch('pShoe', 10, 4, (S, t) => { const f = S * TAU, q = t * Math.PI / 2, a = Math.cos(f) * Math.cos(q), b = Math.sin(q), e = Math.sin(f) * Math.cos(q), O = A(0, 0, 0), N = A(a, b, e * .45); return { p: A(u + .052 * a, -.02 + .105 * b, w0 + l * e), n: [(N[0] - O[0]) / k, (N[1] - O[1]) / k, (N[2] - O[2]) / k] }; });      // ботинок стоит подошвой на земле
  if (o.w) { tube(C, [[0, -.05, 0], [0, .5, 0], [0, .98, 0], [0, 1.04, 0]], [[.37, .41], [.25, .28], [.13, .12], [.125, .11]], 12); tube(o.c2 || C, [[0, 1.03, 0], [0, 1.25, 0], [0, 1.4, 0], [0, 1.46, 0]], [[.13, .11], [.18, .13], [.16, .1], [.05, .05]], 10); for (const e of [-1, 1]) { tube(o.c2 || C, [[e * .24, .95, .06], [e * .25, 1.18, .02], [e * .19, 1.38, 0]], [[.035, .035], [.07, .07], [.075, .075]], 6); ball(o.c2 || C, e * .19, 1.385, 0, .076); ball('pSkin', e * .24, .93, .06, .042); } ball('pSkin', 0, 1.56, .01, .095); ball('pHair', 0, 1.6, -.03, .1); tube('pStraw', [[0, 1.64, 0], [0, 1.655, 0], [0, 1.66, 0], [0, 1.74, 0], [0, 1.745, 0]], [[.21, .22], [.21, .22], [.1, .1], [.085, .085], [0, 0]], 12); lid('pStraw', 1.64, .21, .22); if (o.u) { tube('pStraw', [[.3, 1.915, .1], [.3, 2.045, .1], [.3, 2.155, .1]], [[.46, .46], [.32, .32], [.01, .01]], 10, -1); tube('pStraw', [[.3, 1.92, .1], [.3, 2.05, .1], [.3, 2.16, .1]], [[.46, .46], [.32, .32], [.01, .01]], 10); B.rod('pDark', A(.3, 1.02, .1), A(.3, 2.2, .1), .012 * k, 4); } }
  else { for (const e of [-1, 1]) { shoe(e * .1, .055, .14); tube('pTrous', [[e * .1, .03, .015], [e * .1, .75, 0]], [[.066, .082], [.09, .1]], 8); } tube(C, [[0, .58, 0], [0, 1.0, 0], [0, 1.3, 0], [0, 1.45, 0], [0, 1.5, 0]], [[.21, .17], [.185, .14], [.215, .14], [.16, .1], [.05, .05]], 10); lid(C, .585, .21, .17); for (const e of [-1, 1]) tube(C, [[e * .25, .82, .05], [e * .27, 1.12, .0], [e * .2, 1.42, 0]], [[.05, .05], [.06, .06], [.06, .06]], 6); for (const e of [-1, 1]) { ball(C, e * .2, 1.42, 0, .062); ball('pSkin', e * .25, .79, .05, .046); } ball('pSkin', 0, 1.6, .01, .1); if (!o.bare) { if (o.cap) tube(C, [[0, 1.66, 0], [0, 1.72, 0], [0, 1.74, 0]], [[.11, .13], [.12, .13], [0, 0]], 10); else tube('pDark', [[0, 1.67, 0], [0, 1.68, 0], [0, 1.685, 0], [0, 1.79, 0], [0, 1.81, 0]], [[.17, .18], [.17, .18], [.105, .115], [.1, .11], [0, 0]], 12); lid(o.cap ? C : 'pDark', o.cap ? 1.66 : 1.67, o.cap ? .11 : .17, o.cap ? .13 : .18); } else ball('pHair', 0, 1.64, -.03, .1); }
}
function people(B) {
  man(B, -1.2, 0, 11.4, Math.PI, { bare: 1 }); man(B, -.35, 0, 11.6, 2.9, { w: 1, c: 'pBlue', c2: 'pLight' }); man(B, 6.9, 0, 9.4, 3.9, {}); man(B, 7.8, 0, 9.2, 4.1, { w: 1, c: 'pRose', c2: 'pLight', u: 1 }); man(B, 7.3, 0, 8.6, 3.8, { w: 1, c: 'pLight', k: .68 });
  man(B, -6.8, 0, -7.2, .7, { c: 'pBrown' }); man(B, -4.6, G0, 21.5, 2.9, { c: 'pBrown', cap: 1 }); man(B, 3.6, G0, 24, 3.3, {}); man(B, 4.4, G0, 24.3, 3.2, { w: 1, c: 'pBrown', c2: 'pBlue', u: 1 }); man(B, -14, G0, 21, 2.6, { c: 'pGreen', cap: 1 });
  man(B, 12.9, .0, 1.4, 1.5, { c: 'pBrown', bare: 1 }); man(B, -2.2, ground(-2.2, -24.5), -24.5, .2, {}); man(B, -1.3, ground(-1.3, -24.7), -24.7, .1, { w: 1, c: 'pBlue', c2: 'pLight' }); man(B, 16.4, L.land1, -3.4, 1.9, { c: 'pBrown', cap: 1 }); man(B, 24, G0, 13.6, 2.6, {}); for (const [x, z, a, o] of FOLK) man(B, x, G0, z, a, o);
}
export const FENCE = [[[18.96, 10.68], [60, 24.6], [100, 38.6], [132, 51], [206, 81]], [[-18.96, 11.01], [-57, 10.6], [-90, 27], [-117.5, 41.7], [-146, 78.3], [-157, 115.2], [-173, 146.6], [-188, 156.5]]];
function fence(B) {                                              // решётка вдоль бровки: каменный цоколь и железо
  for (const P of FENCE) for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.4), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [-d[1], d[0]]; const pt = (t, k) => [a[0] + d[0] * t + o[0] * k, a[1] + d[1] * t + o[1] * k];
    B.prism('sandstone', [pt(0, -.2), pt(l, -.2), pt(l, .2), pt(0, .2)], G0 - 1.4, G0 + .32, { seg: 3 }); B.quad('fence', [a[0], G0 + .32, a[1]], [b[0], G0 + .32, b[1]], [b[0], G0 + 1.42, b[1]], [a[0], G0 + 1.42, a[1]], [o[0], 0, o[1]], { uv: [[0, 0], [n, 0], [n, 1], [0, 1]], seg: 60 }); for (let k = 0; k <= n; k++) { const p = pt(l * k / n, 0); B.rod('iron', [p[0], G0 + .3, p[1]], [p[0], G0 + 1.55, p[1]], .035, 5); } }
}

/* Архангельский собор простыми объёмами; подробный в arh.js, числа те же */
export const arAt = (s, w) => [145.597 - .44305 * s + .8965 * w, 96.681 + .8965 * s + .44305 * w];
function archangel(B) {
  const W = 'cWhite', K = 'cGreen', o = { seg: 60 }, M = p => p.map(q => arAt(...q)), R = (s0, s1, w0, w1) => M([[s0, w0], [s0, w1], [s1, w1], [s1, w0]]), bx = (a, b, c, d, h, top = K) => B.prism(W, R(a, b, c, d), G0, G0 + h, { ...o, top });
  FOOT.push(M([[11.7, 13.05], [11.7, -.95], [14.75, -.95], [14.75, -8.95], [11.7, -8.95], [11.7, -13.05], [10.6, -13.05], [10.6, -17.3], [9.7, -19.5], [7.5, -20.4], [5.3, -19.5], [4.4, -17.3], [4.35, -14.4], [3.2, -15.7], [1.7, -16.7], [0, -17], [-1.7, -16.7], [-3.2, -15.7], [-4.2, -14.2], [-4.5, -14.2], [-4.5, -17.2], [-5.5, -19.6], [-8.1, -20.65], [-10.7, -19.6], [-11.7, -17.8], [-17.7, -17.8], [-17.7, -13.4], [-17.95, -13.4], [-17.95, -6.45], [-17.1, -6.4], [-17.1, -3.85], [-17.95, -3.8], [-17.95, 3.6], [-20.2, 3.6], [-20.2, 13.55], [-11.7, 13.55], [-11.7, 13.05], [-2.85, 13.05], [-2.85, 9.95], [2.85, 9.95], [2.85, 13.05]]));
  const yard = M([[8.1, -21.15], [-10, -21.2], [-12.2, -20.85], [-14.2, -20.5], [-17.7, -18.4], [-17.7, -17.8], [-11.7, -17.8], [-8.1, -20.65], [-4.5, -17], [4.4, -17.3], [7.5, -20.4]]); yard.hid = true; FOOT.push(yard);      // дворик за частоколом у апсид
  for (const p of [[[5.1, 13.05], [5.1, 17.55], [-5.25, 17.55], [-5.25, 13.05], [-2.85, 13.05], [-2.85, 9.95], [2.85, 9.95], [2.85, 13.05]], [[10.6, -14.2], [12.45, -14.2], [12.45, -16.8], [10.6, -16.8]], [[-17.1, -3.1], [-17.1, -6.85], [-19.15, -6.85], [-19.15, -3.1]]]) { const q = M(p); q.free3 = true; FOOT.push(q); }      // ступени: по ним ходят, когда загрузился подробный
  cathedral(B, [], 145.597, 96.681, .459, { u: 26.4, v: 23.6, h: 17.1, tiers: 2, bays: [4.8, 6.5, 5.7, 5.5, 3.9], ends: [7.3, 9, 7.3], rise: 4.6, roof: K, small: 'cSilver', apses: [[0, 4.2, 12.4]], domes: [[-5.15, 0, 4.47, 9.95, 1], [1.65, 7.2, 2.95, 8.35, 0, 1], [1.65, -7.2, 2.95, 8.35, 0, 1], [-10.3, 7.2, 2.62, 8, 0, 1], [-10.3, -7.2, 2.62, 8, 0, 1]] });
  bx(-20.2, -11.7, 3.6, 13.55, 9.5); bx(-17.9, -11.7, -13.4, 3.6, 10.2); bx(-17.7, -11.2, -17.8, -13.4, 6.4, W); bx(11.7, 14.75, -8.95, -.95, 10.2); bx(4.4, 10.6, -17.3, -13, 5.7); bx(-11.6, -4.5, -17, -13, 6.1);
  for (const [s, w, r, h, t] of [[7.5, -17.3, 3.15, 5.7, 9.1], [-8.1, -17, 3.6, 6.1, 7.6]]) { const p = arAt(s, w); B.lathe(W, p[0], p[1], [[r, G0], [r, G0 + h]], 18, o); B.lathe(K, p[0], p[1], [[r + .25, G0 + h], [.1, G0 + t]], 18, o); }
}
/* Грановитая палата с Красным крыльцом простыми объёмами; подробная в gran.js, числа те же */
const grAt = (s, w) => [169.426 - .37207 * s + .94121 * w, 143.376 + 1.03665 * s + .33782 * w];      // вдоль фасада всё растянуто в 1,1014 раза, см. gran.js
function chamber(B) {
  const V = (s, w, h) => { const p = grAt(s, w); return [p[0], G0 + h, p[1]]; }, R = (s0, s1, w0, w1) => [grAt(s0, w0), grAt(s0, w1), grAt(s1, w1), grAt(s1, w0)], o = { seg: 60 }, E = [-.94121, 0, -.33782], S = [.33782, 0, -.94121], up = [0, 1, 0]; FOOT.push(R(0, 22.2, 0, 40)); const P = R(-7.25, 0, -.3, 29.9); P.free1 = P.lost = true; FOOT.push(P);
  B.prism('gr0w', R(0, 22.2, 0, 40), G0, G0 + 16.6, { seg: 60 }); const e = .8, y = 16.6, z = 20.9, m = 11.1; B.quad('gr0r', V(-e, -e, y), V(23, -e, y), V(m, 11, z), V(m, 11, z), [E[0], 2.4, E[2]], o); B.quad('gr0r', V(-e, 42.8, y), V(-e, -e, y), V(m, 11, z), V(m, 31, z), [S[0], 2.4, S[2]], o); B.quad('gr0r', V(23, -e, y), V(23, 42.8, y), V(m, 31, z), V(m, 11, z), [-S[0], 2.4, -S[2]], o); B.quad('gr0r', V(23, 42.8, y), V(-e, 42.8, y), V(m, 31, z), V(m, 31, z), [-E[0], 2.4, -E[2]], o); B.quad('gr0r', V(-e, -e, y - .02), V(23, -e, y - .02), V(23, 42.8, y - .02), V(-e, 42.8, y - .02), [0, -1, 0], o);
  const we = (a, h, y0, y1) => B.quad('gr0k', V(a - h, -.03, y0), V(a + h, -.03, y0), V(a + h, -.03, y1), V(a - h, -.03, y1), E, o), ws = (a, h, y0, y1) => B.quad('gr0k', V(-.03, a - h, y0), V(-.03, a + h, y0), V(-.03, a + h, y1), V(-.03, a - h, y1), S, o); for (const a of [2.83, 8.3, 13.77, 19.24]) { we(a, .87, 6.87, 9.55); we(a, .86, 0, 2.75); } for (const a of [5.98, 16.55]) we(a, .58, 10.92, 12.7); for (const a of [3.85, 9.4, 14.95, 20.15]) ws(a, .87, 6.87, 9.55); ws(24.55, .78, 5.37, 8.5);
  const L = [[7.35, .75], [9.95, 1.87], [11.95, 1.87], [15.95, 3.55], [17.65, 3.55], [21.97, 5.37], [30, 5.37]]; for (let i = 0; i + 1 < L.length; i++) { const [a, p] = L[i], [b, q] = L[i + 1]; B.quad('gr0s', V(-6.7, a, p), V(0, a, p), V(0, b, q), V(-6.7, b, q), up, o); for (const [s, k, d] of [[-7.2, S, 0], [-6.7, S.map(v => -v), 0]]) B.quad('gr0w', V(s, a, d), V(s, b, d), V(s, b, q + 1), V(s, a, p + 1), k, o); B.quad('gr0s', V(-7.2, a, p + 1), V(-6.7, a, p + 1), V(-6.7, b, q + 1), V(-7.2, b, q + 1), up, o); }
  B.prism('gr0s', R(-6.8, 0, .1, 7.35), G0, G0 + .75, o); for (const [a, b, c, d] of [[-6.8, -5.4, .1, 1.5], [-.8, 0, .1, 1.15], [-6.8, -5.75, 6.1, 7.35]]) B.prism('gr0w', R(a, b, c, d), G0, G0 + 5.7, o); for (const [a, b, c, d] of [[-6.8, 0, .1, 1.15], [-6.8, -5.75, .1, 7.35]]) B.prism('gr0w', R(a, b, c, d), G0 + 4.4, G0 + 5.7, { ...o, bottom: 1 });
}
/* Благовещенский собор простыми объёмами; подробный в blag.js, числа те же */
const blAt = (s, w) => [200.5 - .33047 * s + .94382 * w, 111.3 + .94382 * s + .33047 * w];
function annunciation(B) {
  const W = 'cWhite', K = 'cGreen', o = { seg: 60 }, R = (s0, s1, w0, w1) => [blAt(s0, w0), blAt(s0, w1), blAt(s1, w1), blAt(s1, w0)], main = [[12.3, 10.1], [12.3, -7.74], [12.95, -7.74], [12.95, -9.7], [11.95, -9.7], [11.95, -8.75], [8.72, -8.75], [8.72, -9.7], [7.66, -9.7], [6.9, -10.15], [6.08, -10.3], [5.2, -10.13], [4.43, -9.7], [3.94, -10.28], [3, -10.95], [1.69, -11.22], [.4, -10.95], [-.55, -10.3], [-1.05, -9.85], [-1.7, -10.17], [-2.45, -10.3], [-3.2, -10.17], [-3.8, -9.85], [-3.82, -10.8], [-10.25, -10.8], [-10.25, -7.1], [-14.3, -7.1], [-14.3, 10.1]].map(p => blAt(...p)), porch = R(-14.3, -10.25, -14.6, -7.1);
  FOOT.push(main); porch.free2 = porch.lost = true; FOOT.push(porch); B.prism(W, R(-14.3, 12.3, -9.7, 10.1), G0, G0 + 8.3, { ...o, top: K }); B.prism(W, R(-14.3, -10.25, -11.15, -9.7), G0 + 5.8, G0 + 8.2, { ...o, top: K, bottom: 1 }); { const p = blAt(-13.85, -10.7); B.lathe(W, p[0], p[1], [[.4, G0], [.4, G0 + 2.4], [.29, G0 + 2.6], [.29, G0 + 5.8]], 10, o); } B.prism('cStone', R(-13.6, -11.2, -14.6, -10.6), G0, G0 + 1.2, o);
  const hip = (P, y, h) => { const c = P.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); P.forEach((p, i) => { const q = P[(i + 1) % 4], m = [(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1]]; B.quad('cGold', [p[0], y, p[1]], [q[0], y, q[1]], [c[0], y + h, c[1]], [c[0], y + h, c[1]], [m[0], 2, m[1]], o); }); };
  for (const [a, b, c, d, s, w] of [[7.6, 12.6, -9.55, -4.1, 10.3, -6.6], [-10.25, -3.9, -10.3, -3.35, -7.3, -7], [8.3, 12.26, 4.4, 10.1, 10.05, 7.3], [-9.8, -4.65, 4.15, 10.1, -7.05, 7.4]]) { B.prism(W, R(a, b, c, d), G0 + 8, G0 + 13, o); hip(R(a, b, c, d), G0 + 13, 1.4); head(s, w, 1.13, 16.6, 1.5, 20.4); }
  B.prism(W, R(-4.65, 8.3, -7.7, 4.65), G0 + 8, G0 + 15.4, o); hip(R(-4.9, 8.55, -7.95, 4.9), G0 + 15.4, 3); for (const [s, w, r, h] of [[1.69, -8.07, 3.15, 15.7], [6.08, -8, 2.3, 15.2], [-2.45, -8.05, 2.25, 15.1]]) { const p = blAt(s, w); B.lathe(W, p[0], p[1], [[r, G0], [r, G0 + 12.6]], 18, o); B.lathe('cGold', p[0], p[1], [[r + .3, G0 + 12.6], [.1, G0 + h]], 18, o); }
  function head(s, w, r, y, R1, top) { const p = blAt(s, w), h = top - y; B.lathe(W, p[0], p[1], [[r, G0 + 12], [r, G0 + y]], 14, o); B.lathe('cGold', p[0], p[1], [[R1 * .9, G0 + y], [R1, G0 + y + h * .2], [R1 * .93, G0 + y + h * .34], [R1 * .62, G0 + y + h * .5], [R1 * .3, G0 + y + h * .62], [R1 * .12, G0 + y + h * .82], [.05, G0 + top]], 16, { smooth: 1, seg: 60 }); const t = .05, k = .08 * (top - y) + .45; B.box('cGold', p[0] - t, p[0] + t, G0 + top, G0 + top + 2.2, p[1] - t, p[1] + t, o); B.box('cGold', p[0] - k * .33, p[0] + k * .33, G0 + top + 1.25, G0 + top + 1.37, p[1] - k * .94, p[1] + k * .94, o); }
  head(1.87, -2.33, 2.32, 23.5, 2.78, 28.7); for (const [s, w, r, q] of [[-2.32, -5.84, 1.38, 1.41], [5.95, -5.87, 1.38, 1.41], [-2.3, 1.93, 1.65, 1.76], [5.99, 1.93, 1.65, 1.76]]) head(s, w, r, 19.95, q, 22.9);
}
export function surroundings() {
  const B = new Builder(), W = 'cWhite', tag = (n, f) => { const i = FOOT.length; f(); for (let j = i; j < FOOT.length; j++) FOOT[j].tag = n; };      // чей контур: нужно карте
  const B3 = new Builder(); tag('ivan', () => ivan(B3, FOOT));                // Иван Великий и звонница: простые, пока не загрузилась ivan.js
  const B2 = new Builder(); tag('arch', () => archangel(B2));                  // Архангельский собор: простой, пока не загрузился подробный
  cathedral(B, FOOT, 137.4, 186.5, .31, { u: 36, v: 28, h: 19.5, tiers: 1, helmet: 1, bays: [9, 9, 9, 9], ends: [9.3, 9.4, 9.3], rise: 2.2, roof: 'cGrey', small: 'cGold', apses: [[-10.8, 2.6, 14.5], [-5.5, 2.6, 14.5], [0, 3.0, 15.5], [5.5, 2.6, 14.5], [10.8, 2.6, 14.5]], domes: [[-2, 0, 4.8, 9.4, 1], [-10, -8.3, 3.8, 7.6], [-10, 8.3, 3.8, 7.6], [6.4, -8.3, 3.8, 7.6], [6.4, 8.3, 3.8, 7.6]] });   // Успенский. Поворот и место всех домов вокруг площади по съёмке Гр-2732
  const B5 = new Builder(); tag('blag', () => annunciation(B5));               // Благовещенский собор: простой, пока не загрузился подробный
  const B4 = new Builder(); tag('gran', () => chamber(B4)); const B6 = new Builder();      // Чудов монастырь: простой, пока не загрузился chud.js
  // церковь Ризоположения и стена теремов за ней закрывают площадь с запада
  block(B, 'cPalace', rect(190.2, 184.5, 12, 15, .35), G0, G0 + 15.5, 'cGreen', 3); block(B, W, rect(172.35, 189, 15.4, 17.9, .35), G0, G0 + 10.5, 'cGreen', 2.4); B.lathe(W, 172.9, 189.2, [[1.9, G0 + 11.5], [1.9, G0 + 17.2], [2.15, G0 + 17.4]], 16, { seg: 40 }); dome(B, 'cGold', 172.9, G0 + 17.4, 189.2, 2.3, .35 + Math.PI / 2, 16);
  B.lathe('oldStone', 75.81, 121.55, [[4.6, G0], [4.6, G0 + 1.1], [3.4, G0 + 1.2]], 8, { seg: 40 }); B.lathe('oldBell', 75.81, 121.55, [[3.3, G0 + 1.2], [3, G0 + 2.4], [2.3, G0 + 4.4], [1.9, G0 + 5.8], [1.2, G0 + 6.7], [.3, G0 + 7]], 20, { smooth: 1, seg: 40 }); B.ball('oldGold', 75.81, G0 + 7.5, 121.55, .6, 10);   // простой колокол, пока не загрузился подробный
  const B7 = new Builder(); tag('nik', () => palace(B7, FOOT)); tag('chudov', () => chudov(B6, FOOT)); tag('convent', () => convent(B, FOOT)); senateSquare(B, FOOT, tag); post(B); pylons(B); for (const p of TALL) (p[3] ? gardenLamp : tallLamp)(B, ...p);
  bkd(B, FOOT);
  elena(B, ...HILL);
  basil(B, -281, 109, -4.6); walls(B); banks(B); houses(B); fence(B); people(B);
  return { geos: B.geometries(), simple: { sob0: B2.geometries(), iv0: B3.geometries(), gr0: B4.geometries(), bl0: B5.geometries(), ch0: B6.geometries(), nk0: B7.geometries() }, terrain: terrain() };
}
