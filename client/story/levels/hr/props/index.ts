/** Все предметы этажей HR. */
import type { Builder } from '../../../../world/props/build';
import type { PropSpec } from '../../../../world/props/spec';
import { registerSpill, spill } from '../../../../world/spill';
import { REAR } from './back';
import { EXTRA } from './extra';
import { FRONT } from './front';

/** Предметов сотни, и все видны разом через атриум: у мелочи фаски и гладкость никто не разглядит, а стоят они трети всех треугольников. */
function thrift(b: Builder): Builder {
  const box = b.box.bind(b), cyl = b.cyl.bind(b), puff = b.puff.bind(b);
  b.box = (w, h, d, c, x, y, z, o = {}) => box(w, h, d, c, x, y, z, Math.min(w, h, d) < 0.06 || Math.max(w, h, d) < 0.32 ? { ...o, c: 0 } : o);
  b.cyl = (rt, rb, h, c, x, y, z, o = {}) => { const r = Math.max(rt, rb); return cyl(rt, rb, h, c, x, y, z, r < 0.08 ? { ...o, c: 0, seg: Math.min(o.seg ?? 14, 8) } : r < 0.3 ? { ...o, c: 0, seg: Math.min(o.seg ?? 14, 16) } : o); };
  b.puff = (w, h, d, c, x, y, z, o = {}) => { const m = Math.max(w, h, d); return puff(w, h, d, c, x, y, z, { ...o, seg: Math.min(o.seg ?? 3, m < 0.24 ? 1 : m < 0.5 ? 2 : m < 1.1 ? 3 : 6) }); };
  return b;
}
export const HR_PROP_SPECS: Record<string, PropSpec> = Object.fromEntries(Object.entries({ ...FRONT, ...REAR, ...EXTRA }).map(([k, s]) => [k, { ...s, make: (b, v) => s.make(thrift(b), v) } satisfies PropSpec]));

const PINK = ['#ff8fb8', '#ffd6e2', '#ff4f92'], CLOUD = ['#ffffff', '#ffd6e2', '#ffb0cc'], SHRED = ['#fffdf6', '#ffd6e2'], CARD = ['#e8b98a', '#d9a06c'], PIXEL = ['#ff4f96', '#3cecc4', '#ffd23f'];
/** Что хранят в кадрах: личные дела, резюме, конфеты для собеседования и кружки вместо премии. */
registerSpill('hr', {
  reception: [spill(1, 'pen', 5, PINK), spill(1, 'paper', 3), spill(2, 'folder', 5), spill(2, 'egg', 6, PINK), spill(3, 'folder', 5), spill(3, 'bill', 6)],
  chairs: [spill(1, 'paper', 3), spill(2, 'folder', 3), spill(3, 'foam', 8, PINK)], ticket: [spill(1, 'paper', 4, SHRED), spill(2, 'paper', 8, SHRED), spill(3, 'paper', 5, SHRED), spill(3, 'token', 4)],
  cabinet: [spill(1, 'folder', 4), spill(1, 'paper', 2), spill(2, 'folder', 10), spill(2, 'paper', 5), spill(3, 'folder', 8), spill(4, 'folder', 3)], trolley: [spill(1, 'paper', 3), spill(2, 'folder', 6), spill(3, 'paper', 6), spill(4, 'folder', 3)],
  boxes: [spill(1, 'folder', 3), spill(2, 'folder', 7), spill(2, 'rag', 2), spill(3, 'folder', 4), spill(3, 'mugShard', 4), spill(4, 'chip', 6, CARD)], gift: [spill(1, 'paper', 2, PINK), spill(2, 'foam', 8, CLOUD), spill(2, 'pen', 5, PINK), spill(3, 'foam', 10, CLOUD)],
  inbox: [spill(1, 'paper', 5), spill(2, 'paper', 10), spill(2, 'feather', 8, SHRED), spill(3, 'feather', 12, SHRED)], plinth: [spill(1, 'paper', 3), spill(2, 'folder', 3), spill(3, 'flake', 8, ['#fffaf4', '#ffc65a'])],
  cloudSofa: [spill(1, 'feather', 6, CLOUD), spill(1, 'token', 2), spill(2, 'feather', 10, CLOUD), spill(2, 'pen', 2), spill(3, 'foam', 10, CLOUD), spill(3, 'cup', 1)], planter: [spill(1, 'leaf', 6), spill(2, 'leaf', 8), spill(3, 'bill', 5), spill(3, 'soil', 6)],
  mannequin: [spill(1, 'foam', 4, ['#fff0e6']), spill(2, 'rag', 3, ['#6a3c7c', '#4fc9ae']), spill(3, 'foam', 8, ['#fff0e6'])], cutout: [spill(1, 'glass', 3), spill(2, 'hat', 1), spill(3, 'mugShard', 5)], ladder: [spill(1, 'mugShard', 4, PINK), spill(2, 'folder', 3)],
  tree: [spill(1, 'folder', 5), spill(2, 'folder', 8), spill(2, 'paper', 5), spill(3, 'folder', 10)], statue: [spill(1, 'bolt', 5), spill(2, 'token', 8), spill(3, 'token', 10), spill(3, 'bill', 5)], turnstile: [spill(1, 'token', 3), spill(2, 'board', 4), spill(2, 'token', 6), spill(3, 'chip', 6)],
  pipe: [spill(1, 'glass', 6), spill(2, 'folder', 5), spill(2, 'paper', 8), spill(3, 'paper', 6)], liftdoor: [spill(2, 'bolt', 5), spill(3, 'bolt', 6)], board: [spill(1, 'cube', 8, PIXEL), spill(2, 'cube', 16, PIXEL), spill(3, 'board', 5)], chandelier: [spill(1, 'glass', 6), spill(2, 'glass', 8), spill(3, 'glass', 8)],
  tub: [spill(1, 'soil', 5), spill(1, 'leaf', 5), spill(2, 'soil', 8), spill(3, 'soil', 10), spill(3, 'leaf', 6)], neon: [spill(1, 'glass', 5, PINK), spill(2, 'glass', 8, PINK)], telly: [spill(1, 'glass', 5), spill(2, 'board', 4)], portrait: [spill(1, 'flake', 5, ['#ffc65a']), spill(3, 'bill', 6)],
});
