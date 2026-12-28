import * as THREE from 'three';
import { TEAMS } from '../../shared/config';
import type { HeroId } from '../../shared/heroes';
import type { FxEvent, V3 } from '../../shared/protocol';
import { deathTip, streakText } from '../../shared/phrases';
import { eyeHeight } from '../../shared/sim/step';
import { CAUSE, W, weaponName } from '../../shared/weapons';
import type { SoundId, UI } from '../contracts';
import { fxCause, handleStory } from '../story/events';
import { isMobShot, landSound, launchSound } from '../story/mob-sounds';
import type { WreckView } from '../world';
import { shatterProp } from '../world/shatter';
import { voicePitch, type Arena } from './arena';

const from = new THREE.Vector3(), dir = new THREE.Vector3(), to = new THREE.Vector3();
const shotSound = (w: number) => `shot${w}` as SoundId;
/** С какой серии о чужих убийствах пишут в чат. */
const NEWS_STREAK = 7;

/** Разбор серверных событий: звук, эффект, надпись. Свои действия уже сыграны на месте, их пропускаем. */
export function handleFx(a: Arena, e: FxEvent): void {
  const { fx, audio, physics, ui, screen, worldView } = a.parts;
  const me = a.session.id;
  switch (e.k) {
    case 'shot': {
      if (e.id === me) {
        for (const h of e.hits) if ((h.what === 'player' || h.what === 'mob') && h.id) fx.hit(e.w, h.p, h.n, !!h.head, false);
        return;
      }
      const av = a.avatars.get(e.id);
      if (!av?.ready) return;
      av.view.play({ k: 'shot' });
      av.view.muzzle(from);
      audio.play(shotSound(e.w), { at: [from.x, from.y, from.z] });
      const f = av.frame;
      dir.set(-Math.sin(f.yaw) * Math.cos(f.pitch), Math.sin(f.pitch), -Math.cos(f.yaw) * Math.cos(f.pitch));
      fx.muzzle(e.w, from, dir, false);
      for (const h of e.hits) {
        fx.tracer(e.w, from, to.set(h.p[0], h.p[1], h.p[2]));
        if (h.what === 'player' || h.what === 'mob') fx.hit(e.w, h.p, h.n, !!h.head, false);
        else if (h.what === 'world') { fx.impact(e.w, h.p, h.n); }
      }
      const last = e.hits.at(-1);
      if (last?.what === 'world') a.knock(e.w, from, last.p, 0.4);
      return;
    }
    case 'swing':
      if (e.id === me) return;
      a.avatars.get(e.id)?.view.play({ k: 'swing', heavy: e.heavy });
      audio.play(e.heavy ? 'swingHeavy' : 'swing', { at: a.where(e.id) });
      return;
    case 'melee': {
      const body = e.hit.what === 'player' || e.hit.what === 'mob';
      if (body) fx.hit(e.w, e.hit.p, e.hit.n, !!e.hit.head, false); else fx.impact(e.w, e.hit.p, e.hit.n);
      physics.debris('key', e.hit.p, [e.hit.n[0] * 2, 3, e.hit.n[2] * 2], e.heavy ? 14 : 6);
      if (e.id !== me) audio.play('hitKeyboard', { at: e.hit.p });
      return;
    }
    case 'throw':
      if (e.id === me) return;
      a.avatars.get(e.id)?.view.play({ k: 'throw' });
      audio.play('throw', { at: a.where(e.id) });
      return;
    case 'proj': {
      a.projectiles.onSpawn(e, e.owner === me, a.t);
      // Самонаводящийся снаряд доворачивает отрезками: новый начинается в тот же миг, когда погас прежний, и это не выстрел.
      if (isMobShot(e.kind) && a.projectiles.hushedAt !== a.t) launchSound(audio, e.kind, a.story?.mobs.shot(e.owner, e.p), e.p);
      return;
    }
    case 'projEnd': {
      a.projectiles.onEnd(e.id);
      // Нулевая нормаль — сервер убрал снаряд тихо.
      if (!e.n[0] && !e.n[1] && !e.n[2]) { a.projectiles.hushedAt = a.t; return; }
      fx.explosion(e.kind, e.p, e.n);
      if (isMobShot(e.kind)) {
        landSound(audio, e.kind, e.p);
        if (e.kind === 'bomb' || e.kind === 'chunk') { physics.blast(e.p, 4, 6); a.shake(e.p, 0.6); }
        return;
      }
      if (e.kind === 'rocket') { audio.play('explosion', { at: e.p }); physics.blast(e.p, 6, 9); a.shake(e.p, 1); }
      else if (e.kind === 'mug') {
        audio.play('mugBreak', { at: e.p });
        physics.debris('mugShard', e.p, [e.n[0] * 2, 2.5, e.n[2] * 2], 7);
        if (e.target === me) screen.splash('coffee', 1);
      } else audio.play('captcha', { at: e.p });
      return;
    }
    case 'glass': {
      worldView.breakGlass(e.i);
      const o = a.parts.world.glassBoxes[e.i] * 6, b = a.parts.world.b;
      const size: [number, number, number] = [b[o + 3] - b[o], b[o + 4] - b[o + 1], b[o + 5] - b[o + 2]];
      const c: V3 = [(b[o] + b[o + 3]) / 2, (b[o + 1] + b[o + 4]) / 2, (b[o + 2] + b[o + 5]) / 2];
      fx.glass(c, e.d, size);
      const l = Math.hypot(...e.d) || 1;
      physics.debris('glass', c, [(e.d[0] / l) * 3, 1, (e.d[2] / l) * 3], 12);
      audio.play('glass', { at: e.p });
      return;
    }
    case 'prop':
      // Стадию в мире меняет сам разлёт; следом она придёт и из состояния комнаты, уже без эффектов (Arena.setProp).
      shatterProp({ worldView, fx, physics, audio, world: a.parts.world }, e);
      (worldView as WreckView).quirks.on({ fx, audio, world: a.parts.world }, e.i, e.stage, e.d);
      return;
    case 'glassReset': a.parts.world.broken.clear(); worldView.resetGlass(a.parts.world.broken); fx.mend(); return;
    case 'hurt': {
      const at = a.where(e.id);
      const pitch = voicePitch(a.session.state.players.get(e.id)?.hero);
      const stream = e.w === CAUSE.PEE || e.w === W.COOLER;
      // Струи не шлют отдельных выстрелов: брызги на теле рисуются по урону.
      if (stream && e.id !== me) fx.hit(e.w, e.p, [0, 1, 0], false, false);
      if (e.by === me && e.id !== me) {
        fx.damageNumber(e.p, e.dmg, e.head);
        // Струи тикают часто: крестик от них превратился бы в стробоскоп.
        if (!stream) { screen.hitmarker(e.head, false); audio.play(e.head ? 'headshot' : 'hitmarker', { vol: 0.6 }); }
      }
      if (e.id === me) {
        const src = a.where(e.by);
        const angle = src && e.by !== me ? Math.atan2(src[0] - a.eye.x, -(src[2] - a.eye.z)) + a.parts.input.yaw : 0;
        if (e.w === W.COOLER) screen.douse(angle);
        else if (e.w !== CAUSE.PEE) { screen.hurt(angle, e.dmg); a.parts.vm.play({ k: 'hurt' }); }
        // Крик и толчок камеры от каждой капли слились бы в вой и тряску.
        if (!stream && e.dmg > 4) { audio.play('hurt', { vol: 0.7, pitch }); a.punch(Math.min(1, e.dmg / 50)); }
        return;
      }
      const av = a.avatars.get(e.id), src = a.where(e.by);
      if (av && at && e.dmg > 2) {
        const d: V3 = src ? [at[0] - src[0], 0, at[2] - src[2]] : [0, 0, 1];
        const l = Math.hypot(d[0], d[2]) || 1;
        av.view.play({ k: 'hurt', dir: [d[0] / l, 0, d[2] / l], head: e.head, strong: e.dmg > 45 });
        if (e.dmg > 12) audio.play('hurt', { at, vol: 0.5, pitch });
      }
      return;
    }
    case 'kill': kill(a, e); return;
    case 'spawn': {
      const p = new THREE.Vector3(...e.p);
      fx.burst('spawn', p.setY(e.p[1] + 0.9), TEAMS[a.session.state.players.get(e.id)?.team === 1 ? 1 : 0].color);
      if (e.id === me) { a.parts.input.look(e.yaw, 0); a.onSelfSpawn(); audio.play('respawn', { vol: 0.6 }); }
      else audio.play('respawn', { at: e.p, vol: 0.35 });
      return;
    }
    case 'soaked': {
      const at = a.where(e.id);
      if (at) fx.burst('soaked', from.set(at[0], at[1] + 1.2, at[2]));
      if (e.id === me) { screen.splash('pee', 1); a.parts.vm.play({ k: 'soaked' }); audio.play('soaked'); }
      else { a.avatars.get(e.id)?.view.play({ k: 'soaked' }); if (at) audio.play('soaked', { at }); }
      prank(a, e.by, e.id, 'soak');
      return;
    }
    case 'washed': if (e.id === me) ui.announce('Отмылся', 'Снова похож на сотрудника', 'info'); return;
    case 'tilt':
      if (e.id === me) { ui.announce('ТЕБЯ ОСМЕЯЛИ', `${a.name(e.by)} ржёт над тобой. Руки трясутся.`, 'warn'); audio.play('tilt'); }
      else audio.play('tilt', { at: a.where(e.id), vol: 0.6 });
      return;
    case 'blind': if (e.id === me) screen.captcha(e.seconds); return;
    case 'slip': audio.play('slip', { at: e.id === me ? undefined : a.where(e.id), vol: 0.6 }); return;
    case 'desecrate': {
      const pee = e.how === 'pee';
      prank(a, e.by, e.id, pee ? 'corpse' : 'dance');
      if (e.id === me) { ui.announce(pee ? 'ТВОЙ ТРУП ОБОССАЛИ' : 'ОСМЕЯН ПОСМЕРТНО', `${a.name(e.by)} передаёт привет`, 'warn'); audio.play('sad', { vol: 0.6 }); }
      return;
    }
    case 'jump': if (e.id !== me) { a.avatars.get(e.id)?.view.play({ k: 'jump' }); audio.play('jump', { at: a.where(e.id), vol: 0.35 }); } return;
    case 'land': if (e.id !== me) { a.avatars.get(e.id)?.view.play({ k: 'land', speed: e.speed }); audio.play('land', { at: a.where(e.id), vol: 0.5 }); } return;
    case 'reload': if (e.id !== me && e.w !== W.DARIOLET) audio.play('reloadStart', { at: a.where(e.id), vol: 0.5 }); return;
    case 'taunt': a.words.taunt(e.id, e.line); a.tauntSound(e.id, e.taunt); return;
    case 'pickup': {
      const p = a.session.state.pickups[e.i];
      if (p) fx.burst('pickup', from.set(p.x, p.y + 0.6, p.z));
      const id: SoundId = e.kind === 'ammo' ? 'ammo' : e.kind === 'jet' ? 'jetOn' : e.kind === 'energy' || e.kind === 'coffee' ? 'drink' : 'eat';
      audio.play('pickup', { at: e.id === me ? undefined : a.where(e.id), vol: 0.5 });
      audio.play(id, { at: e.id === me ? undefined : a.where(e.id) });
      return;
    }
    case 'pickupUp': return; // видимость берётся из состояния комнаты
    default: if (a.story) handleStory(a.story, e);
  }
}

/** Кто кого унизил. В список попадает, только когда это касается тебя: чужие шалости вытеснили бы из него убийства. */
function prank(a: Arena, by: string, id: string, what: Parameters<UI['prank']>[0]['what']) {
  const me = a.session.id;
  if (by === me || id === me) a.parts.ui.prank({ by: a.name(by), byTeam: a.team(by), victim: a.name(id), victimTeam: a.team(id), what });
}

function kill(a: Arena, e: Extract<FxEvent, { k: 'kill' }>) {
  const { fx, audio, physics, ui, screen } = a.parts;
  const me = a.session.id;
  const victim = a.session.state.players.get(e.id), killer = a.session.state.players.get(e.by);
  if (!victim) return;
  // Убил моб или сама корпорация (не дождался помощи): имени игрока у убийцы нет, а реплика — от рассказчика, над головой её никто не говорит.
  const foe = killer?.name ?? (!a.story ? '' : e.by ? a.name(e.by) : e.w === CAUSE.MOB ? weaponName(e.w) : ''), foeTeam = killer?.team ?? (a.story ? 1 : 2);
  const av = a.avatars.get(e.id);
  if (av) av.impulse = e.impulse;
  const at = a.where(e.id) ?? [victim.x, victim.y, victim.z];
  fx.hit(fxCause(e.w), [at[0], at[1] + eyeHeight(victim) * 0.7, at[2]], [0, 1, 0], e.head, true);
  if (e.head) physics.debris('hat', [at[0], at[1] + 1.7, at[2]], [e.impulse[0] * 0.3, 4, e.impulse[2] * 0.3], 1);
  physics.debris('paper', [at[0], at[1] + 1.1, at[2]], [e.impulse[0] * 0.2, 2.5, e.impulse[2] * 0.2], 5);
  audio.play('death', { at: e.id === me ? undefined : at, pitch: voicePitch(victim.hero) });
  ui.kill({
    killer: foe, killerTeam: foeTeam, victim: victim.name, victimTeam: victim.team,
    weapon: e.w, head: e.head, mine: e.by === me || e.id === me,
  });
  if (killer || !a.story) a.words.brag(killer?.id ?? e.id, e.line);
  if (killer) a.avatars.get(killer.id)?.view.play({ k: 'kill' });
  if (e.by === me) { screen.hitmarker(e.head, true); audio.play('killConfirm'); }
  const streak = streakText(e.streak);
  // Своя серия — во весь экран; чужие только строкой в чат и только выдающиеся, иначе они заняли бы половину чата.
  if (streak && e.by === me) { ui.announce(streak.text, streak.sub, 'streak'); audio.play('streak'); }
  else if (streak && killer && e.streak >= NEWS_STREAK) ui.chat({ id: '', name: '', team: 2, system: true, text: `${killer.name}: ${streak.text}. ${streak.sub}` });
  if (e.id === me) {
    a.onSelfDeath(e.by);
    ui.death({ killer: foe, hero: (killer?.hero ?? victim.hero) as HeroId, weapon: e.w, line: e.line || deathTip(e.w) });
  }
}
