// Правописание: современное (главное) или дореформенное. Выбор помнит браузер, переключатель стоит на заставке, в меню и в сведениях.
// Тексты: современные в facts.js, map.js, app.js и index.html (.n), дореформенные в old.js и index.html (.o).
import { UI } from './old.js';

const page = document.documentElement, subs = [];
export let OLD = page.dataset.or === 'old';        // живая связь: другие модули видят смену сразу

/* неразрывные пробелы: число с месяцем, мерой и градусом, тысячи, инициалы, № и св., номер правителя */
const MONTH = '(?:января|февраля|марта|апр[еѣ]ля|мая|[иі]юня|[иі]юля|августа|сентября|октября|ноября|декабря)', NB = '\u00a0';
const RULES = [
  [new RegExp(`(\\d) (?=${MONTH})`, 'g'), '$1' + NB],
  [/(\d) (?=(?:саж|арш|верш|пуд|тонн|квадр)|(?:м²?|см|арш|саж)(?![а-яѣіё])|\d{3}(?!\d))/g, '$1' + NB],
  [/([А-ЯІѲ]\.) (?=[А-ЯІѲ][.а-яѣі])/g, '$1' + NB],
  [/(№|(?:^|[\s„«(])св{1,2}\.) (?=[\dА-ЯІѲ])/g, '$1' + NB],
  [/([\dIVX]) (?=год|в[ѣе]к|столѣт)/g, '$1' + NB],
  [/(\d-)(?=[а-яѣі]{1,2}(?![а-яѣіъь]))/g, '$1\u2060'],                        // «1928-м» не рвётся по дефису
  [/([а-яѣіёъь]) (?=[IVX]{1,5}(?:[\s.,;:)»“]|$))/g, '$1' + NB],
  [/(^|[\s\u00a0„«(])([а-яёѣіА-Я][а-яёѣіъ]?) (?=\S)/g, '$1$2' + NB]         // предлог не остаётся один в конце строки
];
export const nb = s => RULES.reduce((t, [a, b]) => t.replace(a, b), s);
const DATE = new RegExp(`(\\d${NB}${MONTH}) (?=\\d{4})`, 'g');
export const nbd = s => nb(s).replace(DATE, '$1' + NB);       // в заголовке дата целиком уходит на новую строку

export const tr = s => nb(OLD ? UI[s] ?? s : s);
export const onOrf = f => { subs.push(f); };

function paint() {
  document.title = tr('Кремль до революции'); page.lang = OLD ? 'ru-petr1708' : 'ru';
  document.querySelectorAll('[data-a]').forEach(e => e.setAttribute('aria-label', tr(e.dataset.a)));
  document.querySelectorAll('.orf button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.or === 'old') === OLD));
}
export function orf(v) {
  if (v === OLD) return; OLD = v; page.dataset.or = v ? 'old' : 'new'; try { localStorage.setItem('a2-orf', JSON.stringify(page.dataset.or)); } catch (_) {}
  paint(); for (const f of subs) f();
}
document.querySelectorAll('.orf button').forEach(b => { b.onclick = () => orf(b.dataset.or === 'old'); });
{ const w = document.createTreeWalker(document.getElementById('info'), NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const t = nb(n.data); if (t !== n.data) n.data = t; } }
paint();
