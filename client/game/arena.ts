import * as THREE from 'three';
import { breakable } from '../../shared/breakables';
import { CAPTCHA_CD, MOVE, MUG_CD, TEAMS, TICK_RATE } from '../../shared/config';
import { HEROES, type HeroId } from '../../shared/heroes';
import type { V3 } from '../../shared/protocol';
import type { PickupKind } from '../../shared/maps/types';
import type { Pickup, Player } from '../../shared/schema';
import { lookDir, spreadDir } from '../../shared/sim/math';
import { currentSpread, eyeHeight, getAmmo, getSpare, type Cmd, type SimEvent } from '../../shared/sim/step';
import { rayPlayer } from '../../shared/sim/world';
import { W, WEAPONS } from '../../shared/weapons';
import type { HudFrame, PlayerRow, SoundId, ViewModelFrame } from '../contracts';
import { CLAPS } from '../characters/anim/dances';
import { shoeTime } from '../fx/horseshoe';
import { LIQUIDS } from '../fx/streams';
import { Spring, damp } from '../gfx/kit';
import type { Session } from '../net/session';
import { buildProjectileModel } from '../weapons/models';
import type { Parts } from './parts';
import { Avatar, drawProgress, reloadProgress, type Pose } from './players';
import { HorseTalk } from './horse';
import { Words } from './words';
import { Projectiles } from './projectiles';
import { StoryLayer } from '../story/layer';
import type { PropStage } from '../net/sync';
import type { WreckView } from '../world';
import { hitSound, rubble } from '../world/rubble';

const RAD = 180 / Math.PI;
/** Тон криков и смеха у каждого героя свой. */
export const voicePitch = (hero: number | undefined) => (hero === undefined ? 1 : 0.7 + 0.3 * HEROES[hero].pitch);
/** Быстрее этого — уже бег, а не ходьба: оружие опускается, обзор чуть расширяется. */
const SPRINTING = MOVE.run * 1.12;
const ORBIT_DIST = 3.1;
/** Сколько после захвата троса ловим рывок тела, с. */
const GRAB_SEC = 0.06;
const PLATE_RANGE = 32;
const orbitDir = (o: number, lift: number, out: THREE.Vector3) => out.set(Math.sin(o), lift, Math.cos(o)).normalize();
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();

/** Один бой на экране: от входа в комнату до выхода. */
export class Arena {
  readonly avatars = new Map<string, Avatar>();
  readonly projectiles: Projectiles;
  readonly horse = new HorseTalk(this);
  readonly words = new Words(this);
  /** Всё, чего нет в дедматче; в нём — null. */
  readonly story: StoryLayer | null;
  /** Глаза игрока в мире. */
  readonly eye = new THREE.Vector3();
  t = 0;
  paused = true;

  private readonly pose: Pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  private readonly cmd: Cmd = { buttons: 0, yaw: 0, pitch: 0, slot: 0, taunt: 0 };
  private tauntQueued = 0;
  private swingLeft = false;
  private readonly feet = new THREE.Vector3();
  private stepOffset = 0;
  /** На каком тросе ехали в прошлом кадре и сколько глазам ещё догонять тело: трос притягивает рывком. */
  private rode = 0;
  private readonly grab = new THREE.Vector3();
  private grabFor = 0;
  private eyeY = 1.62;
  private bob = 0;
  private roll = 0;
  /** Насколько залит водой экран, 0..1: догоняет намокание плавно, иначе картинка дёргалась бы от каждой капли. */
  private soak = 0;
  private fov = 85;
  /** 0 — из глаз, 1 — камера сзади (смерть и насмешки). */
  private third = 0;
  private orbit = 0;
  private orbitTo = 0;
  private lift = 0.42;
  private liftTo = 0.42;
  private reach = ORBIT_DIST;
  private orbitFresh = false;
  /** Сколько секунд камере тесно. */
  private cramped = 0;
  private readonly dip = new Spring(0, 260, 20);
  private readonly kickView = new Spring(0, 320, 24);
  private shakeK = 0;
  private killer = '';
  private readonly vmFrame: ViewModelFrame = {
    weapon: 0, ammo: 0, mag: 0, speed: 0, grounded: true, crouch: false, sprint: false, zoom: false, firing: false, peeing: false,
    reload: -1, draw: -1, turnX: 0, turnY: 0, vy: 0, wet: 0, pee: 0, tilt: false, boost: false, taunt: 0, frozen: false,
  };
  private vmHero = -1;
  private vmTeam = -1;
  private lastPhase = '';
  private lastSecond = -1;
  private pingAt = 0;
  private rows: PlayerRow[] = [];
  private rowsAt = -1;
  private readonly plates = new Set<string>();
  private readonly later: { at: number; run: () => void; key?: string }[] = [];
  /** Повреждённые предметы, как они сейчас нарисованы. */
  private readonly props = new Map<number, PropStage>();

  constructor(readonly parts: Parts, readonly session: Session) {
    this.projectiles = new Projectiles(parts.renderer.scene, parts.world, parts.fx, buildProjectileModel);
    for (const p of session.state.players.values()) this.addPlayer(p);
    parts.worldView.resetGlass(parts.world.broken);
    parts.fx.onRubble = (r) => rubble(parts, r);
    parts.input.arm(parts.world.kit, session.self.weapon);
    parts.input.look(session.self.yaw, 0);
    this.feet.copy(session.self);
    this.story = session.state.mode === 'story' ? new StoryLayer(this) : null;
    if (!this.story) parts.audio.music('fight');
    parts.voice.join(this);
  }

  // ───────────── справки для разбора событий ─────────────

  name(id: string) { return this.session.state.players.get(id)?.name ?? this.story?.mobs.name(id) ?? 'Кто-то'; }
  team(id: string) { return this.session.state.players.get(id)?.team ?? 2; }
  /** Где игрок сейчас нарисован. */
  where(id: string): V3 | undefined {
    if (id === this.session.id) return [this.eye.x, this.eye.y - 1.4, this.eye.z];
    const f = this.avatars.get(id)?.frame;
    return f ? [f.x, f.y, f.z] : this.story?.mobs.where(id);
  }
  /** Сделать через столько секунд; key позволяет передумать. */
  after(seconds: number, run: () => void, key?: string) { this.later.push({ at: this.t + seconds, run, key }); }
  forget(key: string) { const i = this.later.findIndex((x) => x.key === key); if (i >= 0) this.later.splice(i, 1); }
  /** Показать предмет карты на этапе разрушения без эффектов: так его видит вошедший посреди боя. */
  setProp(i: number, stage: PropStage) {
    if ((this.props.get(i) ?? 0) === stage) return;
    this.props.set(i, stage); this.parts.worldView.setProp(i, stage);
  }

  /** Выставить битое по состоянию комнаты. Нужно после событий, накопленных под загрузкой: они могли быть ещё из прошлого боя. */
  recall() {
    const { world, worldView } = this.parts, { props, broken } = this.session.state;
    for (const [i, p] of world.map.props.entries()) {
      if (!breakable(p.kind)) continue;
      const stage = (props.get(String(i)) ?? 0) as PropStage;
      world.setStage(i, stage); this.setProp(i, stage);
    }
    world.broken.clear(); broken.forEach((_v, key) => { world.broken.add(Number(key)); });
    worldView.resetGlass(world.broken);
  }

  addPlayer(p: Player) {
    if (this.avatars.has(p.id)) return;
    this.avatars.set(p.id, new Avatar(p, this.parts.renderer.scene, this.parts.createCharacter));
  }
  removePlayer(id: string) {
    this.avatars.get(id)?.dispose(this.parts.physics);
    this.avatars.delete(id);
    this.plates.delete(id);
    this.horse.forget(id); this.words.forget(id);
    this.story?.removePlayer(id);
    this.parts.voice.forget(id);
    this.parts.ui.removeNameplate(id);
  }

  taunt(id: number) { this.tauntQueued = id; }

  /** Звук насмешки. Хлопки идут в такт рукам, поэтому расписаны по времени. */
  tauntSound(id: string, taunt: number) {
    const at = id === this.session.id ? undefined : this.where(id);
    const pitch = voicePitch(this.session.state.players.get(id)?.hero);
    if (taunt === 7) for (const s of CLAPS) this.after(s, () => this.parts.audio.play('clap', { at }));
    else this.parts.audio.play(taunt === 8 ? 'sad' : 'laugh', { at, vol: 0.6, pitch });
  }
  /** Стук пули о стену. Подкова летит на глазах, поэтому и стучит, когда долетит. */
  knock(weapon: number, from: THREE.Vector3, at: V3, vol: number) {
    (this.parts.worldView as WreckView).quirks.graze(this.parts, weapon, from, at);
    const sound = hitSound(this.parts.world, from, at) ?? 'impactWall', play = () => this.parts.audio.play(sound, { at, vol });
    if (weapon === W.DARIOLET) this.after(shoeTime(from.distanceTo(v2.set(...at))), play); else play();
  }
  /** reach — на каком расстоянии тряска сходит на нет, м. */
  shake(p: V3, k: number, reach = 16) { this.shakeK = Math.min(1, this.shakeK + k * Math.max(0, 1 - Math.hypot(p[0] - this.eye.x, p[1] - this.eye.y, p[2] - this.eye.z) / reach)); }
  punch(k: number) { this.kickView.kick(-k * 1.4); this.shakeK = Math.min(1, this.shakeK + k * 0.35); }
  onSelfSpawn() { this.killer = ''; this.parts.ui.death(null); this.parts.screen.clear(); }
  onSelfDeath(by: string) { this.killer = by; this.orbit = this.parts.input.yaw; this.parts.screen.clear(); }

  // ───────────── свои действия, сразу ─────────────

  onLocal(e: SimEvent) {
    const { vm, audio, fx, input, world } = this.parts;
    const s = this.session.sim;
    switch (e.k) {
      case 'fire': {
        const w = WEAPONS[e.w];
        vm.play({ k: 'shot', kick: w.kick });
        const soft = s.crouch ? 0.7 : 1;
        // Часть отдачи уводит прицел по-настоящему, часть — только картинку.
        input.kick(w.kick * 0.55 * soft, (((e.seed * 7919) % 100) / 100 - 0.5) * w.kick * 0.6);
        this.kickView.kick(w.kick * 9);
        if (w.kind === 'stream') return;
        audio.play(`shot${e.w}` as SoundId, { vol: 0.8 });
        const ex = s.x, ey = s.y + eyeHeight(s), ez = s.z;
        vm.muzzle(v1);
        const f = lookDir(e.yaw, e.pitch);
        fx.muzzle(e.w, v1, v2.set(f.x, f.y, f.z), true);
        if (w.kind === 'projectile') {
          this.projectiles.throwOwn('rocket', this.session.id, ex, ey, ez, e.yaw, e.pitch, this.t, spreadDir(e.yaw, e.pitch, e.spread, e.seed, 0));
          return;
        }
        for (let i = 0; i < w.pellets; i++) {
          const d = spreadDir(e.yaw, e.pitch, e.spread, e.seed, i);
          const wall = world.ray(ex, ey, ez, d.x, d.y, d.z, w.range, true);
          let end = wall ? wall.t : w.range, body = false;
          if (e.w !== W.RAIL) for (const a of this.avatars.values()) {
            if (!a.p.alive || a.p.team === this.session.self.team) continue;
            const h = rayPlayer(ex, ey, ez, d.x, d.y, d.z, end, a.frame.x, a.frame.y, a.frame.z, a.frame.crouch);
            if (h) { end = h.t; body = true; }
          }
          // Рельса прошивает насквозь всех, остальные пули вязнут в первом же мобе.
          const mob = e.w !== W.RAIL ? this.story?.mobs.ray(ex, ey, ez, d.x, d.y, d.z, end) : null;
          if (mob) { end = mob.t; body = true; }
          const p: V3 = [ex + d.x * end, ey + d.y * end, ez + d.z * end];
          fx.tracer(e.w, v1, v3.set(p[0], p[1], p[2]));
          if (wall && !body) { fx.impact(e.w, p, [wall.nx, wall.ny, wall.nz]); if (i === 0) this.knock(e.w, v1, p, 0.35); }
        }
        return;
      }
      case 'swing':
        // По V клавиатура всегда летит справа налево, стороны чередует только обычный удар.
        if (!s.quick) this.swingLeft = !this.swingLeft;
        vm.play({ k: 'swing', weapon: e.w, quick: s.quick, heavy: e.heavy, left: !s.quick && this.swingLeft });
        audio.play(e.heavy ? 'swingHeavy' : 'swing', { vol: 0.7 });
        return;
      case 'meleeHit': if (this.meleeTouches(e.yaw, e.pitch, WEAPONS[e.w].range, e.heavy)) {
        vm.play({ k: 'meleeImpact' });
        audio.play('hitKeyboard');
        this.shakeK = Math.min(1, this.shakeK + (e.heavy ? 0.5 : 0.2));
      } return;
      case 'dry': vm.play({ k: 'dry' }); audio.play('dry'); return;
      // Лошадь заряжают лаской: железом не клацает, голос подаёт сама (horse.ts).
      case 'reload': if (e.w !== W.DARIOLET) audio.play('reloadStart', { vol: 0.7 }); return;
      case 'reloaded': if (e.w !== W.DARIOLET) audio.play('reloadEnd', { vol: 0.7 }); return;
      case 'draw': audio.play('draw', { vol: 0.5 }); input.slot = e.w; return;
      case 'throw':
        vm.play({ k: 'throw', what: e.what }); audio.play('throw');
        this.projectiles.throwOwn(e.what, this.session.id, s.x, s.y + eyeHeight(s), s.z, e.yaw, e.pitch, this.t);
        return;
      case 'jump': audio.play('jump', { vol: 0.35 }); return;
      case 'land': if (e.speed > 3) { this.dip.kick(-Math.min(3.2, e.speed * 0.28)); vm.play({ k: 'land', speed: e.speed }); audio.play('land', { vol: Math.min(1, e.speed / 12) }); } return;
      case 'taunt': this.orbit = input.yaw + Math.PI; return;
      default: this.story?.local(e);
    }
  }

  private meleeTouches(yaw: number, pitch: number, range: number, heavy: boolean): boolean {
    const s = this.session.sim, ey = s.y + eyeHeight(s), d = lookDir(yaw, pitch);
    if (this.parts.world.ray(s.x, ey, s.z, d.x, d.y, d.z, range) || this.story?.mobs.touches(s.x, ey, s.z, d, range, heavy)) return true;
    for (const a of this.avatars.values()) {
      if (!a.p.alive || a.p.team === this.session.self.team) continue;
      const dx = a.frame.x - s.x, dy = a.frame.y + 1.1 - ey, dz = a.frame.z - s.z, l = Math.hypot(dx, dy, dz);
      if (l < range + 0.45 && (l < 0.6 || (dx * d.x + dy * d.y + dz * d.z) / l > 0.62)) return true;
    }
    return false;
  }

  // ───────────── кадр ─────────────

  frame(now: number, dt: number) {
    this.t += dt;
    for (let i = this.later.length - 1; i >= 0; i--) if (this.t >= this.later[i].at) this.later.splice(i, 1)[0].run();
    const { input, fx, physics, worldView, screen, audio, renderer, voice } = this.parts;
    const st = this.session.state, self = this.session.self, { story } = this;

    // Сначала шлём ввод, потом читаем положения: таков порядок у предсказания Colyseus.
    for (let n = this.session.steps(now); n > 0; n--) {
      const c = this.cmd;
      const held = this.paused ? 0 : input.take();
      c.buttons = story?.locked ? 0 : held;
      c.yaw = input.yaw; c.pitch = input.pitch; c.slot = input.slot; c.taunt = this.tauntQueued;
      this.tauntQueued = 0;
      this.session.sendCmd(c);
    }

    const sim = this.session.sim, pr = this.session.predict;
    const x = pr.value(self, 'x'), y = pr.value(self, 'y'), z = pr.value(self, 'z');
    story?.begin();
    this.moveCamera(dt, x, y, z);
    const outside = this.third > 0.12 || !!story?.film.outside;

    for (const a of this.avatars.values()) {
      const p = a.p, own = p === self;
      const o = this.pose;
      if (own) { o.x = x; o.y = y; o.z = z; o.yaw = input.yaw; o.pitch = input.pitch; }
      else { o.x = pr.value(p, 'x'); o.y = pr.value(p, 'y'); o.z = pr.value(p, 'z'); o.yaw = pr.value(p, 'yaw'); o.pitch = pr.value(p, 'pitch'); story?.carry(a, o, dt); }
      if (!own) a.cull(this.t, renderer.camera.position, this.parts.world, worldView.sun);
      const src = own ? (sim as unknown as Player) : p;
      const said = own ? (voice.self.onAir ? voice.self.level : undefined) : voice.talkers.get(p.id);
      if (said !== undefined) a.speak(said);
      a.update(dt, this.t, o, !own || outside, src, fx, audio, physics, own);
      story?.gear.dress(a, src, own, dt);
      if (src.firing && p.alive) {
        if (src.weapon === W.COOLER) this.water(a, own, dt);
        else if (src.weapon === W.TOKEN) audio.loop('token', p.id, { at: own ? undefined : [o.x, o.y + 1.3, o.z], vol: 0.5 });
      }
      this.horse.follow(a, src, own);
      if (!own) this.nameplate(a);
    }
    story?.update(dt);
    this.projectiles.update(dt, this.t);
    this.viewModel(dt);
    st.pickups.forEach((p: Pickup, i: number) => worldView.setPickup(i, p.kind as PickupKind, p.x, p.y, p.z, p.active));

    physics.update(dt);
    worldView.update(dt, this.t, renderer.camera);
    fx.update(dt, this.t, renderer.camera);
    // Степень 1.5: под струёй заливает за полсекунды, а сходит сначала быстро.
    this.soak = self.alive ? damp(this.soak, (self.wet / 100) ** 1.5, 14, dt) : 0;
    renderer.glass.set(this.soak, this.t);
    screen.update(dt, {
      pee: self.alive ? self.pee / 100 : 0, soak: this.soak, glass: renderer.glass.off ? null : renderer.glass, hp: self.hp, tilt: self.alive && sim.tiltT > 0,
      boost: sim.boostT > 0, dead: !self.alive, zoom: sim.zoom ? 1 : 0,
    });
    audio.listener(this.eye, lookVec(input.yaw, input.pitch));
    // Фоны уровней прохождения записаны тише фонов арен.
    audio.loop(worldView.ambience, 'ambience', { vol: story ? 0.45 : 0.25 });
    audio.update(dt);
    voice.frame(dt);
    if (!story) this.phase();
    this.hud();
    this.parts.ui.story(story ? story.hud(dt) : null);
    this.parts.ui.voices(voice.hud);
    if (this.t - this.pingAt > 2) { this.pingAt = this.t; this.session.send('ping', this.session.ping); }
    input.endFrame();
  }

  private water(a: Avatar, own: boolean, dt: number) {
    const { fx, audio, vm, input } = this.parts;
    const f = a.frame;
    if (own && this.third < 0.12) vm.muzzle(v1); else a.view.muzzle(v1);
    const d = lookDir(own ? input.yaw : f.yaw, own ? input.pitch : f.pitch);
    // Урон идёт от глаз, а струя — от дула: сводим её в ту точку, куда смотрит стрелок.
    const ex = own ? this.eye.x : f.x, ey = own ? this.eye.y : f.y + eyeHeight(f), ez = own ? this.eye.z : f.z;
    const wall = this.parts.world.ray(ex, ey, ez, d.x, d.y, d.z, WEAPONS[W.COOLER].range);
    let end = wall ? wall.t : WEAPONS[W.COOLER].range;
    for (const o of this.avatars.values()) {
      if (o === a || !o.p.alive) continue;
      const h = rayPlayer(ex, ey, ez, d.x, d.y, d.z, end, o.frame.x, o.frame.y, o.frame.z, o.frame.crouch, 0.2);
      if (h) end = h.t;
    }
    end = Math.max(this.story?.mobs.ray(ex, ey, ez, d.x, d.y, d.z, end, 0.2)?.t ?? end, 1.2);
    v2.set(ex + d.x * end, ey + d.y * end, ez + d.z * end).sub(v1);
    const { speed, up, grav } = LIQUIDS.water, time = v2.length() / speed;
    v2.y += (0.5 * grav * time - up) * time;
    fx.stream('water', v1, v2.normalize(), dt);
    audio.loop('water', a.p.id, { at: own ? undefined : [f.x, f.y + 1, f.z], vol: own ? 0.6 : 0.8 });
  }

  private moveCamera(dt: number, x: number, y: number, z: number) {
    const { input, renderer, settings } = this.parts;
    const s = this.session.sim, cam = renderer.camera;
    // Ступеньки: тело поднимается рывком, глаза — плавно.
    const dy = y - this.feet.y;
    if (s.grounded && Math.abs(dy) > 0.06 && Math.abs(dy) < 0.6) this.stepOffset -= dy;
    if (s.ride !== this.rode) { this.rode = s.ride; this.grabFor = s.ride > 0 ? GRAB_SEC : 0; }
    // Рывок — всё, что сверх обычной скорости; положение между шагами сглажено, поэтому ловим его несколько кадров подряд.
    if ((this.grabFor -= dt) > -dt) this.grab.add(this.feet).sub(v1.set(x - s.vx * dt, y - s.vy * dt, z - s.vz * dt)).clampLength(0, 1.6);
    this.grab.multiplyScalar(Math.exp(-11 * dt));
    this.feet.set(x, y, z);
    this.stepOffset = damp(this.stepOffset, 0, 14, dt);
    this.eyeY = damp(this.eyeY, eyeHeight(s), 16, dt);
    const speed = Math.hypot(s.vx, s.vz), feel = this.story?.film.feel(dt, s, this.t);
    if (s.grounded) this.bob += (speed / MOVE.run) * dt * 9.6;
    const bobK = Math.min(1, speed / MOVE.run) * (s.grounded ? 1 : 0) * (s.zoom ? 0.2 : 1);
    this.dip.update(0, dt); this.kickView.update(0, dt);
    this.shakeK = damp(this.shakeK, 0, 5, dt);

    this.eye.set(x + this.grab.x, y + this.eyeY + this.stepOffset + this.grab.y - (feel?.drop ?? 0), z + this.grab.z);
    const strafe = (s.vx * Math.cos(input.yaw) - s.vz * Math.sin(input.yaw)) / 7;
    this.roll = damp(this.roll, -strafe * 0.018, 9, dt);
    const tilt = s.tiltT > 0 && s.alive ? 1 : 0;
    const sh = this.shakeK * 0.03 + tilt * 0.006;
    const t = this.t;
    cam.rotation.order = 'YXZ';
    const camY = this.eye.y + Math.abs(Math.sin(this.bob)) * 0.035 * bobK + this.dip.x * 0.09;

    const wantThird = !s.alive || s.taunt > 0 ? 1 : 0;
    if (wantThird && this.third === 0) this.orbitFresh = true;
    this.third = wantThird ? damp(this.third, 1, 7, dt) : this.third < 0.02 ? 0 : damp(this.third, 0, 12, dt);
    if (this.third > 0) {
      const focus = v1.set(x, y + 1.15, z);
      if (!s.alive) { this.avatars.get(this.session.id)?.view.rig.joints.hips.getWorldPosition(focus); focus.y += 0.35; }
      this.orbitAround(focus, s.alive, dt);
      const target = v3.copy(focus).addScaledVector(orbitDir(this.orbit, this.lift, v2), this.reach);
      cam.position.set(this.eye.x, camY, this.eye.z).lerp(target, this.third);
      if (this.third > 0.5) cam.lookAt(focus);
      else cam.rotation.set(input.pitch, input.yaw, 0);
    } else {
      cam.position.set(this.eye.x, camY, this.eye.z);
      cam.rotation.set(
        input.pitch + this.kickView.x * 0.09 + Math.sin(t * 47) * sh,
        input.yaw + Math.sin(t * 41 + 1.3) * sh,
        this.roll + (feel?.roll ?? 0) + Math.sin(this.bob * 0.5) * 0.004 * bobK + Math.sin(t * 37) * sh * 0.6,
      );
    }
    const w = WEAPONS[s.weapon];
    const base = settings.fov + (s.boostT > 0 ? 7 : 0) + (speed > SPRINTING && s.grounded ? 4 : 0) + (feel?.fov ?? 0);
    this.fov = damp(this.fov, s.zoom && this.third < 0.1 ? w.zoomFov : base, 14, dt);
    if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    input.zoomScale = Math.tan(this.fov / 2 / RAD) / Math.tan(settings.fov / 2 / RAD);
    this.story?.film.apply(dt, cam);
    cam.updateMatrixWorld();
  }

  /**
   * Камера со стороны. Перебираем углы вокруг желаемого и берём первый, где до стены достаточно места:
   * иначе у стены она утыкалась бы в спину герою.
   */
  private orbitAround(focus: THREE.Vector3, alive: boolean, dt: number) {
    const { world } = this.parts;
    const room = (o: number, l: number) => {
      const d = orbitDir(o, l, v2), hit = world.ray(focus.x, focus.y, focus.z, d.x, d.y, d.z, ORBIT_DIST + 0.25);
      return hit ? Math.max(0.2, hit.t - 0.25) : ORBIT_DIST;
    };
    this.cramped = room(this.orbitTo, this.liftTo) < 1.7 ? this.cramped + dt : 0;
    if (this.orbitFresh || this.cramped > 0.25) {
      const k = !alive && this.killer ? this.where(this.killer) : undefined;
      // Мёртвому показываем убийцу за телом, в насмешке — собственное лицо.
      const want = k ? Math.atan2(focus.x - k[0], focus.z - k[2]) : this.orbitFresh ? this.orbit : this.orbitTo;
      let best = -1;
      search: for (const l of [0.42, 1.1, 2.6]) for (const o of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, Math.PI]) {
        const free = room(want + o, l);
        if (free > best) { best = free; this.orbitTo = want + o; this.liftTo = l; }
        if (free >= 2.2) break search;
      }
      if (this.orbitFresh) { this.orbit = this.orbitTo; this.lift = this.liftTo; this.reach = Math.max(0.2, best); }
      this.orbitFresh = false; this.cramped = 0;
    }
    if (alive) this.orbitTo += dt * 0.3;
    this.orbit += Math.atan2(Math.sin(this.orbitTo - this.orbit), Math.cos(this.orbitTo - this.orbit)) * Math.min(1, dt * 5);
    this.lift = damp(this.lift, this.liftTo, 5, dt);
    const free = room(this.orbit, this.lift);
    this.reach = free < this.reach ? free : damp(this.reach, free, 4, dt);
  }

  private viewModel(dt: number) {
    const { vm, renderer, input } = this.parts;
    const s = this.session.sim, self = this.session.self, f = this.vmFrame;
    if (self.hero !== this.vmHero || self.team !== this.vmTeam) {
      this.vmHero = self.hero; this.vmTeam = self.team;
      vm.setHero(self.hero as HeroId, self.team as 0 | 1);
    }
    f.weapon = s.weapon; f.ammo = getAmmo(s, s.weapon); f.mag = WEAPONS[s.weapon].mag;
    f.speed = Math.hypot(s.vx, s.vz); f.grounded = s.grounded; f.crouch = s.crouch; f.sprint = f.speed > SPRINTING && s.grounded; f.zoom = s.zoom;
    f.firing = s.firing; f.peeing = s.peeing; f.reload = reloadProgress(s.weapon, s.reloadT); f.draw = drawProgress(s.weapon, s.drawT);
    f.turnX = dt > 0 ? input.turnX / dt : 0; f.turnY = dt > 0 ? input.turnY / dt : 0; f.vy = s.vy;
    f.wet = self.wet / 100; f.pee = self.pee / 100; f.tilt = s.tiltT > 0; f.boost = s.boostT > 0; f.taunt = s.taunt; f.frozen = s.frozen;
    const inHands = s.alive && this.third < 0.12 && !this.story?.handsHidden;
    // В прицеле рельсы видно только сам прицел: корпус винтовки закрывал бы цель.
    vm.group.visible = inHands && !(s.zoom && s.weapon === W.RAIL && this.fov < 34);
    // Камера рук повторяет основную: точка дула сразу получается в координатах мира.
    renderer.frontCamera.position.copy(renderer.camera.position);
    renderer.frontCamera.quaternion.copy(renderer.camera.quaternion);
    if (renderer.frontCamera.fov !== renderer.camera.fov) { renderer.frontCamera.fov = renderer.camera.fov; renderer.frontCamera.updateProjectionMatrix(); }
    renderer.frontCamera.updateMatrixWorld();
    if (inHands) vm.update(dt, this.t, f);
    this.horse.hold(inHands);
  }

  /** Ники: своих видно всегда, чужих — только в прямой видимости; кто говорит, того дальше: надо понять, кто орёт. */
  private nameplate(a: Avatar) {
    const { ui, renderer, world } = this.parts;
    const p = a.p, ally = p.team === this.session.self.team;
    const d = a.top.distanceTo(this.eye);
    if (this.t > a.seenAt) {
      a.seenAt = this.t + 0.12;
      a.seen = d < 60 && world.sees(this.eye.x, this.eye.y, this.eye.z, a.frame.x, a.frame.y + eyeHeight(a.frame), a.frame.z);
    }
    v1.copy(a.top); v1.y += 0.22;
    v1.project(renderer.camera);
    // Ники своих за стеной не должны толпиться на прицеле.
    const clear = a.seen || Math.hypot(v1.x * renderer.camera.aspect, v1.y) > 0.3;
    const voice = this.parts.voice.talkers.get(p.id);
    const show = p.alive && !this.story?.film.playing && (ally ? clear : a.seen && (d < PLATE_RANGE || voice !== undefined)) && v1.z < 1 && Math.abs(v1.x) < 1.1 && Math.abs(v1.y) < 1.2;
    if (!show && !this.plates.has(p.id)) return;
    if (show) this.plates.add(p.id); else this.plates.delete(p.id);
    ui.nameplate(p.id, (v1.x * 0.5 + 0.5) * innerWidth, (-v1.y * 0.5 + 0.5) * innerHeight, Math.min(1.1, Math.max(0.55, 9 / Math.max(4, d))), show,
      { name: p.name, team: p.team, hp: p.hp, ally, pee: p.pee, bot: p.bot, voice });
  }

  // ───────────── фаза и показатели ─────────────

  get secondsLeft(): number {
    const st = this.session.state;
    return st.phaseEndsAt > 0 ? Math.max(0, (st.phaseEndsAt - this.session.serverNow) / 1000) : 0;
  }

  private phase() {
    const { ui, audio } = this.parts;
    const st = this.session.state, self = this.session.self;
    const left = Math.ceil(this.secondsLeft);
    if (st.phase !== this.lastPhase) {
      const was = this.lastPhase;
      this.lastPhase = st.phase;
      if (st.phase === 'countdown') { ui.results(null); ui.announce('ПРИГОТОВИТЬСЯ', `Ты за «${TEAMS[self.team as 0 | 1].name}»`, 'info'); this.projectiles.clear(); audio.music('fight'); }
      else if (st.phase === 'playing') { ui.results(null); audio.play('go'); ui.announce('МОЧИ!', `До ${st.scoreLimit} убийств`, 'info'); }
      else if (st.phase === 'ended') {
        const draw = st.winner === 2, won = st.winner === self.team;
        audio.play(draw || won ? 'win' : 'lose'); audio.music('end');
        ui.announce(draw ? 'НИЧЬЯ' : won ? 'ПОБЕДА' : 'ВАС УВОЛИЛИ', draw ? 'Оба отдела сократят' : `Победили «${TEAMS[st.winner as 0 | 1].name}»`, draw ? 'info' : won ? 'win' : 'lose');
        if (won) for (let i = 0; i < 3; i++) this.parts.fx.burst('confetti', v1.copy(this.eye).add(v2.set(Math.sin(i * 2.1) * 2, 1, Math.cos(i * 2.1) * 2)));
      } else if (was) { ui.results(null); ui.announce('ЖДЁМ ЛЮДЕЙ', 'Нужен хотя бы один человек с каждой стороны', 'info'); }
    }
    if (left !== this.lastSecond) {
      this.lastSecond = left;
      if ((st.phase === 'countdown' && left <= 3 && left > 0) || (st.phase === 'playing' && left <= 10 && left > 0)) audio.play('countdown', { vol: 0.6 });
    }
  }

  playerRows(fresh = false): PlayerRow[] {
    // Таблица и лента не требуют точности кадра: четырёх раз в секунду хватает.
    if (!fresh && this.t - this.rowsAt < 0.25 && this.rowsAt >= 0) return this.rows;
    this.rowsAt = this.t;
    const st = this.session.state;
    this.rows = [...st.players.values()].map((p: Player) => ({
      id: p.id, name: p.name, hero: p.hero, team: p.team, bot: p.bot, alive: p.alive, self: p.id === this.session.id, host: p.id === st.hostId,
      kills: p.score.kills, deaths: p.score.deaths, assists: p.score.assists, peed: p.score.peed, mocked: p.score.mocked, damage: p.score.damage, revived: p.score.revived, ping: p.ping,
    }));
    return this.rows;
  }

  private hud() {
    const st = this.session.state, self = this.session.self, s = this.session.sim;
    let aimName = '', aimTeam = 2, aimFoe = false, tagged = false;
    const d = lookDir(this.parts.input.yaw, this.parts.input.pitch);
    let near = 60;
    for (const a of this.avatars.values()) {
      if (!a.p.alive || a.p === self || !a.seen) continue;
      const h = rayPlayer(this.eye.x, this.eye.y, this.eye.z, d.x, d.y, d.z, near, a.frame.x, a.frame.y, a.frame.z, a.frame.crouch, 0.1);
      if (h) { near = h.t; aimName = a.p.name; aimTeam = a.p.team; tagged = near < PLATE_RANGE || this.parts.voice.talkers.has(a.p.id); }
    }
    // Вблизи и у говорящего имя и так висит над головой; вторая плашка под прицелом закрывала бы цель.
    if (tagged && !s.zoom) aimName = '';
    // Кто враг, в прохождении говорит контур: прицел только краснеет. Сквозь стену не краснеет: он выдал бы того, кто за ней.
    if (this.story && self.alive) {
      const wall = this.parts.world.ray(this.eye.x, this.eye.y, this.eye.z, d.x, d.y, d.z, near, true);
      aimFoe = this.story.mobs.ray(this.eye.x, this.eye.y, this.eye.z, d.x, d.y, d.z, wall ? wall.t : near, 0.05) !== null;
      if (aimFoe) aimName = '';
    }
    const f: HudFrame = {
      phase: st.phase, secondsLeft: this.secondsLeft, scoreA: st.scoreA, scoreB: st.scoreB, scoreLimit: st.scoreLimit, myTeam: self.team,
      alive: self.alive, hp: self.hp, respawnIn: self.alive ? 0 : Math.max(0, (self.respawnAt - this.session.serverNow) / 1000),
      kit: this.parts.world.kit, weapon: s.weapon, ammo: getAmmo(s, s.weapon), mag: WEAPONS[s.weapon].mag, spare: getSpare(s, s.weapon), reload: reloadProgress(s.weapon, s.reloadT),
      bladder: s.bladder / 100, mugCd: s.mugT / MUG_CD, captchaCd: s.capT / CAPTCHA_CD,
      pee: self.pee / 100, wet: self.wet / 100, tilt: s.tiltT / TICK_RATE, blind: self.alive ? self.blindT / TICK_RATE : 0, boost: s.boostT / TICK_RATE, slow: s.slowT / TICK_RATE,
      streak: self.score.streak, zoom: s.zoom && this.third < 0.1, spread: currentSpread(s),
      fps: this.parts.renderer.pace.fps, sharp: this.parts.renderer.sharpness, ping: this.session.ping, players: this.playerRows(), roomTitle: st.title, map: this.parts.world.map.id,
      isHost: st.hostId === this.session.id, bots: st.bots, botLevel: st.botLevel, aimName, aimTeam, aimFoe,
    };
    this.parts.ui.hud(f);
  }

  dispose() {
    const { fx, physics, screen, ui, vm, world, worldView, renderer, input } = this.parts;
    this.parts.voice.leave();
    this.story?.dispose(); this.horse.dispose();
    for (const id of [...this.avatars.keys()]) this.removePlayer(id);
    this.projectiles.clear();
    fx.clear(); physics.clear(); screen.clear();
    ui.death(null); ui.results(null);
    vm.group.visible = false;
    world.restore(); worldView.resetGlass(world.broken);
    for (const i of this.props.keys()) this.setProp(i, 0);
    input.zoomScale = 1;
    renderer.glass.dry();
    renderer.camera.rotation.set(0, 0, 0);
  }
}

const look = new THREE.Vector3();
function lookVec(yaw: number, pitch: number) { const d = lookDir(yaw, pitch); return look.set(d.x, d.y, d.z); }
