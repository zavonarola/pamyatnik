// Пост дворцовых гренадер у памятника Александру II: две полосатые будки и каменные плиты у входов. Место и размеры западной сняты с двух фотографий около 1900 года, совмещённых с моделью входа. Восточная стоит зеркально, как на открытке № 13. Сам часовой лежит в post-d.js и post-m.js
import { L } from './geometry.js';
const y = L.plaza, Q = { seg: 60 }, C = [15.64, 16.12], HD = .36, HW = .43, E = 2.0, UP = .335, HT = 2.4;      // середина, половины глубины и ширины, карниз, щипец, высота холста
export const POSTP = [16.12, 15.12], POSTC = [[C[0], C[1], .5], [-C[0], C[1], .5], [...POSTP, .3], [162.02, 148.54, .5]];                                              // где стоит часовой; круглые преграды

export function postMaterials(D, { canvas, texture, std }) {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  /* «ёлка»: белая полоса 24,5 см, повтор 55,5 см, к середине опускается на 22 см, справа от середины цвета меняются местами. Между белым и чёрным тонкая полоска; её цвет на снимке не виден, взят красный */
  D.boothM = std({ roughness: .74, map: texture(canvas(512, 1428, (x, w, h) => { const k = h / HT, P = .5547 * k, B = .245 * k, V = .22 * k, l = .034 * k, seams = [.5]; x.fillStyle = '#1f1d1b'; x.fillRect(0, 0, w, h);
    const band = (g, Y, a, c) => { x.fillStyle = c; x.beginPath(); if (g) { x.moveTo(w / 2, Y); x.lineTo(w, Y - V); x.lineTo(w, Y + a - V); x.lineTo(w / 2, Y + a); } else { x.moveTo(0, Y); x.lineTo(w / 2, Y + V); x.lineTo(w / 2, Y + a + V); x.lineTo(0, Y + a); } x.fill(); };
    for (let i = -2; i < 6; i++) for (const g of [0, 1]) { const Y = h - (g ? 2.035 : 1.965) * k + i * P; band(g, Y - l, B + 2 * l, '#8f3b27'); band(g, Y, B, '#e9e4d8'); }
    const W = [0, ...seams, 1]; for (let i = 1; i < W.length; i++) { const v = rnd(); x.fillStyle = v < .5 ? `rgba(70,54,38,${.02 + v * .07})` : `rgba(255,250,238,${(v - .5) * .07})`; x.fillRect(W[i - 1] * w, 0, (W[i] - W[i - 1]) * w, h); }
    for (let i = 0; i < 700; i++) { x.fillStyle = i % 2 ? 'rgba(20,14,8,.045)' : 'rgba(255,248,230,.045)'; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.4, 30 + rnd() * 160); }
    for (const v of seams) { x.fillStyle = 'rgba(14,10,7,.62)'; x.fillRect(v * w - 1, 0, 1.8, h); x.fillStyle = 'rgba(255,250,236,.12)'; x.fillRect(v * w + .8, 0, 1.1, h); }
    const g = x.createLinearGradient(0, h - .4 * k, 0, h); g.addColorStop(0, 'rgba(96,80,60,0)'); g.addColorStop(1, 'rgba(96,80,60,.34)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, 1), true, false) });
  D.boothK = std({ color: '#262321', roughness: .7 });
  D.boothMR = std({ roughness: .9, map: texture(canvas(384, 256, (x, w, h) => { const n = 3; for (let i = 0; i < n; i++) { const v = rnd() * 14 - 7; x.fillStyle = `rgb(${124 + v | 0},${120 + v | 0},${112 + v | 0})`; x.fillRect(0, i * h / n, w, h / n + 1); for (let q = 0; q < 150; q++) { x.fillStyle = q % 2 ? 'rgba(40,34,28,.13)' : 'rgba(232,226,212,.12)'; x.fillRect(rnd() * w, (i + rnd()) * h / n, 30 + rnd() * 130, 1 + rnd() * .8); } } for (let i = 0; i <= n; i++) { x.fillStyle = 'rgba(20,16,12,.8)'; x.fillRect(0, i * h / n - 1.3, w, 2.6); } }, 1), true, false) });
  // цоколь входов: полированный тёмный гранит, на снимках почти чёрный
  D.plinthD = std({ roughness: .26, map: (() => { const t = texture(canvas(512, 320, (x, w, h) => { x.fillStyle = '#30282a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = rnd(); x.fillStyle = v < .5 ? 'rgba(12,9,10,.42)' : v < .82 ? 'rgba(96,72,72,.30)' : 'rgba(150,132,126,.24)'; const r = 1 + rnd() * 3; x.fillRect(rnd() * w, rnd() * h, r, r); } x.fillStyle = 'rgba(150,140,132,.38)'; x.fillRect(0, 0, 1.6, h); }, 1)); t.repeat.set(1 / 1.3, 1 / .8); return t; })() });
  // плиты светлого камня 115 на 70 см, швы там же, где на снимке
  D.slabM = std({ roughness: .86, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, map: (() => { const t = texture(canvas(690, 420, (x, w, h) => { x.fillStyle = '#7f786c'; x.fillRect(0, 0, w, h); for (let j = 0; j < 2; j++) for (let i = -1; i < 3; i++) { const v = rnd() * 14 - 7; x.fillStyle = `rgb(${205 + v | 0},${199 + v | 0},${186 + v | 0})`; x.fillRect((i + j * .5) * w / 2 + 1.7, j * h / 2 + 1.7, w / 2 - 3.4, h / 2 - 3.4); } for (let i = 0; i < 5200; i++) { x.fillStyle = i % 3 ? 'rgba(70,64,56,.10)' : 'rgba(255,252,244,.16)'; x.fillRect(rnd() * w, rnd() * h, 1.6, 1.4); } for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(70,60,48,${.03 + rnd() * .05})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 8 + rnd() * 46, 5 + rnd() * 16, rnd() * 3, 0, 7); x.fill(); } }, 1)); t.repeat.set(1 / 2.3, 1 / 1.4); t.offset.set(.13, .24); return t; })() });
}

export function post(B) {
  for (const g of [1, -1]) { B.plate('slabM', (a, b, t) => [g * a, y + t, b], [[15.42, 15.6], [17.3, 15.6], [18.05, 14.72], [18.05, 12.2], [17.92, 12.2], [17.92, 10.42], [15.42, 10.42]], 0, .012, { flat: 1 }); booth(B, g); } booth(moved(B, 162.02, 148.54, .3446), 1);
}
/* будка: g 1 западная, -1 восточная. Глухой щипец смотрит наружу (он виден на снимках с часовым), вход под щипцом со стороны лестниц: на открытке № 13 у восточной будки открыт как раз этот торец */
const J = .3, AP = E + UP - .15, JT = AP - J * UP / HW, TH = .03;      // половина проёма, его вершина и плечо, толщина досок
/* такая же будка во дворе караула у Грановитой палаты, входом к площади: место по снимкам PastVu 2418772 и 296330 */
function moved(B, X, Z, a) { const c = Math.cos(a), s = Math.sin(a), T = p => { const u = p[0] - C[0], v = p[2] - C[1]; return [X + u * c - v * s, p[1], Z + u * s + v * c]; }, R = n => [n[0] * c - n[2] * s, n[1], n[0] * s + n[2] * c]; return { quad: (m, p, q, r, t, n, o) => B.quad(m, T(p), T(q), T(r), T(t), R(n), o) }; }
/* внутренние доски зовутся boothN: имя boothI занято будкой у Царь-пушки, а та сдвигается вместе с пушкой */
function booth(B, g) {
  const c = [g * C[0], C[1]], at = (n, u, h, t) => { const d = n[0] ? HD : HW; return [c[0] + n[0] * (d + t) + n[1] * u, y + h, c[1] + n[1] * (d + t) - n[0] * u]; }, W = n => n[0] ? HW : HD, o3 = (n, k = 1) => [n[0] * k, 0, n[1] * k], R = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
  const q = (m, n, P, t, k = 1) => B.quad(m, ...P.map(p => at(n, p[0], p[1], t)), o3(n, k), { uv: P.map(p => m === 'boothM' ? [(p[0] + W(n)) / (2 * W(n)), p[1] / HT] : [p[0], p[1]]), seg: 60 }), back = [g, 0], door = [-g, 0], gable = [[-HW, E], [HW, E], [0, E + UP], [0, E + UP]];
  for (const n of [back, [0, 1], [0, -1]]) { const w = W(n); q('boothM', n, R(-w, w, 0, E), 0); q('boothN', n, R(-w + TH, w - TH, 0, E), -TH, -1); if (n[0]) { q('boothM', n, gable, 0); q('boothN', n, gable, -TH, -1); } }
  for (const s of [-1, 1]) {                                          // торец со входом: два косяка и доски под щипцом, та же «ёлка»
    const a = [[s * HW, 0], [s * J, 0], [s * J, JT], [s * HW, E]], b = [[s * HW, E], [s * J, JT], [0, AP], [0, E + UP]]; for (const P of [a, b]) { q('boothM', door, P, 0); q('boothN', door, P, -TH, -1); }
    B.quad('boothN', at(door, s * J, 0, 0), at(door, s * J, JT, 0), at(door, s * J, JT, -TH), at(door, s * J, 0, -TH), [0, 0, -s * g], Q); B.quad('boothN', at(door, s * J, JT, 0), at(door, 0, AP, 0), at(door, 0, AP, -TH), at(door, s * J, JT, -TH), [0, -1, -s * g * UP / HW], Q);
  }
  B.quad('boothN', at(door, -HW, .1, 0), at(door, HW, .1, 0), at(door, HW, .1, -2 * HD), at(door, -HW, .1, -2 * HD), [0, 1, 0], Q);      // пол
  for (const n of [back, door, [0, 1], [0, -1]]) { const w = W(n); q('boothK', n, R(-w - .03, w + .03, -.02, .1), .03); B.quad('boothK', at(n, -w - .03, .1, .03), at(n, w + .03, .1, .03), at(n, w, .1, 0), at(n, -w, .1, 0), [0, 1, 0], Q); }
  { const u = v => (v - .5) * 2 * HW, l = .0022; for (const v of [.12, .556, .9]) q('boothK', back, R(u(v) - l, u(v) + l, .1, E + UP * (1 - Math.abs(v - .5) * 2) - .02), .0018); }      // стыки досок на глухом щипце
  // крыша: два ската вдоль будки, по торцам тёмные ветровые доски
  const k = UP / HW, e = .055, th = .032, X0 = c[0] - HD - .06, X1 = c[0] + HD + .07; for (const g of [-1, 1]) { const S = (x, u, h) => [x, y + E + UP - u * k + h, c[1] + g * u], w = HW + e, up = [0, 1, g * k];
    B.quad('boothMR', S(X0, w, th), S(X1, w, th), S(X1, 0, th), S(X0, 0, th), up, { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], seg: 60 }); B.quad('boothK', S(X0, w, 0), S(X1, w, 0), S(X1, 0, 0), S(X0, 0, 0), up.map(v => -v), Q); B.quad('boothK', S(X0, w, 0), S(X1, w, 0), S(X1, w, th), S(X0, w, th), [0, 0, g], Q);
    for (const [x, s] of [[X0, -1], [X1, 1]]) { const f = x + s * .02, a = -.022, b = th + .008, P = [[w + .004, a], [0, a], [0, b], [w + .004, b]]; B.quad('boothK', ...P.map(([u, h]) => S(f, u, h)), [s, 0, 0], Q); B.quad('boothK', ...P.map(([u, h]) => S(x - s * .004, u, h)), [-s, 0, 0], Q); for (const [h, d] of [[b, 1], [a, -1]]) B.quad('boothK', S(f, w + .004, h), S(x - s * .004, w + .004, h), S(x - s * .004, 0, h), S(f, 0, h), up.map(v => v * d), Q); B.quad('boothK', S(f, w + .004, a), S(x - s * .004, w + .004, a), S(x - s * .004, w + .004, b), S(f, w + .004, b), [0, 0, g], Q); } }
}

/* железная цепь между тумбами, как на снимке с часовым: овальные звенья через одно повёрнуты, по концам кольцо на костыле с розеткой */
const DETAIL = !(globalThis.matchMedia?.('(pointer:coarse)').matches);
function chain(B, F, u, y, t, sag) {
  const M = 'chain', seg = DETAIL ? 16 : 10, sd = DETAIL ? 6 : 4, V3 = (a, b, k) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), nrm = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const link = (c, d, w, hl, hw, r) => {      // овал: середина, направление вдоль, направление вбок, полудлина, полуширина, толщина прута
    const n = X(d, w), at = q => { const s = Math.sin(q), k = Math.cos(q), e = hl - hw; return [V3(V3(c, d, k * hw + Math.sign(k) * e * Math.min(1, Math.abs(k) * 6)), w, s * hw), nrm(V3(d.map(v => v * k), w, s))]; };
    B.patch(M, seg, sd, (s, v) => { const [p, o] = at(s * 6.28319), f = v * 6.28319, m = nrm(o.map((q, i) => q * Math.cos(f) + n[i] * Math.sin(f))); return { p: V3(p, m, r), n: m }; }); };
  const U = u - .062, C = k => F(k, y - .012 - sag * (1 - (k / U) ** 2), t); let len = 0; const N = 60, S = [0]; for (let i = 0; i < N; i++) { const a = C(-U + 2 * U * i / N), b = C(-U + 2 * U * (i + 1) / N); S.push(len += Math.hypot(...sub(b, a))); }
  const n = Math.round(len / .070), up = nrm(sub(F(0, 0, 1), F(0, 0, 0))); for (let i = 0; i < n; i++) { const l = (i + .5) / n * len; let j = 0; while (S[j + 1] < l) j++; const g = (l - S[j]) / (S[j + 1] - S[j]), a = C(-U + 2 * U * j / N), b = C(-U + 2 * U * (j + 1) / N), d = nrm(sub(b, a)), c = V3(a, sub(b, a), g), tilt = (i % 2 ? Math.PI / 2 : 0) + .5 + Math.sin(i * 2.4) * .16, e = X(d, up), w = nrm(up.map((v, q) => v * Math.cos(tilt) + e[q] * Math.sin(tilt))); link(c, d, w, .0425, .024, .0068); }
  for (const e of [-1, 1]) { const o = nrm(sub(F(-e, 0, 0), F(0, 0, 0))), A = F(e * u, y, t); B.rod(M, V3(A, o, -.004), V3(A, o, .010), .034, DETAIL ? 14 : 8); B.patch(M, DETAIL ? 14 : 8, 1, (s, v) => { const f = s * 6.28319, q = V3(A, o, .010), a = up.map((k, i) => k * Math.cos(f) * .034 * v + (i === 1 ? Math.sin(f) * .034 * v : 0)); return { p: q.map((k, i) => k + a[i]), n: o }; }); B.rod(M, V3(A, o, .008), V3(A, o, .046), .0085, 6); link(V3(V3(A, o, .052), [0, 1, 0], -.016), [0, 1, 0], o, .026, .026, .0072); }
}

/* низ пилонов у обоих входов по фотографии с часовым: тумба с карнизом, база широкой пилястры, узкая пилястра с розетками, тёмный цоколь, цепь в наружной арке. Всё накладывается поверх прежних пилонов */
export function pylons(B) {
  const S = 'sandstone', Z = L.pavZ, H = L.pavH, h = .515, k = .285, o = { seg: 3 };
  for (const g of [-1, 1]) { const cx = g * L.pavX;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      B.ring(S, cx + a * (H - h), Z + b * (H - h), 0, 0, [[h + .15, .004], [h + .15, .15], [h + .135, .175], [h + .115, .2], [h + .11, .215], [h + .11, .63], [h + .125, .65], [h + .135, .68], [h + .165, .71], [h + .2, .735], [h + .2, .8], [h + .185, .815], [h + .17, .834], [h - .02, .845]], o);
      B.ring(S, cx + a * (H - k), Z + b * (H - k), 0, 0, [[k + .11, .84], [k + .11, .932], [k + .102, .934], [k + .125, .95], [k + .132, .968], [k + .125, .986], [k + .102, 1.002], [k + .078, 1.01], [k + .07, 1.03], [k + .078, 1.052], [k + .095, 1.058], [k + .108, 1.08], [k + .095, 1.1], [k + .07, 1.107], [k + .058, 1.135], [k + .04, 1.137]], o);
    }
    for (const [nx, nz, out] of [[0, 1], [0, -1], [g, 0, 1], [-g, 0]]) {
      const F = (u, y, t) => [cx + nx * (H + t) + nz * u, y, Z + nz * (H + t) - nx * u], r = [nz, 0, -nx], slab = (u0, u1, y0, y1, t, top) => { const a = Math.min(u0, u1), b = Math.max(u0, u1); B.wallQuad(S, F, a, b, y0, y1, t, 1, o); for (const [u, s] of [[a, -1], [b, 1]]) B.quad(S, F(u, y0, 0), F(u, y1, 0), F(u, y1, t), F(u, y0, t), r.map(v => v * s), o); if (top) B.quad(S, F(a, y1, 0), F(b, y1, 0), F(b, y1, t), F(a, y1, t), [0, 1, 0], o); };
      for (const e of [-1, 1]) { slab(e * 1.345, e * 1.74, .84, .988, .055, 1); slab(e * 1.372, e * 1.714, .988, 3.53, .024); const a = Math.min(e * 1.452, e * 1.634), b = a + .182; B.wallQuad('ornStoneRos', F, a, b, 1.1, 3.46, .03, 1, { uv: [[0, 0], [1, 0], [1, 2.9], [0, 2.9]], seg: 60 }); }
      if (!out) continue; B.wallQuad('plinthD', F, -1.33, 1.33, .2, .86, -.295, 1, Q);                                  // парапет в наружной арке тёмный, со светлым верхом
      chain(B, F, 1.23, .588, .045, .235);
    }
    const w = 2.474, v = 2.534, z0 = 10.4, z1 = Z + 2.474, z2 = Z + 2.534, D = 'plinthD', y0 = y - .3; for (const s of [-1, 1]) { const x = cx + s * w, X = cx + s * v; B.quad(D, [x, y0, z0], [x, y0, z1], [x, -.13, z1], [x, -.13, z0], [s, 0, 0], Q); B.quad(D, [X, -.13, z0], [X, -.13, z2], [X, .005, z2], [X, .005, z0], [s, 0, 0], Q); B.quad(D, [X, .006, z0], [X, .006, z2], [cx + s * 2.3, .006, z2], [cx + s * 2.3, .006, z0], [0, 1, 0], Q); }
    B.quad(D, [cx - w, y0, z1], [cx + w, y0, z1], [cx + w, -.13, z1], [cx - w, -.13, z1], [0, 0, 1], Q); B.quad(D, [cx - v, -.13, z2], [cx + v, -.13, z2], [cx + v, .005, z2], [cx - v, .005, z2], [0, 0, 1], Q); B.quad(D, [cx - v, .006, z2], [cx + v, .006, z2], [cx + v, .006, Z + 2.3], [cx - v, .006, Z + 2.3], [0, 1, 0], Q);
  }
}
