/** Обжитость: архивные коробки, стремянка, тантамареска, ящик предложений с шредером, экраны с отчётами о счастье, кадки «зона роста». */
import type { PropSpec } from '../../../../world/props/spec';
import * as F from '../../../../world/props/forms';
import { BACK, C, X90, Z90, lit, neonSmile, papers, raw, ringForm, tag } from './kit';

const CARD = ['#e8b98a', '#d9a06c', '#f0c9a0'] as const;
/** Гора коробок с делами уволенных: крышки не сходятся. */
const boxes: PropSpec = { variants: 3, base: 0.55, make(b, v) {
  const one = (x: number, y: number, z: number, a: number, c: string, label: string, open = false) => b.in(x, y, z, [0, a, 0], () => {
    if (open) { b.as('loose', () => b.box(0.8, 0.12, 0.6, c, 0.1, 0.62, -0.3, { r: [-1.1, 0.1, 0], c: 0.02, f: 'soft' })); for (let i = 0; i < 6; i++) b.as('loose', () => b.box(0.62, 0.42, 0.02, i % 2 ? C.paper : [C.pink, C.mint, C.gold][i % 3]!, 0, 0.36 + (i % 3) * 0.03, -0.2 + i * 0.08, { r: [0.06 * (i - 2), 0, 0.03 * (i % 3 - 1)], c: 0 }), { at: i % 2 ? 1 : 2 }); } else b.as(y > 0 ? 'loose' : 'part', () => b.box(0.8, 0.13, 0.6, c, 0, 0.5, 0, { c: 0.025, f: 'soft' }), { at: y > 0 ? 1 : 2 });
    // Верхние коробки сваливаются целиком, нижние мнутся до последнего; под крышкой темно и пахнет увольнением.
    b.as(y > 0 ? 'part' : 'frame', () => { b.box(0.76, 0.5, 0.56, c, 0, 0.25, 0, { c: 0.02, f: 'soft' }); raw(b, 0.68, 0.012, 0.48, C.ink, 0, 0.5, 0); for (const s of [0, 1]) b.in(0, 0, 0, s ? BACK : [0, 0, 0], () => { tag(b, label, 0.5, 0, 0.27, 0.285); raw(b, 0.16, 0.045, 0.01, C.ink, 0, 0.42, 0.283); }); }, { at: y > 1 ? 2 : 3 }); });
  if (v === 0) { one(-0.42, 0, 0, 0.06, CARD[0], 'box0'); one(0.42, 0, 0.03, -0.09, CARD[1], 'box1'); one(-0.05, 0.57, 0, 0.18, CARD[2], 'box2', true); } else if (v === 1) { one(0, 0, 0, 0.1, CARD[1], 'box2'); one(0.04, 0.57, 0, -0.14, CARD[0], 'box0'); one(-0.02, 1.14, 0.02, 0.22, CARD[2], 'box1'); } else { one(-0.4, 0, 0, -0.2, CARD[2], 'box1', true); one(0.46, 0, 0.06, 0.3, CARD[0], 'box2'); papers(b, 6, 0.012, 1.5, 4); }
} };
/** Библиотечная лестница на роликах: до верхнего ящика «СОВЕСТЬ» никто не долез. */
const ladder: PropSpec = { variants: 1, base: 0.6, make(b) {
  // Ступеньки вылетают через две, стойки цельные: стоят голыми до последнего и падают.
  b.in(0, 0, 0.42, [-0.23, 0, 0], () => { for (const s of [-1, 1]) { b.as('frame', () => b.cyl(0.035, 0.035, 3.7, C.gold, s * 0.36, 1.9, 0, { seg: 8, f: 'metal' }), { whole: true }); b.as('part', () => b.cyl(0.09, 0.09, 0.05, C.ink, s * 0.4, 0.09, 0, { r: Z90, seg: 14 }), { at: 3 }); } for (let i = 0; i < 9; i++) b.as('loose', () => b.box(0.72, 0.045, 0.13, i % 2 ? C.pink : C.white, 0, 0.42 + i * 0.4, 0, { r: [0.23, 0, 0], c: 0.012 }), { at: i % 3 === 1 ? 1 : i % 3 === 0 ? 2 : 3 }); });
  b.cyl(0.03, 0.03, 0.95, C.gold, 0, 3.66, -0.44, { r: Z90, seg: 8, f: 'metal' }); b.as('loose', () => b.in(0.12, 2.92, -0.12, [0, 0.3, 0], () => { b.cyl(0.1, 0.085, 0.16, C.hot, 0, 0.08, 0, { seg: 14 }); b.add(ringForm(0.05, 0.014, 12, 5), C.hot, 0.12, 0.09, 0); })); b.as('loose', () => tag(b, 'loser', 0.4, 0, 1.7, 0.1, [-0.23, 0, 0.08]));
} };
/** Тантамареска: вставь лицо — и уволен. */
const cutout: PropSpec = { variants: 1, base: 0.7, make(b) {
  b.box(2.5, 2.3, 0.07, C.plum, 0, 1.3, 0, { c: 0.03 }); tag(b, 'cutout', 2.36, 0, 1.31, 0.038); for (const s of [-1, 1]) { b.add(F.sideProfile([[0.02, 0], [-0.75, 0], [-0.7, 0.08], [-0.04, 1.5], [0.02, 1.5]], 0.08), C.gold, s * 0.95, 0, -0.03, { f: 'metal' }); b.cyl(0.06, 0.08, 0.1, C.ink, s * 1.05, 0.05, 0.08, { seg: 12 }); }
  for (const s of [-1, 1]) { b.as('loose', () => b.lamp(F.box(0.04, 2.28, 0.04, 0), C.neon, 2.2, s * 1.21, 1.3, 0.05)); b.as('loose', () => b.lamp(F.box(2.46, 0.04, 0.04, 0), C.neon, 2.2, 0, 1.3 + s * 1.12, 0.05)); }
  b.as('part', () => b.in(1.75, 0, 0.55, [0, -0.6, 0], () => { for (let i = 0; i < 3; i++) b.tube([[0, 1.1, 0], [Math.cos(i * 2.09) * 0.32, 0.02, Math.sin(i * 2.09) * 0.32]], 0.018, C.ink, { seg: 2, rad: 5 }); b.box(0.24, 0.17, 0.14, C.ink, 0, 1.2, 0, { c: 0.02 }); b.cyl(0.06, 0.06, 0.1, C.steel, 0, 1.2, 0.1, { r: X90, seg: 14, f: 'metal' }); b.lamp(F.puff(0.05, 0.05, 0.04, 2.2, 1), C.neon, 2.6, 0.08, 1.26, 0.075); }));
} };
/** Жалобы принимают мгновенно: щель ведёт в шредер. */
const inboxProp: PropSpec = { variants: 2, base: 0.6, make(b, v) {
  const c = v ? C.mint : C.pink; b.box(0.72, 1.32, 0.52, c, 0, 0.74, 0, { c: 0.07, f: 'gloss' }); b.box(0.78, 0.1, 0.58, C.plum, 0, 0.05, 0, { c: 0.03 }); b.box(0.66, 0.06, 0.46, C.white, 0, 1.42, 0, { c: 0.02 }); raw(b, 0.46, 0.03, 0.012, C.ink, 0, 1.16, 0.262); b.as('door', () => { b.box(0.64, 0.5, 0.016, C.blush, 0, 0.88, 0.264, { c: 0 }); tag(b, 'gripe', 0.6, 0, 0.9, 0.2735); }, { inside: 'tech' }); b.as('loose', () => tag(b, 'resume', 0.3, 0.04, 1.34, 0.21, [-0.18, 0, 0.1]));
  raw(b, 0.52, 0.26, 0.02, C.ink, 0, 0.36, 0.255); for (let i = 0; i < 15; i++) b.as('loose', () => b.box(0.02, 0.3 + (i % 4) * 0.05, 0.012, i % 3 ? C.paper : C.blush, -0.22 + i * 0.031, 0.2 - (i % 3) * 0.02, 0.29 + (i % 2) * 0.03, { r: [0.25 + (i % 3) * 0.1, 0, (i % 5 - 2) * 0.05], c: 0 }), { at: i % 2 ? 1 : 2 }); b.as('loose', () => neonSmile(b, 0.14, 0, 0.6, 0.27, v ? C.neon : C.neonMint, 2));
} };
/** Экран внутренней пропаганды. */
const telly: PropSpec = { variants: 4, base: 1, make(b, v) { b.box(2.7, 1.62, 0.12, C.ink, 0, 0.81, 0.08, { c: 0.05 }); lit(b, `tv${v}`, 2.5, 0, 0.81, 0.143); b.box(2.76, 0.05, 0.16, C.gold, 0, 1.63, 0.08, { c: 0.01, f: 'metal' }); for (const s of [-1, 1]) b.cyl(0.05, 0.05, 0.08, C.gold, s * 1.1, 0.81, 0.02, { r: X90, seg: 8 }); } };
/** Кадка атриума: сама она — блок карты, а это её наряд: рейки, неон, вывеска и лианы через край. variant — длина: 0 — 8.6, 1 — 10.6, 2 — 3.6 м. */
const tub: PropSpec = { variants: 3, base: 0.6, make(b, v) {
  const L = [8.6, 10.6, 3.6][v]!, H = 2.5, n = Math.round(L / 0.42);
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) { const z = -L / 2 + (i + 0.5) * (L / n); b.as(i % 3 === 1 ? 'part' : 'frame', () => b.box(0.06, H - 0.5, L / n - 0.09, i % 2 ? C.pink : C.blush, s * 1.13, H / 2, z, { c: 0.02, f: 'gloss' }), { at: i % 2 ? 2 : 3 }); }
    b.box(0.1, 0.24, L + 0.16, C.plum, s * 1.13, 0.12, 0, { c: 0.02 }); b.box(0.16, 0.2, L + 0.2, C.gold, s * 1.12, H - 0.1, 0, { c: 0.04, f: 'metal' }); b.as('part', () => b.lamp(F.box(0.04, 0.04, L, 0), C.neonMint, 2.2, s * 1.19, 0.3, 0));
    b.in(s * 1.18, 1.35, 0, [0, (s * Math.PI) / 2, 0], () => b.as('part', () => { b.box(Math.min(3.2, L - 0.4), 0.86, 0.06, C.plum, 0, 0, 0, { c: 0.05 }); tag(b, 'growth', Math.min(3, L - 0.6), 0, 0, 0.035); }));
    for (let i = 0; i < n; i++) { const z = -L / 2 + 0.3 + ((i * 0.618) % 1) * (L - 0.6); b.add(F.leaf(0.5 + (i % 4) * 0.22, 0.24, 1.15), i % 3 ? C.leaf : C.leafDark, s * 1.02, H + 0.1, z, { r: [0.2, s * (Math.PI / 2) + (i % 5 - 2) * 0.22, 0], f: 'leaf' }); }
  }
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) b.box(2.2 / 5 - 0.06, H - 0.5, 0.06, i % 2 ? C.pink : C.blush, -0.88 + i * 0.44, H / 2, s * (L / 2 + 0.03), { c: 0.02, f: 'gloss' }); b.box(2.4, 0.2, 0.16, C.gold, 0, H - 0.1, s * (L / 2 + 0.02), { c: 0.04, f: 'metal' }); b.box(2.36, 0.24, 0.1, C.plum, 0, 0.12, s * (L / 2 + 0.03), { c: 0.02 }); b.in(0, 1.35, s * (L / 2 + 0.07), s > 0 ? [0, 0, 0] : BACK, () => b.as('loose', () => neonSmile(b, 0.5, 0, 0, 0.02, C.neon, 2.3))); }
} };
export const EXTRA: Record<string, PropSpec> = { boxes, ladder, cutout, inbox: inboxProp, telly, tub };
