// Небо и ход времени 28 августа 1898 года: где солнце и луна, какого цвета свет, когда зажигают фонари и окна
import * as T from './three.module.min.js';
const LAT = 55.75 * Math.PI / 180, DEC = 9.6 * Math.PI / 180, SOUTH = [.59, -.807], WEST = [.807, .59];   // стороны света с генплана
/* Луна в тот вечер по эфемеридам для Москвы: [солнечное время, высота, азимут от севера]. До полнолуния три дня */
const MOON = [[17, -3.5, 122], [18, 2.2, 133], [19, 7.4, 146], [20, 11.3, 159], [21, 13.4, 173], [22, 13.6, 187], [23, 11.9, 201], [24, 8.3, 214], [25, 3.3, 227], [26, -1.9, 239], [27, -10.4, 251], [28, -18, 262]];
const dir = (al, A) => new T.Vector3(Math.cos(al) * (SOUTH[0] * Math.cos(A) + WEST[0] * Math.sin(A)), Math.sin(al), Math.cos(al) * (SOUTH[1] * Math.cos(A) + WEST[1] * Math.sin(A))).normalize();      // A от юга к западу. Длина ровно 1: иначе диски солнца и луны не попадают в свои узкие пороги
const st = T.MathUtils.smoothstep, lerp = T.MathUtils.lerp;

/* бесшовный шум для облаков */
export function noise(n = 512) {
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, f = new Float32Array(n * n), d = new Uint8Array(n * n * 4); let amp = .5, sum = 0;
  for (let o = 0, c = 4; o < 7 && c <= n / 2; o++, c *= 2) { const g = Float32Array.from({ length: c * c }, rnd); for (let y = 0; y < n; y++) { const v = y * c / n, j = v | 0, b = v - j, q = b * b * (3 - 2 * b), j0 = j * c, j1 = (j + 1) % c * c; for (let x = 0; x < n; x++) { const u = x * c / n, i = u | 0, a = u - i, p = a * a * (3 - 2 * a), i1 = (i + 1) % c, A = g[j0 + i], B = g[j0 + i1], C = g[j1 + i], D = g[j1 + i1]; f[y * n + x] += amp * (A + (B - A) * p + (C + (D - C) * p - A - (B - A) * p) * q); } } sum += amp; amp *= .56; }
  for (let i = 0; i < f.length; i++) { const v = Math.max(0, Math.min(255, (f[i] / sum - .5) * 1.75 * 255 + 128)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export function sky(map, full) {
  const C = () => ({ value: new T.Color() }), u = { sun: { value: new T.Vector3(0, 1, 0) }, moon: { value: new T.Vector3(0, -1, 0) }, top: C(), hor: C(), hoA: C(), low: C(), glow: C(), cL: C(), cD: C(), map: { value: map }, dr: { value: new T.Vector2(.21, .07) }, prm: { value: new T.Vector4(.9, 0, 0, full ? 1 : 0) }, rs: { value: new T.Matrix3() } };
  const VS = 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}';
  const FS = `uniform vec3 sun,moon,top,hor,hoA,low,glow,cL,cD;uniform sampler2D map;uniform vec2 dr;uniform vec4 prm;uniform mat3 rs;varying vec3 v;
    vec3 star(vec3 d,float s,float dens){vec3 p=d*s,i=floor(p),r=fract(sin(vec3(dot(i,vec3(127.1,311.7,74.7)),dot(i,vec3(269.5,183.3,246.1)),dot(i,vec3(113.5,271.9,124.6))))*43758.5453);if(r.z<dens)return vec3(0.);vec3 w=p-i-.5-(r-.5)*.6;float q=length(w-d*dot(w,d));return mix(vec3(1.,.82,.62),vec3(.72,.84,1.),fract(r.x*7.3))*smoothstep(.085,.0,q)*(.10+1.9*pow(r.y,7.));}
    void main(){vec3 d=normalize(v);float h=d.y;vec2 sa=normalize(sun.xz+1e-5),da=normalize(d.xz+1e-5);float az=dot(sa,da)*.5+.5;vec3 H=mix(hoA,hor,smoothstep(.05,1.,az));
      vec3 c=h>0.?mix(H,top,1.-pow(1.-h,3.2)):mix(H,low,min(1.,-h*5.));float s=max(dot(d,sun),0.),m=max(dot(d,moon),0.);c+=glow*(pow(s,7.)*.32+pow(s,90.)*.8);
      if(prm.y>0.&&h>-.02){vec3 q=rs*d;float b=dot(q,vec3(.45,.36,-.817)),n=texture2D(map,q.xz*.9+q.y*.4).r;c+=(star(q,64.,.935)+star(q,140.,.90)*.45+vec3(.030,.034,.046)*exp(-b*b*22.)*n*n*1.5)*prm.y*smoothstep(-.02,.22,h);}
      if(prm.z>0.){c+=vec3(.52,.60,.78)*(pow(m,1200.)*.30+pow(m,80.)*.045)*prm.z;if(m>.99995){vec3 U=normalize(cross(vec3(0.,1.,0.),moon)),V=cross(moon,U);vec2 q=vec2(dot(d,U),dot(d,V))/.0082;float r=dot(q,q);if(r<1.){vec3 n=U*q.x+V*q.y-moon*sqrt(1.-r);float l=smoothstep(-.05,.35,dot(n,sun)),g=texture2D(map,q*.045+.31).r;c=mix(c,vec3(1.,.95,.84)*(.55+.95*g)*(prm.w>0.?2.6:1.1)*l+c*.4,smoothstep(1.,.86,r)*min(1.,prm.z*1.5));}}}
      if(h>.01){vec2 e=d.xz/(h+.14)*.105,g=e+dr;float n=texture2D(map,g).r,t=texture2D(map,g*3.7+dr*1.6+.3).r,k=n*.74+t*.26,k2=texture2D(map,g+sa*.022*(1.-sun.y)).r*.74+t*.26,a=smoothstep(.55,.77,k)*smoothstep(.01,.17,h)*prm.x,l=clamp(.52+(k-k2)*5.5+pow(s,4.)*.25,0.,1.);
        c=mix(c,mix(cD,cL,l)+glow*pow(s,6.)*(.55-.4*a),a);}
      ${full ? 'c+=glow*(vec3(1.,.72,.42)*70.*smoothstep(.99990,.999968,dot(d,sun))+vec3(1.,.9,.74)*(2.6*pow(s,3600.)+.6*pow(s,700.)))*step(-.004,h)*prm.w;' : ''}c+=vec3(6.,4.8,3.)*glow*smoothstep(.99982,.99994,dot(d,sun))*step(0.,h)*(1.-prm.w);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const mk = un => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: un, vertexShader: VS, fragmentShader: FS }), mesh = new T.Mesh(new T.SphereGeometry(2000, 32, 18), mk(u)); mesh.frustumCulled = false; mesh.renderOrder = -1;
  const ep = new T.Vector4(.9, 0, 0, 0), env = new T.Scene(); env.add(new T.Mesh(new T.SphereGeometry(50, 24, 14), mk({ ...u, prm: { value: ep } })));      // то же небо без звёзд, для отражений
  return { mesh, env, u, ep };
}

/* опорные точки по высоте солнца: верх, горизонт у солнца, горизонт напротив, земля, сияние, облака на свету и в тени. От 9° и выше работает прежняя дневная формула */
const KEY = [[-18, '#04060f', '#0a0f1f', '#070b17', '#05060a', '#000000', '#1b2333', '#080b14'], [-11, '#0a1330', '#1d2747', '#0f1831', '#0a0c14', '#120b10', '#26304a', '#0d1322'], [-6, '#142a5c', '#80535a', '#283d6e', '#17181f', '#7a3517', '#8a5b63', '#202b4b'], [-3, '#22457f', '#d98050', '#56689e', '#2c2a30', '#d85c22', '#d97a5c', '#3a4168'], [0, '#3a6199', '#f59d60', '#8d95b8', '#514940', '#ff8a3a', '#ffae7c', '#6b6684'], [4, '#4c75a6', '#fbb676', '#c0aab0', '#75695a', '#ffb468', '#ffd0a0', '#9a90a0'], [9, null]].map(k => [k[0], ...k.slice(1).map(c => c && new T.Color(c))]);
const mix2 = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
export function moment(h) {
  const H = (h - 12) * Math.PI / 12, sa = Math.sin(LAT) * Math.sin(DEC) + Math.cos(LAT) * Math.cos(DEC) * Math.cos(H), al = Math.asin(sa), A = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(DEC) * Math.cos(LAT)), deg = al * 57.29578, S = dir(al, A), high = st(deg, 4, 32);
  let ma = -20, mz = 0; const hh = h < 5 ? h + 24 : h; for (let i = 0; i + 1 < MOON.length; i++) { const [a, b] = [MOON[i], MOON[i + 1]]; if (hh >= a[0] && hh <= b[0]) { const t = (hh - a[0]) / (b[0] - a[0]); ma = lerp(a[1], b[1], t); mz = lerp(a[2], b[2], t); } }
  const M = dir(ma * Math.PI / 180, (mz - 180) * Math.PI / 180), day = [mix2('#5d83ab', '#3a70b0', high), mix2('#efc79a', '#c6d8e4', high), mix2('#efc79a', '#c6d8e4', high), new T.Color('#8f8a7c'), new T.Color('#ffd9a0').multiplyScalar(.5), mix2('#fff0d8', '#ffffff', high), mix2('#b9b4b4', '#b9c6d2', high)];
  let c = day; if (deg < 9) { let i = 0; while (i + 2 < KEY.length && deg > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], t = T.MathUtils.clamp((deg - a[0]) / (b[0] - a[0]), 0, 1), e = t * t * (3 - 2 * t); c = day.map((d, k) => a[k + 1].clone().lerp(b[1] ? b[k + 1] : d, e)); }
  const night = 1 - st(deg, -8, -.5), sunK = deg < -.8 ? 0 : (3.1 + 1.7 * high) * st(deg, -.8, 6.5), moonK = st(-deg, 5.5, 9) * st(ma, .5, 5);
  return { deg, S, M, ma, c, high, night, sunK, moonK, sunC: deg < 9 ? mix2('#ff5a1e', mix2('#ff9f52', mix2('#ffcf94', '#fff1dc', high), st(deg, 3.5, 9)), st(deg, -.8, 3.5)) : mix2('#ffcf94', '#fff1dc', high) };
}
/* фонари зажигают по одному после семи вечера, гасят на рассвете; k от 0 до 1 свой у каждого */
export const lit = (h, k) => { const q = h < 12 ? h + 24 : h; return st(q, 18.75 + k * .75, 18.83 + k * .75) * (1 - st(q, 28.7 + k * .5, 28.78 + k * .5)); };
/* доля горящих окон */
export const windows = h => { const q = h < 12 ? h + 24 : h; return .36 * st(q, 18.5, 20.6) * (1 - .72 * st(q, 21.7, 24.3)) * (1 - .75 * st(q, 25, 27.5)) * (1 - st(q, 28.6, 29.4)); };
