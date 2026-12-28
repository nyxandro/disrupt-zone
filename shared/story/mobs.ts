/** Описание мобов и боссов: то, что одинаково нужно серверу (урон) и клиенту (куда ударила своя пуля). */
import type { V3 } from '../protocol';

/** Биты поля Mob.flags. */
export const MOB = {
  /** Завис: не ходит и не бьёт, получает больше. */
  STUN: 1, WET: 2, SOAKED: 4, BLIND: 8,
  /** Щит поднят: попадания в части с shield не ранят. */
  SHIELD: 16,
  /** Уязвимое место открыто. */
  OPEN: 32,
  /** Разъярён или подбодрен начальником. */
  RAGE: 64,
  /** На стороне игроков: взломан. */
  ALLY: 128,
  /** Нельзя ранить: выходит на сцену или говорит речь. */
  SAFE: 256,
  /** Горит. */
  FIRE: 512,
  /** Ещё внутри: люк открывается, а он не вылез. Не видно, не ранить, луч проходит насквозь. Всегда вместе с SAFE. */
  INSIDE: 1024,
} as const;

/** Поза моба, по которой считаются зоны попадания. */
export interface MobPose {
  x: number; y: number; z: number; yaw: number; pitch: number;
  flags: number; act: number; actAt: number;
  p0: number; p1: number; p2: number; p3: number; p4: number; p5: number; p6: number; p7: number;
}

/**
 * Зона попадания в системе моба: начало — точка ног, лицо в -Z, поворот на yaw делает движок.
 * Шар — только r; ящик — hx, hy, hz (половины сторон).
 */
export interface HitPart {
  x: number; y: number; z: number; r?: number; hx?: number; hy?: number; hz?: number;
  /** Во сколько раз больнее. crit отмечает уязвимое место для звука и цифры. */
  mult: number; crit?: boolean;
  /** Урон не проходит, пока у моба стоит бит SHIELD. */
  shield?: boolean;
  /** Имя зоны: мозг босса узнаёт по нему, куда попали. */
  name?: string;
}

export interface MobDef {
  /** Ключ: для мобов уровня — «уровень:имя». */
  key: string;
  name: string;
  /** Подпись под именем босса. */
  title?: string;
  boss?: boolean;
  /** Прочность для одного игрока на средней сложности; остальное домножает движок. */
  hp: number;
  /** Тело для столкновений со стенами: половина ширины и рост. */
  half: number; height: number;
  /** walk — ходит по полу и ищет путь; fly — летает; still — стоит на месте; script — двигает сам мозг, стены не мешают. */
  move: 'walk' | 'fly' | 'still' | 'script';
  speed: number;
  /** Чем его берут: ai — виснет на капче, electric — коротит от воды и мочи, shy — обижается на насмешки, armored — пули вполсилы. */
  traits?: readonly ('ai' | 'electric' | 'shy' | 'armored')[];
  /** Прочность щита (зоны shield при бите SHIELD). Без неё обычный моб теряет щит после 1.1 своего здоровья, а щит босса не ломается: его убирает мозг. */
  shield?: number;
  /** Зоны попадания. Список переиспользуется вызывающим: просто дописывайте в out. */
  parts(m: MobPose, out: HitPart[]): void;
  /** С какой вероятностью оставит припасы, 0..1. */
  loot?: number;
  /** Высота полоски жизни и пузыря над ногами. */
  top: number;
  /** Реплики. attack — у рядового видна тому, кого он уложил, босс говорит её вслух; death — последние слова, только у боссов: рядовые враги молчат. */
  lines?: { attack?: readonly string[]; death?: readonly string[] };
}

const mobs = new Map<string, MobDef>();
export function registerMobs(list: readonly MobDef[]): void { for (const m of list) mobs.set(m.key, m); }
export function mobDef(kind: string): MobDef {
  const d = mobs.get(kind);
  if (!d) throw new Error(`MOB_UNKNOWN: моба «${kind}» нет, есть: ${[...mobs.keys()].join(', ')}`);
  return d;
}

const pool: HitPart[] = [];
export interface PartHit { t: number; part: number; crit: boolean }
/** Луч (направление единичное) по зонам моба; ближайшая задетая. fat — утолщение луча. */
export function rayMob(def: MobDef, m: MobPose, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, fat = 0): PartHit | null {
  pool.length = 0;
  def.parts(m, pool);
  const c = Math.cos(m.yaw), s = Math.sin(m.yaw), rx = ox - m.x, rz = oz - m.z;
  // Луч в систему моба: поворот на -yaw.
  const lx = rx * c - rz * s, ly = oy - m.y, lz = rx * s + rz * c, vx = dx * c - dz * s, vz = dx * s + dz * c;
  let best = max, part = -1;
  for (let i = 0; i < pool.length; i++) {
    const h = pool[i];
    if (h.r !== undefined) {
      const r = h.r + fat, px = h.x - lx, py = h.y - ly, pz = h.z - lz;
      const proj = px * vx + py * dy + pz * vz, d2 = px * px + py * py + pz * pz - proj * proj;
      if (d2 >= r * r) continue;
      const half = Math.sqrt(r * r - d2), t = Math.max(0, proj - half);
      if (proj + half < 0 || t >= best) continue;
      best = t; part = i;
    } else {
      let t0 = 0, t1 = best;
      const slab = (o: number, d: number, half: number) => {
        if (Math.abs(d) < 1e-9) { if (Math.abs(o) > half) t1 = -1; return; }
        const a = (-half - o) / d, b = (half - o) / d;
        t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
      };
      slab(lx - h.x, vx, h.hx! + fat); slab(ly - h.y, dy, h.hy! + fat); slab(lz - h.z, vz, h.hz! + fat);
      if (t0 > t1 || t0 >= best) continue;
      best = t0; part = i;
    }
  }
  return part < 0 ? null : { t: best, part, crit: !!pool[part].crit };
}
/** Ближайшая к точке зона моба: расстояние до её поверхности (0 — внутри) и точка тела в мире. */
export function nearMob(def: MobDef, m: MobPose, x: number, y: number, z: number): { dist: number; at: V3; part: number } {
  pool.length = 0;
  def.parts(m, pool);
  const c = Math.cos(m.yaw), s = Math.sin(m.yaw), rx = x - m.x, rz = z - m.z, lx = rx * c - rz * s, ly = y - m.y, lz = rx * s + rz * c;
  let dist = Infinity, part = 0, ax = 0, ay = 0, az = 0;
  for (let i = 0; i < pool.length; i++) {
    const h = pool[i];
    let qx = h.x, qy = h.y, qz = h.z, d: number;
    if (h.r !== undefined) d = Math.max(0, Math.hypot(lx - h.x, ly - h.y, lz - h.z) - h.r);
    else {
      qx = Math.min(h.x + h.hx!, Math.max(h.x - h.hx!, lx)); qy = Math.min(h.y + h.hy!, Math.max(h.y - h.hy!, ly)); qz = Math.min(h.z + h.hz!, Math.max(h.z - h.hz!, lz));
      d = Math.hypot(lx - qx, ly - qy, lz - qz);
    }
    if (d < dist) { dist = d; part = i; ax = qx; ay = qy; az = qz; }
  }
  return { dist, part, at: [m.x + ax * c + az * s, m.y + ay, m.z - ax * s + az * c] };
}
/** Зона моба по номеру: для множителя урона и имени. */
export function mobPart(def: MobDef, m: MobPose, part: number): HitPart {
  pool.length = 0;
  def.parts(m, pool);
  const h = pool[part];
  if (!h) throw new Error(`MOB_PART_UNKNOWN: у «${def.key}» нет зоны ${part}`);
  return h;
}
/** Точка в системе моба → точка мира. */
export function mobPoint(m: { x: number; y: number; z: number; yaw: number }, lx: number, ly: number, lz: number): V3 {
  const c = Math.cos(m.yaw), s = Math.sin(m.yaw);
  return [m.x + lx * c + lz * s, m.y + ly, m.z - lx * s + lz * c];
}

/** Обычный человекоподобный моб: туловище и голова. */
export const humanoid = (h: number, w = 0.34, headMult = 1.7) => (_m: MobPose, out: HitPart[]): void => {
  out.push({ x: 0, y: h * 0.42, z: 0, hx: w, hy: h * 0.42, hz: w * 0.8, mult: 1 }, { x: 0, y: h * 0.9, z: 0, r: Math.max(0.2, h * 0.14), mult: headMult, crit: true });
};
