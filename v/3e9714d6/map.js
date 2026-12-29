// Карта Кремля: маленькая в углу едет за вами, большая открывается нажатием и переносит к памятникам. Север сверху.
import { L } from './geometry.js';
import { FOOT, FENCE, BROW, ELENA, ground, garden } from './city.js';
import { EDGE, stand } from './walk.js';
import { KRP } from './senat.js';
import { pal, inYard, YARD } from './bkd.js';
import { OLD, tr, nb } from './orf.js';
import { MAPO, NAMEO } from './old.js';

const C = .807, S = .59, G0 = L.plaza, U0 = -398, U1 = 232, V0 = -492, V1 = 206;      // окно карты в метрах: восток и юг от памятника
const toMap = (x, z) => [-C * x - S * z, S * x - C * z], toWorld = (u, v) => [-C * u + S * v, -S * u - C * v];
const inside = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[i], [bx, bz] = P[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) r = !r; } return r; };
const spasAt = (x, z) => [262.12 - .9605 * x + .2781 * z, 176.72 - .2781 * x - .9605 * z], SPAS = [[-14.4, -9], [-9, -9], [-9, -12.8], [6, -12.8], [8.4, -6], [8.4, 6], [6, 12.8], [-14.4, 12.8]].map(p => spasAt(...p));
const BASIL = [[-17.6, -8.4], [-17.6, 8.4], [-9.4, 16.8], [8.4, 16.8], [16.6, 8.4], [16.6, -8.4], [8.4, -16.8], [-9.4, -16.8]].map(([e, n]) => [-281 - e * C - n * S, 109 - e * S + n * C]);
const GAL = [[-15.3, 15.4], [-15.3, -15.1], [15.3, -15.1], [15.3, 15.4], [10.8, 15.4], [10.8, -10.8], [-10.8, -10.8], [-10.8, 15.4]], LOST = /^(nik|chudov|convent|kaz)$/;
const RING = [[-60, -359], [56, -254], [88, -171], [117, -103], [174, 55], [99, 60], [-5, 74], [-93, 88], [-177, 105], [-335, 177], [-433, 245], [-503, 153], [-490, 99], [-435, -37], [-376, -223], [-310, -384], [-250, -540], [-170, -471]];   // стена от Сенатской башни по часовой стрелке, снято с карты OpenStreetMap
const BANK = [[260, 112], [40, 138], [-61, 148], [-192, 172], [-335, 228], [-470, 300]];
const YARDP = [[0, 2], [1, 2], [1, 3], [0, 3]].map(([a, b]) => pal(YARD[a], YARD[b]));
// главные места: имя, что с ним стало, снесено ли, вид из списка, где стоит; старые имена в old.js
export const MAIN = [['Памятник Александру II', 'Разрушен большевиками в 1918 и 1928 годах', 1, 'С плаца', 0, 0], ['Царь-колокол', 'Сохранился, стоит у Ивана Великого', 0, 'Царь-колокол', 75.81, 121.55], ['Спас на Бору', 'Разрушен большевиками в 1933 году', 1, 'Спас на Бору', 262, 176.7], ['Царь-пушка', 'Сохранилась, с 1960 года стоит у Ивана Великого', 0, 'Царь-пушка', 47.3, 268.7], ['Архангельский собор', 'Сохранился, двери закрыты', 0, 'Архангельский собор', 145.6, 96.7], ['Константин и Елена', 'Церковь разрушена большевиками в 1928 году', 1, 'Константин и Елена', -53, -41.5], ['Иван Великий', 'Сохранился, на галерею можно подняться', 0, 'Иван Великий', 90.74, 125.32], ['Грановитая палата', 'Сохранилась, на крыльцо можно подняться', 0, 'Грановитая палата', 176, 156], ['Благовещенский собор', 'Сохранился, на оба крыльца можно подняться', 0, 'Благовещенский собор', 201, 110.5], ['Крест Великого Князя', 'Разрушен большевиками в 1918 году', 1, 'Крест великого князя', KRP[0], KRP[1]], ['Чудов монастырь', 'Разрушен большевиками в 1929 году', 1, 'Чудов монастырь', 22.04, 196.14], ['Малый Николаевский дворец', 'Разрушен большевиками в 1929 году', 1, 'Николаевский дворец', -23.4, 138.6]];
const NAMES = [['Большой Кремлёвский', -298, 60, 'дворец'], ['Успенский', -221, -69, 'собор'], ['Чудов', -124, -190, 'монастырь'], ['Вознесенский', -8, -230, 'монастырь'], ['Малый Николаевский', 17, -124, 'дворец'], ['Спасская', 17, -268, 'башня'], ['Василий', 162, -253, 'Блаженный'], ['Сенат', -118, -318], ['Арсенал', -306, -262], ['Казармы', -262, -180]];

function paint(x, s, big) {                                              // x: холст, s: точек на метр; земля, вода, стены, дома
  const line = (P, c, w, end) => { x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); if (end) x.closePath(); if (c) { x.strokeStyle = c; x.lineWidth = w; x.stroke(); } }, fill = (P, c, e) => { line(P, 0, 0, 1); x.fillStyle = c; x.fill(); if (e) { x.strokeStyle = e; x.lineWidth = 1.1; x.stroke(); } };
  x.save(); x.lineJoin = 'round'; x.fillStyle = '#e2d7c3'; x.fillRect(0, 0, (U1 - U0) * s, (V1 - V0) * s); x.setTransform(s, 0, 0, s, -U0 * s, -V0 * s);
  fill([...BANK, ...[...BANK].reverse().map(([u, v]) => [u + 22, v + 100])], '#a3c3cd'); fill(RING, '#f8f2e6'); fill([...RING.slice(1, 10), ...[[330, 130], ...BROW.slice(1, -1)].map(p => toMap(...p))], '#c9d5ae'); line([...RING, RING[0]], '#8a4a36', 6.4); line([...RING, RING[0]], '#d79273', 4);
  for (const [u, v] of RING) { x.fillStyle = '#e2ab8c'; x.strokeStyle = '#8a4a36'; x.lineWidth = 1.2; x.beginPath(); x.arc(u, v, 6.6, 0, 7); x.fill(); x.stroke(); }
  x.setTransform(1, 0, 0, 1, 0, 0); x.transform(-C * s, S * s, -S * s, -C * s, -U0 * s, -V0 * s);
  fill(YARDP, '#f8f2e6'); for (const P of FOOT) if (P.tag !== 'spasskaya' && P.tag !== 'tower' && !P.hid) fill(P, LOST.test(P.tag) || P.lost ? '#a5302f' : '#cdbfa6', 'rgba(84,64,44,.6)'); fill(YARDP, '#efe6d5'); fill(SPAS, '#a5302f', 'rgba(84,64,44,.6)'); fill(ELENA, '#a5302f', 'rgba(84,64,44,.6)'); fill(BASIL, '#cdbfa6', 'rgba(84,64,44,.6)');
  for (const P of FENCE) { x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.strokeStyle = 'rgba(110,90,66,.6)'; x.lineWidth = .9; x.stroke(); }
  // памятник: галерея с трёх сторон, сень посередине, выступ с лестницами
  x.strokeStyle = 'rgba(165,48,47,.9)'; x.lineWidth = 1.1; x.strokeRect(-18.4, -18, 36.8, 28.4); fill(GAL, '#a5302f', 'rgba(84,64,44,.6)'); x.fillStyle = '#a5302f'; x.fillRect(-6.35, -6.35, 12.7, 12.7); x.fillStyle = '#8c1f22'; for (const [a, b] of [[-3.4, -3.4], [3.4, -3.4], [3.4, 3.4], [-3.4, 3.4], [0, 0]]) { x.beginPath(); x.arc(a, b, 1.05, 0, 7); x.fill(); }
  x.beginPath(); x.arc(75.81, 121.55, 5, 0, 7); x.fillStyle = '#cdbfa6'; x.fill(); x.beginPath(); x.arc(75.81, 121.55, 3.3, 0, 7); x.fillStyle = '#a8843c'; x.fill(); x.restore();
  if (!big) return;
  const put = (t, u, v, o = {}) => { x.save(); x.translate((u - U0) * s, (v - V0) * s); x.rotate(o.a || 0); x.font = o.f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; if (o.w) { x.lineWidth = o.w; x.strokeStyle = o.k; x.strokeText(t, 0, 0); } x.fillStyle = o.c || '#fff'; x.fillText(t, 0, 0); x.restore(); };
  const k = big, serif = n => `italic ${n * k}px "Old Standard TT",Georgia,serif`; put(tr('Москва-река'), 20, 184, { f: serif(17), c: '#2f5866', a: -.105 }); put(tr('Тайницкий сад'), -72, 62, { f: serif(14), c: '#4c6638', a: -.2 }); if (s / k > .8) put(tr('Красная площадь'), 150, -322, { f: serif(17), c: '#6b5c49' });
  if (s / k > .8) NAMES.forEach(([a0, u, v, b0], i) => { const [a, b] = OLD ? NAMEO[i] : [a0, b0], o = { f: `600 ${11 * k}px system-ui,-apple-system,"Segoe UI",Roboto,Yat,sans-serif`, c: '#2b2019', w: 3.4 * k, k: 'rgba(255,251,242,.92)' }; if (b) { put(a, u, v - 6.4 * k / s, o); put(b, u, v + 6.4 * k / s, o); } else put(a, u, v, o); });
  x.save(); x.translate(26 * k, 34 * k); x.fillStyle = '#8c1f22'; x.beginPath(); x.moveTo(0, -20 * k); x.lineTo(7 * k, 2 * k); x.lineTo(0, -3 * k); x.lineTo(-7 * k, 2 * k); x.fill(); x.font = `700 ${15 * k}px "Old Standard TT",serif`; x.textAlign = 'center'; x.fillText('С', 0, 17 * k); x.restore();
}

/* куда можно встать рядом с точкой карты */
const HALL = [...FENCE[1], ...EDGE, ...[...FENCE[0]].reverse()];
function spot(x, z) {
  const near = (a, b, y) => { const q = stand(a, b, y); return q && Math.hypot(q.x - a, q.z - b) < 1.2 && Math.abs(q.y - y) < 1.5 ? q : null; };
  const one = (a, b) => {
    if (inYard(a, b, -.7)) return inside(SPAS, a, b) ? null : near(a, b, G0);
    if (Math.abs(a) < 18.4 && b > -18.4 && b < 10.6) { for (const y of [1.67, 0, L.land1, L.land2]) { const q = near(a, b, y); if (q) return q; } return null; }
    if (inside(HALL, a, b)) { if (FOOT.some(P => inside(P, a, b))) return null; const q = near(a, b, G0); return q && !FOOT.some(P => inside(P, q.x, q.z)) ? q : null; }
    return garden(a, b) && Math.hypot(a, b) < 102 && !inside(ELENA, a, b) ? near(a, b, ground(a, b)) : null;
  };
  for (let r = 0; r <= 24; r += r < 4 ? 1 : 2) for (let i = 0, n = r ? Math.ceil(r * 3) : 1; i < n; i++) { const e = i / n * 2 * Math.PI, q = one(x + r * Math.cos(e), z + r * Math.sin(e)); if (q) return q; }
  return null;
}

export function initMap({ touch, jump, view, opened }) {
  const $ = i => document.getElementById(i), dpr = Math.min(2, devicePixelRatio || 1), mini = $('plan'), small = $('planC'), big = $('map'), wrap = $('mapW'), sheet = $('mapC'); let k = touch ? 1.2 : 1.5, box = [160, 150], pos = [0, 0, 0], scale = 1;
  const redraw = () => { const w = (U1 - U0) * k, h = (V1 - V0) * k; small.width = w * dpr; small.height = h * dpr; small.style.width = w + 'px'; small.style.height = h + 'px'; paint(small.getContext('2d'), k * dpr, 0); }; redraw();
  const dots = MAIN.map((m, i) => { const e = document.createElement('i'); e.textContent = i + 1; mini.append(e); return [e, ...toMap(m[4], m[5])]; }), pins = MAIN.map((m, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.textContent = i + 1; b.onclick = () => pickMain(i); wrap.append(b); return b; });
  const names = () => {                                                   // список и подписи, заново при смене правописания
    $('mapL').querySelector('ol').innerHTML = MAIN.map((m, i) => { const [a, b] = OLD ? MAPO[m[3]] : m; pins[i].setAttribute('aria-label', a); return `<li><button type="button"><i>${i + 1}</i><b>${nb(a)}</b><span${m[2] ? ' class="lost"' : ''}>${nb(b)}</span></button></li>`; }).join(''); [...$('mapL').querySelectorAll('li button')].forEach((b, i) => { b.onclick = () => pickMain(i); });
    note(); if (!big.hidden) fit();
  }, note = bad => { const n = $('mapN'); n.textContent = tr(bad ? 'Сюда не дойти: выберите место на плацу, во дворе или в саду.' : 'Нажмите на памятник или на любое место плаца, двора и сада, чтобы сразу оказаться там.'); n.classList.toggle('no', !!bad); };
  const arrow = '<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="M0 0L-8 -17A19 19 0 0 1 8 -17Z" fill="#8c1f22" opacity=".6"/><circle r="5" fill="#fff"/><circle r="3.6" fill="#c2473a"/></svg>'; $('planMe').innerHTML = $('mapMe').innerHTML = arrow;
  const close = () => { if (big.hidden) return false; big.hidden = true; return true; }, pickMain = i => { close(); view(MAIN[i][3]); };
  const fit = () => {                                                     // размер большой карты под экран: сначала список, карте всё остальное
    const W = innerWidth, H = innerHeight, side = W > H * 1.15, L = $('mapL'); wrap.style.width = wrap.style.height = side ? '0' : 'min(100%, 300px)'; if (!side) wrap.style.height = '0'; const w = side ? Math.min(W - L.offsetWidth - 60, 900) : Math.min(W - 48, 900), h = side ? H - 42 : Math.max(150, H * .31, H - 60 - L.scrollHeight); scale = Math.min(w / (U1 - U0), h / (V1 - V0)); wrap.classList.toggle('tiny', scale < .5); const cw = Math.round((U1 - U0) * scale), ch = Math.round((V1 - V0) * scale); wrap.style.width = cw + 'px'; wrap.style.height = ch + 'px'; sheet.width = cw * dpr; sheet.height = ch * dpr; paint(sheet.getContext('2d'), scale * dpr, dpr * Math.max(.72, Math.min(1, scale)));
    const Q = MAIN.map(m => { const [u, v] = toMap(m[4], m[5]); return [(u - U0) * scale, (v - V0) * scale]; }), D = (pins[0].offsetWidth || 40) * .80;      // соседние номера раздвигаются, чтобы не закрывать друг друга
    for (let n = 0; n < 40; n++) for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) { const a = Q[i], b = Q[j], x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || .01; if (d < D) { const g = (D - d) / 2 / d; a[0] -= x * g; a[1] -= y * g; b[0] += x * g; b[1] += y * g; } }
    pins.forEach((b, i) => { b.style.left = Q[i][0] + 'px'; b.style.top = Q[i][1] + 'px'; }); me();
  };
  const me = () => { const [u, v, a] = pos, e = $('mapMe'), out = u < U0 || u > U1 || v < V0 || v > V1; e.style.display = out ? 'none' : ''; e.style.transform = `translate(${(u - U0) * scale}px,${(v - V0) * scale}px) rotate(${a}deg)`; };
  const open = () => { opened(); note(); big.hidden = false; fit(); $('mapX').focus({ preventScroll: true }); };
  mini.onclick = $('mapB').onclick = open; $('mapX').onclick = close; big.addEventListener('pointerdown', e => { if (e.target === big) close(); });
  sheet.addEventListener('click', e => { const b = sheet.getBoundingClientRect(), [x, z] = toWorld((e.clientX - b.left) / scale + U0, (e.clientY - b.top) / scale + V0), q = spot(x, z); if (!q) { note(true); return; } close(); jump(q); });
  addEventListener('resize', () => { box = [mini.clientWidth || 160, mini.clientHeight || 150]; if (!big.hidden) fit(); }); box = [mini.clientWidth || 160, mini.clientHeight || 150];
  names(); return { close, open, redraw, names, toggle: () => { if (!close()) open(); }, isOpen: () => !big.hidden, spot,
    update(x, z, yaw) {
      const [u, v] = toMap(x, z), sn = Math.sin(yaw), cs = Math.cos(yaw), a = Math.atan2(C * sn + S * cs, S * sn - C * cs) * 57.29578; if (Math.abs(u - pos[0]) < .02 && Math.abs(v - pos[1]) < .02 && Math.abs(a - pos[2]) < .3) return; pos = [u, v, a]; const [w, h] = box;
      small.style.transform = `translate(${(w / 2 - (u - U0) * k).toFixed(1)}px,${(h / 2 - (v - V0) * k).toFixed(1)}px)`; $('planMe').style.transform = `rotate(${a.toFixed(1)}deg)`;
      const at = dots.map(([e, p, q]) => { const dx = (p - u) * k, dy = (q - v) * k, f = Math.max(Math.abs(dx) / (w / 2 - 12), Math.abs(dy) / (h / 2 - 12), 1); return [w / 2 + dx / f, h / 2 + dy / f, f > 1, Math.hypot(dx, dy)]; });
      for (let n = 0; n < 14; n++) for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) { const a = at[i], b = at[j], d = Math.hypot(a[0] - b[0], a[1] - b[1]); const p = a[2] ? 1 : 0, r = b[2] ? 1 : 0; if (d < 21.5 && p + r && (p || a[3] >= 42) && (r || b[3] >= 42)) { const o = p ? a : b, e = Math.abs(o[0] - w / 2) / w > Math.abs(o[1] - h / 2) / h ? 1 : 0, g = (22 - d) / (p + r) * (a[e] < b[e] || (a[e] === b[e] && i < j) ? -1 : 1), M = (e ? h : w) - 12; if (p) a[e] = Math.max(12, Math.min(M, a[e] + g)); if (r) b[e] = Math.max(12, Math.min(M, b[e] - g)); } }
      dots.forEach(([e], i) => { const [X, Y, far, d] = at[i]; e.className = far ? 'far' : ''; e.style.opacity = !far && d < 42 ? 0 : 1; e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; });
      if (!big.hidden) me();
    } };
}
