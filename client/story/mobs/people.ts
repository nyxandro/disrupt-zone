/** Человекоподобные обитатели корпорации по ключу. */
import type { BuildMob } from '../contracts';
import { chief } from './people/chief';
import { hr } from './people/hr';
import { intern } from './people/intern';
import { spammer } from './people/spammer';
import { top } from './people/top';
import { troll } from './people/troll';

export const PEOPLE: Record<string, BuildMob> = { intern, hr, chief, spammer, troll, top };
