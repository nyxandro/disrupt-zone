/**
 * Солнечные тени для низкого качества, где карта теней выключена: без них солнце светило бы в тоннели сквозь крышу.
 * Один раз считаем картинку «до какой высоты здесь тень» по столбам карты; в шейдере это одно чтение текстуры.
 */
import * as THREE from 'three';
import { DUST } from '../../shared/maps/dust';
import type { World } from '../../shared/sim/world';
import { DUST_SUN } from './dustSky';

const N = 512;
const { min: LO, max: HI } = DUST.bounds;
let mask: THREE.DataTexture | null = null;

export function prepareShade(world: World): void {
  if (mask) return;
  const W = HI[0] - LO[0], D = HI[2] - LO[2], tops = new Float32Array(N * N).fill(-99), b = world.b;
  const cell = (v: number, lo: number, size: number) => Math.min(N, Math.max(0, Math.ceil(((v - lo) / size) * N - 0.5)));
  for (let i = 0; i < world.count; i++) {
    if (world.clip[i] || world.glassOf[i] >= 0) continue;
    const o = i * 6, x1 = cell(b[o + 3], LO[0], W), z1 = cell(b[o + 5], LO[2], D);
    for (let z = cell(b[o + 2], LO[2], D); z < z1; z++) for (let x = cell(b[o], LO[0], W); x < x1; x++) { const k = x + z * N; if (tops[k] < b[o + 4]) tops[k] = b[o + 4]; }
  }
  const flat = Math.hypot(DUST_SUN.x, DUST_SUN.z), STEP = 0.16, drop = (DUST_SUN.y / flat) * STEP, sx = ((DUST_SUN.x / flat) * STEP * N) / W, sz = ((DUST_SUN.z / flat) * STEP * N) / D;
  let highest = -99; for (const v of tops) highest = Math.max(highest, v);
  const data = new Uint16Array(N * N);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    let h = tops[x + z * N];
    // Идём к солнцу: луч поднимается, и выше самой высокой крыши искать нечего.
    for (let t = 1; highest - t * drop > h; t++) { const u = Math.round(x + sx * t), v = Math.round(z + sz * t); if (u < 0 || v < 0 || u >= N || v >= N) break; const s = tops[u + v * N] - t * drop; if (s > h) h = s; }
    data[x + z * N] = THREE.DataUtils.toHalfFloat(h);
  }
  mask = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
  mask.minFilter = mask.magFilter = THREE.LinearFilter; mask.needsUpdate = true;
}

const n = (v: number) => v.toFixed(4);
type Shader = Parameters<THREE.Material['onBeforeCompile']>[0];
/** Встраивает тень в матовый материал с координатами мира в вершинах. При включённой карте теней ничего не меняет. */
export function shadeWithoutMap(s: Shader): void {
  if (!mask) throw new Error('DUST_SHADE_NOT_READY: тени песчаной карты запрошены до prepareShade');
  s.uniforms.dzTops = { value: mask };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW;')
    // Стену читаем чуть снаружи, иначе её накроет тень собственной крыши.
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSW = (modelMatrix * vec4(position, 1.0)).xyz + mat3(modelMatrix) * normal * vec3(0.22, 0.0, 0.22);');
  const light = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
    #ifndef USE_SHADOWMAP
      directLight.color *= smoothstep(-0.34, -0.06, vSW.y - texture2D(dzTops, (vSW.xz - vec2(${n(LO[0])}, ${n(LO[2])})) / vec2(${n(HI[0] - LO[0])}, ${n(HI[2] - LO[2])})).r);
    #endif`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW; uniform sampler2D dzTops;').replace('#include <lights_fragment_begin>', light);
}
