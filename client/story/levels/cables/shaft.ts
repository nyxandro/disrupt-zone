/** Даль шахты: башни стоек до горизонта, светящийся туман внизу, купол и отражения для металла. */
import * as THREE from 'three';
import { rng } from '../../../world/skins/paint';

/** Общие часы неба: ставит decor раз в кадр. */
export const shaftClock = { value: 0 };
export const CABLES_SUN = new THREE.Vector3(0.36, 0.86, 0.36).normalize();
const TAIL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export const MIST = '#16224e';

const HASH = 'float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\nvec3 neon(float k) { return k < .42 ? vec3(.07, .78, .95) : k < .66 ? vec3(.5, 1., .2) : k < .88 ? vec3(1., .16, .55) : vec3(1., .6, .16); }';

/** Башни одной сеткой: стойки, огоньки, лампы этажей и неоновые жилы рисует шейдер по метрам грани. */
function towers(): THREE.Mesh {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], seed: number[] = [], idx: number[] = [], r = rng(2025);
  const put = (x: number, z: number, w: number, l: number, y0: number, y1: number) => {
    const s = r();
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const cx = x + (nx * w) / 2, cz = z + (nz * l) / 2; if (nx * (-6 - cx) + nz * (0 - cz) <= -10) continue;
      const half = nx ? l / 2 : w / 2, tx = -nz, tz = nx, o = pos.length / 3;
      for (const [a, y] of [[-1, y0], [1, y0], [1, y1], [-1, y1]] as const) { pos.push(cx - tx * a * half, y, cz - tz * a * half); nor.push(nx, 0, nz); uv.push(a * half + 40, y); seed.push(s); }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  };
  // Ближний круг стоит вплотную к игровому полю, дальше — всё выше и темнее.
  for (let ring = 0; ring < 4; ring++) {
    const n = 26 + ring * 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.12 + ring * 0.13, k = 1 + ring * 0.23 + r() * 0.08, x = -6 + Math.cos(a) * 112 * k, z = Math.sin(a) * 66 * k * (1 + ring * 0.12), w = 7 + r() * 9;
      put(x, z, w, 7 + r() * 9, -70, 14 + r() * 34 + ring * 12);
    }
  }
  // Соседи внутри поля: там, где дороги не проходят.
  for (const [x, z, w, l, top] of [[-96, -30, 9, 12, 30], [-88, -8, 8, 9, 22], [-86, -41, 10, 9, 38], [-20, -40, 9, 10, 30], [-14, -4, 8, 8, 16], [2, -42, 9, 8, 24], [-24, 6, 7, 8, 10], [30, 6, 9, 8, 14], [44, 2, 7, 7, 12], [86, -20, 8, 14, 36], [80, -40, 12, 10, 30], [4, 10, 7, 7, 9], [-52, -44, 14, 8, 34]] as const) put(x, z, w, l, -70, top);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uT: shaftClock, uMist: { value: new THREE.Color(MIST) } },
    vertexShader: 'attribute float aSeed; varying vec2 vM; varying float vS, vD, vY; varying vec3 vN; void main() { vM = uv; vS = aSeed; vN = normal; vec4 w = modelMatrix * vec4(position, 1.); vY = w.y; vec4 v = viewMatrix * w; vD = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float uT; uniform vec3 uMist; varying vec2 vM; varying float vS, vD, vY; varying vec3 vN; ${HASH}
      void main() {
        vec2 bay = vec2(fract(vM.x / 1.6), fract(vM.y / 2.6)), id = floor(vec2(vM.x / 1.6, vM.y / 2.6));
        vec3 c = mix(vec3(.018, .026, .085), vec3(.036, .047, .15), step(.07, bay.x) * step(bay.x, .93) * step(.04, bay.y)); c *= .75 + .5 * max(0., vN.z * .6 + vN.x * .4 + .3);
        // Огоньки: клетка 32×26 см, у каждой свой ритм; вдали расплываются в ровное свечение, чтобы не рябить.
        vec2 cell = vM / vec2(.32, .26), q = floor(cell), f = fract(cell) - .5; float h = h21(q + vS * 91.), on = step(.56, h) * step(.12, bay.x) * step(bay.x, .88);
        float beat = step(.3, fract(uT * (.2 + h21(q + 3.) * 1.6) + h * 9.)), dotk = smoothstep(.3, .16, length(f * vec2(1., .8))), px = fwidth(vM.x) / .32, near = smoothstep(.95, .25, px);
        vec3 lamp = neon(h21(q * 1.7 + vS)); c += lamp * on * (mix(.075, dotk * 1.5, near) * (.25 + .75 * beat)) * (.6 + .8 * h21(id + vS * 7.));
        // Светящиеся этажи и вертикальные жилы на углах.
        float fl = abs(fract(vM.y / 13. + vS) - .5) * 13.; c += mix(vec3(.05, .6, .8), vec3(.9, .1, .5), step(.5, vS)) * smoothstep(.34, .0, fl) * .9;
        float edge = min(fract(vM.x / 8.), 1. - fract(vM.x / 8.)) * 8.; c += neon(vS) * smoothstep(.16, .02, edge) * .55 * step(.45, h21(vec2(floor(vM.x / 8. + .5), vS * 50.)));
        float far = 1. - exp(-vD * .0088), low = smoothstep(4., -26., vY); vec3 mist = mix(uMist, mix(vec3(.06, .42, .6), vec3(.55, .08, .42), .5 + .5 * sin(vM.x * .05 + vS * 6.)), low * .55);
        gl_FragColor = vec4(mix(c, mist * (.46 + low * .95), clamp(far * .82 + low * .75, 0., 1.)), 1.); ${TAIL} }`,
  }));
  m.name = 'shaft-towers'; m.matrixAutoUpdate = false; m.frustumCulled = false;
  return m;
}

/** Туман бездны: три слоя, подсвеченных бирюзой и пурпуром. */
function abyss(): THREE.Mesh {
  const g = new THREE.BufferGeometry(), pos: number[] = [], lay: number[] = [], idx: number[] = [], R = 210;
  [-13, -17, -22].forEach((y, i) => { const o = pos.length / 3; for (const [x, z] of [[-R, -R], [R, -R], [R, R], [-R, R]]) { pos.push(x, y, z); lay.push(i); } idx.push(o, o + 2, o + 1, o, o + 3, o + 2); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLay', new THREE.Float32BufferAttribute(lay, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uT: shaftClock }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute float aLay; varying vec3 vW; varying float vL; void main() { vL = aLay; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec3 vW; varying float vL; ${HASH}
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
      void main() { vec2 p = vW.xz * .035 + vL * 7.3 + vec2(uT * .012, -uT * .009) * (1. + vL * .4); float a = n(p) * .55 + n(p * 2.3 + 4.) * .3 + n(p * 5.1) * .15, tint = n(vW.xz * .014 + vL * 3. + uT * .004);
        float d = distance(vW, cameraPosition), k = smoothstep(.22 - vL * .06, .72, a) * (.42 + vL * .2) * smoothstep(2., 16., d);
        vec3 c = mix(vec3(.05, .5, .72), vec3(.72, .1, .5), smoothstep(.35, .68, tint)); c = mix(c, vec3(.35, .95, .3), smoothstep(.76, .9, tint) * .5);
        gl_FragColor = vec4(c * (.34 + a * .5), k); ${TAIL} }`,
  }));
  m.name = 'shaft-mist'; m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = -4;
  return m;
}

export function cablesSky(): THREE.Object3D {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uT: shaftClock },
    // Купол едет вместе с камерой и лежит на дальней плоскости: иначе с края карты его дальний бок обрезался бы чёрным пятном.
    vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    // Наверху, в конце шахты, — квадратик ночного неба с салютом: праздник идёт без нас.
    fragmentShader: `uniform float uT; varying vec3 vD; ${HASH}
      void main() { float y = vD.y; vec3 c = mix(vec3(.05, .09, .24), vec3(.012, .016, .06), smoothstep(-.05, .7, y)); c = mix(c, mix(vec3(.04, .32, .48), vec3(.4, .06, .34), .5 + .5 * sin(atan(vD.z, vD.x) * 2.)), smoothstep(.12, -.5, y) * .85);
        if (y > .5) { vec2 p = vD.xz / y; float box = max(abs(p.x), abs(p.y)); c += vec3(.12, .2, .5) * smoothstep(.5, .16, box) * .5; if (box < .2) { c = vec3(.05, .07, .2) + vec3(.9) * step(.985, h21(floor(p * 260.)));
          for (int i = 0; i < 4; i++) { float s = float(i) * 1.7, k = fract(uT * .33 + s * .31), e = floor(uT * .33 + s * .31); vec2 o = (vec2(h21(vec2(e, s)), h21(vec2(s, e))) - .5) * .3, q = p - o; float a = atan(q.y, q.x), l = length(q); c += neon(h21(vec2(e + s, 3.))) * smoothstep(.02, .0, abs(l - k * .1)) * step(.4, sin(a * 14.)) * (1. - k) * 3.; } } c += vec3(.2, .5, .9) * smoothstep(.02, .0, abs(box - .2)); }
        gl_FragColor = vec4(c, 1.); ${TAIL} }`,
  }));
  dome.renderOrder = -10; dome.matrixAutoUpdate = false; dome.frustumCulled = false; dome.name = 'shaft-dome';
  g.add(dome, towers(), abyss());
  return g;
}

/** Что отражает металл: чернота, над головой холодный свет, по бокам бирюзовые и пурпурные полосы, снизу — зарево тумана. */
export function cablesEnvironment(): THREE.DataTexture {
  const w = 128, h = 64, data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat, c = new THREE.Color();
  const top = new THREE.Color('#5a78c8'), wall = new THREE.Color('#1a2152'), low = new THREE.Color('#6a2f86'), cyan = new THREE.Color('#22e2f5'), pink = new THREE.Color('#ff3fa0'), lime = new THREE.Color('#8dff4a'), sky = new THREE.Color('#d8ecff');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w, el = ((y + 0.5) / h - 0.5) * 180;
    c.copy(wall); if (el > 0) c.lerp(top, Math.min(1, el / 55)); else c.lerp(low, Math.min(1, -el / 40));
    const col = Math.floor(u * 14), f = (u * 14) % 1; if (f > 0.38 && f < 0.56 && el > -28 && el < 44) c.copy(col % 3 === 0 ? pink : col % 3 === 1 ? cyan : lime).multiplyScalar(1.7);
    if (el > 8 && el < 11 && f > 0.1) c.copy(cyan).multiplyScalar(1.1);
    if (el > 56 && el < 80 && Math.floor(u * 10) % 2 === 0) c.copy(sky).multiplyScalar(1.8);
    const o = (y * w + x) * 4; data[o] = half(c.r); data[o + 1] = half(c.g); data[o + 2] = half(c.b); data[o + 3] = half(1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}
