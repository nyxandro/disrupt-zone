/** Лошадиная голова как глина: череп, щёки, горбинка, ноздри, губы, шея. Миллиметры, рукоять в нуле, морда в −Z. */
import { carve, egg, limb, melt, ss, type Clay, type Pull, type Slice, type V3 } from './darioletShape';

/** Косточки: имя, родитель, место в покое, мм. Номер в списке — номер в сетке. */
export const EYE: V3 = [38, 159, -92];
export const EYE_R = 18.5;
/** Глаза чуть развёрнуты вперёд, рад: спереди взгляд прямее, а сзади хозяину всё равно видно белок. */
export const EYE_TILT = 0.2;
const eye = (s: number): V3 => [EYE[0] * s, EYE[1], EYE[2]];
export const EAR: V3 = [20, 172, -42];
export const NOSE: V3 = [26, 124, -251];
/** Гребень: чёлка, темя и дальше вниз по шее. */
export const CREST: readonly V3[] = [[0, 187, -66], [0, 188, -38], [0, 179, -6], [0, 158, 20], [0, 132, 36], [0, 106, 42]];
const LIST = [
  ['base', '', [0, 0, 0]], ['neck', 'base', [0, 66, 0]], ['head', 'neck', [0, 134, -26]], ['jaw', 'head', [0, 102, -104]],
  ['earL', 'head', [-EAR[0], EAR[1], EAR[2]]], ['earR', 'head', EAR], ['eyeL', 'head', eye(-1)], ['eyeR', 'head', eye(1)],
  ['lidL', 'head', eye(-1)], ['lidR', 'head', eye(1)], ['lowL', 'head', eye(-1)], ['lowR', 'head', eye(1)],
  ['lip', 'head', [0, 116, -222]], ['nosL', 'head', [-NOSE[0], NOSE[1], NOSE[2]]], ['nosR', 'head', NOSE],
  ['tongue', 'jaw', [0, 95, -165]], ['tip', 'tongue', [-25, 95, -224]], ['tag', 'head', [-33, 104, -100]], ['hammer', 'base', [0, 60, 41]],
  ['fore', 'head', CREST[0]], ['mane', 'base', CREST[1]], ['mane2', 'base', CREST[2]], ['mane3', 'base', CREST[3]], ['mane4', 'base', CREST[4]], ['mane5', 'base', CREST[5]],
] as const satisfies readonly (readonly [string, string, V3])[];
export type BoneName = (typeof LIST)[number][0];
export const BONES: readonly { name: BoneName; parent: BoneName | ''; at: V3 }[] = LIST.map(([name, parent, at]) => ({ name, parent, at }));
export const B = Object.fromEntries(LIST.map(([n], i) => [n, i])) as Readonly<Record<BoneName, number>>;

// ───────── Голова с шеей ─────────

export const HEAD: Clay = (x, y, z) => {
  // Шея: толстая дуга от воротника к затылку
  let d = melt(limb(x, y, z, 58, 0, 40, 106, 2, 42, 0.68), limb(x, y, z, 106, 2, 42, 144, -18, 39, 0.72), 6);
  d = melt(d, egg(x, y, z, 0, 151, -60, 35, 37, 46), 16);
  // Ганаш — тяжёлая круглая щека
  d = melt(d, egg(x, y, z, 15, 113, -82, 20, 43, 45), 12);
  let f = limb(x, y, z, 146, -95, 34, 119, -212, 24, 0.78);
  f = melt(f, egg(x, y, z, 0, 145, -160, 16, 20, 40, -0.22), 12);
  // Скуловой гребень от глаза к ноздре
  f = melt(f, egg(x, y, z, 22, 135, -134, 7, 7, 36, -0.12), 14);
  f = melt(f, egg(x, y, z, 0, 114, -232, 26, 25, 28), 14);
  // Щека над линией рта: без неё между челюстями дыра
  f = melt(f, egg(x, y, z, 9, 109, -148, 14, 17, 46), 10);
  // Нёбо: снизу морда срезана по линии рта
  f = carve(f, Math.max(y - 96, z + 176), 8);
  f = melt(f, egg(x, y, z, 0, 102, -246, 21, 11, 17), 8);
  f = melt(f, egg(x, y, z, 18, 124, -243, 14, 15, 18, 0.3), 8);
  d = melt(d, f, 14);
  // Глазница — валик вокруг века, над ним надбровье
  d = melt(d, egg(x, y, z, 24, 160, -92, 19, 21, 30), 10);
  d = carve(d, egg(x, y, z, EYE[0] + 4, EYE[1], EYE[2], 19.5, 18.5, 20), 4);
  return carve(d, egg(x, y, z, NOSE[0] + 2, NOSE[1] - 1, NOSE[2] - 3, 8, 11.5, 9, 0.6), 5);
};
/** Веер сечений вокруг точки под горлом: от воротника вверх по шее, через затылок и вдоль морды. */
const fan = (a: number, d: number): Slice => ({ a, y: 58 + Math.sin((a * Math.PI) / 180) * d, z: -74 + Math.cos((a * Math.PI) / 180) * d });
export const HEAD_CUTS: readonly Slice[] = [fan(3, 74), fan(20, 78), fan(38, 82), fan(56, 85), fan(74, 85), fan(90, 83), { a: 100, y: 138, z: -100 }, { a: 104, y: 131, z: -130 }, { a: 105, y: 124, z: -165 }, { a: 102, y: 118, z: -198 }, { a: 96, y: 114, z: -228 }];

/** Нижняя челюсть: корытце для языка, губа и подбородок. */
export const JAW: Clay = (x, y, z) => {
  let d = limb(x, y, z, 97, -98, 22, 85, -200, 15, 0.92);
  d = melt(d, egg(x, y, z, 0, 78, -222, 20, 17, 21), 14);
  d = carve(d, 95 - y, 4);
  d = melt(d, egg(x, y, z, 0, 90, -237, 16, 7, 9), 5);
  return carve(d, egg(x, y, z, 0, 102, -192, 12, 13, 46), 4);
};
export const JAW_CUTS: readonly Slice[] = [{ a: 92, y: 85, z: -104 }, { a: 92, y: 83, z: -145 }, { a: 92, y: 81, z: -185 }, { a: 92, y: 80, z: -212 }, { a: 92, y: 81, z: -226 }];

/** Угол точки в веере шеи, градусы: 0 — воротник, 90 — голова. */
const climb = (y: number, z: number) => (Math.atan2(y - 58, z + 74) * 180) / Math.PI;
/** Доля головы в движении точки шеи. */
export const headShare = (y: number, z: number) => (z < -74 ? 1 : ss(26, 64, climb(y, z)));
export const ON_HEAD: Pull = (x, y, z) => {
  const h = headShare(y, z), low = z < -74 ? 0 : 1 - ss(2, 17, climb(y, z));
  const near = (a: number, b: number, c: number, r: number) => Math.exp(-((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) / (r * r));
  const lip = near(0, 98, -254, 21) * (y < 114 ? 1 : 0.4), nl = near(-NOSE[0], NOSE[1], NOSE[2], 13), nr = near(NOSE[0], NOSE[1], NOSE[2], 13);
  // Угол рта тянется за челюстью
  const jaw = 0.55 * Math.exp(-((y - 88) ** 2) / 260 - ((z + 150) ** 2) / 700), rest = Math.max(0, 1 - lip - nl - nr - jaw);
  return [[B.base, low], [B.neck, (1 - h) * (1 - low)], [B.head, h * rest], [B.lip, h * lip], [B.nosL, h * nl], [B.nosR, h * nr], [B.jaw, h * jaw]];
};
