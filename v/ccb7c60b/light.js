// Свет сайта: тени солнца и луны по всему Кремлю, тени облаков, огни фонарей с тенями, затенение углов, сглаживание по кадрам, свечение и лучи.
// На компьютере картинка сначала рисуется в память, потом собирается; на телефоне идёт сразу на экран, без последних шагов.
import * as T from './three.module.min.js';
import { OPT } from './opt.js';
const V4 = () => new T.Vector4(), CSN = 4, LPN = 34;
/* общие для всех материалов числа и карты: один объект на всех, поэтому меняются сразу везде */
export const U = {
  csT: { value: null }, csM: { value: new Float32Array(16 * CSN) }, csB: { value: new Float32Array(4 * CSN) }, uCam: { value: new T.Matrix4() }, uMisc: { value: V4() }, uSun: { value: new T.Vector3(0, 1, 0) },
  clT: { value: null }, clO: { value: new T.Vector4(0, .04, 1 / 1500, 700) }, aoT: { value: null }, aoM: { value: new T.Matrix4() }, lgT: { value: null }, lgO: { value: V4() },
  lpP: { value: new Float32Array(4 * LPN) }, lpC: { value: new Float32Array(4 * LPN) }, lpT: { value: null }, hP: { value: V4() }, hC: { value: V4() }, uWin: { value: 0 }, uPaint: { value: 0 }, fgC: { value: new T.Color(0, 0, 0) }
};
const NOISE = 'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';

/* куски для всех освещённых материалов */
export function patch({ full, touch }) {
  const C = T.ShaderChunk, taps = full ? 8 : 4;
  C.lights_pars_begin += `
#define CSN ${CSN}
#define LPN ${LPN}
uniform highp sampler2DShadow csT; uniform mat4 csM[ CSN ]; uniform vec4 csB[ CSN ]; uniform mat4 uCam; uniform vec4 uMisc; uniform vec3 uSun; uniform sampler2D clT; uniform vec4 clO; uniform sampler2D aoT; uniform mat4 aoM;
uniform highp sampler2D lgT; uniform vec4 lgO; uniform vec4 lpP[ LPN ]; uniform vec4 lpC[ LPN ]; uniform vec4 hP; uniform vec4 hC;${full ? ' uniform highp sampler2DShadow lpT;' : ''}
${NOISE}
float sunLit = 0.;                                               // сколько солнца дошло до точки: листьям нужно ещё раз, на просвет
float sunShade( vec3 wp, vec3 n, float nl ) {                     // карты теней разного охвата: берётся самая мелкая, куда попала точка
  float no = ${full ? 'ign( gl_FragCoord.xy + uMisc.x * 5.588238 )' : '.5'};
  for ( int i = 0; i < CSN; i ++ ) {
    vec4 b = csB[ i ]; vec3 s = ( csM[ i ] * vec4( wp + n * b.x * ( 2.2 - 1.4 * nl ), 1. ) ).xyz; vec2 e = abs( s.xy - .5 );
    if ( max( e.x, e.y ) < .496 - .05 * no - b.z ) {
      if ( s.z > 1. ) return 1.; vec2 o = vec2( float( i & 1 ), float( i >> 1 ) ); float q = 0.;
${full ? `      float a = no * 6.2831853; for ( int k = 0; k < ${taps}; k ++ ) { float r = sqrt( ( float( k ) + .5 ) / ${taps}. ), t = a + float( k ) * 2.3999632; q += textureLod( csT, vec3( ( s.xy + vec2( cos( t ), sin( t ) ) * r * b.z + o ) * .5, s.z - b.w ), 0. ); }
      return q / ${taps}.;` : `      vec2 h = vec2( b.z * .5, 0. ); q = textureLod( csT, vec3( ( s.xy + h.xx + o ) * .5, s.z - b.w ), 0. ) + textureLod( csT, vec3( ( s.xy - h.xx + o ) * .5, s.z - b.w ), 0. ) + textureLod( csT, vec3( ( s.xy + vec2( h.x, - h.x ) + o ) * .5, s.z - b.w ), 0. ) + textureLod( csT, vec3( ( s.xy + vec2( - h.x, h.x ) + o ) * .5, s.z - b.w ), 0. );
      return q * .25;`}
    }
  }
  return 1.;
}
float cloudShade( vec3 wp ) {
  if ( uMisc.z <= 0. ) return 1.; vec2 u = ( wp.xz + uSun.xz / max( uSun.y, .15 ) * ( clO.w - wp.y ) ) * clO.z + clO.xy;
  return 1. - uMisc.z * smoothstep( .57, .72, textureLod( clT, u, 1. ).r );
}
${full ? `float lampShade( int k, vec3 d, float nl ) {                       // у каждого фонаря своя карта теней на шесть сторон
  vec3 a = abs( d ); float m; vec2 u; float f;
  if ( a.x >= a.y && a.x >= a.z ) { m = a.x; f = d.x > 0. ? 0. : 1.; u = vec2( d.x > 0. ? d.z : - d.z, d.y ); }
  else if ( a.y >= a.z ) { m = a.y; f = d.y > 0. ? 2. : 3.; u = vec2( d.x, d.y > 0. ? d.z : - d.z ); }
  else { m = a.z; f = d.z > 0. ? 4. : 5.; u = vec2( d.z > 0. ? - d.x : d.x, d.y ); }
  vec2 no = ( vec2( ign( gl_FragCoord.xy + uMisc.x * 5.588238 ), ign( gl_FragCoord.yx + 17. + uMisc.x * 3.77 ) ) - .5 ) * .011;
  vec2 q = clamp( u / m * .4921875 + .5 + no, .006, .994 ); float n = .43, r = lpP[ k ].w + 2., z = ( ( r + n ) - 2. * r * n / ( m * ( 1. - .012 / max( nl, .2 ) ) - .015 ) ) / ( r - n ) * .5 + .5;
  float kf = float( k > 25 ? k - 1 : k ); vec2 c = k == 25 ? vec2( 15., f ) : vec2( mod( kf, 5. ) * 3. + mod( f, 3. ), floor( kf / 5. ) * 2. + floor( f / 3. ) );      // двадцать шестому фонарю достался свободный столбец
  return textureLod( lpT, vec3( ( c + q ) * vec2( .0625, .0833333 ), z ), 0. );
}` : ''}
`;
  const f = C.lights_fragment_begin, a = f.indexOf('getDirectionalLightInfo( directionalLight, directLight );'), b = f.indexOf('#pragma unroll_loop_end', a), e = f.indexOf('#endif', b) + 6;
  /* у самого фонаря свет ослаблен, иначе его собственная рама горит белым; на телефоне карт теней от фонарей нет, поэтому столб под дном фонаря и труба над крышкой затенены расчётом */
  const lampBody = `
#if defined( RE_Direct )
if ( uMisc.y > .001 ) {
  ivec2 ci = ivec2( floor( ( wpL - vec3( lgO.x, 0., lgO.y ) ).xz * lgO.z ) );
  if ( ci.x >= 0 && ci.y >= 0 && ci.x < int( lgO.w ) && ci.y < int( lgO.w ) ) {
    vec4 id = texelFetch( lgT, ci, 0 );
    for ( int j = 0; j < ${touch ? 3 : 4}; j ++ ) {
      int k = int( id[ j ] + .5 ) - 1; if ( k < 0 ) break; vec3 D = lpP[ k ].xyz - wpL; D -= nwL * ( .012 + .011 * length( D ) ); float d2 = dot( D, D ), R2 = lpP[ k ].w * lpP[ k ].w, w = 1. - d2 * d2 / ( R2 * R2 );
      if ( w <= 0. || lpC[ k ].a <= 0. ) continue; vec3 Ld = D * inversesqrt( d2 ); float nl = dot( nwL, Ld ); if ( nl <= 0. ) continue;
      directLight.color = lpC[ k ].rgb * ( w * w * d2 / ( ( d2 + .5 ) * ( d2 + .22 ) ) )${full ? ' * lampShade( k, - D, nl )' : ' * ( d2 < 2.2 && lpP[ k ].w > 24.5 ? 1. - ( 1. - smoothstep( .7, 2.2, d2 ) ) * smoothstep( .80, .96, max( Ld.y, d2 > .2 ? - 1.25 * Ld.y : 0. ) ) : 1. )'}; directLight.direction = normalize( ( viewMatrix * vec4( Ld, 0. ) ).xyz ); directLight.visible = true;
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    }
  }
  if ( hC.a > 0. ) { vec3 D = hP.xyz - wpL; float d2 = dot( D, D ), w = max( 0., 1. - d2 / ( hP.w * hP.w ) ); if ( w > 0. ) { directLight.color = hC.rgb * ( hC.a * w * w / ( d2 + 1.2 ) ); directLight.direction = normalize( ( viewMatrix * vec4( D, 0. ) ).xyz ); directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }
}
#endif
`;
  if (a < 0 || b < 0) throw new Error('не тот three.js');
  C.lights_fragment_begin = f.slice(0, f.indexOf('IncidentLight directLight;')) + 'vec3 wpL = ( uCam * vec4( - vViewPosition, 1. ) ).xyz, nwL = inverseTransformDirection( geometryNormal, viewMatrix );\n' + f.slice(f.indexOf('IncidentLight directLight;'), a) + 'getDirectionalLightInfo( directionalLight, directLight );\n{ float nl = dot( geometryNormal, directLight.direction ); sunLit = nl > 0. ? sunShade( wpL, nwL, nl ) * cloudShade( wpL ) : 0.; directLight.color *= sunLit; }\n' + f.slice(a + 'getDirectionalLightInfo( directionalLight, directLight );'.length, e) + lampBody + f.slice(e);
  if (full) {
    C.lights_fragment_end += '\n{ vec4 aoQ = aoM * vec4( wpL, 1. ); float sao = texture2D( aoT, aoQ.xy / aoQ.w * .5 + .5 ).r;      // где эта точка была в кадре, по которому посчитано затенение\n reflectedLight.indirectDiffuse *= sao; reflectedLight.indirectSpecular *= mix( sao, 1., .25 ); reflectedLight.directDiffuse *= mix( 1., sao, .22 ); }\n';
    C.opaque_fragment += '\n#if defined( USE_ALPHATEST ) && defined( OPAQUE )\nif ( alphaTest > .2 ) gl_FragColor.a = 0.;\n#endif\n';      // листва и решётки помечены: сами не темнеют и других не затеняют
    C.fog_pars_fragment = C.fog_pars_fragment.replace('uniform vec3 fogColor;', 'uniform vec3 fogColor; uniform vec3 fgC;');
    C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', '#ifdef STANDARD\n\tfloat fgS = max( 0., dot( normalize( - vViewPosition ), ( viewMatrix * vec4( uSun, 0. ) ).xyz ) ); gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor + fgC * ( pow( fgS, 8. ) + .25 * fgS * fgS ), fogFactor );\n#else\n\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );\n#endif');
  }
  // всякий материал при сборке получает общие числа, даже если у него есть своя вставка
  Object.defineProperty(T.Material.prototype, 'onBeforeCompile', { configurable: true, get() { const own = this._own, g = (s, r) => { Object.assign(s.uniforms, U); own?.(s, r); }; g.toString = () => own ? own.toString() : ''; return g; }, set(v) { this._own = v; } });
}

/* мелкая сетка по земле: какие четыре фонаря ближе всего к клетке */
function lampGrid(L) {
  const n = 96, x = L.map(l => l.x), z = L.map(l => l.z), R = Math.max(...L.map(l => l.R)), x0 = Math.min(...x) - R, z0 = Math.min(...z) - R, c = Math.max(Math.max(...x) + R - x0, Math.max(...z) + R - z0) / n, d = new Float32Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = x0 + (i + .5) * c, Z = z0 + (j + .5) * c, q = L.map((l, k) => [Math.hypot(l.x - X, l.z - Z) - c * .75, k]).filter(([r, k]) => r < L[k].R).sort((a, b) => L[b[1]].I / (Math.max(b[0], 0) ** 2 + 4) - L[a[1]].I / (Math.max(a[0], 0) ** 2 + 4)); for (let e = 0; e < 4; e++) d[(j * n + i) * 4 + e] = q[e] ? q[e][1] + 1 : 0; }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat, T.FloatType); t.needsUpdate = true; U.lgT.value = t; U.lgO.value.set(x0, z0, 1 / c, n);
}

export function rig(R, scene, cam, { full, touch, lamps }) {
  U.uCam.value = cam.matrixWorld; const one = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); one.needsUpdate = true; U.aoT.value = one;
  /* ---------------------------------------------------------------- тени */
  const SZ = touch ? 1024 : 2048, RAD = touch ? [13, 48, 190, 560] : [11, 42, 170, 560], cs = RAD.map(r => ({ r, c: new T.Vector3(1e9, 0, 0), due: true })), deep = (w, h, type) => { const t = new T.WebGLRenderTarget(w, h, { format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }), d = new T.DepthTexture(w, h, type); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; t.depthTexture = d; return t; };
  const atlas = deep(SZ * 2, SZ * 2, T.UnsignedIntType); U.csT.value = atlas.depthTexture;
  const sh = new T.Scene(), dm = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 3 }), dA = new Map(), own = new Map(), sc = new T.OrthographicCamera(), L = new T.Vector3(0, 1, 0), bx = new T.Vector3(), by = new T.Vector3(), c0 = new T.Vector3(), mt = new T.Matrix4(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); sh.matrixWorldAutoUpdate = false;
  function cast(m, small) {                                                   // кто отбрасывает тень: двойник предмета с самым простым материалом
    if (own.has(m)) return; const a = [].concat(m.material)[0]; let q = dm; if (a?.alphaTest > .2 && a.map) { q = dA.get(a) || dm.clone(); if (!dA.has(a)) { q.map = a.map; q.alphaTest = a.alphaTest; dA.set(a, q); } }
    m.updateWorldMatrix(true, false); let p; if (m.isInstancedMesh) { p = new T.InstancedMesh(m.userData.shade || m.geometry, q, 0); p.instanceMatrix = m.instanceMatrix; p.count = m.count; p.boundingSphere = m.boundingSphere; } else p = new T.Mesh(m.geometry, q);
    p.matrixWorld.copy(m.matrixWorld); p.matrixAutoUpdate = p.matrixWorldAutoUpdate = false; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); p.layers.set(small ? 1 : m.isInstancedMesh || m.geometry.boundingSphere.radius < 5 ? 3 : 0); sh.add(p); own.set(m, p);      // мелкое и листва в дальнюю карту не попадают
  }
  function drop(m) { const p = own.get(m); if (p) { sh.remove(p); own.delete(m); } }
  const moved = m => { const p = own.get(m); if (p) p.matrixWorld.copy(m.matrixWorld); };      // предмет передвинули: двойник за ним
  const tile = (t, x, y, w, h) => { t.viewport.set(x, y, w, h); t.scissor.set(x, y, w, h); t.scissorTest = true; R.setRenderTarget(t); R.clear(false, true, false); };
  function cascade(i, at) {
    const q = cs[i], r = q.r, px = 2 * r / SZ, D = i < 2 ? 420 : 900; bx.set(0, 1, 0).cross(L); if (bx.lengthSq() < 1e-4) bx.set(1, 0, 0); bx.normalize(); by.crossVectors(L, bx);
    q.c.copy(at); const u = Math.round(at.dot(bx) / px) * px, v = Math.round(at.dot(by) / px) * px, w = at.dot(L); c0.set(0, 0, 0).addScaledVector(bx, u).addScaledVector(by, v).addScaledVector(L, w + D);
    mt.makeBasis(bx, by, L); sc.quaternion.setFromRotationMatrix(mt); sc.position.copy(c0); Object.assign(sc, { left: -r, right: r, top: r, bottom: -r, near: .5, far: D + r * 1.6 + 60 }); sc.updateProjectionMatrix(); sc.updateMatrixWorld(true); sc.layers.set(0); if (i < 3) sc.layers.enable(3); if (i < 2) sc.layers.enable(1);
    tile(atlas, (i & 1) * SZ, (i >> 1) * SZ, SZ, SZ); R.render(sh, sc); mt.copy(bias).multiply(sc.projectionMatrix).multiply(sc.matrixWorldInverse).toArray(U.csM.value, i * 16);
    U.csB.value.set([px * (i ? .9 : 1.1), px, [1.7, 1.5, 1.3, 1.1][i] * (touch ? 1.2 : 1) / SZ, (i < 2 ? .012 : .10) / sc.far], i * 4); q.due = false;
  }
  let turn = 0; const seq = [0, 1, 0, 2, 0, 1, 0, 3];
  function shadows(at, all, live) {                                           // пока вы стоите и солнце стоит, карты не перерисовываются
    if (all) { for (let i = 0; i < CSN; i++) if (cs[i].due || cs[i].c.distanceTo(at) > cs[i].r * .3) cascade(i, at); return; }
    if (live) { cascade(seq[turn = (turn + 1) % seq.length], at); if (cs[0].c.distanceTo(at) > cs[0].r * .3) cascade(0, at); return; }
    for (let i = 0; i < CSN; i++) if (cs[i].due || cs[i].c.distanceTo(at) > cs[i].r * .3) { cascade(i, at); if (i) return; }
  }
  const stale = () => cs.some(q => q.due) || lampDue.length > 0;
  /* -------------------------------------------------------------- фонари */
  let lampDue = [], lampT = null; const pc = new T.PerspectiveCamera(), FACE = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]], v3 = new T.Vector3();
  lampGrid(lamps); lamps.forEach((l, k) => U.lpP.value.set([l.x, l.y, l.z, l.R], k * 4));
  const blank = t => { R.setRenderTarget(t); R.clear(true, true, false); R.setRenderTarget(null); }; blank(atlas); if (full) { lampT = deep(4096, 3072, T.UnsignedIntType); U.lpT.value = lampT.depthTexture; blank(lampT); }      // пустая карта: пока теней нет, всё освещено
  function lampShadow(n) {                                                   // одна сторона одного фонаря за раз, чтобы кадр не дёргался
    const k = Math.floor(n / 6), i = n % 6, [f, u] = FACE[i], l = lamps[k]; pc.fov = 2 * Math.atan(1 / (2 * .4921875)) * 57.29578; pc.aspect = 1; pc.near = .43; pc.far = l.R + 2; pc.updateProjectionMatrix(); pc.layers.enable(1); pc.layers.enable(3); pc.position.set(l.x, l.y, l.z);
    pc.up.set(...u); pc.lookAt(v3.set(l.x + f[0], l.y + f[1], l.z + f[2])); pc.updateMatrixWorld(true); const e = k > 25 ? k - 1 : k; tile(lampT, (k === 25 ? 15 : (e % 5) * 3 + i % 3) * 256, (k === 25 ? i : Math.floor(e / 5) * 2 + Math.floor(i / 3)) * 256, 256, 256); R.render(sh, pc);
  }
  const relight = () => { for (const q of cs) q.due = true; if (full) lampDue = lamps.flatMap((_, k) => [0, 1, 2, 3, 4, 5].map(i => k * 6 + i)); fresh(); };
  /* ------------------------------------------------------------- проходы */
  const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const fsS = new T.Scene(), fsQ = new T.Mesh(tri), fsC = new T.OrthographicCamera(); fsQ.frustumCulled = false; fsS.add(fsQ); fsS.matrixWorldAutoUpdate = false;
  const VS = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', mat = (fs, u, o = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, w]) => [k, { value: w }])), depthTest: false, depthWrite: false, ...o });
  const pass = (m, t) => { fsQ.material = m; R.setRenderTarget(t); R.render(fsS, fsC); };
  const TM = 'vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 ti(vec3 c){return c/max(1e-3,1.-max(c.r,max(c.g,c.b)));}vec3 yc(vec3 c){return vec3(.25*c.r+.5*c.g+.25*c.b,.5*c.r-.5*c.b,-.25*c.r+.5*c.g-.25*c.b);}vec3 yi(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}';
  let F = null; if (full) {
    const hf = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });
    const hdr = hf(8, 8, { depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); hdr.depthTexture = new T.DepthTexture(8, 8, T.UnsignedIntType);
    const pre = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); pre.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    const r8 = () => new T.WebGLRenderTarget(4, 4, { format: T.RedFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false });
    F = { hdr, pre, ao: [r8(), r8()], his: [hf(8, 8), hf(8, 8)], down: Array.from({ length: 6 }, () => hf(4, 4)), up: Array.from({ length: 5 }, () => hf(4, 4)), ray: [hf(4, 4), hf(4, 4)], n: 0, k: 0, prev: new T.Matrix4(), vp: new T.Matrix4(), jv: new T.Matrix4(), bare: true, seen: false, W: 8, H: 8, w: 8, h: 8 };
    F.nm = new T.MeshNormalMaterial({ side: T.DoubleSide });
    F.mA = mat(`uniform sampler2D nT,dT;uniform vec4 pj,sz;uniform float ph;varying vec2 v;${NOISE}
      float vz(float d){return pj.z*pj.w/(pj.w-d*(pj.w-pj.z));}vec3 at(ivec2 p){float z=vz(texelFetch(dT,p,0).r);return vec3(((vec2(p)+.5)*sz.zw*2.-1.)/pj.xy*z,-z);}
      void main(){ivec2 p=ivec2(gl_FragCoord.xy);float d=texelFetch(dT,p,0).r;gl_FragColor=vec4(1.);if(d>=1.)return;vec3 P=at(p),N=normalize(texelFetch(nT,p,0).xyz*2.-1.);float R=1.5,rp=R*pj.y*.5*sz.y/-P.z;if(rp<1.6)return;rp=min(rp,sz.y*.22);
      float a=ign(gl_FragCoord.xy+ph*5.588238)*6.2831853,n2=ign(gl_FragCoord.yx+31.+ph*2.33),s=0.;for(int i=0;i<12;i++){float t=(float(i)+n2)/12.,r=max(1.,t*t*rp),h=a+float(i)*2.3999632;ivec2 q=p+ivec2(vec2(cos(h),sin(h))*r);if(q.x<0||q.y<0||q.x>=int(sz.x)||q.y>=int(sz.y))continue;vec3 w=at(q)-P;float vv=dot(w,w),vn=dot(w,N)-.012+.0016*P.z,f=max(1.-vv/(R*R),0.);s+=f*max(vn/sqrt(vv+.0004),0.);}
      float A=clamp(1.-s/12.*2.35,0.,1.);gl_FragColor=vec4(mix(A*A*(3.-2.*A)*.35+A*.65,1.,smoothstep(70.,150.,-P.z)));}`, { nT: pre.texture, dT: pre.depthTexture, pj: V4(), sz: V4(), ph: 0 });
    F.mB = mat(`uniform sampler2D aT,dT;uniform vec4 pj;uniform ivec2 dir;varying vec2 v;float vz(float d){return pj.z*pj.w/(pj.w-d*(pj.w-pj.z));}
      void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(aT,0)-1;float z=vz(texelFetch(dT,p,0).r),s=0.,w=0.;for(int i=-2;i<=2;i++){ivec2 q=clamp(p+dir*i,ivec2(0),m);float k=(i==0?.38:abs(i)==1?.24:.10)*max(0.,1.-abs(vz(texelFetch(dT,q,0).r)-z)/(.04*z+.05));s+=texelFetch(aT,q,0).r*k;w+=k;}gl_FragColor=vec4(s/max(w,1e-4));}`, { aT: null, dT: pre.depthTexture, pj: F.mA.uniforms.pj.value, dir: new T.Vector2() });
    /* то же затенение без второй отрисовки сцены: глубина берётся из готового кадра, наклон поверхности из соседних точек глубины */
    const VZ = 'float vz(float d){return pj.z*pj.w/(pj.w-d*(pj.w-pj.z));}', lin = new T.WebGLRenderTarget(4, 4, { type: R.extensions.has('EXT_color_buffer_float') ? T.FloatType : T.HalfFloatType, format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false }); F.lin = lin;
    F.mZ = mat(`uniform sampler2D cT,dT;uniform vec4 pj;uniform ivec2 o;varying vec2 v;${VZ}void main(){ivec2 p=min(ivec2(gl_FragCoord.xy)*2+o,textureSize(dT,0)-1);float d=texelFetch(dT,p,0).r;gl_FragColor=vec4((d>=1.?6e4:vz(d))*(texelFetch(cT,p,0).a<.5?-1.:1.));}`, { cT: hdr.texture, dT: hdr.depthTexture, pj: V4(), o: new T.Vector2() });
    F.mA2 = mat(`uniform sampler2D lT,dT;uniform vec4 pj,sz;uniform ivec2 o;uniform float ph;varying vec2 v;${NOISE}${VZ}
      vec3 ps(ivec2 f,float z){return vec3(((vec2(f)+.5)*sz.zw*2.-1.)/pj.xy*z,-z);}vec3 fu(ivec2 f){return ps(f,vz(texelFetch(dT,clamp(f,ivec2(0),ivec2(sz.xy)-1),0).r));}
      void main(){ivec2 p=ivec2(gl_FragCoord.xy),c=p*2+o;float z=texelFetch(lT,p,0).r;gl_FragColor=vec4(1.);if(z<0.||z>150.)return;float R=1.5,rp=R*pj.y*.25*sz.y/z;if(rp<1.6)return;rp=min(rp,sz.y*.11);
      vec3 P=ps(c,z);int st=z>40.?2:1;vec3 l=P-fu(c-ivec2(st,0)),r=fu(c+ivec2(st,0))-P,d=P-fu(c-ivec2(0,st)),u=fu(c+ivec2(0,st))-P,N=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u));
      float a=ign(gl_FragCoord.xy+ph*5.588238)*6.2831853,n2=ign(gl_FragCoord.yx+31.+ph*2.33),s=0.;ivec2 m=textureSize(lT,0);for(int i=0;i<12;i++){float t=(float(i)+n2)/12.,r=max(1.,t*t*rp),h=a+float(i)*2.3999632;ivec2 q=p+ivec2(vec2(cos(h),sin(h))*r);if(q.x<0||q.y<0||q.x>=m.x||q.y>=m.y)continue;float k=texelFetch(lT,q,0).r;if(k<0.)continue;vec3 w=ps(q*2+o,k)-P;float vv=dot(w,w),vn=dot(w,N)-.012+.0016*P.z,f=max(1.-vv/(R*R),0.);s+=f*max(vn/sqrt(vv+.0004),0.);}
      float A=clamp(1.-s/12.*2.35,0.,1.);gl_FragColor=vec4(mix(A*A*(3.-2.*A)*.35+A*.65,1.,smoothstep(70.,150.,z)));}`, { lT: lin.texture, dT: hdr.depthTexture, pj: F.mZ.uniforms.pj.value, sz: V4(), o: new T.Vector2(), ph: 0 });
    F.mB2 = mat(`uniform sampler2D aT,lT;uniform ivec2 dir;varying vec2 v;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(aT,0)-1;float z=texelFetch(lT,p,0).r,s=0.,w=0.;if(z<0.){gl_FragColor=vec4(1.);return;}for(int i=-2;i<=2;i++){ivec2 q=clamp(p+dir*i,ivec2(0),m);float k=(i==0?.38:abs(i)==1?.24:.10)*max(0.,1.-abs(texelFetch(lT,q,0).r-z)/(.04*z+.05));s+=texelFetch(aT,q,0).r*k;w+=k;}gl_FragColor=vec4(s/max(w,1e-4));}`, { aT: null, lT: lin.texture, dir: new T.Vector2() });
    /* сглаживание: каждый кадр чуть сдвинут, новые точки ложатся к накопленным. Картинка собирается в полном разрешении экрана, даже если рисуется мельче */
    F.mT = mat(`uniform sampler2D cT,dT,hT;uniform mat4 rp;uniform vec4 iS,oS,ct;uniform vec2 jt;varying vec2 v;${TM}
      vec4 his(vec2 u){vec2 p=u*oS.xy,c=floor(p-.5)+.5,f=p-c,f2=f*f,f3=f2*f,w0=-.5*f3+f2-.5*f,w1=1.5*f3-2.5*f2+1.,w2=-1.5*f3+2.*f2+.5*f,w3=.5*f3-.5*f2,w12=w1+w2;vec2 a=(c-1.)*oS.zw,b=(c+w2/w12)*oS.zw,d=(c+2.)*oS.zw;
        vec4 s=texture2D(hT,vec2(b.x,a.y))*w12.x*w0.y+texture2D(hT,vec2(a.x,b.y))*w0.x*w12.y+texture2D(hT,b)*w12.x*w12.y+texture2D(hT,vec2(d.x,b.y))*w3.x*w12.y+texture2D(hT,vec2(b.x,d.y))*w12.x*w3.y;return s/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y);}
      void main(){vec2 ip=v*iS.xy;ivec2 b=ivec2(floor(ip+jt)),mx=ivec2(iS.xy)-1;vec3 m1=vec3(0.),m2=vec3(0.),s=vec3(0.);float ws=0.,wm=0.,dn=1.;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 t=clamp(b+ivec2(x,y),ivec2(0),mx);vec3 c=yc(tm(clamp(texelFetch(cT,t,0).rgb,0.,400.)));vec2 e=(vec2(b+ivec2(x,y))+.5-jt-ip)*iS.zw*oS.xy;float w=exp(-1.55*dot(e,e));s+=c*w;ws+=w;wm=max(wm,w);m1+=c;m2+=c*c;dn=min(dn,texelFetch(dT,t,0).r);}
        vec3 cur=s/max(ws,1e-4);if(ws<1e-3)cur=m1/9.;vec4 q=rp*vec4(v*2.-1.,dn*2.-1.,1.);vec2 u=q.xy/q.w*.5+.5;float W=0.;vec4 h=vec4(cur,0.);
        if(ct.x>0.&&u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.&&q.w>0.){h=his(u);h.a=texture2D(hT,u).a;float sp=length((u-v)*oS.xy);W=min(h.a,mix(ct.x,ct.y,clamp(sp*.05,0.,1.)));
          if(ct.z>0.){vec3 mu=m1/9.,sg=sqrt(max(m2/9.-mu*mu,vec3(0.)))*ct.z+.002,dv=h.rgb-mu,a=abs(dv)/sg;float k=max(1.,max(a.x,max(a.y,a.z)));h.rgb=mu+dv/k;W*=mix(1.,.55,clamp((k-1.)*.5,0.,1.));}}
        float cw=clamp(wm,.05,1.);vec3 o=(h.rgb*W+cur*cw)/(W+cw);gl_FragColor=vec4(o,min(W+cw,40.));}`, { cT: hdr.texture, dT: hdr.depthTexture, hT: null, rp: new T.Matrix4(), iS: V4(), oS: V4(), ct: V4(), jt: new T.Vector2() });
    F.m0 = mat(`uniform sampler2D t;uniform vec2 p;varying vec2 v;${TM}vec3 g(vec2 o){return ti(clamp(yi(texture2D(t,v+o*p).rgb),0.,.985));}void main(){vec3 a=g(vec2(-1.,-1.)),b=g(vec2(1.,-1.)),c=g(vec2(-1.,1.)),d=g(vec2(1.,1.));vec4 w=1./(1.+vec4(max(a.r,a.b),max(b.r,b.b),max(c.r,c.b),max(d.r,d.b)));gl_FragColor=vec4((a*w.x+b*w.y+c*w.z+d*w.w)/(w.x+w.y+w.z+w.w),1.);}`, { t: null, p: new T.Vector2() });
    F.mD = mat('uniform sampler2D t;uniform vec2 p;varying vec2 v;void main(){vec4 s=texture2D(t,v)*.25;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);s+=texture2D(t,v+o*p)*.1875;}gl_FragColor=s;}', { t: null, p: new T.Vector2() });
    F.mU = mat('uniform sampler2D t,b;uniform vec2 p;uniform float k;varying vec2 v;void main(){vec4 s=texture2D(b,v)*.25;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)if(x!=0||y!=0)s+=texture2D(b,v+vec2(float(x),float(y))*p)*(x*y!=0?.0625:.125);gl_FragColor=mix(texture2D(t,v),s,k);}', { t: null, b: null, p: new T.Vector2(), k: .62 });
    /* лучи: светлое небо у солнца размывается от него наружу, стены его заслоняют */
    F.mR = mat(`uniform sampler2D t,d;uniform vec3 s;uniform vec2 as;uniform float ph;varying vec2 v;${NOISE}void main(){vec2 st=(s.xy-v)/24.*.92,u=v+st*ign(gl_FragCoord.xy+ph*5.588238);float a=0.,w=1.;for(int i=0;i<24;i++){if(u.x>=0.&&u.y>=0.&&u.x<=1.&&u.y<=1.){float r=length((u-s.xy)*as);a+=step(1.,texture2D(d,u).r)*w*exp(-r*r*24.);}w*=.965;u+=st;}gl_FragColor=vec4(a/24.*s.z);}`, { t: null, d: hdr.depthTexture, s: new T.Vector3(), as: new T.Vector2(1, 1), ph: 0 });
    F.mC = mat(`uniform sampler2D t,b,r;uniform vec2 p;uniform vec4 k;uniform vec3 rc;varying vec2 v;${TM}${NOISE}
      void main(){vec3 c=texture2D(t,v).rgb,n=texture2D(t,v+vec2(0.,p.y)).rgb,s=texture2D(t,v-vec2(0.,p.y)).rgb,e=texture2D(t,v+vec2(p.x,0.)).rgb,w=texture2D(t,v-vec2(p.x,0.)).rgb;float hi=max(c.x,max(max(n.x,s.x),max(e.x,w.x))),lo=min(c.x,min(min(n.x,s.x),min(e.x,w.x)));c.x=clamp(c.x+k.x*(c.x-.25*(n.x+s.x+e.x+w.x)),lo,hi);
        c=ti(clamp(yi(c),0.,.996));c=mix(c,texture2D(b,v).rgb,k.y);c+=rc*texture2D(r,v).r;gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(ign(gl_FragCoord.xy+k.z*7.13)-.5)/255.;}`, { t: null, b: null, r: null, p: new T.Vector2(), k: new T.Vector4(.35, .05, 0, 0), rc: new T.Color(0, 0, 0) });
  }
  const own2 = m => { if (m.isMesh && !m.isSkinnedMesh) { const a = [].concat(m.material)[0]; if (!a.transparent && !(a.alphaTest > .2) && !a.isShaderMaterial && a.colorWrite) m.layers.enable(2); } };
  function size(W, H, k) {                                                    // W, H точек экрана, k доля, в которой рисуется сцена
    if (!full) return; Object.assign(F, { W, H, w: Math.max(8, Math.round(W * k)), h: Math.max(8, Math.round(H * k)) }); const hw = F.w >> 1, hh = F.h >> 1; F.hdr.setSize(F.w, F.h); if (!OPT.edge) { F.pre.setSize(hw, hh); for (const t of F.ao) t.setSize(hw, hh); }
    if (F.his[0].width !== W || F.his[0].height !== H) { for (const t of F.his) t.setSize(W, H); F.down.forEach((t, i) => t.setSize(Math.max(2, W >> i + 1), Math.max(2, H >> i + 1))); F.up.forEach((t, i) => t.setSize(Math.max(2, W >> i + 1), Math.max(2, H >> i + 1))); for (const t of F.ray) t.setSize(Math.max(2, W >> 2), Math.max(2, H >> 2)); F.n = 0; }
  }
  let fr = 0; const fresh = () => { if (F) F.n = 0; }, halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const sp = new T.Vector3(), last = { p: new T.Vector3(), q: new T.Quaternion(), f: 0 };
  function edges() {                                                          // затенение углов по глубине готового кадра, пригодится следующему
    const hw = F.w >> 1, hh = F.h >> 1, ox = fr & 1, oy = fr >> 1 & 1, P = cam.projectionMatrix.elements, z = F.mZ.uniforms, u = F.mA2.uniforms, q = F.mB2.uniforms; if (F.lin.width !== hw || F.lin.height !== hh) for (const t of [F.lin, ...F.ao]) t.setSize(hw, hh);
    z.pj.value.set(P[0], P[5], cam.near, cam.far); z.o.value.set(ox, oy); pass(F.mZ, F.lin); u.sz.value.set(F.w, F.h, 1 / F.w, 1 / F.h); u.o.value.set(ox, oy); u.ph.value = fr % 64; pass(F.mA2, F.ao[0]); q.aT.value = F.ao[0].texture; q.dir.value.set(1, 0); pass(F.mB2, F.ao[1]); q.aT.value = F.ao[1].texture; q.dir.value.set(0, 1); pass(F.mB2, F.ao[0]);
    const m = U.aoM.value.copy(F.jv).elements, ax = F.w / (2 * hw), ay = F.h / (2 * hh), cx = ax - 1 + (1 - 2 * ox) / (2 * hw), cy = ay - 1 + (1 - 2 * oy) / (2 * hh); for (let c = 0; c < 16; c += 4) { m[c] = m[c] * ax + m[c + 3] * cx; m[c + 1] = m[c + 1] * ay + m[c + 3] * cy; } F.seen = true;
  }
  /* один кадр. o: at середина ближних теней, all дорисовать все карты сразу, live время идёт, night 0…1, sunC цвет лучей, rays их сила, ui сцена меток */
  function render(o) {
    const auto = R.autoClear; R.autoClear = false; U.uMisc.value.y = o.night; shadows(o.at, o.all, o.live); if (full && lampDue.length && (o.night > .001 || !o.all)) { const far = n => { const l = lamps[Math.floor(n / 6)]; return Math.hypot(l.x - o.at.x, l.z - o.at.z) + (n % 6) * .01; }; lampDue.sort((a, b) => far(a) - far(b)); for (let i = 0; i < (o.all ? 999 : 1) && lampDue.length; i++) lampShadow(lampDue.shift()); }
    if (!full) { R.setRenderTarget(null); R.autoClear = true; R.render(scene, cam); R.autoClear = false; if (o.ui) R.render(o.ui, cam); R.autoClear = auto; return; }
    fr = (fr + 1) % 4096; const { hdr, pre } = F, P = cam.projectionMatrix.elements, p8 = P[8], p9 = P[9], N = Math.round(8 * (F.W / F.w) ** 2) + 8, jx = halton(fr % N + 1, 2) - .5, jy = halton(fr % N + 1, 3) - .5; U.uMisc.value.x = fr % 64;
    F.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const moved = last.p.distanceToSquared(cam.position) > 1e-9 || Math.abs(last.q.dot(cam.quaternion)) < 1 - 1e-10 || last.f !== cam.fov; const jump = last.p.distanceToSquared(cam.position) > 400 || Math.abs(last.q.dot(cam.quaternion)) < .92; last.p.copy(cam.position); last.q.copy(cam.quaternion); last.f = cam.fov; if (F.n === 0) F.prev.copy(F.vp);
    P[8] = p8 - 2 * jx / F.w; P[9] = p9 - 2 * jy / F.h; const lay = cam.layers.mask; F.jv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (o.ao !== false && OPT.edge) U.aoT.value = F.seen && !jump ? F.ao[0].texture : one;      // посчитано по прошлому кадру
    else if (o.ao !== false) {                                                     // затенение углов: по глубине и нормалям в половинном размере
      scene.overrideMaterial = F.nm; cam.layers.set(2); const bg = scene.fog; scene.fog = null; R.setRenderTarget(pre); R.clear(true, true, false); R.render(scene, cam); scene.fog = bg; scene.overrideMaterial = null; cam.layers.mask = lay;
      const u = F.mA.uniforms; u.pj.value.set(P[0], P[5], cam.near, cam.far); u.sz.value.set(pre.width, pre.height, 1 / pre.width, 1 / pre.height); u.ph.value = fr % 64; pass(F.mA, F.ao[0]); F.mB.uniforms.aT.value = F.ao[0].texture; F.mB.uniforms.dir.value.set(1, 0); pass(F.mB, F.ao[1]); F.mB.uniforms.aT.value = F.ao[1].texture; F.mB.uniforms.dir.value.set(0, 1); pass(F.mB, F.ao[0]); U.aoT.value = F.ao[0].texture; U.aoM.value.copy(F.jv);
    } else U.aoT.value = one;
    const had = F.n > 1 || F.n === 1 && !F.bare; F.bare = U.aoT.value === one;      // самый первый кадр без затенения в накопление не идёт
    R.setRenderTarget(hdr); R.clear(true, true, false); R.render(scene, cam); P[8] = p8; P[9] = p9; if (OPT.edge && o.ao !== false) edges();
    const a = F.his[F.k], b = F.his[F.k ^= 1], t = F.mT.uniforms; t.hT.value = a.texture; t.rp.value.copy(F.vp).invert().premultiply(F.prev); t.iS.value.set(F.w, F.h, 1 / F.w, 1 / F.h); t.oS.value.set(F.W, F.H, 1 / F.W, 1 / F.H); t.jt.value.set(jx, jy); const still = !moved && F.n > 1, live = o.live || o.soft; t.ct.value.set(had ? still ? live ? 9 : 30 : 9 : 0, had ? still ? 30 : 4.5 : 0, still && !live ? 0 : still ? 1.6 : 1.15, 0); pass(F.mT, b); F.prev.copy(F.vp); F.n++;
    let s = b, sw = F.W, shh = F.H; F.m0.uniforms.t.value = b.texture; F.m0.uniforms.p.value.set(1 / sw, 1 / shh); pass(F.m0, F.down[0]); for (let i = 1; i < 6; i++) { s = F.down[i - 1]; F.mD.uniforms.t.value = s.texture; F.mD.uniforms.p.value.set(1 / s.width, 1 / s.height); pass(F.mD, F.down[i]); }
    s = F.down[5]; for (let i = 4; i >= 0; i--) { const u = F.mU.uniforms; u.t.value = F.down[i].texture; u.b.value = s.texture; u.p.value.set(1 / s.width, 1 / s.height); u.k.value = o.glow ?? .62; pass(F.mU, F.up[i]); s = F.up[i]; }
    let ray = 0; if (o.rays > 0) { sp.copy(U.uSun.value).multiplyScalar(1500).add(cam.position).project(cam); const fw = sp.z < 1 ? Math.max(Math.abs(sp.x), Math.abs(sp.y)) : 9; ray = o.rays * Math.max(0, 1 - Math.max(0, fw - .9) / .7); if (ray > 0) { const u = F.mR.uniforms; u.s.value.set(sp.x * .5 + .5, sp.y * .5 + .5, 1); u.as.value.set(cam.aspect, 1); u.ph.value = fr % 64; pass(F.mR, F.ray[0]); F.mD.uniforms.t.value = F.ray[0].texture; F.mD.uniforms.p.value.set(1 / F.ray[0].width, 1 / F.ray[0].height); pass(F.mD, F.ray[1]); } }
    const c = F.mC.uniforms; c.t.value = b.texture; c.b.value = F.up[0].texture; c.r.value = F.ray[1].texture; c.p.value.set(1 / F.W, 1 / F.H); c.k.value.set(F.w / F.W < .95 ? .38 : .24, o.bloom ?? .06, fr % 64, 0); c.rc.value.copy(o.sunC).multiplyScalar(ray); R.setRenderTarget(null); fsQ.material = F.mC; R.render(fsS, fsC); if (o.ui) R.render(o.ui, cam); R.autoClear = auto;
  }
  const into = f => { const t = R.getRenderTarget(); R.setRenderTarget(full ? F.hdr : null); try { return f(); } finally { R.setRenderTarget(t); } };      // материалы собираются под тот холст, куда их потом рисуют
  return { cast, drop, moved, own: own2, relight, render, size, into, fresh, stale, depth: () => F?.hdr.depthTexture, get frames() { return F ? F.n : 99; }, sun(d) { if (L.distanceToSquared(d) > 1e-9) { L.copy(d); U.uSun.value.copy(d); return true; } return false; }, due() { for (const q of cs) q.due = true; }, F };
}
