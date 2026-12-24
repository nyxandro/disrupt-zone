/**
 * Один материал на моба: шероховатость, металл и свечение лежат в вершинах (attribute surf),
 * лужи, вспышка, растворение, заливка по высоте (багровое лицо, камень) и огонь — в юниформах. Программа шейдера общая на всех.
 */
import * as THREE from 'three';

export interface MobUniforms {
  uPee: { value: number }; uWet: { value: number }; uFlash: { value: number };
  /** Растворение: 1 — просвечивает, 2.6 — не осталось ничего. */
  uGhost: { value: number };
  uTime: { value: number };
  /** Цвет ободка. */
  uTeam: { value: THREE.Color };
  uPaint: { value: THREE.Color };
  /** Снизу, до какой высоты (в исходной позе), сила, свечение; свечение < 0 — красить всё, а не только кожу, с каменной крошкой. */
  uPaintK: { value: THREE.Vector4 };
  uBurn: { value: number };
}
export const mobUniforms = (rim: string): MobUniforms => ({
  uPee: { value: 0 }, uWet: { value: 0 }, uFlash: { value: 0 }, uGhost: { value: 0 }, uTime: { value: 0 }, uTeam: { value: new THREE.Color(rim) },
  uPaint: { value: new THREE.Color('#b3121d') }, uPaintK: { value: new THREE.Vector4() }, uBurn: { value: 0 },
});

const VERT_HEAD = `
attribute vec3 surf;
varying vec3 vSurf;
varying vec3 vRest;
`;
const FRAG_HEAD = `
varying vec3 vSurf;
varying vec3 vRest;
uniform float uPee, uWet, uFlash, uGhost, uTime;
uniform vec3 uTeam, uPaint;
uniform vec4 uPaintK;
uniform float uBurn;
float dzHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dzNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dzHash(i), dzHash(i + vec3(1,0,0)), f.x), mix(dzHash(i + vec3(0,1,0)), dzHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(dzHash(i + vec3(0,0,1)), dzHash(i + vec3(1,0,1)), f.x), mix(dzHash(i + vec3(0,1,1)), dzHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float dzPee = 0.0, dzWet = 0.0, dzPaint = 0.0;
`;
// Решётка Байера 4×4: просвечивание без сортировки и смены программы.
const GHOST = `
if (uGhost > 0.0) {
  ivec2 gp = ivec2(gl_FragCoord.xy) & 3;
  int gb = (gp.x ^ gp.y) * 2 + (gp.y & 1); gb = gb * 2 + (((gp.x ^ gp.y) >> 1) + ((gp.y >> 1) & 1));
  float scan = 0.5 + 0.5 * sin(vRest.y * 38.0 - uTime * 7.0);
  if (float(gb & 15) / 16.0 < uGhost * (0.4 + 0.22 * scan)) discard;
}
`;
const LIQUID = `
if (uPee > 0.002 || uWet > 0.002) {
  float streak = dzNoise(vec3(vRest.x * 21.0, vRest.y * 2.6 + uTime * 0.22, vRest.z * 21.0));
  float blot = dzNoise(vRest * vec3(6.0, 5.0, 6.0) + 3.7);
  float field = streak * 0.58 + blot * 0.42 + (vRest.y - 0.95) * 0.1;
  // Стекло, глаза и светящиеся метки команды почти не заливает: лицо и цвет команды остаются читаемыми.
  float shed = mix(0.3, 1.0, step(0.205, vSurf.x)) * (1.0 - 0.85 * step(0.01, vSurf.z));
  dzPee = smoothstep(0.84 - uPee * 0.62, 0.9 - uPee * 0.58, field) * min(1.0, uPee * 4.0) * shed;
  float drops = smoothstep(0.62, 0.74, dzNoise(vRest * vec3(46.0, 30.0, 46.0) + vec3(0.0, uTime * 0.5, 0.0)));
  dzWet = max(uWet * 0.45 + drops * uWet * 0.55, dzPee);
  vec3 soaked = diffuseColor.rgb * vec3(0.42, 0.34, 0.02) + vec3(0.98, 0.64, 0.0) * (0.6 + 0.3 * blot);
  diffuseColor.rgb = mix(diffuseColor.rgb, soaked, dzPee * 0.93);
  diffuseColor.rgb *= 1.0 - 0.28 * uWet * (1.0 - dzPee);
}
`;
const ROUGH = `
float roughnessFactor = mix(vSurf.x, 0.1, clamp(dzWet * 0.9, 0.0, 1.0));
`;
const BUMP = `
if (dzWet > 0.0) {
  vec3 dpx = dFdx(vViewPosition), dpy = dFdy(vViewPosition);
  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
  float det = dot(dpx, r1);
  vec3 grad = sign(det) * (dFdx(dzWet) * r1 + dFdy(dzWet) * r2);
  normal = normalize(abs(det) * normal + 0.004 * grad);
}
`;
const EMIT = `
totalEmissiveRadiance += diffuseColor.rgb * vSurf.z;
float dzRim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.6);
totalEmissiveRadiance += (uTeam * 0.42 + vec3(0.05)) * dzRim * (1.0 + uGhost * 2.6);
`;

const PAINT = `
// Стекло (металл > 1.5): решётка вместо прозрачности — без сортировки и отдельного материала; косые блики сплошные.
if (vSurf.y > 1.5 && fract((vRest.x * 0.8 + vRest.y) * 4.0) < 0.84) { ivec2 gp = ivec2(gl_FragCoord.xy); if (((gp.x + gp.y * 2) & 3) != 0) discard; }
if (uPaintK.z > 0.001) {
  float edge = vRest.y + (dzNoise(vRest * vec3(11.0, 4.0, 11.0)) - 0.5) * 0.09;
  float skin = uPaintK.w < 0.0 ? 1.0 : step(0.21, vSurf.x) * step(vSurf.x, 0.56);
  dzPaint = smoothstep(uPaintK.y + 0.035, uPaintK.y - 0.035, edge) * step(uPaintK.x, vRest.y) * skin * uPaintK.z;
  float grit = uPaintK.w < 0.0 ? 0.45 + 0.75 * dzNoise(vRest * 23.0) - 0.5 * smoothstep(0.06, 0.0, abs(dzNoise(vRest * 7.0) - 0.5)) : 1.0;
  diffuseColor.rgb = mix(diffuseColor.rgb, uPaint * grit, dzPaint);
}
if (uBurn > 0.001) diffuseColor.rgb *= 1.0 - uBurn * (0.6 + 0.36 * smoothstep(0.25, 0.6, dzNoise(vRest * 9.0)));
`;
const EMIT_PAINT = `
totalEmissiveRadiance += uPaint * dzPaint * max(uPaintK.w, 0.0);
if (uBurn > 0.001) totalEmissiveRadiance += vec3(1.0, 0.2, 0.0) * uBurn * 1.5 * smoothstep(0.52, 0.82, dzNoise(vRest * vec3(8.0, 5.0, 8.0) - vec3(0.0, uTime * 2.4, 0.0)));
`;

/** Свой экземпляр на каждого моба: юниформы общие между его мешами. */
export function mobMaterial(map: THREE.Texture, u: MobUniforms): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, map });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <color_fragment>', `${GHOST}\n#include <color_fragment>\n${LIQUID}\n${PAINT}`)
      .replace('#include <roughnessmap_fragment>', ROUGH)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = step(vSurf.y, 1.5) * vSurf.y * (1.0 - dzPee);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${BUMP}`)
      .replace('#include <emissivemap_fragment>', `${EMIT}\n${EMIT_PAINT}`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.35), uFlash * 0.8);');
  };
  m.customProgramCacheKey = () => 'dz-mob';
  return m;
}
