/**
 * Общий материал оружия. Всё, что отличает одну деталь от другой, лежит в вершинах:
 * aMat — шероховатость (или фаза радуги), металл, свечение и режим; aSurf — слой фактуры, её сила, потёртость, затенение;
 * aLoc — место на самой детали: по нему ложится фактура, поэтому риски идут вдоль детали, как бы её ни повернули.
 */
import * as THREE from 'three';
import { atlasTexture, ATLAS_TEXEL } from './atlas';
import { detailTexture } from './detail';

/**
 * Режимы свечения. Обычное свечение — число до 10; особые режимы сдвинуты на десяток,
 * остаток от него — сила. Фаза радуги хранится на месте шероховатости.
 * engrave — картинка вдавлена в поверхность, emboss — выпукла; остаток — глубина, 1 — обычная.
 */
export const FX = { rainbow: 10, keycap: 20, heat: 30, mask: 40, engrave: 50, emboss: 60 } as const;

/** Прибавка к номеру слоя фактуры: прозрачные места картинки у этой детали не рисуются. */
export const CLEAR = 100;

/** Общее время для радуги: одно на все стволы. */
const uTime = { value: 0 };
export const setForgeTime = (t: number) => { uTime.value = t; };

export interface UberUniforms { uHeat: { value: number }; uWet: { value: number }; uPee: { value: number }; uFlash: { value: number } }
export interface UberMaterial extends THREE.MeshStandardMaterial { u: UberUniforms }

const FRAG_PARS = /* glsl */`
varying vec3 vMat; varying vec3 vObj; varying vec4 vSurf; varying vec3 vLoc;
uniform float uTime, uHeat, uWet, uPee, uFlash;
uniform highp sampler2DArray uDetail;
vec3 hue(float h){ return clamp(abs(fract(h + vec3(0., .6667, .3333)) * 6. - 3.) - 1., 0., 1.); }
float cellNoise(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
`;
/** Фактура и потёртость: одна выборка рельефа, одна — пятен. Плоскость наложения выбирает сама грань. */
const FRAG_SURFACE = /* glsl */`
vec4 decal = texture2D(map, vMapUv);
bool isMask = vMat.z >= 39.5 && vMat.z < 49.5, isCut = vMat.z >= 49.5;
if (vSurf.x > 99.5 && decal.a < .03 && !isMask) discard;
if (isCut) decal.rgb = vec3(0.);
vec2 cutSlope = vec2(0.); vec2 cx = dFdx(vMapUv), cy = dFdy(vMapUv);
vec4 dt = vec4(.502, .502, .5, .5); vec2 dSlope = vec2(0.), dx = vec2(1., 0.), dy = vec2(0., 1.);
float worn = 0., occ = vSurf.w;
{
  vec3 lx = dFdx(vLoc), ly = dFdy(vLoc), ln = abs(cross(lx, ly)) * vec3(1., 1.12, 1.25); vec2 duv; // перевес: на скосах в 45° выбор не должен дрожать
  if (ln.z >= ln.x && ln.z >= ln.y) { duv = vLoc.xy; dx = lx.xy; dy = ly.xy; }
  else if (ln.y >= ln.x) { duv = vLoc.xz; dx = lx.xz; dy = ly.xz; }
  else { duv = vLoc.yz; dx = lx.yz; dy = ly.yz; }
  vec3 nx = dFdx(vNormal), ny = dFdy(vNormal), px = dFdx(vViewPosition), py = dFdy(vViewPosition), ox = dFdx(vObj), oy = dFdy(vObj);
  int layer = int(mod(vSurf.x + .5, 100.));
  if (layer > 0) {
    dt = textureGrad(uDetail, vec3(duv, float(layer)), dx, dy);
    dSlope = (dt.rg - .502) * 2. * vSurf.y;
    vec4 st = textureGrad(uDetail, vec3(vObj.zy * 5.3 + vObj.x * 3.1, 0.), ox.zy * 5.3 + ox.x * 3.1, oy.zy * 5.3 + oy.x * 3.1);
    // Кромка — там, где нормаль быстро поворачивает: кривизна в единицах 1/метр самой детали.
    float curve = -(dot(nx, px) + dot(ny, py)) / max(sqrt((dot(px, px) + dot(py, py)) * (dot(ox, ox) + dot(oy, oy))), 1e-9);
    float spot = st.b * 2. - 1.;
    worn = vSurf.z * smoothstep(.3, .85, smoothstep(90., 420., curve) * (.8 + spot * 1.5));
    dt.a += spot * .16;
  }
  if (isCut) {
    vec2 e = vec2(${(ATLAS_TEXEL[0] * 1.6).toFixed(8)}, ${(ATLAS_TEXEL[1] * 1.6).toFixed(8)});
    float s = (vMat.z < 59.5 ? 1. : -1.) * (fract(vMat.z * .1) * 10.);
    cutSlope = s * vec2(textureGrad(map, vMapUv - vec2(e.x, 0.), cx, cy).a - textureGrad(map, vMapUv + vec2(e.x, 0.), cx, cy).a, textureGrad(map, vMapUv - vec2(0., e.y), cx, cy).a - textureGrad(map, vMapUv + vec2(0., e.y), cx, cy).a);
  }
}
`;
const FRAG_COLOR = FRAG_SURFACE + /* glsl */`
float gain = mix(1., dt.b * 2., min(vSurf.y, 1.));
vec3 base = vColor.rgb * gain;
base = mix(base, vMat.y > .5 ? base * 1.35 + .1 : mix(base * 1.5 + .05, vec3(.5), .22), worn);
diffuseColor.rgb = isMask ? vec3(.012,.015,.03) : isCut ? base * (1. - decal.a * (vMat.z < 59.5 ? .62 : -.25)) : base * (1. - decal.a) + decal.rgb * mix(1., gain, .6);
#ifdef SOAKABLE
  // Потёки стекают по предплечью: вытянутый шум, который медленно ползёт.
  float dr = cellNoise(vec2(vObj.x * 130., 3.)) * .6 + .4;
  float run = smoothstep(.5, .66, sin(vObj.x * 160. + sin(vObj.z * 34. + uTime * .8) * 1.6) * .5 + .5) * dr;
  float pk = uPee * (.05 + .93 * run);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .7, .01), pk);
  diffuseColor.rgb *= 1. - .22 * uWet;
#endif
`;
const FRAG_ROUGH = /* glsl */`
float roughnessFactor = (vMat.z >= 9.5 && vMat.z < 29.5) ? .5 : clamp(vMat.x + (dt.a - .5) - worn * (vMat.x - .32) * .7 + (isCut ? decal.a * .25 : 0.), .04, 1.);
#ifdef SOAKABLE
roughnessFactor = mix(roughnessFactor, .06, uWet * .85);
#endif
`;
const FRAG_NORMAL = /* glsl */`
{
  vec3 q0 = dFdx(vViewPosition), q1 = dFdy(vViewPosition), a1 = cross(q1, normal), a0 = cross(normal, q0), tn = vec3(0.);
  vec3 T = a1 * dx.x + a0 * dy.x, B = a1 * dx.y + a0 * dy.y; float m = max(dot(T, T), dot(B, B));
  if (m > 0.) tn += (T * dSlope.x + B * dSlope.y) * inversesqrt(m);
  if (isCut) { T = a1 * cx.x + a0 * cy.x; B = a1 * cx.y + a0 * cy.y; m = max(dot(T, T), dot(B, B)); if (m > 0.) tn += (T * cutSlope.x + B * cutSlope.y) * inversesqrt(m); }
  // vViewPosition смотрит к глазу, поэтому касательные перевёрнуты, а знак — плюс.
  normal = normalize(normal + tn);
}
`;
const FRAG_EMIT = /* glsl */`
if (vMat.z < 9.5) totalEmissiveRadiance += diffuseColor.rgb * vMat.z;
else if (vMat.z < 19.5) { vec3 c = hue(vMat.x - uTime * .22); diffuseColor.rgb = c * .5; totalEmissiveRadiance += (c * c + .04) * (vMat.z - 10.); }
else if (vMat.z < 29.5) { vec3 c = hue(vMat.x - uTime * .22); totalEmissiveRadiance += (c * .9 + .1) * decal.a * (vMat.z - 20.); }
else if (vMat.z < 39.5) {
  float h = clamp(uHeat, 0., 1.);
  vec3 cold = vec3(.05, .75, .45), hot = mix(vec3(1., .22, .02), vec3(1., .8, .35), smoothstep(.55, 1., h));
  totalEmissiveRadiance += mix(cold * .45, hot * (1. + 2.4 * h), smoothstep(.04, .4, h)) * (vMat.z - 30.);
}
else if (vMat.z < 49.5) totalEmissiveRadiance += vColor.rgb * decal.a * (vMat.z - 40.);
totalEmissiveRadiance += vec3(uFlash);
#ifdef SOAKABLE
totalEmissiveRadiance += vec3(.42, .27, .0) * uPee * run;
#endif
diffuseColor.rgb *= 1. - .5 * occ;
`;
/** Щели не ловят ни неба, ни бликов; к краю силуэта поверхность собирает свет неба. */
const FRAG_AO = /* glsl */`
{
  float open = 1. - occ; reflectedLight.indirectDiffuse *= 1. - .5 * occ;
  reflectedLight.indirectSpecular *= open * open; reflectedLight.directSpecular *= open;
  float fr = 1. - saturate(dot(normal, normalize(vViewPosition))); fr *= fr; fr *= fr;
  reflectedLight.indirectSpecular += irradiance * RECIPROCAL_PI * fr * open * (1. - material.roughness * .6) * .4;
}
`;

function makeUber(soakable: boolean): UberMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: atlasTexture() }) as UberMaterial;
  m.u = { uHeat: { value: 0 }, uWet: { value: 0 }, uPee: { value: 0 }, uFlash: { value: 0 } };
  if (soakable) m.defines = { ...m.defines, SOAKABLE: '' };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.u, { uTime, uDetail: { value: detailTexture() } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMat; attribute vec4 aSurf; attribute vec3 aLoc; varying vec3 vMat; varying vec3 vObj; varying vec4 vSurf; varying vec3 vLoc;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat; vObj = position; vSurf = aSurf; vLoc = aLoc;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', FRAG_ROUGH)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <normal_fragment_maps>', FRAG_NORMAL)
      .replace('#include <emissivemap_fragment>', FRAG_EMIT)
      .replace('#include <aomap_fragment>', FRAG_AO);
  };
  m.customProgramCacheKey = () => 'dz-uber' + (soakable ? '-soak' : '');
  return m;
}
let shared: UberMaterial | undefined;
/** Общий материал всего оружия. Не менять: им рисуются все стволы сразу. */
export const uber = (): UberMaterial => (shared ??= makeUber(false));
/** Свой экземпляр: для нагрева рельсы и мокрых рук. Программа видеокарты при этом общая. */
export const ownUber = (soakable = false): UberMaterial => makeUber(soakable);

let glass: THREE.MeshStandardMaterial | undefined;
/** Стекло с просветлением: посередине почти прозрачное, к краю отливает фиолетовым с зеленью, на выпуклости лежит отражение окна. Рисуется одним проходом. */
export function lensGlass(): THREE.MeshStandardMaterial {
  if (glass) return glass;
  const m = glass = new THREE.MeshStandardMaterial({ color: '#0b1220', roughness: 0.04, metalness: 0, transparent: true, opacity: 1, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', /* glsl */`
      float gf = 1. - saturate(dot(normal, normalize(vViewPosition))), gk = gf * gf;
      vec3 coat = mix(vec3(.10, .42, .55), vec3(.62, .18, .85), smoothstep(.05, .5, gf)); coat = mix(coat, vec3(.25, .95, .55), smoothstep(.45, .95, gf));
      float spec = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
      // Окно с перекладиной: место задают нормаль и взгляд, поэтому блик ползёт по стеклу вместе с поворотом.
      vec2 wq = (normal.xy * 2. - normalize(vViewPosition).xy * .35 - vec2(-.1, .2)) * mat2(.96, .28, -.28, .96), wa = abs(wq);
      float win = (1. - smoothstep(.125, .14, wa.x)) * (1. - smoothstep(.15, .165, wa.y)) * smoothstep(.008, .018, wa.x) * smoothstep(.008, .018, wa.y);
      outgoingLight = outgoingLight * 1.4 + coat * (.13 + .6 * gk) + vec3(.8, .92, 1.) * win * .55;
      diffuseColor.a = clamp(.13 + .6 * gk + spec * .9 + win * .42, 0., .95);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'dz-lens';
  return m;
}
