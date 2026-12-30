// Кремлёвские стены, все девятнадцать прясел кольцом. Размеры каждого прясла (толщина, высота, зубцы, парапеты, бойницы, ряды кирпича) из таблицы измерений
// в книге С. П. Бартенева «Московский Кремль в старину и теперь», 1912, с. 95–97. Рисунок зубцов, арок, пояса ширинок и лестниц по снимкам 1889–1911 годов. Башни здесь не трогаются.
// Оси участка: u вдоль стены, v высота, t поперёк, плюс наружу. Всё в метрах.
import * as T from './three.module.min.js';

const PI = Math.PI, MAX = Math.max, MIN = Math.min;
/* T толщина; hi, wi внутренний парапет; hp, g перила между зубцами и просвет; hm, w, th зубец над перилами; r доля рога; sl бойницы [от полу, внутри выс., шир., снаружи выс., шир.]; every: бойница в каждом зубце, two: то одна, то две, иначе через один
   ar арки изнутри [шаг, полупролёт, шелыга ниже хода, глубина]; sh ширинки [ширина, высота, шаг, сухарики]; c оттенок кирпича; li, lo побелка изнутри и снаружи; base: 1 валик у земли, 2 нижняя часть толще */
const S = {
  1: { T: 3.71, hi: 1.22, wi: .71, hp: 1.02, g: .645, hm: 2.44, w: .93, th: .71, r: 6 / 29, sl: [[1.89, .84, .47, .84, .156]], ar: [7.3, 2.6, 2.1, .95], sh: [.84, .80, 1.09, 1], c: [1.10, .98, .88], li: .16, lo: .12 },
  2: { T: 4.09, hi: 1.33, wi: .71, hp: 1.04, g: .71, hm: 2.49, w: .956, th: .667, r: 6 / 32, sl: [[1.69, .845, .27, .845, .156]], ar: [7.3, 2.6, 2.1, .95], sh: [.84, .85, 1.09, 1], c: [.86, .82, .82], li: .16, lo: .12 },
  3: { T: 3.64, hi: 1.31, wi: .69, hp: .845, g: .667, hm: 2.42, w: .93, th: .667, r: 7 / 32, sl: [[1.53, .81, .28, .81, .156], [1.72, .81, .28, .81, .156]], ar: [7.9, 3.0, 2.0, 1.0], sh: [.84, .85, 1.09, 1], c: [.94, .87, .84], li: .42, lo: .42 },
  4: { T: 4.18, hi: 1.38, wi: .60, hp: .89, g: 1.13, hm: 2.96, w: 1.87, th: .656, r: 11 / 39, sl: [[.62, .71, .356, .71, .178], [1.62, .60, .356, .38, .178]], two: 1, ar: [7.3, 2.35, 2.6, 1.0], sh: [.62, .66, .83, 0], c: [1.04, .92, .88], li: .52, lo: .46 },
  5: { T: 5.07, hi: .756, wi: .58, hp: .73, g: .93, hm: 2.09, w: 1.0, th: .667, r: 8 / 32, sl: [[.10, .56, .27, .27, .133], [1.45, .62, .27, .62, .133]], every: 1, ar: [7.2, 2.28, 1.0, 1.3], sh: [.60, .42, .83, 0], c: [.96, .90, .88], li: .40, lo: .44, base: 1 },
  6: { T: 4.87, hi: .89, wi: .62, hp: .80, g: .80, hm: 2.44, w: 1.02, th: .667, r: 8 / 32, sl: [[.18, .62, .27, .62, .178], [1.51, .60, .27, .60, .178]], every: 1, ar: [7.2, 2.28, 1.0, 1.3], sh: [.62, .54, .83, 0], c: [.88, .78, .78], li: .36, lo: .48, base: 1 },
  7: { T: 4.98, hi: .89, wi: .73, hp: .82, g: .82, hm: 2.36, w: 1.02, th: .667, r: 8 / 31, sl: [[.10, .60, .28, .60, .178], [1.50, .60, .27, .60, .178]], every: 1, ar: [7.2, 2.28, 1.0, 1.3], sh: [.62, .54, .83, 0], c: [.95, .89, .86], li: .36, lo: .48, base: 1 },
  8: { T: 4.89, hi: .93, wi: .71, hp: .80, g: .71, hm: 2.44, w: 1.09, th: .667, r: 8 / 32, sl: [[.40, .60, .245, .60, .178], [1.38, .60, .245, .60, .178]], every: 1, ar: [7.2, 2.28, 1.0, 1.3], sh: [.62, .58, .83, 0], c: [.95, .89, .86], li: .36, lo: .48, base: 1 },
  9: { T: 4.76, hi: .98, wi: .69, hp: .78, g: .78, hm: 2.40, w: 1.07, th: .667, r: 8 / 33, sl: [[.40, .58, .245, .58, .178], [1.40, .60, .245, .60, .178]], every: 1, ar: [7.2, 2.28, 1.0, 1.3], sh: [.62, .62, .83, 0], c: [.95, .89, .86], li: .36, lo: .48, base: 1 },
  10: { T: 4.45, hi: .83, wi: .71, hp: .756, g: .667, hm: 2.76, w: 1.07, th: .66, r: 8 / 37, sl: [[.13, .60, .245, .60, .178]], every: 1, ar: [7.2, 2.28, 1.0, 1.3], sh: [.62, .50, .83, 0], c: [.95, .89, .86], li: .34, lo: .46, base: 1 },
  11: { T: 4.45, hi: .83, wi: .71, hp: .82, g: .60, hm: 2.04, w: .867, th: .66, r: 7 / 28, sl: [[.71, .58, .22, .58, .15]], every: 1, ar: [7.2, 2.28, 1.0, 1.2], sh: [.62, .50, .83, 0], c: [1.08, .95, .84], li: .26, lo: .30, base: 1 },
  12: { T: 3.60, hi: 1.13, wi: .756, hp: .80, g: .845, hm: 2.16, w: 1.91, th: .756, r: 11 / 26, sl: [[.60, .91, .40, .756, .133]], ar: [7.3, 2.6, 2.1, .95], sh: [.80, .74, 1.05, 0], c: [.95, .88, .84], li: .2, lo: .2 },
  13: { T: 4.93, hi: .78, wi: .71, hp: .58, g: .845, hm: 2.71, w: 1.96, th: .667, r: 11 / 36, sl: [[.73, .756, .29, .756, .156]], c: [1.04, .95, .88], li: .2, lo: .22 },
  14: { T: 3.96, hi: 0, wi: 0, hp: .58, g: .93, hm: 2.67, w: 1.87, th: .667, r: 11 / 36, sl: [[.67, .73, .27, .73, .133]], c: [.94, .88, .84], li: .2, lo: .22 },
  15: { T: 2.98, hi: 0, wi: 0, hp: 0, g: .71, hm: 1.69, w: 1.07, th: .49, r: 7 / 22, sl: [[.10, .69, .40, .69, .133]], c: [.90, .80, .77], li: .2, lo: .2, base: 2 },
  16: { T: 2.98, hi: 0, wi: 0, hp: 0, g: .71, hm: 1.73, w: 1.07, th: .53, r: 7 / 22, sl: [[.10, .67, .36, .67, .156]], c: [1.02, .90, .86], li: .2, lo: .2, base: 2 },
  17: { T: 3.69, hi: 0, wi: 0, hp: .82, g: .756, hm: 1.93, w: 1.07, th: .645, r: 7 / 26, sl: [[.756, .55, .29, .55, .167]], c: [.84, .76, .72], li: .16, lo: .14 },
  18: { T: 4.53, hi: .69, wi: .667, hp: .53, g: .733, hm: 1.93, w: 1.07, th: .69, r: 7 / 25, sl: [[.38, .756, .38, .71, .156]], ar: [9.1, 3.25, 1.85, .95], c: [.96, .92, .90], li: .30, lo: .12 },
  19: { T: 4.45, hi: .845, wi: .645, hp: .444, g: .733, hm: 1.96, w: 1.09, th: .69, r: 7 / 25, sl: [[.31, .756, .42, .71, .156]], ar: [9.1, 3.25, 1.85, .95], c: [1.0, .90, .86], li: .18, lo: .12 }
};
/* уровень боевого хода. От Никольской до Набатной он один, дальше к реке ступенями вниз, как в 1912 году. Вдоль реки ход поднят на 3 м против обмера: сад и набережная на карте лежат выше настоящих, а высота самой стены верная */
const UP = 10.115, MID = 2.645, LOW = -2.33, KON = -8.55, RIV = -11.7, ARS = -.65, WEST = 1.6, BOR = -9.79;
/* участки ломаной WALL: номер по таблице, полширины башен в начале и в конце (0: угол без башни, минус: стык встык, насколько стена заходит за угол), куски [от, до, ход, ход в конце лестницы, свой номер]; отрицательное место считается от конца */
const LINE = [      // между двумя кусками прясла от Набатной до Спасской (номера 2 и 1) стоит Царская башня, её низ в bashni.js
  [9, 4.6, 6.1, [[0, 0, RIV]]], [8, 6.1, 0, [[0, 0, RIV]]], [8, 0, 4.9, [[0, 0, RIV]]], [7, 4.9, 4.2, [[0, 0, RIV]]], [6, 4.2, 0, [[0, 0, RIV]]], [6, 0, 4.4, [[0, 0, RIV]]],
  [5, 4.4, 0, [[0, -10.3, RIV], [-10.3, -5.0, RIV, KON], [-5.0, 0, KON]]], [4, 0, 6.3, [[0, 0, KON]]],      // у Беклемишевской стены сходятся углом, башня стоит снаружи
 
  [3, 7.35, 5.0, [[0, -35.4, LOW], [-35.4, -27.3, LOW, MID], [-27.3, 0, MID]]], [2, 5.0, 7.4, [[0, 51.245, UP], [55.755, 0, UP, undefined, 1]]], [19, 7.4, 5.2, [[0, 0, UP]]], [18, 5.2, 7.4, [[0, 0, UP]]],
  [17, 7.4, 9.0, [[0, 0, .95]]], [16, 9.0, 0, [[0, 0, ARS]]], [15, 0, 7.4, [[0, -45.6, ARS], [-45.6, -35.7, ARS, 5.75], [-35.7, 0, 5.75]]], [14, 7.4, -.01, [[0, 0, WEST - .01]]],
  [13, -.18, -.36, [[0, 0, WEST]]], [12, -.01, -2.2, [[0, 0, WEST - .01]]], [11, 1.6, 0, [[0, -6.4, BOR], [-6.4, -3.1, BOR, RIV], [-3.1, 0, RIV]]], [10, 0, 4.6, [[0, 0, RIV]]]
];

const lin = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2) * 255); };
const STONE = lin('#b3aa99'), SLAB = lin('#a8a193'), ASPH = lin('#8d8a83'), GUT = lin('#77736a'), PIPE = lin('#46504a'), STEP = lin('#a59d8e'), WHITE = lin('#beb6a5'), HOLE = lin('#1b1613');

/* кусок сетки: вершины копятся в плотных массивах */
class Heap {
  constructor() { this.n = this.k = 0; this.size(3000); }
  size(c) { const g = (A, a, m) => { const b = new A(c * m); if (a) b.set(a); return b; }; this.cap = c; this.P = g(Float32Array, this.P, 3); this.N = g(Int8Array, this.N, 3); this.U = g(Float32Array, this.U, 2); this.C = g(Uint8Array, this.C, 4); this.A = g(Uint8Array, this.A, 1); this.I = g(Uint32Array, this.I, 3); }
  geo() {
    const g = new T.BufferGeometry(), n = this.n; g.setAttribute('position', new T.BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(this.N.slice(0, n * 3), 3, true)); g.setAttribute('uv', new T.BufferAttribute(this.U.slice(0, n * 2), 2));
    g.setAttribute('color', new T.BufferAttribute(this.C.slice(0, n * 4), 4, true)); g.setAttribute('ao', new T.BufferAttribute(this.A.slice(0, n), 1, true)); g.setIndex(new T.BufferAttribute(n < 65536 ? Uint16Array.from(this.I.subarray(0, this.k)) : this.I.slice(0, this.k), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

/* кисть одного участка: многоугольники в осях участка */
function brush(o, d, n, heaps, at) {
  const c = [160, 160, 160, 0]; let rnd = 7;
  const b = {
    paint(q, a = 1) { for (let i = 0; i < 3; i++) c[i] = MIN(255, q[i]); c[3] = MIN(255, a * 255); }, r: () => (rnd = rnd * 16807 % 2147483647) / 2147483647,
    /* V выпуклый контур, h куда смотрит, ao число или по вершинам, map: 0 лицо, 1 торец, 2 верх, 3 асфальт (общая картинка для всех участков, без кирпичных швов), или свои координаты картинки */
    poly(V, h, ao, map = 0) {
      const H = heaps[at(V[0][0])], m = V.length; let x = 0, y = 0, z = 0; for (let i = 0; i < m; i++) { const p = V[i], q = V[(i + 1) % m]; x += (p[1] - q[1]) * (p[2] + q[2]); y += (p[2] - q[2]) * (p[0] + q[0]); z += (p[0] - q[0]) * (p[1] + q[1]); }
      const l = Math.hypot(x, y, z); if (l < 1e-7) return; const s = x * h[0] + y * h[1] + z * h[2] < 0 ? -1 : 1, nu = x / l * s, nv = y / l * s, nt = z / l * s, wx = Math.round((d[0] * nu + n[0] * nt) * 127), wy = Math.round(nv * 127), wz = Math.round((d[1] * nu + n[1] * nt) * 127);
      if (H.n + m > H.cap || H.k + m * 3 > H.cap * 3) H.size(H.cap * 2); const f = H.n; for (let i = 0; i < m; i++) {
        const p = V[i], e = H.n++, j = e * 3; H.P[j] = o[0] + d[0] * p[0] + n[0] * p[2]; H.P[j + 1] = p[1]; H.P[j + 2] = o[1] + d[1] * p[0] + n[1] * p[2]; H.N[j] = wx; H.N[j + 1] = wy; H.N[j + 2] = wz;
        if (map === 3) { H.U[e * 2] = H.P[j] * .11; H.U[e * 2 + 1] = H.P[j + 2] * .11; } else { H.U[e * 2] = map === 0 || map === 2 ? p[0] : map === 1 ? p[2] : map[i][0]; H.U[e * 2 + 1] = map === 0 || map === 1 ? p[1] : map === 2 ? p[2] : map[i][1]; } H.C[e * 4] = c[0]; H.C[e * 4 + 1] = c[1]; H.C[e * 4 + 2] = c[2]; H.C[e * 4 + 3] = c[3]; H.A[e] = 255 * (ao.length ? ao[i] : ao);
      }
      for (let i = 1; i + 1 < m; i++) { const w = V[i], q = V[i + 1], a = V[0], ux = w[0] - a[0], uy = w[1] - a[1], uz = w[2] - a[2], vx = q[0] - a[0], vy = q[1] - a[1], vz = q[2] - a[2]; if ((uy * vz - uz * vy) ** 2 + (uz * vx - ux * vz) ** 2 + (ux * vy - uy * vx) ** 2 < 1e-12) continue; H.I[H.k++] = f; H.I[H.k++] = s > 0 ? f + i : f + i + 1; H.I[H.k++] = s > 0 ? f + i + 1 : f + i; }
    },
    /* прямоугольник: лицо (t), торец (u), верх (v) */
    f(u0, u1, v0, v1, t, s, ao = .95) { if (u1 - u0 > 1e-4 && v1 - v0 > 1e-4) b.poly([[u0, v0, t], [u1, v0, t], [u1, v1, t], [u0, v1, t]], [0, 0, s], ao.length ? [ao[0], ao[0], ao[1], ao[1]] : ao); },
    e(u, t0, t1, v0, v1, s, ao = .9) { if (v1 - v0 > 1e-4) b.poly([[u, v0, t0], [u, v0, t1], [u, v1, t1], [u, v1, t0]], [s, 0, 0], ao, 1); },
    l(u0, u1, t0, t1, v, ao = .95, s = 1) { b.poly([[u0, v, t0], [u1, v, t0], [u1, v, t1], [u0, v, t1]], [0, s, 0], ao, 2); }
  }; return b;
}

/* lite: для телефона, без сквозных бойниц и мелких граней */
export function steny({ WALL, ground, lite = false }) {
  const WN = WALL.slice(0, -1).map((p, i) => { const q = WALL[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; }), out = [];
  LINE.forEach(([no, ra, rb, parts], i) => {
    const A = WALL[i], B = WALL[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = WN[i], miter = j => { const N = WN[j]; return N ? (N[0] * d[0] + N[1] * d[1]) / (1 + N[0] * n[0] + N[1] * n[1]) : 0; };
    const K = Math.max(1, Math.round(L / 85)), heaps = Array.from({ length: K }, () => new Heap()), b = brush(A, d, n, heaps, u => MAX(0, MIN(K - 1, Math.floor(u / L * K)))), pos = (u, t) => [A[0] + d[0] * u + n[0] * t, A[1] + d[1] * u + n[1] * t], gr = (u, t) => ground(...pos(u, t));
    const own = no => { const s = S[no], to = s.T / 2; return { s, no, i, L, b, lite, to, ti: -to, tm: to - s.th, brick: (a, k = 1) => b.paint(s.c.map(v => v * 160 * k), MIN(.96, a)), gO: u => MIN(gr(u, to + 1.3), gr(u, to + 2.6)), gI: u => MIN(gr(u, -to - .3), gr(u, -to - 1.4)) }; };
    const joint = (j, no, no2) => { const N = WN[j], p = S[no], q = S[no2]; if (!N || !q || p.T === q.T && p.wi === q.wi || !p.wi || !q.wi) return [miter(j), 0]; const c = N[0] * n[0] + N[1] * n[1], e = N[0] * d[0] + N[1] * d[1], at = (x, y) => (y - x * c) / e, a1 = at(-p.T / 2, -q.T / 2), k = (at(p.wi - p.T / 2, q.wi - q.T / 2) - a1) / p.wi; return [k, a1 + k * p.T / 2]; };
    const P = parts.map(([a, z, h, h1, k]) => ({ a: a < 0 ? L + a : a, b: z > 0 ? z : L + z, H: h, H1: h1, no: k || no }));
    P.forEach((p, j) => {
      const first = j === 0, last = j === P.length - 1; const J = (on, k) => on && LINE[k] ? joint(k, p.no, LINE[k][0]) : [0, 0], ja = J(first && !ra, i - 1), jb = J(last && !rb, i + 1); p.ka = ja[0]; p.kb = jb[0]; p.a += ja[1]; p.b += jb[1]; p.xa = ja[1]; p.xb = jb[1];
      if (first && ra) p.a = ra > 0 ? ra - 1.1 : ra; if (last && rb) p.b = rb > 0 ? L - rb + 1.1 : L - rb; p.ra = first && ra > 0 ? ra : p.a; p.rb = last && rb > 0 ? L - rb : p.b;
      const W = own(p.no); if (p.H1 !== undefined) stair(W, p); else { p.s0 = !first; p.s1 = !last; p.c0 = first && ra < 0 || !first && P[j - 1].no !== p.no; p.c1 = last && rb < 0 || !last && P[j + 1].no !== p.no; span(W, p); }
    });
    for (const h of heaps) if (h.k) out.push(h.geo());
  });
  return out;
}

/* прямой кусок с одним уровнем хода */
function span(W, q) {
  const { s, b, to, ti, tm, lite, brick, gO, gI } = W, H = q.H, uS = t => q.a + t * q.ka, uE = t => q.b + t * q.kb, len = q.b - q.a;
  /* полоса между двумя линиями профиля [t, v], v может зависеть от u */
  const strip = (p0, p1, h, a0 = .95, a1 = a0, map = 0, du = 3.7) => { const m = MAX(1, Math.ceil(len / du)), V = (p, k) => { const u = uS(p[0]) + (uE(p[0]) - uS(p[0])) * k; return [u, p[1].call ? p[1](u) : p[1], p[0]]; }; for (let k = 0; k < m; k++) b.poly([V(p0, k / m), V(p0, (k + 1) / m), V(p1, (k + 1) / m), V(p1, k / m)], h, [a0, a0, a1, a1], map); };
  const F = [0, 0, 1], R = [0, 0, -1], Y = [0, 1, 0], D = [0, -1, 0], big = 9;
  outer(W, strip, H);      // наружу
  /* --- боевой ход: асфальт и желоба вдоль парапетов */
  const wi = ti + s.wi, G = .24; b.paint(ASPH); strip([wi + G, H], [tm - G, H], Y, .95, .95, 3, big); b.paint(GUT); strip([wi, H], [wi + G, H], Y, .72, .92, 3, big); strip([tm - G, H], [tm, H], Y, .92, .72, 3, big); b.paint(STONE); strip([tm, H], [to, H], Y, .9, .9, 2, big);
  zubcy(W, q, uS, uE);
  /* --- внутрь: арки, поясок, парапет с ширинками */
  if (s.ar) arcade(W, q, uS, uE); else { brick(s.li); strip([ti, u => gI(u) - 1.3], [ti, u => gI(u) + 1.6], R, .75, .92); strip([ti, u => gI(u) + 1.6], [ti, H], R, .92); }
  const wide = !s.sh, pro = wide ? [[0, -1.05], [.10, -.95], [.10, -.65], [.32, -.48], [.32, -.10], [0, .02]] : [[0, -.24], [.09, -.15], [.09, -.05], [0, .01]]; brick(s.li + .04);
  if (s.hi) {
    for (let k = 0; k + 1 < pro.length; k++) strip([ti - pro[k][0], H + pro[k][1]], [ti - pro[k + 1][0], H + pro[k + 1][1]], pro[k + 1][0] > pro[k][0] ? [0, -1, -1] : pro[k + 1][0] < pro[k][0] ? Y : R, .8);
    const h = s.hi - .07; if (wide || lite) { strip([ti, H], [ti, H + h], R, .92); if (s.sh) panels(W, q, uS, uE, h); } else panels(W, q, uS, uE, h);
    brick(s.li + .1); strip([wi, H - .05], [wi, H + h], F, .8, .95); b.paint(SLAB); strip([ti, H + h - .02], [ti - .06, H + h + .02], [0, -1, -1], .8); strip([ti - .06, H + h + .02], [ti - .06, H + h + .08], R, .95); strip([ti - .06, H + h + .08], [wi + .05, H + h + .08], Y, 1, 1, 2, 2.6); strip([wi + .05, H + h + .02], [wi + .05, H + h + .08], F, .95); strip([wi, H + h - .02], [wi + .05, H + h + .02], [0, -1, 1], .8);
    /* в углу без башни сходятся парапеты разной высоты: торец закрыт */
    for (const [on, U, e] of [[q.xa, uS, -1], [q.xb, uE, 1]]) if (on) { const Z = (t0, t1, v0, v1) => b.poly([[U(t0), v0, t0], [U(t1), v0, t1], [U(t1), v1, t1], [U(t0), v1, t0]], [e, 0, 0], .9, 1); brick(s.li + .05); Z(ti, wi, H - .05, H + h); b.paint(SLAB); Z(ti - .06, wi + .05, H + h, H + h + .08); }
  } else { b.paint(SLAB); strip([ti, H - .22], [ti - .10, H - .10], [0, -1, -1], .8); strip([ti - .10, H - .10], [ti - .10, H + .06], R, .95); strip([ti - .10, H + .06], [ti + .34, H + .06], Y, 1, 1, 2); strip([ti + .34, H - .02], [ti + .34, H + .06], F, .9); }
  /* --- торцы там, где стена кончается без башни, и у лестниц */
  for (const [on, full, u, e] of [[q.s0, q.c0, q.a, -1], [q.s1, q.c1, q.b, 1]]) { if (!on && !full) continue; brick(s.li + .05); if (full) { const g = MIN(gO(u), gI(u)) - 1.4; b.e(u, ti, to, g, H, e, .9); } if (s.hi) b.e(u, ti, wi, H - .05, H + s.hi + .01, e); if (s.hp) b.e(u, tm, to, H - .05, H + s.hp, e); }
  /* --- водосточные трубы: жёлоб хода выведен сквозь стену наружу. По снимкам трубы есть у башен, шаг между ними принят условно */
  const m = MAX(2, Math.round((q.rb - q.ra) / 34)); if (len > 20) for (let k = q.ka || q.c0 ? 1 : 0; k < (q.kb || q.c1 ? m - 1 : m); k++) { const u = q.ra + 1.6 + (q.rb - q.ra - 3.2) * k / (m - 1), g = gO(u), t = to + .13, N = lite ? 4 : 6; b.paint(PIPE); const y1 = H - .36, y0 = MAX(g + .25, g + (s.base ? 1.5 : .75)), r = .075, ring = (a, y) => [u + r * Math.cos(a), y, t + r * Math.sin(a)]; for (let j = 0; j < N; j++) { const a = j / N * 2 * PI, c = (j + 1) / N * 2 * PI, x = (a + c) / 2; b.poly([ring(a, y0), ring(c, y0), ring(c, y1), ring(a, y1)], [Math.cos(x), 0, Math.sin(x)], .9); } b.f(u - .15, u + .15, y1, y1 + .26, t + .13, 1); b.e(u - .15, to, t + .13, y1, y1 + .26, -1); b.e(u + .15, to, t + .13, y1, y1 + .26, 1); b.l(u - .15, u + .15, to, t + .13, y1 + .26); b.l(u - .15, u + .15, to, t + .13, y1, .6, -1); }
}

/* наружная сторона: цоколь и лицо стены до высоты H */
function outer(W, strip, H) {
  const { s, b, to, lite, brick, gO } = W, F = [0, 0, 1], Y = [0, 1, 0];
  if (s.base === 1) {      // белокаменный цоколь с валиком
    b.paint(WHITE); const g = k => u => gO(u) + k; strip([to + .34, g(-1.4)], [to + .17, g(1.10)], F, .7, .85); if (lite) strip([to + .17, g(1.10)], [to, g(1.38)], [0, 1, 1], .9); else { const r = [[.17, 1.10], [.28, 1.15], [.32, 1.24], [.27, 1.33], [0, 1.39]]; for (let k = 0; k < 4; k++) strip([to + r[k][0], g(r[k][1])], [to + r[k + 1][0], g(r[k + 1][1])], k < 1 ? [0, -1, 1] : [0, .6, 1], .85); }
    brick(s.lo); strip([to, g(1.38)], [to, g(3.2)], F, .82, .95); brick(s.lo + .04); strip([to, g(3.2)], [to, H], F, .95);
  } else if (s.base === 2) {      // у Арсенала низ стены толще на 1,69 м
    const g = k => u => gO(u) + k, e = to + 1.69; brick(s.lo + .1, .92); strip([e, g(-1.4)], [e, g(2.24)], F, .75, .92); b.paint(STONE); strip([e, g(2.24)], [e + .07, g(2.31)], [0, -.5, 1], .85); strip([e + .07, g(2.31)], [to, g(2.62)], Y, .95, .8, 2); brick(s.lo); strip([to, g(2.62)], [to, H], F, .85, .95);
  } else { const g = k => u => gO(u) + k; b.paint(WHITE); strip([to + .16, g(-1.4)], [to + .14, g(.55)], F, .7, .85); strip([to + .14, g(.55)], [to, g(.66)], Y, .9, .85, 2); brick(s.lo + .05, .94); strip([to, g(.66)], [to, g(2.6)], F, .82, .95); brick(s.lo); strip([to, g(2.6)], [to, H], F, .95); }
}

/* ряд зубцов с низкими перилами между ними */
function zubcy(W, q, uS, uE) {
  const { s, b, to, tm, brick, lite } = W, H = q.H, ts = W.i === 9 ? s.g / 2 : 0, lo = (q.ka ? MAX(uS(to), uS(tm)) : q.ra) - (q.s0 ? ts : 0), hi = (q.kb ? MIN(uE(to), uE(tm)) : q.rb) + (q.s1 ? ts : 0), pit = s.w + s.g, n = MAX(1, Math.round((hi - lo) / pit)), st = (hi - lo) / n, tf = to - .004; let e0 = MIN(uS(to), uS(tm));
  const rail = (u0, u1) => {      // перила между зубцами, сверху белый камень.
    if (!s.hp || u1 - u0 < .02) return; const h = H + s.hp, k = .05; brick(s.lo + .08); b.f(u0, u1, H - .05, h - .04, tf, 1); brick(s.li + .14); b.f(u0, u1, H - .05, h - .04, tm, -1, [.78, .9]); b.paint(STONE);
    if (lite) { b.l(u0, u1, tm, tf, h - .04); return; } b.f(u0, u1, h - .06, h, tf + k, 1); b.f(u0, u1, h - .06, h, tm - k, -1); b.l(u0, u1, tm - k, tf + k, h); b.l(u0, u1, tf, tf + k, h - .06, .7, -1); b.l(u0, u1, tm - k, tm, h - .06, .7, -1); for (const [u, e] of [[u0, -1], [u1, 1]]) for (const [t0, t1] of [[tm - k, tm], [tf, tf + k]]) b.e(u, t0, t1, h - .06, h, e, .8);      // торцы плит у зубцов
  };
  if (hi - lo > s.w + .3) for (let k = 0; k < n; k++) { const c = lo + (k + .5) * st; rail(e0, c - s.w / 2); const m = s.sl.length, S1 = s.every ? [s.sl[k % m]] : s.two ? (k % 2 ? s.sl : [s.sl[0]]) : k % 2 ? [s.sl[(k >> 1) % m]] : []; zubec(W, c, H, S1); e0 = c + s.w / 2; }
  rail(e0, MAX(uE(to), uE(tm)));
}

/* зубец «ласточкин хвост»: рога двумя выпуклыми дугами, под рогами валик, верх крыт лещадью, головка выдвинута наружу на вершок */
function zubec(W, c, H, slits) {
  const { s, b, to, tm, brick, lite } = W, h = s.w / 2, tf = to - .004, y0 = H - .05, top = H + s.hp + s.hm, horn = s.hm * s.r, hs = top - horn, dn = MIN(horn * .66, .5), no = top - dn, n = lite ? 2 : 3, k = 1 + (b.r() - .5) * .16, th = tf + (lite ? 0 : .044), v = b.r() * .16 - .06;
  const arc = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI / 2; return [h - h * Math.cos(a), no + dn * Math.sin(a)]; }), at = x => { x = Math.abs(x); return no + dn * Math.sqrt(MAX(0, 1 - ((h - x) / h) ** 2)); };
  const SL = slits.map(([y, hi, wi, ho, wo]) => { const lim = hs - .08 - H, tip = z => z * .5, y1 = MIN(y, lim - hi - tip(wi)); return { y: H + MAX(.04, y1), hi, wi: wi / 2, ho, wo: wo / 2 }; });
  /* лицо с отверстиями: левая и правая часть веером, посередине над и под бойницами; верх либо по дугам, либо ровно на высоте Y */
  const front = (t, g, dir, Y, a0) => {
    const q = SL.length && !lite ? SL.map(o => dir > 0 ? { y: o.y + (o.hi - o.ho) * .4, h: o.ho, w: o.wo } : { y: o.y, h: o.hi, w: o.wi }) : [], N = [0, 0, dir], w = q.length ? MAX(...q.map(o => o.w)) : 0, AO = V => V.map(p => p[1] < H + .5 ? a0 : .95);
    for (const e of [-1, 1]) {
      const X = x => c + e * x, up = Y ? [[X(w), Y, t], [X(h), Y, t]] : [...(w ? [[X(w), at(w), t]] : [[X(0), no, t]]), ...arc.filter(p => p[0] > w + .01).map(p => [X(p[0]), p[1], t])], side = []; for (const o of q) side.push([X(w), o.y, t], [X(w), o.y + o.h, t]);
      const V = [[X(h), g, t], [X(w), g, t], ...side, ...up]; b.poly(V, N, AO(V)); if (!w) continue;
      let y = g; q.forEach((o, j) => { const P = [[c, y, t], [X(w), y, t], [X(w), o.y, t], [c, o.y, t]]; if (j) P[0][1] = q[j - 1].y + q[j - 1].h + q[j - 1].w; b.poly(P, N, AO(P)); if (o.w < w - .01) { const E = [[X(o.w), o.y, t], [X(w), o.y, t], [X(w), o.y + o.h, t], [X(o.w), o.y + o.h, t]]; b.poly(E, N, .9); } y = o.y + o.h; });
      const o = q[q.length - 1], E = Y ? [[c, y + o.w, t], [X(w), y, t], [X(w), Y, t], [c, Y, t]] : [[c, y + o.w, t], [X(w), y, t], [X(w), at(w), t], ...arc.filter(p => p[0] < w - .01 && p[0] > .005).reverse().map(p => [X(p[0]), p[1], t]), [c, no, t]]; b.poly(E, N, .95);
    }
  };
  brick(W.s.li + .06 + v, k); front(tm, y0, -1, 0, .82); brick(W.s.lo + .04 + v, k);
  if (lite) front(tf, y0, 1, 0, .95); else {
    front(tf, y0, 1, hs, .95); const V = e => [[c + e * h, hs, th], [c, hs, th], [c, no, th], ...arc.slice(1).map(p => [c + e * p[0], p[1], th])]; for (const e of [-1, 1]) b.poly(V(e), [0, 0, 1], .95);
    const r = [[0, -.12], [.07, -.08], [.07, 0], [.044, 0]]; for (let i = 0; i < 3; i++) b.poly([[c - h, hs + r[i][1], tf + r[i][0]], [c + h, hs + r[i][1], tf + r[i][0]], [c + h, hs + r[i + 1][1], tf + r[i + 1][0]], [c - h, hs + r[i + 1][1], tf + r[i + 1][0]]], [0, [-1, 0, 1][i], 1], i ? .95 : .7); for (const e of [-1, 1]) b.poly([...r.slice(0, 3), [0, 0]].map(p => [c + e * h, hs + p[1], tf + p[0]]), [e, 0, 0], .9, 1);
    for (const o of SL) { const y = o.y + (o.hi - o.ho) * .4, I = [[-o.wi, o.y], [o.wi, o.y], [o.wi, o.y + o.hi], [0, o.y + o.hi + o.wi], [-o.wi, o.y + o.hi]], O = [[-o.wo, y], [o.wo, y], [o.wo, y + o.ho], [0, y + o.ho + o.wo], [-o.wo, y + o.ho]], N = [[0, 1, 0], [-1, 0, 0], [-1, -1, 0], [1, -1, 0], [1, 0, 0]]; brick(W.s.li, .8 * k); for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; b.poly([[c + I[i][0], I[i][1], tm], [c + I[j][0], I[j][1], tm], [c + O[j][0], O[j][1], tf], [c + O[i][0], O[i][1], tf]], N[i], .5, i ? 1 : 2); } }
  }
  if (lite) { b.paint(HOLE); for (const o of SL) { b.f(c - o.wo * 1.4, c + o.wo * 1.4, o.y, o.y + o.hi, tm - .012, -1); b.f(c - o.wo, c + o.wo, o.y, o.y + o.ho, tf + .012, 1); } }
  brick(W.s.lo + .02 + v, k * .97); const base = s.hp ? H + s.hp - .06 : y0; for (const e of [-1, 1]) { b.e(c + e * h, tm, tf, base, top, e); if (!lite) b.e(c + e * h, tf, th, hs, top, e); }
  /* крышка */
  b.paint(STONE); const cs = lite ? 0 : .05, ov = lite ? 0 : .035, m = (h + ov) / h, line = [...arc.slice(1).reverse().map(p => [-p[0], p[1]]), ...arc]; for (let i = 0; i + 1 < line.length; i++) { const [x0, a] = line[i], [x1, z] = line[i + 1]; b.poly([[c + x0 * m, a + cs, tm - ov], [c + x1 * m, z + cs, tm - ov], [c + x1 * m, z + cs, th + ov], [c + x0 * m, a + cs, th + ov]], [0, 1, 0], 1, 2); if (lite) continue; b.poly([[c + x0, a, th], [c + x1, z, th], [c + x1 * m, z + cs, th + ov], [c + x0 * m, a + cs, th + ov]], [0, 0, 1], .9); b.poly([[c + x0, a, tm], [c + x1, z, tm], [c + x1 * m, z + cs, tm - ov], [c + x0 * m, a + cs, tm - ov]], [0, 0, -1], .9); }
  if (!lite) for (const e of [-1, 1]) b.poly([[c + e * h, top, tm], [c + e * h, top, th], [c + e * h * m, top + cs, th + ov], [c + e * h * m, top + cs, tm - ov]], [e, 0, 0], .9, 1);
}

/* глухие арки изнутри, на них лежит ход */
function arcade(W, q, uS, uE) {
  const { s, b, ti, brick, gI, lite } = W, [st, hw, dc, D] = s.ar, H = q.H, yT = H - (s.sh ? .20 : .98), R = [0, 0, -1], ring = lite ? 0 : .42, N = lite ? 8 : 12, a = uS(ti), z = uE(ti), A0 = q.ka ? MAX(q.ra, a) : q.ra, B0 = q.kb ? MIN(q.rb, z) : q.rb, free = B0 - A0 - 1.4, n = MAX(0, Math.floor((free + st - hw * 2) / st)), c0 = (A0 + B0) / 2 - (n - 1) * st / 2, yc = H - dc, ys = yc - hw, li = s.li, tb = ti + D;
  const col = (u0, u1, v0, v1) => { if (u1 - u0 < .01) return; const m = MAX(1, Math.ceil((u1 - u0) / 3.7)); for (let k = 0; k < m; k++) { const x0 = u0 + (u1 - u0) * k / m, x1 = u0 + (u1 - u0) * (k + 1) / m; b.f(x0, x1, v0, v1, ti, -1, .94); } }, low = u => MIN(gI(u) - 1.3, ys - .4);
  let u = a; for (let j = 0; j <= n; j++) {
    const c = j < n ? c0 + j * st : 0, r = j < n ? c - hw : z, g = MIN(low(u), low(r)), l2 = j ? u + ring : u, r2 = j < n ? r - ring : z, w = MIN(MAX(gI((u + r) / 2) + 1.3, g + .2), ys - .05); brick(li + (b.r() - .5) * .14, .97); b.f(u, r, g, w, ti, -1, [.72, .92]); col(u, r, w, ys); if (l2 < r2) col(l2, r2, ys, yT); if (j === n) break;
    /* замок и плечи над дугой; кирпич в самой арке стоит ребром */
    const P = (x, k) => [c - x * Math.cos(k), ys + x * Math.sin(k)], ro = hw + ring; for (let i = 0; i < N; i++) { const k0 = PI * i / N, k1 = PI * (i + 1) / N, A = P(ro, k0), B = P(ro, k1), I0 = P(hw, k0), I1 = P(hw, k1); brick(li + (b.r() - .5) * .08, .97); b.poly([[A[0], A[1], ti], [B[0], B[1], ti], [B[0], yT, ti], [A[0], yT, ti]], R, .94); if (ring) { brick(li - .04, .93); b.poly([[I0[0], I0[1], ti], [I1[0], I1[1], ti], [B[0], B[1], ti], [A[0], A[1], ti]], R, .9, [[0, k0 * hw], [0, k1 * hw], [ring, k1 * hw], [ring, k0 * hw]]); }
      brick(li - .06, .92); b.poly([[I0[0], I0[1], ti], [I1[0], I1[1], ti], [I1[0], I1[1], tb], [I0[0], I0[1], tb]], [Math.cos((k0 + k1) / 2), -Math.sin((k0 + k1) / 2), 0], [.78, .78, .36, .36], [[0, k0 * hw], [0, k1 * hw], [D, k1 * hw], [D, k0 * hw]]); b.poly([[c, ys, tb], [I0[0], I0[1], tb], [I1[0], I1[1], tb]], R, [.56, .56 - .2 * Math.sin(k0), .56 - .2 * Math.sin(k1)]); }
    const gb = low(c); brick(li - .02, .95); b.f(c - hw, c + hw, gb, ys, tb, -1, [.6, .56]); for (const e of [-1, 1]) b.poly([[c + e * hw, gb, ti], [c + e * hw, ys, ti], [c + e * hw, ys, tb], [c + e * hw, gb, tb]], [-e, 0, 0], [.74, .8, .42, .5], 1); u = c + hw;
  }
}

/* пояс ширинок на парапете: квадратные впадины между двумя полочками */
function panels(W, q, uS, uE, h) {
  const { s, b, ti, brick, lite } = W, [w, ph, st, dent] = s.sh, H = q.H, y0 = H + (h - ph - (dent ? .16 : 0)) / 2, y1 = y0 + ph, R = [0, 0, -1], a = uS(ti), z = uE(ti), A0 = q.ka ? MAX(q.ra, a) : q.ra, B0 = q.kb ? MIN(q.rb, z) : q.rb, n = Math.floor((B0 - A0 - .3) / st), c0 = (A0 + B0) / 2 - (n - 1) * st / 2, dp = .065;
  if (lite) { brick(s.li - .1, .74); for (let k = 0; k < n; k++) { const c = c0 + k * st; b.f(c - w / 2, c + w / 2, y0, y1, ti - .012, -1, .75); } return; }
  const long = (v0, v1, t, ao) => { const m = MAX(1, Math.ceil((z - a) / 6)); for (let k = 0; k < m; k++) b.f(a + (z - a) * k / m, a + (z - a) * (k + 1) / m, v0, v1, t, -1, ao); }; brick(s.li - .04, .9); long(H, H + h, ti + dp, .72); brick(s.li + .06); long(H - .01, y0, ti, .9); long(y1, H + h, ti, .9);
  let u = a; for (let k = 0; k <= n; k++) { const c = c0 + k * st, r = k < n ? c - w / 2 : z; b.f(u, r, y0, y1, ti, -1, .92); if (k < n) { b.e(r, ti, ti + dp, y0, y1, 1, .7); b.e(c + w / 2, ti, ti + dp, y0, y1, -1, .7); b.l(r, c + w / 2, ti, ti + dp, y0, .8); b.l(r, c + w / 2, ti, ti + dp, y1, .5, -1); } u = c + w / 2; }
  if (dent) { const p = .27, m = Math.floor((B0 - A0) / p), v0 = y1 + .055, v1 = v0 + .11, t = ti - .055; for (let k = 0; k < m; k++) { const c = A0 + (k + .5) * p, e = .07; b.f(c - e, c + e, v0, v1, t, -1); b.e(c - e, t, ti, v0, v1, -1, .8); b.e(c + e, t, ti, v0, v1, 1, .8); b.l(c - e, c + e, t, ti, v0, .6, -1); b.l(c - e, c + e, t, ti, v1, .9); } }
}

/* лестница между двумя уровнями хода; наружу стенка уступами с бойницами, внутрь парапет: у Беклемишевской наклонный под белым камнем, у Набатной уступами */
function stair(W, q) {
  const { s, b, to, ti, tm, brick, gO, gI, no } = W, up = q.H1 > q.H, lo = MIN(q.H, q.H1), hi = MAX(q.H, q.H1), n = Math.round((hi - lo) / .185), r = (q.b - q.a) / n, dv = (hi - lo) / n, wd = s.wi || .5, wi = ti + wd, lv = u => q.H + (q.H1 - q.H) * MAX(0, MIN(1, (u - q.a) / (q.b - q.a))), m = 3, seg = (f, a, z, k) => { for (let i = 0; i < k; i++) f(a + (z - a) * i / k, a + (z - a) * (i + 1) / k); };
  b.paint(STEP); for (let k = 0; k < n; k++) { const v = lo + (k + 1) * dv, u0 = up ? q.a + k * r : q.b - (k + 1) * r, u1 = u0 + r; b.l(u0, u1, wi, tm, v, .9); b.e(up ? u0 : u1, wi, tm, v - dv, v, up ? -1 : 1, .75); }
  /* стена под лестницей */
  outer(W, (p0, p1, h, a0 = .95, a1 = a0, map = 0) => seg((x, z) => { const V = (p, u) => [u, p[1].call ? p[1](u) : p[1], p[0]]; b.poly([V(p0, x), V(p0, z), V(p1, z), V(p1, x)], h, [a0, a0, a1, a1], map); }, q.a, q.b, m), lo);
  seg((x, z) => { brick(s.li); const e = MIN(gI(x), gI(z)); b.f(x, z, e - 1.3, e + 1.2, ti, -1, [.72, .92]); b.f(x, z, e + 1.2, lo, ti, -1, .93); }, q.a, q.b, m);
  /* стенка уступами: t0..t1, плюс h над ступенями */
  const wall = (t0, t1, h, slit) => { const K = MAX(3, Math.round((q.b - q.a) / 2)), tp = []; for (let k = 0; k < K; k++) { const x = q.a + (q.b - q.a) * k / K, z = q.a + (q.b - q.a) * (k + 1) / K, v = MAX(lv(x), lv(z)) + h; tp.push(v); brick(s.lo + .05); b.f(x, z, lo, v - .05, t1, 1); brick(s.li + .05); b.f(x, z, lo, v - .05, t0, -1); b.paint(STONE); b.f(x, z, v - .06, v, t1 + .05, 1); b.f(x, z, v - .06, v, t0 - .05, -1); b.l(x, z, t0 - .05, t1 + .05, v); b.l(x, z, t1, t1 + .05, v - .06, .7, -1); b.l(x, z, t0 - .05, t0, v - .06, .7, -1);
      if (slit) { const c = (x + z) / 2, y = lv(c) + 1.0; b.paint(HOLE); b.f(c - .08, c + .08, y, y + .7, t1 + .012, 1); b.f(c - .14, c + .14, y, y + .7, t0 - .012, -1); } }
    brick(s.li + .05); for (let k = 0; k <= K; k++) { const x = q.a + (q.b - q.a) * k / K, a = k ? tp[k - 1] : lo, z = k < K ? tp[k] : lo; if (Math.abs(a - z) > .01) { const e = a > z ? 1 : -1, v0 = MIN(a, z), v1 = MAX(a, z); b.e(x, t0, t1, v0 - .06, v1 - .05, e); b.paint(STONE); b.e(x, t0 - .05, t1 + .05, v1 - .06, v1, e); brick(s.li + .05); } } };
  wall(tm, to, s.hp + s.hm * .72, 1);
  if (no !== 5) { wall(ti, wi, 1.15, 0); return; }
  const h0 = q.H + s.hi, h1 = q.H1 + 1.38, L = v => [[q.a, h0 + v], [q.b, h1 + v]], line = (v0, v1, t0, t1, h, map = 0, ao = .92) => { const A = v0.call ? v0 : L(v0), B = L(v1); b.poly([[A[0][0], A[0][1], t0], [A[1][0], A[1][1], t0], [B[1][0], B[1][1], t1], [B[0][0], B[0][1], t1]], h, ao, map); };
  brick(s.li + .05); for (const [t, e] of [[ti, -1], [wi, 1]]) b.poly([[q.a, lo, t], [q.b, lo, t], [q.b, h1, t], [q.a, h0, t]], [0, 0, e], .92); b.e(q.a, ti, wi, lo, h0, -1); b.e(q.b, ti, wi, lo, h1, 1); b.paint(lin('#cfc8b9')); line(0, .10, ti - .07, ti - .07, [0, 0, -1]); line(0, .10, wi + .07, wi + .07, [0, 0, 1]); line(.10, .10, ti - .07, wi + .07, [0, 1, 0], 2, 1); line(0, 0, ti - .07, wi + .07, [0, -1, 0], 2, .6); for (const [u, h, e] of [[q.a, h0, -1], [q.b, h1, 1]]) b.e(u, ti - .07, wi + .07, h, h + .10, e);
}

/* кирпич с белёсыми швами; побелка держится пятнами: сколько её осталось, записано в вершинах. canvas и texture из textures.js */
/* Окраска стен и башен, одна на всех, uPaint: 0 перед революцией (побелка местами слезла), 1 побелены заново, −1 красные.
   a: сколько побелки уцелело в этом месте, t: оттенок кирпича, bq: рельеф, пятна и потёки, bg: большие пятна */
const PAINT = `
uniform float uPaint;
vec3 lime( vec3 bq ) { return vec3( .74, .715, .655 ) * ( .88 + .20 * bq.g ) * ( .95 + .10 * bq.b ) * ( .93 + .09 * bq.r ); }
vec3 wallPaint( vec3 dc, float a, vec3 t, vec3 bq, float bg ) {
  float W = max( uPaint, 0. ), R = max( - uPaint, 0. ), lw = a + ( bq.g - .5 ) * .62 + ( bg - .5 ) * .95 + ( .74 - bq.r ) * .16 + 1.6 * W - 1.8 * R,
    hz = clamp( a * .62 + ( bq.b - .5 ) * .5 + ( bq.g - .5 ) * .35 + ( bg - .5 ) * .5, 0., .52 ) * ( 1. - R ), lim = max( hz, smoothstep( .44, .66, lw + ( bq.b - .5 ) * .30 ) * mix( .80, .97, W ) );
  vec3 br = dc * ( .80 + .40 * bg ) * ( .90 + .20 * bq.b ) * 1.594, ws = vec3( .60, .545, .47 ) * ( .80 + .34 * bq.g ) * ( .90 + .20 * bq.b ), c = mix( br, ws, lim ) * t * mix( 1., 1.25, lim );
  c = mix( c, mix( br * t, lime( bq ), lim ), W );
  return mix( c, mix( dc, vec3( .352, .125, .082 ), .5 ) * ( .90 + .20 * bg ) * ( .95 + .10 * bq.b ) * 1.594 * mix( t, vec3( .627 ), .6 ) * vec3( .84, .60, .60 ), R );
}
`;
/* башни из общей сетки: та же краска. Побелки внизу больше, чем наверху (снимки 1898 года), пятна по месту в сцене, чтобы у башен они были разные */
export function towerPaint(m, skin, after, lite) {
  m.color.set('#ffffff'); m.onBeforeCompile = s => {
    s.uniforms.tBr = { value: skin.bumpMap }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp, vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = ( modelMatrix * vec4( transformed, 1. ) ).xyz; vWn = mat3( modelMatrix ) * normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tBr; varying vec3 vWp, vWn;' + PAINT)
      .replace('#include <color_fragment>', `vec3 bq = texture2D( tBr, vMapUv ).rgb; float sd = smoothstep( .3, .7, vWn.x * vWn.x / max( 1e-4, dot( vWn.xz, vWn.xz ) ) ); vec2 pa = vWp.xy, pb = vWp.zy + vec2( 37.3, 0. );
        ${lite ? '' : 'bq.gb = mix( texture2D( tBr, pa * .2232 ).gb, texture2D( tBr, pb * .2232 ).gb, sd );'} float bg = mix( texture2D( tBr, pa * .0386 ).g, texture2D( tBr, pb * .0386 ).g, sd );
        diffuseColor.rgb = wallPaint( diffuseColor.rgb, mix( .36, .15, smoothstep( 4., 24., vWp.y ) ), vec3( .627, .577, .539 ), bq, bg );`)
      .replace('#include <normal_fragment_maps>', lite ? '#include <normal_fragment_maps>' : T.ShaderChunk.normal_fragment_maps.replace('dHdxy_fwd()', 'dHdxy_fwd() * ( 1. - .35 * max( uPaint, 0. ) )')); after(s);
  }; m.customProgramCacheKey = () => 'bash' + (lite ? 1 : 0);
}
/* Никольская башня стоит светлой и до революции; в красной окраске под белым тот же кирпич. k: во сколько раз белее она после побелки */
export function whitePaint(m, skin, after, k) {
  m.onBeforeCompile = s => {
    s.uniforms.tBr = { value: skin.bumpMap }; s.uniforms.tBm = { value: skin.map };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tBr, tBm;' + PAINT).replace('#include <color_fragment>', `diffuseColor.rgb *= mix( vec3( 1. ), vec3( ${k.map(q => q.toFixed(3))} ), max( uPaint, 0. ) );
        if ( uPaint < 0. ) { vec2 q = vMapUv * 1.22768; diffuseColor.rgb = mix( diffuseColor.rgb, wallPaint( texture2D( tBm, q ).rgb, 0., vec3( .627, .577, .539 ), texture2D( tBr, q ).rgb, .5 ), - uPaint ); }`); after(s);
  }; m.customProgramCacheKey = () => 'belb' + k[0];
}
export function brickSkin({ canvas, texture, lite = false }) {
  let q = 23; const r = () => (q = q * 16807 % 2147483647) / 2147483647, k = lite ? .5 : 1, cells = [], BW = 16, BH = 56; for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) cells.push([r(), r(), r()]);
  const each = (w, h, f) => { const bw = w / BW, bh = h / BH; for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) { const X = (i + (j % 2) / 2) * bw; f(X, j * bh, bw, bh, cells[j * BW + i]); if (X + bw > w) f(X - w, j * bh, bw, bh, cells[j * BW + i]); } };
  const map = texture(canvas(1024, 1024, (x, w, h) => {      // кирпич 28 × 8 см: клетка 4,48 × 4,48 м
    x.fillStyle = '#bfab99'; x.fillRect(0, 0, w, h); each(w, h, (X, Y, bw, bh, [a, b, c]) => { const v = a * 34 - 17 - (b > .86 ? 26 : 0) + (b < .1 ? 14 : 0); x.fillStyle = `rgb(${160 + v},${99 + v * .8 + c * 6},${80 + v * .7 + c * 6})`; x.fillRect(X + 1.4 + c, Y + 1.4 + b * .6, bw - 2.9 - c, bh - 3 - a * .5); });
    for (let i = 0; i < 300; i++) { const X = r() * w, Y = r() * h, s = 12 + r() * 60, c = r() < .55 ? '214,186,168' : '84,46,36', p = .05 + r() * .12; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (X + dx + s > 0 && X + dx - s < w && Y + dy + s > 0 && Y + dy - s < h) { const g = x.createRadialGradient(X + dx, Y + dy, 0, X + dx, Y + dy, s); g.addColorStop(0, `rgba(${c},${p})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(X + dx - s, Y + dy - s, s * 2, s * 2); } }
    for (let i = 0; i < 9000; i++) { x.fillStyle = i % 2 ? 'rgba(60,30,22,.16)' : 'rgba(245,226,208,.14)'; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 1.6); } }, k));
  /* красный: рельеф, зелёный: пятна, синий: потёки сверху вниз */
  const n = 256, noise = document.createElement('canvas'); noise.width = noise.height = n; { const x = noise.getContext('2d'), im = x.createImageData(n, n), lat = (fx, fy) => { const T = Array.from({ length: fx * fy }, r); return (u, v) => { const a = u * fx, b = v * fy, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, p = f * f * (3 - 2 * f), s = g * g * (3 - 2 * g), t = (c, d) => T[(d % fy) * fx + c % fx]; return (t(i, j) * (1 - p) + t(i + 1, j) * p) * (1 - s) + (t(i, j + 1) * (1 - p) + t(i + 1, j + 1) * p) * s; }; }, G = [[4, 5, .30], [9, 11, .26], [21, 19, .20], [45, 53, .14], [110, 97, .10]].map(([a, b, w]) => [lat(a, b), w]), Z = [[34, 2, .5], [80, 5, .3], [128, 11, .2]].map(([a, b, w]) => [lat(a, b), w]); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let g = 0, z = 0; for (const [f, w] of G) g += w * f(i / n, j / n); for (const [f, w] of Z) z += w * f(i / n, j / n); const o = (j * n + i) * 4; im.data[o + 1] = 255 * MAX(0, MIN(1, .5 + (g - .5) * 1.9)); im.data[o + 2] = 255 * MAX(0, MIN(1, .5 + (z - .5) * 1.7)); im.data[o + 3] = 255; } x.putImageData(im, 0, 0); }
  const bump = texture(canvas(1024, 1024, (x, w, h) => { x.fillStyle = 'rgb(92,0,0)'; x.fillRect(0, 0, w, h); each(w, h, (X, Y, bw, bh, [a, b, c]) => { x.fillStyle = `rgb(${186 + a * 44 | 0},0,0)`; x.fillRect(X + 1.4 + c, Y + 1.4 + b * .6, bw - 2.9 - c, bh - 3 - a * .5); }); for (let i = 0; i < 5000; i++) { x.fillStyle = i % 3 ? 'rgba(110,0,0,.30)' : 'rgba(250,0,0,.25)'; x.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 2.4); } x.globalCompositeOperation = 'lighter'; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(noise, 0, 0, w, h); x.globalCompositeOperation = 'source-over'; }, k), false);
  for (const t of [map, bump]) t.repeat.set(1 / 4.48, 1 / 4.48);
  const m = new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.6, roughness: .93, vertexColors: true });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ao; varying float vAo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo = ao;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo;' + PAINT).replace('#include <aomap_fragment>', 'float occ = .16 + .84 * clamp( vAo, 0., 1. );\nreflectedLight.indirectDiffuse *= occ;\nreflectedLight.indirectSpecular *= mix( occ, 1., .15 ) * occ;')
      .replace('#include <color_fragment>', `vec3 bq = texture2D( bumpMap, vBumpMapUv ).rgb; float bg = texture2D( bumpMap, vBumpMapUv * .173 + vec2( .31, .17 ) ).g, flatK = step( .985, vColor.a );
        diffuseColor.rgb = flatK > .5 ? mix( vColor.rgb * ( .80 + .40 * bq.g ), lime( bq ), .7 * max( uPaint, 0. ) * smoothstep( .30, .46, vColor.g ) ) : wallPaint( diffuseColor.rgb, vColor.a, vColor.rgb, bq, bg );`);
    s.fragmentShader = lite ? s.fragmentShader.replace('#include <normal_fragment_maps>', '') : s.fragmentShader.replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('dHdxy_fwd()', 'dHdxy_fwd() * ( 1. - .85 * flatK ) * ( 1. - .35 * max( uPaint, 0. ) )'));
  }; m.customProgramCacheKey = () => 'steny' + (lite ? 1 : 0); return m;
}
