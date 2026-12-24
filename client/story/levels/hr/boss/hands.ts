/** Кисти Генеральной: у каждого пальца две косточки. В правой — печать «ОТКАЗ» и веер папок, в левой помещается трубка. */
import { gBox } from '../../../../gfx/kit';
import { label } from '../../../mobs/people/atlas';
import { SIDES, chrome, gold, leaf, suf, vinyl, type Person, type Side } from '../../../mobs/people/figure';
import { smooth, type SkinFn } from '../../../mobs/people/sculpt';
import { ball, loft, ringGeo, tube, type P3 } from '../../../mobs/people/shapes';
import { SKIN } from './paint';

export const FINGERS = 4;
/** Длины фаланг от указательного к мизинцу. */
const LONG = [0.041, 0.046, 0.043, 0.035] as const;
export function hands(b: Person): void {
  const { s, atlas } = b, skin = vinyl(SKIN, 0.46), nail = vinyl('#ff1f62', 0.1);
  for (const side of SIDES) {
    const k = suf(side), h = `hand${k}`, inn = -side as Side;
    s.add(loft([{ y: 0.05, rx: 0.028, zf: 0.034 }, { y: 0.0, rx: 0.027, zf: 0.038 }, { y: -0.045, rx: 0.029, zf: 0.05 }, { y: -0.09, rx: 0.025, zf: 0.054 }, { y: -0.115, rx: 0.018, zf: 0.05 }], { seg: 22, sub: 3, top: 0, bottom: 0.01 }), skin, { bone: h });
    s.add(ball(12), skin, { bone: h, at: [inn * 0.012, -0.05, -0.036], scale: [0.02, 0.036, 0.022] });
    for (let i = 0; i < FINGERS; i++) {
      const L = LONG[i], z = (i - 1.5) * 0.0265, a = s.bone(`f${k}${i}a`, h, [0, -0.108, z]), c = s.bone(`f${k}${i}b`, a, [0, -L, 0]), y = s.world(c).y;
      const bend: SkinFn = (p) => [a, c, smooth(y + 0.012, y - 0.012, p.y)];
      s.add(tube([[0, 0.016, 0], [0, -L * 0.5, 0], [0, -L, 0], [0, -L * 1.6, 0], [0, -L * 2.05, 0]], (t) => 0.0142 * (1 - t * 0.26) * (1 + 0.07 * Math.cos((t - 0.48) * 14)), { seg: 10, steps: 12, caps: 'end' }), skin, { bone: a, skin: bend });
      s.add(loft([{ y: 0, rx: 0.0042, zf: 0.0088 }, { y: -0.02, rx: 0.0046, zf: 0.0098 }, { y: -0.04, rx: 0.0034, zf: 0.0066 }, { y: -0.052, rx: 0.0014, zf: 0.002 }], { seg: 10, sub: 2, top: 0.004, bottom: 0.002 }), nail, { bone: c, at: [side * 0.0082, -L * 0.82, 0], rot: [0, 0, side * 0.1] });
    }
    const t = s.bone(`f${k}ta`, h, [inn * 0.01, -0.03, -0.042]), u = s.bone(`f${k}tb`, t, [0, -0.034, -0.03]), y = s.world(u).y;
    s.add(tube([[0, 0.012, 0.01], [0, -0.016, -0.018], [0, -0.034, -0.03], [0, -0.056, -0.04], [0, -0.074, -0.044]], (v) => 0.0168 * (1 - v * 0.26), { seg: 10, steps: 12, caps: 'end' }), skin, { bone: t, skin: (p) => [t, u, smooth(y + 0.014, y - 0.014, p.y)] });
    s.add(loft([{ y: 0, rx: 0.0046, zf: 0.01 }, { y: -0.022, rx: 0.005, zf: 0.0108 }, { y: -0.05, rx: 0.0018, zf: 0.003 }], { seg: 10, sub: 2, top: 0.004, bottom: 0.002 }), nail, { bone: u, at: [side * 0.011, -0.026, -0.012], rot: [-0.25, 0, side * 0.1] });
    // Перстни.
    s.add(ringGeo(0.0158, 0.0038, 18, 6), gold, { bone: `f${k}${side > 0 ? 1 : 2}a`, at: [0, -0.018, 0], rot: [Math.PI / 2, 0, 0] }); s.add(ball(10), vinyl(side > 0 ? '#19c9b2' : '#8a5cf0', 0.08), { bone: `f${k}${side > 0 ? 1 : 2}a`, at: [side * 0.0195, -0.018, 0], scale: [0.0085, 0.0105, 0.0105] });
  }

  // Печать: рукоять в кулаке вдоль Z, резинка под мизинцем — рука вперёд, печать вниз.
  const face = atlas.add(256, 164, (g, w, h) => { g.fillStyle = '#e8123f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffdfe6'; g.lineWidth = 9; g.strokeRect(12, 12, w - 24, h - 24); g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 48); label(g, 'ОТКАЗ', w / 2, h / 2 + 3, 76, '#ffdfe6', 194); });
  const side = atlas.add(256, 44, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffe08a'); q.addColorStop(1, '#e8982a'); g.fillStyle = q; g.fillRect(0, 0, w, h); label(g, 'ОТКАЗ · ОТКАЗ · ОТКАЗ', w / 2, h / 2 + 1, 24, '#7a1d4c', 244); });
  s.bone('stamp', 'handR', [-0.034, -0.128, 0]); const turn: P3 = [-Math.PI / 2, 0, 0], wood = vinyl('#7d1f33', 0.16);
  s.add(loft([{ y: -0.1, rx: 0.036, zf: 0.036 }, { y: -0.075, rx: 0.022, zf: 0.022 }, { y: 0, rx: 0.0185, zf: 0.0185 }, { y: 0.055, rx: 0.021, zf: 0.021 }, { y: 0.082, rx: 0.036, zf: 0.036 }, { y: 0.108, rx: 0.036, zf: 0.036 }], { seg: 24, sub: 4, top: 0.022, bottom: 0 }), wood, { bone: 'stamp', rot: turn });
  for (const [z, r] of [[0.074, 0.026], [-0.066, 0.027]] as const) s.add(ringGeo(r, 0.005, 24, 6), gold, { bone: 'stamp', at: [0, 0, z] });
  s.add(gBox(0.27, 0.176, 0.044, 0.012, 3), gold, { bone: 'stamp', at: [0, 0, 0.118] }); s.add(gBox(0.256, 0.164, 0.026, 0.006, 2), { color: '#e8123f', rough: 0.45, glow: 0.3 }, { bone: 'stamp', at: [0, 0, 0.15] }); s.add(gBox(0.1, 0.06, 0.018, 0.006, 2), chrome, { bone: 'stamp', at: [0, 0, 0.094] });
  s.add(leaf(0.25, 0.158), { color: '#ffffff', rough: 0.45, glow: 0.3 }, { bone: 'stamp', at: [0, 0, 0.1645], rot: [0, 0, Math.PI], region: face });
  for (const q of [0, 1, 2, 3]) { const wide = q % 2 === 0, d = wide ? 0.0885 : 0.1355, a = (q * Math.PI) / 2; s.add(leaf(wide ? 0.25 : 0.16, 0.034), { color: '#ffffff', rough: 0.25, metal: 0.4 }, { bone: 'stamp', at: [-Math.sin(a) * d, Math.cos(a) * d, 0.118], rot: [Math.PI / 2, a, 0], region: side }); }

  // Веер папок для броска.
  const cover = atlas.add(120, 156, (g, w, h) => { g.fillStyle = '#ffb3d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff77ab'; g.fillRect(0, 0, w, 18); g.fillStyle = '#fffaf2'; g.fillRect(14, 30, w - 28, 44); label(g, 'ДЕЛО', w / 2, 53, 28, '#3a1846', 84); g.save(); g.translate(w / 2, 112); g.rotate(-0.25); g.strokeStyle = '#e8123f'; g.lineWidth = 5; g.strokeRect(-46, -17, 92, 34); label(g, 'ОТКАЗ', 0, 2, 25, '#e8123f', 80); g.restore(); });
  s.bone('fan', 'handR', [-0.02, -0.13, -0.05]); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.3; s.add(leaf(0.17, 0.22, 0.01, 0.008), vinyl('#ffffff', 0.55), { bone: 'fan', at: [Math.sin(-a) * 0.15, Math.cos(a) * 0.15 - 0.03, -0.01 * i], rot: [0, 0, a], region: cover }); }
}
