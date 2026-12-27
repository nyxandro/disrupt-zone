/** Разовые события прохождения: попадания по мобам, гибель, раненые, механизмы, рассказчик и камера. */
import * as THREE from 'three';
import { TICK_MS, TICK_RATE } from '../../shared/config';
import type { StoryEvent, V3 } from '../../shared/protocol';
import { CAUSE, W } from '../../shared/weapons';
import type { SoundId } from '../contracts';
import type { StoryLayer } from './layer';
import { deedSound, giantPitch } from './mob-sounds';

const v = new THREE.Vector3();
/** Что эффекты умеют рисовать: удар самой корпорации выглядит как обычная оплеуха. */
export const fxCause = (w: number): number => (w === CAUSE.MOB ? CAUSE.SELF : w);
const isStream = (w: number) => w === CAUSE.PEE || w === W.COOLER;
/** Прочнее этого — уже событие: гибель такого моба попадает в ленту. */
const NOTABLE = 300;
/** Чем гремит удар; null — это только предупреждение: разгон коня, посылка дрона и крик звучат сами. */
const STRIKE_SOUND: Record<string, SoundId | null> = { stamp: 'slam', slam: 'slam', shock: 'shock', laser: 'laser', coins: 'coin', fire: 'explosion', charge: null, bomb: null, shout: null };

export function handleStory(s: StoryLayer, e: StoryEvent): void {
  const { a, kit, mobs } = s, { fx, audio, ui, screen, physics } = a.parts, me = a.session.id;
  switch (e.k) {
    case 'mobHurt': mobHurt(s, e); return;
    case 'mobDie': mobDie(s, e); return;
    case 'entry': kit.entries.open(e); return;
    case 'mobSpawn': kit.entries.release(e.id); mobs.spawned(e.id, e.how); return;
    case 'mobDo': {
      const l = mobs.act(e.id, e.what, e.p, e.line);
      if (!l) return;
      deedSound(audio, l, e.what);
      if (e.what === 'land') { fx.burst('land', v.set(l.f.x, l.f.y + 0.1, l.f.z)); a.shake([l.f.x, l.f.y, l.f.z], 0.25); }
      // Крышка люка подбросила того, кто на ней стоял.
      else if (e.what === 'toss' && e.p) { fx.burst('land', v.set(e.p[0], e.p[1] + 0.1, e.p[2])); a.shake(e.p, 0.5, 5); }
      else if (e.what === 'soaked') fx.burst('soaked', v.set(l.f.x, l.f.y + l.def.height * 0.6, l.f.z));
      return;
    }
    case 'strike': {
      // Своё место игрок видит раньше сервера ровно на задержку сети: удар рисуем с тем же упреждением, чтобы «успел отпрыгнуть» было честным.
      const delay = Math.max(0, Math.round(e.delay - a.session.ping / TICK_MS));
      kit.machines.strike({ ...e, delay });
      const sound = e.shape === 'ring' ? 'shock' : Object.hasOwn(STRIKE_SOUND, e.look) ? STRIKE_SOUND[e.look] : 'slam';
      if (sound) a.after(delay / TICK_RATE, () => {
        a.shake(e.p, Math.min(1, 0.25 + e.r * 0.07), 12 + e.r * 3);
        audio.play(sound, { at: e.p, vol: Math.min(1, 0.45 + e.r * 0.06) });
      }, `strike${e.id}`);
      return;
    }
    case 'strikeEnd': kit.machines.strikeEnd(e); a.forget(`strike${e.id}`); return;
    case 'beam': kit.machines.beam(e); s.beam(e.id, e.from, e.warn ? 0 : e.life / TICK_RATE); return;
    case 'down': {
      const p = a.session.state.players.get(e.id), at = a.where(e.id), by = a.name(e.by);
      if (!p) return;
      audio.play('down', { at: e.id === me ? undefined : at });
      if (at) { fx.burst('land', v.set(at[0], at[1] + 0.1, at[2]), '#ff3b47'); physics.debris('paper', [at[0], at[1] + 1, at[2]], [0, 2.5, 0], 4); }
      ui.kill({ killer: e.by ? by : '', killerTeam: 1, victim: p.name, victimTeam: p.team, weapon: CAUSE.MOB, head: false, mine: e.id === me, note: e.id === me ? e.line : undefined });
      if (e.id === me) { a.punch(1); ui.announce('ТЕБЯ УЛОЖИЛИ', 'Ползи к своим и терпи: поднимут', 'warn'); }
      else ui.announce(`${p.name} на полу`, 'Подойди и держи E', 'warn');
      return;
    }
    case 'revived': {
      const at = a.where(e.id), who = a.name(e.id);
      audio.play('revive', { at: e.id === me ? undefined : at });
      if (at) fx.burst('spawn', v.set(at[0], at[1] + 0.9, at[2]), '#7cff5b');
      if (e.id === me) ui.announce('СНОВА В СТРОЮ', e.by ? `${a.name(e.by)} поднял тебя. Теперь ты ему должен` : 'Сам встал. Никто не помог', 'info');
      else if (e.by === me) ui.announce(`${who} снова на ногах`, 'Плюс к карме, премии не будет', 'info');
      return;
    }
    case 'use': {
      const spot = s.hands.spot(e.id), at: V3 | undefined = spot && [spot.x, spot.y + 1, spot.z];
      if (!spot) return; // руки помощи раненому озвучивает удержание
      if (e.what === 'done') audio.play(spot.kind === 'item' ? 'pickup' : 'useDone', { at, vol: 0.9 });
      else if (e.what === 'press') audio.play(spot.kind === 'item' ? 'throw' : 'lever', { at, vol: 0.6 });
      else audio.play('dry', { at, vol: 0.5, pitch: 0.8 });
      return;
    }
    case 'switch': {
      kit.machines.switched(e.id, e.on); kit.life?.switched?.(e.id, e.on);
      const gate = kit.level.map.gates?.find((g) => g.id === e.id)?.boxes[0];
      if (gate) audio.play('gate', { at: [(gate.min[0] + gate.max[0]) / 2, (gate.min[1] + gate.max[1]) / 2, (gate.min[2] + gate.max[2]) / 2] });
      return;
    }
    case 'say': s.talk.say(e.who, e.text, e.seconds); return;
    case 'cinema': s.film.play(e); return;
    // Счётчик провалов придёт следом, с состоянием комнаты: пока он на единицу меньше.
    case 'retry': s.retry(); screen.clear(); ui.announce('ЕЩЁ РАЗОК', `Попытка №${a.session.state.story.wipes + 2}. Теперь-то точно`, 'info'); return;
    case 'checkpoint':
      audio.play('checkpoint'); ui.announce(e.title, 'Контрольная точка', 'info');
      fx.burst('confetti', v.copy(a.eye).add({ x: -Math.sin(a.parts.input.yaw) * 2.5, y: 0.3, z: -Math.cos(a.parts.input.yaw) * 2.5 }));
      return;
    case 'level': kit.life?.cue?.(e.what, { p: e.p, n: e.n, s: e.s }); return;
    case 'mood': audio.music(e.mood === 'win' ? 'won' : e.mood); return;
  }
}

function mobHurt(s: StoryLayer, e: Extract<StoryEvent, { k: 'mobHurt' }>): void {
  const { a, mobs } = s, { fx, audio, screen } = a.parts, stream = isStream(e.w), mine = e.by === a.session.id, shield = !!e.shield;
  const l = mobs.hurt(e.id, e.crit, shield, e.p);
  // Пули и клавиатура присылают ещё и сам выстрел, там и искры. Остальное рисуем по урону.
  if (stream || e.w === CAUSE.MUG || e.w === CAUSE.CAPTCHA || e.w === CAUSE.MOB) fx.hit(fxCause(e.w), e.p, [0, 1, 0], false, false);
  if (mine && e.dmg > 0) fx.damageNumber(e.p, e.dmg, e.crit);
  if (stream) return;
  if (mine) screen.hitmarker(e.crit && !shield, false);
  const at = mine ? undefined : e.p, vol = mine ? 0.6 : 0.35;
  if (shield) audio.play('shieldHit', { at: e.p, vol: mine ? 0.8 : 0.45 });
  else if (l?.def.boss) audio.play('bossHit', { at: e.p, vol: e.crit ? 0.9 : 0.5, pitch: giantPitch(l) * (e.crit ? 1.15 : 1) });
  else audio.play(e.crit ? 'mobCrit' : 'mobHit', { at, vol });
}

function mobDie(s: StoryLayer, e: Extract<StoryEvent, { k: 'mobDie' }>): void {
  const { a, mobs } = s, { fx, audio, screen, physics, ui } = a.parts, mine = e.by === a.session.id;
  const l = mobs.die(e);
  if (!l) return;
  const { f, def } = l, at: V3 = [f.x, f.y + def.height * (def.boss ? 0.85 : 0.6), f.z], drift: V3 = [e.impulse[0] * 0.25, 3, e.impulse[2] * 0.25];
  if (def.boss) { audio.play('bossDie', { at, pitch: giantPitch(l) }); a.shake(at, 1, 60); }
  else {
    audio.play('mobDie', { at, vol: 0.8, pitch: Math.min(1.5, Math.max(0.75, 1.75 / Math.max(0.5, def.height))) });
    fx.hit(fxCause(e.w), at, [0, 1, 0], false, true);
    if (def.traits?.includes('electric')) { physics.debris('bolt', at, drift, 5); physics.debris('key', at, drift, 4); } else physics.debris('paper', at, drift, 5);
    if (def.height > 2.3) a.shake(at, 0.7);
  }
  if (mine) { screen.hitmarker(false, true); audio.play('killConfirm', { vol: 0.6 }); }
  if (def.boss || def.hp >= NOTABLE) ui.kill({ killer: e.by ? a.name(e.by) : '', killerTeam: 0, victim: def.name, victimTeam: 1, weapon: e.w, head: false, mine });
}
