/**
 * Выходы врагов: люк «НАЙМ» в полу, дверь в стене, кольцо в воздухе, тень под падающим. Сперва выход открывается и гремит, потом из него вылезает моб.
 * Один знак на все уровни: фиолетовый свет и слово «НАЙМ». Рисуются все разом, восемью вызовами, сколько бы их ни открылось.
 */
import * as THREE from 'three';
import { TICK_RATE } from '../../shared/config';
import type { StoryEvent, V3 } from '../../shared/protocol';
import type { LevelScene } from './contracts';
import { beamShape, discShape, entryKit, faceShape, frameShape, lidShape, quadShape, rimShape, signShape, VIOLET } from './entry-art';

type EntryEvent = Extract<StoryEvent, { k: 'entry' }>;
/** Столько выходов видно разом; больше сервер не открывает даже втроём. */
const MAX = 20;
/** Выскакивает из пола и прячется обратно; сколько стоит открытым, пока моб вылезает, с. */
const POP = 0.16, SINK = 0.28, STAY = 0.95, SHUT = 0.16;
/** Крышка: щель, пока внутри возятся, и насколько откидывается, рад. */
const SLIT = 0.16, WIDE = 1.95;
/** Моба всё нет в списке комнаты — он уже не выйдет: волну отменили. Записи приходят чуть позже события. */
const LOST = 0.8;
const DOOR_HIGH = 2.15;
/** Насколько обод люка поднят над полом, в долях радиуса. */
const COLLAR = 0.17;

interface Guest { id: string; age: number; warn: number; /** Когда греметь снова: вылезать пора, а на выход никто не смотрит. */ again: number }
interface Entry {
  how: EntryEvent['how']; p: V3; yaw: number; r: number; high: number; roof: number | null; heavy: boolean;
  age: number; seed: number;
  /** Кто ещё внутри. */
  guests: Guest[];
  /** Секунд с последнего выхода; -1 — ещё никто не вышел. */
  out: number;
  /** Секунд с начала закрытия; -1 — открыт. */
  shut: number;
}
/** Где открылся выход, о котором стоит предупредить. */
export interface Hint { id: string; x: number; y: number; z: number }

const M = new THREE.Matrix4(), B = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const back = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

/** Одинаковые детали одним вызовом. */
class Batch {
  readonly mesh: THREE.InstancedMesh;
  private readonly a: THREE.InstancedBufferAttribute;
  private n = 0;
  constructor(shape: THREE.BufferGeometry, material: THREE.Material, order: number, name: string) {
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage);
    shape.setAttribute('aA', this.a);
    this.mesh = new THREE.InstancedMesh(shape, material, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.name = `entry-${name}`; this.mesh.count = 0; this.mesh.visible = false;
  }
  add(m: THREE.Matrix4, x = 0, y = 0, z = 0, w = 1): void { if (this.n >= MAX) return; this.mesh.setMatrixAt(this.n, m); this.a.setXYZW(this.n++, x, y, z, w); }
  flush(): void {
    const { mesh, n } = this;
    mesh.visible = n > 0; mesh.count = n; this.n = 0;
    if (n) { mesh.instanceMatrix.needsUpdate = true; this.a.needsUpdate = true; }
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.dispose(); }
}

export class Entries {
  readonly group = new THREE.Group();
  private readonly list: Entry[] = [];
  private readonly kit = entryKit();
  private readonly rim: Batch; private readonly lid: Batch; private readonly frame: Batch; private readonly hole: Batch; private readonly face: Batch; private readonly beam: Batch; private readonly floor: Batch; private readonly sign: Batch;

  constructor(private readonly s: LevelScene) {
    const { mats } = this.kit;
    this.floor = new Batch(quadShape(), mats.floor, 6, 'floor'); this.hole = new Batch(discShape(), mats.hole, 0, 'hole'); this.rim = new Batch(rimShape(), mats.solid, 0, 'rim'); this.lid = new Batch(lidShape(), mats.solid, 0, 'lid');
    this.frame = new Batch(frameShape(), mats.solid, 0, 'frame'); this.face = new Batch(faceShape(), mats.face, 0, 'face'); this.beam = new Batch(beamShape(), mats.beam, 10, 'beam'); this.sign = new Batch(signShape(), mats.solid, 0, 'sign');
    for (const b of this.batches) this.group.add(b.mesh);
    this.group.name = 'entries';
    s.scene.add(this.group);
  }
  private get batches(): Batch[] { return [this.floor, this.hole, this.rim, this.lid, this.frame, this.face, this.beam, this.sign]; }

  // ───────────── события ─────────────

  open(e: EntryEvent): void {
    const { fx } = this.s, warn = Math.max(0.1, e.ticks / TICK_RATE), guest: Guest = { id: e.id, age: 0, warn, again: warn + 0.35 }, [x, y, z] = e.p;
    let q = this.list.find((o) => o.how === e.how && o.shut < 0 && Math.hypot(o.p[0] - x, o.p[1] - y, o.p[2] - z) < 0.5);
    // Следом лезет ещё один: выход тот же, крышка захлопывается и гремит заново.
    if (q) { q.guests.push(guest); if (q.out >= 0) q.age = POP; q.out = -1; }
    else {
      if (this.list.length >= MAX) this.list.shift();
      q = { how: e.how, p: [x, y, z], yaw: e.yaw, r: e.r, high: Math.max(DOOR_HIGH, e.r * 2.75), roof: e.roof, heavy: e.ticks >= 2 * TICK_RATE, age: 0, seed: (this.list.length * 0.37 + x * 0.13 + z * 0.29) % 1, guests: [guest], out: -1, shut: -1 };
      this.list.push(q);
    }
    this.rattle(q, 1);
    if (e.how === 'hatch') fx.burst('land', P.set(x, y + 0.1, z), VIOLET);
  }
  private rattle(q: Entry, vol: number): void {
    const { audio } = this.s, [x, y, z] = q.p, at: V3 = [x, y + (q.how === 'ring' ? 0 : 0.6), z];
    if (q.how === 'drop') audio.play('mobWhistle', { at, vol: vol * 0.9, pitch: 0.95 + q.seed * 0.12 });
    else audio.play('mobHatch', { at, vol, pitch: (q.heavy ? 0.72 : 1) * (q.how === 'ring' ? 1.25 : q.how === 'door' ? 0.9 : 1) });
  }
  /** Моб вылез. */
  release(id: string): void {
    for (const q of this.list) {
      const i = q.guests.findIndex((g) => g.id === id);
      if (i < 0) continue;
      q.guests.splice(i, 1); q.out = 0;
      const { fx, audio } = this.s, [x, y, z] = q.p;
      if (q.how === 'hatch') { fx.burst('land', P.set(x, y + 0.1, z), VIOLET); audio.play('gate', { at: q.p, vol: 0.35, pitch: 1.9 }); }
      return;
    }
  }
  /** Отрезок начался заново. */
  clear(): void { this.list.length = 0; for (const b of this.batches) b.flush(); }

  /** Кто вот-вот вылезет ближе far метров от глаза: ближние — первыми. */
  hints(eye: THREE.Vector3, far: number): Hint[] {
    return this.list.filter((q) => q.guests.length > 0).map((q) => ({ id: `hire:${q.guests[0].id}`, x: q.p[0], y: q.p[1] + (q.how === 'ring' ? 0 : q.how === 'door' ? 1.2 : 0.5), z: q.p[2] })).map((h) => ({ h, d: Math.hypot(h.x - eye.x, h.y - eye.y, h.z - eye.z) })).filter((o) => o.d < far).sort((a, b) => a.d - b.d).map((o) => o.h);
  }

  // ───────────── кадр ─────────────

  /** here — есть ли ещё такой моб в комнате; eye — откуда смотрим: к нему повёрнуты вывески. */
  update(dt: number, t: number, eye: THREE.Vector3, here: (id: string) => boolean): void {
    this.kit.time.value = t % 600;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const q = this.list[i];
      q.age += dt; if (q.out >= 0) q.out += dt; if (q.shut >= 0) q.shut += dt;
      for (const g of q.guests) { g.age += dt; if (g.age > g.again) { g.again += 1.4; this.rattle(q, 0.75); } }
      if (q.guests.some((g) => g.age > LOST && !here(g.id))) q.guests = q.guests.filter((g) => here(g.id));
      if (q.shut < 0 && !q.guests.length && (q.out < 0 || q.out > STAY)) q.shut = 0;
      if (q.shut > SHUT + SINK) { this.list.splice(i, 1); continue; }
      this.draw(q, t, eye);
    }
    for (const b of this.batches) b.flush();
  }

  private draw(q: Entry, t: number, eye: THREE.Vector3): void {
    const wait = q.guests.length ? clamp01(Math.max(...q.guests.map((g) => g.age / g.warn))) : 1, out = q.out, sink = q.shut > SHUT ? clamp01((q.shut - SHUT) / SINK) : 0;
    const grow = Math.max(0.001, q.age < POP ? back(q.age / POP) : 1 - sink * sink), { r, p: [x, y, z] } = q;
    /** Насколько распахнут: 0 — закрыт, 1 — настежь. */
    const wide = out >= 0 ? (1 - Math.exp(-out * 16) * Math.cos(out * 21)) * (q.shut >= 0 ? 1 - clamp01(q.shut / SHUT) : 1) : 0;
    /** Возня внутри: рывками и всё чаще. */
    const fuss = out < 0 && q.shut < 0 ? (0.25 + 0.75 * wait) * Math.abs(Math.sin(t * (17 + 9 * wait) + q.seed * 9)) ** 3 : 0, glow = out >= 0 ? 1 + 1.1 * Math.exp(-out * 5) : 0.55 + 0.45 * wait;
    switch (q.how) {
      case 'hatch': this.hatch(x, y, z, q.yaw, r * grow, false, wide, fuss, glow, wait, q); this.call(x, y, z, q, eye, t); return;
      case 'drop': {
        const k = out < 0 ? wait : 1, gone = out < 0 ? 1 : clamp01(1 - (out - 0.45) / 0.4) * (1 - sink);
        this.floor.add(M.makeScale(r * 1.9, 1, r * 1.9).setPosition(x, y + 0.02, z), k, 1, q.seed, gone * clamp01(q.age / 0.12));
        const top = q.roof ?? y + 13, tall = top - y;
        this.beam.add(M.makeScale(r * 0.6, tall, r * 0.6).setPosition(x, y, z), 0.3 * gone * (0.5 + 0.5 * k), 3, q.seed);
        // Есть потолок — люк открывается прямо в нём, крышкой вниз.
        if (q.roof !== null) this.hatch(x, q.roof, z, q.yaw, r * grow, true, wide, fuss, glow, wait, q);
        return;
      }
      case 'door': {
        const open = out >= 0 ? clamp01(wide) * 0.97 : 0;
        M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, q.yaw, 0)), S.set(r * grow, q.high * (q.age < POP ? 0.6 + 0.4 * grow : grow), 1));
        this.frame.add(M); this.face.add(M, open, out < 0 ? 0.35 + fuss * 1.6 : 0, q.seed, glow);
        // Свет из проёма ложится на пол.
        this.floor.add(B.makeScale(r * 1.7, 1, r * 1.7).setPosition(x - Math.sin(q.yaw) * r * 0.7, y + 0.02, z - Math.cos(q.yaw) * r * 0.7), 1, 0, q.seed, grow * (0.35 + 0.5 * glow));
        return;
      }
      case 'ring': {
        const spin = t * 1.6 + q.seed * 6, size = r * grow * (1 + 0.05 * Math.sin(t * 11) * wait);
        // Обод стоит на ребре лицом к отряду и медленно крутится.
        M.compose(P.set(x, y, z), Q.setFromEuler(E.set(-Math.PI / 2, 0, 0)), S.setScalar(size)); B.makeRotationY(q.yaw).setPosition(0, 0, 0);
        M.setPosition(0, 0, 0).premultiply(B).multiply(B.makeRotationY(spin)).setPosition(x, y, z);
        this.rim.add(M);
        this.hole.add(M, out >= 0 ? Math.max(0.05, 1 - clamp01((out - 0.35) / 0.5)) : 0.12 + 0.86 * wait * wait, 1, q.seed, glow);
        return;
      }
    }
  }
  /** Вывеска над люком, пока оттуда не вылезли: выскакивает, дрожит вместе с крышкой и гаснет. */
  private call(x: number, y: number, z: number, q: Entry, eye: THREE.Vector3, t: number): void {
    const gone = q.shut >= 0 ? 1 : q.out >= 0 ? clamp01(q.out / 0.18) : 0, k = back(clamp01((q.age - 0.08) / 0.22)) * (1 - gone);
    if (k <= 0.01) return;
    const size = (q.heavy ? 1.35 : 0.95) * k;
    this.sign.add(M.compose(P.set(x, y + (q.heavy ? 2.5 : 1.75) + 0.05 * Math.sin(t * 9 + q.seed * 7), z), Q.setFromEuler(E.set(0, Math.atan2(eye.x - x, eye.z - z), 0.05 * Math.sin(t * 23 + q.seed * 9))), S.setScalar(size)));
  }
  /** Люк: обод, колодец, крышка на петле и столб света. down — в потолке. */
  private hatch(x: number, y: number, z: number, yaw: number, r: number, down: boolean, wide: number, fuss: number, glow: number, wait: number, q: Entry): void {
    const up = y + (down ? -1 : 1) * COLLAR * r;
    M.compose(P.set(x, up, z), Q.setFromEuler(E.set(down ? Math.PI : 0, yaw, 0, 'YXZ')), S.setScalar(r));
    this.rim.add(M); this.hole.add(M, 1, 0, q.seed, glow);
    const angle = wide * WIDE + (1 - clamp01(wide)) * (q.shut >= 0 ? 0 : SLIT * (0.35 + 0.65 * wait) * (0.55 + fuss));
    this.lid.add(B.makeRotationX(angle).setPosition(0, 0.06, 1).premultiply(M));
    if (down) return;
    const light = q.shut >= 0 ? 1 - clamp01(q.shut / SHUT) : q.out >= 0 ? 0.55 + 0.6 * Math.exp(-q.out * 4) : 0.22 + 0.2 * wait + 0.18 * fuss;
    this.floor.add(B.makeScale(r * 2.1, 1, r * 2.1).setPosition(x, y + 0.015, z), 1, 0, q.seed, 0.45 + 0.4 * glow);
    this.beam.add(B.makeScale(r, 2.3 + r, r).setPosition(x, up, z), light, 0.5, q.seed);
  }

  dispose(): void { this.group.removeFromParent(); for (const b of this.batches) b.dispose(); this.kit.dispose(); }
}
