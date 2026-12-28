/**
 * Как выглядит выбоина. Стена остаётся плоской, а луч взгляда внутри рисунка идёт дальше, пока не упрётся в дно или край:
 * поэтому у скола видна толщина слоя, а в яме — кирпичи и арматура. Форма считается от точки удара в объёме,
 * и на углу колонны обе грани сколоты в одном месте.
 */
import * as THREE from 'three';
import type { Family } from '../world/skins/crumbs';

/** Номера семейств в шейдере. */
export const FAMILY: Record<Family, number> = { tile: 0, plaster: 1, brick: 2, stone: 3, wood: 4, metal: 5, gold: 6, electro: 7, ice: 8, earth: 9, cloth: 10, pixel: 11 };
export const BOND = 1, FLAT = 2, REBAR = 4;

const N = 128, CELLS = 16;
/** Гладкий бесшовный шум: четыре независимых поля в одном рисунке. */
function noise(): THREE.DataTexture {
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

const HEAD = /* glsl */ `
attribute vec4 aC; attribute vec4 aK; attribute vec4 aS; attribute vec3 aTop; attribute vec3 aNear; attribute vec3 aDeep;
varying vec3 vW; flat varying vec3 vNw; flat varying vec4 vC; flat varying vec4 vK; flat varying vec4 vS; flat varying vec3 vTop; flat varying vec3 vNear; flat varying vec3 vDeep;`;

const BODY = /* glsl */ `
uniform sampler2D uNoise; uniform float uTime; uniform float uSteps; uniform int uRounds; uniform int uCells;
varying vec3 vW; flat varying vec3 vNw; flat varying vec4 vC; flat varying vec4 vK; flat varying vec4 vS; flat varying vec3 vTop; flat varying vec3 vNear; flat varying vec3 vDeep;
vec3 crNormal; vec3 crGlow;
/** 1 вблизи, 0 издалека: рисунок мельче точки экрана не рябит, а гаснет. */
float crFine = 1.0;
float h1(float p) { return fract(sin(p * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
/** Шум с частотой f ячеек на метр, примерно −1…1; непрерывен через угол стены. */
float n3(vec3 p, float f) { p = (p + vK.z) * f / 16.0; return (textureLod(uNoise, p.xy, 0.0).r + textureLod(uNoise, p.yz + 0.37, 0.0).g + textureLod(uNoise, p.zx + 0.71, 0.0).b - 1.5) * 1.1; }
vec2 onFace(vec3 p) { return abs(vNw.x) > 0.5 ? p.zy : abs(vNw.y) > 0.5 ? p.xz : p.xy; }
/** Номер и место внутри кирпича или плитки; ряды с перевязкой сдвинуты через один. */
vec4 brickAt(vec2 uv, vec2 cell) { float row = floor(uv.y / cell.y), bond = mod(vK.w, 2.0); uv.x += bond * mod(row + 1.0, 2.0) * cell.x * 0.5; return vec4(floor(uv.x / cell.x), row, fract(uv / cell)); }
/** Ближайшая из случайных точек в девяти соседних клетках: грани скола у камня и льда. Число клеток снаружи по той же причине, что и uRounds. */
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
    return vec2(0.012 + 0.0022 * crFine * smoothstep(0.2, 0.5, abs(fract((uv.x + uv.y * 0.35 + n3(q, 5.0) * 0.02) * 46.0) - 0.5)) - 0.005 * step(seam, 0.004), 1.0);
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

/** Цвет дна: слой, глубина, рисунок материала. */
vec3 crumbled(vec3 q, float deep, float layer, bool side) {
  float fam = vK.x; vec2 uv = onFace(q); float g = n3(q, 48.0), s = n3(q, 12.0); vec3 c = layer > 1.75 ? vDeep : vNear;
  if (fam < 0.5) return (side && deep < 0.012 ? mix(vTop, vec3(1.0), 0.35) : c) * (1.0 + 0.22 * g);
  if (fam < 1.5) { if (side && deep < 0.02) return mix(vTop, vNear, smoothstep(0.003, 0.007, deep)); if (layer > 1.4 && layer < 1.75) return vNear * 0.72; if (layer > 1.75) { vec4 b = brickAt(uv, vS.xy); return vDeep * (0.82 + 0.4 * h2(b.xy)) * (1.0 + 0.28 * g + 0.15 * s); } return vNear * (1.0 + 0.1 * g + 0.08 * s); }
  if (fam < 2.5) { vec4 b = brickAt(uv, vS.xy); return layer < 1.25 ? vNear * (1.0 + 0.2 * g) : mix(vTop * 1.22, vDeep, layer > 1.75 ? 0.75 : 0.1) * (0.85 + 0.3 * h2(b.xy)) * (1.0 + 0.3 * g); }
  if (fam < 3.5) {
    c = mix(mix(vTop, vNear, 0.75), vDeep, smoothstep(0.012, 0.09, deep)) * (1.0 + 0.24 * g + 0.14 * s) * (0.86 + 0.3 * facet(uv * 34.0).y);
    // Арматура: ржавые прутья на своей глубине.
    if (vK.w > 3.5 && deep > 0.05) { vec2 b = abs(fract(uv / vec2(0.17, 0.21) + 0.13) - 0.5) * vec2(0.17, 0.21); float bar = min(b.x, b.y + 0.002); if (bar < 0.008) return vec3(0.33, 0.14, 0.07) * (0.7 + 1.1 * (1.0 - bar / 0.008)) * (0.85 + 0.3 * step(0.5, fract((uv.x + uv.y) * 90.0))); }
    return c;
  }
  if (fam < 4.5) { bool f = mod(floor(vK.w / 2.0), 2.0) > 0.5; float st = f ? uv.y : uv.x, lo = f ? uv.x : uv.y; return mix(vNear, vDeep, smoothstep(0.012, 0.05, deep)) * (0.78 + 0.34 * h1(floor(st * 190.0)) + 0.16 * sin(lo * 40.0 + h1(floor(st * 60.0)) * 9.0) * 0.5); }
  if (fam < 5.5) return layer > 1.75 ? vec3(0.02, 0.022, 0.035) : vNear * (0.7 + 0.35 * mix(0.5, textureLod(uNoise, uv * vec2(1.2, 14.0), 0.0).a, crFine));
  if (fam < 6.5) { if (layer > 1.75) return vDeep * 0.35; crGlow += vec3(0.5, 0.36, 0.1) * smoothstep(0.72, 0.95, h2(floor(uv * 260.0))) * 0.35; return mix(vNear, vDeep, smoothstep(0.25, 0.55, n3(q, 23.0))) * (0.9 + 0.3 * g); }
  if (fam < 7.5) {
    if (side && deep < 0.02) return vec3(0.42, 0.45, 0.55);
    // Нутро стойки: плата с дорожками и пучки проводов.
    vec3 r = mix(vDeep, vec3(0.02, 0.15, 0.08), step(0.42, fract(uv.y * 9.0))); r = mix(r, vec3(0.5, 0.32, 0.08), step(0.84, fract(uv.x * 60.0)) * step(0.42, fract(uv.y * 9.0)) * step(0.5, h2(floor(uv * vec2(60.0, 9.0)))));
    for (int i = 0; i < 4; i++) { float f = float(i), y = uv.y + 0.035 * sin(uv.x * (13.0 + f * 5.0) + f * 2.1 + vK.z) - (onFace(vC.xyz).y + (f - 1.5) * vC.w * 0.34); if (abs(y) < 0.006) r = (0.5 + 0.5 * cos(f * 1.9 + vec3(0.0, 2.1, 4.2))) * (0.35 + 0.65 * (1.0 - abs(y) / 0.006)); }
    vec2 cell = floor(uv * 42.0); float led = step(0.955, h2(cell + vK.z)); crGlow += led * (0.5 + 0.5 * cos(h2(cell) * 9.0 + vec3(0.0, 2.1, 4.2))) * step(0.45, fract(uTime * (0.7 + 2.0 * h2(cell + 4.0)) + h2(cell + 9.0))) * 1.6;
    return r;
  }
  if (fam < 8.5) { float f = facet(uv * 34.0).y; crGlow += vNear * 0.1 * f; return mix(mix(vTop, vNear, 0.35 + 0.4 * f), vDeep, smoothstep(0.01, 0.11, deep)) * (0.85 + 0.4 * f); }
  if (fam < 9.5) { vec2 f = facet(uv * 26.0); c = mix(vNear, vDeep, smoothstep(0.01, 0.08, deep)) * (1.0 + 0.5 * g + 0.25 * s); return f.y > 0.72 && f.x < 0.34 ? mix(vTop, vec3(0.62, 0.56, 0.5), 0.6) * (0.8 + 0.4 * f.y) : c; }
  if (fam < 10.5) return layer > 1.75 ? vDeep * (0.8 + 0.4 * g) : vNear * (0.72 + 0.2 * step(0.5, fract(uv.x * 110.0)) + 0.2 * step(0.5, fract(uv.y * 110.0)));
  vec2 id = floor(uv / vS.xy); float rnd = h2(id + vK.z + 2.0); c = side ? mix(vTop, vNear, 0.6) : layer > 1.75 ? vDeep : vNear; if (layer > 1.75 && !side) crGlow += vDeep * (0.5 + 0.5 * step(0.3, fract(uTime * 1.3 + rnd * 7.0)));
  return c * (0.8 + 0.4 * rnd);
}

/** Трещины наружу и пыль по краю: то, что видно за пределами самой выбоины. */
vec4 rim(vec3 q) {
  float fam = vK.x, L = vK.y, R = vC.w, d = length(q - vC.xyz) / R; vec2 at = onFace(q) - onFace(vC.xyz); vec4 o = vec4(0.0);
  float dust = smoothstep(1.62, 0.85, d + n3(q, 9.0) * 0.3) * (0.5 + 0.5 * n3(q, 30.0));
  if (fam < 3.5) o = vec4(mix(vNear, vec3(0.9), 0.2), dust * 0.42); else if (fam > 3.5 && fam < 6.5) o = vec4(vec3(0.03, 0.025, 0.035), dust * 0.4); else if (fam < 7.5) o = vec4(vec3(0.015), dust * 0.75); else if (fam < 8.5) o = vec4(vec3(0.95, 0.98, 1.0), dust * 0.5); else if (fam < 9.5) o = vec4(vNear, dust * 0.7);
  if (fam < 3.5 || (fam > 7.5 && fam < 8.5)) {
    float n = L < 1.0 ? 5.0 : 8.0, a = atan(at.y, at.x) / 6.2832 * n + vK.z + n3(q, 7.0) * 0.5, id = floor(a), far = 1.1 + 0.62 * h1(id + vK.z * 7.0), across = abs(fract(a) - 0.5) / n * 6.2832 * d * R;
    float line = (1.0 - smoothstep(0.0012, 0.0034, across * (0.6 + d * 0.6))) * step(d, far) * smoothstep(far, far - 0.4, d);
    vec3 ink = fam > 5.0 ? vec3(1.0) : vDeep * 0.28; o = mix(o, vec4(ink, 0.86), line * (0.2 + 0.8 * crFine));
  } else if (fam > 9.5 && fam < 10.5) {
    float a = atan(at.y, at.x) * 46.0, hair = step(0.62, h1(floor(a) + vK.z)) * step(d, 0.8 + 0.42 * h1(floor(a) + 4.0)) * (1.0 - smoothstep(0.15, 0.4, abs(fract(a) - 0.5))); o = vec4(mix(vTop, vNear, 0.4), hair * 0.85 * crFine);
  }
  return o;
}

/** Содрано ли здесь покрытие. У железа рисунок вмятины есть всюду, а краска слезла только там, где слой настоящий. */
bool bare(vec2 f) { return vK.x > 4.5 && vK.x < 6.5 ? f.y > 0.75 : f.x > 0.0; }

/**
 * Все замеры глубины идут одним циклом с одним вызовом pit: компилятор Direct3D подставляет тело функции в каждое место вызова
 * и разворачивает циклы с известным числом кругов, и со многими вызовами эта программа собиралась больше минуты.
 * Поэтому же число кругов приходит снаружи.
 */
vec4 crater(vec3 lit) {
  crNormal = vNw; crGlow = vec3(0.0);
  vec3 q = vW, px = dFdx(vW), py = dFdy(vW); float fam = vK.x, L = vK.y, R = vC.w, d = length(q - vC.xyz);
  crFine = 1.0 - smoothstep(0.003, 0.009, max(length(px), length(py)));
  if (d > R * 1.8) return vec4(0.0);
  vec4 edge = rim(q); edge.rgb *= lit;
  vec3 U = abs(vNw.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), V = abs(vNw.y) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  bool iron = fam > 4.5 && fam < 6.5;
  float most = fam < 0.5 ? (L < 1.0 ? 0.018 : L < 2.0 ? 0.04 : 0.12) : fam < 1.5 ? (L < 1.05 ? 0.026 : L < 2.0 ? 0.05 : 0.15) : iron ? 0.1 : fam > 9.5 && fam < 10.5 ? 0.05 : L < 1.0 ? 0.034 : L < 2.0 ? 0.09 : 0.16;
  const float H = 0.005;
  const int DENT = 0, COVER = 1, HERE = 2, DOWN = 3, HALVE = 4, FLOOR = 5, SLOPE = 6, OVER = 7;
  int stage = iron ? DENT : COVER, k = 0; bool done = false;
  vec2 grad = vec2(0.0), f = vec2(0.0); float cover = 0.0, a = 0.0, b = most, deep = 0.0, over = 0.0; vec3 hit = q, p = q, slide = vec3(0.0);
  for (int n = 0; n < uRounds; n++) {
    float i = float(k); vec3 s = q;
    if (stage == DENT || stage == SLOPE) s = (stage == DENT ? q : p) + (k < 2 ? U : V) * (mod(i, 2.0) < 0.5 ? H : -H);
    else if (stage == COVER) s = q + px * (i * 0.25 - 0.375) + py * (mod(i * 2.0 + 1.0 - step(1.5, i), 4.0) * 0.25 - 0.375);
    else if (stage == DOWN) s = q + slide * (most * (i + 1.0) / uSteps);
    else if (stage == HALVE) s = q + slide * ((a + b) * 0.5);
    else if (stage == FLOOR) s = p;
    else if (stage == OVER) s = p + V * deep * 0.9;
    vec2 v = pit(s); k++;
    if (stage == DENT || stage == SLOPE) {
      float g = (mod(i, 2.0) < 0.5 ? v.x : -v.x) / (2.0 * H); if (k < 3) grad.x += g; else grad.y += g;
      if (k == 4) {
        k = 0;
        if (stage == SLOPE) stage = OVER; else {
          // Вмятина под краской: саму краску не перерисовываем, только свет и тень на ней.
          float bend = dot(normalize(vNw + (U * grad.x + V * grad.y) * 1.6) - vNw, V * 0.75 + U * 0.35) * 1.5 - 0.12 * smoothstep(1.0, 0.0, d / R);
          edge = vec4(bend > 0.0 ? lit * 1.1 : vec3(0.02, 0.02, 0.04), clamp(abs(bend), 0.0, 0.62) * smoothstep(1.25, 0.8, d / R));
          grad = vec2(0.0); stage = COVER;
        }
      }
    } else if (stage == COVER) {
      // Край сглажен четырьмя пробами внутри точки экрана; цвет берём у пробы, попавшей в выбоину.
      if (bare(v)) { cover += 0.25; hit = s; }
      if (k == 4) { if (cover <= 0.0) break; stage = HERE; k = 0; }
    } else if (stage == HERE) {
      if (!bare(v)) q = hit;
      vec3 e = normalize(q - cameraPosition); float in_ = max(0.09, -dot(e, vNw)); slide = (e + vNw * in_) / in_; stage = DOWN; k = 0;
    } else if (stage == DOWN) {
      // Идём вглубь, пока не упрёмся: в дно или в кромку слоя.
      float t = most * (i + 1.0) / uSteps;
      if (v.x <= t) { b = t; stage = HALVE; k = 0; } else { a = t; if (float(k) >= uSteps) { deep = b; p = q + slide * deep; stage = FLOOR; k = 0; } }
    } else if (stage == HALVE) {
      float m = (a + b) * 0.5; if (v.x <= m) b = m; else a = m;
      if (k == 4) { deep = b; p = q + slide * deep; stage = FLOOR; k = 0; }
    } else if (stage == FLOOR) { f = v; stage = SLOPE; k = 0; }
    else { over = v.x; done = true; break; }
  }
  if (!done) return edge;
  bool side = f.x < deep - 0.004;
  crNormal = normalize(vNw + (U * grad.x + V * grad.y) * (side ? 1.0 : 0.3 + 0.5 * crFine));
  float layer = side && f.y <= 0.5 ? (deep < 0.02 ? 1.0 : 2.0) : f.y;
  // Верхняя кромка затеняет дно, чем глубже, тем темнее.
  float shade = 1.0 - 0.5 * smoothstep(0.0, most, deep) * (deep > 0.01 ? 1.0 : 0.4); shade *= 1.0 - 0.42 * clamp((deep - over) * 32.0, 0.0, 1.0);
  vec3 c = crumbled(p, deep, layer, side) * lit * shade; float alpha = cover + edge.a * (1.0 - cover);
  return vec4(mix(edge.rgb * edge.a, c, cover) / alpha, alpha);
}`;

/** Кругов цикла на точку: вмятина 4, край 5, спуск до 14, уточнение 4, дно 1, наклон 4, кромка 1. */
const ROUNDS = 33;

export interface CraterMaterial { material: THREE.MeshLambertMaterial; uniforms: { uNoise: THREE.IUniform; uTime: THREE.IUniform<number>; uSteps: THREE.IUniform<number>; uRounds: THREE.IUniform<number>; uCells: THREE.IUniform<number> } }
export function craterMaterial(): CraterMaterial {
  const uniforms = { uNoise: { value: noise() }, uTime: { value: 0 }, uSteps: { value: 12 }, uRounds: { value: ROUNDS }, uCells: { value: 9 } };
  const material = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${HEAD}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (instanceMatrix * vec4(position, 1.0)).xyz; vNw = normalize(mat3(instanceMatrix) * normal); vC = aC; vK = aK; vS = aS; vTop = aTop; vNear = aNear; vDeep = aDeep;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${BODY}`)
      .replace('#include <color_fragment>', 'vec4 cr = crater(vColor.rgb); if (cr.a < 0.01) discard; diffuseColor = vec4(cr.rgb, cr.a);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mat3(viewMatrix) * crNormal);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += crGlow;');
  };
  material.customProgramCacheKey = () => 'fx-crater'; material.name = 'fx-crater';
  return { material, uniforms };
}
