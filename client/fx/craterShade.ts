/**
 * Как выглядит выбоина. Стена остаётся плоской, а луч взгляда внутри рисунка идёт дальше, пока не упрётся в дно или край:
 * поэтому у скола видна толщина слоя, а в яме — кирпичи и арматура. Форма считается от точки удара в объёме,
 * и на углу колонны обе грани сколоты в одном месте. В кадре она не считается, а читается из готового слепка: ./craterForm, ./craterBake.
 */
import * as THREE from 'three';
import type { Family } from '../world/skins/crumbs';
import { BASE, REACH, noise } from './craterForm';

/** Номера семейств в шейдере. */
export const FAMILY: Record<Family, number> = { tile: 0, plaster: 1, brick: 2, stone: 3, wood: 4, metal: 5, gold: 6, electro: 7, ice: 8, earth: 9, cloth: 10, pixel: 11 };
export const BOND = 1, FLAT = 2, REBAR = 4;

const HEAD = /* glsl */ `
attribute vec4 aC; attribute vec4 aK; attribute vec4 aS; attribute vec3 aTop; attribute vec3 aNear; attribute vec3 aDeep; attribute vec3 aT;
varying vec3 vW; flat varying vec3 vNw; flat varying vec4 vC; flat varying vec4 vK; flat varying vec4 vS; flat varying vec3 vTop; flat varying vec3 vNear; flat varying vec3 vDeep; flat varying vec3 vT;`;

const BODY = /* glsl */ `
varying vec3 vW; flat varying vec3 vNw; flat varying vec4 vC; flat varying vec4 vK; flat varying vec4 vS; flat varying vec3 vTop; flat varying vec3 vNear; flat varying vec3 vDeep; flat varying vec3 vT;
uniform sampler2D uShape; uniform sampler2D uMarks; uniform float uTime; uniform float uSteps;
vec3 crNormal; vec3 crGlow;
/** 1 вблизи, 0 издалека: рисунок мельче точки экрана не рябит, а гаснет. */
float crFine = 1.0;
${BASE}
/** Цвет дна: слой, глубина, рисунок материала; grain — зерно из слепка. */
vec3 crumbled(vec3 q, float deep, float layer, bool side, float grain) {
  float fam = vK.x; vec2 uv = onFace(q); float g = n3(q, 48.0), s = n3(q, 12.0); vec3 c = layer > 1.75 ? vDeep : vNear;
  if (fam < 0.5) return (side && deep < 0.012 ? mix(vTop, vec3(1.0), 0.35) : c) * (1.0 + 0.22 * g);
  if (fam < 1.5) { if (side && deep < 0.02) return mix(vTop, vNear, smoothstep(0.003, 0.007, deep)); if (layer > 1.4 && layer < 1.75) return vNear * 0.72; if (layer > 1.75) { vec4 b = brickAt(uv, vS.xy); return vDeep * (0.82 + 0.4 * h2(b.xy)) * (1.0 + 0.28 * g + 0.15 * s); } return vNear * (1.0 + 0.1 * g + 0.08 * s); }
  if (fam < 2.5) { vec4 b = brickAt(uv, vS.xy); return layer < 1.25 ? vNear * (1.0 + 0.2 * g) : mix(vTop * 1.22, vDeep, layer > 1.75 ? 0.75 : 0.1) * (0.85 + 0.3 * h2(b.xy)) * (1.0 + 0.3 * g); }
  if (fam < 3.5) {
    c = mix(mix(vTop, vNear, 0.75), vDeep, smoothstep(0.012, 0.09, deep)) * (1.0 + 0.24 * g + 0.14 * s) * (0.86 + 0.3 * grain);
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
  if (fam < 8.5) { float f = grain; crGlow += vNear * 0.1 * f; return mix(mix(vTop, vNear, 0.35 + 0.4 * f), vDeep, smoothstep(0.01, 0.11, deep)) * (0.85 + 0.4 * f); }
  if (fam < 9.5) { c = mix(vNear, vDeep, smoothstep(0.01, 0.08, deep)) * (1.0 + 0.5 * g + 0.25 * s); return grain > 0.45 ? mix(vTop, vec3(0.62, 0.56, 0.5), 0.6) * (0.8 + 0.4 * grain) : c; }
  if (fam < 10.5) return layer > 1.75 ? vDeep * (0.8 + 0.4 * g) : vNear * (0.72 + 0.2 * step(0.5, fract(uv.x * 110.0)) + 0.2 * step(0.5, fract(uv.y * 110.0)));
  vec2 id = floor(uv / vS.xy); float rnd = h2(id + vK.z + 2.0); c = side ? mix(vTop, vNear, 0.6) : layer > 1.75 ? vDeep : vNear; if (layer > 1.75 && !side) crGlow += vDeep * (0.5 + 0.5 * step(0.3, fract(uTime * 1.3 + rnd * 7.0)));
  return c * (0.8 + 0.4 * rnd);
}

/** Место точки стены в общей текстуре слепков. */
vec2 spot(vec3 q) { float pad = 0.5 / (vT.z * float(textureSize(uShape, 0).x)); return vT.xy + vT.z * clamp((onFace(q) - onFace(vC.xyz)) / (${(2 * REACH).toFixed(1)} * vC.w) + 0.5, pad, 1.0 - pad); }

/** Глубина в точке стены, доля от самой большой. */
float depth(vec3 q) { return dot(textureLod(uShape, spot(q), 0.0).rg, vec2(1.0, 1.0 / 255.0)); }

/** Трещины наружу и пыль по краю: то, что видно за пределами самой выбоины. */
vec4 rim(vec2 at, vec4 marks) {
  float fam = vK.x; vec4 o = vec4(0.0);
  if (fam < 3.5) o = vec4(mix(vNear, vec3(0.9), 0.2), 0.42); else if (fam < 4.5) o = vec4(0.03, 0.025, 0.035, 0.4); else if (fam < 7.5) o = vec4(vec3(0.015), 0.75); else if (fam < 8.5) o = vec4(vec3(0.95, 0.98, 1.0), 0.5); else if (fam < 9.5) o = vec4(vNear, 0.7); else if (fam < 10.5) return vec4(mix(vTop, vNear, 0.4), marks.a * 0.85 * crFine);
  o.a *= marks.a * 1.4;
  if (fam < 3.5 || (fam > 7.5 && fam < 8.5)) {
    vec4 s = textureLod(uShape, at, 0.0); float line = (1.0 - smoothstep(0.0012, 0.0034, abs(s.b * 2.0 - 1.0) * CRACK)) * s.a;
    o = mix(o, vec4(fam > 5.0 ? vec3(1.0) : vDeep * 0.28, 0.86), line * (0.2 + 0.8 * crFine));
  }
  return o;
}

vec4 crater(vec3 lit) {
  crNormal = vNw; crGlow = vec3(0.0);
  vec3 q = vW, px = dFdx(vW), py = dFdy(vW); float fam = vK.x, L = vK.y, R = vC.w, d = length(q - vC.xyz), dot_ = max(length(px), length(py));
  crFine = 1.0 - smoothstep(0.003, 0.009, dot_);
  if (d > R * ${REACH.toFixed(1)}) return vec4(0.0);
  vec3 U = abs(vNw.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), V = abs(vNw.y) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  // Кромка — там, где содрана половина точки слепка. Вблизи граница резкая, шириной в точку экрана, издалека берём среднее из четырёх мест.
  vec2 at = spot(q); vec4 marks = textureLod(uMarks, at, 0.0); float texel = ${(2 * REACH).toFixed(1)} * R / (vT.z * float(textureSize(uShape, 0).x)), open = marks.r;
  if (dot_ > texel * 1.5) open = 0.25 * (textureLod(uMarks, spot(q + px * 0.25 + py * 0.25), 0.0).r + textureLod(uMarks, spot(q - px * 0.25 + py * 0.25), 0.0).r + textureLod(uMarks, spot(q + px * 0.25 - py * 0.25), 0.0).r + textureLod(uMarks, spot(q - px * 0.25 - py * 0.25), 0.0).r);
  float soft = clamp(dot_ / (texel * 2.5), 0.04, 0.5), cover = smoothstep(0.5 - soft, 0.5 + soft, open);
  vec4 edge = vec4(0.0);
  if (cover < 0.998) {
    if (fam > 4.5 && fam < 6.5) {
      // Вмятина под краской: саму краску не перерисовываем, только свет и тень на ней.
      vec3 dent = (vW - vC.xyz) * ((0.012 + 0.014 * L) * exp(-d * d / (R * R) * 3.4) * -6.8 / (R * R)); dent -= vNw * dot(dent, vNw);
      float bend = dot(normalize(vNw + dent * 1.6) - vNw, V * 0.75 + U * 0.35) * 1.5 - 0.12 * smoothstep(1.0, 0.0, d / R);
      edge = vec4(bend > 0.0 ? lit * 1.1 : vec3(0.02, 0.02, 0.04), clamp(abs(bend), 0.0, 0.62) * smoothstep(1.25, 0.8, d / R));
    } else { edge = rim(at, marks); edge.rgb *= lit; }
  }
  if (cover < 0.002) return edge;
  // Идём вглубь, пока не упрёмся: в дно или в кромку слоя. Чем косее взгляд, тем чаще шаги: шов между кирпичами в сантиметр нельзя перешагнуть.
  vec3 e = normalize(q - cameraPosition); float in_ = max(0.09, -dot(e, vNw)); vec3 slide = (e + vNw * in_) / in_;
  float most = deepest(), step_ = most / clamp(ceil(most * length(slide) / 0.012) + 2.0, 4.0, uSteps), a = 0.0, b = 0.0, from = depth(q) * most, to = from;
  for (float t = step_; t < most + 0.5 * step_; t += step_) { b = t; to = depth(q + slide * t) * most; if (to <= t) break; a = t; from = to; }
  // Глубина скакнула — это стенка, место ищем половинным делением. Дно пологое — его видно из двух последних замеров.
  if (from - to > 0.008) for (int i = 0; i < 4; i++) { float t = (a + b) * 0.5, v = depth(q + slide * t) * most; if (v <= t) { b = t; to = v; } else { a = t; from = v; } }
  float deep = to > b ? b : mix(a, b, (from - a) / max(1e-5, from - a + b - to)); vec3 p = q + slide * deep;
  const float H = 0.005;
  vec2 n = vec2(depth(p + U * H) - depth(p - U * H), depth(p + V * H) - depth(p - V * H)) * most / (2.0 * H); float over = depth(p + V * deep * 0.9) * most;
  // Стенка в слепке — крутой склон шириной в пару точек. Цвет у неё того слоя, который она обрывает: смотрим сразу за её верхний край.
  bool side = false; vec3 behind = p;
  if (dot(n, n) > 0.3) {
    vec3 down = normalize(U * n.x + V * n.y) * texel; float foot = depth(p + down * 2.0) * most, head = min(depth(p - down), depth(p - down * 2.0)) * most, climb = (foot - depth(p) * most) / max(1e-4, foot - head);
    side = foot - head > 0.006 && climb > 0.07; if (side) behind -= down * (1.55 - 1.5 * min(climb, 1.0));
  }
  crNormal = normalize(vNw + (U * n.x + V * n.y) * (side ? 1.0 : 0.3 + 0.5 * crFine));
  // Доли слоёв меряем от содранного: у самой кромки рисунка они делят точку слепка с целой стеной.
  marks = textureLod(uMarks, spot(behind), 0.0);
  float layer = marks.r < 0.5 ? (side && deep > 0.02 ? 2.0 : 1.0) : marks.g > marks.r * 0.5 ? 2.0 : fam < 2.5 && marks.b > marks.r * 0.5 ? 1.5 : 1.0;
  // Верхняя кромка затеняет дно, чем глубже, тем темнее.
  float shade = 1.0 - 0.5 * smoothstep(0.0, most, deep) * (deep > 0.01 ? 1.0 : 0.4); shade *= 1.0 - 0.42 * clamp((deep - over) * 32.0, 0.0, 1.0);
  vec3 c = crumbled(p, deep, layer, side, marks.b) * lit * shade; float alpha = cover + edge.a * (1.0 - cover);
  return vec4(mix(edge.rgb * edge.a, c, cover) / alpha, alpha);
}`;

export interface CraterMaterial { material: THREE.MeshLambertMaterial; uniforms: { uNoise: THREE.IUniform; uShape: THREE.IUniform<THREE.Texture | null>; uMarks: THREE.IUniform<THREE.Texture | null>; uTime: THREE.IUniform<number>; uSteps: THREE.IUniform<number> } }
export function craterMaterial(): CraterMaterial {
  const uniforms = { uNoise: { value: noise() }, uShape: { value: null }, uMarks: { value: null }, uTime: { value: 0 }, uSteps: { value: 24 } };
  const material = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${HEAD}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (instanceMatrix * vec4(position, 1.0)).xyz; vNw = normalize(mat3(instanceMatrix) * normal); vC = aC; vK = aK; vS = aS; vTop = aTop; vNear = aNear; vDeep = aDeep; vT = aT;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${BODY}`)
      .replace('#include <color_fragment>', 'vec4 cr = crater(vColor.rgb); if (cr.a < 0.01) discard; diffuseColor = vec4(cr.rgb, cr.a);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mat3(viewMatrix) * crNormal);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += crGlow;');
  };
  material.customProgramCacheKey = () => 'fx-crater'; material.name = 'fx-crater';
  return { material, uniforms };
}
