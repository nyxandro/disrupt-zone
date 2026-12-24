import { CAPTCHA_CD, MOVE, MUG_CD, PEE, PLAYER, TICK_RATE } from '../config';
import { TAUNTS } from '../taunts';
import { WEAPONS } from '../weapons';
import type { World } from './world';

export const BTN = {
  FWD: 1, BACK: 2, LEFT: 4, RIGHT: 8, JUMP: 16, CROUCH: 32, SPRINT: 64, FIRE: 128,
  ALT: 256, RELOAD: 512, PEE: 1024, MUG: 2048, CAPTCHA: 4096, MELEE: 8192,
} as const;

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
  ammo0: number; ammo1: number; ammo2: number; ammo3: number; ammo4: number;
  /** Запас вне стволов, по байту на оружие (см. getSpare): отдельным полям не хватило бы места в схеме. */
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
}

/** Поля для сверки предсказания: список обязан совпадать с SimPlayer. */
export const SIM_FIELDS = [
  'x', 'y', 'z', 'vx', 'vy', 'vz', 'grounded', 'crouch', 'alive', 'frozen', 'weapon',
  'ammo0', 'ammo1', 'ammo2', 'ammo3', 'ammo4', 'spare', 'cdT', 'reloadT', 'drawT', 'swingT', 'heavy', 'mugT', 'capT',
  'bladder', 'peeing', 'firing', 'zoom', 'taunt', 'tauntT', 'slowT', 'wetT', 'boostT', 'tiltT', 'shots', 'bloom', 'btn', 'quick', 'gunW', 'gunCd',
] as const satisfies readonly (keyof SimPlayer)[];

type AmmoKey = 'ammo0' | 'ammo1' | 'ammo2' | 'ammo3' | 'ammo4';
export const ammoKey = (w: number) => `ammo${w}` as AmmoKey;
export const getAmmo = (s: SimPlayer, w: number) => (WEAPONS[w].mag > 0 ? s[ammoKey(w)] : 0);
/** Запасные обоймы есть только у первых четырёх стволов; у кулера бутыль одна. */
const SPARE_SLOTS = 4;
export const getSpare = (s: Pick<SimPlayer, 'spare'>, w: number) => (w < SPARE_SLOTS ? (s.spare >>> (w * 8)) & 255 : 0);
const setSpare = (s: SimPlayer, w: number, n: number) => { s.spare = ((s.spare & ~(255 << (w * 8))) | (n << (w * 8))) >>> 0; };
/** Полный запас, с которым появляются. */
export const FULL_SPARE = WEAPONS.slice(0, SPARE_SLOTS).reduce((sum, d) => sum + (d.mags - 1) * d.mag * 256 ** d.id, 0);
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
  | { k: 'land'; speed: number };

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
  if (!s.alive) { s.vx = s.vy = s.vz = 0; s.firing = s.peeing = s.zoom = false; return; }
  const frozen = s.frozen;
  if (frozen) b = 0;
  const pressed = b & ~prev;

  s.cdT = dec(s.cdT); s.drawT = dec(s.drawT); s.mugT = dec(s.mugT); s.capT = dec(s.capT);
  s.gunCd = dec(s.gunCd);
  s.slowT = dec(s.slowT); s.wetT = dec(s.wetT); s.boostT = dec(s.boostT); s.tiltT = dec(s.tiltT);

  // Насмешка: любое действие обрывает её.
  if (s.taunt) {
    s.tauntT = dec(s.tauntT);
    const id = s.taunt;
    if (pressed & MOVE_MASK) { s.taunt = 0; s.tauntT = 0; emit({ k: 'tauntEnd', id, full: false }); }
    else if (s.tauntT === 0) { s.taunt = 0; emit({ k: 'tauntEnd', id, full: true }); }
    else b = 0;
  } else if (cmd.taunt > 0 && cmd.taunt <= TAUNTS.length && s.grounded && !frozen) {
    s.taunt = cmd.taunt; s.tauntT = TAUNTS[cmd.taunt - 1].ticks;
    s.reloadT = 0; s.swingT = 0;
    emit({ k: 'taunt', id: cmd.taunt });
    b = 0;
  }

  const slot = cmd.slot;
  if (pressed & BTN.MELEE && !WEAPONS[s.weapon].melee && !s.taunt && !frozen) {
    // Быстрый удар: клавиатура бьёт сразу, без доставания, и сама убирается.
    coolGun(s);
    const m = WEAPONS[QUICK_WEAPON];
    s.weapon = QUICK_WEAPON; s.quick = true; s.drawT = 0; s.reloadT = 0; s.bloom = 0; s.heavy = false;
    s.cdT = m.cooldown; s.swingT = m.melee!.hitTick;
    s.shots = (s.shots + 1) & 0xffff;
    emit({ k: 'swing', w: QUICK_WEAPON, heavy: false });
  } else if (slot !== s.weapon && slot >= 0 && slot < WEAPONS.length && s.swingT === 0 && !s.taunt && !(s.quick && s.cdT > QUICK_HOLD)) {
    coolGun(s);
    s.weapon = slot; s.quick = false; s.drawT = WEAPONS[slot].draw; s.reloadT = 0; s.bloom = 0;
    s.cdT = Math.max(Math.min(s.cdT, 12), slot === s.gunW ? s.gunCd : 0);
    emit({ k: 'draw', w: slot });
  } else if (slot === s.weapon) s.quick = false;
  const w = WEAPONS[s.weapon];

  s.zoom = !!(b & BTN.ALT) && w.zoomFov > 0 && s.reloadT === 0 && s.drawT === 0;
  move(s, b, cmd.yaw, w.moveMult, world, dt, emit);

  // Перезарядка.
  const busy = s.taunt > 0 || frozen;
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
  const wantPee = !!(b & BTN.PEE) && !busy;
  const canPee = s.peeing ? s.bladder > 0 : s.bladder >= PEE.minToStart;
  const pee = wantPee && canPee;
  if (pee !== s.peeing) { s.peeing = pee; emit({ k: 'pee', on: pee }); }
  if (pee) {
    s.bladder = Math.max(0, s.bladder - PEE.drainPerSec * dt);
    emit({ k: 'peeTick', yaw: cmd.yaw, pitch: cmd.pitch });
  } else s.bladder = Math.min(PEE.max, s.bladder + PEE.refillPerSec * dt);

  // Огонь.
  const canAct = !busy && !pee && s.drawT === 0;
  s.bloom = Math.max(0, s.bloom - 0.03 * dt * 4);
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
        s.bloom = Math.min(0.045, s.bloom + w.bloom);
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

/** Разброс прямо сейчас, радианы: им же раздвигается прицел на экране. */
export function currentSpread(s: SimPlayer): number {
  const w = WEAPONS[s.weapon];
  const speed = Math.min(1, Math.hypot(s.vx, s.vz) / MOVE.run);
  let spread = w.spread + w.spreadMove * speed * (s.crouch ? 0.6 : 1) + s.bloom + (s.grounded ? 0 : 0.03);
  if (s.zoom) spread *= w.id === 2 ? 0.02 + speed * 0.4 : 0.55;
  if (s.tiltT > 0) spread += 0.035;
  return spread;
}

function move(s: SimPlayer, b: number, yaw: number, mult: number, world: World, dt: number, emit: Emit) {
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
    const acc = Math.min(add, (s.grounded ? (s.wetT > 0 ? MOVE.accel * 0.4 : MOVE.accel) : MOVE.airAccel) * max * dt);
    s.vx += wx * acc; s.vz += wz * acc;
  }

  if (b & BTN.JUMP && s.grounded) { s.vy = MOVE.jump; s.grounded = false; emit({ k: 'jump' }); }
  s.vy -= MOVE.gravity * dt;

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
    if (!wasGrounded) emit({ k: 'land', speed: -s.vy });
    s.grounded = true; s.vy = 0;
  } else if (dy > 0 && moved < dy - 1e-6) s.vy = 0;
  else if (wasGrounded && s.vy <= 0) {
    moved = vertical(world, s.x, s.y, s.z, -PLAYER.step, h);
    if (moved > -PLAYER.step + 1e-6) { s.y += moved; s.vy = 0; s.grounded = true; } else s.grounded = false;
  } else s.grounded = false;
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
