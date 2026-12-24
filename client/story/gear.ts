/** Что надето и как держится тело в прохождении: джетпак с пламенем, груз в руках, езда на тросе, раненый на полу. */
import * as THREE from 'three';
import type { Player } from '../../shared/schema';
import { GEAR, jetting } from '../../shared/sim/step';
import type { World } from '../../shared/sim/world';
import { damp, gBox, gCyl, gSphere, glow, mat, mesh } from '../gfx/kit';
import type { Arena } from '../game/arena';
import type { Avatar } from '../game/players';
import type { StoryKit } from './kit';
import { buildCarried } from './machines/items';
import { Puffs } from './puffs';

const FIRE = ['#ffd23f', '#ff6b35', '#ff3b1f'], SPARK = ['#ffe9a0', '#ffd23f', '#22d3ee'];
const pick = (a: readonly string[]) => a[(Math.random() * a.length) | 0];
const sym = (k: number) => (Math.random() * 2 - 1) * k;

/** Язык пламени: вершина вниз, основание в сопле, чтобы тянуть его одним масштабом. */
const tongue = (r: number, h: number) => new THREE.ConeGeometry(r, h, 12).rotateX(Math.PI).translate(0, -h / 2, 0);
const hot = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
let tongues: readonly (readonly [THREE.BufferGeometry, THREE.Material])[] | null = null;

interface Kit { pack: THREE.Group; flames: THREE.Mesh[]; load: THREE.Group; /** Какую точку-груз несёт; пусто — руки свободны. */ cargo: string; on: THREE.Object3D | null; burn: number; lying: number; lean: number; rode: number; clackAt: number; jet: boolean; fast: boolean }

/** Два огнетушителя, термос и изолента: штатный джетпак сотрудника. */
function buildPack(): { pack: THREE.Group; flames: THREE.Mesh[] } {
  const pack = new THREE.Group(), flames: THREE.Mesh[] = [], red = mat('#ff3b47', { rough: 0.3, metal: 0.2 }), steel = mat('#9aa6b8', { rough: 0.3, metal: 0.7 }), dark = mat('#2a2745', { rough: 0.6 });
  tongues ??= [[tongue(0.062, 0.62), hot('#ff8a3a', 0.85)], [tongue(0.032, 0.36), hot('#fff3c4', 0.9)]];
  for (const s of [-1, 1]) {
    pack.add(mesh(gCyl(0.075, 0.075, 0.34, 18), red, s * 0.1, 0, 0), mesh(gSphere(0.075, 16), red, s * 0.1, 0.17, 0), mesh(gCyl(0.025, 0.03, 0.06, 10), steel, s * 0.1, 0.26, 0));
    pack.add(mesh(gCyl(0.077, 0.077, 0.05, 18), mat('#fff3df'), s * 0.1, 0.04, 0), mesh(gCyl(0.045, 0.075, 0.09, 16), dark, s * 0.1, -0.21, 0));
    for (const [g, m] of tongues) {
      const f = new THREE.Mesh(g, m);
      f.position.set(s * 0.1, -0.24, 0); f.visible = false;
      flames.push(f); pack.add(f);
    }
  }
  pack.add(mesh(gBox(0.13, 0.22, 0.07, 0.02), steel, 0, 0, -0.02), mesh(gBox(0.09, 0.05, 0.02, 0.008), glow('#7cff5b', 1.6), 0, 0.05, 0.025), mesh(gBox(0.3, 0.035, 0.155, 0.01), mat('#ffd23f', { rough: 0.7 }), 0, -0.1, 0));
  pack.position.set(0, 0.06, 0.24);
  return { pack, flames };
}

export class Gear {
  private readonly kits = new Map<Avatar, Kit>();
  private readonly fire = new Puffs(-1.5);
  private readonly sparks = new Puffs(12);
  private readonly world: World;
  /** Свой груз перед глазами: лежит в камере переднего плана, как и руки с оружием. */
  private readonly own = new THREE.Group();
  private ownK = 0;

  constructor(private readonly a: Arena, private readonly story: StoryKit) {
    const { renderer, world } = a.parts;
    this.world = world;
    renderer.scene.add(this.fire.mesh, this.sparks.mesh);
    this.own.visible = false; renderer.frontCamera.add(this.own);
  }

  /** Модель груза: вид уровня, если он его переопределил, иначе общий. */
  private model(id: string): THREE.Object3D {
    const { level, client, scene } = this.story, spot = level.uses.find((u) => u.id === id)!, mine = client.machines?.[spot.look] ?? client.machines?.[spot.look.split(':')[0]];
    if (!mine) return buildCarried(spot.look, level.key);
    const m = mine({ id, kind: 'use', scene });
    m.update?.(0, 0, 1);
    return m.root;
  }
  /** Что взял игрок: сервер говорит лишь, какие грузы сейчас в чьих-то руках, поэтому берём ближайший ещё ничей. */
  private grab(k: Kit, x: number, z: number): void {
    const busy = new Set([...this.kits.values()].map((o) => o.cargo)), { uses } = this.a.session.state.story;
    let best = '', bd = Infinity;
    for (const u of this.story.level.uses) {
      if (u.kind !== 'item' || busy.has(u.id) || !uses.get(u.id)?.by) continue;
      const d = Math.hypot(u.x - x, u.z - z);
      if (d < bd) { bd = d; best = u.id; }
    }
    if (!best) return;
    k.cargo = best; k.load.clear(); k.load.add(this.model(best));
  }

  private kit(av: Avatar): Kit {
    let k = this.kits.get(av);
    if (!k) { const load = new THREE.Group(); load.position.set(0, -0.3, -0.42); load.scale.setScalar(0.8); this.kits.set(av, k = { ...buildPack(), load, cargo: '', on: null, burn: 0, lying: 0, lean: 0, rode: 0, clackAt: 0, jet: false, fast: false }); }
    // Сменился герой — перевешиваем на новую спину.
    const chest = av.view.rig.joints.chest;
    if (k.on !== chest) { k.on = chest; chest.add(k.pack, k.load); }
    return k;
  }

  /** После того как герой принял позу: снаряжение, крен и пламя. src — предсказанное состояние для себя, сетевое для остальных. */
  dress(av: Avatar, src: Player, own: boolean, dt: number): void {
    const k = this.kit(av), { rig } = av.view, f = av.frame, { audio } = this.a.parts, at: [number, number, number] = [f.x, f.y + 1, f.z];
    const jet = f.alive && jetting(src), load = f.alive && (src.gear & GEAR.CARRY) !== 0;
    k.pack.visible = (src.gear & GEAR.JET) !== 0;
    if (load && !k.cargo) this.grab(k, f.x, f.z); else if (!load) k.cargo = '';
    k.load.visible = load; rig.gripR.visible = !load;
    if (own && load && this.own.userData.id !== k.cargo) { this.own.userData.id = k.cargo; this.own.clear(); if (k.cargo) this.own.add(this.model(k.cargo)); }
    if (jet && !k.jet) audio.play('jetOn', { at: own ? undefined : at, vol: 0.6 });
    k.jet = jet;
    k.burn = damp(k.burn, jet ? 1 : 0, jet ? 18 : 9, dt);
    for (const [i, x] of k.flames.entries()) { x.visible = k.burn > 0.03; x.scale.set(0.8 + k.burn * 0.3, k.burn * (0.75 + Math.random() * 0.5) * (i % 2 ? 1 : 1.1), 0.8 + k.burn * 0.3); }
    if (jet) {
      audio.loop('jet', av.p.id, { at: own ? undefined : at, vol: own ? 0.55 : 0.8, pitch: 0.95 + f.vy * 0.02 });
      this.flame(f.x + Math.sin(f.yaw) * 0.26, f.y + (own && !rig.root.visible ? 0.55 : 0.95), f.z + Math.cos(f.yaw) * 0.26, f.vx, f.vy, f.vz, dt);
    }
    if (!f.alive) { k.lying = 0; k.rode = 0; return; }

    const rail = src.ride > 0 ? this.world.rails[src.ride - 1] : undefined;
    if (src.ride !== k.rode) {
      // Сверка с сервером может на миг отцепить и прицепить обратно: дробь из щелчков не нужна.
      if (this.a.t > k.clackAt) { audio.play(src.ride > 0 ? 'railOn' : 'railOff', { at: own ? undefined : at, vol: 0.7 }); k.clackAt = this.a.t + 0.2; }
      k.rode = src.ride;
    }
    // Подбросило катапультой: по сети об этом отдельно не говорят, видно по скорости.
    const fast = f.vy > 8.5;
    if (fast && !k.fast && !own) { audio.play('launch', { at, vol: 0.8 }); this.story.machines.launchedNear(f.x, f.y, f.z); }
    k.fast = fast;
    const { root, joints } = rig, down = src.downT > 0;
    let lean = 0;
    if (rail) {
      const hang = av.hangs = rail.def.pose === 'hang', speed = Math.hypot(src.vx, src.vy, src.vz) || 1, y = hang ? f.y + 2.05 : f.y + 0.02;
      for (let i = Math.random() < dt * 60 ? 1 : 0; i > 0; i--) this.sparks.emit(f.x + sym(0.05), y, f.z + sym(0.05), -src.vx * 0.25 + sym(1.4), 1 + Math.random() * 2, -src.vz * 0.25 + sym(1.4), 0.022 + Math.random() * 0.02, 0.35, pick(SPARK));
      audio.loop('ride', av.p.id, { at: own ? undefined : at, vol: own ? 0.5 : 0.6, pitch: 0.8 + Math.min(0.6, speed / 26) });
      if (hang) {
        // Висит на левой руке, правая свободна для дела.
        joints.shoulderL.rotation.set(Math.PI - 0.12, 0, -0.16); joints.elbowL.rotation.set(0.1, 0, 0);
        lean = Math.sin(this.a.t * 2.6 + f.x) * 0.1;
      } else lean = Math.sin(this.a.t * 3.1) * 0.07;
    }
    k.lean = damp(k.lean, lean, 7, dt); k.lying = damp(k.lying, down ? 1 : 0, down ? 7 : 9, dt);
    if (load) for (const s of ['L', 'R'] as const) { joints[`shoulder${s}`].rotation.set(0.95, 0, s === 'L' ? 0.12 : -0.12); joints[`elbow${s}`].rotation.set(0.6, 0, 0); }
    if (k.lying > 0.01 || Math.abs(k.lean) > 0.002) {
      // Раненый лежит ничком головой вперёд: тело поворачивается вокруг ног, поэтому сдвигаем его назад и приподнимаем на толщину.
      root.rotation.order = 'YXZ';
      root.rotation.x = -1.36 * k.lying; root.rotation.z = k.lean;
      root.position.x += Math.sin(f.yaw) * 0.75 * k.lying; root.position.z += Math.cos(f.yaw) * 0.75 * k.lying; root.position.y += 0.12 * k.lying;
      // Ник опускается вслед за головой.
      av.top.y -= 1.05 * k.lying;
    }
  }

  private flame(x: number, y: number, z: number, vx: number, vy: number, vz: number, dt: number): void {
    for (let n = dt * 90 + Math.random(); n >= 1; n--) this.fire.emit(x + sym(0.12), y, z + sym(0.12), vx * 0.5 + sym(0.7), vy * 0.4 - 3 - Math.random() * 3, vz * 0.5 + sym(0.7), 0.06 + Math.random() * 0.07, 0.28 + Math.random() * 0.2, pick(FIRE));
  }

  /** Груз в собственных руках: hidden — камера не из глаз. */
  hands(dt: number, carrying: boolean, hidden: boolean, bob: number): void {
    this.ownK = damp(this.ownK, carrying && !hidden ? 1 : 0, 10, dt);
    this.own.visible = this.ownK > 0.02;
    this.own.position.set(Math.sin(bob * 0.5) * 0.012, -0.93 - (1 - this.ownK) * 0.5 + Math.abs(Math.sin(bob)) * 0.014, -0.8);
    this.own.rotation.set(0.12, Math.sin(bob * 0.5) * 0.03, 0);
  }

  update(dt: number): void {
    this.fire.update(dt); this.sparks.update(dt);
    for (const [av, k] of this.kits) if (!this.a.avatars.has(av.p.id)) { this.strip(k); this.kits.delete(av); }
  }
  private strip(k: Kit): void { k.pack.removeFromParent(); k.load.removeFromParent(); }

  /** Искры под собой при броске катапультой. */
  boost(x: number, y: number, z: number): void { for (let i = 0; i < 26; i++) this.sparks.emit(x + sym(0.4), y + 0.1, z + sym(0.4), sym(3), 2 + Math.random() * 5, sym(3), 0.03 + Math.random() * 0.03, 0.5, pick(SPARK)); }

  dispose(): void {
    for (const k of this.kits.values()) this.strip(k);
    this.kits.clear(); this.fire.dispose(); this.sparks.dispose(); this.own.removeFromParent();
  }
}
