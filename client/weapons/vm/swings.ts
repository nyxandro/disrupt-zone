/** Удары клавиатурой. Время в секундах: момент контакта совпадает с тиком удара из shared/weapons. */
import { TICK_RATE } from '../../../shared/config';
import { W, WEAPONS } from '../../../shared/weapons';
import { clip, type Clip, type Grab, type HandKey, rel } from './anim';
import { FAR } from '../models/keycaps';
import { KEYB } from './kits';

const home = (t: number): HandKey => ({ t, on: 'home' });

/** Попадание по V приходит на тик раньше обычного: сервер отсчитывает его сразу, в тике нажатия. */
const QUICK_HIT = 6 / TICK_RATE;
/**
 * Полотно лицом к врагу, изнанкой к нам: повёрнуто в плоскости экрана, как дворник по стеклу.
 * turn — куда смотрит дальний край: 0 — влево, 90 — вверх; side — насколько клавиши довёрнуты влево, по ходу удара; lean — верх на врага.
 */
const flat = (t: number, x: number, y: number, z: number, turn: number, side = 0, lean = 0) => [t, x, y, z, turn, 90 + side, -180 + lean];

/** За оба ребра: пальцы по изнанке, большие поверх клавиш. Кисти чуть довёрнуты вверх, навстречу предплечьям. */
const BEYOND: Grab = { p: [0, 0, FAR + 0.01], r: [-24, 180, 0], f: 'pet', thumb: [0.018, -0.012] }, NEAR: Grab = { p: [0, 0, -0.01], r: [-24, 0, 0], f: 'pet', thumb: [0.018, -0.012] };

function build(weapon: number, hip: typeof KEYB) {
  const m = WEAPONS[weapon].melee;
  if (!m) throw new Error(`VIEWMODEL_MELEE_MISSING: у оружия ${weapon} нет параметров удара`);
  const light = m.hitTick / TICK_RATE, heavy = m.heavyHitTick / TICK_RATE;
  const dl = light + 0.3, dh = heavy + 0.52, dq = 0.5, L = light / dl, H = heavy / dh, q = (s: number) => s / dq, Q = q(QUICK_HIT);
  /** Левой рукой противовес: отлетает в сторону, противоположную удару. */
  const counter: HandKey[] = [home(0), { t: L * 0.8, on: 'cam', p: [-0.42, -0.25, -0.34], r: [30, 10, 20], f: 'spread', e: 'out' }, { t: L + 0.34, on: 'cam', p: [-0.44, -0.34, -0.32], r: [20, 0, 10], f: 'rest' }, home(1)];
  return {
    // По V: занесена уже в первом кадре, пролетает весь экран справа налево и уходит вниз, откуда поднимется прежний ствол
    quick: clip({ dur: dq, fade: 0.08, gun: rel(hip, [flat(0, 0.4, -0.1, -0.46, 100, 122), flat(q(0.045), 0.33, -0.12, -0.5, 82, 62), flat(Q, 0.17, -0.17, -0.54, 46, 6), flat(q(0.17), -0.08, -0.19, -0.5, 12, 14), flat(q(0.25), -0.22, -0.32, -0.44, -18, 40), flat(q(0.32), -0.3, -0.6, -0.4, -40, 40), flat(1, -0.3, -0.75, -0.4, -40, 40)]),
      L: [{ t: 0, on: 'cam', p: [-0.2, -0.26, -0.42], r: [20, -20, 10], f: 'rest' }, { t: Q, on: 'cam', p: [-0.36, -0.22, -0.34], r: [30, 10, 20], f: 'spread', e: 'out' }, { t: q(0.25), on: 'cam', p: [-0.4, -0.4, -0.3], r: [10, 0, 0], f: 'rest' }] }),
    // Справа налево: плашмя, клавишами вперёд
    fore: clip({ dur: dl, fade: 0.05, gun: rel(hip, [[0, ...hip], flat(L * 0.45, 0.36, -0.06, -0.42, 100, 40), flat(L, 0.16, -0.17, -0.54, 48, 6), flat(L + 0.16, -0.14, -0.2, -0.48, 4, -10), flat(L + 0.34, -0.06, -0.3, -0.42, 10, -30), [1, ...hip]]), L: counter }),
    // Слева направо: с разворота, наотмашь
    back: clip({ dur: dl, fade: 0.05, gun: rel(hip, [[0, ...hip], flat(L * 0.45, -0.06, -0.2, -0.46, 4, 10), flat(L, 0.19, -0.18, -0.54, 40, -14), flat(L + 0.16, 0.42, -0.12, -0.44, 84, -20), flat(L + 0.34, 0.4, -0.2, -0.42, 80, 10), [1, ...hip]]), L: [home(0), { t: L * 0.4, on: 'cam', p: [-0.42, -0.36, -0.34], r: [20, -10, 10], f: 'rest', e: 'out' }, { t: L + 0.16, on: 'cam', p: [-0.36, -0.2, -0.36], r: [40, 30, 20], f: 'spread' }, home(1)] }),
    // Двумя руками из-за головы
    heavy: clip({ dur: dh, fade: 0.06, gun: rel(hip, [[0, ...hip], flat(H * 0.32, 0.23, -0.14, -0.46, 0), flat(H * 0.74, 0.22, 0.24, -0.38, 0, 0, -50), flat(H, 0.21, 0.0, -0.6, 0), flat(H + 0.07, 0.21, -0.03, -0.63, 0, 0, 10), flat(H + 0.27, 0.21, -0.1, -0.56, 0, 0, 20), [1, ...hip]]),
      L: [home(0), { t: H * 0.32, on: 'part:board', grab: BEYOND, e: 'in' }, { t: H + 0.27, on: 'part:board', grab: BEYOND }, home(0.86), home(1)],
      R: [home(0), { t: H * 0.32, on: 'part:board', grab: NEAR }, { t: H + 0.27, on: 'part:board', grab: NEAR }, home(0.86), home(1)],
      // Локти врозь: толкаем полотно от себя, а не висим на нём
      elbowL: [[0.04, -0.4, -0.4, -0.2, 0], [H * 0.32, -0.52, -0.3, -0.3, 1], [H * 0.74, -0.46, 0.02, -0.14, 1], [H, -0.5, -0.16, -0.38, 1], [H + 0.27, -0.5, -0.28, -0.34, 1], [0.8, -0.44, -0.42, -0.24, 0]],
      reachR: { shoulder: [0.24, 0.2, -0.16], pole: [1, -0.35, 0], until: H + 0.27 } }),
  };
}
/** Когда за полотном тянется шлейф, секунды от начала, и за каким длинным ребром: +1 — верхним, где экранчик, −1 — тем, что у пробела. */
export const TRAILS: Record<keyof Swings, { from: number; to: number; edge: 1 | -1 }> = {
  quick: { from: 0.02, to: 0.2, edge: -1 }, fore: { from: 0.05, to: 0.2, edge: -1 }, back: { from: 0.05, to: 0.2, edge: 1 }, heavy: { from: 0.24, to: 0.33, edge: -1 },
};
export interface Swings { quick: Clip; fore: Clip; back: Clip; heavy: Clip }
export const swingOf = (e: { quick: boolean; heavy: boolean; left: boolean }): keyof Swings => (e.quick ? 'quick' : e.heavy ? 'heavy' : e.left ? 'back' : 'fore');
export const SWINGS: Record<number, Swings> = { [W.KEYBOARD]: build(W.KEYBOARD, KEYB) };

/** Как лежат в руке кружка и капча. */
export const THROWN: Record<'mug' | 'captcha', Grab> = {
  mug: { p: [-0.01, 0, 0.004], r: [0, 0, 0], f: 'around', thumb: [0.022, -0.012] },
  captcha: { p: [-0.032, -0.006, 0.012], r: [0, 0, 0], f: 'ball' },
};
/** Бросок левой: замах уже почти закончен, потому что снаряд вылетает сразу. */
export const THROW = clip({ dur: 0.62, fade: 0.05,
  // Обе вещи появляются в самом начале; какая именно в руке, решает снаряд
  carry: (['mug', 'captcha'] as const).map((item) => ({ item, a: 2, b: 3, grab: THROWN[item] })),
  L: [{ t: 0, on: 'cam', p: [-0.2, 0.06, -0.26], r: [70, -20, -10], f: 'ball' }, { t: 0.14, on: 'cam', p: [-0.1, 0.05, -0.5], r: [18, -14, -10], f: 'ball', e: 'in' }, { t: 0.3, on: 'cam', p: [-0.02, -0.16, -0.62], r: [-46, -22, -20], f: 'spread', e: 'out' }, { t: 0.52, on: 'cam', p: [-0.1, -0.26, -0.5], r: [-20, -30, 0], f: 'rest' }, home(1)],
  gun: [[0, 0, 0, 0, 0, 0, 0], [0.12, 0.03, -0.01, 0.05, 6, -6, 6], [0.32, 0.01, -0.03, 0.01, -5, 4, -6], [1, 0, 0, 0, 0, 0, 0]] });

/** Облили: брезгливо стряхнуть с рук. */
export const SHAKE_OFF = clip({ dur: 1.15,
  L: [home(0), ...[0, 1, 2, 3].flatMap((i): HandKey[] => [{ t: 0.16 + i * 0.16, on: 'cam', p: [-0.2, -0.06, -0.44], r: [50, -20, 30], f: 'rest', e: 'out' }, { t: 0.23 + i * 0.16, on: 'cam', p: [-0.26, -0.17, -0.42], r: [-40, -10, 10], f: 'spread', e: 'in' }]), home(1)],
  gun: [[0, 0, 0, 0, 0, 0, 0], [0.18, 0.02, -0.04, 0.02, -10, -4, 12], [0.3, 0.02, -0.03, 0.02, -8, -4, -16], [0.42, 0.02, -0.03, 0.02, -8, -4, 14], [0.54, 0.02, -0.03, 0.02, -8, -4, -14], [0.7, 0.02, -0.02, 0.02, -6, -3, 6], [1, 0, 0, 0, 0, 0, 0]] });

/** Пусто: недоверчиво тряхнуть ствол. */
export const DRY = clip({ dur: 0.34, fade: 0.04, gun: [[0, 0, 0, 0, 0, 0, 0], [0.2, 0, -0.006, 0.006, -3, 0, 9], [0.45, 0, 0.008, 0, 2, 0, -9], [0.7, 0, -0.003, 0, -1, 0, 5], [1, 0, 0, 0, 0, 0, 0]] });
