/**
 * «Нейросеть» Диффузора: экран, иллюминатор казённика и ленты колец рисует один шейдер.
 * Картинка снаряда проступает из шума по шагам, как у настоящей диффузионной модели: сперва пятна, потом детали.
 */
import * as THREE from 'three';
import { canvasTexture } from '../../gfx/kit';
import { FONT, rr, text, type G } from './atlas';
import { CALM, OPAQUE } from './uber';

const PW = 640, PH = 480;
export const INKS = ['#22d3ee', '#ff4fa3', '#ffd23f'] as const;

/** Мазок сужающейся кистью: из таких собраны дым и пальцы. */
function stroke(g: G, pts: number[][], r: (t: number) => number, color: string) {
  g.fillStyle = color; const n = 26;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), f = t - k, a = pts[Math.max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[Math.min(pts.length - 1, k + 2)];
    const at = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f);
    g.beginPath(); g.arc(at(0), at(1), r(i / n), 0, 7); g.fill();
  }
}
/** Снаряд глазами самой нейросети: взрыв, из которого тянется пятерня о шести пальцах. */
function paint(g: G, w: number, h: number) {
  const cx = w * 0.5, cy = h * 0.56; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const sky = g.createRadialGradient(cx, cy, 20, cx, cy, w * 0.62);
  ([[0, '#fff6c9'], [0.16, '#ffd75a'], [0.34, '#ff8a2b'], [0.56, '#e02f63'], [0.8, '#5a1f9c'], [1, '#160b3d']] as const).forEach(([k, c]) => sky.addColorStop(k, c));
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  // Лучи
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283 + 0.1, q = 0.06 + rnd() * 0.05; g.fillStyle = `rgba(255,${180 + (rnd() * 60) | 0},90,${0.1 + rnd() * 0.16})`; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - q) * 700, cy + Math.sin(a - q) * 700); g.lineTo(cx + Math.cos(a + q) * 700, cy + Math.sin(a + q) * 700); g.fill(); }
  // Клубы дыма: тёмная кромка, свет снизу от огня
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 6.283, d = 175 + rnd() * 130, x = cx + Math.cos(a) * d * 1.12, y = cy + Math.sin(a) * d * 0.86, r = 26 + rnd() * 46, hot = 1 - (d - 175) / 130;
    const b = g.createRadialGradient(x - Math.cos(a) * r * 0.55, y - Math.sin(a) * r * 0.55, r * 0.1, x, y, r);
    b.addColorStop(0, hot > 0.5 ? '#ffc46b' : '#d96a8f'); b.addColorStop(0.5, hot > 0.5 ? '#c4472f' : '#7a2f86'); b.addColorStop(1, 'rgba(38,14,66,.92)'); g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // Звезда взрыва
  for (const [r0, r1, c] of [[235, 128, '#ff7a1f'], [196, 112, '#ffc62e'], [158, 96, '#fff3b0']] as const) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283 + 0.12, r = i & 1 ? r1 : r0 * (0.82 + 0.3 * Math.abs(Math.sin(i * 2.7))); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.94); } g.fill(); }
  // Рука: контур, тело, блик; пальцы веером, шестой — самый уверенный
  const skin = ['#7a2438', '#f2a07c', '#ffd0ae'], fingers = [[-1.42, 118, 17], [-0.86, 158, 17], [-0.42, 176, 18], [0.02, 182, 18], [0.46, 170, 17], [1.02, 142, 20]], nails = ['#22d3ee', '#ff4fa3', '#ffd23f', '#15161f', '#7cff5b', '#ff4fa3'];
  const hand = (pass: number) => {
    const o = pass === 0 ? 7 : pass === 2 ? -9 : 0, dx = pass === 2 ? -5 : 0, dy = pass === 2 ? -5 : 0;
    stroke(g, [[cx + 8 + dx, h + 40], [cx + 4 + dx, cy + 130], [cx + dx, cy + 62]], (t) => 48 - 8 * t + o, skin[pass]);
    stroke(g, [[cx - 26 + dx, cy + 58 + dy], [cx + 2 + dx, cy + 42 + dy], [cx + 28 + dx, cy + 56 + dy]], () => 42 + o, skin[pass]);
    fingers.forEach(([a, l, r], i) => { const p = (q: number, bend: number) => [cx + Math.sin(a + bend) * q + Math.sin(a) * 18 + dx, cy + 52 - Math.cos(a + bend) * q + dy], b = (i - 2.5) * 0.05; stroke(g, [p(20, 0), p(l * 0.5, b), p(l * 0.92, b * 2.4)], (t) => (r - t * 2.5 + 2.2 * Math.cos(t * 12.5)) + (pass === 2 ? -r * 0.62 : o), skin[pass]); });
  };
  hand(0); hand(1); g.globalAlpha = 0.7; hand(2); g.globalAlpha = 1;
  fingers.forEach(([a, l], i) => { const b = (i - 2.5) * 0.05 * 2.4, q = l * 0.95; g.save(); g.translate(cx + Math.sin(a + b) * q + Math.sin(a) * 18, cy + 52 - Math.cos(a + b) * q); g.rotate(a + b); g.fillStyle = '#7a2438'; g.beginPath(); g.ellipse(0, -1, 11.5, 14.5, 0, 0, 7); g.fill(); g.fillStyle = nails[i]; g.beginPath(); g.ellipse(0, -1, 9, 12, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-3, -5, 2.4, 4.6, 0.3, 0, 7); g.fill(); g.restore(); });
  // Складки ладони и искры
  g.strokeStyle = 'rgba(150,60,60,.75)'; g.lineWidth = 3.4; g.lineCap = 'round';
  for (const [a, b, c, d] of [[-44, 36, 8, 66], [-38, 74, 26, 50], [-10, 96, 34, 78]]) { g.beginPath(); g.moveTo(cx + a, cy + b); g.quadraticCurveTo(cx + (a + c) / 2, cy + (b + d) / 2 + 14, cx + c, cy + d); g.stroke(); }
  for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, d = 130 + rnd() * 260; g.fillStyle = ['#fff6c9', '#ffd23f', '#ff9a3d', '#22d3ee'][(rnd() * 4) | 0]; const q = 1.5 + rnd() * 5; g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, q, q); }
}
/** Поверх картинки: запрос, подписи и цифры для счётчика шагов. Слой не шумит. */
function overlay(g: G, w: number) {
  const pill = g.createLinearGradient(0, 0, 0, 64); pill.addColorStop(0, 'rgba(8,9,18,0)'); pill.addColorStop(0.35, 'rgba(8,9,18,.82)'); pill.addColorStop(1, 'rgba(8,9,18,.92)'); g.fillStyle = pill; g.fillRect(0, 0, w, 64);
  g.font = `700 25px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('› взрыв, 6 пальцев, шедевр, 8k', 18, 42, w - 190);
  g.fillStyle = 'rgba(8,9,18,.92)'; g.fillRect(0, 64, w, 40);
  rr(g, 18, 78, w - 170, 10, 5, 'rgba(255,255,255,.2)'); text(g, '/20', w - 48, 82, 27, '#ffffff');
  // Цифры 0–9 своим рядом
  for (let i = 0; i < 10; i++) text(g, String(i), 32 + i * 64, 163, 60, '#ffffff', 60);
}
let pic: THREE.CanvasTexture | undefined, ui: THREE.CanvasTexture | undefined;

const PARS = /* glsl */`
#include <map_pars_fragment>
uniform sampler2D uUi; uniform float uK, uT, uPulse; varying vec3 vPane;
float dfH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 dfN(vec2 p){ return vec3(dfH(p), dfH(p + 19.7), dfH(p + 47.3)); }
/** Кадр на шаге k: чем больше шума осталось, тем мутнее «догадка» и крупнее пятна. */
vec3 dfFrame(vec2 uv, float k, vec2 grid) {
  float st = floor(k * 20. + .001), s = 1. - st / 20.; if (s < .02) return texture2D(map, uv).rgb;
  float tick = floor(uT * 11.) + st * 7.; vec2 c = floor(uv * grid), d = floor(uv * grid * 2.5);
  vec3 guess = textureLod(map, mix((c + .5) / grid, uv, .5), s * 6.).rgb, n = dfN(c + tick * 13.) * .78 + dfN(d - tick * 5.) * .26 - .03;
  n = mix(vec3(dot(n, vec3(.33))), n, .85) * .92; guess = mix(vec3(dot(guess, vec3(.33))), guess, 1.35);
  return max(mix(guess, n * n * 1.25, pow(s, 1.25)), 0.);
}
`;
const EMIT = /* glsl */`
{
  vec2 p = vMapUv; vec3 c;
  if (vPane.x < .5) {
    c = dfFrame(p, uK, vec2(40., 30.));
    c *= .9 + .1 * sin(p.y * 520.);
    if (p.y < .2167) {
      vec2 q = vec2(p.x, 1. - (1. - p.y / .2167) * .5417); vec4 u = texture2D(uUi, q); c = mix(c, u.rgb, u.a);
      float px = p.x * 640., py = (1. - p.y / .2167) * 104.;
      if (abs(py - 83.) < 5. && px > 18. && px < 18. + 470. * uK) c = mix(vec3(.02, .75, .95), vec3(1., .12, .42), (px - 18.) / 470.);
      float st = floor(uK * 20. + .001), slot = floor((px - 514.) / 27.), dg = slot < .5 ? floor(st / 10.) : mod(st, 10.);
      if (slot > -.5 && slot < 1.5 && abs(py - 82.) < 14.) { vec2 f = vec2(fract((px - 514.) / 27.), (py - 68.) / 28.); vec4 v = texture2D(uUi, vec2((dg * 64. + 8. + f.x * 48.) / 640., 1. - (133. + f.y * 60.) / 192.)); c = mix(c, vec3(1.), v.a); }
    }
    float e = smoothstep(0., .012, min(min(p.x, 1. - p.x), min(p.y, 1. - p.y))); c *= e * 1.15;
  } else if (vPane.x < 1.5) {
    // Иллюминатор: латентное пространство закручено, пока картинка не сошлась
    vec2 v = (p - .5) * 2.; float r = length(v), left = 1. - uK, a = left * (2.6 * (1. - r) + .5) * (1.4 + sin(uT * .7)) + left * uT * .35; v = mat2(cos(a), -sin(a), sin(a), cos(a)) * v;
    c = dfFrame(vec2(.5, .47) + v * vec2(.36, .48), uK, vec2(26., 20.)) * (1. - .55 * smoothstep(.55, 1.02, r)) * (1.05 + uPulse * 2.);
    c += vec3(.35, .5, 1.) * left * .25 * smoothstep(.25, .0, r);
  } else {
    // Лента кольца: шум унимается по очереди, от казённика к дулу
    float j = vPane.x - 2., on = smoothstep(j * .2, j * .2 + .2, uK), cells = floor(p.x * 44.); vec3 n = dfN(vec2(cells, j + floor(uT * 13.)));
    float h = fract(p.x * 2. - uT * .35 + j * .12) * 3.; vec3 clean = h < 1. ? mix(vec3(.02, .65, .86), vec3(1., .08, .37), smoothstep(.0, 1., h)) : h < 2. ? mix(vec3(1., .08, .37), vec3(1., .64, .05), smoothstep(1., 2., h)) : mix(vec3(1., .64, .05), vec3(.02, .65, .86), smoothstep(2., 3., h));
    float wave = exp(-pow((uPulse * 7. - 1. - (4. - j)) * 1.1, 2.)) * step(.01, uPulse);
    c = mix(n * n * step(.45, dfH(vec2(cells * 3., j + floor(uT * 7.)))), clean, on) * (.95 + wave * 2.5);
  }
  totalEmissiveRadiance += c;
}`;

export interface DiffusionMaterial extends THREE.MeshStandardMaterial { u: { uK: { value: number }; uT: { value: number }; uPulse: { value: number } } }
export function diffusionMaterial(): DiffusionMaterial {
  if (!pic) { pic = canvasTexture(PW, PH, paint); pic.anisotropy = 8; }
  ui ??= canvasTexture(PW, 192, overlay);
  // Само стекло чёрное и гладкое: картинка светится из-под него, а комната отражается сверху.
  const m = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.1, map: pic }) as DiffusionMaterial, uUi = { value: ui };
  m.u = { uK: { value: 0 }, uT: { value: 0 }, uPulse: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.u, { uUi });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPane; varying vec3 vPane;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane = vec3(aPane, 0., 0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <map_pars_fragment>', PARS).replace('#include <map_fragment>', '').replace('#include <emissivemap_fragment>', EMIT).replace(OPAQUE, CALM);
  };
  m.customProgramCacheKey = () => 'dz-diffusion';
  return m;
}

/** Светящиеся поверхности: 0 — экран, 1 — иллюминатор, 2 + j — лента кольца j. */
export class Panes {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private pane: number[] = []; private idx: number[] = [];
  /** Экран со скруглёнными углами в плоскости XY лицом в +Z. */
  screen(w: number, h: number, r: number, z: number) {
    const at = this.pos.length / 3, pts: number[][] = [[0, 0]], n = 5;
    ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).forEach(([sx, sy], q) => { for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; pts.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]); } });
    for (const [x, y] of pts) this.put(x, y, z, 0, 0, 1, x / w + 0.5, y / h + 0.5, 0);
    for (let i = 1; i < pts.length; i++) this.idx.push(at, at + i, at + (i % (pts.length - 1)) + 1);
    return this;
  }
  disc(r: number, y: number, z: number, seg: number, front = false) {
    const d = front ? -1 : 1;
    const at = this.pos.length / 3; this.put(0, y, z, 0, 0, d, 0.5, 0.5, 1);
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * 6.28319, c = Math.cos(a), s = Math.sin(a); this.put(c * r * d, y + s * r, z, 0, 0, d, 0.5 + c / 2, 0.5 + s / 2, 1); if (i) this.idx.push(at, at + i, at + i + 1); }
    return this;
  }
  band(j: number, r: number, y: number, z: number, w: number, seg: number) {
    const at = this.pos.length / 3;
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * 6.28319, c = Math.cos(a), s = Math.sin(a); for (const k of [1, -1]) this.put(c * r, y + s * r, z + (k * w) / 2, c, s, 0, i / seg, k > 0 ? 0 : 1, 2 + j); if (i) this.idx.push(at + i * 2 - 2, at + i * 2 - 1, at + i * 2 + 1, at + i * 2 - 2, at + i * 2 + 1, at + i * 2); }
    return this;
  }
  private put(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, pane: number) { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.uv.push(u, v); this.pane.push(pane); }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aPane', new THREE.Float32BufferAttribute(this.pane, 1));
    g.setIndex(this.idx); g.computeBoundingSphere(); return g;
  }
}
