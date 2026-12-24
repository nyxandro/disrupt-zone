/** Материал червя: один вызов на всё тело. Режимы деталей лежат в вершинах, настроение — в общих числах. */
import * as THREE from 'three';
import { wormAtlas, wormRect, type WormCell } from './art';

/** Режимы свечения детали: десятки — режим, остаток — сила. */
export const LIT = {
  /** Индикаторы: янтарь, в ярости красный. */ accent: 10,
  /** Экран с бегущим кодом: зелёный и янтарный. */ codeA: 20, codeB: 30,
  /** Глаз: картинку выбирает настроение. */ eye: 40,
  /** Нутро разъёма: горит, только когда открыт. */ plug: 50,
  /** Глотка. */ throat: 60,
  /** Кабель: по нему бегут импульсы, фаза лежит в шероховатости. */ cable: 70,
} as const;

const PARS = /* glsl */`
varying vec3 vMat; varying vec3 vRest; varying float vIceK, vBone;
uniform float uCut, uTime, uFlash, uIce, uHeat, uOpen, uGone, uWet, uPee, uFire, uBlue, uDim; uniform vec4 uEye, uCodeA, uCodeB;
float wh(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float wn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float n = 0.; for (int k = 0; k < 8; k++) { vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1)); vec3 w = mix(1. - f, f, o); n += wh(i + o) * w.x * w.y * w.z; } return n; }
`;
const COLOR = /* glsl */`
float mode = floor((vMat.z + .01) / 10.), power = max(0., vMat.z - mode * 10.), edge = 0.;
// Треугольники поперёк разрыва не рисуем.
if (vRest.z > uCut && abs(fract(vBone + .5) - .5) > .02) discard;
if (uGone > 0.) { float k = wh(floor(vRest * 5.)) - uGone * 1.1 + .05; if (k < 0.) discard; edge = 1. - smoothstep(0., .12, k); }
vec2 tuv = vMapUv;
if (mode == 2.) tuv = uCodeA.xy + uCodeA.zw * vec2(vMapUv.x, fract(vMapUv.y * .3 - floor(uTime * 9.) / 32. * (1. - uIce) + vRest.z * .137));
else if (mode == 3.) tuv = uCodeB.xy + uCodeB.zw * vec2(vMapUv.x, fract(vMapUv.y * .3 - floor(uTime * 7.) / 32. * (1. - uIce) + vRest.z * .211));
else if (mode == 4.) tuv = uEye.xy + uEye.zw * vMapUv;
vec4 decal = texture2D(map, tuv); decal.rgb = pow(decal.rgb / max(decal.a, .004), vec3(2.2));
diffuseColor.rgb = mix(vColor.rgb, decal.rgb, decal.a);
if ((mode == 2. || mode == 3.) && uBlue > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.01, .06, .7) + step(.8, wh(floor(vRest * 9.))) * .5, uBlue);
float rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.6);
// Грязь и подпалины: у техники 1987 года другой краски нет.
float grime = wn(vRest * vec3(1.6, 1.6, 2.3)); if (mode < 1.) diffuseColor.rgb *= .72 + .42 * smoothstep(.2, .75, grime);
// Иней садится пятнами, сперва на спину.
float cold = smoothstep(.0, .3, uIce * .84 - wn(vRest * vec3(1.7, 1.7, 1.1) + 5.) * 1.15 + vIceK) * step(.01, uIce); if (mode > 1. && mode < 6.) cold *= mode == 5. ? 0. : .35;
diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.), vec3(.55, .85, 1.25), step(.01, uIce) * uIce * .8), vec3(.55, .85, 1.), cold * (.42 + .4 * smoothstep(.55, .8, grime)));
float run = smoothstep(.45, .7, wn(vec3(vRest.x * 5., vRest.y * 1.4 + uTime * .5, vRest.z * 5.)));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .72, .02), uPee * run * .6); diffuseColor.rgb *= 1. - uWet * .22;
`;
const EMIT = /* glsl */`
float beat = .5 + .5 * sin(uTime * 7.);
if (mode == 0.) totalEmissiveRadiance += diffuseColor.rgb * power;
else if (mode == 1.) totalEmissiveRadiance += mix(vec3(1., .46, .05), vec3(1., .05, .03), uHeat) * power * (.35 + .65 * step(.35, fract(uTime * 1.3 + vRest.z * .37))) * (1. - cold * .6);
else if (mode == 2. || mode == 3.) totalEmissiveRadiance += diffuseColor.rgb * power * (.86 + .14 * sin(vRest.y * 60. + uTime * 8.));
else if (mode == 4.) totalEmissiveRadiance += diffuseColor.rgb * power;
else if (mode == 5.) { diffuseColor.rgb *= vec3(1., .72, .2); totalEmissiveRadiance += vec3(2.6, 1.15, .06) * (.25 + diffuseColor.g) * uOpen * (.75 + .6 * beat); }
else if (mode == 6.) totalEmissiveRadiance += mix(vec3(.75, .05, .22), vec3(2.6, .75, .1), uHeat) * power * (.55 + .45 * sin(vRest.z * 5. + uTime * 6.));
else if (mode == 7.) { float p = fract(vRest.z * .055 + uTime * .42 + vMat.x), hot = uHeat * smoothstep(.42, .78, wn(vRest * vec3(1.3, 1.3, .8) + vec3(0., 0., uTime * 1.2))); totalEmissiveRadiance += vColor.rgb * power * smoothstep(0., .05, p) * smoothstep(.22, .05, p) * 3.2 * (1. - cold); totalEmissiveRadiance += vec3(2.2, .42, .05) * hot; diffuseColor.rgb *= 1. - hot * .6; }
totalEmissiveRadiance += (diffuseColor.rgb * .75 + vec3(.05, .09, .2)) * rim * .5 + vec3(.06, .36, .7) * cold * (.08 + rim * .8);
totalEmissiveRadiance *= 1. - uDim;
totalEmissiveRadiance += vec3(1.5, .4, .05) * uHeat * smoothstep(.62, .8, grime) * .5 * (mode < 1. ? 1. : 0.) + vec3(uFlash) * .7 + vec3(.3, 1.6, 2.4) * edge;
totalEmissiveRadiance += vec3(2.4, .7, .08) * uFire * smoothstep(.5, .85, wn(vec3(vRest.x * 2., vRest.y * 2. - uTime * 3., vRest.z * 2.)));
`;
const num = (v = 0) => ({ value: v });
export interface WormUniforms { uTime: { value: number }; uFlash: { value: number }; uIce: { value: number }; uHeat: { value: number }; uOpen: { value: number }; uGone: { value: number }; uWet: { value: number }; uPee: { value: number }; uFire: { value: number }; uBlue: { value: number }; uDim: { value: number }; /** Ближе к хвосту, чем столько метров от носа, связки уже порваны. */ uCut: { value: number }; uEye: { value: THREE.Vector4 }; uCodeA: { value: THREE.Vector4 }; uCodeB: { value: THREE.Vector4 } }
export function wormSkin(): { m: THREE.MeshStandardMaterial; u: WormUniforms } {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: wormAtlas() });
  const u: WormUniforms = { uTime: num(), uFlash: num(), uIce: num(), uHeat: num(), uOpen: num(), uGone: num(), uWet: num(), uPee: num(), uFire: num(), uBlue: num(), uDim: num(), uCut: num(999), uEye: { value: wormRect('open') }, uCodeA: { value: wormRect('codeA') }, uCodeB: { value: wormRect('codeB') } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uIce, uCut; attribute vec3 aMat, aIce; varying vec3 vMat, vRest; varying float vIceK, vBone;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat; vRest = position; vIceK = dot(aIce, aIce) > 0. ? 1. : 0.; vBone = skinIndex.x; transformed += aIce * uIce;')
      // Порванное тело: связка между звеньями целиком уходит к тому, к кому была ближе, а не тянется жвачкой.
      .replace('#include <skinning_vertex>', THREE.ShaderChunk.skinning_vertex.replaceAll('skinWeight', 'wSkin').replace('#ifdef USE_SKINNING', '#ifdef USE_SKINNING\nvec4 wSkin = skinWeight; if (position.z > uCut) { bool first = skinWeight.x >= .5; wSkin = first ? vec4(1., 0., 0., 0.) : vec4(0., 1., 0., 0.); vBone = first ? skinIndex.x : skinIndex.y; }'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <map_fragment>', '').replace('#include <color_fragment>', COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mode == 7. ? .42 : mix(vMat.x, .12, max(cold * .8, uWet * .7));').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y * (1. - cold);').replace('#include <emissivemap_fragment>', EMIT);
  };
  m.customProgramCacheKey = () => 'cables-worm';
  return { m, u };
}
export const lookWith = (u: WormUniforms, c: WormCell): void => { wormRect(c, u.uEye.value); };
