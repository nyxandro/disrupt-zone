/** Все предметы уровня. */
import type { PropSpec } from '../../../../world/props/spec';
import type { TrainProp } from '../../../../../shared/story/levels/train/props';
import { CARGO_PROPS } from './cargo';
import { CAR_PROPS } from './cars';
import { INSIDE_PROPS } from './inside';

export const PROPS: Record<TrainProp, PropSpec> = { ...CAR_PROPS, ...CARGO_PROPS, ...INSIDE_PROPS };
