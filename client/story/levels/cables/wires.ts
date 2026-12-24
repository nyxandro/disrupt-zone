/**
 * Все толстые кабели шахты одной сеткой: косы под полами, провисы между башнями, стволы в туман.
 * Изоляция освещена двумя огнями — бирюзовым сверху и пурпурным снизу, по жилам бегут импульсы.
 */
import * as THREE from 'three';
import { shaftClock } from './shaft';

type P = readonly [number, number, number];
export interface Wire { pts: readonly P[]; r: number; color: string; /** Свечение жилы и как быстро бегут импульсы. */ glow?: string; speed?: number; seg?: number; rad?: number }

/** Провис между двумя точками: sag — на сколько метров ниже середина. */
export const hang = (a: P, b: P, sag: number, n = 6): P[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k] as const; });

export function wires(list: readonly Wire[]): THREE.Mesh {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], glo: number[] = [], par: number[] = [], idx: number[] = [], c = new THREE.Color(), v = new THREE.Vector3();
  list.forEach((w, n) => {
    const path = new THREE.CatmullRomCurve3(w.pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), seg = w.seg ?? Math.max(6, w.pts.length * 3), rad = w.rad ?? 7, len = path.getLength(), g = new THREE.TubeGeometry(path, seg, w.r, rad), P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv'), o = pos.length / 3;
    const body = c.set(w.color).toArray(), lit = c.set(w.glow ?? '#000000').toArray();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i); nor.push(v.x, v.y, v.z); col.push(...body); glo.push(...lit); par.push(U.getX(i) * len, U.getY(i), (n * 0.618) % 1, w.speed ?? 0); }
    for (const i of g.index!.array) idx.push(o + i);
    g.dispose();
  });
  const g = new THREE.BufferGeometry(), put = (name: string, a: number[], k: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, k));
  put('position', pos, 3); put('normal', nor, 3); put('aCol', col, 3); put('aGlow', glo, 3); put('aPar', par, 4); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uT: shaftClock },
    vertexShader: 'attribute vec3 aCol, aGlow; attribute vec4 aPar; varying vec3 vC, vG, vN, vV; varying vec4 vP; varying float vY; void main() { vC = aCol; vG = aGlow; vP = aPar; vec4 w = modelMatrix * vec4(position, 1.); vY = w.y; vN = normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec3 vC, vG, vN, vV; varying vec4 vP; varying float vY;
      void main() { vec3 n = normalize(vN), e = normalize(vV); float up = n.y * .5 + .5, rim = pow(1. - max(0., dot(n, e)), 2.6), sp = pow(max(0., dot(reflect(-e, n), normalize(vec3(.36, .86, .36)))), 22.);
        // Изоляция: редкие хомуты и продольная полоса светящейся жилы.
        float band = smoothstep(.06, .03, abs(fract(vP.x / 2.6) - .5) * 2.6 - .1), core = smoothstep(.2, .06, abs(fract(vP.y + .25) - .5)) * step(.001, dot(vG, vG));
        vec3 c = vC * (mix(vec3(.3, .1, .32), vec3(.62, .82, 1.02), up) + .16); c = mix(c, vec3(.36, .42, .72) * (.4 + up * .7), band); c += rim * mix(vec3(.9, .16, .55), vec3(.1, .75, .95), up) * .5 + sp * .45;
        float beat = vP.w > 0. ? smoothstep(.0, .06, fract(vP.x * .06 - uT * vP.w + vP.z)) * smoothstep(.34, .06, fract(vP.x * .06 - uT * vP.w + vP.z)) : 0.;
        c += vG * (core * (.5 + 2.6 * beat) + beat * .22);
        float d = length(vV), far = 1. - exp(-d * .0088), low = smoothstep(0., -24., vY); c = mix(c, mix(vec3(.022, .034, .1), vec3(.1, .12, .3), low), clamp(far * .8 + low * .7, 0., 1.));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  m.name = 'cables-wires'; m.matrixAutoUpdate = false;
  return m;
}
