/** Открытки уровней прохождения: исполинский босс посередине и трое крошечных нас внизу. */
import type { LevelKey } from '../../shared/maps/types';
import type { SpeakerKey } from '../../shared/story/speakers';
import { PALETTE as P } from '../gfx/kit';
import { around, INK, scatter, tube } from './draw';
import { speakerHead } from './speakers';

/** Голова босса: x — середина, y — верх. */
const boss = (key: SpeakerKey, x: number, y: number, k: number) => `<g transform="translate(${x - 32 * k} ${y}) scale(${k})" stroke-width="2.400">${speakerHead(key)}</g>`;
/** Человечек: масштаб для великанов. x — середина, y — пол. */
const man = (x: number, y: number, body: string, skin = '#f0c8a4') => `<g stroke-width="2"><path fill="${body}" d="M${x - 4.500} ${y}v-8c0-5 9-5 9 0v8z"/><circle fill="${skin}" cx="${x}" cy="${y - 14}" r="4"/></g>`;
const squad = (x: number, y: number, dx = 13, dy = 0) => man(x - dx, y - dy, P.pink) + man(x, y, '#59607a') + man(x + dx, y + dy, P.blue, '#8ea2ff');
const words = (x: number, y: number, size: number, fill: string, text: string, more = '') => `<text class="t" x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${text}</text>`;
const flat = (body: string) => `<g stroke="none">${body}</g>`;
/** Облако из трёх горбов. */
const puff = (x: number, y: number, k: number, fill: string, more = '') => `<path fill="${fill}" ${more} transform="translate(${x} ${y}) scale(${k})" d="M-26 0c-9 0-9-13 1-13 1-12 19-14 22-4 9-7 22 0 19 9 11-1 12 8 3 8z"/>`;

/** Сектор колеса рулетки. */
const wedge = (r: number, n: number, i: number, fill: string) => {
  const a = (i * 2 * Math.PI) / n, b = ((i + 1) * 2 * Math.PI) / n, p = (t: number) => `${(Math.sin(t) * r).toFixed(1)} ${(-Math.cos(t) * r).toFixed(1)}`;
  return `<path fill="${fill}" d="M0 0L${p(a)}A${r} ${r} 0 0 1 ${p(b)}z"/>`;
};
/** Клавиша в перспективе. */
const key = (x: number, y: number, w: number, d: number, label: string, size: number, top: string, side: string) => `<path fill="${side}" d="M${x} ${y + d}h${w}v13q0 5-5 5H${x + 5}q-5 0-5-5z"/><path fill="${top}" d="M${x + 5} ${y}h${w - 10}q4 0 5 4l2 ${d - 4}q0 5-5 5H${x + 3}q-5 0-5-5l2-${d - 4}q1-4 5-4z"/>${words(x + w / 2, y + d - 5, size, INK, label)}`;

/**
 * Поле 240×150. На узкой карточке видна только середина шириной около 45, поэтому там всегда лицо;
 * нижнюю половину на широкой закрывает подпись.
 */
export const LEVEL_ART: Record<LevelKey, string> = {
  // Приёмная эйчаров: стерильная пастель, печать «ОТКАЗ», турникеты.
  hr: `${flat(`<path fill="#ffd3e6" d="M0 0h240v150H0z"/><circle fill="#ffeaf4" cx="120" cy="50" r="86"/><circle fill="#fff" cx="120" cy="50" r="62"/><path fill="#bff3e2" d="M0 104h240v46H0z"/><path fill="#fff" opacity=".7" d="M20 104h28l-18 46h-38zM92 104h28v46H84zM150 104h28l18 46h-34zM206 104h28l40 46h-38z"/>`)}
    <path fill="#fff" d="M-4-4h26v110H-4zM218-4h26v110h-26z"/><path fill="none" stroke="#f3a9cb" d="M4 0v104M13 0v104M227 0v104M236 0v104"/><path fill="#a9f0da" d="M-6 100h30v9H-6zM216 100h30v9h-30z"/>
    <path fill="#f3c9b8" d="M110 86h20v26h-20z"/><path fill="${P.violet}" d="M58 154c2-36 22-52 46-56l16 18 16-18c24 4 44 20 46 56z"/><path fill="#fff" d="m108 98 12 16 12-16 2 56h-28z"/><path fill="#d9164f" d="m120 113 6 6-4 32h-4l-4-32z"/>
    ${tube('M172 122c22 2 28-22 26-42', P.violet, 15)}<path fill="#ffe3d3" d="M187 70c0-10 22-10 22 0 0 12-22 12-22 0z"/><path fill="${P.woodDark}" d="M193 30c0-10 11-10 11 0l3 22h-17z"/><path fill="${P.wood}" d="M176 50h45v10h-45z"/><path fill="${P.red}" d="M173 60h51v8h-51z"/>
    <g transform="rotate(-14 48 50)"><rect fill="#fff" x="14" y="32" width="68" height="31" rx="5" stroke="${P.red}" stroke-width="4.500"/>${words(48, 55, 20, P.red, 'ОТКАЗ')}</g>
    ${boss('hr', 120, 10, 1.55)}
    <g fill="#fff"><path d="M6 116h16v38H6zM52 116h16v38H52zM172 116h16v38h-16zM218 116h16v38h-16z"/></g>${tube('M22 128h18M200 128h18', P.steel, 3)}${tube('M68 128h16M156 128h16', P.steel, 3)}<path stroke="${P.red}" stroke-width="5" d="M14 123h.1M60 123h.1"/><path stroke="${P.lime}" stroke-width="5" d="M180 123h.1M226 123h.1"/>${squad(120, 146, 14)}`,
  // Серверная шахта: кабель вместо пола, червь вместо админа.
  cables: `${flat(`<path fill="#100d26" d="M0 0h240v150H0z"/><circle fill="#1f1750" cx="120" cy="52" r="92"/><circle fill="#33248a" cx="120" cy="52" r="62"/>`)}
    <path fill="#1c2340" d="M-6-6h40l12 34v84L34 156H-6zM246-6h-40l-12 34v84l12 44h40z"/><path fill="none" stroke="#0a0818" stroke-width="3" d="M-4 22h44M-4 46h50M-4 70h50M-4 94h50M-4 118h44M244 22h-44M244 46h-50M244 70h-50M244 94h-50M244 118h-44"/>
    <g fill="none" stroke-width="4">${scatter(16, 1, (x, y, i) => `<path stroke="${[P.lime, P.cyan, P.pink][i % 3]}" d="M${(2 + x * 34).toFixed(0)} ${(10 + Math.floor(y * 5) * 24).toFixed(0)}h.1"/>`)}${scatter(16, 4, (x, y, i) => `<path stroke="${[P.lime, P.yellow, P.cyan][i % 3]}" d="M${(204 + x * 34).toFixed(0)} ${(10 + Math.floor(y * 5) * 24).toFixed(0)}h.1"/>`)}</g>
    ${tube('M-8 34C40 60 40-10 92-8', P.cyan, 5)}${tube('M248 44c-50 20-40-40-86-54', P.pink, 5)}${tube('M250 84c-40-12-60 20-96 60', P.violet, 6)}
    ${[[196, 150, 24], [186, 132, 27], [172, 116, 30], [156, 102, 33], [141, 88, 36]].map(([x, y, r], i) => `<circle fill="${i % 2 ? '#d9cda0' : '#b8aa77'}" cx="${x}" cy="${y}" r="${r}"/>`).join('')}
    ${boss('legacy', 118, 8, 1.42)}<g transform="translate(6 -13) rotate(8 178 118)"><path fill="${P.yellow}" stroke-width="2" d="M154 105h50v27h-50z"/>${words(179, 117, 8.500, INK, 'Не трогай')}${words(179, 128, 8.500, INK, 'работает')}</g>
    ${tube('M-8 128c50 26 90 18 128 14s80-18 128-4', P.lime, 7)}${squad(92, 140, 15, -1)}`,
  // Лес, который видели только нейросети: грибы, лишние пальцы, потёкший кот.
  slop: `${flat(`<path fill="#ff5fb0" d="M0 0h240v150H0z"/><path fill="#ff8a5c" d="M0 34c40-14 60 12 110 4s80-22 130-4v116H0z"/><path fill="#ffd23f" d="M0 62c40-14 70 14 120 4s90-14 120-2v86H0z"/><path fill="#17a88a" d="M0 108c30-12 70-10 120-6s90-6 120 0v48H0z"/>`)}
    <circle fill="${P.yellow}" cx="52" cy="28" r="17"/><g><circle class="k" cx="46" cy="24" r="2"/><circle class="k" cx="53" cy="23" r="2"/><circle class="k" cx="60" cy="25" r="2"/><path fill="none" stroke-width="2.400" d="M43 31c4 5 14 5 18 0M47 37c3 2 7 2 10 0"/></g>
    <path fill="#6b3a86" d="M-6-4h18c-6 40 8 70 2 116H-6zM248-4h-22c8 44-6 72 2 116h20z"/><path fill="#fff" stroke-width="2" d="M-1 44c4-6 10-6 13 0-3 6-9 6-13 0zM228 64c4-6 10-6 13 0-3 6-9 6-13 0z"/><circle class="k" cx="6" cy="44" r="2.200"/><circle class="k" cx="234" cy="64" r="2.200"/>
    ${tube('M244 34c-22 4-38-2-52 4', '#6b3a86', 7)}<path fill="${P.orange}" d="M184 34c0-7 4-11 8-9l1-6 6 5h7l6-5 1 6c5 1 6 4 6 9v28c0 8-7 8-7 0V50l-5 1v28c0 9-8 9-8 0V52l-6-1v14c0 8-8 8-8 0z"/><circle class="k" cx="196" cy="32" r="1.800"/><circle class="k" cx="206" cy="32" r="1.800"/><path fill="none" stroke-width="2" d="M197 38c2 3 6 3 8 0"/>
    <path fill="#ffe9cf" d="M24 104c4 12 0 26-2 34h22c-4-10-6-22-2-34z"/><path fill="${P.red}" d="M0 106c0-34 66-34 66 0-14 8-52 8-66 0z"/><path fill="#fff" stroke="none" d="M12 98c0-5 10-6 10 0s-10 5-10 0zM30 88c0-5 10-5 10 0s-10 6-10 0zM46 98c0-5 9-5 9 0s-9 5-9 0z"/>
    <path fill="#ffe9cf" d="M200 116c3 10 0 18-1 24h16c-3-8-4-16-1-24z"/><path fill="${P.cyan}" d="M182 118c0-26 50-26 50 0-12 6-38 6-50 0z"/><path fill="#fff" stroke="none" d="M192 111c0-4 8-4 8 0s-8 4-8 0zM210 106c0-4 8-4 8 0s-8 5-8 0z"/>
    <path fill="#ffb27d" d="M92 154c6-18 4-34 2-50h52c-2 16-4 32 2 50z"/>${boss('hand', 120, 4, 1.62)}<path fill="#17a88a" d="M64 154c4-10 14-8 18-14 6 4 12-6 20 0 8-6 14 2 22-2 8 2 12-4 20 2 6-4 12 4 18 14z"/>${squad(120, 150, 14)}`,
  // Релиз-трейн: бежим по крышам, сзади догоняет Дедлайн.
  train: `${flat(`<path fill="#1a1a4d" d="M0 0h240v150H0z"/><path fill="#2a2f86" d="M0 40h240v110H0z"/><path fill="#7b3ff2" opacity=".6" d="M0 24c40-18 70 10 120-2s80-14 120 0v14c-40-14-70 12-120 4S40 22 0 40z"/>
      <path fill="#0f1036" d="M0 96V52h14V38h18v24h12V46h16v20h12V30h20v66zM240 96V58h-12V34h-20v24h-12V44h-18v22h-14V26h-18v70z"/><path fill="none" stroke="${P.yellow}" stroke-width="3" stroke-dasharray="3 5" d="M20 46v40M52 54v34M80 40v48"/><path fill="none" stroke="${P.pink}" stroke-width="3" stroke-dasharray="3 5" d="M218 44v44M186 54v34M156 36v52"/><path fill="#e8f0ff" d="M0 96c40-8 80-4 120-4s80-4 120 4v54H0z"/><path fill="#b9cdf5" d="M0 150v-26c30-6 60-12 84-30h72c24 18 54 24 84 30v26z"/>`)}
    <path fill="none" stroke="#59607a" stroke-width="5" d="M88 96 30 154M152 96l58 58"/><path fill="none" stroke="${P.woodDark}" stroke-width="5" d="M76 110h88M58 128h124M36 146h168"/>
    <g fill="none" stroke="#fff" stroke-width="3">${scatter(26, 2, (x, y) => `<path d="M${(x * 240).toFixed(0)} ${(y * 112).toFixed(0)}h.1"/>`)}</g>${boss('deadline', 120, 8, 1.6)}
    <path fill="#c23a7f" d="M62 122h116l14 32H48z"/><path fill="${P.pink}" d="M74 112h92l12 12H62z"/><path fill="none" stroke-width="2.400" d="M96 112l-6 12M120 112v12M144 112l6 12"/>
    <path fill="${P.yellow}" d="M-6 14h60v12H-6z"/><path fill="${INK}" stroke="none" d="M0 14h10L0 26h-10zM20 14h10L20 26H10zM40 14h10L40 26H30z"/><path fill="none" stroke-width="4" d="M12 14V-4M40 14V-4"/><path fill="${P.yellow}" d="M246 14h-60v12h60z"/><path fill="${INK}" stroke="none" d="M190 14h10l-10 12h-4zM210 14h10l-10 12h-10zM230 14h10l-10 12h-10z"/><path fill="none" stroke-width="4" d="M200 14V-4M228 14V-4"/>
    ${squad(120, 119, 17)}`,
  // Казино венчурных капиталистов: рулетка-нимб, лазеры, гора фишек.
  vc: `${flat(`<path fill="#0b5f49" d="M0 0h240v150H0z"/><path fill="#0f8f6c" d="M0 0h30v150H0zM60 0h30v150H60zM150 0h30v150h-30zM210 0h30v150h-30z"/><path fill="#7a1230" d="M0 112h240v38H0z"/>`)}
    <g transform="translate(120 56)"><circle fill="${P.wood}" r="70"/><g stroke-width="2">${Array.from({ length: 18 }, (_, i) => wedge(62, 18, i, i === 0 ? P.green : i % 2 ? '#2a2745' : P.red)).join('')}</g><circle fill="none" stroke="${P.yellow}" stroke-width="4" r="62"/><g fill="${P.yellow}" stroke-width="2">${around(8, (a) => `<circle transform="rotate(${a})" cy="-66" r="3"/>`)}</g></g>
    <path fill="${P.yellow}" d="M2-4h20v12l-4 4v84l5 8v8H1v-8l5-8V12L2 8zM218-4h20v12l-4 4v84l5 8v8h-22v-8l5-8V12l-4-4z"/><path fill="none" stroke="#b97a00" stroke-width="2.400" d="M12 14v80M228 14v80"/>
    <g fill="none" stroke="#ff2d55" stroke-width="3"><path d="M22 26 66 92M22 78l46-52M218 26l-44 66M218 78l-46-52"/></g>
    <path fill="#ffd94a" d="M66 154c2-30 24-46 54-46s52 16 54 46z"/>${boss('bull', 120, 2, 1.72)}
    ${[[26, 142, 5], [54, 146, 3], [206, 142, 6], [182, 147, 3]].map(([x, y, n]) => Array.from({ length: n }, (_, i) => `<path fill="${i % 2 ? '#ffe79a' : P.yellow}" d="M${x - 14} ${y - i * 6}v5c0 5 28 5 28 0v-5z"/><ellipse fill="${P.yellow}" cx="${x}" cy="${y - i * 6}" rx="14" ry="4.500"/>`).join('')).join('')}
    <g fill="#c9f5d5" stroke-width="2"><path transform="rotate(-18 44 100)" d="M34 95h20v11H34z"/><path transform="rotate(22 194 96)" d="M184 91h20v11h-20z"/></g>${words(44, 104, 8, P.green, '$', 'transform="rotate(-18 44 100)"')}${words(194, 100, 8, P.green, '$', 'transform="rotate(22 194 96)"')}${squad(120, 149, 15)}`,
  // Счёт за облако: закат, острова на цепях, кит-дирижабль.
  cloud: `${flat(`<path fill="#7a3fd0" d="M0 0h240v150H0z"/><path fill="#d5489c" d="M0 22h240v128H0z"/><path fill="#ff6b6b" d="M0 48h240v102H0z"/><path fill="#ff9a4c" d="M0 74h240v76H0z"/><path fill="#ffd36b" d="M0 98h240v52H0z"/><circle fill="#fff3b8" cx="120" cy="92" r="46"/>`)}
    ${puff(36, 30, 0.9, '#ffb3d6', 'stroke="none"')}${puff(206, 22, 0.8, '#ffb3d6', 'stroke="none"')}
    <path fill="#8a5a3c" d="M8 92h58l-10 20-10 4-8 18-10-16-10-4z"/><path fill="${P.lime}" d="M4 86c8-6 58-6 66 0 0 10-66 10-66 0z"/><path fill="#c9d2de" d="M18 58h20v28H18z"/><path fill="none" stroke="${P.green}" stroke-width="3" d="M23 66h10M23 73h10M23 80h6"/>${tube('M54 86c2-10 0-16-3-22', P.wood, 3)}<path fill="${P.green}" d="M51 66c-8-8-14-4-16 0 5-1 9 0 16 0-6 4-7 9-6 12 4-2 6-6 6-12 6 1 10 5 11 9 2-6-3-10-11-9 5-5 10-5 14-3-3-6-10-6-14 3z"/>
    <path fill="#8a5a3c" d="M180 108h48l-10 16-8 4-6 14-8-14-8-4z"/><path fill="${P.lime}" d="M176 102c8-6 48-6 56 0 0 9-56 9-56 0z"/><path fill="${P.yellow}" d="M196 82h18v18h-18z"/><path fill="${P.red}" d="m192 82 13-11 13 11z"/><path fill="${INK}" stroke="none" d="M202 90h6v10h-6z"/>
    ${boss('bill', 120, 0, 1.72)}
    ${puff(24, 154, 1.5, '#fff')}${puff(92, 158, 1.3, '#fff')}${puff(160, 156, 1.4, '#fff')}${puff(226, 154, 1.2, '#fff')}
    ${[[74, 118, 0], [166, 88, 1], [62, 58, 2]].map(([x, y, i]) => `<path fill="${P.orange}" stroke-width="2" d="M${x - 7} ${y}l3 11 3-6 3 8 3-8 3 6 3-11z"/><path fill="#3a3d4d" stroke-width="2" d="M${x - 9} ${y - 12}h18v12h-18z"/>${man(x, y, [P.pink, '#59607a', P.blue][i], i === 2 ? '#8ea2ff' : undefined)}`).join('')}`,
  // Ядро: белое, чёрное и три клавиши, одну из которых лучше не трогать.
  core: `${flat(`<path fill="#f1f1f6" d="M0 0h240v150H0z"/><path fill="#0e0d16" d="M120 0h120v150H120z"/><path fill="none" stroke="#c9cad8" stroke-width="1.600" d="M120 60-20-20M120 60-20 20M120 60-20 64M120 60-20 112M120 60 10-20M120 60 66-20M120 60 20 154M120 60 78 154"/><path fill="none" stroke="#3a374f" stroke-width="1.600" d="M120 60 260-20M120 60 260 20M120 60l140 4M120 60l140 52M120 60 230-20M120 60 174-20M120 60l100 94M120 60l42 94"/>`)}
    ${flat(scatter(22, 3, (x, y, i) => `<path fill="${x < 0.5 ? INK : '#fff'}" d="M${(x * 236).toFixed(0)} ${(y * 100).toFixed(0)}h${3 + (i % 3) * 2}v${3 + (i % 3) * 2}h-${3 + (i % 3) * 2}z"/>`))}
    <path fill="#2b2a3b" stroke="#fff" stroke-width="7" d="M50 156c2-42 24-60 50-66h40c26 6 48 24 50 66z"/><path fill="#2b2a3b" d="M50 156c2-42 24-60 50-66h40c26 6 48 24 50 66z"/><path fill="#fff" d="M100 84h40l-8 70h-24z"/><path fill="${P.red}" d="m120 92 8 7-5 30h-6l-5-30z"/>
    <g stroke="#fff" stroke-width="7">${'<path fill="none" d="M81 25V13c0-3 2-5 5-5h68c3 0 5 2 5 5v12M89 30v44c0 9 6 14 15 14h32c9 0 15-5 15-14V30"/>'}</g>${boss('director', 120, 0, 1.62)}
    ${key(18, 104, 66, 26, 'Ctrl', 19, '#fff', '#b9bbd0')}${key(168, 104, 52, 26, 'Z', 22, P.yellow, '#b98a00')}${key(108, 126, 24, 14, 'W', 10, P.red, '#8c1430')}
    ${man(36, 107, P.pink)}${man(66, 107, '#59607a')}${man(208, 107, P.blue, '#8ea2ff')}`,
};
