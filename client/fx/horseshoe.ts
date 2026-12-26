/** Дариолет: раскалённая подкова с клеймом «БАН» — вспышка из пасти, полёт, отпечаток на стене и штамп на забаненном. */
import * as THREE from 'three';
import { D, R, WHITE, ground, hemi, many, rnd, type Ctx } from './ctx';
import { F, SLAM, type Style } from './particles';
import { C, S } from './styles';

const EMBER = new THREE.Color('#ff8a3a');
/** Подкова должна успеть показаться, но попадание — дело решённое: дольше этого не летит даже через весь зал. */
const SPEED = 70, LONGEST = 0.24;
/** Сколько секунд она летит len метров. */
export const shoeTime = (len: number) => Math.min(LONGEST, len / SPEED);
/** Во сколько раз она разгоняется за полёт: медленный старт даёт рассмотреть её у самой пасти. */
const BOOST = 3.2;
/** Ближе этого к глазам начинается только собственный выстрел. */
const OWN = 1.3;
const tint = (c: Ctx, o: number, k: readonly [number, number, number]) => c.p.tint(o, k[0], k[1], k[2]);
/** Надписи издалека держатся крупнее, чем положено по расстоянию. */
const far = (c: Ctx, x: number, y: number, z: number) => Math.min(2.6, Math.max(0.8, 0.62 + Math.hypot(x - c.cam.x, y - c.cam.y, z - c.cam.z) * 0.062));

export function shoeMuzzle(c: Ctx, x: number, y: number, z: number, d: THREE.Vector3, right: THREE.Vector3, own: boolean): void {
  const p = c.p, k = own ? 0.5 : 1;
  tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, (own ? 0.46 : 0.72) * k), C.orange); tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, (own ? 0.24 : 0.4) * k), C.hot);
  tint(c, p.emit(S.flare, x, y, z, 0, 0, 0, (own ? 0.5 : 0.9) * k, 0.8), C.yellow); tint(c, p.emit(S.glow, x, y, z, 0, 0, 0, (own ? 1 : 1.5) * k, 0.6), C.orange);
  p.floor = -1e6;
  // Пар из обеих ноздрей: вбок и чуть вперёд
  for (const s of [-1, 1]) for (let i = many(c, own ? 5 : 6); i > 0; i--) {
    const v = rnd(0.8, 3.2) * (own ? 0.6 : 1);
    p.delay(p.emit(S.nostril, x + right.x * s * 0.03 - d.x * 0.05, y + 0.035, z + right.z * s * 0.03 - d.z * 0.05, right.x * s * v + d.x * v * 0.45, rnd(0.1, 0.6), right.z * s * v + d.z * v * 0.45, own ? 0.3 : 1, own ? 0.75 : 1), i * 0.018);
  }
  for (let i = many(c, own ? 7 : 11); i > 0; i--) p.emit(S.ember, x, y, z, d.x * rnd(3, 10) + R(2.4), d.y * rnd(3, 10) + R(2.4) + 0.6, d.z * rnd(3, 10) + R(2.4), own ? 0.55 : 1);
  if (Math.random() < 0.2) {
    if (own) p.emit(S.igogo, x + right.x * 0.17 + d.x * 0.5, y + 0.1, z + right.z * 0.17 + d.z * 0.5, right.x * 0.3, 0.35, right.z * 0.3, 0.42);
    else p.emit(S.igogo, x, y + 0.34, z, R(0.3), 1.1, R(0.3), 1.35 * far(c, x, y, z));
  }
  c.lights.flash(x, y, z, EMBER, own ? 9 : 22, 0.15, 8);
}

/** q — направление, len — длина пути. */
export function shoeTracer(c: Ctx, a: THREE.Vector3, b: THREE.Vector3, q: THREE.Vector3, len: number): void {
  const p = c.p, time = shoeTime(len), k = Math.log(BOOST) / time, v = (len * k) / (BOOST - 1), own = a.distanceTo(c.cam) < OWN;
  c.flights.add(b.x, b.y, b.z, time);
  p.segment(S.shoeLine, a.x, a.y, a.z, b.x, b.y, b.z);
  p.floor = -1e6;
  const fly = (s: Style, back: number) => { const o = p.emit(s, a.x - q.x * back, a.y - q.y * back, a.z - q.z * back, q.x * v, q.y * v, q.z * v); p.data[o + F.LIFE] = Math.max(0.03, time); p.data[o + F.DRAG] = -k; return o; };
  /** Когда подкова пройдёт t метров. */
  const when = (t: number) => Math.log(1 + (t * k) / v) / k;
  p.data[fly(S.shoeTail, 0.5) + F.STRETCH] = Math.min(S.shoeTail.stretch, time);
  fly(S.shoeHalo, 0);
  // Половина оборота за полёт: клеймо не размажется в кольцо
  p.data[fly(S.shoe, 0) + F.SPIN] = (Math.random() < 0.5 ? -1 : 1) * rnd(12, 17);
  // Дым и искры сыплются там, где подкова уже прошла. Свой дым реже: он висел бы прямо на линии прицела.
  for (let i = many(c, Math.min(own ? 4 : 14, len * (own ? 0.4 : 1.1))); i > 0; i--) { const t = rnd(own ? 0.12 : 0.04, own ? 0.6 : 0.95) * len; p.delay(p.emit(S.shoeSmoke, a.x + q.x * t, a.y + q.y * t, a.z + q.z * t, q.x * 1.5 + R(0.25), q.y * 1.5 + rnd(0, 0.4), q.z * 1.5 + R(0.25), own ? 0.75 : 1, own ? 0.45 : 1), when(t) + 0.015); }
  ground(c, b.x, b.y + 0.05, b.z);
  for (let i = many(c, Math.min(12, len * 0.9)); i > 0; i--) { const t = rnd(0.05, 0.97) * len; p.delay(p.emit(S.ember, a.x + q.x * t, a.y + q.y * t, a.z + q.z * t, q.x * rnd(3, 9) + R(1.6), q.y * 5 + R(1.6), q.z * rnd(3, 9) + R(1.6), 0.8), when(t)); }
}

/** Отскочившая подкова кувыркается и звенит по полу. */
function bounceShoe(c: Ctx, x: number, y: number, z: number, nx: number, ny: number, nz: number, speed: number, up: number, scale = 1): void {
  hemi(nx, ny, nz, speed * rnd(0.6, 1), speed * 0.45);
  const o = c.p.emit(S.shoeFly, x + nx * 0.05, y + ny * 0.05, z + nz * 0.05, D.x, D.y + up, D.z, scale);
  c.p.data[o + F.FLIP] = rnd(1.2, 2.2); c.p.data[o + F.FLOOR] += 0.1 * scale;
}

/** on — во что прилетело; none — пока подкова летела, предмет разбили: удар виден, а следу держаться не на чем. */
export function shoeImpact(c: Ctx, x: number, y: number, z: number, nx: number, ny: number, nz: number, on: 'wall' | 'glass' | 'none'): void {
  const p = c.p, ex = x + nx * 0.03, ey = y + ny * 0.03, ez = z + nz * 0.03;
  const fly = (s: Style, count: number, along: number, side: number, scale = 1) => { for (let i = many(c, count); i > 0; i--) { hemi(nx, ny, nz, rnd(0.3, 1) * along, rnd(0.2, 1) * side); p.emit(s, ex, ey, ez, D.x, D.y, D.z, scale); } };
  tint(c, p.emit(S.bang, ex, ey, ez, 0, 0, 0, 0.62), C.orange); tint(c, p.emit(S.glow, ex, ey, ez, 0, 0, 0, 0.8, 0.7), C.orange);
  fly(S.ember, 16, 5, 4, 1.1); fly(S.spark, 6, 4, 3); fly(S.dust, 3, 1.4, 0.8); fly(S.chunk, 3, 2.6, 1.6);
  bounceShoe(c, ex, ey, ez, nx, ny, nz, 2.6, 1.4);
  c.lights.flash(ex + nx * 0.5, ey + ny * 0.5, ez + nz * 0.5, EMBER, 6, 0.24, 6);
  if (on === 'none') return;
  if (on === 'glass') { c.decals.add('crackBig', x, y, z, nx, ny, nz, 0.46, 18, WHITE); return; }
  // На стене подкова держится почти ровно, иначе её не узнать; на полу — как упала.
  const flat = Math.abs(ny) > 0.9, turn = flat ? Math.random() * 6.28 : R(0.55);
  const size = c.decals.sizeOf(c.decals.add('shoeBurn', x, y, z, nx, ny, nz, rnd(0.36, 0.4), 22, WHITE, turn));
  // Жар лежит точно по ожогу и остывает. У пола рисунок частицы повёрнут относительно следа на четверть оборота.
  const o = p.flat(S.shoeGlow, x + nx * 0.016, y + ny * 0.016, z + nz * 0.016, nx, ny, nz, size);
  p.data[o + F.ROT] = flat ? turn - Math.PI / 2 : turn;
  for (let i = many(c, 9); i > 0; i--) p.delay(p.emit(S.shoeWisp, ex + R(size * 0.3) * (1 - Math.abs(nx)), ey + R(size * 0.3) * (1 - Math.abs(ny)), ez + R(size * 0.3) * (1 - Math.abs(nz)), nx * 0.35 + R(0.12), rnd(0.1, 0.35), nz * 0.35 + R(0.12)), i * 0.16 * rnd(0.7, 1.1));
}

/** Попадание в тело. d — туда, куда летела подкова: обратно ей и отскакивать. */
export function banHit(c: Ctx, x: number, y: number, z: number, dx: number, dy: number, dz: number, head: boolean, killed: boolean): void {
  const p = c.p, out = (s: Style, count: number, speed: number, up: number, scale = 1) => { for (let i = many(c, count); i > 0; i--) { hemi(-dx, -dy, -dz, rnd(0.2, 0.9) * speed, rnd(0.4, 1) * speed); p.emit(s, x, y, z, D.x, D.y + rnd(0.4, 1) * up, D.z, scale); } };
  // Смерть приходит отдельным событием в грудь: удар подковы к этому мигу уже показан.
  if (killed) return;
  const k = far(c, x, y, z);
  tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, head ? 1.15 : 0.75), C.orange); tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, head ? 0.65 : 0.42), C.hot);
  tint(c, p.emit(S.ring, x, y, z, 0, 0, 0, head ? 1.9 : 1.2), C.yellow);
  out(S.ember, head ? 24 : 15, 5.5, 2, 1.2); out(S.star, head ? 5 : 3, 3, 2.6); out(S.dust, 3, 1.4, 0.6);
  hemi(-dx, 0, -dz, 1, 0.6); bounceShoe(c, x, y, z, D.x, 0.35, D.z, head ? 3.2 : 2.6, 3, head ? 1.25 : 1.1);
  const up = head ? 0.7 : 0.62, bx = x - dx * 0.3, bz = z - dz * 0.3;
  if (head) {
    // За словом — вспышка-звезда: в голову банят торжественно
    p.emit(S.banBurst, bx + dx * 0.1, y + up, bz + dz * 0.1, 0, 0.5, 0, k);
    tint(c, p.emit(S.shock, x, y, z, 0, 0, 0, 2, 0.8), C.orange);
    out(S.twinkle, 7, 3, 1.6, 1.3);
  }
  p.emit(head ? S.banHot : S.ban, bx, y + up, bz, R(0.3), rnd(0.9, 1.2), R(0.3), k);
  c.lights.flash(x - dx * 0.3, y, z - dz * 0.3, EMBER, head ? 26 : 15, 0.24, 7);
}

/** Печать поверх забаненного. Свежее «БАН!» под ней убираем: два крика в одном месте не прочесть. */
export function banKill(c: Ctx, x: number, y: number, z: number): void {
  const p = c.p, k = far(c, x, y, z), top = y + 0.85 + k * 0.12;
  p.wipe('wBan', x, z, 1.8); p.wipe('wBanHot', x, z, 1.8);
  p.emit(S.banStamp, x, top, z, 0, 0, 0, k);
  tint(c, p.delay(p.emit(S.ring, x, top, z, 0, 0, 0, 2.6 * k), SLAM), C.red);
  for (let i = many(c, 12); i > 0; i--) { const t = (i / 12) * 6.28; p.delay(p.emit(S.ember, x + Math.cos(t) * 0.3, top, z + Math.sin(t) * 0.3, Math.cos(t) * 3.4, rnd(-0.6, 2), Math.sin(t) * 3.4, 1.1), SLAM); }
}
