/** Искры, дым и голограмма завода. Частицы считает видеокарта: на кадр уходит одно общее число — время. */
import * as THREE from 'three';
import { dynamic, seeded } from './build';
import { onTick } from './paint';

const clock: THREE.IUniform<number> = { value: 0 };
onTick((t) => { clock.value = t % 600; });

const TAIL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

// ───────────── Искры ─────────────
let sparkGeo: THREE.BufferGeometry | undefined, sparkMat: THREE.ShaderMaterial | undefined;
function sparkGeometry(): THREE.BufferGeometry {
  const N = 22, rnd = seeded(41), pos: number[] = [], vel: number[] = [], par: number[] = [], idx: number[] = [];
  for (let i = 0; i < N; i++) {
    const a = rnd() * Math.PI * 2, out = 0.25 + rnd() * 0.75, up = 0.5 + rnd() * 1.3, phase = rnd(), o = i * 4;
    // par: сдвиг поперёк, хвост (0/1), фаза, толщина; у первых двух скорость нулевая — это само пятно дуги.
    for (const [side, end] of [[-1, 0], [1, 0], [1, 1], [-1, 1]] as const) { pos.push(0, 0, 0); if (i < 2) vel.push(0, 0, 0); else vel.push(Math.cos(a) * out, up, Math.sin(a) * out); par.push(side, end, phase, i < 2 ? 0.2 - i * 0.1 : 0.009 + rnd() * 0.007); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aVel', new THREE.Float32BufferAttribute(vel, 3)); g.setAttribute('aPar', new THREE.Float32BufferAttribute(par, 4)); g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.8);
  return g;
}
/** Фонтанчик искр вокруг своей точки. Включать и выключать через visible. */
export function sparks(scale = 1): THREE.Mesh {
  sparkGeo ??= sparkGeometry();
  sparkMat ??= new THREE.ShaderMaterial({
    uniforms: { uTime: clock }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `uniform float uTime; attribute vec3 aVel; attribute vec4 aPar; varying vec3 vC; varying vec2 vP;
      vec3 way(float t) { return aVel * t - vec3(0., step(.001, length(aVel)) * 2.6 * t * t, 0.); }
      void main() {
        float life = fract(uTime * 2.1 + aPar.z), t = life * 0.45, core = step(length(aVel), 0.001);
        vec4 a = modelViewMatrix * vec4(way(t), 1.), b = modelViewMatrix * vec4(way(max(0., t - 0.045)), 1.);
        vec2 d = a.xy - b.xy; d = length(d) > 1e-5 ? normalize(d) : vec2(1., 0.);
        vec4 p = mix(a, b, aPar.y); p.xy += vec2(-d.y, d.x) * aPar.x * aPar.w * (1. - life * .6);
        float flick = .65 + .35 * sin(uTime * 90. + aPar.z * 40.);
        vec4 c = a; c.xy += vec2(aPar.x, aPar.y * 2. - 1.) * aPar.w * flick;
        p = mix(p, c, core); vP = vec2(aPar.x, aPar.y * 2. - 1.) * core;
        vC = mix(mix(vec3(1., .95, .7), vec3(1., .42, .08), life) * (1. - life) * 3., vec3(.75, .92, 1.) * 3.2 * flick, core);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `varying vec3 vC; varying vec2 vP; void main() { vec2 q = abs(vP); float k = max(0., 1. - length(vP)), core = step(1e-4, q.x + q.y), star = max(max(0., 1. - q.x * 12.) * (1. - q.y), max(0., 1. - q.y * 12.) * (1. - q.x)); gl_FragColor = vec4(vC * mix(1., k * k * k * 1.4 + star * star * .8, core), 1.); ${TAIL} }`,
  });
  const m = dynamic(new THREE.Mesh(sparkGeo, sparkMat)); m.scale.setScalar(scale); m.visible = false;
  return m;
}

// ───────────── Дым ─────────────
let smokeGeo: THREE.BufferGeometry | undefined, smokeMat: THREE.ShaderMaterial | undefined;
/** Клубы, которые поднимаются из точки на 0,5 м. */
export function smoke(scale = 1): THREE.Mesh {
  if (!smokeGeo) {
    const pos: number[] = [], par: number[] = [], idx: number[] = [], N = 7;
    for (let i = 0; i < N; i++) { const o = i * 4; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { pos.push(0, 0, 0); par.push(x, y, i / N); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    smokeGeo = new THREE.BufferGeometry(); smokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); smokeGeo.setAttribute('aPar', new THREE.Float32BufferAttribute(par, 3)); smokeGeo.setIndex(idx);
    smokeGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 0.5);
  }
  smokeMat ??= new THREE.ShaderMaterial({
    uniforms: { uTime: clock }, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime; attribute vec3 aPar; varying vec2 vP; varying float vA;
      void main() { float k = fract(uTime * .3 + aPar.z), a = aPar.z * 40.; vP = aPar.xy; vA = smoothstep(0., .12, k) * (1. - k) * .62;
        vec4 p = modelViewMatrix * vec4(sin(k * 5. + a) * .05 * k, k * .5, .12 * k, 1.); p.xy += aPar.xy * (.022 + k * .075) * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec2 vP; varying float vA; void main() { float r = length(vP); if (r > 1.) discard; float s = .75 + .25 * smoothstep(-1., 1., vP.y - vP.x * .4); gl_FragColor = vec4(vec3(.72, .8, .95) * s, vA * (1. - smoothstep(.72, 1., r))); ${TAIL} }`,
  });
  const m = dynamic(new THREE.Mesh(smokeGeo, smokeMat)); m.scale.setScalar(scale);
  return m;
}

// ───────────── Голограмма ─────────────
const holos: (THREE.ShaderMaterial | undefined)[] = [undefined, undefined];
const TINT = [['vec3(.03, .34, .55)', 'vec3(.12, .8, .95)', 'vec3(1.3, .42, .03)'], ['vec3(.5, .13, .05)', 'vec3(1., .42, .12)', 'vec3(.1, 1.1, 1.3)']] as const;
/** Светящийся призрак с бегущими полосами и сбоями. uv.x геометрии — «горячесть»: глаза и галстук ярче и другого цвета. Второй вариант — начальник в ярости. */
export function holoMat(i: 0 | 1): THREE.ShaderMaterial {
  const [body, edge, hot] = TINT[i];
  return (holos[i] ??= new THREE.ShaderMaterial({
    // Глубину пишет нарочно: складывается только ближняя поверхность, и лицо не тонет в свечении затылка.
    uniforms: { uTime: clock }, transparent: true, depthWrite: true, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime; varying vec3 vN, vE; varying float vY, vHot;
      void main() { vec3 p = position; vHot = uv.x; vY = p.y;
        float slot = floor(uTime * 9.), band = floor(p.y * 9.), h = fract(sin(band * 12.7 + slot * 78.2) * 4375.5);
        p.x += (h > .955 ? .09 : 0.) * sin(slot * 3.1);
        vec4 e = modelViewMatrix * vec4(p, 1.); vE = -e.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * e; }`,
    fragmentShader: `uniform float uTime; varying vec3 vN, vE; varying float vY, vHot;
      void main() { vec3 n = normalize(vN); float f = pow(1. - abs(dot(n, normalize(vE))), 1.6), lit = .5 + .5 * dot(n, normalize(vec3(.3, .8, .6)));
        float rows = vY * 80., calm = clamp(1.6 - fwidth(rows) * .9, 0., 1.), scan = .76 + .24 * calm * sin(rows - uTime * 7.), wave = smoothstep(.93, 1., sin(vY * 2.2 - uTime * 2.4));
        vec3 cool = ${body} * (.1 + lit * .55) + ${edge} * (f * .7 + wave * .3), hot = ${hot};
        gl_FragColor = vec4(mix(cool, hot, vHot) * scan * (.93 + .07 * sin(uTime * 31.)), 1.); ${TAIL} }`,
  }));
}
