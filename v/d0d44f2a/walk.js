// Ходьба и прыжок. Твёрдое ровно то, что видно: столкновения считаются по треугольникам самой модели.
// Ходок: цилиндр радиусом 28 см и ростом 1,75 м. Всё в метрах, те же оси, что в geometry.js.
import { L, TALL } from './geometry.js';
import { ground, WALL, FENCE, FOOT, treeSpots, HILL } from './city.js';
import { W2, LAMPS, POSTS, FOLK, TUMBY } from './senat.js';
import { POSTC } from './post.js';

const R = .28, H = 1.75, STEP = .42, G = 17, JUMP = 6.25, P = L.plaza;    // прыжок около 1,15 м
const C = .5;                                                              // клетка сетки
const SOLID = /^(granite|greyGranite|greenGranite|sandstone|brick|paving|paveGal|oak|iron)$/;
const FLD = []; let V = null;                                               // поля треугольников: памятник и Царь-колокол; V вершины текущего поля

function lay(q, X0, Z0, NX, NZ) {                  // разложить треугольники по клеткам
  const V = Float32Array.from(q), n = V.length / 9, S = new Uint32Array(NX * NZ + 1);
  const each = (i, f) => { const o = i * 9, lim = (v, m) => Math.max(0, Math.min(m - 1, v)), a = lim(Math.floor((Math.min(V[o], V[o + 3], V[o + 6]) - X0) / C), NX), b = lim(Math.floor((Math.max(V[o], V[o + 3], V[o + 6]) - X0) / C), NX), c = lim(Math.floor((Math.min(V[o + 2], V[o + 5], V[o + 8]) - Z0) / C), NZ), d = lim(Math.floor((Math.max(V[o + 2], V[o + 5], V[o + 8]) - Z0) / C), NZ); for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) f(z * NX + x); };
  for (let i = 0; i < n; i++) each(i, k => S[k + 1]++); for (let k = 0; k < NX * NZ; k++) S[k + 1] += S[k];
  const I = new Uint32Array(S[NX * NZ]), at = S.slice(); for (let i = 0; i < n; i++) each(i, k => { I[at[k]++] = i; }); return { V, S, I, X0, Z0, NX, NZ, mark: new Uint32Array(n), stamp: 0 };
}
const tris = (list, top) => { const q = []; for (const g of list) { const p = g.attributes.position.array, x = g.index.array; for (let i = 0; i < x.length; i += 3) { const a = x[i] * 3, b = x[i + 1] * 3, c = x[i + 2] * 3; if (Math.min(p[a + 1], p[b + 1], p[c + 1]) < top) q.push(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]); } } return q; };
export function solid(geos) { FLD[0] = lay(tris(Object.entries(geos).filter(e => SOLID.test(e[0])).map(e => e[1]), 5.6), -25, -26, 100, 92); }
export function solidAt(k, list, x, z, r, top = 4.5) { FLD[k] = lay(tris(list, P + top), x - r, z - r, r * 4, r * 4); }   // k: 1 Царь-колокол, 2 Спас на Бору, 3 площадка у казарм, 4 Архангельский собор, 5 церковь Константина и Елены, 6 Иван Великий
export function openFoot(f) { f.free = true; SEG = null; }                 // у этой постройки теперь свои стены из треугольников, контур плана больше не преграда
export const solidBell = (list, x, z) => solidAt(1, list, x, z, 8);
function near(x, z, r, f) {                        // треугольники, чьи клетки задевает круг
  for (const F of FLD) {
    if (!F) continue;
    const a = Math.floor((x - r - F.X0) / C), b = Math.floor((x + r - F.X0) / C), c = Math.floor((z - r - F.Z0) / C), d = Math.floor((z + r - F.Z0) / C); if (b < 0 || d < 0 || a >= F.NX || c >= F.NZ) continue; V = F.V; const m0 = ++F.stamp;
    for (let j = Math.max(0, c); j <= Math.min(F.NZ - 1, d); j++) for (let i = Math.max(0, a); i <= Math.min(F.NX - 1, b); i++) { const k = j * F.NX + i; for (let m = F.S[k]; m < F.S[k + 1]; m++) { const t = F.I[m]; if (F.mark[t] !== m0) { F.mark[t] = m0; f(t * 9); } } }
  }
}

/* --- пол */
const D = .09, PTS = [[0, 0], [D, 0], [-D, 0], [0, D], [0, -D]];
const inside = (x, z) => { const a = Math.abs(x); return (a < 15.42 && z < (a > 10.42 ? 15.42 : 14.7) && z > -14.7) || (a < 18.96 && z <= 10.4 && z > -18.4) || (a < 4.05 && z > -19.38 && z <= -18.4); };   // тут земли нет, она под постройкой
export function floor(x, z, top) {                 // самая высокая опора не выше top
  let h = inside(x, z) ? -1e9 : ground(x, z); if (h > top) h = -1e9;
  near(x, z, D, o => {
    const ax = V[o], ay = V[o + 1], az = V[o + 2], bx = V[o + 3], by = V[o + 4], bz = V[o + 5], cx = V[o + 6], cy = V[o + 7], cz = V[o + 8];
    if (Math.max(ay, by, cy) <= h || Math.min(ay, by, cy) > top) return; const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-7) return;
    const ex = bx - ax, ey = by - ay, ez = bz - az, fx = cx - ax, fy = cy - ay, fz = cz - az, nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; if (ny * ny < .3 * (nx * nx + ny * ny + nz * nz)) return;
    for (const [u, v] of PTS) { const px = x + u, pz = z + v, s = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / d, t = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / d; if (s < -1e-4 || t < -1e-4 || s + t > 1.0001) continue; const y = s * ay + t * by + (1 - s - t) * cy; if (y <= top && y > h) h = y; }
  }); return h;
}

/* --- стены: ближайшая к ходоку точка модели в полосе высот y0..y1 */
const A = new Float64Array(24), B = new Float64Array(24);
function cut(src, n, dst, y, s) {                  // отсечь многоугольник плоскостью высоты
  let m = 0; for (let i = 0; i < n; i++) { const a = i * 3, b = (i + 1) % n * 3, da = (src[a + 1] - y) * s, db = (src[b + 1] - y) * s; if (da >= 0) { dst[m++] = src[a]; dst[m++] = src[a + 1]; dst[m++] = src[a + 2]; } if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); for (let k = 0; k < 3; k++) dst[m++] = src[a + k] + (src[b + k] - src[a + k]) * t; } } return m / 3;
}
const hit = { d: 0, x: 0, z: 0 };
function closest(x, z, y0, y1) {
  let bd = R * R, bx = 0, bz = 0, found = false;
  near(x, z, R, o => {
    const ya = V[o + 1], yb = V[o + 4], yc = V[o + 7]; if (Math.max(ya, yb, yc) <= y0 || Math.min(ya, yb, yc) >= y1) return;
    if (Math.max(V[o], V[o + 3], V[o + 6]) < x - R || Math.min(V[o], V[o + 3], V[o + 6]) > x + R || Math.max(V[o + 2], V[o + 5], V[o + 8]) < z - R || Math.min(V[o + 2], V[o + 5], V[o + 8]) > z + R) return;
    for (let k = 0; k < 9; k++) A[k] = V[o + k]; let n = cut(A, 3, B, y0, 1); if (n < 2) return; n = cut(B, n, A, y1, -1); if (n < 2) return;
    let area = 0, pos = 0, neg = 0;
    for (let i = 0; i < n; i++) {
      const a = i * 3, b = (i + 1) % n * 3, ux = A[b] - A[a], uz = A[b + 2] - A[a + 2], wx = x - A[a], wz = z - A[a + 2], l = ux * ux + uz * uz, t = l > 1e-12 ? Math.max(0, Math.min(1, (wx * ux + wz * uz) / l)) : 0, qx = A[a] + ux * t, qz = A[a + 2] + uz * t, d = (x - qx) ** 2 + (z - qz) ** 2, cr = ux * wz - uz * wx; if (cr > 1e-9) pos++; else if (cr < -1e-9) neg++; area += A[a] * A[b + 2] - A[b] * A[a + 2];
      if (d < bd) { bd = d; bx = qx; bz = qz; found = true; }
    }
    if (Math.abs(area) > 1e-5 && !(pos && neg)) { bd = 0; bx = x; bz = z; found = true; }     // стоим под или над поверхностью
  });
  if (!found) return false; hit.d = Math.sqrt(bd); hit.x = bx; hit.z = bz; return true;
}

/* --- люди, деревья, решётка, Кремлёвская стена и церковь: простые преграды */
const C0 = [], box = [[-5.88, 5.88, -5.91, 5.91], [-12.1, -5.8, -3.2, 3.2], [-8.9, -5.8, -4.72, 4.72], [5.8, 17.4, -5.68, 6.04], [17.3, 21.86, -2.6, 6.04], [-3.5, 1.98, 5.8, 10.3], [-2.06, 2.52, -12.5, -5.8]].map(([a, b, c, d]) => [HILL[0] + a, HILL[0] + b, HILL[2] + c, HILL[2] + d]);      // церковь Константина и Елены: стены объёмами, крыльца и ограду добавляет подробная модель
for (const [x, z, k] of treeSpots()) C0.push([x, z, k < .5 ? .14 : .35, -20, 0]);
for (const [x, z, y, r = .32] of [[-1.2, 11.4, 0], [-.35, 11.6, 0], [7.33, 9.07, 0, .8], [-6.8, -7.2, 0], [-4.6, 21.5, P], [3.6, 24, P], [4.4, 24.3, P], [-14, 21, P], [-2.2, -24.5, L.garden], [-1.3, -24.7, L.garden], [16.4, -3.4, L.land1], [24, 13.6, P], [12.9, 1.4, 0]]) C0.push([x, z, r, y - .3, y + 1.8]);   // семья с ребёнком: одна общая преграда, чтобы не запрыгнуть в середину
for (const [x, y, z, big] of TALL) C0.push([x, z, big ? .48 : .24, y - .3, y + (big ? 8.2 : 5.4)]); for (const p of [...LAMPS, ...POSTS, ...POSTC]) C0.push([p[0], p[1], p[2] || .16, P - .3, P + 4]); for (const p of FOLK) C0.push([p[0], p[1], .32, P - .3, P + 1.8]); for (const p of TUMBY) C0.push([p[0], p[1], .16, P - .3, P + .78]);
export const moveRound = (a, b) => { const c = C0.find(c => Math.hypot(c[0] - a[0], c[1] - a[1]) < .01); if (c) { c[0] = b[0]; c[1] = b[1]; } };      // круглая преграда переехала вместе с предметом
/* плац: решётка по бровке, дома и невидимая граница прогулки; отрезки [ax, az, bx, bz, отступ] */
export const EDGE = [[-188, 156.5], [-186, 186], [-176, 208], [-121, 226], [-121, 279.6], ...[[-153.3, -236], [-170.4, -243.4], [-157.6, -407.6], [-138.2, -412.7], [-81, -357.2], [-71.4, -366.6], [-166.6, -464], [-170.6, -459.9], [-181.2, -470.5], [-265.8, -249.2], [-356.9, -240.6], [-369, -229], [-369.5, -207], [-356.5, -199], [-341.2, -187.4], [-337, -194.9], [-322, -195.6], [-202.7, -185], [-204, -162], [-196.6, -154.6], [-196, -133], [-205, -121], [-240, -112], [-257.5, -104.5]].map(p => W2(...p)), [152, 229], [198, 196], [200.5, 138.5], [234.6, 91.6], [222, 87], [206, 81]];
let SEG = null;
function plaza() { SEG = []; const add = (p, m, loop) => { for (let i = 0; i + 1 < p.length + (loop ? 1 : 0); i++) { const a = p[i], b = p[(i + 1) % p.length]; SEG.push([a[0], a[1], b[0], b[1], m]); } }; for (const f of FENCE) add(f, .22); add(EDGE, .1); for (const f of FOOT) if (!f.free) add(f, .34, true); }   // с запасом на цоколи и пилястры, чтобы глаз не попадал внутрь них
const NEARW = [2.72, 2.8, 2.8, 2.84, 2.8, 2.8, 2.9, 2.45, 2.2, 2.4];      // ближе к оси стены не подойти: полтолщины каждого прясла и ещё чуть-чуть
const TWR = [[48, -57, 4.5, .45], [-45, -107, 4.75, .6], [127, -16, 5.25, .4], [192, 15, 6.5, .33], [373, 55.5, 4.95, .10], [-158.92, 12.97, 7.5, .1529], [-172.39, 85.9, 4.35, .2466], [-108.89, -153.35, 4.2, 0], [22.67, 491.33, 4.4, 1.008], [329.61, 287.11, 4.6, .978], [454.04, 209.52, 3.75, .942], [500.5, 163.4, 7.3, -.019], [499.7, 170.6, 4.6, .972], [496.8, 53, 5.9, .785]];      // башни у сада, дальше западные: середина, полширины, поворот
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return [x - a[0] - dx * t, z - a[1] - dz * t]; };

const out = { x: 0, z: 0 }; let far = false;       // far: кто уже за границей прогулки (сел туда из полёта), того назад не перебрасывает
function resolve(x, z, y0, y1, yf) {               // вытолкнуть из стен; false, если зажало
  let calm = false; for (let k = 0; k < 12 && !calm; k++) {
    let moved = false; const push = (dx, dz, d, m) => { if (d < m - 1e-4 && d > 1e-6) { x += dx / d * (m - d); z += dz / d * (m - d); if (m - d > .002) moved = true; } };
    if (closest(x, z, y0, y1)) { if (hit.d < 1e-6) return false; if (hit.d < R - .001) push(x - hit.x, z - hit.z, hit.d, R); }
    for (const c of C0) { if (yf + 1.6 < c[3] || yf + .35 > c[4]) continue; const dx = x - c[0], dz = z - c[1]; push(dx, dz, Math.hypot(dx, dz), c[2] + R); }
    if (Math.abs(yf - P) < 2.2) { if (!SEG) plaza(); for (const s of SEG) { if (x < Math.min(s[0], s[2]) - 1 || x > Math.max(s[0], s[2]) + 1 || z < Math.min(s[1], s[3]) - 1 || z > Math.max(s[1], s[3]) + 1) continue; const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz))), ex = x - s[0] - dx * t, ez = z - s[1] - dz * t; push(ex, ez, Math.hypot(ex, ez), s[4] + R); } }
    if (yf < -3 || far) for (const [a, b, h, q] of TWR) { const X = x - a, Z = z - b; if (Math.abs(X) > 11 || Math.abs(Z) > 11) continue; const c = Math.cos(q), s = Math.sin(q), u = X * c + Z * s, v = Z * c - X * s, m = h + R, du = m - Math.abs(u), dv = m - Math.abs(v); if (du <= 0 || dv <= 0) continue; if (du < dv) push(.5 * Math.sign(u) * c, .5 * Math.sign(u) * s, .5, .5 + du); else push(-.5 * Math.sign(v) * s, .5 * Math.sign(v) * c, .5, .5 + dv); }
    if (yf < -3) { for (const b of box) { const u = [x - b[0] + R, b[1] + R - x, z - b[2] + R, b[3] + R - z], i = u.indexOf(Math.min(...u)); if (u[i] > 0) { if (i < 2) x += i ? u[i] : -u[i]; else z += i > 2 ? u[i] : -u[i]; } } for (let i = 0; i + 1 < WALL.length; i++) { const e = seg(x, z, WALL[i], WALL[i + 1]); push(e[0], e[1], Math.hypot(...e), NEARW[i] || 3); } }
    if (!moved) calm = true;
  }
  if (!calm) return false;                          // стены толкают навстречу друг другу: сюда не протиснуться
  if (closest(x, z, y0, y1) && hit.d < R - .02) return false;
  const d = Math.hypot(x, z); if (d > 104 && !far && yf < P - 2.2) { x *= 104 / d; z *= 104 / d; } out.x = x; out.z = z; return true;
}

/* --- если всё же зажало: из щели можно выйти туда, где не теснее, а в крайнем случае вернуться на последнее свободное место */
const room = (x, z, y0, y1) => closest(x, z, y0, y1) ? hit.d : R;
const tight = s => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (resolve(s.x + Math.cos(a) * .06, s.z + Math.sin(a) * .06, s.y + STEP, s.y + H, s.y) && Math.hypot(out.x - s.x, out.z - s.z) > .03) return false; } return true; };

const soil = (x, z) => inside(x, z) ? -1e9 : ground(x, z);      // земляной уступ выше шага в сторону не пускает, под землю не пройти
/* --- шаг: s = { x, y, z, vy, air }, сдвиг за кадр, время кадра, нажат ли прыжок */
export function move(s, dx, dz, dt, jump) {
  const l = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(l / .09)), was = s.y, rise = .14 + l * 1.15, g0 = soil(s.x, s.z); let snap = 0; far = Math.hypot(s.x, s.z) > 104.5;      // rise: когда прыгаешь вверх по склону, земля поднимается навстречу
  if (l > 1e-6) for (let i = 0; i < n; i++) {
    const y0 = s.y + (s.air ? .13 : STEP), y1 = s.y + H, go = (a, b) => { if (resolve(s.x + a, s.z + b, y0, y1, s.y)) { if (soil(out.x, out.z) > s.y + (s.air ? rise : STEP) && soil(s.x, s.z) <= s.y + STEP) return false; s.x = out.x; s.z = out.z; return true; } const c = room(s.x, s.z, y0, y1); if (c > R - .02 || room(s.x + a, s.z + b, y0, y1) < c) return false; s.x += a; s.z += b; return true; };
    if (!go(dx / n, dz / n) && !go(dx / n, 0) && !go(0, dz / n)) { s.jam = (s.jam || 0) + dt; if (s.jam > .5 && s.safe) { s.jam = 0; if (tight(s)) { Object.assign(s, s.safe, { vy: 0, air: false, dy: 0 }); return true; } } break; } s.jam = 0;
    if (!s.air) { const f = floor(s.x, s.z, s.y + STEP + .01); if (f > s.y - STEP) { snap += f - s.y; s.y = f; } }
  }
  if (!s.air) { const f = floor(s.x, s.z, s.y + STEP + .01); if (jump) { s.vy = JUMP; s.air = true; } else if (f > s.y - STEP) { snap += f - s.y; s.y = f; } else { s.vy = 0; s.air = true; } }
  if (s.air) {
    s.vy = Math.max(-30, s.vy - G * dt); let y = s.y + s.vy * dt;
    if (s.vy > 0) { if (resolve(s.x, s.z, y + .13, y + H, y) && Math.hypot(out.x - s.x, out.z - s.z) <= .2) { s.x = out.x; s.z = out.z; } else { const c = room(s.x, s.z, s.y + .13, s.y + H); if (c > R - .02 || room(s.x, s.z, y + .13, y + H) < c) { s.vy = 0; y = s.y; } } }
    else { let f = floor(s.x, s.z, s.y + rise); const g1 = soil(s.x, s.z); if (g1 > f && was >= g0 - .3) f = g1; if (f >= y) { y = f; s.vy = 0; s.air = false; } else if (resolve(s.x, s.z, y + .13, y + H, y)) { s.x = out.x; s.z = out.z; } else { y = s.y; s.vy = 0; s.air = false; } }          // ниже щель уже тела: стоим на ней, а не проваливаемся
    s.y = y; if (s.y < -40) { Object.assign(s, { x: 0, z: 30, y: P, vy: 0, air: false }); }
  }
  if (!s.air && floor(s.x, s.z, s.y + .1) > s.y - .1 && room(s.x, s.z, s.y + .13, s.y + H) > R - .01) s.safe = { x: s.x, y: s.y, z: s.z };
  s.dy = snap; return s.y !== was || l > 1e-6 || s.air;
}
export function stand(x, z, y) {                   // встать у точки на высоте около y: { x, y, z } или null
  far = Math.hypot(x, z) > 104.5; const f = floor(x, z, y + STEP); if (f < y - 1) return null; if (!resolve(x, z, f + STEP, f + H, f)) return null; const g = floor(out.x, out.z, f + STEP + .01); return g < f - 1 ? null : { x: out.x, y: g, z: out.z };
}
