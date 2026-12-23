// Ходьба и прыжок. Твёрдое ровно то, что видно: столкновения считаются по треугольникам самой модели.
// Ходок: цилиндр радиусом 28 см и ростом 1,75 м. Всё в метрах, те же оси, что в geometry.js.
import { L } from './geometry.js';
import { ground, WALL, treeSpots } from './city.js';

const R = .28, H = 1.75, STEP = .42, G = 17, JUMP = 6.25, P = L.plaza;    // прыжок около 1,15 м
const C = .5, X0 = -25, Z0 = -26, NX = 100, NZ = 92;                       // сетка вокруг памятника
const SOLID = /^(granite|greyGranite|greenGranite|sandstone|brick|paving|paveGal|oak|iron)$/;
let V = null, S = null, I = null, mark = null, stamp = 0;                    // вершины, начала клеток, номера, отметки

export function solid(geos) {                      // разложить треугольники модели по клеткам
  const q = [];
  for (const [k, g] of Object.entries(geos)) if (SOLID.test(k)) { const p = g.attributes.position.array, x = g.index.array; for (let i = 0; i < x.length; i += 3) { const a = x[i] * 3, b = x[i + 1] * 3, c = x[i + 2] * 3; if (Math.min(p[a + 1], p[b + 1], p[c + 1]) < 5.6) q.push(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]); } }
  V = Float32Array.from(q); const n = V.length / 9, cnt = new Uint32Array(NX * NZ + 1);
  const each = (i, f) => { const o = i * 9, lim = (v, m) => Math.max(0, Math.min(m - 1, v)), a = lim(Math.floor((Math.min(V[o], V[o + 3], V[o + 6]) - X0) / C), NX), b = lim(Math.floor((Math.max(V[o], V[o + 3], V[o + 6]) - X0) / C), NX), c = lim(Math.floor((Math.min(V[o + 2], V[o + 5], V[o + 8]) - Z0) / C), NZ), d = lim(Math.floor((Math.max(V[o + 2], V[o + 5], V[o + 8]) - Z0) / C), NZ); for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) f(z * NX + x); };
  for (let i = 0; i < n; i++) each(i, k => cnt[k + 1]++); for (let k = 0; k < NX * NZ; k++) cnt[k + 1] += cnt[k];
  S = cnt; I = new Uint32Array(cnt[NX * NZ]); const at = cnt.slice(); for (let i = 0; i < n; i++) each(i, k => { I[at[k]++] = i; }); mark = new Uint32Array(n); stamp = 0;
}
function near(x, z, r, f) {                        // треугольники, чьи клетки задевает круг
  const a = Math.floor((x - r - X0) / C), b = Math.floor((x + r - X0) / C), c = Math.floor((z - r - Z0) / C), d = Math.floor((z + r - Z0) / C); if (b < 0 || d < 0 || a >= NX || c >= NZ) return; stamp++;
  for (let j = Math.max(0, c); j <= Math.min(NZ - 1, d); j++) for (let i = Math.max(0, a); i <= Math.min(NX - 1, b); i++) { const k = j * NX + i; for (let m = S[k]; m < S[k + 1]; m++) { const t = I[m]; if (mark[t] !== stamp) { mark[t] = stamp; f(t * 9); } } }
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
const C0 = [], box = [[-75, -57.5, -42, -28], [-60, -45, -39.5, -30.5]];
for (const [x, z] of treeSpots()) C0.push([x, z, .35, -20, 0]);
for (const [x, z, y, r = .32] of [[-1.2, 11.4, 0], [-.35, 11.6, 0], [7.33, 9.07, 0, .8], [-6.8, -7.2, 0], [-4.6, 21.5, P], [3.6, 24, P], [4.4, 24.3, P], [-14, 21, P], [-2.2, -24.5, L.garden], [-1.3, -24.7, L.garden], [16.4, -3.4, L.land1], [24, 13.6, P], [12.9, 1.4, 0]]) C0.push([x, z, r, y - .3, y + 1.8]);   // семья с ребёнком: одна общая преграда, чтобы не запрыгнуть в середину
const FEN = [[[18.96, 10.68], [60, 24.6], [100, 38.6]], [[-18.96, 11.01], [-57, 10.6], [-90, 27]]];
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return [x - a[0] - dx * t, z - a[1] - dz * t]; };

const out = { x: 0, z: 0 };
function resolve(x, z, y0, y1, yf) {               // вытолкнуть из стен; false, если зажало
  for (let k = 0; k < 10; k++) {
    let moved = false; const push = (dx, dz, d, m) => { if (d < m - 1e-4 && d > 1e-6) { x += dx / d * (m - d); z += dz / d * (m - d); if (m - d > .002) moved = true; } };
    if (closest(x, z, y0, y1)) { if (hit.d < 1e-6) return false; if (hit.d < R - .001) push(x - hit.x, z - hit.z, hit.d, R); }
    for (const c of C0) { if (yf + 1.6 < c[3] || yf + .35 > c[4]) continue; const dx = x - c[0], dz = z - c[1]; push(dx, dz, Math.hypot(dx, dz), c[2] + R); }
    if (Math.abs(yf - P) < 2.2) for (const F of FEN) for (let i = 0; i + 1 < F.length; i++) { const e = seg(x, z, F[i], F[i + 1]); push(e[0], e[1], Math.hypot(...e), .22 + R); }
    if (yf < -3) { for (const b of box) { const u = [x - b[0] + R, b[1] + R - x, z - b[2] + R, b[3] + R - z], i = u.indexOf(Math.min(...u)); if (u[i] > 0) { if (i < 2) x += i ? u[i] : -u[i]; else z += i > 2 ? u[i] : -u[i]; } } for (let i = 0; i + 1 < WALL.length; i++) { const e = seg(x, z, WALL[i], WALL[i + 1]); push(e[0], e[1], Math.hypot(...e), 5); } }
    if (!moved) break;
  }
  if (closest(x, z, y0, y1) && hit.d < R - .02) return false;
  const d = Math.hypot(x, z); if (d > 104) { x *= 104 / d; z *= 104 / d; } out.x = x; out.z = z; return true;
}

/* --- если всё же зажало: из щели можно выйти туда, где не теснее, а в крайнем случае вернуться на последнее свободное место */
const room = (x, z, y0, y1) => closest(x, z, y0, y1) ? hit.d : R;
const tight = s => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (resolve(s.x + Math.cos(a) * .06, s.z + Math.sin(a) * .06, s.y + STEP, s.y + H, s.y) && Math.hypot(out.x - s.x, out.z - s.z) > .03) return false; } return true; };

/* --- шаг: s = { x, y, z, vy, air }, сдвиг за кадр, время кадра, нажат ли прыжок */
export function move(s, dx, dz, dt, jump) {
  const l = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(l / .09)), was = s.y; let snap = 0;
  if (l > 1e-6) for (let i = 0; i < n; i++) {
    const y0 = s.y + (s.air ? .13 : STEP), y1 = s.y + H, go = (a, b) => { if (resolve(s.x + a, s.z + b, y0, y1, s.y)) { s.x = out.x; s.z = out.z; return true; } const c = room(s.x, s.z, y0, y1); if (c > R - .02 || room(s.x + a, s.z + b, y0, y1) < c) return false; s.x += a; s.z += b; return true; };
    if (!go(dx / n, dz / n) && !go(dx / n, 0) && !go(0, dz / n)) { s.jam = (s.jam || 0) + dt; if (s.jam > .5 && s.safe) { s.jam = 0; if (tight(s)) { Object.assign(s, s.safe, { vy: 0, air: false, dy: 0 }); return true; } } break; } s.jam = 0;
    if (!s.air) { const f = floor(s.x, s.z, s.y + STEP + .01); if (f > s.y - STEP) { snap += f - s.y; s.y = f; } }
  }
  if (!s.air) { const f = floor(s.x, s.z, s.y + STEP + .01); if (jump) { s.vy = JUMP; s.air = true; } else if (f > s.y - STEP) { snap += f - s.y; s.y = f; } else { s.vy = 0; s.air = true; } }
  if (s.air) {
    s.vy = Math.max(-30, s.vy - G * dt); let y = s.y + s.vy * dt;
    if (s.vy > 0) { if (resolve(s.x, s.z, y + .13, y + H, y) && Math.hypot(out.x - s.x, out.z - s.z) <= .2) { s.x = out.x; s.z = out.z; } else { const c = room(s.x, s.z, s.y + .13, s.y + H); if (c > R - .02 || room(s.x, s.z, y + .13, y + H) < c) { s.vy = 0; y = s.y; } } }
    else { const f = floor(s.x, s.z, s.y + .14); if (f >= y) { y = f; s.vy = 0; s.air = false; } else if (resolve(s.x, s.z, y + .13, y + H, y)) { s.x = out.x; s.z = out.z; } else { y = s.y; s.vy = 0; s.air = false; } }          // ниже щель уже тела: стоим на ней, а не проваливаемся
    s.y = y; if (s.y < -40) { Object.assign(s, { x: 0, z: 30, y: P, vy: 0, air: false }); }
  }
  if (!s.air && floor(s.x, s.z, s.y + .1) > s.y - .1 && room(s.x, s.z, s.y + .13, s.y + H) > R - .01) s.safe = { x: s.x, y: s.y, z: s.z };
  s.dy = snap; return s.y !== was || l > 1e-6 || s.air;
}
export function stand(x, z, y) {                   // встать у точки на высоте около y: { x, y, z } или null
  const f = floor(x, z, y + STEP); if (f < y - 1) return null; if (!resolve(x, z, f + STEP, f + H, f)) return null; const g = floor(out.x, out.z, f + STEP + .01); return g < f - 1 ? null : { x: out.x, y: g, z: out.z };
}
