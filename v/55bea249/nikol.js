// У Никольских ворот: фасады Арсенала с главным порталом, внутренняя сторона Никольской башни и Кремлёвской стены.
// Размеры сняты со снимка 1908 года (PastVu 98065, положение камеры решено по контурам зданий) и снимка 1905 года (PastVu 288197), ниши стены со снимка из «Нивы» 1905 года (PastVu 18469)
import { L } from './geometry.js';
import { wall, bar, cornice, arc, fill, archPts } from './kremlin.js';

const PI = Math.PI, y = L.plaza, W = 'cWhite', K = 'cWall', Q = { seg: 60 }, NS = { top: false, bot: false }, cos = Math.cos, sin = Math.sin;
const on = (w, d) => ({ ...w, F: (u, v, t) => w.F(u, v, t + d) });                                  // та же стена, но плоскость ближе к зрителю на d
const face = (B, m, w, a, b, c, d, t = 0) => { if (b - a > .001) B.quad(m, w.F(a, c, t), w.F(b, c, t), w.F(b, d, t), w.F(a, d, t), w.n, { uv: [[a, c], [b, c], [b, d], [a, d]], seg: 60 }); };
const tilt = (w, r, v, n) => [w.r[0] * r + w.n[0] * n, v, w.r[2] * r + w.n[2] * n];
/* брус на стене: от t0 до t1 наружу */
const blk = (B, m, w, a, b, c, d, t0, t1, o) => bar(B, m, on(w, t0), a, b, c, d, t1 - t0, o);

/* стена со сквозными арками: o = { uc, y0, hw, h }, полуциркульный верх */
function pierced(B, m, w, a, b, c, d, H, n = 14) {
  let u = a; for (const o of [...H].sort((p, q) => p.uc - q.uc)) { const ys = o.y0 + o.h - o.hw; face(B, m, w, u, o.uc - o.hw, c, d); if (o.y0 > c) face(B, m, w, o.uc - o.hw, o.uc + o.hw, c, o.y0);
    B.patch(m, n, 1, (s, t) => { const q = PI * (1 - s), x = o.uc + o.hw * cos(q), v = ys + o.hw * sin(q), k = v + (d - v) * t; return { p: w.F(x, k, 0), n: w.n, uv: [x, k] }; }); u = o.uc + o.hw; } face(B, m, w, u, b, c, d);
}
/* откосы проёма: наружный контур o сужается к внутреннему i на глубине D */
function cheeks(B, m, w, o, i, D, n = 14, sill = true) {
  const ys = o.y0 + o.h - o.hw, yi = i.y0 + i.h - i.hw, k = (o.hw - i.hw) / D; for (const g of [-1, 1]) B.quad(m, w.F(o.uc + g * o.hw, o.y0, 0), w.F(o.uc + g * o.hw, ys, 0), w.F(i.uc + g * i.hw, yi, -D), w.F(i.uc + g * i.hw, i.y0, -D), tilt(w, -g, 0, k), { uv: [[0, o.y0], [0, ys], [D, yi], [D, i.y0]], seg: 60 });
  B.patch(m, n, 1, (s, t) => { const q = PI * s, r = o.hw + (i.hw - o.hw) * t; return { p: w.F(o.uc + r * cos(q), ys + (yi - ys) * t + r * sin(q), -D * t), n: tilt(w, -cos(q), -sin(q), k), uv: [s * PI * o.hw, D * t] }; }); if (sill) B.quad(m, w.F(o.uc - o.hw, o.y0, 0), w.F(o.uc + o.hw, o.y0, 0), w.F(i.uc + i.hw, i.y0, -D), w.F(i.uc - i.hw, i.y0, -D), tilt(w, 0, 1, .1), Q);
}
function glass(B, w, o) {                                                 // остекление с полукруглым верхом
  const r = o.hw, k = (o.h - r) / o.h, F = w.F; B.quad('winS', F(o.uc - r, o.y0, 0), F(o.uc + r, o.y0, 0), F(o.uc + r, o.y0 + o.h - r, 0), F(o.uc - r, o.y0 + o.h - r, 0), w.n, { uv: [[0, 0], [1, 0], [1, k], [0, k]], seg: 60 });
  B.patch('winS', 10, 1, (s, q) => { const a = PI * s; return { p: F(o.uc + r * q * cos(a), o.y0 + o.h - r + r * q * sin(a), 0), n: w.n, uv: [.5 + .5 * q * cos(a), k + (1 - k) * q * sin(a)] }; });
}

/* ------------------------------------------------------- Арсенал */
const LOW = u => ({ uc: u, y0: 1.7, hw: 1.82, h: 5.7 }), UP = u => ({ uc: u, y0: 12.3, hw: 1.82, h: 5.2 }), IN = (o, D) => ({ uc: o.uc, y0: o.y0 + .25, hw: 1.35, h: o.h - .75, D });
function okna(B, w, u) {
  const D = 1.9; for (const o of [LOW(u), UP(u)]) { const i = IN(o), ys = o.y0 + o.h - o.hw, low = o.y0 < 5; cheeks(B, W, w, o, i, D); glass(B, on(w, -D + .02), i); bar(B, 'trunkB', on(w, -D), u - i.hw, u + i.hw, i.y0 + i.h - i.hw - .06, i.y0 + i.h - i.hw + .10, .09);
    if (!low) { for (const g of [-1, 1]) bar(B, W, w, g > 0 ? u + o.hw : u - o.hw - .48, g > 0 ? u + o.hw + .48 : u - o.hw, o.y0, ys, .12, NS); arc(B, W, w, u, ys, o.hw, o.hw + .48, 0, .12, 14); continue; }
    const n = 9, st = (ys - o.y0) / n; for (let j = 0; j < n; j++) for (const g of [-1, 1]) { const z = j % 2 ? .36 : .56; bar(B, W, w, g > 0 ? u + o.hw : u - o.hw - z, g > 0 ? u + o.hw + z : u - o.hw, o.y0 + j * st + .02, o.y0 + (j + 1) * st - .02, .13); }      // внизу руст зубцами
    const N = 13; for (let j = 0; j < N; j++) { const z = o.hw + (j % 2 ? .36 : .60), a0 = PI * (j + .04) / N, a1 = PI * (j + .96) / N; arc(B, W, w, u, ys, o.hw, z, 0, .13, 2, a0, a1); for (const [a, g] of [[a0, -1], [a1, 1]]) B.quad(W, w.F(u + o.hw * cos(a), ys + o.hw * sin(a), 0), w.F(u + z * cos(a), ys + z * sin(a), 0), w.F(u + z * cos(a), ys + z * sin(a), .13), w.F(u + o.hw * cos(a), ys + o.hw * sin(a), .13), tilt(w, -sin(a) * g, cos(a) * g, 0), Q); } }
}
/* фасад: X окна парами (центры пар), one одиночные, gap место портала */
export const EAVE = 21.6;
export function arsFront(B, w, X, one = [], gap = null) {
  const h = w.l / 2, M = 'hYel', all = [...X.flatMap(u => [u - 2.55, u + 2.55]), ...one], parts = gap ? [[-h, gap[0]], [gap[1], h]] : [[-h, h]];
  for (const [a, b] of parts) { const mine = all.filter(u => u > a && u < b); pierced(B, M, w, a, b, 0, 10.9, mine.map(LOW)); pierced(B, M, w, a, b, 10.9, 20, mine.map(UP)); face(B, 'rustW', w, a, b, 0, 1.1, .14); bar(B, W, w, a, b, 1.08, 1.26, .22, { bot: false }); bar(B, W, w, a, b, 10.6, 10.84, .12); bar(B, W, w, a, b, 10.92, 11.22, .22); }
  all.forEach(u => okna(B, w, u)); for (const [u, k] of [...X.map(u => [u, 5.2]), ...one.map(u => [u, 2.6])]) { bar(B, W, w, u - k, u + k, 11.98, 12.28, .44); const n = k > 3 ? 8 : 4; for (let i = 0; i < n; i++) { const c = u - k + (i + .5) * 2 * k / n; bar(B, W, w, c - .15, c + .15, 11.42, 11.98, .30); } }      // подоконник на кронштейнах
  bar(B, W, w, -h, h, 19.05, 19.85, .07, { noSides: 1 }); cornice(B, W, w, [[0, 19.95], [.22, 20.05], [.22, 20.4], [.5, 20.55], [.5, 20.8], [1.0, 21.1], [1.0, EAVE - .05], [0, EAVE]]);
  const P = [...X].sort((a, b) => a - b), pipes = P.slice(1).map((u, i) => (u + P[i]) / 2).filter(u => !gap || u < gap[0] - 6 || u > gap[1] + 6); if (gap) pipes.push(gap[0] - .35, gap[1] + .35); for (const u of pipes) { B.rod('drain', w.F(u, .35, .30), w.F(u, 19.0, .30), .085, 7); B.rod('drain', w.F(u, 19.0, .30), w.F(u, 20.95, 1.06), .085, 7); B.rod('drain', w.F(u, .35, .30), w.F(u, .12, .55), .085, 7); }
}
/* главный портал: выступ 17,3 м, внизу рустованные колонны парами, наверху пилястры и фронтон */
export const PORT = { a: 8.65, d: 4.2 };
export function portal(B, w0, uc) {
  const { a: A, d: D } = PORT, w = { ...w0, F: (u, v, t) => w0.F(uc + u, v, t) }, f = on(w, D), sd = g => ({ F: (u, v, t) => w.F(g * (A + t), v, D - (g > 0 ? u : -u)), n: w.r.map(q => q * g), r: w.n.map(q => -q * g) }), S = [sd(1), sd(-1)], slab = (c, d, e, t0 = -.4) => blk(B, W, w, -A - e, A + e, c, d, t0, D + e);      // бок: u от угла к стене
  const gate = { uc: 0, y0: 0, hw: 2.7, h: 8.1 }, win = { uc: 0, y0: 13.7, hw: 1.7, h: 4.5 }; pierced(B, W, f, -A, A, 0, 12.5, [gate]); cheeks(B, W, f, gate, { ...gate, hw: 2.5, h: 7.9 }, 3, 14, false); fill(B, 'gateW', on(f, -2.95), 0, 0, archPts(5.05, 7.95, 14), 0); arc(B, W, f, 0, 5.4, 2.7, 3.15, 0, .22, 14); for (const g of [-1, 1]) bar(B, W, f, g > 0 ? 2.7 : -3.15, g > 0 ? 3.15 : -2.7, 0, 5.4, .22, NS);
  pierced(B, W, f, -A, A, 12.5, 20.2, [win]); cheeks(B, W, f, win, { uc: 0, y0: 13.9, hw: 1.4, h: 4.1 }, .8); glass(B, on(f, -.78), { uc: 0, y0: 13.9, hw: 1.4, h: 4.1 }); arc(B, W, f, 0, 16.5, 1.7, 2.1, 0, .16, 14); for (const g of [-1, 1]) bar(B, W, f, g > 0 ? 1.7 : -2.1, g > 0 ? 2.1 : -1.7, 13.7, 16.5, .16, NS); bar(B, W, f, -2.4, 2.4, 13.4, 13.7, .3);
  S.forEach((s, k) => { const m = u => k ? -u : u, box = (u0, u1) => [Math.min(m(u0), m(u1)), Math.max(m(u0), m(u1))]; const [p, q] = box(0, D); face(B, W, s, p, q, 0, 20.2); for (const [v, h] of [[7.0, 1.35], [3.4, 1.55]]) { const [e, g] = box(1.95, 2.75); fill(B, 'winS', s, (e + g) / 2, v, [[-.4, 0], [.4, 0], [.4, h], [-.4, h]], .02); bar(B, W, s, e - .16, g + .16, v - .22, v, .14); bar(B, W, s, e - .16, g + .16, v + h, v + h + .18, .12); } });      // на боковых сторонах два окошка
  // колонны: спереди две пары, по бокам по одной у угла и у стены
  const col = (X, Z, r = .52) => { const V = [[r + .16, 1.3], [r + .16, 1.5], [r + .06, 1.62], [r, 1.72]]; for (let i = 0; i < 8; i++) { const v = 1.72 + i * .85; V.push([r, v + .06], [r, v + .66], [r - .07, v + .72], [r - .07, v + .83]); } V.push([r - .03, 8.56], [r + .06, 8.66], [r + .06, 8.80], [r + .20, 9.02], [r + .20, 9.10]); B.lathe(W, X, Z, V.map(([a, v]) => [a, y + v]), 14, Q); };
  const post = (s, u, t) => { const q = s.F(u, 0, t); col(q[0], q[2]); blk(B, W, s, u - .78, u + .78, 0, 1.32, -.2, t + .78, { bot: false }); blk(B, W, s, u - .76, u + .76, 9.08, 9.62, -.2, t + .76); };
  for (const g of [-1, 1]) for (const u of [7.85, 5.65]) post(f, g * u, .34); S.forEach((s, k) => { for (const u of [.8, 3.45]) post(s, k ? -u : u, .34); });
  slab(9.6, 10.15, .95); slab(10.15, 10.3, 1.05); slab(10.3, 11.1, .9); slab(11.1, 11.35, 1.15); slab(11.35, 11.6, 1.45); slab(11.6, 12.1, 1.75); slab(12.1, 12.45, 1.2);                          // нижний антаблемент
  const pil = (s, u) => { bar(B, W, s, u - .5, u + .5, 12.45, 18.5, .26, NS); bar(B, W, s, u - .64, u + .64, 12.45, 12.95, .38); bar(B, W, s, u - .58, u + .58, 17.5, 17.68, .34); bar(B, W, s, u - .70, u + .70, 17.9, 18.5, .42); }; for (const g of [-1, 1]) for (const u of [7.9, 5.6]) pil(f, g * u); S.forEach((s, k) => { for (const u of [.75, 3.4]) pil(s, k ? -u : u); });
  slab(18.5, 19.15, .42); slab(19.15, 19.75, .32); slab(19.75, 20.0, .62); slab(20.0, 20.45, 1.05);
  const e = A + 1.05, h0 = 20.45, h1 = 23.9, t1 = D + 1.05; fill(B, W, f, 0, h0, [[-A - .3, 0], [A + .3, 0], [0, h1 - h0 - .35]], .3);      // тимпан
  for (const g of [-1, 1]) { const P = (u, v, t) => w.F(g * u, v, t), up = tilt(w, g * (h1 - h0) / e, 1, 0), th = .55; B.quad(W, P(e, h0, t1), P(0, h1, t1), P(0, h1 - th, t1), P(e - 1.6, h0, t1), w.n, Q); B.quad(W, P(e - 1.6, h0, t1), P(0, h1 - th, t1), P(0, h1 - th, D), P(e - 1.6, h0, D), up.map(q => -q), Q); B.quad('roofA', P(e, h0, t1), P(0, h1, t1), P(0, h1 + .02, -9), P(e, h0 + .02, -9), up, Q); B.quad(W, P(e, h0 - .12, t1), P(e, h0, t1), P(e, h0, 0), P(e, h0 - .12, 0), tilt(w, g, 0, 0), Q); }
}

/* ------------------------------------------- Никольская башня: четверик и ворота изнутри */
export function gateTower(B, F4) {                                            // F4: четыре стены четверика, [2] смотрит в Кремль, [0] на Красную площадь
  const M = 'nikP', G = { uc: 0, y0: 0, hw: 2.3, h: 4.95 }; F4.forEach((w, i) => { const h = w.l / 2, gate = i % 2 === 0, o = i ? G : { ...G, h: 7.4 }; face(B, M, w, -h, h, -6, 0); pierced(B, M, w, -h, h, 0, 21.2, gate ? [o] : []);
    if (gate) { cheeks(B, W, w, o, o, 3, 14, false); fill(B, 'gateW', on(w, -2.95), 0, 0, archPts(o.hw * 2 + .04, o.h + .02, 14), 0); arc(B, W, w, 0, o.h - o.hw, o.hw, o.hw + .42, 0, .16, 14); for (const g of [-1, 1]) bar(B, W, w, g > 0 ? o.hw : -o.hw - .42, g > 0 ? o.hw + .42 : -o.hw, 0, o.h - o.hw, .16, NS); }
    for (const g of [-1, 1]) { bar(B, W, w, g > 0 ? h - 1.45 : -h, g > 0 ? h : -h + 1.45, 0, 15.9, .20, NS); bar(B, W, w, g > 0 ? h - 1.6 : -h, g > 0 ? h : -h + 1.6, 0, 1.0, .30, { bot: false }); }
    const n = 12, a = -h + 1.45, st = (w.l - 2.9) / n; for (let k = 0; k < n; k++) { const u = a + (k + .5) * st; arc(B, W, w, u, 14.35, st * .32, st * .5, 0, .2, 7); } for (let k = 0; k <= n; k++) { const u = a + k * st; bar(B, W, w, Math.max(-h, u - .09), Math.min(h, u + .09), 13.75, 14.35, .2); bar(B, W, w, u - .05, u + .05, 13.5, 13.75, .12); }      // аркатура под карнизом
    bar(B, W, w, a, -a, 15.05, 15.25, .16); });
  const w = F4[2], I = 'drain';
  // рама ворот: два рустованных столба и пологий щипец с крестиком
  for (const g of [-1, 1]) { const u = g * 3.95; bar(B, W, w, u - .62, u + .62, 0, 8.9, .42, { bot: false }); for (let k = 0; k < 9; k++) bar(B, W, w, u - .66, u + .66, .12 + k * .97, .12 + k * .97 + .82, .47); }
  B.plate(W, (u, v, t) => w.F(u, v, t), [[-5.0, 8.9], [5.0, 8.9], [5.0, 9.25], [0, 10.35], [-5.0, 9.25]], 0, .62); B.plate(I, (u, v, t) => w.F(u, v, t), [[-5.2, 9.25], [0, 10.4], [5.2, 9.25], [5.2, 9.37], [0, 10.53], [-5.2, 9.37]], 0, .80);
  { const c = (a, b, d, e) => blk(B, 'cGold', w, a, b, d, e, .30, .36); c(-.035, .035, 10.5, 11.5); c(-.26, .26, 11.08, 11.15); c(-.13, .13, 11.28, 11.34); }
  // образ над воротами под кованой сенью с главкой
  B.plate('iconK', (u, v, t) => w.F(u, 5.62 + v, t), [[-.98, 0], [.98, 0], [.98, 2.1], [-.98, 2.1]], .15, .20, { flat: 1, uv: 1 }); for (const [a, b, c, d] of [[-1.16, -.98, 5.44, 7.9], [.98, 1.16, 5.44, 7.9], [-.98, .98, 5.44, 5.62], [-.98, .98, 7.72, 7.9]]) bar(B, 'cGold', w, a, b, c, d, .26);
  const V = [[2.75, 5.15], [2.86, 5.7], [2.8, 6.35], [2.5, 6.95], [1.95, 7.4], [1.3, 7.72], [.7, 8.0], [.28, 8.32], [0, 8.75]], D = 1.25; for (const g of [-1, 1]) for (let i = 0; i + 1 < V.length; i++) { const [a, b] = V[i], [c, d] = V[i + 1], n = tilt(w, g * (d - b), a - c, 0), P = (u, v, t) => w.F(g * u, v, t); B.quad(I, P(a, b, 0), P(c, d, 0), P(c, d, D), P(a, b, D), n, Q); B.quad(I, P(a - .1, b, 0), P(Math.max(0, c - .1), d - .1, 0), P(Math.max(0, c - .1), d - .1, D), P(a - .1, b, D), n.map(q => -q), Q); B.quad(I, P(a, b, D), P(c, d, D), P(Math.max(0, c - .16), d - .16, D), P(a - .16, b, D), w.n, Q); }
  fill(B, I, w, 0, 0, [...V.map(([a, b]) => [a - .04, b]), ...V.slice(0, -1).reverse().map(([a, b]) => [.04 - a, b])], .06); for (const g of [-1, 1]) B.rod(I, w.F(g * 2.7, 5.2, D - .05), w.F(g * 2.7, 4.3, .06), .035, 5);
  { const q = w.F(0, 0, D * .5); B.lathe(I, q[0], q[2], [[.17, y + 8.6], [.17, y + 8.95], [.30, y + 9.12], [.33, y + 9.32], [.24, y + 9.55], [.09, y + 9.75], [.02, y + 9.95]], 12, { smooth: 1, seg: 9 }); }
}

/* --------------------------------- Кремлёвская стена изнутри: глухие арки, карниз, парапет боевого хода */
export const WTOP = 10.9;                                                      // боевой ход над плацем
export function innerWall(B, a, b, N) {                                        // a, b: концы по оси стены, N внутрь
  const O = 1.9, s = p => [p[0] + N[0] * O, p[1] + N[1] * O], w = wall(s(a), s(b), [(a[0] + b[0]) / 2 - N[0] * 20, (a[1] + b[1]) / 2 - N[1] * 20], y), h = w.l / 2, n = Math.floor((w.l - 14) / 9.1), H = Array.from({ length: n }, (_, i) => ({ uc: (i - (n - 1) / 2) * 9.1, y0: 0, hw: 3.25, h: 9.05 })), D = .95, S = 'brkN';
  face(B, S, w, -h, h, -4, 0); pierced(B, S, w, -h, h, 0, WTOP, H, 16); for (const o of H) { cheeks(B, S, w, o, o, D, 16, false); const v = on(w, -D); blk(B, S, w, o.uc - o.hw, o.uc + o.hw, -.2, .34, -D, -.12, { noSides: 1, bot: false }); face(B, S, v, o.uc - o.hw, o.uc + o.hw, 0, o.h - o.hw); B.patch(S, 16, 1, (e, q) => { const c = PI * e, u = o.uc + o.hw * cos(c), k = o.h - o.hw + o.hw * sin(c) * q; return { p: v.F(u, k, 0), n: w.n, uv: [u, k] }; }); }
  cornice(B, S, w, [[0, 9.85], [.10, 9.95], [.10, 10.25], [.32, 10.42], [.32, 10.80], [0, 10.92]], 0); face(B, S, w, -h, h, WTOP, 11.65); B.quad(S, w.F(-h, 11.65, 0), w.F(h, 11.65, 0), w.F(h, 11.65, -.45), w.F(-h, 11.65, -.45), [0, 1, 0], Q); face(B, S, { ...w, n: w.n.map(q => -q) }, -h, h, WTOP, 11.65, -.45);
}
