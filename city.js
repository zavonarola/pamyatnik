// Окружение памятника. Места зданий сняты с генерального плана в книге Султанова (рис. 2), сами здания условные: только объём.
import * as T from './three.module.min.js';
import { Builder, L } from './geometry.js';

const TAU = Math.PI * 2, G0 = L.plaza;
let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;

/* ------------------------------------------------------------- рельеф */
const BROW = [[330, 130], [132, 50], [60, 24], [19.6, 10.4], [-19.6, 10.4], [-57, 10], [-118, 41], [-147, 78], [-158, 115], [-176, 175], [-190, 260]];   // бровка холма, справа налево
export const WALL = [[330, 78], [205, 20], [173, 3], [127, -16], [48, -57], [-2.7, -77], [-45, -107], [-108, -147.5], [-155, 14], [-172, 86], [-195, 172], [-222, 280]];
const RB = [204.5, -47.7], RN = [.502, -.865];                   // берег Москвы-реки: точка и нормаль от Кремля
export const river = (x, z) => (x - RB[0]) * RN[0] + (z - RB[1]) * RN[1];
function signed(P, x, z) {                                       // расстояние до ломаной, плюс снаружи холма
  let b = 1e9, s = 1;
  for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez; if (d < b - 1e-9) { b = d; s = dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1; } }
  return Math.sqrt(b) * s;
}
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function ground(x, z) {
  const d = signed(BROW, x, z); let y = d <= 0 ? G0 : d < 29.8 ? G0 - d * .475 : L.garden - (d - 29.8) * .03;
  const w = signed(WALL, x, z);
  if (w > 0) { const out = z < -60 ? -19.6 : -19.6 + Math.min(17, (z + 60) / 230 * 17) * (x < 0 ? 1 : 0); y += (out - y) * sm(0, 3, w); const r = river(x, z); if (r > -26) y = out - 11 * sm(-26, -4, r); if (r > 108) y = -30.5 + 10.8 * sm(108, 132, r) + Math.max(0, r - 140) * .018; }
  return y;
}
function terrain() {
  const ax = (a, b, fine, lim) => { const v = []; for (let q = 0; q <= lim; q += fine) v.push(q); let s = fine; while (v[v.length - 1] < b) { s *= 1.12; v.push(v[v.length - 1] + s); } let w = [0], n = fine; const u = []; for (let q = 0; q <= lim; q += fine) u.push(-q); s = fine; while (u[u.length - 1] > a) { s *= 1.12; u.push(u[u.length - 1] - s); } return [...u.slice(1).reverse(), ...v]; };
  const uniq = a => [...new Set(a.map(q => +q.toFixed(2)))].sort((p, q) => p - q);
  const xs = uniq([...ax(-520, 480, 1.6, 40), -18.8, -18.35, 18.35, 18.8, -10.9, 10.9, -14.9, 14.9, -15.3, 15.3]), zs = uniq([...ax(-620, 380, 1.6, 40), -18.5, -17.9, 10.05, 10.35, 14.55, 14.2]);
  const P = [], N = [], C = [], U = [], I = [], W = xs.length, col = new T.Color(), c2 = new T.Color();
  const hid = (x, z) => (Math.abs(x) < 18.5 && z > -18.1 && z < 10.2) || (Math.abs(x) < 14.95 && z >= 10.2 && z < 14.4);
  for (const z of zs) for (const x of xs) {
    const y = ground(x, z) - (hid(x, z) ? 2.6 : 0); P.push(x, y, z); U.push(x, z);
    const e = .6, nx = ground(x - e, z) - ground(x + e, z), nz = ground(x, z - e) - ground(x, z + e), l = Math.hypot(nx, 2 * e, nz); N.push(nx / l, 2 * e / l, nz / l);
    const d = signed(BROW, x, z), w = signed(WALL, x, z), r = river(x, z), n = Math.sin(x * .21 + z * .13) * .5 + Math.sin(x * .07 - z * .11) * .5;
    if (w > 0) col.set(r > 104 ? '#94906c' : '#a89f8c'); else if (d <= .3) { col.set('#c9bea6'); col.lerp(c2.set('#b8ab90'), .3 + .3 * n); } else if (d < 29.6) { col.set('#7a8748'); col.lerp(c2.set('#98955a'), .25 + .25 * n); } else if (d < 43 + n * 1.5) col.set('#cbbd9c'); else { col.set('#7d8b48'); col.lerp(c2.set('#69793f'), .4 + .3 * n); const p = Math.abs(d - 62 - Math.sin(x * .03) * 5); if (p < 2.4) col.set('#c4b694'); }
    C.push(col.r, col.g, col.b);
  }
  for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < W; i++) { const a = j * W + i; I.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

/* ------------------------------------------------------------- здания */
function np(B, m, cx, cz, prof, n, rot = 0) {                     // гранёная башня: профиль [апофема, высота]
  const k = 1 / Math.cos(Math.PI / n);
  for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < n; j++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], a = rot + (j - .5) * TAU / n, b = rot + (j + .5) * TAU / n, c = rot + j * TAU / n, dy = Math.abs(y1 - y0) + 1e-6, p = (r, y, q) => [cx + r * k * Math.cos(q), y, cz + r * k * Math.sin(q)]; B.quad(m, p(r0, y0, a), p(r0, y0, b), p(r1, y1, b), p(r1, y1, a), [Math.cos(c) * dy, y1 >= y0 ? r0 - r1 : r1 - r0, Math.sin(c) * dy], { seg: 60 }); }
}
function onion(B, m, x, y, z, r, seg = 16) {                      // луковица с крестом
  B.lathe(m, x, z, [[r * .8, y], [r * .98, y + r * .22], [r * 1.12, y + r * .6], [r * 1.08, y + r * .95], [r * .8, y + r * 1.35], [r * .42, y + r * 1.7], [r * .16, y + r * 2.0], [.06, y + r * 2.3]], seg, { smooth: 1, seg: 40 });
  const h = r * .95 + .8, Y = y + r * 2.3, t = Math.max(.09, r * .035); B.box('cGold', x - t, x + t, Y - .2, Y + h, z - t, z + t, { seg: 9 }); B.box('cGold', x - h * .3, x + h * .3, Y + h * .55, Y + h * .55 + t * 2, z - t, z + t, { seg: 9 }); B.box('cGold', x - h * .16, x + h * .16, Y + h * .78, Y + h * .78 + t * 1.6, z - t, z + t, { seg: 9 });
}
function block(B, m, pts, y0, y1, roof, rh = 3) {                 // дом по контуру с окнами и вальмовой кровлей
  B.prism(m, pts, y0, y1, { seg: 200, top: roof }); const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], s = (a, k) => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k], e = 1.02, o = a => [c[0] + (a[0] - c[0]) * e, c[1] + (a[1] - c[1]) * e], P = o(p), R = o(q), p1 = s(p, .28), q1 = s(q, .28), n = [q[1] - p[1], 0, p[0] - q[0]], sg = Math.sign(n[0] * (p[0] - c[0]) + n[2] * (p[1] - c[1])) || 1; if (rh) B.quad(roof, [P[0], y1, P[1]], [R[0], y1, R[1]], [q1[0], y1 + rh, q1[1]], [p1[0], y1 + rh, p1[1]], [n[0] * sg, Math.hypot(n[0], n[2]) * .6, n[2] * sg], { seg: 200 }); });
  if (rh) { const t = pts.map(p => [p[0] + (c[0] - p[0]) * .28, p[1] + (c[1] - p[1]) * .28]); B.prism(roof, t, y1 + rh - .05, y1 + rh, { seg: 200 }); }
}
const rect = (cx, cz, w, d, a) => { const c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [cx + u * w / 2 * c - v * d / 2 * s, cz + u * w / 2 * s + v * d / 2 * c]); };
function church(B, x, y, z, w, h, r, m, a = .3) {                  // пятиглавый собор
  block(B, 'cWhite', rect(x, z, w * 1.25, w, a), y, y + h, 'cGreen', 1.4); const c = Math.cos(a), s = Math.sin(a), D = (u, v, k, R, mm) => { const X = x + u * c - v * s, Z = z + u * s + v * c; B.lathe('cWhite', X, Z, [[R * .82, y + h], [R * .82, y + h + k]], 14, { seg: 40 }); onion(B, mm, X, y + h + k, Z, R); };
  D(0, 0, r * 2, r, m); for (const u of [-1, 1]) for (const v of [-1, 1]) D(u * w * .36, v * w * .3, r * 1.25, r * .62, m === 'cGold' ? 'cGold' : 'cSilver');
}
function tower(B, x, z, w, h, o = {}) {                           // башня стены
  const y = o.y ?? -17, a = o.a ?? 0, n = o.n || 4, r = w / 2, K = 'cWall';
  np(B, K, x, z, [[r * 1.12, y - 3], [r, y + h * .1], [r, y + h * .52], [r * 1.12, y + h * .55], [r * 1.12, y + h * .6]], n, a); np(B, K, x, z, [[r * 1.12, y + h * .6], [0, y + h * .6]], n, a);
  np(B, K, x, z, [[r * .7, y + h * .6], [r * .7, y + h * .72]], n, a); np(B, 'cGreen', x, z, [[r * .8, y + h * .72], [r * .3, y + h * .92]], n, a); np(B, K, x, z, [[r * .26, y + h * .92], [r * .26, y + h * .96]], n, a); np(B, 'cGreen', x, z, [[r * .32, y + h * .96], [.05, y + h * 1.06]], n, a);
}
function spasskaya(B, x, z) {
  const a = -.35, y = -4, K = 'cWall', W = 'cWhite'; np(B, K, x, z, [[7.5, y - 3], [7.2, y + 24], [8, y + 25], [8, y + 27], [0, y + 27]], 4, a); np(B, W, x, z, [[7.6, y + 27], [7.2, y + 28.4], [5.6, y + 28.4]], 4, a);
  np(B, K, x, z, [[5.4, y + 27], [5.4, y + 40], [5.9, y + 41], [0, y + 41]], 4, a); for (let i = 0; i < 4; i++) { const q = a + i * TAU / 4, F = (u, v, t) => [x + Math.cos(q) * (5.42 + t) - Math.sin(q) * u, y + 35 + v, z + Math.sin(q) * (5.42 + t) + Math.cos(q) * u]; const d = [], e = []; for (let k = 0; k < 24; k++) { d.push([3 * Math.cos(k / 24 * TAU), 3 * Math.sin(k / 24 * TAU)]); e.push([2.6 * Math.cos(k / 24 * TAU), 2.6 * Math.sin(k / 24 * TAU)]); } B.plate('cGold', F, d, 0, .1, { flat: 1 }); B.plate('cDark', F, e, 0, .16, { flat: 1 }); B.plate('cGold', F, [[-.1, 0], [.1, 0], [.06, 2.2], [-.06, 2.2]], 0, .24, { flat: 1 }); B.plate('cGold', F, [[0, -.1], [0, .1], [1.5, .4], [1.5, .25]], 0, .24, { flat: 1 }); }
  np(B, W, x, z, [[4.4, y + 41], [4.4, y + 50], [4.8, y + 50.6], [0, y + 50.6]], 8, a); np(B, 'cGreen', x, z, [[4.2, y + 50.6], [.5, y + 67]], 8, a); B.lathe('cGold', x, z, [[.5, y + 67], [.25, y + 69.5]], 8, { seg: 9 }); B.plate('cGold', (u, v, t) => [x + u, y + 69.4 + v, z + t], [[0, 0], [1.1, 1.7], [.4, 1.2], [0, 2.2], [-.4, 1.2], [-1.1, 1.7]], -.06, .06);
}
function ivan(B, x, z) {                                          // колокольня Ивана Великого и Успенская звонница
  const y = G0, W = 'cWhite', a = 1.32; np(B, W, x, z, [[7.6, y], [7.4, y + 19], [7.9, y + 19.6], [7.9, y + 25], [8.2, y + 25.8], [6.3, y + 26]], 8, a); np(B, W, x, z, [[6.1, y + 26], [5.9, y + 38], [6.4, y + 38.6], [6.4, y + 43.4], [6.7, y + 44], [4.9, y + 44.2]], 8, a); np(B, W, x, z, [[4.7, y + 44.2], [4.6, y + 50.6], [5, y + 51], [5, y + 55], [5.3, y + 55.6], [4, y + 56]], 8, a);
  B.lathe(W, x, z, [[4.6, y + 56], [4.2, y + 58.5], [3.9, y + 59], [3.9, y + 65.4], [4.3, y + 66]], 20, { seg: 40 }); for (const [r, h, k] of [[7.92, 20.2, 4.6], [6.42, 39.2, 4], [5.02, 51.4, 3.4]]) for (let i = 0; i < 8; i++) { const q = a + i * TAU / 8, F = (u, v, t) => [x + Math.cos(q) * (r + t) - Math.sin(q) * u, y + h + v, z + Math.sin(q) * (r + t) + Math.cos(q) * u], w = r * .2, P = [[-w, 0], [w, 0]]; for (let j = 0; j <= 8; j++) P.push([w * Math.cos(j / 8 * Math.PI), k - w + w * Math.sin(j / 8 * Math.PI)]); B.plate('cDark', F, P, 0, .05, { flat: 1 }); }
  onion(B, 'cGold', x, y + 66, z, 4.7, 22);
  const u = [-.25, .968], c = [x + u[0] * 21, z + u[1] * 21], an = Math.atan2(u[1], u[0]); block(B, W, rect(c[0], c[1], 27, 15, an), y, y + 24, 'cGreen', 1); B.lathe(W, c[0], c[1], [[5.6, y + 24], [5.6, y + 36], [6, y + 36.6]], 18, { seg: 40 }); onion(B, 'cGold', c[0], y + 36.6, c[1], 5.6, 20); const f = [x + u[0] * 41, z + u[1] * 41]; block(B, W, rect(f[0], f[1], 13, 14, an), y, y + 21, 'cGreen', 0); np(B, 'cGreen', f[0], f[1], [[5.2, y + 21], [.2, y + 34]], 4, an); for (const p of rect(f[0], f[1], 11, 12, an)) np(B, 'cGreen', p[0], p[1], [[1, y + 21], [.1, y + 26]], 4, an);
}
function basil(B, x, z) { const y = -6, C = ['cRed', 'cGreen', 'cBlue', 'cOchre']; np(B, 'cRed', x, z, [[11, y], [11, y + 9], [4, y + 10], [4, y + 24], [4.4, y + 25]], 8, 0); np(B, 'cRed', x, z, [[3.6, y + 25], [.9, y + 40]], 8, 0); onion(B, 'cGold', x, y + 40, z, 1.5); for (let i = 0; i < 8; i++) { const q = i / 8 * TAU, r = i % 2 ? 9.5 : 11, h = i % 2 ? 17 : 23, X = x + r * Math.cos(q), Z = z + r * Math.sin(q); np(B, 'cRed', X, Z, [[2.8, y], [2.6, y + h]], 8, 0); onion(B, C[i % 4], X, y + h, Z, 2.7); } }

function walls(B) {
  const K = 'cWall';
  for (let i = 0; i + 1 < WALL.length; i++) {
    const [ax, az] = WALL[i], [bx, bz] = WALL[i + 1], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, n = Math.max(1, Math.round(l / 16));
    for (let k = 0; k < n; k++) {
      const p = [ax + dx * l * k / n, az + dz * l * k / n], q = [ax + dx * l * (k + 1) / n, az + dz * l * (k + 1) / n], yb = (a) => ground(a[0] + dz * -3, a[1] + dx * 3), top = a => Math.min(-7.2, yb(a) + 8.6) + (a[0] < -120 ? Math.max(0, (a[1] + 60) * .055) : 0), y0 = top(p), y1 = top(q), O = 1.9, S = (a, s, y) => [a[0] - dz * O * s, y, a[1] + dx * O * s];
      for (const s of [-1, 1]) B.quad(K, S(p, s, y0 - 13), S(q, s, y1 - 13), S(q, s, y1), S(p, s, y0), [-dz * s, 0, dx * s], { seg: 20 }); B.quad(K, S(p, -1, y0), S(q, -1, y1), S(q, 1, y1), S(p, 1, y0), [0, 1, 0], { seg: 40 });
      const m = Math.round(l / n / 2.7); for (let j = 0; j < m; j++) { const t = (j + .5) / m, c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], y = y0 + (y1 - y0) * t, F = (u, v, w) => [c[0] + dx * u + dz * (1.45 + w), y + v, c[1] + dz * u - dx * (1.45 + w)]; B.plate(K, F, [[-.85, 0], [.85, 0], [.85, 2.35], [0, 1.6], [-.85, 2.35]], -.35, .35); }
    }
  }
  const T0 = [[205, 20, 13, 38, .45], [127, -16, 11, 34, .4], [48, -57, 11, 31, .45], [-45, -107, 10, 28, .6], [-155, 14, 12, 37, -.28], [-172, 86, 11, 36, -.3]]; for (const [x, z, w, h, a] of T0) tower(B, x, z, w, h, { a, y: ground(x + 6 * (x < -100 ? 1 : -.2), z + 7) });
  tower(B, -108, -147.5, 14, 46, { n: 16, y: -19 }); spasskaya(B, -195, 172);
}

const across = (a, d) => [RB[0] + RN[0] * d + RN[1] * a, RB[1] + RN[1] * d - RN[0] * a];   // a вдоль берега к востоку, d поперёк реки
function banks(B) {                                              // набережные: полоса мостовой и каменная стенка
  for (const [d0, d1, s] of [[-34, 0, 1], [104, 142, -1]]) for (let i = 0; i < 14; i++) { const a = -420 + i * 100, y = -19.45, q = (u, d, h) => { const p = across(u, d); return [p[0], h, p[1]]; }, e = s > 0 ? d1 : d0; B.quad('cQuay', q(a, d0, y), q(a + 100, d0, y), q(a + 100, d1, y), q(a, d1, y), [0, 1, 0], { seg: 60 }); B.quad('cStone', q(a, e, y - 7), q(a + 100, e, y - 7), q(a + 100, e, y), q(a, e, y), [RN[0] * s, 0, RN[1] * s], { seg: 60 }); }
}
export const WATER = { at: across(280, 52), a: Math.atan2(-RN[0], -RN[1]) };
function houses(B) {                                             // Замоскворечье: дома и колокольни
  const cols = ['hA', 'hB', 'hC', 'hD'];
  for (let i = 0; i < 420; i++) { const a = -210 + rnd() * 900, d = 124 + Math.pow(rnd(), .75) * 330, [x, z] = across(a, d); const w = 9 + rnd() * 16, q = 8 + rnd() * 9, h = 5 + rnd() * 9, y = ground(x, z) - .5, an = Math.atan2(-RN[0], RN[1]) + (rnd() - .5) * .25; block(B, cols[i % 4], rect(x, z, w, q, an), y, y + h, i % 3 ? 'hR' : 'cGreen', 1.6 + rnd() * 1.6); }
  for (let i = 0; i < 9; i++) { const a = -120 + i * 82 + rnd() * 26, d = 150 + rnd() * 170, [x, z] = across(a, d), y = ground(x, z), r = 2 + rnd(); np(B, i % 2 ? 'cWhite' : 'hB', x, z, [[3.2, y], [3.2, y + 15], [2.5, y + 15.5], [2.5, y + 24], [2, y + 24.5], [2, y + 30]], 4, .4); B.lathe('cGold', x, z, [[1.6, y + 30], [.9, y + 34], [.12, y + 41]], 8, { seg: 40 }); block(B, i % 2 ? 'cWhite' : 'hB', rect(x - 13, z - 7, 18, 12, .5), y, y + 10, 'cGreen', 1); B.lathe('cWhite', x - 13, z - 7, [[r * .8, y + 11], [r * .8, y + 15]], 10, { seg: 40 }); onion(B, i % 3 ? 'cGreen' : 'cGold', x - 13, y + 15, z - 7, r); }
}

/* --------------------------------------------------- деревья и люди */
export function treeSpots() { const t = []; for (let i = 0; i < 900 && t.length < 120; i++) { const x = -150 + rnd() * 330, z = -150 + rnd() * 190, d = signed(BROW, x, z), w = signed(WALL, x, z); if (d < 46 || w > -6 || Math.abs(d - 62) < 6) continue; if (Math.hypot(x + 66, z + 35) < 26) continue; if (Math.abs(x) < 24 && d < 60) continue; if (t.some(p => Math.hypot(p[0] - x, p[1] - z) < 6)) continue; t.push([x, z, .75 + rnd() * .6, rnd() * 6]); }
  for (const x of [-34, -27, -12, -4, 5, 13, 28, 36]) t.push([x, -36 - Math.abs(x) * .1, .26 + rnd() * .06, x]); return t; }
export function treeGeometry() {
  const B = new Builder(); np(B, 'trunk', 0, 0, [[.24, -.5], [.16, 3.2], [.1, 5]], 6, 0);
  const b = [[0, 6.2, 0, 2.5], [1.5, 5.2, .6, 1.8], [-1.4, 5.4, -.6, 1.9], [.2, 5, 1.5, 1.7], [-.3, 4.9, -1.5, 1.7], [.4, 7.9, .1, 1.6]]; const w = (a, q, r) => 1 + .13 * Math.sin(a * 5 + r) * Math.cos(q * 6 + r * 2);
  for (const [x, y, z, r] of b) B.patch('leaves', 10, 7, (s, t) => { const a = s * TAU, q = Math.PI * (t - .5), k = r * w(a, q, r * 9), n = [Math.cos(a) * Math.cos(q), Math.sin(q), Math.sin(a) * Math.cos(q)]; return { p: [x + n[0] * k, y + n[1] * k * .85, z + n[2] * k], n, uv: [s * 3, t * 2] }; }); return B.geometries();
}
function man(B, x, y, z, a, o = {}) {                            // фигуры для масштаба, рост 1,72 м
  const c = Math.cos(a), s = Math.sin(a), C = o.c || 'pDark', k = o.k || 1, A = (u, v, w) => [x + (u * c + w * s) * k, y + v * k, z + (-u * s + w * c) * k], tube = (m, p, r, q = 8, h = 1) => { for (let i = 0; i + 1 < p.length; i++) B.patch(m, q, 1, (S, t) => { const f = S * TAU, R = [r[i][0] + (r[i + 1][0] - r[i][0]) * t, r[i][1] + (r[i + 1][1] - r[i][1]) * t], P = p[i].map((h, j) => h + (p[i + 1][j] - h) * t), n = [Math.cos(f), 0, Math.sin(f)], N = A(n[0], 0, n[2]), O = A(0, 0, 0); return { p: A(P[0] + R[0] * n[0], P[1], P[2] + R[1] * n[2]), n: [h * (N[0] - O[0]) / k, h * .12, h * (N[2] - O[2]) / k] }; }); }, lid = (m, v, a, b) => tube(m, [[0, v, 0], [0, v + .001, 0]], [[0, 0], [a, b]], 12, -1), ball = (m, u, v, w, r) => { const p = A(u, v, w); B.ball(m, ...p, r * k, 8, 1.12); };
  if (o.w) { tube(C, [[0, 0, 0], [0, .5, 0], [0, .98, 0], [0, 1.04, 0]], [[.36, .4], [.25, .28], [.13, .12], [.125, .11]], 12); tube(o.c2 || C, [[0, 1.03, 0], [0, 1.25, 0], [0, 1.4, 0], [0, 1.46, 0]], [[.13, .11], [.18, .13], [.16, .1], [.05, .05]], 10); for (const e of [-1, 1]) { tube(o.c2 || C, [[e * .24, .95, .06], [e * .25, 1.18, .02], [e * .19, 1.38, 0]], [[.035, .035], [.07, .07], [.075, .075]], 6); ball(o.c2 || C, e * .19, 1.385, 0, .076); ball('pSkin', e * .24, .93, .06, .042); } ball('pSkin', 0, 1.56, .01, .095); ball('pHair', 0, 1.6, -.03, .1); tube('pStraw', [[0, 1.64, 0], [0, 1.655, 0], [0, 1.66, 0], [0, 1.74, 0], [0, 1.745, 0]], [[.21, .22], [.21, .22], [.1, .1], [.085, .085], [0, 0]], 12); lid('pStraw', 1.64, .21, .22); if (o.u) { tube('pStraw', [[.3, 1.915, .1], [.3, 2.045, .1], [.3, 2.155, .1]], [[.46, .46], [.32, .32], [.01, .01]], 10, -1); tube('pStraw', [[.3, 1.92, .1], [.3, 2.05, .1], [.3, 2.16, .1]], [[.46, .46], [.32, .32], [.01, .01]], 10); B.rod('pDark', A(.3, 1.02, .1), A(.3, 2.2, .1), .012 * k, 4); } }
  else { for (const e of [-1, 1]) tube('pTrous', [[e * .1, 0, .02], [e * .1, .75, 0]], [[.065, .08], [.09, .1]], 6); tube(C, [[0, .58, 0], [0, 1.0, 0], [0, 1.3, 0], [0, 1.45, 0], [0, 1.5, 0]], [[.21, .17], [.185, .14], [.215, .14], [.16, .1], [.05, .05]], 10); lid(C, .585, .21, .17); for (const e of [-1, 1]) tube(C, [[e * .25, .82, .05], [e * .27, 1.12, .0], [e * .2, 1.42, 0]], [[.05, .05], [.06, .06], [.06, .06]], 6); for (const e of [-1, 1]) { ball(C, e * .2, 1.42, 0, .062); ball('pSkin', e * .25, .79, .05, .046); } ball('pSkin', 0, 1.6, .01, .1); if (!o.bare) { if (o.cap) tube(C, [[0, 1.66, 0], [0, 1.72, 0], [0, 1.74, 0]], [[.11, .13], [.12, .13], [0, 0]], 10); else tube('pDark', [[0, 1.67, 0], [0, 1.68, 0], [0, 1.685, 0], [0, 1.79, 0], [0, 1.81, 0]], [[.17, .18], [.17, .18], [.105, .115], [.1, .11], [0, 0]], 12); lid(o.cap ? C : 'pDark', o.cap ? 1.66 : 1.67, o.cap ? .11 : .17, o.cap ? .13 : .18); } else ball('pHair', 0, 1.64, -.03, .1); }
}
function people(B) {
  man(B, -1.2, 0, 11.4, Math.PI, { bare: 1 }); man(B, -.35, 0, 11.6, 2.9, { w: 1, c: 'pBlue', c2: 'pLight' }); man(B, 6.9, 0, 9.4, 3.9, {}); man(B, 7.8, 0, 9.2, 4.1, { w: 1, c: 'pRose', c2: 'pLight', u: 1 }); man(B, 7.3, 0, 8.6, 3.8, { w: 1, c: 'pLight', k: .68 });
  man(B, -6.8, 0, -7.2, .7, { c: 'pBrown' }); man(B, -4.6, G0, 21.5, 2.9, { c: 'pBrown', cap: 1 }); man(B, 3.6, G0, 24, 3.3, {}); man(B, 4.4, G0, 24.3, 3.2, { w: 1, c: 'pBrown', c2: 'pBlue', u: 1 }); man(B, -14, G0, 21, 2.6, { c: 'pGreen', cap: 1 });
  man(B, 12.9, .0, 1.4, 1.5, { c: 'pBrown', bare: 1 }); man(B, -2.2, L.garden, -24.5, .2, {}); man(B, -1.3, L.garden, -24.7, .1, { w: 1, c: 'pBlue', c2: 'pLight' }); man(B, 16.4, L.land1, -3.4, 1.9, { c: 'pBrown', cap: 1 }); man(B, 24, G0, 13.6, 2.6, {});
}
function fence(B) {                                              // решётка вдоль бровки: каменный цоколь и железо
  const F = [[[18.96, 10.68], [60, 24.6], [100, 38.6]], [[-18.96, 11.01], [-57, 10.6], [-90, 27]]];
  for (const P of F) for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.4), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [-d[1], d[0]]; const pt = (t, k) => [a[0] + d[0] * t + o[0] * k, a[1] + d[1] * t + o[1] * k];
    B.prism('sandstone', [pt(0, -.2), pt(l, -.2), pt(l, .2), pt(0, .2)], G0 - 1.4, G0 + .32, { seg: 3 }); B.quad('fence', [a[0], G0 + .32, a[1]], [b[0], G0 + .32, b[1]], [b[0], G0 + 1.42, b[1]], [a[0], G0 + 1.42, a[1]], [o[0], 0, o[1]], { uv: [[0, 0], [n, 0], [n, 1], [0, 1]], seg: 60 }); for (let k = 0; k <= n; k++) { const p = pt(l * k / n, 0); B.rod('iron', [p[0], G0 + .3, p[1]], [p[0], G0 + 1.55, p[1]], .035, 5); } }
}

export function surroundings() {
  const B = new Builder(), W = 'cWhite';
  ivan(B, 88, 125); church(B, 140.6, G0, 92.7, 26, 20, 5, 'cGold', .63); church(B, 136, G0, 185, 27, 23, 5, 'cGold', .63);
  B.lathe('cStone', 70, 122.8, [[4.6, G0], [4.6, G0 + 1.1], [3.4, G0 + 1.2]], 8, { seg: 40 }); B.lathe('cBell', 70, 122.8, [[3.3, G0 + 1.2], [3, G0 + 2.4], [2.3, G0 + 4.4], [1.9, G0 + 5.8], [1.2, G0 + 6.7], [.3, G0 + 7]], 20, { smooth: 1, seg: 40 }); B.ball('cGold', 70, G0 + 7.5, 122.8, .6, 10);
  block(B, 'cPalace', [[-25.8, 125.5], [-74.5, 142.1], [-71.2, 156.6], [-38.1, 155.3], [-30, 158.2], [-21.4, 183.1], [-20.9, 205], [-1.7, 190.9], [-.9, 182.5], [-14.7, 136.7]], G0, G0 + 14.5, 'cGrey', 0);
  block(B, 'cPalace', rect(20, 206, 46, 34, .5), G0, G0 + 11, 'cGreen', 3); church(B, 24, G0, 214, 15, 15, 3, 'cGold', .5); church(B, -146, G0, 172, 20, 17, 3.6, 'cSilver', 1.1); block(B, 'cPalace', rect(-108, 178, 44, 20, 1.0), G0, G0 + 12, 'cGreen', 3); block(B, 'cPalace', rect(-40, 262, 120, 60, .5), G0, G0 + 19, 'cGreen', 4); B.lathe(W, -44, 258, [[13, G0 + 19], [13, G0 + 27]], 24, { seg: 60 }); B.lathe('cGreen', -44, 258, [[13.4, G0 + 27], [12, G0 + 33], [8, G0 + 38], [2, G0 + 41], [.2, G0 + 45]], 24, { smooth: 1, seg: 60 });
  block(B, 'cPalace', rect(266, 150, 118, 58, .63), G0, G0 + 27, 'cGreen', 9);
  { const y = -15.4, x = -66, z = -35; block(B, W, rect(x, z, 15, 11, 0), y, y + 8.6, 'cGreen', 2); B.lathe(W, x, z, [[2.2, y + 10], [2.2, y + 14.4]], 12, { seg: 40 }); onion(B, 'cGold', x, y + 14.4, z, 2.5); np(B, W, x - 9.5, z, [[4, y], [3.7, y + 5.6], [0, y + 6.6]], 8, 0); block(B, W, rect(x + 11, z, 9, 8, 0), y, y + 5.4, 'cGreen', 1.2); np(B, W, x + 18, z, [[2.8, y], [2.8, y + 11], [2.3, y + 11.4], [2.3, y + 17], [2.6, y + 17.4]], 4, 0); np(B, 'cGreen', x + 18, z, [[2.6, y + 17.4], [.2, y + 25]], 8, 0); onion(B, 'cGold', x + 18, y + 24.8, z, .7); }
  basil(B, -281, 109); walls(B); banks(B); houses(B); fence(B); people(B);
  return { geos: B.geometries(), terrain: terrain() };
}
