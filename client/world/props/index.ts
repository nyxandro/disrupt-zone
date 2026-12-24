/**
 * Предметы обстановки. Неподвижная геометрия копий общая и лежит на горстке материалов: палитра (пластик, ткань, глянец,
 * металл, листва), два-три атласа надписей и отдельные картинки — мир может склеивать её по материалу.
 * Экраны, огоньки, неон и бегущая строка оживают сдвигом общих текстур, поэтому их меши тоже неподвижны,
 * но update вызывать всё равно нужно хотя бы у одного такого предмета в кадре.
 */
import type { BuildProp } from '../../contracts';
import { PROPS, PROP_KINDS, type PropKind } from '../../../shared/props';
import { Builder, instantiate, pick, type Baked } from './build';
import { DECOR } from './decor';
import { DUST } from './dust';
import { FACTORY } from './factory';
import { KITCHEN } from './kitchen';
import { LOUNGE } from './lounge';
import { tickShared } from './paint';
import type { PropSpec } from './spec';
import { TECH } from './tech';
import { WORK } from './work';

const SPECS: Record<PropKind, PropSpec> = { ...WORK, ...KITCHEN, ...LOUNGE, ...TECH, ...DECOR, ...FACTORY, ...DUST };
const baked = new Map<string, Baked[]>();
let copies = 0;

export const buildProp: BuildProp = (kind, variant) => {
  const spec = SPECS[kind];
  if (!spec) throw new Error(`PROP_KIND_UNKNOWN: нет внешнего вида для предмета «${kind}», известны: ${PROP_KINDS.join(', ')}`);
  const v = pick(variant, spec.variants), key = `${kind}|${v}`;
  let parts = baked.get(key);
  if (!parts) {
    const b = new Builder(PROPS[kind].size[1], spec.base);
    spec.make(b, v);
    baked.set(key, (parts = b.bake()));
  }
  const object = instantiate(parts);
  object.name = `prop:${kind}`;
  const live = spec.live?.(object, v, copies++ % 17);
  return { object, update: live ?? (spec.shared ? tickShared : undefined) };
};

/** Сколько разных вариантов внешнего вида есть у предмета. */
export const propVariants = (kind: PropKind): number => SPECS[kind].variants;
