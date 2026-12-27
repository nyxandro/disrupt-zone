/**
 * Чем крошится покрытие. Двенадцать семейств: у каждого своя выбоина (client/fx/craters.ts), своя крошка, свой обломок и звук.
 * Покрытие обязано назвать своё поле crumb — без него не собирается: запасного варианта нет.
 */
export type Family = 'tile' | 'plaster' | 'brick' | 'stone' | 'wood' | 'metal' | 'gold' | 'electro' | 'ice' | 'earth' | 'cloth' | 'pixel';
/** Добавка к семейству: клок облака, клавиши, бумага, купюры, личные дела, цветочки, снег, слизь, монеты. */
export type Extra = 'fluff' | 'key' | 'paper' | 'bill' | 'folder' | 'petal' | 'snow' | 'slime' | 'coin';

export interface Crumb {
  family: Family;
  /** Цвета самого покрытия: крошка берёт их поровну, первый — главный. */
  colors: readonly [string, ...string[]];
  /** Что под ним: ближний слой и глубокий. */
  under: readonly [near: string, deep: string];
  /** Плитка, кирпич, пиксель: ширина и высота, м, — ровно по рисунку, сетка идёт от нуля мира. У дерева — ширина доски. */
  cell?: readonly [number, number];
  /** Кирпичи вперевязку: чётные ряды сдвинуты на половину. */
  bond?: true;
  /** Волокна дерева идут вдоль стены, а не вверх. */
  flat?: true;
  /** В глубине торчит арматура. */
  rebar?: true;
  extra?: Extra;
  /** Самих блоков не видно: поверхность уровень рисует сам и чуть не там, поэтому выбоина повисла бы в воздухе. Крошка летит как обычно. */
  bare?: true;
}
type Colors = readonly [string, ...string[]];
type More = Pick<Crumb, 'extra' | 'flat' | 'rebar' | 'bare'>;

const GLUE = '#bdb8c0', CEMENT = '#8f8a93', BRICK = '#b35840', GYPSUM = '#e9e2d8';
/** Плитка на сером клею; under — чем залито под ней. */
export const tile = (colors: Colors, w: number, h = w, under: readonly [string, string] = [GLUE, CEMENT], o: More = {}): Crumb => ({ family: 'tile', colors, cell: [w, h], under, ...o });
/** Штукатурка: хлопья, глубже гипс, потом кирпич цвета brick. */
export const plaster = (colors: Colors, brick = BRICK, o: More = {}): Crumb => ({ family: 'plaster', colors, under: [GYPSUM, brick], cell: [0.3, 0.1], bond: true, ...o });
export const brick = (colors: Colors, w = 0.3, h = 0.1, mortar = '#a89684', o: More = {}): Crumb => ({ family: 'brick', colors, cell: [w, h], bond: true, under: [mortar, '#7c4334'], ...o });
export const stone = (colors: Colors, under: readonly [string, string] = ['#a39d98', '#6d6866'], o: More = {}): Crumb => ({ family: 'stone', colors, under, ...o });
export const concrete = (colors: Colors, o: More = {}): Crumb => stone(colors, ['#9c98a0', '#6a6670'], { rebar: true, ...o });
/** Дерево: под лаком светлая щепа. w — ширина доски. */
export const wood = (colors: Colors, w = 0.2, raw = '#e8bf86', o: More = {}): Crumb => ({ family: 'wood', colors, cell: [w, w], under: [raw, '#7a4a26'], ...o });
/** Крашеное железо: вмятина, чешуя краски, под ней голый металл. */
export const metal = (colors: Colors, bare = '#c6cfdd', o: More = {}): Crumb => ({ family: 'metal', colors, under: [bare, '#3c4152'], ...o });
export const gold = (colors: Colors = ['#ffcf5c', '#fff0b0', '#d9932e'], o: More = {}): Crumb => ({ family: 'gold', colors, under: ['#fff2bc', '#9a4a2c'], extra: 'coin', ...o });
/** Стойка, пульт, панель: искры, чипы и провода внутри. */
export const electro = (colors: Colors, o: More = {}): Crumb => ({ family: 'electro', colors, under: ['#1d2338', '#0a0c16'], ...o });
export const ice = (colors: Colors = ['#cfeeff', '#ffffff', '#8fd0ff'], o: More = {}): Crumb => ({ family: 'ice', colors, under: ['#9fdcff', '#2f7fc4'], ...o });
export const earth = (colors: Colors, under: readonly [string, string] = ['#6b4630', '#3b2418'], o: More = {}): Crumb => ({ family: 'earth', colors, under, ...o });
/** Ковёр, бархат, кожа, резина: ворс и клочки, под ними подложка. */
export const cloth = (colors: Colors, under: readonly [string, string] = ['#d8c8a8', '#8a7a64'], o: More = {}): Crumb => ({ family: 'cloth', colors, under, ...o });
export const pixel = (colors: Colors = ['#ffffff', '#101014', '#ff2fd0'], c = 0.05, under: readonly [string, string] = ['#101014', '#ff2fd0'], o: More = {}): Crumb => ({ family: 'pixel', colors, cell: [c, c], under, ...o });

/** Небьющееся окно: паутина трещин и осколки, самой выбоины нет. */
export const PANE: Crumb = { family: 'ice', colors: ['#e4faff', '#bfeaff', '#ffffff'], under: ['#e4faff', '#bfeaff'] };
/** Движущиеся площадки и прочее железо механизмов. */
export const GEAR: Crumb = metal(['#8f9bb8', '#6b7694']);
