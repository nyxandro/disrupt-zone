/** Прохождение поверх обычного боя: мобы, механизмы, камера, рассказчик и показания. Живёт одну комнату. */
import type { V3 } from '../../shared/protocol';
import { GEAR, type SimEvent } from '../../shared/sim/step';
import type { Arena } from '../game/arena';
import type { Avatar, Pose } from '../game/players';
import { StoryCamera, rush } from './camera';
import type { StoryHud } from './contracts';
import { Talk } from './dialog';
import { Gear } from './gear';
import { HudFeed } from './hud';
import { Hum } from './hum';
import type { StoryKit } from './kit';
import { Marks } from './marks';
import { actSound } from './mob-sounds';
import { MobsView } from './mobs-view';
import { Pals, lookThrough } from './outline';
import { Hands } from './use';

const A: V3 = [0, 0, 0], B: V3 = [0, 0, 0];
/** Ближе этого о выходе за краем экрана предупреждаем стрелкой, м. */
const HINT_FAR = 15;
const smooth = (k: number) => k * k * (3 - 2 * k);

export class StoryLayer {
  readonly kit: StoryKit;
  readonly mobs: MobsView;
  readonly film: StoryCamera;
  readonly talk: Talk;
  readonly gear: Gear;
  readonly hands: Hands;
  /** Тик, на который нарисованы площадки и ловушки. */
  clock = 0;
  private readonly hum: Hum;
  private readonly marks = new Marks();
  private readonly pals: Pals;
  private readonly feed = new HudFeed(this.marks.list);
  private readonly riders = new Map<string, { mover: number; k: number }>();
  /** Горящие лучи: откуда бьют и до какого мига; сервер шлёт их реже, чем рисуются кадры. */
  private readonly beams = new Map<string, { at: V3; till: number }>();
  private goal: string;
  private bob = 0;

  constructor(readonly a: Arena) {
    const { kit, world, ui, audio, fx } = a.parts, { story } = a.session.state;
    if (!kit || kit.scene.world !== world) throw new Error(`STORY_KIT_MISSING: уровень «${story.level}» не подготовлен к показу`);
    this.kit = kit; kit.used = true;
    kit.link.clock = () => this.clock;
    // Шаг великана чувствуют через весь зал: чем сильнее толчок, тем дальше он расходится.
    kit.link.shake = (p, k) => a.shake(p, k, 14 + 24 * k);
    this.mobs = new MobsView(a, kit, (l, act) => actSound(audio, l, act)); this.film = new StoryCamera(a); this.talk = new Talk(ui, audio); this.gear = new Gear(a, kit); this.hands = new Hands(kit.level, audio);
    this.pals = new Pals(a.parts.renderer.scene, world);
    this.hum = new Hum(world, audio, story);
    this.goal = story.goal;
    fx.clear();
    // Настроение приходит событием; вошедший посреди уровня узнаёт его по боссу.
    audio.music(story.boss ? 'boss' : 'explore');
  }

  // ───────────── кадр ─────────────

  /** Идёт пролёт камеры: нажатия серверу не шлём. */
  get locked(): boolean { return this.film.playing; }
  /** Руки с оружием не показываем: их не видно, они заняты грузом или игрок лежит. */
  get handsHidden(): boolean {
    const s = this.a.session.sim;
    return this.film.outside || this.film.playing || (s.gear & GEAR.CARRY) !== 0 || (s.downT > 0 && !s.peeing);
  }

  /**
   * После отправки нажатий: на какой миг рисуем этот кадр. Часы сглажены предсказанием вместе с положением игрока,
   * поэтому пол под ногами и глаза всегда из одного и того же мгновения.
   */
  begin(): void { this.clock = this.a.session.ownTick; }

  /**
   * Чужой игрок нарисован чуть в прошлом, а площадка под ним — в нашем настоящем. Сдвигаем его вместе с ней,
   * а когда он спрыгнул или только запрыгнул — плавно отпускаем.
   */
  carry(av: Avatar, o: Pose, dt: number): void {
    const { world } = this.a.parts;
    if (!world.movers.length) return;
    const then = this.a.session.predict.value(av.p, 'clock'), on = av.p.alive && av.p.grounded ? world.standingOn(o.x, o.y, o.z, then) : -1;
    let r = this.riders.get(av.p.id);
    if (!r) { if (on < 0) return; this.riders.set(av.p.id, r = { mover: on, k: 1 }); }
    if (on >= 0) { r.mover = on; r.k = Math.min(1, r.k + dt * 7); } else r.k = Math.max(0, r.k - dt * 5);
    if (r.k === 0) { this.riders.delete(av.p.id); return; }
    const m = world.movers[r.mover], k = smooth(r.k);
    m.pos(then, A); m.pos(this.clock, B);
    o.x += (B[0] - A[0]) * k; o.y += (B[1] - A[1]) * k; o.z += (B[2] - A[2]) * k;
  }

  /** После людей: всё, чего в дедматче нет. */
  update(dt: number): void {
    const { a, kit } = this, { t } = a, { state } = a.session, { story } = state, s = a.session.sim, { audio, renderer } = a.parts;
    lookThrough(renderer);
    this.pals.update(dt, t, renderer.camera, a.avatars.values(), a.session.id, !this.film.playing);
    this.mobs.update(dt, t, a.session.farTick);
    kit.machines.update(dt, t, this.clock, story);
    kit.entries.update(dt, t, a.eye, (id) => story.mobs.has(id));
    kit.life?.update(dt, t, renderer.camera);
    this.gear.update(dt); this.talk.update(dt);
    if (s.grounded) this.bob += Math.hypot(s.vx, s.vz) * dt * 2.2;
    this.gear.hands(dt, s.alive && (s.gear & GEAR.CARRY) !== 0, this.film.outside, this.bob);
    this.hum.update(a.eye, this.clock, story);
    const wind = s.alive ? rush(s) : 0;
    if (wind > 0.02) audio.loop('wind', 'self', { vol: 0.75 * wind, pitch: 0.85 + wind * 0.4 });
    for (const [id, b] of this.beams) if (t < b.till) audio.loop('machine', `beam${id}`, { at: b.at, vol: 0.45, pitch: 1.7 }); else this.beams.delete(id);
    if (story.goal !== this.goal) { this.goal = story.goal; if (this.goal) audio.play('goal', { vol: 0.5 }); }
  }

  /** Показания; камера к этому моменту уже стоит. */
  hud(dt: number): StoryHud {
    const { a, marks } = this, { state, self, sim, serverNow } = a.session, { story } = state, cam = a.parts.renderer.camera;
    marks.begin();
    if (!this.film.playing && state.phase === 'playing') {
      marks.goals(cam, story);
      // Раненого товарища видно отовсюду: без него дальше тяжело.
      for (const av of a.avatars.values()) if (av.p !== self && av.p.alive && av.p.downT > 0) marks.add(cam, `down:${av.p.id}`, av.frame.x, av.frame.y + 0.7, av.frame.z, 'down', av.p.name);
      // Лезут сзади или сбоку: выход слышно, а куда смотреть, покажет стрелка у края.
      let left = 2;
      for (const h of this.kit.entries.hints(a.eye, HINT_FAR)) if (left > 0 && marks.edge(cam, h.id, h.x, h.y, h.z, 'hire', 'НАЙМ')) left--;
    }
    const prompt = this.film.playing || a.paused ? null : this.hands.update(dt, sim, self, state.players.values(), story, (b) => a.parts.input.holds(b));
    const h = this.feed.read(story, state.players.values(), self, sim, serverNow, prompt);
    for (const m of h.squad) m.voice = a.parts.voice.talkers.get(m.id);
    return h;
  }

  /** Свои действия, которых в дедматче не бывает. */
  local(e: SimEvent): void {
    const { audio } = this.a.parts, s = this.a.session.sim;
    if (e.k === 'launch') { audio.play('launch', { vol: 0.8 }); this.film.launch(); this.gear.boost(s.x, s.y, s.z); this.kit.machines.launched(this.a.parts.world.pads[e.pad].def.id); }
  }

  /** Луч горит ещё столько секунд; 0 — только прицеливается. */
  beam(id: string, at: V3, seconds: number): void {
    if (seconds === 0) { this.beams.delete(id); return; }
    if (!this.beams.has(id)) this.a.parts.audio.play('laser', { at, vol: 0.8 });
    this.beams.set(id, { at, till: this.a.t + seconds + 0.1 });
  }

  removePlayer(id: string): void { this.riders.delete(id); this.pals.drop(id); }

  /** Отряд погиб, отрезок начинается заново. */
  retry(): void { this.talk.clear(); this.film.reset(); this.mobs.sweep(); this.kit.machines.clear(); this.kit.entries.clear(); this.beams.clear(); }

  dispose(): void {
    const { ui, audio } = this.a.parts;
    this.film.dispose(); this.pals.dispose(); this.mobs.dispose(); this.gear.dispose(); this.talk.clear();
    ui.story(null); ui.finish(null); audio.theme(null);
    this.kit.dispose();
  }
}
