/** Стража ядра: курсор, окно ошибки и откатчик. Числа — для одного игрока на средней сложности. */
import type { MobDef } from '../../mobs';
import { DIRECTOR } from './director';

export const CORE_MOBS: readonly MobDef[] = [
  {
    // Кружит, прицеливается остриём и кликает: пикирует по прямой. Капча заставляет его крутить песочные часы.
    key: 'core:cursor', name: 'Курсор', hp: 46, half: 0.4, height: 1.1, move: 'fly', speed: 6, traits: ['ai', 'electric'], loot: 0.16, top: 1.5,
    parts: (_m, out) => { out.push({ x: 0, y: 0.6, z: 0.1, hx: 0.4, hy: 0.42, hz: 0.62, mult: 1 }, { x: 0, y: 0.5, z: -0.6, r: 0.24, mult: 1.8, crit: true }); },
    lines: { attack: ['Клик!', 'Двойной клик!', 'Выделено!'] },
  },
  {
    // Прёт в лоб и давит кнопкой «ОК». Крестик в углу — его слабое место. Закрылся — хлопнет отчётом об ошибке.
    key: 'core:window', name: 'Окно ошибки', hp: 105, half: 0.52, height: 1.75, move: 'walk', speed: 2.9, traits: ['shy'], loot: 0.28, top: 2.15,
    parts: (_m, out) => { out.push({ x: -0.62, y: 1.62, z: -0.14, r: 0.24, mult: 2.4, crit: true, name: 'close' }, { x: 0, y: 1.1, z: 0, hx: 0.78, hy: 0.62, hz: 0.18, mult: 1 }, { x: 0, y: 0.25, z: 0, hx: 0.3, hy: 0.25, hz: 0.2, mult: 0.7 }); },
    lines: { attack: ['ОК? ОК!', 'Отмены не будет!', 'Подробнее об увольнении'] },
  },
  {
    // Держится сзади и отменяет чужую смерть: убитый рядом встаёт обратно. Убирать первым.
    key: 'core:undo', name: 'Откатчик', hp: 175, half: 0.44, height: 2, move: 'walk', speed: 2.3, traits: ['ai', 'shy'], loot: 0.5, top: 2.75,
    parts: (_m, out) => { out.push({ x: 0, y: 0.85, z: 0, hx: 0.38, hy: 0.8, hz: 0.34, mult: 1 }, { x: 0, y: 1.82, z: -0.02, r: 0.3, mult: 1.8, crit: true }); },
    lines: { attack: ['Отменить смерть!', 'Возврат к предыдущей версии!', 'Ctrl-Z вам в отдел!'] },
  },
  DIRECTOR,
];
