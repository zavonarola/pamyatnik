// Дома, целиком закрытые другими домами, не рисуются. Что откуда видно, посчитано заранее лучами из каждого места, куда можно дойти (vid-data.js, клетки 4 м, с запасом на соседние клетки).
// В общем виде, в полёте, на крышах и при приближении колёсиком рисуется всё. Тени это не трогает: дом за спиной по-прежнему отбрасывает тень.
import { inflate } from './raz.js';
import { VID } from './vid-data.js';
export async function sight({ scene, groups, trees }) {
  const B = await inflate(VID.d), u8 = new Uint8Array(B), n = new DataView(B).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + n))), { w, h, c } = VID, A = w * h, N = list.length + VID.trees; let o = 4 + n;
  const lo = u8.subarray(o, o += A), hi = u8.subarray(o, o += A), row = Math.ceil(A / 8), bits = u8.slice(o, o + row * N);
  for (let u = 0; u < N; u++) for (let z = 0, i = 0, v = 0, first = 0; z < h; z++) for (let x = 0; x < w; x++, i++) { const k = u * row + (i >> 3), b = 1 << (i & 7); v = (x ? v : first) ^ (bits[k] & b ? 1 : 0); if (!x) first = v; if (v) bits[k] |= b; else bits[k] &= ~b; }      // в файле записана разница с соседней клеткой
  /* предметы ищутся по имени и числу треугольников. Поменялся дом, который закрывает другие, а расчёт старый: ничего не прячем */
  const by = new Map(), put = (r, m) => { const k = r + '|' + (m.name || ''), l = by.get(k); l ? l.push(m) : by.set(k, [m]); }, take = (r, g) => g?.traverse(m => { if (m.isMesh) put(r, m); });
  for (const m of scene.children) if (m.isMesh) put('', m); else if (m.name && m.name !== 'деревья') take(m.name, m); for (const r in groups) take(r, groups[r]);
  const own = [], lost = []; list.forEach(([r, name, k, tri, wall], u) => {
    if (r === 'bell') { own[u] = []; groups.bell?.traverse(m => { if (m.isMesh) own[u].push(m); }); return; }
    const m = by.get(r + '|' + name)?.[k], t = m ? (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1) : -1; if (Math.abs(t - tri) < 1) own[u] = [m]; else { own[u] = []; if (wall) lost.push(`${r} ${name} ${k}: ${t} вместо ${tri}`); }
  });
  if (lost.length || trees.list.length !== VID.trees) throw new Error('расчёт видимости устарел: ' + (lost.slice(0, 5).join('; ') || 'другие деревья'));
  let cur = -1; const s = {
    on: true, own, list, cell: () => cur,
    at(p, all) {      // p: где глаза. true, если набор поменялся
      let k = -1; if (s.on && !all) { const i = Math.floor((p.x - VID.x) / c), j = Math.floor((p.z - VID.z) / c), q = j * w + i; if (i >= 0 && j >= 0 && i < w && j < h && hi[q] && p.y > lo[q] / 4 - 18.75 && p.y < hi[q] / 4 - 16.9) k = q; }
      if (k === cur) return false; cur = k; const see = u => k < 0 || (bits[u * row + (k >> 3)] >> (k & 7) & 1) === 1;
      for (let u = 0; u < list.length; u++) { const v = see(u); for (const m of own[u]) { m.userData.lay ??= m.layers.mask; m.layers.mask = v ? m.userData.lay : 0; } }
      for (let i = 0; i < VID.trees; i++) trees.list[i].hid = !see(list.length + i); trees.redo(); return true;
    }
  }; return s;
}
