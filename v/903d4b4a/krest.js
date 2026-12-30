// Крест-памятник великому князю Сергею Александровичу, В. М. Васнецов, 1908. Модель владельца страницы, сжата krest/pack.py; здесь материалы, место, преграды и огонь лампады.
// Место и поворот по снимкам PastVu 98065 и 9240 (обе камеры решены по контурам Арсенала, казарм и Ивана Великого) и по современной карте: лицом почти к Никольским воротам
import * as T from './three.module.min.js';
import { L } from './geometry.js';
import { inflate, part, skin } from './raz.js';
import { KRP, KRA } from './senat.js';

const rest = () => globalThis.rush ? globalThis.rush() : new Promise(r => setTimeout(r, 10));
const tex = (f, aniso, rep) => new Promise((ok, no) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; im.onload = () => { const t = new T.Texture(im); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = aniso; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); t.needsUpdate = true; ok(t); }; im.onerror = () => no(new Error('картинка ' + f)); im.src = new URL(f, import.meta.url).href; });
const FLAT = /^(let|bord|sky|chain|porc|glass)$/;                        // тонкие пластины поверх бронзы: своей тени им не нужно

export async function krest({ lite = false, aniso = 8 } = {}) {
  const { META, DATA } = await import(lite ? './krest-m.js' : './krest-d.js'); await rest(); const B = await inflate(DATA), root = new T.Group(), maps = []; root.name = 'krest'; root.position.set(KRP[0], L.plaza, KRP[1]); root.rotation.y = KRA; let glass = null;
  const icon = await new Promise(ok => new T.TextureLoader().load(new URL('./elena-i.jpg', import.meta.url).href, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; t.repeat.set(228 / 1461, 256 / 496); t.offset.set(1160 / 1461, 72 / 496); ok(t); }, undefined, () => ok(null)));      // Казанская Богоматерь Ушакова для ворот башни
  const pics = await Promise.all(META.parts.map(q => q.rep ? tex(`krest-${q.n}.jpg`, aniso, q.rep) : null));
  for (let i = 0; i < META.parts.length; i++) {
    const q = META.parts[i], map = pics[i], m = new T.Mesh(part(B, q), q.n === 'glass' ? skin('krg', { emissive: '#ff9a3c', emissiveIntensity: .5 }) : skin(map ? 'krT' : 'out', { envMapIntensity: 1.7, ...(map ? { map } : {}) })); if (map) maps.push(map); if (q.n === 'glass') glass = m.material;
    m.position.set(...META.c); m.scale.setScalar(META.h); m.name = 'kr-' + q.n; m.castShadow = !FLAT.test(q.n); m.receiveShadow = true; root.add(m); await rest();
  }
  root.updateMatrixWorld(true); return { root, maps, glass, icon, rest };
}
