/** Что из обстановки ломается и насколько это крепкое. Чего здесь нет — то не ломается вовсе. */
import type { AnyProp } from './props';

export interface Breakable {
  /** Прочность. На половине предмет выглядит побитым, на нуле разлетается. */
  hp: number;
  /** Из чего сделан: какие обломки, искры и звук. */
  stuff: 'wood' | 'electronics' | 'glass' | 'plastic' | 'metal' | 'soft' | 'paper' | 'water' | 'stone' | 'plant';
}

const BREAKABLES: Partial<Record<AnyProp, Breakable>> = {};
export const breakable = (kind: AnyProp): Breakable | undefined => BREAKABLES[kind];
