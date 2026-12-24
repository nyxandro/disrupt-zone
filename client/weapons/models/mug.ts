/**
 * Кружка лучшего сотрудника: фарфор под глазурью, золотая каёмка, штамп «УВОЛЕН», остывший кофе с грустной пенкой.
 * Начало координат — середина ручки: за неё кружку и держат. Ось кружки параллельна Y.
 */
import * as THREE from 'three';
import { FONT, text, type G } from './atlas';
import { deskForged, deskPart, dress, ink, stick } from './deskArt';
import { fillet, type Forge, GOLD } from './forge';
import { ear, type Knot, rows } from './rings';

const RED = '#d92b36', INK = '#22222c';
/** Надпись под глазурью: чуть неровная печать, как у подарочных кружек. */
const AWARD = ink('mug/award', 0, 756, 2.2, 200, 120, (g, w, h) => {
  const star = (x: number, y: number, r: number) => { const l = g.createLinearGradient(x - r, y - r, x + r, y + r); l.addColorStop(0, '#ffe9a0'); l.addColorStop(0.5, '#e6a61e'); l.addColorStop(1, '#a86a08'); g.fillStyle = l; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283, q = i & 1 ? r * 0.44 : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.closePath(); g.fill(); g.strokeStyle = '#8a5406'; g.lineWidth = 0.8; g.stroke(); };
  star(w / 2, 15, 14); star(w / 2 - 30, 18, 7.5); star(w / 2 + 30, 18, 7.5);
  text(g, 'ЛУЧШИЙ', w / 2, 45, 28, INK, w - 20); text(g, 'СОТРУДНИК', w / 2, 70, 26, INK, w - 12);
  g.font = `700 12px ${FONT}`; g.fillStyle = INK; g.textAlign = 'center'; g.fillText('месяца', 40, 90);
  stamp(g, w * 0.6, 98, 'УВОЛЕН', -0.1, 0.72);
});
/** Резиновый штамп: краска легла не везде. */
function stamp(g: G, x: number, y: number, s: string, a: number, k: number) {
  const c = document.createElement('canvas'); c.width = 420; c.height = 150; const q = c.getContext('2d')!; q.scale(2.6, 2.6);
  q.strokeStyle = '#d3131f'; q.lineWidth = 3.4; q.strokeRect(5, 9, 150, 40); q.lineWidth = 1; q.strokeRect(9.5, 13.5, 141, 31); q.font = `900 27px ${FONT}`; q.fillStyle = '#d3131f'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s, 80, 30.5, 132);
  q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { const r = Math.sin(i * 78.2) * 4375.8, u = Math.sin(i * 12.9) * 9437.1; q.globalAlpha = 0.35 + (i % 5) * 0.12; q.beginPath(); q.arc((r - Math.floor(r)) * 160, (u - Math.floor(u)) * 58, 0.4 + (i % 7) * 0.16, 0, 7); q.fill(); }
  g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.globalAlpha = 0.92; g.drawImage(c, -80, -29, 161.5, 57.7); g.restore();
}
const THREAT = ink('mug/threat', 444, 756, 2.2, 200, 120, (g, w) => {
  text(g, 'ТРОНЕШЬ —', w / 2, 34, 29, INK, w - 14); text(g, 'КИНУ', w / 2, 74, 46, RED, w - 60);
  g.strokeStyle = RED; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(44, 100); g.bezierCurveTo(80, 94, 120, 106, 158, 97); g.stroke();
});
/** Пенка с выражением лица. */
const FOAM = ink('mug/foam', 664, 532, 2.2, 100, 100, (g, w) => {
  const c = w / 2, wob = (a: number) => 1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7) + 0.02 * Math.sin(a * 13);
  for (const [r, color] of [[47, 'rgba(150,88,44,.55)'], [42, 'rgba(196,138,84,.8)'], [37, '#e2c093'], [31, '#eed6b0']] as const) { g.fillStyle = color; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * 6.2832, q = r * wob(a + r); g.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q); } g.fill(); }
  g.strokeStyle = g.fillStyle = '#5a2c12'; g.lineCap = 'round'; g.lineWidth = 5.5;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(c + s * 12, c - 9, 4.2, 6.2, 0, 0, 7); g.fill(); }
  g.beginPath(); g.arc(c, c + 25, 14, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 33 + (i % 5) * 2.8; g.lineWidth = 0.7; g.strokeStyle = 'rgba(90,44,18,.55)'; g.fillStyle = 'rgba(255,240,214,.7)'; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 0.9 + (i % 4) * 0.55, 0, 7); g.fill(); g.stroke(); }
});

/** Ось кружки относительно ручки и горлышко — отсюда идёт пар. */
const REACH = 0.0745, TURN = -0.62, H = 0.097, HANDLE_Y = 0.036, LEVEL = 0.0835;
const AXIS = [Math.cos(TURN) * REACH, -HANDLE_Y, Math.sin(TURN) * REACH] as const;
/** Середина кружки в её системе: вокруг неё она кувыркается в полёте. */
export const MUG_MID = new THREE.Vector3(AXIS[0], AXIS[1] + H / 2, AXIS[2]);

function body(f: Forge) {
  const n = 30, glaze = { rough: 0.24, tex: 'none', wear: 0 } as const, white = '#cfcabd';
  // Снаружи: губа, стенка с едва заметным пузом, скруглённое дно; донный ободок без глазури — шершавый бисквит
  f.turned([...fillet([[0.0398, H - 0.0016], [0.0405, H, 0.0014], [0.0436, H, 0.0015], [0.0432, H - 0.012]], 2, false), [0.0431, 0.068], [0.0434, 0.045], [0.0431, 0.022], ...fillet([[0.0428, 0.014], [0.0412, 0.0042, 0.008], [0.0358, 0.0026, 0.002], [0.035, 0.0018]], 3, false)], white, 0, 0, 0, glaze, n);
  f.turned([[0.035, 0.0018], [0.0346, 0], [0.0316, 0], [0.0308, 0.0024], [0, 0.0032]], '#d7c7ad', 0, 0, 0, { rough: 0.85, tex: 'cast', texK: 0.4 }, n);
  // Внутри глазурь в цвет ручки, кофе уходит в темноту
  f.turned([[0.0384, LEVEL - 0.012], [0.0394, LEVEL + 0.004], [0.0398, H - 0.0016]], RED, 0, 0, 0, { ...glaze, shade: (p) => Math.min(0.8, Math.max(0, 0.7 - (p.y - AXIS[1] - LEVEL) * 45)) }, n);
  // Золотая каёмка, местами стёртая губами
  f.turned([[0.0403, H - 0.0001], [0.0411, H + 0.00028], [0.0428, H + 0.0002], [0.0438, H - 0.0011], [0.0435, H - 0.0034]], '#e9b13c', 0, 0, 0, { ...GOLD, tex: 'none', rough: 0.36, wear: 0, tint: (p, c) => { const a = Math.atan2(p.z - AXIS[2], p.x - AXIS[0]); if (Math.sin(a * 2 + 1) > 0.9) c.set('#f1e3bd'); } }, n);
  f.turned([[0.04335, 0.0148], [0.0433, 0.0126]], '#e9b13c', 0, 0, 0, { ...GOLD, tex: 'none', rough: 0.36, wear: 0 }, n);
}
/** Печать на стенке: дуга шириной span рад вокруг угла a. */
const print = (name: string, a: number, span: number, y0: number, y1: number) => dress(rows([y0, y1].map((y, j) => Array.from({ length: 13 }, (_, i): Knot => { const q = a + (0.5 - i / 12) * span, c = Math.cos(q), s = Math.sin(q); return [c * 0.04358, y, s * 0.04358, c, 0, s, i / 12, j]; })), false), name);

function coffee(f: Forge) {
  const n = 26;
  f.turned([[0.0389, 0.0016], [0.0374, 0.0002], [0.03, 0], [0, 0]], '#4a2410', 0, 0, LEVEL, { rough: 0.16, tex: 'none', wear: 0, ao: 0.08, tint: (p, c) => { const r = Math.hypot(p.x - AXIS[0], p.z - AXIS[2]) / 0.0389; if (r > 0.94) c.set('#b06a2c'); else if (r > 0.7) c.set('#5c2e14'); } }, n);
  f.at(0, 0, LEVEL + 0.0003, { rz: 1.9 }, () => stick(f, FOAM, 0.0745, 0.0745, '#4a2410', 0, 0, 0, { rough: 0.5, tex: 'none', ao: 0 }));
}
/** Капля: круглая голова, хвост к точке, откуда её вырвало. */
function drop(f: Forge, x: number, y: number, z: number, r: number, dir: readonly [number, number, number], long: number) {
  f.at(x, y, z, { dir }, () => f.lathe([[0, r], [r * 0.7, r * 0.74], [r, 0], [r * 0.72, -r * 0.9], [r * 0.3, -r * long * 0.7], [0, -r * long]], '#3d1d0c', 0, 0, 0, { rough: 0.14, tex: 'none', wear: 0, ao: 0 }, 8));
}
/** Волна через край и подтёки: кружку уже кто-то дёрнул. */
function spill(f: Forge) {
  const c = '#3d1d0c', wet = { rough: 0.14, tex: 'none', wear: 0, ao: 0 } as const;
  for (const [a, y, r] of [[2.5, 0.036, 0.0024], [2.72, 0.062, 0.0018], [-0.5, 0.05, 0.0021]]) {
    const x = Math.cos(a), z = Math.sin(a), at = (q: number, h: number) => [x * q, h, z * q];
    f.hose([at(0.0375, LEVEL + 0.001), at(0.0393, H - 0.002), at(0.0418, H + 0.0008), at(0.0439, H - 0.004), at(0.0436, (H + y) / 2), at(0.0438, y)], (t) => r * (t > 0.86 ? 1.4 * Math.sqrt(Math.max(0.02, 1 - ((t - 0.86) / 0.14) ** 2)) : 0.6 + 0.8 * Math.max(0, t - 0.5) ** 1.4), c, { ...wet, rad: 7, pace: (t) => (t < 0.7 ? t * 1.2286 : 0.86 + 0.14 * Math.sin(((t - 0.7) / 0.3) * 1.5708)) }, 18);
  }
}
function handle(f: Forge) {
  f.add(ear([[0.0415, 0.0815], [0.052, 0.0852], [0.0655, 0.0825], [0.0742, 0.069], [0.0748, 0.05], [0.0712, 0.033], [0.0595, 0.0205], [0.0415, 0.0195]], (t) => 0.0062 + 0.0036 * (Math.abs(t - 0.5) * 2) ** 3, (t) => 0.0042 + 0.0032 * (Math.abs(t - 0.5) * 2) ** 5, 26, 10), RED, 0, 0, 0, { rough: 0.26, tex: 'none', wear: 0 });
}

const mugShape = () => deskForged('fly/mug', (f) => {
  f.at(...AXIS, { ry: -TURN }, () => {
    // Ручка смотрит на начало координат
    f.at(0, 0, 0, { ry: Math.PI }, () => handle(f));
    f.at(0, 0, 0, { rx: -Math.PI / 2 }, () => { body(f); coffee(f); });
    f.add(print(AWARD, 1.18, 1.75, 0.024, 0.0704), '#cfcabd', 0, 0, 0, { rough: 0.24, tex: 'none', clear: true, rawUv: true });
    f.add(print(THREAT, -1.35, 1.75, 0.024, 0.0704), '#cfcabd', 0, 0, 0, { rough: 0.24, tex: 'none', clear: true, rawUv: true });
    spill(f);
  });
});

/** Пар: две ленты поднимаются от кофе, где бы кружка ни была и как бы ни вертелась. */
function steam(): THREE.Mesh {
  const g = new THREE.PlaneGeometry(1, 1, 1, 10), m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uDrift: { value: new THREE.Vector3() } },
    vertexShader: /* glsl */`uniform float uT; uniform vec3 uDrift; varying vec2 vP;
      void main() {
        vP = uv; float s = length(modelMatrix[0].xyz), k = uv.y; vec3 up = normalize(vec3(0., 1., 0.) + uDrift * 1.0);
        vec4 c = viewMatrix * vec4((modelMatrix * vec4(0., 0., 0., 1.)).xyz + up * k * .15 * s, 1.);
        vec2 dir = normalize((viewMatrix * vec4(up, 0.)).xy + vec2(0., 1e-4)); c.xy += vec2(dir.y, -dir.x) * (position.x * mix(.052, .085, k) + sin(k * 7. - uT * 3.2) * .011 * k) * s;
        gl_Position = projectionMatrix * c;
      }`,
    fragmentShader: /* glsl */`uniform float uT; varying vec2 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
      void main() {
        vec2 p = vP; float x = abs(p.x - .5) * 2.;
        float w = n(vec2(p.x * 4.5, p.y * 3.2 - uT * 1.7)) * .65 + n(vec2(p.x * 10. + 7., p.y * 6.5 - uT * 2.6)) * .35;
        float a = smoothstep(.36, .78, w) * (1. - x * x) * smoothstep(0., .14, p.y) * (1. - smoothstep(.35, 1., p.y)); if (a < .01) discard;
        gl_FragColor = vec4(1., .985, .96, a * .5);
      }` });
  const o = new THREE.Mesh(g, m); o.position.set(AXIS[0], AXIS[1] + LEVEL, AXIS[2]); o.frustumCulled = false; o.renderOrder = 3; o.userData.soft = true;
  o.onBeforeRender = () => { m.uniforms.uT.value = performance.now() / 1000 % 1000; };
  return o;
}
export interface Mug { object: THREE.Group; /** Куда сносит пар: против хода, в осях мира. */ drift: THREE.Vector3 }
export function buildMug(): Mug {
  const object = new THREE.Group(), s = steam(); object.add(deskPart(mugShape()), s);
  return { object, drift: (s.material as THREE.ShaderMaterial).uniforms.uDrift.value as THREE.Vector3 };
}
/** Брызги, что летят вместе с кружкой: язык кофе через край и капли. Ось — как у кружки. */
export const splash = () => deskForged('fly/splash', (f) => {
  f.at(...AXIS, {}, () => {
    const wet = { rough: 0.14, tex: 'none', wear: 0, ao: 0 } as const;
    f.hose([[-0.01, LEVEL - 0.004, 0.004], [0.002, LEVEL + 0.012, 0.002], [0.016, LEVEL + 0.032, -0.004], [0.036, LEVEL + 0.043, -0.012], [0.056, LEVEL + 0.038, -0.016]], (t) => 0.0135 * (1 - t) ** 0.8 + 0.0048 * Math.exp(-(((t - 0.9) / 0.1) ** 2)) + (t > 0.97 ? 0 : 0.0008), '#3d1d0c', { ...wet, rad: 9, caps: true }, 16);
    f.hose([[0.012, LEVEL - 0.004, -0.012], [0.02, LEVEL + 0.012, -0.018], [0.025, LEVEL + 0.022, -0.028]], (t) => 0.0085 * (1 - t) ** 0.7 + 0.0032 * Math.exp(-(((t - 0.88) / 0.12) ** 2)), '#3d1d0c', { ...wet, rad: 8, caps: true }, 10);
    ([[0.074, 0.032, -0.02, 0.0055], [0.05, 0.062, -0.004, 0.0042], [0.03, 0.036, -0.044, 0.0036], [0.088, 0.018, -0.006, 0.0032], [0.012, 0.055, 0.014, 0.003], [0.062, 0.05, -0.036, 0.0026]] as const).forEach(([x, y, z, r], i) => drop(f, x, LEVEL + y, z, r, [x, y - 0.02, z], 2 + (i % 3) * 0.7));
  });
});
