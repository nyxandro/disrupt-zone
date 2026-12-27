/**
 * Мокрое стекло: готовый кадр плывёт, будто по экрану стекает вода, а капли преломляют его, как линзы. Один проход видеокарты, и только пока игрок мокрый.
 * Кадр берём прямо с экрана, поэтому проходу всё равно, как его рисовали — напрямую или через цепочку «высокого» качества.
 */
import * as THREE from 'three';
import type { DropGlass } from '../contracts';
import { seeded } from '../fx/draw';

/** Сдвиг картинки в долях высоты экрана: на прицеле, в середине и у краёв; и размазанность у краёв. */
const AIM = 0.004, MIDDLE = 0.012, EDGE = 0.03, SMEAR = 0.008;
const SIZE = 256;
/** Больше капель на экране не бывает: столько их в запасе (client/fx/overlay/liquid.ts). */
const MAX = 170, STRIDE = 8;

const VERT = 'in vec3 position; out vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const FRAG = `precision highp float;
uniform sampler2D uShot, uWater; uniform float uK, uT, uAspect; in vec2 vUv; out vec4 color;
void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y), c = vUv - .5;
  // Полосы вытянуты сверху вниз и сползают с разной скоростью: крупные медленно, мелкие быстрее.
  vec4 a = texture(uWater, p * vec2(1.25, .42) + vec2(0., uT * .19)), b = texture(uWater, p * vec2(2.1, .9) + vec2(.37, uT * .47));
  vec2 slope = (a.xy - .5) * 1.5 + (b.xy - .5) * .9;
  float aim = length(c * vec2(uAspect, 1.)), edge = smoothstep(.35, 1.05, length(c) * 2.), open = smoothstep(.05, .2, aim);
  vec2 shift = slope * mix(${AIM.toFixed(4)}, mix(${MIDDLE.toFixed(4)}, ${EDGE.toFixed(4)}, edge), open) * uK, inv = vec2(1. / uAspect, 1.);
  // Пять проб вдоль потока: и размазанность, и радужная кайма, как у настоящей капли.
  vec2 smear = vec2(.25, 1.) * ${SMEAR.toFixed(4)} * edge * uK;
  // Сдвиг проб у соседних точек разный: иначе на кирпичах видны пять отдельных копий.
  float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5;
  vec3 sum = vec3(0.);
  for (int i = -2; i <= 2; i++) {
    float f = (float(i) + grain * .9) * .5;
    vec3 w = vec3(1. - f * .75, 1., 1. + f * .75);
    sum += w * texture(uShot, clamp(vUv + (shift * (1. + f * .22) + smear * f) * inv, .001, .999)).rgb;
  }
  sum *= .2;
  // Свет ложится на гребни: по нему глаз и узнаёт воду.
  float lit = dot(slope, vec2(.45, .85)), see = uK * open * mix(.4, 1., edge);
  sum *= 1. - .3 * see * clamp(-lit * 2., 0., 1.);
  sum += vec3(.78, .92, 1.) * see * (.34 * pow(clamp(lit * 1.9, 0., 1.), 3.) + .05 * clamp(lit * 2., 0., 1.));
  color = vec4(sum, 1.);
}`;

const DROP_VERT = `in vec3 position; in vec4 place, form; uniform float uAspect, uPixel; out vec2 vQ, vTurn, vAt; out vec4 vSet;
void main() {
  float c = cos(form.z), s = sin(form.z); vec2 q = position.xy * form.xy, w = mat2(c, s, -s, c) * q * place.z;
  vQ = position.xy; vTurn = vec2(c, s); vAt = place.xy; vSet = vec4(place.z, place.w, form.w, uPixel / max(place.z, 1e-4));
  gl_Position = vec4((place.xy + w * vec2(1. / uAspect, 1.)) * 2. - 1., 0., 1.);
}`;
const DROP_FRAG = `precision highp float;
uniform sampler2D uShot; uniform float uAspect; in vec2 vQ, vTurn, vAt; in vec4 vSet; out vec4 color;
void main() {
  // Неровный край: у каждой капли свой.
  float a = atan(vQ.y, vQ.x), wide = .9 + .055 * sin(a * 2. + vSet.z * 1.7) + .04 * sin(a * 3. + vSet.z * 4.1), d = length(vQ) / wide;
  float body = smoothstep(1., 1. - vSet.w * 2.5, d) * vSet.y;
  if (body < .004) discard;
  // Капля — линза: внутри неё весь экран вверх ногами, у края он сжимается сильнее.
  vec2 q = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * vQ;
  vec2 uv = vAt - q * vSet.x * (1.9 + 2.6 * d * d * d) * vec2(1. / uAspect, 1.);
  uv = 1. - abs(1. - abs(uv));
  vec3 c = texture(uShot, clamp(uv, .002, .998)).rgb;
  float rim = smoothstep(.58, 1., d), low = clamp(.5 - q.y * .62, 0., 1.);
  c = c * (1.08 - .62 * rim * (1.05 - low)) + vec3(.03, .05, .07);
  c += vec3(.8, .93, 1.) * .5 * smoothstep(.5, .86, d) * smoothstep(1.02, .84, d) * low * low;
  c += smoothstep(.2, .1, length((q - vec2(-.33, .42)) * vec2(1., 1.45))) * .85;
  color = vec4(c, body);
}`;

/** Рельеф воды: наклоны поверхности из сотни волн, без шва по краям. */
function ripples(): THREE.DataTexture {
  const r = seeded(77), data = new Uint8Array(SIZE * SIZE * 4), turn = (Math.PI * 2) / SIZE;
  const waves = Array.from({ length: 44 }, () => { const x = 1 + Math.floor(r() * 9), y = Math.floor(r() * 7) - 3; return { x, y, ph: r() * 6.283, k: 1 / Math.hypot(x, y) ** 1.25 }; });
  const gx = new Float32Array(SIZE * SIZE), gy = new Float32Array(SIZE * SIZE);
  let top = 0;
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
    let x = 0, y = 0;
    for (const w of waves) { const s = Math.cos((w.x * i + w.y * j) * turn + w.ph) * w.k; x += s * w.x; y += s * w.y; }
    const n = j * SIZE + i; gx[n] = x; gy[n] = y; top = Math.max(top, Math.abs(x), Math.abs(y));
  }
  for (let n = 0; n < SIZE * SIZE; n++) { data[n * 4] = 127.5 + (gx[n] / top) * 127.5; data[n * 4 + 1] = 127.5 + (gy[n] / top) * 127.5; data[n * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, SIZE, SIZE);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

export class WetGlass implements DropGlass {
  /** Слабый компьютер: искажения нет вовсе, вместо него гуще пелена и капли. */
  off = false;
  private readonly u = { uShot: { value: null as THREE.Texture | null }, uWater: { value: ripples() }, uK: { value: 0 }, uT: { value: 0 }, uAspect: { value: 1 }, uPixel: { value: 0.001 } };
  private readonly beads = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * STRIDE), STRIDE);
  private readonly dots = new THREE.InstancedBufferGeometry();
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera();
  private readonly size = new THREE.Vector2();
  private shot: THREE.FramebufferTexture | null = null;

  constructor() {
    const look = { glslVersion: THREE.GLSL3, uniforms: this.u, depthTest: false, depthWrite: false } as const;
    const sheet = new THREE.BufferGeometry(), corners = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0];
    sheet.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3));
    this.dots.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
    this.dots.setAttribute('place', new THREE.InterleavedBufferAttribute(this.beads, 4, 0)); this.dots.setAttribute('form', new THREE.InterleavedBufferAttribute(this.beads, 4, 4));
    this.dots.instanceCount = 0; this.beads.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(new THREE.Mesh(sheet, new THREE.RawShaderMaterial({ ...look, vertexShader: VERT, fragmentShader: FRAG })),
      new THREE.Mesh(this.dots, new THREE.RawShaderMaterial({ ...look, vertexShader: DROP_VERT, fragmentShader: DROP_FRAG, transparent: true })));
    for (const o of this.scene.children) o.frustumCulled = false;
  }

  /** Куда капли пишут себя перед кадром. */
  get list(): Float32Array { return this.beads.array as Float32Array; }
  drops(n: number): void { this.dots.instanceCount = n; this.beads.needsUpdate = n > 0; }
  /** k — насколько залит экран, 0..1. */
  set(k: number, t: number): void { this.u.uK.value = k; this.u.uT.value = t % 600; }

  /** Вытереть насухо: бой кончился, а в меню капли двигать некому. */
  dry(): void { this.set(0, 0); this.drops(0); }

  /** Нарисовать поверх готового кадра. Сухому игроку это не стоит ничего. */
  draw(gl: THREE.WebGLRenderer): void { if (!this.off && (this.u.uK.value > 0.002 || this.dots.instanceCount > 0)) this.pass(gl); }

  /** Прогнать проход впустую под экраном загрузки: иначе первое обливание встало бы на сборке шейдера. */
  rehearse(gl: THREE.WebGLRenderer): void { this.drops(1); this.pass(gl); this.drops(0); }

  private pass(gl: THREE.WebGLRenderer): void {
    gl.getDrawingBufferSize(this.size);
    const { x: w, y: h } = this.size;
    if (this.shot?.image.width !== w || this.shot.image.height !== h) {
      this.shot?.dispose();
      this.shot = new THREE.FramebufferTexture(w, h);
      this.shot.magFilter = this.shot.minFilter = THREE.LinearFilter;
      this.u.uShot.value = this.shot; this.u.uAspect.value = w / h; this.u.uPixel.value = 1 / h;
    }
    gl.setRenderTarget(null);
    gl.copyFramebufferToTexture(this.shot);
    gl.render(this.scene, this.camera);
  }
}
