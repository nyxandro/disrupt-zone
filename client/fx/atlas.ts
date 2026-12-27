/** Атлас частиц: всё, что летает, светится и всплывает. Белые рисунки красятся цветом частицы. */
import * as THREE from 'three';
import { FONT, INK, TAU, blobPath, hand, inked, packAtlas, radial, seeded, starPath, word, type AtlasOut, type G, type Sprite } from './draw';
import { CHIP_SPRITES } from './chipArt';
import { coffeeGlob, coffeeJet, coffeeSplat } from './coffeeArt';
import { drawGenArt } from './genart';
import { banStamp, shoeHot, shoeMask } from './shoeArt';

const S = 128;
const sq = (draw: (g: G, w: number, h: number) => void): Sprite => [S, S, draw];
const W = '#ffffff';

const puff = (seed: number): Sprite => sq((g) => {
  const r = seeded(seed);
  const lobes = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU + r(); return [64 + Math.cos(a) * 26, 64 + Math.sin(a) * 24, 20 + r() * 12] as const; });
  for (const [x, y, k] of lobes) radial(g, x, y, k + 7, [[0, 'rgba(226,229,240,.95)'], [0.72, 'rgba(212,216,232,.8)'], [1, 'rgba(212,216,232,0)']]);
  radial(g, 64, 64, 40, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(230,232,245,.4)']]);
  for (const [x, y, k] of lobes) radial(g, x - 5, y - 8, k * 0.8, [[0, 'rgba(255,255,255,.95)'], [0.6, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
});

const glyph = (t: string, scale = 0.86): Sprite => [96, S, (g, w, h) => {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.font = `900 ${h * scale}px ${FONT}`;
  const k = Math.min(1, (w * 0.8) / g.measureText(t).width);
  g.translate(w / 2, h * 0.54); g.scale(k, 1);
  g.lineWidth = 20; g.strokeStyle = INK; g.strokeText(t, 0, 0);
  g.fillStyle = W; g.fillText(t, 0, 0);
}];
const mono = (t: string): Sprite => sq((g) => {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${t.length > 1 ? 74 : 112}px "Courier New", monospace`;
  g.shadowColor = W; g.shadowBlur = 14; g.fillStyle = W;
  g.fillText(t, 64, 68); g.fillText(t, 64, 68);
});
const say = (t: string, fill: string, w = 384, tilt = 0): Sprite => [w, 96, (g, cw, ch) => word(g, cw, ch, t, fill, tilt)];

const face = (draw: (g: G) => void, body = '#ffd23f'): Sprite => sq((g) => {
  g.beginPath(); g.arc(64, 64, 50, 0, TAU);
  const gr = g.createRadialGradient(48, 42, 6, 64, 64, 54); gr.addColorStop(0, '#fff2a8'); gr.addColorStop(0.45, body); gr.addColorStop(1, '#ff9f1c');
  inked(g, gr, 9);
  g.strokeStyle = g.fillStyle = INK; g.lineWidth = 7; g.lineCap = 'round';
  draw(g);
});
const spiral = (g: G, x: number, y: number, r: number) => {
  g.beginPath();
  for (let i = 0; i <= 40; i++) { const a = i * 0.36, k = (r * i) / 40; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  g.lineWidth = 5; g.stroke();
};

const keycap = (t: string, color: string): Sprite => sq((g) => {
  g.beginPath(); g.roundRect(14, 14, 100, 100, 20); inked(g, '#c9c3b6', 9);
  g.beginPath(); g.roundRect(24, 17, 80, 78, 15); g.fillStyle = color; g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.roundRect(30, 21, 68, 14, 7); g.fill();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${t.length > 1 ? 30 : 54}px ${FONT}`; g.fillText(t, 64, 60);
});

const SPRITES = {
  // свет и линии
  soft: sq((g) => radial(g, 64, 64, 62, [[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,255,255,.72)'], [0.45, 'rgba(255,255,255,.26)'], [0.75, 'rgba(255,255,255,.06)'], [1, 'rgba(255,255,255,0)']])),
  core: sq((g) => radial(g, 64, 64, 60, [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,1)'], [0.62, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']])),
  flare: sq((g) => {
    radial(g, 64, 64, 34, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]);
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(64, 64); g.rotate((i * Math.PI) / 4); g.scale(1, i % 2 ? 0.05 : 0.085);
      radial(g, 0, 0, i % 2 ? 40 : 62, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]);
      g.restore();
    }
  }),
  bang: [256, 256, (g) => {
    const r = seeded(7);
    g.filter = 'blur(3px)'; starPath(g, 128, 128, 11, 122, 58, 0, r); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
    g.filter = 'none'; starPath(g, 128, 128, 10, 92, 40, 0.2, r); g.fillStyle = W; g.fill();
  }],
  streak: [256, 32, (g, w, h) => {
    const im = g.createLinearGradient(0, 0, w, 0); im.addColorStop(0, 'rgba(255,255,255,0)'); im.addColorStop(0.6, 'rgba(255,255,255,.6)'); im.addColorStop(0.92, W); im.addColorStop(1, 'rgba(255,255,255,0)');
    g.filter = 'blur(3px)'; g.fillStyle = im; g.beginPath(); g.moveTo(4, h / 2); g.lineTo(w * 0.86, 5); g.lineTo(w - 6, h / 2); g.lineTo(w * 0.86, h - 5); g.fill();
    g.filter = 'none'; g.beginPath(); g.moveTo(40, h / 2); g.lineTo(w * 0.88, 11); g.lineTo(w - 10, h / 2); g.lineTo(w * 0.88, h - 11); g.fill();
  }],
  beam: [64, 64, (g, w, h) => {
    const im = g.createLinearGradient(0, 0, 0, h);
    for (const [k, a] of [[0, 0], [0.25, 0.14], [0.4, 0.75], [0.5, 1], [0.6, 0.75], [0.75, 0.14], [1, 0]]) im.addColorStop(k, `rgba(255,255,255,${a})`);
    g.fillStyle = im; g.fillRect(0, 0, w, h);
  }],
  bolt: [512, 64, (g, w, h) => {
    for (const [lw, a, b] of [[13, 0.25, 5], [5, 0.9, 0]] as const) {
      const rr = seeded(33); g.filter = b ? `blur(${b}px)` : 'none';
      g.beginPath(); g.moveTo(0, h / 2);
      for (let i = 1; i < 17; i++) g.lineTo((i / 17) * w, h / 2 + (rr() - 0.5) * h * 0.72);
      g.lineTo(w, h / 2); g.lineWidth = lw; g.strokeStyle = `rgba(255,255,255,${a})`; g.lineJoin = 'miter'; g.stroke();
    }
    g.filter = 'none';
  }],
  ring: [256, 256, (g) => { g.filter = 'blur(2px)'; g.lineWidth = 9; g.strokeStyle = W; g.beginPath(); g.arc(128, 128, 114, 0, TAU); g.stroke(); }],
  shock: [256, 256, (g) => {
    radial(g, 128, 128, 124, [[0, 'rgba(255,255,255,0)'], [0.55, 'rgba(255,255,255,.04)'], [0.84, 'rgba(255,255,255,.45)'], [0.93, 'rgba(255,255,255,1)'], [0.97, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]);
  }],
  pixel: [32, 32, (g, w, h) => { g.fillStyle = W; g.fillRect(3, 3, w - 6, h - 6); }],
  noise: sq((g) => {
    const r = seeded(99);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { if (r() < 0.38) continue; g.fillStyle = `hsl(${r() * 360},95%,${45 + r() * 40}%)`; g.fillRect(x * 16, y * 16, 16, 16); }
  }),
  // дым и вода
  puff0: puff(3), puff1: puff(17), puff2: puff(51),
  wisp: sq((g) => {
    g.filter = 'blur(6px)'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineCap = 'round';
    g.lineWidth = 15; g.beginPath(); g.moveTo(64, 112); g.bezierCurveTo(18, 88, 108, 62, 62, 16); g.stroke();
  }),
  drop: sq((g) => {
    g.beginPath(); g.arc(64, 64, 42, 0, TAU); const gr = g.createRadialGradient(54, 48, 4, 64, 64, 44);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(236,240,255,.92)'); gr.addColorStop(1, 'rgba(150,165,205,.95)'); g.fillStyle = gr; g.fill();
    radial(g, 49, 46, 12, [[0, W], [0.7, W], [1, 'rgba(255,255,255,0)']]);
  }),
  splash: sq((g) => {
    const r = seeded(12); g.fillStyle = 'rgba(255,255,255,.92)';
    blobPath(g, 64, 64, 34, 9, 0.35, r); g.fill();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + r() * 0.3, d = 36 + r() * 20; g.beginPath(); g.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 8 - (d - 36) * 0.2, 3.6, a, 0, TAU); g.fill(); }
    radial(g, 56, 54, 26, [[0, W], [1, 'rgba(255,255,255,0)']]);
  }),
  bubble: sq((g) => {
    radial(g, 64, 64, 56, [[0, 'rgba(255,255,255,.05)'], [0.7, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,.5)']]);
    const c = g.createConicGradient(0.6, 64, 64); ['#ff4fa3', '#ffd23f', '#7cff5b', '#22d3ee', '#7b3ff2', '#ff4fa3'].forEach((v, i) => c.addColorStop(i / 5, v));
    g.lineWidth = 11; g.strokeStyle = c; g.beginPath(); g.arc(64, 64, 50, 0, TAU); g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(64, 64, 56, 0, TAU); g.stroke();
    g.save(); g.translate(44, 42); g.rotate(-0.7); g.scale(1, 0.5); radial(g, 0, 0, 15, [[0, W], [0.7, W], [1, 'rgba(255,255,255,0)']]); g.restore();
  }),
  splat: [256, 256, (g, w) => coffeeSplat(g, w, 19)], glob0: coffeeGlob(4), glob1: coffeeGlob(31), jet: coffeeJet,
  // мультяшные мелочи
  star: sq((g) => { starPath(g, 64, 67, 5, 54, 25); const l = g.createLinearGradient(0, 10, 0, 118); l.addColorStop(0, '#fff8c4'); l.addColorStop(0.5, '#ffd23f'); l.addColorStop(1, '#ff8a1c'); inked(g, l, 11); }),
  coin: sq((g) => {
    g.beginPath(); g.arc(64, 64, 48, 0, TAU); const l = g.createLinearGradient(20, 14, 108, 114); l.addColorStop(0, '#fff3a0'); l.addColorStop(0.5, '#ffc21a'); l.addColorStop(1, '#e07b00'); inked(g, l, 9, '#7a3d00');
    g.lineWidth = 5; g.strokeStyle = 'rgba(150,78,0,.75)'; g.beginPath(); g.arc(64, 64, 36, 0, TAU); g.stroke();
    g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#8a4700'; g.fillText('Т', 64, 68); g.fillStyle = '#fffbd6'; g.fillText('Т', 62, 65);
  }),
  dizzy: face((g) => { spiral(g, 44, 54, 15); spiral(g, 84, 54, 15); g.lineWidth = 7; g.beginPath(); g.moveTo(40, 90); g.quadraticCurveTo(52, 78, 64, 90); g.quadraticCurveTo(76, 102, 88, 88); g.stroke(); }),
  wow: face((g) => { g.fillStyle = W; for (const x of [44, 84]) { g.beginPath(); g.arc(x, 50, 15, 0, TAU); g.fill(); g.stroke(); } g.fillStyle = INK; for (const x of [46, 80]) { g.beginPath(); g.arc(x, 52, 5, 0, TAU); g.fill(); } g.beginPath(); g.ellipse(64, 90, 12, 16, 0, 0, TAU); g.fill(); }, '#ff8ad0'),
  smug: face((g) => { for (const x of [44, 84]) { g.beginPath(); g.moveTo(x - 14, 50); g.lineTo(x + 13, 50); g.stroke(); g.beginPath(); g.arc(x + 4, 55, 6, 0, TAU); g.fill(); } g.beginPath(); g.moveTo(42, 84); g.quadraticCurveTo(72, 100, 92, 74); g.stroke(); }, '#7cff5b'),
  eye: sq((g) => {
    g.beginPath(); g.arc(64, 64, 48, 0, TAU); inked(g, W, 9); radial(g, 70, 64, 25, [[0, '#22d3ee'], [0.8, '#3d7bff'], [1, '#1c3fae']]); radial(g, 72, 64, 12, [[0, INK], [0.95, INK], [1, 'rgba(0,0,0,0)']]);
    g.fillStyle = W; g.beginPath(); g.arc(64, 54, 7, 0, TAU); g.fill();
  }),
  mushroom: sq((g) => {
    g.beginPath(); g.roundRect(46, 58, 36, 54, 16); inked(g, '#fff3df', 9);
    g.beginPath(); g.moveTo(12, 68); g.bezierCurveTo(14, 2, 114, 2, 116, 68); g.quadraticCurveTo(64, 80, 12, 68); g.closePath(); inked(g, '#ff3b47', 9);
    g.fillStyle = W; for (const [x, y, r] of [[40, 44, 9], [68, 30, 11], [94, 52, 8]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  }),
  anger: sq((g) => {
    g.lineWidth = 17; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [lw, c] of [[24, INK], [13, '#ff2e3f']] as const) { g.lineWidth = lw; g.strokeStyle = c; for (let i = 0; i < 4; i++) { g.save(); g.translate(64, 64); g.rotate((i * Math.PI) / 2 + 0.2); g.beginPath(); g.moveTo(12, -46); g.quadraticCurveTo(13, -13, 46, -12); g.stroke(); g.restore(); } }
  }),
  flame: sq((g) => {
    const f = (k: number, c: string, line: number) => { g.save(); g.translate(64, 114); g.scale(k, k); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-58, -8, -38, -58, -20, -66); g.bezierCurveTo(-18, -44, -6, -52, 4, -104); g.bezierCurveTo(14, -70, 48, -54, 38, -20); g.bezierCurveTo(32, -4, 16, 0, 0, 0); g.closePath(); if (line) inked(g, c, line); else { g.fillStyle = c; g.fill(); } g.restore(); };
    f(1, '#ff3b2f', 9); f(0.72, '#ff9a1f', 0); f(0.42, '#fff2a8', 0);
  }),
  skull: sq((g) => {
    g.beginPath(); g.moveTo(64, 10); g.bezierCurveTo(116, 10, 122, 66, 98, 82); g.lineTo(96, 108); g.lineTo(32, 108); g.lineTo(30, 82); g.bezierCurveTo(6, 66, 12, 10, 64, 10); g.closePath(); inked(g, '#fff8ea', 10);
    g.fillStyle = INK; for (const x of [43, 85]) { g.save(); g.translate(x, 58); g.rotate(0.785); g.fillRect(-14, -4, 28, 8); g.fillRect(-4, -14, 8, 28); g.restore(); }
    g.beginPath(); g.moveTo(64, 72); g.lineTo(56, 84); g.lineTo(72, 84); g.fill(); for (const x of [50, 64, 78]) g.fillRect(x - 2, 94, 4, 16);
  }),
  hand6: [160, 160, (g) => hand(g, 80, 108, 36, 6, '#ffc9a3', 5)],
  hand8: [160, 160, (g) => hand(g, 80, 104, 34, 8, '#ffb3d1', 5)],
  finger: [64, S, (g) => {
    g.beginPath(); g.roundRect(14, 12, 36, 102, 18); inked(g, '#ffc9a3', 9);
    g.fillStyle = '#ffe9dc'; g.beginPath(); g.roundRect(21, 16, 22, 25, 11); g.fill(); g.strokeStyle = 'rgba(150,70,40,.7)'; g.lineWidth = 4;
    for (const y of [58, 64, 88]) { g.beginPath(); g.moveTo(22, y); g.quadraticCurveTo(32, y + 5, 42, y); g.stroke(); }
  }],
  fly: [64, 64, (g) => {
    g.fillStyle = 'rgba(215,235,255,.85)'; g.strokeStyle = INK; g.lineWidth = 2.5; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(32 + s * 13, 25, 14, 7, s * -0.6, 0, TAU); g.fill(); g.stroke(); }
    g.fillStyle = '#26352c'; g.beginPath(); g.ellipse(32, 38, 9, 14, 0, 0, TAU); g.fill(); g.fillStyle = '#ff3b47'; for (const x of [27, 37]) { g.beginPath(); g.arc(x, 24, 5, 0, TAU); g.fill(); }
  }],
  shard: sq((g) => { g.beginPath(); g.moveTo(22, 14); g.lineTo(108, 46); g.lineTo(44, 116); g.closePath(); const l = g.createLinearGradient(20, 10, 90, 110); l.addColorStop(0, W); l.addColorStop(0.45, 'rgba(190,235,255,.55)'); l.addColorStop(0.55, 'rgba(255,255,255,.95)'); l.addColorStop(1, 'rgba(150,215,245,.5)'); g.fillStyle = l; g.fill(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; g.stroke(); }),
  chunk: [64, 64, (g) => { const r = seeded(5); starPath(g, 32, 32, 4, 28, 22, 0.4, r); const l = g.createLinearGradient(0, 0, 50, 64); l.addColorStop(0, W); l.addColorStop(1, '#9c98ae'); g.fillStyle = l; g.fill(); }],
  paper: [64, 32, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, W); l.addColorStop(0.5, '#dcdce6'); l.addColorStop(1, W); g.fillStyle = l; g.fillRect(3, 3, w - 6, h - 6); }],
  hex: sq((g) => { starPath(g, 64, 64, 3, 54, 54, 0); g.lineWidth = 8; g.strokeStyle = W; g.lineJoin = 'round'; g.stroke(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(); }),
  check: sq((g) => { g.beginPath(); g.roundRect(14, 14, 100, 100, 16); inked(g, '#ffffff', 9, '#2f6fed'); g.beginPath(); g.moveTo(34, 66); g.lineTo(56, 88); g.lineTo(96, 38); g.lineWidth = 17; g.strokeStyle = '#19b866'; g.lineJoin = g.lineCap = 'round'; g.stroke(); }),
  tile: sq((g) => { g.fillStyle = '#3d7bff'; g.fillRect(8, 8, 112, 112); g.fillStyle = W; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) g.fillRect(16 + x * 33, 16 + y * 33, 29, 29); }),
  keyF: keycap('F', '#fff3df'), keyU: keycap('Ы', '#7cff5b'), keyEsc: keycap('Esc', '#ff6b35'), keyW: keycap('W', '#22d3ee'),
  b0: mono('0'), b1: mono('1'), bFF: mono('FF'), bNaN: mono('NaN'),
  // цифры урона
  d0: glyph('0'), d1: glyph('1'), d2: glyph('2'), d3: glyph('3'), d4: glyph('4'), d5: glyph('5'), d6: glyph('6'), d7: glyph('7'), d8: glyph('8'), d9: glyph('9'), dBang: glyph('!'),
  // бред и комиксные выкрики
  wFact: say('ФАКТ!', '#ff4fa3'), wSource: say('источник: я', '#7b3ff2', 512), wSure: say('100% уверен', '#10a37f', 512), wAgi: say('AGI!!!', '#22d3ee'), wGreat: say('отличный вопрос!', '#ff6b35', 512), wYear: say('ГОСТ 2077', '#3d7bff'), wPizza: say('клей в пиццу', '#ff3b47', 512),
  wBah: say('БДЫЩ!', '#ff6b35', 384, -0.06), wKlac: say('КЛАЦ!', '#22d3ee', 384, 0.05), wHead: say('ПО ЧИПУ!', '#ff3b47', 448), wUvolen: say('УВОЛЕН', '#ff3b47', 448, -0.04), wPsss: say('ПС-С-С', '#ffd400', 384, 0.05), wRobot: say('Я НЕ РОБОТ', '#2f6fed', 512), wBul: say('БУЛЬК', '#3d9bff', 384), wPerf: say('RTX ON', '#7cff5b', 384),
  shoe: shoeHot, shoeMask, wBan: say('БАН!', '#ff1a14', 384, -0.05), wBanHot: say('БАН!', '#ffc400', 384, 0.04), wIgogo: say('ИГО-ГО!', '#ff8a1c', 384, 0.05), wZaban: banStamp,
  gen: [512, 512, drawGenArt],
  ...CHIP_SPRITES,
} satisfies Record<string, Sprite>;

export type Cell = keyof typeof SPRITES;
export interface ParticleAtlas extends AtlasOut<Cell> { texture: THREE.CanvasTexture }

/** Умноженная альфа: без неё у прозрачных краёв на мелких уровнях появляется чёрная кайма. */
export function atlasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.NoColorSpace;
  t.premultiplyAlpha = true;
  t.anisotropy = 4;
  return t;
}

let cached: ParticleAtlas | null = null;
/** Атлас один на всё приложение: рисовать его второй раз незачем. */
export function particleAtlas(): ParticleAtlas {
  if (!cached) {
    const a = packAtlas(2048, SPRITES);
    cached = { ...a, texture: atlasTexture(a.canvas) };
  }
  return cached;
}
