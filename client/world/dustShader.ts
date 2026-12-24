/**
 * Дорисовка покрытий «de_bug2» в шейдере: по мировым координатам, поэтому большие плоскости не выглядят обоями.
 * Ряды кладки сдвинуты каждый по-своему, штукатурка рваными пятнами открывает камень, на брусчатку намело песка,
 * по стенам идут потёки, верх выгорел, вдали всё слегка тонет в тёплой дымке (герои в ней не тонут и отделяются от стен).
 */
import * as THREE from 'three';
import { shadeWithoutMap } from './dustShade';
import { DUST_ROWS, DUST_SKINS, type DustSkin } from './skins/dust';
import { skinMaterial } from './surfaces';

const N = 256;
let noise: THREE.DataTexture | undefined;
/** Бесшовный шум: R — крупные пятна, G — средние, B — мелкие, A — крупные другие. Значения растянуты на весь диапазон. */
function noiseTexture(): THREE.DataTexture {
  if (noise) return noise;
  const data = new Uint8Array(N * N * 4);
  const layer = (channel: number, cells: number, octaves: number, seed: number) => {
    const out = new Float32Array(N * N); let amp = 1;
    for (let o = 0; o < octaves; o++, amp *= 0.55) {
      const c = cells << o; if (c > N) break;
      const v = new Float32Array(c * c); let s = (seed + o * 7919) >>> 0;
      for (let i = 0; i < v.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; v[i] = s / 4294967296; }
      const st = c / N;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x * st, fy = y * st, x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = (x0 + 1) % c, y1 = (y0 + 1) % c;
        let a = fx - x0, b = fy - y0; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        out[x + y * N] += amp * ((v[x0 + y0 * c] * (1 - a) + v[x1 + y0 * c] * a) * (1 - b) + (v[x0 + y1 * c] * (1 - a) + v[x1 + y1 * c] * a) * b);
      }
    }
    let lo = Infinity, hi = -Infinity; for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < out.length; i++) data[i * 4 + channel] = ((out[i] - lo) / (hi - lo)) * 255;
  };
  layer(0, 4, 5, 11); layer(1, 8, 5, 23); layer(2, 32, 3, 37); layer(3, 4, 4, 59);
  noise = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.magFilter = THREE.LinearFilter; noise.minFilter = THREE.LinearMipmapLinearFilter; noise.generateMipmaps = true; noise.anisotropy = 4; noise.needsUpdate = true;
  return noise;
}

const HEAD = /* glsl */ `
uniform sampler2D dzNoise; uniform sampler2D dzUnder;
varying vec3 vDW; varying vec3 vDN;
float dzHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
/** Координаты вдоль стены и по высоте; у пола — x и z. */
vec2 dzPlane() { vec3 a = abs(vDN); return a.y > 0.6 ? vDW.xz : a.x > a.z ? vDW.zy : vDW.xy; }
float dzSide() { vec3 a = abs(vDN); return a.y > 0.6 ? 0.0 : floor((a.x > a.z ? vDW.x : vDW.z) + 0.137) * 3.1; }
vec4 dzCourse(sampler2D t, vec2 uv, vec2 gx, vec2 gy, float rows, float key) { uv.x += dzHash(floor(uv.y * rows) + key); return texture2DGradEXT(t, uv, gx, gy); }
`;
/** Общая для стен крупная жизнь: разнотон, потёки, выгоревший верх. */
const WALL = /* glsl */ `
  float mid = texture2D(dzNoise, p / 7.0 + 0.37).g, run = texture2D(dzNoise, vec2(p.x / 2.3, p.y / 40.0) + 0.61).b;
  c *= mix(vec3(0.84, 0.82, 0.84), vec3(1.13, 1.12, 1.08), clamp(big.r * 0.65 + mid * 0.5 - 0.08, 0.0, 1.0));
  c *= 1.0 - 0.26 * smoothstep(0.58, 0.86, run) * smoothstep(0.42, 0.75, big.a + 0.05 * vDW.y - 0.1);
  float sun = smoothstep(2.4, 6.5, vDW.y + (mid - 0.5) * 2.0);
  c = mix(c, mix(vec3(dot(c, vec3(0.3, 0.5, 0.2))), vec3(0.72, 0.53, 0.32), 0.62) * 1.12, sun * 0.34);
`;
const BODY: Record<string, string> = {
  blocks: `vec2 p = dzPlane(); vec4 big = texture2D(dzNoise, p / 15.0); vec3 c = dzCourse(map, vMapUv, dFdx(vMapUv), dFdy(vMapUv), ROWS, dzSide()).rgb;\n${WALL}`,
  /** Тоннели: пол — те же плиты, занесённые песком. */
  tunnel: /* glsl */ `
  vec2 p = dzPlane(); vec3 c = dzCourse(map, vMapUv, dFdx(vMapUv), dFdy(vMapUv), ROWS, dzSide()).rgb;
  c *= mix(vec3(0.84, 0.84, 0.88), vec3(1.14, 1.12, 1.08), clamp(texture2D(dzNoise, p / 19.0).r * 0.65 + texture2D(dzNoise, p / 5.0 + 0.37).g * 0.5 - 0.08, 0.0, 1.0));
  c *= 1.0 - 0.22 * smoothstep(0.58, 0.86, texture2D(dzNoise, vec2(p.x / 2.3, p.y / 40.0) + 0.61).b) * smoothstep(0.4, 0.7, texture2D(dzNoise, p / 9.0 + 0.19).a) * step(abs(vDN.y), 0.5);
  float drift = texture2D(dzNoise, p / 13.0 + 0.7).a * 0.6 + texture2D(dzNoise, p / 3.3).g * 0.4 + (texture2D(dzNoise, p / 1.7).b - 0.5) * 0.12;
  vec3 dust = texture2D(dzUnder, p / 4.0).rgb;
  c = mix(c, mix(vec3(dot(dust, vec3(0.33))), dust, 0.72) * 0.96, step(0.5, vDN.y) * mix(0.24, 0.92, smoothstep(0.47, 0.64, drift)));`,
  plaster: /* glsl */ `
  vec2 p = dzPlane(); vec4 big = texture2D(dzNoise, p / 15.0); vec3 c = texture2D(map, vMapUv + big.rg * 0.5).rgb;
  ${WALL}
  // Там, где штукатурка отвалилась, видна кладка; край куска отбрасывает тень и ловит блик.
  vec2 q = p / 1.9, gx = dFdx(p), gy = dFdy(p);
  float rough = texture2D(dzNoise, q).g, here = texture2D(dzNoise, p / 8.5 + 0.13).a * 0.74 + rough * 0.26 + 0.06 * smoothstep(1.4, 0.0, vDW.y);
  c *= 1.0 - 0.16 * smoothstep(HOLE - 0.05, HOLE, here);
  // Дорогая часть нужна только у самых пятен; внутри ветвления производные берём готовые.
  if (here > HOLE - 0.03) {
    float above = here + (texture2DGradEXT(dzNoise, q + vec2(0.0, 0.045 / 1.9), gx / 1.9, gy / 1.9).g - rough) * 0.30;
    float hole = smoothstep(HOLE, HOLE + 0.010, here), up = smoothstep(HOLE, HOLE + 0.010, above);
    vec3 under = dzCourse(dzUnder, p / 3.0, gx / 3.0, gy / 3.0, UROWS, dzSide()).rgb * vec3(1.14, 1.08, 1.00);
    c = mix(c * (1.0 + 0.30 * up * (1.0 - hole)), under * (1.0 - 0.45 * (1.0 - up)), hole);
  }`,
  sand: /* glsl */ `
  vec2 p = dzPlane(); vec4 n = texture2D(dzNoise, p / 19.0); float mid = texture2D(dzNoise, p / 5.3 + 0.41).g;
  // Два наложения одного рисунка под разным углом: клетка повтора не видна.
  mat2 turn = mat2(0.66, 0.50, -0.50, 0.66); vec2 gx = dFdx(vMapUv), gy = dFdy(vMapUv); float k = smoothstep(0.44, 0.56, mid);
  vec3 c = vec3(0.0);
  if (k < 1.0) c += texture2DGradEXT(map, vMapUv, gx, gy).rgb * (1.0 - k);
  if (k > 0.0) c += texture2DGradEXT(map, turn * vMapUv + 0.27, turn * gx, turn * gy).rgb * k;
  c *= mix(vec3(0.83, 0.79, 0.76), vec3(1.10, 1.09, 1.05), clamp(n.r * 0.9 + mid * 0.35 - 0.12, 0.0, 1.0));`,
  cobble: /* glsl */ `
  vec2 p = dzPlane(); vec4 n = texture2D(dzNoise, p / 15.0); float mid = texture2D(dzNoise, p / 4.1 + 0.41).g, fine = texture2D(dzNoise, p / 2.3).b;
  vec3 c = dzCourse(map, vMapUv, dFdx(vMapUv), dFdy(vMapUv), ROWS, 0.0).rgb;
  c *= mix(vec3(0.84, 0.82, 0.82), vec3(1.10, 1.08, 1.05), n.r);
  // Песок сперва забивает швы, потом накрывает камни целиком.
  float drift = n.a * 0.62 + mid * 0.38, seam = 1.0 - smoothstep(0.10, 0.34, c.r);
  float over = smoothstep(0.52, 0.66, drift + seam * 0.18 + (fine - 0.5) * 0.12);
  c = mix(c, texture2D(dzUnder, p / 4.0).rgb * 0.97, over);`,
  plain: /* glsl */ `
  vec2 p = dzPlane(); vec3 c = texture2D(map, vMapUv).rgb;
  c *= mix(vec3(0.84, 0.82, 0.82), vec3(1.12, 1.10, 1.07), clamp(texture2D(dzNoise, p / 13.0).r * 0.7 + texture2D(dzNoise, p / 3.7 + 0.3).g * 0.45 - 0.08, 0.0, 1.0));`,
};
/** Дымка дальнего плана: цвет линейный, до тонового отображения. */
const HAZE = `outgoingLight = mix(outgoingLight, vec3(0.80, 0.68, 0.50), 0.30 * smoothstep(16.0, 95.0, length(vViewPosition)));\n#include <opaque_fragment>`;

interface Kind { body: keyof typeof BODY; defines?: Record<string, string>; under?: DustSkin }
const f = (v: number) => v.toFixed(3);
const rowsOf = (s: DustSkin) => { const n = DUST_ROWS[s]; if (!n) throw new Error(`DUST_ROWS_MISSING: у материала «${s}» не задано число рядов кладки`); return f(n); };
const KINDS: Record<DustSkin, Kind> = {
  sandGround: { body: 'sand' }, dustRoof: { body: 'sand' },
  cobble: { body: 'cobble', defines: { ROWS: rowsOf('cobble') }, under: 'sandGround' },
  sandstone: { body: 'blocks', defines: { ROWS: rowsOf('sandstone') } },
  sandDark: { body: 'blocks', defines: { ROWS: rowsOf('sandDark') } },
  tunnelStone: { body: 'tunnel', defines: { ROWS: rowsOf('tunnelStone') }, under: 'sandGround' },
  sandPlaster: { body: 'plaster', defines: { HOLE: f(0.66), UROWS: rowsOf('sandDark') }, under: 'sandDark' },
  oldWood: { body: 'plain' }, blueDoor: { body: 'plain' }, stoneTrim: { body: 'plain' }, stoneTop: { body: 'plain' },
};

/** Общие материалы стен создаёт surfaces; здесь к ним один раз добавляется дорисовка — до первого кадра карты. */
export function dressDustSkins(): void {
  for (const id of Object.keys(DUST_SKINS) as DustSkin[]) {
    const m = skinMaterial(id) as THREE.MeshLambertMaterial;
    if (m.userData.dressed) continue;
    m.userData.dressed = true;
    const k = KINDS[id], under = k.under ? (skinMaterial(k.under) as THREE.MeshLambertMaterial).map : null;
    m.defines = { ...m.defines, ...k.defines };
    m.onBeforeCompile = (s) => {
      s.uniforms.dzNoise = { value: noiseTexture() }; s.uniforms.dzUnder = { value: under };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDW; varying vec3 vDN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDW = (modelMatrix * vec4(position, 1.0)).xyz; vDN = mat3(modelMatrix) * normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <map_pars_fragment>', `#include <map_pars_fragment>\n${HEAD}`)
        .replace('#include <map_fragment>', `{\n${BODY[k.body]}\ndiffuseColor.rgb *= c;\n}`).replace('#include <opaque_fragment>', HAZE);
      shadeWithoutMap(s);
    };
    m.customProgramCacheKey = () => `dz-dust-${k.body}`;
    m.needsUpdate = true;
  }
}
