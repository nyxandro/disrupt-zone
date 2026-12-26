/** Удары клавиатурой. Время в секундах: момент контакта совпадает с тиком удара из shared/weapons. */
import { TICK_RATE } from '../../../shared/config';
import { W, WEAPONS } from '../../../shared/weapons';
import { clip, type Clip, type Grab, type HandKey, rel } from './anim';
import { KEYB } from './kits';

const home = (t: number): HandKey => ({ t, on: 'home' });

function build(weapon: number, hip: typeof KEYB) {
  const m = WEAPONS[weapon].melee;
  if (!m) throw new Error(`VIEWMODEL_MELEE_MISSING: у оружия ${weapon} нет параметров удара`);
  const light = m.hitTick / TICK_RATE, heavy = m.heavyHitTick / TICK_RATE;
  const dl = light + 0.3, dh = heavy + 0.52, L = light / dl, H = heavy / dh;
  /** Левой рукой противовес: отлетает в сторону, противоположную удару. */
  const counter = (x: number): HandKey[] => [home(0), { t: L, on: 'cam', p: [-0.3 + x, -0.2, -0.36], r: [30, 10, 20], f: 'spread', e: 'out' }, home(1)];
  return {
    // Справа налево: плашмя, клавишами вперёд
    fore: clip({ dur: dl, fade: 0.05, gun: rel(hip, [[0, ...hip], [L * 0.45, 0.36, -0.1, -0.34, 42, -34, 8], [L, 0.06, -0.12, -0.52, 6, 26, 4], [L + 0.16, -0.2, -0.2, -0.44, -14, 88, -6], [L + 0.34, -0.14, -0.27, -0.42, 16, 70, -20], [1, ...hip]]), L: counter(-0.04) }),
    // Слева направо: с разворота, наотмашь
    back: clip({ dur: dl, fade: 0.05, gun: rel(hip, [[0, ...hip], [L * 0.45, -0.1, -0.17, -0.5, 30, 88, -30], [L, 0.12, -0.12, -0.52, 6, 4, 10], [L + 0.16, 0.38, -0.16, -0.4, 4, -62, 24], [L + 0.34, 0.36, -0.22, -0.4, 40, -30, -6], [1, ...hip]]), L: [home(0), { t: L * 0.45, on: 'cam', p: [-0.16, -0.28, -0.42], r: [20, -40, 20], f: 'fist' }, { t: L, on: 'cam', p: [-0.34, -0.16, -0.36], r: [40, 30, 20], f: 'spread', e: 'out' }, home(1)] }),
    // Двумя руками из-за головы
    heavy: clip({ dur: dh, fade: 0.06, gun: rel(hip, [[0, ...hip], [H * 0.42, 0.15, 0.06, -0.44, 92, 6, -16], [H * 0.74, 0.1, 0.215, -0.37, 124, 2, -6], [H, 0.03, -0.14, -0.55, -4, 2, -88], [H + 0.1, 0.03, -0.2, -0.56, -34, 2, -92], [H + 0.22, 0.03, -0.21, -0.55, -30, 2, -90], [0.86, 0.17, -0.24, -0.47, 34, 12, -56], [1, ...hip]]),
      L: [home(0), { t: H * 0.4, on: 'gun', p: [0.004, -0.09, -0.1], r: [50, -10, 30], f: 'hook' }, { t: H + 0.24, on: 'gun', p: [0.004, -0.09, -0.1], r: [50, -10, 30], f: 'hook' }, home(0.9), home(1)] }),
  };
}
export interface Swings { fore: Clip; back: Clip; heavy: Clip }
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
