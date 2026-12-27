/**
 * Срез расколотой мебели. Крышка плоская и гладкая, а настоящая доска внутри в кольцах, поролон в порах, плата в дорожках:
 * рисунок считает видеокарта по месту на куске. Какой именно — едет в чётной части шероховатости вершины.
 * Изнанка полого предмета — некрашеная: серее и темнее лица.
 * Так же рисуются разбитый экран и погасшая вывеска: там развёртка вершины — метры от места удара.
 * cavity — нутро под отлетевшей дверцей: плоский прямоугольник, в котором луч взгляда идёт дальше, до полок и задней стенки.
 * Развёртка — метры от его середины, размеры и глубина упакованы в число металличности.
 */
import * as THREE from 'three';

export const CUTS = { plain: 0, wood: 1, foam: 2, board: 3, card: 4, metal: 5, stone: 6, screen: 7, sign: 8, cavity: 9 } as const;
export type CutKind = keyof typeof CUTS;
export const cutRough = (kind: CutKind, rough: number): number => CUTS[kind] * 2 + Math.min(1.5, rough);

export const INSIDE = { shelves: 0, tech: 1, empty: 2 } as const;
/** Размеры полости одним числом: полуширина и полувысота в сантиметрах, глубина по пять сантиметров, чем заполнена. */
export const cavityMark = (hw: number, hh: number, deep: number, inside: keyof typeof INSIDE): number =>
  Math.min(511, Math.round(hw * 100)) + 512 * Math.min(511, Math.round(hh * 100)) + 262144 * Math.min(15, Math.max(1, Math.round(deep * 20))) + 4194304 * INSIDE[inside];

const PATTERN = /* glsl */ `
float cutHash(vec3 p) { return fract(sin(dot(p, vec3(41.3, 289.1, 113.7))) * 43758.5); }
float cutNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(cutHash(i), cutHash(i + vec3(1, 0, 0)), f.x), mix(cutHash(i + vec3(0, 1, 0)), cutHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(cutHash(i + vec3(0, 0, 1)), cutHash(i + vec3(1, 0, 1)), f.x), mix(cutHash(i + vec3(0, 1, 1)), cutHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
vec3 cutPattern(vec3 c, float kind, vec3 p) {
  if (kind < 1.5) {
    // Годовые кольца с волокном и редкими тёмными жилками.
    float wob = cutNoise(p * 7.0) * 1.4, ring = sin((length(p.yz * vec2(1.0, 0.45) + 0.06) * 95.0) + wob * 5.0 + p.x * 9.0), fib = cutNoise(p * vec3(60.0, 190.0, 190.0));
    return c * (0.98 + 0.07 * ring + 0.2 * (fib - 0.5)) * mix(vec3(1.0), vec3(0.72, 0.56, 0.44), smoothstep(0.7, 0.97, ring) * 0.5);
  }
  if (kind < 2.5) { float a = cutNoise(p * 110.0), b = cutNoise(p * 38.0); return c * (0.78 + 0.34 * smoothstep(0.25, 0.62, a)) * (0.9 + 0.2 * b); }
  if (kind < 3.5) {
    // Потроха техники: тёмное нутро с перегородками, кое-где торчат платы с дорожками, чипами и пучки проводов.
    vec3 q = p * vec3(17.0, 23.0, 17.0) + cutNoise(p * 5.0) * 1.3; vec3 cell = floor(q); float h = fract(q.y), id = cutHash(vec3(cell.y, floor(cell.x * 0.34), floor(cell.z * 0.34))), u = p.x + p.z;
    vec3 r = c * (0.62 + 0.5 * cutNoise(p * 9.0)) * (1.0 - 0.5 * step(0.94, h));
    float slab = step(h, 0.3) * step(0.52, id);
    vec3 green = mix(vec3(0.012, 0.115, 0.055), vec3(0.42, 0.24, 0.05), step(0.8, fract(u * 95.0)) * step(0.72, id));
    green = mix(green, vec3(0.016), step(0.62, cutHash(vec3(floor(u * 34.0), cell.y, 2.0))));
    r = mix(r, green, slab);
    float wire = step(0.35, h) * step(h, 0.72) * step(0.86, id), hue = floor(h * 24.0);
    return mix(r, (0.5 + 0.5 * cos(hue * 1.9 + vec3(0.0, 2.1, 4.2))) * vec3(0.5, 0.34, 0.42), wire * (0.55 + 0.45 * sin(h * 150.0)));
  }
  if (kind < 4.5) { float w = sin(p.x * 420.0 + p.z * 420.0 + sin(p.y * 300.0) * 1.2); return c * (0.84 + 0.16 * w) * (0.88 + 0.24 * cutNoise(p * 50.0)); }
  if (kind < 5.5) { float s = cutNoise(p * vec3(14.0, 260.0, 14.0)); return c * (0.7 + 0.6 * s) + 0.35 * smoothstep(0.82, 0.95, s) * c; }
  float g = cutNoise(p * 75.0), h = cutNoise(p * 16.0); return c * (0.8 + 0.22 * g + 0.2 * h) * (1.0 - 0.35 * smoothstep(0.83, 0.92, g));
}
/** Вдали мелкий рисунок рябит, поэтому растворяется в ровном цвете среза. */
vec3 cutaway(vec3 c, float kind, vec3 p) {
  vec3 plain = kind > 2.5 && kind < 3.5 ? c * 0.8 : c; vec3 w = fwidth(p);
  return mix(cutPattern(c, kind, p), plain, smoothstep(0.004, 0.014, max(w.x, max(w.y, w.z))));
}
/** Застрявшие цветные строки матрицы; вдали берём редкие и толстые, тонкие там рябят. */
vec3 deadLines(vec2 at, float dens) {
  float col = floor(at.x * dens), on = step(0.9, cutHash(vec3(col, 0.0, 5.0))) * step(cutHash(vec3(col, 9.0, 1.0)) * 0.7 - 0.2, abs(at.y) + 0.1);
  return on * (0.5 + 0.5 * cos(6.28 * (cutHash(vec3(col, 2.0, 2.0)) + vec3(0.0, 0.33, 0.67))));
}
/** Разбитая матрица: паутина трещин от удара, чернильная клякса и цветные строки, которые ещё светятся. at — метры от места удара. */
vec3 deadScreen(vec2 at, out vec3 lit) {
  float r = length(at), a = atan(at.y, at.x), wob = cutNoise(vec3(at * 26.0, 1.0)) - 0.5;
  float ray = abs(fract(a * 1.75 + sin(r * 21.0) * 0.12 + wob * 0.16) - 0.5) * r, web = 1.0 - smoothstep(0.0006, 0.0022, ray * 0.57);
  float ring = abs(fract(r * 13.0 + floor(a * 1.75) * 0.37 + wob * 0.4) - 0.5) / 13.0; web = max(web, (1.0 - smoothstep(0.0006, 0.002, ring)) * step(0.5, cutHash(vec3(floor(a * 1.75), floor(r * 13.0), 3.0))) * smoothstep(0.34, 0.05, r));
  web = max(web * smoothstep(0.62, 0.04, r), 1.0 - smoothstep(0.008, 0.02, r + wob * 0.012));
  float ink = smoothstep(0.1, 0.24, r + wob * 0.16);
  lit = (mix(deadLines(at, 190.0), deadLines(at, 42.0), smoothstep(0.0015, 0.005, fwidth(at.x))) * 0.85 + vec3(0.05, 0.075, 0.16) * smoothstep(0.3, 0.75, r + wob * 0.2)) * ink * (1.0 - web);
  return mix(vec3(0.012, 0.014, 0.024), vec3(0.62, 0.7, 0.78), web);
}
/** Нутро шкафа, ящика или корпуса: at — метры от середины проёма, n — наружу, p — точка в мире, c — цвет стенок. */
vec3 cavity(vec3 c, vec2 at, vec3 n, vec3 p, float pack) {
  if (dot(n, n) < 0.5) return c * 0.3;
  float kind = floor(pack / 4194304.0 + 0.0000001), tech = kind == 1.0 ? 1.0 : 0.0, rest = pack - kind * 4194304.0, deep = floor(rest / 262144.0 + 0.0001); rest -= deep * 262144.0;
  vec2 h = vec2(mod(rest, 512.0), floor(rest / 512.0)) * 0.01; deep *= 0.05;
  vec3 up = abs(n.y) > 0.7 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), rt = normalize(cross(up, n)), e = normalize(p - cameraPosition);
  vec3 d = vec3(dot(e, rt), dot(e, up), max(0.03, -dot(e, n))); d.xy += vec2(1e-4);
  // Полки: высокий проём разбит по 30 см, в технике — этажерка плат.
  float step_ = tech > 0.5 ? 0.13 : 0.3, count = kind > 1.5 ? 1.0 : max(1.0, floor(2.0 * h.y / step_ + 0.35)), gap = 2.0 * h.y / count, cell = clamp(floor((at.y + h.y) / gap), 0.0, count - 1.0);
  float lo = -h.y + cell * gap, hi = lo + gap;
  float tx = ((d.x > 0.0 ? h.x : -h.x) - at.x) / d.x, ty = ((d.y > 0.0 ? hi : lo) - at.y) / d.y, tz = deep / d.z, t = min(tx, min(ty, tz));
  vec3 hit = vec3(at, 0.0) + d * t; float dim = 1.0 - 0.72 * smoothstep(0.0, deep, hit.z);
  vec3 r = t == tz ? c * 0.5 : t == ty ? c * (d.y < 0.0 ? 0.78 : 0.3) : c * 0.42;
  if (t == tz && tech > 0.5) r = mix(vec3(0.015, 0.11, 0.06), vec3(0.4, 0.26, 0.06), step(0.86, fract(hit.x * 41.0)) * step(0.4, cutHash(vec3(floor(hit.x * 41.0), cell, 1.0))));
  // Вещи на полках: стоят на трети глубины, у каждой полки свои.
  for (int k = 0; k < 2 && kind < 1.5; k++) {
    float z = deep * (k == 0 ? 0.62 : 0.34), s = z / d.z; if (s > t) continue;
    vec2 q = at + d.xy * s; float wide = tech > 0.5 ? 0.06 : 0.115, slot = floor((q.x + h.x) / wide), id = cutHash(vec3(slot, cell + h.x * 37.0, float(k) + floor(h.y * 50.0)));
    if (id < (k == 0 ? 0.3 : 0.52)) continue;
    float tall = gap * (0.3 + 0.52 * fract(id * 7.3)), x = fract((q.x + h.x) / wide), y = q.y - lo;
    if (x < 0.08 || x > 0.92 || y > tall || y < 0.0) continue;
    vec3 paint = 0.5 + 0.5 * cos(6.28 * (fract(id * 13.7) + vec3(0.0, 0.33, 0.67))); if (tech > 0.5) paint = mix(vec3(0.03, 0.035, 0.05), paint, step(0.7, fract(id * 31.0)));
    r = paint * (0.55 + 0.3 * smoothstep(0.0, 0.3, x) - 0.35 * step(tall * 0.62, y) * step(0.5, fract(id * 5.1))) * (k == 0 ? 0.62 : 0.85); dim = 1.0 - 0.6 * z / deep;
  }
  // Кромка проёма: тень от стенок у самого края.
  vec2 edge = smoothstep(vec2(0.0), vec2(0.03), h - abs(at));
  return r * dim * (0.55 + 0.45 * min(edge.x, edge.y));
}`;

/** Копия сведённого материала мира, умеющая рисовать срезы. Правку шейдера clone() теряет — переносим сами. */
export function withCuts(base: THREE.Material): THREE.Material {
  const m = base.clone(), hook = base.onBeforeCompile, key = base.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    hook.call(base, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCut; varying vec2 vCutAt; varying vec3 vCutN; flat varying float vCutPack;')
      // Летящий кусок кувыркается, и глубину в нём не показать: там полость просто тёмная.
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = position; vCutAt = uv; vCutPack = surf.y;\n#ifdef USE_SKINNING\nvCutN = vec3(0.0);\n#else\nvCutN = normal;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCut; varying vec2 vCutAt; varying vec3 vCutN; flat varying float vCutPack;\n${PATTERN}`)
      .replace('float roughnessFactor = vSurf.x;', 'float roughnessFactor = mod(vSurf.x, 2.0);').replace('float metalnessFactor = vSurf.y;', 'float metalnessFactor = cutKind > 8.5 ? 0.0 : vSurf.y;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))), 0.55) * 0.6;\nvec3 cutLit = vec3(0.0); float cutKind = floor(vSurf.x * 0.5 + 0.01);\nif (cutKind > 8.5) diffuseColor.rgb = cavity(diffuseColor.rgb, vCutAt, vCutN, vCut, vCutPack); else if (cutKind > 6.5) { vec3 own = diffuseColor.rgb; diffuseColor.rgb = deadScreen(vCutAt, cutLit); if (cutKind > 7.5) { cutLit = vec3(0.0); diffuseColor.rgb += own; } } else if (cutKind > 0.5) diffuseColor.rgb = cutaway(diffuseColor.rgb, cutKind, vCut);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += cutLit;');
  };
  m.customProgramCacheKey = () => `${key.call(base)}+cuts`;
  return m;
}
