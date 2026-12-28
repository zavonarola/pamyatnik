// Чугунная ограда Соборной площади: три участка с воротами между соборами. Стоит на месте до двадцатых годов XX века.
// Места столбов сняты с нивелировочного плана площади (Музеи Кремля, Гр-2732), высоты и рисунок с фотографий 1882, 1890, 1897, 1898 и 1906 годов
// и с уцелевшей части той же решётки у Оружейной палаты (снимки 1954, 1964 и 1970 годов). Цвет чугуна по снимку 1897 года: светлая краска почти в тон стенам.
import * as T from './three.module.min.js';
import { L } from './geometry.js';
import { np } from './kremlin.js';

const PI = Math.PI, TAU = PI * 2, G = L.plaza, Q = { seg: 60 };
/* высоты от земли: верх каменного цоколя, нижняя и верхняя перекладины; b ширина звена между толстыми стойками, в нём ещё две тонкие */
const PL = .92, LO = 1.125, HI = 4.48, b = .72, d3 = b / 3, S0 = LO + .204, S1 = HI - .225, X0 = LO + 1.549, X1 = LO + 1.789;
const RP = .225, RG = .48;                                               // от середины до грани у столба и у столба ворот

/* три прямых участка: середина, направление, столбы вдоль него. w стена, p столб, g столб ворот */
export const RUNS = [
  { k: 'A', m: [178.4, 91.34], d: [-.9097, -.4153], s: [[-16.75, 'w'], [-15.83, 'p'], [-13.16, 'p'], [-9.22, 'p'], [-4.96, 'g'], [.79, 'g'], [4.83, 'p'], [8.85, 'p'], [12.87, 'p'], [13.5, 'w']] },             // Благовещенский и Архангельский соборы
  { k: 'B', m: [108.2, 109.96], d: [-.7118, .7024], s: [[-22.16, 'w', 1], [-20.95, 'p'], [-17.33, 'p'], [-13.2, 'p'], [-9.14, 'p'], [-4.76, 'g'], [.71, 'g'], [4.91, 'p'], [8.91, 'p'], [12.89, 'p'], [15.0, 'p'], [15.5, 'w']] },      // Архангельский собор и Иван Великий
  { k: 'C', m: [83.24, 188.45], d: [.0571, .9984], s: [[-19.75, 'w'], [-17.49, 'p'], [-13.35, 'p'], [-9.26, 'p'], [-5, 'g'], [1.11, 'g'], [5.39, 'p'], [9.57, 'p'], [13.55, 'p'], [15.48, 'p'], [16.1, 'w']] }              // пристройка Ивана Великого и церковь Двенадцати апостолов
];
const at = (r, s, t = 0) => [r.m[0] + r.d[0] * s - r.d[1] * t, r.m[1] + r.d[1] * s + r.d[0] * t];   // s вдоль ограды, t поперёк
/* t > 0 внутрь площади: туда же отведены створки. Середина Соборной площади (128, 145) */
for (const r of RUNS) r.in = Math.sign(-(128 - r.m[0]) * r.d[1] + (145 - r.m[1]) * r.d[0]);
const half = q => q === 'g' ? RG : q === 'p' ? RP : 0;
export const GATES = RUNS.map(r => { const g = r.s.filter(q => q[1] === 'g').map(q => q[0]); return { r, c: (g[0] + g[1]) / 2, w: (g[1] - g[0]) / 2 - RG }; });
const PIER = [.50, .635], BASE = [.675, .84];                            // половины каменных подножий вдоль и поперёк, по плану
/* фонари парами у ворот (1882, 1897, 1898), у Архангельского собора один (1890); каменные тумбы снаружи (1890, 1906) */
export const GLAMPS = GATES.flatMap(({ r, c }) => (r.k === 'A' ? [[5.6, 1.75]] : [[-4.75, 1.7], [4.75, 1.7]]).map(([s, t]) => [...at(r, c + s, -r.in * t), .16, Math.atan2(r.d[1], r.d[0])]));      // место, радиус, поворот: перекладина вдоль ограды
export const GTUMBY = GATES.flatMap(({ r, c }) => (r.k === 'C' ? [-3.95, 3.95] : r.k === 'A' ? [-12.6, -8.2, -3.9, 3.9, 8.4, 12.2] : [-13, -8.4, -3.8, 3.8, 8.4, 12.4]).map(s => at(r, c + s, -r.in * 1.35)));

/* ------------------------------------------------ камень, столбы, столбы ворот */
function block(B, m, r, s, a, c, y0, y1, e = .045) {                       // тёсаный камень со скошенной кромкой
  const P = (i, j, y, k) => { const [x, z] = at(r, s + i * (a - k), j * (c - k)); return [x, G + y, z]; }, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  C.forEach(([i, j], n) => { const [k, l] = C[(n + 1) % 4], h = [(i + k) / 2, (j + l) / 2], N = [r.d[0] * h[0] - r.d[1] * h[1], 0, r.d[1] * h[0] + r.d[0] * h[1]]; B.quad(m, P(i, j, y0, 0), P(k, l, y0, 0), P(k, l, y1 - e, 0), P(i, j, y1 - e, 0), N, Q); B.quad(m, P(i, j, y1 - e, 0), P(k, l, y1 - e, 0), P(k, l, y1, e), P(i, j, y1, e), [N[0], 1, N[2]], Q); });
  B.quad(m, P(-1, -1, y1, e), P(1, -1, y1, e), P(1, 1, y1, e), P(-1, 1, y1, e), [0, 1, 0], Q);
}
const POST = [[.35, PL - .02], [.35, 1.0], [.305, 1.03], [.305, 1.10], [.24, 1.19], [RP, 1.22], [RP, 5.90], [.25, 5.93], [.25, 5.98], [.30, 6.01], [.37, 6.06], [.37, 6.125], [.275, 6.155], [.252, 6.21], [.232, 6.28], [.180, 6.37], [.125, 6.43], [.098, 6.46], [.098, 6.50], [.150, 6.525], [.155, 6.565], [.120, 6.60], [.02, 6.61]];
const TOP = [[RG + .10, 6.872], [.655, 6.885], [.655, 6.905], [.672, 6.915], [.672, 7.085], [.655, 7.10], [.40, 7.10]], DRUM = [[.485, 7.10], [.485, 7.215], [.468, 7.24], [.30, 7.242]];
const BUD = [[.318, 7.235], [.334, 7.285], [.333, 7.34], [.318, 7.40], [.288, 7.45], [.236, 7.495], [.165, 7.53], [.103, 7.555], [.064, 7.585], [.043, 7.62], [.036, 7.665]], ORY = 7.86;      // бутон под шаром и верх шара
function bud(B, x, z, a0) {                                                 // бутон из листьев: у подножия венок острых, над ним восемь длинных, концы сходятся к шару
  const R = y => { let i = 0; while (i < BUD.length - 2 && y > BUD[i + 1][1]) i++; const [p, q] = [BUD[i], BUD[i + 1]]; return p[0] + (q[0] - p[0]) * Math.min(1, Math.max(0, (y - p[1]) / (q[1] - p[1]))); }, Y0 = BUD[0][1], Y1 = BUD[BUD.length - 1][1];
  const face = F => (s, t) => { const e = 1e-3, d = (f, g) => f.map((v, i) => v - g[i]), p = F(s, t), u = d(F(s + e, t), F(s - e, t)), v = d(F(s, t + e), F(s, t - e)); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1, k = n[0] * (p[0] - x) + n[2] * (p[2] - z) + n[1] * .1 < 0 ? -1 : 1; n = n.map(q => q * k / l); return { p, n }; };
  const at3 = (a, r, y) => [x + r * Math.cos(a), G + y, z + r * Math.sin(a)];
  B.patch('ogI', 56, 12, face((s, t) => { const y = Y0 + (Y1 - Y0) * t, a = a0 + s * TAU, w = Math.sin(Math.min(1, Math.max(0, t)) * PI) ** .7; return at3(a, R(y) * (1 + .055 * w * (Math.abs(Math.cos(a * 4 - a0 * 4)) ** .6 - .5)), y); }));
  for (const [n, h, o, k] of [[12, .125, .5, .024], [12, .095, 0, .034]]) for (let i = 0; i < n; i++) { const c = a0 + (i + o) * TAU / n, W = PI / n * 1.02; B.patch('ogI', 4, 5, face((s, t) => { const u = s * 2 - 1, y = Y0 + h * t, w = W * Math.max(.02, 1 - t) ** .85; return at3(c + u * w, R(y) + k * (1 - u * u) * (1 - .45 * t) - .003, y); })); }
}
function pylon(B, r, s, side) {                                            // восьмигранный столб ворот; side сторона, где висит створка
  const [x, z] = at(r, s), a0 = Math.atan2(r.d[1], r.d[0]), P = (a, q, w, y) => [x + q * Math.cos(a) - w * Math.sin(a), G + y, z + q * Math.sin(a) + w * Math.cos(a)], hw = RG * Math.tan(PI / 8), h1 = .505 * Math.tan(PI / 8);
  np(B, 'ogI', x, z, [[.62, PL - .02], [.62, 1.0], [.57, 1.03], [.57, 1.09], [.50, 1.18], [RG, 1.2]].map(([q, y]) => [q, G + y]), 8, a0);
  for (let i = 0; i < 8; i++) {
    const a = a0 + i * TAU / 8, n = [Math.cos(a), 0, Math.sin(a)]; const V = y => (y - 1.2) / 5.7, tg = Math.tan(PI / 8); B.quad('ogP', P(a, RG, -hw, 1.2), P(a, RG, hw, 1.2), P(a, RG, hw, 6.47), P(a, RG, -hw, 6.47), n, { seg: 60, uv: [[0, 0], [1, 0], [1, V(6.47)], [0, V(6.47)]] });
    B.patch('ogP', 1, 6, (s, t) => { const c = .108 * t ** 2.2, m = .108 * 2.2 * t ** 1.2 / .405, y = 6.47 + .405 * t, l = Math.hypot(1, m); return { p: P(a, RG + c, (s * 2 - 1) * (RG + c) * tg, y), n: [n[0] / l, -m / l, n[2] / l], uv: [s, V(y)] }; });      // выкружка под плитой
    const e = a + TAU / 16, k = RG / Math.cos(PI / 8), m = [Math.cos(e), 0, Math.sin(e)], w = .036;                  // кронштейны под карнизом по рёбрам
    const F = (q, u, y) => P(e, q, u, y), k1 = k + .148, y0 = 6.735; B.quad('ogI', F(k1, -w, y0), F(k1, w, y0), F(k1, w, 6.89), F(k1, -w, 6.89), m, Q); B.quad('ogI', F(k, -w, y0), F(k, w, y0), F(k1, w, y0), F(k1, -w, y0), [0, -1, 0], Q);
    for (const g of [-1, 1]) B.quad('ogI', F(k, g * w, y0), F(k1, g * w, y0), F(k1, g * w, 6.89), F(k, g * w, 6.89), [-Math.sin(e) * g, 0, Math.cos(e) * g], Q);
  }
  np(B, 'ogI', x, z, [[RG, 6.41], [.515, 6.425], [.515, 6.455], [RG, 6.47]].map(([q, y]) => [q, G + y]), 8, a0); np(B, 'ogI', x, z, [[RG, 5.955], [.50, 5.965], [.50, 5.99], [RG, 6.0]].map(([q, y]) => [q, G + y]), 8, a0);
  np(B, 'ogI', x, z, TOP.map(([q, y]) => [q, G + y]), 8, a0); np(B, 'ogI', x, z, DRUM.map(([q, y]) => [q, G + y]), 28, a0); bud(B, x, z, a0);
  // плоская пилястра с круглым верхом, на ней петли
  { const a = side > 0 ? a0 : a0 + PI, n = [Math.cos(a), 0, Math.sin(a)], w = .10, q = RG + .075, y1 = HI + 1.36, R = (u, y, t) => P(a, t, u, y), pts = [[-w, PL], [w, PL], ...Array.from({ length: 9 }, (_, i) => [w * Math.cos(i / 8 * PI), y1 + w * Math.sin(i / 8 * PI)])];
    B.plate('ogI', R, pts, RG - .02, q, { flat: 1 }); for (const y of [1.5, 3.15, 4.6]) B.box('ogI', ...(() => { const c = R(0, y, q); return [c[0] - .06, c[0] + .06, c[1] - .05, c[1] + .05, c[2] - .06, c[2] + .06]; })(), Q); }
}
/* каменное подножие, столбы и столбы ворот: в общую сцену. FOOT контуры, сквозь которые не пройти */
export function ograda(B, FOOT) {
  for (const r of RUNS) {
    const rect = (s0, s1, t) => [at(r, s0, -t), at(r, s1, -t), at(r, s1, t), at(r, s0, t)];
    for (const [s, k] of r.s) { if (k === 'w') continue; const g = k === 'g', [a, c] = g ? BASE : PIER; block(B, 'ogS', r, s, a, c, -.25, PL); FOOT.push(rect(s - a, s + a, c)); if (g) continue; const [x, z] = at(r, s); np(B, 'ogI', x, z, POST.map(([q, y]) => [q, G + y]), 8, Math.atan2(r.d[1], r.d[0])); }
    for (let i = 0; i + 1 < r.s.length; i++) { const [p, q] = [r.s[i], r.s[i + 1]], e = o => o === 'g' ? BASE[0] : o === 'p' ? PIER[0] : 0; if (p[1] === 'g' && q[1] === 'g') { pylon(B, r, p[0], 1); pylon(B, r, q[0], -1); continue; } const s0 = p[0] + e(p[1]) - .02, s1 = q[0] - e(q[1]) + .02; if (s1 - s0 < .05) continue; block(B, 'ogS', r, (s0 + s1) / 2, (s1 - s0) / 2, .28, -.25, PL, .035); FOOT.push(rect(s0, s1, .28)); }
  }
  for (const g of LEAVES) { const [p, q] = [leafAt(g, 0), leafAt(g, 1)], n = [-(q[1] - p[1]) * .015, (q[0] - p[0]) * .015]; FOOT.push([[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [p[0] - n[0], p[1] - n[1]]]); }
}

/* --------------------------------------------------------------- створки */
const LW = 3 * b + .20, OPEN = 82 / 180 * PI;                             // три звена и две обвязки; створки отведены внутрь почти поперёк
const LEAVES = GATES.flatMap(({ r, c, w }) => [-1, 1].map(g => ({ r, g, s: c + g * (w - .085), k: (w - .11) / LW })));
const leafAt = ({ r, g, s, k }, u) => at(r, s - g * Math.cos(OPEN) * u * LW * k, r.in * Math.sin(OPEN) * u * LW * k);

/* --------------------------------------------------- литьё: прутья, дуги, шарики */
class Cast {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  v(p, n) { const k = 1 / Math.hypot(...n); this.p.push(...p); this.n.push(n[0] * k, n[1] * k, n[2] * k); this.u.push(p[0] + p[2], p[1]); return this.p.length / 3 - 1; }
  t(a, c, e) { const P = k => this.p.slice(k * 3, k * 3 + 3), N = k => this.n.slice(k * 3, k * 3 + 3), [A, B, C] = [P(a), P(c), P(e)], u = B.map((q, i) => q - A[i]), v = C.map((q, i) => q - A[i]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...x) < 1e-9) return; const m = [a, c, e].map(N).reduce((s, q) => s + q[0] * x[0] + q[1] * x[1] + q[2] * x[2], 0); m >= 0 ? this.i.push(a, c, e) : this.i.push(a, e, c); }
  q(a, c, e, f) { this.t(a, c, e); this.t(a, e, f); }
  box(x0, x1, y0, y1, z0, z1, no = '') { const f = (k, P, n) => { if (!no.includes(k)) this.q(...P.map(p => this.v(p, n))); }; f('f', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]); f('k', [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]); f('l', [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]); f('r', [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0]); f('t', [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]); f('b', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]); }
  /* пруток по ломаной P: w половина ширины, d половина глубины, z середина; soft скруглённый */
  rod(P, w, d, soft = 0, z = 0) {
    const n = P.length, seg = i => { const a = P[i], c = P[i + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; }, R = [];
    for (let i = 0; i < n; i++) { const a = seg(Math.max(0, i - 1)), c = seg(Math.min(n - 2, i)), k = Math.hypot(a[0] + c[0], a[1] + c[1]), t = [(a[0] + c[0]) / k, (a[1] + c[1]) / k], m = [-t[1], t[0]], s = w / Math.max(.4, t[0] * a[0] + t[1] * a[1]), X = (g, h) => [P[i][0] + m[0] * s * g, P[i][1] + m[1] * s * g, z + d * h];
      R.push(soft ? [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([g, h]) => this.v(X(g, h), [m[0] * g, m[1] * g, h * .9])) : [[1, 1, 0, 1], [-1, 1, 0, 1], [-1, 1, -1, 0], [-1, -1, -1, 0], [-1, -1, 0, -1], [1, -1, 0, -1], [1, -1, 1, 0], [1, 1, 1, 0]].map(([g, h, e, f]) => this.v(X(g, h), [m[0] * e, m[1] * e, f]))); }
    for (let i = 0; i + 1 < n; i++) { const [a, c] = [R[i], R[i + 1]]; if (soft) for (let j = 0; j < 4; j++) this.q(a[j], a[(j + 1) % 4], c[(j + 1) % 4], c[j]); else for (let j = 0; j < 8; j += 2) this.q(a[j], a[j + 1], c[j + 1], c[j]); }
  }
  ball(x, y, r, z = 0, k = 1) { const n = 6, a = this.v([x, y + r, z], [0, 1, 0]), c = this.v([x, y - r, z], [0, -1, 0]), E = Array.from({ length: n }, (_, i) => { const q = i * TAU / n, s = Math.sin(q), e = Math.cos(q); return this.v([x + r * e, y, z + r * s * k], [e, 0, s]); }); for (let i = 0; i < n; i++) { this.t(a, E[i], E[(i + 1) % n]); this.t(c, E[i], E[(i + 1) % n]); } }
  rail(P, x0, x1) { P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = [0, q[0] - p[0], -(q[1] - p[1])]; if (Math.hypot(...n) < 1e-6) return; const m = [0, -(q[0] - p[0]), q[1] - p[1]], s = m[1] * ((p[1] + q[1]) / 2 - P.reduce((e, o) => e + o[1], 0) / P.length) + m[2] * (p[0] + q[0]) / 2 >= 0 ? m : m.map(e => -e); this.q(this.v([x0, p[1], p[0]], s), this.v([x1, p[1], p[0]], s), this.v([x1, q[1], q[0]], s), this.v([x0, q[1], q[0]], s)); }); }      // тяга: сечение [z, y] вдоль x
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; }
}
/* дуга от стойки: до соседней стойки циркулем в два звена, дальше положе. Так пересекаются дуги на снимках 1954 и 1897 годов */
const rise = u => { const t = u / b; return t <= 1 ? b * Math.sqrt(Math.max(0, 4 * t - t * t)) : b * (1.7321 + .6555 * (t - 1) - .0855 * (t - 1) ** 2); };
const bow = (n, far = 1) => { const P = []; for (let i = 0; i <= n; i++) { const a = PI / 3 * i / n; P.push([2 * b * (1 - Math.cos(a)), 2 * b * Math.sin(a)]); } for (let u = 1 + 1 / 4; u < far - .01; u += 1 / 4) P.push([u * b, rise(u * b)]); if (far > 1) P.push([far * b, rise(far * b)]); return P; };
const RAIL = y => [[.044, y - .055], [.044, y - .030], [.056, y - .018], [.056, y + .026], [.046, y + .036], [.046, y + .055], [-.046, y + .055], [-.046, y + .036], [-.056, y + .026], [-.056, y - .018], [-.044, y - .030], [-.044, y - .055]], LOW = y => [[.034, y - .04], [.034, y + .04], [-.034, y + .04], [-.034, y - .04]];
const LOBE = .125, LR = .105, QC = .922;                                  // четырёхлистник под стрелкой
const leafArc = (cx, cy, a, n, h0 = -1, h1 = 1) => Array.from({ length: n + 1 }, (_, i) => { const q = a + (h0 + (h1 - h0) * i / n) * 1.785; return [cx + Math.cos(a) * LOBE + Math.cos(q) * LR, cy + Math.sin(a) * LOBE + Math.sin(q) * LR]; });
/* звено решётки: x от 0 до b, стойки по краям половинками. f = 0 вблизи, 1 издали и для теней */
function bay(c, f, { up = 1, lo = 1 } = {}) {
  const y0 = lo ? PL - .03 : LO;
  for (const [x0, x1, no] of [[0, .0395, 'ltb'], [b - .0395, b, 'rtb']]) { c.box(x0, x1, y0, HI + (up ? .30 : 0), -.036, .036, no); if (!f) { const e = no[0] === 'l' ? .006 : -.006, a = no[0] === 'l' ? [x0, x1 + e] : [x0 + e, x1]; c.box(...a, HI - .29, HI - .05, -.043, .043, no[0]); c.box(...a, LO + .03, LO + .268, -.043, .043, no[0]); } }
  for (const x of [d3, 2 * d3]) c.box(x - .02, x + .02, S0, S1, -.02, .02, 'tb');
  if (f) { c.box(0, b, HI - .055, HI + .055, -.05, .05, 'lr'); if (lo) c.box(0, b, LO - .04, LO + .04, -.034, .034, 'lr'); } else { c.rail(RAIL(HI), 0, b); if (lo) c.rail(LOW(LO), 0, b); }
  // пояски переплетённых арочек под верхней перекладиной и над нижней
  const n = f ? 2 : 5, q = (x, g, y, h) => Array.from({ length: n + 1 }, (_, i) => { const a = PI / 2 * i / n; return [x + g * d3 * (1 - Math.cos(a)), y + h * Math.sin(a)]; });
  for (let j = 0; j < 3; j++) for (const [y, h] of [[S1, .175], [S0, -.17]]) { c.rod(q(j * d3, 1, y, h), .0165, .015, 1); c.rod(q((j + 1) * d3, -1, y, h), .0165, .015, 1); }
  for (let j = 0; j < 3; j++) { c.rod([[j * d3, X0], [(j + 1) * d3, X1]], .014, .011, 1, .006); c.rod([[j * d3, X1], [(j + 1) * d3, X0]], .014, .011, 1, -.006); }
  if (!f) for (const y of [X0 - .012, X1 + .012]) { for (const x of [d3, 2 * d3]) for (const g of [-1, 1]) c.ball(x + g * .04, y, .024); c.ball(.058, y, .024); c.ball(b - .058, y, .024); }
  gable(c, b / 2, f); if (!up) return;
  for (const g of [0, 1]) { const m = P => P.map(([x, y]) => [g ? b - x : x, HI + y]); c.rod(m(bow(f ? 4 : 9)), .031, .030); if (!f) for (const y of [.157, .40, .64, .84]) { const x = 2 * b - Math.sqrt(4 * b * b - y * y); c.ball(...m([[x + .046, y - .012]])[0], .023); } quatre(c, g ? b : 0, f, g ? -1 : 1); }
}
function quatre(c, x, f, side) {                                           // side 0 целый, ±1 половина справа или слева от стойки
  const y = HI + QC, n = f ? 4 : 9, R = P => c.rod(P, .015, .020, 1); if (!side) { for (let i = 0; i < 4; i++) R(leafArc(x, y, i * PI / 2, n)); return; }
  const m = P => P.map(p => [x + side * (p[0]), p[1]]); R(m(leafArc(0, y, 0, n))); R(m(leafArc(0, y, PI / 2, f ? 2 : 5, -1, 0))); R(m(leafArc(0, y, -PI / 2, f ? 2 : 5, 0, 1)));
  if (!f) for (const g of [-1, 1]) c.ball(x + side * .094, y + g * .094, .017);
}
function gable(c, x, f) {                                                  // вимперг на перекладине посередине звена
  const y = HI + .05, m = (g, P) => P.map(([u, v]) => [x + g * u, y + v]); if (f) { for (const g of [-1, 1]) c.rod(m(g, [[.09, 0], [.08, .16], [0, .40]]), .022, .017); return; }
  for (const g of [-1, 1]) { c.rod(m(g, [[.088, .0], [.097, .06], [.095, .12], [.080, .19], [.052, .265], [.022, .335], [.004, .40]]), .021, .017); c.rod(m(g, [[.070, .150], [.035, .172], [0, .178]]), .007, .010, 1); const V = Array.from({ length: 7 }, (_, i) => { const a = -PI / 2 + i / 6 * TAU * .92; return [.045 + .026 * Math.cos(a), .034 + .026 * Math.sin(a)]; }); c.rod(m(g, V), .008, .012, 1); c.ball(x + g * .118, y + .215, .021); c.ball(x + g * .042, y + .372, .017); c.ball(x + g * .150, y + .018, .021); c.rod(m(g, [[.09, .012], [.152, .016]]), .013, .013, 1); }
  c.rod(m(1, [[0, .37], [0, .465]]), .009, .010, 1); c.ball(x, y + .472, .015);
}
/* створка ворот: u от петель (0) к створу (LW). Наверху сетка из тех же дуг, внизу филёнка с тремя розетками */
const HOOD = u => { const w = LW, h0 = 1.42, h1 = 2.13, R = (w * w + (h1 - h0) ** 2) / 2 / (h1 - h0); return HI + h1 - R + Math.sqrt(R * R - (w - u) ** 2); };
function leaf(c, f) {
  const o = .10, in3 = [o, o + 3 * b], B0 = .09, shift = (k, fn) => { const s = new Cast(); fn(s); for (let i = 0; i < s.p.length; i += 3) s.p[i] += o + k * b; const e = c.p.length / 3; c.p.push(...s.p); c.n.push(...s.n); c.u.push(...s.u); c.i.push(...s.i.map(q => q + e)); };
  for (let k = 0; k < 3; k++) shift(k, s => bay(s, f, { up: 0, lo: 0 })); c.box(in3[0], in3[1], HI - .01, HI + .01, -.03, .03, 'tb');
  c.box(0, .085, B0, HOOD(.04), -.04, .04, 'b'); c.box(LW - .095, LW, B0, HI + 2.24, -.05, .05, 'b');      // обвязки: у петель и у створа
  { const x = LW - .047, y = HI + 2.24, n = f ? 6 : 10, P = [[.066, 0], [.066, .035], [.040, .06], [.040, .50], [.060, .53], [.060, .56], [.050, .60], [.026, .64], [.002, .655]]; for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < n; j++) { const e = q => [q * TAU / n], [a] = e(j), [a2] = e(j + 1), [r0, h0] = P[i], [r1, h1] = P[i + 1], V = (r, h, q) => c.v([x + r * Math.cos(q), y + h, r * Math.sin(q)], [Math.cos(q) * (h1 - h0 + 1e-6), r0 - r1, Math.sin(q) * (h1 - h0 + 1e-6)]); c.q(V(r0, h0, a), V(r0, h0, a2), V(r1, h1, a2), V(r1, h1, a)); } }      // стержень с кольцом над створом
  c.rod(Array.from({ length: f ? 6 : 13 }, (_, i, n = f ? 5 : 12) => [LW * i / n, HOOD(LW * i / n)]), .024, .036);
  /* сетка дуг: каждая начинается у своей стойки, в том числе у стоек соседней створки, и обрезана верхней тягой и обвязками */
  const cut = P => { const R = [[]], ok = p => p[0] > .05 && p[0] < LW - .05 && p[1] < HOOD(p[0]); for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < 6; k++) { const t = k / 6, p = [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]; if (ok(p)) { if (!R[R.length - 1].length || k % 6 === 0) R[R.length - 1].push(p); else R[R.length - 1].last = p; } else if (R[R.length - 1].length) { const e = R[R.length - 1]; if (e.last) e.push(e.last); R.push([]); } } const e = R[R.length - 1]; if (e.last) e.push(e.last); return R.filter(r => r.length > 1); };
  const arcs = []; for (let k = -3; k <= 6; k++) for (const g of [-1, 1]) { const P = bow(f ? 4 : 8, 3.6).map(([x, y]) => [o + k * b + g * x, HI + y]); arcs.push([k, g]); for (const r of cut(P)) c.rod(r, .029, .030, 0, g * .004); }
  for (let k = 0; k <= 3; k++) quatre(c, o + k * b, f, k === 0 ? 1 : k === 3 ? -1 : 0);
  if (!f) for (let k = 0; k <= 3; k++) for (const g of [-1, 1]) for (const y of [.157, .40, .64, .84, 1.36, 1.55]) { const u = y < 1.2 ? 2 * b - Math.sqrt(4 * b * b - y * y) : b * (1 + (y / b - 1.7321) / .62), x = o + k * b + g * (u + (y < 1.2 ? .046 : 0)), Y = HI + y - (y < 1.2 ? .012 : .045); if (x > .09 && x < LW - .11 && Y < HOOD(x) - .05) c.ball(x, Y, .023); }
  // нижняя филёнка: рама, поясок и три квадрата с розетками
  c.box(.085, LW - .095, LO - .05, LO + .05, -.045, .045, 'lr'); c.box(.085, LW - .095, B0, B0 + .10, -.045, .045, 'lr'); c.box(.085, LW - .095, .945, .975, -.022, .022, 'lr');
  for (let k = 0; k < 9; k++) { const x = o + (k + .5) * d3; if (!f) c.rod(Array.from({ length: 6 }, (_, i) => [x + .055 * Math.cos(i / 5 * PI), .975 + .055 * Math.sin(i / 5 * PI)]), .009, .012, 1); }
  for (let k = 0; k < 3; k++) { const x0 = o + k * b, x = x0 + b / 2, y = .567, R = .30; if (k) c.box(x0 - .028, x0 + .028, B0 + .1, .945, -.03, .03, 'tb'); for (const [g, h] of [[1, 1], [1, -1]]) c.rod([[x - g * .33, y - h * .37], [x + g * .33, y + h * .37]], .017, .014, 0, g * h * .003); const n = f ? 8 : 16; c.rod(Array.from({ length: n + 1 }, (_, i) => [x + .155 * Math.cos(i / n * TAU), y + .155 * Math.sin(i / n * TAU)]), .016, .018, 1); if (f) continue; for (let i = 0; i < 4; i++) { const a = i * PI / 2; c.rod([[x + .16 * Math.cos(a), y + .16 * Math.sin(a)], [x + (i % 2 ? 0 : .33 * Math.cos(a)), y + (i % 2 ? .37 * Math.sin(a) : 0)]], .014, .014); } for (let i = 0; i < 8; i++) c.ball(x + .075 * Math.cos(i * PI / 4), y + .075 * Math.sin(i * PI / 4), .036, 0, .7); c.ball(x, y, .046, 0, .9); }
}

/* ------------------------------------------------ узор столба ворот: раскраска одной грани */
function facing(x, w, h) {                                                // w — ширина грани .4 м, h — от 1.2 до 6.9 м
  const k = h / 5.7, X = u => w / 2 + u * k, Y = y => h - (y - 1.2) * k, BODY = '#fff'; let q = 77; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  x.fillStyle = BODY; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = i % 2 ? 'rgba(96,84,64,.05)' : 'rgba(255,255,255,.10)'; x.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 14); }
  const rel = (f, lw = 5) => { for (const [dx, dy, c, m] of [[2.6, 3.0, 'rgba(58,48,32,.85)', 1.15], [-1.8, -1.8, 'rgba(255,255,255,1)', 1], [0, 0, '#f1ede2', .8]]) { x.save(); x.translate(dx, dy); x.strokeStyle = x.fillStyle = c; x.lineWidth = lw * m; f(); x.restore(); } }, L2 = (a, c, d, e) => { x.beginPath(); x.moveTo(X(a), Y(c)); x.lineTo(X(d), Y(e)); x.stroke(); }, sunk = (a, c, y0, y1, o = .26) => { x.fillStyle = `rgba(84,72,52,${o})`; x.fillRect(X(a), Y(y1), (c - a) * k, (y1 - y0) * k); };
  x.lineCap = x.lineJoin = 'round'; for (const g of [-1, 1]) rel(() => L2(g * .168, 1.25, g * .168, 6.40), 4);                      // валики вдоль рёбер
  // внизу глухая готическая ниша из двух арочек
  sunk(-.135, .135, 1.32, 2.42); rel(() => { x.strokeRect(X(-.135), Y(2.46), .27 * k, 1.16 * k); }, 4); for (const g of [-1, 1]) rel(() => { const c = g * .066; x.beginPath(); x.moveTo(X(c - .056), Y(1.36)); x.lineTo(X(c - .056), Y(2.05)); x.quadraticCurveTo(X(c - .052), Y(2.16), X(c), Y(2.24)); x.quadraticCurveTo(X(c + .052), Y(2.16), X(c + .056), Y(2.05)); x.lineTo(X(c + .056), Y(1.36)); x.stroke(); }, 3.5); rel(() => { x.beginPath(); x.arc(X(0), Y(2.33), .042 * k, 0, 7); x.stroke(); }, 3.5);
  rel(() => { L2(-.15, 2.58, .15, 2.58); L2(-.15, 2.64, .15, 2.64); }, 3.5);
  // веер и висячая гирлянда
  rel(() => { x.beginPath(); x.arc(X(0), Y(5.90), .125 * k, 0, PI); x.closePath(); x.stroke(); for (let i = 1; i < 8; i++) { const a = PI * i / 8; x.beginPath(); x.moveTo(X(.03 * Math.cos(a)), Y(5.90 - .03 * Math.sin(a))); x.lineTo(X(.105 * Math.cos(a)), Y(5.90 - .105 * Math.sin(a))); x.stroke(); } }, 3.6);
  rel(() => { L2(0, 5.77, 0, 4.80); }, 2.6); sunk(-.135, .135, 4.72, 5.76, .10); for (let i = 0; i < 9; i++) { const y = 5.70 - i * .108, e = 1.25 - i * .045; rel(() => { x.beginPath(); x.ellipse(X(0), Y(y), .020 * k * e, .030 * k * e, 0, 0, 7); x.stroke(); }, 4); rel(() => { for (const g of [-1, 1]) { x.beginPath(); x.moveTo(X(g * .012), Y(y - .050)); x.quadraticCurveTo(X(g * .058 * e), Y(y - .020), X(g * .072 * e), Y(y - .052)); x.quadraticCurveTo(X(g * .050 * e), Y(y - .078), X(g * .012), Y(y - .058)); x.fill(); } }, 1); }
  // пояс: рамка, в ней миндалина и две половинки
  sunk(-.155, .155, 6.02, 6.385); rel(() => { x.strokeRect(X(-.155), Y(6.385), .31 * k, .365 * k); }, 4); const lens = (c, s) => { x.beginPath(); x.moveTo(X(c), Y(6.375)); x.quadraticCurveTo(X(c + s * .078), Y(6.20), X(c), Y(6.03)); x.stroke(); }; rel(() => { lens(0, 1); lens(0, -1); lens(-.140, 1); lens(.140, -1); }, 4); rel(() => { x.beginPath(); x.ellipse(X(0), Y(6.20), .012 * k, .085 * k, 0, 0, 7); x.fill(); for (const g of [-1, 1]) for (const e of [-1, 1]) { x.beginPath(); x.arc(X(g * .078), Y(6.20 + e * .145), .014 * k, 0, 7); x.fill(); } }, 2);
  // пальметта под карнизом
  sunk(-.17, .17, 6.47, 6.88, .34); for (let i = 0; i < 9; i++) { const a = PI * (.07 + .86 * i / 8), R = .30 * (.80 + .28 * Math.sin(a)); rel(() => { for (let e = 0; e < 5; e++) { const t = .10 + (R - .10) * e / 4; x.beginPath(); x.ellipse(X(t * Math.cos(a) * .62), Y(6.49 + t * Math.sin(a) * 1.18), (.013 + .004 * e) * k * .8, .024 * k, PI / 2 - Math.atan2(Math.sin(a) * 1.18, Math.cos(a) * .62), 0, 7); x.fill(); } }, 1); } rel(() => { x.beginPath(); x.arc(X(0), Y(6.48), .05 * k, PI, 0); x.fill(); }, 2);
}
const COLOR = '#b9b19f';
/* материалы камня и чугуна для общей сцены; картинки свои, общую череду случайных чисел не трогают */
export function fenceSkins(D, { canvas, texture, std, touch }) {
  let q = 4243; const r = () => (q = q * 16807 % 2147483647) / 2147483647, k = touch ? .5 : 1;
  const paint = texture(canvas(256, 256, (x, w, h) => { x.fillStyle = '#f6f4ee'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { x.fillStyle = i % 3 ? `rgba(92,80,60,${.03 + r() * .05})` : `rgba(255,255,255,${.10 + r() * .12})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 3 + r() * 22); } for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(122,84,52,${.05 + r() * .09})`; x.beginPath(); x.ellipse(r() * w, r() * h, 2 + r() * 9, 3 + r() * 16, 0, 0, 7); x.fill(); } }, k)); paint.repeat.set(1 / 1.3, 1 / 1.3);
  D.ogI = std({ color: COLOR, roughness: .58, metalness: .08, map: paint });
  D.ogP = std({ color: COLOR, roughness: .60, metalness: .08, map: texture(canvas(144, 2048, facing, k), true, false) });
  const st = texture(canvas(512, 512, (x, w, h) => { x.fillStyle = '#a09683'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.fillStyle = i % 2 ? `rgba(92,82,64,${.03 + r() * .06})` : `rgba(236,230,214,${.05 + r() * .09})`; x.beginPath(); x.ellipse(r() * w, r() * h, 14 + r() * 70, 10 + r() * 46, r() * 3, 0, 7); x.fill(); } for (let i = 0; i < 15000; i++) { x.fillStyle = i % 2 ? 'rgba(72,62,46,.15)' : 'rgba(246,240,226,.16)'; const s = 1 + r() * 1.8; x.fillRect(r() * w, r() * h, s, s); } for (const v of [.18, .71]) { x.fillStyle = 'rgba(58,48,36,.55)'; x.fillRect(v * w, 0, 2.2, h); x.fillStyle = 'rgba(255,250,238,.28)'; x.fillRect(v * w + 2.4, 0, 1.6, h); } }, k)); st.repeat.set(1 / 2.6, 1 / 2.6); D.ogS = std({ color: '#ffffff', roughness: .93, map: st });
}
/* решётка и створки: одно звено повторено много раз. Вблизи подробное, издали простое, на телефоне издали картинка с прозрачностью */
export function lattice({ touch, mats, own = m => m, canvas, texture, eagle, aniso = 4 }) {
  const root = new T.Group(), mk = (fn, ...a) => { const c = new Cast(); fn(c, ...a); return c.geo(); }, near = mk(bay, 0), far = mk(bay, 1), M4 = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(), iron = mats.ogI; root.name = 'ograda'; root.info = { near: near.index.count / 3, far: far.index.count / 3 };
  let flat = null, plane = null; if (touch) {
    const t = texture(canvas(128, 1024, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); const g = far.attributes.position, I = far.index, k = h / 5, U = i => g.getX(i) / b * w, V = i => h - (g.getY(i) - .9) * k; x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = .7; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), c = I.getX(i + 1), e = I.getX(i + 2); x.beginPath(); x.moveTo(U(a), V(a)); x.lineTo(U(c), V(c)); x.lineTo(U(e), V(e)); x.closePath(); x.fill(); x.stroke(); } }, 1), false); t.anisotropy = aniso;
    flat = new T.MeshStandardMaterial({ color: COLOR, roughness: .6, metalness: .08, alphaMap: t, transparent: true, depthWrite: false, side: T.DoubleSide }); own(flat); flat.name = 'ogF'; plane = new T.PlaneGeometry(1, 5); plane.translate(.5, 3.4, 0);
  }
  const lod = (L0, c, list) => { const o = new T.LOD(); o.position.set(c[0], G, c[1]); list.forEach(([m, d]) => o.addLevel(m, d)); L0.add(o); }, inst = (g, m, A) => { const o = new T.InstancedMesh(g, m, A.length); A.forEach((q, i) => o.setMatrixAt(i, q)); o.computeBoundingSphere(); o.receiveShadow = true; return o; };
  for (const r of RUNS) r.s.forEach(([s, , lo], i) => { if (!lo) return; const e = r.s[i + 1], s0 = s - .01, l = e[0] - half(e[1]) + .01 - s0, o = at(r, s0), g = mk(bay, 0, { up: 0 }), m = new T.Mesh(g, iron); m.matrixAutoUpdate = false; m.matrix.makeBasis(new T.Vector3(r.d[0] * l / b, 0, r.d[1] * l / b), Y, new T.Vector3(-r.d[1], 0, r.d[0])).setPosition(o[0], G, o[1]); m.name = 'og-low'; m.castShadow = m.receiveShadow = true; root.add(m); });      // у свеса придела звено без дуг
  for (const r of RUNS) for (const [i0, i1] of [[0, r.s.findIndex(q => q[1] === 'g')], [r.s.findIndex(q => q[1] === 'g') + 1, r.s.length - 1]]) {      // по половине участка: своя середина, своя подробность
    const A = [], F = [], c = at(r, (r.s[i0][0] + r.s[i1][0]) / 2); X.set(r.d[0], 0, r.d[1]); Z.set(-r.d[1], 0, r.d[0]);
    for (let i = i0; i < i1; i++) { const [p, q] = [r.s[i], r.s[i + 1]], s0 = p[0] + half(p[1]) - .01, s1 = q[0] - half(q[1]) + .01, l = s1 - s0; if (l < .3 || p[2]) continue; const n = Math.max(1, Math.round(l / b)); for (let j = 0; j < n; j++) { const o = at(r, s0 + l * j / n); A.push(M4.clone().makeBasis(X.clone().multiplyScalar(l / n / b), Y, Z).setPosition(o[0] - c[0], 0, o[1] - c[1])); } const o = at(r, s0); F.push([M4.clone().makeBasis(X.clone().multiplyScalar(l), Y, Z).setPosition(o[0] - c[0], 0, o[1] - c[1]), n]); }
    const m0 = inst(near, iron, A), m1 = inst(far, iron, A); m0.name = m1.name = 'og-bays'; m1.userData.cast = true;
    if (!touch) { lod(root, c, [[m0, 0], [m1, 62]]); continue; }
    const g = new T.Group(); for (const [m, n] of F) { const p = plane.clone(), uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n); p.applyMatrix4(m); const o = new T.Mesh(p, flat); o.receiveShadow = true; g.add(o); } m1.layers.disableAll(); g.add(m1); lod(root, c, [[m0, 0], [g, 23]]);
  }
  const Ln = mk(leaf, 0), Lf = mk(leaf, 1); root.info.leaf = [Ln.index.count / 3, Lf.index.count / 3];
  for (const { r, c, w } of GATES) { const o = at(r, c), two = LEAVES.filter(q => q.r === r), M = two.map(q => { const p = leafAt(q, 0), e = leafAt(q, 1), l = Math.hypot(e[0] - p[0], e[1] - p[1]), x = [(e[0] - p[0]) / l, (e[1] - p[1]) / l]; return M4.clone().makeBasis(X.set(x[0] * q.k, 0, x[1] * q.k), Y, Z.set(-x[1], 0, x[0])).setPosition(p[0] - o[0], 0, p[1] - o[1]); }); const a = inst(Ln, iron, M), e = inst(Lf, iron, M); a.name = e.name = 'og-leaf'; e.userData.cast = true; lod(root, o, [[a, 0], [e, touch ? 20 : 46]]); }
  if (eagle) {                                                              // орлы смотрят наружу, парой: скипетры у обоих с дальней от проезда стороны, державы с ближней (снимок 1896–1904 годов)
    const mirror = e => { const g = e.clone(), p = g.attributes.position, q = g.attributes.normal, I = g.index; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); q.setX(i, -q.getX(i)); } for (let i = 0; i < I.count; i += 3) { const v = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, v); } return g; };
    const A = [[], []]; for (const { r } of GATES) { const n = [r.d[1] * r.in, -r.d[0] * r.in], R = [n[1], -n[0]], two = r.s.filter(q => q[1] === 'g').map(q => at(r, q[0])).sort((a, c) => a[0] * R[0] + a[1] * R[1] - c[0] * R[0] - c[1] * R[1]); two.forEach((o, i) => A[i].push(M4.clone().makeBasis(X.set(R[0], 0, R[1]), Y, Z.set(n[0], 0, n[1])).setPosition(o[0], G + ORY, o[1]))); }
    const two = [eagle, mirror(eagle)].map((g, i) => { const m = inst(g, mats.gold, A[i]); m.name = 'og-eagles'; m.userData.cast = true; root.add(m); return m; });
    root.eagles = e => [e, mirror(e)].forEach((g, i) => { two[i].geometry.dispose(); two[i].geometry = g; two[i].computeBoundingSphere(); });      // подробная лепка приходит позже
  }
  root.updateMatrixWorld(true); return root;
}
