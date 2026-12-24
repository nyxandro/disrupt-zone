/**
 * Запечённый рассеянный свет: один раз при загрузке лучами по той же сетке блоков, что и у физики.
 * Результат — множитель цвета вершины: затенение углов и под столами, тёплый свет от окон, цветные пятна ламп.
 * Благодаря этому три десятка светильников видны на стенах, а живых источников — единицы.
 */
import { Color } from 'three';
import type { MapDef } from '../../shared/maps/types';
import type { MapLook } from './looks/types';
import { Occluders, type Solids } from './occlude';

export interface Baker {
  /** Свет в точке p на поверхности с нормалью n. */
  sample(px: number, py: number, pz: number, nx: number, ny: number, nz: number, out: Color): Color;
  rays: number;
}

/** Равномерно-косинусные направления полусферы вокруг +Z. */
function hemisphere(count: number): Float32Array {
  const d = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r2 = (i + 0.5) / count, a = i * 2.399963;
    const r = Math.sqrt(r2);
    d[i * 3] = r * Math.cos(a); d[i * 3 + 1] = r * Math.sin(a); d[i * 3 + 2] = Math.sqrt(1 - r2);
  }
  return d;
}

/** Дальность, на которой препятствие перестаёт затенять, м. */
const AO_FAR = 2.6;
const LAMP_GAIN = 0.062;

export type BakeMap = Pick<MapDef, 'boxes' | 'lights' | 'bounds'>;

export function createBaker(map: BakeMap, solids: Solids, rays: number, look: MapLook['bake']): Baker {
  const { sky: SKY, base: BASE, openSky } = look;
  const dirs = hemisphere(rays), solid = new Occluders(solids);
  const lights = map.lights.map((l) => ({ ...l, c: new Color(l.color) }));
  const isWindow = map.boxes.map((b) => b.mat === 'window');
  const baker: Baker = {
    rays: 0,
    sample(px, py, pz, nx, ny, nz, out) {
      const ox = px + nx * 0.02, oy = py + ny * 0.02, oz = pz + nz * 0.02;
      // Касательные к осевой нормали.
      const tx = Math.abs(nx) > 0.5 ? 0 : 1, tz = Math.abs(nx) > 0.5 ? 1 : 0;
      const bx = ny * tz, by = nz * tx - nx * tz, bz = -ny * tx;
      // Поворот набора лучей от точки к точке прячет полосы в шуме.
      const spin = ((Math.sin(px * 12.99 + py * 37.7 + pz * 78.2) * 43758.5) % 1) * Math.PI * 2;
      const cs = Math.cos(spin), sn = Math.sin(spin);
      let open = 0, sky = 0;
      for (let i = 0; i < rays; i++) {
        const a = dirs[i * 3] * cs - dirs[i * 3 + 1] * sn, b = dirs[i * 3] * sn + dirs[i * 3 + 1] * cs, c = dirs[i * 3 + 2];
        const dx = tx * a + bx * b + nx * c, dy = by * b + ny * c, dz = tz * a + bz * b + nz * c;
        baker.rays++;
        if (!solid.hit(ox, oy, oz, dx, dy, dz, 14)) { open++; sky += openSky; continue; }
        if (solid.box < isWindow.length && isWindow[solid.box]) { open++; sky += dy > -0.3 ? 1 : 0.4; continue; }
        const k = Math.min(1, solid.t / AO_FAR);
        open += k * (2 - k);
      }
      open /= rays; sky /= rays;
      // Потолок подсвечен отражением от пола; без этого он выглядит грязным.
      const amb = look.min + look.open * open + (ny < -0.5 ? 0.24 : 0) - (ny > 0.5 ? 0.06 : 0);
      out.setRGB(BASE.r * amb + SKY.r * sky, BASE.g * amb + SKY.g * sky, BASE.b * amb + SKY.b * sky);
      for (const l of lights) {
        const lx = l.x - ox, ly = l.y - oy, lz = l.z - oz;
        const d2 = lx * lx + ly * ly + lz * lz;
        if (d2 > l.distance * l.distance) continue;
        const d = Math.sqrt(d2), cos = (lx * nx + ly * ny + lz * nz) / d;
        if (cos <= 0.02) continue;
        baker.rays++;
        if (solid.hit(ox, oy, oz, lx / d, ly / d, lz / d, d)) continue;
        const fade = 1 - (d2 / (l.distance * l.distance)) ** 2;
        // Мягкое ядро вместо обратного квадрата: рядом с лампой стена не выгорает.
        const e = (l.intensity * LAMP_GAIN * cos * fade * fade * 6) / (6 + d2);
        out.r += l.c.r * e; out.g += l.c.g * e; out.b += l.c.b * e;
      }
      out.r = Math.min(out.r, 1.7); out.g = Math.min(out.g, 1.7); out.b = Math.min(out.b, 1.7);
      return out;
    },
  };
  return baker;
}
