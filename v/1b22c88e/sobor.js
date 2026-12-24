// Архангельский собор снаружи и внутри. Модель владельца страницы (собрана в ChatGPT, иконы и росписи нарисованы заново с помощью ИИ).
// Здесь распаковка, материалы, двери, преграды для ходьбы и свет внутри. Координаты модели: метры, +Z запад, -X север, ноль на земле посередине собора.
import * as T from './three.module.min.js';
import { L } from './geometry.js';

const G0 = L.plaza, K = .902, A = 63.7 * Math.PI / 180, CA = Math.cos(A), SA = Math.sin(A);      // на плане собор занимает 29 на 22,5 м, модель чуть больше
export const AT = [146.8, 93.4], able = typeof DecompressionStream === 'function' && typeof Response === 'function';
export const toW = (x, y, z) => [AT[0] + (x * CA + z * SA) * K, G0 + y * K, AT[1] + (z * CA - x * SA) * K];
export const toL = (X, Y, Z) => { const a = (X - AT[0]) / K, c = (Z - AT[1]) / K; return [a * CA - c * SA, (Y - G0) / K, a * SA + c * CA]; };
const rest = () => new Promise(r => setTimeout(r, 10)), st = T.MathUtils.smoothstep, col = () => ({ value: new T.Color(0, 0, 0) });

/* свет внутри: сколько его дают окна, подсвечники с лампадами и паникадила, посчитано заранее для каждой вершины, здесь только сила и цвет */
export const IN = { sDay: col(), sLow: col(), sBig: col(), sEnv: { value: 1 }, sPane: col(), sOut: col(), sFl: { value: new T.Vector2() } };

/* ------------------------------------------------------- распаковка */
const inflate = async s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); };
function part(B, q) {
  let o = q.at; const n = q.v, take = (Ar, k) => { const r = new Ar(B.slice(o, o + k * Ar.BYTES_PER_ELEMENT)); o += k * Ar.BYTES_PER_ELEMENT; return r; }, lo = take(Uint16Array, q.i), hi = q.ih >= 0 ? take(Uint8Array, q.i) : null, I = new (n > 65535 ? Uint32Array : Uint16Array)(q.i);
  for (let i = 0, top = 0; i < q.i; i++) { const v = top - lo[i] - (hi ? hi[i] * 65536 : 0); I[i] = v; if (v === top) top++; }
  const r16 = (d, s, k) => { const e = take(Int16Array, n); for (let i = 0, v = 0; i < n; i++) d[i * s + k] = v = (v + e[i]) << 16 >> 16; }, r8 = (d, s, k) => { const e = take(Int8Array, n); for (let i = 0, v = 0; i < n; i++) d[i * s + k] = v = (v + e[i]) & 255; };
  const P = new Int16Array(n * 4), N = new Int16Array(n * 4), O = new Int16Array(n * 2), C = new Uint8Array(n * 4), M = new Uint8Array(n * 4); for (let k = 0; k < 3; k++) r16(P, 4, k); for (let k = 0; k < 2; k++) r16(O, 2, k); for (let k = 0; k < 3; k++) r8(C, 4, k); for (let k = 0; k < 2; k++) r8(M, 4, k); if (q.l) { r8(C, 4, 3); r8(M, 4, 2); r8(M, 4, 3); }
  const a = [32767, 32767, 32767], b = [-32767, -32767, -32767]; for (let i = 0; i < n; i++) { let x = O[i * 2] / 511, z = O[i * 2 + 1] / 511; const y = 1 - Math.abs(x) - Math.abs(z); if (y < 0) { const t = x; x = (1 - Math.abs(z)) * (x < 0 ? -1 : 1); z = (1 - Math.abs(t)) * (z < 0 ? -1 : 1); } const l = 32767 / Math.hypot(x, y, z); N[i * 4] = x * l; N[i * 4 + 1] = y * l; N[i * 4 + 2] = z * l; for (let k = 0; k < 3; k++) { const v = P[i * 4 + k]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; } }
  const g = new T.BufferGeometry(), at = (k, v, s) => g.setAttribute(k, new T.BufferAttribute(v, s, true)); at('position', P, 4); at('normal', N, 4); at('col', C, 4); at('rm', M, 4); if (q.u) { const uv = new Int16Array(n * 2); r16(uv, 2, 0); r16(uv, 2, 1); at('uv', new Uint16Array(uv.buffer), 2); } g.setIndex(new T.BufferAttribute(I, 1));
  const c = new T.Vector3((a[0] + b[0]) / 65534, (a[1] + b[1]) / 65534, (a[2] + b[2]) / 65534); g.boundingSphere = new T.Sphere(c, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 65534); return g;
}

/* ------------------------------------------------------- материалы: цвет, шероховатость и металл лежат в вершинах */
const put = (s, k, v) => { if (!s.includes(k)) throw new Error('нет куска ' + k); return s.replace(k, v); };
function skin(key, o = {}, { ind = 0, door = null, more } = {}) {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, IN); if (door) s.uniforms.uOutD = { value: door };
    s.vertexShader = put(put(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 col, rm; varying vec4 vC, vM;' + (door ? ' uniform vec3 uOutD; varying float vO;' : '')), '#include <begin_vertex>', '#include <begin_vertex>\nvC = vec4(col.rgb * col.rgb, col.a * col.a); vM = vec4(rm.xy, rm.zw * rm.zw);' + (door ? ' vO = dot(normal, uOutD);' : ''));
    let f = put(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec4 vC, vM; uniform vec3 sDay, sLow, sBig, sPane, sOut; uniform float sEnv; uniform vec2 sFl;' + (door ? ' varying float vO;' : '')); f = put(f, '#include <color_fragment>', 'diffuseColor.rgb *= vC.rgb;'); f = put(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = vM.x;'); f = put(f, '#include <metalnessmap_fragment>', 'float metalnessFactor = vM.y;');
    if (ind) f = put(f, '#include <lights_fragment_maps>', `#include <lights_fragment_maps>
{ vec3 q = sDay * pow(vC.a + .0016, .5) + sLow * (pow(vM.z, .80) + .007) + sBig * (pow(vM.w, .80) + .014);      // тёмные углы чуть подтянуты: глаз внутри привыкает к полутьме
${door ? ' float io = smoothstep(-.15, .15, vO); irradiance = mix(q, irradiance * .6, io); iblIrradiance *= io * .6; radiance *= mix(sEnv * .3, 1., io);' : ' irradiance = q; iblIrradiance = vec3(0.); radiance *= sEnv * (.25 + .75 * clamp(dot(q, vec3(.4)), 0., 1.));'} }`);
    s.fragmentShader = more ? more(f, s) : f;
  }; m.customProgramCacheKey = () => 'sob' + key; return m;
}
const paneUV = s => { s.vertexShader = put(put(s.vertexShader, '#include <common>', '#include <common>\nvarying vec2 vP;'), '#include <begin_vertex>', '#include <begin_vertex>\nvP = uv;'); };
/* стекло непрозрачное: снаружи тёмное с отражением неба и вечерним огнём, изнутри светится небом, а под солнцем горит */
const glassM = () => skin('glass', { side: T.DoubleSide }, { more: (f, s) => { paneUV(s); f = put(f, '#include <common>', '#include <common>\nvarying vec2 vP;'); f = put(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat hz = fract(sin(floor(vP.y * 512. + .5) * 12.9898) * 43758.5453), edge = fract(sin(dot(floor(vec2(vP.x * 26., vP.y * 512.)), vec2(12.9898, 78.233))) * 43758.5453); if (gl_FrontFacing) totalEmissiveRadiance += sOut * (.6 + .8 * hz); else { diffuseColor.rgb = vec3(.02); totalEmissiveRadiance += sPane * (.80 + .22 * hz + .16 * edge); }');
  return put(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\nif (!gl_FrontFacing) { vec3 wo = - nwL, sd = inverseTransformDirection(directionalLights[0].direction, viewMatrix); float q = dot(wo, sd); if (q > 0.) { vec3 vw = - inverseTransformDirection(geometryViewDir, viewMatrix); totalEmissiveRadiance += directionalLights[0].color * (q * sunShade(wpL + wo * .5, wo, q) * cloudShade(wpL) * (.10 + 1.1 * pow(max(0., dot(vw, sd)), 5.)) * (.85 + .3 * edge)); } }\n#endif'); } });
const flameM = () => skin('flame', {}, { more: f => put(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb = vec3(0.); totalEmissiveRadiance = vec3(1., .56, .19) * dot(vM.zw, sFl);') });

/* ------------------------------------------------------- сборка */
const frame = () => { const r = new T.Group(); r.position.set(AT[0], G0, AT[1]); r.rotation.y = A; r.scale.setScalar(K); r.updateMatrixWorld(true); return r; };
const doors = new Map();                                                   // имя двери: створки, середина, насколько открыта
function mesh(g, m, c, h, name) { const q = new T.Mesh(g, m); q.position.set(...c); q.scale.setScalar(h); q.updateMatrix(); q.matrixAutoUpdate = false; q.name = 'sob-' + name; q.castShadow = q.receiveShadow = true; return q; }
function leaf(q, g, m, home) {
  const key = q.door.split(' • ')[1]; let d = doors.get(key); if (!d) doors.set(key, d = { key, leaves: [], open: 0, ext: /вход|Западный/.test(key), shut: /Царские/.test(key) }); let e = d.leaves.find(e => e.id === q.door);
  if (!e) { const b = new T.Group(); b.position.set(...q.piv); home.add(b); d.leaves.push(e = { id: q.door, b, a: q.a }); d.c = [0, 1, 2].map(k => d.leaves.reduce((s, e) => s + e.b.position.getComponent(k), 0) / d.leaves.length); } const s = mesh(g, m, [0, 0, 0], 4, 'door'); s.scale.x *= 1.009; s.scale.z *= 1.009; s.updateMatrix(); e.b.add(s); return s;
}
/* тёмная заслонка в щелях вокруг закрытых створок: сквозь них не должно быть видно пустоту */
const GAPS = { 'Западный вход': [0, 2.75, 12.21, 2.96, 4.6, 0], 'Западный боковой юг': [7.96, 1.95, 15.22, 1.66, 2.9, 0], 'Западный боковой север': [-7.96, 1.95, 15.22, 1.66, 2.9, 0], 'Северный вход': [-11.683, 2.75, -.14, 2.96, 4.6, 1], 'Южный вход': [19.049, 2.5, -.29, 2.66, 4.1, 1] };
const swing = d => { if (d.gap) d.gap.visible = d.open < .001; const t = d.open * d.open * (3 - 2 * d.open); for (const e of d.leaves) { e.b.rotation.y = e.a * t * .94; e.b.updateMatrixWorld(true); } };

export async function outside({ lite = false } = {}) {                      // lite: на телефоне граней в два с половиной раза меньше
  const { META, DATA } = await import(lite ? './sobor-xm.js' : './sobor-x.js'); await rest(); const B = await inflate(DATA), root = frame(), M = { out: skin('out'), glass: glassM(), W: skin('door', {}, { ind: 1, door: new T.Vector3(0, 0, 1) }), N: skin('door', {}, { ind: 1, door: new T.Vector3(-1, 0, 0) }), S: skin('door', {}, { ind: 1, door: new T.Vector3(1, 0, 0) }) }, big = [];
  for (const q of META.parts) { const g = part(B, q); if (q.door) leaf(q, g, M[/Северный/.test(q.door) ? 'N' : /Южный/.test(q.door) ? 'S' : 'W'], root); else { const m = mesh(g, M[q.n], META.c, META.h, q.n); if (q.n === 'glass') m.castShadow = false; root.add(m); big.push(m); await rest(); } }
  const dark = new T.MeshBasicMaterial({ color: '#060504', side: T.DoubleSide, fog: false }); for (const [k, [x, y, z, w, h, s]] of Object.entries(GAPS)) { const m = new T.Mesh(new T.PlaneGeometry(w, h), dark); m.position.set(x, y, z); if (s) m.rotation.y = Math.PI / 2; m.name = 'sob-gap'; root.add(m); doors.get(k).gap = m; }
  root.updateMatrixWorld(true); return { root, META, out: big.find(m => m.name === 'sob-out'), glass: big.find(m => m.name === 'sob-glass') };
}
export async function inside({ aniso = 8, lite = false } = {}) {
  const tex = f => new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { const t = new T.Texture(im); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = aniso; t.needsUpdate = true; ok(t); }; im.onerror = () => no(new Error('картинка ' + f)); im.src = new URL(f, import.meta.url).href; });
  const [{ META, DATA }, t0, t1] = await Promise.all([import(lite ? './sobor-im.js' : './sobor-i.js'), tex('sobor-a.jpg'), tex('sobor-b.jpg')]); await rest(); const B = await inflate(DATA), root = frame(), M = { plain: skin('in', {}, { ind: 1 }), t0: skin('inT', { map: t0 }, { ind: 1 }), t1: skin('inT', { map: t1 }, { ind: 1 }), flame: flameM() }, parts = {};
  for (const q of META.parts) { const g = part(B, q); if (q.door) leaf(q, g, M[q.n === 't' ? 't0' : 'plain'], root); else { const m = parts[q.n] = mesh(g, M[q.n], META.c, META.h, q.n); if (q.n === 'flame') m.castShadow = false; root.add(m); await rest(); } }
  root.updateMatrixWorld(true); return { root, META, parts, maps: [t0, t1], M };
}

/* отдельная фигура в той же упаковке: часовой у памятника */
export async function figure(load, name) { const { META, DATA } = await load(); await rest(); const B = await inflate(DATA), m = mesh(part(B, META.parts[0]), skin('out'), META.c, META.h, 'x'); m.name = name; return m; }

export { inflate, part, skin };

/* ------------------------------------------------------- преграды для ходьбы: те же треугольники, что у остальных построек */
export function solids(META, open) {                                       // open: внутрь уже можно
  const V = [], I = [], pt = (x, y, z) => { V.push(...toW(x, y, z)); return V.length / 3 - 1; }, quad = (a, b, c, d) => I.push(a, b, c, a, c, d), wall = (x0, z0, x1, z1, y0, y1) => quad(pt(x0, y0, z0), pt(x1, y0, z1), pt(x1, y1, z1), pt(x0, y1, z0));
  for (const [a, b, c, d] of META.seg) wall(a, b, c, d, -.7, 5);
  for (const q of META.step) I.push(pt(q[0], q[1], q[2]), pt(q[3], q[4], q[5]), pt(q[6], q[7], q[8]));
  const box = (x0, y0, z0, x1, y1, z1) => { wall(x0, z0, x1, z0, y0, y1); wall(x1, z0, x1, z1, y0, y1); wall(x1, z1, x0, z1, y0, y1); wall(x0, z1, x0, z0, y0, y1); quad(pt(x0, y1, z0), pt(x1, y1, z0), pt(x1, y1, z1), pt(x0, y1, z1)); quad(pt(x0, y0, z0), pt(x1, y0, z0), pt(x1, y0, z1), pt(x0, y0, z1)); };
  if (!open) for (const d of doors.values()) { if (!d.ext) continue; const [a, b] = d.leaves.map(e => e.b.position); wall(a.x, a.z, b.x, b.z, .4, 4); }
  else { for (const [, ...b] of META.box) box(...b); for (const [a, b, c, d, y = .55] of META.floor) quad(pt(a, y, b), pt(c, y, b), pt(c, y, d), pt(a, y, d)); for (const q of META.sol) I.push(pt(q[0], q[1], q[2]), pt(q[3], q[4], q[5]), pt(q[6], q[7], q[8])); for (const d of doors.values()) if (d.shut) { const [a, b] = d.leaves.map(e => e.b.position); box(Math.min(a.x, b.x), 1, a.z - .12, Math.max(a.x, b.x), 4, a.z + .12); } }
  return [{ attributes: { position: { array: new Float32Array(V) } }, index: { array: new Uint32Array(I) } }];
}

/* ------------------------------------------------------- где посетитель: 0 снаружи, 1 в зале, 2 в проходе за дверью */
export function zone([x, y, z]) {
  if (y < -.4 || y > 26) return 0; const a = Math.abs(x); if (a < 10.2 && z > -15.5 && z < 10.2) return 1; for (const [c, e, r] of [[0, -15.97, 2.85], [4.84, -15.7, 1.8], [9.12, -15.49, 2.3]]) if (z < -15 && Math.hypot(a - c, z - e) < r) return 1;
  return (a < 1.5 && z > 10 && z < 12.2) || (a > 7 && a < 8.9 && z > 10 && z < 15.2) || (x < -10 && x > -11.7 && z > -1.7 && z < 1.4) || (x > 10 && x < 19.05 && z > -1.7 && z < 1.1) ? 2 : 0;
}
/* двери сами открываются перед посетителем и закрываются за ним. Царские врата закрыты */
export function step(l, dt, able) {
  let act = false, shut = true; for (const d of doors.values()) { const r = Math.hypot(l[0] - d.c[0], l[2] - d.c[2]), want = able && !d.shut && Math.abs(l[1] - d.c[1] - 1.6) < 3 && r < (d.open > .01 ? 1.25 : 1) * (d.ext ? 3.3 : 2.1) ? 1 : 0; if (d.open !== want) { const was = d.open; d.open = want > was ? Math.min(1, was + dt * 1.5) : Math.max(0, was - dt * 1.1); swing(d); act = true; } if (d.ext && d.open > 0) shut = false; } return { act, shut };
}
export const doorList = doors;

/* отражения в золоте и бронзе: сам зал, снятый на шесть сторон из середины. Свет улицы при этом выключен */
export function room(R, pm, hall, sunlike, hemi) {
  const S = new T.Scene(), g = new T.Group(), home = hall.root.parent, [x, y, z] = toW(0, 4.6, 1.5), vis = hall.root.visible, k = IN.sEnv.value, L1 = sunlike.clone(), L2 = hemi.clone(); L1.intensity = L2.intensity = 0; g.position.set(-x, -y, -z); S.add(g, L1, L1.target, L2); g.add(hall.root); hall.root.visible = true; IN.sEnv.value = 0; S.updateMatrixWorld(true);
  const old = hall.env; hall.env = pm.fromScene(S, .012, .1, 60); home.add(hall.root); hall.root.visible = vis; hall.root.updateMatrixWorld(true); IN.sEnv.value = k; for (const m of [hall.M.plain, hall.M.t0, hall.M.t1]) m.envMap = hall.env.texture; old?.dispose(); hall.when = [IN.day, IN.serv];
}
export const roomDue = hall => !hall.when || Math.abs(hall.when[0] - IN.day) > .12 || Math.abs(hall.when[1] - IN.serv) > .12;

/* сила света по часу: m то же, что у неба */
export function hour(m, h, dayC) {
  const day = st(m.deg, -7, 14), serv = Math.max(st(h, 16.3, 16.9) * (1 - st(h, 23.2, 23.8)), st(h, 6.2, 6.7) * (1 - st(h, 10.4, 11)));                                      // паникадила горят во время утренней и вечерней служб
  IN.day = day; IN.serv = serv; IN.sPane.value.copy(dayC).multiplyScalar(.10 + 1.45 * day); IN.sOut.value.set(1, .52, .2).multiplyScalar((.05 + .30 * serv) * (1 - .92 * day)); IN.dayC = dayC; glow(0, 1);
}
/* t: время для дрожания огня, eye: насколько глаз привык к полутьме (0 снаружи, 1 внутри) */
export function glow(t, eye) {
  const k = .55 + .45 * eye, f = t ? 1 + .030 * Math.sin(t * 7.3) + .022 * Math.sin(t * 17.9 + 1.3) : 1, g = t ? 1 + .016 * Math.sin(t * 5.1 + 2) + .012 * Math.sin(t * 13.3) : 1, S = IN.scale || [.1, 4, 4];
  IN.sDay.value.copy(IN.dayC || IN.sPane.value).multiplyScalar(16 * k * (.012 + IN.day)); IN.sLow.value.set(1, .60, .27).multiplyScalar(S[1] * .62 * k * f); IN.sBig.value.set(1, .63, .30).multiplyScalar(S[2] * 1.05 * k * g * IN.serv); IN.sEnv.value = 1; IN.sFl.value.set(IN.fl * f, IN.fl * (.02 + .98 * IN.serv) * g);
}
IN.fl = 18; IN.day = 1; IN.serv = 1;
