/**
 * Частицы: один массив чисел, один вызов отрисовки на всё. Обычные и светящиеся живут вместе
 * за счёт умноженной альфы: у светящихся фон просто не затемняется.
 */
import * as THREE from 'three';
import { particleAtlas, type Cell } from './atlas';

/** 0 — лицом к камере, 1 — вытянута вдоль скорости, 2 — плашмя по нормали, 3 — неподвижный отрезок. */
export const FACE = 0, STREAK = 1, FLAT = 2, SEGMENT = 3;

export interface Style {
  cells: readonly Cell[];
  life: readonly [number, number];
  /** Высота в начале и конце жизни, метры. */
  size: readonly [number, number];
  /** Разброс размера, 0..1. */
  vary: number;
  mode: number;
  /** Цвета-множители; значения больше 1 светятся. */
  colors: readonly (readonly [number, number, number])[];
  /** 1 — свет, 0 — обычная краска. */
  add: number;
  alpha: number;
  grav: number;
  /** Торможение; меньше нуля — разгон. */
  drag: number;
  /** Разброс угловой скорости и начального угла. */
  spin: number;
  turn: number;
  /** Доля жизни на проявление и степень угасания (больше — держится дольше). */
  fadeIn: number;
  fade: number;
  /** Выскакивает с перелётом, как мультяшная надпись. */
  pop: boolean;
  /** Прилетает сверху и шлёпается на место, как печать. */
  slam: boolean;
  /** Длина полосы: секунды полёта, которые она покрывает. */
  stretch: number;
  /** Пол: 0 — не замечать, иначе доля скорости после отскока. */
  bounce: number;
  /** Кувыркание монетки: полуобороты в секунду. */
  flip: number;
  /** Плавное блуждание, м/с². */
  wander: number;
  /** На сколько метров подтянуть к камере, чтобы не тонуло в телах. */
  pull: number;
}

const BASE: Style = {
  cells: ['soft'], life: [0.4, 0.6], size: [0.1, 0.1], vary: 0.3, mode: FACE, colors: [[1, 1, 1]], add: 0, alpha: 1,
  grav: 0, drag: 0, spin: 0, turn: 0, fadeIn: 0, fade: 2, pop: false, slam: false, stretch: 0, bounce: 0, flip: 0, wander: 0, pull: 0,
};
export const style = (s: Partial<Style>): Style => ({ ...BASE, ...s });

/** Поля одной частицы в общем массиве. */
export const F = {
  X: 0, Y: 1, Z: 2, ROT: 3, VX: 4, VY: 5, VZ: 6, SPIN: 7, AGE: 8, LIFE: 9, S0: 10, S1: 11, CELL: 12, ASPECT: 13, ADD: 14, MODE: 15,
  R: 16, G: 17, B: 18, A: 19, GRAV: 20, DRAG: 21, FLOOR: 22, BOUNCE: 23, AX: 24, AY: 25, AZ: 26, STRETCH: 27,
  OX: 28, OY: 29, PULL: 30, FADEIN: 31, FADE: 32, POP: 33, FLIP: 34, WANDER: 35,
} as const;
const N = 36;
const OUT = 20;
const NO_FLOOR = -1e6;
/** За сколько секунд печать долетает до бумаги. */
export const SLAM = 0.12;

const VERT = /* glsl */ `
uniform vec4 uRects[RECTS];
attribute vec4 aPos; attribute vec4 aAxis; attribute vec4 aSize; attribute vec4 aColor; attribute vec4 aOff;
varying vec2 vUv; varying vec4 vColor; varying float vAdd; varying vec2 vEnds;
void main() {
  vEnds = vec2(1.0);
  vec4 r = uRects[int(aSize.z + 0.5)];
  vUv = r.xy + r.zw * (position.xy + 0.5);
  vColor = aColor; vAdd = aSize.w;
  vec2 c = position.xy;
  float s = sin(aPos.w), k = cos(aPos.w);
  vec3 mv;
  float nearFade = 1.0;
  if (aAxis.w < 0.5) {
    mv = (viewMatrix * vec4(aPos.xyz, 1.0)).xyz;
    vec2 q = c * aSize.xy;
    mv.xy += vec2(q.x * k - q.y * s, q.x * s + q.y * k) + aOff.xy * aSize.y;
    nearFade = smoothstep(0.08, 0.35 + aSize.y * 0.4, -mv.z);
  } else if (aAxis.w < 1.5) {
    vec3 a = mat3(viewMatrix) * aAxis.xyz;
    mv = (viewMatrix * vec4(aPos.xyz, 1.0)).xyz + a * c.x;
    vec3 side = cross(a, mv);
    mv += side / max(length(side), 1e-5) * c.y * aSize.y;
    nearFade = smoothstep(0.05, 0.3, -mv.z);
    // У неподвижных отрезков концы растворяются: ровный срез луча у дула бросался в глаза
    if (aOff.w > 0.5) { float len = length(aAxis.xyz); vEnds = vec2(c.x + 0.5, 0.5 - c.x) * len / 0.35; }
  } else {
    vec3 n = aAxis.xyz;
    vec3 t = normalize(abs(n.y) > 0.9 ? cross(n, vec3(1.0, 0.0, 0.0)) : cross(vec3(0.0, 1.0, 0.0), n));
    vec3 b = cross(n, t);
    vec2 q = vec2(c.x * k - c.y * s, c.x * s + c.y * k) * aSize.xy;
    mv = (viewMatrix * vec4(aPos.xyz + t * q.x + b * q.y, 1.0)).xyz;
  }
  vColor.a *= nearFade;
  float d = max(length(mv), 0.001);
  mv *= max(0.2, 1.0 - aOff.z / d);
  gl_Position = projectionMatrix * vec4(mv, 1.0);
}`;

/** Развернуть умноженную альфу в sRGB и перевести в линейный цвет — общий кусок всех шейдеров эффектов. */
export const ATLAS_SAMPLE = /* glsl */ `
vec4 atlasSample(sampler2D m, vec2 uv) {
  vec4 t = texture2D(m, uv);
  return vec4(pow(t.rgb / max(t.a, 0.004), vec3(2.2)), t.a);
}`;

const FRAG = /* glsl */ `
uniform sampler2D uMap;
varying vec2 vUv; varying vec4 vColor; varying float vAdd; varying vec2 vEnds;
${ATLAS_SAMPLE}
void main() {
  vec4 t = atlasSample(uMap, vUv);
  float a = t.a * vColor.a * smoothstep(0.0, 1.0, min(vEnds.x, vEnds.y));
  if (a < 0.004) discard;
  gl_FragColor = vec4(t.rgb * vColor.rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vAdd));
}`;

export class Particles {
  readonly mesh: THREE.Mesh;
  /** Высота пола под ближайшим выбросом: её запоминают частицы с отскоком. */
  floor = NO_FLOOR;
  readonly data: Float32Array;
  count = 0;
  private readonly out: Float32Array;
  private readonly buffer: THREE.InstancedInterleavedBuffer;
  private readonly geometry: THREE.InstancedBufferGeometry;
  private readonly cellOf: Record<Cell, number>;
  private readonly aspect: Float32Array;

  constructor(readonly capacity: number) {
    const atlas = particleAtlas();
    this.cellOf = atlas.index; this.aspect = atlas.aspect;
    this.data = new Float32Array(capacity * N);
    this.out = new Float32Array(capacity * OUT);
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex(quad.index); g.setAttribute('position', quad.getAttribute('position'));
    this.buffer = new THREE.InstancedInterleavedBuffer(this.out, OUT, 1);
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    ['aPos', 'aAxis', 'aSize', 'aColor', 'aOff'].forEach((name, i) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4)));
    g.instanceCount = 0;
    this.geometry = g;
    const rects = Array.from({ length: atlas.aspect.length }, (_, i) => new THREE.Vector4().fromArray(atlas.rects, i * 4));
    const m = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: atlas.texture }, uRects: { value: rects } },
      defines: { RECTS: rects.length }, vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.visible = false;
  }

  /** Новая частица; возвращает место в data для тонкой правки. Переполнение вытесняет одну из старых. */
  emit(s: Style, x: number, y: number, z: number, vx = 0, vy = 0, vz = 0, scale = 1, alpha = 1): number {
    const i = this.count < this.capacity ? this.count++ : (Math.random() * this.capacity * 0.3) | 0;
    const o = i * N, d = this.data;
    const cell = this.cellOf[s.cells[(Math.random() * s.cells.length) | 0]];
    const c = s.colors[(Math.random() * s.colors.length) | 0];
    const k = scale * (1 + (Math.random() * 2 - 1) * s.vary);
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + F.ROT] = (Math.random() * 2 - 1) * s.turn;
    d[o + F.VX] = vx; d[o + F.VY] = vy; d[o + F.VZ] = vz; d[o + F.SPIN] = (Math.random() * 2 - 1) * s.spin;
    d[o + F.AGE] = 0; d[o + F.LIFE] = s.life[0] + Math.random() * (s.life[1] - s.life[0]);
    d[o + F.S0] = s.size[0] * k; d[o + F.S1] = s.size[1] * k; d[o + F.CELL] = cell; d[o + F.ASPECT] = this.aspect[cell];
    d[o + F.ADD] = s.add; d[o + F.MODE] = s.mode;
    d[o + F.R] = c[0]; d[o + F.G] = c[1]; d[o + F.B] = c[2]; d[o + F.A] = s.alpha * alpha;
    d[o + F.GRAV] = s.grav; d[o + F.DRAG] = s.drag; d[o + F.FLOOR] = this.floor; d[o + F.BOUNCE] = s.bounce;
    d[o + F.AX] = 0; d[o + F.AY] = 1; d[o + F.AZ] = 0; d[o + F.STRETCH] = s.stretch;
    d[o + F.OX] = 0; d[o + F.OY] = 0; d[o + F.PULL] = s.pull;
    d[o + F.FADEIN] = s.fadeIn; d[o + F.FADE] = s.fade; d[o + F.POP] = s.pop ? 1 : s.slam ? -1 : 0;
    d[o + F.FLIP] = s.flip ? s.flip * (0.7 + Math.random() * 0.6) : 0; d[o + F.WANDER] = s.wander;
    return o;
  }

  /** Неподвижный светящийся отрезок между точками. */
  segment(s: Style, ax: number, ay: number, az: number, bx: number, by: number, bz: number, scale = 1, alpha = 1): number {
    const o = this.emit(s, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, 0, 0, 0, scale, alpha), d = this.data;
    d[o + F.AX] = bx - ax; d[o + F.AY] = by - ay; d[o + F.AZ] = bz - az;
    return o;
  }

  /** Плоская частица с нормалью n. */
  flat(s: Style, x: number, y: number, z: number, nx: number, ny: number, nz: number, scale = 1, alpha = 1): number {
    const o = this.emit(s, x, y, z, 0, 0, 0, scale, alpha), d = this.data;
    d[o + F.AX] = nx; d[o + F.AY] = ny; d[o + F.AZ] = nz;
    return o;
  }

  /** Отложить появление. */
  delay(o: number, seconds: number): number { this.data[o + F.AGE] = -seconds; return o; }
  tint(o: number, r: number, g: number, b: number): number { const d = this.data; d[o + F.R] = r; d[o + F.G] = g; d[o + F.B] = b; return o; }

  /** Убрать рисунок cell вокруг точки: его место занимает другая надпись. */
  wipe(cell: Cell, x: number, z: number, reach: number): void {
    const d = this.data, id = this.cellOf[cell];
    for (let o = 0; o < this.count * N; o += N) if (d[o + F.CELL] === id && Math.hypot(d[o] - x, d[o + 2] - z) < reach) d[o + F.AGE] = d[o + F.LIFE];
  }

  update(dt: number, t: number): void {
    const d = this.data, out = this.out;
    let w = 0;
    // Уплотняем с сохранением порядка: иначе перекрывающиеся частицы меняются местами и мигают.
    for (let i = 0; i < this.count; i++) {
      const r = i * N;
      const age = d[r + F.AGE] + dt, life = d[r + F.LIFE];
      if (age >= life) continue;
      const o = w * N;
      if (o !== r) d.copyWithin(o, r, r + N);
      d[o + F.AGE] = age;
      const q = w * OUT;
      w++;
      if (age < 0) { out[q + 11] = 0; out[q + 8] = out[q + 9] = 0; out[q + 15] = 0; continue; }
      this.move(o, dt, t);
      this.write(o, q, age, age / life);
    }
    this.count = w;
    this.geometry.instanceCount = w;
    this.mesh.visible = w > 0;
    if (w > 0) { this.buffer.clearUpdateRanges(); this.buffer.addUpdateRange(0, w * OUT); this.buffer.needsUpdate = true; }
  }

  private move(o: number, dt: number, t: number): void {
    const d = this.data;
    const damp = d[o + F.DRAG] ? Math.exp(-d[o + F.DRAG] * dt) : 1;
    let vx = d[o + 4] * damp, vy = (d[o + 5] - d[o + F.GRAV] * dt) * damp, vz = d[o + 6] * damp;
    const wan = d[o + F.WANDER];
    if (wan > 0) {
      // Фаза привязана к скорости вращения и сроку жизни: у каждой частицы своя и постоянная.
      const ph = d[o + F.LIFE] * 97 + d[o + F.SPIN] * 13;
      vx += Math.sin(t * 5.1 + ph) * wan * dt; vz += Math.cos(t * 4.3 + ph * 1.7) * wan * dt; vy += Math.sin(t * 6.7 + ph * 2.3) * wan * 0.4 * dt;
    }
    d[o] += vx * dt; d[o + 1] += vy * dt; d[o + 2] += vz * dt;
    const b = d[o + F.BOUNCE];
    if (b > 0 && d[o + 1] < d[o + F.FLOOR] && vy < 0) {
      d[o + 1] = d[o + F.FLOOR];
      vy = vy < -0.6 ? -vy * b : 0; vx *= 0.65; vz *= 0.65;
      d[o + F.SPIN] *= 0.5; d[o + F.FLIP] *= vy === 0 ? 0 : 0.8;
    }
    d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz;
    d[o + F.ROT] += d[o + F.SPIN] * dt;
  }

  private write(o: number, q: number, age: number, k: number): void {
    const d = this.data, out = this.out;
    const grow = 1 - (1 - k) * (1 - k);
    let h = d[o + F.S0] + (d[o + F.S1] - d[o + F.S0]) * grow;
    if (d[o + F.POP] > 0) {
      const p = Math.min(1, age / 0.16) - 1;
      h *= 1 + 2.7 * p * p * p + 1.7 * p * p;
      if (k > 0.8) h *= 1 - ((k - 0.8) / 0.2) ** 2;
    } else if (d[o + F.POP] < 0) {
      const p = Math.max(0, 1 - age / SLAM);
      h *= 1 + 2.2 * p * p;
    }
    const fi = d[o + F.FADEIN];
    const a = d[o + F.A] * (fi > 0 && k < fi ? k / fi : 1) * (1 - k ** d[o + F.FADE]);
    const mode = d[o + F.MODE], flip = d[o + F.FLIP];
    out[q] = d[o]; out[q + 1] = d[o + 1]; out[q + 2] = d[o + 2]; out[q + 3] = d[o + F.ROT];
    if (mode === STREAK) {
      const st = d[o + F.STRETCH];
      out[q + 4] = d[o + 4] * st; out[q + 5] = d[o + 5] * st; out[q + 6] = d[o + 6] * st; out[q + 7] = 1;
    } else {
      out[q + 4] = d[o + F.AX]; out[q + 5] = d[o + F.AY]; out[q + 6] = d[o + F.AZ]; out[q + 7] = mode === SEGMENT ? 1 : mode;
    }
    out[q + 8] = h * d[o + F.ASPECT] * (flip > 0 ? Math.max(0.14, Math.abs(Math.cos(age * flip * Math.PI))) : 1);
    out[q + 9] = h; out[q + 10] = d[o + F.CELL]; out[q + 11] = d[o + F.ADD];
    out[q + 12] = d[o + F.R]; out[q + 13] = d[o + F.G]; out[q + 14] = d[o + F.B]; out[q + 15] = a;
    out[q + 16] = d[o + F.OX]; out[q + 17] = d[o + F.OY]; out[q + 18] = d[o + F.PULL]; out[q + 19] = mode === SEGMENT ? 1 : 0;
  }

  clear(): void { this.count = 0; this.geometry.instanceCount = 0; this.mesh.visible = false; }
}
