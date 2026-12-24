/** Бездна вокруг ядра: водопады символов до горизонта, зеркало под ними, белая сетка и красный пульс там, где сидит директор. */
import * as THREE from 'three';
import { HASH, TIME } from './pal';

/** Свет сверху и сзади-справа: у всего, что смотрит на отряд, лицо светлое. */
export const CORE_SUN = new THREE.Vector3(0.38, 0.8, 0.46).normalize();
const RADIUS = 236;

export function coreSky(): THREE.Object3D {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: TIME },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }',
    fragmentShader: /* glsl */`uniform float uT; varying vec3 vD; ${HASH}
      vec3 curtain(float az, float up, float t){
        // Два слоя столбцов: ближний крупнее и быстрее.
        vec3 c = vec3(0.); float fade = smoothstep(.95, .1, up) * smoothstep(-.02, .06, up);
        for (int i = 0; i < 2; i++) { float n = i == 0 ? 240. : 420., s = i == 0 ? 1. : .7; vec2 p = vec2(az * n, up * n * .135); float band = smoothstep(.42, .8, h11(floor(az * n / (i == 0 ? 7. : 11.)) + float(i) * 77.)); vec2 r = rain(vec2(p.x, -p.y), t * s, 1.6); c += (vec3(.50, .55, .66) * r.x + vec3(.95, .98, 1.) * r.y * .8) * band * s * .62; }
        return c * fade;
      }
      void main(){
        vec3 d = normalize(vD); float up = d.y, flip = step(up, 0.);
        // Под ногами — чёрное зеркало с лёгкой рябью.
        float a = abs(up) + flip * sin(d.x * 40. + uT * .7) * .004; float az = atan(d.x, -d.z) / 6.28318 + .5 + flip * sin(up * 60. + uT) * .0016;
        vec3 c = mix(vec3(.034, .037, .052), vec3(.006, .007, .012), smoothstep(0., .5, a));
        float north = pow(max(0., -d.z), 5.); vec3 rain3 = curtain(az, a, uT);
        // У директора символы наливаются красным.
        rain3 = mix(rain3, vec3(dot(rain3, vec3(.5))) * vec3(1.5, .12, .16), north * .85);
        c += rain3 * mix(1., .34, flip);
        // Горизонт: тонкая белая линия и дышащее зарево на севере.
        c += vec3(.55, .60, .72) * exp(-abs(up) * 90.) * .5; float beat = .7 + .3 * sin(uT * 1.7) * sin(uT * 1.7);
        c += vec3(.85, .05, .09) * north * exp(-a * 5.5) * .55 * beat * mix(1., .5, flip);
        // Сетка координат на полу бездны.
        if (flip > .5) { vec2 g = d.xz / max(.02, -up) * 3.; vec2 q = abs(fract(g) - .5); float w = fwidth(g.x) + fwidth(g.y); float l = smoothstep(.5 - w * .8 - .01, .5, max(q.x, q.y)); c += vec3(.30, .33, .42) * l * smoothstep(.02, .22, -up) * .32; }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 48, 32), m);
  o.name = 'sky'; o.renderOrder = -10; o.frustumCulled = false; o.matrixAutoUpdate = false;
  return o;
}

/** Отражения: чёрный зал с белыми полосами света и красным окном на севере. */
export function coreEnvironment(): THREE.DataTexture {
  const w = 128, h = 64, data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w, el = ((y + 0.5) / h - 0.5) * 180; let r = 0.05, g = 0.055, b = 0.075;
    if (el > 0) { const k = el / 90; r += 0.1 * k; g += 0.11 * k; b += 0.14 * k; }
    // Софтбоксы.
    if (el > 34 && el < 46 && Math.floor(u * 16) % 2 === 0) r = g = b = 2.4; if (el > 62 && Math.floor(u * 6) % 2 === 0) r = g = b = 1.7;
    if (el > -4 && el < 3) { r += 0.35; g += 0.38; b += 0.46; }
    // -Z в равнопромежуточной развёртке — u = 0.25.
    if (Math.abs(u - 0.25) < 0.07 && el > 2 && el < 24) { r = 2.6; g = 0.12; b = 0.2; }
    if (el < -10) { const k = Math.min(1, (-el - 10) / 50); r = 0.05 + 0.1 * (1 - k); g = 0.055 + 0.1 * (1 - k); b = 0.07 + 0.13 * (1 - k); }
    const o = (y * w + x) * 4; data[o] = half(r); data[o + 1] = half(g); data[o + 2] = half(b); data[o + 3] = half(1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}
