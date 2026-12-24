/** Головы героев наклейками: карточки, таблица счёта, экран смерти, награды. */
import { HEROES } from '../../shared/heroes';
import { PALETTE as P } from '../gfx/kit';
import { markup } from './dom';

const K = P.ink;
/** Поле 64×64, обводка общая из класса dz-face. Цвета — из описания героев. */
const ART: readonly ((c: (typeof HEROES)[number]['colors']) => string)[] = [
  // Илон Маркс: кепка, челюсть кирпичом, ухмылка вбок.
  (c) => `<path fill="${c.main}" d="M12 64c2-9 9-12 20-12s18 3 20 12z"/><path fill="${c.skin}" d="M15 24h34v18c0 8-4 14-9 14H24c-5 0-9-6-9-14z"/>
    <path fill="${c.skin}" d="M15 31h-3c-3 0-3 9 0 9h3M49 31h3c3 0 3 9 0 9h-3"/><path fill="${c.main}" d="M13 26C12 12 20 6 32 6s20 6 19 20z"/><path fill="${c.accent}" d="M11 23h42c6 0 9 3 9 6-14-3-37-3-50 0z"/>
    <path fill="#fff" stroke="none" d="m32 9 3 5v5h-6v-5z"/><path fill="none" d="M20 33l8 1M44 32l-8 3"/><circle class="k" cx="25" cy="38" r="2.200"/><circle class="k" cx="40" cy="38" r="2.200"/><path fill="none" d="M27 48c5 1 10 0 14-4"/><path fill="none" stroke-width="1.600" d="M31 53v2"/>`,
  // Сэм Альтушман: кудри и глаза-блюдца.
  (c) => `<path fill="${c.main}" d="M11 64c2-9 9-12 21-12s19 3 21 12z"/><path fill="${c.skin}" d="M17 26c0-10 30-10 30 0v14c0 9-7 15-15 15s-15-6-15-15z"/>
    <path fill="${c.hair}" d="M14 32c-6-2-5-9-1-10-3-6 3-11 7-9 1-6 9-8 12-4 4-5 12-2 12 3 6-1 9 5 6 9 5 2 4 9-1 11-1-6-4-9-8-10-7 3-14 2-18-1-4 2-8 5-9 11z"/>
    <circle fill="#fff" cx="24.500" cy="36" r="7"/><circle fill="#fff" cx="40" cy="36" r="7"/><circle class="k" cx="25.500" cy="36.500" r="2.600"/><circle class="k" cx="39" cy="36.500" r="2.600"/><ellipse fill="#7a2f33" cx="32" cy="48.500" rx="2.800" ry="2.400"/><path fill="${c.accent}" d="M44 57h9v6h-9z"/>`,
  // Валера: капюшон, наушники, очки, бородка.
  (c) => `<path fill="${c.main}" d="M7 64c0-8 5-11 9-13h32c4 2 9 5 9 13z"/><path fill="${c.main}" d="M12 48C5 22 16 5 32 5s27 17 20 43z"/><path fill="${c.hair}" stroke="none" d="M18 40c-3-16 4-24 14-24s17 8 14 24z"/>
    <path fill="${c.skin}" d="M19 30c2-6 24-6 26 0v12c0 8-6 13-13 13s-13-5-13-13z"/><path fill="${c.hair}" d="M19 31c3-9 10-10 15-9 5 0 9 3 11 9-9-4-18-4-26 0z"/>
    <path fill="${K}" d="M18 33h28v4c0 4-3 6-6 6s-6-2-7-5h-2c-1 3-4 5-7 5s-6-2-6-6z"/><path fill="none" stroke="${c.accent}" stroke-width="2" d="m23 39 4-4M37 39l4-4"/><path fill="${c.hair}" d="M28 50h8l-1 6-3 3-3-3z"/><path fill="none" d="M28 47c3 1 6 0 9-1"/>
    <rect fill="${c.accent}" x="7" y="27" width="9" height="16" rx="4"/><rect fill="${c.accent}" x="48" y="27" width="9" height="16" rx="4"/>`,
  // Палыч: лысина, толстые линзы, борода.
  (c) => `<path fill="${c.main}" d="M7 64c1-9 9-13 25-13s24 4 25 13z"/><path fill="${c.skin}" d="M14 28C14 14 21 7 32 7s18 7 18 21v14H14z"/><path fill="#fff" stroke="none" opacity=".7" d="M22 14c3-3 7-4 10-3-4 1-7 3-9 6z"/>
    <path fill="${c.hair}" d="M13 30c-4 2-4 8-1 11 0 12 8 21 20 22 12-1 20-10 20-22 3-3 3-9-1-11-1 6-4 9-8 10-6-3-16-3-22 0-4-1-7-4-8-10z"/>
    <circle fill="#dff3ff" cx="23" cy="31" r="7.500"/><circle fill="#dff3ff" cx="41" cy="31" r="7.500"/><path fill="none" d="M30.500 30h3"/><circle class="k" cx="24" cy="32" r="3"/><circle class="k" cx="40" cy="32" r="3"/><path fill="${c.skin}" d="M29 36h6l1 5h-8z"/><path fill="#7a2f33" d="M27 46h10c0 4-10 4-10 0z"/>`,
  // Снежана: пучок башней, острые очки, хищная улыбка.
  (c) => `<path fill="${c.main}" d="M10 64c1-8 8-12 16-12l6 7 6-7c8 0 15 4 16 12z"/><circle fill="${c.hair}" cx="32" cy="9" r="8"/><path fill="${c.hair}" d="M12 40C9 22 18 13 32 13s23 9 20 27z"/>
    <path fill="${c.skin}" d="M17 28c5 1 11-1 15-5 4 4 10 6 15 5v11c0 10-8 17-15 17s-15-7-15-17z"/><path fill="${c.accent}" d="m13 29 17 4c0 7-4 9-8 9-5 0-7-5-9-13zM51 29l-17 4c0 7 4 9 8 9 5 0 7-5 9-13z"/>
    <path fill="#fff" stroke="none" d="m18 33 9 2c-1 6-7 6-9-2M46 33l-9 2c1 6 7 6 9-2"/><circle class="k" cx="24" cy="36" r="2"/><circle class="k" cx="40" cy="36" r="2"/><path fill="#fff" d="M23 46c6 3 12 3 18 0-2 6-16 6-18 0z"/><path fill="none" stroke-width="1.300" d="M28 47.500v3M32 48v3M36 47.500v3"/>`,
  // Жопатэ-5: монитор с зелёной рожей.
  (c) => `<path fill="${c.main}" d="M14 64c0-6 4-9 9-9h18c5 0 9 3 9 9z"/><path fill="${c.accent}" d="m32 55 4 4-4 5-4-5z"/><path fill="none" d="M32 13V7"/><circle fill="${c.accent}" cx="32" cy="5" r="3.500"/><rect fill="${c.main}" x="8" y="13" width="48" height="39" rx="9"/>
    <rect fill="#0c2b24" x="13" y="18" width="38" height="29" rx="5"/><path fill="none" stroke="#5dffc4" stroke-width="3" d="M21 30c1-4 6-4 7 0M36 30c1-4 6-4 7 0M22 36c5 8 15 8 20 0"/><path fill="${c.skin}" d="M8 27H4v11h4M56 27h4v11h-4"/>`,
  // Клод Извинюк: звезда с лучами, брови домиком, бабочка.
  (c) => `<path fill="${c.hair}" d="M16 64c1-7 7-10 16-10s15 3 16 10z"/><path fill="${c.main}" d="m32 2 5 9 9-6 1 10 11-1-5 10 9 5-9 6 5 9-11 0-2 10-9-5-5 9-5-9-9 5-1-10-11 0 5-9-9-6 9-5-5-10 11 1 1-10 9 6z"/><circle fill="${c.skin}" cx="32" cy="30" r="15.500"/>
    <path fill="none" d="m20 25 8-4M44 25l-8-4"/><circle class="k" cx="26" cy="30" r="2.600"/><circle class="k" cx="38" cy="30" r="2.600"/><path fill="none" d="M27 39c3-3 7-3 10 0"/><path fill="${c.accent}" d="m32 56-9-4v9zM32 56l9-4v9z"/>`,
  // Кит Дипсик: фонтан, белое пузо, золотая цепь.
  (c) => `<path fill="${P.water}" d="M31 14c0-6-4-7-8-6 1-5 8-6 9-1 1-5 8-4 9 1-4-1-8 0-8 6z"/><path fill="${c.main}" d="M6 64C2 34 12 14 32 14s30 20 26 50z"/><path fill="${c.skin}" d="M9 40c0-17 9-26 23-26s23 9 23 26z"/>
    <path fill="#eef3ff" d="M8 42c10 3 38 3 48 0 1 8 1 14 0 22H8c-1-8-1-14 0-22z"/><path fill="none" d="M10 42c10 4 34 4 44 0"/><circle fill="#fff" cx="19" cy="31" r="4.500"/><circle fill="#fff" cx="45" cy="31" r="4.500"/><circle class="k" cx="20" cy="32" r="2.200"/><circle class="k" cx="44" cy="32" r="2.200"/><path fill="none" d="m14 24 8 3M50 24l-8 3"/>
    <path fill="none" stroke="${K}" stroke-width="6.500" d="M13 53c8 7 30 7 38 0"/><path fill="none" stroke="${c.accent}" stroke-width="3.600" stroke-dasharray="4 2" d="M13 53c8 7 30 7 38 0"/><path fill="none" d="M23 47c6 2 13 1 18-2"/><circle fill="${c.accent}" cx="32" cy="60.500" r="4.500"/>`,
];
/** Подложка наклейки. Оранжевый и бирюзовый сюда нельзя: это цвета команд. */
const HERO_BG = [P.red, P.lime, P.violet, P.wood, P.yellow, P.pink, P.blue, '#ffb3d6'] as const;

export function portrait(hero: number, cls = ''): HTMLElement {
  const def = HEROES[hero];
  if (!def) throw new Error(`UI_HERO_UNKNOWN: нет портрета для героя ${hero}`);
  const e = markup(`<svg class="dz-face ${cls}" viewBox="0 0 64 64" aria-hidden="true">${ART[hero](def.colors)}</svg>`);
  e.style.backgroundColor = HERO_BG[hero];
  return e;
}
