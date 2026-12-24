/** Запекание стен отдельно от показа: задание — простые данные, поэтому считать его можно и на месте, и в фоновом потоке, пока игра строит остальное. */
import type { MapDef, SurfaceMat } from '../../shared/maps/types';
import type { World } from '../../shared/sim/world';
import type { Quality } from '../contracts';
import { createBaker, type BakeMap } from './bake';
import { buildBlocks, chunker, skinsOf, type BlockMesh, type SkinId, type SkinScale } from './blocks';
import type { MapLook } from './looks/types';
import type { Sides } from './skins/types';
import { solidsOf, type Solids } from './occlude';

export const RAYS: Record<Quality, number> = { low: 9, medium: 13, high: 16 };

export interface BakeJob {
  map: BakeMap; solids: Solids; rays: number; light: MapLook['bake']; step: number; cuts: MapLook['cuts'];
  scales: Map<SkinId, SkinScale>; sides: Map<SurfaceMat, Sides[SurfaceMat]>;
}

export function bakeJob(map: MapDef, world: World, quality: Quality, look: MapLook, sidesOf: (m: SurfaceMat) => Sides[SurfaceMat], scaleOf: (s: SkinId) => SkinScale): BakeJob {
  const sides = new Map<SurfaceMat, Sides[SurfaceMat]>(), scales = new Map<SkinId, SkinScale>();
  for (const { mat } of map.boxes) {
    if (sides.has(mat)) continue;
    sides.set(mat, sidesOf(mat));
    for (const s of skinsOf(mat, sides.get(mat))) { const { u, v } = scaleOf(s); scales.set(s, { u, v }); }
  }
  return { map: { boxes: map.boxes, lights: map.lights, bounds: map.bounds }, solids: solidsOf(world), rays: RAYS[quality], light: look.bake, step: look.bakeStep, cuts: look.cuts, scales, sides };
}

export function runBake(job: BakeJob): BlockMesh[] {
  const { map, scales, sides } = job;
  return buildBlocks(map, createBaker(map, job.solids, job.rays, job.light), (m) => sides.get(m), (s) => {
    const k = scales.get(s);
    if (!k) throw new Error(`BAKE_SCALE_MISSING: в задании нет размера покрытия «${s}»`);
    return k;
  }, job.step, chunker(job.cuts));
}

export type BakeReply = { id: number; blocks: BlockMesh[] } | { id: number; error: string };
let worker: Worker | null = null, count = 0;
const waiting = new Map<number, { done(b: BlockMesh[]): void; fail(e: Error): void }>();

/** Посчитать в фоновом потоке. Поток один на страницу: заказы бывают по одному на карту. */
export function bakeAside(job: BakeJob): Promise<BlockMesh[]> {
  if (!worker) {
    worker = new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<BakeReply>) => {
      const w = waiting.get(data.id);
      waiting.delete(data.id);
      if ('error' in data) w?.fail(new Error(`WORLD_BAKE_FAILED: свет карты не посчитан: ${data.error}`)); else w?.done(data.blocks);
    };
    worker.onerror = (e) => {
      for (const w of waiting.values()) w.fail(new Error(`WORLD_BAKE_FAILED: поток запекания остановился: ${e.message}`));
      waiting.clear(); worker?.terminate(); worker = null;
    };
  }
  const id = ++count;
  return new Promise((done, fail) => { waiting.set(id, { done, fail }); worker!.postMessage({ id, job }); });
}
