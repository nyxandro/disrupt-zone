/** Механизмы, точки действий и припасы «Счёта за облако». */
import type { MapBox, PickupSpot } from '../../../maps/types';
import type { FlowDef, HazardDef, Machines } from '../../../sim/machines';
import type { UseSpot } from '../../types';
import { DOOMED, strips } from './isles';
import { ARC, ARC_Z, BILL, BOLTS, DECK, DOCK, DOOR_IN, DOOR_OUT, HARPOONS, HOLE, LOCKS, PAYWALL_Z, PILLARS, PILLAR_TALL, STORM_Z, VALVES, VENTS } from './spots';

const b = (mat: MapBox['mat'], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): MapBox => ({ mat, min: [x0, y0, z0], max: [x1, y1, z1] });
const { f, f2, z0, z1 } = BILL;

/** Удар молнии: столбик на острове или столб через весь пролёт. */
const bolt = (o: { id: string; x: number; y: number; z: number; half: number; phase: number; rest: number }, tall: number, dmg: number): HazardDef => ({
  id: o.id, look: tall > 5 ? 'pillar' : 'bolt', at: [o.x, o.y, o.z], box: [-o.half, 0, -o.half, o.half, tall, o.half], dmg, push: [0, 4.5, 0], warn: 1.2, on: 0.24, rest: o.rest, phase: o.phase,
});
const wind = (id: string, look: string, min: FlowDef['min'], max: FlowDef['max'], v: FlowDef['v']): FlowDef => ({ id, look, kind: 'wind', min, max, v, off: true });

export const CLOUD_GEAR: Machines = {
  gates: [
    { id: 'pay', look: 'paywall', boxes: [b('clip', -62, -30, PAYWALL_Z - 0.2, 62, 75, PAYWALL_Z + 0.2)] },
    { id: 'front', look: 'front', boxes: [b('clip', HOLE.x0, HOLE.y0, STORM_Z - 0.3, HOLE.x1, HOLE.y1, STORM_Z + 0.3)] },
    { id: 'arc', look: 'arc', boxes: [b('clip', ARC.x0, 20, ARC_Z - 0.2, ARC.x1, ARC.y1, ARC_Z + 0.2)] },
    { id: 'billIn', look: 'slide:БИЛИНГ · ВХОД 0 ₽*', boxes: [b('metal', -DOOR_IN.x, f, z1 - 0.1, DOOR_IN.x, f + DOOR_IN.high, z1 + 0.1)] },
    ...LOCKS.map((l) => ({ id: l.id, look: 'lock', boxes: [b('clip' as const, -DOOR_OUT.x, f, l.z - 0.08, DOOR_OUT.x, f + DOOR_OUT.high, l.z + 0.08)] })),
    { id: 'billOut', look: 'slide:ВЫХОД НЕ ПРЕДУСМОТРЕН', boxes: [b('metal', -DOOR_OUT.x, f, z0 - 0.1, DOOR_OUT.x, f + DOOR_OUT.high, z0 + 0.1)] },
    // Обречённые острова: открыть — значит кит их снёс.
    ...Object.values(DOOMED).map((i) => ({ id: `isle:${i.id}`, look: 'isle', boxes: strips(i, 'cloud:isle') })),
    // Воздух над палубой: пока кит не причален, туда не попасть.
    { id: 'deck', look: 'none', boxes: [b('clip', -15, 27, DOCK.z - 5, 13, DECK.y + 3.6, DOCK.z + 5)] },
  ],
  pads: [
    { id: 'up', look: 'puff', x: -5.6, y: 0, z: 83.4, hx: 1, hz: 1, to: [-11.2, 5, 70], apex: 2.6, off: true },
    { id: 'toGoogle', look: 'puff', x: 12.4, y: 14, z: 23.6, hx: 1, hz: 1, to: [29.6, 17, 17], apex: 3.4 },
    { id: 'floor2', look: 'puff', x: 6.6, y: f, z: -68.8, hx: 0.9, hz: 0.9, to: [13, f2, -72.6], apex: 1.9 },
    { id: 'fromGoogle', look: 'puff', x: 28.6, y: 17, z: 19.2, hx: 1, hz: 1, to: [9.6, 14, 28.8], apex: 3.6 },
  ],
  flows: [
    wind('tail', 'wind', [-5, 8, -7.5], [13, 32, 11], [0, 0.6, -5]),
    wind('gust', 'wind', [-22, 13, -29], [8, 34, -22.6], [6.5, 0, 0]),
    wind('gulp', 'gulp', [-27, 21, -129], [27, 46, -89], [0, 1.2, -7.6]),
  ],
  hazards: [
    ...BOLTS.map((o) => bolt(o, 3.4, 20)), ...PILLARS.map((o) => bolt(o, PILLAR_TALL, 16)),
    ...VENTS.map((x, i): HazardDef => ({ id: `vent${i}`, look: 'steam', at: [x, DECK.y, DOCK.z], box: [-0.55, 0, -DECK.half, 0.55, 2.4, DECK.half], dmg: 11, push: [0, 5, 0], warn: 1, on: 1.1, rest: 2.6, phase: i * 2.3, off: true })),
  ],
};

export const CLOUD_USES: readonly UseSpot[] = [
  { id: 'pack', look: 'pack', kind: 'button', x: -21.6, y: 5, z: 64.6, rot: 1, prompt: 'Надеть джетпак' },
  { id: 'cross', look: 'cross', kind: 'hold', seconds: 4, x: 28.5, y: 11, z: 52.3, rot: 0, prompt: 'Попасть в крестик' },
  { id: 'lamp', look: 'lens', kind: 'item', x: -38.2, y: 14, z: 18.4, rot: 0, prompt: 'Взять линзу' },
  { id: 'lampBase', look: 'lensBase', kind: 'socket', x: -28.4, y: 9, z: 32.4, rot: 1, prompt: 'Вставить линзу' },
  { id: 'plateA', look: 'plate:ФАКТОР 1', kind: 'plate', reach: 0.95, x: -30.4, y: 22, z: 8.8, prompt: 'Стоять на плите' },
  { id: 'plateB', look: 'plate:ФАКТОР 2', kind: 'plate', reach: 0.95, x: -21.8, y: 22, z: 4.2, prompt: 'Стоять на плите' },
  { id: 'cookie', look: 'terminal:COOKIES 1488 ШТ', kind: 'hold', seconds: 13, x: 31.4, y: 17, z: 13.4, rot: 3, prompt: 'Принять все cookies' },
  { id: 'rodA', look: 'lever:ГРОМООТВОД', kind: 'lever', x: -8.8, y: 20, z: -34.6, rot: 0, prompt: 'Держать громоотвод' },
  { id: 'rodB', look: 'lever:ОН ЖЕ, НО С ТОЙ СТОРОНЫ', kind: 'lever', x: 0.8, y: 20, z: -38, rot: 3, prompt: 'Держать громоотвод для своих' },
  { id: 'termA', look: 'terminal:БАЗОВЫЙ', kind: 'hold', seconds: 11, x: -17.3, y: f, z: -60.6, rot: 1, prompt: 'Отменить «Базовый»' },
  { id: 'termB', look: 'terminal:ПРЕМИУМ', kind: 'hold', seconds: 11, x: 17.3, y: f2, z: -64.4, rot: 3, prompt: 'Отменить «Премиум»' },
  { id: 'termC', look: 'terminal:УЛЬТРА', kind: 'hold', seconds: 11, x: -15, y: f2, z: -76.3, rot: 0, prompt: 'Отменить «Ультра»' },
  ...HARPOONS.map((h): UseSpot => ({ id: h.id, look: 'harpoon', kind: 'hold', seconds: 4, x: h.x, y: 26, z: h.z, rot: 0, prompt: 'Навести гарпун' })),
  ...VALVES.map((v): UseSpot => ({ id: v.id, look: 'valve:СБРОС ГАЗА', kind: 'hold', seconds: 7, x: v.x, y: DECK.y, z: DOCK.z, rot: 0, prompt: 'Открыть клапан' })),
];

const food = (kind: PickupSpot['kind'], x: number, y: number, z: number): PickupSpot => ({ kind, x, y, z });
export const CLOUD_PICKUPS: PickupSpot[] = [
  food('ammo', -1.6, 0, 96.8), food('coffee', 6.4, 0, 88.8), food('doshik', -6.6, 0, 86),
  food('ammo', -18.6, 5, 69.4), food('doshik', -10.4, 5, 62.6), food('energy', -20.6, 5, 67.2),
  food('ammo', 31.6, 11, 59.6), food('shawarma', 25.8, 11, 62), food('coffee', 34.2, 11, 58.4),
  food('ammo', 5.6, 14, 21.2), food('doshik', 6.6, 14, 30.6), food('energy', -4, 14, 21.4), food('coffee', 2.2, 14, 28.6),
  food('ammo', -28.4, 9, 28.8), food('doshik', -31.6, 9, 36.4), food('ammo', -24, 22, 8.6), food('shawarma', -27, 22, 9.4), food('ammo', 33.6, 17, 17.6), food('doshik', 36.6, 17, 9.8),
  food('ammo', 5.6, 15, -10), food('doshik', 3.2, 15, -8.6), food('coffee', -9.8, 17, -17.4), food('ammo', -5.8, 20, -30.4), food('shawarma', -1.8, 20, -42.2), food('coffee', 11, 22, -42),
  food('ammo', -8.6, 24, -53), food('ammo', 8.6, 24, -53), food('doshik', -3.4, f, -70), food('shawarma', 3.4, f, -70), food('ammo', -13.6, f2, -59.6), food('ammo', 13.4, f2, -68.2), food('coffee', 16.4, f, -73.6), food('doshik', -16.6, f, -70), food('energy', 0, f2, -58.6),
  food('ammo', 5, 24, -79.6), food('shawarma', -5, 24, -79.6),
  food('ammo', 3.4, 27, -95.6), food('ammo', -3.6, 27, -106.4), food('doshik', 6.6, 27, -102), food('shawarma', -6.6, 27, -100), food('ammo', -11, 26, -114.6), food('ammo', 11, 26, -114.6), food('coffee', -16.4, 26, -113), food('doshik', 16.4, 26, -113), food('energy', 0, 27, -107.8),
];
