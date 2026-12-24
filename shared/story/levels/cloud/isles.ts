/**
 * Летающие острова «Счёта за облако»: одно описание и для столкновений, и для картинки.
 * Остров — плита с плавным краем (овал или прямоугольник со скруглёнными углами); столкновения набраны из осевых полос,
 * а клиент рисует поверх гладкую модель (client/story/levels/cloud/isles.ts), поэтому сами полосы невидимы.
 *
 * Вид сверху, север (-Z) вверху; числа — высота настила. Летят снизу вверх листа, от причала к арене.
 *
 *      z -131                 ═══ спина кита у стоянки (28.5) ═══
 *      z -116             (A3 26)                 (A4 26)            арена: гарпуны на A3 и A4
 *      z -101                      ( A0  27 )
 *      z  -95      (A1 29)                             (A2 29)       A1 и A2 кит сносит по дороге
 *      z  -66            ┌──────── ЦЕНТР СЧЕТОВ 24 ────────┐         здание: биллинг и три терминала
 *      z  -44                          (T4 22)
 *      z  -36                 [ T3 20 ]═══ занавес из молний         грозовой фронт
 *      z  -19         (T2 17)
 *      z  -12                      ( T1 15 )
 *      z   -3   ░░░░░░░░░░░░░ стена тучи ░░░░░░░░░░░░░
 *      z    4                      (m3 15.5)
 *      z    6  (АЖУР 22)
 *      z   14          (m2 18)                      (ГУГЛЯ 17)       три маяка в любом порядке
 *      z   24  (s1 14)          ( УЗЕЛ 14 )
 *      z   33  (АМАЗОНКА 9) (m1 11)
 *      z   41                              (i3 13)
 *      z   46   ─ ─ ─ ─ ─ ─ стена «ПЛАТНЫЙ ДОСТУП» ─ ─ ─ ─ ─ ─
 *      z   57            (i1 7)                   ( ТЕРРАСА 11 )
 *      z   66    ( ЗАЛ ВЫЛЕТА 5 )     (i2 9)                         здесь выдают джетпаки
 *      z   90                  [ ПРИЧАЛ 0 ]                          старт, облако-батут
 */
import type { MapBox, SurfaceMat } from '../../../maps/types';
import type { V3 } from '../../../protocol';

/** marble — причал и залы, garden — острова маяков, islet — посадочная кочка, storm — чёрный камень в туче, office — под зданием, arena — арена. */
export type IsleKind = 'marble' | 'garden' | 'islet' | 'storm' | 'office' | 'arena';
export interface Isle {
  id: string; x: number; y: number; z: number; rx: number; rz: number;
  /** Степень овала: 2 — круг, больше — плита со скруглёнными углами. */
  n: number; kind: IsleKind;
}
const I = (id: string, x: number, y: number, z: number, rx: number, rz: number, n: number, kind: IsleKind): Isle => ({ id, x, y, z, rx, rz, n, kind });

export const ISLES = {
  pier: I('pier', 0, 0, 90, 8.5, 9.5, 4, 'marble'),
  hall: I('hall', -15, 5, 66, 10, 8.5, 2.6, 'marble'),
  i1: I('i1', 0, 7, 57.5, 3.2, 3.2, 2, 'islet'),
  i2: I('i2', 10.5, 9, 68, 3.1, 3.1, 2, 'islet'),
  terrace: I('terrace', 28.5, 11, 57, 8, 7.4, 2.4, 'marble'),
  i3: I('i3', 18, 13, 41, 3, 3, 2, 'islet'),
  hub: I('hub', 4, 14, 24, 10.5, 10.5, 2, 'marble'),
  m1: I('m1', -14, 11, 33, 2.9, 2.9, 2, 'islet'),
  amazon: I('amazon', -30, 9, 33, 7.4, 7.4, 2, 'garden'),
  s1: I('s1', -37, 14, 17.5, 3.1, 3.1, 2, 'islet'),
  m2: I('m2', -13, 18, 15, 2.9, 2.9, 2, 'islet'),
  azure: I('azure', -26, 22, 6.5, 7, 6.6, 2.2, 'garden'),
  google: I('google', 33, 17, 14, 7.8, 7.8, 2, 'garden'),
  m3: I('m3', 4, 15.5, 3.8, 3, 3, 2, 'islet'),
  t1: I('t1', 4, 15, -12, 6, 5.5, 2.4, 'storm'),
  t2: I('t2', -11, 17, -19.5, 3.8, 3.8, 2.4, 'storm'),
  t3: I('t3', -4, 20, -36, 6.8, 7.8, 4, 'storm'),
  t4: I('t4', 11.5, 22, -44, 3.4, 3.4, 2.4, 'storm'),
  office: I('office', 0, 24, -66.6, 22, 15, 6, 'office'),
  a0: I('a0', 0, 27, -101, 8.2, 8.2, 2, 'arena'),
  a3: I('a3', -14, 26, -116, 5.2, 5.2, 2, 'arena'),
  a4: I('a4', 14, 26, -116, 5.2, 5.2, 2, 'arena'),
} as const satisfies Record<string, Isle>;
/** Их нет среди неподвижных блоков: это «ворота» isle:<id>, открыть — значит остров упал. */
export const DOOMED = {
  a1: I('a1', -19, 29, -95, 5.2, 5.2, 2, 'arena'),
  a2: I('a2', 19, 29, -95, 5.2, 5.2, 2, 'arena'),
} as const satisfies Record<string, Isle>;
export type IsleId = keyof typeof ISLES;
export const FIXED: readonly Isle[] = Object.values(ISLES);
export const isleOf = (id: string): Isle => {
  const i = (ISLES as Record<string, Isle>)[id] ?? (DOOMED as Record<string, Isle>)[id];
  if (!i) throw new Error(`CLOUD_ISLE_UNKNOWN: острова «${id}» нет`);
  return i;
};

/** Толщина плиты, на которой стоят, м; ниже — только картинка. */
export const SLAB = 1.1;
/** Полуширина острова по X на расстоянии dz от его середины. */
export const reachX = (i: Isle, dz: number): number => (Math.abs(dz) >= i.rz ? 0 : i.rx * (1 - (Math.abs(dz) / i.rz) ** i.n) ** (1 / i.n));
/** Лежит ли точка на острове не ближе pad метров к краю. */
export const inIsle = (i: Isle, x: number, z: number, pad = 0): boolean => (Math.abs(x - i.x) / Math.max(0.1, i.rx - pad)) ** i.n + (Math.abs(z - i.z) / Math.max(0.1, i.rz - pad)) ** i.n <= 1;
/** Точка острова: доля радиуса k в сторону угла a (0 — север, по часовой). */
export const at = (id: string, a: number, k: number, up = 0): V3 => { const i = isleOf(id); return [round(i.x + Math.sin(a) * i.rx * k), i.y + up, round(i.z - Math.cos(a) * i.rz * k)]; };
const round = (v: number) => Math.round(v * 100) / 100;

/** Полосы столкновений: чем круче край, тем они тоньше. Радиальная ошибка не больше четверти метра. */
export function strips(i: Isle, mat: SurfaceMat): MapBox[] {
  const out: MapBox[] = [], cuts = [0];
  for (let z = 0; z < i.rz - 0.02;) {
    const w = reachX(i, z);
    let next = z + 0.2;
    while (next < i.rz && w - reachX(i, next) < 0.55 && next - z < i.rz * 1.2) next += 0.05;
    if (i.rz - next < 0.12) next = i.rz;
    cuts.push(next); z = next;
  }
  for (let k = 1; k < cuts.length; k++) {
    const a = cuts[k - 1], b = cuts[k], w = round(reachX(i, (a + b) / 2));
    if (w < 0.25) continue;
    const put = (z0: number, z1: number) => out.push({ mat, min: [round(i.x - w), round(i.y - SLAB), round(z0)], max: [round(i.x + w), i.y, round(z1)] });
    // Средняя полоса одна на обе стороны.
    if (k === 1) put(i.z - b, i.z + b); else { put(i.z - b, i.z - a); put(i.z + a, i.z + b); }
  }
  return out;
}
