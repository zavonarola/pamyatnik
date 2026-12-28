// Сенатская площадь и дорога к ней: Кремлёвские казармы (старая Оружейная палата), Арсенал, Сенат, крылья Чудова монастыря, церковь Двенадцати апостолов,
// Троицкая и Никольская башни. Контуры сняты с исторического плана Кремля 1910-х годов, вид по фотографиям 1880–1900-х. Общие формы, без мелочей.
import { L } from './geometry.js';
import { wall, np, rectF, bar, cornice, arc, fill, archPts, front, hip, quadBox, chimney, cross8, dome, cathedral, spasskaya, win } from './kremlin.js';
import { ograda, GLAMPS, GTUMBY } from './ograda.js';
import { streetLamp, arcLamp } from './lamps.js';
import { arsFront, portal, PORT, EAVE, gateTower } from './nikol.js';

const TAU = Math.PI * 2, PI = Math.PI, G0 = L.plaza, W = 'cWhite', D = 'cDark', K = 'cWall', Q = { seg: 60 }, NS = { top: false, bot: false }, y = G0;
export const W2 = (e, s) => [-.807 * e + .59 * s, -.59 * e - .807 * s];      // метры плана (к востоку, к югу от памятника) -> сцена
const mid = P => P.reduce((c, p) => [c[0] + p[0] / P.length, c[1] + p[1] / P.length], [0, 0]);
const add = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k];
function out(P, e) {                                                    // контур шире на e: каждая сторона сдвинута наружу, свес кровли везде одинаков
  const n = P.length, g = P.reduce((s, p, i) => { const q = P[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1, S = P.map((p, i) => { const q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [p[0] + d[1] * g * e, p[1] - d[0] * g * e, ...d]; });
  return P.map((_, i) => { const a = S[(i + n - 1) % n], b = S[i], t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / (a[2] * b[3] - a[3] * b[2]); return [a[0] + a[2] * t, a[1] + a[3] * t]; });
}
function face(B, m, w, u0, u1, y0, y1, t = 0) { B.quad(m, w.F(u0, y0, t), w.F(u1, y0, t), w.F(u1, y1, t), w.F(u0, y1, t), w.n, { uv: [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], seg: 60 }); }
function pane(B, m, w, u, y0, ww, h, t) { B.quad(m, w.F(u - ww / 2, y0, t), w.F(u + ww / 2, y0, t), w.F(u + ww / 2, y0 + h, t), w.F(u - ww / 2, y0 + h, t), w.n, { uv: 1, seg: 60 }); }
function apane(B, w, u, y0, ww, h, t, n = 7) {                          // стекло с полукруглым верхом
  const r = ww / 2, k = (h - r) / h; B.quad('winS', w.F(u - r, y0, t), w.F(u + r, y0, t), w.F(u + r, y0 + h - r, t), w.F(u - r, y0 + h - r, t), w.n, { uv: [[0, 0], [1, 0], [1, k], [0, k]], seg: 60 });
  B.patch('winS', n, 1, (s, q) => { const a = PI * s; return { p: w.F(u + r * q * Math.cos(a), y0 + h - r + r * q * Math.sin(a), t), n: w.n, uv: [.5 + .5 * q * Math.cos(a), k + (1 - k) * q * Math.sin(a)] }; });
}
function awin(B, m, w, u, y0, ww, h, f = .3, d = .13) {                  // арочное окно в наличнике
  const r = ww / 2, ys = y0 + h - r; apane(B, w, u, y0, ww, h, .03); arc(B, m, w, u, ys, r, r + f, 0, d, 8); for (const g of [-1, 1]) bar(B, m, w, g > 0 ? u + r : u - r - f, g > 0 ? u + r + f : u - r, y0, ys, d, NS); bar(B, m, w, u - r - f - .12, u + r + f + .12, y0 - .26, y0, d + .12);
}

/* ------------------------------------------------ Кремлёвские казармы */
export const KAZ = { o: [-202.6, -185], p: [-.9959, -.0909], q: [-.0909, .9959] };      // северо-восточный угол, ось вдоль фасада к западу, ось внутрь здания
export const kaz2 = (a, b) => [KAZ.o[0] + KAZ.p[0] * a + KAZ.q[0] * b, KAZ.o[1] + KAZ.p[1] * a + KAZ.q[1] * b];
function kazarmy(B, FOOT) {
  const at = (a, b) => W2(...kaz2(a, b)), C = at(60, 11), M = 'kaz', T = 'kazT', H = 17.5;
  const P = [[0, 0], [19.4, 0], [19.4, 1.9], [46.2, 1.9], [46.2, 0], [74.4, 0], [74.4, 1.9], [101, 1.9], [101, 0], [119.9, 0], [119.9, 22.9], [0, 22.9]].map(p => at(...p)), n = [3, 0, 6, 0, 7, 0, 6, 0, 3, 0, 0, 4]; FOOT.push(P);
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length], w = wall(a, b, C, y), h = w.l / 2, deep = w.l < 3; if (deep) { const g = [P[i][0] + P[(i + 1) % P.length][0], P[i][1] + P[(i + 1) % P.length][1]], o = i === 1 || i === 5 ? 1 : -1, d = KAZ.p, k = W2(d[0] * o, d[1] * o), e = Math.hypot(...k); w.n = [k[0] / e, 0, k[1] / e]; w.F = (u, v, t) => [g[0] / 2 + (b[0] - a[0]) * u / w.l + w.n[0] * t, y + v, g[1] / 2 + (b[1] - a[1]) * u / w.l + w.n[2] * t]; }
    face(B, 'rust', w, -h, h, 0, 5.3); face(B, M, w, -h, h, 5.3, H + .1); if (i === 10) { return; }
    const e = deep ? 0 : .3; bar(B, T, w, -h, h, 0, .55, .14, { noSides: deep, bot: false }); bar(B, T, w, -h - e, h + e, 5.0, 5.25, .16, { noSides: deep }); bar(B, T, w, -h - e, h + e, 5.25, 5.62, .32, { noSides: deep }); bar(B, T, w, -h, h, 11.55, 11.8, .13, { noSides: 1 }); bar(B, T, w, -h, h, 11.8, 11.95, .2, { noSides: 1 });
    if (deep) { cornice(B, T, w, [[0, 16.3], [.12, 16.4], [.12, 17.0], [.85, 17.45], [.85, 17.75], [0, 17.8]], 0); return; }
    cornice(B, T, w, [[0, 16.2], [.12, 16.3], [.12, 16.9], [.30, 17.0], [.30, 17.2], [.85, 17.45], [.85, 17.75], [0, 17.8]], i === 2 || i === 6 ? 0 : 1); if (!n[i]) return;
    if (n[i] !== 6) for (const g of [-1, 1]) { bar(B, T, w, g > 0 ? h - 1.25 : -h, g > 0 ? h : -h + 1.25, 5.62, 16.3, .16, NS); bar(B, T, w, g > 0 ? h - 1.4 : -h, g > 0 ? h : -h + 1.4, 5.62, 6.5, .24, { bot: false }); }
    const s0 = n[i] === 6 ? .3 : 1.5, st = (w.l - s0 * 2) / n[i]; for (let k = 0; k < n[i]; k++) { const u = -h + s0 + (k + .5) * st; awin(B, T, w, u, 6.7, 1.7, 4.1); awin(B, T, w, u, 12.55, 1.6, 3.3, .24); if (i === 4 && k === 3) { fill(B, D, w, u, .3, archPts(2.0, 3.7), .06); arc(B, T, w, u, 3.0, 1.0, 1.4, 0, .2, 8); continue; } pane(B, 'winS', w, u, 1.7, 1.25, 2.3, .03); bar(B, T, w, u - .95, u + .95, 4.0, 4.4, .12); bar(B, T, w, u - .85, u + .85, 1.45, 1.7, .16); }
  });
  { const b = [[46.2, 0], [74.4, 0], [74.4, 14], [46.2, 14]].map(p => at(...p)), c = mid(b); b.forEach((a, i) => { const w = wall(a, b[(i + 1) % 4], c, y), h = w.l / 2; face(B, M, w, -h, h, H, 21.4); cornice(B, T, w, [[0, 20.6], [.12, 20.7], [.12, 21.0], [.6, 21.3], [.6, 21.55], [0, 21.6]]); if (!i) for (let k = 0; k < 7; k++) { const u = -h + 1.5 + (k + .5) * (w.l - 3) / 7; pane(B, 'winS', w, u, 18.6, 1.1, 1.3, .03); bar(B, T, w, u - .75, u + .75, 19.9, 20.1, .12); bar(B, T, w, u - .75, u + .75, 18.4, 18.6, .12); } }); hip(B, 'roofK', [b[0], b[1], b[2], b[3]], y + 21.6, 2.6, .5); }   // аттик над серединой
  hip(B, 'roofK', [at(-.8, -.8), at(120.7, -.8), at(120.7, 23.7), at(-.8, 23.7)], y + 17.75, 4.2, .48);
  for (const [a, b] of [[7, 6], [14, 15], [25, 8], [36, 7], [42, 15], [80, 8], [90, 7], [97, 15], [106, 6], [114, 14]]) { const q = at(a, b); chimney(B, q[0], q[1], y + 21.2, .72, 1); }
  // терраса вдоль фасада: на ней стоял ряд старинных пушек
  const tr = [[15, 0], [15, -4.4], [119, -4.4], [119, 0]].map(p => at(...p)); FOOT.push(tr); B.prism('slab', tr, y - .3, y + .95, { seg: 60 }); { const w = wall(tr[1], tr[2], C, y), h = w.l / 2; bar(B, 'cStone', w, -h, h, .8, .97, .1, { bot: false }); for (let i = 0; i < 4; i++) { const u = w.r[0] * (P[4][0] + P[5][0] - tr[1][0] - tr[2][0]) / 2 + w.r[2] * (P[4][1] + P[5][1] - tr[1][1] - tr[2][1]) / 2; bar(B, 'cStone', w, u - 1.7, u + 1.7, 0, .95 - i * .24, .36 * (i + 1), { bot: false }); } }
  // к западу фасад сходится с Кавалерским корпусом
  const lk = [[-322, -195.4], [-337.1, -194.8], [-341.4, -187.4], [-350.2, -113.5], [-331.4, -109.1], [-322.8, -172]].map(p => W2(...p)), c = mid(lk); FOOT.push(lk); lk.forEach((a, i) => { const w = wall(a, lk[(i + 1) % 6], c, y); if (i === 5) return; front(B, w, { H: 10.6, m: 'hYeb', step: 4.4, rows: [[1.6, 1.1, 1.9, 0], [6.0, 1.1, 2.1, 0]], belts: [[0, .8, .12], [4.7, 5.0, .16]], corn: [[9.7, .7]] }); }); hip(B, 'roofK', [lk[1], lk[3], lk[4], lk[0]], y + 10.6, 2.8, .3);
}

const lid = (B, P, h) => B.quad('roofA', ...P.map(p => [p[0], h, p[1]]), [0, 1, 0], Q);      // плоская подкладка под кровлю: в щелях между скатами видно её, а не пустоту
/* --------------------------------------------------------- Арсенал: фасады и портал в nikol.js */
function arsenal(B, FOOT) {
  const S = [-356.9, -240.7], C = [-265.8, -249.3], N = [-179.9, -471.3], P = [S, C, N].map(p => W2(...p)), i1 = [[-353, -259], [-280.5, -266.5], [-200.4, -475.8]].map(p => W2(...p)); FOOT.push([...P, ...i1.slice().reverse()]);
  const c1 = mid([P[0], P[1], i1[1], i1[0]]), c2 = mid([P[1], P[2], i1[2], i1[1]]), a = wall(P[0], P[1], c1, y), b = wall(P[1], P[2], c2, y); arsFront(B, a, [-30.9, -10.3, 10.3, 30.9]);
  arsFront(B, b, [-101.1, -80.3, -59.5, -39.2, -18.7, 19.5, 39.5, 59.2, 78.7, 97.6], [112.6], [.5 - PORT.a, .5 + PORT.a]); portal(B, b, .5); { const f = (u, t) => { const q = b.F(u, 0, t); return [q[0], q[2]]; }, e = PORT.a + .95, d = PORT.d + .95; FOOT.push([f(.5 - e, -1), f(.5 - e, d), f(.5 + e, d), f(.5 + e, -1)]); }
  for (const [p, q, r, s, c] of [[i1[0], i1[1], P[1], P[0], c1], [i1[1], i1[2], P[2], P[1], c2]]) { const w = wall(p, q, c, y); face(B, 'hYel', w, -w.l / 2, w.l / 2, 0, EAVE); hip(B, 'roofA', out([s, r, q, p], 1.05), y + EAVE, 5.2, .5); lid(B, [p, q, r, s], y + EAVE + .02); }
  for (const [p, q, c] of [[i1[0], P[0], c1], [P[2], i1[2], c2]]) { const w = wall(p, q, c, y); face(B, 'hYel', w, -w.l / 2, w.l / 2, 0, EAVE); }
}

/* ----------------------------------------- Сенат: судебные установления */
function senat(B, FOOT) {
  const A = [[-157.6, -407.6], [-170.3, -243.4], [-153.2, -236.1], [-64.8, -299.7], [-62, -338.7], [-138.2, -412.7]].map(p => W2(...p)), I = [[-140.5, -392], [-151, -266], [-86, -313], [-85, -338]].map(p => W2(...p)), H = 19.6; FOOT.push(A); const c = mid(A);
  const o = { H, step: 4.1, rows: [[1.8, 1.3, 2.0, 0, .10], [7.0, 1.4, 3.2, 1], [13.6, 1.3, 2.2, 0]], belts: [[0, 5.0, .10], [5.0, 5.5, .3]], les: [5.5, 17.4, .85], corn: [[17.4, 1.7]] };
  A.forEach((p, i) => { const w = wall(p, A[(i + 1) % 6], c, y); if (i === 3) { face(B, 'hYel', w, -w.l / 2, w.l / 2, 0, H); return; } front(B, w, i === 4 ? { ...o, step: 5.6, rows: o.rows.slice(1), les: null } : i ? o : { ...o, skip: [[-9, 9]] }); if (!i) porch(w); });
  function porch(w) {                                                // портик главного входа: четыре колонны и фронтон над аркой проезда
    bar(B, 'hYel', w, -8.6, 8.6, 0, 19.6, 1.0, { bot: false }); bar(B, W, w, -8.8, 8.8, 0, 5.4, 1.25, { bot: false }); fill(B, D, w, 0, 0, archPts(4.2, 4.9, 12), 1.3); for (const u of [-6.9, -4.1, 4.1, 6.9]) { const q = w.F(u, 0, 1.75); B.lathe(W, q[0], q[2], [[.95, y + 5.4], [.95, y + 5.8], [.78, y + 6.0], [.64, y + 15.6], [1.0, y + 16.1], [1.0, y + 16.6]], 16, { seg: 60 }); bar(B, W, w, u - 1.1, u + 1.1, 5.0, 5.45, 2.8); }
    bar(B, W, w, -8.8, 8.8, 16.6, 18.6, 2.7); fill(B, 'hYel', w, 0, 18.6, [[-9, 0], [9, 0], [0, 4.3]], 2.3); for (const g of [-1, 1]) { const f = (u, v, t) => w.F(u, 18.6 + v, t); B.quad(W, f(g * 9.4, 0, 2.9), f(0, 4.5, 2.9), f(0, 5.0, 2.9), f(g * 9.4, .5, 2.9), w.n, Q); B.quad('roofA', f(g * 9.4, .5, 2.95), f(0, 5.0, 2.95), f(0, 5.0, -4), f(g * 9.4, .5, -4), [w.r[0] * g * .5, 1, w.r[2] * g * .5], Q); B.quad(W, f(g * 9.4, 0, 2.9), f(0, 4.5, 2.9), f(0, 4.5, 2.2), f(g * 9.4, 0, 2.2), [-w.r[0] * g * .5, -1, -w.r[2] * g * .5], Q); } win(B, { ...w, F: (u, v, t) => w.F(u, v, t + 1.0) }, 0, 7.6, 1.9, 4.0, 1);
  }
  { const k = mid(I); I.forEach((p, i) => { const q = I[(i + 1) % 4], w = wall(p, q, [p[0] + q[0] - k[0], p[1] + q[1] - k[1]], y); face(B, 'hYel', w, -w.l / 2, w.l / 2, 0, H + .1); }); }      // стены двора: с воздуха видно
  const roof = (p, q, r, s) => hip(B, 'roofA', [p, q, r, s], y + H + .1, 4.4, .4); roof(A[0], A[1], I[1], I[0]); roof(A[2], A[3], I[2], I[1]); roof(A[4], A[5], I[0], I[3]); B.quad('roofA', [A[1][0], y + H + .1, A[1][1]], [A[2][0], y + H + .1, A[2][1]], [I[1][0], y + H + 4, I[1][1]], [I[1][0], y + H + 4, I[1][1]], [0, 1, 0], Q); for (const [p, q, r, s] of [[0, 1, 1, 0], [1, 2, 1, 1], [2, 3, 2, 1], [3, 4, 3, 2], [4, 5, 0, 3], [5, 0, 0, 0]]) lid(B, [A[p], A[q], I[r], I[s]], y + H + .08); for (const [p, q, r, s] of [[5, 0, 0, 0], [3, 4, 3, 2]]) B.quad('roofA', [A[p][0], y + H + .1, A[p][1]], [A[q][0], y + H + .1, A[q][1]], [I[r][0], y + H + 4, I[r][1]], [I[s][0], y + H + 4, I[s][1]], [0, 1, 0], Q);
  const [x, z] = W2(-81, -318.8), S = [[13.6, H], [13.6, H + 1.4], [12.7, H + 1.6], [12.7, H + 7.4], [13.3, H + 7.7], [13.3, H + 8.3], [13.9, H + 8.8], [13.9, H + 9.2], [12.4, H + 9.3]].map(p => [p[0], p[1] + y]); B.lathe(W, x, z, [[13.6, y], ...S], 48, { seg: 60 });      // купол
  for (let i = 0; i < 24; i++) { const e = i * TAU / 24, q = { F: (u, v, t) => [x + Math.cos(e) * (12.7 + t) + Math.sin(e) * u, y + v, z + Math.sin(e) * (12.7 + t) - Math.cos(e) * u], n: [Math.cos(e), 0, Math.sin(e)], r: [Math.sin(e), 0, -Math.cos(e)] }; if (i % 2) win(B, q, 0, H + 2.8, 1.5, 3.4, 0); const g = q.F(0, 0, .3); if (!(i % 2)) B.lathe(W, g[0], g[2], [[.62, y + H + 1.6], [.5, y + H + 1.9], [.42, y + H + 6.9], [.6, y + H + 7.3]], 10, { seg: 60 }); }
  B.patch('cGreen', 48, 14, (a, t) => { const e = a * TAU, q = t * PI / 2 * .97; return { p: [x + 12.6 * Math.cos(q) * Math.cos(e), y + H + 9.3 + 9.6 * Math.sin(q), z + 12.6 * Math.cos(q) * Math.sin(e)], n: [Math.cos(q) * Math.cos(e), Math.sin(q) + .02, Math.cos(q) * Math.sin(e)] }; }); for (let i = 0; i < 24; i++) { const e = (i + .5) * TAU / 24; for (let k = 0; k < 6; k++) { const g = j => { const q = j / 6 * PI / 2 * .95; return [x + 12.66 * Math.cos(q) * Math.cos(e), y + H + 9.34 + 9.64 * Math.sin(q), z + 12.66 * Math.cos(q) * Math.sin(e)]; }; B.rod('cGreen', g(k), g(k + 1), .09, 4); } }
  B.lathe(W, x, z, [[1.5, y + H + 18.6], [1.5, y + H + 19.4], [.75, y + H + 19.7], [.62, y + H + 23.6], [.95, y + H + 24]], 14, { seg: 60 }); B.ball('cGold', x, y + H + 24.7, z, .75, 12); cross8(B, x, y + H + 25.3, z, 1.2, .5);
}

/* ------------------------- Чудов монастырь: западное и северное крыло */
const keel = (r, h) => [[-r, 0], [r, 0], [r, h * .30], [r * .92, h * .52], [r * .64, h * .72], [r * .26, h * .86], [0, h], [-r * .26, h * .86], [-r * .64, h * .72], [-r * .92, h * .52], [-r, h * .30]];
function chudov2(B, FOOT) {
  const M = 'chRed', H = 13.4, a = [-158.95, -134.05], b = [-176, -212.8], c = [-90.2, -267.8], d = [-146.6, -135.65], nS = [.130, .991], wW = [.977, -.212], nN = [.540, .842];
  const P = [d, a, b, add(b, wW, 12.4)].map(p => W2(...p)), R = [b, c, add(c, nN, 12), add(b, nN, 12)].map(p => W2(...p)); FOOT.push(P, R);
  const up = (w, u, y0) => { apane(B, w, u, y0, .95, 2.75, .05, 6); for (const g of [-1, 1]) { bar(B, W, w, u + g * .66 - .1, u + g * .66 + .1, y0 - .1, y0 + 3.15, .10, NS); bar(B, W, w, u + g * .98 - .15, u + g * .98 + .15, y0 - .15, y0 + 3.15, .24, NS); bar(B, W, w, u + g * .98 - .19, u + g * .98 + .19, y0 - .5, y0 - .15, .32); bar(B, W, w, u + g * .98 - .2, u + g * .98 + .2, y0 + 1.4, y0 + 1.62, .32); } bar(B, W, w, u - 1.25, u + 1.25, y0 + 3.15, y0 + 3.5, .34);
    for (const [r, h, k, t] of [[1.25, 2.1, .34, .3], [.78, 1.2, .24, .18]]) for (const g of [-1, 1]) B.plate(W, (p, v, q) => w.F(u + p, y0 + 3.5 + v, q), [[g * r, 0], [0, h], [0, h - k * 1.5], [g * (r - k), 0]], 0, t, { flat: 1 }); };      // верхнее окно: колонки и острый щипец
  const lo = (w, u, y0) => { pane(B, 'winS', w, u, y0, .8, 2.0, .05); for (const g of [-1, 1]) { bar(B, W, w, u + g * .68 - .15, u + g * .68 + .15, y0 - .2, y0 + 2.2, .22, NS); bar(B, W, w, u + g * .68 - .2, u + g * .68 + .2, y0 + .9, y0 + 1.15, .3); } bar(B, W, w, u - 1.0, u + 1.0, y0 + 2.2, y0 + 2.5, .3); bar(B, W, w, u - .95, u + .95, y0 - .5, y0 - .2, .28); B.plate(W, (p, v, q) => w.F(u + p, y0 + 2.5 + v, q), keel(.88, 1.55), 0, .16, { flat: 1 }); B.plate(M, (p, v, q) => w.F(u + p, y0 + 2.55 + v, q), keel(.62, 1.1), 0, .19, { flat: 1 }); };      // нижнее: килевидный кокошник
  const dress = (w, k, step) => { const h = w.l / 2, n = Math.round((w.l - 1.4) / step), st = (w.l - 1.4) / n; face(B, M, w, -h, h, 0, H); bar(B, 'plinth', w, -h, h, 0, .95, .14, { bot: false }); for (const [y0, y1, t] of [[6.15, 6.45, .16], [6.45, 6.85, .30], [6.85, 7.05, .42], [12.7, 13.4, .22]]) bar(B, W, w, -h - (y1 > 8 ? 0 : t), h + (y1 > 8 ? 0 : t), y0, y1, t); for (let i = 0; i < n; i++) { const u = -h + .7 + (i + .5) * st; lo(w, u, 1.9); up(w, u, 7.95); if (k && i % k === k - 1 && i < n - 1) bar(B, W, w, u + st / 2 - .38, u + st / 2 + .38, .95, 12.8, .2, NS); } for (const g of [-1, 1]) bar(B, W, w, g > 0 ? h - .55 : -h, g > 0 ? h : -h + .55, .95, 12.8, .2, NS); };
  const cP = mid(P), cR = mid(R); dress(wall(P[0], P[1], cP, y), 0, 4.2); dress(wall(P[1], P[2], cP, y), 3, 3.9); dress(wall(R[0], R[1], cR, y), 4, 4.3); for (const [p, q, e] of [[P[3], P[0], cP], [R[1], R[2], cR], [R[2], R[3], cR]]) { const w = wall(p, q, e, y); face(B, M, w, -w.l / 2, w.l / 2, 0, H); }
  const p = out(P, .9), r = out(R, .9); hip(B, 'roofD', [p[1], p[2], p[3], p[0]], y + H, 4.4, .55); hip(B, 'roofD', [r[0], r[1], r[2], r[3]], y + H, 4.4, .55); for (const q of [p, r]) B.prism('roofD', q, y + H - .18, y + H, { seg: 60 });
  for (const [s, t] of [[.18, .5], [.45, .45], [.75, .5]]) { const q = [P[1][0] + (P[2][0] - P[1][0]) * s, P[1][1] + (P[2][1] - P[1][1]) * s], g = [q[0] + (P[3][0] - P[2][0]) * t, q[1] + (P[3][1] - P[2][1]) * t]; np(B, M, g[0], g[1], [[.85, y + H + 2], [.85, y + H + 6.2], [1.0, y + H + 6.3], [1.0, y + H + 6.6]], 4, .4); np(B, 'roofD', g[0], g[1], [[.8, y + H + 6.6], [.72, y + H + 7.7], [.05, y + H + 8.7]], 8, .4); }
}

/* ---------------- церковь Двенадцати апостолов и Патриаршие палаты: южный фасад по съёмке Соборной площади (Музеи Кремля, Гр-2732) */
function apostles(B, FOOT) {
  const a = .17, ctr = W2(-200.18, -118.28), c = Math.cos(a), s = Math.sin(a), X = (u, v) => [ctr[0] + u * c - v * s, ctr[1] + u * s + v * c];      // u к западу вдоль церкви, v к северу
  cathedral(B, FOOT, ctr[0], ctr[1], a, { u: 17.4, v: 15.8, h: 15.2, tiers: 1, bays: [5.8, 5.9, 5.7], ends: [5.1, 5.6, 5.1], rise: 2.2, roof: 'cGreen', small: 'cGold', apses: [[-5.1, 2.3, 9.8], [0, 2.7, 10.4], [5.1, 2.3, 9.8]], domes: [[0, 0, 2.75, 7.4, 1], [-5, -4.5, 2.05, 5.9], [-5, 4.5, 2.05, 5.9], [5, -4.5, 2.05, 5.9], [5, 4.5, 2.05, 5.9]] });
  for (const [p, q, b] of [[X(-8.7, 7.9), X(8.7, 7.9), [5.8, 5.9, 5.7]], [X(-8.7, -7.9), X(-8.7, 7.9), [5.1, 5.6, 5.1]]]) { const w = wall(p, q, ctr, y), sum = b[0] + b[1] + b[2]; let e = -w.l / 2; for (const k of b) { const l = k / sum * w.l, r = l / 2 - .5; B.plate('fres', (u, v, t) => w.F(e + l / 2 + u, 15.3 + v, t), [[-r, 0], ...Array.from({ length: 13 }, (_, i) => [r * Math.cos(PI - i / 12 * PI), r * Math.sin(i / 12 * PI)]).slice(1, -1), [r, 0]].reverse(), 0, .16, { flat: 1, uv: 1 }); e += l; } }      // росписи в закомарах
  const box = (P, o) => { const e = P.map(p => W2(...p)), m = mid(e); FOOT.push(e); e.forEach((p, i) => { if (!(o.no || []).includes(i)) front(B, wall(p, e[(i + 1) % 4], m, y), o); }); if (o.rh) hip(B, 'cGreen', e, y + o.H + .1, o.rh, o.k || .45); return e; };
  box([[-204.2, -107.4], [-254.0, -77.7], [-268.7, -108.8], [-217.0, -136.1]], { H: 14.2, m: W, step: 4.2, rows: [[2.0, 1.1, 1.9, 2], [6.6, 1.1, 1.9, 2], [10.6, 1.0, 1.7, 'arch']], belts: [[0, .8, .14], [5.0, 5.3, .16], [9.6, 9.9, .16]], corn: [[13.2, .8]], rh: 4.4 });
  // двухэтажная пристройка с арочными окнами и скатная кровля перед ней, как на снимке с Сенатской площади
  { const e = [[-195.8, -128.6], [-195.9, -144], [-224.5, -147], [-224.5, -138]].map(p => W2(...p)), m = mid(e); FOOT.push(e); e.forEach((p, i) => { const w = wall(p, e[(i + 1) % 4], m, y), h = w.l / 2; face(B, W, w, -h, h, 0, 9.2); cornice(B, W, w, [[0, 8.4], [.12, 8.5], [.12, 8.8], [.45, 9.05], [.45, 9.25], [0, 9.3]]); const n = Math.max(1, Math.round(w.l / 4.2)), st = w.l / n; for (let k = 0; k < n; k++) { const u = -h + (k + .5) * st, r = 1.15; if (i === 0 || i === 1) { B.patch('winS', 12, 1, (q, t) => { const f = PI * q; return { p: w.F(u + r * t * Math.cos(f), 6.3 + r * t * Math.sin(f), .04), n: w.n, uv: [.5 + .5 * t * Math.cos(f), .34 + t * Math.sin(f) * .6] }; }); arc(B, W, w, u, 6.3, r, r + .3, 0, .14, 12); bar(B, W, w, u - r - .3, u + r + .3, 6.1, 6.3, .14); } } }); hip(B, 'cGreen', e, y + 9.3, 2.6, .5); const q = W2(-203, -141); chimney(B, q[0], q[1], y + 11.0, .4, .8); }
  { const A = [-196.4, -154.5], C = [-226, -157.2], a1 = [-195.9, -144], c1 = [-224.5, -147], e = [A, C, c1, a1].map(p => W2(...p)), m = mid(e), V = (p, h) => [p[0], y + h, p[1]]; FOOT.push(e); const w = wall(e[0], e[1], m, y), h = w.l / 2; face(B, W, w, -h, h, 0, 3.5); bar(B, W, w, -h, h, 0, .5, .12, { bot: false }); bar(B, W, w, -h, h, 3.15, 3.5, .26); const n = 7, st = w.l / n; for (let k = 0; k < n; k++) { const u = -h + (k + .5) * st; bar(B, W, w, u - st / 2, u - st / 2 + .5, .5, 3.15, .14, NS); for (const [p, q, r, s] of [[u - 1.1, u + 1.4, 2.75, 2.88], [u - 1.1, u + 1.4, .85, .98]]) bar(B, W, w, p, q, r, s, .08); if (k % 3 === 1) pane(B, 'winS', w, u + .1, 1.4, .8, 1.0, .05); }
    const E = wall(e[3], e[0], m, y), S = E.l / 2, g = E.r[0] * (e[0][0] - e[3][0]) + E.r[2] * (e[0][1] - e[3][1]) > 0 ? 1 : -1; B.plate(W, (u, v, t) => E.F(u, v, t), [[-S * g, 0], [S * g, 0], [S * g, 3.5], [-S * g, 8.2]], 0, 0, { flat: 1 }); B.quad('cGreen', [w.F(-h - .3, 3.45, .5), w.F(h + .3, 3.45, .5)][0], w.F(h + .3, 3.45, .5), V(add(e[g > 0 ? 3 : 3], [0, 0], 0), 8.25), V(e[2], 8.25), [w.n[0], 1.6, w.n[2]], Q); }
  { const p = W2(-196.4, -154.5), q = W2(-203.9, -162), m = W2(-215, -158), w = wall(p, q, m, y), h = w.l / 2; for (const t of [0, -.4]) rectF(B, W, w, -h, h, 0, 3.4, t); bar(B, W, w, -h, h, 3.2, 3.5, .2); FOOT.push([p, q, add(q, [-w.n[0], -w.n[2]], .5), add(p, [-w.n[0], -w.n[2]], .5)]); }
}
/* -------------------------------------------------------- башни */
function nikolskaya(B, x, z) {                                       // четверик в nikol.js, верх белокаменный готический
  const a = 1.408, sq = r => Array.from({ length: 4 }, (_, i) => { const e = a + (i + .5) * PI / 2, k = r * Math.SQRT2; return [x + k * Math.cos(e), z + k * Math.sin(e)]; }), fc = r => { const p = sq(r); return p.map((q, i) => wall(q, p[(i + 1) % 4], [x, z], y)); };
  const F4 = fc(7.35); gateTower(B, F4); np(B, W, x, z, [[7.35, y + 15.85], [7.55, y + 16.0], [7.55, y + 16.3], [7.85, y + 16.5], [7.85, y + 16.85], [7.35, y + 17.0]], 4, a);
  { const w = F4[0], n = 9, st = w.l / n; fill(B, 'icon', w, 0, 9.6, [[-1.2, 0], [1.2, 0], [1.2, 2.9], [-1.2, 2.9]], .25); for (let k = 0; k < n; k++) { const u = -w.l / 2 + (k + .5) * st; fill(B, W, w, u, 17.6, [[-st * .42, 0], [st * .42, 0], [st * .42, 1.6], [0, 3.0], [-st * .42, 1.6]], .12); fill(B, D, w, u, 17.8, [[-st * .24, 0], [st * .24, 0], [st * .24, 1.2], [0, 2.2], [-st * .24, 1.2]], .16); } }      // пояс со стрельчатыми арочками только со стороны площади
  np(B, W, x, z, [[7.7, y + 21], [7.9, y + 21.2], [7.9, y + 21.8], [5.2, y + 21.9]], 4, a); for (const p of sq(7.0)) { np(B, W, p[0], p[1], [[.8, y + 21], [.8, y + 27], [1.0, y + 27.2], [.08, y + 33.5]], 4, a); }
  np(B, W, x, z, [[5.6, y + 21.8], [5.6, y + 42], [5.9, y + 42.2], [5.9, y + 42.9], [5.0, y + 43]], 8, a); for (let i = 0; i < 8; i++) { const e = a + i * TAU / 8, w = { F: (u, v, t) => [x + Math.cos(e) * (5.6 + t) + Math.sin(e) * u, y + v, z + Math.sin(e) * (5.6 + t) - Math.cos(e) * u], n: [Math.cos(e), 0, Math.sin(e)], r: [Math.sin(e), 0, -Math.cos(e)] }, og = (r, h) => [[-r, 0], [r, 0], [r, h * .62], [r * .72, h * .82], [0, h], [-r * .72, h * .82], [-r, h * .62]]; fill(B, D, w, 0, 25, og(1.0, 7.4), .06); fill(B, D, w, 0, 34.6, og(1.05, 5.4), .06); bar(B, W, w, -2.3, 2.3, 33.4, 33.9, .3); for (const g of [-1, 1]) bar(B, W, w, g * 1.75 - .22, g * 1.75 + .22, 22, 42, .22, NS); fill(B, W, w, 0, 42.6, [[-2.0, 0], [2.0, 0], [0, 4.2]], .2); const q = e + TAU / 16, k = 6.0; np(B, W, x + k * Math.cos(q), z + k * Math.sin(q), [[.34, y + 41], [.34, y + 45], [.04, y + 49]], 4, q); }
  np(B, 'cWhite', x, z, [[4.9, y + 43], [.5, y + 65.2]], 8, a); for (let i = 0; i < 8; i++) { const q = a + (i + .5) * TAU / 8, k = 1 / Math.cos(PI / 8); B.rod('cGreen', [x + 4.95 * k * Math.cos(q), y + 43, z + 4.95 * k * Math.sin(q)], [x + .5 * k * Math.cos(q), y + 65.2, z + .5 * k * Math.sin(q)], .12, 4); } B.lathe('cGold', x, z, [[.7, y + 65.2], [.3, y + 66], [.6, y + 66.6], [.1, y + 67.4]], 8, { seg: 60 }); np(B, 'cGold', x, z, [[.05, y + 67], [.9, y + 68.6], [.1, y + 70]], 3, .4);
}
function round(B, x, z) {                                            // Угловая Арсенальная: шестнадцать граней и шатёр
  np(B, K, x, z, [[10.2, y - 8], [9.2, y + 17], [10.0, y + 17.4], [10.0, y + 20.5], [8.8, y + 20.6]], 16, 0); np(B, K, x, z, [[7.4, y + 20.5], [7.4, y + 26.5]], 16, 0); np(B, 'tentS', x, z, [[7.6, y + 26.5], [3.0, y + 37]], 16, 0); np(B, K, x, z, [[2.8, y + 37], [2.8, y + 42]], 8, 0); np(B, 'tentS', x, z, [[3.2, y + 42], [.1, y + 52]], 8, 0);
}
export const NIK = W2(-170, -471), UGL = W2(-250, -540), TRO = W2(-377, -219), KOM = W2(-402, -146);
/* Крест-памятник великому князю Сергею Александровичу: место, поворот (модель смотрит осью z) и перевод из осей модели. Пока подробная модель не пришла, стоит простая фигура kr0 */
export const KRP = W2(-183.4, -410), KRA = Math.atan2(-.8275, .5609), krAt = (a, c) => [KRP[0] + a * Math.cos(KRA) + c * Math.sin(KRA), KRP[1] - a * Math.sin(KRA) + c * Math.cos(KRA)];
function cross0(B) {
  const box = (m, x0, x1, y0, y1, z0, z1) => { const f = (a, b, c) => { const p = krAt(a, c); return [p[0], y + b, p[1]]; }, n = (a, b, c) => [a * Math.cos(KRA) + c * Math.sin(KRA), b, -a * Math.sin(KRA) + c * Math.cos(KRA)]; for (const g of [0, 1]) { const x = g ? x1 : x0, z = g ? z1 : z0, s = g ? 1 : -1; B.quad(m, f(x, y0, z0), f(x, y0, z1), f(x, y1, z1), f(x, y1, z0), n(s, 0, 0), Q); B.quad(m, f(x0, y0, z), f(x1, y0, z), f(x1, y1, z), f(x0, y1, z), n(0, 0, s), Q); } B.quad(m, f(x0, y1, z0), f(x1, y1, z0), f(x1, y1, z1), f(x0, y1, z1), [0, 1, 0], Q); };
  box('kr0s', -2.28, 2.28, 0, .142, -2.28, 2.28); box('kr0d', -1.22, 1.22, .14, .705, -1.22, 1.22); box('kr0d', -.92, .92, .7, 1.27, -.92, .92); box('kr0d', -.61, .61, 1.27, 1.83, -.61, .61);
  box('kr0b', -.16, .16, 1.83, 4.84, -.12, .12); box('kr0b', -.94, .94, 3.85, 4.17, -.12, .12); box('kr0b', -.72, .72, 4.17, 4.95, -.1, .1); box('kr0b', -.5, .5, 4.95, 5.5, -.3, .3);
}
/* преграды простыми объёмами: плита, три камня, ограда, лампада и низ креста */
export function krSolids() {
  const P = [], I = [], box = (x0, x1, y0, y1, z0, z1) => { const n = P.length / 3; for (const [a, b, c] of [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]) { const [X, Z] = krAt(a, c); P.push(X, y + b, Z); } for (const [a, b, c, d] of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]) I.push(n + a, n + b, n + c, n + a, n + c, n + d); };
  box(-2.28, 2.28, -.1, .142, -2.28, 2.28); box(-1.22, 1.22, 0, .705, -1.22, 1.22); box(-.92, .92, .6, 1.27, -.92, .92); box(-.61, .61, 1.2, 1.83, -.61, .61);
  for (const g of [-1, 1]) { box(-2.15, 2.15, .14, .95, g * 2.1 - .035, g * 2.1 + .035); box(g * 2.1 - .035, g * 2.1 + .035, .14, .95, -2.15, 2.15); }
  box(-.13, .13, .14, 2.3, 1.53, 1.79); box(-.17, .17, 2.3, 3.0, 1.49, 1.83); box(-.33, .33, 1.8, 2.15, -.15, .15); box(-.17, .17, 2.1, 4.8, -.13, .22);
  return [{ attributes: { position: { array: Float32Array.from(P) } }, index: { array: Uint32Array.from(I) } }];
}
/* ----------------------------------------------- фонари: столбы и стёкла */
export const LAMPS = [[-190.6, -146], [-171.5, -146.5], [-179, -176], [-190, -221], [-226, -197.8], [-262, -201.5], [-300, -204.8], [-256, -233]].map(p => [...W2(...p), .16, .631]).concat(GLAMPS, [[89.89, 163.66, .16, 1.838], [96.39, 139.93, .16, 1.838]]);      // и фонари у ворот Соборной площади, два последних у галереи звонницы по снимку 1890 года
const lamp = (B, x, z, g = 'lampG', rot = .631) => streetLamp(B, x, y, z, g, rot);
/* ---- место у угла казарм: каменная площадка, полосатая будка часового, фонарь. На площадку app.js ставит модель, которую владелец сайта кладёт в папку models */
export const GUNP = [47.34, 268.71], RISE = .7;                          // место модели и высота площадки: на открытке верх камня между третьим и четвёртым рядом ядер
const gp = (a, b) => [48.07 - a, 268.71 - b];                            // a вперёд от угла казарм, b вправо
export const POSTS = [[...gp(4.4, -4.7), .16], [...gp(3.2, -3.35), .74], [...gp(4.3, -2.48), .32]];     // фонарь, будка и часовой: круглые преграды
export const STAGE = [gp(4.05, 0)[0], gp(-3.3, 0)[0], gp(0, 2.05)[1], gp(0, -2.05)[1]];        // края площадки: x от и до, z от и до
/* площадка по открытке «Moscou. Kremlin. Le Tsar des Canons»: два ряда известняка вровень, низкий ряд под верхней плитой выше неё вдвое. Материалы своим именем: если модель пришла со своим основанием, эта площадка убирается */
export function stage(B) {
  const [x0, x1, z0, z1] = STAGE, Y = y + RISE, c = .02, h = .475, g = .012; B.quad('stageS', [x0 + c, Y, z0 + c], [x1 - c, Y, z0 + c], [x1 - c, Y, z1 - c], [x0 + c, Y, z1 - c], [0, 1, 0], Q);
  const P = [[x0, z0, 1, 0, 0, -1], [x1, z0, 0, 1, 1, 0], [x1, z1, -1, 0, 0, 1], [x0, z1, 0, -1, -1, 0]]; let s0 = 0;
  for (const [x, z, ax, az, nx, nz] of P) { const l = ax ? x1 - x0 : z1 - z0, F = (u, v, t) => [x + ax * u + nx * t, y + v, z + az * u + nz * t];
    for (const [v0, t0, v1, t1, k] of [[-.4, 0, h, 0, 0], [h, 0, h + g / 2, -g, 1], [h + g / 2, -g, h + g, 0, -1], [h + g, 0, RISE - c, 0, 0], [RISE - c, 0, RISE, -c, 1]]) B.quad('stageW', F(-t0 * 1, v0, t0), F(l + t0, v0, t0), F(l + t1, v1, t1), F(-t1, v1, t1), [nx, k, nz], { uv: [[(s0 - t0) / 4, v0 / RISE], [(s0 + l + t0) / 4, v0 / RISE], [(s0 + l + t1) / 4, v1 / RISE], [(s0 - t1) / 4, v1 / RISE]], seg: 60 }); s0 += l; }
}
/* рамы из бруса с песком, в которых на той же открытке стоят ядра: две вдоль площадки, третья перед ней треугольная. Координаты от GUNP: a вперёд, b вправо. SINK: на столько вещи утоплены в песок ниже мостовой */
export const SINK = .234, SAND = .12, BEAM = .15;
const fr = (a, b) => [GUNP[0] - a, GUNP[1] - b], side = g => [[-2.86, 2.05], [1.45, 2.05], [1.45, 4.3], [-2.86, 4.3]].map(([a, b]) => fr(a, b * g)), TB = 3.955, TS = 2.77;
export const TRAYS = [{ in: side(1) }, { in: side(-1) }, { in: [fr(TB, -TS / 2), fr(TB, TS / 2), fr(TB + TS * .866, 0)], tri: 1 }];
export function tray(B, i) {
  const w = .12, h2 = BEAM / 2, M = 'woodT', P = TRAYS[i].in, c0 = mid(P); let no = i * 3;
  const beam = (a, b, parts) => {                                            // брус: внутренняя кромка по линии ab, толщина наружу. parts: [от, до, низ, верх] вдоль линии, метры
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], g = (a[0] - c0[0]) * d[1] - (a[1] - c0[1]) * d[0] > 0 ? 1 : -1, n = [d[1] * g, -d[0] * g], e = .008, off = no++ * .37;
    const F = (u, v, t) => [a[0] + d[0] * u + n[0] * t, y + v, a[1] + d[1] * u + n[1] * t], N = (p, q, r) => [d[0] * p + n[0] * r, q, d[1] * p + n[1] * r];
    for (const [k0, k1, v0, v1] of parts(l)) { let c = 0; for (const [p, q, m] of [[[v0, w], [v1 - e, w], [0, 1]], [[v1 - e, w], [v1, w - e], [1, 1]], [[v1, w - e], [v1, e], [1, 0]], [[v1, e], [v1 - e, 0], [1, -1]], [[v1 - e, 0], [v0, 0], [0, -1]]]) { const r = Math.hypot(q[0] - p[0], q[1] - p[1]), uv = (u, v) => [u / 1.6, off + v * 1.55]; B.quad(M, F(k0, ...p), F(k1, ...p), F(k1, ...q), F(k0, ...q), N(0, ...m), { uv: [uv(k0, c), uv(k1, c), uv(k1, c + r), uv(k0, c + r)], seg: 60 }); c += r; }
      for (const [u, k] of [[k0, -1], [k1, 1]]) B.quad(M, F(u, v0, 0), F(u, v0, w), F(u, v1 - e / 2, w), F(u, v1 - e / 2, 0), N(k, 0, 0), { uv: [[0, off], [.03, off], [.03, off + .03], [0, off + .03]], seg: 60 }); if (v0 > 0) B.quad(M, F(k0, v0, 0), F(k1, v0, 0), F(k1, v0, w), F(k0, v0, w), [0, -1, 0], Q); }
  };
  B.plate('sandT', (a, b, t) => [a, y + SAND + t, b], P, 0, 0, { flat: 1 });
  if (TRAYS[i].tri) { const [p, q, r] = P; beam(p, q, l => [[-.27, l + .27, -.05, BEAM]]); beam(p, r, l => [[-.07, l + .30, -.05, BEAM - .006]]); beam(q, r, l => [[-.07, l + .07, -.05, BEAM - .012]]); return; }
  const [p, q, r, t] = P; for (const [a, b] of [[q, r], [p, t]]) beam(a, b, l => [[0, l + w, -.05, BEAM], [l + w, l + w + .1, h2, BEAM]]); beam(t, r, l => [[0, l, -.05, BEAM - .004], [-w - .1, -w, -.05, h2], [l + w, l + w + .1, -.05, h2]]);      // концы врублены вполдерева и выступают. Со стороны площадки бруса нет, песок доходит до камня
}
/* Будка часового по фотографии 1890 года: обшита досками, «ёлка» чёрным и белым, тёсовая крыша, сзади глухой щипец, по бокам окошки. Проём смотрит туда же, куда на цветном снимке 1890-х */
const BW = 1.24, BE = 1.91, BR = .385, BC = gp(3.2, -3.35), BF = [-.967, .219 * 1.163];
export const GUARDP = gp(4.3, -2.48), GUARDA = Math.atan2(BF[0], BF[1]);
function booth(B) {
  const l = Math.hypot(...BF), f = BF.map(v => v / l), at = (n, u, h, t) => [BC[0] + n[0] * (BW / 2 + t) + n[1] * u, y + h, BC[1] + n[1] * (BW / 2 + t) - n[0] * u], N = [f, [-f[0], -f[1]], [f[1], -f[0]], [-f[1], f[0]]], H = BW / 2, o3 = (n, k = 1) => [n[0] * k, 0, n[1] * k];
  const q = (m, n, P, t, k = 1, du = 0) => B.quad(m, ...P.map(p => at(n, p[0], p[1], t)), o3(n, k), { uv: P.map(p => m === 'booth' ? [(p[0] + H) / BW * .5 + du, p[1] / 2.48] : [p[0], p[1]]), seg: 60 }), R = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
  const gable = [[-H, BE], [H, BE], [0, BE + BR], [0, BE + BR]], w0 = -.112, w1 = .076, h0 = 1.565, h1 = 1.722, holed = [R(-H, H, 0, h0), R(-H, H, h1, BE), R(-H, w0, h0, h1), R(w1, H, h0, h1)], j = .42, ap = BE + BR - .235, jt = ap - j * BR / H;
  for (const P of [R(-H, H, 0, BE), gable]) { q('booth', N[1], P, 0, 1, .5); q('boothI', N[1], P, -.03, -1); }                                            // глухая стена
  for (const n of [N[2], N[3]]) { for (const P of holed) { q('booth', n, P, 0); q('boothI', n, P, -.03, -1); } for (const [a, b, h] of [[w0, h0, [0, 1, 0]], [w0, h1, [0, -1, 0]]]) B.quad('boothI', at(n, a, b, 0), at(n, w1, b, 0), at(n, w1, b, -.03), at(n, a, b, -.03), h, Q); for (const [a, g] of [[w0, 1], [w1, -1]]) B.quad('boothI', at(n, a, h0, 0), at(n, a, h1, 0), at(n, a, h1, -.03), at(n, a, h0, -.03), [n[1] * g, 0, -n[0] * g], Q); }
  for (const g of [-1, 1]) { q('booth', N[0], [[g * H, 0], [g * j, 0], [g * j, jt], [g * H, BE]], 0); q('booth', N[0], [[g * H, BE], [g * j, jt], [0, ap], [0, BE + BR]], 0); B.quad('boothI', at(f, g * j, 0, 0), at(f, g * j, jt, 0), at(f, g * j, jt, -.03), at(f, g * j, 0, -.03), [-f[1] * g, 0, f[0] * g], Q); B.quad('boothI', at(f, g * j, jt, 0), at(f, 0, ap, 0), at(f, 0, ap, -.03), at(f, g * j, jt, -.03), [-f[1] * g * .8, -1, f[0] * g * .8], Q); }      // проём под самый щипец
  B.quad('boothI', at(f, -H, .06, 0), at(f, H, .06, 0), at(f, H, .06, -BW), at(f, -H, .06, -BW), [0, 1, 0], Q); q('boothI', f, R(-j, j, 0, .06), -.002);
  for (const n of N) { q('boothI', n, R(-H - .03, H + .03, -.02, .07), .03); B.quad('boothI', at(n, -H - .03, .07, .03), at(n, H + .03, .07, .03), at(n, H, .07, 0), at(n, -H, .07, 0), [0, 1, 0], Q); }
  const e = .086, k = BR / H, F0 = .11, F1 = -BW - .05, L = F0 - F1, th = .028, up = g => [f[1] * g * k, 1, -f[0] * g * k], J = [0, .285, .518, .776, .937, 1], dl = [.004, -.006, .007, -.003, .005];      // крыша: пять досок сверху вниз, концы чуть неровные; конёк накрыт двумя узкими досками
  for (const g of [-1, 1]) { const b = BE + BR;
    for (let i = 0; i < 5; i++) { const E = e + dl[g > 0 ? i : 4 - i], a = [g * (H + E), BE - E * k], u0 = J[i], u1 = J[i + 1], t0 = F0 - u0 * L, t1 = F0 - u1 * L, S = h => [at(f, a[0], a[1] + h, t0), at(f, a[0], a[1] + h, t1), at(f, 0, b + h, t1), at(f, 0, b + h, t0)], z = (i % 2) * .004;
      B.quad('boothR', ...S(th + z), up(g), { uv: [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], seg: 60 }); B.quad('boothI', ...S(0), up(g).map(v => -v), Q); B.quad('boothR', at(f, a[0], a[1], t0), at(f, a[0], a[1], t1), at(f, a[0], a[1] + th + z, t1), at(f, a[0], a[1] + th + z, t0), [f[1] * g, 0, -f[0] * g], { uv: [[u0, 0], [u1, 0], [u1, .04], [u0, .04]], seg: 60 });
      if (i === 0 || i === 4) { const t = i ? F1 : F0; B.quad('boothI', at(f, a[0], a[1], t), at(f, 0, b, t), at(f, 0, b + th + z, t), at(f, a[0], a[1] + th + z, t), o3(f, i ? -1 : 1), Q); } }
    const c = [g * .066, b - .066 * k + th], z = .022, X0 = F0 + .006, X1 = F1 - .006; B.quad('boothR', at(f, c[0], c[1] + z, X0), at(f, c[0], c[1] + z, X1), at(f, 0, b + th + z, X1), at(f, 0, b + th + z, X0), up(g), { uv: [[.33, .02], [.33, .98], [.40, .98], [.40, .02]], seg: 60 }); B.quad('boothI', at(f, c[0], c[1], X0), at(f, c[0], c[1], X1), at(f, c[0], c[1] + z, X1), at(f, c[0], c[1] + z, X0), [f[1] * g, 0, -f[0] * g], Q); for (const [t, s] of [[X0, 1], [X1, -1]]) B.quad('boothI', at(f, c[0], c[1], t), at(f, 0, b + th, t), at(f, 0, b + th + z, t), at(f, c[0], c[1] + z, t), o3(f, s), Q); }
}
// люди на площади: [x, z, поворот, вид]
const fp = (e, s, a, o = {}) => [...W2(e, s), a, o];
export const FOLK = [[...gp(6.3, 2.7), .9, {}], [...gp(6.9, 3.5), 1.1, { c: 'pBrown', cap: 1 }], [...gp(-1.6, -6.4), PI, { w: 1, c: 'pBlue', c2: 'pLight', u: 1 }], [...gp(-.8, -6.8), 2.9, {}], fp(-172, -168, .4, { c: 'pBrown' }), fp(-171.3, -168.5, .5, { w: 1, c: 'pRose', c2: 'pLight' }), fp(-184, -112, 3.6, { cap: 1 }), fp(-205, -232, 5.2, { c: 'pBrown' }), fp(-181, -262, 1.1, { w: 1, c: 'pBrown', c2: 'pBlue', u: 1 }), fp(-240, -226, 4.4, { c: 'pGreen', cap: 1 })];
/* вдоль Чудова монастыря и к воротам плитяные дорожки, тумбы. Булыжник лежит на всём плацу, он в материале земли, app.js */
export const TUMBY = Array.from({ length: 10 }, (_, i) => { const t = (i + .5) / 10, n = [-.977, .212]; return W2(-158.95 - 17.05 * t + n[0] * 2.75, -134.05 - 78.75 * t + n[1] * 2.75); }).concat(GTUMBY);
function paving(B) {
  const F = (e, s, t) => { const p = W2(e, s); return [p[0], y + t, p[1]]; }, strip = (P, w) => { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2]; B.quad('slab', F(a[0] - n[0], a[1] - n[1], .03), F(b[0] - n[0], b[1] - n[1], .03), F(b[0] + n[0], b[1] + n[1], .03), F(a[0] + n[0], a[1] + n[1], .03), [0, 1, 0], Q); } };
  strip([[-160.2, -133.8], [-177.2, -212.4]], 2.4); strip([[-157.2, -95.8], [-159.4, -134.2]], 1.8); strip([[-189.5, -186], [-187.5, -160], [-176.6, -103]], 1.9);
  for (const p of TUMBY) np(B, 'cStone', p[0], p[1], [[.17, y - .05], [.14, y + .62], [.09, y + .74], [.01, y + .78]], 8, .2);
}
export function senateSquare(B, FOOT, tag) {
  paving(B); stage(B); cross0(B); booth(B); lamp(B, ...gp(4.4, -4.7), 'lampR');
  tag('kaz', () => kazarmy(B, FOOT)); tag('arsenal', () => arsenal(B, FOOT)); tag('senate', () => senat(B, FOOT)); tag('chudov', () => chudov2(B, FOOT)); tag('apostles', () => apostles(B, FOOT)); tag('grille', () => ograda(B, FOOT));
  tag('tower', () => spasskaya(B, FOOT, ...TRO, { a: 2.571, clock: 0 })); nikolskaya(B, ...NIK); round(B, ...UGL);
  { const e = [[-369.5, -207], [-356.5, -199], [-370, -138], [-388, -146]].map(p => W2(...p)), m = mid(e); FOOT.push(e); e.forEach((p, i) => front(B, wall(p, e[(i + 1) % 4], m, y), { H: 9.6, m: 'hYeb', step: 4.4, rows: [[1.6, 1.1, 1.8, 0], [5.6, 1.1, 1.8, 0]], belts: [[0, .8, .12], [4.4, 4.7, .14]], corn: [[8.8, .6]] })); hip(B, 'roofK', e, y + 9.6, 2.6, .5); }
  for (const p of LAMPS) lamp(B, p[0], p[1], 'lampG', p[3]); arcLamp(B, y);
}
