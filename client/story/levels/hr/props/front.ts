/** Вестибюль и приёмная: стойка, стулья, талоны, турникет, диван-облако, столбики, деревца, манекены. */
import { Builder, dynamic, instantiate } from '../../../../world/props/build';
import * as F from '../../../../world/props/forms';
import type { PropSpec } from '../../../../world/props/spec';
import { ratio, tagArt } from '../art';
import { BACK, C, X90, Z90, lit, neonSmile, papers, raw, ringForm, tag, tubeLight } from './kit';

/** Стойка-подкова: каннелюры, неоновая улыбка во всю длину, экраны и звонок. Лицо в +Z. */
const reception: PropSpec = { variants: 1, base: 0.62, make(b) {
  // Фасад дугой из лепестков.
  const n = 25, R = 5.2;
  for (let i = 0; i < n; i++) { const a = ((i / (n - 1)) - 0.5) * 1.3, x = Math.sin(a) * R, z = Math.cos(a) * R - R + 1.02, petal = () => { b.cyl(0.145, 0.145, 1.0, i % 2 ? C.pink : C.blush, x, 0.52, z, { seg: 10, c: 0.02 }); }; if (i % 5 === 2 || i % 5 === 4) b.as('part', petal, { at: i % 5 === 2 ? 2 : 3 }); else petal(); }
  for (const [y, c, h] of [[0.06, C.plum, 0.12], [1.06, C.white, 0.1]] as const) for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12 - 0.5) * 1.32, x = Math.sin(a) * R, z = Math.cos(a) * R - R + 0.86; b.box(0.6, h, 0.52, c, x, y, z, { r: [0, a, 0], c: 0.03, f: 'gloss' }); }
  b.as('part', () => tubeLight(b, Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 1.3; return [Math.sin(a) * (R + 0.16), 0.17, Math.cos(a) * (R + 0.16) - R + 1.02] as const; }), 0.022, C.neonMint, 2.2));
  b.as('loose', () => neonSmile(b, 0.62, 0, 0.6, 1.2, C.neon, 2.6));
  for (const s of [-1, 1]) { b.box(0.92, 1.0, 1.5, C.blush, s * 2.72, 0.5, -0.35, { c: 0.08 }); b.box(1.0, 0.1, 1.6, C.white, s * 2.72, 1.06, -0.35, { c: 0.04, f: 'gloss' }); raw(b, 0.94, 0.12, 1.5, C.plum, s * 2.72, 0.06, -0.35); }
  // Рабочее место: три экрана с кнопкой «отказать», звонок, конфеты с намёком.
  for (const [x, a] of [[-1.5, 0.25], [0.1, 0], [1.6, -0.25]] as const) b.as('loose', () => b.in(x, 1.11, 0.72, [0, a, 0], () => { b.cyl(0.1, 0.12, 0.02, C.steel, 0, 0.01, -0.06, { seg: 12 }); raw(b, 0.04, 0.12, 0.03, C.steel, 0, 0.07, -0.06); }));
  b.as('part', () => { b.box(0.96, 0.9 * ratio('bell') + 0.05, 0.16, C.plum, 0, 0.98, 1.21, { c: 0.03 }); tag(b, 'bell', 0.9, 0, 0.98, 1.293); });
  b.as('loose', () => { b.cyl(0.09, 0.1, 0.02, C.ink, 0.9, 1.12, 0.92, { seg: 14 }); b.add(F.turn([[0.075, 0], [0.07, 0.03], [0.045, 0.06], [0.001, 0.07]], 16), C.gold, 0.9, 1.13, 0.92, { f: 'metal' }); b.cyl(0.012, 0.012, 0.03, C.gold, 0.9, 1.21, 0.92, { seg: 8, f: 'metal' }); });
  b.as('loose', () => b.add(F.turn([[0.001, 0], [0.09, 0.01], [0.15, 0.07], [0.16, 0.1]], 16), C.mint, -0.8, 1.11, 0.92, { f: 'gloss' })); for (let i = 0; i < 9; i++) b.as('loose', () => b.puff(0.05, 0.035, 0.05, [C.hot, C.gold, C.teal][i % 3]!, -0.8 + Math.cos(i * 2.4) * 0.07, 1.17 + (i % 3) * 0.018, 0.92 + Math.sin(i * 2.4) * 0.07, { p: 2.4, seg: 1 }));
  b.as('loose', () => b.in(-2.72, 1.12, -0.2, [0, 0.5, 0], () => papers(b, 7, 0, 0.5, 3))); tag(b, 'deskNote', 1.3, 2.72, 0.62, 0.41);
  b.as('loose', () => b.in(2.72, 1.11, -0.5, [0, -0.7, 0], () => { b.cyl(0.13, 0.1, 0.24, C.teal, 0, 0.12, 0, { seg: 12 }); for (let i = 0; i < 7; i++) b.add(F.leaf(0.42, 0.1, 0.5), i % 2 ? C.leaf : C.leafDark, 0, 0.22, 0, { r: [-0.9, i * 0.9, 0], f: 'leaf' }); }));
} };

const seat = (b: Builder, x: number, c: string) => {
  // Ведёрко: спинка и сиденье одной скорлупой.
  b.puff(0.52, 0.13, 0.5, c, x, 0.42, 0.04, { p: 3.4, seg: 2, f: 'gloss' }); b.in(x, 0.68, -0.23, [-0.16, 0, 0], () => { b.puff(0.52, 0.5, 0.12, c, 0, 0, 0, { p: 3.4, seg: 2, f: 'gloss' }); b.box(0.36, 0.32, 0.03, C.blush, 0, 0, 0.055, { c: 0, f: 'soft' }); }); b.box(0.38, 0.03, 0.34, C.blush, x, 0.482, 0.06, { c: 0, f: 'soft' });
};
/** Ряд ожидания. 1 — в нём уже досидели, 2 — забыли вещи, 3 — заняли очередь. */
const chairs: PropSpec = { variants: 4, base: 0.6, make(b, v) {
  b.as('frame', () => { b.box(2.36, 0.07, 0.09, C.plum, 0, 0.31, -0.02, { c: 0.02 }); for (const x of [-0.92, 0.92]) { b.tube([[x, 0.03, 0.27], [x, 0.1, 0.1], [x, 0.31, -0.02], [x, 0.1, -0.14], [x, 0.03, -0.3]], 0.03, C.plum, { seg: 8, rad: 5 }); for (const z of [0.27, -0.3]) b.cyl(0.05, 0.05, 0.03, C.ink, x, 0.016, z, { seg: 6, c: 0 }); } }, { whole: true });
  // Сиденья слетают через одно, рама цела до последнего: иначе оставшиеся повисли бы.
  for (let i = 0; i < 4; i++) b.as('part', () => seat(b, -0.9 + i * 0.6, i % 2 ? C.mint : C.pink), { at: i % 2 ? 2 : 3 }); for (let i = 0; i < 5; i++) b.as('loose', () => b.box(0.035, 0.16, 0.34, C.white, -1.2 + i * 0.6, 0.56, 0.02, { c: 0 }));
  if (v === 1) skeleton(b, -0.3);
  if (v === 2) { b.as('loose', () => { b.box(0.34, 0.26, 0.12, C.plum, 0.9, 0.62, 0.02, { r: [-0.2, 0.2, 0], c: 0.03 }); b.tube([[0.8, 0.74, 0], [0.86, 0.84, 0], [0.96, 0.84, 0], [1.0, 0.74, 0]], 0.012, C.gold, { seg: 8, rad: 5 }); }); b.as('loose', () => { b.cyl(0.08, 0.06, 0.13, C.brass, -0.9, 0.56, 0.06, { seg: 10 }); b.puff(0.13, 0.3, 0.13, C.leaf, -0.9, 0.74, 0.06, { p: 2.4, seg: 3 }); b.puff(0.07, 0.13, 0.07, C.leaf, -0.82, 0.78, 0.06, { p: 2.4, seg: 2 }); }); }
  if (v === 3) { b.as('loose', () => { b.pic(0.3, 0.46, tagArt('ticket'), 0.3, 0.72, -0.155, { r: [-0.16, 0, 0] }); }); b.as('loose', () => papers(b, 4, 0.5, 0.3, 5, ['resume'])); }
} };
/** Соискатель, который дождался. */
function skeleton(b: Builder, x: number) {
  // Череп укатывается первым, кости сыплются вместе с сиденьем.
  const bone = '#fff6e2'; b.in(x, 0, 0, [0, 0, 0], () => {
    b.as('loose', () => { b.puff(0.22, 0.25, 0.23, bone, 0, 1.2, 0.03, { p: 2.5, seg: 3 }); b.box(0.14, 0.08, 0.13, bone, 0, 1.08, 0.08, { c: 0.02 }); for (const s of [-1, 1]) b.puff(0.065, 0.075, 0.04, C.ink, s * 0.05, 1.21, 0.135, { p: 2.2, seg: 2 }); raw(b, 0.02, 0.03, 0.02, C.ink, 0, 1.155, 0.145); for (let i = -2; i < 3; i++) raw(b, 0.006, 0.035, 0.01, C.ink, i * 0.022, 1.085, 0.146); });
    b.as('part', () => { b.cyl(0.022, 0.026, 0.5, bone, 0, 0.8, -0.06, { seg: 7 }); for (let i = 0; i < 5; i++) b.add(ringForm(0.12 - Math.abs(i - 1.5) * 0.012, 0.012, 10, 3), bone, 0, 0.72 + i * 0.062, 0, { r: [X90[0], 0, 0], s: [1, 0.7, 1] }); b.puff(0.24, 0.1, 0.16, bone, 0, 0.55, 0, { p: 2.6, seg: 2 }); });
    for (const s of [-1, 1]) { b.as('loose', () => b.tube([[s * 0.15, 0.97, -0.02], [s * 0.22, 0.76, 0.05], [s * 0.1, 0.62, 0.26]], 0.017, bone, { seg: 8, rad: 5 })); b.as('part', () => { b.tube([[s * 0.08, 0.53, 0.02], [s * 0.1, 0.54, 0.36], [s * 0.1, 0.3, 0.4], [s * 0.1, 0.04, 0.38]], 0.02, bone, { seg: 10, rad: 5 }); b.box(0.07, 0.03, 0.16, bone, s * 0.1, 0.02, 0.44, { c: 0.01 }); }); }
    // Галстук, талон и паутина терпения.
    b.as('part', () => { b.box(0.06, 0.2, 0.012, C.hot, 0, 0.9, 0.105, { c: 0.004 }); b.box(0.05, 0.05, 0.02, C.rose, 0, 1.0, 0.1, { c: 0.01 }); }); b.as('loose', () => { b.pic(0.13, 0.2, tagArt('ticket'), 0, 0.69, 0.28, { r: [-0.5, 0, 0] }); }); b.as('loose', () => tag(b, 'loser', 0.34, 0.03, 0.4, 0.42, [-0.35, 0, 0.07]));
  });
}

const ticket: PropSpec = { variants: 2, base: 0.62, shared: true, make(b, v) {
  b.plate(0.6, 0.08, 0.53, 0.1, C.plum, 0, 0.04, 0); b.puff(0.44, 1.1, 0.36, v ? C.mint : C.pink, 0, 0.62, 0, { p: 5, seg: 4, f: 'gloss' }); b.puff(0.6, 0.6, 0.5, C.white, 0, 1.3, 0, { p: 4, seg: 4, f: 'gloss' });
  b.in(0, 1.34, 0.235, [-0.06, 0, 0], () => b.as('door', () => { b.box(0.46, 0.36, 0.03, C.ink, 0, 0, 0, { c: 0.03 }); lit(b, v ? 'kiosk2' : 'kiosk', 0.4, 0, 0, 0.018); }, { inside: 'tech' })); tag(b, 'ticketHead', 0.34, 0, 0.93, 0.186); raw(b, 0.2, 0.02, 0.03, C.ink, 0, 0.72, 0.185);
  // Лента талонов свисает до пола и дальше.
  b.as('loose', () => { b.pic(0.12, 0.18, tagArt('ticket'), 0, 0.62, 0.2); b.pic(0.12, 0.18, tagArt('ticket'), 0, 0.44, 0.205); b.pic(0.12, 0.18, tagArt('ticket'), 0, 0.26, 0.21); b.pic(0.12, 0.18, tagArt('ticket'), 0.01, 0.1, 0.25, { r: [-0.6, 0, 0] }); });
  b.as('loose', () => b.lamp(F.puff(0.09, 0.09, 0.09, 2.2, 2), v ? C.neon : C.neonMint, 2.4, 0, 1.6, 0));
} };

const turnstile: PropSpec = { variants: 1, base: 0.6, shared: true, make(b) {
  b.box(0.46, 0.94, 1.6, C.white, 0, 0.5, 0, { c: 0.1, f: 'gloss' }); b.box(0.5, 0.09, 1.7, C.plum, 0, 0.045, 0, { c: 0.03 }); b.as('part', () => b.plate(0.5, 0.06, 1.7, 0.2, C.hot, 0, 1.0, 0, { f: 'gloss' }), { at: 3 }); b.box(0.48, 0.05, 1.5, C.pink, 0, 0.72, 0, { c: 0.02 });
  for (const s of [-1, 1]) { b.as('loose', () => b.lamp(F.box(0.012, 0.03, 1.4, 0), C.neonMint, 2, s * 0.236, 0.3, 0)); b.in(0, 0.62, s * 0.803, s > 0 ? [0, 0, 0] : BACK, () => b.as('door', () => { b.box(0.4, 0.62, 0.02, C.blush, 0, -0.03, 0.006, { c: 0 }); tag(b, 'turn', 0.36, 0, 0.12, 0.018); lit(b, 'turnA', 0.22, 0, -0.22, 0.018); }, { inside: 'tech' })); b.cyl(0.07, 0.07, 0.06, C.gold, s * 0.24, 0.8, 0.2, { r: Z90, seg: 14, f: 'metal' }); }
  for (const z of [0.5, -0.5]) b.as('loose', () => b.lamp(F.puff(0.14, 0.07, 0.14, 2.4, 2), C.neon, 2.4, 0, 1.05, z));
} };

/** Диван-облако: сидеть можно, вставать не хочется, поэтому на нём никого. */
const cloudSofa: PropSpec = { variants: 3, base: 0.6, make(b, v) {
  const c = [C.pink, C.mint, '#e04a86'][v]!, l = [C.blush, '#d6f7ec', '#ff9cc2'][v]!;
  // Каркас: днище и дощатая спинка, спрятанная в облаках. Подушки слетают раньше облаков.
  b.as('frame', () => { b.plate(2.3, 0.1, 0.96, 0.3, v === 2 ? C.gold : C.plum, 0, 0.09, 0); for (const s of [-1, 1]) for (const z of [-0.34, 0.34]) b.cyl(0.05, 0.035, 0.08, C.gold, s * 0.95, 0.04, z, { seg: 8, f: 'metal' }); for (const x of [-0.7, 0, 0.7]) raw(b, 0.12, 0.62, 0.05, C.brass, x, 0.42, -0.32); for (const y of [0.42, 0.64]) raw(b, 1.9, 0.09, 0.04, C.brass, 0, y, -0.32); }, { whole: true });
  for (const x of [-0.72, 0, 0.72]) b.as('part', () => b.puff(0.76, 0.34, 0.86, l, x, 0.32, 0.1, { p: 3, seg: 3, f: 'soft' }), { at: x ? 2 : 3 });
  for (const [x, y, r] of [[-1, 0.62, 0.42], [-0.6, 0.76, 0.5], [-0.05, 0.8, 0.56], [0.52, 0.75, 0.52], [1, 0.6, 0.42]] as const) b.as('part', () => b.puff(r * 1.25, r * 0.95 > 0.4 ? 0.42 : 0.38, 0.4, c, x, y - 0.03, -0.32, { p: 2.3, seg: 3, f: 'soft' }), { at: x < -0.8 || (x > 0 && x < 0.8) ? 2 : 3 });
  for (const s of [-1, 1]) b.as('part', () => b.puff(0.36, 0.5, 0.86, c, s * 1.07, 0.37, 0.08, { p: 2.6, seg: 3, f: 'soft' }), { at: s > 0 ? 2 : 3 }); b.as('loose', () => b.puff(0.3, 0.3, 0.12, C.gold, -0.6, 0.6, 0.02, { p: 2.8, seg: 2, r: [-0.3, 0.3, 0.2], f: 'soft' })); b.as('loose', () => b.puff(0.32, 0.3, 0.12, C.white, 0.66, 0.6, 0.0, { p: 2.8, seg: 2, r: [-0.3, -0.2, -0.1], f: 'soft' }));
} };

const post: PropSpec = { variants: 1, base: 0.6, make(b) { b.add(F.turn([[0.165, 0], [0.165, 0.025], [0.05, 0.07], [0.03, 0.1], [0.03, 0.98]], 12), C.gold, 0, 0, 0, { f: 'metal' }); b.as('part', () => b.cyl(0.058, 0.058, 0.24, C.hot, 0, 1.04, 0, { seg: 10, c: 0, f: 'gloss' })); b.as('loose', () => b.puff(0.12, 0.12, 0.12, C.gold, 0, 1.17, 0, { p: 2.1, seg: 2, f: 'metal' })); } };

/** Деревце-шар с улыбкой: пострижено по корпоративному стандарту. */
const planter: PropSpec = { variants: 3, base: 0.55, make(b, v) {
  const pot = [C.pink, C.white, C.gold][v]!; b.add(F.turn([[0.001, 0], [0.28, 0], [0.36, 0.3], [0.42, 0.6], [0.4, 0.68], [0.34, 0.68], [0.32, 0.6], [0.001, 0.58]], 20), pot, 0, 0, 0, { f: v === 2 ? 'metal' : 'gloss' }); b.as('part', () => b.add(ringForm(0.405, 0.025), C.plum, 0, 0.62, 0, { r: X90 }), { at: 3 }); b.cyl(0.33, 0.33, 0.02, '#6b3a3a', 0, 0.6, 0, { seg: 16 }); b.as('part', () => b.tube([[0, 0.6, 0], [0.03, 0.9, 0.02], [-0.02, 1.15, 0], [0, 1.4, 0]], 0.045, '#a8683a', { seg: 8, rad: 7 }), { at: 3 });
  const ball = (y: number, r: number) => { for (let i = 0; i < 26; i++) { const k = 1 - (2 * (i + 0.5)) / 26, a = i * 2.4, q = Math.sqrt(1 - k * k), z = Math.sin(a) * q; b.as('loose', () => b.puff(r * 0.72, r * 0.72, r * 0.72, i % 3 ? C.leaf : C.leafDark, Math.cos(a) * q * r * 0.72, y + k * r * 0.72, z * r * 0.72, { p: 2.2, seg: 1, r: [k, a, 0], f: 'soft' }), { at: i % 2 ? 1 : 2 }); } };
  ball(v === 1 ? 1.45 : 1.8, v === 1 ? 0.4 : 0.52); if (v === 1) ball(2.1, 0.27);
  if (v !== 1) b.as('loose', () => { for (const s of [-1, 1]) b.puff(0.1, 0.14, 0.06, C.ink, s * 0.17, 1.94, 0.46, { p: 2.2, seg: 2 }); b.tube([[-0.22, 1.76, 0.45], [-0.1, 1.64, 0.52], [0.1, 1.64, 0.52], [0.22, 1.76, 0.45]], 0.026, C.ink, { seg: 10, rad: 5 }); });
} };

/** Манекен «идеального кандидата»: лица нет, улыбка есть. Голова поворачивается вслед. */
const mannequin: PropSpec = { variants: 3, base: 0.6, make(b, v) {
  const suit = [C.plum, C.hot, C.teal][v]!, body = '#fff0e6'; b.as('frame', () => { b.cyl(0.3, 0.32, 0.05, C.ink, 0, 0.025, 0, { seg: 18 }); b.cyl(0.02, 0.02, 0.75, C.steel, 0.1, 0.4, -0.05, { seg: 8, f: 'metal' }); }, { whole: true });
  // Рука и голова, потом вторая рука, потом пиджак: штаны стоят до последнего.
  for (const s of [-1, 1]) b.as('frame', () => { b.add(F.turn([[0.05, 0.06], [0.06, 0.3], [0.075, 0.6], [0.095, 0.85]], 10), suit, s * 0.095, 0, 0); b.box(0.09, 0.06, 0.2, C.ink, s * 0.095, 0.08, 0.04, { c: 0.025 }); });
  b.as('part', () => { b.add(F.turn([[0.18, 0.82], [0.17, 0.95], [0.16, 1.08], [0.205, 1.25], [0.215, 1.38], [0.14, 1.45], [0.06, 1.47]], 16), suit, 0, 0, 0, { s: [1, 1, 0.66] }); b.box(0.12, 0.26, 0.02, C.white, 0, 1.33, 0.135, { c: 0.008, r: [-0.05, 0, 0] }); b.box(0.045, 0.22, 0.02, C.gold, 0, 1.3, 0.15, { c: 0.006 }); b.cyl(0.05, 0.06, 0.1, body, 0, 1.5, 0, { seg: 10 }); }, { at: 3 });
  for (const s of [-1, 1]) b.as(s > 0 ? 'loose' : 'part', () => { b.tube([[s * 0.21, 1.38, 0], [s * 0.29, 1.14, 0.02], [s * (v ? 0.2 : 0.27), 0.98, v ? 0.2 : 0.02]], 0.05, suit, { seg: 8, rad: 7 }); b.puff(0.08, 0.1, 0.06, body, s * (v ? 0.18 : 0.27), 0.93, v ? 0.24 : 0.03, { p: 2.3, seg: 2 }); });
  b.as('loose', () => tag(b, ['ideal', 'ideal2', 'ideal3'][v]!, 0.34, 0, 1.12, v ? 0.27 : 0.16, [-0.12, 0, 0.04]), { at: 2 });
}, live(group, _v, seed) {
  const h = new Builder(1.9, 0.9); h.puff(0.23, 0.29, 0.25, '#fff0e6', 0, 0, 0, { p: 2.3, seg: 4, f: 'gloss' }); h.tube([[-0.07, -0.045, 0.108], [-0.03, -0.075, 0.12], [0.03, -0.075, 0.12], [0.07, -0.045, 0.108]], 0.01, C.hot, { seg: 10, rad: 5 });
  const head = dynamic(instantiate(h.bake())); head.position.set(0, 1.67, 0); group.add(head);
  return (_dt, t) => { const k = Math.sin(t * 0.37 + seed * 2.1); head.rotation.y = Math.sign(k) * Math.min(1, Math.abs(k) * 3) * 0.8; head.rotation.z = Math.sin(t * 0.9 + seed) * 0.06; };
} };
export const FRONT = { reception, chairs, ticket, turnstile, cloudSofa, post, planter, mannequin };
