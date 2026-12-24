/**
 * Материал технических мобов: цвет, блеск и свечение лежат в вершинах, картинки — в общем атласе,
 * поэтому моб целиком рисуется одним вызовом. Сверх этого умеет: менять цвет «огонька» и картинку экрана,
 * собираться из пикселей и рассыпаться на них, мокнуть, желтеть и вспыхивать от попаданий.
 */
import * as THREE from 'three';
import { techAtlas, techRect, type TechCell } from './atlas';

const uTime = { value: 0 };
export const setTechTime = (t: number): void => { uTime.value = t; };

const PARS = /* glsl */`
varying vec3 vMat; varying vec3 vObj;
uniform float uTime, uFlash, uGone, uBlock, uWet, uPee, uFire, uHue; uniform vec3 uAccent; uniform vec4 uCell;
vec3 hue(float h){ return clamp(abs(fract(h + vec3(0., .6667, .3333)) * 6. - 3.) - 1., 0., 1.); }
float h31(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  float a = h31(vec3(i, 1.)), b = h31(vec3(i + vec2(1., 0.), 1.)), c = h31(vec3(i + vec2(0., 1.), 1.)), d = h31(vec3(i + 1., 1.));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
`;
const COLOR = /* glsl */`
float mode = floor((vMat.z + .01) / 10.), power = max(0., vMat.z - mode * 10.);
float edge = 0.;
if (uGone > 0.) { float k = h31(floor(vObj * uBlock)) - uGone * 1.12 + .06; if (k < 0.) discard; edge = 1. - smoothstep(0., .16, k); }
vec2 tuv = mode == 4. ? uCell.xy + uCell.zw * vMapUv : vMapUv;
vec4 decal = texture2D(map, tuv);
decal.rgb = pow(decal.rgb / max(decal.a, .004), vec3(2.2));
if (mode == 6. && decal.a < .45) discard;
diffuseColor.rgb = mode == 6. ? decal.rgb : mix(vColor.rgb, decal.rgb, decal.a);
float rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.);
if (mode == 3.) { float w = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.4); diffuseColor.rgb *= (hue(uHue + vMat.x + w * .34) * .94 + .06) * .62; }
if (mode == 2.) diffuseColor.rgb = uAccent * .5;
if (mode == 5.) diffuseColor.rgb = hue(vMat.x - uTime * .3);
float run = smoothstep(.42, .7, n2(vec2((vObj.x + vObj.z * .7) * 13., vObj.y * 2.2 + uTime * .35)));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .72, .02), uPee * (.16 + .7 * run));
diffuseColor.rgb *= 1. - uWet * (.16 + .16 * run);
`;
const EMIT = /* glsl */`
if (mode == 0.) totalEmissiveRadiance += diffuseColor.rgb * power;
else if (mode == 2.) totalEmissiveRadiance += uAccent * power;
else if (mode >= 4.) totalEmissiveRadiance += diffuseColor.rgb * power;
// Мягкий контровой свет: силуэт читается и в чёрной шахте, и в белой приёмной.
totalEmissiveRadiance += (diffuseColor.rgb * .8 + .1) * rim * .26;
totalEmissiveRadiance += vec3(1., .5, .04) * uPee * run * .22 + vec3(uFlash) + vec3(.25, 1.5, 2.1) * edge;
totalEmissiveRadiance += vec3(2.4, .7, .08) * uFire * smoothstep(.45, .85, n2(vec2((vObj.x + vObj.z) * 7., vObj.y * 5. - uTime * 3.4)));
`;

export interface TechUniforms {
  uFlash: { value: number }; /** 0 — цел, 1 — рассыпался на пиксели. */ uGone: { value: number }; /** Кубиков на метр. */ uBlock: { value: number };
  uWet: { value: number }; uPee: { value: number }; uFire: { value: number }; uHue: { value: number };
  uAccent: { value: THREE.Color }; uCell: { value: THREE.Vector4 };
}
export interface TechMaterial extends THREE.MeshStandardMaterial { u: TechUniforms }

function make(): TechMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: techAtlas().texture }) as TechMaterial;
  m.u = { uFlash: { value: 0 }, uGone: { value: 0 }, uBlock: { value: 14 }, uWet: { value: 0 }, uPee: { value: 0 }, uFire: { value: 0 }, uHue: { value: 0 }, uAccent: { value: new THREE.Color() }, uCell: { value: new THREE.Vector4() } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.u, { uTime });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMat; varying vec3 vMat; varying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat; vObj = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mode == 3. ? .16 : (mode == 5. ? .4 : vMat.x);\nroughnessFactor = mix(roughnessFactor, .08, clamp(uWet * .8 + uPee * run * .6, 0., 1.));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <emissivemap_fragment>', EMIT);
  };
  m.customProgramCacheKey = () => 'dz-tech-mob';
  return m;
}

/** Материалы не выбрасываем, а отдаём следующему мобу: вместе с последним пропал бы и собранный шейдер, а с ним — кадр-другой. */
const spare: TechMaterial[] = [];
export function takeSkin(): TechMaterial {
  const m = spare.pop() ?? make(), u = m.u;
  u.uFlash.value = u.uGone.value = u.uWet.value = u.uPee.value = u.uFire.value = u.uHue.value = 0; u.uBlock.value = 14;
  u.uAccent.value.set('#ff3b47'); u.uCell.value.set(0, 0, 0, 0);
  return m;
}
export const giveSkin = (m: TechMaterial): void => { spare.push(m); };

let still: TechMaterial | null = null;
/** Общий материал неизменного: снаряды. */
export const stillSkin = (): TechMaterial => (still ??= make());
export const showCell = (m: TechMaterial, c: TechCell): void => { techRect(c, m.u.uCell.value); };
