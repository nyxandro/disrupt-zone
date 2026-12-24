/** Воздух уровня: куда светит солнце, какого цвета даль и насколько глубоко мы в туче. Общие для всех шейдеров облака. */
import * as THREE from 'three';

/** Откуда светит: спереди слева, если лететь к арене. Для теней солнце выше, чем нарисовано: иначе всё лежало бы в тени друг друга. */
export const SUN = new THREE.Vector3(-0.66, 0.52, -0.54).normalize();
/** Где солнечный диск на небе: почти у горизонта. */
export const DISC = new THREE.Vector3(-0.72, 0.135, -0.68).normalize();
/** uT — секунды сервера, uStorm — 0 снаружи … 1 в глубине тучи, uFlash — вспышка молнии. */
export const AIR = { uT: { value: 0 }, uStorm: { value: 0 }, uFlash: { value: 0 }, uSun: { value: DISC }, uLight: { value: SUN } };

export const NOISE = /* glsl */`
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
`;
/** Даль у горизонта в сторону d: ею кончаются и небо, и облачное море, и дымка. */
export const HAZE = /* glsl */`
uniform vec3 uSun; uniform float uStorm, uFlash;
vec3 hazeAt(vec3 d){
  float s = max(0., dot(normalize(vec3(d.x, 0., d.z)), normalize(vec3(uSun.x, 0., uSun.z))));
  vec3 c = mix(vec3(.30, .165, .40), vec3(.70, .27, .24), smoothstep(-.1, .7, s)); c = mix(c, vec3(1.02, .52, .20), pow(s, 5.) * .85);
  return mix(c, vec3(.022, .020, .060) + uFlash * vec3(.16, .19, .36), uStorm);
}
`;
/** Дымка сцены: тёплая снаружи, чернильная в туче. */
export const FOG_CLEAR = new THREE.Color('#c77d86'), FOG_STORM = new THREE.Color('#25234a');
/** Далёкое держится за глаз: к нему нельзя подлететь. */
export function atEye<T extends THREE.Material>(m: T, key: string): T {
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = vec4(mat3(viewMatrix) * (modelMatrix * vec4(transformed, 1.)).xyz, 1.); gl_Position = projectionMatrix * mvPosition;'); };
  m.customProgramCacheKey = () => `cloud-eye-${key}`;
  return m;
}
/** Вспышка от удара молнии: чем ближе к глазу, тем ярче. Гасит её живость уровня. */
export const BOLT = { k: 0 };
export const flash = (k: number): void => { BOLT.k = Math.max(BOLT.k, k); };
/** Где туча: внутри этого ящика темно; край мягкий. */
export function stormAt(x: number, y: number, z: number): number {
  const e = (v: number, a: number, b: number, soft: number) => Math.max(0, Math.min(1, Math.min(v - a, b - v) / soft));
  return e(x, -34, 34, 7) * e(z, -49.5, -1.6, 4) * e(y, -12, 44, 6);
}
