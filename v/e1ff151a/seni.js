// Навершия боковых сеней памятника: золочёное кольцо в лучах на стержне, внутри слева святой Георгий, справа грифон рода Романовых с мечом и щитом (Султанов, 1898).
// Рисунок стержня, кольца и лучей снят с открытки № 13, фигуры вылеплены отдельно и приходят файлом: seni-full.js или, на телефоне, seni-lite.js.
import * as T from './three.module.min.js';
import { L } from './geometry.js';

const TAU = Math.PI * 2, R0 = .43, YC = 14.40;
/* стержень снизу вверх: колпак на верхушке шатра, гранёный узел, двойное веретено, шейка и раструб под кольцом */
const STEM = [[.062, 12.88], [.105, 12.93], [.127, 13.0], [.112, 13.045], [.058, 13.085], [.030, 13.11], [.034, 13.15], [.116, 13.262], [.040, 13.355], [.033, 13.40], [.046, 13.455], [.075, 13.53], [.046, 13.60], [.046, 13.65], [.049, 13.68], [.026, 13.75], [.023, 13.81], [.038, 13.89], [.062, 13.945], [.052, 13.985], [0, 13.99]];

function frame(touch) {
  const P = [], N = [], I = [], put = (p, n) => { P.push(...p); const l = Math.hypot(...n) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); return P.length / 3 - 1; };
  const net = (u, v, f) => { const o = P.length / 3; for (let j = 0; j <= v; j++) for (let i = 0; i <= u; i++) put(...f(i / u, j / v)); for (let j = 0; j < v; j++) for (let i = 0; i < u; i++) { const a = o + j * (u + 1) + i, b = a + 1, c = a + u + 1, d = c + 1; I.push(a, b, d, a, d, c); } };
  { const m = touch ? 8 : 14, k = STEM.length - 1; net(m, k, (s, t) => { const j = Math.round(t * k), a = -s * TAU, [r, y] = STEM[j], p = STEM[Math.max(0, j - 1)], q = STEM[Math.min(k, j + 1)], dr = q[0] - p[0], dy = q[1] - p[1]; return [[r * Math.cos(a), y - YC, r * Math.sin(a)], [Math.cos(a) * dy, -dr, Math.sin(a) * dy]]; }); }
  net(touch ? 36 : 72, touch ? 6 : 10, (s, t) => { const a = s * TAU, b = t * TAU, q = R0 + .019 * Math.cos(b); return [[q * Math.cos(a), q * Math.sin(a), .024 * Math.sin(b)], [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]]; });
  /* тридцать шесть лучей: тонкий гранёный шип, кончик загнут, как язычок пламени */
  const S = touch ? [0, .36, .70, 1] : [0, .28, .56, .8, 1]; for (let i = 0; i < 36; i++) {
    const a = (i + .5) / 36 * TAU, l = i % 2 ? .165 : .150, at = t => { const r = R0 + .010 + l * t, w = a + .085 * t * t - .022 * Math.sin(t * Math.PI); return [r * Math.cos(w), r * Math.sin(w)]; }, W = t => .0165 * Math.pow(1 - t, 1.25) + .0014;
    for (const [e, z] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const o = P.length / 3; for (const t of S) { const [x, y] = at(t), [x1, y1] = at(t + .02), [x0, y0] = at(t - .02), d = Math.hypot(x1 - x0, y1 - y0), m = [-(y1 - y0) / d, (x1 - x0) / d], w = W(t), n = [m[0] * e * .6, m[1] * e * .6, z * .8]; put([x + m[0] * e * w, y + m[1] * e * w, 0], n); put([x, y, z * w * .75], n); }
      for (let j = 0; j < S.length - 1; j++) { const q = o + j * 2; e * z > 0 ? I.push(q, q + 1, q + 3, q, q + 3, q + 2) : I.push(q, q + 3, q + 1, q, q + 2, q + 3); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

export function finials({ touch, gold }) {
  const o = new T.Group(), g = frame(touch), add = (g, sx) => { const m = new T.Mesh(g, gold); m.name = 'seni'; m.castShadow = m.receiveShadow = true; m.position.set(sx * L.pavX, YC, L.pavZ); m.updateMatrix(); m.matrixAutoUpdate = false; o.add(m); return m; };
  gold.side = T.DoubleSide; for (const s of [-1, 1]) add(g, s); o.figures = (george, griffin) => [add(george, -1), add(griffin, 1)]; return o;
}
