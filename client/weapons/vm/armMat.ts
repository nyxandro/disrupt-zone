/**
 * Материал рук. Один шейдер на всех героев: кожа, ткань и твёрдые детали различаются вершинами, картинки — текстурой руки.
 * Кожа просвечивает тёплым на границе тени и на просвет по краям; ткань ловит ворсом скользящий свет;
 * корпус оружия отбрасывает на руки мягкую тень, посчитанную формулой, без карты теней.
 */
import * as THREE from 'three';
import { CALM, OPAQUE } from '../models/uber';
import { TEX } from './shape';

/** Предел уклона рельефа, который помещается в текстуру. */
export const SLOPE = 1.6;

export interface ArmUniforms {
  uWet: { value: number }; uPee: { value: number }; uTime: { value: number }; uFuzz: { value: number }; uWarm: { value: THREE.Color };
  uTint: { value: THREE.Texture | null }; uRelief: { value: THREE.Texture | null };
  /** Корпус оружия как две капсулы: точка и радиус; концы отдельно. Радиус 0 — тени нет. */
  uCapA: { value: THREE.Vector4[] }; uCapB: { value: THREE.Vector4[] };
}
export interface ArmMaterial extends THREE.MeshStandardMaterial { u: ArmUniforms }

const PARS = /* glsl */`
varying vec3 vMat, vSurf, vTanV, vPlace, vBind; varying vec2 vTex; varying float vHand;
uniform sampler2D uTint, uRelief;
uniform float uWet, uPee, uTime, uFuzz; uniform vec3 uWarm; uniform vec4 uCapA[2], uCapB[2];
float h11(float p){ return fract(sin(p * 127.1) * 43758.5453); }
vec2 h22(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float capShade(vec3 ro, vec3 rd, vec4 A, vec3 b, float k){
  if (A.w <= 0.) return 1.;
  vec3 ba = b - A.xyz, oa = ro - A.xyz;
  float oad = dot(oa, rd), dba = dot(rd, ba), baba = dot(ba, ba), oaba = dot(oa, ba);
  vec2 th = vec2(-oad * baba + dba * oaba, oaba - oad * dba) / max(baba - dba * dba, 1e-5);
  th.x = max(th.x, .0001); th.y = clamp(th.y, 0., 1.);
  float d = length(A.xyz + ba * th.y - ro - rd * th.x) - A.w, s = clamp(k * d / th.x + .5, 0., 1.);
  return s * s * (3. - 2. * s);
}
float capOcc(vec3 p, vec3 n, vec4 A, vec3 b){
  if (A.w <= 0.) return 0.;
  vec3 ba = b - A.xyz, pa = p - A.xyz; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  vec3 d = pa - h * ba; float l = length(d);
  return max(0., .5 - .5 * dot(n, d) / l) * A.w * A.w / max(l * l, A.w * A.w);
}
`;
const COLOR = /* glsl */`
vec4 rel = vec4(.5, .5, 1., 1.);
float isSkin = vSurf.x > .5 && vSurf.x < 1.5 ? 1. : 0., isCloth = vSurf.x > 1.5 ? 1. : 0.;
diffuseColor.rgb = vColor.rgb;
if (vSurf.x > .5) {
  vec3 tint = texture2D(uTint, vTex).rgb; rel = texture2D(uRelief, vTex);
  if (isSkin > .5) {
    vec2 q = vTex + vec2(${(TEX.palm / TEX.w).toFixed(6)}, 0.); float k = smoothstep(-.32, .32, vSurf.z);
    tint = mix(texture2D(uTint, q).rgb, tint, k); rel = mix(texture2D(uRelief, q), rel, k);
  }
  diffuseColor.rgb *= tint * .64;
} else diffuseColor.rgb *= .82; // свет на руках сильный: полный цвет выгорел бы в белый
float aoK = vSurf.y * rel.a;
vec2 slope = (rel.rg * 2. - 1.) * ${SLOPE.toFixed(2)};
// Мокрое: капли бусинами и общая плёнка; моча к тому же течёт ручейками.
float film = 0., bead = 0., run = 0.;
if (uWet + uPee > .004) {
  float amt = max(uWet, uPee), slide = uTime * .35;
  // Два слоя: редкие крупные бусины и мелкая морось; часть бусин ползёт вниз по рукаву
  for (int i = 0; i < 2; i++) {
    float k = i == 0 ? 105. : 230.; vec2 dm = vTex * vec2(${(TEX.w / TEX.ppm).toFixed(4)}, ${(TEX.h / TEX.ppm).toFixed(4)}) * k + float(i) * 7.3; dm.y -= i == 0 ? slide * step(.7, h11(floor(dm.x))) : 0.;
    vec2 id = floor(dm), r = h22(id), c = fract(dm) - .5 - (h22(id + 3.7) - .5) * .56; float rad = mix(.07, .2, r.x * r.x), dd = length(c * vec2(1., .84)) / rad;
    if (dd < 1. && r.y < amt * (i == 0 ? .4 : .3)) { bead = max(bead, 1. - dd * dd); slope += c / rad * .75; }
  }
  float sx = vBind.y * 150. + vBind.x * 80.;
  run = smoothstep(.62, .86, sin(sx + sin(vBind.z * 34. + uTime * .7) * 1.7) * .5 + .5) * (h11(floor(sx / 6.283)) * .55 + .45);
  film = max(uWet, uPee * (.3 + .7 * run));
  diffuseColor.rgb *= 1. - .2 * uWet + .06 * bead;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74, .47, .015), uPee * (.12 + .74 * max(run, bead * .8)));
}
`;
const NORMAL = /* glsl */`
#include <normal_fragment_begin>
{ vec3 T = normalize(vTanV - normal * dot(vTanV, normal)), B = cross(normal, T) * vHand; normal = normalize(normal - T * slope.x - B * slope.y); }
`;
const LIGHT = /* glsl */`
{
  float nv = saturate(dot(normal, geometryViewDir)), edge = 1. - nv;
  float gunOcc = max(capOcc(vPlace, normal, uCapA[0], uCapB[0].xyz), capOcc(vPlace, normal, uCapA[1], uCapB[1].xyz));
  float ao = aoK * (1. - .75 * gunOcc);
  vec3 aoC = isSkin > .5 ? pow(vec3(ao), vec3(.72, 1.02, 1.12)) : vec3(ao);
  reflectedLight.indirectDiffuse *= aoC; reflectedLight.indirectSpecular *= ao * ao; reflectedLight.directDiffuse *= mix(vec3(1.), aoC, .55); reflectedLight.directSpecular *= mix(1., aoK, .7);
  #if NUM_DIR_LIGHTS > 0
  vec3 sun = directionalLights[0].color; float nl = dot(normal, directionalLights[0].direction);
  if (isSkin > .5) {
    // Свет, вошедший под кожу, выходит чуть дальше границы тени — и выходит красным.
    float wrap = saturate((nl + .42) / 1.42), under = max(0., wrap * wrap - saturate(nl) * .82);
    reflectedLight.directDiffuse += sun * gunShade * RECIPROCAL_PI * diffuseColor.rgb * uWarm * under * 1.5;
    reflectedLight.indirectDiffuse += diffuseColor.rgb * uWarm * pow(edge, 3.) * (.16 + .1 * saturate(nl + .6)) * ao;
  }
  if (isCloth > .5) reflectedLight.directDiffuse += diffuseColor.rgb * pow(edge, 2.6) * uFuzz * (.22 + .5 * saturate(nl + .35) * gunShade) * ao;
  #endif
}
`;

export function armMaterial(): ArmMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true }) as ArmMaterial;
  m.u = { uWet: { value: 0 }, uPee: { value: 0 }, uTime: { value: 0 }, uFuzz: { value: 1 }, uWarm: { value: new THREE.Color(1, 0.3, 0.16) }, uTint: { value: null }, uRelief: { value: null },
    uCapA: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, uCapB: { value: [new THREE.Vector4(), new THREE.Vector4()] } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aTan; attribute vec3 aMat, aSurf; varying vec3 vMat, vSurf, vTanV, vPlace, vBind; varying vec2 vTex; varying float vHand;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvec3 tanV = aTan.xyz;\n#ifdef USE_SKINNING\ntanV = (skinMatrix * vec4(tanV, 0.)).xyz;\n#endif\nvTanV = normalMatrix * tanV; vHand = aTan.w; vMat = aMat; vSurf = aSurf; vTex = uv; vBind = position;')
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvPlace = transformed;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <color_fragment>', COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vMat.x * rel.b, .07, clamp(film * .8 + bead, 0., .96));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <normal_fragment_begin>', NORMAL)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vMat.z + vec3(.07, .042, 0.) * uPee * run;')
      .replace('#include <lights_fragment_begin>', 'float gunShade = 1.;\n' + THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\ngunShade = capShade(vPlace, directLight.direction, uCapA[0], uCapB[0].xyz, 2.4) * capShade(vPlace, directLight.direction, uCapA[1], uCapB[1].xyz, 2.4) * .8 + .2;\ndirectLight.color *= gunShade;'))
      .replace('#include <aomap_fragment>', LIGHT)
      .replace(OPAQUE, CALM);
  };
  m.customProgramCacheKey = () => 'dz-arm';
  return m;
}
