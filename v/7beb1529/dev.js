// Режим разработчика: свободный полёт сквозь стены и координаты на экране. Файл загружается только с ключом хозяина (см. unlock в app.js).
import { L } from './geometry.js';
import { ground, FOOT } from './city.js';
import { stand, floor } from './walk.js';
import { tr } from './orf.js';

const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
const ru = (v, n = 1) => (Object.is(+v.toFixed(n), -0) ? 0 : v).toFixed(n).replace('.', ',').replace('-', '−');

export function pilot(A) {                           // A: то, чем управляет app.js
  const { me, keys, joy, touch } = A, v = { x: 0, y: 0, z: 0 }, P = { on: false }; let pace = touch ? 14 : 12, home = null, shown = '';
  const hud = document.createElement('div'); hud.id = 'pilot'; hud.hidden = true;
  const css = document.createElement('style'); css.textContent = '#pilot{position:fixed;right:calc(16px + var(--sar));top:calc(18px + var(--sat));background:rgba(251,245,232,.86);border-radius:8px;padding:6px 12px;font-size:14px;line-height:1.35;text-align:right;pointer-events:none;font-variant-numeric:tabular-nums;white-space:nowrap}#pilot[hidden]{display:none}#tools #wingB{grid-column:1/-1;flex-direction:row;gap:9px;min-height:46px}#wingB[aria-pressed=true]{background:var(--wine)!important;color:var(--on)}#wingB[aria-pressed=true] svg{stroke:var(--on)}@media(max-width:640px){#pilot{top:calc(104px + var(--sat));font-size:13px}}'; document.head.append(css); document.body.append(hud);
  const b = document.createElement('button'); b.type = 'button'; b.id = 'wingB'; b.setAttribute('aria-pressed', 'false');
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 9.500c3.500-1.500 6.500-.8 9.500 3.500 3-4.300 6-5 9.500-3.500-2.600.4-4.600 1.500-6 3.500L12 17.500 8.500 13c-1.400-2-3.400-3.100-6-3.500z"/></svg><span></span>' + (touch ? '' : '<kbd aria-hidden="true">G</kbd>'); b.onclick = () => { P.toggle(); A.menu(); }; document.getElementById('tools').append(b); P.words = () => { b.querySelector('span').textContent = tr('Полёт'); shown = ''; P.hud?.(); };

  const free = (x, z) => {                           // место, где можно стоять под этой точкой: не в стене и не внутри закрытого дома
    const f = floor(x, z, me.y + .6); if (f < -100) return null; const q = stand(x, z, f); if (!q || Math.hypot(q.x - x, q.z - z) > .5 || Math.abs(q.y - f) > .6) return null;
    if (q.y > -6 && FOOT.some(p => !p.free0 && inPoly(q.x, q.z, p)) && !A.hall(q.x, q.y, q.z)) return null; return q;
  };
  const land = () => { let q = free(me.x, me.z); for (let r = .6; !q && r < 26; r += .6) for (let i = 0; i < 20 && !q; i++) q = free(me.x + Math.cos(i * Math.PI / 10) * r, me.z + Math.sin(i * Math.PI / 10) * r); return q || home; };

  P.toggle = () => {
    P.on = !P.on; v.x = v.y = v.z = 0; keys.clear();
    if (P.on) { home = me.safe ? { ...me.safe } : { x: me.x, y: me.y, z: me.z }; A.hover(); v.y = 7; }                       // подбросить на метр: сразу видно, что летишь
    else { const q = land(); A.glide(q); }
    b.setAttribute('aria-pressed', P.on); hud.hidden = !P.on; shown = ''; P.hud(); A.redraw();
  };
  P.key = (k, e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return false; if (k === 'KeyG') { if (!e.repeat) P.toggle(); return true; }
    if (P.on && k === 'KeyC') { keys.add(k); e.preventDefault(); return true; } return false;
  };
  P.wheel = d => { if (!P.on) return false; pace = Math.max(1.5, Math.min(90, pace * Math.exp(-d * .0011))); P.hud(); return true; };
  P.step = dt => {                                   // W и джойстик ведут туда, куда смотришь; пробел вверх, C вниз, Shift вчетверо быстрее
    const k = c => keys.has(c) ? 1 : 0; let f = Math.max(k('KeyW'), k('ArrowUp')) - Math.max(k('KeyS'), k('ArrowDown')) - joy.y, s = k('KeyD') - k('KeyA') + joy.x; const u = k('Space') - k('KeyC'), t = k('ArrowLeft') - k('ArrowRight');
    if (t) me.yaw += t * dt * 1.7; if (Math.hypot(f, s) < .06) f = s = 0;
    const q = pace * (k('Shift') ? 4 : 1) / Math.max(1, Math.hypot(f, s, u)), cp = Math.cos(me.pitch), sp = Math.sin(me.pitch), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), e = 1 - Math.exp(-dt * 7);
    v.x += ((-sn * cp * f + cs * s) * q - v.x) * e; v.y += ((sp * f + u) * q - v.y) * e; v.z += ((-cs * cp * f - sn * s) * q - v.z) * e;
    if (!f && !s && !u && Math.hypot(v.x, v.y, v.z) < .03) { v.x = v.y = v.z = 0; return !!t; }
    me.x = Math.max(-900, Math.min(900, me.x + v.x * dt)); me.z = Math.max(-900, Math.min(900, me.z + v.z * dt)); me.eye += v.y * dt; const g = ground(me.x, me.z) + .35; if (me.eye < g) { me.eye = g; v.y = Math.max(0, v.y); } if (me.eye > 420) { me.eye = 420; v.y = 0; } me.y = me.eye - 1.65; return true;
  };
  P.hud = () => { if (!P.on) return; const t = `${tr('Полёт')}, ${ru(pace, pace < 10 ? 1 : 0)} м/с<br>x&nbsp;${ru(me.x)}&ensp; z&nbsp;${ru(me.z)}&ensp; ${tr('высота')}&nbsp;${ru(me.eye - L.plaza)}&nbsp;м`; if (t !== shown) { shown = t; hud.innerHTML = t; } };
  P.words(); return P;
}
