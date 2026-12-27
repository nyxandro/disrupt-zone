/** Что сейчас происходит на уровне: события сценария пишут сюда, а домики, плиты, рука и декорации отсюда читают. Своё на каждую сцену. */
import * as THREE from 'three';
import type { V3 } from '../../../../shared/protocol';
import type { LevelScene } from '../../contracts';

export interface SlopState {
  /** Какая ошибка у каждого домика (номер в ODD, -1 — настоящий); null — ещё не раздали. */
  odd: number[] | null;
  /** Биты вычеркнутых домиков. */
  out: number;
  /** Картинки на плитах, номер капчи (0 — нет), биты занятых верных плит. */
  pics: number[]; round: number; good: number;
  /** До какого времени плита краснеет, с по часам сцены. */
  bad: Map<number, number>;
  /** Какая дверь трясётся и до какого времени: за ней коты. */
  scratch: { n: number; till: number };
  /** Где лежит сид, если его роняли. */
  seedAt: V3 | null;
  /** Сид посажен, но гриб пока стесняется раскрыться. */
  bud: boolean;
  /** Видна ли рука на горизонте: босса ещё нет. */
  far: boolean;
  /** Насколько дотянули лишний палец, 0..1. */
  rip: number;
  t: number;
  /** Где глаз игрока: дальние механизмы не рисуем. */
  eye: THREE.Vector3;
}
const all = new WeakMap<LevelScene, SlopState>();
export function stateOf(s: LevelScene): SlopState {
  let q = all.get(s);
  if (!q) all.set(s, (q = { odd: null, out: 0, pics: [], round: 0, good: 0, bad: new Map(), scratch: { n: -1, till: 0 }, seedAt: null, bud: false, far: true, rip: 0, t: 0, eye: new THREE.Vector3(NaN, NaN, NaN) }));
  return q;
}
