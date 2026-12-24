/** Живая земля: трава с ветром, кубики недорисованного мира у обрывов, река пикселей. */
import * as THREE from 'three';
import type { World } from '../../../../shared/sim/world';
import type { Quality } from '../../../contracts';
import { ISLES } from '../../../../shared/story/levels/slop/land';
import { ARENA, H, HOUSE, HOUSES } from '../../../../shared/story/levels/slop/spots';
import { NOISE, SLOP_TIME } from './sky';
import { seeded } from './flesh';

/** Пучок: пять травинок, у каждой три вершины-пары; верх гнётся ветром. */
function tuft(): THREE.BufferGeometry {
  const pos: number[] = [], bend: number[] = [], idx: number[] = [], r = seeded(4);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + r(), l = 0.2 + r() * 0.2, w = 0.026 + r() * 0.012, x = Math.cos(a) * 0.09, z = Math.sin(a) * 0.09, tx = Math.cos(a), tz = Math.sin(a), o = pos.length / 3;
    pos.push(x - tz * w, 0, z + tx * w, x + tz * w, 0, z - tx * w, x + tx * l * 0.22 - tz * w * 0.7, l * 0.6, z + tz * l * 0.22 + tx * w * 0.7, x + tx * l * 0.22 + tz * w * 0.7, l * 0.6, z + tz * l * 0.22 - tx * w * 0.7, x + tx * l * 0.6, l, z + tz * l * 0.6); bend.push(0, 0, 0.45, 0.45, 1);
    idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('bend', new THREE.Float32BufferAttribute(bend, 1)); g.setIndex(idx); return g;
}
/** Травинок на метр; трава сеется делянками, дальние не рисуются. */
const PLOT = 15, GRASS_FAR = 44;
const MANY: Record<Quality, number> = { low: 1, medium: 3, high: 4.6 };

export function grass(world: World, quality: Quality): { mesh: THREE.InstancedMesh[]; update(eye: THREE.Vector3): void; dispose(): void } {
  const r = seeded(99), geo = tuft(), spots = new Map<string, number[][]>();
  for (const b of world.map.boxes) {
    if (b.mat !== 'slop:moss') continue;
    const w = b.max[0] - b.min[0], d = b.max[2] - b.min[2], n = w * d * MANY[quality], y = b.max[1];
    for (let i = 0; i < n || (n < 1 && r() < n && i < 1); i++) {
      const x = b.min[0] + r() * w, z = b.min[2] + r() * d, h = world.ray(x, y + 1.4, z, 0, -1, 0, 2);
      // В домиках ковёр, а не лужайка.
      if (!h || Math.abs(y + 1.4 - h.t - y) > 0.02 || HOUSES.some((q) => Math.abs(x - q.x) < HOUSE.half && Math.abs(z - q.z) < HOUSE.half)) continue;
      const k = `${Math.floor(x / PLOT)},${Math.floor(z / PLOT)}`, list = spots.get(k) ?? []; spots.set(k, list); list.push([x, y, z]);
    }
  }
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uT: SLOP_TIME },
    vertexShader: `attribute float bend; uniform float uT; varying float vB; varying vec3 vC; ${NOISE}
      void main(){ vec4 o = instanceMatrix * vec4(0., 0., 0., 1.); float far = distance(o.xyz, cameraPosition), k = 1. - smoothstep(26., ${GRASS_FAR}., far); vec3 p = position; p.y *= mix(.3, 1., k); vec4 w = instanceMatrix * vec4(p * step(.02, k), 1.);
        float g = vn(o.xz * .22 + uT * .7); w.x += bend * (sin(uT * 1.9 + o.x * .7 + o.z) * .05 + (g - .4) * .22); w.z += bend * (g - .5) * .14; vB = bend; vC = instanceColor; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: 'varying float vB; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * mix(.42, 1.15, vB), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(), tones = ['#5fc83a', '#8fe03a', '#35b86a', '#c8f04a', '#22b09a'];
  const mesh = [...spots.values()].map((list) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z], i) => { const k = 0.8 + r() * 0.9; m.setMatrixAt(i, m4.compose(p.set(x, y, z), q.setFromAxisAngle(up, r() * 6.283), s.set(k, k * (0.8 + r() * 0.5), k))); m.setColorAt(i, r() > 0.965 ? c.set(['#ff5fb8', '#ffd23f', '#a45bff'][Math.floor(r() * 3)]) : c.set(tones[Math.floor(r() * tones.length)])); });
    m.computeBoundingSphere(); m.name = 'grass'; return m;
  });
  return { mesh, update(eye) { for (const m of mesh) { const b = m.boundingSphere!; m.visible = b.center.distanceTo(eye) - b.radius < GRASS_FAR; } }, dispose() { geo.dispose(); mat.dispose(); for (const m of mesh) m.dispose(); } };
}

/** Кубики у обрывов: мир ещё дорисовывается, крошка всплывает, мигает и пропадает. */
export function crumbs(quality: Quality): THREE.InstancedMesh {
  const n = { low: 160, medium: 420, high: 700 }[quality], r = seeded(7), geo = new THREE.BoxGeometry(1, 1, 1), seed = new Float32Array(n * 4), at = new Float32Array(n * 3);
  const all = [...ISLES.map((o) => ({ y: o.y, blobs: o.blobs })), { y: H.arena, blobs: [[ARENA.x, ARENA.z, ARENA.out, ARENA.out]] as const }, { y: H.temple, blobs: [[9, -60.5, 17.5, 13]] as const }], area = all.map((o) => o.blobs.reduce((s, b) => s + b[2] + b[3], 0)), sum = area.reduce((a, b) => a + b, 0);
  // Только над пропастью: крошка, всплывающая сквозь тропинку, лезла бы в глаза.
  const land = (x: number, z: number) => all.some((o) => o.blobs.some((b) => ((x - b[0]) / (b[2] + 0.5)) ** 2 + ((z - b[1]) / (b[3] + 0.5)) ** 2 < 1));
  for (let i = 0, guard = 0; i < n && guard < n * 20; guard++) {
    let k = r() * sum, j = 0; while (j < all.length - 1 && k > area[j]) k -= area[j++];
    const b = all[j].blobs[Math.floor(r() * all[j].blobs.length)], a = r() * 6.283, d = 1.06 + r() * 0.24, x = b[0] + Math.cos(a) * b[2] * d, z = b[1] + Math.sin(a) * b[3] * d;
    if (land(x, z)) continue;
    at.set([x, all[j].y - 2.6 - r() * 6, z], i * 3); seed.set([r(), r(), r(), 0.09 + r() ** 3 * 0.36], i * 4); i++;
  }
  geo.setAttribute('at', new THREE.InstancedBufferAttribute(at, 3)); geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
  const m = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
    uniforms: { uT: SLOP_TIME },
    vertexShader: `attribute vec3 at; attribute vec4 seed; uniform float uT; varying vec3 vC; varying vec3 vN;
      vec3 pal(float k){ return k < .2 ? vec3(1., .16, .42) : k < .4 ? vec3(.02, .62, .55) : k < .6 ? vec3(1., .5, .05) : k < .8 ? vec3(.35, .10, .85) : vec3(.55, .9, .1); }
      void main(){ float l = fract(uT * (.03 + seed.x * .05) + seed.y), pop = smoothstep(0., .12, l) * (1. - smoothstep(.78, 1., l)); vec3 p = floor((at + vec3(sin(uT * .3 + seed.z * 20.) * .5, l * 5., cos(uT * .24 + seed.x * 30.) * .5)) * 4.) / 4.; pop *= smoothstep(2.5, 9., distance(p, cameraPosition));
        vC = pal(fract(seed.z * 7.3)); vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(p + position * seed.w * pop, 1.); }`,
    fragmentShader: 'varying vec3 vC; varying vec3 vN; void main(){ gl_FragColor = vec4(vC * (.62 + .5 * max(0., dot(vN, vec3(.42, .76, .5)))), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }), n);
  m.frustumCulled = false; m.name = 'crumbs'; return m;
}

/** Река: лента пикселей течёт по воздуху с востока на запад и срывается вниз. */
export function river(): THREE.Mesh {
  const W = 64, D = 14, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= W; i++) for (let j = 0; j <= D; j++) {
    const k = i / W, x = 62 - k * 116, wide = 8.2 + Math.sin(k * 9) * 1.4, z = -18.6 + Math.sin(k * 5.2) * 1.6 + (j / D - 0.5) * 2 * wide, fall = Math.max(0, k - 0.86) / 0.14, rise = Math.max(0, 0.12 - k) / 0.12;
    pos.push(x + fall * fall * 6, 21.4 - fall * fall * 26 + rise * rise * 13, z); uv.push(k * 116, (j / D - 0.5) * 2);
    if (i < W && j < D) { const o = i * (D + 1) + j; idx.push(o, o + 1, o + D + 1, o + 1, o + D + 2, o + D + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uT: SLOP_TIME },
    vertexShader: `uniform float uT; varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vec3 p = position; p.y += sin(p.x * .5 + uT * 2.2) * .12 + sin(p.z * .9 - uT * 1.6) * .1; vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uT; varying vec2 vU; varying vec3 vP; ${NOISE}
      void main(){ vec2 g = vec2(vU.x + uT * 5., vP.z) * 2.2, c = floor(g), slow = floor(vec2(vU.x + uT * 3.2, vP.z) * .8); float r = h21(c), n = vn(c * .16), e = abs(vU.y) + (h21(floor(vec2(vU.x + uT * 5., vP.z) * 1.1)) - .5) * .5;
        if (e > 1.) discard;
        vec3 col = mix(vec3(.02, .22, .72), vec3(.03, .66, .82), n); col = mix(col, vec3(.55, .16, .85), step(.72, h21(slow)) * .55); col = mix(col, vec3(.75, 1., .98), step(.90, r + n * .12)); col = mix(col, vec3(1., .35, .66), step(.975, r)); col = mix(col, vec3(.85, 1., 1.), smoothstep(.72, 1., e) * .8);
        vec2 q = abs(fract(g) - .5); col *= 1. - .22 * smoothstep(.38, .5, max(q.x, q.y)); gl_FragColor = vec4(col * 1.12, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  m.name = 'river'; m.frustumCulled = false; return m;
}
