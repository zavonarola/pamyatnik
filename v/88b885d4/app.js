// Сцена, свет, прогулка и подписи
import * as T from './three.module.min.js';
import { monument, L } from './geometry.js';
import { materials, canvas, texture, speckle, blot, rnd, std, leaf } from './textures.js';
import { surroundings, treeSpots, treeGeometry, ground, WATER } from './city.js';
import { solid, solidAt, move, stand } from './walk.js';
import { pal, inYard } from './bkd.js';
import { RULERS } from './data.js';
import { SRC, POINTS, HOME, YARD_NAME, GARDEN, PLACES, LOW } from './facts.js';
import { initMap } from './map.js';
import { STATUE } from './statue-data.js';
import { AO } from './ao-data.js';

const $ = id => document.getElementById(id), touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const wait = () => new Promise(r => setTimeout(r));
const progress = async v => { $('bar').style.width = Math.round(v * 100) + '%'; await wait(); };

/* Две карты теней: у памятника и у Царь-колокола. Светит одно солнце, тени обеих карт перемножаются. */
{ const C = T.ShaderChunk, k = 'lights_fragment_begin', a = C[k].indexOf('directionalLightShadow = directionalLightShadows[ i ];'), b = C[k].indexOf('#endif', a), c = C[k].indexOf('RE_Direct( directLight', b), e = C[k].indexOf(';', c) + 1, body = C[k].slice(a, b).replace('directLight.color *=', 'sunShade *=').replace('directLight.visible && receiveShadow', 'receiveShadow');
  if (a > 0 && c > 0) { let t = C[k].slice(0, a) + 'directLight.color *= sunShade;\n\t\t' + C[k].slice(b, c) + '#if ( UNROLLED_LOOP_INDEX == 0 )\n\t\t' + C[k].slice(c, e) + '\n\t\t#endif' + C[k].slice(e); const p = t.lastIndexOf('#pragma unroll_loop_start', a); t = t.slice(0, p) + 'float sunShade = 1.0;\n\t#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n\t#pragma unroll_loop_start\n\tfor ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {\n\t\t' + body + '\n\t}\n\t#pragma unroll_loop_end\n\t#endif\n\t' + t.slice(p); C[k] = t; } }

/* ---------------------------------------------------------- рендер */
const R = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__test });
const keep = { get(k, d) { try { return JSON.parse(localStorage.getItem('a2-' + k)) ?? d; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem('a2-' + k, JSON.stringify(v)); } catch (_) {} } };
const maxR = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2, Math.max(1, Math.sqrt((touch ? 1.7e6 : 2.9e6) / (innerWidth * innerHeight)))); let ratio = Math.min(maxR, Math.max(.7, +keep.get('ratio', touch ? 1.2 : maxR) || 1)); R.setPixelRatio(ratio);   // чёткость: телефон начинает с малой, дальше подбирает adapt()
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
if (touch) T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(/(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \))[\s\S]*?(#elif defined\( SHADOWMAP_TYPE_VSM \))/, `$1
			vec2 ts = 1. / shadowMapSize, uv = shadowCoord.xy * shadowMapSize - .5, fr = fract( uv ); uv = ( floor( uv ) + .5 ) * ts;
			shadow = mix( mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( ts.x, 0. ), shadowCoord.z ), fr.x ), mix( texture2DCompare( shadowMap, uv + vec2( 0., ts.y ), shadowCoord.z ), texture2DCompare( shadowMap, uv + ts, shadowCoord.z ), fr.x ), fr.y );
		$2`);   // телефону хватает четырёх выборок тени вместо шестнадцати
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .08, 2600); scene.fog = new T.FogExp2('#c9d3da', .00105);

/* затенение углов: посчитано заранее для каждой вершины, действует только на рассеянный свет */
function withAO(m) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ao; varying float vAo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo = ao;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo;').replace('#include <aomap_fragment>', 'float occ = .16 + .84 * clamp(vAo, 0., 1.);\nreflectedLight.indirectDiffuse *= occ;\nreflectedLight.indirectSpecular *= mix(occ, 1., .15) * occ;');
  }; m.customProgramCacheKey = () => 'ao'; return m;
}
function setAO(g, k) { const n = g.attributes.position.count, a = AO[k] && bytes(AO[k]); g.setAttribute('ao', new T.BufferAttribute(a && a.length === n ? a : new Uint8Array(n).fill(230), 1, true)); }

/* ------------------------------------------------------ небо и солнце */
const skyU = { sun: { value: new T.Vector3(0, 1, 0) }, top: { value: new T.Color() }, hor: { value: new T.Color() }, low: { value: new T.Color() }, glow: { value: new T.Color() }, map: { value: null }, cl: { value: .9 } };
const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader: 'uniform vec3 sun,top,hor,low,glow;uniform sampler2D map;uniform float cl;varying vec3 v;void main(){vec3 d=normalize(v);float h=d.y;vec3 c=h>0.?mix(hor,top,1.-pow(1.-h,3.2)):mix(hor,low,min(1.,-h*5.));float s=max(dot(d,sun),0.);c+=glow*(pow(s,7.)*.32+pow(s,90.)*.8);if(h>.01){vec2 u=d.xz/(h+.16)*.17;float k=texture2D(map,u).r*.62+texture2D(map,u*2.7+.3).r*.38;k=smoothstep(.34,.60,k)*smoothstep(.01,.2,h)*cl;c=mix(c,mix(hor*1.08,vec3(1.)*max(hor.r,.12)*1.12,.5)+glow*pow(s,5.)*.35,k*.75);}c+=vec3(6.,4.8,3.)*smoothstep(.99955,.9998,dot(d,sun))*step(0.,h);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
{ const c = canvas(512, 512, (x, w, h) => { x.fillStyle = '#5a5a5a'; x.fillRect(0, 0, w, h); blot(x, w, h, 'rgba(255,255,255,.20)', 90, 70); blot(x, w, h, 'rgba(0,0,0,.20)', 80, 60); blot(x, w, h, 'rgba(255,255,255,.16)', 200, 26); blot(x, w, h, 'rgba(0,0,0,.14)', 180, 22); }, 1); skyU.map.value = texture(c, false); }
const sky = new T.Mesh(new T.SphereGeometry(2000, 32, 18), skyM); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
const envScene = new T.Scene(); envScene.add(new T.Mesh(new T.SphereGeometry(50, 24, 14), skyM.clone())); envScene.children[0].material.uniforms = skyU; const pm = new T.PMREMGenerator(R); let envT = null;
const sunL = new T.DirectionalLight('#fff', 4), hemi = new T.HemisphereLight('#cfe0f2', '#8c7f68', .3), tgt = new T.Object3D(); scene.add(sunL, hemi, tgt); sunL.target = tgt; tgt.position.set(0, 3, -1);
sunL.castShadow = true; sunL.shadow.mapSize.setScalar(touch ? 2048 : 4096); Object.assign(sunL.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 10, far: 260 }); sunL.shadow.bias = -.00035; sunL.shadow.normalBias = touch ? .06 : .035; sunL.shadow.radius = 2;
const sunB = new T.DirectionalLight('#fff', 0), tgB = new T.Object3D(); sunB.target = tgB; tgB.position.set(70, 0, 122.8); sunB.castShadow = true; sunB.shadow.mapSize.setScalar(touch ? 1024 : 2048); Object.assign(sunB.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 10, far: 230 }); sunB.shadow.bias = -.0004; sunB.shadow.normalBias = .03; sunB.shadow.radius = 2; scene.add(sunB, tgB);
const lamps = [[-12.925, 3.5, -12.775], [12.925, 3.5, -12.775], [-12.95, 5.3, 12.95], [12.95, 5.3, 12.95], [-19.36, 4.1, 11.52], [19.36, 4.1, 11.35]].map((p, i) => { const l = new T.PointLight(i < 4 ? '#ffc27a' : '#ffdcae', 0, i < 4 ? 24 : 46, 1.7); l.position.set(...p); l.visible = false; scene.add(l); return l; });
let glass = null;
const LAT = 55.75 * Math.PI / 180, DEC = 9.6 * Math.PI / 180, SOUTH = [.59, -.807], WEST = [.807, .59];   // 28 августа 1898 года, стороны света с генплана
const mixC = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
/* вторая карта теней переезжает туда, где человек: к Царь-колоколу или во двор к Спасу на Бору */
const YC = pal(53, 66), SPOT = { bell: [70, 0, 122.8, 21], yard: [YC[0], 9, YC[1], 41] }, sunDir = new T.Vector3(0, 1, 0); let spot = 'bell';
function shadeAt(k) { if (k === spot) return; spot = k; const [x, y, z, h] = SPOT[k], c = sunB.shadow.camera; tgB.position.set(x, y, z); tgB.updateMatrixWorld(); sunB.position.copy(sunDir).multiplyScalar(120).add(tgB.position); Object.assign(c, { left: -h, right: h, top: h, bottom: -h }); c.updateProjectionMatrix(); sunB.shadow.normalBias = k === 'bell' ? .03 : .05; R.shadowMap.needsUpdate = dirty = true; }
function setSun(h) {
  const H = (h - 12) * Math.PI / 12, sa = Math.sin(LAT) * Math.sin(DEC) + Math.cos(LAT) * Math.cos(DEC) * Math.cos(H), al = Math.asin(sa), A = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(DEC) * Math.cos(LAT)), c = Math.cos(al), k = [SOUTH[0] * Math.cos(A) + WEST[0] * Math.sin(A), SOUTH[1] * Math.cos(A) + WEST[1] * Math.sin(A)];
  const d = new T.Vector3(c * k[0], sa, c * k[1]), deg = al * 57.3, day = T.MathUtils.smoothstep(deg, -5, 9), high = T.MathUtils.smoothstep(deg, 4, 32), night = 1 - T.MathUtils.smoothstep(deg, -7, 3);
  sunDir.copy(d); skyU.sun.value.copy(d); skyU.top.value.copy(mixC('#16213f', mixC('#5d83ab', '#3a70b0', high), day)); skyU.hor.value.copy(mixC('#4a5068', mixC('#efc79a', '#c6d8e4', high), day)); skyU.low.value.copy(mixC('#262833', '#8f8a7c', day)); skyU.glow.value.copy(mixC('#5a2c1c', '#ffd9a0', day)).multiplyScalar(.25 + .75 * day); skyU.cl.value = .35 + .6 * day;
  sunL.position.copy(d).multiplyScalar(130).add(tgt.position); sunL.color.copy(mixC('#ff9a55', mixC('#ffcf94', '#fff1dc', high), day)); sunL.intensity = deg < -.5 ? 0 : (3.1 + 1.7 * high) * T.MathUtils.smoothstep(deg, -.5, 8) + .15; sunL.castShadow = deg > .5; sunB.position.copy(d).multiplyScalar(120).add(tgB.position); sunB.castShadow = deg > .5;
  hemi.intensity = .34 + .26 * day; scene.fog.color.copy(skyU.hor.value).lerp(skyU.top.value, .18); scene.environmentIntensity = .75 + .42 * day;
  const old = envT; envT = pm.fromScene(envScene, .015, .1, 100); scene.environment = envT.texture; if (old) old.dispose();
  const on = night > .02; for (const [i, l] of lamps.entries()) { l.visible = on; l.intensity = night * (i < 4 ? 26 : 150); } if (glass) glass.emissiveIntensity = .3 + night * 5;
  R.shadowMap.needsUpdate = true; dirty = true;
  $('hour').textContent = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`; $('alt').textContent = deg > -.5 ? `солнце ${Math.max(0, Math.round(deg))}° над горизонтом` : 'после заката, горят лампадарии';
}
let dirty = true, BELLO = null;

/* ----------------------------------------------------------- сборка */
let M;
async function build() {
  M = await materials({ q: touch ? .6 : 1, aniso: Math.min(touch ? 4 : 8, R.capabilities.getMaxAnisotropy()), step: v => progress(v * .7) }); glass = M.glass;
  const flat = /^(frieze_|inscription|portraits|mosaicKey|orn(Band|Frieze|Strip|Pilaster|Spandrel|Boss)|keyGold|panel|capStone)/;
  const B = monument(), G = B.geometries(); solid(G); await progress(.76);
  for (const [k, g] of Object.entries(G)) { setAO(g, k); const m = new T.Mesh(g, withAO(M[k] || M.gold)); m.castShadow = !flat.test(k) && k !== 'paving' && k !== 'paveGal' && k !== 'greenGranite'; m.receiveShadow = true; m.name = k; m.matrixAutoUpdate = false; scene.add(m); }
  { const g = new T.BufferGeometry(), q = new Int16Array(bytes(STATUE.p).buffer), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = q[i] / STATUE.k; g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(STATUE.i).buffer), 1)); g.computeVertexNormals(); g.setAttribute('ao', new T.BufferAttribute(bytes(STATUE.ao), 1, true)); const m = new T.Mesh(g, withAO(M.statue)); m.position.y = 4.78; m.castShadow = m.receiveShadow = true; scene.add(m); }
  await progress(.82); city(); await progress(.95); points(); setSun(+$('sun').value);
}
let bellP = null; const wantBell = () => bellP ||= tsarBell().catch(e => console.warn('Царь-колокол остался простым:', e));
async function tsarBell() {                                          // подробный Царь-колокол: на компьютере сразу после памятника, на телефоне когда к нему идут
  const { bell } = await import('./bell.js'), b = await bell({ touch, aniso: Math.min(touch ? 4 : 8, R.capabilities.getMaxAnisotropy()) }); for (const t of b.maps || []) { R.initTexture(t); await b.rest(); }   // карты уходят в видеопамять по одной, без рывка
  b.full(true); scene.add(b.root); await R.compileAsync?.(scene, cam); b.lod(cam.position);
  for (const m of scene.children.filter(m => /^old/.test(m.name))) { scene.remove(m); m.geometry.dispose(); } solidAt(1, b.solids, b.center.x, b.center.z, 8); BELLO = b; R.shadowMap.needsUpdate = dirty = true; window.bellReady = 1;
}
/* Большие сетки делятся на куски: что за спиной, не рисуется, ближнее рисуется раньше дальнего. Вершины общие, у куска свой список треугольников. */
function pieces(g, most = 1500, wide = 48) {
  const P = g.attributes.position.array, I = g.index ? g.index.array : Uint32Array.from({ length: P.length / 3 }, (_, i) => i), n = I.length / 3; if (n < most * 1.4) return [g];
  const C = new Float32Array(n * 2), out = []; for (let i = 0; i < n; i++) for (const q of [0, 1]) C[i * 2 + q] = (P[I[i * 3] * 3 + q * 2] + P[I[i * 3 + 1] * 3 + q * 2] + P[I[i * 3 + 2] * 3 + q * 2]) / 3;
  const cut = L => {
    const a = [1e9, 1e9], b = [-1e9, -1e9]; for (const i of L) for (const q of [0, 1]) { const v = C[i * 2 + q]; if (v < a[q]) a[q] = v; if (v > b[q]) b[q] = v; }
    const q = b[0] - a[0] > b[1] - a[1] ? 0 : 1, m = (a[q] + b[q]) / 2; if (L.length > most && b[q] - a[q] > wide) { cut(L.filter(i => C[i * 2 + q] < m)); cut(L.filter(i => C[i * 2 + q] >= m)); return; }
    const k = new I.constructor(L.length * 3), h = new T.BufferGeometry(), B = new T.Box3(), v = new T.Vector3(); L.forEach((i, j) => { for (let t = 0; t < 3; t++) { const w = k[j * 3 + t] = I[i * 3 + t]; B.expandByPoint(v.fromArray(P, w * 3)); } });
    for (const [name, at] of Object.entries(g.attributes)) h.setAttribute(name, at); h.setIndex(new T.BufferAttribute(k, 1)); h.boundingBox = B; h.boundingSphere = B.getBoundingSphere(new T.Sphere()); out.push(h);
  }; cut(Array.from({ length: n }, (_, i) => i)); return out;
}
/* Спас на Бору и двор дворца: на компьютере грузятся после колокола, на телефоне когда туда нажали */
let SPASO = null, spasP = null; const wantSpas = () => spasP ||= spasYard().catch(e => console.warn('Спас на Бору остался простым:', e));
async function spasYard() {
  const { spas } = await import('./spas.js'), s = await spas({ touch, aniso: Math.min(touch ? 4 : 8, R.capabilities.getMaxAnisotropy()) }); for (const t of s.maps) { R.initTexture(t); await s.rest(); }
  scene.add(s.root); await R.compileAsync?.(scene, cam); for (const m of scene.children.filter(m => /^(spas0|court0)/.test(m.name))) { scene.remove(m); m.geometry.dispose(); } solidAt(2, s.solids, s.center.x, s.center.z, 18); SPASO = s; R.shadowMap.needsUpdate = dirty = true; window.spasReady = 1;
  // из двора не видно ничего, что ниже дворцовых стен: такое там не рисуется
  const c = new T.Vector3(); s.behind = scene.children.filter(m => { if (m === s.root || m === sky || m.isLight || m.isSprite) return false; if (m === BELLO?.root) return true; if (!m.isMesh) return false; const g = m.isInstancedMesh ? m : m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere; c.copy(b.center).applyMatrix4(m.matrixWorld); const d = Math.hypot(c.x - YC[0], c.z - YC[1]) - b.radius - 36; return d > 0 && (c.y + b.radius + .8 - 1.65) / d < .30; });
}
const late = { 'Царь-колокол': [() => BELLO, wantBell, 'Подгружаю подробный колокол'], 'Спас на Бору': [() => SPASO, wantSpas, 'Подгружаю Спас на Бору'] };
function city() {
  const S = surroundings(), C = { cWhite: 0, cGold: 0, cSilver: 0, cGreen: '#5d7363', cGrey: '#8d9294', cWall: 0, cDark: '#23211f', cStone: '#a89f92', cQuay: '#b0a791', terR: '#b4573d', spas0w: '#ece5d3', spas0r: '#42695f', oldStone: '#a89f92', trunkB: '#4a3a2c', rib: '#cfc08e', hR: '#8a5a47', pDark: '#24242a', pTrous: '#3b3a3d', pShoe: '#16151a', pSkin: '#c99a7c', pHair: '#3b281c', pLight: '#ddd3c0', pBlue: '#41546e', pRose: '#8f5c62', pBrown: '#5c4635', pGreen: '#3d4a3a', pStraw: '#cdb98d' };
  const win = (w, h, base, a, b, frame) => { const t = texture(canvas(128, 168, (x, W, H) => { speckle(x, W, H, base, [frame], 260, 1, 2); x.fillStyle = frame; x.fillRect(W * .28, H * .2, W * .44, H * .56); x.fillStyle = '#39434b'; x.fillRect(W * .33, H * .25, W * .34, H * .48); x.fillStyle = frame; x.fillRect(W * .485, H * .25, W * .03, H * .48); x.fillRect(W * .33, H * .42, W * .34, H * .025); x.fillRect(W * .22, H * .78, W * .56, H * .03); }, 1)); t.repeat.set(1 / w, 1 / h); t.offset.set(0, .16); return std({ map: t, roughness: .85 }); };
  const D = { cPalace: win(3.3, 4.9, '#e0d3b2', 0, 0, '#f4efe2'), court0: win(3.9, 6.8, '#e6cf9c', 0, 0, '#f4efe2'), terG: std({ color: '#b98f45', metalness: .55, roughness: .45 }), spas0g: std({ color: '#d9a63f', metalness: .9, roughness: .3 }), hA: win(3.2, 3.6, '#d8c9a4', 0, 0, '#eee6d2'), hB: win(3, 3.5, '#c9b7a6', 0, 0, '#e8dfd2'), hC: win(3.1, 3.6, '#b9a58c', 0, 0, '#e2d8c6'), hD: win(3, 3.4, '#cdb99a', 0, 0, '#efe7d6'),
    cWall: std({ roughness: .9, map: (() => { const t = texture(canvas(256, 256, (x, w, h) => { x.fillStyle = '#a57b68'; x.fillRect(0, 0, w, h); for (let j = 0; j < 32; j++) for (let i = 0; i < 9; i++) { const v = rnd() * 26 - 13; x.fillStyle = `rgb(${166 + v | 0},${124 + v | 0},${104 + v | 0})`; x.fillRect((i - (j % 2) / 2) * w / 8 + 1, j * 8 + 1, w / 8 - 2, 6); } blot(x, w, h, 'rgba(236,226,206,.28)', 26, 46); blot(x, w, h, 'rgba(60,34,26,.16)', 16, 40); }, 1)); t.repeat.set(1 / 3.2, 1 / 3.2); return t; })() }),
    cWhite: std({ roughness: .88, map: (() => { const t = texture(canvas(512, 512, (x, w, h) => { x.fillStyle = '#e6e2d7'; x.fillRect(0, 0, w, h); for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) { const v = rnd() * 9 - 4.5; x.fillStyle = `rgb(${229 + v | 0},${225 + v | 0},${214 + v | 0})`; x.fillRect((i - (j % 2) / 2) * w / 5.5, j * h / 12, w / 5.5 - 1.2, h / 12 - 1.2); } blot(x, w, h, 'rgba(120,112,96,.035)', 26, 150); blot(x, w, h, 'rgba(255,255,250,.08)', 22, 130); for (let i = 0; i < 7000; i++) { x.fillStyle = i % 2 ? 'rgba(90,82,70,.05)' : 'rgba(255,255,255,.08)'; x.fillRect(rnd() * w, rnd() * h, 3, 2); } }, 1)); t.repeat.set(1 / 5.5, 1 / 5.5); return t; })() }),
    icon: std({ roughness: .55, metalness: .15, map: texture(canvas(96, 128, (x, w, h) => { x.fillStyle = '#6e4a22'; x.fillRect(0, 0, w, h); x.fillStyle = '#c79a45'; x.fillRect(7, 7, w - 14, h - 14); const g = x.createRadialGradient(w / 2, 42, 4, w / 2, 42, 26); g.addColorStop(0, '#f0cf7e'); g.addColorStop(1, '#d9ae55'); x.fillStyle = g; x.beginPath(); x.arc(w / 2, 42, 22, 0, 7); x.fill(); x.strokeStyle = '#8a3324'; x.lineWidth = 2.5; x.stroke(); x.fillStyle = '#7d2a24'; x.beginPath(); x.moveTo(w / 2 - 34, h - 8); x.quadraticCurveTo(w / 2 - 32, 66, w / 2 - 11, 57); x.lineTo(w / 2 + 11, 57); x.quadraticCurveTo(w / 2 + 32, 66, w / 2 + 34, h - 8); x.fill(); x.fillStyle = '#24425a'; x.beginPath(); x.moveTo(w / 2 + 2, 60); x.quadraticCurveTo(w / 2 + 30, 70, w / 2 + 34, h - 8); x.lineTo(w / 2 + 4, h - 8); x.fill(); x.fillStyle = '#5b3a24'; x.beginPath(); x.ellipse(w / 2, 40, 13, 17, 0, 0, 7); x.fill(); x.fillStyle = '#c08e5c'; x.beginPath(); x.ellipse(w / 2, 42, 8.5, 12.5, 0, 0, 7); x.fill(); x.fillStyle = '#5b3a24'; x.beginPath(); x.ellipse(w / 2, 53, 6, 6, 0, 0, 7); x.fill(); x.fillRect(w / 2 - 5, 39, 3, 2); x.fillRect(w / 2 + 2, 39, 3, 2); }, 1), true, false) }),
    domeK: std({ color: '#3c4742', metalness: .4, roughness: .42 }), domeB: std({ color: '#2f4f96', metalness: .35, roughness: .42 }), domeW: std({ color: '#d9dcd8', metalness: .25, roughness: .5 }),
    winS: std({ roughness: .35, metalness: .1, map: texture(canvas(96, 160, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5d6d7a'); g.addColorStop(.5, '#2f3a42'); g.addColorStop(1, '#20272c'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(214,206,190,.30)'; x.beginPath(); x.moveTo(6, 6); x.quadraticCurveTo(34, 60, 8, 120); x.lineTo(6, 120); x.fill(); x.beginPath(); x.moveTo(w - 6, 6); x.quadraticCurveTo(w - 34, 60, w - 8, 120); x.lineTo(w - 6, 120); x.fill(); x.fillStyle = '#ece6d8'; x.fillRect(0, 0, 7, h); x.fillRect(w - 7, 0, 7, h); x.fillRect(0, 0, w, 7); x.fillRect(0, h - 8, w, 8); x.fillRect(w / 2 - 4, 0, 8, h); x.fillRect(0, h * .32, w, 7); x.fillRect(0, h * .66, w, 4); }, 1), true, false) }),
    bellDark: std({ color: '#4a4436', metalness: .55, roughness: .5, side: T.DoubleSide }), tentS: std({ roughness: .55, metalness: .1, map: (() => { const t = texture(canvas(128, 128, (x, w, h) => { x.fillStyle = '#46664f'; x.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) { const v = rnd() * 26 - 13; x.fillStyle = `rgb(${72 + v | 0},${106 + v | 0},${84 + v | 0})`; x.beginPath(); x.ellipse((i - (j % 2) / 2 + .5) * 16, j * 16 + 6, 8.6, 11, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(20,34,26,.5)'; x.stroke(); } }, 1)); t.repeat.set(1 / 3, 1 / 3); return t; })() }),
    clock: std({ roughness: .45, metalness: .2, map: texture(canvas(512, 512, (x, w) => { const c = w / 2; x.fillStyle = '#d5a040'; x.fillRect(0, 0, w, w); x.fillStyle = '#121214'; x.beginPath(); x.arc(c, c, c - 6, 0, 7); x.fill(); x.fillStyle = x.strokeStyle = '#e6b855'; x.lineWidth = 7; x.beginPath(); x.arc(c, c, c - 14, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(c, c, c * .60, 0, 7); x.stroke(); for (let i = 0; i < 60; i++) { x.save(); x.translate(c, c); x.rotate(i * Math.PI / 30); x.fillRect(-2, -c + 20, i % 5 ? 3 : 6, i % 5 ? 10 : 16); x.restore(); } x.font = '700 62px "Old Standard TT",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { x.save(); x.translate(c, c); x.rotate(i * Math.PI / 6); x.translate(0, -c * .755); x.scale(.86, 1); x.fillText(n, 0, 0); x.restore(); }); for (const [a, l, q] of [[150, .50, 15], [0, .74, 10]]) { x.save(); x.translate(c, c); x.rotate(a * Math.PI / 180); x.beginPath(); x.moveTo(-q * .6, c * .14); x.lineTo(q * .6, c * .14); x.lineTo(q * .5, -c * l * .8); x.lineTo(0, -c * l); x.lineTo(-q * .5, -c * l * .8); x.fill(); x.restore(); } x.beginPath(); x.arc(c, c, 15, 0, 7); x.fill(); }, 1), true, false) }),
    script: std({ roughness: .5, metalness: .35, map: texture(canvas(2048, 192, (x, w, h) => { x.fillStyle = '#20283f'; x.fillRect(0, 0, w, h); x.fillStyle = '#eec25e'; x.textBaseline = 'middle'; ['изволеніемъ святыя троицы повелѣніемъ великаго государя царя и великаго князя', 'бориса ѳедоровича всея русіи самодержца и сына его благовѣрнаго царевича князя', 'ѳедора борисовича всея русіи храмъ совершенъ и позлащенъ во второе лѣто государства ихъ'].forEach((t, i) => { let s = 52; do x.font = `${s}px "Ruslan Display","Old Standard TT",serif`; while (x.measureText(t).width > w - 40 && s-- > 20); x.save(); x.translate(20, h / 6 + i * h / 3); x.scale((w - 40) / x.measureText(t).width, 1.15); x.fillText(t, 0, 2); x.restore(); }); }, 1), true, false) }),
    cGold: std({ color: '#d5a040', metalness: .9, roughness: .3 }), cSilver: std({ color: '#b9c0c4', metalness: .75, roughness: .42 }), oldBell: std({ color: '#5a5138', metalness: .6, roughness: .5 }), oldGold: std({ color: '#d5a040', metalness: .9, roughness: .3 }), sandstone: M.sandstone.clone(), iron: M.iron.clone(),
    fence: std({ color: '#2c3336', metalness: .4, roughness: .6, alphaTest: .4, side: T.DoubleSide, map: texture(canvas(256, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 6; x.fillRect(0, 4, w, 7); x.fillRect(0, h - 11, w, 7); for (let i = 0; i < 8; i++) { const X = (i + .5) * w / 8; if (i === 3 || i === 4) continue; x.fillRect(X - 2.5, 4, 5, h - 8); leaf(x, X, 34, -1.57, 26, 7); } for (const s of [0, 1]) { x.beginPath(); x.arc(s ? w - 16 : 16, h / 2, 10, 0, 7); x.stroke(); } x.beginPath(); x.ellipse(w / 2, h / 2, 34, 44, 0, 0, 7); x.stroke(); x.font = '700 58px "Old Standard TT",serif'; x.textAlign = 'center'; x.fillText('А', w / 2, h / 2 + 14); x.font = '700 24px "Old Standard TT",serif'; x.fillText('II', w / 2, h / 2 + 36); }, 1)) }) };
  // храм Василия Блаженного: кирпич, поливная черепица, восемь узоров для глав и расписной шатёр
  D.bBrk = std({ color: '#d98069', roughness: .88, map: D.cWall.map }); D.bTile = std({ color: '#cfe6b4', roughness: .5, metalness: .1, map: D.tentS.map });
  D.bDome = std({ roughness: .5, metalness: .12, map: texture(canvas(1024, 512, x => {
    const { width: w, height: h } = x.canvas, im = x.createImageData(w, h), fr = q => q - Math.floor(q), R = [172, 50, 40], G = [44, 104, 66], Bl = [48, 92, 156], Wh = [228, 224, 212], Yl = [208, 164, 60], K2 = (s, t, n, m) => { const a = s * n + t * m, b = s * n - t * m, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j; return [i, j, f, g, f > .5 ? (g < .5 ? 1.28 : .88) : g < .5 ? 1.06 : .62]; }, sh = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
    const P = [(s, t) => { const q = K2(s, t, 14, 8); return sh((q[0] - q[1]) & 1 ? R : G, q[4]); }, (s, t) => { const k = fr(s * 16 + t * .4775 + .25); return k < .5 ? Wh : Bl; }, (s, t) => fr(t * 9 + .5 * Math.abs(fr(s * 8) * 2 - 1) + .25) < .5 ? R : Wh, (s, t) => fr(s * 12 + t * 1.6 + .25) < .5 ? G : Wh, (s, t) => { const q = K2(s, t, 12, 7), e = Math.min(q[2], 1 - q[2], q[3], 1 - q[3]); return e < .11 ? Yl : sh(G, .8 + .3 * q[4]); }, (s, t) => { const q = K2(s, t, 11, 7), e = Math.max(Math.abs(q[2] - .5), Math.abs(q[3] - .5)); return e < .26 ? sh(Yl, q[4]) : G; }, (s, t) => { const k = fr(s * 10 - t * 1.3 + .2); return k < .4 ? Wh : k < .7 ? R : G; }, (s, t) => { const q = K2(s, t, 10, 6); return sh((q[0] + q[1]) & 1 ? G : Yl, q[4]); }];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w * 4, v = (1 - (j + .5) / h) * 2, a = Math.min(3, u | 0), b = Math.min(1, v | 0), c = P[b * 4 + a](u - a, v - b), k = .72 + .28 * Math.min(1, (v - b) * 7), o = (j * w + i) * 4; for (let e = 0; e < 3; e++) im.data[o + e] = Math.min(255, c[e] * k); im.data[o + 3] = 255; } x.putImageData(im, 0, 0);
  }, touch ? .5 : 1), true, false) });
  D.bTent = std({ roughness: .7, map: texture(canvas(128, 512, (x, w, h) => { x.fillStyle = '#a9472f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? 'rgba(70,20,12,.22)' : 'rgba(224,150,120,.20)'; x.fillRect(rnd() * w, rnd() * h, 9, 3); } x.fillStyle = '#e4ded0'; x.fillRect(0, 0, 7, h); x.fillRect(w - 7, 0, 7, h); const di = (X, Y, a, b, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(X, Y - b); x.lineTo(X + a, Y); x.lineTo(X, Y + b); x.lineTo(X - a, Y); x.fill(); }; for (let j = 0; j < 13; j++) { const Y = h - 22 - j * 38; for (const [X, c] of j % 2 ? [[.27, '#d2a845'], [.73, '#d2a845']] : [[.5, '#3f7d55']]) { di(X * w, Y, 25, 20, '#e8e2d4'); di(X * w, Y, 16, 12, c); di(X * w, Y, 6, 5, '#e8e2d4'); } if (j % 3 === 1) { x.fillStyle = '#e4ded0'; for (let i = 0; i < 9; i++) x.fillRect(8 + i * 13, Y + 23, 7, 5); } } }, 1), true, false) });
  D.hYel = std({ color: '#fbe7bd', roughness: .9, map: D.cWhite.map }); D.hYeb = std({ color: '#f7dca2', roughness: .9, map: D.cWhite.map });
  // полочки и верх цоколей в тени светит только небо, и они синели, как просветы: рассеянный свет для них теплее
  const warm = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '{ float up = max(0., dot(geometryNormal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz)); vec3 w = mix(vec3(1.), vec3(1.08, .96, .74), up); irradiance *= w; iblIrradiance *= w; }\n#include <lights_fragment_end>'); };
  for (const [k, g] of Object.entries(S.geos)) { const mt = D[k] || std({ color: C[k] || '#ccc', roughness: .85 }); mt.onBeforeCompile = warm; if (/^p[A-Z]/.test(k)) mt.shadowSide = T.DoubleSide; const sh = /^(p[A-Z]|sandstone|iron|fence)/.test(k); for (const h of pieces(g)) { const m = new T.Mesh(h, mt); m.name = k; m.receiveShadow = m.castShadow = sh; m.matrixAutoUpdate = false; scene.add(m); } }
  const gt = texture(canvas(512, 512, (x, w, h) => { x.fillStyle = '#dcdcdc'; x.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const v = 170 + rnd() * 85 | 0; x.fillStyle = `rgba(${v},${v},${v},.5)`; const s = 1 + rnd() * 2.4; x.fillRect(rnd() * w, rnd() * h, s, s); } blot(x, w, h, 'rgba(120,120,120,.10)', 60, 34); }, 1)); gt.repeat.set(1 / 6, 1 / 6);
  { const mt = std({ map: gt, vertexColors: true, roughness: .95 }); for (const h of pieces(S.terrain, 2500, 120)) { const m = new T.Mesh(h, mt); m.receiveShadow = true; scene.add(m); } }
  const wb = texture(canvas(256, 256, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); blot(x, w, h, 'rgba(255,255,255,.4)', 120, 16); blot(x, w, h, 'rgba(0,0,0,.4)', 120, 16); }, 1), false); wb.repeat.set(160, 14);
  const water = new T.Mesh(new T.PlaneGeometry(1800, 118), std({ color: '#5b7380', roughness: .14, metalness: .3, bumpMap: wb, bumpScale: 1.1 })); water.rotation.x = -Math.PI / 2; const wg = new T.Group(); wg.add(water); wg.position.set(WATER.at[0], -23.8, WATER.at[1]); wg.rotation.y = WATER.a; scene.add(wg);
  const spots = treeSpots(), tg = treeGeometry(), lt = texture(canvas(128, 128, (x, w, h) => { x.fillStyle = '#6f7f48'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = ['#59693a', '#87965a', '#44542c', '#76874c'][i % 4]; x.fillRect(rnd() * w, rnd() * h, 4, 3); } }, 1)), q = new T.Object3D();
  const groves = [], part = L => { const q = [0, 1].map(k => { const v = L.map(p => p[k]); return [Math.min(...v), Math.max(...v)]; }), k = q[0][1] - q[0][0] > q[1][1] - q[1][0] ? 0 : 1, m = (q[k][0] + q[k][1]) / 2; if (L.length > 9 && q[k][1] - q[k][0] > 45) { part(L.filter(p => p[k] < m)); part(L.filter(p => p[k] >= m)); } else if (L.length) groves.push(L); }; spots.forEach((p, i) => { p.no = i; }); part(spots);
  for (const [k, g] of Object.entries(tg)) { const mt = k === 'leaves' ? std({ map: lt, roughness: .9 }) : std({ color: '#5a4634', roughness: .95 }); for (const L of groves) { const im = new T.InstancedMesh(g, mt, L.length); L.forEach((p, i) => { const [x, z, s, a] = p, no = p.no; q.position.set(x, ground(x, z), z); q.rotation.y = a; q.scale.set(s, s * 1.12, s); q.updateMatrix(); im.setMatrixAt(i, q.matrix); if (k === 'leaves') im.setColorAt(i, new T.Color().setHSL(.19 + (no % 7) * .008, .12, .62 + (no % 5) * .05)); }); im.computeBoundingSphere(); im.castShadow = im.receiveShadow = true; scene.add(im); } }
}

/* ------------------------------------------------- точки с пояснениями */
const marks = []; let showMarks = true;
function points() {
  const tx = canvas(96, 96, x => { x.beginPath(); x.arc(48, 48, 34, 0, 7); x.fillStyle = 'rgba(24,62,68,.92)'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#e9c878'; x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(48, 32, 5, 0, 7); x.fill(); x.fillRect(43.5, 42, 9, 25); }, 1);
  const t = texture(tx, true, false), mt = new T.SpriteMaterial({ map: t, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false, toneMapped: false });
  for (const p of POINTS) { const s = new T.Sprite(mt); s.position.set(p[2], p[3], p[4]); s.userData.p = p; scene.add(s); marks.push(s); }
}
const vp = new T.Vector3();
function pick(X, Y, r = 34) { let b = null, bd = r; for (const s of marks) { if (!s.visible) continue; vp.copy(s.position).project(cam); if (vp.z > 1) continue; const d = Math.hypot((vp.x + 1) / 2 * W - X, (1 - vp.y) / 2 * H - Y); if (d < bd) { bd = d; b = s; } } if (!b) return null; const o = cam.position, dir = b.position.clone().sub(o), l = dir.length(), rc = new T.Raycaster(o, dir.normalize(), .1, l - .6); const hit = rc.intersectObjects(scene.children.filter(m => m.isMesh && /^(granite|sandstone|brick|roof|tent)$/.test(m.name)), false); return hit.length ? null : b; }
function card(p) { $('cardT').textContent = p[1]; $('cardB').textContent = p[5]; $('cardL').textContent = p[7] || ''; $('cardL').hidden = !p[7]; $('cardS').innerHTML = ''; for (const k of p[6]) { const a = document.createElement('a'); a.href = SRC[k][1]; a.target = '_blank'; a.rel = 'noopener'; a.textContent = SRC[k][0]; $('cardS').append(a); } $('card').hidden = false; $('hint').classList.add('off'); if (touch) name(-1); release(); }
$('cardX').onclick = () => { $('card').hidden = true; };

/* --------------------------------------------------------- прогулка */
const me = { x: -10.5, z: 47, y: L.plaza, eye: L.plaza + 1.65, yaw: 0, pitch: 0, vy: 0, dy: 0, air: false }, orb = { t: new T.Vector3(0, 5, 0), r: 78, a: .5, p: .32 }; let mode = 'walk', W = 1, H = 1, fly = null;
const look = (fx, fy, fz, tx, ty, tz) => ({ yaw: Math.atan2(-(tx - fx), -(tz - fz)), pitch: Math.atan2(ty - fy, Math.hypot(tx - fx, tz - fz)) });
const at = (u, v, y) => { const p = pal(u, v); return [p[0], y, p[1]]; };
const VIEWS = [['С плаца', [-10.5, L.plaza, 47], [0, 11.6, 0]], ['У статуи', [-2.4, 0, 12.4], [.1, 8.2, 0]], ['Под куполом', [.2, 1.67, 3.3], [0, 14.6, -.4]], ['Галерея', [-12.93, 0, 9.4], [-12.93, 2.9, -4]], ['Лестница', [16.5, L.plaza, 11], [16.3, -7.5, -10]], ['Фасад к реке', [-13, L.garden, -47], [0, -2.6, -10]], ['Вид на реку', [2, 0, -12.8], [-10, -6, -120]], ['Царь-колокол', [72.6, L.plaza, 110.6], [70, 3.3, 122.8]], ['Спас на Бору', at(41.5, 91.5, L.plaza), at(53.5, 60, 7.4)], ['С высоты', null]];
function go(i, now) {
  const v = VIEWS[i]; if (i) $('hint').classList.add('off'); { const q = late[v[0]]; if (q && !q[0]()) { $('hint').textContent = q[2]; $('hint').classList.remove('off'); q[1]().then(() => $('hint').classList.add('off')); } } document.querySelectorAll('#views button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('card').hidden = true;
  if (!v[1]) { setMode('orbit'); return; } setMode('walk'); const [x, y, z] = v[1], q = look(x, y + 1.65, z, ...v[2]); fly = { t: 0, a: { p: cam.position.clone(), yaw: curYaw(), pitch: curPitch() }, b: { p: new T.Vector3(x, y + 1.65, z), ...q } }; let d = fly.b.yaw - fly.a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); fly.b.yaw = fly.a.yaw + d; Object.assign(me, { x, y, z, eye: y + 1.65, yaw: fly.b.yaw, pitch: q.pitch, vy: 0, air: false }); if (calm || now) fly = null; dirty = true;
}
const eul = new T.Euler(0, 0, 0, 'YXZ'), curYaw = () => eul.setFromQuaternion(cam.quaternion).y, curPitch = () => eul.setFromQuaternion(cam.quaternion).x;
function setMode(m) { mode = m; document.body.dataset.mode = m; if (m === 'orbit') { fly = null; $('who').hidden = true; release(); } dirty = true; }
const keys = new Set(), joy = { x: 0, y: 0 }; let tap = false;   // tap: короткое нажатие прыжка между кадрами
addEventListener('keydown', e => { if (e.target.matches?.('input,textarea')) return; const k = e.code; if (k === 'Space' && e.target.matches?.('button:focus-visible')) return; if (/^(Key[WASD]|Arrow|Space)/.test(k)) { if (MAP?.isOpen()) return; if (e.target.matches?.('button')) e.target.blur(); keys.add(k); if (k === 'Space' && !e.repeat) tap = true; e.preventDefault(); if (mode === 'orbit') return; if (!e.repeat) grab(); } if (k.startsWith('Shift')) keys.add('Shift'); if (k === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey) { MAP?.toggle(); return; } if (k === 'Escape') { if (MAP?.close()) return; $('card').hidden = true; panel(false); release(); } });
addEventListener('keyup', e => { keys.delete(e.code); if (e.code.startsWith('Shift')) keys.delete('Shift'); }); addEventListener('blur', () => keys.clear());

const cv = $('c'), ptr = new Map(); let moved = 0, pinch = 0;
cv.addEventListener('pointerdown', e => { cv.focus({ preventScroll: true }); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; try { cv.setPointerCapture(e.pointerId); } catch (_) {} if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } $('sunbox').hidden = true; });
cv.addEventListener('pointermove', e => {
  if (locked()) { head(e); return; } const p = ptr.get(e.pointerId); if (free && e.pointerType === 'mouse') { if (p) moved += Math.abs(e.movementX) + Math.abs(e.movementY); over = [e.clientX, e.clientY]; head(e); return; } if (!p) { if (!touch) { const s = pick(e.clientX, e.clientY, 22); cv.style.cursor = s ? 'pointer' : 'grab'; } return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (mode === 'orbit') orb.r = Math.max(24, Math.min(170, orb.r * pinch / d)); else zoom = Math.max(.45, Math.min(1.15, zoom * pinch / d)); pinch = d; dirty = true; return; }
  if (moved > 4) { const k = e.pointerType === 'mouse' ? 1 : mode === 'walk' ? -1.15 : 1.2; turn(dx * .0045 * k * zoom, dy * .0040 * k * zoom); }   // пальцем как в играх: повёл вправо, посмотрел вправо; сверху памятник крутится за пальцем
});
const up = e => { const had = ptr.delete(e.pointerId); if (!had || moved > 7) return; if (e.type === 'pointercancel') return; const lock = document.pointerLockElement === cv, s = lock ? pick(W / 2, H / 2, 60) : pick(e.clientX, e.clientY, touch ? 40 : 30); if (s) { card(s.userData.p); return; } if (e.pointerType === 'mouse' && e.button === 0) grab(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'orbit') orb.r = Math.max(24, Math.min(170, orb.r * Math.exp(e.deltaY * .0012))); else zoom = Math.max(.35, Math.min(1.1, zoom * Math.exp(e.deltaY * .0009))); dirty = true; }, { passive: false });
/* голова за мышью: щелчок по сцене или первый шаг забирает курсор, Esc возвращает.
   Если окно не даёт забрать курсор, взгляд идёт за ним по экрану, а у края продолжает поворачиваться. */
let free = false, over = null, aimed = null, aimOld = true;
const locked = () => document.pointerLockElement === cv, setFree = on => { free = on; if (!on) over = null; document.body.classList.toggle('free', on); };
function grab() { if (touch || mode !== 'walk' || locked() || !$('info').hidden) return; $('hint').classList.add('off'); const no = () => { if (!locked() && mode === 'walk') { $('card').hidden = true; setFree(true); } }; try { cv.requestPointerLock()?.catch?.(no); } catch (_) { no(); } }
function release() { if (locked()) document.exitPointerLock(); setFree(false); }
function head(e) { if (fly) return; const c = v => Math.max(-140, Math.min(140, v || 0)) * -.0023 * Math.min(1, zoom); turn(c(e.movementX), c(e.movementY)); }
document.addEventListener('pointerlockchange', () => { const on = locked(); document.body.classList.toggle('locked', on); if (on) { setFree(false); $('card').hidden = $('sunbox').hidden = true; } else { keys.clear(); aim(null); } dirty = true; });
cv.addEventListener('pointerleave', () => { over = null; });
function aim(m) { if (m === aimed) return; aimed = m; $('aim').classList.toggle('on', !!m); $('aimT').textContent = m ? m.userData.p[1] : ''; }
setInterval(() => { if (locked() && aimOld) { aimOld = false; aim(pick(W / 2, H / 2, 52)); } }, 140);
let zoom = 1; function turn(a, b) { fly = null; $('hint').classList.add('off'); if (mode === 'orbit') { orb.a -= a * 1.1; orb.p = Math.max(-.12, Math.min(1.45, orb.p + b * 1.1)); } else { me.yaw += a; me.pitch = Math.max(-1.45, Math.min(1.5, me.pitch + b)); } dirty = true; }
{ const b = $('hop'), off = () => keys.delete('Space'); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); keys.add('Space'); tap = true; $('hint').classList.add('off'); e.preventDefault(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, off); b.addEventListener('contextmenu', e => e.preventDefault()); }
{ const J = $('joy'), K = $('knob'); let id = null; const mv = e => { const b = J.getBoundingClientRect(), r = b.width / 2, x = (e.clientX - b.left - r) / r, y = (e.clientY - b.top - r) / r, l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; K.style.transform = `translate(${joy.x * r * .6}px,${joy.y * r * .6}px)`; $('hint').classList.add('off'); };
  J.addEventListener('pointerdown', e => { id = e.pointerId; J.setPointerCapture(id); mv(e); e.preventDefault(); }); J.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); const end = e => { if (e.pointerId === id) { id = null; joy.x = joy.y = 0; K.style.transform = ''; } }; J.addEventListener('pointerup', end); J.addEventListener('pointercancel', end); }

function walk(dt) {
  let f = 0, s = 0; const k = c => keys.has(c); if (k('KeyW') || k('ArrowUp')) f++; if (k('KeyS') || k('ArrowDown')) f--; if (k('KeyD')) s++; if (k('KeyA')) s--; if (k('ArrowLeft')) { me.yaw += dt * 1.7; dirty = true; } if (k('ArrowRight')) { me.yaw -= dt * 1.7; dirty = true; }
  f -= joy.y; s += joy.x; const l = Math.hypot(f, s), go = l >= .06, hop = k('Space') || tap; tap = false; if (!go && !me.air && (!hop || fly)) return false;
  const v = go ? (k('Shift') ? 7.5 : 3.1) * Math.min(1, l) * (touch ? 1.25 : 1) / l * dt : 0, sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), dx = (-sn * f + cs * s) * v, dz = (-cs * f - sn * s) * v; fly = null;
  for (let i = 0, n = me.air || hop ? Math.ceil(dt / .0125) : 1; i < n; i++) { const y = me.y, fall = me.air ? me.vy : 0; move(me, dx / n, dz / n, dt / n, hop); me.eye += me.y - y - me.dy; if (fall < -4 && !me.air && !calm) me.eye -= Math.min(.4, -fall * .03); } return true;   // ступени сглаживает кадр, прыжок идёт как есть
}
function who() {                                    // чей портрет над головой
  const a = Math.abs(me.x); let i = -1; if (me.y > -.3 && a > 11.9 && a < 13.95 && me.z > -10.7 && me.z < 10.6) { const b = Math.min(10, Math.max(0, Math.floor((me.z + 10.65) / 21.25 * 11))); i = me.x < 0 ? 10 - b : 22 + b; } else if (me.y > -.3 && me.z < -11.8 && me.z > -13.8 && a < 10.8) i = 11 + Math.min(10, Math.max(0, Math.floor((me.x + 10.8) / 21.6 * 11)));
  if (i === who.i) return; who.i = i; who.pin = false; if (i < 0 || seen.has(i)) { name(-1); return; } seen.add(i); keep.set('seen', [...seen]); name(i, seen.size < 33 ? `найдено ${seen.size} из 33` : 'найдены все 33'); who.t = setTimeout(() => name(-1), 2600);
}
const seen = new Set(keep.get('seen', []));         // каждый портрет сам показывается один раз, потом только если под ним постоять
function name(i, note) {
  clearTimeout(who.t); if (touch && !$('card').hidden) i = -1; const w = $('who'); w.hidden = i < 0; if (i < 0) return; const r = RULERS[i]; $('whoN').textContent = r[4]; $('whoY').textContent = `${r[2]}–${r[3]}, ${note}`; const c = $('whoC').getContext('2d'), k = M.portraits.userData.canvas; c.clearRect(0, 0, 112, 112); if (k) { const q = k.width / 6; c.drawImage(k, (i % 6) * q, Math.floor(i / 6) * q, q, q, 0, 0, 112, 112); }
}
let MAP = null;
const jump = q => { if (mode === 'orbit') setMode('walk'); Object.assign(me, q, { eye: q.y + 1.65, pitch: 0, vy: 0, air: false }); document.querySelectorAll('#views button').forEach(v => v.setAttribute('aria-pressed', false)); fly = null; dirty = true; };

/* ------------------------------------------------------------- кадр */
let last = 0;
/* чёткость под устройство: среднее по кадрам, которые шли подряд. В покое счёт не сбрасывается, поэтому подбор занимает секунды, а не минуты. */
let cap = maxR, sum = 0, cnt = 0, good = 0, prev = 0, still = 0, ran = false;
function sharp(v) { ratio = Math.max(.7, Math.min(maxR, v)); R.setPixelRatio(ratio); keep.set('ratio', +ratio.toFixed(2)); dirty = true; good = 0; }
function adapt(raw) {
  if (raw > 400) return; sum += raw; if (++cnt < 14) return; const avg = sum / cnt; sum = cnt = 0;
  if (prev && avg > prev[0] * .93 && avg < 37) { const r = prev[1]; prev = 0; cap = maxR; adapt.floor = 45; sharp(r); return; }   // меньше точек не помогло: частоту держит сам экран (режим экономии), возвращаем как было
  prev = 0; if (avg > (adapt.floor || 27) && ratio > .7) { prev = [avg, ratio]; cap = ratio; sharp(ratio * Math.max(.6, Math.min(.9, Math.sqrt(20 / avg)))); } else if (avg < 18.5 && ratio < Math.min(maxR, cap * .9) - .01) { if (++good > 7) sharp(Math.min(cap * .9, ratio * 1.12)); } else good = 0;
}
function size() { W = innerWidth; H = innerHeight; R.setSize(W, H, false); cam.aspect = W / H; dirty = true; }
addEventListener('resize', size);
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || .016), raw = t - last; last = t; let act = false;
  if (mode === 'walk') { if (walk(dt)) { act = true; still = 0; if (who.pin) { who.pin = false; clearTimeout(who.t); who.t = setTimeout(() => name(-1), 500); } } else if ((still += raw) > 1100 && who.i >= 0 && !who.pin && !fly) { who.pin = true; name(who.i, `портрет ${who.i + 1} из 33`); } if (free && over && !fly) { const k = v => v < .1 ? (.1 - v) * 10 : v > .9 ? (.9 - v) * 10 : 0, a = k(over[0] / W), b = k(over[1] / H); if (a || b) { turn(a * dt * 2.1, b * dt * 1.1); act = true; } } const e = me.y + 1.65; if (Math.abs(me.eye - e) > .002) { me.eye += (e - me.eye) * (1 - Math.exp(-dt * 11)); act = true; } if (fly) { fly.t = Math.min(1, fly.t + Math.min(.3, raw / 1000) / 1.2); act = true; } } else { const k = c => keys.has(c); const a = (k('KeyA') || k('ArrowLeft') ? 1 : 0) - (k('KeyD') || k('ArrowRight') ? 1 : 0) + -joy.x, z = (k('KeyS') || k('ArrowDown') ? 1 : 0) - (k('KeyW') || k('ArrowUp') ? 1 : 0) + joy.y; if (a || z) { orb.a -= a * dt; orb.r = Math.max(24, Math.min(170, orb.r * (1 + z * dt))); act = true; } }
  if (!act && !dirty) { ran = false; return; }
  dirty = false; aimOld = true; place(); draw(); if (ran) adapt(raw); ran = true; if (touch && !bellP && Math.hypot(cam.position.x - 70, cam.position.z - 122.8) < 72 && !fly) wantBell();
}
function place() {
  const base = W / H < 1 ? 74 : 60; cam.fov = 2 * Math.atan(Math.tan(base * Math.PI / 360) * zoom) * 57.29578; cam.updateProjectionMatrix();
  if (mode === 'orbit') { const c = Math.cos(orb.p), k = W / H < 1 ? 1.45 : 1; cam.position.set(orb.t.x + orb.r * k * c * Math.sin(orb.a), orb.t.y + orb.r * k * Math.sin(orb.p), orb.t.z + orb.r * k * c * Math.cos(orb.a)); const g = ground(cam.position.x, cam.position.z) + 1.5; if (cam.position.y < g) cam.position.y = g; cam.lookAt(orb.t); }
  else if (fly) { const s = fly.t * fly.t * (3 - 2 * fly.t), A = fly.a, Bq = fly.b; cam.position.lerpVectors(A.p, Bq.p, s); cam.position.y += Math.sin(s * Math.PI) * Math.min(14, A.p.distanceTo(Bq.p) * .22); cam.rotation.set(A.pitch + (Bq.pitch - A.pitch) * s, A.yaw + (Bq.yaw - A.yaw) * s, 0, 'YXZ'); if (fly.t >= 1) fly = null; }
  else { cam.position.set(me.x, me.eye, me.z); cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ'); }
  cam.updateMatrixWorld(); sky.position.copy(cam.position); const k = 2 * Math.tan(cam.fov * Math.PI / 360) * (touch ? 40 : 34) / H; for (const s of marks) { s.visible = showMarks && s.position.distanceTo(cam.position) < (mode === 'orbit' ? 400 : 62) && s.position.distanceTo(cam.position) > 1.4; s.scale.set(k, k, 1); }
  if (mode === 'walk') who(); where(); MAP?.update(cam.position.x, cam.position.z, curYaw());
}
/* заголовок: у чего вы стоите */
let here = null, begun = false;
function where() {
  const { x, y, z } = cam.position; begun ||= mode === 'orbit' || Math.hypot(x + 10.5, z - 47) > 1.2; const far = L => { let b = 1e9; for (let i = 0; i < L.length; i++) { const [ax, az] = L[i], [bx, bz] = L[i + 1] || L[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return b; };
  const q = mode === 'orbit' || !begun ? HOME : inYard(x, z, 2) ? YARD_NAME : (y < -7 ? LOW : PLACES).find(p => far(p[3]) < p[4]) || (y < -7 ? GARDEN : HOME); if (q === here) return; here = q; $('topT').textContent = q[0]; $('topS').textContent = q[1]; $('topL').textContent = q[2] || ''; $('topL').hidden = !q[2]; flush();
}
/* три строки заголовка начинаются с одной вертикали: учитывается и поле буквы, и поле красной метки */
const ink = document.createElement('canvas').getContext('2d');
function flush() { for (const i of ['topT', 'topS', 'topL']) { const e = $(i); if (e.hidden) continue; const c = getComputedStyle(e); ink.font = `${c.fontWeight} ${parseFloat(c.fontSize) * 16}px ${c.fontFamily}`; e.style.marginLeft = (ink.measureText(e.textContent[0]).actualBoundingBoxLeft / 16 - parseFloat(c.paddingLeft)).toFixed(2) + 'px'; } }
addEventListener('resize', () => flush()); document.fonts?.ready.then(() => flush());
const draw = () => { if (BELLO?.lod(cam.position)) R.shadowMap.needsUpdate = true; const yard = inYard(cam.position.x, cam.position.z, 4) && cam.position.y < 26; if (SPASO) { SPASO.root.visible = yard || mode === 'orbit' || cam.position.y > 30; if (yard !== SPASO.yard) { SPASO.yard = yard; for (const m of SPASO.behind) m.visible = !yard; } shadeAt(yard ? 'yard' : 'bell'); } R.render(scene, cam); };

/* -------------------------------------------------------- интерфейс */
$('views').innerHTML = VIEWS.map((v, i) => `<button type="button" id="v${i}" aria-pressed="${!i}">${v[0]}</button>`).join(''); document.querySelectorAll('#views button').forEach((b, i) => { b.onclick = () => { go(i); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); b.blur(); }; });
$('sun').oninput = e => setSun(+e.target.value); $('sun').addEventListener('pointerup', e => e.target.blur()); $('sun0').onclick = () => { $('sun').value = 17; setSun(17); }; $('sunB').onclick = () => { $('sunbox').hidden = !$('sunbox').hidden; };
$('marksB').onclick = e => { showMarks = !showMarks; e.currentTarget.setAttribute('aria-pressed', showMarks); dirty = true; };
function panel(on) { $('info').hidden = !on; $('infoB').setAttribute('aria-expanded', on); if (on) { release(); $('info').scrollTop = 0; $('infoX').focus(); } } $('infoB').onclick = () => panel($('info').hidden); $('infoX').onclick = () => panel(false);
$('rulers').innerHTML = RULERS.map(r => `<li>${r[4]}</li>`).join(''); $('src').innerHTML = Object.values(SRC).map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('');
MAP = initMap({ touch, jump, view: n => { begun = true; go(VIEWS.findIndex(v => v[0] === n), true); }, opened: () => { release(); keys.clear(); $('card').hidden = $('sunbox').hidden = true; } });
$('hint').textContent = touch ? 'Ходить: круг слева. Осмотреться: проведите пальцем туда, куда хотите посмотреть. Приблизить: двумя пальцами.' : 'Щёлкните по сцене, и мышь станет поворачивать голову. Esc вернёт курсор. Ходить: W A S D или стрелки, быстрее с Shift. Прыгать: пробел. Карта: M.';

size();
build().then(() => { const v = VIEWS[0], q = look(v[1][0], v[1][1] + 1.65, v[1][2], ...v[2]); Object.assign(me, q); place(); R.compile(scene, cam); const hid = []; scene.traverse(m => { if (m.isMesh && m.frustumCulled) { m.frustumCulled = false; hid.push(m); } }); draw(); for (const m of hid) m.frustumCulled = true; { const gl = R.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); } draw();   // всё уходит в видеопамять, пока висит заставка, чтобы первый поворот головы не дёргался
  $('load').classList.add('gone'); setTimeout(() => $('load')?.remove(), 700); setTimeout(() => $('hint').classList.add('off'), 14000); requestAnimationFrame(frame);
  window.view = (p, t, f) => { mode = 'test'; cam.fov = f || 60; cam.updateProjectionMatrix(); cam.position.set(...p); cam.lookAt(...t); cam.updateMatrixWorld(); sky.position.copy(cam.position); draw(); if (R.shadowMap.needsUpdate) draw(); dirty = false; return R.info.render; }; window.dbg = { me, map: () => MAP, move, stand, go, setSun, scene, R, cam, marks, setMode, orb, keys, joy, seen, get ratio() { return ratio; }, adapt, who, wantBell, wantSpas, pal }; window.ready = 1; if (!touch) wantBell().then(wantSpas);
}).catch(e => { console.error(e); $('loadT').textContent = 'Не получилось запустить 3D: ' + (e.message || e); });
