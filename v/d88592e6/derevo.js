// Деревья: липы и берёзы с настоящими ветвями и листьями. Выращены в Блендере, в derevo-data.js лежит рецепт: оси ветвей и ветки-карточки, сетка собирается здесь.
// Вблизи дерево подробное, дальше листьев меньше и они крупнее; одно переходит в другое постепенно. На телефоне остаются простые деревья из city.js.
import * as T from './three.module.min.js';
import { DER } from './derevo-data.js';
import { OPT } from './opt.js';
const TAU = Math.PI * 2, bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, rest = () => new Promise(r => setTimeout(r, 0)), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const KIND = { L: 0, M: 0, Y: 0, B: 1 }, W = [[.92, .92], [.65, 1.30]], HUG = [{2:[[[0.83,0.87,0.76],[0.24,0.87,0.84]],[[0.26,0.82,0.74],[0.19,1.0,0.57]],[[0.16,1.0,0.19],[0.37,1.0,0.67]],[[0.04,0.85,0.14],[0.27,1.0,0.95]]]},{2:[[[0.07,0.69,1.0],[0.11,0.86,1.0]],[[0.06,0.51,0.73],[0.07,0.63,0.72]],[[0.07,1.0,0.95],[0.04,0.88,0.9]],[[0.04,0.98,1.0],[0.11,0.74,0.11]]],3:[[[0.14,0.35,0.95,0.7],[0.12,0.57,1.0,0.98]],[[0.07,0.3,0.75,0.04],[0.15,0.34,0.67,0.58]],[[0.04,0.9,1.0,0.43],[0.09,0.5,1.0,0.79]],[[0.13,0.51,1.0,0.88],[0.17,0.3,0.55,0.08]]]}], RECT = [i => [i % 2 * .5, (i >> 1) * .5, .5, .5], i => [i * .25, 0, .25, 1]];
export const FAR = { L: [30, 84], M: [27, 76], Y: [34, 95], B: [30, 84] };                                  // с какого расстояния дерево проще

function geo(P, N, V, C, I) { const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); f('position', P, 3); f('normal', N, 3); f('uv', V, 2); f('color', C, 3); g.setIndex(I); return g; }
/* ствол и ветви: трубка вокруг каждой оси; у корней ствол расширяется и расходится лопастями */
function wood(d, n, lod) {
  const cn = new Uint8Array(bin(d.n)), q = new Int16Array(bin(d.r)), P = [], N = [], V = [], C = [], I = [], b = n[0] === 'B', cut = [0, .045, .10][lod], a = [0, 0, 0], t = [0, 0, 0], u = [0, 0, 0]; let o = 0, R0 = q[3] / 20000;
  const cross = (r, x, y) => { r[0] = x[1] * y[2] - x[2] * y[1]; r[1] = x[2] * y[0] - x[0] * y[2]; r[2] = x[0] * y[1] - x[1] * y[0]; return r; }, nrm = v => { const l = Math.hypot(...v) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
  for (let c = 0; c < cn.length; c++) {
    const m = cn[c], at = i => { const j = (o + i) * 4; return [q[j] / d.k, q[j + 1] / d.k, q[j + 2] / d.k, q[j + 3] / 20000]; }, r0 = at(0)[3], trunk = c === 0; if (r0 < cut * R0 / .29 && c) { o += m; continue; }
    const S = Math.max(3, Math.min([14, 7, 4][lod], Math.round([4, 3, 3][lod] + r0 * [60, 24, 6][lod]))), rep = Math.max(1, Math.round(TAU * r0 / .8)), len = Math.min(1, TAU * r0 / .8 / rep) * 1.6, w = S + 1; let L = 0, prev = null, row = 0; const base = P.length / 3; nrm(cross(a, [0, 0, 0].fill(0).map((_, i) => at(1)[i] - at(0)[i]), Math.abs(at(1)[0] - at(0)[0]) < Math.abs(at(1)[1] - at(0)[1]) ? [1, 0, 0] : [0, 1, 0]));
    for (let i = 0; i < m; i++) {
      if (lod && trunk && i && i < m - 1 && at(i)[2] < .9 * R0 / .29 && i % (lod * 4)) continue; const p = at(i), e = at(Math.max(0, i - 1)), f = at(Math.min(m - 1, i + 1)); for (let k = 0; k < 3; k++) t[k] = f[k] - e[k]; nrm(t); const g = a[0] * t[0] + a[1] * t[1] + a[2] * t[2]; for (let k = 0; k < 3; k++) a[k] -= t[k] * g; nrm(a); cross(u, t, a); if (prev) L += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]); prev = p;
      const z = Math.max(p[2], -.1 * R0 / .29) * .29 / R0, fl = trunk && z < 4 ? 1 + .55 * Math.exp(-z / .24) + .10 * Math.exp(-z / 1.4) : 1, lb = trunk && z < 4 ? .20 * Math.exp(-z / .42) + .02 : 0;
      const k = b ? Math.min(1, Math.max(0, (p[3] - .016) / .026)) : Math.min(1, p[3] / .05), dk = b ? 1 - .62 * Math.exp(-((Math.max(p[2], 0) / .75) ** 1.4)) : 1, col = b ? [.24 + .76 * k, .165 + .835 * k, .125 + .875 * k] : [.72 + .28 * k, .66 + .34 * k, .56 + .44 * k];
      for (let j = 0; j <= S; j++) { const h = j / S * TAU, x = Math.cos(h), y = Math.sin(h), n0 = a[0] * x + u[0] * y, n1 = a[1] * x + u[1] * y, n2 = a[2] * x + u[2] * y, r = p[3] * fl * (1 + lb * Math.cos(5 * Math.atan2(n1, n0) + 1)); P.push(p[0] + n0 * r, p[2] + n2 * r, -p[1] - n1 * r); N.push(n0, n2, -n1); V.push(j / S * rep, L / len); C.push(col[0] * dk, col[1] * dk, col[2] * dk); }
      if (row++) { const v = base + (row - 2) * w; for (let j = 0; j < S; j++) I.push(v + j, v + j + 1, v + w + j + 1, v + j, v + w + j + 1, v + w + j); }
    } o += m;
  } return geo(P, N, V, C, I);
}
/* HUG: насколько карточка может сузиться по рядам слева и справа, не срезав листьев: меньше пустых точек для видеокарты.
   листва: у каждой карточки ось, сгиб вдоль неё и поникание; свет на неё ложится по округлости кроны, а не по плоскости */
function leaves(d, n, lod) {
  const p = new Int16Array(bin(d.p)), s = new Int8Array(bin(d.s)), u = new Uint8Array(bin(d.u)), kd = KIND[n[0]], M = p.length / 3, step = [1, n[0] === 'Y' ? 2 : 3, n[0] === 'Y' ? 5 : 9][lod], big = [1, n[0] === 'Y' ? 1.30 : 1.52, n[0] === 'Y' ? 1.85 : 2.30][lod], rows = kd ? [3, 2, 2][lod] : 2, hug = HUG[kd][rows], fold = !kd && !lod, J = fold ? [-1, 0, 1] : [-1, 1], P = [], N = [], V = [], C = [], I = [], X = [0, 0, 0], e = [0, 0, 0];
  const nr = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
  for (let c = 0; c * step < M; c++) {
    const i = c, a = [s[i * 9], s[i * 9 + 1], s[i * 9 + 2]].map(v => v / 127), f = [s[i * 9 + 3], s[i * 9 + 4], s[i * 9 + 5]].map(v => v / 127), g = [s[i * 9 + 6], s[i * 9 + 7], s[i * 9 + 8]].map(v => v / 127); nr(a); const t = a[0] * f[0] + a[1] * f[1] + a[2] * f[2]; for (let k = 0; k < 3; k++) f[k] -= a[k] * t; nr(f);
    const x = [a[1] * f[2] - a[2] * f[1], a[2] * f[0] - a[0] * f[2], a[0] * f[1] - a[1] * f[0]], w = u[i * 6], k = u[i * 6 + 1] / 180 * big, sag = u[i * 6 + 2] / 48, fo = u[i * 6 + 3] / 255, hu = (u[i * 6 + 4] / 255 - .5) * 10, br = u[i * 6 + 5] / 180, [u0, v0, du, dv] = RECT[kd](w), half = W[kd][0] * k / 2, l = W[kd][1] * k / rows, fx = c & 1 ? -1 : 1, b0 = P.length / 3, col = [br * (1 + .035 * hu), br, br * (1 - .05 * hu)];
    for (let q = 0; q < 3; q++) { X[q] = p[i * 3 + q] / d.k; e[q] = a[q]; } if (lod) for (let q = 0; q < 3; q++) X[q] -= a[q] * l * rows * (.5 - .5 / big) * .8;
    for (let r = 0; r <= rows; r++) {
      if (r) { e[2] -= sag / rows; nr(e); for (let q = 0; q < 3; q++) X[q] += e[q] * l; } const m = f.slice(), h = m[0] * e[0] + m[1] * e[1] + m[2] * e[2]; for (let q = 0; q < 3; q++) m[q] -= e[q] * h; nr(m);
      for (const j of J) { const jj = j * (j ? hug[w][j * fx < 0 ? 0 : 1][r] : 1), z = fold ? fo * half * Math.abs(jj) : 0, y = [0, 1, 2].map(q => X[q] + x[q] * half * jj - m[q] * z), v = nr([0, 1, 2].map(q => g[q] * .74 + m[q] * .36 + x[q] * j * fo * .22)); P.push(y[0], y[2], -y[1]); N.push(v[0], v[2], -v[1]); V.push(u0 + du * (.5 + .5 * jj * fx), v0 + dv * r / rows); C.push(...col); }
    }
    const n1 = J.length; for (let r = 0; r < rows; r++) for (let j = 0; j + 1 < n1; j++) { const v = b0 + r * n1 + j; I.push(v, v + 1, v + n1 + 1, v, v + n1 + 1, v + n1); }
  } return geo(P, N, V, C, I);
}

/* края листьев: вблизи обычная вырезка, вдали вырезка с шумом, чтобы крона не редела и не превращалась в кляксы; тем же шумом один вид дерева переходит в другой */
const CUT = `
varying float vF;
float lgn( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); }
void leafFade() { float m = lgn( gl_FragCoord.yx + 37. + uMisc.x * 3.77 ); if ( vF >= 0. ? m > vF : m < - vF ) discard; }
void leafCut( float a, vec2 q ) { vec2 x = dFdx( q ), y = dFdy( q ); float mip = max( 0., .5 * log2( max( dot( x, x ), dot( y, y ) ) + 1e-8 ) ), n = lgn( gl_FragCoord.xy + uMisc.x * 5.588238 ); if ( a < mix( .40, .10 + .72 * n, clamp( mip * .45 - .2, 0., 1. ) ) ) discard; leafFade(); }
`;
const VERT = s => { s.vertexShader = 'invariant gl_Position;\nattribute float aF; varying float vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = aF;'); };
/* свет на листьях дешевле, вид тот же. Небо считается по вершинам: наклон листвы меняется плавно, по округлости кроны. Проб тени четыре вместо восьми, остальное добирает накопление кадров */
const SKYV = s => {
  s.vertexShader = s.vertexShader.replace('void main() {', `varying vec3 vLi; uniform sampler2D envMap; uniform mat3 envMapRotation; uniform float envMapIntensity; uniform vec3 uSun;
#define ENVMAP_TYPE_CUBE_UV
#define CUBEUV_TEXEL_WIDTH ( 1. / float( textureSize( envMap, 0 ).x ) )
#define CUBEUV_TEXEL_HEIGHT ( 1. / float( textureSize( envMap, 0 ).y ) )
#define CUBEUV_MAX_MIP ( log2( float( textureSize( envMap, 0 ).y ) ) - 2. )
${T.ShaderChunk.cube_uv_reflection_fragment}
void main() {`).replace('#include <normal_vertex>', `#include <normal_vertex>
{ vec3 lfV = normalize( ( viewMatrix * vec4( uSun, 0. ) ).xyz ), nV = normalize( normalize( transformedNormal ) + lfV * .34 ); vLi = textureCubeUV( envMap, envMapRotation * inverseTransformDirection( nV, viewMatrix ), 1. ).rgb * PI * envMapIntensity; }`);
  const C = T.ShaderChunk.lights_pars_begin, a = C.indexOf('float sunShade('), b = C.indexOf('float cloudShade('), few = C.slice(a, b).replace('sunShade(', 'sunShade4(').replace(/k < 8/g, 'k < 4').replace(/\/ 8\./g, '/ 4.');
  s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vLi;\nvoid main() {').replace('#include <lights_fragment_maps>', 'iblIrradiance += vLi; radiance += vLi * RECIPROCAL_PI;'); if (a >= 0 && few.includes('k < 4')) s.fragmentShader = s.fragmentShader.replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${few}\n#define sunShade sunShade4\n`);
};
const MAIN = (s, t) => { s.fragmentShader = s.fragmentShader.replace('void main() {', t + 'void main() {'); };

/* кто где растёт. На снимках сада с 1890-х годов по 1910-й только лиственные деревья: зимой 1910 года и весной 1904-го ни одного зелёного. Берёзы со светлыми стволами есть на снимке 1895 года, их места здесь условные */
const BER = [[1, -58], [97, -22], [101, -14], [106, -9], [149, 0], [159, 9]];
const kinds = ([x, z, s], i) => s < .5 ? 'Y' + (i % 3 + 1) : BER.some(b => Math.hypot(b[0] - x, b[1] - z) < 1.5) ? 'B' + (i % 2 + 1) : s < .8 || z > 100 ? 'M' + (i % 2 + 1) : 'L' + (i % 2 + 1);

export async function derevo({ spots, ground, aniso = 4 }) {
  const load = (u, srgb) => new Promise((ok, no) => new T.TextureLoader().load(new URL(u, import.meta.url).href, t => { if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; ok(t); }, undefined, no)), wrap = t => { t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  const [l0, l1, b0, n0, b1, n1] = await Promise.all([load('./der-l.webp', 1), load('./der-b.webp', 1), load('./der-kl.jpg', 1).then(wrap), load('./der-kln.jpg').then(wrap), load('./der-kb.jpg', 1).then(wrap), load('./der-kbn.jpg').then(wrap)]); await rest();
  const leaf = (map, size, tone, exact = OPT.leaf) => {
    const m = new T.MeshStandardMaterial({ map, color: tone, roughness: .82, metalness: 0, side: T.DoubleSide, alphaTest: .30, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: OPT.leaf ? 0 : -1, polygonOffsetUnits: OPT.leaf ? -4 : -2 }), z = new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: .30, colorWrite: false, fog: false });
    const cut = `leafCut( diffuseColor.a, vMapUv * vec2( ${size[0]}., ${size[1]}. ) );`;
    if (exact) { m.depthFunc = T.EqualDepth; m.polygonOffset = false; } m.customProgramCacheKey = () => 'лист' + size + exact + OPT.leaf;      // маска уже отметила передний лист: красится только он, вырезать второй раз не нужно
    m.onBeforeCompile = s => {
      if (OPT.leaf) SKYV(s); VERT(s); MAIN(s, CUT); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', exact ? '' : cut).replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 lfS = normalize( ( viewMatrix * vec4( uSun, 0. ) ).xyz ), normal = normalize( normalize( vNormal ) + lfS * .34 ), nonPerturbedNormal = normal;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ reflectedLight.directSpecular *= .12; reflectedLight.indirectSpecular *= .30; reflectedLight.indirectDiffuse *= vec3( 1.06, 1., .78 ); float th = max( 0., dot( - geometryViewDir, lfS ) ); reflectedLight.directDiffuse += directionalLights[ 0 ].color * sunLit * ( .08 + .38 * th * th * th ) * diffuseColor.rgb * vec3( 1.25, 1.15, .35 ) * RECIPROCAL_PI; }      // лист просвечивает, когда солнце за ним
#endif`); };
    z.onBeforeCompile = s => { VERT(s); MAIN(s, 'uniform vec4 uMisc;\n' + CUT); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', cut); }; return [m, z];
  };
  const bark = (map, normalMap) => { const m = new T.MeshStandardMaterial({ map, normalMap, roughness: .95, metalness: 0, vertexColors: true }); m.onBeforeCompile = s => { VERT(s); MAIN(s, CUT); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'leafFade();\n#include <map_fragment>'); }; return m; };
  const LA = [[l0, [1024, 1024], new T.Color(.70, .74, .50)], [l1, [1024, 1024], new T.Color(.74, .76, .50)]], LEAF = LA.map(a => leaf(...a)), BARK = [bark(b0, n0), bark(b1, n1)], root = new T.Group(), casts = [], G = {}, list = [], q = new T.Object3D(), c = new T.Color(); root.name = 'деревья';
  /* кто где растёт */
  spots.forEach((p, i) => { const n = kinds(p, i), h = 10.37 * p[2], k = h / DER[n].H, r = v => { const s = Math.sin(i * 12.9898 + v * 78.233) * 43758.5453; return s - Math.floor(s); }; q.position.set(p[0], ground(p[0], p[1]), p[1]); q.rotation.set((r(1) - .5) * .07, p[3] + r(4) * 6, (r(2) - .5) * .07); q.scale.set(k * (.95 + .1 * r(3)), k, k * (.95 + .1 * r(5))); q.updateMatrix(); c.setRGB(.93 + .16 * r(6), .96 + .09 * r(7), .88 + .16 * r(8)); list.push({ n, m: q.matrix.clone(), c: c.clone(), x: p[0], y: q.position.y + h * .52, z: p[1], h, r: Math.max(h * .54, DER[n].R * k * 1.25), old: -1 }); });
  for (const n of new Set(list.map(t => t.n))) {
    const L = list.filter(t => t.n === n), g = G[n] = { L, lod: [] };
    for (let e = 0; e < 3; e++) {
      const lf = leaves(DER[n], n, e), wd = wood(DER[n], n, e), aF = new T.InstancedBufferAttribute(new Float32Array(L.length).fill(1), 1), iM = new T.InstancedBufferAttribute(new Float32Array(L.length * 16), 16), iC = new T.InstancedBufferAttribute(new Float32Array(L.length * 3), 3); for (const a of [aF, iM, iC]) a.setUsage(T.DynamicDrawUsage); lf.setAttribute('aF', aF); wd.setAttribute('aF', aF); const [m, z] = LEAF[KIND[n[0]]];
      const mk = (g0, mt, o) => { const im = new T.InstancedMesh(g0, mt, L.length); im.instanceMatrix = iM; im.count = 0; im.frustumCulled = false; im.renderOrder = o; root.add(im); return im; }; const a = mk(lf, z, OPT.leaf ? -5 : 3), b = mk(lf, m, 4), w = mk(wd, BARK[KIND[n[0]]], 0); b.instanceColor = iC; g.lod.push({ all: [a, b, w], w, aF, iM, iC, n: 0 }); await rest();
    }
  }
  /* тень отбрасывает упрощённое дерево: карта тени не зависит от того, где стоит зритель */
  for (const n in G) for (const zone of [t => t.z > 80, t => t.z <= 80 && t.x < -12, t => t.z <= 80 && t.x >= -12]) { const L = G[n].L.filter(zone); if (!L.length) continue; const [a, b, w] = G[n].lod[1].all; for (const m of [b, w]) { const im = new T.InstancedMesh(m.geometry, m.material, L.length); L.forEach((t, i) => im.setMatrixAt(i, t.m)); im.computeBoundingSphere(); casts.push(im); } }
  const fr = new T.Frustum(), pv = new T.Matrix4(), was = new T.Matrix4(), S = new T.Sphere(); let first = true;
  function tick(cam) {                                                       // какие деревья видны и какими их рисовать
    cam.updateMatrixWorld(); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (!first && pv.equals(was)) return; was.copy(pv); first = false; fr.setFromProjectionMatrix(pv); const { x, y, z } = cam.position;
    for (const n in G) {
      const F = FAR[n[0]], D = G[n].lod; for (const d of D) d.n = 0;
      for (const t of G[n].L) {
        if (t.hid) continue; S.center.set(t.x, t.y, t.z); S.radius = t.r; if (!fr.intersectsSphere(S)) continue; const d = Math.hypot(x - t.x, y - t.y, z - t.z), a = sm(F[0] * .84, F[0] * 1.16, d), b = sm(F[1] * .86, F[1] * 1.14, d), put = (e, f) => { const o = D[e], i = o.n++; t.m.toArray(o.iM.array, i * 16); t.c.toArray(o.iC.array, i * 3); o.aF.array[i] = f; };
        if (a < 1) put(0, a > 0 ? 1 - a : 1); if (a > 0 && b < 1) put(1, a < 1 ? a - 1 : b > 0 ? 1 - b : 1); if (b > 0) put(2, b < 1 ? b - 1 : 1);
      }
      for (const d of D) { for (const m of d.all) m.count = d.n; if (OPT.leaf) { let h = d.n; for (let i = 0; i < d.n; i++) h = (h * 31 + d.iM.array[i * 16 + 12] * 97 + d.iM.array[i * 16 + 14] * 13 + d.aF.array[i] * 1009) % 1e9; if (h === d.h) continue; d.h = h; } if (d.n) for (const a of [d.aF, d.iM, d.iC]) { a.clearUpdateRanges(); a.addUpdateRange(0, d.n * a.itemSize); a.needsUpdate = true; } }
    }
  }
  /* совпадает ли глубина маски и окраски до последнего знака, решает видеокарта: проверяется на одном дереве каждого вида. Не совпала, берётся вырезка с запасом */
  function exact(R, scene) {
    if (!OPT.leaf) return; const c = new T.PerspectiveCamera(60, 1, .08, 2600), N = 160, t = new T.WebGLRenderTarget(N, N), px = new Uint8Array(N * N * 4), hid = scene.children.filter(o => o !== root && !o.isLight && o.visible), old = R.getRenderTarget(), k0 = new T.Color(), a0 = R.getClearAlpha(), au = R.autoClear; R.getClearColor(k0); hid.forEach(o => { o.visible = false; }); R.setClearColor(0, 1); R.autoClear = true;
    const all = Object.values(G).flatMap(g => g.lod.map(l => l.all)), shot = () => { R.setRenderTarget(t); R.render(scene, c); R.readRenderTargetPixels(t, 0, 0, N, N, px); let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i] < 128) n++; return n; }, res = [];
    try { for (const K of [0, 1]) { const q = list.find(e => KIND[e.n[0]] === K); if (!q) continue; c.position.set(q.x + q.h * .8, q.y, q.z + q.h * .2); c.lookAt(q.x, q.y, q.z); first = true; tick(c); for (const a of all) { a[2].visible = false; a[1].visible = false; } for (const l of LEAF) l[1].colorWrite = true; const n0 = shot(); for (const l of LEAF) l[1].colorWrite = false; for (const a of all) a[1].visible = true; const n1 = shot(); res.push([n0, n1]);
      if (!n0 || n1 < n0 * .985) { const m = leaf(...LA[K], false)[0]; for (const n in G) if (KIND[n[0]] === K) for (const l of G[n].lod) l.all[1].material = m; } } } finally { for (const a of all) a[2].visible = a[1].visible = true; hid.forEach(o => { o.visible = true; }); R.setRenderTarget(old); R.setClearColor(k0, a0); R.autoClear = au; t.dispose(); first = true; } return res;
  }
  return { redo: () => { first = true; }, exact, root, casts, maps: [l0, l1, b0, n0, b1, n1], tick, rest, list, solid: Object.values(G).flatMap(g => g.lod.map(d => d.w)), G };
}
