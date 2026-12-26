/** Виды частиц. Создаются один раз; выброс только ссылается на них. */
import { FLAT, SEGMENT, STREAK, style } from './particles';

type Rgb = readonly [number, number, number];
const rgb = (hex: string, k = 1): Rgb => {
  const v = parseInt(hex.slice(1), 16), f = (n: number) => (((v >> n) & 255) / 255) ** 2.2 * k;
  return [f(16), f(8), f(0)];
};
export const C = {
  white: rgb('#ffffff'), hot: rgb('#fff0c0', 1.5), gold: rgb('#ffb81c', 1.15), cyan: rgb('#16c8f0', 1.15), pink: rgb('#ff3f9b', 1.15), lime: rgb('#6dff48', 1),
  violet: rgb('#7a35ff', 1.3), orange: rgb('#ff6428', 1.2), red: rgb('#ff2f3f', 1.15), yellow: rgb('#ffce2e', 1.1), blue: rgb('#2f74ff', 1.25),
  pee: rgb('#ffd800', 1.15), water: rgb('#8fdcff', 1.1), coffee: rgb('#7a4320', 1), dust: rgb('#cfc8c4', 0.9), smoke: rgb('#8f8ca6', 0.9), steam: rgb('#ffffff', 0.95), ink: rgb('#1b1a2b'),
} as const;
export const RAINBOW: readonly Rgb[] = [C.pink, C.yellow, C.lime, C.cyan, C.violet];
const PARTY: readonly Rgb[] = [C.pink, C.yellow, C.lime, C.cyan, C.violet, C.orange].map((c) => [c[0] * 0.95, c[1] * 0.95, c[2] * 0.95] as const);
const PIX: readonly Rgb[] = [C.pink, C.cyan, C.lime, C.violet, C.yellow, C.white];

// ── общие ──
export const S = {
  glow: style({ cells: ['soft'], life: [0.1, 0.14], size: [1, 0.6], vary: 0.1, add: 0.6, fade: 1 }),
  glowSlow: style({ cells: ['soft'], life: [0.45, 0.6], size: [1, 1.5], vary: 0.1, add: 0.6, fade: 0.8 }),
  bang: style({ cells: ['bang'], life: [0.06, 0.09], size: [1, 1.35], vary: 0.2, add: 0.45, turn: 3.14, fade: 3 }),
  flare: style({ cells: ['flare'], life: [0.08, 0.12], size: [1, 1.6], vary: 0.2, add: 0.6, turn: 0.4, fade: 2 }),
  twinkle: style({ cells: ['flare'], life: [0.35, 0.7], size: [0.22, 0.02], vary: 0.5, add: 0.6, spin: 3, turn: 1.5, fade: 3 }),
  spark: style({ cells: ['streak'], life: [0.18, 0.42], size: [0.04, 0.01], mode: STREAK, stretch: 0.035, colors: [C.hot, C.yellow], add: 0.5, grav: 12, drag: 1.5, fade: 3, bounce: 0.35 }),
  sparkCyan: style({ cells: ['streak'], life: [0.2, 0.5], size: [0.042, 0.01], mode: STREAK, stretch: 0.035, colors: [C.cyan, C.hot], add: 0.5, grav: 9, drag: 1.5, fade: 3, bounce: 0.4 }),
  ring: style({ cells: ['ring'], life: [0.25, 0.35], size: [0.1, 0.7], vary: 0.1, add: 0.4, fade: 1.4 }),
  ringFlat: style({ cells: ['ring'], life: [0.3, 0.42], size: [0.08, 0.6], mode: FLAT, vary: 0.1, add: 0.4, fade: 1.4 }),
  shockFlat: style({ cells: ['shock'], life: [0.42, 0.5], size: [0.4, 1], mode: FLAT, vary: 0, add: 0.45, fade: 1.6 }),
  shock: style({ cells: ['shock'], life: [0.32, 0.38], size: [0.4, 1], vary: 0, add: 0.45, fade: 1.3 }),
  dust: style({ cells: ['puff0', 'puff1', 'puff2'], life: [0.35, 0.8], size: [0.08, 0.34], colors: [C.dust], alpha: 0.7, drag: 4, grav: -0.3, spin: 1.5, turn: 3.14, fade: 1.2 }),
  smoke: style({ cells: ['puff0', 'puff1', 'puff2'], life: [0.9, 1.8], size: [0.35, 1.25], colors: [C.smoke, [0.32, 0.26, 0.42], [0.5, 0.42, 0.6]], alpha: 0.8, drag: 2.6, grav: -0.9, spin: 0.8, turn: 3.14, fade: 1.1, fadeIn: 0.08 }),
  fire: style({ cells: ['puff0', 'puff1', 'puff2'], life: [0.3, 0.6], size: [0.35, 1.05], colors: [C.orange, C.yellow, C.pink, [3, 0.7, 0.3]], alpha: 0.95, add: 0.35, drag: 4, grav: -1.5, spin: 2, turn: 3.14, fade: 1.4 }),
  steam: style({ cells: ['wisp', 'puff1'], life: [0.6, 1.3], size: [0.1, 0.42], colors: [C.steam], alpha: 0.42, drag: 1.6, grav: -0.8, spin: 0.7, turn: 0.6, fadeIn: 0.2, fade: 1.2, wander: 1.4 }),
  chunk: style({ cells: ['chunk'], life: [0.5, 0.9], size: [0.05, 0.03], vary: 0.5, colors: [C.dust, C.smoke], grav: 14, bounce: 0.35, spin: 14, turn: 3.14, fade: 8 }),
  // ── токеномёт ──
  coin: style({ cells: ['coin'], life: [0.7, 1.2], size: [0.12, 0.1], colors: [[1.25, 1.2, 1.1]], grav: 13, bounce: 0.5, spin: 6, turn: 0.6, flip: 5, fade: 9 }),
  coinFast: style({ cells: ['coin'], life: [0.1, 0.1], size: [0.07, 0.07], vary: 0.1, colors: [[1.6, 1.4, 1]], flip: 14, fade: 20 }),
  tracer: style({ cells: ['streak'], life: [0.07, 0.07], size: [0.1, 0.07], vary: 0.1, mode: STREAK, stretch: 0.03, colors: [C.cyan], add: 0.3, fade: 8 }),
  trailLine: style({ cells: ['beam'], life: [0.11, 0.15], size: [0.05, 0.01], vary: 0.1, mode: SEGMENT, colors: [C.cyan], add: 0.3, alpha: 0.6, fade: 0.8 }),
  bytes: style({ cells: ['b0', 'b1', 'bFF', 'bNaN'], life: [0.4, 0.85], size: [0.18, 0.13], vary: 0.4, colors: [C.cyan, C.lime, C.gold], add: 0.2, grav: 5, drag: 2, spin: 2.5, turn: 0.4, fade: 3 }),
  // ── галлюциноген ──
  bubble: style({ cells: ['bubble'], life: [0.7, 1.7], size: [0.06, 0.18], vary: 0.55, alpha: 0.95, drag: 2.6, grav: -0.9, wander: 5, spin: 1, turn: 3, fade: 7 }),
  halluStreak: style({ cells: ['streak'], life: [0.14, 0.2], size: [0.1, 0.04], mode: STREAK, stretch: 0.028, colors: RAINBOW, add: 0.3, fade: 3 }),
  rainbowPuff: style({ cells: ['puff0', 'puff1', 'puff2'], life: [0.3, 0.6], size: [0.1, 0.42], colors: RAINBOW.map((c) => [c[0] * 1.1, c[1] * 1.1, c[2] * 1.1] as const), alpha: 0.75, add: 0.25, drag: 4, grav: -0.6, spin: 2, turn: 3, fade: 1.3 }),
  emoji: style({ cells: ['dizzy', 'wow', 'smug', 'eye', 'mushroom'], life: [0.7, 1.2], size: [0.24, 0.2], vary: 0.25, grav: 2.2, drag: 2.2, spin: 4, turn: 0.5, pop: true, fade: 9 }),
  bred: style({ cells: ['wFact', 'wSource', 'wSure', 'wAgi', 'wGreat', 'wYear', 'wPizza'], life: [0.9, 1.3], size: [0.21, 0.23], vary: 0.1, drag: 4, grav: -0.5, turn: 0.22, pop: true, fade: 9, pull: 0.5 }),
  // ── рельса ──
  railCore: style({ cells: ['beam'], life: [0.3, 0.3], size: [0.2, 0.02], vary: 0, mode: SEGMENT, colors: [C.hot], add: 0.7, fade: 1.2 }),
  railGlow: style({ cells: ['beam'], life: [0.55, 0.55], size: [0.62, 0.3], vary: 0, mode: SEGMENT, colors: [C.cyan], add: 0.35, alpha: 0.75, fade: 0.8 }),
  railBolt: style({ cells: ['bolt'], life: [0.14, 0.4], size: [0.34, 0.5], vary: 0.3, mode: SEGMENT, colors: [C.cyan, C.violet, C.hot], add: 0.5, fade: 1.5 }),
  railRing: style({ cells: ['ring'], life: [0.4, 0.55], size: [0.12, 0.62], vary: 0.12, mode: FLAT, colors: [C.cyan, C.violet, C.cyan], add: 0.3, fade: 1.1 }),
  // ── диффузор ──
  pixel: style({ cells: ['pixel'], life: [0.4, 1.1], size: [0.11, 0.05], vary: 0.6, colors: PIX, alpha: 1, grav: 7, drag: 1.6, bounce: 0.4, fade: 8 }),
  pixelGlow: style({ cells: ['pixel'], life: [0.25, 0.6], size: [0.08, 0.02], vary: 0.6, colors: PIX, add: 0.3, drag: 3, fade: 3 }),
  noise: style({ cells: ['noise'], life: [0.14, 0.3], size: [0.2, 0.42], vary: 0.3, turn: 0, fade: 2.4 }),
  finger: style({ cells: ['finger'], life: [1.1, 1.8], size: [0.34, 0.3], vary: 0.25, grav: 12, bounce: 0.5, spin: 11, turn: 3.14, fade: 10 }),
  hand: style({ cells: ['hand6', 'hand8'], life: [1.1, 1.6], size: [0.62, 0.56], vary: 0.2, grav: 8, drag: 0.6, spin: 5, turn: 0.8, pop: true, fade: 9 }),
  // ── жидкости ──
  waterDrop: style({ cells: ['drop'], life: [0.35, 0.75], size: [0.05, 0.03], vary: 0.6, colors: [C.water, [0.7, 0.9, 1]], alpha: 0.9, grav: 13, fade: 6, bounce: 0.12 }),
  waterStreak: style({ cells: ['streak'], life: [0.16, 0.34], size: [0.045, 0.02], mode: STREAK, stretch: 0.03, colors: [C.water, C.white], alpha: 0.85, grav: 13, fade: 3 }),
  waterCrown: style({ cells: ['splash'], life: [0.12, 0.24], size: [0.12, 0.42], vary: 0.4, colors: [C.water, C.white], alpha: 0.8, turn: 3.14, fade: 1.3 }),
  mist: style({ cells: ['puff0', 'puff1'], life: [0.3, 0.7], size: [0.14, 0.5], colors: [[0.75, 0.92, 1]], alpha: 0.28, drag: 3, grav: 0.4, turn: 3, spin: 1, fade: 1 }),
  peeDrop: style({ cells: ['drop'], life: [0.3, 0.65], size: [0.034, 0.02], vary: 0.6, colors: [C.pee, [1.2, 0.95, 0.12]], alpha: 0.96, grav: 13, fade: 6, bounce: 0.12 }),
  peeStreak: style({ cells: ['streak'], life: [0.14, 0.28], size: [0.028, 0.012], mode: STREAK, stretch: 0.03, colors: [C.pee], alpha: 0.95, grav: 13, fade: 3 }),
  peeCrown: style({ cells: ['splash'], life: [0.12, 0.22], size: [0.07, 0.24], vary: 0.4, colors: [C.pee], alpha: 0.88, turn: 3.14, fade: 1.3 }),
  peeSteam: style({ cells: ['wisp'], life: [0.9, 1.6], size: [0.1, 0.36], colors: [[1, 0.95, 0.55]], alpha: 0.34, grav: -0.7, drag: 1.2, wander: 1.6, turn: 0.5, spin: 0.5, fadeIn: 0.25, fade: 1.2 }),
  coffeeDrop: style({ cells: ['drop'], life: [0.4, 0.8], size: [0.07, 0.04], vary: 0.6, colors: [C.coffee, [0.3, 0.12, 0.05]], grav: 13, fade: 6, bounce: 0.15 }),
  coffeeSplash: style({ cells: ['splat'], life: [0.22, 0.32], size: [0.3, 1], vary: 0.15, turn: 3.14, fade: 2.4, pull: 0.5 }),
  coffeeWave: style({ cells: ['splat'], life: [0.26, 0.3], size: [0.6, 3.1], vary: 0.05, mode: FLAT, alpha: 0.9, turn: 3.14, fade: 2 }),
  coffeeGlob: style({ cells: ['glob0', 'glob1'], life: [0.55, 1.05], size: [0.34, 0.2], vary: 0.5, grav: 12, drag: 0.8, spin: 6, turn: 3.14, fade: 7, bounce: 0.12 }),
  coffeeJet: style({ cells: ['jet'], life: [0.3, 0.6], size: [0.24, 0.12], vary: 0.45, mode: STREAK, stretch: 0.085, grav: 12, drag: 1.6, fade: 5 }),
  coffeeSteam: style({ cells: ['wisp', 'wisp', 'soft'], life: [1.3, 2.4], size: [0.35, 1.15], colors: [C.steam], alpha: 0.38, drag: 1.2, grav: -0.6, spin: 0.5, turn: 0.5, fadeIn: 0.25, fade: 1.2, wander: 1.2 }),
  boom: style({ cells: ['bang'], life: [0.17, 0.21], size: [0.5, 1.15], vary: 0.08, add: 0.45, turn: 3.14, fade: 2.4, pull: 0.9 }),
  boomWord: style({ cells: ['wBah'], life: [0.85, 0.95], size: [0.3, 0.36], vary: 0.05, grav: -0.4, drag: 2.4, turn: 0.16, pop: true, fade: 9, pull: 0.7 }),
  starFly: style({ cells: ['star'], life: [0.9, 1.6], size: [0.36, 0.2], vary: 0.5, grav: 10, drag: 0.75, spin: 10, turn: 3, bounce: 0.45, pop: true, fade: 9 }),
  sparkFar: style({ cells: ['streak'], life: [0.45, 1.05], size: [0.11, 0.03], vary: 0.5, mode: STREAK, stretch: 0.065, colors: [C.hot, C.yellow, C.orange], add: 0.55, grav: 11, drag: 0.9, fade: 3, bounce: 0.35 }),
  // ── дариолет ──
  shoe: style({ cells: ['shoe'], life: [0.2, 0.2], size: [0.17, 0.4], vary: 0.05, colors: [[1.25, 1, 0.8]], turn: 0.6, fade: 30 }),
  shoeHalo: style({ cells: ['soft'], life: [0.2, 0.2], size: [0.42, 1.05], vary: 0.05, colors: [C.orange], add: 0.4, alpha: 0.9, fade: 30 }),
  shoeTail: style({ cells: ['streak'], life: [0.2, 0.2], size: [0.12, 0.26], vary: 0.05, mode: STREAK, stretch: 0.02, colors: [C.orange], add: 0.45, alpha: 0.8, fade: 12 }),
  shoeLine: style({ cells: ['beam'], life: [0.1, 0.13], size: [0.03, 0.008], vary: 0.1, mode: SEGMENT, colors: [C.yellow], add: 0.4, alpha: 0.5, fade: 0.8 }),
  shoeSmoke: style({ cells: ['puff0', 'puff1', 'puff2'], life: [0.22, 0.42], size: [0.06, 0.2], vary: 0.4, colors: [[0.62, 0.58, 0.6], [0.8, 0.72, 0.66]], alpha: 0.42, drag: 2, grav: -0.7, spin: 1.4, turn: 3.14, fade: 1.1 }),
  shoeFly: style({ cells: ['shoe'], life: [0.9, 1.35], size: [0.25, 0.23], vary: 0.08, colors: [[1.35, 1.15, 1]], grav: 11, drag: 0.4, bounce: 0.5, spin: 16, turn: 3.14, fade: 9 }),
  shoeGlow: style({ cells: ['shoeMask'], life: [1.5, 1.7], size: [1, 1], vary: 0, mode: FLAT, colors: [[1.7, 0.27, 0.01]], add: 0.25, fade: 0.9 }),
  shoeWisp: style({ cells: ['wisp', 'wisp', 'puff1'], life: [0.8, 1.4], size: [0.09, 0.4], vary: 0.35, colors: [[0.72, 0.68, 0.7], [0.9, 0.86, 0.84]], alpha: 0.5, drag: 1.4, grav: -0.95, spin: 0.6, turn: 0.5, fadeIn: 0.2, fade: 1.2, wander: 1.3 }),
  nostril: style({ cells: ['puff0', 'puff1', 'wisp'], life: [0.35, 0.65], size: [0.05, 0.24], vary: 0.35, colors: [C.steam], alpha: 0.6, drag: 5, grav: -0.8, spin: 1.5, turn: 3.14, fade: 1.1 }),
  ember: style({ cells: ['streak'], life: [0.25, 0.6], size: [0.045, 0.012], vary: 0.4, mode: STREAK, stretch: 0.03, colors: [C.orange, C.yellow, C.hot], add: 0.55, grav: 10, drag: 1.2, fade: 3, bounce: 0.4 }),
  igogo: style({ cells: ['wIgogo'], life: [0.55, 0.65], size: [0.2, 0.23], vary: 0.05, grav: -0.5, drag: 3, turn: 0.14, pop: true, fade: 9 }),
  ban: style({ cells: ['wBan'], life: [0.75, 0.85], size: [0.56, 0.64], vary: 0.04, grav: -0.7, drag: 3, turn: 0.13, pop: true, fade: 9, pull: 0.8 }),
  banHot: style({ cells: ['wBanHot'], life: [0.9, 1], size: [0.68, 0.78], vary: 0.04, grav: -0.7, drag: 3, turn: 0.1, pop: true, fade: 9, pull: 0.8 }),
  banBurst: style({ cells: ['bang'], life: [0.36, 0.4], size: [1.7, 2.1], vary: 0.05, colors: [C.red], add: 0.05, turn: 3.14, pop: true, fade: 5, pull: 0.7 }),
  banStamp: style({ cells: ['wZaban'], life: [1.3, 1.4], size: [0.5, 0.52], vary: 0, grav: -0.12, turn: 0.09, slam: true, fadeIn: 0.05, fade: 12, pull: 0.9 }),
  // ── попадания и прочее ──
  star: style({ cells: ['star'], life: [0.45, 0.8], size: [0.2, 0.14], vary: 0.35, grav: 6, drag: 2.2, spin: 9, turn: 3, pop: true, fade: 9 }),
  skull: style({ cells: ['skull'], life: [1, 1.1], size: [0.4, 0.46], vary: 0, grav: -1.3, drag: 1, turn: 0.2, pop: true, fade: 7, pull: 0.5 }),
  shout: style({ cells: ['wBah'], life: [0.6, 0.75], size: [0.3, 0.34], vary: 0.08, grav: -0.8, drag: 3, turn: 0.2, pop: true, fade: 9, pull: 0.7 }),
  key: style({ cells: ['keyF', 'keyU', 'keyEsc', 'keyW'], life: [0.8, 1.3], size: [0.16, 0.14], vary: 0.2, grav: 13, bounce: 0.45, spin: 12, turn: 3, fade: 10 }),
  shard: style({ cells: ['shard'], life: [0.6, 1.2], size: [0.17, 0.12], vary: 0.7, colors: [[0.5, 0.88, 1.1], [0.8, 1.05, 1.15]], alpha: 0.95, grav: 13, bounce: 0.25, spin: 14, turn: 3.14, flip: 3, fade: 7 }),
  confetti: style({ cells: ['paper'], life: [1.8, 3.4], size: [0.065, 0.065], vary: 0.4, colors: PARTY, grav: 3.4, drag: 2.4, spin: 6, turn: 3, flip: 4, wander: 9, bounce: 0.01, fade: 12 }),
  check: style({ cells: ['check'], life: [0.9, 1.5], size: [0.26, 0.22], vary: 0.4, colors: [[1.1, 1.1, 1.1]], drag: 2.2, grav: 0.6, spin: 3, turn: 0.5, pop: true, fade: 9 }),
  tile: style({ cells: ['tile'], life: [0.5, 0.9], size: [0.2, 0.06], vary: 0.4, colors: [C.blue], add: 0.5, drag: 2.4, spin: 3, turn: 0.4, fade: 4 }),
  anger: style({ cells: ['anger'], life: [0.5, 0.8], size: [0.17, 0.2], vary: 0.25, turn: 0.4, grav: -0.8, drag: 1, pop: true, fade: 9, pull: 0.2 }),
  tiltFlame: style({ cells: ['flame'], life: [0.3, 0.55], size: [0.2, 0.07], vary: 0.35, colors: [[1.5, 1.3, 1.1]], grav: -3.4, drag: 1, turn: 0.25, wander: 3, fade: 4 }),
  tiltSteam: style({ cells: ['puff0', 'puff2'], life: [0.35, 0.6], size: [0.06, 0.26], colors: [C.steam, [1, 0.75, 0.7]], alpha: 0.85, drag: 3, grav: -0.5, turn: 3, spin: 2, fade: 1.3 }),
  fly: style({ cells: ['fly'], life: [0.5, 0.9], size: [0.1, 0.1], vary: 0.2, drag: 1, wander: 40, turn: 0.6, spin: 4, fade: 12, fadeIn: 0.1 }),
  stink: style({ cells: ['wisp'], life: [0.8, 1.3], size: [0.14, 0.34], colors: [[0.75, 0.9, 0.12]], alpha: 0.5, grav: -0.9, drag: 1.2, wander: 2, turn: 0.4, fadeIn: 0.25, fade: 1.3 }),
  boostLine: style({ cells: ['streak'], life: [0.18, 0.3], size: [0.05, 0.015], mode: STREAK, stretch: 0.16, colors: [C.lime, C.yellow], add: 0.25, fade: 1.6 }),
  boostSpark: style({ cells: ['flare'], life: [0.3, 0.5], size: [0.14, 0.02], vary: 0.5, colors: [C.lime, C.yellow], add: 0.35, spin: 4, turn: 2, grav: -1.5, fade: 3 }),
  shieldHex: style({ cells: ['hex'], life: [0.3, 0.5], size: [0.26, 0.42], vary: 0.3, colors: [C.cyan, C.blue], add: 0.2, alpha: 0.95, turn: 1, fadeIn: 0.3, fade: 1.6 }),
  spawnBeam: style({ cells: ['beam'], life: [0.55, 0.7], size: [1.1, 0.05], vary: 0, mode: SEGMENT, add: 0.5, fade: 1.4 }),
  risePixel: style({ cells: ['pixel', 'b0', 'b1'], life: [0.5, 1], size: [0.07, 0.02], vary: 0.6, add: 0.3, drag: 0.8, fade: 3 }),
  digit: style({ cells: ['d0'], life: [0.75, 0.75], size: [0.22, 0.2], vary: 0, grav: 5, drag: 1.4, pop: true, fade: 9, pull: 0.9 }),
};
