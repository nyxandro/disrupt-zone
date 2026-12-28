/** Как ведёт себя каждый материал: чем он внутри, на сколько кусков колется, что из него сыплется и как это звучит. */
import type { Stuff } from '../../shared/breakables';
import type { SoundId } from '../contracts';
import type { AnyDebris } from '../physics/shapes';
import type { CutKind } from './cutaway';

export interface StuffLook {
  /** Срез: рисунок (hollow — внутри пусто, среза нет), цвет, шероховатость, металл. */
  cut: CutKind | 'hollow'; cap: string; rough: number; metal: number;
  /** На сколько кусков колется средний предмет (около метра) и во сколько раз куски длиннее вдоль волокон. */
  shards: number; grain: number;
  /** Плотность, отскок, трение кусков. */
  weight: number; bounce: number; friction: number;
  /** Насколько резво разлетается. */
  pop: number;
  dust: string; dusty: number;
  /** Крошка и сколько её на средний предмет; побитый предмет роняет её же, но горстку. */
  crumbs: readonly (readonly [AnyDebris, number])[];
  sounds: readonly (readonly [SoundId, vol: number, pitch: number])[];
  /** Искрит и дымит, пока побит. */
  live?: 'sparks' | 'leak';
  /** Крошка, пыль и скол берут цвет у самого предмета: у камня — у всего, у фаянса — у глянцевого и расписного. */
  own?: 'all' | 'gloss';
  /** Из этого делают посуду: у черепка закрыта только кромка, внутри пусто. */
  vessel?: true;
}

export const STUFF: Record<Stuff, StuffLook> = {
  wood: { cut: 'wood', cap: '#e2b27a', rough: 0.9, metal: 0, shards: 11, grain: 2.3, weight: 260, bounce: 0.22, friction: 0.75, pop: 1, dust: '#b79c7e', dusty: 1, crumbs: [['splinter', 13], ['bolt', 3]], sounds: [['propBreak', 1, 1]] },
  electronics: { cut: 'board', cap: '#23263a', rough: 0.55, metal: 0.25, shards: 9, grain: 1, weight: 240, bounce: 0.28, friction: 0.6, pop: 1.1, dust: '#777488', dusty: 0.7, crumbs: [['board', 6], ['chip', 7], ['bolt', 4]], sounds: [['propBreak', 0.75, 1.25], ['sparks', 0.8, 1]], live: 'sparks' },
  glass: { cut: 'plain', cap: '#cdeefb', rough: 0.12, metal: 0, shards: 14, grain: 1, weight: 200, bounce: 0.25, friction: 0.45, pop: 1, dust: '#e4f4fb', dusty: 0.35, crumbs: [['glass', 13], ['chip', 3]], sounds: [['glass', 0.9, 1]] },
  plastic: { cut: 'plain', cap: '#c9cfda', rough: 0.6, metal: 0, shards: 8, grain: 1, weight: 120, bounce: 0.38, friction: 0.55, pop: 1.15, dust: '#b5b3c2', dusty: 0.55, crumbs: [['chip', 12], ['bolt', 3]], sounds: [['propBreak', 0.7, 1.4]] },
  metal: { cut: 'hollow', cap: '#69738a', rough: 0.38, metal: 0.6, shards: 8, grain: 1.2, weight: 520, bounce: 0.3, friction: 0.5, pop: 0.9, dust: '#8f8a8c', dusty: 0.6, crumbs: [['scrap', 9], ['bolt', 7]], sounds: [['propBreak', 0.9, 0.7], ['propHit', 0.9, 0.6]] },
  soft: { cut: 'foam', cap: '#ffe08a', rough: 1, metal: 0, shards: 7, grain: 1, weight: 90, bounce: 0.12, friction: 0.95, pop: 0.85, dust: '#cdbfa6', dusty: 1.1, crumbs: [['foam', 20], ['rag', 4]], sounds: [['propBreak', 0.55, 0.75], ['land', 0.9, 0.7]] },
  paper: { cut: 'hollow', cap: '#c79a63', rough: 1, metal: 0, shards: 8, grain: 1, weight: 70, bounce: 0.12, friction: 0.9, pop: 1.05, dust: '#b0a596', dusty: 0.8, crumbs: [['paper', 12]], sounds: [['propBreak', 0.5, 1.15]] },
  water: { cut: 'plain', cap: '#b9ecff', rough: 0.15, metal: 0, shards: 8, grain: 1, weight: 200, bounce: 0.25, friction: 0.4, pop: 1, dust: '#dff4ff', dusty: 0.25, crumbs: [['glass', 12], ['chip', 4]], sounds: [['glass', 0.8, 0.8], ['splat', 1, 0.7]], live: 'leak' },
  stone: { cut: 'stone', cap: '#e3c79b', rough: 0.95, metal: 0, shards: 9, grain: 1, weight: 700, bounce: 0.15, friction: 0.9, pop: 0.75, dust: '#c2aa86', dusty: 1.4, crumbs: [['stone', 18]], sounds: [['propBreak', 1, 0.6]], own: 'all' },
  plant: { cut: 'wood', cap: '#a9d977', rough: 0.9, metal: 0, shards: 9, grain: 1, weight: 90, bounce: 0.12, friction: 0.9, pop: 1, dust: '#8a6a48', dusty: 0.7, crumbs: [['leaf', 15], ['soil', 14], ['mugShard', 4]], sounds: [['propBreak', 0.5, 1.2], ['mugBreak', 0.5, 0.8]] },
  ceramic: { cut: 'stone', cap: '#fffaf0', rough: 0.55, metal: 0, shards: 11, grain: 1, weight: 420, bounce: 0.24, friction: 0.6, pop: 1, dust: '#d8d2ca', dusty: 0.7, crumbs: [['mugShard', 14]], sounds: [['mugBreak', 1, 0.6], ['propBreak', 0.5, 1.5]], own: 'gloss', vessel: true },
  cloth: { cut: 'card', cap: '#efe3cf', rough: 1, metal: 0, shards: 7, grain: 1, weight: 50, bounce: 0.03, friction: 1, pop: 0.7, dust: '#b9a98c', dusty: 1.1, crumbs: [['rag', 11], ['splinter', 2]], sounds: [['propBreak', 0.4, 0.8]] },
  sand: { cut: 'stone', cap: '#ecca8c', rough: 1, metal: 0, shards: 9, grain: 1, weight: 420, bounce: 0.02, friction: 1, pop: 0.6, dust: '#d3b27c', dusty: 2, crumbs: [['stone', 9]], sounds: [['land', 1, 0.6], ['propBreak', 0.4, 0.6]] },
  feather: { cut: 'plain', cap: '#ffffff', rough: 1, metal: 0, shards: 0, grain: 1, weight: 40, bounce: 0.1, friction: 1, pop: 1, dust: '#ffffff', dusty: 0.7, crumbs: [['feather', 46]], sounds: [['splat', 0.7, 1.5]] },
};
