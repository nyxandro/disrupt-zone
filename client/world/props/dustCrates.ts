/** Ящики, бочки, мешки и леса: укрытия песчаного города. */
import * as THREE from 'three';
import { seeded, type Builder, type Region } from './build';
import { boardsArt, chip, plaque, planks, post, stencil, timber, upArrows, type Tone } from './dustArt';
import { block, bug, cat, dot, duck, dusty, fill, icon, line, onTick, paperMat, picture, rr, screenMat, server, skull, text, whole, type G } from './dustPaint';
import * as F from './forms';
import type { PropSpec } from './spec';

const Q = Math.PI / 2;
const STAMP = '#3a2010', STAMP_RED = '#b3241c';
type Face = (g: G) => void;
/** Грань ящика 320×320: доски, краска, песок понизу. */
const face = (key: string, tone: Tone, n: number, seed: number, paint: Face): Region => whole(paperMat(picture(`dust-crate-${key}-${tone}`, 320, 320, (g, w, h) => { planks(g, 0, 0, w, h, n, tone, seed); paint(g); dusty(g, w, h, 0.38, 0.62); }), 0.8));

// ───────────── Деревянные ящики ─────────────

const FACES: Record<string, Face> = {
  prod: (g) => { stencil(g, ['ХРУПКО:', 'ПРОД'], 34, 34, 252, 158, STAMP_RED); icon(g, 78, 244, 44, glassIcon(STAMP)); icon(g, 238, 244, 44, upArrows(STAMP)); },
  gpu: (g) => { stencil(g, ['GPU', 'inside'], 34, 28, 252, 172); icon(g, 160, 250, 48, chip(STAMP, STAMP, '#e2a861')); },
  june: (g) => { stencil(g, ['ДЖУНА', 'НЕ', 'КАНТОВАТЬ'], 34, 26, 252, 178); icon(g, 88, 254, 42, upArrows(STAMP_RED)); icon(g, 230, 252, 46, duck); },
  legacy: (g) => { stencil(g, ['ЛЕГАСИ', '2009 г.'], 34, 34, 252, 138); icon(g, 160, 240, 56, skull); },
  tokens: (g) => { stencil(g, ['ТОКЕНЫ', '1 000 000 шт', '(пусто)'], 34, 40, 252, 170); stencil(g, ['НЕТТО: 0 КГ'], 40, 232, 240, 44, STAMP_RED); },
  bugs: (g) => { stencil(g, ['ОТБОРНЫЕ', 'БАГИ'], 34, 30, 252, 140, STAMP_RED); icon(g, 100, 240, 50, bug, -0.4); icon(g, 220, 244, 42, bug, 0.6); },
  cat: (g) => { stencil(g, ['КОТ', 'ШРЁДИНГЕРА'], 34, 24, 252, 128); icon(g, 160, 226, 72, cat('#fff3df')); },
  budget: (g) => { stencil(g, ['БЮДЖЕТ', 'НА ИИ'], 34, 30, 252, 160); stencil(g, ['ВЫНЕСЕНО: ВСЁ'], 38, 216, 244, 52, STAMP_RED); },
};
const glassIcon = (c: string) => (g: G) => { line(g, [[-46, -84], [46, -84], [30, -4], [0, 16], [-30, -4]], c, 12, true, c); line(g, [[0, 10], [0, 78]], c, 16); line(g, [[-38, 82], [38, 82]], c, 16); line(g, [[-14, -84], [6, -58], [-10, -38]], '#e2a861', 8); };
/** Метки по углам грани с раскосом: сам раскос идёт из левого нижнего угла в правый верхний. */
const corners = (a: Face, b: Face): Face => (g) => { a(g); b(g); };
const TL: Record<string, Face> = { up: (g) => icon(g, 88, 88, 46, upArrows(STAMP)), glass: (g) => icon(g, 86, 90, 48, glassIcon(STAMP_RED)), n404: (g) => stencil(g, ['№404'], 26, 44, 136, 60), chip: (g) => icon(g, 88, 88, 46, chip(STAMP, STAMP, '#e2a861')) };
const BR: Record<string, Face> = { gpu: (g) => stencil(g, ['GPU'], 174, 226, 122, 62), prod: (g) => stencil(g, ['ПРОД'], 164, 230, 134, 56, STAMP_RED), it: (g) => stencil(g, ['IT', 'inside'], 190, 206, 104, 86), eco: (g) => stencil(g, ['ЭКО'], 176, 226, 118, 62) };

interface CrateLook { tone: Tone; frame: Tone; text: [string, string]; marks: [Face, Face] }
function crate(b: Builder, S: number, look: CrateLook, o: { p: number; t: number; n: number; seed: number; roof?: Face }) {
  const H = S / 2, { p, t, n, seed } = o, L = S - p * 1.6, y = H, inset = H - t * 0.72, { tone, frame } = look;
  const arts = [face(`mark${seed}a`, tone, n, seed, look.marks[0]), face(look.text[0], tone, n, seed + 1, FACES[look.text[0]]!), face(`mark${seed}b`, tone, n, seed + 2, look.marks[1]), face(look.text[1], tone, n, seed + 3, FACES[look.text[1]]!)];
  // Короб с товаром виден, когда слетит стенка; снаружи он закрыт досками.
  const core = inset - 0.014; b.as('frame', () => b.box(core * 2, S - t * 0.9 - 0.02, core * 2, '#8a5a30', 0, S / 2 - t * 0.2, 0, { c: 0, f: 'soft' }));
  for (let i = 0; i < 4; i++) b.in(0, 0, 0, [0, i * Q, 0], () => {
    b.as('door', () => { b.pic(L, L, arts[i]!, 0, y, inset); if (i % 2 === 0) timber(b, frame, (S - p * 2) * Math.SQRT2 + p * 0.2, p * 0.92, t, 0, y, H - t / 2 - 0.01, { r: [0, 0, Math.PI / 4], ends: false, c: 0.012 }); }, { inside: 'shelves' });
    for (const yy of [p / 2, S - p / 2]) b.as(yy > H ? 'part' : 'frame', () => timber(b, frame, S - p * 1.9, p, t, 0, yy, H - t / 2, { ends: false, c: 0.012 }), yy > H ? { at: i < 2 ? 2 : 3 } : {});
  });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.as('frame', () => post(b, frame, S, p, p, x * (H - p / 2), y, z * (H - p / 2), { c: 0.016 }));
  const R = S - t * 1.7; b.as('part', () => b.pic(R, R, face(`roof${seed}`, tone, n, seed + 4, o.roof ?? (() => {})), 0, S - t * 0.45, 0, { r: [-Q, 0, 0] }), { at: 3 });
}
const SMALL: CrateLook[] = [
  { tone: 'fresh', frame: 'worn', text: ['prod', 'gpu'], marks: [corners(TL.up!, BR.gpu!), corners(TL.glass!, BR.prod!)] },
  { tone: 'worn', frame: 'fresh', text: ['june', 'tokens'], marks: [corners(TL.n404!, BR.prod!), corners(TL.up!, BR.eco!)] },
  { tone: 'dark', frame: 'worn', text: ['legacy', 'bugs'], marks: [corners(TL.glass!, BR.it!), corners(TL.n404!, BR.gpu!)] },
  { tone: 'fresh', frame: 'dark', text: ['gpu', 'cat'], marks: [corners(TL.chip!, BR.it!), corners(TL.up!, BR.gpu!)] },
  { tone: 'worn', frame: 'dark', text: ['budget', 'prod'], marks: [corners(TL.up!, BR.eco!), corners(TL.chip!, BR.prod!)] },
];
const woodCrate: PropSpec = { variants: SMALL.length, base: 0.6, make: (b, v) => crate(b, 1.2, SMALL[v]!, { p: 0.14, t: 0.06, n: 5, seed: 11 + v * 10 }) };

Object.assign(FACES, {
  bigGpu: ((g) => { stencil(g, ['GPU INSIDE'], 36, 30, 248, 70); icon(g, 84, 196, 66, chip(STAMP, STAMP, '#e2a861')); stencil(g, ['брутто:', 'ипотека'], 160, 146, 144, 98, STAMP_RED); }) satisfies Face,
  bigDoshik: ((g) => { stencil(g, ['ЗАПАС ДЖУНА:', 'ДОШИК', '400 шт'], 36, 28, 248, 190); stencil(g, ['хватит до четверга'], 38, 232, 244, 42, STAMP_RED); }) satisfies Face,
  bigMono: ((g) => { stencil(g, ['МОНОЛИТ', 'часть 3 из 418'], 36, 34, 248, 130); stencil(g, ['НЕ СОБИРАТЬ', 'ОБРАТНО!'], 38, 186, 244, 92, STAMP_RED); }) satisfies Face,
  bigRush: ((g) => { stencil(g, ['RUSH', 'Б'], 36, 20, 248, 270, STAMP_RED); }) satisfies Face,
  bigProd: ((g) => { stencil(g, ['ХРУПКО:', 'ПРОД'], 36, 24, 248, 170, STAMP_RED); stencil(g, ['дышать запрещено'], 38, 224, 244, 48); }) satisfies Face,
  bigGpt: ((g) => { stencil(g, ['ИИ-КЛАСТЕР', '(4 калькулятора)'], 36, 30, 248, 124); icon(g, 160, 222, 56, server('#5a3a20')); }) satisfies Face,
});
const feet: Face = (g) => { stencil(g, ['СЮДА', 'НЕ ПРЫГАТЬ'], 30, 34, 260, 130, STAMP_RED); for (const [x, y, r] of [[130, 236, -0.15], [196, 224, 0.12]] as const) icon(g, x, y, 40, (k) => { k.fillStyle = 'rgba(70,45,25,.6)'; k.beginPath(); k.ellipse(0, -28, 34, 56, 0, 0, 7); k.fill(); k.beginPath(); k.ellipse(0, 62, 26, 26, 0, 0, 7); k.fill(); }, r); };
const BIG: CrateLook[] = [
  { tone: 'worn', frame: 'fresh', text: ['bigProd', 'bigGpu'], marks: [corners(TL.up!, BR.gpu!), corners(TL.glass!, BR.prod!)] },
  { tone: 'fresh', frame: 'worn', text: ['bigDoshik', 'bigRush'], marks: [corners(TL.n404!, BR.it!), corners(TL.up!, BR.eco!)] },
  { tone: 'dark', frame: 'worn', text: ['bigMono', 'bigGpt'], marks: [corners(TL.chip!, BR.gpu!), corners(TL.n404!, BR.prod!)] },
  { tone: 'worn', frame: 'dark', text: ['bigGpu', 'bigMono'], marks: [corners(TL.glass!, BR.it!), corners(TL.up!, BR.prod!)] },
];
const woodCrateBig: PropSpec = { variants: BIG.length, base: 0.6, make: (b, v) => crate(b, 1.9, BIG[v]!, { p: 0.19, t: 0.075, n: 7, seed: 71 + v * 10, roof: v % 2 ? undefined : feet }) };

// ───────────── Сервер в обрешётке ─────────────

/** Морда сервера: четыре кадра огоньков, листает их сдвиг общей текстуры. */
let ledFront: Region | undefined;
function leds(): Region {
  if (ledFront) return ledFront;
  const t = picture('dust-leds', 1024, 256, (g) => {
    const hue = ['#39ff6a', '#39ff6a', '#22d3ee', '#ffb020', '#ff3b47'];
    for (let f = 0; f < 4; f++) {
      g.save(); g.translate(f * 256, 0); fill(g, '#0b0d16', 0, 0, 256, 256); const put = seeded(5), on = seeded(f * 17 + 3);
      for (let r = 0; r < 5; r++) {
        const y = 6 + r * 50; rr(g, 6, y, 244, 44, 6, r === 2 ? '#3a1420' : '#23273a', '#454b69', 3);
        if (r === 2) { text(g, ['ТЕСТ? НЕТ', 'ЭТО ПРОД', 'ТЕСТ? НЕТ', 'ГОРИМ!'][f]!, 128, y + 24, { size: 32, max: 226, color: '#ffd23f' }); continue; }
        for (let i = 0; i < 6; i++) { rr(g, 14 + i * 20, y + 8, 15, 28, 3, '#12141f', '#525978', 2); }
        for (let i = 0; i < 12; i++) { const c = hue[Math.floor(put() * 5)]!, lit = on() > 0.4; dot(g, 146 + (i % 6) * 18, y + 14 + Math.floor(i / 6) * 17, 6, lit ? c : '#1a2030'); }
      }
      g.restore();
    }
  });
  onTick((time) => { t.offset.x = (Math.floor(time * 7) % 4) / 4; });
  return (ledFront = { mat: screenMat(t, 1.35), u0: 0.001, u1: 0.249, v0: 0.004, v1: 0.996 });
}
const DATA_SIGN = [
  () => plaque('data0', 320, 120, '#ffd23f', ['ПРОД. НЕ ПИНАТЬ'], '#1b1a2b', '#1b1a2b'),
  () => plaque('data1', 320, 120, '#fff3df', ['СЕРВЕР Б/У,', 'внутри песок'], '#b3241c', '#b3241c'),
  () => plaque('data2', 320, 120, '#1f49b8', ['ОБЛАКО', '(стационарное)'], '#ffffff', '#ffffff'),
];
const dataCrate: PropSpec = { variants: 3, base: 0.6, shared: true, make(b, v) {
  const tone = (['worn', 'fresh', 'grey'] as const)[v]!, frame = (['fresh', 'dark', 'worn'] as const)[v]!, W = 1.4, H = 1.65, D = 1.1;
  // Поддон
  b.as('frame', () => { for (const x of [-0.6, 0, 0.6]) timber(b, 'dark', D - 0.04, 0.09, 0.14, x, 0.045, 0, { r: [0, Q, 0] }); timber(b, tone, W, 0.05, 0.36, 0, 0.115, 0.36); timber(b, tone, W, 0.05, 0.36, 0, 0.115, -0.36); });
  // Стойка с огоньками сидит глубже обрешётки
  b.box(1.16, 1.36, 0.86, '#2f3350', 0, 0.83, -0.01, { c: 0.02 }); b.as('door', () => { b.pic(1.06, 1.26, leds(), 0, 0.83, 0.4215); for (const x of [-0.565, 0.565]) b.box(0.05, 1.32, 0.04, '#8f98b4', x, 0.83, 0.43, { f: 'metal', c: 0.008 }); }, { inside: 'tech' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.as(x * z > 0 ? 'frame' : 'part', () => post(b, frame, H - 0.14, 0.11, 0.11, x * (W / 2 - 0.055), 0.14 + (H - 0.14) / 2, z * (D / 2 - 0.055)), x * z > 0 ? {} : { at: 3 });
  for (const s of [-1, 1]) {
    for (const y of [0.24, H - 0.1]) timber(b, frame, W - 0.2, 0.12, 0.05, 0, y, s * (D / 2 - 0.03), { ends: false });
    b.in(s * (W / 2 - 0.045), 0.9, 0, [0, s * Q, 0], () => { b.pic(D - 0.2, 1.42, boardsArt(tone, 7, 21 + v, 192, 288), 0, 0, 0); timber(b, frame, 1.52, 0.1, 0.045, 0, 0, 0.02, { r: [0, 0, s * 0.98], ends: false }); });
  }
  b.pic(W - 0.2, 1.42, boardsArt(tone, 7, 25 + v, 256, 288), 0, 0.9, -(D / 2 - 0.05), { r: [0, Math.PI, 0] }); timber(b, frame, 1.62, 0.1, 0.045, 0, 0.9, -(D / 2 - 0.03), { r: [0, 0, 0.78], ends: false });
  timber(b, frame, W - 0.18, 0.11, 0.035, 0, 0.42, D / 2 - 0.045, { ends: false });
  for (const z of [-0.37, 0, 0.37]) b.as('part', () => timber(b, tone, W, 0.05, 0.345, 0, H - 0.025, z), { at: z > 0 ? 1 : z < 0 ? 3 : 2 });
  // Табличка прибита криво, как всё в этом стартапе
  b.as('part', () => b.in(-0.08, 0.42, D / 2 - 0.02, [0, 0, v === 1 ? -0.06 : 0.05], () => { b.box(0.86, 0.33, 0.016, '#6b4420', 0, 0, 0, { c: 0.004 }); b.pic(0.84, 0.315, DATA_SIGN[v]!(), 0, 0, 0.0095); }), { at: 1 });
  b.tube([[0.5, 0.22, -0.5], [0.62, 0.3, -0.53], [0.4, 0.5, -0.53], [0.2, 1.1, -0.53]], 0.016, '#ff6b35', { seg: 8, rad: 5 });
} };

// ───────────── Бочка ─────────────

const BARRELS: { bg: string; lo: string; band: string; ink: string; lines: string[]; pic?: (g: G) => void }[] = [
  { bg: '#d2603a', lo: '#8f3b20', band: '#ffd23f', ink: '#1b1a2b', lines: ['ДИЗЕЛЬ', 'для ИИ'] },
  { bg: '#3f8fc0', lo: '#2a5f8a', band: '#fff3df', ink: '#b3241c', lines: ['СЛЁЗЫ', 'ТИМЛИДА'] },
  { bg: '#8aa04a', lo: '#5a6d2c', band: '#1b1a2b', ink: '#ffd23f', lines: ['ТОКСИЧНО', 'как код-ревью'] },
  { bg: '#e0b23e', lo: '#a4761f', band: '#b3241c', ink: '#fff3df', lines: ['ЖИДКИЙ', 'ПИТОН'] },
];
const barrelArt = (v: number): Region => whole(paperMat(picture(`dust-barrel${v}`, 768, 256, (g, w, h) => {
  const { bg, lo, band, ink, lines } = BARRELS[v]!, rnd = seeded(v + 91);
  fill(g, bg, 0, 0, w, h); fill(g, band, 0, 82, w, 92);
  for (let i = 0; i < 3; i++) block(g, lines, 14 + i * 256, 86, 228, 84, { color: ink });
  // Ржавые подтёки от рёбер и дна
  for (let i = 0; i < 46; i++) { const x = rnd() * w, y = [0, 78, 172, 236][i % 4]!, l = 10 + rnd() * 34; g.globalAlpha = 0.35 + rnd() * 0.4; fill(g, i % 3 ? '#8a3f16' : '#5e2a10', x, y, 4 + rnd() * 9, l); }
  for (let i = 0; i < 12; i++) { g.globalAlpha = 0.4; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 8 + rnd() * 18, 5 + rnd() * 9, rnd() * 3, 0, 7); g.fillStyle = '#7a3512'; g.fill(); }
  g.globalAlpha = 0.5; fill(g, lo, 0, h - 20, w, 20); g.globalAlpha = 1; dusty(g, w, h, 0.5, 0.7);
}), 0.62));
const barrelForm = () => F.turn([[0.285, 0], [0.3, 0.02], [0.284, 0.06], [0.284, 0.27], [0.308, 0.295], [0.284, 0.32], [0.284, 0.6], [0.308, 0.625], [0.284, 0.65], [0.284, 0.86], [0.302, 0.89], [0.296, 0.915], [0.27, 0.915], [0.266, 0.885]], 16);
const barrelRust: PropSpec = { variants: BARRELS.length, base: 0.6, make(b, v) {
  const { bg, lo } = BARRELS[v]!;
  // Развёртка тела вращения идёт по номеру точки; пересчитываем её по высоте, иначе надпись смялась бы в рёбрах.
  b.art(F.form('dust-barrel', () => { const g = barrelForm().clone(), P = g.attributes.position!, U = g.attributes.uv!; for (let i = 0; i < P.count; i++) U.setY(i, Math.min(1, P.getY(i) / 0.915)); return g; }), barrelArt(v), 0, 0, 0, { r: [0, -1.047 + (v % 3 - 1) * 0.22, 0] });
  b.as('part', () => {
    b.cyl(0.272, 0.272, 0.02, lo, 0, 0.88, 0, { seg: 16, c: 0.004, f: 'metal' }); b.cyl(0.05, 0.05, 0.03, '#c9ccd6', 0.13, 0.9, 0.06, { seg: 8, f: 'metal' });
    if (v !== 1) b.cyl(0.025, 0.025, 0.025, '#c9ccd6', -0.15, 0.9, -0.08, { seg: 7, f: 'metal' }); else b.puff(0.4, 0.05, 0.36, '#e2bc7a', 0, 0.885, 0, { p: 2.4, seg: 2, f: 'soft' });
  }, { at: 1 });
  b.add(F.form('dust-barrel-foot', () => new THREE.CircleGeometry(0.31, 14)), bg, 0, 0.004, 0, { r: [-Q, 0, 0], f: 'soft', s: [0.94, 0.94, 1] });
} };

// ───────────── Мешки с песком ─────────────

/** Мешок: надутая коробка с прижатыми ушами по торцам. */
const bagForm = () => F.form('dust-bag', () => {
  const g = new THREE.BoxGeometry(2, 2, 2, 5, 2, 2), P = g.attributes.position!, v = new THREE.Vector3(), N = g.attributes.normal!;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), e = Math.abs(x) > 0.99, k = e ? 1 : 1 - Math.abs(x) ** 4 * 0.2, r = Math.hypot(y, z) || 1, m = Math.max(Math.abs(y), Math.abs(z)) || 1, round = 1 + (m / r - 1) * 0.55;
    P.setXYZ(i, x * 0.5, y * round * 0.5 * (e ? 0.42 : k), z * round * 0.5 * (e ? 0.78 : k));
    v.set(e ? x * 0.9 : x * 0.25, y, z).normalize(); N.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
});
const BAG = ['#dcb878', '#cda55f', '#e8c98d', '#c0985a'];
const sandbags: PropSpec = { variants: 3, base: 0.45, make(b, v) {
  const rnd = seeded(v * 5 + 7), bag = (x: number, y: number, z: number, l = 0.6, turn = 0, at: 0 | 1 | 2 | 3 = 0) => b.as(at ? 'part' : 'frame', () => b.add(bagForm(), BAG[Math.floor(rnd() * 4)]!, x, y, z, { f: 'soft', s: [l, 0.24, 0.345], r: [(rnd() - 0.5) * 0.08, turn + (rnd() - 0.5) * 0.08, (rnd() - 0.5) * 0.04] }), at ? { at } : {});
  for (const z of [-0.13, 0.13]) for (let i = 0; i < 3; i++) bag(-0.545 + i * 0.545, 0.126, z);
  for (const x of [-0.655, 0.655]) bag(x, 0.33, 0, 0.55, Q); for (const z of [-0.115, 0.115]) for (const x of [-0.245, 0.245]) bag(x, 0.33, z, 0.52);
  for (let i = 0; i < 3; i++) bag(-0.52 + i * 0.52, 0.53, (rnd() - 0.5) * 0.05, 0.57, 0, i === 1 ? 3 : 2);
  bag(-0.28, 0.726, 0, 0.58, 0, 2); bag(0.27, 0.726, 0.01, 0.58, 0.05, 1);
  if (v !== 1) b.as('loose', () => b.in(0.12, 0.31, 0.308, [0, 0, v ? 0.07 : -0.05], () => { timber(b, 'worn', 1.02, 0.3, 0.028, 0, 0, 0); b.pic(0.96, 0.25, v ? plaque('bags2', 384, 100, '#fff3df', ['деф со старта'], '#1f49b8') : plaque('bags0', 384, 100, '#ffd23f', ['SANDBOX, не прод!'], '#1b1a2b'), 0, 0, 0.0152); }));
} };

// ───────────── Леса ─────────────

const PIPE = ['#d9a13a', '#5f8fb8'];
const scaffold: PropSpec = { variants: 2, base: 0.55, make(b, v) {
  const c = PIPE[v]!, dark = '#7b8296', pipe = (p: [number, number, number], q: [number, number, number], r = 0.026, k = c) => b.tube([p, q], r, k, { seg: 1, rad: 6, f: 'metal' });
  // Стоят вечно: под ними бегают, а на них лазают. Слетают доски, крестовина и ведро.
  b.as('frame', () => {
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    b.cyl(0.036, 0.036, 2.45, c, x * 1.44, 1.225, z * 0.64, { seg: 9, f: 'metal' }); b.cyl(0.058, 0.058, 0.03, dark, x * 1.44, 0.015, z * 0.64, { seg: 9, f: 'metal' });
    for (const y of [0.42, 1.42, 2.38]) b.cyl(0.05, 0.05, 0.07, dark, x * 1.44, y, z * 0.64, { seg: 6, f: 'metal' });
  }
  for (const z of [-0.64, 0.64]) { pipe([-1.44, 2.38, z], [1.44, 2.38, z]); }
  for (const x of [-1.44, 1.44]) { for (const y of [0.42, 1.42, 2.38]) pipe([x, y, -0.64], [x, y, 0.64], 0.022); pipe([x, 0.42, -0.64], [x, 1.42, 0.64], 0.017, dark); }
  b.box(2.96, 0.11, 0.06, '#8b93a8', 0, 2.52, 0.6, { f: 'metal' }); b.box(2.96, 0.11, 0.06, '#8b93a8', 0, 2.52, -0.6, { f: 'metal' }); b.box(2.9, 0.05, 1.18, '#6b4a2a', 0, 2.55, 0, { c: 0, f: 'soft' });
  }, { whole: true });
  // Крест только сзади: спереди под лесами бегают
  b.as('part', () => pipe([-1.44, 0.42, -0.66], [1.44, 2.38, -0.66], 0.018, dark)); b.as('part', () => pipe([1.44, 0.42, -0.68], [-1.44, 2.38, -0.68], 0.018, dark), { at: 3 });
  // Настил
  const tones: Tone[] = ['worn', 'fresh', 'grey', 'worn', 'dark']; for (let i = 0; i < 5; i++) b.as('part', () => timber(b, tones[(i + v * 2) % 5]!, 2.97 - (i % 2) * 0.05, 0.06, 0.268, (i % 3 - 1) * 0.012, 2.67, -0.558 + i * 0.279, { c: 0.012 }), { at: ([2, 3, 1, 3, 2] as const)[i]! });
  b.as('loose', () => b.in(v ? -0.5 : 0.45, 2.5, 0.672, [0, 0, v ? 0.025 : -0.03], () => { b.box(1.36, 0.36, 0.02, '#5a3a1c', 0, 0, 0, { c: 0.004 }); b.pic(1.33, 0.34, v ? plaque('scaf1', 420, 108, '#d8402f', ['КОСТЫЛЬ НЕСУЩИЙ'], '#ffffff', '#ffffff') : plaque('scaf0', 420, 108, '#ffd23f', ['ОСТОРОЖНО: РЕФАКТОР'], '#1b1a2b', '#1b1a2b'), 0, 0, 0.012); }));
  // Ведро на верёвке сбоку, чтобы не цепляло головы
  b.as('loose', () => { b.tube([[1.2, 2.4, -0.58], [1.2, 1.98, -0.58]], 0.007, '#f0dcb0', { seg: 1, rad: 4 }); b.add(F.turn([[0, 0], [0.085, 0], [0.115, 0.2], [0.122, 0.205], [0.105, 0.2], [0.08, 0.03], [0, 0.03]], 10), '#8d97ad', 1.2, 1.72, -0.58, { f: 'metal' }); b.tube([[1.09, 1.92, -0.58], [1.2, 2.0, -0.58], [1.31, 1.92, -0.58]], 0.006, dark, { seg: 6, rad: 4 }); });
} };

export const DUST_CRATES = { woodCrate, woodCrateBig, dataCrate, barrelRust, sandbags, scaffold };
