/**
 * Бутыль с водой одним мешем. Шейдер ведёт луч взгляда внутрь: преломляет на стенке, ищет зеркало воды,
 * пузыри и дальнюю стенку, красит по длине пути — поэтому вода переворачивает комнату и темнеет в толще.
 * Поверхность всегда лежит по мировой горизонтали и качается от рывков.
 */
import * as THREE from 'three';
import { canvasTexture, Spring } from '../../gfx/kit';
import { FONT, rr, text } from './atlas';
import { latheZ } from './forge';

/** Наружный профиль перевёрнутой 19-литровой бутыли: [радиус, высота] от горлышка вверх. */
export const PROFILE = [[0.0165, 0], [0.0165, 0.017], [0.0205, 0.0185], [0.0205, 0.0225], [0.0175, 0.024], [0.0185, 0.031], [0.0275, 0.0385], [0.044, 0.0475], [0.0605, 0.0575], [0.0715, 0.069], [0.0765, 0.0805], [0.077, 0.099], [0.0748, 0.1025], [0.0748, 0.1055], [0.077, 0.109], [0.077, 0.141], [0.0748, 0.1445], [0.0748, 0.1475], [0.077, 0.151], [0.077, 0.183], [0.0748, 0.1865], [0.0748, 0.1895], [0.077, 0.193], [0.0768, 0.2035], [0.0735, 0.2095], [0.066, 0.2125], [0.056, 0.2118], [0.046, 0.2085], [0.0001, 0.207]] as const;
const COARSE = [0, 1, 4, 7, 9, 10, 11, 12, 14, 15, 16, 18, 19, 20, 22, 24, 26, 28];
/** Этикетка: середина и полуширина по углу вокруг оси, низ и верх. Лицом к стрелку. */
export const LABEL = { at: 1.96, half: 0.96, y0: 0.1095, y1: 0.1405 } as const;
export const BUBBLES = 9;
const CY = 0.112, HALF = 0.0965, RADIUS = 0.073;

let label: THREE.CanvasTexture | undefined;
/** «Слёзы стажёра»: артезианская, с нотками выгорания. */
const labelTexture = () => label ??= canvasTexture(1024, 214, (g, w, h) => {
  const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#0d4aa8'); b.addColorStop(0.62, '#1769d2'); b.addColorStop(1, '#0a3784'); g.fillStyle = b; g.fillRect(0, 0, w, h);
  // Горы, как положено приличной воде: только это графики выгорания
  for (const [y, c, k] of [[150, '#3f97ea', 0.9], [176, '#d7e6f2', 0.6]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 16; i++) g.lineTo((i / 16) * w, y - (i & 1 ? 44 : 6) * k * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.3)))); g.lineTo(w, h); g.fill(); }
  // Капля со слезящимися глазами
  g.save(); g.translate(112, 108); g.fillStyle = '#e4f3fb'; g.beginPath(); g.moveTo(0, -88); g.bezierCurveTo(16, -40, 62, -6, 62, 34); g.arc(0, 34, 62, 0, Math.PI); g.bezierCurveTo(-62, -6, -16, -40, 0, -88); g.fill(); g.fillStyle = '#5ec0f2'; g.beginPath(); g.arc(0, 36, 50, 0.1, 2.6); g.fill();
  g.fillStyle = '#13213f'; for (const k of [-19, 19]) { g.beginPath(); g.arc(k, 22, 7.5, 0, 7); g.fill(); } g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = '#13213f'; g.beginPath(); g.arc(0, 60, 14, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); g.fillStyle = '#2f8fe0'; for (const [k, y] of [[-26, 44], [27, 52]]) { g.beginPath(); g.ellipse(k, y, 6, 10, 0, 0, 7); g.fill(); } g.restore();
  g.lineJoin = 'round'; g.font = `900 92px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#072a66'; g.lineWidth = 14; g.strokeText('СЛЁЗЫ', 390, 62, 380); text(g, 'СЛЁЗЫ', 390, 62, 92, '#e9f4fb', 380); g.font = `900 64px ${FONT}`; g.strokeText('СТАЖЁРА', 390, 138, 380); text(g, 'СТАЖЁРА', 390, 138, 64, '#ffd23f', 380);
  text(g, 'вода питьевая негазированная, без оклада', 392, 193, 19, '#0a2f70', 380);
  rr(g, 624, 16, 240, 182, 16, '#dbe7f0'); text(g, 'Добыта на код-ревью', 744, 40, 19, '#0a2f70', 222); ([['выгорание', '98 мг/л'], ['дедлайны', 'следы'], ['оклад', '0,0 г'], ['надежда', 'осадок']] as const).forEach(([a, c], i) => { const y = 68 + i * 24; g.fillStyle = i & 1 ? '#dbe7f0' : '#c3d6e6'; g.fillRect(634, y - 12, 220, 24); g.font = `700 17px ${FONT}`; g.textAlign = 'left'; g.fillStyle = '#13213f'; g.fillText(a, 642, y, 110); g.textAlign = 'right'; g.fillText(c, 846, y, 100); }); text(g, 'годен до увольнения', 744, 180, 17, '#b3202b', 222);
  text(g, '19 Л', 944, 56, 58, '#e9f4fb', 130); g.fillStyle = '#dbe7f0'; g.fillRect(884, 98, 122, 74); g.fillStyle = '#13213f'; for (let i = 0, x = 892; x < 998; i++) { const q = ((i * 7919) % 5) * 0.9 + 1.4; g.fillRect(x, 104, q, 62); x += q + ((i * 104729) % 3) * 1.3 + 1.8; }
});

const PARS = /* glsl */`
#include <envmap_physical_pars_fragment>
uniform mat4 modelMatrix; uniform sampler2D uLabel; uniform vec3 uUp; uniform float uLevel, uWave, uT; uniform vec4 uBub[${BUBBLES}];
varying vec3 vLp, vLn, vEye;
vec3 wRoom(vec3 d, float r){
  vec3 w = normalize(mat3(modelMatrix) * d);
  #ifdef ENVMAP_TYPE_CUBE_UV
    return min(textureCubeUV(envMap, envMapRotation * w, r).rgb * envMapIntensity, vec3(2.4));
  #else
    return mix(vec3(.25, .28, .34), vec3(.8, .86, .95), w.y * .5 + .5);
  #endif
}
/** Внутренний радиус по высоте: плечи и три кольцевые канавки. */
float wR(float y){ float g = 0.; for (int i = 0; i < 3; i++) { float q = (y - (.104 + float(i) * .042)) / .0034; g += exp(-q * q); } return mix(.0165, .0758, smoothstep(.026, .078, y)) - .0024 * g; }
vec2 wSlope(vec3 p){ vec2 q = p.xz * 95.; return uWave * vec2(cos(q.x + uT * 9.) + .6 * cos(q.x * 1.7 - q.y * 1.3 + uT * 13.), cos(q.y * 1.2 - uT * 10.) + .6 * sin(q.x * 1.1 + q.y * 1.9 - uT * 12.)); }
float wRise(vec3 p){ vec2 q = p.xz * 95.; return uWave * .0072 * (sin(q.x + uT * 9.) + sin(q.y * 1.2 - uT * 10.)); }
/** Наклейка в точке стенки: rgb и непрозрачность. */
vec4 wLabel(vec3 p){
  float a = atan(p.z, p.x) - ${LABEL.at.toFixed(3)}; a -= 6.28319 * floor(a / 6.28319 + .5); vec2 uv = vec2(.5 - a / ${(LABEL.half * 2).toFixed(3)}, (p.y - ${LABEL.y0.toFixed(4)}) / ${(LABEL.y1 - LABEL.y0).toFixed(4)});
  vec2 q = abs(uv - .5) * vec2(${((LABEL.half * 2 * 0.077) / (LABEL.y1 - LABEL.y0)).toFixed(3)}, 1.), b = vec2(${((LABEL.half * 0.077) / (LABEL.y1 - LABEL.y0)).toFixed(3)}, .5) - .1; float d = length(max(q - b, 0.)) - .1, e = max(fwidth(d), 1e-4);
  return vec4(textureGrad(uLabel, uv, vec2(dFdx(q.x) * .24, dFdx(uv.y)), vec2(dFdy(q.x) * .24, dFdy(uv.y))).rgb, 1. - smoothstep(-e, e, d));
}
/** Что видно за стенкой: rgb и насколько это заслоняет комнату. */
vec4 wLook(vec3 at, vec3 n, vec3 cam){
  vec3 ro = at; if (at.y > .029 && at.y < .204) { float R = wR(at.y) + .0011, k = (wR(at.y + .0012) - wR(at.y - .0012)) / .0024; vec2 u = normalize(at.xz); ro.xz = u * R; n = normalize(vec3(u.x, -k, u.y)); }
  vec3 eye = normalize(ro - cam);
  vec3 up = uUp; float h0 = dot(ro - vec3(0., ${CY}, 0.), up) - uLevel, wet = step(h0, 0.); h0 -= wRise(ro) * .6; wet = step(h0, 0.);
  vec3 rd = wet > .5 ? refract(eye, n, .752) : normalize(eye - n * .06); if (dot(rd, rd) < .1) rd = eye;
  float a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), c = dot(ro.xz, ro.xz) - .0768 * .0768, t = (-b + sqrt(max(b * b - a * c, 0.))) / max(a, 1e-4);
  if (rd.y > .001) t = min(t, (.2075 - ro.y) / rd.y); if (rd.y < -.001) t = min(t, (.003 - ro.y) / rd.y); t = max(t, .0005);
  vec3 q = ro + rd * t; if (length(q.xz) > wR(q.y) + .0016) { float lo = .0, hi = t; for (int i = 0; i < 8; i++) { float m = (lo + hi) * .5; q = ro + rd * m; if (length(q.xz) > wR(q.y) + (m < .004 ? .004 : 0.)) hi = m; else lo = m; } t = max(lo, .0005); q = ro + rd * t; }
  float s = dot(rd, up), ts = abs(s) > 1e-4 ? -h0 / s : -1.; if (ts > 0.) ts = max(1e-5, ts + (wRise(ro + rd * ts) - wRise(ro) * .6) / s); bool face = ts > 0. && ts < t;
  float len = face ? ts : t; vec2 g = wSlope(ro + rd * len); vec3 nw = normalize(up + vec3(g.x, 0., g.y) * .24);
  // Нормаль дальней стенки, внутрь: плечи и канавки гнут картинку сами
  float dr = (wR(q.y + .0012) - wR(q.y - .0012)) / .0024; vec3 ne = q.y > .2065 ? vec3(0., -1., 0.) : -normalize(vec3(q.x, -dr * length(q.xz), q.z)); vec3 col; float veil;
  vec4 back = wLabel(q);
  if (wet > .5) {
    vec3 soak = exp(-vec3(15., 4.6, 1.5) * len), deep = vec3(.0, .075, .2);
    if (face) { // зеркало воды снизу: полное отражение
      vec3 m = reflect(rd, -nw); float f = smoothstep(.0, .55, 1. - abs(s)); col = mix(wRoom(refract(rd, -nw, 1.33) + up * .01, .12) * .7, wRoom(m, .1) * vec3(.62, .85, .95) + vec3(.02, .1, .14), .3 + .7 * f);
    } else { vec3 o = refract(rd, ne, 1.33); float tir = step(dot(o, o), .1); o = tir > .5 ? reflect(rd, ne) : o; col = wRoom(o, .06); col = col * (.34 + .62 * min(col, vec3(1.6))) * mix(1.12, .5, tir); col = mix(col, vec3(.62, .66, .7) * (.35 + .4 * max(dot(-ne, normalize(vec3(-.3, .5, .8))), 0.)), back.a);
      // Линза собирает свет у дальней стенки
      col += vec3(.55, .85, 1.) * .8 * pow(max(dot(-ne, normalize(vec3(-.35, .25, -.9))), 0.), 7.) * (1. - back.a); }
    col = col * soak + deep * (1. - soak.r) * (.8 + .7 * smoothstep(-.17, 0., h0));
    // К краю силуэта стенка толще и темнее, самый край ловит свет
    float rim = 1. - abs(dot(eye, n)); col *= 1. - .5 * smoothstep(.45, .86, rim); col += vec3(.18, .4, .5) * smoothstep(.86, .97, rim);
    for (int i = 0; i < ${BUBBLES}; i++) { vec4 k = uBub[i]; if (k.w < .0004) continue; vec3 oc = ro - k.xyz; float bb = dot(oc, rd), cc = dot(oc, oc) - k.w * k.w, dd = bb * bb - cc; if (dd <= 0.) continue; float tb = -bb - sqrt(dd); if (tb < 0. || tb > len) continue; vec3 nb = (oc + rd * tb) / k.w; float e = 1. - abs(dot(nb, rd)); vec3 w = exp(-vec3(13., 3.7, 1.35) * tb);
      col = mix(col, (wRoom(reflect(rd, nb), .1) * .9 + vec3(.12, .3, .36)) * w, smoothstep(.25, .85, e) * .85); col += w * smoothstep(.955, .985, dot(nb, normalize(vec3(-.45, .75, .5)))) * 1.1; }
    // Мениск: светлая нить там, где вода лижет стенку
    float line = smoothstep(.0042, .0006, -h0); col = mix(col, vec3(.55, .82, .92), line * .6); veil = .93;
  } else if (face) { // смотрим на воду сверху
    vec3 v = refract(rd, nw, .752); float f = .03 + .97 * pow(1. - abs(dot(rd, nw)), 4.); col = mix(vec3(.02, .3, .5) * .8 + wRoom(v, .3) * vec3(.12, .4, .5), wRoom(reflect(rd, nw), .08), f); vec2 z = (ro + rd * ts).xz; col += vec3(.4, .6, .65) * smoothstep(.0055, .001, .0755 - length(z)) * .5; veil = .86;
  } else { float e = 1. - abs(dot(eye, n)); col = mix(wRoom(eye, .1) * vec3(.7, .88, .95), vec3(.55, .62, .66) * .8, back.a) + vec3(.12, .26, .32) * e * e; veil = max(.13 + .5 * e * e * e, back.a * .85); }
  return vec4(col, veil);
}
/** Холодная бутыль запотела: капельки, каждая в своей клетке. */
vec3 wDew(vec3 p, vec3 col, vec3 n){
  vec2 q = vec2(atan(p.z, p.x) * .077, p.y) / .0052; vec3 o = col; float px = max(length(dFdx(p)), length(dFdy(p))) / .0052;
  for (int i = 0; i < 2; i++) { vec2 c = floor(q), h = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5), d = fract(q) - .5 - (h - .5) * .5; float far = 1. - smoothstep(.1, .3, px), k = fract(h.x * 17.3 + h.y * 9.1), r = k > .62 ? .1 + .24 * fract(k * 31.) : 0., l = length(d * vec2(1., .88)); if (r > 0. && l < r) { vec2 m = d / r; float e = smoothstep(r, r * .8, l); o = mix(o, o * (.78 - .32 * m.y) + vec3(.7) * smoothstep(.55, .95, dot(m, vec2(-.45, .62)) + .35 - l / r * .12), e * .75 * far); } q = q * 1.9 + 7.3; px *= 1.9; }
  return o;
}
`;

const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3();

export class Liquid {
  readonly mesh: THREE.Mesh;
  /** Пузыри: место в бутыли и радиус; ноль — пузыря нет. */
  readonly bubbles = Array.from({ length: BUBBLES }, () => new THREE.Vector4(0, 0, 0, 0));
  private material: THREE.MeshStandardMaterial;
  private u = { uUp: { value: new THREE.Vector3(0, 1, 0) }, uLevel: { value: 0 }, uWave: { value: 0 }, uT: { value: 0 }, uBub: { value: this.bubbles }, uLabel: { value: labelTexture() } };
  private sx = new Spring(0, 90, 2.6); private sz = new Spring(0, 90, 2.6); private wave = 0;
  private prev = new THREE.Vector3(); private pv = new THREE.Vector3(); private warm = false;
  constructor(fine: boolean) {
    // Диффузного цвета у стекла нет: стандартный свет даёт только блики и отражения, остальное — луч внутрь.
    const m = this.material = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.06, transparent: true });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp, vLn, vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position; vLn = normal; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', PARS)
        .replace('#include <color_fragment>', 'vec4 tag = wLabel(vLp); diffuseColor.rgb = tag.rgb * tag.a;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .42, tag.a);')
        .replace('#include <opaque_fragment>', /* glsl */`
{
  vec3 ln = normalize(vLn); vec4 look = wLook(vLp, ln, vEye); look.rgb = wDew(vLp, look.rgb, ln);
  float veil = mix(look.a, 1., tag.a), shine = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
  diffuseColor.a = clamp(max(veil, shine), 0., 1.); outgoingLight = (look.rgb * look.a * (1. - tag.a) + outgoingLight) / max(diffuseColor.a, .001);
}
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'dz-water';
    this.mesh = new THREE.Mesh(shape(fine), m); this.mesh.renderOrder = 2; this.mesh.castShadow = false;
  }
  /** fill — остаток 0..1, shake — насколько трясёт насосом или после установки. */
  update(dt: number, fill: number, shake: number, t: number) {
    this.mesh.matrixWorld.decompose(P, Q, S);
    const k = S.x || 1; let kick = 0;
    if (dt > 0) {
      const vx = (P.x - this.prev.x) / dt / k, vz = (P.z - this.prev.z) / dt / k;
      if (this.warm && Math.abs(vx) + Math.abs(vz) < 40) {
        const ax = Math.max(-2.5, Math.min(2.5, vx - this.pv.x)), az = Math.max(-2.5, Math.min(2.5, vz - this.pv.z));
        this.sx.kick(ax * 1.6); this.sz.kick(az * 1.6); this.pv.set(vx, 0, vz); kick = Math.min(1, (Math.abs(ax) + Math.abs(az)) * 0.7);
      }
      this.warm = true; this.prev.copy(P);
    }
    this.wave += (Math.max(shake * 0.4, Math.min(1, Math.abs(this.sx.v) * 0.12 + Math.abs(this.sz.v) * 0.12)) - this.wave) * Math.min(1, dt * 5) + kick * 0.25;
    this.wave = Math.min(1, this.wave);
    const lim = (v: number) => Math.max(-0.75, Math.min(0.75, v));
    UP.set(lim(this.sx.update(0, dt)) + Math.sin(t * 31) * 0.05 * shake, 1, lim(this.sz.update(0, dt)) + Math.sin(t * 27 + 1) * 0.05 * shake).normalize();
    UP.applyQuaternion(Q.invert());
    this.u.uUp.value.copy(UP); this.u.uWave.value = 0.035 + this.wave * 0.5; this.u.uT.value = t % 200;
    const a = Math.min(1, Math.abs(UP.y)), e = a * HALF + Math.sqrt(1 - a * a) * RADIUS;
    this.u.uLevel.value = fill <= 0 ? -1 : -e + 2 * e * (0.04 + fill * 0.86);
  }
  dispose() { this.material.dispose(); }
}

const shapes = new Map<boolean, THREE.BufferGeometry>();
function shape(fine: boolean): THREE.BufferGeometry {
  let g = shapes.get(fine);
  if (!g) { g = latheZ((fine ? [...PROFILE] : COARSE.map((i) => PROFILE[i])).map(([r, y]) => [r, -y]), fine ? 34 : 20); g.rotateX(Math.PI / 2); shapes.set(fine, g); }
  return g;
}
