// Малый Николаевский дворец на углу Ивановской площади, каким он был перед 1917 годом. Разрушен в 1929 году.
// Место и размеры: точки съёмки восьми снимков 1880–1917 годов восстановлены вместе (два из них с Ивана Великого), членения сверены с фасадами, утверждёнными в 1874 году.
// Оси те же, что у Чудова монастыря: u к востоку, v к северу, h от земли. Западный фасад: s от северного угла, уличный: s от первого окна у скругления; t наружу от стены.
import * as T from './three.module.min.js';
import { Builder, L } from './geometry.js';
import { canvas, texture, std } from './textures.js';
import { skins, wood, bias, mold } from './elena.js';
import { NK } from './kremlin.js';
import { kit, PI, TAU, Q, sheet, strip, vault, pil, ribbon, lip, under, teeth, flat, bar } from './kit.js';

const G = L.plaza, AT = [46.5, 188.75], TH = -13.76 * PI / 180, C = Math.cos(TH), S = -Math.sin(TH);
export const P = (u, v, h) => [AT[0] - C * u - S * v, G + h, AT[1] - S * u + C * v];
const dir = (u, v, y = 0) => [-C * u - S * v, y, -S * u + C * v];
const { wl, cyl, turn, rod, slope } = kit(P, dir, G), { wp, sp, DW, NW, DS, NS, CQ, BE, HA, R0, sT, sU } = NK;
const lerp = (a, b, k) => a + (b - a) * k, neg = a => a.map(q => -q), rad = q => q * PI / 180;

/* ------------------------------------------------------- стены и их рамки */
const AW = Array.from({ length: 12 }, (_, i) => 2.14 + 2.673 * i), AS = Array.from({ length: 11 }, (_, i) => 2.535 * i), DEP = 18.6, SE = 27.55, SI = 22.89, UI = 8.652;      // оси окон, глубина крыльев, восточный конец, внутренний угол двора
const FW = wl(wp(0, 0), wp(1, 0)), FS = wl(sp(0, 0), sp(1, 0)), ARC = cyl(CQ[0], CQ[1], R0, rad(BE)), UH = R0 * rad(HA), ring = R => cyl(CQ[0], CQ[1], R, rad(BE));
const WN = wl(wp(0, -DEP), wp(0, 0)), WE = wl(sp(SE, 0), sp(SE, -DEP)), YW = wl(wp(SI, -DEP), wp(0, -DEP)), YS = wl(sp(SE, -DEP), sp(UI, -DEP));
/* рамка вокруг точки x на стене, t вынос плоскости */
const at = (w, x, t = 0) => { const q = w.to ? w.to(x) : { ...w, F: (u, h, z) => w.F(x + u, h, z) }; return t ? { ...q, F: (u, h, z) => q.F(u, h, z + t) } : q; };
const back = (B, m, w, a, b, y0, y1, t) => B.quad(m, w.F(a, y0, t), w.F(b, y0, t), w.F(b, y1, t), w.F(a, y1, t), neg(w.n), Q);
const cube = (B, m, w, a, b, y0, y1, t0, t1, no = '') => { bar(B, m, w, a, b, y0, y1, t1, no, t0); if (!no.includes('k')) back(B, m, w, a, b, y0, y1, t0); };
/* четыре откоса ниши или проёма */
function jambs(B, m, w, a, b, y0, y1, t0, t1, no = '') {
  const F = w.F, q = (p, r, n) => B.quad(m, F(...p, t0), F(...r, t0), F(...r, t1), F(...p, t1), n, { seg: 2 }); if (!no.includes('l')) q([a, y0], [a, y1], w.r); if (!no.includes('r')) q([b, y0], [b, y1], neg(w.r)); if (!no.includes('t')) q([a, y1], [b, y1], [0, -1, 0]); if (!no.includes('b')) q([a, y0], [b, y0], [0, 1, 0]);
}
/* профиль [вынос, высота] по фасаду с раскреповками: V куски [от, до, вынос плоскости]; k0, k1 углы концов: 1 наружный, -1 внутренний, 0 срез */
function run(B, m, w, V, prof, k0 = 0, k1 = 0, c = 3) {
  V.forEach(([a, b, t], i) => {
    const p = V[i - 1], n = V[i + 1], f = t ? at(w, 0, t) : w; mold(B, m, f, a, b, prof, p ? (p[2] < t ? 1 : -1) : k0, n ? (n[2] < t ? 1 : -1) : k1, c);
    if (n) { const g = t > n[2] ? 1 : -1; for (let j = 0; j + 1 < prof.length; j++) { const [z0, y0] = prof[j], [z1, y1] = prof[j + 1], h = y1 - y0, e = z1 - z0; B.quad(m, w.F(b + g * z0, y0, t + z0), w.F(b + g * z0, y0, n[2] + z0), w.F(b + g * z1, y1, n[2] + z1), w.F(b + g * z1, y1, t + z1), [w.r[0] * g * h, -e, w.r[2] * g * h], Q); } }
  });
}
/* то же по дуге радиуса R с центром угла: d расстояние торца от касательной, g = 1 профиль огибает торец, 0 срезан */
const phi = (R, d) => HA - Math.asin(d / R) / PI * 180;
function arc(B, m, R, V, d, g = 0, c = .95) {
  const p = (f, r, h) => { const q = rad(BE + f); return P(CQ[0] + r * Math.cos(q), CQ[1] + r * Math.sin(q), h); }, N = (f, a, y) => { const q = rad(BE + f); return dir(Math.cos(q) * a, Math.sin(q) * a, y); };
  for (let i = 0; i + 1 < V.length; i++) { const [t0, y0] = V[i], [t1, y1] = V[i + 1], h = y1 - y0, e = t1 - t0, l = Math.hypot(h, e), n = Math.ceil(2 * rad(phi(R, d)) * R / c); B.patch(m, n, Math.max(1, Math.ceil(l / 1.4)), (s, j) => { const t = t0 + e * j, f = phi(R + t, d - g * t) * (2 * s - 1); return { p: p(f, R + t, y0 + h * j), n: N(f, h / l, -e / l) }; });
    if (!g && Math.abs(h) > .001) for (const e2 of [-1, 1]) { const f = phi(R, d) * e2, q = rad(BE + f); B.quad(m, p(f, R - .05, y0), p(f, R + t0, y0), p(f, R + t1, y1), p(f, R - .05, y1), dir(-Math.sin(q) * e2, Math.cos(q) * e2), Q); } }
}
/* торцы скругления: e = -1 к западному фасаду, 1 к уличному; u от стены наружу, t от торца */
const END = .755, side = (e, d = END) => e < 0 ? { F: (u, h, t) => P(...wp(sT + d - t, u), h), n: dir(-DW[0], -DW[1]), r: dir(...NW) } : { F: (u, h, t) => P(...sp(sU - d + t, u), h), n: dir(...DS), r: dir(...NS) }, reach = (R, d) => Math.sqrt(R * R - d * d) - R0;
function ret(B, m, e, R, V, d = END, k = 1) {      // профиль по торцу: от внутреннего угла у фасада до наружного угла с дугой
  const w = side(e, d); for (let i = 0; i + 1 < V.length; i++) { const [t0, y0] = V[i], [t1, y1] = V[i + 1], h = y1 - y0, z = t1 - t0; B.quad(m, w.F(k * t0, y0, t0), w.F(reach(R + t0, d - t0), y0, t0), w.F(reach(R + t1, d - t1), y1, t1), w.F(k * t1, y1, t1), [w.n[0] * h, -z, w.n[2] * h], Q); }
}

/* -------------------------------------------------------------- окна */
/* проём вокруг нуля рамки: откосы, стекло с занавесями, дубовый переплёт. k доля фрамуги сверху */
function win(B, w, hw, y0, y1, k, D = .24, m = 'ed') {
  jambs(B, m, w, -hw, hw, y0, y1, 0, -D); B.quad('egl', w.F(-hw, y0, -D), w.F(hw, y0, -D), w.F(hw, y1, -D), w.F(-hw, y1, -D), w.n, { seg: 60, uv: 1 });
  const b = (a, c, d, e, no) => bar(B, 'eo', w, a, c, d, e, -D + .06, no, -D), z = .075, y = lerp(y1, y0, k); b(-hw, -hw + z, y0, y1, 'ltb'); b(hw - z, hw, y0, y1, 'rtb'); b(-hw + z, hw - z, y0, y0 + z, 'lrb'); b(-hw + z, hw - z, y1 - z, y1, 'lrt'); b(-hw + z, hw - z, y - .045, y + .045, 'lr'); b(-.04, .04, y0 + z, y - .045, 'tb');
}
const frame = (B, w, hw, y0, y1, wd, t, m = 'ed') => strip(B, m, w, [[-hw - wd / 2, y0 - wd / 2], [-hw - wd / 2, y1 + wd / 2], [hw + wd / 2, y1 + wd / 2], [hw + wd / 2, y0 - wd / 2]], wd, t, { loop: 1 });
/* провисшая гирлянда от -a до a */
const swag = (B, w, a, y, sag, wd, t, n = 8, t0 = 0) => strip(B, 'ed', w, Array.from({ length: n + 1 }, (_, i) => { const x = 2 * i / n - 1; return [x * a, y - sag * (1 - x * x)]; }), wd, t, { t0 });
/* точёная розетка на стене: V профиль [радиус, вынос] от края к середине */
function face(B, m, w, x, y, V, n) { for (let i = 0; i + 1 < V.length; i++) { const [r0, z0] = V[i], [r1, z1] = V[i + 1], l = Math.hypot(r1 - r0, z1 - z0) || 1, a = (z1 - z0) / l, b = -(r1 - r0) / l; B.patch(m, n, 1, (s, j) => { const f = s * TAU, c = Math.cos(f), q = Math.sin(f), r = r0 + (r1 - r0) * j; return { p: w.F(x + r * c, y + r * q, z0 + (z1 - z0) * j), n: [w.r[0] * c * a + w.n[0] * b, q * a, w.r[2] * c * a + w.n[2] * b] }; }); } }
const disc = (B, m, w, x, y, r, t0, t1, n = 8) => B.plate(m, (a, b, t) => w.F(x + a, y + b, t), Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * TAU), r * Math.sin(i / n * TAU)]), t0, t1, {});
const bow = (B, w, y, k, t) => { for (const e of [-1, 1]) { strip(B, 'ed', w, [[0, y], [e * .09 * k, y + .055 * k], [e * .15 * k, y + .02 * k], [e * .09 * k, y - .025 * k], [0, y]], .035 * k, t); strip(B, 'ed', w, [[0, y], [e * .07 * k, y - .10 * k], [e * .13 * k, y - .14 * k]], .035 * k, t); } };

/* глухое окно: неглубокая оштукатуренная ниша */
const blank = (B, w, hw, y0, y1) => { jambs(B, 'ed', w, -hw, hw, y0, y1, 0, -.10); flat(B, 'ew', w, -hw, hw, y0, y1, -.10, { seg: 1.5 }); };
function low1(B, w, board = 1, no = 0) { no ? blank(B, w, .65, 1.95, 3.95) : win(B, w, .65, 1.95, 3.95, .35); frame(B, w, .65, 1.95, 3.95, .11, .05); if (board) bar(B, 'ed', w, -.653, .653, 1.38, 1.69, .03); }
function mid2(B, w, hood = 1, no = 0) {      // окно второго этажа: рама с ушами, лента и сандрик с сухариками
  no ? blank(B, w, .614, 5.87, 8.66) : win(B, w, .614, 5.87, 8.66, .27); frame(B, w, .614, 5.87, 8.66, .11, .05); for (const e of [-1, 1]) bar(B, 'ed', w, Math.min(e * .724, e * .842), Math.max(e * .724, e * .842), 7.74, 8.87, .05); bar(B, 'ed', w, -.724, .724, 8.77, 8.87, .05); if (!hood) return bar(B, 'ed', w, -.842, .842, 8.87, 8.95, .10);
  mold(B, 'ed', w, -.80, .80, [[0, 9.03], [.04, 9.05], [.10, 9.16], [.10, 9.20], [.13, 9.21], [.13, 9.285], [.23, 9.30], [.23, 9.36], [.28, 9.42], [0, 9.45]], 0, 0, 3); teeth(B, w, -.76, .76, 9.215, 9.28, .19, .10, .55); swag(B, w, .66, 9.0, .07, .035, .05, 6); bow(B, w, 8.985, 1, .07);
}
function up3(B, w) { win(B, w, .627, 11.80, 13.81, .30, .22); frame(B, w, .627, 11.80, 13.81, .13, .05); for (const e of [-1, 1]) bar(B, 'ed', w, Math.min(e * .757, e * .825), Math.max(e * .757, e * .825), 13.36, 13.96, .05); bar(B, 'ed', w, -.80, .80, 11.60, 11.70, .09); }
/* панно с венком между первым и вторым этажами */
const PAN = [[-.653, 4.37], [-.28, 4.37], [-.28, 4.43], [.28, 4.43], [.28, 4.37], [.653, 4.37], [.653, 4.70], [.585, 4.70], [.585, 5.13], [.653, 5.13], [.653, 5.43], [-.653, 5.43], [-.653, 5.13], [-.585, 5.13], [-.585, 4.70], [-.653, 4.70]];
function wreath(B, w) {
  B.plate('ey', w.F, PAN, 0, .045, {}); const y = 4.87, t = .045, n = 20; B.patch('ed', n, 3, (q, j) => { const f = q * TAU, a = PI * j, r = .35 + .045 * Math.cos(a), z = Math.sin(a); return { p: w.F(r * Math.cos(f), y + r * Math.sin(f), t + .05 * z), n: [w.r[0] * Math.cos(f) * Math.cos(a) + w.n[0] * z, Math.sin(f) * Math.cos(a), w.r[2] * Math.cos(f) * Math.cos(a) + w.n[2] * z] }; });
  for (const e of [-1, 1]) { strip(B, 'ed', w, Array.from({ length: 7 }, (_, i) => { const f = -.62 + 1.9 * i / 6, r = .455 + .02 * (i % 2 ? 1 : -1); return [e * r * Math.cos(f), y + r * Math.sin(f)]; }), .075, t + .03, { t0: t }); for (const [x, h] of [[.55, 5.33], [.55, 4.47]]) disc(B, 'ed', w, e * x, h, .042, t, t + .03, 6); } bow(B, w, y + .43, 1.15, t + .05);
}
/* полочка и доска с гирляндой: у крайних трёх осей и за колоннами */
function shelf(B, w, a = .84) { mold(B, 'ed', w, -a, a, [[0, 4.65], [.05, 4.67], [.14, 4.75], [.18, 4.83], [.18, 5.06], [.21, 5.08], [.21, 5.13], [0, 5.16]], 0, 0, 3); bar(B, 'ed', w, -a + .06, a - .06, 4.37, 4.63, .035, 't'); for (const e of [-1, 1]) bar(B, 'ed', w, Math.min(e * (a - .08), e * (a - .22)), Math.max(e * (a - .08), e * (a - .22)), 4.39, 4.61, .07); swag(B, w, a - .24, 4.60, .13, .055, .075, 8, .035); }

/* ------------------------------------------------------------- карнизы */
const ARCH = [[0, 9.58], [.05, 9.60], [.05, 9.72], [.10, 9.74], [.10, 9.80], [0, 9.82]], MID = [[0, 10.36], [.05, 10.38], [.10, 10.44], [.10, 10.50], [.15, 10.50], [.15, 10.62], [.58, 10.62], [.58, 10.76], [.62, 10.79], [.66, 10.86], [.72, 10.93], [.73, 10.95]], MCAP = [[.73, 10.95], [0, 11.13]];
const TARC = [[0, 13.96], [.05, 13.98], [.05, 14.07], [.09, 14.09], [.09, 14.16], [0, 14.19]], TBED = [[0, 14.90], [.06, 14.92], [.12, 14.98], [.12, 15.13], [.96, 15.13], [.96, 15.27], [1.0, 15.29], [1.02, 15.33], [1.10, 15.41], [1.16, 15.45], [1.16, 15.48]];
const CON = [[0, 14.54], [.09, 14.54], [.14, 14.61], [.17, 14.72], [.27, 14.78], [.37, 14.80], [.43, 14.85], [.44, 14.92], [.39, 14.97], [0, 14.97]], MUT = [[0, 14.97], [.52, 14.97], [.56, 15.0], [.86, 15.01], [.92, 15.05], [.92, 15.13], [0, 15.13]];
/* кронштейн верхнего карниза: белая полоска, завиток и модульон */
function bracket(B, w) { bar(B, 'ed', w, -.085, .085, 14.18, 14.62, .05, 'tb'); const F = (z, h, s) => w.F(s, h, z); B.plate('ed', F, CON, -.085, .085, {}); B.plate('ed', F, MUT, -.11, .11, {}); }
const mutule = (B, w) => { bar(B, 'ed', w, -.16, .16, 10.49, 10.62, .53, 't', .10); };
const post = (B, w, a = .14) => { bar(B, 'ed', w, -a, a, 9.81, 10.37, .05, 'tb'); bar(B, 'ed', w, -a, a, 9.545, 9.585, .075); };
const garland = (B, w) => { swag(B, w, .27, 14.72, .24, .075, .05, 6); for (const e of [-1, 1]) bar(B, 'ed', w, Math.min(e * .24, e * .31), Math.max(e * .24, e * .31), 14.50, 14.76, .045); };

/* фасад: X оси, V куски [от, до, вынос], Z оси ризалита, st шаг; RC полуширина ниши */
const RC = .866;
/* мраморная доска в память о рождении Александра II, открыта 17 апреля 1911 года. Место, размеры и строки сняты со снимка А. И. Савельева («Искры», 1911, № 16): плита лежит поверх рамы глухого окна, сверху бронзовая перекладина с короной и подвесками, снизу бронзовая гирлянда */
const DOSKA = { a: .745, y0: 6.30, y1: 8.64 };
function doska(B, w) {
  const { a, y0, y1 } = DOSKA, F = w.F, Z = 'ez', E = [[.004, .004], [.012, .004], [.012, .012], [.004, .012]], t0 = .05, t1 = .085, e = (p, q, n) => B.quad('em', F(...p, t0), F(...q, t0), F(...q, t1), F(...p, t1), n, { seg: 60, uv: E });
  B.quad('em', F(-a, y0, t1), F(a, y0, t1), F(a, y1, t1), F(-a, y1, t1), w.n, { seg: 60, uv: 1 }); e([-a, y0], [-a, y1], neg(w.r)); e([a, y0], [a, y1], w.r); e([-a, y1], [a, y1], [0, 1, 0]); e([-a, y0], [a, y0], [0, -1, 0]);
  /* лавровая ветвь по ломаной: листья парами вдоль стебля */
  const laurel = (V, r, t, n) => { strip(B, Z, w, V, .022, t + .012, { t0: t }); const L = V.slice(1).map((q, i) => Math.hypot(q[0] - V[i][0], q[1] - V[i][1])), S = L.reduce((x, y) => x + y, 0); for (let k = 0; k < n; k++) { let d = S * (k + .5) / n, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++]; const u = (V[i + 1][0] - V[i][0]) / L[i], v = (V[i + 1][1] - V[i][1]) / L[i], x = V[i][0] + u * d, y = V[i][1] + v * d; for (const g of [-1, 1]) { const c = u * .80 - v * g * .60, z = v * .80 + u * g * .60, P0 = [x, y], P1 = [x + c * r * .5 - z * r * .22, y + z * r * .5 + c * r * .22], P2 = [x + c * r, y + z * r], P3 = [x + c * r * .5 + z * r * .22, y + z * r * .5 - c * r * .22]; B.quad(Z, F(...P0, t + .006), F(...P3, t + .016), F(...P2, t + .010), F(...P1, t + .030), w.n, Q); } } };
  /* верх */
  B.plate(Z, F, [[-.64, 8.39], [.64, 8.39], [.64, 8.66], [-.64, 8.66]], t1 - .01, .112, {}); bar(B, Z, w, -.665, .665, 8.625, 8.685, .138, '', t1); bar(B, Z, w, -.65, .65, 8.375, 8.41, .128, '', t1);
  for (const g of [-1, 1]) { laurel([[g * .57, 8.45], [g * .42, 8.46], [g * .27, 8.50], [g * .15, 8.57]], .075, .112, 7); B.plate(Z, F, [[g * .53, 8.06], [g * .585, 8.02], [g * .64, 8.06], [g * .64, 8.39], [g * .53, 8.39]], t1 - .01, .108, {}); for (let k = 0; k < 4; k++) disc(B, Z, w, g * .585, 8.33 - k * .078, .030, .10, .124, 8); }
  const oval = (rx, ry, y, n = 18) => Array.from({ length: n }, (_, i) => [rx * Math.cos(i / n * TAU), y + ry * Math.sin(i / n * TAU)]); B.plate(Z, F, oval(.155, .165, 8.76), t1, .146, {}); strip(B, Z, w, oval(.118, .128, 8.76), .022, .160, { loop: 1, t0: .14 }); for (const g of [-1, 1]) laurel([[g * .02, 8.60], [g * .15, 8.64], [g * .20, 8.76], [g * .15, 8.88]], .07, .115, 6);
  bar(B, Z, w, -.095, .095, 8.925, 8.965, .165, '', t1); for (const g of [-1, 1]) B.plate(Z, F, oval(.052, .058, 9.005, 12).map(([x, y]) => [x + g * .046, y]), .10, .155, {}); B.plate(Z, F, [[-.016, 8.96], [.016, 8.96], [.016, 9.075], [-.016, 9.075]], .10, .164, {}); disc(B, Z, w, 0, 9.09, .022, .11, .15, 8); bar(B, Z, w, -.007, .007, 9.105, 9.165, .138, '', .122); bar(B, Z, w, -.024, .024, 9.132, 9.146, .138, '', .122);
  /* низ: полка с уступом и гирлянда с бантом */
  bar(B, Z, w, -.69, .69, 6.275, 6.325, .125, '', .03); bar(B, Z, w, -.285, .285, 6.325, 6.41, .13, 'b', t1); B.plate(Z, F, [[-.62, 6.16], [-.53, 6.12], [-.42, 6.05], [-.30, 5.985], [-.27, 5.935], [.27, 5.935], [.30, 5.985], [.42, 6.05], [.53, 6.12], [.62, 6.16], [.62, 6.275], [-.62, 6.275]], -.10, .070, {});
  for (const g of [-1, 1]) { laurel([[g * .57, 6.22], [g * .44, 6.14], [g * .28, 6.08], [g * .10, 6.06]], .085, .070, 9); laurel([[g * .24, 6.37], [g * .06, 6.365]], .05, .13, 3); } disc(B, Z, w, 0, 6.09, .052, .07, .112, 10); for (const g of [-1, 1]) { strip(B, Z, w, [[0, 6.10], [g * .11, 6.20], [g * .17, 6.15], [0, 6.09]], .024, .102, { t0: .07 }); strip(B, Z, w, [[g * .02, 6.06], [g * .08, 5.98], [g * .14, 5.955]], .026, .098, { t0: .07 }); }
}
/* решётка ромбами перед стеклом: у четырёх нижних окон рядом с подъездом она видна на снимках 1850-х, 1911 и 1917 годов */
function rhomb(B, w, hw, y0, y1, t, p = .14, d = .008) { const H = y1 - y0, W = 2 * hw; for (const g of [1, -1]) for (let c = p / 2; c < W + H; c += p) { const a = Math.max(0, c - H), b = Math.min(W, c), X = x => g > 0 ? -hw + x : hw - x; if (b - a < .02) continue; const A = [X(a), y0 + c - a], E = [X(b), y0 + c - b], e = d * .7071; B.quad('ep', w.F(A[0] - g * e, A[1] - e, t), w.F(E[0] - g * e, E[1] - e, t), w.F(E[0] + g * e, E[1] + e, t), w.F(A[0] + g * e, A[1] + e, t), w.n, Q); } }
function facade(B, w, X, V, Z, st, k0, k1, vent) {
  for (const [a, b, t] of V) {
    const f = t ? at(w, 0, t) : w, K = X.map((x, i) => i).filter(i => X[i] > a && X[i] < b), e = V.length > 1 && b === V[V.length - 1][1] && V[V.length - 1][3] || b, a1 = a === V[0][0] && V[0][3] !== undefined ? V[0][3] : a;
    sheet(B, 'ew', f, a1, e, 1.25, 15.46, [...K.map(i => [X[i] - RC, X[i] + RC, 1.29, 9.46]), ...K.map(i => [X[i] - .627, X[i] + .627, 11.80, 13.81])], 0, 1.5);
    for (const i of K) for (const [g, m] of [[-1, a1], [1, e]]) { const x = X[i] + g * RC, d = (m - x) * g; if (d > .0004 && d < .0115) B.quad('ew', f.F(Math.min(x, m), 1.25, 0), f.F(Math.max(x, m), 1.25, 0), f.F(Math.max(x, m), 9.48, 0), f.F(Math.min(x, m), 9.48, 0), f.n, { seg: 2 }); }      // узкая полоска у ризалита
    /* цоколь с продухами */
    sheet(B, 'ed', at(f, 0, .10), a - (a === V[0][0] ? (k0 > 0 ? .10 : 0) : t ? .10 : 0), b + (b === V[V.length - 1][1] ? (k1 > 0 ? .10 : 0) : t ? .10 : 0), 0, 1.20, K.filter(vent).flatMap(i => [[X[i] - .46, X[i] - .085, .63, 1.02], [X[i] + .085, X[i] + .46, .63, 1.02]]), 0, 1.6); for (const i of K.filter(vent)) for (const g of [-1, 1]) { const q = at(f, X[i] + g * .2725, .10); jambs(B, 'ed', q, -.1875, .1875, .63, 1.02, 0, -.16); flat(B, 'en', q, -.19, .19, .62, 1.03, -.16); }
    for (const i of K) {
      const q = at(f, X[i], -.10), rz = Z.includes(i); jambs(B, 'ew', at(f, X[i]), -RC, RC, 1.29, 9.46, 0, -.10, 'b'); B.quad('ed', f.F(X[i] - RC, 1.29, -.10), f.F(X[i] + RC, 1.29, -.10), f.F(X[i] + RC, 1.29, .02), f.F(X[i] - RC, 1.29, .02), [0, 1, 0], Q);
      sheet(B, 'ew', q, -RC, RC, 1.29, 9.46, [[-.65, .65, 1.95, 3.95], [-.614, .614, 5.87, 8.66]], 0, 1.5); const no = w === FS && i === 9; low1(B, q, 1, no); if (w === FS && i > 6 && !no) rhomb(B, q, .65, 1.95, 3.95, -.08); mid2(B, q, !rz, no); if (no) doska(B, q); rz ? shelf(B, q) : wreath(B, q); up3(B, at(f, X[i]));
      for (const c of [-st / 6, st / 6, st / 2]) { const z = at(f, X[i] + c); if (X[i] + c < b - .1) { bracket(B, z); mutule(B, z); } } if (i === K[0]) { const z = at(f, X[i] - st / 2 + (X[i] - st / 2 < a + .15 ? .25 : 0)); if (a === V[0][0]) { bracket(B, z); mutule(B, z); } }
      garland(B, at(f, X[i])); if (X[i] + st / 2 < b - .05) post(B, at(f, X[i] + st / 2));
      /* простенок третьего этажа стоит на тумбе */
      const n = X[i] + RC, m = i === K[K.length - 1] ? Math.min(b, n + st - 2 * RC) : n + st - 2 * RC; if (m - n > .3) { bar(B, 'ew', f, n - .06, m + .06 > b ? b : m + .06, 11.05, 11.60, .05, 't'); bar(B, 'ew', f, n - .06, m + .06 > b ? b : m + .06, 11.60, 11.68, .09); }
    }
  }
  const J = V.map(([a, b, t]) => [a, b, t]); run(B, 'ed', w, J, [[.10, 1.20], [.04, 1.27], [0, 1.29]], k0, k1); run(B, 'ed', w, J, ARCH, k0, k1); run(B, 'ed', w, J, MID, k0, k1); run(B, 'et', w, J, MCAP, k0, k1); run(B, 'ed', w, J, TARC, k0, 0);
}
/* уступ между ризалитом и стеной: торец толщиной .12 */
const step = (B, w, u, t, g) => { const F = w.F, n = w.r.map(q => q * g); for (const [m, y0, y1, d] of [['ew', 1.25, 15.46, 0], ['ed', 0, 1.20, .10]]) B.quad(m, F(u + g * d, y0, d - .02), F(u + g * d, y0, t + d), F(u + g * d, y1, t + d), F(u + g * d, y1, d - .02), n, { seg: 2 }); };
/* пилястра ризалита: база, ствол, капитель */
function pilaster(B, w, a, b, m = 'ew', y1 = 9.05, no = '') {
  bar(B, 'ed', w, a, b, 1.27, 1.86, .10, 'b'); mold(B, 'ed', w, a, b, [[.10, 1.86], [.10, 1.90], [.075, 1.95], [.07, 2.0]], 0, 0); pil(B, w, a, b, 1.95, y1, .07, no, m);
  mold(B, 'ed', w, a, b, [[.07, y1 - .02], [.11, y1], [.11, y1 + .05], [.08, y1 + .08], [.08, y1 + .26], [.15, y1 + .34], [.18, y1 + .38], [.18, y1 + .48], [0, y1 + .50]], 0, 0);
}
const RZ = .12, WZ = 9.34, SZ = 18.62;
function west(B) {
  facade(B, FW, AW, [[0, WZ, RZ], [WZ, sT + END, 0, sT]], [0, 1, 2], 2.673, 1, -1, i => i !== 0 && i !== 2); step(B, FW, WZ, RZ, 1); const f = at(FW, 0, RZ); pilaster(B, f, 0, AW[0] - RC); for (const i of [0, 1]) pilaster(B, f, AW[i] + RC, AW[i + 1] - RC); pilaster(B, f, AW[2] + RC, WZ);
}
function street(B) {
  facade(B, FS, AS, [[sU - END, SZ, 0, sU], [SZ, SE, RZ]], [8, 9, 10], 2.535, -1, 1, () => true); step(B, FS, SZ, RZ, -1); const f = at(FS, 0, RZ); pilaster(B, f, SZ, AS[8] - RC); for (const i of [8, 9]) pilaster(B, f, AS[i] + RC, AS[i + 1] - RC); pilaster(B, f, AS[10] + RC, SE);
}
/* верхний карниз: у водосточных труб разрыв, туда уходит воронка */
const GAP = [.37, .87];
function crown(B) {
  run(B, 'ed', FW, [[0, WZ, RZ], [WZ, sT + GAP[0], 0]], TBED, 1, 0); run(B, 'ed', FS, [[sU - GAP[0], SZ, 0], [SZ, SE, RZ]], TBED, 0, 1); arc(B, 'ed', R0, TBED, GAP[1]); arc(B, 'ed', R0, TARC, GAP[1] - .12);
  for (const [w, u, g] of [[FW, sT + GAP[0], 1], [FS, sU - GAP[0], -1]]) for (let i = 0; i + 1 < TBED.length; i++) { const [t0, y0] = TBED[i], [t1, y1] = TBED[i + 1]; if (y1 - y0 > .001) B.quad('ed', w.F(u, y0, -.05), w.F(u, y0, t0), w.F(u, y1, t1), w.F(u, y1, -.05), w.r.map(q => q * g), Q); }
  for (let k = -6; k <= 6; k++) bracket(B, at(ARC, R0 * rad(5.85) * k)); for (const k of [-4.5, -3.5, -.5, .5, 3.5, 4.5]) garland(B, at(ARC, R0 * rad(5.85) * k));
}

/* ------------------------------------------------- скруглённый угол */
const EP = .50, RCOL = 9.02, RF = 9.42, RIN = 8.62, RP = 9.84, PH = 1.40, MOD = 5.85, COL = [-6, -2, 2, 6].map(k => k * MOD);
const RARC = [[-.8, 9.30], [0, 9.30], [0, 9.47], [.04, 9.48], [.04, 9.65], [.09, 9.68], [.09, 9.74], [0, 9.76]], pol = (f, R) => { const q = rad(BE + f); return [CQ[0] + R * Math.cos(q), CQ[1] + R * Math.sin(q)]; };
function corner(B) {
  const w3 = R0 * rad(4 * MOD), X = [-w3, 0, w3], up = [[-.63, .63, 11.85, 13.81], [-.63, .63, 11.10, 13.81], [-.63, .63, 11.85, 13.81]];
  sheet(B, 'ew', ARC, -UH, UH, 1.25, 15.46, X.flatMap((x, i) => [[x - .68, x + .68, 1.97, 3.93], [x - .68, x + .68, 5.71, 8.72], [x + up[i][0], x + up[i][1], up[i][2], up[i][3]]]), 0, 1.3);
  X.forEach((x, i) => {
    const w = at(ARC, x); win(B, w, .68, 1.97, 3.93, .35); frame(B, w, .68, 1.97, 3.93, .13, .06); win(B, w, .68, 5.71, 8.72, .27); frame(B, w, .68, 5.71, 8.72, .20, .06); shelf(B, w, .92); mold(B, 'ed', w, -.92, .92, [[0, 9.03], [.06, 9.06], [.14, 9.16], [.14, 9.22], [.24, 9.24], [.24, 9.32], [0, 9.36]], 0, 0); bow(B, w, 8.99, 1.1, .12);
    const y0 = up[i][2]; win(B, w, .63, y0, 13.81, .28, .22); frame(B, w, .63, y0, 13.81, .13, .05);
  });
  for (const f of COL) { const u = R0 * rad(f); pilaster(B, at(ARC, u), -.28, .28, 'ed', 8.82); bar(B, 'ed', at(ARC, u), -.24, .24, 11.05, 13.97, .06, 'tb'); }
  /* цоколь */
  arc(B, 'ed', RP, [[0, 0], [0, PH - .07], [-.05, PH]], EP, 0, 1.2); B.patch('es', 26, 3, (s, j) => { const R = R0 - .05 + (RP - .05 - R0 + .05) * j, f = phi(R, EP) * (2 * s - 1); return { p: P(...pol(f, R), PH), n: [0, 1, 0] }; });
  for (const e of [-1, 1]) { const w = side(e, EP), l = reach(RP, EP); flat(B, 'ed', w, -.1, l, 0, PH - .07, 0, { seg: 1.2 }); B.quad('ed', w.F(-.1, PH - .07, 0), w.F(l, PH - .07, 0), w.F(l - .05, PH, 0), w.F(-.1, PH, 0), w.n, Q); }
  /* колонны: плита, вал, ствол с утонением, шейка, эхин, абака */
  for (const f of COL) {
    const w = ring(RCOL).to(RCOL * rad(f)), [u, v] = pol(f, RCOL), h = .66, F = { ...w, F: (a, y, t) => { const n = [Math.cos(rad(BE + f)), Math.sin(rad(BE + f))]; return P(u + n[0] * t - n[1] * a, v + n[1] * t + n[0] * a, y); } }; cube(B, 'ed', F, -h, h, PH, 1.61, -h, h, 'b'); cube(B, 'ed', F, -.60, .60, 9.13, 9.30, -.60, .60, 't');
    turn(B, 'ed', u, v, [[.60, 1.61], [.645, 1.65], [.655, 1.71], [.64, 1.77], [.59, 1.82], [.555, 1.83], [.555, 1.88], [.53, 1.91], [.52, 1.97], [.518, 3.6], [.50, 5.2], [.472, 6.9], [.435, 8.62], [.435, 8.66], [.475, 8.68], [.485, 8.71], [.475, 8.74], [.43, 8.76], [.43, 8.92], [.46, 8.94], [.46, 8.98], [.50, 9.02], [.555, 9.08], [.575, 9.13]], 26, { smooth: 1, seg: 1.6 });
  }
  /* антаблемент балкона: дуга и торцы до фасадов, с розетками */
  arc(B, 'ed', RF, RARC.slice(1), END, 1); arc(B, 'ed', RF, [[0, 9.74], [0, 10.38]], END, 1); arc(B, 'ed', RF, MID, END, 1); arc(B, 'et', RF, MCAP, END, 1); for (const e of [-1, 1]) { ret(B, 'ed', e, RF, RARC.slice(1), END, 0); ret(B, 'ed', e, RF, [[0, 9.74], [0, 10.38]], END, 0); ret(B, 'ed', e, RF, MID); ret(B, 'et', e, RF, MCAP); }
  const rosette = (w, x) => { flat(B, 'ew', w, x - .315, x + .315, 9.80, 10.34, .012); strip(B, 'ed', w, [[x - .33, 9.785], [x - .33, 10.355], [x + .33, 10.355], [x + .33, 9.785]], .05, .035, { loop: 1 }); face(B, 'ed', w, x, 10.07, [[.225, .012], [.225, .045], [.20, .06], [.165, .058], [.135, .035], [.075, .03], [.06, .06], [.035, .085], [.001, .092]], 18); };
  { const w = ring(RF), a = RF * rad(MOD); for (let k = -6; k <= 5; k++) rosette(w.to(a * (k + .5)), 0); for (let k = -6; k <= 6; k++) { const q = w.to(a * k); for (const x of [-.085, 0, .085]) bar(B, 'ed', q, x - .03, x + .03, 9.79, 10.37, .035, 'tb'); bar(B, 'ed', q, -.15, .15, 9.645, 9.68, .11); bar(B, 'ed', q, -.17, .17, 10.49, 10.62, .54, 't', .10); } }
  for (const e of [-1, 1]) { const w = side(e), l = reach(RF, END); rosette(w, l * .5); for (const x of [.24, l - .24]) bar(B, 'ed', { ...w, F: (a, y, t) => w.F(x + a, y, t) }, -.16, .16, 10.49, 10.62, .54, 't', .10); }
  /* потолок за колоннами: низ архитрава, внутренняя грань, потолок */
  const F1 = phi(RIN, END + .8); B.patch('ed', 24, 1, (s, j) => { const R = RIN + (RF - RIN) * j, f = phi(R, END) * (2 * s - 1); return { p: P(...pol(f, R), 9.30), n: [0, -1, 0] }; }); B.patch('ed', 24, 1, (s, j) => { const f = F1 * (2 * s - 1), q = rad(BE + f); return { p: P(...pol(f, RIN), 9.30 + .34 * j), n: dir(-Math.cos(q), -Math.sin(q)) }; });
  B.patch('ed', 24, 1, (s, j) => { const R = R0 - .02 + (RIN - R0 + .02) * j, f = phi(R, END + .8) * (2 * s - 1); return { p: P(...pol(f, R), 9.64), n: [0, -1, 0] }; });
  for (const e of [-1, 1]) { const q = (d, t, h) => e < 0 ? P(...wp(sT + d, t), h) : P(...sp(sU - d, t), h), wall = d => Math.sqrt(R0 * R0 - d * d) - R0 - .02, a = END, b = END + .8; B.quad('ed', q(a, wall(a), 9.30), q(b, wall(b), 9.30), q(b, reach(RIN, b), 9.30), q(a, reach(RIN, a), 9.30), [0, -1, 0], Q); B.quad('ed', q(b, wall(b), 9.30), q(b, reach(RIN, b), 9.30), q(b, reach(RIN, b), 9.64), q(b, wall(b), 9.64), dir(...(e < 0 ? DW : [-DS[0], -DS[1]])), Q); }
}
/* балкон третьего этажа: пол, тумбы, решётка с овалами, железный навес на тонких стойках */
const RB = 9.12, FB = 11.06;
function balcony(B) {
  B.patch('et', 24, 2, (s, j) => { const R = R0 - .05 + (RF + .08 - R0) * j, f = phi(R, END) * (2 * s - 1); return { p: P(...pol(f, R), FB), n: [0, 1, 0] }; });
  const w = ring(RB); for (const f of COL) { const q = w.to(RB * rad(f)); cube(B, 'ed', q, -.50, .50, FB - .1, 11.66, -.22, .22, 'b'); cube(B, 'ed', q, -.55, .55, 11.66, 11.76, -.27, .27); cube(B, 'ed', q, -.53, .53, FB - .1, 11.14, -.25, .25, 'b'); }
  for (const e of [-1, 1]) { const l = reach(RB, END + .15) - .2, q = side(e, END + .28); cube(B, 'ed', q, -.05, l, FB - .1, 11.66, -.13, .13, 'blr'); cube(B, 'ed', q, -.05, l, 11.66, 11.74, -.18, .18, 'lr'); }
  const pan = (a, b) => { const l = RB * rad(b - a), n = Math.round(l / .205), g = l / n; for (const [y0, y1] of [[11.13, 11.165], [11.50, 11.545]]) for (let i = 0; i < 6; i++) { const c = w.to(RB * rad(lerp(a, b, (i + .5) / 6))); cube(B, 'ep', c, -l / 12, l / 12, y0, y1, -.018, .018, 'lr'); } for (let i = 0; i < n; i++) { const c = w.to(RB * rad(lerp(a, b, (i + .5) / n))); ring2(B, c, 0, 11.332, g * .48, .165, 12, .022); if (i) { const d = w.to(RB * rad(lerp(a, b, i / n))); flat(B, 'ep', d, -.009, .009, 11.165, 11.50, 0); } } };
  const h = .5 / RB / PI * 180; pan(COL[0] + h, COL[1] - h); pan(COL[1] + h, COL[2] - h); pan(COL[2] + h, COL[3] - h);
  /* навес */
  const RA = 9.32, Y0 = 13.47, Y1 = 13.98, da = END + .02, face = (m, dy, g) => { const n = 26; B.patch(m, n, 3, (s, j) => { const R = lerp(RA, R0 - .02, j), f = lerp(phi(RA, da), HA - 9.2, j) * (2 * s - 1); return { p: P(...pol(f, R), lerp(Y0, Y1, j) + .05 * Math.sin(PI * j) - dy), n: [0, g, 0].map((q, i) => q || dir(Math.cos(rad(BE + f)), Math.sin(rad(BE + f)))[i] * .34 * g) }; });
    for (const e of [-1, 1]) { const q = side(e, da), b = q.F(-.02, Y0 - dy, 0), c = P(...pol((HA - 9.2) * e, R0 - .02), Y1 - dy); B.patch(m, 3, 3, (s, j) => { const R = lerp(RA, R0 - .02, j), E = P(...pol(lerp(phi(RA, da), HA - 9.2, j) * e, R), lerp(Y0, Y1, j) + .05 * Math.sin(PI * j) - dy); return { p: E.map((x, i) => lerp(x, lerp(b[i], c[i], j), s)), n: [q.n[0] * .4 * g, g, q.n[2] * .4 * g] }; }); } };
  face('et', 0, 1); face('ep', .045, -1); arc(B, 'et', RA, [[0, Y0 - .045], [0, Y0]], da, 1); arc(B, 'eh', RA - .012, [[0, Y0 - .17], [0, Y0 - .04]], da, 1, .5); for (const e of [-1, 1]) { const q = side(e, da), l = reach(RA, da); flat(B, 'et', q, 0, l, Y0 - .045, Y0, 0); B.quad('eh', q.F(0, Y0 - .17, -.012), q.F(l, Y0 - .17, -.012), q.F(l, Y0 - .04, -.012), q.F(0, Y0 - .04, -.012), q.n, { seg: 60, uv: [[0, 0], [l / .52, 0], [l / .52, 1], [0, 1]] }); }
  for (const f of COL) { const [u, v] = pol(f, RB), k = pol(f, RB - .9); rod(B, 'ep', [u, v, 11.75], [u, v, Y0 + .02], .030, 7); rod(B, 'ep', [u, v, 12.95], [...pol(f, RB - .42), Y0 + .215], .014, 4); rod(B, 'ep', [u, v, Y0 - .02], [...pol(f, R0), Y1 - .06], .02, 4); }
}
/* плоское кольцо из железной полосы вокруг точки (x, y) на стене */
function ring2(B, w, x, y, a, b, n, d, m = 'ep') { B.patch(m, n, 1, (s, j) => { const f = s * TAU, k = j ? 1 : 0; return { p: w.F(x + (a - d * k) * Math.cos(f), y + (b - d * k) * Math.sin(f), 0), n: w.n }; }); }

/* ------------------------------------------------- кровля, парапет, трубы */
const EV = 1.17, EH = 15.48, RT = -9.3, RH = 19.3, slp = (RH - EH) / (EV - RT), hr = t => EH + (EV - t) * slp, IE = DEP + .5, JC = 9.3 * .94667;      // JC: на сколько конёк короче у внутреннего угла
export const ROOF = { hr };
function roof(B) {
  const tan = Math.tan(rad((180 - 86.863) / 2)), sj = NK.SX - 9.3 / tan, uj = -8.956 + 9.3 / tan, J = [...wp(sj, RT), RH], RN = [...wp(9.3, RT), RH], RE = [...sp(SE - 9.3, RT), RH], sI = NK.SX - IE / tan, uI = -8.956 + IE / tan, I = [...wp(sI, -IE), EH], e = p => [...p, EH], o = { st: .72, seg: 2.6, th: .05 };
  slope(B, 'er', [e(wp(-EV, EV)), e(wp(sT, EV)), J, RN], o); slope(B, 'er', [e(sp(sU, EV)), e(sp(SE + EV, EV)), RE, J], o); slope(B, 'er', [e(sp(SE + EV, EV)), e(sp(SE + EV, -IE)), RE], o); slope(B, 'er', [e(sp(SE + EV, -IE)), I, J, RE], o); slope(B, 'er', [I, e(wp(-EV, -IE)), RN, J], o); slope(B, 'er', [e(wp(-EV, -IE)), e(wp(-EV, EV)), RN], o);
  /* над скруглением скат расходится веером от конька */
  const R = R0 + EV, n = 18, p = s => P(...pol(HA * (2 * s - 1), R), EH), j = P(...J), N = s => { const q = rad(BE + HA * (2 * s - 1)); return dir(Math.cos(q) * .33, Math.sin(q) * .33, .944); }; B.patch('er', n, 5, (s, k) => { const a = p(s), z = k * .998; return { p: a.map((q, i) => lerp(q, j[i], z)), n: N(s), uv: [s * 13.6 * (1 - z), z * 11.4] }; });
  for (let i = 1; i < n; i += 1) { const s = i / n, a = p(s), l = i % 2 ? .62 : .93, b = a.map((q, k) => lerp(q, j[k], l)), nn = N(s), x = dir(-Math.sin(rad(BE + HA * (2 * s - 1))), Math.cos(rad(BE + HA * (2 * s - 1)))); for (const g of [-1, 1]) B.quad('er', a.map((q, k) => q + x[k] * .014 * g), b.map((q, k) => q + x[k] * .014 * g), b.map((q, k) => q + nn[k] * .045), a.map((q, k) => q + nn[k] * .045), x.map(q => q * g), { seg: 60 }); }
  /* торец железа по свесу и подшивка над разрывами карниза */
  for (const [w, a, b] of [[FW, -EV, sT], [FS, sU, SE + EV]]) flat(B, 'er', w, a, b, EH - .05, EH + .002, EV); arc(B, 'er', R0, [[EV, EH - .05], [EV, EH + .002]], .001); for (const [w, a, b] of [[WN, -IE + DEP, DEP + EV], [WE, -EV, DEP + IE - DEP]]) flat(B, 'er', w, a, b, EH - .05, EH + .002, EV); for (const e2 of [-1, 1]) { const w = e2 < 0 ? FW : FS, x = e2 < 0 ? sT : sU; B.quad('ed', w.F(x - e2 * (GAP[0] - .02), EH - .06, -.05), w.F(x - e2 * (GAP[1] + .10), EH - .06, -.09), w.F(x - e2 * (GAP[1] + .10), EH - .06, EV - .05), w.F(x - e2 * (GAP[0] - .02), EH - .06, EV), [0, -1, 0], Q); }
}
/* тумбы над простенками и решётка из колец между ними */
function parapet(B) {
  const T1 = .27, T0 = -.23, tm = .02, y0 = hr(T1) - .02, ped = (w, c, h = .48) => { const q = at(w, c); cube(B, 'ed', q, -h, h, y0, 16.68, T0, T1, 'b'); cube(B, 'ed', q, -h - .06, h + .06, 16.68, 16.84, T0 - .06, T1 + .06); cube(B, 'ed', q, -h - .04, h + .04, y0, 16.06, T0 - .04, T1 + .04, 'b'); };
  const lat = (w, a, b, rr) => { const l = b - a; if (l < .25) return; const n = Math.max(1, Math.round(l / .235)), g = l / n, m = Math.max(1, Math.ceil(l / .9)), y = hr(tm) + .06, W = c => at(w, c, tm); for (const [h0, h1] of [[y, y + .035], [y + .50, y + .54]]) for (let i = 0; i < (rr ? m : 1); i++) { const k = rr ? l / m / 2 : l / 2, c = W(rr ? a + (i + .5) * l / m : (a + b) / 2); cube(B, 'er', c, -k, k, h0, h1, -.016, .016, 'lr'); } for (let i = 0; i < n; i++) ring2(B, W(a + (i + .5) * g), 0, y + .2675, g * .86, .235, 12, .024, 'er'); };
  const row = (w, C0, a, b, rr) => { const S1 = [...C0].sort((p, q) => p[0] - q[0]); let u = a; for (const [c, h] of S1) { ped(w, c, h); lat(w, u, c - h - .04, rr); u = c + h + .04; } lat(w, u, b, rr); };
  row(FW, [[.62, .60], ...AW.slice(0, 11).map(x => [x + 1.3365, .48]), [AW[11] + 1.45, .60]], .02, sT, 0); row(FS, [[SE - .62, .60], ...AS.slice(0, 10).map(x => [x + 1.2675, .48]), [-1.45, .60]], sU, SE - .02, 0); row(ARC, [[-UH + .62, .50], [-R0 * rad(2 * MOD), .48], [R0 * rad(2 * MOD), .48], [UH - .62, .50]], -UH, UH, 1);
  row(WN, [[DEP - .62, .60], [DEP - 3.4, .48], [DEP - 6.1, .48]], DEP - 7.4, DEP - .02, 0); row(WE, [[.62, .60], ...[3.4, 6.1, 8.8, 11.5, 14.2].map(q => [q, .48]), [DEP - .62, .60]], .02, DEP - .02, 0);
}
/* полукруглые слуховые окна на западном скате */
function dormers(B) {
  for (const s of [16.45, 23.5, 31.1]) {
    const f = -1.95, h0 = hr(f) - .05, R = 1.0, w = at(FW, s, f), n = 14, V = Array.from({ length: n + 1 }, (_, i) => { const a = PI * i / n; return [R * Math.cos(a), h0 + .12 + R * Math.sin(a) * .98]; }), r = .80, ts = h => (EH - h) / slp + EV - f, y = h0 + .12;
    B.patch('er', n, 3, (q, j) => { const [x, h] = V[Math.round(q * n)], a = PI * q, t = lerp(.14, ts(h) - .05, j); return { p: w.F(x, h, t), n: [w.r[0] * Math.cos(a), Math.sin(a), w.r[2] * Math.cos(a)], uv: [a, t] }; }); for (const e of [-1, 1]) B.quad('er', w.F(e * R, h0 - .1, .14), w.F(e * R, h0 - .1, ts(h0)), w.F(e * R, y, ts(y) - .05), w.F(e * R, y, .14), w.r.map(q => q * e), Q);
    B.patch('ed', n, 1, (q, j) => { const a = PI * q, k = lerp(R, r, j); return { p: w.F(k * Math.cos(a), y + k * Math.sin(a) * .98, .14), n: w.n }; }); B.patch('ed', n, 1, (q, j) => { const a = PI * q; return { p: w.F(r * Math.cos(a), y + r * Math.sin(a) * .98, lerp(.14, 0, j)), n: [-w.r[0] * Math.cos(a), -Math.sin(a), -w.r[2] * Math.cos(a)] }; }); flat(B, 'ed', w, -R, R, h0 - .1, y + .001, .14); B.plate('egl', w.F, [[-r - .01, y], ...Array.from({ length: n + 1 }, (_, i) => [-(r + .01) * Math.cos(PI * i / n), y + (r + .01) * Math.sin(PI * i / n) * .98])], -.01, 0, { flat: 1 }); B.quad('ed', w.F(-r, y, .14), w.F(r, y, .14), w.F(r, y, 0), w.F(-r, y, 0), [0, 1, 0], Q);
    for (const x of [-.4, 0, .4]) flat(B, 'eo', w, x - .025, x + .025, y, y + Math.sqrt(r * r - x * x) * .98, .03); flat(B, 'eo', w, -.70, .70, y + .36, y + .41, .03);
  }
}
/* кирпичные трубы: оштукатурены, наверху уступы и железная крышка. pl: лист на стойках от дождя */
const CH = [['w', 19.5, -6.55, 1.05, 1.5, 20.75], ['w', 33.0, -5.65, .95, .95, 19.95], ['w', 34.0, -7.7, 1.25, 1.2, 20.65], ['w', 12.1, -8.4, 1.1, 1.0, 21.0], ['w', 13.5, -9.3, 1.1, 1.0, 21.0], ['w', 18.4, -14.6, 1.0, 1.0, 20.2, 1], ['w', 20.9, -12.5, 1.0, .95, 20.3], ['w', 26.4, -14.4, 1.3, 1.1, 21.0, 1], ['w', 27.9, -12.2, 1.9, 1.2, 21.4], ['w', 6.9, -11.8, 1.4, .95, 20.4, 1], ['w', 3.5, -12.4, 1.2, 1.1, 20.6],
  ['s', 3.1, -7.3, .95, 1.0, 20.4], ['s', 7.2, -7.95, 1.3, 1.1, 20.85], ['s', 2.9, -3.2, .95, .95, 19.15], ['s', 4.5, -2.0, .75, .75, 19.25], ['s', 12.6, -6.4, 1.5, 1.0, 20.6], ['s', 16.4, -8.1, 1.2, 1.1, 21.0], ['s', 21.4, -9.8, 1.7, 1.0, 21.4, 1]];
/* высота кровли в точке крыла: самый низкий из скатов */
const roofH = (k, s, t) => Math.min(hr(t), EH + (t + IE) * (RH - EH) / (IE + RT), k === 'w' ? EH + (s + EV) * slp : EH + (SE + EV - s) * slp);
function chimneys(B) {
  for (const [k, s, t, a, b, H, pl] of CH) { const f = k === 'w' ? FW : FS, w = at(f, s, t), A = a / 2, D = b / 2, h = Math.min(...[-A, A].flatMap(x => [-D, D].map(z => roofH(k, s + x, t + z)))) - .15, c = (g, y0, y1, m = 'ed', no = '') => cube(B, m, w, -A - g, A + g, y0, y1, -D - g, D + g, no); c(0, h, H - .34, 'ed', 'bt'); c(.05, H - .62, H - .54); c(.07, H - .34, H - .22); c(.13, H - .22, H - .07); c(.17, H - .07, H - .02, 'eb'); c(.02, H - .02, H + .03, 'eb', 'b');
    if (pl) { for (const x of [-1, 1]) for (const z of [-1, 1]) { const p = w.F(x * A * .8, H, z * D * .7), q = w.F(x * A * .8, H + .52, z * D * .7); B.rod('ei', p, q, .018, 4); } const E = [[-A - .22, D + .2], [A + .22, D + .2], [A + .22, -D - .2], [-A - .22, -D - .2]].map(([x, z]) => w.F(x, H + .46, z)), r = [w.F(-A * .28, H + .84, 0), w.F(A * .28, H + .84, 0)]; for (const g of [1, -1]) { const y = g > 0 ? 0 : -.02, V = q => [q[0], q[1] + y, q[2]]; [[0, 1, r[1], r[0]], [1, 2, r[1], r[1]], [2, 3, r[0], r[1]], [3, 0, r[0], r[0]]].forEach(([i, j, x, z]) => B.quad('er', V(E[i]), V(E[j]), V(x), V(z), [0, g, 0], Q)); } } }
  /* от трубы к свесу: полукруглый кожух и низкий гребень, обитые кровельным железом. На снимке с Ивана Великого (PastVu 14856) они тёмные, как вся крыша */
  { const w = at(FW, 19.35, 0), t0 = -5.83, t1 = -4.55, r = .33, y = hr(t1) + .30, a = .30, z1 = -.25, top = t => hr(t) + lerp(.05, .24, (t - z1) / (t1 - z1)), F = (x, h, t) => w.F(x, h, t);
    B.patch('er', 12, 2, (q, j) => { const f = PI * q, t = lerp(t1, t0, j); return { p: F(r * Math.cos(f), y + r * Math.sin(f), t), n: [w.r[0] * Math.cos(f), Math.sin(f), w.r[2] * Math.cos(f)], uv: [f * r, t] }; }); for (const g of [-1, 1]) B.quad('er', F(g * r, hr(t1) - .08, t1), F(g * r, hr(t0) - .08, t0), F(g * r, Math.max(y, hr(t0) - .06), t0), F(g * r, y, t1), w.r.map(q => q * g), { seg: 1 });
    B.plate('er', w.F, [[r, hr(t1) - .08], ...Array.from({ length: 13 }, (_, i) => [r * Math.cos(PI * i / 12), y + r * Math.sin(PI * i / 12)]), [-r, hr(t1) - .08]], t1 - .02, t1, { flat: 1 }); strip(B, 'er', at(w, 0, t1), Array.from({ length: 13 }, (_, i) => [(r - .02) * Math.cos(PI * i / 12), y + (r - .02) * Math.sin(PI * i / 12)]), .05, .03);
    const sl = [0, 1, 0].map((q, i) => q * .93 + w.n[i] * .36); B.quad('er', F(-a, top(t1), t1), F(a, top(t1), t1), F(a, top(z1), z1), F(-a, top(z1), z1), sl, { seg: 1 }); for (const g of [-1, 1]) B.quad('er', F(g * a, hr(t1) - .08, t1), F(g * a, hr(z1) - .08, z1), F(g * a, top(z1), z1), F(g * a, top(t1), t1), w.r.map(q => q * g), { seg: 1 }); B.quad('er', F(-a, hr(z1) - .08, z1), F(a, hr(z1) - .08, z1), F(a, top(z1), z1), F(-a, top(z1), z1), w.n, Q); for (const g of [-1, 1]) B.quad('er', F(g * a - .012, top(t1) + .03, t1), F(g * a + .012, top(t1) + .03, t1), F(g * a + .012, top(z1) + .03, z1), F(g * a - .012, top(z1) + .03, z1), sl, { seg: 60 }); }
}
/* водосточные трубы в углах у скругления и слив с балкона */
function pipes(B) {
  for (const [w, x, g] of [[FW, sT + .55, 1], [FS, sU - .55, -1]]) { const p = (a, t, h) => w.F(x + g * a, h, t), T0 = (V, r) => B.tube('ec', V, r, 9, { mouth: 'en' }), A = .07; T0([p(A, .60, 15.40), p(A, .60, 15.22), p(A, .17, 14.86), p(A, .17, 11.18)], .075); const c = p(A, .60, 0); B.lathe('ec', c[0], c[2], [[.08, G + 15.18], [.17, G + 15.36], [.17, G + 15.42]], 10, Q); for (const h of [11.14, 9.52]) { const q = p(A, .17, 0); B.lathe('ec', q[0], q[2], [[.075, G + h], [.12, G + h + .01], [.12, G + h + .05], [.075, G + h + .06]], 10, Q); } T0([p(A, .17, 11.18), p(A, .17, 2.12), p(-.19, .22, 1.70), p(-.19, .22, .66), p(-.19, .40, .44)], .075); for (const h of [13.2, 8.0, 5.2, 2.6]) { const q = p(A, .17, 0); B.lathe('ec', q[0], q[2], [[.076, G + h], [.095, G + h + .01], [.095, G + h + .05], [.076, G + h + .06]], 10, Q); } }
  { const a = pol(9.6, R0 + .17), b = pol(9.6, R0 + .34); B.tube('ec', [P(...a, 9.66), P(...a, 1.86), P(...b, 1.60), P(...pol(9.6, R0 + .46), 1.52)], .06, 8, { mouth: 'en' }); }
}

/* ---------------------------------------------- двор и торцы: снимков нет, сделаны просто */
function court(B) {
  const wall = (w, l, X, cut = []) => {
    const K = X.filter(x => !cut.includes(x)); sheet(B, 'ew', w, 0, l, 0, 15.2, K.flatMap(x => [[x - .60, x + .60, 1.95, 3.85], [x - .60, x + .60, 5.95, 8.45], [x - .60, x + .60, 11.80, 13.70]]), 0, 1.8); bar(B, 'ed', w, 0, l, 0, 1.0, .08, 'b'); for (const x of K) { const q = at(w, x); for (const [a, b, k] of [[1.95, 3.85, .35], [5.95, 8.45, .27], [11.80, 13.70, .30]]) { win(B, q, .60, a, b, k, .22); frame(B, q, .60, a, b, .11, .05); } } };
  const spread = (l, n) => Array.from({ length: n }, (_, i) => l * (i + .5) / n); wall(YW, SI, spread(SI, 8)); wall(YS, SE - UI, spread(SE - UI, 7));
  const YB = [[0, 9.6], [.10, 9.66], [.10, 9.86], [.16, 9.92], [0, 9.98]], YC = [[0, 14.86], [.08, 14.90], [.08, 15.06], [.30, 15.16], [.42, 15.30], [.49, 15.44], [.49, EH]]; for (const [w, l, k0, k1, c0, c1] of [[YW, SI, -1, 1, -1, 0], [YS, SE - UI, 0, -1, 0, -1]]) { mold(B, 'ed', w, 0, l, YB, k0, k1); mold(B, 'ed', w, 0, l, YC, c0, c1); }
  /* торцы: северный прячется за шатром перехода, восточный за пристройкой. Карнизы заворачивают с фасадов */
  for (const [w, X, k] of [[WN, [16.4], 0], [WE, spread(DEP, 6), 1]]) {
    sheet(B, 'ew', w, 0, DEP + (k ? 0 : RZ), 0, 15.2, X.flatMap(x => [...(k && x < 5 ? [] : [[x - .60, x + .60, 1.95, 3.85]]), [x - .60, x + .60, 5.95, 8.45], [x - .60, x + .60, 11.80, 13.70]]).filter(q => k || q[2] > 9), 0, 1.8); for (const x of X) { const q = at(w, x); for (const [a, b, e] of [[1.95, 3.85, .35], [5.95, 8.45, .27], [11.80, 13.70, .30]]) if ((k || a > 9) && !(k && x < 5 && a < 2)) { win(B, q, .60, a, b, e, .22); frame(B, q, .60, a, b, .11, .05); } }
    const u0 = k ? -RZ : 0, u1 = k ? DEP : DEP + RZ, UT = 9.2; if (k) sheet(B, 'ew', w, -RZ, 0, 0, 15.2, [], 0, 1.8);
    /* свес над двором уже: большой карниз выходит за угол стены до дворового и закрыт с торца */
    if (k) { mold(B, 'ed', w, u0, DEP + .16, ARCH, 1, 0); for (const [m, V] of [['ed', MID], ['et', MCAP], ['ed', TARC]]) mold(B, m, w, u0, DEP, V, 1, 0); mold(B, 'ed', w, u0, DEP + .49, TBED, 1, 0); back(B, 'ed', w, DEP, DEP + .49, 14.88, EH, 0); mold(B, 'ed', w, u0, DEP + .08, [[.10, 0], [.10, 1.20], [.04, 1.27], [0, 1.29]], 1, 0); }
    else { for (const [m, V] of [['ed', ARCH], ['ed', MID], ['et', MCAP], ['ed', TARC]]) mold(B, m, w, UT, u1, V, 0, 1); mold(B, 'ed', w, -.49, u1, TBED, 0, 1); back(B, 'ed', w, -.49, 0, 14.88, EH, 0); mold(B, 'ed', w, UT, u1, [[.10, 0], [.10, 1.20], [.04, 1.27], [0, 1.29]], 0, 1); mold(B, 'ed', w, 0, 2.4, YB, 1, 0); bar(B, 'ed', w, -.08, 2.4, 0, 1.0, .08, 'b'); }
    const n = Math.round((u1 - u0) / .89); for (let i = 0; i < n; i++) { const x = lerp(u0 + .35, u1 - .35, i / (n - 1)); if (!k && x < DEP - 8.4) continue; bracket(B, at(w, x)); mutule(B, at(w, x)); }
  }
}

/* ------------------------------------------ пристройка с навесом и палисадник до Вознесенского монастыря */
const EA = SE + 3.95, TF = .10, TG = 1.15;      // конец пристройки, её лицо вровень с дворцом, а решётка сада вынесена на метр вперёд (снимки 1884 и 1902 годов)
/* подъезд: навес по снимкам 1884 года, 1902 года (PastVu 475579) и по трём снимкам А. И. Савельева в «Искрах» 1911 года: свод из кровельного железа, гнутый карниз, сквозной поясок из колец, два чугунных столба с кронштейнами, подвески по углам и шишка над аркой */
const DW2 = .74, DY = .30, DS2 = 2.42, CNP = { p: .92, T: 2.50, post: 1.70, y0: 3.14, y1: 3.26, y2: 3.48, W: 1.10, rise: .43 };
function annex(B) {
  const w = wl(sp(SE, TF), sp(EA, TF)), l = w.l, e = wl(sp(EA, TF), sp(EA, -6.2)), n = wl(sp(EA, -6.2), sp(SE, -6.2)), c = l / 2, hw = DW2, y0 = DY, ys = DS2, D = .30, T = -.25, H = 4.55;
  const arc2 = (r, yc = ys, f0 = PI / 2, m = 16) => Array.from({ length: m + 1 }, (_, i) => { const f = f0 * (2 * i / m - 1); return [c + r * Math.sin(f), yc + r * Math.cos(f)]; });
  /* стена и портал */
  sheet(B, 'ew', w, 0, l, 0, 5.9, [[c - hw, c + hw, 0, ys + hw]], 0, 1.2); vault(B, 'ew', w, c, hw, y0, ys, D, { in: 'ed', n: 16, sill: 0 });
  strip(B, 'ed', w, [[c - hw - .09, y0], [c - hw - .09, ys], ...arc2(hw + .09).slice(1, -1), [c + hw + .09, ys], [c + hw + .09, y0]], .18, .07); strip(B, 'ed', w, [[c - hw - .155, y0], [c - hw - .155, ys], ...arc2(hw + .155).slice(1, -1), [c + hw + .155, ys], [c + hw + .155, y0]], .05, .11);
  for (const g of [-1, 1]) { const x = c + g * (hw + .09); bar(B, 'ed', w, x - .13, x + .13, ys - .09, ys + .03, .13); bar(B, 'ed', w, x - .115, x + .115, y0, y0 + .30, .10, 'b'); }
  B.plate('ed', w.F, [[c - .075, ys + hw - .02], [c + .075, ys + hw - .02], [c + .12, ys + hw + .27], [c - .12, ys + hw + .27]], 0, .16, {});
  /* двери: филёнки внизу, стекло вверху, над ними полукруглое окно с лучами */
  const R1 = (m, x0, x1, a, b, t, no = '') => bar(B, m, w, Math.min(x0, x1), Math.max(x0, x1), a, b, T + t, no, T), yt = ys - .10;
  under(B, 'egl', w, arc2(hw), ys, T); { const V = arc2(hw + .01), U = arc2(hw - .08); ribbon(B, 'ek', w, U, V, T + .06); lip(B, 'ek', w, U, T, T + .06, -1); const v = arc2(.27), u = arc2(.22); ribbon(B, 'ek', w, u, v, T + .05); lip(B, 'ek', w, v, T, T + .05, 1); lip(B, 'ek', w, u, T, T + .05, -1); for (const f of [-1.05, -.52, 0, .52, 1.05]) strip(B, 'ek', w, [[c + .25 * Math.sin(f), ys + .25 * Math.cos(f)], [c + (hw - .06) * Math.sin(f), ys + (hw - .06) * Math.cos(f)]], .035, T + .045, { t0: T }); }
  R1('ek', c - hw, c + hw, yt, ys + .03, .09); flat(B, 'ek', w, c - hw, c + hw, y0, y0 + 1.0, T, { seg: 1.2 });
  for (const g of [-1, 1]) {
    const X = q => c + g * q, a = .015, z = hw, q0 = y0 + .02; R1('ek', X(a), X(a + .10), q0, yt, .05); R1('ek', X(z - .11), X(z), q0, yt, .05); for (const [y1, y2] of [[q0, y0 + .20], [y0 + .80, y0 + .96], [yt - .12, yt]]) R1('ek', X(a + .10), X(z - .11), y1, y2, .05, 'lr');
    R1('ek', X(a + .15), X(z - .16), y0 + .26, y0 + .74, .022); R1('ek', X(a + .20), X(z - .21), y0 + .32, y0 + .68, .045); flat(B, 'egl', w, Math.min(X(a + .10), X(z - .11)), Math.max(X(a + .10), X(z - .11)), y0 + .96, yt - .12, T + .012, { seg: 60, uv: 1 }); const m = a + .10 + (z - .21 - a) / 2; R1('ek', X(m - .014), X(m + .014), y0 + .96, yt - .12, .035, 'tb'); for (const y of [y0 + 1.27, y0 + 1.58]) R1('ek', X(a + .10), X(z - .11), y - .014, y + .014, .035, 'lr');
    R1('et', X(a + .035), X(a + .07), y0 + .82, y0 + 1.06, .062); { const p = w.F(X(a + .052), y0 + .94, T + .10); B.ball('et', ...p, .026, 8); }
  }
  R1('ek', c - .022, c + .022, y0 + .02, yt, .075);
  /* площадка и ступень из белого камня */
  cube(B, 'es', w, c - 1.02, c + 1.02, .15, y0, -D - .02, .92, 'b'); cube(B, 'es', w, c - 1.34, c + 1.34, 0, .15, 0, 1.26, 'b');
  /* другие стены */
  sheet(B, 'ew', e, 0, e.l, 0, 5.9, [[2.4, 3.5, 1.7, 3.4]], 0, 1.6); { const q = at(e, 2.95); win(B, q, .55, 1.7, 3.4, .3); frame(B, q, .55, 1.7, 3.4, .11, .05); } sheet(B, 'ew', n, 0, n.l, 0, 5.9, [], 0, 1.6);
  /* карниз, аттик, цоколь с разрывом у двери */
  const ledge = [[0, H - .55], [.06, H - .53], [.06, H - .30], [.12, H - .26], [.12, H - .16], [.34, H - .10], [.34, H + .02], [.40, H + .10], [0, H + .16]], top = [[0, 5.72], [.05, 5.74], [.14, 5.80], [.14, 5.92], [-.20, 5.95]], base = [[.10, 0], [.10, .62], [0, .68]]; for (const [f, k0, k1] of [[w, 0, 1], [e, 1, 1], [n, 1, 0]]) { mold(B, 'ed', f, 0, f.l, ledge, k0, k1); mold(B, 'ed', f, 0, f.l, top, k0, k1); if (f !== w) mold(B, 'ed', f, 0, f.l, base, k0, k1); } mold(B, 'ed', w, 0, c - hw - .20, base, 0, 0); mold(B, 'ed', w, c + hw + .20, l, base, 0, 1);
  /* лопатки по краям с кронштейнами под карнизом */
  for (const [a, b] of [[0, .40], [l - .40, l]]) { pil(B, w, a, b, .68, H - .53, .06, a ? 'r' : 'l', 'ew'); bar(B, 'ed', w, a, b + (a ? .10 : 0), .66, .90, .10, 'b'); const x = (a + b) / 2; B.plate('ed', (z, h, q) => w.F(x + q, h, z), [[0, 3.62], [.10, 3.62], [.12, 3.72], [.17, 3.82], [.25, 3.92], [.31, 4.02], [.33, 4.16], [.33, H - .13], [0, H - .13]], -.13, .13, {}); bar(B, 'ed', w, x - .17, x + .17, 3.54, 3.62, .12); bar(B, 'ew', w, a, b, H + .16, 5.72, .05, 'tb'); }
  strip(B, 'ed', w, [[.52, 4.90], [.52, 5.54], [l - .52, 5.54], [l - .52, 4.90]], .07, .04, { loop: 1 }); for (const g of [-1, 1]) { const q = at(w, c + g * .69); swag(B, q, .50, 5.42, .24, .09, .07, 10); for (const k of [-1, 1]) { bar(B, 'ed', q, Math.min(k * .47, k * .55), Math.max(k * .47, k * .55), 5.10, 5.46, .05); disc(B, 'ed', q, k * .51, 5.44, .055, 0, .075, 8); } } bow(B, at(w, c), 5.36, 1.2, .06);
  { const F = (q, t) => P(...sp(q, t), 5.93); B.quad('er', F(SE, TF - .15), F(EA - .15, TF - .15), F(EA - .15, -6.05), F(SE, -6.05), [0, 1, 0], { seg: 2.5 }); }
  canopy(B, w, c);
}
function canopy(B, w, c) {
  const { p, T: L, post, y0, y1, y2, W, rise } = CNP, I = 'eu', F = (x, h, t) => w.F(c + x, h, t), v = { ...w, F }, pt = (x, t) => sp(SE + c + x, TF + t), X = p + .06, R = (W * W + rise * rise) / 2 / rise, yc = y2 + rise - R;
  const V = (r, q = y2, m = 20) => { const f0 = Math.acos(Math.max(-1, Math.min(1, (q - yc) / r))); return Array.from({ length: m + 1 }, (_, i) => { const f = f0 * (2 * i / m - 1); return [r * Math.sin(f), yc + r * Math.cos(f)]; }); };
  /* балки и карниз с трёх сторон */
  const prof = [[0, y1], [0, y1 + .075], [.018, y1 + .08], [.018, y1 + .10], [.035, y1 + .105], [.06, y1 + .125], [.10, y1 + .16], [.14, y1 + .18], [.155, y1 + .185], [.155, y1 + .21], [.17, y2 - .005], [.17, y2 + .006], [-.10, y2 + .006]], WW = wl(pt(-X, 0), pt(-X, L)), WF = wl(pt(-X, L), pt(X, L)), WX = wl(pt(X, L), pt(X, 0));
  mold(B, I, WW, 0, WW.l, prof, 0, 1); mold(B, I, WF, 0, WF.l, prof, 1, 1); mold(B, I, WX, 0, WX.l, prof, 1, 0); for (const g of [-1, 1]) cube(B, I, v, Math.min(g * (X - .12), g * (X - .004)), Math.max(g * (X - .12), g * (X - .004)), y1, y2, 0, L - .004, 'k'); cube(B, I, v, -X + .12, X - .12, y1, y2, L - .12, L - .004, 'lr'); cube(B, I, v, -X + .12, X - .12, y1, y1 + .10, post - .05, post + .05, 'lr');
  /* сквозной поясок из колец */
  const uv = d => [[0, 0], [d / .52, 0], [d / .52, 1], [0, 1]], net = (P0, P1, n, d) => B.quad('ev', F(P0[0], y0, P0[1]), F(P1[0], y0, P1[1]), F(P1[0], y1 + .01, P1[1]), F(P0[0], y1 + .01, P0[1]), n, { seg: 60, uv: uv(d) }); for (const g of [-1, 1]) net([g * p, 0], [g * p, L - .06], w.r.map(q => q * g), L - .06); net([-p, L - .06], [p, L - .06], w.n, 2 * p); net([-p, post], [p, post], w.n, 2 * p);
  /* свод: железо сверху, обшивка снизу */
  for (const [m, r, k] of [[I, R + .012, 1], ['ep', R - .02, -1]]) { const U = V(r); B.patch(m, 20, 4, (q, j) => { const [x, h] = U[Math.round(q * 20)], a = x / r, b = (h - yc) / r; return { p: F(x, h, L * j), n: [w.r[0] * a * k, b * k, w.r[2] * a * k], uv: [q * 2.2, L * j] }; }); }
  /* передняя арка: широкая полоса с двумя валиками, за ней железный щит с тонкой дугой */
  const o = V(R + .05), i = V(R - .07), z0 = L - .03, z1 = L + .13; lip(B, I, v, o, z0, z1, 1); for (const z of [z0, z1 - .022]) { lip(B, I, v, V(R + .068), z, z + .022, 1); ribbon(B, I, v, V(R + .04), V(R + .068), z + .022); ribbon(B, I, { ...v, n: neg(w.n) }, V(R + .04), V(R + .068), z); } ribbon(B, I, v, i, V(R + .055), z1); ribbon(B, I, { ...v, n: neg(w.n) }, V(R + .008), V(R + .055), z0); lip(B, I, v, i, L + .02, z1, -1); under(B, I, v, V(R - .06), y2, L + .03); ribbon(B, I, v, V(R - .165), V(R - .14), L + .042); lip(B, I, v, V(R - .14), L + .03, L + .042, 1); lip(B, I, v, V(R - .165), L + .03, L + .042, -1);
  const tur = (x, t, prof, n = 12) => { const q = F(x, 0, t); B.lathe(I, q[0], q[2], prof.map(([r, h]) => [r, G + h]), n, { smooth: 1, seg: 9 }); }, yk = y2 + rise + .03; tur(0, L + .05, [[.075, yk - .03], [.075, yk + .025], [.050, yk + .035], [.046, yk + .05], [.068, yk + .078], [.074, yk + .105], [.060, yk + .150], [.030, yk + .195], [.001, yk + .225]]);
  /* подвески по передним углам */
  for (const g of [-1, 1]) { const q = { ...v, F: (a, h, t) => F(g * p + a, h, L - .06 + t) }; cube(B, I, q, -.07, .07, 3.115, y1 + .02, -.07, .07, 't'); tur(g * p, L - .06, [[.001, 2.835], [.012, 2.85], [.022, 2.875], [.052, 2.895], [.055, 2.91], [.022, 2.93], [.032, 2.945], [.075, 2.97], [.094, 3.005], [.088, 3.045], [.052, 3.08], [.048, 3.095], [.066, 3.105], [.066, 3.12]]); }
  /* кронштейн из листа с завитками: dx, dt направление от опоры. Нижний конец в столбе или стене, верхний в балке */
  const BR = [[-.01, 2.775], [.045, 2.785], [.085, 2.815], [.112, 2.865], [.115, 2.925], [.135, 2.985], [.19, 3.03], [.255, 3.065], [.30, 3.115], [.315, 3.19], [.315, y1 + .012], [-.01, y1 + .012]], brace = (x, t, dx, dt, a0, drop = 1) => {
    const f = (a, h, q) => F(x + dx * (a0 + a) - dt * q, h, t + dt * (a0 + a) + dx * q); B.plate(I, (a, h, q) => f(a, h, q), BR, -.020, .020, {}); for (const [a, h, r] of [[.055, 2.875, .042], [.225, 3.135, .062], [.07, 3.09, .046]]) for (const k of [-1, 1]) B.plate(I, (y, z, q) => f(a + y, h + z, q), Array.from({ length: 12 }, (_, n) => [r * Math.cos(n / 12 * TAU), r * Math.sin(n / 12 * TAU)]), k < 0 ? -.034 : .012, k < 0 ? -.012 : .034, {});
    if (drop) tur(x + dx * (a0 + .085), t + dt * (a0 + .085), [[.001, 2.655], [.010, 2.668], [.020, 2.688], [.010, 2.704], [.022, 2.718], [.038, 2.742], [.034, 2.770], [.016, 2.792], [.016, 2.835]], 10); };
  for (const g of [-1, 1]) {
    const q = { ...v, F: (a, h, t) => F(g * p + a, h, post + t) }; cube(B, I, q, -.13, .13, -.02, .15, -.13, .13, 'b'); cube(B, I, q, -.105, .105, .15, .22, -.105, .105, 'b'); tur(g * p, post, [[.098, .22], [.098, .25], [.078, .29], [.072, .35], [.067, .90], [.060, 2.50], [.077, 2.51], [.087, 2.53], [.087, 2.55], [.068, 2.565], [.068, 2.585], [.090, 2.60], [.090, 2.63], [.066, 2.65], [.062, 2.72], [.080, 2.735], [.080, 2.76], [.060, 2.775], [.062, 2.92], [.078, 3.05], [.100, 3.13], [.100, 3.165]], 14); cube(B, I, q, -.112, .112, 3.16, y1 + .02, -.112, .112, 't');
    brace(g * p, post, 0, 1, .055); brace(g * p, post, 0, -1, .055); brace(g * p, post, -g, 0, .055); brace(g * p, 0, 0, 1, -.01, 0);
  }
}
/* ступени для ходьбы: два низких камня */
export function steps() { const w = wl(sp(SE, TF), sp(EA, TF)), c = w.l / 2, p = [], i = []; for (const [a, b, t, h] of [[-1.34, 1.34, 1.26, .15], [-1.02, 1.02, .92, .30]]) { const k = p.length / 3; for (const y of [-.05, h]) for (const [x, z] of [[a, -.3], [b, -.3], [b, t], [a, t]]) p.push(...w.F(c + x, y, z)); for (const f of [[4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]]) i.push(...f.map(q => q + k)); } return { attributes: { position: { array: Float32Array.from(p) } }, index: { array: Uint32Array.from(i) }, at: w.F(c, 0, 1) }; }
const GP = [10.47, 16.70].map(q => [SE + q - .49, SE + q + .49]), FE = SE + 23.2;      // столбы ворот и конец решётки
function garden(B) {
  const w = wl(sp(0, TG), sp(1, TG)), y0 = .72, y1 = 3.75;
  for (const [a, b] of [[EA + .45, GP[0][0]], [GP[1][1], FE]]) { cube(B, 'ed', w, a, b, 0, y0 - .1, -.45, 0, 'blr'); cube(B, 'ed', w, a, b, y0 - .1, y0, -.51, .06, 'lr'); grille(B, at(w, 0, -.22), a - (a < GP[0][0] ? .22 : 0), b, y0, y1, 3); }
  /* от угла пристройки решётка сначала выходит вперёд */
  { const z = TF - TG - .02, q = wl(sp(EA + .23, TF), sp(EA + .23, TG)); cube(B, 'ed', w, EA, EA + .45, 0, y0 - .1, z, 0, 'bk'); cube(B, 'ed', w, EA - .02, EA + .51, y0 - .1, y0, z, .06, 'k'); grille(B, q, .02, TG - TF - .22, y0, y1, 1); }
  for (const [a, b] of GP) { const c = (a + b) / 2, h = (b - a) / 2, q = at(w, c, -h), k = (g, a0, a1, m = 'ed', no = '') => cube(B, m, q, -h - g, h + g, a0, a1, -h - g, h + g, no); k(.10, 0, .80, 'ed', 'b'); k(.05, .80, .90); k(0, .90, 3.95, 'ed', 'bt'); k(.05, 3.62, 3.70); k(.06, 3.95, 4.08); k(.14, 4.08, 4.20); k(.24, 4.20, 4.38); k(.10, 4.38, 4.56); strip(B, 'ed', at(q, 0, h), [[-h + .16, 1.10], [-h + .16, 3.40], [h - .16, 3.40], [h - .16, 1.10]], .05, .03, { loop: 1 });
    const p = q.F(0, 0, 0); B.lathe('ed', p[0], p[2], [[.34, G + 4.56], [.34, G + 4.66], [.16, G + 4.74], [.11, G + 4.90], [.17, G + 5.0], [.20, G + 5.06], [.40, G + 5.24], [.50, G + 5.46], [.52, G + 5.62], [.44, G + 5.74], [.47, G + 5.84], [.58, G + 5.92], [.58, G + 5.98], [.30, G + 6.04], [.12, G + 6.20], [.13, G + 6.30], [.001, G + 6.40]], 16, { smooth: 1, seg: 9 }); }
  { const a = GP[0][1], b = GP[1][0], m = (a + b) / 2; for (const [p, q] of [[a + .06, m - .02], [m + .02, b - .06]]) grille(B, at(w, 0, -.35), p, q, .12, y1 - .1, 2); }
  /* поворот решётки в сад у корпуса монастыря */
  { const c = FE + .05, q = at(w, c, -.22); cube(B, 'ed', q, 0, .5, 0, 4.0, -.25, .25, 'b'); cube(B, 'ed', q, -.08, .58, 4.0, 4.16, -.33, .33); }
}
/* железная решётка: стойки, прутья с пиками, пояса */
function grille(B, w, a, b, y0, y1, n) {
  const l = b - a, m = Math.round(l / .155), bars = (x, t, h0, h1) => { flat(B, 'ei', w, x - t, x + t, h0, h1, 0); }; for (let i = 0; i <= m; i++) { const x = a + l * i / m; bars(x, .012, y0, y1); B.quad('ei', w.F(x - .03, y1, 0), w.F(x, y1 - .04, 0), w.F(x + .03, y1, 0), w.F(x, y1 + .14, 0), w.n, Q); }
  for (const y of [y0 + .10, y0 + .55, lerp(y0, y1, .58), y1 - .22]) cube(B, 'ei', w, a, b, y, y + .04, -.02, .02, 'lr'); for (let i = 0; i <= n; i++) { const x = lerp(a + .04, b - .04, i / n); cube(B, 'ei', w, x - .035, x + .035, y0, y1 + .10, -.035, .035); }
}
const PARTS = [west, street, crown, corner, balcony, roof, parapet, dormers, chimneys, pipes, court, annex, garden]; export const parts = Object.fromEntries(PARTS.map(f => [f.name, f]));
export function complex(B) { for (const f of PARTS) f(B); }

/* ------------------------------------------------------------ картинки */
/* подзор навеса: полоса с рядом круглых просветов и городками снизу */
const lace = q => texture(canvas(256, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#d8d3c6'; x.fillRect(0, 0, w, h * .72); for (let i = 0; i < 8; i++) { x.beginPath(); x.arc((i + .5) * w / 8, h * .70, w / 17, 0, 7); x.fill(); } x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (let i = 0; i < 8; i++) { x.beginPath(); x.ellipse((i + .5) * w / 8, h * .40, w / 30, h * .20, 0, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over'; }, q));
/* сквозной поясок навеса: кольца между двумя планками и дужки, 13 см шаг */
const CAST = '#454340', rings = q => texture(canvas(256, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = x.strokeStyle = CAST; x.fillRect(0, 0, w, 9); x.fillRect(0, h - 10, w, 10); x.lineWidth = 6.5; for (let i = 0; i < 4; i++) { const c = (i + .5) * w / 4; x.beginPath(); x.arc(c, h / 2, 17.5, 0, 7); x.stroke(); } for (let i = 0; i <= 4; i++) { const c = i * w / 4; x.beginPath(); x.arc(c, 2, 14, 0, 7); x.fill(); x.beginPath(); x.arc(c, h - 2, 14, 0, 7); x.fill(); } }, q));
/* мрамор с надписью. Текст и правописание по телеграмме в «Кавказе», «Сибирской жизни» и «Финляндской газете» от 19 апреля 1911 года, разбивка на строки, их ширина и высота букв по снимку в «Искрах» */
const LINES = [['ЦАРЬ-ОСВОБОДИТЕЛЬ', 7.84, 1.17, .137], ['ИМПЕРАТОРЪ', 7.52, .82, .137], ['АЛЕКСАНДРЪ НИКОЛАЕВИЧЪ', 7.22, 1.39, .137], ['РОДИЛСЯ', 6.95, .46, .102], ['ВЪ ЭТОМЪ ДВОРЦѢ', 6.785, .92, .102], ['17 АПРѢЛЯ 1818 Г.', 6.60, .78, .102]];
const marble = q => texture(canvas(1024, Math.round(1024 * (DOSKA.y1 - DOSKA.y0) / DOSKA.a / 2), (x, w, h) => {
  const k = w / 2 / DOSKA.a, Y = y => (DOSKA.y1 - y) * k; x.fillStyle = '#efece4'; x.fillRect(0, 0, w, h); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; x.lineCap = 'round'; for (let i = 0; i < 34; i++) { x.strokeStyle = `rgba(${i % 3 ? '150,150,154' : '176,166,146'},${.05 + r() * .09})`; x.lineWidth = 1 + r() * 9; let a = r() * w, b = r() * h; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 6; j++) { a += (r() - .35) * 170; b += (r() - .3) * 150; x.lineTo(a, b); } x.stroke(); }
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; for (const [t, y, m, c] of LINES) { const z = 200; x.font = `700 ${z}px "Old Standard TT",Georgia,"Times New Roman",serif`; const d = x.measureText('Н'), cap = d.actualBoundingBoxAscent || z * .68, sy = c * k / cap, sx = m * k / x.measureText(t).width; for (const [o, f] of [[2.2, 'rgba(255,255,255,.9)'], [0, '#6b5433']]) { x.save(); x.translate(w / 2 + o * .4, Y(y - c / 2) + o); x.scale(sx, sy); x.fillStyle = f; x.fillText(t, 0, 0); x.restore(); } }
  x.fillStyle = '#6b5433'; for (const a of [-1, 1]) for (const b of [-1, 1]) { x.beginPath(); x.arc(w / 2 + a * .026 * k, Y(8.16) + b * .026 * k, .015 * k, 0, 7); x.fill(); }
}, q));
/* окно изнутри: тёмная комната, светлые занавеси по бокам и присборенный ламбрекен сверху, как на снимках с Ивана Великого */
const panes = q => { const t = texture(canvas(128, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5c666c'); g.addColorStop(.35, '#3f484e'); g.addColorStop(1, '#4e585e'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (const e of [0, 1]) { x.save(); if (e) { x.translate(w, 0); x.scale(-1, 1); } const c = x.createLinearGradient(0, 0, w * .32, 0); c.addColorStop(0, 'rgba(214,206,188,.62)'); c.addColorStop(.7, 'rgba(196,188,170,.40)'); c.addColorStop(1, 'rgba(190,182,164,.10)'); x.fillStyle = c; x.beginPath(); x.moveTo(0, h * .10); x.lineTo(w * .46, h * .10); x.quadraticCurveTo(w * .36, h * .42, w * .13, h * .62); x.lineTo(w * .16, h); x.lineTo(0, h); x.fill(); x.strokeStyle = 'rgba(60,58,50,.22)'; x.lineWidth = 1.5; for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(w * .09 * i, h * .10); x.quadraticCurveTo(w * .075 * i, h * .42, w * .028 * i, h * .62); x.lineTo(w * .034 * i, h); x.stroke(); } x.restore(); } x.fillStyle = 'rgba(220,212,192,.60)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, h * .10); for (let i = 5; i >= 0; i--) x.quadraticCurveTo(w * (i + .5) / 6, h * .175, w * i / 6, h * .10); x.fill(); }, q)); return t; };

/* -------------------------------------------------------------- сборка */
/* touch: телефон; ao: обёртка материала из app.js */
export async function nik({ touch = false, aniso = 8, ao = m => m } = {}) {
  const rest = () => globalThis.rush ? globalThis.rush() : new Promise(r => setTimeout(r, 10)), q = touch ? .5 : 1, root = new T.Group(), B = new Builder(); root.name = 'nik'; const { BAO = {} } = await import('./nik-ao.js').catch(() => ({}));
  for (const f of PARTS) { f(B); await rest(); } const [pm, pb] = skins.plaster(q); await rest(); const sl = skins.slabs(q), rf = skins.sheets(q); await rest(); const dk = wood('#5a4028', 'rgba(24,14,6,.20)', 'rgba(196,150,100,.12)', 4), lc = lace(q), pn = panes(q), rg = rings(q); await rest(); await Promise.race([document.fonts?.load('700 64px "Old Standard TT"', 'ЦАРЬѢЪ') || 0, new Promise(r => setTimeout(r, 2500))]).catch(() => 0); const mt = marble(q);
  const two = T.DoubleSide, bp = pb ? { bumpMap: pb, bumpScale: 1.2 } : {}, M = { ew: std({ map: pm, color: '#f6dfab', roughness: .93, ...bp }), ey: std({ map: pm, color: '#f7e7c0', roughness: .93, side: two }), ed: std({ color: '#efeadd', roughness: .92, side: two }), es: std({ map: sl, color: '#cfcfca', roughness: .92, side: two }), er: std({ map: rf, color: '#a9c49a', roughness: .74, metalness: .08, side: two }), et: std({ color: '#cdd0c4', roughness: .6, metalness: .2, side: two }), ec: std({ color: '#e6d6ab', roughness: .85, side: two }), ei: std({ color: '#2b2c29', roughness: .62, metalness: .35, side: two }), ep: std({ color: '#d5d1c3', roughness: .7, side: two }), eb: std({ color: '#3c3a34', roughness: .8, metalness: .2, side: two }), eo: std({ color: '#5b3b27', roughness: .62, side: two }), ek: std({ map: dk, roughness: .8, side: two }), en: std({ color: '#14110f', roughness: 1 }), eh: std({ map: lc, roughness: .7, alphaTest: .45, side: two }), ev: std({ map: rg, roughness: .55, metalness: .05, alphaTest: .45, side: two }), eu: std({ color: CAST, roughness: .5, metalness: .05, side: two }), em: std({ map: mt, roughness: .42, side: two }), ez: std({ color: '#5d4a33', roughness: .46, metalness: .55, side: two }), egl: std({ map: pn, color: '#8f979a', roughness: .16, metalness: .25 }) };
  for (const t of [pm, pb, sl, rf, dk, lc, pn, rg, mt]) if (t) t.anisotropy = aniso; const maps = new Set(), dec = c => Uint8Array.from(atob(c), z => z.charCodeAt(0)), WALL = /^(ew|ey|ed)$/;
  for (const [k, g] of Object.entries(B.geometries())) {
    const n = g.attributes.position.count, p = g.attributes.position.array, v = g.attributes.normal.array, m = M[k]; let a = BAO[k] ? dec(BAO[k]) : null; if (a && a.length === (n + 1 >> 1) && n > 1) { const b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = (i & 1 ? a[i >> 1] >> 4 : a[i >> 1] & 15) * 17; a = b; } if (a && a.length !== n) a = null; if (a && k === 'ek') for (let i = 0; i < n; i++) a[i] = Math.max(a[i], 120); g.setAttribute('ao', new T.BufferAttribute(a || new Uint8Array(n).fill(218), 1, true));      // мелочь хранится по полбайта на вершину
    if (WALL.test(k) || k === 'es' || k === 'er') { const c = new Uint8Array(n * 3), wall = WALL.test(k); for (let i = 0; i < n; i++) { const y = p[i * 3 + 1] - G, up = Math.max(0, v[i * 3 + 1]), w = wall ? .14 * Math.exp(-Math.max(0, y) / .45) : 0, d = wall && up > .6 ? .12 * up : 0, f = wall && a ? 1 - a[i] / 255 : 0, z = (1 - w - d) * (wall ? .98 - .22 * f : 1); c[i * 3] = 255 * Math.min(1, z * (1 + .02 * up)); c[i * 3 + 1] = 255 * z * (1 - .08 * w - .02 * up - .012 * f); c[i * 3 + 2] = 255 * z * (1 - .25 * w - .08 * (wall ? up : .4 * up) - .05 * f); } g.setAttribute('color', new T.BufferAttribute(c, 3, true)); m.vertexColors = true; }
    { const c = new Int8Array(n * 3); for (let i = 0; i < n; i++) { const l = Math.hypot(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]) || 1; for (let j = 0; j < 3; j++) c[i * 3 + j] = Math.round(v[i * 3 + j] / l * 127); } g.setAttribute('normal', new T.BufferAttribute(c, 3, true)); }
    if (k !== 'en') ao(m); if (k !== 'ek') bias(k, m);
    const o = new T.Mesh(g, m); o.name = 'nk-' + k; o.receiveShadow = true; o.castShadow = !/^(egl|en|eb|eh|ev|em)$/.test(k) && !(touch && /^(ed|eo|ei|ep|ec|ez)$/.test(k)); o.matrixAutoUpdate = false; root.add(o); for (const t of [m.map, m.bumpMap]) if (t) maps.add(t); await rest();
  }
  root.updateMatrixWorld(true); const st = steps(); return { root, maps, rest, solids: [st], door: st.at };
}
