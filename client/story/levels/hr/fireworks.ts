/** Салют 31 декабря за всеми окнами: каждый залп взлетает искрой, распускается шаром, кольцом или улыбкой и гаснет. Весь считается в шейдере. */
import * as THREE from 'three';
import { rng } from '../../../world/skins/paint';

const SHELLS = 26, SPARKS = 120;
export const SALUTE = { uTime: { value: 0 } };
export function fireworks(): THREE.Points {
  const n = SHELLS * SPARKS, r = rng(2025), home = new Float32Array(n * 3), dir = new Float32Array(n * 3), shell = new Float32Array(n * 4);
  for (let s = 0; s < SHELLS; s++) {
    // По кругу вокруг небоскрёба; чаще там, куда смотрят окна кабинета и атриума.
    const a = (s / SHELLS) * Math.PI * 2 + r() * 0.2, d = 95 + r() * 55, y = 26 + r() * 46, kind = s % 5 === 0 ? 2 : s % 3 === 0 ? 1 : 0, phase = r() * 10, long = 4.2 + r() * 3, hue = r(), size = kind === 2 ? 15 : 11 + r() * 9;
    for (let i = 0; i < SPARKS; i++) {
      const o = (s * SPARKS + i) * 3; home.set([Math.cos(a) * d * 1.1, y, Math.sin(a) * d], o);
      const tx = -Math.sin(a), tz = Math.cos(a); let u = 0, v = 0, w = 0;
      if (kind === 0) { const z = r() * 2 - 1, b = r() * 6.283, q = Math.sqrt(1 - z * z), k = 0.82 + r() * 0.2; u = Math.cos(b) * q * k; v = Math.sin(b) * q * k; w = z * k; } else if (kind === 1) { const b = (i / SPARKS) * 6.283, k = i % 3 ? 1 : 0.45; u = Math.cos(b) * k; v = Math.sin(b) * k * 0.94; w = Math.sin(b * 2) * 0.12; } else { const f = i / SPARKS; if (f < 0.56) { const b = (f / 0.56) * 6.283; u = Math.cos(b); v = Math.sin(b); } else if (f < 0.84) { const b = Math.PI * (1.17 + ((f - 0.56) / 0.28) * 0.66); u = Math.cos(b) * 0.62; v = Math.sin(b) * 0.62; } else { u = (i % 2 ? 1 : -1) * 0.34 + (r() - 0.5) * 0.1; v = 0.3 + (r() - 0.5) * 0.14; } }
      dir.set([(tx * u + Math.cos(a) * w) * size, v * size, (tz * u + Math.sin(a) * w) * size], o); shell.set([phase, long, kind === 2 ? 0.13 : hue, r()], (s * SPARKS + i) * 4);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(home, 3)); g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3)); g.setAttribute('aShell', new THREE.BufferAttribute(shell, 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: SALUTE,
    vertexShader: /* glsl */`attribute vec3 aDir; attribute vec4 aShell; uniform float uTime; varying vec4 vC;
      vec3 hue(float h){ return clamp(abs(fract(h + vec3(0., .6667, .3333)) * 6. - 3.) - 1., 0., 1.); }
      void main(){ float c = (uTime + aShell.x) / aShell.y, id = floor(c), t = fract(c) * aShell.y, up = .9, b = t - up; vec3 p = position + vec3(sin(id * 12.9 + aShell.x) * 16., sin(id * 7.7 + aShell.x) * 9., cos(id * 9.1 + aShell.x) * 16.);
        float a; if (b < 0.) { p.y -= (1. - pow(t / up, .6)) * 42. + aShell.w * 2.5; a = .55 * step(aShell.w, .2); } else { p += aDir * (1. - exp(-b * 2.6)); p.y -= b * b * 1.5; a = exp(-b * 1.15) * smoothstep(2.9, 1.6, b) * (.7 + .5 * sin(uTime * 23. + aShell.w * 90.) * smoothstep(.7, 1.6, b)); }
        vec3 k = mix(hue(fract(aShell.z + id * .37)), vec3(1.), b < .18 ? .8 : .22); if (aShell.z > .125 && aShell.z < .135) k = vec3(1., .72, .2); vC = vec4(k * 2.4, a);
        vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp(720. / -q.z, 1.5, 9.); }`,
    fragmentShader: 'varying vec4 vC; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vC.rgb, 1.) * vC.a * smoothstep(.5, .05, d); }',
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = -6; p.name = 'hr-salute'; return p;
}
