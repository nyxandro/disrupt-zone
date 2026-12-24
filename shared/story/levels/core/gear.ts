/** Механизмы ядра, точки действий, дороги ботов и припасы. */
import type { MapBox, PickupSpot } from '../../../maps/types';
import type { HazardDef, LocalBox, Machines } from '../../../sim/machines';
import type { Link, UseSpot } from '../../types';
import { ANY, BEAMS, BRIDGE, CAGE, CTRL, FIRE, FIRES, HOLES, HR, LIFT, LOADS, PITCH, PORT, PROMPTS, RULES, STAMPS, TILES, TRAIN, VOTES, WALL, Y, ZKEY, keyAt } from './layout';

const b = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): MapBox => ({ mat: 'metal', min: [x0, y0, z0], max: [x1, y1, z1] });
const K = PITCH.key / 2;

/** Балка над крышей: верхняя — пригнуться, нижняя — перепрыгнуть. Летит навстречу бегущим, с запада на восток. */
const beam = (id: string, look: string, y0: number, y1: number, phase: number): HazardDef => ({
  id, look, at: [0, Y.roof, TRAIN.z], box: [-0.2, y0, -TRAIN.half - 0.1, 0.2, y1, TRAIN.half + 0.1], path: [[BEAMS.from, 0, 0], [BEAMS.to, 0, 0]], speed: BEAMS.speed, gap: 3 * BEAMS.gap * 1.6, phase, dmg: 14, push: [6, 3, 0],
});
const stampBox: LocalBox = [-1.35, 0, -1.9, 1.35, 2.6, 1.9];
/** Трос над бездной: первый обрывается, дальше — перескочить на соседний. */
const CABLE = {
  a: [[40, 0.9, 40.6], [40.3, 2.6, 36], [39.4, 5.2, 31], [37.4, 6.4, 26], [36, 6.4, 20]],
  b: [[36.4, 6.6, 29], [34.4, 6.4, 25.6], [33.2, 6.2, 20], [31.4, 4.4, 14.6], [30.2, 2.6, 10], [30, 1.5, 6.2]],
} as const;

export const CORE_GEAR: Machines = {
  gates: [
    // Фронты полосы загрузки: за ними мост ещё не загружен.
    ...LOADS.map((l) => ({ id: l.id, look: `front:${l.pct}`, boxes: [b(-BRIDGE.half - 0.3, Y.boot, l.z - 0.12, BRIDGE.half + 0.3, Y.boot + 5, l.z + 0.12)] })),
    { id: 'eula', look: 'laser', boxes: [b(14.2, Y.boot, 39.4, 14.5, Y.boot + 4, 44.6)] },
    { id: 'curtain', look: 'curtain', boxes: [b(-36, Y.wall, WALL.curtain - 0.3, -24, Y.wall + 5, WALL.curtain + 0.3)] },
    { id: 'cage', look: 'cage', boxes: [b(CAGE[0] - 0.8, Y.wall, CAGE[2] - 0.8, CAGE[0] + 0.8, Y.wall + 2, CAGE[2] + 0.8)] },
    { id: 'wallOut', look: 'slide:ПЕРЕГОВОРНАЯ · ЗАНЯТО', boxes: [b(WALL.x1, Y.wall, -59.4, WALL.x1 + 0.4, Y.wall + 3.4, -54.6)] },
    { id: 'meetOut', look: 'laser', boxes: [b(-2.7, Y.meet, -70.5, 2.7, Y.meet + 3.6, -70.2)] },
    ...TILES.map((t, i) => ({ id: t.id, look: `file:${i}`, boxes: [b(t.x0, Y.desk - 0.5, t.z0, t.x1, Y.desk, t.z1)] })),
    ...HOLES.map((h) => { const [x, y, z] = keyAt(h.row, h.col); return { id: h.id, look: `cap:${h.row}:${h.col}`, boxes: [b(x - K, y - 0.9, z - K, x + K, y, z + K)] }; }),
  ],
  movers: [{ id: 'lift', look: 'lift', mode: 'call', speed: 1.6, path: [[LIFT.x, Y.meet, LIFT.z0], [LIFT.x, Y.desk, LIFT.z1]], boxes: [[-LIFT.hx, -0.4, -LIFT.hz, LIFT.hx, 0, LIFT.hz], [-LIFT.hx, 0, -LIFT.hz, -LIFT.hx + 0.12, 1.05, LIFT.hz], [LIFT.hx - 0.12, 0, -LIFT.hz, LIFT.hx, 1.05, LIFT.hz]] }],
  rails: [{ id: 'wireA', look: 'neon', pose: 'stand', speed: 9.5, pts: CABLE.a }, { id: 'wireB', look: 'neon', pose: 'stand', speed: 9.5, pts: CABLE.b }],
  pads: [
    { id: 'shroomA', look: 'mushroom', x: 26.8, y: Y.slop, z: -4.6, hx: 0.95, hz: 0.95, to: [21, Y.slopB, -10.2], apex: 2 },
    { id: 'shroomB', look: 'mushroom', x: 20.2, y: Y.slopB, z: -12, hx: 0.95, hz: 0.95, to: [29.4, Y.slopC, -16.8], apex: 2.4 },
    { id: 'shroomC', look: 'mushroom', x: 31, y: Y.slopC, z: -15.2, hx: 0.95, hz: 0.95, to: [22.6, Y.roof, -24], apex: 3 },
  ],
  flows: [{ id: 'belt', look: 'belt', kind: 'belt', min: [HR.x0 + 2, Y.boot, HR.z0 + 0.4], max: [HR.x1 - 2.4, Y.boot + 1.5, HR.z1 - 0.4], v: [-1.5, 0, 0] }],
  hazards: [
    ...STAMPS.map((s, i): HazardDef => ({ id: `stamp${i}`, look: 'stamp:УДАЛИТЬ', box: stampBox, at: [s.x, Y.boot, s.z], dmg: 22, push: [-4, 3, 0], warn: 0.9, on: 0.35, rest: 1.45, phase: s.phase })),
    beam('beamA', 'beam:ПРИГНИСЬ, СНОВА', 1.32, 1.86, 0), beam('beamB', 'beam:ПОТОЛОК ПАМЯТИ', 1.32, 1.86, BEAMS.gap * 1.6), beam('beamC', 'beam:ПРЫГАЙ', 0, 0.42, BEAMS.gap * 3.2),
    ...FIRES.map((f): HazardDef => ({ id: f.id, look: 'fire', at: [(WALL.x0 + WALL.x1) / 2, Y.wall, f.z], box: f.id.startsWith('fireA') ? [-9.4, 0, -FIRE.deep, 9.4, 2.2, FIRE.deep] : [-12.9, 0, -FIRE.deep, 12.9, 2.2, FIRE.deep], dmg: 12, push: [0, 3, 4], warn: FIRE.warn, on: FIRE.on, rest: FIRE.rest, phase: f.phase })),
    // Балконы стережёт сигнализация из казино.
    { id: 'beamW', look: 'laser', at: [-41.3, Y.balcony, -31.6], box: [-1.7, 0, -0.14, 1.7, 1, 0.14], dmg: 12, push: [0, 3, 4], warn: 0.8, on: 1.1, rest: 1.3 },
    { id: 'beamE', look: 'laser', at: [-18.7, Y.balcony, -31.6], box: [-1.7, 0, -0.14, 1.7, 1, 0.14], dmg: 12, push: [0, 3, 4], warn: 0.8, on: 1.1, rest: 1.3, phase: 1.2 },
  ],
};

export const CORE_USES: UseSpot[] = [
  { id: 'any', x: ANY.x, y: Y.boot, z: ANY.z, prompt: 'Стоять на клавише', kind: 'plate', reach: ANY.half, look: 'bigkey:ЛЮБАЯ' },
  { id: 'sign', x: 0, y: Y.boot, z: 39.4, rot: 0, prompt: 'Листать лицензию', kind: 'hold', seconds: 15, reach: 2.4, look: 'eula' },
  ...RULES.map((r, i): UseSpot => ({ id: r.id, x: r.x, y: r.y, z: r.z, rot: r.rot, prompt: `Отключить правило ${i + 1}`, kind: 'lever', reach: 2.3, look: `lever:ПРАВИЛО ${i + 1}` })),
  { id: 'capZ', x: CAGE[0], y: Y.wall, z: CAGE[2], prompt: 'Взять клавишу Z', kind: 'item', reach: 2.4, look: 'capz' },
  { id: 'port', x: PORT[0], y: Y.wall, z: PORT[2], rot: 0, prompt: 'Вернуть клавишу', kind: 'socket', reach: 2.5, look: 'port' },
  ...VOTES.map((v): UseSpot => ({ id: v.id, x: v.x, y: Y.meet, z: v.z, prompt: 'Голосовать против', kind: 'plate', reach: 1.1, look: 'plate:ПРОТИВ' })),
  ...PROMPTS.map((p): UseSpot => ({ id: p.id, x: p.x, y: Y.desk, z: p.z, rot: p.rot, prompt: 'Вставить длинный промпт', kind: 'hold', seconds: 3, reach: 2.4, look: 'terminal:ДЛИННЫЙ ПРОМПТ' })),
  { id: 'ctrl', x: CTRL[0], y: Y.keys, z: CTRL[2], prompt: 'Держать Ctrl', kind: 'plate', reach: PITCH.key / 2, look: 'bigkey:Ctrl' },
  { id: 'undo', x: ZKEY[0], y: Y.keys, z: ZKEY[2], prompt: 'Держать Z', kind: 'plate', reach: PITCH.key / 2, look: 'bigkey:Z' },
];

export const CORE_LINKS: Link[] = [
  { from: [0, Y.meet, -71.4], to: [0, Y.desk, -79.4], by: 'mover', id: 'lift' },
];

const at = (kind: PickupSpot['kind'], x: number, y: number, z: number): PickupSpot => ({ kind, x, y, z });
export const CORE_PICKUPS: PickupSpot[] = [
  at('ammo', -5.4, Y.boot, 90), at('coffee', 8, Y.boot, 87.4), at('ammo', 4.6, Y.boot, 52.6), at('doshik', -10.4, 1.5, 38.2), at('energy', 9.8, 1.1, 47.2), at('doshik', 9.6, Y.boot, 38.4),
  at('ammo', 39, Y.boot, 44.6), at('shawarma', 35.8, Y.slop + 0.8, -6), at('ammo', 30.4, Y.slop, 1.6), at('coffee', 32.4, Y.slopC, -16.4), at('energy', 12.4, Y.roof, -20.4), at('ammo', 8, Y.roof, -22.6),
  at('doshik', -28, Y.cloudC, -10.8), at('ammo', -34.4, Y.cloudC, -16.4),
  at('ammo', -40.4, Y.wall, -23.6), at('shawarma', -19.6, Y.wall, -23.6), at('doshik', -37.4, Y.wall, -40.8), at('ammo', -22.4, Y.wall, -40.8), at('doshik', -40.6, Y.wall, -55.4), at('ammo', -20, Y.wall, -57.2),
  at('ammo', -9.6, Y.meet, -52), at('ammo', 17.6, Y.meet, -56.4), at('doshik', 4, Y.meet + 0.92, -54), at('shawarma', 14.4, Y.meet, -61), at('coffee', -6.6, Y.meet, -62.4),
  at('ammo', -15.6, Y.desk, -79.6), at('ammo', 15.6, Y.desk, -79.6), at('doshik', -5.2, Y.desk, -95.8), at('shawarma', 5.2, Y.desk, -95.8), at('energy', 0, Y.desk, -87.6),
  ...([['ammo', 3, 9], ['ammo', 1, 0], ['doshik', 4, 4], ['shawarma', 0, 7], ['ammo', 0, 10], ['doshik', 4, 7]] as const).map(([k, r, c]) => { const [x, y, z] = keyAt(r, c); return at(k, x, y, z); }),
];

