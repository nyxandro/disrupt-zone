import { JET, PEE, PLAYER } from '../../shared/config';
import type { Player } from '../../shared/schema';
import { FULL_SPARE } from '../../shared/sim/step';
import { WEAPONS } from '../../shared/weapons';

/** Серверная изнанка игрока: то, что клиентам знать не нужно. */
export class Body {
  /** Точное здоровье: в схеме лежит округлённое. */
  hp = 100;
  pee = 0;
  wet = 0;
  /** Кто и сколько настрелял с последнего возрождения: для помощи в убийстве. */
  readonly hurtBy = new Map<string, { dmg: number; tick: number }>();
  /** До какого тика этот обидчик уже получил очко за облив/насмешку. */
  readonly peedUntil = new Map<string, number>();
  readonly mockedUntil = new Map<string, number>();
  soaked = false;
  /** Сколько тиков подряд от человека не приходил ввод. */
  silent = 0;
  /** Запас на догон накопленных нажатий: не даёт ускоряться подделкой частоты. */
  budget = 0;
  chatAt = -1e9;
  lastTeamSwitch = -1e9;
  /** Точный нанесённый урон: в схеме округлённый. */
  dealt = 0;
  /** Герой, выбранный в паузе: наденется при следующем появлении. */
  nextHero = -1;
  /** Сколько тиков подряд очередь ввода не рассасывается. */
  lagging = 0;
}

/** Вернуть игрока в состояние «только что появился», не трогая счёт и личность. */
export function resetForSpawn(p: Player, b: Body, at: { x: number; y: number; z: number; yaw: number }, shieldTicks: number, frozen: boolean) {
  resetBody(p);
  p.x = at.x; p.y = at.y; p.z = at.z; p.yaw = at.yaw; p.pitch = 0;
  p.alive = true; p.frozen = frozen; p.shieldT = shieldTicks;
  b.hp = 100; b.pee = 0; b.wet = 0; b.soaked = false; b.hurtBy.clear();
}

/** Сбросить тело: движение, патроны, откаты и статусы. Выбранное оружие остаётся в руках. */
function resetBody(p: Player) {
  p.vx = p.vy = p.vz = 0;
  p.grounded = false; p.crouch = false;
  p.ammo0 = WEAPONS[0].mag; p.ammo1 = WEAPONS[1].mag; p.ammo2 = WEAPONS[2].mag; p.ammo3 = WEAPONS[3].mag; p.ammo4 = WEAPONS[4].mag;
  p.spare = FULL_SPARE;
  p.cdT = p.reloadT = p.drawT = p.swingT = p.mugT = p.capT = 0;
  p.heavy = p.peeing = p.firing = p.zoom = false;
  p.bladder = PEE.max;
  p.taunt = p.tauntT = 0;
  p.slowT = p.wetT = p.boostT = p.tiltT = p.blindT = 0;
  p.bloom = 0; p.quick = false; p.gunCd = 0;
  p.ride = 0; p.rideD = 0; p.airT = 0; p.downT = 0;
  p.gear = 0; p.fuel = JET.fuel;
  p.hp = PLAYER.maxHp; p.pee = 0; p.wet = 0;
}
