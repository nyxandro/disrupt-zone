/** Из чего собраны выходы врагов: рисунок крышки, обода, двери и вывески, их формы и шейдеры колодца, портала, света и тени. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dot, FAT, fill, line, rr, text, type G } from '../world/props/paint';
import { NOISE } from './machines/sheetShader';

/** Фиолетовый — «сейчас вылезут»; красный на полу уже занят ударами, туда прилетает. */
export const VIOLET = '#a24dff';
const DARK = '#1c1230', DEEP = '#0f0a1e', BODY = '#33254f', WHITE = '#fbf8ff', PALE = '#d9c4ff';

// ───────────────────────── рисунок ─────────────────────────
const W = 1024, H = 1536;
type Box = readonly [x: number, y: number, w: number, h: number];
const LID: Box = [0, 0, 512, 512], UNDER: Box = [512, 0, 512, 512], RIM: Box = [0, 512, 1024, 128], DOOR: Box = [0, 640, 500, 896], SIGN: Box = [512, 640, 512, 192], TRIM: Box = [520, 860, 120, 120], LAMP: Box = [660, 860, 120, 120];

/** Рисуем дважды: краски и отдельно то, что светится само, — на светящемся холсте всё остальное чёрное. */
function paint(g: G, lit: boolean): void {
  const c = (day: string, night = '#000000') => (lit ? night : day);
  fill(g, c(BODY), 0, 0, W, H);
  const at = ([x, y, w, h]: Box, draw: () => void) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(); g.restore(); };
  at(LID, () => {
    fill(g, c(DARK), 0, 0, 512, 512);
    // По краю — полосы, как на заводской крышке, только фиолетовые.
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; g.fillStyle = i % 2 ? c(VIOLET, '#7a2be0') : c(WHITE, '#3a3350'); g.beginPath(); g.moveTo(256 + Math.cos(a) * 208, 256 + Math.sin(a) * 208); g.arc(256, 256, 256, a + 0.06, a + 0.06 + Math.PI / 18); g.arc(256, 256, 208, a + Math.PI / 18, a, true); g.fill(); }
    dot(g, 256, 256, 200, c(DARK), c(DEEP), 10);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; dot(g, 256 + Math.cos(a) * 180, 256 + Math.sin(a) * 180, 9, c('#8f86ad')); }
    text(g, 'НАЙМ', 256, 262, { size: 150, max: 372, color: c(WHITE, '#c9a8ff'), font: FAT });
    text(g, 'корпорация ищет', 256, 150, { size: 34, max: 260, color: c(PALE, '#8a5ad8'), font: FAT });
    text(g, 'таланты под полом', 256, 366, { size: 34, max: 270, color: c(PALE, '#8a5ad8'), font: FAT });
    // Рука из-под пола: понятно и без букв.
    g.save(); g.translate(256, 86); g.scale(0.62, 0.62); g.fillStyle = c('#9be36a', '#4a7a2e'); g.beginPath(); g.roundRect(-13, -6, 26, 44, 6); g.fill();
    for (let i = 0; i < 4; i++) { g.save(); g.translate(-15 + i * 10, -4); g.rotate((i - 1.5) * 0.2); g.beginPath(); g.roundRect(-5, -34, 10, 38, 5); g.fill(); g.restore(); }
    g.save(); g.translate(-15, 12); g.rotate(-0.95); g.beginPath(); g.roundRect(-5, -26, 10, 30, 5); g.fill(); g.restore(); g.restore();
  });
  at(UNDER, () => {
    fill(g, c('#cfc3ea', '#1a1030'), 0, 0, 512, 512); dot(g, 256, 256, 232, c('#e9e0fb', '#241540'), c('#9a86c8'), 12);
    for (let i = 0; i < 4; i++) line(g, [[256, 256], [256 + Math.cos(i * Math.PI / 2 + 0.785) * 226, 256 + Math.sin(i * Math.PI / 2 + 0.785) * 226]], c('#b9a8de'), 14);
    rr(g, 56, 150, 400, 212, 26, c(VIOLET, '#6a22c8'), c(WHITE, '#9a6cf0'), 10);
    text(g, 'ПРИНЯТ!', 256, 232, { size: 92, max: 350, color: c(WHITE, '#e8d8ff'), font: FAT });
    text(g, 'испытательный срок — 5 секунд', 256, 316, { size: 30, max: 360, color: c(WHITE, '#b48cff'), font: FAT });
  });
  at(RIM, () => {
    fill(g, c(DEEP), 0, 0, W, 128); fill(g, c(VIOLET, '#8a35f0'), 0, 0, W, 9); fill(g, c(VIOLET, '#8a35f0'), 0, 114, W, 14);
    text(g, 'НАЙМ  •  НЕ НАСТУПАТЬ: ПОДБРОСИТ  •', 512, 64, { size: 74, max: 990, color: c(WHITE, '#a878ff'), font: FAT });
  });
  at(DOOR, () => {
    fill(g, c('#4a3672', '#0c0716'), 0, 0, 500, 896);
    for (const x of [0, 250]) { rr(g, x + 16, 20, 218, 856, 18, c('#5d4690', '#120a22'), c('#2a1c48'), 8); rr(g, x + 44, 60, 162, 150, 12, c(VIOLET, '#8d3bff'), c(DEEP), 10); fill(g, c('#ffffff', '#c79aff'), x + 60, 76, 40, 118); }
    fill(g, c(DEEP), 0, 330, 500, 230); fill(g, c(VIOLET, '#7a2be0'), 0, 330, 500, 12); fill(g, c(VIOLET, '#7a2be0'), 0, 548, 500, 12);
    text(g, 'НАЙМ', 250, 448, { size: 190, max: 470, color: c(WHITE, '#cbaaff'), font: FAT });
    text(g, 'опыт не нужен', 250, 640, { size: 56, max: 400, color: c(PALE, '#7a4cd0'), font: FAT }); text(g, 'совесть тоже', 250, 712, { size: 56, max: 400, color: c(PALE, '#7a4cd0'), font: FAT });
    fill(g, c(DEEP), 247, 0, 6, 896);
  });
  at(SIGN, () => { fill(g, c(DEEP, '#1a0a38'), 0, 0, 512, 192); g.strokeStyle = c(VIOLET, '#a050ff'); g.lineWidth = 12; g.strokeRect(12, 12, 488, 168); text(g, 'НАЙМ', 256, 82, { size: 112, max: 440, color: c(WHITE, '#f0e4ff'), font: FAT }); text(g, 'вход для новеньких', 256, 152, { size: 34, max: 420, color: c(PALE, '#b07cff'), font: FAT }); });
  at(TRIM, () => fill(g, c('#5a4a80'), 0, 0, 120, 120));
  at(LAMP, () => fill(g, c(VIOLET, '#b466ff'), 0, 0, 120, 120));
}
function canvas(lit: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas'), k = lit ? 0.5 : 1;
  c.width = W * k; c.height = H * k;
  const g = c.getContext('2d');
  if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для люков');
  g.scale(k, k); paint(g, lit);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
  return t;
}

// ───────────────────────── формы ─────────────────────────
/** Развёртка в долях куска холста → доли всего холста. */
const uv = (b: Box, u: number, v: number): [number, number] => [(b[0] + u * b[2]) / W, 1 - (b[1] + (1 - v) * b[3]) / H];
/** Пересчитать развёртку по местам вершин: на кусок холста b. */
function wrap(g: THREE.BufferGeometry, b: Box, f?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => [number, number]): THREE.BufferGeometry {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) { const [u, v] = f ? f(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)) : [0.5, 0.5]; t.setXY(i, ...uv(b, u, v)); }
  return g;
}
const join = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()));
  if (!g) throw new Error('ENTRY_SHAPE_BROKEN: детали люка не склеились');
  for (const p of parts) p.dispose();
  return g;
};
const box = (w: number, h: number, d: number, x: number, y: number, z: number, on: Box) => wrap(new THREE.BoxGeometry(w, h, d).translate(x, y, z), on);

/** Обод вокруг дыры, радиус дыры — 1: надпись по кругу трижды, буквы вершинами к дыре — читаются с ближнего края. Лицом вверх. */
export function rimShape(): THREE.BufferGeometry {
  // Снаружи — юбка до пола: обод приподнят, чтобы его не съедали трава и ворс ковра.
  const N = 72, prof = [[1.0, -0.1, 0], [1.0, 0.07, 0.06], [1.24, 0.075, 0.94], [1.34, -0.2, 1]] as const, pos: number[] = [], tex: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) for (const [r, y, v] of prof) { const a = (i / N) * Math.PI * 2; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); const [, t] = uv(RIM, 0, 1 - v); tex.push((i / N) * 3, t); }
  for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const o = i * 4 + j; idx.push(o, o + 1, o + 4, o + 1, o + 5, o + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(idx.reverse()); g.computeVertexNormals();
  return g;
}
/** Крышка: петля в начале координат, сама лежит в сторону -Z, верх +Y. Буквы читаются со стороны -Z. */
export function lidShape(): THREE.BufferGeometry {
  const R = 0.99, disc = wrap(new THREE.CylinderGeometry(R, R * 0.97, 0.12, 48), TRIM);
  const p = disc.getAttribute('position'), n = disc.getAttribute('normal'), t = disc.getAttribute('uv');
  for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) > 0.9) { const up = n.getY(i) > 0; t.setXY(i, ...uv(up ? LID : UNDER, 0.5 - p.getX(i) / (2 * R), 0.5 + ((up ? 1 : -1) * p.getZ(i)) / (2 * R))); }
  return join([disc, box(0.5, 0.05, 0.1, 0, 0.09, -0.86, LAMP), box(0.34, 0.1, 0.16, 0.42, 0.03, 0.94, TRIM), box(0.34, 0.1, 0.16, -0.42, 0.03, 0.94, TRIM)]).translate(0, 0.02, -1);
}
/** Насколько полотно двери стоит от стены, м: перед створками лифта и плинтусами, а не за ними. */
const PROUD = 0.2;
/** Рама двери: проём от -1 до 1 вширь и от 0 до 1 ввысь, наружу смотрит -Z. */
export function frameShape(): THREE.BufferGeometry {
  const sign = wrap(new THREE.BoxGeometry(1.7, 0.2, 0.3).translate(0, 1.2, -0.17), TRIM, (_x, _y, _z) => [0.5, 0.5]);
  const p = sign.getAttribute('position'), n = sign.getAttribute('normal'), t = sign.getAttribute('uv');
  for (let i = 0; i < p.count; i++) if (n.getZ(i) < -0.9) t.setXY(i, ...uv(SIGN, 0.5 - p.getX(i) / 1.7, (p.getY(i) - 1.1) / 0.2));
  return join([sign, box(0.2, 1.08, 0.3, -1.1, 0.54, -0.15, TRIM), box(0.2, 1.08, 0.3, 1.1, 0.54, -0.15, TRIM), box(2.4, 0.09, 0.3, 0, 1.045, -0.15, TRIM),
    box(0.07, 1, 0.03, -1.04, 0.5, -0.31, LAMP), box(0.07, 1, 0.03, 1.04, 0.5, -0.31, LAMP), box(2.14, 0.03, 0.03, 0, 1.015, -0.31, LAMP), box(2.5, 0.03, 0.62, 0, 0.012, -0.3, TRIM)]);
}
/** Вывеска над люком: видна поверх травы и ящиков. Лицом в +Z. */
export const signShape = (): THREE.BufferGeometry => wrap(new THREE.PlaneGeometry(1, 0.375), SIGN, (x, y) => [x + 0.5, y / 0.375 + 0.5]);
/** Полотно двери: сами створки и коридор за ними рисует шейдер. Смотрит в -Z. */
export const faceShape = (): THREE.BufferGeometry => new THREE.PlaneGeometry(2, 1).rotateY(Math.PI).translate(0, 0.5, -PROUD);
export const discShape = (): THREE.BufferGeometry => new THREE.CircleGeometry(1.01, 48).rotateX(-Math.PI / 2);
export const quadShape = (): THREE.BufferGeometry => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
export const beamShape = (): THREE.BufferGeometry => new THREE.CylinderGeometry(1.25, 0.94, 1, 32, 1, true).translate(0, 0.5, 0);

// ───────────────────────── материалы ─────────────────────────
/** Общее начало: место в осях детали, глаз в тех же осях, настройки детали vA. */
const VERT = /* glsl */ `
attribute vec4 aA; varying vec3 vP, vEye; varying vec2 vUv; flat varying vec4 vA; flat varying vec3 vSize;
void main() {
  mat4 m = modelMatrix * instanceMatrix; vP = position; vUv = uv; vA = aA; vEye = (inverse(m) * vec4(cameraPosition, 1.)).xyz;
  vSize = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz));
  vec4 w = m * vec4(position, 1.); vec3 to = cameraPosition - w.xyz; float far = length(to); w.xyz += to / max(far, .001) * min(.012 + far * .0025, far * .3);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const HEAD = /* glsl */ `
uniform float uTime; uniform sampler2D uArt, uLit; varying vec3 vP, vEye; varying vec2 vUv; flat varying vec4 vA; flat varying vec3 vSize;
${NOISE}
const vec3 HOT = vec3(.95, .55, 2.1), VIO = vec3(.36, .07, 1.05), DIM = vec3(.03, .012, .075);
void done(vec3 col, float a, float add) { gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  a = clamp(a, 0., 1.); gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - add)); }`;

/** vA: x — насколько открыто 0..1, y — 0 колодец под люком, 1 — воронка кольца, z — случайность, w — яркость. */
const HOLE = /* glsl */ `${HEAD}
void main() {
  float r = length(vP.xz), an = atan(vP.x, vP.z);
  if (vA.y > .5) {
    // Воронка: рукава закручиваются к белой середине, край рваный.
    float edge = vA.x * (1. + .07 * sin(an * 7. + uTime * 5.) + .05 * sin(an * 13. - uTime * 7.)); if (r > edge) discard;
    float k = r / max(edge, .001), arm = .5 + .5 * sin(an * 4. + log(k + .06) * 6. + uTime * 9.), n = fbm(vec2(an * 1.6 + uTime, k * 4. - uTime * 2.));
    vec3 col = mix(VIO * .5, HOT, smoothstep(.35, .95, arm * .75 + n * .45)); col = mix(vec3(2.4, 2., 3.), col, smoothstep(.0, .42, k)); col = mix(col, HOT * 1.5, smoothstep(.86, 1., k));
    done(col * vA.w, 1., 0.); return;
  }
  // Колодец настоящей глубины: луч взгляда ищет стенку или дно.
  vec3 d = normalize(vec3(vP.x, 0., vP.z) - vEye); if (d.y > -.02) d.y = -.02;
  float A = dot(d.xz, d.xz) + 1e-5, B = dot(vP.xz, d.xz), C = min(dot(vP.xz, vP.xz) - 1.02, -.001), t = (-B + sqrt(max(B * B - A * C, 0.))) / A, y = t * d.y, deep = 3.4; vec3 col;
  if (y < -deep) { vec2 q = vP.xz + d.xz * (deep / -d.y); float s = fbm(q * 2.4 + vec2(uTime * 1.3, -uTime)); col = mix(VIO, vec3(1.9, 1.35, 2.6), .35 + s * .8); }
  else {
    vec2 q = vP.xz + d.xz * t; float a = atan(q.x, q.y), k = clamp(-y / deep, 0., 1.), rib = smoothstep(.1, .0, abs(fract(-y * 1.9 + uTime * .9) - .5) - .06), panel = smoothstep(.04, .0, abs(fract(a * 1.9099) - .5) - .46);
    col = mix(DIM, VIO * 1.5, pow(k, 1.1)) * (1. - .45 * panel) + HOT * rib * (.18 + k * .7);
    // Лесенка: по ней и лезут.
    float side = abs(a) * 1.; float rail = smoothstep(.035, .0, abs(side - .3)), step1 = smoothstep(.05, .0, abs(fract(-y * 3.2) - .5) - .12) * step(side, .3); col = mix(col, vec3(.02, .01, .04), max(rail, step1) * .9);
  }
  col = mix(col, DIM, smoothstep(.93, 1., r) * .6);
  done(col * vA.w, 1., 0.);
}`;
/** Столб света. vA: x — плотность, y — скорость дыма, z — случайность. */
const BEAM = /* glsl */ `${HEAD}
void main() {
  float h = vP.y, an = atan(vP.x, vP.z), n = fbm(vec2(an * 2.2 + vA.z * 9., h * 2.2 - uTime * (1. + vA.y))), ray = .5 + .5 * sin(an * 9. + vA.z * 20. + sin(uTime * 1.7) * 2.), a = pow(1. - h, 1.7) * (.35 + .75 * n + .3 * ray) * vA.x;
  a *= smoothstep(.0, .05, h);
  done(mix(VIO * 1.5, HOT, n * (1. - h) * .8), a * .58, .22);
}`;
/** Рисунок на полу. vA: x — ход предупреждения, y — 0 свет вокруг люка, 1 — мишень падающего, z — случайность, w — плотность. */
const FLOOR = /* glsl */ `${HEAD}
void main() {
  vec2 p = vP.xz; float r = length(p), an = atan(p.x, p.y); if (r > 1.) discard;
  if (vA.y < .5) { float n = fbm(p * 5. + uTime * .7), a = smoothstep(1., .5, r) * smoothstep(.36, .52, r) * (.55 + .6 * n); done(VIO * 1.5, a * vA.w, .12); return; }
  // Тень растёт, а четыре уголка съезжаются к ней: видно и на чёрном полу, и на белом.
  float k = vA.x, blob = .16 + .5 * k, dark = smoothstep(blob, blob * .7, r) * (.5 + .4 * k), at = mix(.94, blob + .1, k), w = fwidth(r) * 1.2;
  float turn = an + uTime * 1.1, seg = abs(fract(turn * .63662) - .5), arc = smoothstep(.34, .31, seg) * smoothstep(.06 + w, .045, abs(r - at)), ink = smoothstep(.38, .35, seg) * smoothstep(.12 + w, .095, abs(r - at));
  // Стрелки к середине: «сюда падает».
  float s = (r - blob) / max(1. - blob, .01), side = abs(fract(an * .63662 + .5) - .5) * 1.5708 * r, ch = fract(s * 2.2 + uTime * 1.9), tip = smoothstep(.03 + w, .0, abs(ch - .3 - side * 1.5) - .13) * step(side, .19) * step(blob, r) * smoothstep(1., .7, r);
  float lit = max(arc, tip * .9), a = max(max(dark, ink * .85), lit);
  done(mix(vec3(.012, .004, .03), mix(VIO * 1.7, HOT, .22), lit), a * vA.w, .12 * lit);
}`;
/** Дверь. vA: x — открыта 0..1, y — дрожь, z — случайность, w — яркость. */
const FACE = /* glsl */ `${HEAD}
uniform vec4 uDoor;
void main() {
  float open = vA.x, jolt = vA.y * (n1(uTime * 31. + vA.z * 7.) - .5) * .09, x = -vP.x, y = vP.y, half1 = x < 0. ? -1. : 1.;
  float gap = open + max(jolt, 0.) + vA.y * .035;
  if (abs(x) > gap) {
    float u = x - half1 * gap; vec2 q = uDoor.xy + vec2(u * .5 + .5, clamp(y + jolt * .2, 0., 1.)) * uDoor.zw; vec3 col = texture2D(uArt, q).rgb, lit = texture2D(uLit, q).rgb;
    float shade = .62 + .3 * y + .12 * smoothstep(.0, .25, abs(x) - gap); col = col * shade * .85 + lit * 1.5 * vA.w + VIO * smoothstep(.16, .0, abs(x) - gap) * .9; done(col, 1., 0.); return;
  }
  // Коридор за створками: стены, пол и светящаяся дальняя стенка.
  vec3 o = vec3(vP.x * vSize.x, y * vSize.y, 0.), e = vEye * vSize, d = normalize(vec3(o.x, o.y, vP.z * vSize.z) - e); d.z = max(d.z, .02);
  float hx = (d.x > 0. ? vSize.x - o.x : -vSize.x - o.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), hy = (d.y > 0. ? vSize.y - o.y : -o.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y), L = 4.5, hz = L / d.z, t = min(min(abs(hx), abs(hy)), hz); vec3 q = o + d * t; float k = clamp(q.z / L, 0., 1.);
  vec3 col = mix(DIM * 2., VIO * 1.3, k); float ring = smoothstep(.1, .0, abs(fract(q.z * 1.1 + uTime * 1.2) - .5) - .07);
  if (t >= hz - .001) { col = mix(HOT, vec3(2.4, 2., 3.), smoothstep(1.4, .2, length((q.xy - vec2(0., vSize.y * .45))))); } else col += HOT * ring * (.25 + k * .8);
  col += HOT * .9 * smoothstep(.07, .0, gap - abs(x)); done(col * vA.w, 1., 0.);
}`;

/** Всё, из чего рисуются выходы: одно на уровень. */
export function entryKit() {
  const map = canvas(false), lit = canvas(true), time: THREE.IUniform<number> = { value: 0 };
  const solid = new THREE.MeshStandardMaterial({ name: 'entry', map, emissiveMap: lit, emissive: '#ffffff', emissiveIntensity: 1.1, roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide });
  const [u0, v0] = uv(DOOR, 0, 0), [u1, v1] = uv(DOOR, 1, 1);
  const uniforms = { uTime: time, uArt: { value: map }, uLit: { value: lit }, uDoor: { value: new THREE.Vector4(u0, v0, u1 - u0, v1 - v0) } };
  const shader = (name: string, fragmentShader: string, soft: boolean) => new THREE.ShaderMaterial({ name: `entry:${name}`, uniforms, vertexShader: VERT, fragmentShader, side: soft ? THREE.DoubleSide : THREE.FrontSide, transparent: soft, forceSinglePass: true, premultipliedAlpha: soft, depthWrite: !soft });
  const mats = { solid, hole: shader('hole', HOLE, false), face: shader('face', FACE, false), beam: shader('beam', BEAM, true), floor: shader('floor', FLOOR, true) };
  mats.hole.side = THREE.DoubleSide;
  return { time, mats, dispose() { map.dispose(); lit.dispose(); for (const m of Object.values(mats)) m.dispose(); } };
}
