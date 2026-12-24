/** Что сейчас происходит на уровне: события сценария пишут сюда, а механизмы, экраны и декорации читают. Своё на каждую сцену. */
import type { V3 } from '../../../../shared/protocol';
import type { LevelScene } from '../../contracts';

export interface VcState {
  /** Фейсконтроль: 0 ждёт, −1 отказал, 1 пропустил. */
  scan: number;
  /** Где лежит или едет галстук, если его сдвинули с витрины. */
  tie: V3 | null;
  /** Слайд (−1 — титул, 5 — сделка), его ход 0..100, погашен ли свет, куда едет сцена. */
  slide: number; k: number; dark: boolean; pivot: number;
  /** Угол колеса по словам сервера, сколько слоёв хода крутит, на какой цвет ставка: −1 — никакой, 0 чёрное, 1 красное. */
  angle: number; layers: number; bet: number; zero: boolean;
  /** Код сейфа, сколько набрано, светится ли доска, до какой секунды «неверно». */
  code: number[]; got: number; board: boolean; nope: number;
  /** Ход рычагов: 0..2 тормоза, 10..12 гарпуны. */
  crank: Map<number, number>;
  /** Гарпуны, которые уже выстрелили (биты). */
  ropes: number;
  /** Настоящий бык на сцене: тень за стеклом больше не нужна. */
  boss: boolean;
  t: number;
  /** Какие залы сейчас рисуем: разряд на зал, см. cull.ts. */
  rooms: number;
}
const all = new WeakMap<LevelScene, VcState>();
export function stateOf(s: LevelScene): VcState {
  let q = all.get(s);
  if (!q) all.set(s, (q = { scan: 0, tie: null, slide: -1, k: 0, dark: false, pivot: 0, angle: 0, layers: 3, bet: -1, zero: false, code: [], got: 0, board: false, nope: 0, crank: new Map(), ropes: 0, boss: false, t: 0, rooms: 31 }));
  return q;
}
