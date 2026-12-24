/** Инлайн-значки: силуэты оружия, причин смерти и состояний. Цвет берётся из текста (currentColor). */
import { CAUSE } from '../../shared/weapons';
import { markup } from './dom';

/** Оружие рисуется в поле 64×28, дуло вправо. */
const WEAPON_ART: Record<number, string> = {
  // Токеномёт: барабан с монетой и короткий ствол.
  0: '<path fill-rule="evenodd" d="M2 8h8l3-3h27v3h9V6h4v2h8v5h-8v2h-4v-1h-9v3H29l-3 9h-7l2-9h-7l-4 4H2z"/><path fill-rule="evenodd" d="M36 14a7 7 0 1 1 0 14 7 7 0 0 1 0-14m0 3.4a3.6 3.6 0 1 0 0 7.200a3.600 3.600 0 0 0 0-7.200"/>',
  // Галлюциноген: раструб и глаз на прикладе.
  1: '<path fill-rule="evenodd" d="M2 11 14 7h26l12-5h5c3 6 3 13 0 19h-5l-12-5H23l-3 9h-7l2-8-13 5zm9 1.500a2.500 2.500 0 1 0 5 0 2.500 2.500 0 0 0-5 0M26 10v2h13v-2z"/><circle cx="61" cy="5" r="1.800"/><circle cx="62" cy="12" r="1.800"/><circle cx="61" cy="19" r="1.800"/>',
  // Рельса: видеокарта с двумя вентиляторами и двойной рельс.
  2: '<path fill-rule="evenodd" d="M2 9h7l2-4h30v3h22v3H41v3h22v3H41v3H24l-2 6h-6l1-6h-6l-2-3H2zm17-1a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9m12 0a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9"/><circle cx="19" cy="12.500" r="1.700"/><circle cx="31" cy="12.500" r="1.700"/>',
  // Диффузор: труба, прицел, рукоять, шесть «пальцев» из дула.
  3: '<path fill-rule="evenodd" d="M2 5h6v2h38l4-3h4v18h-4l-4-3H33l-2 8h-6l1-8h-8l-1 5h-5l1-5H8v2H2zm12 5v5h16v-5z"/><path d="M56 3h6v2.400h-6zM56 6.500h7v2.400h-7zM56 10h8v2.400h-8zM56 13.500h8v2.400h-8zM56 17h7v2.400h-7zM56 20.500h6v2.400h-6z"/>',
  // Боевой кулер: бутыль сверху, кран и струя.
  4: '<path fill-rule="evenodd" d="M12 0h15c3 0 4 2 4 4v8h12v-3h5v3h3v5h-3v2h-5v-2H31l-2 3h-3l-2 8h-7l2-8h-9l-4-3V4c0-2 3-4 6-4m1 4v6h3V4z"/><path d="M54 11.500h4v2h-4zM57 15h5v2h-5zM54 18h3v2h-3zM60 9h3v2h-3z"/>',
  // Клавиатура под замах.
  5: '<path fill-rule="evenodd" d="m4 12 52-9 4 1 2 11-3 3-52 9-4-2-1-10zm5 3 .5 3 4-.7-.5-3zm7-1.200.5 3 4-.7-.5-3zm7-1.200.5 3 4-.7-.5-3zm7-1.200.5 3 4-.7-.5-3zm7-1.200.5 3 4-.7-.5-3zm7-1.200.5 3 4-.7-.5-3zm7-1.200.5 3 4-.7-.5-3zM10.500 21l.5 2.600 4-.7-.5-2.600zm7-1.200.5 2.600 23-4-.5-2.600zm27-4.700.5 2.600 11-1.900-.5-2.600z"/>',
  [CAUSE.PEE]: '<path fill-rule="evenodd" d="M4 4c22-6 38 0 42 12h-5C37 8 24 5 5 10z"/><path d="M43 18c3 4 5 5 5 7a4.500 3.500 0 0 1-9 0c0-2 2-4 4-7M52 14c2 3 3.500 4 3.500 5.500a3.500 3 0 0 1-7 0c0-1.500 2-3 3.500-5.500"/><path d="M34 26h26v2H34z"/>',
  [CAUSE.MUG]: '<path fill-rule="evenodd" d="M16 6h26v4h5c6 0 8 3 8 7s-3 8-9 8h-5l-2 3H19l-3-4zm26 8v7h4c3 0 4-2 4-3.500S49 14 46 14zM22 11v10h3V11z"/><path d="M21 0c4 1 0 3 3 5h-3c-3-2 1-3 0-5M31 0c4 1 0 3 3 5h-3c-3-2 1-3 0-5"/>',
  [CAUSE.CAPTCHA]: '<path fill-rule="evenodd" d="M18 0h28v28H18zm3 3v6h6V3zm8.500 0v6h6V3zM38 3v6h5V3zM21 11v6h6v-6zm17 0v6h5v-6zM21 19v6h6v-6zm8.500 0v6h6v-6zm8.500 0v6h5v-6z"/><path d="m29.500 13.500 1.500-1.200 1.500 1.700 3-3.500 1.500 1.200-4.500 5.200z"/>',
  [CAUSE.FALL]: '<path d="M27 0h10v13h8L32 27 19 13h8z"/><path d="M6 25h14l3 3H6zM58 25H44l-3 3h17z"/>',
  [CAUSE.SELF]: '<path fill-rule="evenodd" d="M32 0c9 0 15 5 15 12 0 5-2 7-5 9v6H22v-6c-3-2-5-4-5-9C17 5 23 0 32 0m-6 9a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7m12 0a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7m-6 7-2.500 4h5z"/>',
  // Мобы корпорации: увольнительная с печатью.
  [CAUSE.MOB]: '<path fill-rule="evenodd" d="M14 0h22l8 8v20H14zM19 7v3h12V7zm0 6v3h9v-3zm0 6v3h7v-3z"/><path fill-rule="evenodd" d="M44 12a8 8 0 1 1 0 16 8 8 0 0 1 0-16m-3.500 2.700-2 2L42 20l-3.500 3.300 2 2L44 22l3.500 3.300 2-2L46 20l3.500-3.300-2-2L44 18z"/>',
};

export function weaponIcon(cause: number, cls = ''): HTMLElement {
  const art = WEAPON_ART[cause];
  if (!art) throw new Error(`UI_WEAPON_UNKNOWN: нет значка для оружия или причины смерти ${cause}`);
  return markup(`<svg class="dz-wi ${cls}" viewBox="0 0 64 28" fill="currentColor" aria-hidden="true">${art}</svg>`);
}

/** Мелкие значки 24×24. */
const ART = {
  pee: '<path d="M12 1c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14"/>',
  wet: '<path d="M8 1c3.500 5 6 7 6 10.500a6 6 0 0 1-12 0C2 8 4.500 6 8 1M18 10c2.500 3.500 4 5 4 7.500a4 4 0 0 1-8 0c0-2.500 1.500-4 4-7.500"/>',
  tilt: '<path fill-rule="evenodd" d="M12 7a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17M6 12l1 2.500 4 1.500zm12 0-5 4 4-1.500zM8 20.500h8c-1-3-7-3-8 0"/><path d="M6 0c3 2-1 3 1 6H5C2 4 6 3 6 0M12 0c3 2-1 3 1 5h-2c-3-2 1-3 1-5M18 0c3 2-1 3 1 6h-2c-3-2 1-3 1-6"/>',
  blind: '<path fill-rule="evenodd" d="M1 1h22v22H1zm3 3v4h4V4zm6 0v4h4V4zm6 0v4h4V4zM4 10v4h4v-4zm12 0v4h4v-4zM4 16v4h4v-4zm6 0v4h4v-4zm6 0v4h4v-4z"/>',
  boost: '<path d="M14 0 3 14h7l-2 10L21 9h-8z"/>',
  slow: '<path fill-rule="evenodd" d="M10 5a7 7 0 0 1 7 7v3h1V8l-2-4h2l1.500 2L21 4h2l-2 4v8c0 3-2 5-5 5H1c0-2 1-3 3-3.500A7 7 0 0 1 10 5m0 4a3.500 3.500 0 1 0 3.500 3.500h-2A1.500 1.500 0 1 1 10 11z"/>',
  head: '<path fill-rule="evenodd" d="m12 0 3 5 5-2-1 6 5 3-5 3 1 6-5-2-3 5-3-5-5 2 1-6-5-3 5-3-1-6 5 2zm0 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8"/>',
  skull: '<path fill-rule="evenodd" d="M12 1c6 0 10 4 10 9 0 3-1 5-3 6v6H5v-6c-2-1-3-3-3-6 0-5 4-9 10-9M8 9a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5m8 0a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5"/>',
  crown: '<path d="m2 5 5 5 5-8 5 8 5-5-2 15H4z"/>',
  people: '<path d="M8 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8M1 21v-3c0-3 3-5 7-5s7 2 7 5v3zM17 5a3.500 3.500 0 1 1 0 7 3 3 0 0 1-1.500-.4c1-1.700 1-4.400-.2-6.100A3 3 0 0 1 17 5m0 9c3.500 0 6 1.700 6 4.500V21h-6v-3c0-1.500-.5-2.800-1.400-3.900z"/>',
  bot: '<path fill-rule="evenodd" d="M11 0h2v4h7l2 2v13l-2 2H4l-2-2V6l2-2h7zM6 9v4h4V9zm8 0v4h4V9zm-7 7v2h10v-2z"/>',
  dice: '<path fill-rule="evenodd" d="M4 2h16l2 2v16l-2 2H4l-2-2V4zm3 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4m10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4m-5 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4m-5 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4m10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4"/>',
  close: '<path d="m4 1 8 8 8-8 3 3-8 8 8 8-3 3-8-8-8 8-3-3 8-8-8-8z"/>',
  full: '<path d="M1 1h8v4H5v4H1zM15 1h8v8h-4V5h-4zM1 15h4v4h4v4H1zM19 15h4v8h-8v-4h4z"/>',
  shrink: '<path d="M5 1h4v8H1V5h4zM15 1h4v4h4v4h-8zM1 15h8v8H5v-4H1zM15 15h8v4h-4v4h-4z"/>',
  install: '<path d="M9.500 1h5v8H20l-8 8-8-8h5.500zM1 15h4v4h14v-4h4v8H1z"/>',
  back: '<path d="M11 3v5h12v8H11v5L1 12z"/>',
  // Прохождение: лифт, метки целей, приборы.
  lift: '<path fill-rule="evenodd" d="M3 1h18l2 2v18l-2 2H3l-2-2V3zm5 4-4 6h8zm8 14 4-6h-8z"/>',
  goal: '<path d="M4 1h3v2c5-3 8 2 14-1v11c-6 3-9-2-14 1v9H4z"/>',
  use: '<path fill-rule="evenodd" d="M16 1a4 4 0 1 1-1.800 7.600L11 15h7l3 3v5H3v-5l3-3h2l3.700-7.800A4 4 0 0 1 16 1"/>',
  kill: '<path fill-rule="evenodd" d="M10.500 0h3v3.200a9 9 0 0 1 7.300 7.300H24v3h-3.200a9 9 0 0 1-7.300 7.300V24h-3v-3.200a9 9 0 0 1-7.300-7.300H0v-3h3.200a9 9 0 0 1 7.300-7.300zM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12m0 3.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5"/>',
  defend: '<path fill-rule="evenodd" d="M12 0c3 3 6 3.500 10 3.500V11c0 6-4 10.500-10 13C6 21.500 2 17 2 11V3.500C6 3.500 9 3 12 0m0 4.500V19c3.500-2 6-4.500 6-8.500V7c-2.500-.3-4.500-1-6-2.500"/>',
  item: '<path fill-rule="evenodd" d="m12 0 10 5v13l-10 6-10-6V5zm0 3L6.500 5.800 12 8.500l5.500-2.700zM5 8.500v8l5.500 3.300v-8.600zm14 0-5.500 2.700v8.600L19 16.500z"/>',
  heal: '<path d="M8 1h8v7h7v8h-7v7H8v-7H1V8h7z"/>',
  flame: '<path fill-rule="evenodd" d="M13 0c1 5 7 7 7 14a8 8 0 0 1-16 0c0-4 2-6 4-9 0 3 1 4 2 5 1-3 3-6 3-10m-1 13c-1 2-3 3-3 5a3 3 0 0 0 6 0c0-2-2-3-3-5"/>',
  save: '<path fill-rule="evenodd" d="M1 3l2-2h15l5 5v15l-2 2H3l-2-2zm5 0v6h10V3zm7 1h2v4h-2zM6 13v8h12v-8zm2 2h8v1.500H8zm0 3h8v1.500H8z"/>',
} as const;
export type IconId = keyof typeof ART;
export const icon = (id: IconId, cls = ''): HTMLElement => markup(`<svg class="dz-i ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ART[id]}</svg>`);
