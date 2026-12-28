import { CAPTCHA_CD, DOWN, JET, MOVE, MUG_CD, PEE, PLAYER, RIDE, TICK_RATE } from '../config';
import type { V3 } from '../protocol';
import { TAUNTS } from '../taunts';
import { W, WEAPONS } from '../weapons';
import type { World } from './world';

export const BTN = {
  FWD: 1, BACK: 2, LEFT: 4, RIGHT: 8, JUMP: 16, CROUCH: 32, SPRINT: 64, FIRE: 128,
  ALT: 256, RELOAD: 512, PEE: 1024, MUG: 2048, CAPTCHA: 4096, MELEE: 8192, USE: 16384,
} as const;

/** Что надето или в руках (биты поля gear). CARRY — несёт груз обеими руками: не стреляет и не бежит. */
export const GEAR = { JET: 1, CARRY: 2 } as const;

/** Одно нажатие за тик: ровно то, что уходит по сети. */
export interface Cmd {
  buttons: number;
  yaw: number;
  pitch: number;
  /** Какое оружие игрок хочет держать. */
  slot: number;
  /** Номер насмешки, запрошенной в этот тик, или 0. */
  taunt: number;
}

/**
 * Предсказываемая часть игрока. Все поля лежат в схеме Player и повторяются на клиенте.
 * Суффикс T — оставшееся время в тиках.
 */
export interface SimPlayer {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  grounded: boolean; crouch: boolean; alive: boolean;
  /** Обездвижен на обратном отсчёте: смотреть можно, ходить и стрелять нельзя. */
  frozen: boolean;
  weapon: number;
  ammo0: number; ammo1: number; ammo2: number; ammo3: number; ammo4: number; ammo6: number;
  /** Запас вне стволов, все стволы в одном числе (см. SPARE_BITS): отдельным полям не хватило бы места в схеме. */
  spare: number;
  cdT: number; reloadT: number; drawT: number;
  /** До момента удара в ближнем бою. */
  swingT: number; heavy: boolean;
  mugT: number; capT: number;
  bladder: number; peeing: boolean; firing: boolean; zoom: boolean;
  taunt: number; tauntT: number;
  slowT: number; wetT: number; boostT: number; tiltT: number;
  shots: number; bloom: number; btn: number;
  /** Идёт быстрый удар (V): клавиатура в руках временно, потом вернётся прежнее оружие. */
  quick: boolean;
  /** Какой ствол ещё остывает после выстрела и сколько: смена оружия не сбрасывает откат. */
  gunW: number; gunCd: number;
  /** Номер тика: по нему едут площадки. Клиент продолжает счёт сам, а на сервере он отстаёт от тика комнаты на ещё не доигранные шаги (BattleRoom.apply). */
  clock: number;
  /** Номер троса, по которому едет, плюс один; 0 — не едет. rideD — сколько метров от его начала. */
  ride: number; rideD: number;
  /** Тиков до того, как снова можно зацепиться за трос. */
  airT: number;
  gear: number; fuel: number;
  /** Лежит раненый: столько тиков до смерти. Ползает, ругается и льёт, но не стреляет. */
  downT: number;
}

/** Поля для сверки предсказания: список обязан совпадать с SimPlayer. */
export const SIM_FIELDS = [
  'x', 'y', 'z', 'vx', 'vy', 'vz', 'grounded', 'crouch', 'alive', 'frozen', 'weapon',
  'ammo0', 'ammo1', 'ammo2', 'ammo3', 'ammo4', 'ammo6', 'spare', 'cdT', 'reloadT', 'drawT', 'swingT', 'heavy', 'mugT', 'capT',
  'bladder', 'peeing', 'firing', 'zoom', 'taunt', 'tauntT', 'slowT', 'wetT', 'boostT', 'tiltT', 'shots', 'bloom', 'btn', 'quick', 'gunW', 'gunCd',
  'clock', 'ride', 'rideD', 'airT', 'gear', 'fuel', 'downT',
] as const satisfies readonly (keyof SimPlayer)[];

type AmmoKey = 'ammo0' | 'ammo1' | 'ammo2' | 'ammo3' | 'ammo4' | 'ammo6';
export const ammoKey = (w: number) => `ammo${w}` as AmmoKey;
export const getAmmo = (s: SimPlayer, w: number) => (WEAPONS[w].mag > 0 ? s[ammoKey(w)] : 0);
/** Полные стволы; запас не трогает. */
export const fillGuns = (s: SimPlayer) => { for (const d of WEAPONS) if (d.mag > 0) s[ammoKey(d.id)] = d.mag; };
/** Оружие → [с какого бита spare лежит его запас, сколько битов занимает]. У кулера бутыль одна, клавиатуре патроны ни к чему. */
const SPARE_BITS: Readonly<Record<number, readonly [at: number, bits: number]>> = {
  [W.TOKEN]: [0, 7], [W.HALLU]: [7, 5], [W.RAIL]: [12, 5], [W.DIFFUSER]: [17, 3], [W.DARIOLET]: [20, 6],
};
type Spare = Pick<SimPlayer, 'spare'>;
export const getSpare = (s: Spare, w: number): number => {
  const slot = SPARE_BITS[w];
  return slot ? (s.spare >>> slot[0]) & (2 ** slot[1] - 1) : 0;
};
export const setSpare = (s: Spare, w: number, n: number): void => {
  const slot = SPARE_BITS[w];
  if (!slot) throw new Error(`SPARE_NO_SLOT: у оружия ${w} нет запасных обойм`);
  const [at, bits] = slot, max = 2 ** bits - 1;
  if (!Number.isInteger(n) || n < 0 || n > max) throw new Error(`SPARE_OVERFLOW: запас ${n} у оружия ${w} не влезает, предел ${max}`);
  s.spare = ((s.spare & ~(max << at)) | (n << at)) >>> 0;
};
/** Полный запас, с которым появляются. */
export const FULL_SPARE = ((): number => {
  const full: Spare = { spare: 0 };
  for (const d of WEAPONS) if (d.mags > 1) setSpare(full, d.id, (d.mags - 1) * d.mag);
  return full.spare;
})();
/** Осталось ли из чего стрелять: в стволе или в запасе. */
export const hasRounds = (s: SimPlayer, w: number) => getAmmo(s, w) + getSpare(s, w) > 0;

/**
 * Что произошло за тик. Сервер по этим событиям считает урон,
 * клиент для своего игрока сразу играет звук, анимацию и эффект.
 */
export type SimEvent =
  | { k: 'fire'; w: number; seed: number; spread: number; yaw: number; pitch: number }
  | { k: 'swing'; w: number; heavy: boolean }
  | { k: 'meleeHit'; w: number; heavy: boolean; yaw: number; pitch: number }
  | { k: 'dry'; w: number }
  | { k: 'reload'; w: number }
  | { k: 'reloaded'; w: number }
  | { k: 'draw'; w: number }
  | { k: 'throw'; what: 'mug' | 'captcha'; yaw: number; pitch: number }
  | { k: 'pee'; on: boolean }
  | { k: 'peeTick'; yaw: number; pitch: number }
  | { k: 'taunt'; id: number }
  | { k: 'tauntEnd'; id: number; full: boolean }
  | { k: 'jump' }
  | { k: 'land'; speed: number }
  /** Зацепился за трос и сошёл с него. */
  | { k: 'mount'; rail: number }
  | { k: 'dismount'; rail: number }
  /** Катапульта подбросила. */
  | { k: 'launch'; pad: number };

export type Emit = (e: SimEvent) => void;

const QUICK_WEAPON = 5;
/** Сколько тиков отката оставить, чтобы было видно проводку удара, прежде чем убрать клавиатуру. */
const QUICK_HOLD = 9;
/** Запомнить, сколько ещё остывать стволу, который сейчас убирают. */
function coolGun(s: SimPlayer) {
  if (WEAPONS[s.weapon].mag > 0 && s.cdT > 0 && (s.gunW === s.weapon || s.cdT > s.gunCd)) { s.gunW = s.weapon; s.gunCd = s.cdT; }
}

const dec = (v: number) => (v > 0 ? v - 1 : 0);
const MOVE_MASK = BTN.FWD | BTN.BACK | BTN.LEFT | BTN.RIGHT | BTN.JUMP | BTN.FIRE | BTN.PEE | BTN.MUG | BTN.CAPTCHA | BTN.MELEE;

/**
 * Один тик игрока. Детерминирована: никаких часов и случайностей.
 * Клиент проигрывает её повторно при сверке, поэтому наружу влияет только emit.
 */
export function stepPlayer(s: SimPlayer, cmd: Cmd, world: World, dt: number, emit: Emit): void {
  const prev = s.btn;
  let b = cmd.buttons;
  s.btn = b;
  if (world.movers.length) { s.clock++; world.setClock(s.clock); }
  if (!s.alive) { s.vx = s.vy = s.vz = 0; s.firing = s.peeing = s.zoom = false; s.ride = 0; return; }
  const frozen = s.frozen;
  if (frozen) b = 0;
  const down = s.downT > 0;
  // Лёжа и с грузом в руках доступно не всё.
  if (down) b = (b & (BTN.FWD | BTN.BACK | BTN.LEFT | BTN.RIGHT | BTN.PEE | BTN.USE)) | BTN.CROUCH;
  else if (s.gear & GEAR.CARRY) b &= ~(BTN.FIRE | BTN.ALT | BTN.RELOAD | BTN.MELEE | BTN.MUG | BTN.CAPTCHA | BTN.SPRINT);
  const pressed = b & ~prev;

  s.cdT = dec(s.cdT); s.drawT = dec(s.drawT); s.mugT = dec(s.mugT); s.capT = dec(s.capT);
  s.gunCd = dec(s.gunCd);
  s.slowT = dec(s.slowT); s.wetT = dec(s.wetT); s.boostT = dec(s.boostT); s.tiltT = dec(s.tiltT);
  s.airT = dec(s.airT); s.downT = dec(s.downT);

  // Насмешка: любое действие обрывает её.
  if (s.taunt) {
    s.tauntT = dec(s.tauntT);
    const id = s.taunt;
    if (pressed & MOVE_MASK) { s.taunt = 0; s.tauntT = 0; emit({ k: 'tauntEnd', id, full: false }); }
    else if (s.tauntT === 0) { s.taunt = 0; emit({ k: 'tauntEnd', id, full: true }); }
    else b = 0;
  } else if (cmd.taunt > 0 && cmd.taunt <= TAUNTS.length && s.grounded && !frozen && !down) {
    s.taunt = cmd.taunt; s.tauntT = TAUNTS[cmd.taunt - 1].ticks;
    s.reloadT = 0; s.swingT = 0;
    emit({ k: 'taunt', id: cmd.taunt });
    b = 0;
  }

  const slot = down ? s.weapon : cmd.slot;
  if (pressed & BTN.MELEE && !WEAPONS[s.weapon].melee && !s.taunt && !frozen) {
    // Быстрый удар: клавиатура бьёт сразу, без доставания, и сама убирается.
    coolGun(s);
    const m = WEAPONS[QUICK_WEAPON];
    s.weapon = QUICK_WEAPON; s.quick = true; s.drawT = 0; s.reloadT = 0; s.bloom = 0; s.heavy = false;
    s.cdT = m.cooldown; s.swingT = m.melee!.hitTick;
    s.shots = (s.shots + 1) & 0xffff;
    emit({ k: 'swing', w: QUICK_WEAPON, heavy: false });
  } else if (slot !== s.weapon && world.kit.includes(slot) && s.swingT === 0 && !s.taunt && !(s.quick && s.cdT > QUICK_HOLD)) {
    coolGun(s);
    s.weapon = slot; s.quick = false; s.drawT = WEAPONS[slot].draw; s.reloadT = 0; s.bloom = 0;
    s.cdT = Math.max(Math.min(s.cdT, 12), slot === s.gunW ? s.gunCd : 0);
    emit({ k: 'draw', w: slot });
  } else if (slot === s.weapon) s.quick = false;
  const w = WEAPONS[s.weapon];

  s.zoom = !!(b & BTN.ALT) && w.zoomFov > 0 && s.reloadT === 0 && s.drawT === 0;
  // Прыгающего и падающего вбок не везём: у них уже есть собственный ход.
  const on = world.movers.length ? carry(s, world, s.clock - 1, s.clock, s.grounded && !(b & BTN.JUMP)) : -1;
  if (s.ride === 0 && s.airT === 0 && !down && world.rails.length) mount(s, world, emit);
  if (s.ride > 0) ride(s, b, pressed, cmd.yaw, world, dt, emit);
  else move(s, b, cmd.yaw, w.moveMult, world, dt, emit, on);

  // Перезарядка.
  const busy = s.taunt > 0 || frozen || down;
  if (w.mag > 0) {
    const key = ammoKey(w.id);
    if (s.reloadT > 0) {
      s.reloadT--;
      if (s.reloadT === 0) {
        const take = Math.min(w.mag - s[key], getSpare(s, w.id));
        s[key] += take; setSpare(s, w.id, getSpare(s, w.id) - take);
        emit({ k: 'reloaded', w: w.id });
      }
    } else if (!busy && s.drawT === 0 && s[key] < w.mag && getSpare(s, w.id) > 0 && ((pressed & BTN.RELOAD) || (s[key] === 0 && s.cdT === 0))) {
      s.reloadT = w.reload;
      emit({ k: 'reload', w: w.id });
    }
  }

  // Моча: зажата F, пока есть запас.
  // На удар струя прерывается: руки заняты клавиатурой, и урон обязан совпасть с размахом на экране.
  const wantPee = !!(b & BTN.PEE) && (!busy || down) && !s.quick && s.swingT === 0;
  const canPee = s.peeing ? s.bladder > 0 : s.bladder >= PEE.minToStart;
  const pee = wantPee && canPee;
  if (pee !== s.peeing) { s.peeing = pee; emit({ k: 'pee', on: pee }); }
  if (pee) {
    s.bladder = Math.max(0, s.bladder - PEE.drainPerSec * dt);
    emit({ k: 'peeTick', yaw: cmd.yaw, pitch: cmd.pitch });
  } else s.bladder = Math.min(PEE.max, s.bladder + PEE.refillPerSec * dt);

  // Огонь.
  const canAct = !busy && !pee && s.drawT === 0;
  s.bloom = Math.max(0, s.bloom - w.bloomFade * dt);
  s.firing = false;
  if (w.melee) {
    if (s.swingT > 0) {
      s.swingT--;
      if (s.swingT === 0) emit({ k: 'meleeHit', w: w.id, heavy: s.heavy, yaw: cmd.yaw, pitch: cmd.pitch });
    }
    const light = b & (BTN.FIRE | BTN.MELEE), heavy = b & BTN.ALT;
    if (canAct && s.cdT === 0 && s.swingT === 0 && (light || heavy)) {
      s.heavy = !light;
      s.cdT = s.heavy ? w.melee.heavyCooldown : w.cooldown;
      s.swingT = s.heavy ? w.melee.heavyHitTick : w.melee.hitTick;
      s.shots = (s.shots + 1) & 0xffff;
      emit({ k: 'swing', w: w.id, heavy: s.heavy });
    }
  } else if (canAct && s.reloadT === 0 && (w.auto ? b & BTN.FIRE : pressed & BTN.FIRE || (b & BTN.FIRE && s.cdT === 0))) {
    const key = ammoKey(w.id);
    if (s[key] > 0) {
      s.firing = w.auto;
      if (s.cdT === 0) {
        s[key]--;
        s.cdT = w.cooldown;
        s.shots = (s.shots + 1) & 0xffff;
        const spread = currentSpread(s);
        s.bloom = Math.min(w.bloomMax, s.bloom + w.bloom);
        emit({ k: 'fire', w: w.id, seed: s.shots, spread, yaw: cmd.yaw, pitch: cmd.pitch });
      }
    } else if (pressed & BTN.FIRE) emit({ k: 'dry', w: w.id });
  }

  // Броски.
  if (!busy && s.swingT === 0) {
    if (pressed & BTN.MUG && s.mugT === 0) { s.mugT = MUG_CD; emit({ k: 'throw', what: 'mug', yaw: cmd.yaw, pitch: cmd.pitch }); }
    if (pressed & BTN.CAPTCHA && s.capT === 0) { s.capT = CAPTCHA_CD; emit({ k: 'throw', what: 'captcha', yaw: cmd.yaw, pitch: cmd.pitch }); }
  }
}

/** Прыжок и падение. Струю кулера рисуем ровной, поэтому и летит она почти ровно: иначе урон разошёлся бы с картинкой. */
const AIR = 0.12, AIR_STREAM = 0.03;
/** Трос и джетпак везут, а не бегут: небольшая постоянная добавка вместо штрафа за скорость. */
const CARRIED = 0.03;

/**
 * Разброс прямо сейчас, радианы: им же раздвигается прицел на экране.
 * Прицеливание сужает только то, что есть у стоящего: на ходу и в прыжке оно не спасает.
 */
export function currentSpread(s: SimPlayer): number {
  const w = WEAPONS[s.weapon];
  let spread = (w.spread + s.bloom) * (s.zoom ? (w.id === W.RAIL ? 0.02 : 0.55) : 1);
  if (s.ride || (!s.grounded && s.gear & GEAR.JET)) spread += CARRIED;
  else {
    // Доля от полного хода с этим оружием: до трети штрафа нет, на обычном бегу он полный, на Shift ещё в 1,4 раза больше.
    const pace = Math.hypot(s.vx, s.vz) / (MOVE.run * w.moveMult);
    spread += w.spreadMove * Math.min(1.4, Math.max(0, pace * 1.5 - 0.5)) * (s.crouch ? 0.6 : 1);
    if (!s.grounded) spread += w.kind === 'stream' ? AIR_STREAM : AIR;
  }
  if (s.tiltT > 0) spread += 0.035;
  return spread;
}

/** on — площадка под ногами или -1. */
function move(s: SimPlayer, b: number, yaw: number, mult: number, world: World, dt: number, emit: Emit, on: number) {
  const f = (b & BTN.FWD ? 1 : 0) - (b & BTN.BACK ? 1 : 0);
  const r = (b & BTN.RIGHT ? 1 : 0) - (b & BTN.LEFT ? 1 : 0);
  let wx = -Math.sin(yaw) * f + Math.cos(yaw) * r;
  let wz = -Math.cos(yaw) * f - Math.sin(yaw) * r;
  const wl = Math.hypot(wx, wz);
  if (wl > 0) { wx /= wl; wz /= wl; }

  if (b & BTN.CROUCH) s.crouch = true;
  else if (s.crouch && world.free(s.x, s.y, s.z, PLAYER.height)) s.crouch = false;
  const h = s.crouch ? PLAYER.crouchHeight : PLAYER.height;

  let max: number = s.crouch ? MOVE.crouch : b & BTN.SPRINT && f > 0 && !s.zoom ? MOVE.sprint : MOVE.run;
  max *= mult;
  if (s.downT > 0) max = DOWN.speed;
  else if (s.gear & GEAR.CARRY) max *= 0.82;
  if (s.zoom) max *= 0.5;
  if (s.slowT > 0) max *= 0.62;
  if (s.boostT > 0) max *= MOVE.boost;
  if (s.peeing) max *= 0.75;
  if (wl === 0) max = 0;

  if (s.grounded) {
    const sp = Math.hypot(s.vx, s.vz);
    if (sp > 0) {
      const fr = s.wetT > 0 ? MOVE.friction * 0.16 : MOVE.friction;
      const drop = Math.max(sp, MOVE.stopSpeed) * fr * dt;
      const k = Math.max(0, sp - drop) / sp;
      s.vx *= k; s.vz *= k;
    }
  }
  const cur = s.vx * wx + s.vz * wz;
  const add = max - cur;
  if (add > 0) {
    const acc = Math.min(add, s.downT > 0 ? DOWN.accel * dt : (s.grounded ? (s.wetT > 0 ? MOVE.accel * 0.4 : MOVE.accel) : s.gear & GEAR.JET ? JET.air : MOVE.airAccel) * max * dt);
    s.vx += wx * acc; s.vz += wz * acc;
  }

  if (b & BTN.JUMP && s.grounded) { s.vy = MOVE.jump; s.grounded = false; if (on >= 0) drift(s, world, on, 1); emit({ k: 'jump' }); }
  s.vy -= MOVE.gravity * dt;
  jet(s, b, dt);
  if (world.pads.length) pads(s, world, emit);
  if (world.flows.length) flows(s, world, dt, h);

  const lim = MOVE.maxVel;
  s.vx = Math.min(lim, Math.max(-lim, s.vx));
  s.vy = Math.min(lim, Math.max(-lim, s.vy));
  s.vz = Math.min(lim, Math.max(-lim, s.vz));

  const wasGrounded = s.grounded;
  const x0 = s.x, y0 = s.y, z0 = s.z, vx0 = s.vx, vz0 = s.vz;
  const dx = s.vx * dt, dz = s.vz * dt;
  const blocked = slide(s, world, dx, dz, h);

  // Ступенька: пробуем то же движение, приподнявшись, и берём вариант, где прошли дальше.
  if (blocked && wasGrounded) {
    const ax = s.x, az = s.z, avx = s.vx, avz = s.vz;
    const lift = vertical(world, x0, y0, z0, PLAYER.step, h);
    s.x = x0; s.y = y0 + lift; s.z = z0; s.vx = vx0; s.vz = vz0;
    slide(s, world, dx, dz, h);
    const down = vertical(world, s.x, s.y, s.z, -lift, h);
    s.y += down;
    const stepped = (s.x - x0) ** 2 + (s.z - z0) ** 2 > (ax - x0) ** 2 + (az - z0) ** 2 + 1e-7;
    if (!stepped) { s.x = ax; s.y = y0; s.z = az; s.vx = avx; s.vz = avz; }
  }

  // Вертикаль. Вниз по лестнице прижимаемся, чтобы не «подпрыгивать» на каждой ступени.
  const dy = s.vy * dt;
  let moved = vertical(world, s.x, s.y, s.z, dy, h);
  s.y += moved;
  if (dy < 0 && moved > dy + 1e-6) {
    if (!wasGrounded) {
      const k = world.movers.length ? world.standingOn(s.x, s.y, s.z, s.clock) : -1;
      if (k >= 0) drift(s, world, k, -1);
      emit({ k: 'land', speed: -s.vy });
    }
    s.grounded = true; s.vy = 0;
  } else if (dy > 0 && moved < dy - 1e-6) s.vy = 0;
  else if (wasGrounded && s.vy <= 0) {
    moved = vertical(world, s.x, s.y, s.z, -PLAYER.step, h);
    if (moved > -PLAYER.step + 1e-6) { s.y += moved; s.vy = 0; s.grounded = true; } else s.grounded = false;
  } else s.grounded = false;
  if (wasGrounded && !s.grounded && on >= 0) drift(s, world, on, 1);
}

// ───────────── механизмы карты ─────────────

const p0: V3 = [0, 0, 0], p1: V3 = [0, 0, 0];

/** Площадка едет вверх и за тик обогнала ноги летящего: подхватывает его, а не проходит насквозь. */
function scoop(s: SimPlayer, world: World, from: number, to: number) {
  for (const m of world.movers) {
    m.pos(from, p0); m.pos(to, p1);
    if (p1[1] <= p0[1]) continue;
    for (const l of m.def.boxes) {
      const top = p1[1] + l[4], half = PLAYER.half;
      if (s.y < top && s.y > p0[1] + l[4] - 0.06 && s.x + half > p1[0] + l[0] && s.x - half < p1[0] + l[3] && s.z + half > p1[2] + l[2] && s.z - half < p1[2] + l[5]) { s.y = top; s.vy = Math.min(0, s.vy); return; }
    }
  }
}
/** Стоящего на площадке она везёт с собой от тика from к тику to; мир уже переставлен на to; along — везти ли и вбок. Вернёт номер площадки или -1. */
function carry(s: SimPlayer, world: World, from: number, to: number, along: boolean): number {
  if (s.ride > 0) return -1;
  const k = s.vy > 0.5 ? -1 : world.standingOn(s.x, s.y, s.z, from);
  if (k < 0) { if (!s.grounded) scoop(s, world, from, to); return -1; }
  const m = world.movers[k];
  m.pos(from, p0); m.pos(to, p1);
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  s.y += dy;
  if (along && (dx !== 0 || dz !== 0)) { const { vx, vz } = s; slide(s, world, dx, dz, s.crouch ? PLAYER.crouchHeight : PLAYER.height); s.vx = vx; s.vz = vz; }
  return k;
}
/** Скорость считаем относительно пола под ногами: оторвался от площадки (1) — забрал её ход с собой, приземлился на неё (-1) — отдал. */
function drift(s: SimPlayer, world: World, k: number, sign: 1 | -1) {
  const m = world.movers[k];
  m.pos(s.clock - 1, p0); m.pos(s.clock, p1);
  s.vx += (p1[0] - p0[0]) * TICK_RATE * sign; s.vz += (p1[2] - p0[2]) * TICK_RATE * sign;
}
/** Дальше этого (тиков) игрока за площадкой не везём: это не заминка сети, а перенос или вход в комнату. */
const RETIME_MAX = 60;
/**
 * Перевести часы игрока на тик to вместе с площадкой под ним: иначе после сетевой заминки она перескочила бы сквозь его ноги.
 * Зовёт только сервер, между шагами.
 */
export function retime(s: SimPlayer, to: number, world: World): void {
  const from = s.clock;
  if (from === to) return;
  s.clock = to;
  if (!world.movers.length || !s.alive || Math.abs(to - from) > RETIME_MAX) return;
  world.setClock(to);
  carry(s, world, from, to, s.grounded);
}

function mount(s: SimPlayer, world: World, emit: Emit) {
  for (let i = 0; i < world.rails.length; i++) {
    const { def, path } = world.rails[i], { min, max } = path, r = RIDE.reach + 0.1;
    const at = s.y + (def.pose === 'hang' ? RIDE.hang : -RIDE.stand);
    if (s.x < min[0] - r || s.x > max[0] + r || s.z < min[2] - r || s.z > max[2] + r || at < min[1] - 1 || at > max[1] + 1 || !world.works(def)) continue;
    const d = path.nearest(s.x, at, s.z);
    path.point(d, p0);
    if (Math.hypot(p0[0] - s.x, p0[2] - s.z) > RIDE.reach || Math.abs(p0[1] - at) > RIDE.reachY || d > path.length - 0.5) continue;
    path.dir(d, p1);
    // Встречный ход гасится, попутный сохраняется.
    const v = Math.max(def.speed * 0.35, s.vx * p1[0] + s.vy * p1[1] + s.vz * p1[2]);
    s.ride = i + 1; s.rideD = d; s.grounded = false;
    s.vx = p1[0] * v; s.vy = p1[1] * v; s.vz = p1[2] * v;
    emit({ k: 'mount', rail: i });
    return;
  }
}

function ride(s: SimPlayer, b: number, pressed: number, yaw: number, world: World, dt: number, emit: Emit) {
  const rail = world.rails[s.ride - 1];
  const leave = (up: number, side: number) => {
    const i = s.ride - 1;
    s.vy = Math.max(s.vy, 0) + up;
    s.vx += Math.cos(yaw) * side; s.vz -= Math.sin(yaw) * side;
    s.ride = 0; s.airT = RIDE.lock; s.grounded = false;
    emit({ k: 'dismount', rail: i });
  };
  if (!rail || !world.works(rail.def)) { leave(0, 0); return; }
  s.crouch = !!(b & BTN.CROUCH); s.grounded = false;
  const { def, path } = rail;
  const want = def.speed * (b & BTN.SPRINT ? RIDE.fast : b & BTN.BACK ? RIDE.slow : 1) * (s.boostT > 0 ? 1.25 : 1);
  const v0 = Math.hypot(s.vx, s.vy, s.vz), v = v0 < want ? Math.min(want, v0 + RIDE.accel * dt) : Math.max(want, v0 - RIDE.accel * dt);
  s.rideD += v * dt;
  path.dir(s.rideD, p1);
  s.vx = p1[0] * v; s.vy = p1[1] * v; s.vz = p1[2] * v;
  path.point(s.rideD, p0);
  s.x = p0[0]; s.z = p0[2]; s.y = p0[1] + (def.pose === 'hang' ? -RIDE.hang : RIDE.stand);
  if (s.rideD >= path.length) { leave(1.5, 0); return; }
  if (pressed & BTN.JUMP) leave(MOVE.jump, ((b & BTN.RIGHT ? 1 : 0) - (b & BTN.LEFT ? 1 : 0)) * RIDE.leap);
}

/** Джетпак тянет, пока в воздухе держат прыжок. */
function jet(s: SimPlayer, b: number, dt: number) {
  if (!(s.gear & GEAR.JET)) return;
  if (s.grounded) { s.fuel = Math.min(JET.fuel, s.fuel + JET.regen); return; }
  if (b & BTN.JUMP && s.fuel > 0 && s.vy < JET.maxUp) { s.fuel--; s.vy = Math.min(JET.maxUp, s.vy + JET.thrust * dt); }
}
/** Горит ли сейчас джетпак: для огня и звука. */
export const jetting = (s: SimPlayer) => !!(s.gear & GEAR.JET) && s.alive && !s.grounded && s.ride === 0 && s.fuel > 0 && !!(s.btn & BTN.JUMP);

function pads(s: SimPlayer, world: World, emit: Emit) {
  if (!s.grounded) return;
  for (let i = 0; i < world.pads.length; i++) {
    const { def, v, t } = world.pads[i];
    if (Math.abs(s.x - def.x) > def.hx || Math.abs(s.z - def.z) > def.hz || Math.abs(s.y - def.y) > 0.35 || !world.works(def)) continue;
    // Поправка на то, где именно наступили: приземление всегда в одной точке.
    s.vx = v[0] + (def.x - s.x) / t; s.vy = v[1]; s.vz = v[2] + (def.z - s.z) / t; s.grounded = false; s.airT = 10;
    emit({ k: 'launch', pad: i });
    return;
  }
}

function flows(s: SimPlayer, world: World, dt: number, h: number) {
  for (const f of world.flows) {
    if (s.x < f.min[0] || s.x > f.max[0] || s.z < f.min[2] || s.z > f.max[2] || s.y + h < f.min[1] || s.y > f.max[1] || !world.works(f)) continue;
    if (f.kind === 'belt') { if (s.grounded) { const { vx, vz } = s; slide(s, world, f.v[0] * dt, f.v[2] * dt, h); s.vx = vx; s.vz = vz; } }
    else if (f.kind === 'wind') { s.vx += f.v[0] * dt; s.vy += f.v[1] * dt; s.vz += f.v[2] * dt; }
    else if (s.vy < f.v[1]) { s.vy = Math.min(f.v[1], s.vy + (MOVE.gravity + 16) * dt); if (s.vy > 0) s.grounded = false; }
  }
}

const SKIN = 0.001;

function slide(s: SimPlayer, world: World, dx: number, dz: number, h: number): boolean {
  let blocked = false;
  const half = PLAYER.half, b = world.b;
  const y0 = s.y + SKIN, y1 = s.y + h - SKIN;
  if (dx !== 0) {
    let nx = s.x + dx;
    for (const i of world.near(Math.min(s.x, nx) - half, s.z - half, Math.max(s.x, nx) + half, s.z + half)) {
      const o = i * 6;
      if (y1 <= b[o + 1] || y0 >= b[o + 4] || s.z + half <= b[o + 2] || s.z - half >= b[o + 5]) continue;
      if (dx > 0 && s.x + half <= b[o] + SKIN && nx + half > b[o]) { nx = b[o] - half; blocked = true; }
      else if (dx < 0 && s.x - half >= b[o + 3] - SKIN && nx - half < b[o + 3]) { nx = b[o + 3] + half; blocked = true; }
    }
    if (nx !== s.x + dx) s.vx = 0;
    s.x = nx;
  }
  if (dz !== 0) {
    let nz = s.z + dz;
    for (const i of world.near(s.x - half, Math.min(s.z, nz) - half, s.x + half, Math.max(s.z, nz) + half)) {
      const o = i * 6;
      if (y1 <= b[o + 1] || y0 >= b[o + 4] || s.x + half <= b[o] + 1e-6 || s.x - half >= b[o + 3] - 1e-6) continue;
      if (dz > 0 && s.z + half <= b[o + 2] + SKIN && nz + half > b[o + 2]) { nz = b[o + 2] - half; blocked = true; }
      else if (dz < 0 && s.z - half >= b[o + 5] - SKIN && nz - half < b[o + 5]) { nz = b[o + 5] + half; blocked = true; }
    }
    if (nz !== s.z + dz) s.vz = 0;
    s.z = nz;
  }
  return blocked;
}

/** Сколько реально удаётся пройти по вертикали. */
function vertical(world: World, x: number, y: number, z: number, dy: number, h: number): number {
  const half = PLAYER.half - 1e-5, b = world.b;
  let ny = y + dy;
  for (const i of world.near(x - half, z - half, x + half, z + half)) {
    const o = i * 6;
    if (x + half <= b[o] || x - half >= b[o + 3] || z + half <= b[o + 2] || z - half >= b[o + 5]) continue;
    if (dy < 0 && y >= b[o + 4] - 0.01 && ny < b[o + 4]) ny = b[o + 4];
    else if (dy > 0 && y + h <= b[o + 1] + 0.01 && ny + h > b[o + 1]) ny = b[o + 1] - h;
  }
  return ny - y;
}

/** Высота глаз над ногами. */
export const eyeHeight = (s: { crouch: boolean }) => (s.crouch ? PLAYER.crouchEye : PLAYER.eye);
/** Тики → секунды для показа в интерфейсе. */
export const ticksToSec = (t: number) => t / TICK_RATE;
