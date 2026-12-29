// Звуки прогулки: площадь, сад у реки и ночь по месту и часу, колокола Ивана Великого, часы Спасской башни, далёкая пролётка, изредка голубь.
// Файлы грузятся по одному, когда звук включён и до него дошла очередь.
const IVB = [86, 32, 140], SPB = [-195, 42, 172], ROAD = [[-30, 226], [66, 232]];      // звон, часы, где едет пролётка
const FILES = { day: 'zv-day.mp3', sad: 'zv-sad.mp3', noch: 'zv-noch.mp3', ivan: 'zv-ivan.mp3', zvon: 'zv-zvon.mp3', chas: 'zv-chas.mp3', kon: 'zv-kon.mp3', gol: 'zv-gol.mp3' };
const sm = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/* s() отдаёт { cam, hour, deg, run }: где посетитель, который час, высота солнца, идёт ли время. Шагов и бега нет: так попросил владелец сайта */
export function sounds({ touch, on, s }) {
  let C = null, out = null, wet = null, bad = false; const buf = {}, bed = {}, P = {}; let want = on, t0 = 0, nextBell = 0, turn = 0, nextKon = 0, nextGol = 0, was = 0, clock = 0;
  const load = f => fetch(new URL('./' + f, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  const get = k => P[k] ||= Promise.resolve(globalThis.LOAD?.buf?.[FILES[k]]).then(b => { if (b) delete globalThis.LOAD.buf[FILES[k]]; return b || load(FILES[k]); }).then(b => new Promise((y, n) => C.decodeAudioData(b, y, n))).then(b => { buf[k] = b; return b; }).catch(e => { console.warn('звук', k, e); return null; });
  const now = () => C.currentTime, gain = v => { const g = C.createGain(); g.gain.value = v; return g; };
  function start() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A || bad) return; try { C = new A({ latencyHint: 'interactive' }); } catch (_) { bad = true; return; }
    out = gain(0); const k = C.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; out.connect(k); k.connect(C.destination); t0 = now(); nextBell = t0 + 55; nextKon = t0 + 95; nextGol = t0 + 40 + Math.random() * 50; clock = t0 + 14; was = s().hour; get(kind()[0]); setInterval(tick, 200); tick();
  }
  /* включить можно только после нажатия посетителя: так требуют браузеры */
  function wake() { if (!want || bad) return; if (!C) start(); if (!C) return; C.resume?.(); out.gain.cancelScheduledValues(now()); out.gain.setTargetAtTime(.9, now(), .5); }
  const sleep = () => { if (C) { out.gain.cancelScheduledValues(now()); out.gain.setTargetAtTime(0, now(), .08); setTimeout(() => { if (!want || document.hidden) C.suspend?.(); }, 450); } };
  const first = () => { if (want && (!C || C.state !== 'running')) wake(); }; for (const e of ['pointerup', 'keydown', 'touchend', 'click']) addEventListener(e, first, { passive: true }); document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else if (C) wake(); });

  /* фон: доля площади, сада и ночи; высоко над землёй всё тише */
  function kind() { const { cam, deg } = s(), day = sm(deg, -5, 5), low = 1 - sm(cam.position.y, -11, -3.5), h = 1 - .7 * sm(cam.position.y, 12, 60), w = { day: day * (1 - low), sad: day * low, noch: 1 - day }; return [Object.keys(w).sort((a, b) => w[b] - w[a])[0], w, h]; }
  function loop(k) { const b = buf[k], a = C.createBufferSource(), g = gain(0); a.buffer = b; a.loop = true; a.loopStart = .5; a.loopEnd = 42.5; a.connect(g); g.connect(out); a.start(0, .5 + Math.random() * 38); bed[k] = g; }
  const VOL = { day: .34, sad: .36, noch: .30 };
  function beds() { const [, w, h] = kind(); for (const k in w) { if (w[k] > .03 && !buf[k]) { get(k); continue; } if (!buf[k]) continue; if (!bed[k]) { if (w[k] < .03) continue; loop(k); } bed[k].gain.setTargetAtTime(Math.sqrt(w[k]) * VOL[k] * h, now(), 1.1); } }

  /* звук из точки: ближе громче, поворот головы слышно */
  function at(k, [x, y, z], v, ref, when = 0, rate = 1, from = 0, len) { const b = buf[k]; if (!b) return null; const a = C.createBufferSource(), g = gain(v), p = C.createPanner(); a.buffer = b; a.playbackRate.value = rate; p.panningModel = touch ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1; set(p, 'position', [x, y, z]); a.connect(g); g.connect(p); p.connect(out); len ? a.start(now() + when, from, len) : a.start(now() + when); a.onended = () => p.disconnect(); return p; }
  function set(o, n, v) { if (o[n + 'X']) ['X', 'Y', 'Z'].forEach((c, i) => { o[n + c].setTargetAtTime(v[i], now(), .05); }); else o[n === 'position' ? 'setPosition' : 'setOrientation']?.(...v); }
  function ears() { const l = C.listener, { cam } = s(), e = cam.matrixWorld.elements, p = cam.position, f = [-e[8], -e[9], -e[10]], u = [e[4], e[5], e[6]]; set(l, 'position', [p.x, p.y, p.z]); if (l.forwardX) { set(l, 'forward', f); set(l, 'up', u); } else l.setOrientation?.(...f, ...u); }

  /* часы бьют, когда на прогулке ровно час: пока время стоит, полным числом ударов, на ходу времени по одному */
  const strike = n => get('chas').then(() => { for (let i = 0; i < n; i++) at('chas', SPB, .95, 95, .1 + i * 2.95); });
  function ring() { const { deg } = s(); if (deg < -7) return; if (turn++ % 2 === 0) get('ivan').then(() => { for (let i = 0; i < 7; i++) at('ivan', IVB, .95, 42, .1 + i * 5.6); }); else get('zvon').then(() => at('zvon', IVB, .85, 42, .1)); }      // благовест: мерные удары большого колокола; через раз праздничный звон
  function tick() {
    if (!C || C.state !== 'running' || !want) return; ears(); beds(); const t = now(), { hour, run, deg } = s();
    if (hour !== was) { if (run) { if (Math.floor(hour) !== Math.floor(was) && Math.abs(hour - was) < 1) strike(1); } else clock = t + 2.5; was = hour; }
    if (clock && t > clock && !run) { clock = 0; const f = Math.abs(hour - Math.round(hour)); if (f < .02) { strike((Math.round(hour) + 11) % 12 + 1); nextBell = Math.max(nextBell, t + 45); } }
    if (t > nextBell) { nextBell = t + 190 + Math.random() * 110; ring(); }
    if (t > nextGol) { nextGol = t + 100 + Math.random() * 110; const { cam } = s(); if (deg > 2 && cam.position.y > -6) get('gol').then(() => { const a = Math.random() * 6.28, d = 14 + Math.random() * 12, p = cam.position; at('gol', [p.x + Math.cos(a) * d, p.y + 3 + Math.random() * 4, p.z + Math.sin(a) * d], .2, 12, 0, .97 + Math.random() * .06, (Math.random() * 3 | 0) * 6 + .02, 5.9); }); }      // голубь: два-три раза поворкует и минуты две-три молчит, каждый раз с другой стороны
    if (t > nextKon) { nextKon = t + 150 + Math.random() * 120; if (deg > -4) get('kon').then(() => { const p = at('kon', [ROAD[0][0], 1, ROAD[0][1]], .8, 26); if (p?.positionX) { p.positionX.linearRampToValueAtTime(ROAD[1][0], now() + 24); p.positionZ.linearRampToValueAtTime(ROAD[1][1], now() + 24); } }); }
  }
  return { get on() { return want; }, set(v) { want = v; v ? wake() : sleep(); }, get state() { return { ctx: C?.state, buf: Object.keys(buf), bed: Object.fromEntries(Object.entries(bed).map(([k, g]) => [k, +g.gain.value.toFixed(3)])) }; }, strike, ring };
}
