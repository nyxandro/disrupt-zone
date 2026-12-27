/** Настоящие куски стены от сильных ударов и голос материала под пулей. */
import type * as THREE from 'three';
import type { V3 } from '../../shared/protocol';
import type { World } from '../../shared/sim/world';
import type { AudioEngine, CrumbSound, Physics, Rubble } from '../contracts';
import { matterAt, type Bits } from '../fx/chips';
import type { WreckPhysics } from '../physics';
import type { AnyDebris } from '../physics/shapes';

const SOUND: Record<Bits, CrumbSound> = {
  tile: 'hitTile', plaster: 'hitPlaster', brick: 'hitStone', stone: 'hitStone', wood: 'hitWood', metal: 'hitMetal', gold: 'hitGold', electro: 'hitElectro', ice: 'hitIce', earth: 'hitEarth', cloth: 'hitCloth', pixel: 'hitPixel',
  plastic: 'hitPlastic', glass: 'hitIce', paper: 'hitCloth', leaf: 'hitCloth', feather: 'hitCloth',
};
/** Куски материала и сколько их на силу удара; own — красить цветом покрытия, иначе у куска свой. */
const CHUNK: Partial<Record<Bits, readonly { kind: AnyDebris; n: number; own: boolean }[]>> = {
  tile: [{ kind: 'tilePart', n: 3, own: true }], plaster: [{ kind: 'flake', n: 3, own: true }], brick: [{ kind: 'bricklet', n: 2.4, own: true }], stone: [{ kind: 'stone', n: 3, own: true }], wood: [{ kind: 'splinter', n: 3.4, own: true }],
  metal: [{ kind: 'scrap', n: 1.4, own: true }, { kind: 'bolt', n: 0.6, own: false }], gold: [{ kind: 'scrap', n: 1.2, own: true }, { kind: 'token', n: 1.4, own: false }], electro: [{ kind: 'board', n: 1.2, own: false }, { kind: 'chip', n: 1.4, own: false }], ice: [{ kind: 'icicle', n: 3.2, own: false }],
  earth: [{ kind: 'soil', n: 3.4, own: true }], cloth: [{ kind: 'rag', n: 0.8, own: true }, { kind: 'foam', n: 1, own: false }], pixel: [{ kind: 'cube', n: 3, own: true }],
};
/** На этой глубине из-под покрытия летит уже то, что под ним. */
const DEEP: Partial<Record<Bits, readonly { kind: AnyDebris; n: number }[]>> = { plaster: [{ kind: 'bricklet', n: 2.6 }], tile: [{ kind: 'stone', n: 1.6 }] };
const EXTRA: Record<string, readonly [AnyDebris, number]> = { bill: ['bill', 1.4], folder: ['folder', 0.8], key: ['key', 1.6], paper: ['paper', 0.7] };
const SPOT: V3 = [0.06, 0.06, 0.06];

export function rubble(o: { physics: Physics; audio: AudioEngine }, r: Rubble): void {
  const physics = o.physics as WreckPhysics, bits = r.bits as Bits, v: V3 = [r.n[0] * 1.9, 0.9 + r.n[1] * 1.6, r.n[2] * 1.9], size: V3 = r.power > 1 ? [0.14, 0.14, 0.14] : SPOT;
  if (r.chunks) {
    for (const { kind, n, own } of CHUNK[bits] ?? []) physics.crumbs(kind, r.p, v, chance(n * r.power * 0.8), size, { colors: own ? r.colors : undefined, wall: true });
    if (r.power > 1) for (const { kind, n } of DEEP[bits] ?? []) physics.crumbs(kind, r.p, v, chance(n * (r.power - 1)), size, { wall: true });
    const more = r.extra ? EXTRA[r.extra] : undefined; if (more) physics.crumbs(more[0], r.p, v, chance(more[1] * r.power), SPOT, { wall: true });
  }
  if (r.power > 1) { o.audio.play('crumble', { at: r.p, vol: r.power > 2 ? 1 : 0.7, pitch: bits === 'metal' || bits === 'gold' ? 1.4 : bits === 'earth' || bits === 'cloth' ? 0.75 : 1 }); o.audio.play(SOUND[bits], { at: r.p, vol: 0.8, pitch: 0.75 }); }
}
const chance = (n: number) => Math.floor(n + Math.random());

/** Чем звучит удар пули, прилетевшей из from в at. Мир за это время мог измениться: спрашиваем сразу, а не когда долетит. */
export function hitSound(world: World, from: THREE.Vector3, at: V3): CrumbSound | null {
  const dx = at[0] - from.x, dy = at[1] - from.y, dz = at[2] - from.z, l = Math.hypot(dx, dy, dz);
  if (l < 1e-3) return null;
  const h = world.ray(at[0] - (dx / l) * 0.15, at[1] - (dy / l) * 0.15, at[2] - (dz / l) * 0.15, dx / l, dy / l, dz / l, 0.3, true);
  return h ? SOUND[matterAt(world, h.box, at[0], at[1], at[2], h.nx, h.ny, h.nz).bits] : null;
}
