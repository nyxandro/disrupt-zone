/** Все предметы этажей HR. */
import type { Builder } from '../../../../world/props/build';
import type { PropSpec } from '../../../../world/props/spec';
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
