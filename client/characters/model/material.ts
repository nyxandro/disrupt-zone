/**
 * Один материал на героя: шероховатость, металл, свечение и фактура лежат в вершинах,
 * лужи, вспышка и призрачность — в юниформах. Программа шейдера общая на всех героев.
 */
import * as THREE from 'three';
import { FABRIC, KIND } from './fabric';

export interface HeroUniforms {
  uPee: { value: number }; uWet: { value: number }; uFlash: { value: number }; uGhost: { value: number };
  uTime: { value: number }; uTeam: { value: THREE.Color };
}
export const heroUniforms = (team: string): HeroUniforms => ({
  uPee: { value: 0 }, uWet: { value: 0 }, uFlash: { value: 0 }, uGhost: { value: 0 }, uTime: { value: 0 }, uTeam: { value: new THREE.Color(team) },
});

/** surf — шероховатость, металл, свечение, номер фактуры; fab — метры по ткани, до шва, складки; aux — тень в углах, веер у сгиба; rest — место на теле. */
const VERT_HEAD = `
attribute vec4 surf;
attribute vec4 fab;
attribute vec2 aux;
attribute vec3 rest;
varying vec3 vSurf;
varying vec4 vFab;
varying vec2 vAux;
varying vec3 vRest;
flat varying int dzKind;
`;
const VERT_BODY = `
vSurf = surf.xyz; dzKind = int(surf.w + 0.5); vFab = fab; vAux = aux; vRest = rest;
`;
const FRAG_HEAD = `
varying vec3 vSurf;
varying vec4 vFab;
varying vec2 vAux;
varying vec3 vRest;
flat varying int dzKind;
uniform float uPee, uWet, uFlash, uGhost, uTime;
uniform vec3 uTeam;
float dzHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dzNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dzHash(i), dzHash(i + vec3(1,0,0)), f.x), mix(dzHash(i + vec3(0,1,0)), dzHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(dzHash(i + vec3(0,0,1)), dzHash(i + vec3(1,0,1)), f.x), mix(dzHash(i + vec3(0,1,1)), dzHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float dzPee = 0.0, dzWet = 0.0, dzHigh = 0.0, dzRough = 0.5;
${FABRIC}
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
const SURFACE = `
dzRough = vSurf.x;
if (KIND(${KIND.team})) diffuseColor.rgb *= uTeam;
if (KIND(${KIND.iris})) diffuseColor.rgb = dzIris(diffuseColor.rgb);
else if (KIND(${KIND.sclera})) {
  float vr = length(vFab.xy), va = atan(vFab.y, vFab.x), vein = dzN2(vec2(va * 7.0 + dzN2(vFab.xy * 9.0) * 1.6, vr * 3.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.5, 0.45), smoothstep(0.45, 1.0, vr) * (0.12 + 0.5 * smoothstep(0.08, 0.0, abs(vein - 0.5)))) * (1.0 - 0.32 * smoothstep(0.15, 0.75, vFab.y));
} else dzFabric(diffuseColor.rgb, dzRough, dzHigh);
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
float roughnessFactor = mix(dzRough, 0.1, clamp(dzWet * 0.9, 0.0, 1.0));
`;
const BUMP = `
{
  // Мокрая ткань липнет: рельеф мягче, зато капли выпуклые.
  float dzT = dzHigh * (1.0 - 0.6 * dzPee) + dzWet * 0.004;
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
  float det = dot(dpx, r1);
  vec3 grad = sign(det) * (dFdx(dzT) * r1 + dFdy(dzT) * r2);
  normal = normalize(abs(det) * normal - grad);
}
`;
/** Угловая тень, пушок по краю ткани и тёплая подсветка кожи изнутри. */
const SHADE = `
{
  float ao = 1.0 - vAux.x, edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  reflectedLight.indirectDiffuse *= mix(ao, 1.0, 0.12); reflectedLight.indirectSpecular *= ao * ao; reflectedLight.directDiffuse *= mix(1.0, ao, 0.62); reflectedLight.directSpecular *= ao;
  if (KIND(${KIND.skin})) { reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.15, 0.035, 0.015) * ao; reflectedLight.directDiffuse *= vec3(1.0, 0.965, 0.945); }
  else if (KIND(${KIND.knit}) || KIND(${KIND.rib}) || KIND(${KIND.fleece}) || KIND(${KIND.cord}) || KIND(${KIND.suit}) || KIND(${KIND.jersey})) reflectedLight.indirectDiffuse += diffuseColor.rgb * edge * edge * (0.34 * ao);
}
`;
const EMIT = `
totalEmissiveRadiance += diffuseColor.rgb * vSurf.z;
float dzRim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 4.2) * (KIND(${KIND.hair}) ? 0.35 : 1.0);
totalEmissiveRadiance += (uTeam * 0.27 + vec3(0.03)) * dzRim * (0.4 + 0.6 * clamp(dot(diffuseColor.rgb, vec3(0.6)), 0.0, 1.0)) * (1.0 - vAux.x * 0.8) * (1.0 + uGhost * 2.6);
`;

/** Свой экземпляр на каждого героя: юниформы общие между его мешами. glass — прозрачные линзы и роговица. */
export function heroMaterial(map: THREE.Texture | null, u: HeroUniforms, o: { glass?: boolean } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, map, transparent: o.glass ?? false, depthWrite: !o.glass, envMapIntensity: o.glass ? 2.2 : 1 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_BODY}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <color_fragment>', `${GHOST}\n#include <color_fragment>\n${SURFACE}\n${LIQUID}`)
      .replace('#include <roughnessmap_fragment>', ROUGH)
      .replace('#include <metalnessmap_fragment>', o.glass ? 'float metalnessFactor = 0.0;' : 'float metalnessFactor = vSurf.y * (1.0 - dzPee);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${BUMP}`)
      .replace('#include <emissivemap_fragment>', EMIT)
      .replace('#include <aomap_fragment>', SHADE)
      // У стекла прозрачность растёт к краю, а блики остаются плотными.
      .replace('#include <opaque_fragment>', `${o.glass ? 'float dzF = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0), dzS = dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.45)); diffuseColor.a = clamp(vSurf.y + dzF * 0.4 + dzS, 0.0, 1.0);' : ''}\n#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.35), uFlash * 0.8);`);
  };
  m.customProgramCacheKey = () => (o.glass ? 'dz-hero-glass' : 'dz-hero');
  return m;
}
