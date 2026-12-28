/**
 * Ветер. Листья и бельё качает вершинный шейдер, поэтому геометрия остаётся неподвижной, склеивается с миром
 * и видна с любого расстояния. Сила качания зашита в целую часть u: uv переживает склейку, а свои атрибуты — нет.
 */
import * as THREE from 'three';
import type { Region } from './build';
import { onTick } from './paint';

const LEVELS = 16;
const time = { value: 0 };
onTick((t) => { time.value = t; });

/** Координата u с силой качания k (0 — закреплено, 1 — самый кончик). */
export const swayU = (u: number, k: number): number => Math.round(Math.min(1, Math.max(0, k)) * LEVELS) + Math.min(0.998, Math.max(0.002, u));

const PUSH = {
  // Перо пальмы: кивает и рыскает; фаза зависит от места, листья не машут строем
  leaf: 'float ph = wp.x * 1.1 + wp.z * 1.3; sw *= sw; transformed += vec3(sin(uWind * 1.25 + ph) * 0.13, sin(uWind * 1.9 + ph * 1.7) * 0.1 + sin(uWind * 5.1 + ph * 6.0) * 0.012, cos(uWind * 1.05 + ph * 0.8) * 0.13) * sw;',
  // Полотно гнётся поперёк себя: знак нормали убран, чтобы лицо и изнанка шли вместе
  cloth: 'float ph = wp.x * 1.9 + wp.z * 1.9; transformed += abs(normal) * vec3(1.0, 0.0, 1.0) * (sin(uWind * 1.7 + ph) * 0.05 + sin(uWind * 3.9 + ph * 2.3 + wp.y * 4.0) * 0.022) * sw;',
};

/** lift — просвет солнца сквозь лист или ткань. Он же оставляет материал собственным при склейке мира, поэтому нулём не бывает. */
export function swayRegion(map: THREE.Texture, kind: keyof typeof PUSH, o: { rough: number; lift: number; side: THREE.Side }): Region {
  const m = new THREE.MeshStandardMaterial({ map, roughness: o.rough, side: o.side, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: o.lift });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWind = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2(fract(uv.x), uv.y); vEmissiveMapUv = vMapUv;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float sw = floor(uv.x) / ${LEVELS}.0; vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz; ${PUSH[kind]} }`);
  };
  m.userData.sway = true;
  m.customProgramCacheKey = () => `dust-sway-${kind}`;
  return { mat: m, u0: 0, v0: 0, u1: 1, v1: 1 };
}
