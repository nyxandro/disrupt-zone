import { sec } from './config';

/** 0 = нет насмешки. Порядок совпадает с секторами колеса (T). */
export interface TauntDef { id: number; key: string; name: string; emoji: string; ticks: number }
export const TAUNTS: readonly TauntDef[] = [
  { id: 1, key: 'laugh', name: 'Ржать в лицо', emoji: '🤣', ticks: sec(2.6) },
  { id: 2, key: 'floss', name: 'Флосс', emoji: '🕺', ticks: sec(3.2) },
  { id: 3, key: 'teabag', name: 'Присед уважения', emoji: '🍑', ticks: sec(2.4) },
  { id: 4, key: 'loser', name: 'Лузер', emoji: '🫵', ticks: sec(2.2) },
  { id: 5, key: 'dab', name: 'Дэб', emoji: '🙆', ticks: sec(1.8) },
  { id: 6, key: 'robot', name: 'Танец робота', emoji: '🤖', ticks: sec(3.4) },
  { id: 7, key: 'clap', name: 'Медленные аплодисменты', emoji: '👏', ticks: sec(2.8) },
  { id: 8, key: 'cry', name: 'Поплачь мне тут', emoji: '😭', ticks: sec(2.6) },
];
export const tauntById = (id: number) => TAUNTS[id - 1];
