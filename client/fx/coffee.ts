/** Взрыв кружки кофе: вспышка, фонтан кофе, веер звёзд и огромная клякса на всём, что рядом. */
import * as THREE from 'three';
import type { V3 } from '../../shared/protocol';
import { D, R, ground, hemi, many, rnd, type Ctx } from './ctx';
import type { Reach } from './cover';
import { F, type Style } from './particles';
import { C, S } from './styles';

const WARM = new THREE.Color('#ffb347');
/** Следы освещены комнатой, а она тёплая: без поправки кофе на полу рыжел. */
const LIT = new THREE.Color(0.76, 0.88, 0.95);
/** Докуда долетает волна кофе; клякса в упор — вдвое шире, а на соседних стенах — срез этого шара. */
const RADIUS = 1.3;
const LIFE = 24;
/** Кружка лопнула о тело: кофе летит дальше, на стену за спиной, и стекает на пол под ногами. */
const BODY_WALL = 2.2, FALL = 2.6;
/** Чуть перед стеной висят плакаты и телевизоры. */
const ON_WALL: Reach = { back: 0.02, front: 0.12, lift: 0.5 };
/** На полу смотрим поверх столов; ниже — на метр: стол, ступени и край антресоли клякса обтекает. */
const ON_FLOOR: Reach = { back: 1, front: 0.35, lift: 1.3 };
const UNDER: Reach = { back: FALL, front: 0, lift: 0.05 };
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const chord = (d: number) => 2 * Math.sqrt(Math.max(0, RADIUS * RADIUS - d * d));

/** Грани мира смотрят строго по осям; косая нормаль — кружка попала в игрока, и это направление, откуда она прилетела. */
const isFace = (n: V3) => Math.max(Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])) > 0.999;

interface Spot { x: number; y: number; z: number; nx: number; ny: number; nz: number }

/** Возвращает, какая доля кляксы нашла себе поверхность. */
function lay(c: Ctx, s: Spot, size: number, delay: number, reach: Reach): number {
  return c.decals.splat({ cell: Math.random() < 0.5 ? 'coffee0' : 'coffee1', ...s, w: size, h: size, life: LIFE, color: LIT, rough: 0.3, grow: 0.2, delay, runs: false, reach });
}

/** Разлить кофе по поверхностям вокруг. Возвращает главную лужу или null, если рядом пусто. */
function spill(c: Ctx, pt: V3, nn: V3, floor: number): Spot | null {
  const [nx, ny, nz] = nn, [x, y, z] = pt;
  let main: Spot | null = null;
  // Снаряд замирает в шаге от стены, на свой радиус раньше: ищем саму поверхность.
  const surface = isFace(nn), hit = surface ? c.world.ray(x + nx * 0.02, y + ny * 0.02, z + nz * 0.02, -nx, -ny, -nz, 0.3) : null;
  if (hit) {
    const t = hit.t - 0.02, s: Spot = { x: x - nx * t, y: y - ny * t, z: z - nz * t, nx, ny, nz };
    // Подтёки кладём первыми: их ровный верх прячется под кляксой.
    if (Math.abs(ny) < 0.5) c.decals.splat({ cell: 'coffeeRuns', ...s, y: s.y - 0.1, w: rnd(1.2, 1.5), h: rnd(1.3, 1.8), life: LIFE, color: LIT, rough: 0.3, grow: 2.6, delay: 0.1, runs: true, reach: ON_WALL });
    if (lay(c, s, RADIUS * rnd(1.85, 2.05), 0, ny > 0.5 ? ON_FLOOR : ON_WALL) > 0.22) main = s;
  }
  const caught = main !== null, cx = x + nx * 0.12, cy = y + ny * 0.12, cz = z + nz * 0.12, drop = cy - floor;
  if (!(caught && ny > 0.5) && drop < FALL) {
    const s: Spot = { x: x + nx * 0.4, y: cy, z: z + nz * 0.4, nx: 0, ny: 1, nz: 0 };
    const laid = lay(c, s, caught ? Math.max(1.3, chord(drop)) : RADIUS * 1.75, Math.sqrt(Math.max(0, drop) / 7), UNDER);
    if (laid > 0 && !main) main = { ...s, y: floor };
  }
  const walls = SIDES.flatMap(([dx, dz]) => {
    // Свою же стену и то, что перед ней, пропускаем: там уже главная клякса.
    if (surface && Math.abs(dx * nx + dz * nz) > 0.5) return [];
    // Кружка попала в игрока, узкий торец или стул — кофе долетает до стен подальше.
    const on = caught ? -1 : surface ? 1 : -(dx * nx + dz * nz), h = c.world.ray(cx, cy, cz, dx, 0, dz, on > 0.6 ? BODY_WALL : RADIUS * 0.85);
    return h ? [{ dx, dz, t: h.t, size: on > 0.6 ? RADIUS * 1.7 : chord(h.t) }] : [];
  }).sort((a, b) => a.t - b.t).slice(0, c.amount < 0.5 ? 1 : 2);
  for (const w of walls) lay(c, { x: cx + w.dx * w.t, y: cy, z: cz + w.dz * w.t, nx: -w.dx, ny: 0, nz: -w.dz }, w.size, w.t * 0.1, ON_WALL);
  return main;
}

export function mugBlast(c: Ctx, pt: V3, nn: V3): void {
  const p = c.p, [nx, ny, nz] = nn, x = pt[0] + nx * 0.25, y = pt[1] + ny * 0.25, z = pt[2] + nz * 0.25;
  const floor = ground(c, x, y, z), dist = Math.hypot(c.cam.x - x, c.cam.y - y, c.cam.z - z);
  // Вблизи вспышка не должна закрывать весь экран, а через весь опенспейс всё чуть крупнее, чтобы читалось.
  const near = Math.min(1, 0.4 + dist / 7), far = Math.min(1.5, Math.max(1, dist / 11));
  const tint = (o: number, k: readonly [number, number, number]) => p.tint(o, k[0], k[1], k[2]);
  const fly = (s: Style, count: number, along: number, side: number, up = 0, scale = 1) => {
    for (let i = many(c, count); i > 0; i--) { hemi(nx, ny, nz, rnd(0.25, 1) * along, rnd(0.35, 1) * side); p.emit(s, x + D.x * 0.03, y + D.y * 0.03, z + D.z * 0.03, D.x, D.y + rnd(0.3, 1) * up, D.z, scale); }
  };
  // Крупное подтягиваем к зрителю: пол и стена срезали бы половину вспышки ровной линией.
  const front = (o: number, pull: number) => { p.data[o + F.PULL] = pull; return o; };
  const main = spill(c, pt, nn, floor);

  tint(front(p.emit(S.glowSlow, x, y, z, 0, 0, 0, 3.4 * near, 0.55), 0.8), C.orange);
  p.flat(S.coffeeWave, pt[0] + nx * 0.06, pt[1] + ny * 0.06, pt[2] + nz * 0.06, nx, ny, nz);
  tint(p.emit(S.boom, x, y, z, 0, 0, 0, 3.1 * near * far), C.yellow); tint(p.emit(S.boom, x, y, z, 0, 0, 0, 1.9 * near * far), C.hot);
  tint(front(p.emit(S.flare, x, y, z, 0, 0, 0, 4.4 * near * far), 1), C.hot);
  tint(p.flat(S.shockFlat, x, y, z, nx, ny, nz, 4.6), C.gold); tint(front(p.delay(p.emit(S.shock, x, y, z, 0, 0, 0, 3.4, 0.7), 0.03), 1), C.white);
  // Венец: три кляксы друг за другом вылетают из стены на зрителя
  for (let i = 0; i < 3; i++) p.delay(p.emit(S.coffeeSplash, x + nx * i * 0.25, y + ny * i * 0.25, z + nz * i * 0.25, nx * 2 + R(0.6), ny * 2 + 0.5, nz * 2 + R(0.6), (2.3 - i * 0.5) * near), i * 0.035);
  fly(S.coffeeGlob, 15, 4.2, 4.2, 3); fly(S.coffeeJet, 18, 6.5, 6.5, 2.5); fly(S.coffeeDrop, 34, 5, 5.5, 3.2, 1.5);
  fly(S.starFly, 8 / c.amount + 9, 3.6, 7, 4.2, far); fly(S.sparkFar, 32, 8, 10, 3, far); fly(S.star, 5, 2.4, 3, 2.4, 1.5 * far);
  // Надпись держим ниже потолка: иначе издалека её закрывает край антресоли. Над игроком — выше: под ней может всплыть «УВОЛЕН».
  const word = 2 * near * far, roof = c.world.ray(x, y, z, 0, 1, 0, 3);
  p.delay(p.emit(S.boomWord, x + nx * 0.5, Math.min(y + (isFace(nn) ? 0.3 + (ny + 0.6) * near : 1.3), roof ? y + roof.t - word * 0.4 : Infinity), z + nz * 0.5, 0, 0.5, 0, word), 0.05);
  c.lights.flash(x + nx * 0.6, y + ny * 0.6 + 0.2, z + nz * 0.6, WARM, 30 * near, 0.35, 11);
  if (!main) return;
  // Лужа горячая: парит ещё пару секунд
  for (let i = many(c, 11); i > 0; i--) p.delay(p.emit(S.coffeeSteam, main.x + main.nx * 0.15 + R(0.7) * (1 - Math.abs(main.nx)), main.y + 0.1 + R(0.5) * (1 - Math.abs(main.ny)), main.z + main.nz * 0.15 + R(0.7) * (1 - Math.abs(main.nz)), main.nx * 0.3, rnd(0.1, 0.4), main.nz * 0.3), rnd(0.25, 2.4));
}
