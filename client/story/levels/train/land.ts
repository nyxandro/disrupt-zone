/** Мир, который летит мимо: путь на эстакаде, тундра внизу, лес, щиты, опоры. Всё неподвижно собрано кусками, а едут куски. */
import * as THREE from 'three';
import type { Builder } from '../../../world/props/build';
import { seeded } from '../../../world/props/build';
import { FAT, block, icon, picture, screenMat, skull, text, fill, type G } from '../../../world/props/paint';
import { bar, fuse, raw, rod } from '../../../world/props/factoryKit';
import * as F from '../../../world/props/forms';
import { BIG } from '../../../../shared/story/levels/train/deadline';
import { BX, HALF_P, PX, RAILTOP, SPEED } from '../../../../shared/story/levels/train/layout';
import { HAZE, NOISE, SKY_TIME } from './sky';

const GROUND = -17;
/** Во что собрана неподвижная куча деталей: один меш на краски и огни, ещё по одному на лист картинок. */
export function heap(make: (b: Builder) => void, base = 0.85): THREE.Group {
  const g = new THREE.Group();
  for (const f of fuse(1, base, [{ at: [0, 0, 0], make }], false)) { const m = new THREE.Mesh(f.geometry, f.material); m.receiveShadow = false; m.matrixAutoUpdate = true; g.add(m); }
  return g;
}

// ───────────── Путь ─────────────
const MODULE = 8, LONG = 41;
/** Половина обычной колеи, м, и во сколько раз она шире у Дедлайна. */
const GAUGE = 0.95, WIDE = (1.35 * BIG) / GAUGE;
/** Модуль эстакады: плита, шпалы, рельсы, бортовые огни. Повторяется, поэтому сдвига на 8 м хватает навсегда. */
function track(): THREE.Group {
  const g = heap((b) => {
    // У Дедлайна колея вдвое шире: иначе такую тушу рельсы не держат.
    for (const [x, w, k] of [[0, 3.5, 1], [PX, 3.7, 1], [BX, 4.3, WIDE]] as const) {
      raw(b, w * 2, 0.5, MODULE, '#5a62a0', x, RAILTOP - 0.5, 0); raw(b, w * 2 - 0.8, 0.08, MODULE, '#c9d8ff', x, RAILTOP - 0.22, 0);
      for (let i = 0; i < 10; i++) raw(b, 2.7 * k, 0.14, 0.26, i % 3 ? '#6d4a4a' : '#7c5550', x, RAILTOP - 0.14, -MODULE / 2 + (i + 0.5) * 0.8);
      for (const s of [-1, 1]) {
        raw(b, 0.1 * k, 0.16, MODULE, '#e8efff', x + s * GAUGE * k, RAILTOP - 0.04, 0, { f: 'metal' }); raw(b, 0.24 * k, 0.05, MODULE, '#8d6a63', x + s * GAUGE * k, RAILTOP - 0.09, 0);
        raw(b, 0.3, 0.62, MODULE, '#6a74b8', x + s * (w - 0.15), RAILTOP - 0.05, 0); raw(b, 0.36, 0.08, MODULE, '#e4edff', x + s * (w - 0.15), RAILTOP + 0.28, 0);
        bar(b, 0.05, 0.07, 2.6, x === BX ? '#ff3b47' : s > 0 ? '#ffb04a' : '#35d6ff', 3, x + s * (w - 0.33), RAILTOP + 0.05, 1.2);
      }
    }
    // Опора эстакады и ригель.
    for (const [x, w] of [[(BX), 3.4], [PX / 2, 8.6]] as const) { raw(b, w * 2, 1.1, 1.5, '#474f90', x, RAILTOP - 1.3, 0); for (const s of [-1, 1]) raw(b, 1.2, 14, 1.2, '#3d4482', x + s * w * 0.6, RAILTOP - 8.6, 0); }
  });
  const out = new THREE.Group();
  for (const o of [...g.children] as THREE.Mesh[]) {
    const m = new THREE.InstancedMesh(o.geometry, o.material as THREE.Material, LONG), q = new THREE.Matrix4();
    for (let i = 0; i < LONG; i++) m.setMatrixAt(i, q.makeTranslation(0, 0, 100 - i * MODULE));
    m.frustumCulled = false; m.receiveShadow = false; m.name = 'track'; out.add(m);
  }
  return out;
}

// ───────────── Земля ─────────────
/** Тундра: снежные волны, замёрзшая река с неоном подо льдом, дальше всё тонет в зареве. */
function tundra(): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    fog: false, uniforms: { uT: SKY_TIME },
    vertexShader: 'varying vec3 vW; void main(){ vW = vec3(position.x + cameraPosition.x, ' + GROUND.toFixed(1) + ', position.z + cameraPosition.z); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
    fragmentShader: /* glsl */`uniform float uT; varying vec3 vW; ${NOISE} ${HAZE}
      void main(){
        vec2 p = vec2(vW.x, vW.z - uT * ${SPEED.toFixed(1)}); float dist = distance(vW.xz, cameraPosition.xz);
        float hill = fbm(p * .035), fine = vn(p * .35), lit = clamp((fbm(p * .035 + vec2(.03, -.05)) - hill) * 9. + .55, 0., 1.);
        vec3 c = mix(vec3(.055, .065, .22), vec3(.34, .42, .80), lit * .8 + fine * .12);
        // Река: петляет, трещины светятся.
        float bend = sin(p.y * .021) * 26. + sin(p.y * .008) * 30., r = abs(p.x + 46. - bend), ice = smoothstep(15., 12., r);
        vec2 q = p * .32; float cr = abs(vn(q + vn(q * 1.7) * 1.6) - .5), glow = smoothstep(.05, .0, cr);
        vec3 water = vec3(.02, .07, .16) + mix(vec3(.05, .9, 1.), vec3(1., .2, .8), smoothstep(.3, .7, vn(p * .02))) * glow * 1.3;
        c = mix(c, water, ice); c += vec3(.1, .8, 1.) * smoothstep(3., .0, abs(r - 13.5)) * .22;
        // Огни далёких посёлков россыпью.
        vec2 cell = floor(p / 13.); float s = h21(cell); vec2 o = (fract(p / 13.) - vec2(h21(cell + 5.), h21(cell + 9.)) * .8 - .1) * 13.;
        c += step(.86, s) * (1. - ice) * exp(-dot(o, o) * .22) * mix(vec3(1., .62, .22), vec3(1., .3, .7), step(.96, s)) * 1.2;
        vec3 d = normalize(vec3(vW.x - cameraPosition.x, 0., vW.z - cameraPosition.z));
        gl_FragColor = vec4(mix(c, hazeAt(d), smoothstep(30., 215., dist)), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(460, 460, 1, 1).rotateX(-Math.PI / 2), m);
  o.frustumCulled = false; o.renderOrder = -6; o.name = 'tundra';
  return o;
}

// ───────────── Лес, щиты, избушки ─────────────
const CHUNK = 160, CHUNKS = 6, SPAN = CHUNK * CHUNKS;
const road = (g: G, w: number, h: number, bg: string, edge: string, lines: string[], ink: string) => { fill(g, bg, 0, 0, w, h); g.strokeStyle = edge; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); block(g, lines, 34, 24, w - 68, h - 48, { color: ink, font: FAT }); };
const ADS: ((g: G, w: number, h: number) => void)[] = [
  (g, w, h) => road(g, w, h, '#0a1436', '#35d6ff', ['ДО РЕЛИЗА', '0 КМ'], '#ffffff'), (g, w, h) => road(g, w, h, '#2a0a26', '#ff5fb0', ['ТУТ МОГЛА БЫТЬ', 'ВАША ЗАРПЛАТА'], '#ffd23f'),
  (g, w, h) => road(g, w, h, '#0b2a1c', '#7cff9b', ['СЛЕДУЮЩАЯ:', 'ВЫГОРАНИЕ-ТОВАРНОЕ'], '#ffffff'), (g, w, h) => { road(g, w, h, '#2b0b12', '#ff3b47', ['', ''], '#fff'); icon(g, 110, h / 2, 74, skull); block(g, ['ТОРМОЗА', 'В БЭКЛОГЕ'], 210, 30, w - 250, h - 60, { color: '#ff7d4d' }); },
  (g, w, h) => road(g, w, h, '#ffd23f', '#1b1a2b', ['ГОРОДОК 404', 'НАСЕЛЕНИЕ: null'], '#1b1a2b'), (g, w, h) => road(g, w, h, '#0a1436', '#ffb04a', ['ВЫ ПРОЕХАЛИ', 'СВОЮ МОЛОДОСТЬ'], '#ffb04a'),
  (g, w, h) => { road(g, w, h, '#12163a', '#ffffff', ['', ''], '#fff'); text(g, 'НАНИМАЕМ', w / 2, 78, { size: 92, color: '#7cff9b', max: w - 80 }); text(g, 'никого', w / 2, 170, { size: 60, color: '#ff5fb0', max: w - 80 }); },
  (g, w, h) => road(g, w, h, '#2a1a06', '#ffc928', ['ОПТИМИЗИРУЙ', 'МАШИНИСТА'], '#ffffff'),
];
const adArt = (n: number) => { const t = picture('train-road', 1024, 1024, (g) => ADS.forEach((d, i) => { g.save(); g.translate((i % 2) * 512, Math.floor(i / 2) * 256); g.beginPath(); g.rect(0, 0, 512, 256); g.clip(); d(g, 512, 256); g.restore(); })), x = n % 2, y = Math.floor(n / 2); return { mat: screenMat(t, 1.1), u0: x / 2 + 0.002, u1: x / 2 + 0.498, v0: 1 - (y + 1) / 4 + 0.002, v1: 1 - y / 4 - 0.002 }; };

function spruce(b: Builder, x: number, z: number, s: number, k: number) {
  const c = ['#2b4a8c', '#27607e', '#4b3f94'][k % 3], glow = ['#35d6ff', '#ff5fb0', '#7cff9b', '#ffc928'][k % 4];
  rod(b, 0.25 * s, 0.35 * s, 2 * s, '#3b2a4c', x, GROUND + s, z, { seg: 5 });
  for (let i = 0; i < 3; i++) { const r = (2.6 - i * 0.7) * s, y = GROUND + (2.2 + i * 1.9) * s; b.add(F.form(`cone${i}`, () => new THREE.ConeGeometry(1, 1, 7)), c, x, y, z, { s: [r, 3 * s, r] }); b.add(F.form(`snowcone${i}`, () => new THREE.ConeGeometry(1, 1, 7)), '#dfeaff', x, y + 0.72 * s, z, { s: [r * 0.55, 1.6 * s, r * 0.55] }); }
  if (k % 3 === 0) for (let i = 0; i < 6; i++) { const a = i * 1.9, h = 1.6 + i * 0.95, r = (2.5 - i * 0.34) * s; bar(b, 0.34 * s, 0.34 * s, 0.34 * s, glow, 3.5, x + Math.cos(a) * r, GROUND + h * s, z + Math.sin(a) * r); }
}
/** Избушка-датацентр: дымит, стойки светятся в окнах. */
function hut(b: Builder, x: number, z: number, s: number, k: number) {
  b.in(x, GROUND, z, [0, k * 1.3, 0], () => {
    raw(b, 9, 5, 7, '#4a3a6e', 0, 2.5, 0); b.add(F.sideProfile([[-4.4, 4.8], [4.4, 4.8], [0, 8.4]], 10, 0), '#e4edff', 0, 0, 0); raw(b, 1, 3, 1, '#7c5550', 2.6, 8, 1.2);
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) bar(b, 1.5, 1.7, 0.1, ['#ffc46a', '#35d6ff', '#ff5fb0'][(i + k) % 3], 2.6, -2.8 + i * 2.8, 2.6, q * 3.52); for (const q of [-1, 1]) bar(b, 0.1, 1.7, 1.5, '#ffc46a', 2.6, q * 4.52, 2.6, 0);
  }, s);
}
function billboard(b: Builder, x: number, z: number, n: number) {
  // Лицом к хвосту поезда и чуть к вагонам: читают те, кто бежит вперёд.
  b.in(x, -3, z, [0, x > 0 ? -0.5 : 0.5, 0], () => { for (const s of [-1, 1]) raw(b, 0.6, 18, 0.6, '#3d4482', s * 4, -7, -0.5); raw(b, 13, 6.8, 0.5, '#2b3168', 0, 5, -0.4); b.pic(12.4, 6.2, adArt(n), 0, 5, 0); b.pic(12.4, 6.2, adArt((n * 3 + 5) % ADS.length), 0, 5, -0.7, { r: [0, Math.PI, 0] }); for (let i = 0; i < 4; i++) bar(b, 0.7, 0.2, 0.7, '#fff2cf', 3, -4.6 + i * 3.1, 1.3, 0.8); raw(b, 13.4, 0.5, 1, '#e8f0ff', 0, 8.6, -0.3); });
}
function wild(n: number): THREE.Group {
  const r = seeded(n * 71 + 9);
  return heap((b) => {
    for (let i = 0; i < 46; i++) { const side = i % 2 ? 1 : -1, d = 9 + r() ** 1.5 * 95, x = side > 0 ? 17 + d : -21 - d, s = 0.8 + r() * 1.3; if (side < 0 && d > 6 && d < 46) continue; spruce(b, x, r() * CHUNK, s, Math.floor(r() * 97)); }
    for (let i = 0; i < 5; i++) { const side = r() > 0.5 ? 1 : -1, x = side * (70 + r() * 70); b.add(F.form('drift', () => new THREE.SphereGeometry(1, 10, 6)), i % 2 ? '#8ea4ea' : '#a7b9f2', x, GROUND - 1, r() * CHUNK, { s: [18 + r() * 20, 5 + r() * 9, 20 + r() * 26] }); }
    hut(b, 34 + r() * 20, 40 + r() * 80, 0.9 + r() * 0.5, n); if (n % 2) hut(b, -72 - r() * 16, r() * CHUNK, 1.3, n + 3);
    billboard(b, 25 + r() * 3, 30 + r() * 20, (n * 2) % ADS.length); billboard(b, -31 - r() * 3, 110 + r() * 20, (n * 2 + 1) % ADS.length);
    // Опоры сети с натриевыми фонарями: по ним чувствуется скорость.
    for (let i = 0; i < 5; i++) {
      const z = 16 + i * 32;
      for (const s of [-1, 1]) {
        // Слева столбы стоят на земле поодаль: вылет фонаря не должен проходить сквозь Дедлайна.
        const x = s > 0 ? PX + HALF_P + 1.7 : BX - 11; if (s > 0) raw(b, 0.34, 12.4, 0.34, '#6a74b8', x, 4.4, z); else raw(b, 0.44, 28, 0.44, '#6a74b8', x, -3.4, z); raw(b, 5.2, 0.2, 0.2, '#6a74b8', x - s * 2.4, 9.8, z); raw(b, 4.4, 0.12, 0.12, '#8b95d6', x - s * 2.1, 8.6, z, { r: [0, 0, s * 0.27] });
        raw(b, 1.1, 0.16, 0.42, '#3d4482', x - s * 3.4, 9.55, z); bar(b, 0.9, 0.08, 0.34, '#ffb04a', 5, x - s * 3.4, 9.44, z); bar(b, 0.16, 0.5, 0.2, '#ff3b47', 3, x, 10.9, z);
      }
    }
  });
}

/** Дальний город по бокам: две ленты с огнями, растворённые в зареве. */
function skyline(): THREE.Mesh {
  const map = picture('train-skyline', 2048, 256, (g, w, h) => {
    const r = seeded(404); g.clearRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) { const W = 14 + r() * 44, H = 26 + r() ** 2 * 190, x = r() * w; for (const o of [-w, 0]) { g.fillStyle = ['#1b1a4e', '#211c58', '#161c46'][i % 3]; g.fillRect(x + o, h - H, W, H); } for (let y = h - H + 6; y < h - 6; y += 8) for (let k = 0; k < W / 7 - 1; k++) if (r() > 0.6) { g.fillStyle = ['#ffc46a', '#6fe6ff', '#ff86c8', '#ffe9c2'][Math.floor(r() * 4)]; for (const o of [-w, 0]) g.fillRect(x + o + 3 + k * 7, y, 3, 3.5); } }
  });
  map.wrapS = THREE.RepeatWrapping;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { uMap: { value: map }, uT: SKY_TIME },
    vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); w.z += cameraPosition.z; vW = w.xyz; vU = vec2(w.z, position.y); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uMap; uniform float uT; varying vec2 vU; varying vec3 vW; ${HAZE} void main(){ vec4 t = texture2D(uMap, vec2((vU.x - uT * ${(SPEED * 0.7).toFixed(1)}) / 380., (vU.y + 21.) / 62.)); if (vU.y > 40.) t.a = 0.; vec3 d = normalize(vec3(vW.x - cameraPosition.x, 0., vW.z - cameraPosition.z)); float far = smoothstep(120., 225., distance(vW.xz, cameraPosition.xz)); gl_FragColor = vec4(mix(t.rgb * t.rgb * 1.5, hazeAt(d), .32 + far * .68), t.a * (1. - far)); #include <colorspace_fragment>\n}`.replace('#include', '\n#include'),
  });
  const g = new THREE.BufferGeometry(), pos: number[] = [], idx: number[] = [];
  for (const x of [-128, 128]) { const o = pos.length / 3; pos.push(x, -21, -200, x, -21, 200, x, 41, 200, x, 41, -200); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -7; o.name = 'skyline';
  return o;
}

export interface Land { group: THREE.Group; update(sec: number, eye: THREE.Vector3): void; dispose(): void }
export function createLand(): Land {
  const group = new THREE.Group(), rails = track(), chunks = Array.from({ length: CHUNKS }, (_, i) => wild(i)), extra = [tundra(), skyline()];
  group.add(rails, ...chunks, ...extra); group.name = 'train-land';
  return {
    group,
    update(sec, eye) {
      const way = sec * SPEED;
      rails.position.z = (way % MODULE) + Math.round(eye.z / MODULE) * MODULE;
      chunks.forEach((c, i) => { let z = (i * CHUNK + way - eye.z) % SPAN; if (z < 0) z += SPAN; z += eye.z - SPAN + 220; c.position.z = z; c.visible = z < eye.z + 215 && z > eye.z - 215 - CHUNK; });
    },
    dispose() { group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); for (const e of extra) (e.material as THREE.Material).dispose(); },
  };
}
