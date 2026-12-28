/**
 * Форма выбоины: сплошная функция от точки стены, одна на все двенадцать семейств. Считать её в каждом кадре дорого — полсотни выборок
 * на замер, — поэтому видеокарта снимает с неё слепок один раз (./craterBake), а в кадре читает готовое (./craterShade).
 */
import * as THREE from 'three';

/** Слепок шире самой выбоины во столько раз: дальше неё не заходят ни сколы, ни трещины. */
export const REACH = 1.8;

const N = 128, CELLS = 16;
/** Гладкий бесшовный шум: четыре независимых поля в одном рисунке. */
export function noise(): THREE.DataTexture {
  const grid = Array.from({ length: 4 }, (_, k) => { let s = 71 + k * 977; return Float32Array.from({ length: CELLS * CELLS }, () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }); });
  const d = new Uint8Array(N * N * 4), ease = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let k = 0; k < 4; k++) {
    const fx = (x / N) * CELLS, fy = (y / N) * CELLS, x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = (x0 + 1) % CELLS, y1 = (y0 + 1) % CELLS, u = ease(fx - x0), v = ease(fy - y0), g = grid[k];
    const a = g[y0 * CELLS + x0] + (g[y0 * CELLS + x1] - g[y0 * CELLS + x0]) * u, b = g[y1 * CELLS + x0] + (g[y1 * CELLS + x1] - g[y1 * CELLS + x0]) * u;
    d[(y * N + x) * 4 + k] = Math.round((a + (b - a) * v) * 255);
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** Общее у слепка и кадра. */
export const BASE = /* glsl */ `
uniform sampler2D uNoise;
/** Размах трещины в слепке, м. */
const float CRACK = 0.016;
float h1(float p) { return fract(sin(p * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
/** Шум с частотой f ячеек на метр, примерно −1…1; непрерывен через угол стены. */
float n3(vec3 p, float f) { p = (p + vK.z) * f / 16.0; return (textureLod(uNoise, p.xy, 0.0).r + textureLod(uNoise, p.yz + 0.37, 0.0).g + textureLod(uNoise, p.zx + 0.71, 0.0).b - 1.5) * 1.1; }
vec2 onFace(vec3 p) { return abs(vNw.x) > 0.5 ? p.zy : abs(vNw.y) > 0.5 ? p.xz : p.xy; }
/** Номер и место внутри кирпича или плитки; ряды с перевязкой сдвинуты через один. */
vec4 brickAt(vec2 uv, vec2 cell) { float row = floor(uv.y / cell.y), bond = mod(vK.w, 2.0); uv.x += bond * mod(row + 1.0, 2.0) * cell.x * 0.5; return vec4(floor(uv.x / cell.x), row, fract(uv / cell)); }
/** Самое глубокое место у семейства на этой ступени, м: им же измерена глубина в слепке. */
float deepest() {
  float fam = vK.x, L = vK.y;
  return fam < 0.5 ? (L < 1.0 ? 0.018 : L < 2.0 ? 0.04 : 0.12) : fam < 1.5 ? (L < 1.05 ? 0.026 : L < 2.0 ? 0.05 : 0.15) : fam > 4.5 && fam < 6.5 ? 0.1 : fam > 9.5 && fam < 10.5 ? 0.05 : L < 1.0 ? 0.034 : L < 2.0 ? 0.09 : 0.16;
}`;

/**
 * Программа слепка. Первый рисунок: глубина в двух половинках, расстояние до трещины со знаком и сила трещины. Второй: доля содранного,
 * доля глубокого слоя, зерно (шов у кирпича, номер грани у камня), пыль и бахрома по краю.
 * Все замеры идут одним циклом с одним вызовом pit: компилятор Direct3D подставляет тело функции в каждое место вызова и разворачивает
 * циклы с известным числом кругов, и со многими вызовами программа собиралась больше минуты. Поэтому же число кругов приходит снаружи.
 */
export const BAKE = {
  vertexShader: 'in vec3 position; out vec2 vAt; void main() { vAt = position.xy * 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */ `precision highp float; precision highp int; precision highp sampler2D;
in vec2 vAt; layout(location = 0) out vec4 shape; layout(location = 1) out vec4 marks;
uniform vec3 vNw; uniform vec4 vC; uniform vec4 vK; uniform vec4 vS; uniform float uPlane; uniform float uSize; uniform int uProbes; uniform int uCells;
${BASE}
/** Ближайшая из случайных точек в девяти соседних клетках: грани скола у камня и льда. Число клеток приходит снаружи, см. BAKE. */
vec2 facet(vec2 p) { vec2 i = floor(p), f = fract(p); float best = 9.0, id = 0.0; for (int k = 0; k < uCells; k++) { vec2 g = vec2(k % 3 - 1, k / 3 - 1); float a = h2(i + g + vK.z), b = h2(i + g + 19.7 + vK.z); vec2 r = g + vec2(a, b) - f; float d = dot(r, r); if (d < best) { best = d; id = a; } } return vec2(sqrt(best), id); }

/** Глубина выбоины в точке стены, м, и слой: 0 — цело, 1 — ближний слой, 2 — глубокий. */
vec2 pit(vec3 q) {
  float fam = vK.x, L = vK.y, R = vC.w, d = length(q - vC.xyz); vec2 uv = onFace(q), at = uv - onFace(vC.xyz);
  float w = n3(q, 6.0) * 0.3 + n3(q, 19.0) * 0.12, r = d / R + w;
  if (fam < 0.5) {
    // Плитка: выпадает по швам, соседние теряют угол. Крупная плита колется гранями.
    vec4 b = brickAt(uv, vS.xy); vec2 c0 = brickAt(onFace(vC.xyz), vS.xy).xy; float gone = 0.0;
    if (vS.x < 0.34) {
      vec2 mid = (b.xy + 0.5) * vS.xy; float dc = length(mid - onFace(vC.xyz)) + (h2(b.xy + vK.z) - 0.5) * vS.x * 0.8;
      if ((b.x == c0.x && b.y == c0.y) || dc < R * 0.86) gone = 1.0;
      else if (dc < R * 1.35 + vS.x * 0.4) { float a = h2(b.xy + 3.1) * 6.28; if (dot(b.zw - 0.5, vec2(cos(a), sin(a))) > 0.2 + 0.18 * h2(b.xy + 8.0)) gone = 1.0; }
    } else { vec2 f = facet(uv * 7.0); if (r + (f.y - 0.5) * 0.5 < 0.85) gone = 1.0; }
    if (gone < 0.5) return vec2(0.0);
    float seam = min(min(b.z, 1.0 - b.z) * vS.x, min(b.w, 1.0 - b.w) * vS.y);
    if (L > 2.0 && r < 0.4 * (L - 1.6)) return vec2(0.05 + 0.05 * (1.0 - r) + n3(q, 26.0) * 0.012, 2.0);
    if (L > 1.0 && r < 0.62) return vec2(0.03 + n3(q, 30.0) * 0.006, 2.0);
    return vec2(0.012 + 0.0022 * smoothstep(0.2, 0.5, abs(fract((uv.x + uv.y * 0.35 + n3(q, 5.0) * 0.02) * 46.0) - 0.5)) - 0.005 * step(seam, 0.004), 1.0);
  }
  if (fam < 1.5) {
    if (r > 1.0) return vec2(0.0);
    if (L < 1.05 || r > 0.68) return vec2(0.014 + 0.004 * n3(q, 34.0) + 0.006 * (1.0 - r), 1.0);
    vec4 b = brickAt(uv, vS.xy); float joint = min(min(b.z, 1.0 - b.z) * vS.x, min(b.w, 1.0 - b.w) * vS.y), out_ = L > 2.0 && r < 0.2 + 0.36 * (L - 2.0) + 0.3 * (h2(b.xy + vK.z) - 0.5) ? 1.0 : 0.0;
    if (joint < 0.007) return vec2(0.04 + out_ * 0.035, 1.5);
    return vec2(0.03 + 0.004 * n3(q, 40.0) + 0.004 * h2(b.xy) + out_ * (0.035 + 0.05 * h2(b.xy + 5.0) + 0.012 * n3(q, 22.0)), 2.0);
  }
  if (fam < 2.5) {
    vec4 b = brickAt(uv, vS.xy); vec2 c0 = brickAt(onFace(vC.xyz), vS.xy).xy; float joint = min(min(b.z, 1.0 - b.z) * vS.x, min(b.w, 1.0 - b.w) * vS.y);
    vec2 mid = (b.xy + 0.5) * vS.xy; mid.x -= mod(vK.w, 2.0) * mod(b.y + 1.0, 2.0) * vS.x * 0.5;
    float dc = length((mid - onFace(vC.xyz)) * vec2(0.62, 1.0)) + (h2(b.xy + vK.z) - 0.5) * 0.12, own = b.x == c0.x && b.y == c0.y ? 1.0 : 0.0;
    bool gone = L > 1.0 && (own > 0.5 || dc < R * 0.72);
    if (gone && joint > 0.006) return vec2(0.045 + 0.05 * h2(b.xy + 2.0) + 0.012 * n3(q, 24.0) + (L > 2.0 ? 0.03 * max(0.0, 1.0 - r) : 0.0), 2.0);
    if (r < 1.0) return vec2(joint < 0.006 ? 0.018 : 0.008 + 0.022 * (1.0 - r) + 0.006 * n3(q, 30.0), joint < 0.006 ? 1.0 : 1.5);
    return vec2(0.0);
  }
  if (fam < 3.5 || (fam > 7.5 && fam < 8.5)) {
    if (r > 1.25) return vec2(0.0);
    // Камень и лёд отлетают гранями: у каждой свой уклон и своя глубина.
    vec2 f = facet(uv * (fam > 5.0 ? 11.0 : 13.0) / (0.55 + R)), g = facet(uv * 34.0); float k = r + (f.y - 0.5) * 0.45; if (k > 1.0) return vec2(0.0);
    float deep = (L < 1.0 ? 0.02 : L < 2.0 ? 0.05 : 0.09 + 0.035 * (L - 2.0));
    return vec2(max(0.004, deep * (0.25 + 0.75 * smoothstep(1.0, 0.1, k)) * (0.72 + 0.5 * f.y) + f.x * 0.012 + g.y * 0.004), k < 0.55 ? 2.0 : 1.0);
  }
  if (fam < 4.5) {
    // Щепа: вдоль волокон скол длинный и зубчатый, поперёк — короткий.
    bool side = mod(floor(vK.w / 2.0), 2.0) > 0.5; float along = side ? at.x : at.y, cross_ = side ? at.y : at.x, base = side ? uv.y : uv.x;
    float st = floor(base * 95.0), spike = h1(st + vK.z), wide = floor(base * 22.0), k = length(vec2(cross_ * 1.35, along * (0.34 + 0.42 * spike + 0.2 * h1(wide)))) / R + 0.1 * n3(q, 9.0);
    if (k > 1.0) return vec2(0.0);
    float deep = L < 1.0 ? 0.01 : L < 2.0 ? 0.022 : 0.05;
    return vec2(0.004 + deep * (1.0 - k) * (0.6 + 0.8 * h1(wide + 3.0)) + 0.004 * spike, L > 2.0 && k < 0.42 ? 2.0 : 1.0);
  }
  if (fam < 6.5) {
    // Железо не крошится: вмятина, вокруг неё облезает краска, в глубокой — рваная дыра.
    if (L > 2.0 && r < 0.27) return vec2(0.09, 2.0);
    float chip = d / R + n3(q, 12.0) * 0.36 + n3(q, 37.0) * 0.2, dent = (0.012 + 0.014 * L) * exp(-d * d / (R * R) * 3.4);
    return vec2(max(0.0015, dent), chip < 0.62 ? 1.0 : 0.5);
  }
  if (fam < 7.5) {
    vec2 f = facet(uv * 12.0); float k = r + (f.y - 0.5) * 0.4; if (k > 0.92) return vec2(0.0);
    return vec2(L < 1.0 ? 0.03 : 0.075 + 0.02 * step(0.5, fract(uv.y * 9.0)), k < 0.7 ? 2.0 : 1.0);
  }
  if (fam < 9.5) {
    if (r > 1.08) return vec2(0.0);
    float deep = L < 1.0 ? 0.022 : L < 2.0 ? 0.055 : 0.1; vec2 f = facet(uv * 26.0);
    return vec2(max(0.002, deep * smoothstep(1.08, 0.1, r) + 0.012 * n3(q, 17.0) * smoothstep(1.1, 0.7, r) - 0.008 * smoothstep(0.42, 0.1, f.x) * step(0.72, f.y)), r < 0.5 ? 2.0 : 1.0);
  }
  if (fam < 10.5) {
    // Ткань рвётся крестом, края лохматые.
    float a = atan(at.y, at.x) + vK.z, k = d / R * (1.0 + 0.34 * cos(a * 4.0 + n3(q, 5.0) * 2.0)) + w * 0.5 + 0.12 * (h1(floor(a * 40.0)) - 0.5);
    if (k > 0.86) return vec2(0.0);
    return vec2(L > 2.0 && k < 0.45 ? 0.045 : 0.008 + 0.006 * (1.0 - k), L > 2.0 && k < 0.45 ? 2.0 : 1.0);
  }
  vec2 id = floor(uv / vS.xy); float rnd = h2(id + vK.z), dc = length((id + 0.5) * vS.xy - onFace(vC.xyz)) / R + (rnd - 0.5) * 0.7;
  if (dc > 0.95) return vec2(0.0);
  return vec2(0.02 + floor(rnd * 3.0) * 0.02 * max(1.0, L), rnd > 0.9 ? 2.0 : 1.0);
}
/** Содрано ли здесь покрытие. У железа рисунок вмятины есть всюду, а краска слезла только там, где слой настоящий. */
bool bare(vec2 f) { return vK.x > 4.5 && vK.x < 6.5 ? f.y > 0.75 : f.x > 0.0; }

void main() {
  float fam = vK.x, L = vK.y, R = vC.w, fine = ${(2 * REACH).toFixed(1)} * R / uSize;
  vec3 U = vNw.x > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), V = vNw.y > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec3 q = vC.xyz + vNw * (uPlane - dot(vC.xyz, vNw)) + (U * vAt.x + V * vAt.y) * ${(2 * REACH).toFixed(1)} * R;
  float deep = 0.0, open = 0.0, low = 0.0, seam = 0.0;
  // Восемь замеров внутри точки: кромка в слепке выходит гладкой, без лесенки.
  const vec2 AT[8] = vec2[8](vec2(1.0, -3.0), vec2(-1.0, 3.0), vec2(5.0, 1.0), vec2(-3.0, -5.0), vec2(-5.0, 5.0), vec2(-7.0, -1.0), vec2(3.0, 7.0), vec2(7.0, -7.0));
  for (int n = 0; n < uProbes; n++) {
    vec2 o = AT[n] / 16.0 * fine, v = pit(q + U * o.x + V * o.y);
    deep += 0.125 * v.x; if (bare(v)) { open += 0.125; if (v.y > 1.75) low += 0.125; else if (v.y > 1.25) seam += 0.125; }
  }
  vec2 at = onFace(q) - onFace(vC.xyz); float d = length(q - vC.xyz) / R, rim, crack = 1.0, force = 0.0;
  if (fam > 9.5 && fam < 10.5) {
    // Ворсинка тоньше точки слепка бледнеет, а не рвётся на штрихи.
    float a = atan(at.y, at.x) * 46.0, wide = max(0.25, fine * 46.0 / max(d * R, 0.01));
    rim = step(0.62, h1(floor(a) + vK.z)) * step(d, 0.8 + 0.42 * h1(floor(a) + 4.0)) * clamp(0.5 + (0.275 - abs(fract(a) - 0.5)) / wide, 0.0, 1.0);
  }
  else rim = smoothstep(1.62, 0.85, d + n3(q, 9.0) * 0.3) * (0.5 + 0.5 * n3(q, 30.0)) / 1.4;
  if (fam < 3.5 || (fam > 7.5 && fam < 8.5)) {
    // Знак по соседним трещинам чередуется, поэтому между ними он не скачет через ноль; для того же их число чётное.
    float n = L < 1.0 ? 6.0 : 8.0, a = atan(at.y, at.x) / 6.2832 * n + vK.z + n3(q, 7.0) * 0.5, id = mod(floor(a), n), far = 1.1 + 0.62 * h1(id + floor(vK.z * 7.0));
    crack = clamp((fract(a) - 0.5) * (mod(id, 2.0) < 0.5 ? 1.0 : -1.0) / n * 6.2832 * d * R * (0.6 + d * 0.6) / CRACK, -1.0, 1.0);
    force = step(abs(crack), 0.8) * smoothstep(far, far - 0.4, d);
  }
  if (open > 0.0 && (fam > 2.5 && fam < 3.5 || fam > 7.5 && fam < 9.5)) { vec2 f = facet(onFace(q) * (fam < 8.5 ? 34.0 : 26.0)); seam = fam < 8.5 ? f.y : f.y > 0.72 && f.x < 0.34 ? f.y : 0.0; }
  // Крайняя точка слепка — целая стена: взгляд, ушедший за рисунок, обязан во что-то упереться.
  if (max(abs(vAt.x), abs(vAt.y)) > 0.5 - 1.0 / uSize) deep = 0.0;
  // Глубина в двух половинках: одной не хватает на гладкий наклон.
  float fall = clamp(deep / deepest(), 0.0, 1.0) * 255.0;
  shape = vec4(floor(fall) / 255.0, fract(fall), crack * 0.5 + 0.5, force);
  marks = vec4(open, low, seam, clamp(rim, 0.0, 1.0));
}`,
};
