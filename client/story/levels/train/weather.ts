/** Метель на скорости: снег длинными росчерками, позёмка вдоль бортов, дым нашего локомотива. */
import * as THREE from 'three';
import type { Quality } from '../../../contracts';
import { CARS, HALF, HALF_A, HALF_P, PX, RAILTOP, SPEED } from '../../../../shared/story/levels/train/layout';
import { NOISE, SKY_TIME } from './sky';

const COUNT: Record<Quality, number> = { low: 260, medium: 700, high: 1100 };
/** Снаружи вагонов метёт, внутри — нет: [x0, x1, z0, z1]. */
const ROOMS = [[-HALF, HALF, ...CARS.diner], [-HALF, HALF, ...CARS.qa], [PX - HALF_P, PX + HALF_P, CARS.vip[0] + 2.6, CARS.vip[1] - 1.8]] as const;

function snow(q: Quality): THREE.Mesh {
  const n = COUNT[q], g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(n * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    // Лента строится вокруг полёта и взгляда, лицом она то к нам, то от нас: рисуем обе стороны.
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { uT: SKY_TIME, uRoom: { value: ROOMS.map((r) => new THREE.Vector4(...r)) }, uGust: { value: 0 }, uShut: { value: 0 } },
    vertexShader: /* glsl */`attribute vec4 seed; uniform float uT, uGust, uShut; uniform vec4 uRoom[3]; varying float vA; varying vec2 vQ;
      const vec3 B = vec3(34., 15., 62.);
      void main(){
        vec3 v = vec3(-1.2 + seed.w * 1.6, -2.6 - seed.w * 1.6, ${SPEED.toFixed(1)} + seed.x * 5.);
        vec3 p = seed.xyz * B + v * uT + vec3(uGust + sin(uT * 1.7 + seed.z * 30.) * .3, sin(uT * 2.1 + seed.x * 40.) * .25, 0.);
        vec3 lo = cameraPosition - vec3(B.x * .5, B.y * .42, B.z * .62); p = mod(p - lo, B) + lo;
        float in_ = 0.; for (int i = 0; i < 3; i++) { vec4 r = uRoom[i]; if (p.x > r.x - .1 && p.x < r.y + .1 && p.z > r.z - .3 && p.z < r.w + .3 && p.y > -.4 && p.y < 3.4) in_ = 1.; }
        float d = distance(p, cameraPosition), len = .34 + seed.w * .5, wide = .007 + seed.y * .011;
        vec3 along = normalize(v + vec3(uGust * .4, 0., 0.)), side = normalize(cross(along, p - cameraPosition));
        vec3 w = p + along * (position.y - .5) * len + side * position.x * wide * (1. + d * .06);
        vA = (1. - in_) * (1. - uShut) * smoothstep(1.2, 4., d) * smoothstep(32., 16., d) * (.35 + .65 * seed.y); vQ = position.xy;
        gl_Position = vA <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(w, 1.);
      }`,
    fragmentShader: 'varying float vA; varying vec2 vQ; void main(){ float a = (1. - abs(vQ.x)) * smoothstep(0., .5, vQ.y) * smoothstep(1., .75, vQ.y); gl_FragColor = vec4(.82, .9, 1., a * vA * .75); }',
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 9; o.name = 'snow';
  return o;
}

/** Позёмка: ленты снежной пыли под бортами, несутся назад. */
function drift(): THREE.Mesh {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], z0 = CARS.loco[0] - 6, z1 = CARS.tail[1] + 26;
  for (const [x, w, a, b] of [[-HALF - 0.9, 1.4, z0, z1], [HALF + 0.9, 1.4, z0, z1], [-HALF_A - 0.7, 1.2, CARS.fore[0], CARS.aft[1]], [PX - HALF_P - 0.7, 1.4, CARS.vip[0], CARS.servers[1]], [PX + HALF_P + 0.7, 1.4, CARS.vip[0], CARS.servers[1]]]) for (const [y0, y1, dx] of [[RAILTOP + 0.05, RAILTOP + 1.25, w * 0.35], [RAILTOP + 0.35, RAILTOP + 0.4, w]]) {
    const o = pos.length / 3; pos.push(x - dx, y0, a, x - dx, y0, b, x + dx, y1, b, x + dx, y1, a); uv.push(a, 0, b, 0, b, 1, a, 1); idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { uT: SKY_TIME },
    vertexShader: 'varying vec2 vU; varying float vD; void main(){ vU = uv; vec4 v = modelViewMatrix * vec4(position, 1.); vD = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float uT; varying vec2 vU; varying float vD; ${NOISE} void main(){ vec2 p = vec2((vU.x - uT * ${(SPEED * 1.1).toFixed(1)}) * .22, vU.y * 1.6); float a = smoothstep(.38, .85, fbm(p) + .25 * vn(p * 5.)) * smoothstep(0., .25, vU.y) * smoothstep(1., .45, vU.y); gl_FragColor = vec4(.66, .76, 1., a * .55 * smoothstep(1., 6., vD) * smoothstep(110., 40., vD)); }`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.name = 'drift';
  return o;
}

/** Дым из трубы: клубы ложатся назад вдоль поезда и подсвечены топкой. */
function smoke(): THREE.InstancedMesh {
  const n = 26, m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: { uT: SKY_TIME },
    vertexShader: /* glsl */`uniform float uT; varying vec2 vQ; varying float vK, vS; void main(){
      float i = float(gl_InstanceID), k = fract(uT * .16 + i / ${n}.); vK = k; vS = fract(sin(i * 91.7) * 437.5); vQ = position.xy;
      vec3 c = vec3(sin(i * 2.4 + k * 5.) * (1. + k * 4.), 6.3 + 5.5 * sqrt(k) + sin(i) * .5, ${(CARS.loco[0] + 3.4).toFixed(1)} + k * 66.);
      vec4 v = viewMatrix * vec4(c, 1.); float s = 1. + k * 5.5, a = vS * 6.28 + k * 1.5; mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a)); v.xy += r * position.xy * s; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec2 vQ; varying float vK, vS; ${NOISE} void main(){ float r = length(vQ); float n = fbm(vQ * 1.7 + vS * 20.); float a = smoothstep(1., .25, r + (n - .5) * .9); vec3 c = mix(vec3(.95, .42, .18), mix(vec3(.17, .16, .34), vec3(.42, .44, .72), n), smoothstep(.0, .16, vK)); gl_FragColor = vec4(c, a * .42 * smoothstep(0., .04, vK) * smoothstep(1., .55, vK)); }`,
  });
  const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), m, n);
  o.frustumCulled = false; o.renderOrder = 7; o.name = 'smoke';
  return o;
}

export interface Weather { group: THREE.Group; /** k — на сколько снесло ветром, shut — насколько мы в тоннеле: там не метёт. */ blow(k: number, shut: number): void; dispose(): void }
export function createWeather(q: Quality): Weather {
  const group = new THREE.Group(), flakes = snow(q), list = [flakes, drift(), smoke()];
  group.add(...list); group.name = 'train-weather';
  return { group, blow(k, shut) { const u = (flakes.material as THREE.ShaderMaterial).uniforms; u.uGust.value += k; u.uShut.value = shut; }, dispose() { for (const o of list) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } } };
}
