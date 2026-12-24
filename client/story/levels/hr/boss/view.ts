/** Генеральная Эйчарица вживую: позы по числам сервера, мимика, телефон, печать. Гибель — в death.ts. */
import * as THREE from 'three';
import type { V3 } from '../../../../../shared/protocol';
import { BOSS, BOSS_FRAME, BOSS_K, BOSS_U as U, BOSS_Z as Z } from '../../../../../shared/story/levels/hr/mobs';
import { DESK, OFFICE } from '../../../../../shared/story/levels/hr/plan';
import { MOB, mobPoint } from '../../../../../shared/story/mobs';
import { Jiggle } from '../../../../characters/model/jiggle';
import type { Expression } from '../../../../contracts';
import { Spring, clamp01, damp } from '../../../../gfx/kit';
import type { LevelScene, MobFrame, MobView } from '../../../contracts';
import { Face } from '../../../mobs/people/face';
import { mobMaterial, mobUniforms } from '../../../mobs/people/material';
import { J, Pose, type Side01 } from '../../../mobs/people/pose';
import { STATE } from '../state';
import { plan, type BossPlan } from './body';
import { DEATH, dying } from './death';
import { FINGERS } from './hands';
import { EAR } from './head';
import { GROWN, seg } from './paint';
import { Papers, SmileShield, Stamps } from './storm';

interface Clay { plan: BossPlan; geometry: THREE.BufferGeometry; map: THREE.Texture; inverses: THREE.Matrix4[] }
let clay: Clay | undefined;
/** Лепится один раз на страницу. */
function model(): Clay {
  if (clay) return clay;
  const p = plan(), { s, atlas } = p.body;
  return (clay = { plan: p, geometry: s.build(), map: atlas.texture(), inverses: s.bones.map((d) => new THREE.Matrix4().makeTranslation(-d.world.x, -d.world.y, -d.world.z)) });
}
const RIM = '#ff4fa3', RIM_RAGE = '#ff1e2d', TOP = (DESK.y - OFFICE.y + 0.2) / Z;
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

export class General implements MobView {
  readonly root = new THREE.Group();
  readonly rig = new THREE.Group();
  readonly pose: Pose; readonly face: Face;
  readonly papers = new Papers(); readonly stamps: Stamps; readonly shield = new SmileShield();
  readonly u = mobUniforms(RIM); readonly mouthU = { ...this.u, uGhost: { value: 0 } };
  /** Куда тянутся ладони, м, в системе босса; насколько печать смотрит вниз. */
  readonly right = new THREE.Vector3(2.3, 4.5, -3.3); readonly left = new THREE.Vector3(-2.4, TOP, -3.6);
  /** Секунд с гибели; −1 — жива. */
  dead = -1; t = 0;
  /** Куда сползла улыбка, когда тела уже нет; мимика каждый кадр ставит рот на место, поэтому сдвигаем после неё. */
  mouthY = 0;
  frame: MobFrame | null = null;
  private act: number = -1; private actT = 0; private talkT = 0; private hurtT = 0; private phoneK = 0; private maskK = 0; private fanK = 0; private shotT = 9; private yell = 0;
  private lookX = 0; private lookY = 0; private steps = 0; private stepWas = 0; private flat = 1; private curlL = 0.15; private laneAt: { p: V3; t: number }[] = []; private rang = 0;
  private readonly nodes = new Map<string, THREE.Object3D>(); private readonly jiggles: Jiggle[]; private readonly body: THREE.SkinnedMesh; private readonly mats: THREE.Material[];
  private readonly nod = new Spring(0, 150, 11); private readonly shudder = new Spring(0, 170, 10);
  private readonly halo: THREE.Mesh; private readonly blob: THREE.InstancedMesh;

  /** ghost — вторая копия для живости уровня: без щита, метели и печатей. */
  constructor(readonly scene: LevelScene, private readonly ghost = false) {
    const m = model(), { bones } = m.plan.body.s, list = bones.map((d) => { const b = new THREE.Bone(); b.name = d.name; b.position.copy(d.at); this.nodes.set(d.name, b); (d.parent === null ? this.rig : this.bone(d.parent)).add(b); return b; });
    this.root.name = 'hr-boss'; this.root.add(this.rig, this.shield.mesh); this.rig.scale.setScalar(BOSS_K); this.shield.mesh.position.set(0, 6.4 * Z, -0.6 * Z); this.shield.mesh.scale.setScalar(Z);
    const skin = mobMaterial(m.map, this.u), mouth = mobMaterial(m.map, this.mouthU); this.mats = [skin, mouth];
    this.body = new THREE.SkinnedMesh(m.geometry, skin); this.body.receiveShadow = true; this.body.bind(new THREE.Skeleton(list, m.inverses), new THREE.Matrix4()); this.body.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.05, 0), 1.45); this.rig.add(this.body);
    this.pose = new Pose((n) => this.bone(n), BOSS_FRAME); this.face = new Face(m.plan.face, m.plan.rest, (n) => this.bone(n), mouth);
    this.jiggles = ([['earL', [0, -0.05, 0], 120, 5, 0.9], ['earR', [0, -0.05, 0], 120, 5, 0.9], ['curlL', [0, -0.2, 0], 60, 4, 0.7], ['curlR', [0, -0.2, 0], 60, 4, 0.7], ['bun', [0, 0.3, 0], 150, 7, 0.16]] as const).map(([bone, tip, stiffness, damping, limit]) => new Jiggle(this.bone(bone), { bone, tip, stiffness, damping, limit }));
    this.stamps = new Stamps((p, size) => { scene.fx.burst('land', v.set(p[0], p[1] + 0.1, p[2]), '#ffd6e2'); this.papers.burst(p, 9, 7 * size, 7); });
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 0 } }, vertexShader: `varying vec2 vU; void main(){ vU = uv * 2. - 1.; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.); c.xy += position.xy * ${(10.5 * GROWN).toFixed(2)}; gl_Position = projectionMatrix * c; }`, fragmentShader: 'uniform float uT, uK; varying vec2 vU; void main(){ float d = length(vU), a = 0.; for (int i = 0; i < 3; i++) { float t = fract(uT * .9 + float(i) / 3.); a += smoothstep(.07, 0., abs(d - .2 - t * .78)) * (1. - t) * 1.6; } a += smoothstep(.4, .0, d) * .5; gl_FragColor = vec4(vec3(1., .82, .25) * a * uK * 1.5, a * uK); }' }));
    this.halo.renderOrder = 14; this.halo.frustumCulled = false; this.bone('phone').add(this.halo);
    // Солнца в кабинете нет, поэтому и тень от него не считаем: без пятна под туфлями великанша парила бы над паркетом.
    this.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; void main(){ float d = length(vU); gl_FragColor = vec4(.09, .01, .07, .62 * smoothstep(1., .15, d)); }' }), 3); this.blob.frustumCulled = false; this.blob.renderOrder = 2; this.blob.name = 'hr-blob';
    for (const n of ['mask', 'mark', 'fan', 'phone']) this.bone(n).scale.setScalar(1e-4);
    // Пока не было первого кадра, всё видимо: под экраном загрузки видеокарта успеет собрать шейдеры щита, метели и печатей.
    if (!ghost) scene.scene.add(this.papers.mesh, this.blob, ...this.stamps.meshes);
  }

  /** Кресло крутит её вместе с собой. */
  private get spin(): number { return this.ghost ? 0 : STATE.spin; }
  bone(name: string): THREE.Object3D { const b = this.nodes.get(name); if (!b) throw new Error(`HR_BOSS_BONE_UNKNOWN: у Генеральной нет косточки «${name}»`); return b; }
  /** Точка системы босса — в мире. */
  spot(x: number, y: number, z: number): V3 { const f = this.frame!; return mobPoint({ x: f.x, y: f.y, z: f.z, yaw: f.yaw }, x * Z, y * Z, z * Z); }
  headAt(): V3 { this.bone('head').getWorldPosition(w); return [w.x, w.y + GROWN, w.z]; }
  mood(m: Expression): void { this.face.set(this.hurtT > 0 && this.dead < 0 ? 'pain' : m); }
  talk(s: number): void { this.talkT = Math.max(this.talkT, s); }
  sound(id: Parameters<LevelScene['audio']['play']>[0], vol: number, pitch = 1, at: V3 = this.headAt()): void { this.scene.audio.play(id, { at, vol, pitch }); }

  // ───────────── кадр ─────────────

  update(dt: number, t: number, f: MobFrame): void {
    dt = Math.min(dt, 0.1); this.t = t; this.frame = f; this.u.uTime.value = t; const { pose } = this;
    if (f.act !== this.act) { this.act = f.act; this.actT = f.actTime; this.shotT = 9; } else this.actT = Math.abs(this.actT + dt - f.actTime) > 0.15 ? f.actTime : this.actT + dt;
    this.talkT -= dt; this.hurtT -= dt; this.shotT += dt; this.yell = Math.max(0, this.yell - dt);
    pose.begin(); for (const g of pose.grab) g.w = 1;
    if (this.dead >= 0) { this.dead += dt; dying(this, dt, this.dead); } else this.living(dt, t, f);
    const { grab } = pose; grab[1].at.copy(this.right).divideScalar(U); grab[0].at.copy(this.left).divideScalar(U);
    const n = this.nod.update(0, dt), s = this.shudder.update(0, dt); pose.add(J.head, n * 0.5, s * 0.25, s * 0.12).add(J.chest, n * 0.1, s * 0.14, 0);
    pose.apply(dt, 12); this.wrists();
    this.face.setMouth(this.talkT > 0 ? 0.35 + 0.65 * Math.abs(Math.sin(t * 11)) : 0); this.face.update(dt, t); this.face.mouth.mesh.position.y += this.mouthY; this.pupils();
    for (const j of this.jiggles) j.update(dt);
    this.stamps.update(dt); this.papers.update(dt); this.u.uTeam.value.lerp(col.set(f.flags & MOB.RAGE ? RIM_RAGE : RIM), 1 - Math.exp(-5 * dt));
    this.shield.update(dt, t, this.dead < 0 && (f.flags & MOB.SHIELD) !== 0 && this.spin < 0.5, this.act === BOSS.RING ? 0.55 : 0);
    this.shade(f.y);
    const h = (this.halo.material as THREE.ShaderMaterial).uniforms; h.uT!.value = t; h.uK!.value = f.flags & MOB.OPEN && this.dead < 0 ? this.phoneK : 0; this.halo.visible = h.uK!.value > 0.02;
  }

  /** Пятна под туфлями и под корпусом: выше нога — меньше и бледнее. */
  private shade(floor: number): void {
    const yaw = this.root.rotation.y, gone = this.dead > 5.6 ? 0 : 1;
    for (const [i, n] of ['footL', 'footR', 'hips'].entries()) {
      this.bone(n).getWorldPosition(w); const up = i < 2 ? clamp01(1.25 - (w.y - floor) / (3.8 * GROWN)) : 0.75, l = (i < 2 ? 3.4 * up : 8) * GROWN, wide = (i < 2 ? 1.9 * up : 6.8) * GROWN, ahead = i < 2 ? 0.55 * GROWN : 0;
      this.blob.setMatrixAt(i, MB.makeRotationY(yaw).scale(v.set(wide * gone, 1, l * gone)).setPosition(w.x - Math.sin(yaw) * ahead, floor + 0.022 + i * 0.002, w.z - Math.cos(yaw) * ahead));
    }
    this.blob.instanceMatrix.needsUpdate = true;
  }

  private living(dt: number, t: number, f: MobFrame): void {
    const { pose: p, act, actT: T, right: R, left: L } = this, [hips, lean, sway, rx, ry, rz, lx, lz] = f.p, rage = (f.flags & MOB.RAGE) !== 0, sit = clamp01(-hips / 1.75), away = (1 - Math.cos(this.spin)) / 2;
    this.root.rotation.y = f.yaw + this.spin;
    if (!this.ghost && act !== BOSS.TALK) STATE.seat = hips < -0.9 && STATE.seat < 2 ? 1 : 2;
    const br = Math.sin(t * (rage ? 2.9 : 1.7)), heave = rage ? 0.05 : 0.022;
    p.hipsAdd((0.4 * sway) / U, hips / U, 0).add(J.hips, -lean * 0.6, 0, -sway * 0.03).add(J.spine, -lean * 0.35, 0, -sway * 0.2).add(J.chest, -lean * 0.2 + br * heave, 0, -sway * 0.06);
    // Голова держит взгляд на ближайшем госте, как бы ни гнулась спина.
    this.bone('head').getWorldPosition(w); const dx = f.eye.x - w.x, dz = f.eye.z - w.z, yaw = wrap(Math.atan2(-dx, -dz) - this.root.rotation.y), up = Math.atan2(f.eye.y - w.y - 1, Math.max(2, Math.hypot(dx, dz))), sees = Math.abs(yaw) < 1.9;
    const talkSway = act === BOSS.PHONE ? 0.35 : 0; this.lookY = damp(this.lookY, sees ? THREE.MathUtils.clamp(yaw, -0.95, 0.95) * (1 - talkSway) : 0, 4, dt); this.lookX = damp(this.lookX, sees ? THREE.MathUtils.clamp(up, -0.75, 0.3) : 0, 4, dt);
    p.add(J.neck, this.lookX * 0.4 + lean * 0.45, this.lookY * 0.4, 0).add(J.head, this.lookX * 0.55 + lean * 0.45, this.lookY * 0.6, Math.sin(t * 0.8) * 0.07);
    R.set(rx, ry, rz); L.set(lx, sit > 0.3 || !rage ? TOP : 1.6, rage ? lz : Math.min(lz, -3.35));
    p.grab[1].pole.set(0.9, -0.55, 0.35); p.grab[0].pole.set(0.9, -0.55, 0.35);
    let flat = 1, curl = 0.12 + 0.1 * Math.sin(t * 5), mood: Expression = rage ? 'angry' : 'idle', jig = 0; const calm = act === BOSS.IDLE || act === BOSS.TALK;
    if (rage && (calm || act === BOSS.STAMP || act === BOSS.STORM || act === BOSS.HEEL)) { L.set(-1.75 + sway * 0.4, 5.45 + hips, -0.35); p.grab[0].pole.set(1, 0.1, 0.5); flat = 0; curl = 1.1; }
    switch (act) {
      case BOSS.IDLE: mood = rage ? (Math.sin(t * 0.9) > 0.2 ? 'angry' : 'smug') : Math.sin(t * 0.7) > 0.75 ? 'smug' : 'idle'; break;
      case BOSS.STAMP: mood = ry > 7 ? 'smug' : 'angry'; break;
      case BOSS.STORM: mood = 'angry'; jig = 0.012; break;
      case BOSS.SWEEP: { const y = rage ? 2 : TOP + 0.9; L.set(lx, y + 1.6 * (1 - seg(0.25, 0.9, T)), lz); flat = 0.15; curl = 0.05; mood = 'smug'; break; }
      case BOSS.FOLDERS: mood = this.shotT < 0.25 ? 'angry' : 'smug'; break;
      case BOSS.HEEL: mood = 'angry'; break;
      case BOSS.SUMMON: { const k = seg(0, 0.4, T); L.set(lx, TOP + 5 * k, lz + 1.2); flat = 0; curl = 0.35 + 0.75 * Math.max(0, Math.sin(T * 11)) * k; mood = 'laugh'; break; }
      case BOSS.RING: mood = T < 1 ? 'shock' : Math.sin(t * 1.7) > 0 ? 'disgust' : 'shock'; curl = 0.25 + 0.5 * Math.max(0, Math.sin(t * 14)); jig = 0.006; p.add(J.head, 0.02, Math.sin(t * 2.6) * 0.3, 0); break;
      case BOSS.PHONE: mood = Math.floor(T / 1.9) % 2 ? 'laugh' : T % 3.8 < 0.7 ? 'shock' : 'disgust'; this.talk(0.05); break;
      case BOSS.ANGRY: { const k = seg(0, 0.18, T) * (1 - seg(0.45, 0.9, T)); mood = 'angry'; L.lerp(v.set(-5.2, 8.6 + hips, -3.4), k); flat = 1 - k; jig = 0.014 * (1 - seg(0.4, 1.4, T)); break; }
      case BOSS.STAND: mood = T < 1.3 ? 'smug' : 'angry'; jig = this.yell > 0 ? 0.012 : 0; break;
      case BOSS.FLIP: { const toss = ry > 6; L.set(lx, toss ? 3.4 + (ry - 3.3) * 0.9 : 3.3, toss ? lz : -2.9); if (!toss) R.set(rx, 3.3, -2.9); flat = 0; curl = toss ? 0.2 : 1; mood = T < 1.2 ? 'pain' : 'angry'; jig = T < 1.3 ? 0.012 : 0; this.talk(0.05); break; }
      case BOSS.OFFENDED: L.set(-0.6, 7.1 + hips, -1.9); flat = 0; curl = 0.5; mood = T < 1.2 ? 'shock' : 'cry'; break;
    }
    if (this.yell > 0) mood = 'angry';
    if (away > 0.02) { R.lerp(v.set(1.4, 4 + hips * 0.2, -2.2), away); L.lerp(v.set(-1.2, 3.6, -2.1), away); }
    // Трубка растёт из воздуха у левого уха, ладонь держит её за середину.
    this.phoneK = damp(this.phoneK, act === BOSS.PHONE ? 1 : 0, 11, dt); this.bone('phone').scale.setScalar(Math.max(1e-4, this.phoneK * (1 + 0.04 * Math.sin(t * 9))));
    if (this.phoneK > 0.02) { this.bone('head').localToWorld(v.set(...EAR)); this.rig.worldToLocal(v).multiplyScalar(U); L.lerp(v, seg(0, 0.7, this.phoneK)); flat *= 1 - this.phoneK; curl = curl * (1 - this.phoneK) + 0.95 * this.phoneK; p.grab[0].pole.set(1, -0.8, 0.1); p.add(J.head, 0, 0, 0.16 * this.phoneK); }
    if (jig) p.add(J.chest, Math.sin(t * 47) * jig, Math.sin(t * 53) * jig, 0).add(J.head, Math.sin(t * 51) * jig, 0, Math.cos(t * 43) * jig * 1.5);
    this.flat = damp(this.flat, flat, 12, dt); this.curlL = curl; this.mood(mood); this.fingers(dt, t);
    this.maskK = damp(this.maskK, rage ? 1 : 0, 5, dt); this.bone('mask').scale.setScalar(this.maskK > 0.01 ? 1 : 1e-4);
    this.u.uPaint.value.set('#e0281c'); this.u.uPaintK.value.set(1.42, 9, rage ? 0.16 + 0.08 * Math.sin(t * 3) : 0, 0.12);
    const count = sit > 0.5 ? 2 : 3, since = T - 0.63, wave = Math.floor(since / 0.567), show = act === BOSS.FOLDERS && wave < count - (since - wave * 0.567 > 0.02 && since > 0 ? 1 : 0) && this.shotT > 0.2; this.fanK = damp(this.fanK, show ? 1 : 0, show ? 13 : 40, dt); this.bone('fan').scale.setScalar(Math.max(1e-4, this.fanK));
    this.legs(dt, T, f, sit);
    this.avalanche(dt);
  }

  /** Ноги: под столом, на шпильках, каблуком в пол, шаг в третьей фазе. */
  private legs(dt: number, T: number, f: MobFrame, sit: number): void {
    const { pose: p } = this, walk = f.speed > 0.4 && this.act !== BOSS.STAND ? 1 : 0; this.steps += dt * walk * 0.85;
    for (const s of [0, 1] as Side01[]) {
      const x = (s ? 1 : -1) * (0.03 + 0.012 * (1 - sit)); let y = 0, z = -0.36 * sit + (s ? -0.03 : 0.02), pitch = 0;
      if (walk) { const a = (this.steps + s * 0.5) % 1; y = Math.max(0, Math.sin(a * Math.PI * 2)) * 0.09; z += Math.cos(a * Math.PI * 2) * 0.13; pitch = y * 2; }
      if (this.act === BOSS.HEEL && s) { const a = T % 1.3, k = seg(0.12, 0.5, a) * (1 - seg(0.76, 0.85, a)); y += k * 0.24; z -= k * 0.12; pitch = -k * 0.5; }
      p.foot(s, x, y, z, pitch, (s ? -1 : 1) * 0.12);
    }
    const n = Math.floor(this.steps * 2); if (n !== this.stepWas) { this.stepWas = n; const at: V3 = [f.x, f.y, f.z]; this.scene.shake(at, 0.7); this.sound('slam', 0.7, 0.8, at); this.scene.fx.burst('land', v.set(f.x - 1, f.y + 0.1, f.z + (n % 2 ? 1 : -1)), '#ffd6e2'); }
  }
  /** Пальцы: кулак вокруг рукояти, левая — как велено. */
  fingers(_dt: number, t: number): void {
    for (let i = 0; i < FINGERS; i++) { const c = this.curlL * (1 + 0.12 * Math.sin(t * 9 + i * 0.9)); this.bone(`fL${i}a`).rotation.set((1.5 - i) * 0.07 * (1 - Math.min(1, this.curlL)), 0, c); this.bone(`fL${i}b`).rotation.z = c * 1.15; this.bone(`fR${i}a`).rotation.set(0, 0, -1.35); this.bone(`fR${i}b`).rotation.z = -1.5; }
    this.bone('fLta').rotation.set(0, 0, this.curlL * 0.5); this.bone('fLtb').rotation.z = this.curlL * 0.4; this.bone('fRta').rotation.set(0.35, 0, -0.75); this.bone('fRtb').rotation.set(0.3, 0, -0.9);
  }
  /** Печать смотрит вниз, а поднятая — лицом на гостей; левая ладонь ложится на стол. */
  private wrists(): void {
    const hr = this.bone('handR'), hl = this.bone('handL'), ry = this.right.y, up = seg(5.2, 9.6, ry);
    this.pose.hand(1, q); q.multiply(r.copy(hr.quaternion).invert()).invert(); hr.quaternion.copy(q.multiply(r.setFromEuler(e.set(Math.PI / 2 + up * 1.35, 0, 0)))).slerp(r.identity(), 0.12);
    this.pose.hand(0, q); q.multiply(r.copy(hl.quaternion).invert()).invert();
    // Ладонью вниз, пальцами вперёд: X → −Y, Y → +Z.
    MB.makeBasis(v.set(0, -1, 0), w.set(0, 0, 1), AX.set(-1, 0, 0)); hl.quaternion.copy(q.multiply(r.setFromRotationMatrix(MB))).slerp(r.identity(), 1 - this.flat * 0.92);
  }
  private pupils(): void { const wide = this.hurtT > 0 ? 0.7 : 1; for (const k of ['pupL', 'pupR']) { const o = this.bone(k); o.rotation.y += this.lookY * 0.25; o.rotation.x += this.lookX * 0.2; o.scale.x *= wide; o.scale.y *= wide; } }
  /** Лавина бумаг, сметённых со стола: катится полосой на запад. */
  private avalanche(dt: number): void {
    for (const l of this.laneAt) { const was = l.t; l.t += dt; if (was < 1.36 && l.t >= 1.36) { this.scene.fx.burst('land', v.set(l.p[0] - 2, l.p[1] + 0.4, l.p[2]), '#ffd6e2'); this.sound('throw', 0.9, 0.55, l.p); for (let i = 0; i < 46; i++) this.papers.throw(l.p[0] - Math.random() * 3, l.p[1] + 0.3 + Math.random() * 2, l.p[2] + (Math.random() - 0.5) * 6.4, -14 - Math.random() * 34, 2 + Math.random() * 4, (Math.random() - 0.5) * 3, 1.6 + Math.random() * 1.6, 0.8 + Math.random() * 0.8); } }
    if (this.laneAt.length && this.laneAt[0]!.t > 2) this.laneAt.shift();
  }

  // ───────────── события ─────────────

  play(what: string, p?: V3): void {
    if (this.dead >= 0 || !this.frame) return;
    const { scene, frame: f } = this;
    switch (what) {
      case 'shield': if (p) { this.shield.mesh.updateWorldMatrix(true, false); this.shield.hit(this.shield.mesh.worldToLocal(v.set(...p))); } return;
      case 'hurt': case 'crit': this.nod.kick(what === 'crit' ? 1.5 : 0.35); this.nod.v = Math.min(this.nod.v, 4); this.shudder.kick((Math.random() - 0.5) * (what === 'crit' ? 5 : 1.5)); if (what === 'crit' && this.hurtT <= 0 && Math.random() < 0.3) this.hurtT = 0.45; return;
      case 'echo': if (p) { const storm = this.act === BOSS.STORM; this.stamps.drop(p, storm ? 0.92 : 1.06, storm ? 1 : 1.05); } return;
      case 'thump': { const at = p ?? this.spot(this.right.x, this.right.y - 0.9, this.right.z); scene.shake(at, p ? 1 : 0.65); this.sound('stamp', 1, 0.6, at); this.papers.burst(at, p ? 26 : 14, p ? 11 : 8, p ? 9 : 6); scene.fx.burst('land', v.set(...at), '#ffd6e2'); return; }
      case 'lane': if (p) this.laneAt.push({ p, t: 0 }); return;
      case 'stomp': { const at: V3 = [f.x - 2, f.y, f.z]; scene.shake(at, 0.9); this.sound('slam', 1, 0.75, at); return; }
      case 'yell': this.yell = 1.6; this.talk(1.6); this.sound('bossRoar', 1, 1.15); scene.shake(this.headAt(), 0.6); return;
      case 'say': this.talk(1.8); return;
      case 'answer': this.talk(2); this.sound('shieldBreak', 0.9, 0.7); return;
      case 'hang': this.talk(1.4); this.sound('clap', 1, 0.6); this.sound('yell', 1, 1.2); scene.shake(this.headAt(), 0.5); return;
      case 'offended': this.talk(1.6); this.sound('tilt', 1, 0.8); return;
      case 'summon': this.sound('clap', 1, 0.8); return;
      case 'folders': this.sound('swingHeavy', 0.9, 0.6); return;
      case 'storm': this.sound('yell', 1, 0.9); return;
      case 'shot': if (this.shotT > 0.3) this.sound('throw', 1, 0.6); this.shotT = 0; return;
      case 'flip': this.sound('bossRoar', 1, 1.05); scene.shake([f.x, f.y, f.z], 1); this.papers.burst(this.spot(0, 4.4, -5), 90, 15, 13, 1.1); return;
      case 'crash': this.papers.burst([15.5, OFFICE.y + 17, f.z], 40, 9, 4); return;
    }
  }
  flash(k: number): void { this.u.uFlash.value = clamp01(k) * 0.55; }
  die(): number {
    if (this.dead >= 0) return 0;
    this.dead = 0; this.stamps.clear(); this.laneAt = []; this.u.uFlash.value = 0; this.talkT = 0; return DEATH;
  }
  dispose(): void {
    this.root.removeFromParent(); for (const m of this.mats) m.dispose(); this.body.skeleton.dispose(); this.face.mouth.mesh.geometry.dispose(); this.halo.geometry.dispose(); this.blob.geometry.dispose(); (this.blob.material as THREE.Material).dispose(); this.blob.dispose(); (this.halo.material as THREE.Material).dispose();
    this.papers.dispose(); this.stamps.dispose(); this.shield.dispose();
  }
}
const MB = new THREE.Matrix4(), AX = new THREE.Vector3();
export const general = (scene: LevelScene): MobView => new General(scene);
