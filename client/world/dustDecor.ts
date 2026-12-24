/** Украшения «de_bug2», привязанные к планировке вычислением: зубцы и бортики крыш, брёвна, наметённый песок, верёвки, краска. */
import * as THREE from 'three';
import { DUST } from '../../shared/maps/dust';
import { createBaker } from './bake';
import { solidsOf } from './occlude';
import { Forge, hash, Site, wave, type Edge } from './dustForge';
import { DUST_BAKE } from './dustLight';
import { marks } from './dustMarks';
import { ropes } from './dustRopes';
import { prepareShade } from './dustShade';
import { dressDustSkins } from './dustShader';
import { DUST_TIME } from './dustSky';
import type { Decor } from './looks/types';

const RAYS = 9;
/** Каменные дома венчают ступенчатые зубцы, оштукатуренные — гладкий бортик; из штукатурки торчат балки перекрытий. */
function crowns(site: Site, edges: readonly Edge[], stone: Forge, plaster: Forge, wood: Forge) {
  const slab = (f: Forge, e: Edge, s0: number, s1: number, y0: number, y1: number, out: number, inn: number) => { const p = Site.at(e, s0, y0, out), q = Site.at(e, s1, y1, -inn); f.box(Math.min(p[0], q[0]), y0, Math.min(p[2], q[2]), Math.max(p[0], q[0]), y1, Math.max(p[2], q[2])); };
  for (const [i, e] of edges.entries()) {
    const L = e.b - e.a;
    if (e.mat === 'sandstone') {
      const n = Math.max(1, Math.round(L / 1.3)), step = L / n;
      for (let k = 0; k < n; k++) {
        const c = e.a + (k + 0.5) * step, w = Math.min(0.42, step * 0.34); if (hash(i * 3.1, k) < 0.07) continue; // один-другой зубец отвалился
        slab(stone, e, c - w, c + w, e.top, e.top + 0.34, 0.04, 0.32); slab(stone, e, c - w * 0.52, c + w * 0.52, e.top + 0.34, e.top + 0.64, 0.04, 0.32);
      }
    } else if (e.mat === 'sandPlaster') {
      slab(plaster, e, e.a, e.b, e.top, e.top + 0.3, 0.02, 0.26);
      const n = Math.floor((L - 0.6) / 1.15), d = Site.normal(e);
      for (let k = 0; k <= n; k++) { const s = (e.a + e.b) / 2 + (k - n / 2) * 1.15, p = Site.at(e, s, e.top - 0.56 + (hash(i, k) - 0.5) * 0.05, -0.05); if (!site.covered(p, d, 0.1, 0.1)) wood.log(p[0], p[1], p[2], d[0], d[2], 0.42 + hash(k, i) * 0.16, 0.085); }
    }
  }
}

/** Песок у подножия стен и языки песка на краях брусчатки: тот же рисунок в тех же мировых координатах, шва не видно. */
function drifts(site: Site, sand: Forge) {
  const STEP = 0.5;
  for (const [i, f] of site.boxes.entries()) {
    if (f.mat !== 'sandGround' && f.mat !== 'cobble') continue;
    const y = f.max[1];
    for (const axis of ['x', 'z'] as const) for (const n of [1, -1] as const) {
      const l = axis === 'x' ? 0 : 2, t = axis === 'x' ? 2 : 0, a = f.min[l], b = f.max[l], face = n > 0 ? f.min[t] : f.max[t], count = Math.max(1, Math.round((b - a) / STEP)), h = (b - a) / count, seed = axis === 'x' ? 3 : 8;
      const at = (s: number, out: number): [number, number] => (axis === 'x' ? [s, face + n * out] : [face + n * out, s]);
      const wide = Math.min(f.max[0] - f.min[0], f.max[2] - f.min[2]) > 1.6, height = (s: number) => Math.max(0, wave(s + face * 3.7, 1.9, seed) - 0.34) * 0.42;
      let prev: number[] | null = null, tongue: number[] | null = null;
      for (let k = 0; k <= count; k++) {
        const s = a + h * k, probe = Math.min(b - 0.03, Math.max(a + 0.03, s)), [ox, oz] = at(probe, -0.05), [ix, iz] = at(probe, 0.05);
        const wall = site.solid(ox, y + 0.06, oz, true) && site.solid(ox, y + 0.9, oz, true) && !site.solid(ix, y + 0.06, iz, true);
        const H = wall ? height(s) : 0;
        if (wall) {
          const W = 0.16 + H * 2.6, ring = [[0, H], [W * 0.42, H * 0.4], [W, -0.012]].map(([o, dy], q) => { const [x, z] = at(s, o), up = [0.72, 0.86, 1][q], side = Math.sqrt(1 - up * up) * n; return sand.vert(x, y + dy, z, axis === 'z' ? side : 0, up, axis === 'x' ? side : 0); });
          if (prev) for (let q = 0; q < 2; q++) { const [p0, p1, r0, r1] = [prev[q], prev[q + 1], ring[q], ring[q + 1]]; if ((axis === 'x') === n > 0) { sand.tri(p0, p1, r1); sand.tri(p0, r1, r0); } else { sand.tri(p0, r1, p1); sand.tri(p0, r0, r1); } }
          prev = ring;
        } else prev = null;
        // Край брусчатки на ровном месте: песок заходит на камни неровными языками.
        if (f.mat === 'cobble' && wide && !site.solid(ox, y + 0.05, oz, true) && site.solid(ox, y - 0.05, oz, true)) {
          const W = 0.2 + wave(s + i * 5.1, 1.6, seed) ** 2 * 1.1 + wave(s, 0.55, seed + 1) * 0.28, pair = [-0.05, W].map((o) => { const [x, z] = at(s, o); return sand.vert(x, y + 0.012, z, 0, 1, 0); });
          if (tongue) { const [p0, p1, r0, r1] = [tongue[0], tongue[1], pair[0], pair[1]]; if ((axis === 'x') === n > 0) { sand.tri(p0, p1, r1); sand.tri(p0, r1, r0); } else { sand.tri(p0, r1, p1); sand.tri(p0, r0, r1); } }
          tongue = pair;
        } else tongue = null;
      }
    }
  }
}

export function dustDecor(): Decor {
  const site = new Site(); prepareShade(site.world); dressDustSkins();
  const edges = site.edges(), baker = createBaker(DUST, solidsOf(site.world), RAYS, DUST_BAKE);
  const stone = new Forge('sandstone', baker), plaster = new Forge('sandPlaster', baker), wood = new Forge('oldWood', baker), sand = new Forge('sandGround', baker);
  crowns(site, edges, stone, plaster, wood); drifts(site, sand);
  const extra: THREE.Object3D[] = [stone.build('merlons', true), plaster.build('parapets', true), wood.build('logs', true), sand.build('drifts', false), ropes(site, edges), marks(site, baker)];
  return { statics: new THREE.Group(), extra, update: (_dt, t) => { DUST_TIME.value = t; } };
}
