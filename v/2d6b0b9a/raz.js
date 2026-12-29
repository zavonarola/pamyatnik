// Распаковка готовых моделей: сжатые вершины и грани, цвет, шероховатость и металл лежат в вершинах. Нужна кресту и фигуре у памятника.
import * as T from './three.module.min.js';

export const able = typeof DecompressionStream === 'function' && typeof Response === 'function';
const rest = () => globalThis.rush ? globalThis.rush() : new Promise(r => setTimeout(r, 10));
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
const put = (s, k, v) => { if (!s.includes(k)) throw new Error('нет куска ' + k); return s.replace(k, v); };
/* материал: цвет, шероховатость и металл берутся из вершин */
function skin(key, o = {}) {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1, ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = put(put(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 col, rm; varying vec4 vC, vM;'), '#include <begin_vertex>', '#include <begin_vertex>\nvC = vec4(col.rgb * col.rgb, col.a * col.a); vM = vec4(rm.xy, rm.zw * rm.zw);');
    let f = put(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec4 vC, vM;'); f = put(f, '#include <color_fragment>', 'diffuseColor.rgb *= vC.rgb;'); f = put(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = vM.x;'); s.fragmentShader = put(f, '#include <metalnessmap_fragment>', 'float metalnessFactor = vM.y;');
  }; m.customProgramCacheKey = () => 'raz' + key; return m;
}
export async function figure(load, name) {
  const { META, DATA } = await load(); await rest(); const B = await inflate(DATA), m = new T.Mesh(part(B, META.parts[0]), skin('out')); m.position.set(...META.c); m.scale.setScalar(META.h); m.updateMatrix(); m.matrixAutoUpdate = false; m.name = name; m.castShadow = m.receiveShadow = true; return m;
}
export { inflate, part, skin };
