/** Мобы в кадре: модели, полоски жизни, попадания и гибель. Рисуются по сглаженным положениям, по ним же летят свои пули. */
import * as THREE from 'three';
import { TICK_RATE } from '../../shared/config';
import type { StoryEvent, V3 } from '../../shared/protocol';
import type { Mob } from '../../shared/schema';
import { MOB, mobDef, nearMob, rayMob, type MobDef, type MobPose } from '../../shared/story/mobs';
import { bossVoice } from '../../shared/story/speakers';
import { damp } from '../gfx/kit';
import type { Arena } from '../game/arena';
import { underSun } from '../game/players';
import type { MobFrame } from './contracts';
import { Gibs } from './gibs';
import type { Made, StoryKit } from './kit';

const PARTS = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'] as const;
/** Полоска жизни есть только у тех, кому попало за последние столько секунд, и не дальше стольких метров. Мелькнувший столб её не гасит. */
const PLATE_HURT = 4, PLATE_FAR = 45, PLATE_HOLD = 0.4;
/** Реплика босса видна отсюда. */
const TALK_FAR = 60;
/** Контур появляется, когда модель собралась из пикселей и перестала просвечивать: сквозь дырявую он был бы виден целиком. Секунд после выхода и после неуязвимости. */
const FORMED = 0.8, SOLID = 0.5;
/** Выше этого моб — громадина: за стенами не прячем, из-за угла торчит всегда. */
const HUGE = 3.2;
/** Сколько новых моделей лепить за кадр: волна из десяти не должна его ронять. */
const PER_FRAME = 2;

export interface Live {
  id: string; m: Mob; def: MobDef; made: Made; f: MobFrame & { p: number[] }; pose: MobPose;
  flash: number; hurtAt: number; talkTill: number;
  /** С какой секунды его можно обводить. */
  whole: number;
  seen: boolean; /** Когда был виден последний раз: для полоски жизни. */ seenAt: number; peekAt: number; lastPeek: number; hidden: boolean; shaded: boolean; plate: boolean;
}
interface Dying { l: Live; left: number }
/** Что моб начал делать: по смене действия играют звуки. */
export type OnAct = (l: Live, act: number) => void;
export interface MobAim { l: Live; t: number; crit: boolean }

const v = new THREE.Vector3(), top = new THREE.Vector3();

export class MobsView {
  readonly live = new Map<string, Live>();
  /** Погибшие, чью запись сервер ещё не убрал: заново не создаём. */
  private readonly gone = new Set<string>();
  private readonly dying: Dying[] = [];
  /** Как появился тот, чья запись вот-вот придёт. */
  private readonly entrance = new Map<string, Extract<StoryEvent, { k: 'mobSpawn' }>['how']>();
  /** Имена живых и мёртвых: на экране смерти убийца мог уже и сам погибнуть. */
  private readonly names = new Map<string, string>();
  private readonly broken = new Set<string>();
  private readonly gibs: Gibs;

  constructor(private readonly a: Arena, private readonly kit: StoryKit, private readonly onAct: OnAct) {
    this.gibs = new Gibs(a.parts.renderer.scene, a.parts.world);
  }

  // ───────────── кадр ─────────────

  /** tick — тик (дробный), в котором они нарисованы; talking — идёт реплика рассказчика, мобам лучше помолчать. */
  update(dt: number, t: number, tick: number): void {
    const { mobs } = this.a.session.state.story;
    let room = PER_FRAME;
    for (const [id, m] of mobs) {
      if (this.live.has(id) || this.gone.has(id) || this.broken.has(m.kind)) continue;
      if (room-- <= 0) break;
      this.add(id, m, t);
    }
    for (const id of this.gone) if (!mobs.has(id)) this.gone.delete(id);
    for (const l of this.live.values()) {
      // Сцену очистили без боя: моб просто исчезает.
      if (mobs.get(l.id) !== l.m) { this.vanish(l); continue; }
      this.step(l, dt, t, tick);
    }
    for (let i = this.dying.length - 1; i >= 0; i--) {
      const d = this.dying[i];
      d.left -= dt; d.l.f.actTime += dt;
      d.l.made.view.update(dt, t, d.l.f);
      if (d.l.def.boss) this.speech(d.l, t); else this.plate(d.l, t);
      if (d.left <= 0) { this.dying.splice(i, 1); this.free(d.l); this.kit.drop(d.l.made); }
    }
    this.gibs.update(dt);
  }

  private add(id: string, m: Mob, t: number): void {
    let made: Made;
    try { made = this.kit.take(m.kind); } catch (e) {
      this.broken.add(m.kind);
      console.error(`MOB_VIEW_FAILED: моба «${m.kind}» не видно`, e);
      return;
    }
    const def = mobDef(m.kind), p = PARTS.map((k) => m[k]);
    const l: Live = {
      id, m, def, made, flash: 0, hurtAt: -99, talkTill: 0, whole: 0, seen: false, seenAt: -99, peekAt: 0, lastPeek: t, hidden: false, shaded: false, plate: false,
      f: { x: m.x, y: m.y, z: m.z, yaw: m.yaw, pitch: m.pitch, speed: 0, hp: 1, act: m.act, actTime: 0, flags: m.flags, p: p as Live['f']['p'], eye: this.a.eye } as Live['f'],
      pose: { x: m.x, y: m.y, z: m.z, yaw: m.yaw, pitch: m.pitch, flags: m.flags, act: m.act, actAt: m.actAt, p0: 0, p1: 0, p2: 0, p3: 0, p4: 0, p5: 0, p6: 0, p7: 0 },
    };
    this.live.set(id, l); this.names.set(id, def.name);
    const how = this.entrance.get(id);
    if (how) { this.entrance.delete(id); this.enter(l, how); }
  }

  private step(l: Live, dt: number, t: number, tick: number): void {
    const { m, f, pose, made: { view } } = l, pr = this.a.session.predict;
    const x = pr.value(m, 'x'), y = pr.value(m, 'y'), z = pr.value(m, 'z'), way = Math.hypot(x - f.x, z - f.z, l.def.move === 'walk' ? 0 : y - f.y);
    // Прыжок через полкарты — перенос, а не бег.
    f.speed = damp(f.speed, way > 2.5 ? 0 : way / dt, 12, dt);
    f.x = pose.x = x; f.y = pose.y = y; f.z = pose.z = z;
    f.yaw = pose.yaw = pr.value(m, 'yaw'); f.pitch = pose.pitch = pr.value(m, 'pitch');
    for (let i = 0; i < PARTS.length; i++) f.p[i] = pose[PARTS[i]] = pr.value(m, PARTS[i]);
    f.hp = m.maxHp > 0 ? m.hp / m.maxHp : 0;
    if (f.act !== m.act) this.onAct(l, m.act);
    f.act = pose.act = m.act; pose.actAt = m.actAt; f.flags = pose.flags = m.flags;
    f.actTime = Math.max(0, (tick - m.actAt) / TICK_RATE);

    if (m.flags & MOB.INSIDE) { this.hide(l, t); return; }
    this.cull(l, t);
    view.root.position.set(x, y, z); view.root.rotation.y = f.yaw;
    view.root.visible = !l.hidden;
    if (!l.hidden) {
      view.update(dt, t, f);
      if (l.flash > 0) { l.flash = Math.max(0, l.flash - dt * 7); view.flash(l.flash); }
      if (m.flags & (MOB.WET | MOB.SOAKED) && l.def.height < HUGE) {
        top.set(x, y + l.def.height, z);
        if (m.flags & MOB.WET) this.a.parts.fx.aura('wet', top, dt);
        if (m.flags & MOB.SOAKED) this.a.parts.fx.aura('pee', top, dt);
      }
    }
    if (m.flags & MOB.SAFE) l.whole = Math.max(l.whole, t + SOLID);
    l.made.outline?.update(dt, !l.hidden && t > l.whole && !this.a.story?.film.playing, (m.flags & MOB.RAGE) !== 0, (m.flags & MOB.ALLY) !== 0);
    if (l.def.boss) this.speech(l, t); else this.plate(l, t);
  }

  /** Ещё сидит в люке: модель готова, но на сцене его нет. Выйдет — покажем в тот же кадр. */
  private hide(l: Live, t: number): void {
    l.seen = false; l.seenAt = -99; l.hidden = true; l.lastPeek = t; l.peekAt = 0; l.whole = t + FORMED; l.made.view.root.visible = false; l.made.outline?.off();
    if (l.plate) this.plate(l, t);
  }

  /** Кого не видно из-за стен, того не рисуем; в тени здания собственная тень не нужна. */
  private cull(l: Live, t: number): void {
    if (l.def.boss || l.def.height > HUGE) { l.seen = true; return; }
    if (t < l.peekAt) return;
    l.peekAt = t + 0.055 + Math.random() * 0.02;
    const { world, worldView, renderer } = this.a.parts, eye = renderer.camera.position, f = l.f, h = l.def.height;
    const dx = f.x - eye.x, dz = f.z - eye.z, d = Math.hypot(dx, dz) || 1, w = l.def.half + 0.4, sx = (-dz / d) * w, sz = (dx / d) * w;
    const see = (k: number, y: number) => world.sees(eye.x, eye.y, eye.z, f.x + sx * k, f.y + y, f.z + sz * k);
    l.seen = see(0, h * 0.85);
    if (d < 3 || l.seen || see(0, h * 0.4) || see(1, h * 0.7) || see(-1, h * 0.7) || see(0, h + 0.3)) l.lastPeek = t;
    l.hidden = t - l.lastPeek > 0.5;
    if (l.hidden) return;
    const shaded = !underSun(world, f.x, f.y + h * 0.9, f.z, worldView.sun) && !underSun(world, f.x, f.y + 0.3, f.z, worldView.sun);
    if (shaded === l.shaded) return;
    l.shaded = shaded;
    l.made.view.root.traverse((o) => { if (shaded ? o.castShadow : o.userData.casts) { o.userData.casts = true; o.castShadow = !shaded; } });
  }

  /** Тонкая полоска жизни недавно раненного, без имени: кто свой, а кто враг, говорит контур. */
  private plate(l: Live, t: number): void {
    if (l.seen) l.seenAt = t;
    const d = v.set(l.f.x, l.f.y + l.def.top, l.f.z).distanceTo(this.a.parts.renderer.camera.position);
    this.place(l, d, l.f.hp > 0 && t - l.hurtAt < PLATE_HURT && t - l.seenAt < PLATE_HOLD && d < PLATE_FAR && !this.a.story?.film.playing, true);
  }
  /** У босса своя полоса во весь экран, над головой у него только реплики. Говорящего за стеной слышно, но не видно: плашка без тела выглядела бы невидимкой. */
  private speech(l: Live, t: number): void {
    const d = v.set(l.f.x, l.f.y + l.def.top, l.f.z).distanceTo(this.a.parts.renderer.camera.position);
    this.place(l, d, l.seen && t < l.talkTill && d < TALK_FAR, false);
  }
  /** Поставить плашку в точку v; bar — только полоска. */
  private place(l: Live, d: number, show: boolean, bar: boolean): void {
    if (show) { v.project(this.a.parts.renderer.camera); show = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.2; }
    if (!show && !l.plate) return;
    l.plate = show;
    const ally = (l.m.flags & MOB.ALLY) !== 0;
    this.a.parts.ui.nameplate(l.id, (v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight, Math.min(1, Math.max(0.5, 8 / Math.max(4, d))), show,
      { name: l.def.name, team: ally ? 0 : 1, hp: l.f.hp * 100, ally, pee: l.m.flags & MOB.SOAKED ? 1 : 0, bot: false, bar });
  }

  // ───────────── свои пули и удары ─────────────

  /** Кого луч заденет первым. Направление единичное. */
  ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, fat = 0): MobAim | null {
    let best: MobAim | null = null, end = max;
    for (const l of this.live.values()) {
      if (l.m.flags & (MOB.ALLY | MOB.INSIDE)) continue;
      const h = l.def.move === 'script' || l.def.boss || nearRay(l, ox, oy, oz, dx, dy, dz, end + 2) ? rayMob(l.def, l.pose, ox, oy, oz, dx, dy, dz, end, fat) : null;
      if (h) { end = h.t; best = { l, t: h.t, crit: h.crit }; }
    }
    return best;
  }
  /** Дотянется ли удар вблизи: прямо по взгляду или рядом с кулаком, как считает сервер. */
  touches(ox: number, oy: number, oz: number, d: { x: number; y: number; z: number }, range: number, heavy: boolean): boolean {
    if (this.ray(ox, oy, oz, d.x, d.y, d.z, range + 0.5, 0.25)) return true;
    const x = ox + d.x * 0.9, y = oy + d.y * 0.9, z = oz + d.z * 0.9;
    for (const l of this.live.values()) if (!(l.m.flags & (MOB.ALLY | MOB.INSIDE)) && nearMob(l.def, l.pose, x, y, z).dist < (heavy ? 1.7 : 1.1)) return true;
    return false;
  }

  // ───────────── события ─────────────

  name(id: string): string | undefined { return this.names.get(id); }
  where(id: string): V3 | undefined { const f = this.live.get(id)?.f; return f && [f.x, f.y, f.z]; }

  spawned(id: string, how: Extract<StoryEvent, { k: 'mobSpawn' }>['how']): void {
    const l = this.live.get(id);
    if (l) this.enter(l, how); else this.entrance.set(id, how);
  }
  private enter(l: Live, how: string): void {
    const { audio } = this.a.parts, { f, def } = l;
    if (how === 'none') return;
    // Из двери выходят ногами, а не выскакивают из-под пола.
    if (how !== 'door') { l.made.view.play('spawn'); l.whole = Math.max(l.whole, this.a.t + FORMED); }
    if (!def.boss) audio.play('mobSpawn', { at: [f.x, f.y, f.z], vol: 0.55 });
  }

  hurt(id: string, crit: boolean, shield: boolean, p: V3): Live | undefined {
    const l = this.live.get(id);
    if (!l) return undefined;
    l.hurtAt = this.a.t; l.flash = shield ? 0.35 : crit ? 1 : 0.7;
    l.made.view.play(shield ? 'shield' : crit ? 'crit' : 'hurt', p);
    return l;
  }

  act(id: string, what: string, p?: V3, line?: string): Live | undefined {
    const l = this.live.get(id);
    if (!l) return undefined;
    l.made.view.play(what, p);
    if (line) this.say(l, line);
    return l;
  }

  /** Вылетел снаряд: модель дёргается от отдачи. */
  shot(id: string, p: V3): Live | undefined { return this.act(id, 'shot', p); }

  /** Реплика босса: пузырь и голос, если рассказчик молчит; слышно его отовсюду, как и видно. Рядовые молчат: их реплик сервер не шлёт. */
  private say(l: Live, line: string): void {
    const { a } = this, { ui, audio } = a.parts, s = Math.max(1.8, line.length / 13);
    if (!a.story?.talk.busy) audio.shout(bossVoice(l.def.key), line);
    ui.bubble(l.id, line, 1, s); l.talkTill = a.t + s;
  }

  /** Гибель. Возвращает мобу последнее слово и отдаёт модель либо её собственной анимации, либо разлёту на куски. */
  die(e: Extract<StoryEvent, { k: 'mobDie' }>): Live | undefined {
    const l = this.live.get(e.id);
    this.entrance.delete(e.id); this.gone.add(e.id);
    if (!l) return undefined;
    this.live.delete(l.id);
    l.f.hp = 0;
    if (e.line) this.say(l, e.line);
    l.made.view.flash(0); l.made.outline?.off();
    const hold = l.made.view.die(e.impulse);
    if (hold > 0) { l.made.view.root.visible = true; this.dying.push({ l, left: hold }); return l; }
    this.free(l);
    // Куски отцеплены от модели, но материалы у них её: освобождаем, когда исчезнет последний.
    if (l.hidden) this.kit.drop(l.made); else this.gibs.burst(l.made.view.root, e.impulse, () => this.kit.drop(l.made));
    return l;
  }

  private vanish(l: Live): void {
    this.live.delete(l.id);
    if (!l.hidden && !l.def.boss) this.a.parts.fx.burst('land', v.set(l.f.x, l.f.y + 0.2, l.f.z), '#ff4fa3');
    this.free(l); this.kit.drop(l.made);
  }
  private free(l: Live): void { this.a.parts.ui.removeNameplate(l.id); }

  /** Отрезок начинается заново: убираем останки. Живых уберёт сервер, вместе с их записями. */
  sweep(): void {
    for (const d of this.dying.splice(0)) { this.free(d.l); this.kit.drop(d.l.made); }
    this.entrance.clear(); this.gibs.clear();
  }
  dispose(): void {
    for (const l of this.live.values()) { this.free(l); this.kit.drop(l.made); }
    this.live.clear(); this.sweep(); this.gibs.dispose();
  }
}

/** Проходит ли луч мимо тела с запасом: дешёвая проверка до точных зон. */
function nearRay(l: Live, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): boolean {
  const x = l.pose.x - ox, y = l.pose.y + l.def.height / 2 - oy, z = l.pose.z - oz, r = l.def.height / 2 + l.def.half + 1.2, k = x * dx + y * dy + z * dz;
  return k > -r && k < max + r && x * x + y * y + z * z - k * k < r * r;
}
