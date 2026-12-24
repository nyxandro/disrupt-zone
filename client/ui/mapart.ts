/** Картинки арен наклейками: выбор карты, список комнат, ожидание боя. */
import { getMap } from '../../shared/maps';
import { LEVELS } from '../../shared/story';
import type { StoryLevel } from '../../shared/story/types';
import { PALETTE as P } from '../gfx/kit';
import { h, markup } from './dom';
import { INK as K, tube } from './draw';
import { LEVEL_ART } from './levelart';

/** Голова агента с конвейера: та же зелёная рожа, что у Жопатэ. x и y — середина низа. */
const agent = (x: number, y: number, face: string) => `<g transform="translate(${x} ${y})"><path fill="none" d="M0-28v-6"/><circle fill="${P.orange}" cy="-36" r="3"/><rect fill="#f4f7fa" x="-17" y="-28" width="34" height="28" rx="8"/><rect fill="#0c2b24" x="-12" y="-23" width="24" height="17" rx="4"/><path fill="none" stroke="#5dffc4" stroke-width="2.6" d="${face}"/></g>`;
const SMILE = 'M-7-17v3M7-17v3M-5-11c3 3 7 3 10 0', SLEEP = 'M-9-16h5M4-16h5M-3-10h6';

/** Поле 240×112. Крайние 26 единиц слева и справа срезает миниатюра, низ прикрывает табличка с названием. */
const ART: Readonly<Record<string, string>> = {
  // Офис: закат в панорамном окне, рабочее место, кулер.
  office: `<g stroke="none"><path fill="#5a37b5" d="M0 0h240v112H0z"/><path fill="#b83fa6" d="M0 24h240v88H0z"/><path fill="#ff5f6d" d="M0 38h240v74H0z"/><path fill="#ff9440" d="M0 50h240v62H0z"/><path fill="${P.yellow}" d="M0 62h240v50H0z"/>
    <circle fill="#fff3b8" cx="147" cy="45" r="17"/><path fill="#a23a86" d="M0 60h14V40h18v14h12V30h16v26h14V46h20v18h18V54h16v12h14V44h20v14h12V36h16v22h14V46h18v14h18v40H0z"/><path fill="#51287c" d="M0 72h24V56h16v10h18V50h14v22h26v-8h20v12h18V60h14v10h20V54h14v16h20v-8h22v44H0z"/></g>
    <path fill="#3b3469" d="M-6 84h252v34H-6z"/><path fill="#2c2850" d="M-6-6h252V9H-6zM60 9h7v75h-7zM170 9h7v75h-7z"/><path fill="#fff3b8" d="M88 9h56l-5 6H93z"/>
    <path fill="${P.lime}" d="M40 74c-16-2-20-14-16-24 9 4 15 12 16 24 0-14 4-26 14-32 5 14 0 26-14 32"/><path fill="${P.pink}" d="M28 74h24l-4 24H32z"/>
    <path fill="${P.woodDark}" d="M84 78h8v26h-8zM152 78h8v26h-8z"/><rect fill="${P.wood}" x="76" y="70" width="92" height="9" rx="3"/><path fill="#59607a" d="M96 60h12l3 10H93z"/><rect fill="#e9eef2" x="75" y="26" width="54" height="36" rx="6"/><rect fill="#0c2b24" x="81" y="32" width="42" height="24" rx="3"/>
    <path fill="none" stroke="#5dffc4" stroke-width="3" d="M86 38h13M86 44h23M86 50h8"/><path fill="none" stroke="${P.pink}" stroke-width="3" d="M105 38h12M101 50h16"/><path fill="${P.cyan}" d="M144 58h10v12h-10z"/>
    <path fill="${P.violet}" d="M108 72c0-5 24-5 24 0l3 21h-30z"/><path fill="none" d="M120 93v9M110 105c0-4 20-4 20 0"/>
    <path fill="${P.water}" d="M190 28h16c5 0 7 3 7 8v20h-30V36c0-5 2-8 7-8z"/><path fill="none" stroke="#fff" stroke-width="3" d="M189 37v11"/><rect fill="${P.paper}" x="181" y="56" width="34" height="48" rx="5"/><path fill="#59607a" d="M188 66h20v14h-20z"/><path stroke="${P.red}" stroke-width="4" d="M194 66v5"/><path stroke="${P.blue}" stroke-width="4" d="M202 66v5"/>`,
  // Тёмная фабрика: рука ставит агента на ленту, табло считает людей.
  factory: `<path fill="#1a2950" stroke="none" d="M0 0h240v112H0z"/><path fill="none" stroke="#132043" stroke-width="5" d="M8 0v84M30 0v84M52 0v84M74 0v84M96 0v84M118 0v84M140 0v84M162 0v84M184 0v84M206 0v84M228 0v84"/>
    <path fill="${P.cyan}" stroke="none" opacity=".2" d="M96 16h48l30 68H66z"/>${tube('M-8 9h256', P.cyan, 4)}
    <path fill="none" d="M62 12v8M88 12v8"/><rect fill="#0b1126" x="50" y="19" width="50" height="37" rx="5"/><text class="t" x="75" y="30" font-size="9" fill="${P.cyan}">Людей</text><text class="t" x="75" y="52" font-size="25" fill="${P.orange}">0</text>
    ${agent(34, 86, SMILE)}${agent(222, 86, SLEEP)}
    <path fill="#39456b" d="M168 86l5-20h28l5 20z"/>${tube('M187 66l9-32-58-12-18 11', P.orange, 11)}<circle fill="${P.yellow}" cx="187" cy="66" r="8"/><circle fill="${P.yellow}" cx="196" cy="34" r="8"/><circle fill="${P.yellow}" cx="138" cy="22" r="6.500"/>
    <path fill="#c9d2de" d="M106 32h28v7h-5v6h-5v-6h-8v6h-5v-6h-5z"/>${agent(120, 80, SMILE)}<path fill="${P.yellow}" stroke-width="2" d="m145 52 3 7 8-1-6 6 4 7-8-3-5 6v-8l-7-3 8-3z"/>
    <rect fill="#4a5680" x="-8" y="86" width="256" height="11" rx="5"/><path fill="none" stroke="#8f9dc4" stroke-width="4" d="M12 91.500h.1M36 91.500h.1M60 91.500h.1M84 91.500h.1M108 91.500h.1M132 91.500h.1M156 91.500h.1M180 91.500h.1M204 91.500h.1M228 91.500h.1"/>
    <path fill="${P.yellow}" d="M-6 97h252v20H-6z"/><path fill="${K}" stroke="none" d="M0 97h12l-14 15h-12zM24 97h12l-14 15H10zM48 97h12l-14 15H34zM72 97h12l-14 15H58zM96 97h12l-14 15H82zM120 97h12l-14 15h-12zM144 97h12l-14 15h-12zM168 97h12l-14 15h-12zM192 97h12l-14 15h-12zM216 97h12l-14 15h-12zM240 97h12l-14 15h-12z"/>`,
  // Песчаный городок: арка, стрелка на Б, сервер в ящике, курица.
  dust: `<path fill="#46b6ff" stroke="none" d="M0 0h240v112H0z"/><path stroke="${P.yellow}" stroke-width="5" d="M141 7V2M157 14l4-4M164 30h6M125 14l-4-4"/><circle fill="${P.yellow}" cx="141" cy="30" r="14"/>
    <path fill="#f3cf90" d="M-6 66h116V52h22v12h14V48h24v16h76v40H-6z"/><path fill="#a8703a" stroke="none" d="M44 72h7v9h-7zM120 60h5v8h-5zM138 70h6v9h-6z"/><path fill="#f8dfa8" d="M-6 84h252v34H-6z"/>
    <path fill="#dc9a4c" fill-rule="evenodd" d="M-6 20h122v90H-6zM28 110V62a20 20 0 0 1 40 0v48z"/><path fill="none" stroke="#b97631" stroke-width="2.500" d="M2 36h14M96 32h12M82 100h14M6 84h12M100 76h10"/>${tube('M28 110V62a20 20 0 0 1 40 0v48', '#fff0cf', 5)}<path fill="#bf7a35" d="M-6 10h128v11H-6z"/>
    <text class="t" x="88" y="66" font-size="30" fill="${P.red}">Б</text><path fill="none" stroke="${P.red}" stroke-width="5" d="M78 80h24M94 73l9 7-9 7"/>
    ${tube('M116 40c20 18 34 8 46-6', P.violet, 3)}
    <path fill="#17324a" d="M160 22h42v36h-42z"/><path fill="none" stroke="#5dffc4" stroke-width="3.500" d="M167 32h.1M174 32h.1M167 41h.1M174 41h.1M167 50h.1"/><path fill="none" stroke="#7fa6bd" stroke-width="3" d="M182 32h13M182 41h13M182 50h13"/>
    <path fill="${P.wood}" d="M150 56h62v48h-62z"/><path fill="none" stroke="${P.woodDark}" stroke-width="8" d="m158 64 46 32"/><path fill="none" d="M150 66h62M150 94h62M160 56v48M202 56v48"/>
    <path fill="${P.red}" stroke-width="2" d="M119 83c-2-6 3-7 4-4 2-4 6-2 5 2"/><path fill="none" stroke="${P.orange}" d="M127 101v6M133 101v6"/><path fill="${P.orange}" stroke-width="2" d="m117 86-7 3 7 3z"/><path fill="#fff" d="M116 89c0-8 6-11 10-7 3 3 8 4 14 0 2 12-4 20-13 20-7 0-11-5-11-13z"/><circle class="k" cx="121" cy="87.500" r="1.700"/>`,
};

/** Уровень прохождения, если карта из него; у дедматча — null. */
export const storyOf = (map: string): StoryLevel | null => LEVELS.find((l) => l.map.id === map) ?? null;

/** Картинка арены или уровня. Новой карте дедматча нужна своя строка в ART, уровню — в LEVEL_ART. */
export function mapArt(map: string, cls = ''): HTMLElement {
  const level = storyOf(map);
  if (level) return markup(`<svg class="dz-map-a ${cls}" viewBox="0 0 240 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${LEVEL_ART[level.key]}</svg>`);
  if (!Object.hasOwn(ART, map)) throw new Error(`UI_MAP_ART_MISSING: нет картинки для карты «${map}»`);
  return markup(`<svg class="dz-map-a ${cls}" viewBox="0 0 240 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[map]}</svg>`);
}
/** Миниатюра и название в строку: ожидание боя, пауза. */
export const mapChip = (map: string): HTMLElement => h('span', 'dz-map-chip', mapArt(map), h('b', '', getMap(map).name));
