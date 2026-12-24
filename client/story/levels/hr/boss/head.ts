/** Голова Генеральной: улыбка, очки «кошачий глаз», улей с карандашами, серьги, трубка у уха, трещина в улыбке и печать на лбу. */
import * as THREE from 'three';
import { gBox } from '../../../../gfx/kit';
import { label } from '../../../mobs/people/atlas';
import { TEARS, type FaceRest, type FaceSpec } from '../../../mobs/people/face';
import { SIDES, bump, gold, leaf, lit, suf, tint, vinyl, type Person } from '../../../mobs/people/figure';
import { teethRegion } from '../../../mobs/people/mouth';
import type { Look } from '../../../mobs/people/sculpt';
import { HeadShape, ball, bead, cap, cyl, loft, ringGeo, tube, type P3 } from '../../../mobs/people/shapes';
import { LIPS, SKIN, patch } from './paint';

/** Трубка у левого уха: середина ручки — сюда тянется ладонь (в осях головы). */
export const EAR: P3 = [-0.292, 0.125, -0.115];
const HAIR = '#ffb92e';

export function head(b: Person): { face: FaceSpec; rest: FaceRest } {
  const { s, atlas } = b;
  const shape = new HeadShape([
    { y: -0.042, rx: 0.07, zf: 0.116, zb: 0.05, p: 2.2 }, { y: -0.005, rx: 0.122, zf: 0.158, zb: 0.09, p: 2.3 }, { y: 0.055, rx: 0.17, zf: 0.18, zb: 0.145, p: 2.3 }, { y: 0.13, rx: 0.19, zf: 0.184, zb: 0.175, p: 2.3 },
    { y: 0.22, rx: 0.19, zf: 0.178, zb: 0.185, p: 2.3 }, { y: 0.29, rx: 0.168, zf: 0.156, zb: 0.167, p: 2.2 }, { y: 0.345, rx: 0.1, zf: 0.094, zb: 0.1 },
  ]);
  const face: FaceSpec = {
    shape, eye: { x: 0.08, y: 0.178, r: 0.062, sink: 0.026, sy: 1.12 }, iris: '#12b7a6', irisSize: 0.62, pupil: 0.42, ring: '#0a4a52', lid: '#f27ab4', lash: '#2b1026', lashes: true, tongueOut: false,
    brow: { w: 0.1, h: 0.0115, gap: 0.03, color: '#a8641c', style: 'arch' }, mouth: { y: 0.058, w: 0.252, h: 0.098, lip: LIPS, lipSize: 0.0125, lift: 0.011, inside: '#4a0f26', goldTooth: 2 },
    moods: {
      // Дежурная улыбка: рот смеётся, глаза — нет.
      idle: { up: 0.06, low: 0.16, pupil: 0.82, dart: 0.06, open: 0.62, smile: 1.25, teeth: 1, browY: 0.35, w: 1.02 },
      smug: { up: 0.4, low: 0.42, open: 0.5, smile: 1.35, teeth: 1, asym: 0.9, dart: 0.06 },
      angry: { up: 0.26, low: 0.32, tilt: 0.42, browY: -0.55, browTilt: 0.78, pupil: 0.55, open: 0.95, smile: 0.5, teeth: 0.92, w: 1.12, dart: 0 },
      pain: { up: 0.58, low: 0.75, open: 0.85, smile: 0.35, teeth: 1, browTilt: -0.5, shake: 0.6, w: 1.05 },
      shock: { up: 0, low: 0, open: 1.05, smile: 0.1, teeth: 0.4, w: 0.72, pupil: 0.5, browY: 1.15, dart: 0.25 },
      laugh: { up: 0.35, low: 0.8, open: 1.1, smile: 0.95, teeth: 0.5, w: 1.12, tongue: 1, browY: 0.7 },
      disgust: { up: 0.42, low: 0.4, asym: 0.9, open: 0.4, smile: -0.5, teeth: 1, skew: 0.5, tongue: 0, out: 0, browTilt: 0.3 },
      dead: { cross: 0, up: 0.0, low: 0.0, pupil: 0.36, open: 0.8, smile: 1.5, teeth: 1, w: 1.1, out: 0, tongue: 0, browY: 1 },
    },
  };
  b.throat(vinyl(SKIN, 0.5), 0.052);
  b.skull(shape, {
    skin: SKIN, mouthY: 0.05, blush: '#ff4f8b', blushK: 0.85, seg: 40, rough: 0.5,
    paint: (x, y, z, out) => {
      if (z > 0) return;
      // Бирюзово-сиреневые тени до бровей, тень под подбородком, морщинки от улыбки.
      tint(out, '#b05ad8', 0.62 * bump(Math.abs(x), 0.088, 0.048) * bump(y, 0.246, 0.024)); tint(out, '#35c9c4', 0.55 * bump(Math.abs(x), 0.142, 0.026) * bump(y, 0.236, 0.022));
      tint(out, '#a8522e', 0.45 * bump(y, -0.04, 0.03)); tint(out, '#d9743f', 0.5 * bump(Math.abs(x) - 0.105 - (0.09 - y) * 0.32, 0, 0.007) * bump(y, 0.085, 0.035));
    },
  });
  const skin = vinyl(SKIN, 0.48);
  s.add(loft([{ y: 0, rx: 0.022, zf: 0.026, zb: 0.012 }, { y: 0.02, rx: 0.014, zf: 0.022, zb: 0.014 }, { y: 0.06, rx: 0.009, zf: 0.01, zb: 0.012 }], { seg: 16, sub: 3, top: 0.006, bottom: 0.008 }), skin, { bone: 'head', at: [0, 0.108, shape.front(0, 0.125) + 0.002], rot: [-0.1, 0, 0] });
  s.add(bead(1), vinyl('#5a1f2a', 0.4), { bone: 'head', at: [0.098, 0.062, shape.front(0.098, 0.062) - 0.002], scale: 0.0068 });
  const rest = eyes(b, face); glasses(b, shape);
  for (const q of SIDES) {
    s.add(ball(12), skin, { bone: 'head', at: [q * 0.192, 0.135, 0.012], scale: [0.02, 0.044, 0.032], rot: [0, q * 0.35, q * 0.08] });
    // Серьги — кольца с улыбкой: качаются.
    const k = suf(q), bone = s.bone(`ear${k}`, 'head', [q * 0.204, 0.098, 0.01]); s.add(ball(8), gold, { bone, scale: 0.012 }); s.add(ringGeo(0.03, 0.0052, 26, 7), gold, { bone, at: [0, -0.04, 0], rot: [0, Math.PI / 2, 0] }); s.add(cyl(0.0165, 0.0165, 0.006, 20), vinyl('#ffd23f', 0.2), { bone, at: [0, -0.047, 0], rot: [0, 0, Math.PI / 2] });
    for (const e of [-1, 1]) s.add(bead(0), vinyl('#3a1846', 0.4), { bone, at: [q * 0.004, -0.043, e * 0.0058], scale: 0.0026 }); s.add(tube([[q * 0.004, -0.05, -0.008], [q * 0.004, -0.056, 0], [q * 0.004, -0.05, 0.008]], 0.0014, { seg: 4, steps: 6 }), vinyl('#3a1846', 0.4), { bone });
  }
  hair(b, shape); receiver(b);

  // Трещина по улыбке: проступает в третьей фазе.
  s.bone('mask', 'head', [0, 0, 0]);
  const at = (x: number, y: number): P3 => [x, y, shape.front(x, y) - 0.0035], dark: Look = { color: '#ff2a3c', rough: 0.4, glow: 0.9 };
  for (const [pts, r] of [[[[0.03, 0.3], [0.052, 0.262], [0.034, 0.24], [0.062, 0.205], [0.044, 0.16], [0.085, 0.128], [0.064, 0.098], [0.11, 0.072], [0.094, 0.03], [0.124, 0.006]], 0.0042], [[[0.085, 0.128], [0.12, 0.138], [0.142, 0.12], [0.168, 0.13]], 0.003], [[[0.044, 0.16], [0.012, 0.142], [-0.012, 0.15], [-0.03, 0.132]], 0.0026], [[[0.11, 0.072], [0.142, 0.08], [0.16, 0.058]], 0.0026]] as const) s.add(tube(pts.map(([x, y]) => at(x, y)), (t) => r * (1 - 0.75 * t), { seg: 4, steps: pts.length * 3, caps: 'end' }), dark, { bone: 'mask' });
  // Печать, которую она поставит себе сама.
  s.bone('mark', 'head', [0, 0.292, -0.15]);
  const refused = atlas.add(256, 110, (g, w, h) => { g.fillStyle = '#e8123f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffe9ec'; g.lineWidth = 7; g.strokeRect(10, 10, w - 20, h - 20); label(g, 'ОТКАЗ', w / 2, h / 2 + 3, 66, '#ffe9ec', 210); });
  s.add(patch(shape, [[0.112, 0.242], [-0.112, 0.262], [0.108, 0.322], [-0.1, 0.338]], 0.034, 12, 6), { color: '#ffffff', rough: 0.4, glow: 0.35 }, { bone: 'mark', at: [0, -0.292, 0.15], region: refused });
  return { face, rest };
}

/** Глаза с теми же косточками, что у мелких мобов: мимика общая, а сетка втрое гуще — их видно вблизи в метр величиной. */
function eyes(b: Person, f: FaceSpec): FaceRest {
  const { s, atlas } = b, { x: ex, y, r, sink } = f.eye, size = f.irisSize!, brows: THREE.Vector3[] = [], out: THREE.Vector3[] = [];
  const iris = atlas.add(256, 128, (g, w, h) => {
    const k = f.pupil!, c = g.createLinearGradient(0, h * k, 0, h); c.addColorStop(0, '#7dffe6'); c.addColorStop(0.35, f.iris); c.addColorStop(0.82, '#0b7f86'); c.addColorStop(1, f.ring!); g.fillStyle = c; g.fillRect(0, 0, w, h);
    g.lineWidth = 2; for (let i = 0; i < 46; i++) { g.strokeStyle = i % 3 ? 'rgba(220,255,248,.42)' : 'rgba(4,50,60,.5)'; g.beginPath(); g.moveTo((i / 46) * w, h * k); g.lineTo(((i + Math.sin(i * 7) * 0.4) / 46) * w, h * (0.7 + 0.25 * Math.abs(Math.sin(i * 3.7)))); g.stroke(); }
    g.fillStyle = '#0d0b14'; g.fillRect(0, 0, w, h * k);
  });
  const lid: Look = { color: f.lid, rough: 0.32 };
  for (const side of SIDES) {
    const k = suf(side), x = side * ex, z = f.shape.front(x, y) + sink; out.push(new THREE.Vector3(x, y, z));
    s.bone(`sock${k}`, 'head', [x, y, z]); for (const n of ['lidU', 'lidL', 'pup']) s.bone(`${n}${k}`, `sock${k}`, [0, 0, 0]);
    s.add(cap(32, 1.75), { color: '#fffdf8', rough: 0.12 }, { bone: `sock${k}`, rot: [-Math.PI / 2, 0, 0], scale: r });
    s.add(cap(32, size), { color: '#ffffff', rough: 0.3, glow: 0.22 }, { bone: `pup${k}`, rot: [-Math.PI / 2, 0, 0], scale: r * 1.03, region: iris });
    for (const [a, d, q] of [[0.17, 0.42, 1], [0.08, -0.36, -1]] as const) s.add(cap(12, a), { color: '#ffffff', rough: 0.1, glow: 0.9 }, { bone: `pup${k}`, rot: [-Math.PI / 2 + size * d, 0, size * 0.42 * q], scale: r * 1.055 });
    s.add(cap(28, Math.PI / 2), lid, { bone: `lidU${k}`, scale: r * 1.14 }); s.add(cap(24, Math.PI / 2), { color: '#f0a08e', rough: 0.4 }, { bone: `lidL${k}`, scale: [r * 1.12, -r * 1.12, r * 1.12] });
    const q = r * 1.15, dark = vinyl(f.lash, 0.5), rim: P3[] = Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.9; return [Math.sin(a) * q, 0, -Math.cos(a) * q]; });
    s.add(tube(rim, r * 0.075, { seg: 6, steps: 24, caps: false }), dark, { bone: `lidU${k}` });
    for (let i = 0; i < 6; i++) { const a = 0.1 + i * 0.23, L = 1 + i * 0.1; s.add(tube([[side * Math.sin(a) * q, 0, -Math.cos(a) * q], [side * Math.sin(a + 0.06) * q * (1 + 0.2 * L), r * 0.12, -Math.cos(a + 0.05) * q * (1 + 0.18 * L)], [side * Math.sin(a + 0.16) * q * (1 + 0.38 * L), r * 0.46 * L, -Math.cos(a + 0.12) * q * (1 + 0.24 * L)]], (t) => r * 0.07 * (1 - t * 0.85), { seg: 5, steps: 6, caps: 'end' }), dark, { bone: `lidU${k}` }); }
    s.bone(`cross${k}`, 'head', [x, y, z - r * 1.3]); s.add(gBox(r * 1.7, r * 0.3, r * 0.18, 0), vinyl('#17131f'), { bone: `cross${k}` });
    const { w, h, gap, color } = f.brow, by = y + r * 1.12 + gap, bz = f.shape.front(x, by) - 0.01, pts: P3[] = Array.from({ length: 7 }, (_, i) => { const u = (i / 6) * 2 - 1; return [(u * w * side) / 2, (1 - u * u) * w * 0.22 + (u > 0 ? u * 0.004 : 0), f.shape.front(x + (u * w * side) / 2, by) - 0.01 - bz]; });
    brows.push(new THREE.Vector3(x, by, bz)); s.bone(`brow${k}`, 'head', [x, by, bz]); s.add(tube(pts, (t) => h * (1.15 - t * 0.85), { seg: 8, steps: 16, flat: 0.7 }), vinyl(color, 0.6), { bone: `brow${k}` });
  }
  for (let i = 0; i < TEARS; i++) s.bone(`tear${i}`, 'head', [0, y, 0]);
  return { teeth: teethRegion(atlas, f.mouth), brows, eyes: out };
}

function glasses(b: Person, shape: HeadShape): void {
  const { s } = b, frame = vinyl('#7a1d5a', 0.14);
  for (const q of SIDES) {
    const c = [q * 0.084, 0.176], out = ([x, y]: readonly [number, number], l = 0.055): P3 => [c[0] + q * x, c[1] + y, Math.min(shape.front(c[0] + q * x, c[1] + y), -0.1) - (l - Math.abs(x) * 0.22)];
    const rim = ([[-0.072, 0.0], [-0.066, -0.04], [-0.04, -0.066], [0.02, -0.07], [0.066, -0.04], [0.088, 0.018], [0.124, 0.084], [0.074, 0.074], [0.01, 0.07], [-0.05, 0.058]] as const).map((p) => out(p));
    s.add(tube(rim, 0.0098, { seg: 8, steps: 48, closed: true }), frame, { bone: 'head' }); s.add(tube(rim.map(([x, y, z]) => [x, y, z - 0.0085] as const), 0.0026, { seg: 4, steps: 40, closed: true }), gold, { bone: 'head' });
    for (const [i, p] of ([[0.1, 0.07], [0.086, 0.052], [0.112, 0.082]] as const).entries()) s.add(bead(1), { color: i ? '#ffffff' : '#7df5e0', rough: 0.05, glow: 0.35 }, { bone: 'head', at: out(p, 0.068), scale: i ? 0.0062 : 0.0085 });
    s.add(tube([[c[0] + q * 0.112, 0.236, -0.125], [q * 0.2, 0.215, -0.06], [q * 0.202, 0.19, 0.02], [q * 0.196, 0.15, 0.05]], 0.0068, { seg: 7, steps: 14 }), frame, { bone: 'head' });
    // Цепочка из жемчуга от дужки за шею.
    for (let i = 0; i < 15; i++) { const t = i / 14, a = t * 1.35; s.add(bead(0), { color: '#fff4e6', rough: 0.12 }, { bone: 'head', at: [q * (0.206 + 0.03 * Math.sin(t * Math.PI) - t * 0.05), 0.17 - 0.24 * Math.sin(a), 0.045 + t * 0.09], scale: 0.0074 }); }
  }
  s.add(tube([[-0.018, 0.182, -0.226], [0, 0.194, -0.236], [0.018, 0.182, -0.226]], 0.0082, { seg: 8, steps: 8, caps: false }), frame, { bone: 'head' });
}

function hair(b: Person, shape: HeadShape): void {
  const { s, atlas } = b;
  // Улей накручен жгутом, как мороженое: борозда темнее, гребень светлее, вдоль жгута — тонкие пряди.
  const lite = new THREE.Color('#ffe59a'), deep = new THREE.Color('#b8620f'), base = new THREE.Color(HAIR), y0 = s.world('head').y + 0.268;
  const coil = (a: number, y: number) => { const k = (y - y0) * 15 - a / 6.2832, f = k - Math.floor(k); return Math.sin(f * Math.PI) ** 0.55; };
  const gloss: Look = { rough: 0.36, color: (p, out) => { const a = Math.atan2(-p.z + 0.03, p.x), hive = p.y > y0 + 0.004, k = hive ? coil(a < 0 ? a + 6.2832 : a, p.y) : 0.72, f = Math.sin(p.y * 190 + a * (hive ? 12 : 26)) * 0.5 + 0.5; out.copy(deep).lerp(base, 0.12 + 0.88 * k).lerp(lite, 0.42 * f * k * k); } };
  s.bone('bun', 'head', [0, 0.268, 0.03]);
  s.add(loft([{ y: -0.05, rx: 0.15, zf: 0.0, zb: 0.178, p: 2.3 }, { y: 0.02, rx: 0.186, zf: 0.0, zb: 0.196, p: 2.3 }, { y: 0.12, rx: 0.207, zf: 0.04, zb: 0.206, p: 2.3 }, { y: 0.22, rx: 0.209, zf: 0.118, zb: 0.206, p: 2.3 }, { y: 0.3, rx: 0.197, zf: 0.182, zb: 0.192, p: 2.2 }], { seg: 40, sub: 4, top: false, mod: (a) => 1 + 0.014 * Math.sin(a * 17) }), gloss, { bone: 'head' });
  s.add(loft([{ y: 0, rx: 0.196, zf: 0.204, zb: 0.176 }, { y: 0.075, rx: 0.21, zf: 0.21, zb: 0.196 }, { y: 0.18, rx: 0.196, zf: 0.19, zb: 0.186 }, { y: 0.28, rx: 0.156, zf: 0.15, zb: 0.148 }, { y: 0.355, rx: 0.1, zf: 0.096, zb: 0.096 }, { y: 0.39, rx: 0.05, zf: 0.048, zb: 0.048 }], { seg: 44, sub: 9, top: 0.02, bottom: false, mod: (a, v) => 0.9 + 0.13 * coil(a, y0 + v * 0.39) }), gloss, { bone: 'bun' });
  // Челка набок и завитки у висков.
  for (let i = 0; i < 7; i++) { const u = i / 6, x0 = -0.12 + u * 0.05, y0 = 0.318 + u * 0.012; s.add(tube(Array.from({ length: 6 }, (_, k) => { const t = k / 5, x = x0 + t * (0.27 - u * 0.02), y = y0 - 0.03 * u + Math.sin(t * Math.PI) * 0.022 - t * t * (0.03 + u * 0.012); return [x, y, shape.front(x, Math.min(0.335, y)) - 0.014 - Math.sin(t * Math.PI) * 0.014] as const; }), (t) => 0.0135 * Math.sin(Math.min(1, t * 1.15 + 0.15) * Math.PI) ** 0.5, { seg: 6, steps: 11 }), gloss, { bone: 'head' }); }
  for (const q of SIDES) { const k = suf(q), bone = s.bone(`curl${k}`, 'head', [q * 0.196, 0.215, -0.085]); s.add(tube(Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = t * 6.283 * 3.2, r = 0.021 * (1 - t * 0.45); return [q * 0.012 + Math.cos(a) * r, -t * 0.24, Math.sin(a) * r] as const; }), (t) => 0.0135 * (1 - t * 0.55), { seg: 6, steps: 44 }), gloss, { bone }); }
  // Лента с бантом, карандаши и приколотый отказ.
  const ribbon = vinyl('#ff1f62', 0.28); s.add(loft([{ y: 0.004, rx: 0.2075, zf: 0.2125, zb: 0.187 }, { y: 0.034, rx: 0.2145, zf: 0.2185, zb: 0.196 }], { seg: 44, sub: 2, top: false, bottom: false }), ribbon, { bone: 'bun' });
  for (const q of SIDES) { s.add(loft([{ y: 0, rx: 0.02, zf: 0.014 }, { y: 0.05, rx: 0.05, zf: 0.026 }, { y: 0.1, rx: 0.056, zf: 0.024 }, { y: 0.118, rx: 0.036, zf: 0.016 }], { seg: 18, sub: 3, top: 0.008, bottom: 0 }), ribbon, { bone: 'bun', at: [0.12, 0.03, -0.198], rot: [0.12, 0.5, q * -1.25 - 0.12] }); s.add(leaf(0.034, 0.12, 0.02), ribbon, { bone: 'bun', at: [0.12 + q * 0.024, -0.036, -0.204], rot: [0, 0.4, q * 0.26] }); }
  s.add(ball(12), gold, { bone: 'bun', at: [0.12, 0.03, -0.208], scale: [0.024, 0.024, 0.016] });
  for (const [c, x, y, z, r, L] of [['#ffb020', -0.03, 0.19, 0.03, [0.25, 0.3, 1.02], 0.56], ['#19c9b2', 0.05, 0.13, 0.05, [-0.18, 0.2, -1.12], 0.54], ['#8a5cf0', 0, 0.26, 0.0, [0.5, 0.2, 0.75], 0.42]] as const) { const o = { bone: 'bun', at: [x, y, z] as P3, rot: r as unknown as P3 }, d = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(...(r as unknown as [number, number, number]))), end = (k: number): P3 => [x + d.x * k, y + d.y * k, z + d.z * k]; s.add(cyl(0.0125, 0.0125, L, 6), vinyl(c, 0.35), o); s.add(cyl(0.002, 0.0125, 0.036, 6), vinyl('#ffe0b8', 0.6), { ...o, at: end(L / 2 + 0.018) }); s.add(cyl(0.0132, 0.0132, 0.03, 8), gold, { ...o, at: end(-L / 2 - 0.012) }); s.add(cyl(0.0128, 0.0128, 0.026, 8), vinyl('#ff7aa5', 0.6), { ...o, at: end(-L / 2 - 0.038) }); }
  const note = atlas.add(96, 96, (g, w, h) => { g.fillStyle = '#ffe36a'; g.fillRect(0, 0, w, h); label(g, 'уволить', w / 2, 30, 20, '#3a1846', 84); label(g, 'ВСЕХ', w / 2, 60, 30, '#e01b3e', 84); }); s.add(leaf(0.09, 0.09, 0.014), vinyl('#ffffff', 0.7), { bone: 'bun', at: [-0.095, 0.13, -0.196], rot: [0.06, -0.42, 0.16], region: note });
}

/** Телефонная трубка со спиральным шнуром: косточка phone, в покое её нет. */
function receiver(b: Person): void {
  const { s } = b, body: Look = { color: '#ff2f7d', rough: 0.14, glow: 0.42 }, up: P3 = [-0.214, 0.215, 0.0], low: P3 = [-0.176, 0.005, -0.196];
  s.bone('phone', 'head', EAR); const o = { bone: 'phone', at: [-EAR[0], -EAR[1], -EAR[2]] as P3 };
  s.add(tube([up, [-0.262, 0.19, -0.03], EAR, [-0.252, 0.05, -0.18], low], (t) => 0.027 + 0.021 * (Math.exp(-((t / 0.11) ** 2)) + Math.exp(-(((1 - t) / 0.11) ** 2))), { seg: 16, steps: 34 }), body, o);
  for (const [p, r] of [[up, [0, 0, 0.35]], [low, [0.75, 0.2, 0.55]]] as const) s.add(ringGeo(0.048, 0.007, 26, 7), gold, { bone: 'phone', at: [p[0] - EAR[0] + 0.012, p[1] - EAR[1], p[2] - EAR[2]], rot: [r[0], Math.PI / 2 - 0.3, r[2]] });
  s.add(tube([[-0.292, 0.17, -0.078], [-0.306, 0.125, -0.115], [-0.296, 0.082, -0.15]], 0.006, { seg: 6, steps: 10 }), lit('#ffe36a', 1.2), o);
  s.add(tube(Array.from({ length: 90 }, (_, i) => { const t = i / 89, a = t * 6.283 * 13, r = 0.0135; return [low[0] - 0.03 - 0.05 * Math.sin(t * 2.6) + Math.cos(a) * r, low[1] - 0.03 - t * 0.44, low[2] + 0.04 + t * 0.06 + Math.sin(a) * r] as const; }), 0.0044, { seg: 4, steps: 130 }), vinyl('#ff77ab', 0.35), o);
}
