/**
 * Струи воды и мочи. Каждая струя — цепочка порций жидкости: порция вылетает из сопла и дальше летит сама
 * по баллистике, а соседние порции соединяет гладкая трубка. Поэтому на бегу и в повороте струя
 * изгибается хвостом, как из настоящего шланга, и нигде не рвётся.
 */
import * as THREE from 'three';
import type { World } from '../../shared/sim/world';

export type Liquid = 'water' | 'pee';

export interface LiquidDef {
  speed: number;
  /** Добавка вверх к скорости: превращает прямую в дугу. */
  up: number;
  grav: number;
  radius: number;
  /** Во сколько раз толще к концу полёта. */
  widen: number;
  life: number;
  jitter: number;
  deep: THREE.Color; light: THREE.Color;
  alpha: number;
  /** Сколько капель в секунду теряет каждая порция. */
  shed: number;
  /** Какая доля скорости стрелка достаётся струе. */
  inherit: number;
}
/**
 * Вода бьёт почти прямо на 13 м. Числа мочи совпадают с дугой, по которой попадания считает сервер
 * (server/room/combat.ts, pee): иначе струя рисовалась бы мимо того, кого поливает.
 */
export const LIQUIDS: Record<Liquid, LiquidDef> = {
  water: { speed: 24, up: 0.9, grav: 7, radius: 0.036, widen: 2, life: 0.72, jitter: 0.32, deep: new THREE.Color('#1a93ff'), light: new THREE.Color('#c4f1ff'), alpha: 0.7, shed: 6, inherit: 0.35 },
  pee: { speed: 7.6, up: 0, grav: 15, radius: 0.021, widen: 1.5, life: 0.84, jitter: 0.09, deep: new THREE.Color('#e08a00'), light: new THREE.Color('#ffe81a'), alpha: 0.94, shed: 1.8, inherit: 0.5 },
};

/** Куда прилетело: владелец рисует всплеск и лужу. */
export type OnSplash = (kind: Liquid, x: number, y: number, z: number, nx: number, ny: number, nz: number, vx: number, vy: number, vz: number, body: boolean) => void;
export type OnDrop = (kind: Liquid, x: number, y: number, z: number, vx: number, vy: number, vz: number) => void;

const SIDES = 9, RING = SIDES + 1;
const NODES = 64;
const STRANDS = 20;
const EMIT = 1 / 60;
const MAX_RINGS = STRANDS * (NODES * 2 + 6);
/** Порция: место, скорость, возраст, срок до удара, нормаль удара, место узора, отрыв от предыдущей. */
const P = { X: 0, Y: 1, Z: 2, VX: 3, VY: 4, VZ: 5, AGE: 6, DIE: 7, NX: 8, NY: 9, NZ: 10, S: 11, CUT: 12 } as const;
const PN = 13;

interface Strand {
  kind: Liquid; def: LiquidDef;
  nodes: Float32Array; count: number;
  /** Сопло в этом кадре и скорость, с которой оно едет вместе со стрелком. */
  from: THREE.Vector3; dir: THREE.Vector3; vel: THREE.Vector3;
  pouring: boolean; silent: number; acc: number; s: number; seed: number; active: boolean;
}

const VERT = /* glsl */ `
attribute vec4 aFlow;
varying vec3 vN; varying vec3 vV; varying vec4 vFlow;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalMatrix * normal; vV = -mv.xyz; vFlow = aFlow;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */ `
uniform vec3 uDeep[2]; uniform vec3 uLight[2];
varying vec3 vN; varying vec3 vV; varying vec4 vFlow;
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  if (!gl_FrontFacing) n = -n;
  int k = vFlow.w > 0.5 ? 1 : 0;
  float f = 1.0 - abs(dot(n, v));
  // Продольные жилки едут вместе с жидкостью: по ним видно, что струя течёт
  float streak = smoothstep(0.35, 0.9, 0.5 + 0.5 * sin(vFlow.x * 7.0 + vFlow.y * 12.5664 + sin(vFlow.x * 3.1) * 2.0));
  vec3 up = normalize((viewMatrix * vec4(0.3, 0.9, -0.25, 0.0)).xyz);
  float lit = 0.5 + 0.5 * dot(n, up);
  float spec = smoothstep(0.86, 0.97, dot(n, normalize(v + up)));
  vec3 c = mix(uLight[k], uDeep[k], clamp(f * f * 1.15 + (1.0 - lit) * 0.45 - streak * 0.18, 0.0, 1.0));
  c = mix(c * 1.12, vec3(1.35), spec * 0.85);
  float a = clamp(vFlow.z * (0.72 + 0.28 * f) + spec * 0.4 * step(0.01, vFlow.z), 0.0, 1.0);
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3();
const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), P3 = new THREE.Vector3();
const COS = Array.from({ length: RING }, (_, i) => Math.cos((i / SIDES) * Math.PI * 2));
const SIN = Array.from({ length: RING }, (_, i) => Math.sin((i / SIDES) * Math.PI * 2));

export class Streams {
  readonly mesh: THREE.Mesh;
  private readonly strands: Strand[] = [];
  private readonly pos: Float32Array; private readonly nor: Float32Array; private readonly flow: Float32Array;
  private readonly geometry = new THREE.BufferGeometry();
  private readonly attrs: THREE.BufferAttribute[] = [];
  private t = 0;
  /** Тела, в которые сейчас попадает струя: дальше них жидкость не летит. */
  private readonly blockers = Array.from({ length: 12 }, () => ({ x: 0, y: 0, z: 0, until: -1, kind: 'water' as Liquid }));
  private nextBlocker = 0;

  constructor(public world: World, private readonly onSplash: OnSplash, private readonly onDrop: OnDrop) {
    const verts = MAX_RINGS * RING;
    this.pos = new Float32Array(verts * 3); this.nor = new Float32Array(verts * 3); this.flow = new Float32Array(verts * 4);
    const add = (name: string, arr: Float32Array, n: number) => { const a = new THREE.BufferAttribute(arr, n); a.setUsage(THREE.DynamicDrawUsage); this.geometry.setAttribute(name, a); this.attrs.push(a); };
    add('position', this.pos, 3); add('normal', this.nor, 3); add('aFlow', this.flow, 4);
    const idx = new Uint32Array((MAX_RINGS - 1) * SIDES * 6);
    let k = 0;
    for (let r = 0; r < MAX_RINGS - 1; r++) for (let s = 0; s < SIDES; s++) {
      const a = r * RING + s, b = a + RING;
      idx[k++] = a; idx[k++] = a + 1; idx[k++] = b; idx[k++] = b; idx[k++] = a + 1; idx[k++] = b + 1;
    }
    this.geometry.setIndex(new THREE.BufferAttribute(idx, 1));
    this.geometry.setDrawRange(0, 0);
    const m = new THREE.ShaderMaterial({ uniforms: { uDeep: { value: [LIQUIDS.water.deep, LIQUIDS.pee.deep] }, uLight: { value: [LIQUIDS.water.light, LIQUIDS.pee.light] } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(this.geometry, m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 12; this.mesh.visible = false;
    for (let i = 0; i < STRANDS; i++) this.strands.push({ kind: 'water', def: LIQUIDS.water, nodes: new Float32Array(NODES * PN), count: 0, from: new THREE.Vector3(), dir: new THREE.Vector3(), vel: new THREE.Vector3(), pouring: false, silent: 9, acc: 0, s: 0, seed: 0, active: false });
  }

  /** Источники приходят без имени: узнаём свою струю по тому, что сопло почти не сдвинулось с прошлого кадра. */
  pour(kind: Liquid, from: THREE.Vector3, dir: THREE.Vector3, dt: number): void {
    let s: Strand | null = null, best = 0.75 ** 2;
    for (const c of this.strands) {
      if (!c.active || c.kind !== kind || c.pouring || c.silent > 0.1) continue;
      const d = c.from.distanceToSquared(from);
      if (d < best) { best = d; s = c; }
    }
    if (!s) {
      s = this.strands.find((c) => !c.active) ?? this.strands[0];
      s.kind = kind; s.def = LIQUIDS[kind]; s.count = 0; s.active = true; s.acc = EMIT; s.s = 0; s.seed = Math.random() * 100;
      s.from.copy(from); s.dir.copy(dir); s.vel.set(0, 0, 0);
    } else if (dt > 0) {
      // Скорость стрелка передаётся струе не полностью: полный снос выглядит как ошибка прицела.
      V.subVectors(from, s.from).divideScalar(dt).multiplyScalar(s.def.inherit); V.y = 0;
      if (V.lengthSq() < 60) s.vel.lerp(V, 1 - Math.exp(-14 * dt));
    }
    s.acc += dt;
    const n = Math.min(4, Math.floor(s.acc / EMIT));
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      A.lerpVectors(s.from, from, k); B.lerpVectors(s.dir, dir, k).normalize();
      this.emit(s, A, B, (n - i) * EMIT);
    }
    s.acc -= n * EMIT;
    if (s.acc > EMIT) s.acc = 0;
    s.from.copy(from); s.dir.copy(dir);
    s.pouring = true; s.silent = 0;
  }

  /** Струя упёрлась в тело: дальше этой точки порции не летят ещё несколько кадров. */
  block(kind: Liquid, x: number, y: number, z: number): void {
    const b = this.blockers[this.nextBlocker]; this.nextBlocker = (this.nextBlocker + 1) % this.blockers.length;
    b.x = x; b.y = y; b.z = z; b.kind = kind; b.until = this.t + 0.3;
  }

  private emit(s: Strand, from: THREE.Vector3, dir: THREE.Vector3, age: number): void {
    if (s.count >= NODES) { s.nodes.copyWithin(0, PN, NODES * PN); s.count = NODES - 1; }
    const o = s.count++ * PN, n = s.nodes, d = s.def, j = d.jitter;
    // Дрожь — медленный шум, а не случайность на каждую порцию: иначе трубка превращается в пилу.
    const w = (this.t - age) * 12 + s.seed;
    const vx = dir.x * d.speed + s.vel.x + (Math.sin(w) + Math.sin(w * 2.3) * 0.5) * j;
    const vy = dir.y * d.speed + s.vel.y + d.up + (Math.sin(w * 1.3 + 2) + Math.sin(w * 2.7) * 0.5) * j;
    const vz = dir.z * d.speed + s.vel.z + (Math.sin(w * 0.9 + 4) + Math.sin(w * 2.1 + 1) * 0.5) * j;
    n[o + P.VX] = vx; n[o + P.VY] = vy; n[o + P.VZ] = vz;
    this.aim(n, o, from, d);
    n[o] = from.x + vx * age; n[o + 1] = from.y + vy * age; n[o + 2] = from.z + vz * age;
    n[o + P.VY] -= d.grav * age;
    n[o + P.AGE] = age; s.s += 0.23; n[o + P.S] = s.s; n[o + P.CUT] = 0;
  }

  /** Мир неподвижен, поэтому точку падения порции считаем один раз при вылете, а не лучом в каждом кадре. */
  private aim(n: Float32Array, o: number, from: THREE.Vector3, d: LiquidDef): void {
    let x = from.x, y = from.y, z = from.z, vy = n[o + P.VY], t = 0;
    const vx = n[o + P.VX], vz = n[o + P.VZ], h = d.life / 7;
    n[o + P.DIE] = d.life; n[o + P.NY] = n[o + P.NX] = n[o + P.NZ] = 0;
    for (let i = 0; i < 7; i++) {
      const my = vy - d.grav * h * 0.5, len = Math.hypot(vx, my, vz);
      const hit = this.world.ray(x, y, z, vx / len, my / len, vz / len, len * h);
      if (hit) { n[o + P.DIE] = t + hit.t / len; n[o + P.NX] = hit.nx; n[o + P.NY] = hit.ny; n[o + P.NZ] = hit.nz; return; }
      x += vx * h; y += my * h; z += vz * h; vy -= d.grav * h; t += h;
    }
  }

  update(dt: number, t: number): void {
    this.t = t;
    let ring = 0;
    for (const s of this.strands) {
      if (!s.active) continue;
      if (!s.pouring) s.silent += dt;
      this.fly(s, dt);
      if (s.count === 0 && !s.pouring) s.active = false;
      else ring = this.build(s, ring);
      s.pouring = false;
    }
    this.mesh.visible = ring > 1;
    this.geometry.setDrawRange(0, Math.max(0, ring - 1) * SIDES * 6);
    if (ring > 1) for (const a of this.attrs) { a.clearUpdateRanges(); a.addUpdateRange(0, ring * RING * a.itemSize); a.needsUpdate = true; }
  }

  private fly(s: Strand, dt: number): void {
    const n = s.nodes, d = s.def;
    let w = 0, cut = 0;
    for (let i = 0; i < s.count; i++) {
      const r = i * PN;
      if (cut) { n[r + P.CUT] = 1; cut = 0; }
      const age = n[r + P.AGE] + dt;
      n[r] += n[r + P.VX] * dt; n[r + 1] += (n[r + P.VY] - d.grav * dt * 0.5) * dt; n[r + 2] += n[r + P.VZ] * dt; n[r + P.VY] -= d.grav * dt;
      n[r + P.AGE] = age;
      if (age >= n[r + P.DIE]) {
        // Погибла порция из середины (струю повели через столб): следующую с прежними не соединяем.
        cut = 1;
        if (n[r + P.NX] || n[r + P.NY] || n[r + P.NZ]) {
          const back = age - n[r + P.DIE];
          this.onSplash(s.kind, n[r] - n[r + P.VX] * back, n[r + 1] - n[r + P.VY] * back, n[r + 2] - n[r + P.VZ] * back, n[r + P.NX], n[r + P.NY], n[r + P.NZ], n[r + P.VX], n[r + P.VY], n[r + P.VZ], false);
        } else this.onDrop(s.kind, n[r], n[r + 1], n[r + 2], n[r + P.VX], n[r + P.VY], n[r + P.VZ]);
        continue;
      }
      if (this.stopped(s.kind, n, r)) { cut = 1; this.onSplash(s.kind, n[r], n[r + 1], n[r + 2], 0, 1, 0, n[r + P.VX], n[r + P.VY], n[r + P.VZ], true); continue; }
      if (Math.random() < dt * d.shed * Math.min(1, age * 4)) this.onDrop(s.kind, n[r], n[r + 1], n[r + 2], n[r + P.VX], n[r + P.VY], n[r + P.VZ]);
      if (w !== i) n.copyWithin(w * PN, r, r + PN);
      w++;
    }
    s.count = w;
  }

  private stopped(kind: Liquid, n: Float32Array, r: number): boolean {
    for (const b of this.blockers) {
      if (b.until < this.t || b.kind !== kind) continue;
      const dx = n[r] - b.x, dy = n[r + 1] - b.y, dz = n[r + 2] - b.z;
      if (dx * n[r + P.VX] + dy * n[r + P.VY] + dz * n[r + P.VZ] < 0) continue;
      if (dx * dx + dz * dz < 0.5 && dy * dy < 1.1) return true;
    }
    return false;
  }

  /** Порции в кольца трубки. Струи лежат в одном буфере подряд, стык спрятан в кольцах нулевой толщины. */
  private build(s: Strand, ring: number): number {
    const n = s.nodes;
    let start = 0;
    for (let i = 1; i <= s.count; i++) {
      if (i < s.count && n[i * PN + P.CUT] === 0) continue;
      ring = this.piece(s, start, i, s.pouring && i === s.count, ring);
      start = i;
    }
    return ring;
  }

  /** Точка куска; за концами — продолжение по прямой. */
  private at(s: Strand, from: number, total: number, nozzle: boolean, i: number, out: THREE.Vector3): THREE.Vector3 {
    const k = i < 0 ? 0 : i > total - 1 ? total - 1 : i;
    return nozzle && k === total - 1 ? out.copy(s.from) : out.fromArray(s.nodes, (from + k) * PN);
  }

  /** Непрерывный кусок струи [from, to); nozzle — кусок дотягивается до сопла. Между порциями — точка гладкой кривой. */
  private piece(s: Strand, from: number, to: number, nozzle: boolean, ring: number): number {
    const n = s.nodes, d = s.def, total = to - from + (nozzle ? 1 : 0);
    if (total < 2) return ring;
    const o0 = from * PN, last = (total - 1) * 2;
    const wet = (n[o0 + P.NX] !== 0 || n[o0 + P.NY] !== 0 || n[o0 + P.NZ] !== 0) && n[o0 + P.DIE] - n[o0 + P.AGE] < 0.06;
    for (let h = 0; h <= last; h++) {
      const i = h >> 1, mid = h & 1;
      this.at(s, from, total, nozzle, i - 1, P0); this.at(s, from, total, nozzle, i, P1); this.at(s, from, total, nozzle, i + 1, P2); this.at(s, from, total, nozzle, i + 2, P3);
      const gap = Math.max(1e-3, i < total - 1 ? P1.distanceTo(P2) : P0.distanceTo(P1));
      if (mid) { T.subVectors(P2, P1).multiplyScalar(1.25).addScaledVector(P0, 0.125).addScaledVector(P3, -0.125); V.addVectors(P1, P2).multiplyScalar(0.5625).addScaledVector(P0, -0.0625).addScaledVector(P3, -0.0625); }
      else { T.subVectors(P2, P0); V.copy(P1); }
      if (T.lengthSq() < 1e-8) T.copy(s.dir); else T.normalize();
      if (h === 0) { if (Math.abs(T.y) > 0.95) A.set(1, 0, 0); else A.set(0, 1, 0); }
      A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A);
      const k = this.field(s, from, total, nozzle, i, mid, P.AGE) / d.life, sv = this.field(s, from, total, nozzle, i, mid, P.S), pos = h / 2;
      // Чем дальше от сопла, тем заметнее перетяжки: струя собирается в капли.
      const bead = 1 + (0.06 + k * 0.4) * Math.sin(sv * 4.1 + this.t * 3) * Math.sin(sv * 1.7 + 1);
      const tail = wet ? 1 : Math.min(1, (pos + 0.4) / 4), head = nozzle ? 1 : Math.min(1, (total - 1 - pos + 0.2) / 4);
      // В резком повороте та же вода растягивается на большую длину — и становится тоньше.
      const thin = Math.min(1, Math.max(0.35, Math.sqrt((d.speed * EMIT * 1.4) / gap)));
      const r = d.radius * (0.75 + (d.widen - 0.75) * k) * bead * head * tail * thin;
      if (h === 0) ring = this.ring(ring, V.x, V.y, V.z, 0, s, sv, 0);
      ring = this.ring(ring, V.x, V.y, V.z, r, s, sv, d.alpha);
      if (h === last) ring = this.ring(ring, V.x, V.y, V.z, 0, s, sv, 0);
    }
    return ring;
  }

  /** Значение поля порции i или среднее со следующей; у сопла возраст нулевой, а узор — самый свежий. */
  private field(s: Strand, from: number, total: number, nozzle: boolean, i: number, mid: number, f: number): number {
    const tip = f === P.AGE ? 0 : s.s + 0.12, a = nozzle && i >= total - 1 ? tip : s.nodes[(from + i) * PN + f];
    if (!mid) return a;
    return (a + (nozzle && i + 1 >= total - 1 ? tip : s.nodes[(from + i + 1) * PN + f])) / 2;
  }

  private ring(i: number, x: number, y: number, z: number, r: number, s: Strand, sv: number, alpha: number): number {
    if (i >= MAX_RINGS) return i;
    const { pos, nor, flow } = this, kind = s.kind === 'pee' ? 1 : 0;
    for (let j = 0; j < RING; j++) {
      const v = i * RING + j, c = COS[j], q = SIN[j], v3 = v * 3, v4 = v * 4;
      const nx = A.x * c + B.x * q, ny = A.y * c + B.y * q, nz = A.z * c + B.z * q;
      pos[v3] = x + nx * r; pos[v3 + 1] = y + ny * r; pos[v3 + 2] = z + nz * r;
      nor[v3] = nx; nor[v3 + 1] = ny; nor[v3 + 2] = nz;
      flow[v4] = sv; flow[v4 + 1] = j / SIDES; flow[v4 + 2] = alpha; flow[v4 + 3] = kind;
    }
    return i + 1;
  }

  clear(): void { for (const s of this.strands) { s.active = false; s.count = 0; } for (const b of this.blockers) b.until = -1; this.mesh.visible = false; this.geometry.setDrawRange(0, 0); }
}
