// Часовой у Царь-пушки: рядовой лейб-гренадерского Екатеринославского императора Александра III полка в летней форме, без оружия. Лепка в guard/guard.py
import * as T from './three.module.min.js';
import { canvas, texture, rnd } from './textures.js';
import { GUARD } from './guard-data.js';
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;

function strap() {                                                       // погон: жёлтый, алая выпушка, алый вензель Александра III под короной
  return texture(canvas(128, 340, (x, w, h) => {
    x.fillStyle = '#d7a42f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = i % 2 ? 'rgba(120,80,10,.10)' : 'rgba(255,230,140,.12)'; x.fillRect(rnd() * w, rnd() * h, 3, 1.4); } x.strokeStyle = 'rgba(110,72,8,.55)'; x.lineWidth = 2; x.strokeRect(14, 14, w - 28, h - 28); x.strokeStyle = '#a8261c'; x.lineWidth = 16; x.strokeRect(0, 0, w, h);
    x.fillStyle = x.strokeStyle = '#a51f17'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(w / 2, h * .66); x.scale(.92, 1.2); x.font = '700 92px "Old Standard TT",Georgia,serif'; x.fillText('А', 0, 0); x.restore(); x.font = '700 40px "Old Standard TT",Georgia,serif'; x.fillText('III', w / 2, h * .70);
    const cy = h * .455; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2 - 25, cy + 14); x.lineTo(w / 2 + 25, cy + 14); x.stroke(); for (const g of [-1, 1]) { x.beginPath(); x.moveTo(w / 2 + g * 22, cy + 11); x.bezierCurveTo(w / 2 + g * 34, cy - 16, w / 2 + g * 14, cy - 24, w / 2 + g * 3, cy - 9); x.stroke(); } x.beginPath(); x.moveTo(w / 2, cy + 11); x.lineTo(w / 2, cy - 22); x.stroke(); x.beginPath(); x.arc(w / 2, cy - 25, 5, 0, 7); x.fill();
  }, 1), true, false);
}
function band() {                                                        // околыш: красное сукно, спереди жёлтой краской номер роты
  return texture(canvas(1024, 72, (x, w, h) => { x.fillStyle = '#9e2019'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { x.fillStyle = i % 2 ? 'rgba(50,6,4,.13)' : 'rgba(255,120,90,.09)'; x.fillRect(rnd() * w, rnd() * h, 2.4, 1.6); } x.fillStyle = 'rgba(40,5,3,.45)'; x.fillRect(0, 0, w, 3); x.fillRect(0, h - 3, w, 3); x.fillStyle = '#e0b344'; x.font = '700 47px "Old Standard TT",Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const X of [0, w]) x.fillText('3. Р.', X, h * .53); }, 1));
}
export function guard({ aniso = 4 } = {}) {
  const g = new T.Group(), st = strap(), bd = band(); for (const t of [st, bd]) t.anisotropy = aniso;
  const two = { side: T.DoubleSide }, M = { skin: { roughness: .58 }, cloth: { roughness: .95 }, leather: { roughness: .42 }, brass: { roughness: .32, metalness: .85 }, band: { roughness: .95, map: bd }, strap: { roughness: .9, map: st } };
  for (const [k, d] of Object.entries(GUARD)) {
    const b = new T.BufferGeometry(), q = new Int16Array(bytes(d.p)), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = q[i] / 8000;
    b.setAttribute('position', new T.BufferAttribute(p, 3)); b.setAttribute('normal', new T.BufferAttribute(new Int8Array(bytes(d.n)), 3, true)); const c = new Uint8Array(bytes(d.c)), f = new Float32Array(c.length), v = new T.Color(); for (let i = 0; i < c.length; i += 3) v.setRGB(c[i] / 255, c[i + 1] / 255, c[i + 2] / 255, T.SRGBColorSpace).toArray(f, i); b.setAttribute('color', new T.BufferAttribute(f, 3));
    if (d.u) b.setAttribute('uv', new T.BufferAttribute(new Uint16Array(bytes(d.u)), 2, true)); b.setIndex(new T.BufferAttribute(new Uint16Array(bytes(d.i)), 1));
    const m = new T.Mesh(b, new T.MeshStandardMaterial({ vertexColors: true, ...two, ...M[k] })); m.name = 'guard-' + k; m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
}
