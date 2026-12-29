// Памятник Александру II в Московском Кремле: вся геометрия самого памятника.
// Размеры в метрах, сняты с чертежей книги Н. В. Султанова (1898): план (рис. 105) и главный фасад (рис. 106).
// Оси: X вправо для зрителя на плацу, Y вверх, Z к плацу. Ноль по высоте: верхняя площадка («форум»).
import * as T from './three.module.min.js';

export const L = {                         // главные уровни и размеры
  plaza: -0.785, garden: -15.867,          // плац на четыре ступени ниже форума; от плаца до сада 7 саженей (15 м), сверено по снимкам 1898, 1905 и 1920 годов
  land1: -7.7105, land2: -13.7126, land3: -15.0977,     // площадки боковых лестниц: 45, 39, 9 и 5 ступеней
  rowIn: 11.25, rowOut: 14.6, backIn: -11.1, backOut: -14.45,
  sIn0: -10.65, sIn1: 10.6, bx: 10.8,
  sill: 0.72, spring: 2.78, rArch: 0.84, eave: 4.73, ridge: 6.0,
  pavX: 12.95, pavZ: 12.95, pavH: 2.37,
  cp: 3.35, wall: 4.035, sillStair: 0.1539
};

const V = (x, y, z) => [x, y, z];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
const wuv = (p, n) => Math.abs(n[1]) > .7 ? [p[0], p[2]] : Math.abs(n[0]) > Math.abs(n[2]) ? [p[2], p[1]] : [p[0], p[1]];

export class Builder {
  constructor() { this.parts = {}; }
  part(m) { return this.parts[m] ??= { p: [], n: [], u: [], i: [] }; }
  // сетка ns × nt; f(s,t) отдаёт { p, n, uv }
  patch(m, ns, nt, f) {
    const g = this.part(m), b = g.p.length / 3, R = [];
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) {
      const q = f(i / ns, j / nt), uv = q.uv || wuv(q.p, q.n);
      g.p.push(...q.p); g.n.push(...q.n); g.u.push(uv[0], uv[1]); R.push(q);
    }
    const W = ns + 1;
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) {
      const a = j * W + i, c = a + W + 1, tri = [[a, a + 1, c], [a, c, a + W]];
      for (const t of tri) {
        const [A, B, C] = t.map(k => R[k]), k = cross(sub(B.p, A.p), sub(C.p, A.p));
        if (dot(k, k) < 1e-14) continue;
        const h = [A.n[0] + B.n[0] + C.n[0], A.n[1] + B.n[1] + C.n[1], A.n[2] + B.n[2] + C.n[2]];
        dot(k, h) >= 0 ? g.i.push(b + t[0], b + t[1], b + t[2]) : g.i.push(b + t[0], b + t[2], b + t[1]);
      }
    }
  }
  // плоский четырёхугольник; hint показывает, куда смотрит наружная сторона
  quad(m, a, b, c, d, hint, o = {}) {
    let n = norm(cross(sub(b, a), sub(d, a)));
    if (dot(n, n) < .5) n = norm(cross(sub(c, b), sub(d, b)));
    if (dot(n, hint) < 0) n = n.map(q => -q);
    const S = o.seg || 1.3, l1 = Math.max(Math.hypot(...sub(b, a)), Math.hypot(...sub(c, d))), l2 = Math.max(Math.hypot(...sub(d, a)), Math.hypot(...sub(c, b)));
    const uv = o.uv && (o.uv === 1 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : o.uv);
    this.patch(m, Math.max(1, Math.ceil(l1 / S)), Math.max(1, Math.ceil(l2 / S)), (s, t) => ({
      p: mix(mix(a, b, s), mix(d, c, s), t), n, uv: uv && mix(mix(uv[0], uv[1], s), mix(uv[3], uv[2], s), t)
    }));
  }
  box(m, x0, x1, y0, y1, z0, z1, o = {}) {
    const k = o.skip || '';
    if (!k.includes('t')) this.quad(m, V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1), [0, 1, 0], o);
    if (!k.includes('b')) this.quad(m, V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), [0, -1, 0], o);
    if (!k.includes('f')) this.quad(m, V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), [0, 0, 1], o);
    if (!k.includes('k')) this.quad(m, V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), [0, 0, -1], o);
    if (!k.includes('l')) this.quad(m, V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), [-1, 0, 0], o);
    if (!k.includes('r')) this.quad(m, V(x1, y0, z0), V(x1, y0, z1), V(x1, y1, z1), V(x1, y1, z0), [1, 0, 0], o);
  }
  // профиль [вынос, высота], обведённый вокруг прямоугольника
  ring(m, cx, cz, ax, az, prof, o = {}) {
    for (let i = 0; i + 1 < prof.length; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], X0 = ax + r0, X1 = ax + r1, Z0 = az + r0, Z1 = az + r1, dy = y1 - y0, dr = r1 - r0;
      const s = [[-1, 1, 1, 1, 0, 1], [1, -1, -1, -1, 0, -1], [1, 1, 1, -1, 1, 0], [-1, -1, -1, 1, -1, 0]];
      for (const [ax0, az0, ax1, az1, nx, nz] of s) {
        const h = [nx * Math.abs(dy) + 1e-6 * nx, dy >= 0 ? -dr : dr, nz * Math.abs(dy) + 1e-6 * nz];
        this.quad(m, V(cx + ax0 * X0, y0, cz + az0 * Z0), V(cx + ax1 * X0, y0, cz + az1 * Z0), V(cx + ax1 * X1, y1, cz + az1 * Z1), V(cx + ax0 * X1, y1, cz + az0 * Z1), h, o);
      }
    }
  }
  lathe(m, cx, cz, prof, seg = 12, o = {}) {
    for (let i = 0; i + 1 < prof.length; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], n0 = norm([y1 - y0, -(r1 - r0), 0]);
      const na = o.smooth && prof[i - 1] ? norm([y1 - prof[i - 1][1], -(r1 - prof[i - 1][0]), 0]) : n0, nb = o.smooth && prof[i + 2] ? norm([prof[i + 2][1] - y0, -(prof[i + 2][0] - r0), 0]) : n0;
      const nt = Math.max(1, Math.ceil(Math.hypot(r1 - r0, y1 - y0) / (o.seg || 1.5)));
      this.patch(m, seg, nt, (s, t) => {
        const a = s * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), r = r0 + (r1 - r0) * t, n = norm(mix(na, nb, t));
        return { p: [cx + c * r, y0 + (y1 - y0) * t, cz + q * r], n: [c * n[0], n[1], q * n[0]], uv: o.uv ? [s * (o.ru || 1), o.uv[0] + (o.uv[1] - o.uv[0]) * (y0 + (y1 - y0) * t - prof[0][1]) / (prof[prof.length - 1][1] - prof[0][1])] : [s * 6.283 * Math.max(r0, .1), y0 + (y1 - y0) * t] };
      });
    }
  }
  // F(u,y,t) переводит координаты стены в мировые, t смотрит наружу
  wallQuad(m, F, u0, u1, y0, y1, t, side = 1, o = {}) {
    const d = norm(sub(F(0, 0, 1), F(0, 0, 0))).map(q => q * side);
    this.quad(m, F(u0, y0, t), F(u1, y0, t), F(u1, y1, t), F(u0, y1, t), d, o);
  }
  // кусок стены над аркой: от пяты ys до верха yt, проём радиуса r с центром uc, ширина куска w
  archWall(m, F, uc, w, r, ys, yt, t0, t1, o = {}) {
    const n = o.n || 14, out = norm(sub(F(0, 0, 1), F(0, 0, 0)));
    for (const [t, sd, mm] of [[t1, 1, m], [t0, -1, o.back || m]]) {
      if (sd < 0 && o.noBack) continue;
      const N = out.map(q => q * sd);
      this.patch(mm, n, 1, (s, k) => { const a = Math.PI * (1 - s), u = uc + r * Math.cos(a), y = ys + r * Math.sin(a), Y = y + (yt - y) * k, p = F(u, Y, t); return { p, n: N }; });
      if (w / 2 - r > .005) { this.wallQuad(mm, F, uc - w / 2, uc - r, ys, yt, t, sd, o); this.wallQuad(mm, F, uc + r, uc + w / 2, ys, yt, t, sd, o); }
    }
    if (!o.noSoffit) {
      this.patch(o.soffit || m, n, 1, (s, k) => { const a = Math.PI * (1 - s), t = t0 + (t1 - t0) * k, c = F(uc, ys, t), p = F(uc + r * Math.cos(a), ys + r * Math.sin(a), t); return { p, n: norm(sub(c, p)), uv: [s * Math.PI * r, t] }; });
      if (w / 2 - r > .005) for (const e of [-1, 1]) this.quad(m, F(uc + e * r, ys, t0), F(uc + e * w / 2, ys, t0), F(uc + e * w / 2, ys, t1), F(uc + e * r, ys, t1), [0, -1, 0]);
    }
  }
  // накладная дуга (архивольт) шириной r0..r1, выступ d от плоскости t
  archBand(m, F, uc, ys, r0, r1, t, d, o = {}) {
    const n = o.n || 18, sd = Math.sign(d) || 1, out = norm(sub(F(0, 0, 1), F(0, 0, 0))).map(q => q * sd), rep = o.rep || 1, a0 = o.a0 ?? 0;
    const at = (s, r, tt) => { const a = Math.PI * (1 - s); return F(uc + r * Math.cos(a), ys + r * Math.sin(a), tt); };
    this.patch(m, n, 1, (s, k) => ({ p: at(s, r0 + (r1 - r0) * k, t + d), n: out, uv: [s * rep, k] }));
    this.patch(o.edge || m, n, 1, (s, k) => { const p = at(s, r1, t + d * k); return { p, n: norm(sub(p, F(uc, ys, t + d * k))), uv: [s * rep, .98] }; });
    this.patch(o.edge || m, n, 1, (s, k) => { const p = at(s, r0, t + d * k); return { p, n: norm(sub(F(uc, ys, t + d * k), p)), uv: [s * rep, .02] }; });
    if (!a0) for (const e of [-1, 1]) this.quad(o.edge || m, F(uc + e * r0, ys, t), F(uc + e * r1, ys, t), F(uc + e * r1, ys, t + d), F(uc + e * r0, ys, t + d), [0, -1, 0], { seg: 9 });
  }
  // многоугольник, вытянутый по высоте (план pts: [x,z])
  prism(m, pts, y0, y1, o = {}) {
    const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], e = [q[0] - p[0], q[1] - p[1]], h = area > 0 ? [e[1], 0, -e[0]] : [-e[1], 0, e[0]]; if (!(o.open || []).includes(i)) this.quad(m, V(p[0], y0, p[1]), V(q[0], y0, q[1]), V(q[0], y1, q[1]), V(p[0], y1, p[1]), h, o); });
    const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (const [y, h] of [[y1, 1], ...(o.bottom ? [[y0, -1]] : [])]) this.quad(o.top || m, V(c[0], y, c[1]), V(p[0], y, p[1]), V((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2), V(q[0], y, q[1]), [0, h, 0], o); });
  }
  // силуэт (массив точек [u,y]) с толщиной
  plate(m, F, pts, t0, t1, o = {}) {
    const sh = pts.map(p => new T.Vector2(p[0], p[1])), cw = T.ShapeUtils.isClockWise(sh); if (cw) sh.reverse();
    const tr = T.ShapeUtils.triangulateShape(sh, []), out = norm(sub(F(0, 0, 1), F(0, 0, 0))), g = this.part(m);
    const xs = sh.map(p => p.x), ys = sh.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (const [t, sd] of [[t1, 1], [t0, -1]]) {
      const b = g.p.length / 3, N = out.map(q => q * sd), P = sh.map(p => F(p.x, p.y, t));
      sh.forEach((p, i) => { g.p.push(...P[i]); g.n.push(...N); g.u.push(o.uv ? (p.x - x0) / (x1 - x0) : p.x, o.uv ? (p.y - y0) / (y1 - y0) : p.y); });
      for (const f of tr) { const k = cross(sub(P[f[1]], P[f[0]]), sub(P[f[2]], P[f[0]])); dot(k, N) >= 0 ? g.i.push(b + f[0], b + f[1], b + f[2]) : g.i.push(b + f[0], b + f[2], b + f[1]); }
    }
    if (!o.flat) sh.forEach((p, i) => { const q = sh[(i + 1) % sh.length], a = F(p.x, p.y, 0), e = F(p.x + (q.y - p.y), p.y - (q.x - p.x), 0); this.quad(m, F(p.x, p.y, t0), F(q.x, q.y, t0), F(q.x, q.y, t1), F(p.x, p.y, t1), sub(e, a), { seg: 9 }); });
  }
  rod(m, a, b, r, seg = 6) {               // круглый стержень между двумя точками
    const d = norm(sub(b, a)), h = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], e = norm(cross(d, h)), f = cross(d, e);
    this.patch(m, seg, 1, (s, t) => { const q = s * 6.28319, n = [0, 1, 2].map(i => e[i] * Math.cos(q) + f[i] * Math.sin(q)), c = mix(a, b, t); return { p: c.map((w, i) => w + n[i] * r), n, uv: [s, t * Math.hypot(...sub(b, a))] }; });
  }
  /* труба по ломаной: звенья сходятся в ус, у свободного конца ободок и тёмное нутро */
  tube(m, V, r, seg = 10, o = {}) {
    const n = V.length, D = []; for (let i = 0; i + 1 < n; i++) D.push(norm(sub(V[i + 1], V[i]))); let e = norm(cross(D[0], Math.abs(D[0][1]) > .9 ? [1, 0, 0] : [0, 1, 0])), f = cross(D[0], e), L = 0;
    for (let i = 0; i + 1 < n; i++) {
      const d = D[i]; if (i) { const k = cross(D[i - 1], d), s = Math.hypot(...k), c = dot(D[i - 1], d); if (s > 1e-6) { const q = k.map(v => v / s), t = v => { const x = cross(q, v), y = dot(q, v) * (1 - c); return v.map((w, j) => w * c + x[j] * s + q[j] * y); }; e = t(e); f = t(f); } }
      const cut = j => j === 0 || j === n - 1 ? d : norm(D[j - 1].map((v, q) => v + D[j][q])), T0 = cut(i), T1 = cut(i + 1), E = e, F = f, l = Math.hypot(...sub(V[i + 1], V[i])), l0 = L, at = (N, c, t) => { const k = -dot(N, t) / dot(d, t); return c.map((v, q) => v + r * (N[q] + d[q] * k)); }; L += l;
      this.patch(m, seg, Math.max(1, Math.ceil(l / 1.6)), (s, t) => { const a = s * 6.28319, N = E.map((v, q) => v * Math.cos(a) + F[q] * Math.sin(a)); return { p: mix(at(N, V[i], T0), at(N, V[i + 1], T1), t), n: N, uv: [s, l0 + l * t] }; });
    }
    if (o.mouth) { const q = V[n - 1], d = D[n - 2], N = s => e.map((v, i) => v * Math.cos(s * 6.28319) + f[i] * Math.sin(s * 6.28319)), k = r * .84, h = r * 1.6; this.patch(m, seg, 1, (s, t) => { const a = N(s); return { p: q.map((v, i) => v + a[i] * (r + (k - r) * t)), n: d }; }); this.patch(m, seg, 1, (s, t) => { const a = N(s); return { p: q.map((v, i) => v + a[i] * k - d[i] * h * t), n: a.map(v => -v) }; }); this.patch(o.mouth, seg, 1, (s, t) => { const a = N(s); return { p: q.map((v, i) => v + a[i] * k * t - d[i] * h), n: d }; }); }
  }
  ball(m, x, y, z, r, seg = 12, sy = 1) {
    this.patch(m, seg, Math.ceil(seg / 2), (s, t) => { const a = s * 6.28319, b = Math.PI * (t - .5), n = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; return { p: [x + n[0] * r, y + n[1] * r * sy, z + n[2] * r], n, uv: [s, t] }; });
  }
  geometries() {
    const o = {};
    for (const [k, g] of Object.entries(this.parts)) {
      const b = new T.BufferGeometry();
      b.setAttribute('position', new T.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(g.u, 2));
      b.setIndex(g.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(g.i, 1) : new T.Uint16BufferAttribute(g.i, 1)); o[k] = b;
    }
    return o;
  }
}

/* пьедестал главной сени: где на грани углубление под рельеф и на сколько частей он поделён (гуще на компьютере) */
export const PED = { w: .56, a: 2.42, b: 3.16, y0: 2.232, y1: 3.3, d: .05, grid: [1, 1] };
/* водосток со стороны реки: на снимке 1898 года низ с двумя коленами и косым концом, на боковом виде дуга от карниза и обход антаблемента. t: вынос от середины опоры */
function downpipe(B, x, z) {
  const M = 'pipe', r = .054, N = 14, C = (t, y) => [x, y, z - t], run = [[1.1, 16.3], [1.1, 16.12], [1.07, 15.99], [.98, 15.87], [.91, 15.74], [.9, 15.55], [.9, 15.1], [.88, 14.96], [.83, 14.82], [.82, 14.6], [.82, 11.62], [.84, 11.48], [.93, 11.35], [1.06, 11.24], [1.13, 11.12], [1.135, 10.98], [1.115, 10.82], [.93, 10.02], [.87, 9.8], [.83, 9.62], [.81, 9.48], [.74, 9.35], [.6, 9.24], [.48, 9.12], [.425, 8.96], [.42, 8.7], [.42, 4.5], [.425, 4.36], [.46, 4.25], [.55, 4.17], [.68, 4.12], [.82, 4.085], [.94, 4.035], [1.045, 3.95], [1.105, 3.835], [1.13, 3.71]];
  const P = []; for (let i = 0; i + 1 < run.length; i++) { const [a, b, c, d] = [run[Math.max(0, i - 1)], run[i], run[i + 1], run[Math.min(run.length - 1, i + 2)]], l = Math.hypot(c[0] - b[0], c[1] - b[1]), n = l > 1 ? 1 : Math.max(1, Math.round(l / .07)); for (let k = 0; k < n; k++) { const t = k / n; P.push(l > 1 ? b : [0, 1].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } } P.push(run.at(-1));
  const D = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, at = (c, q, R, f, e = 0) => { const n = [-q[1], q[0]], k = Math.cos(f), s = Math.sin(f), g = C(c[0] + q[0] * e + n[0] * k * R, c[1] + q[1] * e + n[1] * k * R); return { p: [g[0] + s * R, g[1], g[2]], n: [s, n[1] * k, -n[0] * k] }; };      // f = 0 наружу от стены
  for (let i = 0; i + 1 < P.length; i++) { const a = [P[i], D(i)], b = [P[i + 1], D(i + 1)]; B.patch(M, N, Math.max(1, Math.ceil(Math.hypot(b[0][0] - a[0][0], b[0][1] - a[0][1]) / 1.3)), (s, t) => { const f = s * 6.28319, u = at(...a, r, f), v = at(...b, r, f); return { p: u.p.map((w, e) => w + (v.p[e] - w) * t), n: norm(u.n.map((w, e) => w + (v.n[e] - w) * t)) }; }); }
  const ring = (c, q, h = .034) => { for (const [r0, r1, e0, e1, g] of [[r, r + .017, 0, 0, -1], [r + .017, r + .017, 0, h, 0], [r + .017, r, h, h, 1]]) B.patch(M, N, 1, (s, t) => { const f = s * 6.28319, o = at(c, q, r0 + (r1 - r0) * t, f, e0 + (e1 - e0) * t); return { p: o.p, n: g ? [0, q[1] * g, -q[0] * g] : o.n }; }); };                // муфты
  for (const y of [14.62, 13.1, 11.68, 8.72, 7.1, 5.9, 4.42]) ring([y > 9 ? .82 : .42, y], [0, -1]); ring([1.108, 3.83], D(P.length - 3)); ring([1.1, 16.24], [0, -1], .05);
  const c = P.at(-1), q = norm([.12, -1, 0]).slice(0, 2), len = f => .035 + .2 * (1 - Math.cos(f)) / 2;                // косой конец: наружу короче, к стене длиннее
  for (const [R, g] of [[r, 1], [r - .006, -1]]) B.patch(M, N, 3, (s, t) => { const f = s * 6.28319, o = at(c, q, R + t * .014, f, len(f) * t); return { p: o.p, n: o.n.map(v => v * g) }; }); B.patch(M, N, 1, (s, t) => { const f = s * 6.28319, o = at(c, q, r - .006 * t + .014, f, len(f)); return { p: o.p, n: [0, q[1], -q[0]] }; }); B.patch('dark', N, 1, (s, t) => { const f = s * 6.28319, o = at(c, q, (r - .004) * t, f, .003); return { p: o.p, n: [0, q[1], -q[0]] }; });
}

/* ------------------------------------------------------------------ сень */
function canopy(B) {
  const G = 'granite', N = 24;
  // три уступа подножия и четыре лестницы между ними
  const w = 1.92, lv = [[6.35, 1.28, 0, .55], [5.45, .95, .55, 1.1], [4.55, .02, 1.1, 1.67]];
  for (const [h, c, y0, y1] of lv) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const P = k => [[w, w], [h + k, w], [h + k, h - c + k * .4], [h - c + k * .4, h + k], [w, h + k]].map(p => [p[0] * sx, p[1] * sz]);
    B.prism(G, P(0), y0, y1, { seg: 1 });
    const q = P(0), e = [[1, 0], [Math.SQRT1_2, Math.SQRT1_2], [0, 1]].map(v => [v[0] * sx, v[1] * sz]), R = 9;                // край скруглён валиком, как на снимке 1898 года
    for (let i = 1; i < 4; i++) { const a = q[i], b = q[i + 1], n = e[i - 1], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); B.patch(G, m, R, (u, v) => { const f = -Math.PI / 2 + v * Math.PI, k = .055 * Math.cos(f), c = P(k), y = y1 - .066 + .066 * Math.sin(f), x = c[i][0] + (c[i + 1][0] - c[i][0]) * u, z = c[i][1] + (c[i + 1][1] - c[i][1]) * u; return { p: [x, y, z], n: [n[0] * Math.cos(f), Math.sin(f), n[1] * Math.cos(f)] }; }); }
    for (const [i, n] of [[1, [0, 0, -sz]], [4, [-sx, 0, 0]]]) B.patch(G, 1, R, (u, v) => { const f = -Math.PI / 2 + v * Math.PI, c = P(.055 * Math.cos(f) * u)[i]; return { p: [c[0], y1 - .066 + .066 * Math.sin(f), c[1]], n }; });      // торцы валика у лестниц
  }
  const run = (6.35 - 3.6) / 9, rise = 1.67 / 9;
  const rot = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]];
  for (const [a, b, c, d] of rot) {
    const F = (u, y, t) => [u * a + t * b, y, u * c + t * d];
    for (let i = 0; i < 9; i++) {
      const t0 = 6.35 - i * run, y = i * rise;
      B.quad(G, F(-w, y, t0), F(w, y, t0), F(w, y + rise, t0), F(-w, y + rise, t0), F(0, 0, 1), { seg: 2 });
      B.quad(G, F(-w, y + rise, t0), F(w, y + rise, t0), F(w, y + rise, t0 - run), F(-w, y + rise, t0 - run), [0, 1, 0], { seg: 2 });
    }
    B.quad(G, F(-w, 1.67, 3.6), F(w, 1.67, 3.6), F(w, 1.67, w), F(-w, 1.67, w), [0, 1, 0]);
  }
  B.quad(G, V(-w, 1.67, -w), V(w, 1.67, -w), V(w, 1.67, w), V(-w, 1.67, w), [0, 1, 0]);
  // четыре устоя: пьедестал, пучок из четырёх колонн, антаблемент
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * L.cp, z = sz * L.cp;
    B.ring(G, x, z, 0, 0, [[1.06, 1.67], [1.06, 1.92], [1.045, 1.934], [1.045, 1.95], [1.018, 1.963], [.972, 1.993], [.925, 2.044], [.884, 2.108], [.856, 2.17], [.84, 2.186], [.847, 2.204], [.84, 2.222], [.8, 2.232]]);
    B.ring(G, x, z, 0, 0, [[.8, PED.y1], [.823, 3.305], [.837, 3.318], [.842, 3.335], [.837, 3.352], [.823, 3.364], [.8, 3.369], [.8, 3.458], [.816, 3.465], [.842, 3.481], [.862, 3.49], [1, 3.495], [1, 3.598], [1.012, 3.602], [1.012, 3.616], [1.031, 3.623], [1.053, 3.641], [1.063, 3.667], [1.06, 3.694], [1.045, 3.716], [1.02, 3.728], [.845, 3.74], [.845, 3.757], [.8, 3.757], [.8, 3.91]]);
    B.quad(G, V(x - .8, 3.91, z - .8), V(x + .8, 3.91, z - .8), V(x + .8, 3.91, z + .8), V(x - .8, 3.91, z + .8), [0, 1, 0]);
    if (sz < 0) downpipe(B, x, z);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const F = (u, y, t) => [x + nx * (.8 + t) + nz * u, y, z + nz * (.8 + t) - nx * u];
      const { w, a: a0, b: b0, y0, y1, d } = PED; for (const [p, q, r, s] of [[-.8, .8, y0, a0], [-.8, .8, b0, y1], [-.8, -w, a0, b0], [w, .8, a0, b0]]) B.wallQuad(G, F, p, q, r, s, 0, 1);                  // грань с прямоугольным углублением
      for (const [p, q, r, s, n] of [[-w, w, a0, a0, [0, 1, 0]], [-w, w, b0, b0, [0, -1, 0]], [-w, -w, a0, b0, [nz, 0, -nx]], [w, w, a0, b0, [-nz, 0, nx]]]) B.quad(G, F(p, r, 0), F(q, s, 0), F(q, s, -d), F(p, r, -d), n); B.wallQuad(G, F, -w, w, a0, b0, -d - .002, 1);
      const [nu, nv] = PED.grid; B.patch('ornPed', nu, nv, (u, v) => ({ p: F(-w + 2 * w * u, a0 + (b0 - a0) * v, -d), n: [nx, 0, nz], uv: [u, v] }));
      const f = (u, y, t) => [x + nx * t + nz * u, y, z + nz * t - nx * u];
      B.wallQuad('ornStrip', f, -.7, .7, 10.16, 10.55, .725, 1, { uv: [[0, 0], [2, 0], [2, 1], [0, 1]], seg: 9 });
      B.plate('gold', (u, y, t) => f(u, y + 7.4, t + .5), shield(.17, .62), 0, .06); B.plate('ornShield', (u, y, t) => f(u, y + 7.42, t + .56), shield(.115, .4), 0, .015, { uv: 1, flat: 1 }); B.ball('gold', ...f(0, 7.76, .53), .05, 8);
    }
    for (const ox of [-.375, .375]) for (const oz of [-.375, .375]) {
      const cx = x + ox, cz = z + oz;
      B.lathe(G, cx, cz, [[.375, 3.91], [.375, 3.99], [.36, 4.05], [.31, 4.08], [.335, 4.13], [.3, 4.17]], N);
      B.lathe('flute', cx, cz, [[.292, 4.17], [.285, 5.72]], N, { uv: [0, 1], ru: 1 });
      B.lathe('gold', cx, cz, [[.284, 5.7], [.315, 5.74], [.284, 5.78]], N);
      B.lathe('ornShaft', cx, cz, [[.285, 5.78], [.262, 9.02]], N, { uv: [0, 2], ru: 1, seg: 1 });
      B.lathe('gold', cx, cz, [[.26, 9.0], [.295, 9.03], [.26, 9.07]], N);
      B.lathe('capital', cx, cz, [[.265, 9.07], [.27, 9.22], [.33, 9.4], [.43, 9.56]], N, { uv: [0, 1], ru: 1, smooth: 1 });
      B.ring(G, cx, cz, 0, 0, [[.36, 9.56], [.37, 9.66]]);
      for (const a of [0, 1, 2, 3]) { const q = Math.PI / 4 + a * Math.PI / 2; B.ball('gold', cx + Math.cos(q) * .42, 9.5, cz + Math.sin(q) * .42, .075, 8); }
    }
    B.ring(G, x, z, 0, 0, [[0, 9.66], [.72, 9.66], [.72, 9.82], [.745, 9.82], [.745, 10.06], [.79, 10.09], [.79, 10.13], [.715, 10.14], [.715, 10.57], [.76, 10.6], [.8, 10.7], [.97, 10.84], [1.07, 10.92], [1.07, 11.04], [.86, 11.18]]);
  }
  // арочный куб над устоями
  const yS = 11.43, r = 2.71, W = L.wall, wi = 2.65;
  for (const [a, b, c, d] of rot) {
    const F = (u, y, t) => [u * a + t * b, y, u * c + t * d];
    B.archWall(G, F, 0, 2 * W, r, yS, 14.9, wi, W, { n: 28, noBack: 1 });
    for (const e of [-1, 1]) {
      B.wallQuad(G, F, e * r, e * W, 11.18, yS, W, 1);
      B.quad(G, F(e * r, 11.18, wi), F(e * r, 11.18, W), F(e * r, yS, W), F(e * r, yS, wi), F(-e, 0, 0));
      B.quad(G, F(e * r, 11.18, wi), F(e * W, 11.18, wi), F(e * W, 11.18, W), F(e * r, 11.18, W), [0, -1, 0]);
      // угловые пилястры с листвой и тимпаны
      const u0 = Math.min(e * W, e * (W - .69)), u1 = Math.max(e * W, e * (W - .69));
      B.wallQuad(G, F, u0, u1, 11.18, 14.9, W + .06, 1); for (const u of [u0, u1]) B.quad(G, F(u, 11.18, W), F(u, 14.9, W), F(u, 14.9, W + .06), F(u, 11.18, W + .06), F(u === u0 ? -1 : 1, 0, 0));
      B.wallQuad('ornPilaster', F, u0 + .1, u1 - .1, 11.35, 14.75, W + .066, 1, { uv: 1, seg: 9 });
      const sp = []; const R = 3.33; for (let i = 0; i <= 12; i++) { const q = Math.PI / 2 * i / 12 * .93 + .06; sp.push([e * R * Math.cos(q), yS + R * Math.sin(q)]); } sp.push([e * .4, 14.86], [e * 3.31, 14.86]);
      B.plate('ornSpandrel', F, e > 0 ? sp : sp.map(p => p), W, W + .02, { uv: 1, flat: 1 });
    }
    B.archBand('ornBand', F, 0, yS, r, 3.31, W, .085, { n: 28, rep: 8, edge: G });
    for (const g of [-1, 1]) {                 // кромка между аркой (2,71) и парусом (2,65): без неё в щель видно небо
      const nn = F(0, 0, g), P = (q, k) => { const R = wi - .03 + (r - wi + .03) * k, a = Math.PI * q; return F(R * Math.cos(a), yS + R * Math.sin(a), wi + g * .004); };
      B.patch(G, 28, 1, (s, k) => ({ p: P(s, k), n: nn })); for (const e of [-1, 1]) B.quad(G, F(e * (wi - .03), 11.18, wi + g * .004), F(e * r, 11.18, wi + g * .004), F(e * r, yS, wi + g * .004), F(e * (wi - .03), yS, wi + g * .004), nn);
    }
    B.wallQuad('ornFrieze', F, -4.05, 4.05, 15.38, 15.83, 4.052, 1, { uv: [[0, 0], [3.5, 0], [3.5, 1], [0, 1]], seg: 2 });
    for (let i = 0; i < 15; i++) { const u = -4.1 + i * 8.2 / 14; const q = (dx, y, t) => F(u + dx, y, t); B.quad(G, q(-.08, 15.97, 4.42), q(.08, 15.97, 4.42), q(.08, 16.2, 4.42), q(-.08, 16.2, 4.42), F(0, 0, 1), { seg: 9 }); B.quad(G, q(-.08, 15.97, 4.18), q(.08, 15.97, 4.18), q(.08, 15.97, 4.42), q(-.08, 15.97, 4.42), [0, -1, 0], { seg: 9 }); for (const s of [-.08, .08]) B.quad(G, q(s, 15.97, 4.18), q(s, 16.2, 4.18), q(s, 16.2, 4.42), q(s, 15.97, 4.42), F(s, 0, 0), { seg: 9 }); }
    B.wallQuad('keyGold', F, -3.67, 3.67, 17.46, 17.89, 3.675, 1, { uv: [[0, 0], [9, 0], [9, 1], [0, 1]], seg: 3 });
  }
  B.ring(G, 0, 0, 0, 0, [[W, 14.9], [4.09, 14.9], [4.09, 15.06], [4.12, 15.06], [4.12, 15.25], [4.17, 15.29], [4.17, 15.35], [4.045, 15.36], [4.045, 15.85], [4.1, 15.87], [4.15, 15.94], [4.18, 15.95], [4.18, 16.22], [4.52, 16.22], [4.56, 16.3], [4.58, 16.52], [4.7, 16.68], [4.7, 16.78]]);
  B.ring('gold', 0, 0, 0, 0, [[4.7, 16.78], [4.2, 16.97], [4.14, 17], [3.98, 17.12], [3.8, 17.3], [3.72, 17.44], [3.665, 17.44], [3.665, 17.91], [3.74, 17.93]]);
  B.ring('ribbon', 0, 0, 0, 0, [[3.74, 17.93], [3.84, 18.02], [3.86, 18.16], [3.8, 18.3], [3.64, 18.4]]);
  B.ring('gold', 0, 0, 0, 0, [[3.64, 18.4], [3.35, 18.5], [3.05, 18.6]]);
  // шатёр: золочёная бронза с тёмно-зелёной эмалью
  const y0 = 18.6, y1 = 29.47, h0 = 3.02, h1 = .19;
  for (const [a, b, c, d] of rot) {
    const F = (u, y, t) => [u * a + t * b, y, u * c + t * d], at = (k, f) => { const h = h0 + (h1 - h0) * k; return F(h * f, y0 + (y1 - y0) * k, h); };
    const nn = norm([b * (y1 - y0), h0 - h1, d * (y1 - y0)]);
    B.patch('tent', 10, 16, (s, t) => { const h = h0 + (h1 - h0) * t, f = s * 2 - 1; return { p: at(t, f), n: nn, uv: [f * h / .96, (t * 11.23) / 1.72 + .24] }; });
    for (const e of [-1, 1]) B.patch('gold', 1, 10, (s, t) => { const h = h0 + (h1 - h0) * t, q = Math.max(0, h - .3 * (1 - t * .6)), u = e * (q + (h - q) * s), p = F(u, y0 + (y1 - y0) * t, h + .03); return { p, n: nn }; });
    B.quad('gold', at(0, -1).map((q, i) => q + nn[i] * .035), at(0, 1).map((q, i) => q + nn[i] * .035), at(.025, 1).map((q, i) => q + nn[i] * .035), at(.025, -1).map((q, i) => q + nn[i] * .035), nn);
    const n2 = 34; for (let i = 0; i < n2; i++) { const p = at(i / n2, 1), q = at((i + 1) / n2, 1); B.rod('gold', p, q, .085, 6); if (i % 1 === 0) B.ball('gold', ...p, .105, 6); }
  }
  B.lathe('gold', 0, 0, [[.24, 29.4], [.26, 29.52], [.2, 29.62], [.17, 29.75], [.33, 29.86], [.33, 29.92], [.12, 30.02], [.1, 30.2], [.17, 30.36], [.1, 30.55], [.09, 30.7], [.17, 30.78], [.08, 30.88]], 26);
  B.ball('gold', 0, 31.18, 0, .3, 32);
  interior(B, yS, wi);
}

const shield = (w, h) => { const p = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); p.push([w * c * (s > 0 ? 1 : 1 - .35 * (s * s)), h / 2 * s]); } p.pop(); return p; };

// развёртка купола по таблице 1898 года: расстояние l от вершины по дуге, радиус параллели, ряды касающихся кругов по 16
export function domeRows(a = 2.65, h = 2.3) {
  const T = [[0, a, h, 0, 0]], N = 600; let l = 0, p = [0, h]; for (let i = 1; i <= N; i++) { const b = Math.PI / 2 * (1 - i / N), q = [a * Math.cos(b), h * Math.sin(b)]; l += Math.hypot(q[0] - p[0], q[1] - p[1]); T.push([l, q[0], q[1], b]); p = q; }
  T[0] = [0, 0, h, Math.PI / 2]; const at = l => { let i = Math.min(N - 1, Math.max(0, Math.floor(l / T[N][0] * N))); while (i > 0 && T[i][0] > l) i--; while (i < N - 1 && T[i + 1][0] < l) i++; const k = (l - T[i][0]) / (T[i + 1][0] - T[i][0]), m = j => T[i][j] + (T[i + 1][j] - T[i][j]) * k, b = m(3), n = norm([h * Math.cos(b), a * Math.sin(b), 0]); return [m(1), m(2), n[0], n[1]]; };
  const total = T[N][0], edge = .15; let lo = .4, hi = 1.4, rows;
  for (let k = 0; k < 40; k++) { const r0 = (lo + hi) / 2; rows = []; let e = r0; for (let i = 0; i < 4; i++) { let r = .1; for (let j = 0; j < 40; j++) r = Math.PI * at(Math.min(total, e + r))[0] / 16; rows.push([e + r, r]); e += 2 * r; } if (e > total - edge) hi = r0; else lo = r0; }
  return { at, total, r0: lo, rows };
}

function interior(B, yS, a) {                // паруса с орлами и купол с летописью
  const R = a * Math.SQRT2;
  for (let q = 0; q < 4; q++) B.patch('pendentive', 32, 10, (s, t) => {
    const k = s * 2 - 1, f = Math.sign(k) * (Math.PI / 4 - Math.atan(Math.cos(Math.abs(k) * Math.PI / 2))), m = a / Math.cos(Math.PI / 4 - Math.abs(f)), g = q * Math.PI / 2 + Math.PI / 4 + f, r = m + (a - m) * t;
    const x = r * Math.cos(g), z = r * Math.sin(g), y = Math.sqrt(Math.max(0, R * R - r * r));
    return { p: [x, yS + y, z], n: norm([-x, -y, -z]), uv: [.5 + (r * Math.sin(f)) / (a * 1.42), y / a] };
  });
  B.patch('domeText', 48, 1, (s, t) => { const g = s * 6.28319; return { p: [a * Math.cos(g), yS + a - .02 + t * .46, a * Math.sin(g)], n: [-Math.cos(g), 0, -Math.sin(g)], uv: [s, t] }; });
  // купол: 16 одинаковых долей с медальонами и отдельный медальон с короной в вершине
  const D = domeRows(a), y0 = yS + a + .44, at = (g, l, uv) => { const [r, y, nr, ny] = D.at(l); return { p: [r * Math.cos(g), y0 + y, r * Math.sin(g)], n: [-Math.cos(g) * nr, -ny, -Math.sin(g) * nr], uv }; };
  B.patch('dome', 64, 14, (s, t) => at(-s * 6.28319, D.total + (D.r0 - D.total) * t, [s * 16, t]));
  B.patch('domeCrown', 48, 6, (s, t) => { const g = -s * 6.28319, k = 1 - t; return at(g, D.r0 * k, [.5 + .5 * k * Math.cos(g), .5 + .5 * k * Math.sin(g)]); });
}

function pedestal(B) {
  const G = 'granite';
  B.ring(G, 0, 0, 0, 0, [[1.19, 1.67], [1.19, 2.04], [1.15, 2.07], [1.1, 2.17], [.98, 2.27], [.95, 2.36], [.9, 2.4], [.9, 4.58], [.93, 4.61], [.95, 4.66], [.95, 4.78], [0, 4.78]]);
  B.wallQuad('inscription', (u, y, t) => [u, y, t], -.88, .88, 2.75, 4.35, .905, 1, { uv: 1, seg: 9 });
}

/* --------------------------------------------------------------- галерея */
const ARMS = [                               // три крыла; F(u, y, t): u вдоль, t от форума наружу
  { k: 'left', a: L.sIn0, b: L.sIn1, F: (u, y, t) => [-(L.rowIn + t), y, u] },
  { k: 'back', a: -L.bx, b: L.bx, F: (u, y, t) => [u, y, -(-L.backIn + t)] },
  { k: 'right', a: L.sIn0, b: L.sIn1, F: (u, y, t) => [L.rowIn + t, y, u] }
];
const vaultY = t => { const R = 1.704, a = Math.min(1.3, Math.abs(t)); return 4.32 - (R - Math.sqrt(R * R - a * a)); };

function gallery(B) {
  const S = 'sandstone', D = 3.35, h = .36, O = .42;
  for (const A of ARMS) {
    const n = 11, w = (A.b - A.a) / n, F = A.F;
    for (const row of [0, 1]) {
      const c = row * D, inn = row ? -1 : 1;   // inn: куда смотрит коридор
      // парапет-скамья
      const t0 = c - .3, t1 = c + .3;
      B.wallQuad(S, F, A.a, A.b, 0, L.sill, t1, 1); B.wallQuad(S, F, A.a, A.b, 0, L.sill, t0, -1);
      B.quad(S, F(A.a, L.sill, t0), F(A.b, L.sill, t0), F(A.b, L.sill, t1), F(A.a, L.sill, t1), [0, 1, 0]);
      for (let i = 0; i < n; i++) for (const [t, sd] of [[t1 + .012, 1], [t0 - .012, -1]]) if (sd !== inn) B.wallQuad('panel', F, A.a + (i + .5) * w - .72, A.a + (i + .5) * w + .72, .12, .6, t, sd, { uv: 1, seg: 9 });
      const q0 = inn > 0 ? t1 : t0 - .38, q1 = inn > 0 ? t1 + .38 : t0;
      B.wallQuad(S, F, A.a, A.b, 0, .42, inn > 0 ? q1 : q0, inn);
      B.quad('oak', F(A.a, .47, q0 - .02), F(A.b, .47, q0 - .02), F(A.b, .47, q1 + .02), F(A.a, .47, q1 + .02), [0, 1, 0]);
      B.wallQuad('oak', F, A.a, A.b, .41, .47, inn > 0 ? q1 + .02 : q0 - .02, inn);
      for (let i = 0; i <= n; i++) {           // пары колонн, у концов полуколонны при столбах
        const u = A.a + i * w;
        const pl = (m, a, y0, b, y1, t) => { const P = (s, y, r) => F(u + s, y, c + r); for (const [e, f, g, k, nrm] of [[-a, t, a, t, F(0, 0, 1)], [-a, -t, a, -t, F(0, 0, -1)]]) B.quad(m, P(e, y0, f), P(g, y0, k), P(g, y1, k), P(e, y1, f), sub(nrm, F(0, 0, 0)), { seg: 9 }); for (const e of [-1, 1]) B.quad(m, P(e * a, y0, -t), P(e * a, y0, t), P(e * a, y1, t), P(e * a, y1, -t), sub(F(e, 0, 0), F(0, 0, 0)), { seg: 9 }); B.quad(m, P(-a, y1, -t), P(a, y1, -t), P(a, y1, t), P(-a, y1, t), [0, 1, 0], { seg: 9 }); B.quad(m, P(-a, y0, -t), P(a, y0, -t), P(a, y0, t), P(-a, y0, t), [0, -1, 0], { seg: 9 }); };
        pl(S, .21, L.sill, .21, .84, O);
        for (const t of [-.2, .2]) { const p = F(u, 0, c + t); B.lathe(S, p[0], p[2], [[.18, .84], [.185, .89], [.15, .93], [.165, .96], [.142, 1.0], [.142, 1.6], [.125, 2.44], [.15, 2.46], [.15, 2.49], [.13, 2.5], [.145, 2.56], [.19, 2.64]], 10, { seg: 3 }); }
        pl(S, .21, 2.64, .21, L.spring, O - .02);
      }
      for (let i = 0; i < n; i++) {            // арки; со стороны коридора мозаика
        const uc = A.a + (i + .5) * w, m1 = row ? S : 'mosaicWall', m0 = row ? 'mosaicWall' : S;
        B.archWall(m1, F, uc, w, L.rArch, L.spring, 3.86, c - h, c + h, { back: m0, n: 12, soffit: S });
        B.archBand('mosaicKey', F, uc, L.spring, L.rArch, L.rArch + .14, inn > 0 ? c + h : c - h, inn * .012, { n: 12, rep: 7 });
        B.archBand(S, F, uc, L.spring, L.rArch, L.rArch + .115, inn > 0 ? c - h : c + h, -inn * .035, { n: 12 });
        const F2 = F, tt = inn > 0 ? c - h : c + h; for (const e of [-1, 1]) if (i || e > 0) { const u = uc + e * w / 2, y = 3.62, R = .09; if (e > 0 || !i) B.patch(S, 8, 1, (s, k) => { const a = s * 6.28319, rr = R * (1 - k * .45); return { p: F2(u + rr * Math.cos(a), y + rr * Math.sin(a), tt - inn * k * .05), n: norm(sub(F2(0, 0, -inn), F2(0, 0, 0))) }; }); }
      }
      // антаблемент: архитрав, фриз (к форуму надпись), карниз
      const e = row ? 1 : -1, T0 = c + e * h, u0 = A.a - (row ? 3.9 : 0), u1 = A.b + 0, prof = [[0, 3.86], [.03, 3.86], [.03, 4.02], [.07, 4.05], [.07, 4.09], [.02, 4.1], [.02, 4.4], [.08, 4.43], [.12, 4.5], [.3, 4.56], [.34, 4.66], [.38, 4.73]];
      if (A.k === 'back') { const x = row ? 14.96 : 10.89; cornice(B, S, F, -x, x, T0, e, prof, row ? 1 : -1, row ? 1 : -1); }
      else cornice(B, S, F, row ? -14.81 : -10.74, 10.62, T0, e, prof, row ? 1 : -1, 0);
      if (!row) B.wallQuad('frieze_' + A.k, F, A.a, A.b, 4.12, 4.39, T0 - .026, -1, { uv: A.k === 'left' ? [[1, 0], [0, 0], [0, 1], [1, 1]] : 1, seg: 3 });
    }
    // свод и медальоны
    const nb = 11, off = { left: 0, back: 11, right: 22 }[A.k], mid = D / 2, hw = D / 2 - h;
    const ea = A.a - .2, eb = A.b + (A.k === 'back' ? .2 : 0);
    B.patch('mosaicVault', nb * 2, 8, (s, t) => { const u = ea + (eb - ea) * s, q = (t * 2 - 1) * hw, y = vaultY(q), p = F(u, y, mid + q), c = F(u, 4.32 - 1.704, mid); return { p, n: norm(sub(c, p)), uv: [(u - A.a) / w, t] }; });
    for (const sd of [-1, 1]) B.wallQuad('mosaicWall', F, ea, eb, 3.86, vaultY(hw) + .02, mid + sd * hw, -sd);
    for (const c of [0, D]) for (const [u, e] of [[A.a, -1], [A.b, 1]]) B.quad(S, F(u, L.spring, c - h), F(u, L.spring, c + h), F(u, 3.86, c + h), F(u, 3.86, c - h), sub(F(e, 0, 0), F(0, 0, 0)), { seg: 9 });
    for (let i = 0; i < nb; i++) {
      const uc = A.a + (i + .5) * w, k = off + (A.k === 'left' ? nb - 1 - i : i), cx = k % 6, cy = Math.floor(k / 6);
      // верх портрета обращён к тому, кто идёт от левого входа
      B.patch('portraits', 20, 4, (s, t) => { const a = s * 6.28319, r = .6 * t, du = Math.cos(a) * r, dt = Math.sin(a) * r, p = F(uc + du, vaultY(dt) - .012, mid + dt); const U = -dt, Vv = A.k === 'left' ? du : -du; return { p, n: [0, -1, 0], uv: [(cx + .5 + U / 1.2 * .985) / 6, 1 - (cy + .5 - Vv / 1.2 * .985) / 6] }; });
    }
    // торец свода у входа: стенка над сводом, иначе видно изнанку крыши
    if (A.k !== 'back') B.patch('mosaicWall', 12, 2, (s, t) => { const q = (s * 2 - 1) * 1.4, y = vaultY(q) - .01; return { p: F(A.b - .02, y + (5.25 - y) * t, mid + q), n: norm(sub(F(1, 0, 0), F(0, 0, 0))) }; });
    // пол
    B.quad('paveGal', F(A.a - .6, .012, .3), F(A.b + (A.k === 'back' ? .6 : .2), .012, .3), F(A.b + (A.k === 'back' ? .6 : .2), .012, D - .3), F(A.a - .6, .012, D - .3), [0, 1, 0], { seg: 1 });
  }
  corners(B); roof(B); pavilion(B, -1); pavilion(B, 1);
}

function cornice(B, m, F, u0, u1, T0, e, prof, m0, m1) {   // m0, m1: знак стыка в углах (наружу или внутрь)
  for (let i = 0; i + 1 < prof.length; i++) {
    const [d0, y0] = prof[i], [d1, y1] = prof[i + 1], a = d => u0 - m0 * d, b = d => u1 + m1 * d, o = sub(F(0, 0, e), F(0, 0, 0)), h = [o[0] * Math.abs(y1 - y0), -(d1 - d0), o[2] * Math.abs(y1 - y0)];
    B.quad(m, F(a(d0), y0, T0 + e * d0), F(b(d0), y0, T0 + e * d0), F(b(d1), y1, T0 + e * d1), F(a(d1), y1, T0 + e * d1), h, { seg: 2 });
  }
}

function corners(B) {                        // угловые отсеки сзади: четыре столба, по две малые арки наружу
  const S = 'sandstone';
  for (const sx of [-1, 1]) {
    const X = v => sx * v, xi = 11.25, xo = 14.6, zi = 11.1, zo = 14.45, q = .46;
    for (const [x, z] of [[xi, zi], [xo, zi], [xi, zo], [xo, zo]]) {
      const cx = X(x), cz = -z;
      B.ring(S, cx, cz, 0, 0, [[q + .06, 0], [q + .06, .72], [q + .03, .76], [q - .02, .84], [q - .02, 2.46], [q + .04, 2.5], [q + .04, 2.78], [q, 2.78], [q, 3.87], [0, 3.87]]);
    }
    const Fz = (u, y, t) => [X(xo + t), y, -u], Fx = (u, y, t) => [X(u), y, -(zo + t)];
    for (const [F, a, b] of [[Fz, zi, zo], [Fx, xi, xo]]) {
      const c = (a + b) / 2, r = (c - .16 - a - q + .06) / 2, m = [a + q - .06 + r, b - q + .06 - r], ys = 3.62 - r;
      B.wallQuad(S, F, a, b, 0, L.sill, .3, 1); B.wallQuad(S, F, a, b, 0, L.sill, -.3, -1); B.quad(S, F(a, L.sill, -.3), F(b, L.sill, -.3), F(b, L.sill, .3), F(a, L.sill, .3), [0, 1, 0]);
      for (const u of m) { B.archWall(S, F, u, r * 2 + .32, r, ys, 3.86, -.36, .36, { back: 'mosaicWall', n: 10 }); B.archBand(S, F, u, ys, r, r + .1, .36, .035, { n: 10 }); }
      const P = (u0, u1, y0, y1, t) => { B.wallQuad(S, F, u0, u1, y0, y1, t, 1, { seg: 9 }); B.wallQuad(S, F, u0, u1, y0, y1, -t, -1, { seg: 9 }); for (const [u, e] of [[u0, -1], [u1, 1]]) B.quad(S, F(u, y0, -t), F(u, y0, t), F(u, y1, t), F(u, y1, -t), sub(F(e, 0, 0), F(0, 0, 0)), { seg: 9 }); for (const [y, h] of [[y0, -1], [y1, 1]]) B.quad(S, F(u0, y, -t), F(u1, y, -t), F(u1, y, t), F(u0, y, t), [0, h, 0], { seg: 9 }); };
      P(c - .19, c + .19, L.sill, .9, .4); P(c - .15, c + .15, .9, ys - .28, .34); P(c - .19, c + .19, ys - .28, ys, .39);
      B.wallQuad(S, F, a - .4, a + q - .06, 2.78, 3.86, .36, 1); B.wallQuad(S, F, b - q + .06, b + .36, 2.78, 3.86, .36, 1);
    }
    // к коридорам: полные арки между столбами
    const Ga = (u, y, t) => [X(u), y, -(zi + t)], Gb = (u, y, t) => [X(xi + t), y, -u];
    for (const [F, a, b] of [[Ga, xi, xo], [Gb, zi, zo]]) { const c = (a + b) / 2, r = 1.2; B.archWall('mosaicWall', F, c, b - a - 2 * q + .08, r, 2.78, 4.36, -.3, .3, { n: 16, soffit: S }); }
    // внутренний угол стен к форуму
    B.box(S, Math.min(X(10.79), X(11.6)), Math.max(X(10.79), X(11.6)), 2.78, 3.86, -11.45, -10.64, { skip: 'tb' });
    const c = [X((xi + xo) / 2), -(zi + zo) / 2];
    // свод отсека: к коридорам край заходит в толщу арки и поднимается по её дуге, иначе над краем видно изнанку крыши
    const E = 1.32, rise = v => Math.abs(v) < 1.19 ? Math.max(0, 2.795 + Math.sqrt(1.44 - v * v) - 3.86) : 0, ease = v => { const k = Math.max(0, Math.min(1, (v - .5) / .8)); return k * k * (3 - 2 * k); };
    B.patch('mosaicVault', 28, 28, (s, t) => { const p = -E + (2 * E + .075) * s, q = -E + (2 * E + .075) * t, u = -sx * p, v = q, y = 3.86 + .62 * (1 - Math.min(1, Math.max(Math.abs(p), Math.abs(q)) / E) ** 2) + rise(q) * ease(p) + rise(p) * ease(q); return { p: [c[0] + u, y, c[1] + v], n: norm([-u * .35, -1, -v * .35]), uv: [(u + E) / 1.93, (v + E) / 2.64] }; });
    B.quad('paveGal', V(c[0] - 1.7, .014, c[1] - 1.7), V(c[0] + 1.7, .014, c[1] - 1.7), V(c[0] + 1.7, .014, c[1] + 1.7), V(c[0] - 1.7, .014, c[1] + 1.7), [0, 1, 0]);
    lampadary(B, c[0], 4.5, c[1], 3.52);
  }
}

/* лампадарий по снимку восточного шатрового входа (PastVu 10898): сквозной конус золочёной бронзы 0,83 м в поперечнике, цепь из колец, по краю восемь остроконечных ламп. y потолок, r край чаши */
function lampadary(B, x, y, z, r) {
  const g = 'lampL', K = .872, at = l => l.map(([a, h]) => [a * K, r + h * K]), P = (a, d, h) => [x + d * K * Math.cos(a), r + h * K, z + d * K * Math.sin(a)];
  B.lathe('lampO', x, z, at([[.034, -.371], [.066, -.345], [.115, -.304], [.175, -.255], [.247, -.192], [.335, -.090], [.402, -.018]]), 32, { uv: [0, 1], ru: 8, smooth: 1 });
  B.lathe(g, x, z, at([[.402, -.020], [.440, -.016], [.470, -.006], [.476, .004], [.468, .012], [.430, .014], [.335, .014], [.335, .002], [.402, -.018]]), 32);
  B.lathe(g, x, z, at([[.0004, -.534], [.022, -.505], [.058, -.476], [.082, -.446], [.080, -.424], [.052, -.404], [.030, -.394], [.040, -.378], [.036, -.366], [.012, -.360]]), 16, { smooth: 1 });
  B.rod(g, P(0, 0, -.37), P(0, 0, .24), .011, 8); B.lathe(g, x, z, at([[.010, .225], [.036, .250], [.043, .278], [.036, .305], [.020, .318], [.031, .338], [.027, .356], [.010, .372]]), 12, { smooth: 1 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, [X, , Z] = P(a, .373, 0); B.rod(g, P(a, 0, .010), P(a, .345, .007), .0075, 5); B.rod(g, P(a, .25, -.186), P(a, .272, -.194), .008, 5); B.ball(g, ...P(a, .282, -.196), .0126, 8);
    B.lathe(g, X, Z, at([[.034, .014], [.028, .026], [.021, .032], [.021, .058], [.026, .064], [.010, .066]]), 10);
    B.lathe('glass', X, Z, at([[.016, .060], [.044, .078], [.066, .108], [.072, .138], [.064, .172], [.045, .208], [.026, .244], [.013, .280], [.005, .306], [.0004, .322]]), 12, { smooth: 1 });
  }
  const ring = (c, w, h, q) => B.patch(g, 12, 5, (s, t) => { const a = s * 6.28319, b = t * 6.28319, n = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)], u = w * Math.cos(a) + n[0] * .0056, v = h * Math.sin(a) + n[1] * .0056, e = n[2] * .0056; return { p: q ? [x + u, c + v, z + e] : [x + e, c + v, z + u], n: q ? [n[0], n[1], n[2]] : [n[2], n[1], n[0]] }; });
  for (let c = r + .358, k = 1; c < y; c += .078, k++) ring(c, k % 2 ? .012 : .033, k % 2 ? .045 : .033, k % 2);
}

function roof(B) {
  const R = 'roof', e = L.eave, r = L.ridge, xo = 15.35, xi = 10.5, zo = 15.2, zi = 10.35, xr = 12.92, zr = 12.78, zf = 10.7;
  const slope = (pts, hint, U) => { const [a, b, c, d] = pts; B.patch(R, 16, 3, (s, t) => { const p = mix(mix(a, b, s), mix(d, c, s), t), n = norm(hint); return { p, n, uv: U(p, t) }; }); };
  const k = Math.hypot(r - e, xo - xr), kx = Math.hypot(r - e, xr - xi), sy = (r - e);
  for (const s of [-1, 1]) {
    slope([V(s * xo, e, zf), V(s * xo, e, -zo), V(s * xr, r, -zr), V(s * xr, r, zf)], [s * sy, xo - xr, 0], (p, t) => [p[2], t * k]);
    slope([V(s * xi, e, zf), V(s * xi, e, -zi), V(s * xr, r, -zr), V(s * xr, r, zf)], [-s * sy, xr - xi, 0], (p, t) => [p[2], t * kx]);
    crest(B, [s * xr, r, zf], [s * xr, r, -zr]); finial(B, s * xr, r, -zr);
  }
  slope([V(-xo, e, -zo), V(xo, e, -zo), V(xr, r, -zr), V(-xr, r, -zr)], [0, zo - zr, -sy], (p, t) => [p[0], t * k]);
  slope([V(-xi, e, -zi), V(xi, e, -zi), V(xr, r, -zr), V(-xr, r, -zr)], [0, zr - zi, sy], (p, t) => [p[0], t * kx]);
  crest(B, [-xr, r, -zr], [xr, r, -zr]);
  for (const s of [-1, 1]) { B.rod('gold', [s * xo, e, -zo], [s * xr, r, -zr], .06); B.rod('gold', [s * xi, e, -zi], [s * xr, r, -zr], .05); }
  // водосточные трубы на фасаде к реке и по бокам
  for (const s of [-1, 1]) for (const [F, d, yb] of [[(t, y) => [s * 11.05, y, -(14.6 + t)], .61, -11.6], [(t, y) => [s * (14.8 + t), y, -11.05], .61, -9.72]]) {
    const at = [[d - .06, 4.7], [d - .06, 4.5], [d, 4.3], [d, -3.4], [.2, -3.85], [.2, yb], [.36, yb - .17]]; for (let i = 0; i + 1 < at.length; i++) { const a = F(...at[i]), b = F(...at[i + 1]); B.rod('iron', a, b, .055, 8); B.ball('iron', ...b, .056, 8); }
    const [x, , z] = F(d - .06, 0), h = F(.36, yb - .17), k = F(.34, yb - .15); B.lathe('iron', x, z, [[.056, 4.46], [.12, 4.6], [.13, 4.7], [0, 4.7]], 10); B.rod('iron', k, h, .066, 8);
    for (const y of [3.3, 1.2, -.3, -1.4, -4.9, -6.4, -7.9, -9.3]) { const [X, , Z] = F(y > -3 ? d : .2, 0); B.lathe('iron', X, Z, [[.056, y - .03], [.074, y - .03], [.074, y + .03], [.056, y + .03]], 8); }
  }
}
function crest(B, a, b) {
  const l = Math.hypot(...sub(b, a)); B.rod('gold', a, b, .055);
  for (const s of [1, -1]) B.quad('crest', a, b, [b[0], b[1] + .52, b[2]], [a[0], a[1] + .52, a[2]], a[0] === b[0] ? [s, 0, 0] : [0, 0, s], { uv: [[0, 0], [Math.round(l / .5), 0], [Math.round(l / .5), 1], [0, 1]], seg: 6 });
}
const finial = (B, x, y, z) => { B.lathe('gold', x, z, [[.09, y], [.06, y + .3], [.12, y + .42], [.05, y + .55], [.03, y + .9], [.08, y + 1], [.01, y + 1.25]], 8); };

function pavilion(B, sx) {                   // шатровые входы
  const S = 'sandstone', cx = sx * L.pavX, cz = L.pavZ, H = L.pavH, pw = 1.03, o = H - pw, r = 1.32, ys = 3.75;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const x = cx + a * (H - pw / 2), z = cz + b * (H - pw / 2), h = pw / 2;
    B.ring(S, x, z, 0, 0, [[h + .1, 0], [h + .1, .5], [h + .07, .55], [h + .05, .72], [h + .02, .86], [h, 1], [h, ys - .22], [h + .05, ys - .18], [h + .07, ys - .04], [h + .02, ys]]);
  }
  const dirs = [[0, 1, 'f'], [0, -1, 'b'], [sx, 0, 'o'], [-sx, 0, 'i']];
  for (const [nx, nz, k] of dirs) {
    const F = (u, y, t) => [cx + nx * (H + t) + nz * u, y, cz + nz * (H + t) - nx * u];
    B.archWall(S, F, 0, 2 * H, r, ys, 5.5, -pw, 0, { n: 18, back: 'mosaicWall' });
    B.archBand('ornStone', F, 0, ys, r, r + .32, 0, .05, { n: 18, rep: 6, edge: S });
    for (const e of [-1, 1]) {
      const u0 = Math.min(e * (H - .02), e * (o + .46)), u1 = Math.max(e * (H - .02), e * (o + .46));
      B.wallQuad(S, F, u0, u1, 1, 5.5, .05, 1); B.quad(S, F(u0, 1, 0), F(u0, 5.5, 0), F(u0, 5.5, .05), F(u0, 1, .05), sub(F(-1, 0, 0), F(0, 0, 0))); B.quad(S, F(u1, 1, 0), F(u1, 5.5, 0), F(u1, 5.5, .05), F(u1, 1, .05), sub(F(1, 0, 0), F(0, 0, 0)));
      B.wallQuad('ornStonePil', F, u0 + .08, u1 - .08, 1.12, 4.86, .056, 1, { uv: 1, seg: 9 });
      B.wallQuad('capStone', F, u0 - .04, u1 + .04, 4.92, 5.5, .1, 1, { uv: 1, seg: 9 }); for (const u of [u0 - .04, u1 + .04]) B.quad(S, F(u, 4.92, 0), F(u, 5.5, 0), F(u, 5.5, .1), F(u, 4.92, .1), sub(F(u < (u0 + u1) / 2 ? -1 : 1, 0, 0), F(0, 0, 0))); B.quad(S, F(u0 - .04, 4.92, 0), F(u1 + .04, 4.92, 0), F(u1 + .04, 4.92, .1), F(u0 - .04, 4.92, .1), [0, -1, 0]);
      const c = [e * 1.42, 5.17]; B.patch('ornBoss', 14, 1, (s, t) => { const q = s * 6.28319, R = .21 * t; return { p: F(c[0] + R * Math.cos(q), c[1] + R * Math.sin(q), .02), n: norm(sub(F(0, 0, 1), F(0, 0, 0))), uv: [.5 + .5 * t * Math.cos(q), .5 + .5 * t * Math.sin(q)] }; });
    }
    B.wallQuad('ornStoneFrieze', F, -H, H, 5.86, 6.42, .026, 1, { uv: [[0, 0], [3, 0], [3, 1], [0, 1]], seg: 3 });
    for (let i = 0; i < 6; i++) { const u = -1.75 + i * .7; B.patch(S, 10, 2, (s, t) => { const q = s * 6.28319, R = .1 * Math.cos(t * 1.5708); return { p: F(u + R * Math.cos(q), 7.35 + R * Math.sin(q), -.13 + .07 * Math.sin(t * 1.5708)), n: norm(sub(F(Math.cos(q) * Math.cos(t * 1.57), Math.sin(q) * Math.cos(t * 1.57), Math.sin(t * 1.57)), F(0, 0, 0))) }; }); }
    if (k === 'o') { const q = o + .02; B.wallQuad(S, F, -q, q, 0, L.sill + .2, -.3, 1); B.wallQuad(S, F, -q, q, 0, L.sill + .2, -.75, -1); B.quad(S, F(-q, L.sill + .2, -.75), F(q, L.sill + .2, -.75), F(q, L.sill + .2, -.3), F(-q, L.sill + .2, -.3), [0, 1, 0]); }
    // шатёр
    const y0 = 8.02, y1 = 13, h0 = 1.66, h1 = .06, nn = norm([nx * (y1 - y0), h0 - h1, nz * (y1 - y0)]), G = (u, y, t) => [cx + nx * t + nz * u, y, cz + nz * t - nx * u];
    B.patch('roof', 6, 10, (s, t) => { const h = h0 + (h1 - h0) * t, f = (s * 2 - 1) * h; return { p: G(f, y0 + (y1 - y0) * t, h), n: nn, uv: [f, t * 5.23] }; });
    for (const e of [-1, 1]) B.patch('gold', 1, 8, (s, t) => { const h = h0 + (h1 - h0) * t, q = Math.max(0, h - .15 * (1 - t * .6)), u = e * (q + (h - q) * s), p = G(u, y0 + (y1 - y0) * t, h + .02); return { p, n: nn }; });
    const c0 = G(h0, y0, h0), c1 = G(h1, y1, h1); B.rod('gold', c0, c1, .05);
  }
  B.ring(S, cx, cz, 0, 0, [[H, 5.5], [H + .05, 5.5], [H + .05, 5.76], [H + .1, 5.8], [H + .1, 5.84], [H + .02, 5.85], [H + .02, 6.44], [H + .07, 6.47], [H + .1, 6.56], [H + .26, 6.66], [H + .3, 6.8], [H + .33, 6.93], [H - .08, 7.02], [H - .15, 7.08], [H - .15, 7.62], [H - .08, 7.66], [H - .06, 7.72], [H - .3, 7.8], [1.72, 7.92], [1.68, 8.02]]);
  B.patch('mosaicVault', 10, 10, (s, t) => { const u = (s * 2 - 1) * o, v = (t * 2 - 1) * o, m = Math.max(Math.abs(u), Math.abs(v)) / o, y = 5.5 + .75 * (1 - m * m); return { p: [cx + u, y, cz + v], n: norm([-u * .4, -1, -v * .4]), uv: [(u + o) / 1.93, (v + o) / 2.68] }; });
  lampadary(B, cx, 6.26, cz, 3.89);
  B.quad('paveGal', V(cx - H, .014, cz - H), V(cx + H, .014, cz - H), V(cx + H, .014, cz + H), V(cx - H, .014, cz + H), [0, 1, 0]);
  // навершие с кольцом, лучами и гербом стоит отдельно: seni.js
  // цоколь: сплошной гранит до земли, сверху плита с выносом; ступени к плацу
  const q = 'greyGranite', w = 2.47, zk = 10.4, zf = cz + w;
  B.box(q, cx - w, cx + w, -3.2, -.13, zk, zf, { skip: 'tb' }); B.box(q, cx - w - .06, cx + w + .06, -.13, .004, zk, zf + .06, { seg: 1.3 });
  for (let i = 0; i < 3; i++) { const y = L.plaza + (i + 1) * .19625; B.box(q, cx - 2.2, cx + 2.2, i ? y - .19625 : y - .5, y, zf, zf + .06 + (3 - i) * .32, { skip: 'kb', seg: 2 }); }
}

/* ------------------------------------------------ форум, передний край */
function forum(B) {
  const g = 'greyGranite';
  const W = 10.95, zb = -10.8, zf = 14.7;
  const px = 9.9, pz0 = -9.65, pz1 = 13.45;
  B.quad('paving', V(-px, 0, pz0), V(px, 0, pz0), V(px, 0, pz1), V(-px, 0, pz1), [0, 1, 0], { seg: .7 });
  const R = (x0, x1, z0, z1) => B.quad('greenGranite', V(x0, 0, z0), V(x1, 0, z0), V(x1, 0, z1), V(x0, 0, z1), [0, 1, 0], { seg: .7 });
  R(-W, -px, zb, zf); R(px, W, zb, zf); R(-px, px, zb, pz0); R(-px, -2.3, pz1, zf); R(2.3, px, pz1, zf);
  R(-2.3, 2.3, pz1, 13.76);
  for (const s of [-1, 1]) { const a = Math.min(s * 2.3, s * 10.62), b = Math.max(s * 2.3, s * 10.62); B.box(g, a, b, L.plaza, -.13, 13.4, zf, { skip: 'tb' }); B.box(g, a, b, -.13, .0, 13.4, zf + .06, { skip: 't', seg: 2 }); B.quad(g, V(a, 0, zf), V(b, 0, zf), V(b, 0, zf + .06), V(a, 0, zf + .06), [0, 1, 0]); B.quad(g, V(s * 2.3, L.plaza, zf), V(s * 2.3, L.plaza, zf + .065), V(s * 2.3, L.plaza + .19625, zf + .065), V(s * 2.3, L.plaza + .19625, zf), [s, 0, 0]); }
  for (let i = 0; i < 4; i++) { const y = -i * .19625, z = 13.76 + i * .335; B.quad(g, V(-2.3, y - .19625, z), V(2.3, y - .19625, z), V(2.3, y, z), V(-2.3, y, z), [0, 0, 1]); if (i < 3) B.quad(g, V(-2.3, y - .19625, z), V(2.3, y - .19625, z), V(2.3, y - .19625, z + .335), V(-2.3, y - .19625, z + .335), [0, 1, 0]); }
}

/* -------------------------- выступ с фасадом «на подобие стен Кремля» */
function terrace(B) {
  const K = 'brick', S = 'sandstone', up = { x: 15.3, z: 15.1 }, lo = { x: 14.8, z: 14.6 };
  const sides = [
    { F: (u, y, t) => [u, y, -(lo.z + t)], h: lo.x, n: 28, back: 1 },
    { F: (u, y, t) => [-(lo.x + t), y, -u], h0: -10.4, h1: lo.z, n: 24 },
    { F: (u, y, t) => [lo.x + t, y, -u], h0: -10.4, h1: lo.z, n: 24 }
  ];
  for (const Q of sides) {
    const F = Q.F, a = Q.h ? -Q.h : Q.h0, b = Q.h || Q.h1, P = .5;
    const band = (m, y0, y1, t) => { const ua = a - (Q.h ? t : 0), ub = b + t; B.wallQuad(m, F, ua, ub, y0, y1, t, 1, { seg: 1.6 }); if (t > 0) { B.quad(m, F(ua, y1, 0), F(ub, y1, 0), F(ub, y1, t), F(ua, y1, t), [0, 1, 0], { seg: 4 }); B.quad(m, F(ua, y0, 0), F(ub, y0, 0), F(ub, y0, t), F(ua, y0, t), [0, -1, 0], { seg: 4 }); } };
    const roll = (y0, y1, t0, t1) => { const O = F(0, 0, 0), h = (y1 - y0) / 2, e = (s, y, t) => { const ua = a - (Q.h ? t : 0); return F(ua + (b + t - ua) * s, y, t); }, n = Math.ceil((b - a) / 1.6); B.patch(S, n, 8, (s, k) => { const q = Math.PI * k, c = -Math.cos(q), z = Math.sin(q); return { p: e(s, y0 + h + h * c, t0 + (t1 - t0) * z), n: norm(sub(F(0, c / h, z / (t1 - t0)), O)) }; }); for (const [y, g] of [[y0, -1], [y1, 1]]) B.patch(S, n, 1, (s, k) => ({ p: e(s, y, t0 * k), n: [0, g, 0] })); };      // пояса на снимке круглые, валиком
    if (Q.back) lowWall(B, F, a, b); else loopholes(B, F, [6.05, 8.1, 10.15, 12.2], a, b, -15.9, -1.03);
    // верх: белокаменный пояс галереи, кирпич, тяга, навесные бойницы
    band(S, -.56, .02, P); band(S, -1.03, -.8, P + .05);
    { const t = P - .02; B.wallQuad(K, F, a - (Q.h ? t : 0), b + t, -.8, -.56, t, 1); }
    const cg = .33, ca = Q.h ? -b + cg : a, cb = b - cg, w = (cb - ca) / Q.n, g = .14;   // cg: глухая часть у угла
    for (let i = 0; i < Q.n; i++) {
      const uc = ca + (i + .5) * w; B.archWall(K, F, uc, w, w / 2 - g, -1.8, -1.03, 0, P - .02, { n: 8, noBack: 1 });
      B.archBand(S, F, uc, -1.8, w / 2 - g, w / 2 - .03, P - .02, .04, { n: 8 });
    }
    const TIER = [[-2.75, -1.8, P - .02], [-3.02, -2.75, .34], [-3.28, -3.02, .18]];
    for (let i = 1; i < Q.n; i++) { const u = ca + i * w; for (const [y0, y1, t] of TIER) { B.wallQuad(K, F, u - g, u + g, y0, y1, t, 1, { seg: 9 }); for (const e of [-1, 1]) B.quad(K, F(u + e * g, y0, 0), F(u + e * g, y1, 0), F(u + e * g, y1, t), F(u + e * g, y0, t), sub(F(e, 0, 0), F(0, 0, 0)), { seg: 9 }); B.quad(K, F(u - g, y0, 0), F(u + g, y0, 0), F(u + g, y0, t), F(u - g, y0, t), [0, -1, 0], { seg: 9 }); } }
    // углы: сплошной кронштейн, который заворачивает на соседнюю стену
    for (const e of Q.h ? [-1, 1] : [1]) for (const [y0, y1, t] of [[-1.8, -1.03, P - .02], ...TIER]) {
      const u0 = e * (b - cg - (y1 < -1.5 ? g : 0)), u1 = e * (b + t), um = e * b, lo1 = Math.min(u0, u1), hi1 = Math.max(u0, u1); B.wallQuad(K, F, lo1, hi1, y0, y1, t, 1, { seg: 9 });
      B.quad(K, F(u0, y0, 0), F(u0, y1, 0), F(u0, y1, t), F(u0, y0, t), sub(F(-e, 0, 0), F(0, 0, 0)), { seg: 9 });
      B.quad(K, F(u0, y0, 0), F(Q.h ? u1 : um, y0, 0), F(Q.h ? u1 : um, y0, t), F(u0, y0, t), [0, -1, 0], { seg: 9 });
    }
    band(S, -3.5, -3.35, .07); roll(-4.59, -4.40, .05, .18); band(S, -4.71, -4.625, .07); roll(-10.25, -10, .06, .15);
    if (Q.back) {
      arms(B, F);
      lowPortal(B, F);
    } else {
      // дверь на средней площадке боковой лестницы
      const uc = 3.2, ys = L.land1 + 1.5, r = .52, fr = [];
      B.archBand(S, F, uc, ys, r, r + .28, 0, .1, { n: 14 });
      for (const e of [-1, 1]) { B.wallQuad(S, F, Math.min(uc + e * r, uc + e * (r + .28)), Math.max(uc + e * r, uc + e * (r + .28)), L.land1, ys, .1, 1); B.quad(S, F(uc + e * (r + .28), L.land1, 0), F(uc + e * (r + .28), ys, 0), F(uc + e * (r + .28), ys, .1), F(uc + e * (r + .28), L.land1, .1), sub(F(e, 0, 0), F(0, 0, 0))); B.quad(S, F(uc + e * r, L.land1, 0), F(uc + e * r, ys, 0), F(uc + e * r, ys, .1), F(uc + e * r, L.land1, .1), sub(F(-e, 0, 0), F(0, 0, 0))); }
      fr.push([uc - r, L.land1], [uc + r, L.land1]); for (let i = 0; i <= 12; i++) { const q = Math.PI * i / 12; fr.push([uc + r * Math.cos(q), ys + r * Math.sin(q)]); } B.plate('door', F, fr, .01, .03, { uv: 1, flat: 1 });
    }
  }
  for (const e of [-1, 1]) {
    cornerArms(B, e, lo);
  }
  stairs(B);
}

/* -------- речная стена внизу, по снимку «Заправка в Кремле» 1920 года: кирпич разделён горизонтальными швами, под ним белокаменный цоколь */
const SEAMS = [-13.143, -12.312, -11.504, -10.636], KP = 1.223, PW = 1.325;       // KP: масштаб снимка по кирпичу, 26,7 см с тонким швом
function lowWall(B, F, a, b) {
  const K = 'brick', S = 'sandstone', g = .026, d = .085, base = -13.694, w = PW * KP, o = { seg: 1.5 }, up = (p, q, y0, y1, t = 0) => B.wallQuad(K, F, p, q, y0, y1, t, 1, o), cut = f => { f(a, -w - .2); f(-w - .2, -w); f(w, w + .2); f(w + .2, b); };
  loopholes(B, F, [0, 1, 2, 3, 4].flatMap(i => [-3.71 - i * 2.055, 3.71 + i * 2.055]), a, b, SEAMS[3] + g, -1.03); up(a, b, SEAMS[2] + g, SEAMS[3] - g); for (const [y0, y1] of [[base, SEAMS[0] - g], [SEAMS[0] + g, SEAMS[1] - g], [SEAMS[1] + g, SEAMS[2] - g]]) cut((p, q) => up(p, q, y0, y1));
  SEAMS.forEach((y, i) => { const f = (p, q) => { up(p, q, y - g, y + g, -d); for (const h of [-1, 1]) B.quad(K, F(p, y + h * g, -d), F(q, y + h * g, -d), F(q, y + h * g, 0), F(p, y + h * g, 0), [0, -h, 0], o); }; if (i < 2) cut(f); else f(a, b); });
  for (const [p, q] of [[a - .07, -w + .02], [w - .02, b + .07]]) { B.wallQuad(S, F, p, q, -13.99, -13.90, .055, 1, o); slab(B, S, F, p, q, -15.95, -13.955, .07); slab(B, S, F, p, q, -13.93, -13.76, .07); slab(B, S, F, p - (p < 0 ? .03 : 0), q + (p > 0 ? .03 : 0), -13.76, base, .10); }
}
/* -------- нижний вход из сада, по тому же снимку: рама буквой П, круги в углах, арка с профилем и двустворчатая дверь с розетками */
function lowPortal(B, F) {
  const S = 'sandstone', Y = L.land3, G = (u, y, t) => F(u * KP, Y + y * KP, t * KP), O = F(0, 0, 0), dir = (u, y, t) => sub(F(u, y, t), O), H = 2.92, ys = 1.65, r = .565, R0 = .825, f = .055, D = -.34;
  const P = [[0, 0], [0, .12], [.125, .12], [.125, .095], [.14, .095], [.155, .108], [.195, .108], [.205, .098], [.205, .078], [.22, .078], [.235, .09], [.27, .09], [.28, .08], [.28, f]];
  for (let i = 0; i + 1 < P.length; i++) { const [s0, t0] = P[i], [s1, t1] = P[i + 1], ds = s1 - s0, dt = t1 - t0; for (const e of [-1, 1]) B.quad(S, G(e * (PW - s0), 0, t0), G(e * (PW - s1), 0, t1), G(e * (PW - s1), H - s1, t1), G(e * (PW - s0), H - s0, t0), dir(e * dt, 0, ds), { seg: 1 }); B.quad(S, G(s0 - PW, H - s0, t0), G(PW - s0, H - s0, t0), G(PW - s1, H - s1, t1), G(s1 - PW, H - s1, t1), dir(0, dt, ds), { seg: 1 }); }
  const q = PW - .28; B.archWall(S, G, 0, q * 2, R0, ys, H - .28, 0, f, { n: 24, noBack: 1, noSoffit: 1 }); for (const e of [-1, 1]) B.wallQuad(S, G, Math.min(e * R0, e * q), Math.max(e * R0, e * q), 0, ys, f, 1);
  const turn = (cx, cy, A, a0, a1, n, legs) => { for (let i = 0; i + 1 < A.length; i++) { const [r0, t0] = A[i], [r1, t1] = A[i + 1], l = Math.hypot(r1 - r0, t1 - t0), nr = (t1 - t0) / l, nt = (r0 - r1) / l; B.patch(S, n, 1, (p, k) => { const g = a0 + (a1 - a0) * p, c = Math.cos(g), z = Math.sin(g), w = r0 + (r1 - r0) * k; return { p: G(cx + c * w, cy + z * w, t0 + (t1 - t0) * k), n: norm(dir(nr * c, nr * z, nt)) }; }); if (legs) for (const e of [-1, 1]) B.quad(S, G(e * r0, 0, t0), G(e * r1, 0, t1), G(e * r1, cy, t1), G(e * r0, cy, t0), dir(e * nr, 0, nt), { seg: 1 }); } };
  turn(0, ys, [[R0, f], [R0, .085], [.805, .098], [.785, .098], [.77, .085], [.77, .07], [.755, .07], [.745, .08], [.735, .075], [.735, .062], [r, .062], [r, D]], 0, Math.PI, 24, 1);
  for (const e of [-1, 1]) turn(e * .79, 2.39, [[.14, f], [.14, .078], [.125, .09], [.108, .078], [.10, .062], [.0001, .07]], 0, Math.PI * 2, 24, 0);
  // швы между клинчатыми камнями арки и на высоте пяты
  for (let k = 1; k < 7; k++) { const g = Math.PI * k / 7, c = Math.cos(g), z = Math.sin(g), v = .003, W = (w, m) => G(c * w - z * m, ys + z * w + c * m, .0635); B.quad('seam', W(r, -v), W(.735, -v), W(.735, v), W(r, v), dir(0, 0, 1), { seg: 9 }); }
  for (const e of [-1, 1]) for (const [u0, u1, t] of [[r, .735, .0635], [R0, q, f + .0015], [PW - .125, PW, .1215]]) B.quad('seam', G(e * u0, ys - .003, t), G(e * u1, ys - .003, t), G(e * u1, ys + .003, t), G(e * u0, ys + .003, t), dir(0, 0, 1), { seg: 9 });
  const dr = [[-r, .035], [r, .035]]; for (let i = 0; i <= 20; i++) { const g = Math.PI * i / 20; dr.push([r * Math.cos(g), ys + r * Math.sin(g)]); } B.plate('door2', G, dr, D + .01, D + .05, { uv: 1, flat: 1 }); B.wallQuad('brick', G, -.75, .75, -.2, 2.5, D, 1, { seg: 9 });
  B.quad('greyGranite', G(-r, .035, D), G(r, .035, D), G(r, .035, .03), G(-r, .035, .03), [0, 1, 0]); B.quad('greyGranite', G(-r, 0, .03), G(r, 0, .03), G(r, .035, .03), G(-r, .035, .03), dir(0, 0, 1));
}
/* лицо парапета с рядом квадратных ширинок в два уступа. A(u, y, t): t наружу, U: края и середины ширинок */
function coffers(B, A, u0, u1, y0, y1, C, yc) {
  const K = 'brick', q = .205, U = [u0, ...C.flatMap(c => [c - q, c + q]), u1], Y = [y0, yc - q, yc + q, y1], n = dirOf(A), g = B.part(K), b = g.p.length / 3, w = U.length;
  for (const y of Y) for (const u of U) { const p = A(u, y, 0); g.p.push(...p); g.n.push(...n); g.u.push(p[0], p[1]); }
  for (let j = 0; j < 3; j++) for (let i = 0; i + 1 < w; i++) { if (j === 1 && i % 2) continue; const k = b + j * w + i, t = [[k, k + 1, k + w + 1], [k, k + w + 1, k + w]]; for (const v of t) { const [P0, P1, P2] = v.map(m => g.p.slice(m * 3, m * 3 + 3)); dot(cross(sub(P1, P0), sub(P2, P0)), n) >= 0 ? g.i.push(...v) : g.i.push(v[0], v[2], v[1]); } }
  for (const c of C) for (const [a, d0, d1, e] of [[q, 0, -.055, .125], [.125, -.055, -.115, 0]]) {
    for (const h of [-1, 1]) { B.quad(K, A(c + h * a, yc - a, d0), A(c + h * a, yc - a, d1), A(c + h * a, yc + a, d1), A(c + h * a, yc + a, d0), sub(A(-h, 0, 0), A(0, 0, 0)), { seg: 9 }); B.quad(K, A(c - a, yc + h * a, d0), A(c + a, yc + h * a, d0), A(c + a, yc + h * a, d1), A(c - a, yc + h * a, d1), [0, -h, 0], { seg: 9 }); }
    if (!e) B.quad(K, A(c - a, yc - a, d1), A(c + a, yc - a, d1), A(c + a, yc + a, d1), A(c - a, yc + a, d1), n, { seg: 9 }); else for (const [p, r, s, t] of [[-a, a, -a, -e], [-a, a, e, a], [-a, -e, -e, e], [e, a, -e, e]]) B.quad(K, A(c + p, yc + s, d1), A(c + r, yc + s, d1), A(c + r, yc + t, d1), A(c + p, yc + t, d1), n, { seg: 9 });
  }
}
const dirOf = A => norm(sub(A(0, 0, 1), A(0, 0, 0)));

function slab(B, m, F, u0, u1, y0, y1, t) {   // плита на стене: перёд, верх, низ и торцы
  B.wallQuad(m, F, u0, u1, y0, y1, t, 1, { seg: 2 }); for (const [y, h] of [[y1, 1], [y0, -1]]) B.quad(m, F(u0, y, 0), F(u1, y, 0), F(u1, y, t), F(u0, y, t), [0, h, 0], { seg: 2 });
  for (const [u, e] of [[u0, -1], [u1, 1]]) B.quad(m, F(u, y0, 0), F(u, y1, 0), F(u, y1, t), F(u, y0, t), sub(F(e, 0, 0), F(0, 0, 0)), { seg: 2 });
}

/* бойницы: глубокие окошки уступами, над каждым маленькое гнездо, внизу скошенный белый камень. Места, размер и форма по снимку 1898 года, приведённому к метрам. Стена от yb до yt собирается вокруг них */
function loopholes(B, F, us, a, b, yb, yt) {
  const K = 'brick', S = 'sandstone', o = { seg: 1.5 }, D = -.42, O = F(0, 0, 0), dir = (u, y, t) => sub(F(u, y, t), O), Z = us.slice().sort((p, q) => p - q);
  for (const [y0, y1, h] of [[yb, -7.36, 0], [-7.36, -6.50, .17], [-6.50, -6.32, .11], [-6.32, -6.27, 0], [-6.27, -6.16, .055], [-6.16, yt, 0]]) { let x = a; if (h) for (const u of Z) { B.wallQuad(K, F, x, u - h, y0, y1, 0, 1, o); x = u + h; } B.wallQuad(K, F, x, b, y0, y1, 0, 1, o); }
  for (const u of Z) {
    const side = (h, y0, y1) => { for (const e of [-1, 1]) B.quad(K, F(u + e * h, y0, 0), F(u + e * h, y1, 0), F(u + e * h, y1, D), F(u + e * h, y0, D), dir(-e, 0, 0), { seg: 9 }); }, flat = (m, u0, u1, y, s) => B.quad(m, F(u0, y, 0), F(u1, y, 0), F(u1, y, D), F(u0, y, D), [0, s, 0], { seg: 9 });
    side(.17, -7.36, -6.50); side(.11, -6.50, -6.32); side(.055, -6.27, -6.16); flat(K, u - .17, u - .11, -6.50, -1); flat(K, u + .11, u + .17, -6.50, -1); flat(K, u - .11, u + .11, -6.32, -1); flat(K, u - .055, u + .055, -6.16, -1); flat(K, u - .055, u + .055, -6.27, 1);
    B.wallQuad('dark', F, u - .17, u + .17, -7.36, -6.16, D, 1, { seg: 9 });
    B.quad(S, F(u - .17, -7.352, .012), F(u + .17, -7.352, .012), F(u + .17, -7.06, D), F(u - .17, -7.06, D), dir(0, 1, .7), { seg: 9 }); slab(B, S, F, u - .19, u + .19, -7.40, -7.352, .012);
  }
}

/* щиты с лентами: контур щита, кольцо и ход лент сняты со снимка «Общий вид памятника со стороны Москвы-реки», 1898, приведённого к метрам по поясам и углам стены.
   Лента: полоса по точкам [u, y, полуширина, вынос лица], по краям рубчик, боковины до стены */
const HEM = [[-1, -.018], [-.88, 0], [-.72, -.009], [.72, -.009], [.88, 0], [1, -.018]], ROLL = [[-1, -.034], [-.72, -.010], [0, 0], [.72, -.010], [1, -.034]];
function strand(B, F, P, o = {}) {
  const S = 'sandstone', C = [], n = o.n || 4, W = o.loop, L = P.length, O = F(0, 0, 0), dir = (u, y, t) => norm(sub(F(u, y, t), O)), G = i => W ? P[(i + L) % L] : P[Math.max(0, Math.min(L - 1, i))], T = o.prof || HEM;
  for (let i = 0; i < (W ? L : L - 1); i++) { const [a, b, c, d] = [G(i - 1), G(i), G(i + 1), G(i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; C.push([0, 1, 2, 3].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } } C.push(W ? C[0] : P.at(-1));
  const N = C.length - 1, Q = C.map((_, i) => { const a = i ? C[i - 1] : W ? C[N - 1] : C[0], b = i < N ? C[i + 1] : W ? C[1] : C[N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), bend = Q.map((q, i) => { let z = 0; for (const [a, b] of [[i - 1, i + 1], [i - 2, i + 2]]) { const f = W ? (a + N) % N : Math.max(0, a), g = W ? b % N : Math.min(N, b), l = Math.hypot(C[g][0] - C[f][0], C[g][1] - C[f][1]) || 1; z += Math.asin(Math.max(-1, Math.min(1, Q[f][0] * Q[g][1] - Q[f][1] * Q[g][0]))) / l * C[i][2] / 2; } return W ? 0 : .026 * Math.max(-1, Math.min(1, z * 1.6)); }), at = (i, a, h) => F(C[i][0] + Q[i][0] * a * C[i][2] - (o.mitre && !i ? h : 0), C[i][1] + Q[i][1] * a * C[i][2], h);      // на завитках внутренний край уходит к стене
  for (let j = 0; j + 1 < T.length; j++) { const [a0, h0] = T[j], [a1, h1] = T[j + 1]; B.patch(S, N, 1, (s, k) => { const i = Math.round(s * N), z = (h1 - h0) / ((a1 - a0) * C[i][2]); const a = a0 + (a1 - a0) * k, v = z - bend[i] / C[i][2]; return { p: at(i, a, C[i][3] + h0 + (h1 - h0) * k - bend[i] * a), n: dir(-Q[i][0] * v, -Q[i][1] * v, 1) }; }); }
  for (const e of [-1, 1]) B.patch(S, N, 1, (s, k) => { const i = Math.round(s * N); return { p: at(i, e, (C[i][3] + T[0][1] - bend[i] * e) * k), n: dir(Q[i][0] * e, Q[i][1] * e, 0) }; });
  if (!W) for (const [i, g] of o.mitre ? [[N, 1]] : [[0, -1], [N, 1]]) B.quad(S, at(i, -1, 0), at(i, 1, 0), at(i, 1, C[i][3] - .008 - bend[i]), at(i, -1, C[i][3] - .008 + bend[i]), dir(g * Q[i][1], -g * Q[i][0], 0), { seg: 9 });
}
/* сам щит, «конский налобник»: [y, полуширина] сверху вниз, снизу две лапки с выкружкой. e: вынос края, c: выпуклость, wall(u): где стена, neck: докуда поднята шейка, nar: доля ширины, у угловых щитов она меньше */
export const SHW = [[-5.56, .113], [-5.62, .117], [-5.70, .121], [-5.79, .120], [-5.86, .128], [-5.91, .150], [-5.955, .180], [-6.012, .230], [-6.108, .310], [-6.204, .405], [-6.281, .466], [-6.396, .501], [-6.512, .516], [-6.60, .518], [-6.685, .514], [-6.723, .491], [-6.781, .433], [-6.877, .368], [-6.973, .318], [-7.069, .273], [-7.166, .243], [-7.262, .227], [-7.358, .222]];
export const SHB = [[0, -7.523], [.07, -7.53], [.145, -7.555], [.212, -7.589], [.235, -7.531]];
export const NAR = .77;
function shieldBody(B, F, { m = 'armShield', e, c, wall, neck = 0, flip = 1, nar = 1 }) {
  const S = 'sandstone', R = (neck ? [[neck, .113]] : []).concat(SHW), M = R.length, X = [-1, -.97, -.902, -.80, -.617, -.298, 0, .298, .617, .80, .902, .97, 1], O = F(0, 0, 0), dir = (u, y, t) => norm(sub(F(u, y, t), O)), low = x => { const a = Math.abs(x); let i = 0; while (i < 3 && a > SHB[i + 1][0]) i++; const [p, q] = [SHB[i], SHB[i + 1]]; return p[1] + (q[1] - p[1]) * Math.min(1, (a - p[0]) / (q[0] - p[0])); };
  const G = [[-5.56, neck ? .62 : .25], [-5.9, neck ? .72 : .45], [-6.2, .92], [-6.5, 1], [-6.9, .95], [-7.3, .72], [-7.6, .55]], sw = y => { if (y >= G[0][0]) return G[0][1]; for (let i = 0; i + 1 < G.length; i++) if (y >= G[i + 1][0]) return G[i][1] + (G[i + 1][1] - G[i][1]) * (G[i][0] - y) / (G[i][0] - G[i + 1][0]); return G.at(-1)[1]; };
  const at = (x, j) => { let u, y; if (j < M) { y = R[j][0]; u = x * R[j][1] * nar; } else { const f = (j - M + 1) / 3; u = x * (.222 + .013 * f) * nar; y = -7.358 + (low(x * .235) + 7.358) * f; } const a = Math.abs(x); return [u, y, e + c * sw(y) * (1 - a ** 2.4) - (a > .902 ? .014 * ((a - .902) / .098) ** 2 : 0)]; }, J = M + 2;
  B.patch(m, X.length - 1, J, (s, t) => { const x = X[Math.round(s * (X.length - 1))], j = Math.round(t * J), p = at(x, j), a = sub(at(Math.min(1, x + .03), j), at(Math.max(-1, x - .03), j)), b = sub(at(x, Math.max(0, j - 1)), at(x, Math.min(J, j + 1))), n = cross(a, b); return { p: F(...p), n: dir(...(n[2] < 0 ? n.map(q => -q) : n)), uv: [.5 + flip * p[0] / nar / 1.10, (p[1] + 7.62) / 2.10] }; });
  const rim = (P, hint) => { for (let i = 0; i + 1 < P.length; i++) { const [p, q] = [P[i], P[i + 1]]; B.quad(S, F(p[0], p[1], wall(p[0])), F(q[0], q[1], wall(q[0])), F(...q), F(...p), dir(...hint(p, q)), { seg: 9 }); } };
  for (const g of [-1, 1]) rim(Array.from({ length: J + 1 }, (_, j) => at(g, j)), (p, q) => [g * Math.abs(q[1] - p[1]), (q[0] - p[0]) * g, 0]);
  rim(X.map(x => at(x, J)), () => [0, -1, 0]); rim(X.map(x => at(x, 0)), () => [0, 1, 0]);
}
const mir = (F, g) => (u, y, t) => F(u * g, y, t);
function arms(B, F) {                               // большой щит посреди стены: кольцо с шишечкой, под ним щит, по сторонам ленты с петлями
  shieldBody(B, F, { e: .095, c: .085, wall: () => -.01 });
  for (const g of [-1, 1]) {
    const W = mir(F, g), wide = P => P.map(([u, y, w, h]) => [u, y, w * 1.07, h]);
    strand(B, W, wide([[.80, -5.65, .06, .055], [.845, -5.56, .070, .072], [.862, -5.47, .076, .088], [.835, -5.395, .078, .100], [.755, -5.35, .080, .106], [.65, -5.33, .082, .110], [.545, -5.335, .084, .110], [.465, -5.385, .084, .106], [.435, -5.46, .082, .100], [.465, -5.535, .076, .092], [.54, -5.585, .068, .080], [.63, -5.63, .060, .064], [.695, -5.70, .055, .058], [.735, -5.79, .053, .066], [.755, -5.88, .054, .078], [.795, -5.95, .056, .086], [.865, -5.983, .058, .088], [.935, -5.955, .062, .084], [.975, -5.87, .068, .074], [.985, -5.77, .070, .064], [.985, -5.68, .066, .055]]));
    strand(B, W, wide([[.12, -5.60, .058, .070], [.20, -5.665, .066, .082], [.29, -5.735, .072, .094], [.38, -5.79, .074, .100], [.45, -5.812, .074, .102], [.54, -5.80, .070, .104], [.64, -5.757, .066, .110], [.75, -5.71, .064, .112], [.86, -5.665, .064, .110], [.97, -5.62, .066, .106], [1.06, -5.585, .070, .104], [1.15, -5.578, .076, .106], [1.235, -5.625, .080, .108], [1.268, -5.715, .081, .106], [1.262, -5.81, .080, .100], [1.215, -5.90, .076, .092], [1.14, -5.975, .070, .080], [1.06, -6.04, .066, .066], [.995, -6.08, .06, .055]]));
    strand(B, W, wide([[.965, -6.075, .046, .075], [1.07, -6.095, .058, .086], [1.155, -6.135, .066, .094], [1.25, -6.19, .076, .102], [1.335, -6.245, .083, .108], [1.405, -6.29, .087, .104]]));
  }
  const h = [[.08, -5.585, .055], [.135, -5.535, .050], [.15, -5.465, .047], [.125, -5.395, .055], [.07, -5.345, .068]]; strand(B, F, [[0, -5.595, .06, .135], ...h.map(p => [...p, .135]), [0, -5.325, .076, .135], ...h.slice().reverse().map(p => [-p[0], p[1], p[2], .135])], { loop: 1, prof: ROLL }); { const p = F(0, -5.245, .075); B.ball('sandstone', ...p, .046, 10, 1.15); }
}
function cornerArms(B, e, lo) {                     // щиты на углах стены стоят наискось, ленты расходятся по обеим стенам
  const k = .71, q = Math.SQRT1_2, y0 = -6.87; shieldBody(B, (u, y, t) => [e * (lo.x + (t + u) * k * q), y0 + (y + 7.589) * k, -(lo.z + (t - u) * k * q)], { m: 'armCorner', e: -.055, c: .155, wall: u => -Math.abs(u) - .04, neck: -5.40, flip: e, nar: NAR });
  for (const F of [(u, y, t) => [e * (lo.x - u), y, -(lo.z + t)], (u, y, t) => [e * (lo.x + t), y, -(lo.z - u)]]) {
    strand(B, F, [[.76, -5.33, .042, .060], [.86, -5.345, .050, .072], [.93, -5.325, .052, .084], [1.0, -5.285, .055, .092], [1.065, -5.25, .058, .090]]); strand(B, F, [[.77, -5.355, .042, .052], [.87, -5.40, .052, .066], [.94, -5.425, .057, .080], [1.025, -5.45, .062, .086]]);
    strand(B, F, [[0, -5.285, .085, .090], [.08, -5.285, .085, .090], [.20, -5.30, .086, .092], [.31, -5.335, .084, .094], [.405, -5.375, .074, .090], [.475, -5.365, .060, .086], [.497, -5.29, .053, .088], [.497, -5.22, .055, .094], [.53, -5.155, .060, .100], [.595, -5.13, .062, .102], [.655, -5.165, .056, .098], [.662, -5.24, .050, .088], [.625, -5.315, .048, .078], [.607, -5.39, .048, .074], [.63, -5.455, .050, .078], [.69, -5.495, .052, .084], [.755, -5.485, .050, .084], [.79, -5.43, .047, .078], [.79, -5.36, .045, .074], [.765, -5.295, .045, .076], [.757, -5.23, .046, .082], [.778, -5.165, .052, .090], [.84, -5.13, .056, .094], [.905, -5.137, .054, .090], [.95, -5.175, .046, .078]], { mitre: 1 });
  }
}

function stairs(B) {
  const g = 'greyGranite', S = 'sandstone', K = 'brick', r = L.sillStair, xi = 14.8, xo = 18.14, xp = 18.9;
  for (const e of [-1, 1]) {
    const X = (a, b) => [Math.min(e * a, e * b), Math.max(e * a, e * b)], [x0, x1] = X(xi, xo);
    const flight = (z0, y0, n, tr) => { for (let i = 0; i < n; i++) { const z = z0 - i * tr, y = y0 - i * r; B.quad(g, V(x0, y - r, z), V(x1, y - r, z), V(x1, y, z), V(x0, y, z), [0, 0, -1], { seg: 2 }); B.quad(g, V(x0, y - r, z), V(x1, y - r, z), V(x1, y - r, z - tr), V(x0, y - r, z - tr), [0, 1, 0], { seg: 2 }); } };
    B.quad(g, V(x0, L.plaza + .006, 10.9), V(x1, L.plaza + .006, 10.9), V(x1, L.plaza + .006, 10.4), V(x0, L.plaza + .006, 10.4), [0, 1, 0]);
    flight(10.4, L.plaza, 45, 12.22 / 45);
    B.quad(g, V(x0, L.land1, -1.82), V(x1, L.land1, -1.82), V(x1, L.land1, -4.59), V(x0, L.land1, -4.59), [0, 1, 0]);
    flight(-4.59, L.land1, 39, 10.38 / 39);
    // нижняя площадка вдоль фасада, ступени к середине
    const [a, b] = X(10.86, xo); B.quad(g, V(a, L.land2, -14.6), V(b, L.land2, -14.6), V(b, L.land2, -17.55), V(a, L.land2, -17.55), [0, 1, 0]);
    for (let i = 0; i < 9; i++) { const x = 10.86 - i * 2.5 / 9, y = L.land2 - i * r; B.quad(g, V(e * x, y - r, -14.6), V(e * x, y - r, -17.55), V(e * x, y, -17.55), V(e * x, y, -14.6), [-e, 0, 0], { seg: 2 }); B.quad(g, V(e * x, y - r, -14.6), V(e * x, y - r, -17.55), V(e * (x - 2.5 / 9), y - r, -17.55), V(e * (x - 2.5 / 9), y - r, -14.6), [0, 1, 0], { seg: 2 }); }
    // парапет: тёмный кирпич, белокаменные покрытие и цоколь; у плаца заканчивается тумбой
    const prof = [[11.4, L.plaza], [10.4, L.plaza], [-1.82, L.land1], [-4.59, L.land1], [-14.97, L.land2], [-18.3, L.land2]];
    for (let i = 0; i + 1 < prof.length; i++) {
      const [z0, y0] = prof[i], [z1, y1] = prof[i + 1], zs = i + 2 === prof.length ? -18.36 : z1, A = (x, dy, z, y) => V(e * x, y + dy, z);
      const side = (m, x, d0, d1, s, ze = zs) => B.quad(m, A(x, d0, z0, y0), A(x, d0, ze, y1), A(x, d1, ze, y1), A(x, d1, z0, y0), [s * e, 0, 0], { seg: 2 });
      const flat = (xa, xb, d, h) => B.quad(S, A(xa, d, z0, y0), A(xb, d, z0, y0), A(xb, d, zs, y1), A(xa, d, zs, y1), [0, h, 0], { seg: 2 });
      side(K, xo, -.2, .84, -1, z1); side(K, xp, -.05, .84, 1, z1); side(S, xp + .06, -.75, -.05, 1); side(S, xp + .06, -6, -.75, 1);
      side(S, xo - .06, .84, 1.0, -1); side(S, xp + .06, .84, 1.0, 1); flat(xo - .06, xp + .06, 1.0, 1); flat(xp, xp + .06, -.05, 1); flat(xo - .06, xo, .84, -1); flat(xp, xp + .06, .84, -1);
    }
    const post = (x, z, y, d) => B.ring(S, e * x, z, 0, 0, [[.52, y - d], [.52, y + .02], [.46, y + .08], [.46, y + 1.1], [.52, y + 1.16], [.52, y + 1.32], [0, y + 1.56]]);
    post(18.52, 11.66, L.plaza, 1.6);
    // парапет вдоль сада: горизонтально, вниз и к средней лестнице, на лице ряд ширинок
    const pb = [[18.96, L.land2], [10.86, L.land2], [8.36, L.land3], [4.05, L.land3]], pt = 1.0, pk = .84, gr = -16.15;
    for (let i = 0; i + 1 < pb.length; i++) {
      const [x0, y0] = pb[i], [x1, y1] = pb[i + 1], xk = i ? x0 : 18.9, A = (x, y, z) => V(e * x, y, z), side = (m, z, d0, d1, s, xa = x0) => B.quad(m, A(xa, y0 + d0, z), A(x1, y1 + d0, z), A(x1, y1 + d1, z), A(xa, y0 + d1, z), [0, 0, s], { seg: 2 });
      const flat = (za, zb, d, h) => B.quad(S, A(x0, y0 + d, za), A(x1, y1 + d, za), A(x1, y1 + d, zb), A(x0, y0 + d, zb), [0, h, 0], { seg: 2 });
      side(K, -17.55, -.2, pk, 1, xk); side(S, -17.49, pk, pt, 1); side(S, -18.36, pk, pt, -1);
      { const x9 = i === 2 ? 4.8 : x1, k = Math.floor((xk - x9 - .14) / .58), c0 = (xk + x9) / 2, m = (y1 - y0) / (x1 - x0); coffers(B, (u, y, t) => V(e * u, y0 + m * (u - x0) + y, -18.3 - t), x9, xk, -.05, pk, Array.from({ length: k }, (_, j) => c0 + (j - (k - 1) / 2) * .58), .50); }
      flat(-17.49, -18.36, pt, 1); flat(-17.49, -17.55, pk, -1); flat(-18.3, -18.36, pk, -1); flat(-18.3, -18.36, -.05, 1);
      B.quad(S, A(x0, y0 - .05, -18.36), A(x1, y1 - .05, -18.36), A(x1, gr, -18.62), A(x0, gr, -18.62), [0, .1, -1], { seg: 1.5 });
    }
    B.quad(S, V(e * 18.96, gr, -18.62), V(e * 18.96, L.land2 - .05, -18.36), V(e * 18.96, L.land2 - .05, -17), V(e * 18.96, gr, -17), [e, 0, 0]);
    // у средней лестницы парапет поворачивает к саду, спускается вдоль ступеней и кончается низкой тумбой под плитой: снимки 1898 и 1905 годов
    { const y = L.land3, ZZ = [[-17.49, pt], [-18.36, pt], [-19.45, .23], [-20.27, .23]], T = z => { let i = 0; while (i < 2 && z < ZZ[i + 1][0]) i++; const [a, b] = [ZZ[i], ZZ[i + 1]]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); }, W = (x, d, z) => V(e * x, y + d, z), cut2 = (z0, z1) => [z0, ...ZZ.map(q => q[0]).filter(z => z < z0 - .01 && z > z1 + .01), z1], q = (m, x, lo, hi, z0, z1, s2) => { const Z = cut2(z0, z1); for (let i = 0; i + 1 < Z.length; i++) B.quad(m, W(x, lo(Z[i]), Z[i]), W(x, lo(Z[i + 1]), Z[i + 1]), W(x, hi(Z[i + 1]), Z[i + 1]), W(x, hi(Z[i]), Z[i]), [s2 * e, 0, 0], { seg: 1.2 }); }, deck = (x0, x1, d, z0, z1, h) => { const Z = cut2(z0, z1); for (let i = 0; i + 1 < Z.length; i++) B.quad(S, W(x0, T(Z[i]) - d, Z[i]), W(x1, T(Z[i]) - d, Z[i]), W(x1, T(Z[i + 1]) - d, Z[i + 1]), W(x0, T(Z[i + 1]) - d, Z[i + 1]), [0, h, 0], { seg: 1.2 }); };
      const th = .16, bot = () => gr - y, line = z => Math.max(gr - y, -.05 + T(z) - pt);
      q(K, 4.05, bot, z => T(z) - th, -17.55, -20.2, -1); q(K, 4.8, line, z => T(z) - th, -18.3, -20.2, 1); q(S, 4.86, bot, line, -18.3, -20.2, 1); B.quad(K, W(4.05, gr - y, -20.2), W(4.8, gr - y, -20.2), W(4.8, .23 - th, -20.2), W(4.05, .23 - th, -20.2), [0, 0, -1], { seg: 1.2 }); q(S, 4.86, line, z => line(z) + .001, -18.3, -20.2, 1);
      { const Z = cut2(-18.3, -20.2); for (let i = 0; i + 1 < Z.length; i++) B.quad(S, W(4.8, line(Z[i]), Z[i]), W(4.86, line(Z[i]), Z[i]), W(4.86, line(Z[i + 1]), Z[i + 1]), W(4.8, line(Z[i + 1]), Z[i + 1]), [0, 1, 0], { seg: 1.2 }); } B.quad(S, W(4.8, gr - y, -20.2), W(4.86, gr - y, -20.2), W(4.86, line(-20.2), -20.2), W(4.8, line(-20.2), -20.2), [0, 0, -1]);
      deck(3.99, 4.86, 0, -17.49, -20.27, 1); deck(3.99, 4.05, th, -17.49, -20.27, -1); deck(4.8, 4.86, th, -18.36, -20.27, -1); q(S, 3.99, z => T(z) - th, T, -17.49, -20.27, -1); q(S, 4.86, z => T(z) - th, T, -18.36, -20.27, 1); B.quad(S, W(3.99, .23 - th, -20.27), W(4.86, .23 - th, -20.27), W(4.86, .23, -20.27), W(3.99, .23, -20.27), [0, 0, -1]); B.quad(S, W(3.99, .23 - th, -20.2), W(4.86, .23 - th, -20.2), W(4.86, .23 - th, -20.27), W(3.99, .23 - th, -20.27), [0, -1, 0]);
      B.quad(S, W(3.99, pt - th, -17.49), W(4.05, pt - th, -17.49), W(4.05, pt, -17.49), W(3.99, pt, -17.49), [0, 0, 1]); }
  }
  B.quad(g, V(-8.36, L.land3, -14.6), V(8.36, L.land3, -14.6), V(8.36, L.land3, -17.55), V(-8.36, L.land3, -17.55), [0, 1, 0]);
  B.quad(g, V(-4.05, L.land3, -17.55), V(4.05, L.land3, -17.55), V(4.05, L.land3, -18.1), V(-4.05, L.land3, -18.1), [0, 1, 0]);
  for (let i = 0; i < 5; i++) { const z = -18.1 - i * .32, y = L.land3 - i * r; { const lo = i < 4 ? y - r : y - r - .7; B.quad(g, V(-4.05, lo, z), V(4.05, lo, z), V(4.05, y, z), V(-4.05, y, z), [0, 0, -1], { seg: 2 }); } if (i < 4) B.quad(g, V(-4.05, y - r, z), V(4.05, y - r, z), V(4.05, y - r, z - .32), V(-4.05, y - r, z - .32), [0, 1, 0], { seg: 2 }); }
}

export const TALL = [[-19.36, L.plaza, 11.52], [19.36, L.plaza, 11.35], [-27.87, -15.58, -28.77, 1], [27.2, -15.92, -29.1, 1]];      // высокие фонари у памятника, строит их city.js

export function monument() {
  const B = new Builder();
  forum(B); canopy(B); pedestal(B); gallery(B); terrace(B);
  return B;
}
