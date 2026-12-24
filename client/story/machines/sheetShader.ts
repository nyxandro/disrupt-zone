/** Рисунки листов света. vS — стороны листа в метрах, vC — цвет и плотность, vK — настройки вида. */
export const K = {
  glow: 0, bar: 1, bolt: 2, field: 3, glass: 4, spot: 5, chevrons: 6, code: 7, warn: 8, swirl: 9, column: 10, flame: 11, arcs: 12, picture: 13, wind: 14, helix: 15, steam: 16, ripple: 17,
} as const;
export type Kind = (typeof K)[keyof typeof K];
const kinds = Object.entries(K).map(([n, i]) => `#define ${n.toUpperCase()} ${i}`).join('\n');

export const VERT = /* glsl */ `
attribute vec4 aO, aX, aY, aC, aK;
varying vec2 vUv, vS; varying vec4 vC, vK; flat varying int vKind;
void main() {
  vec2 c = position.xy; vUv = c + .5; vC = aC; vK = aK; vKind = int(aO.w + .5);
  vec3 p;
  if (aX.w < .5) { p = aO.xyz + aX.xyz * c.x + aY.xyz * c.y; vS = vec2(length(aX.xyz), length(aY.xyz)); }
  else if (aX.w < 1.5) {
    vec3 mid = aO.xyz + aX.xyz * c.x, side = cross(aX.xyz, cameraPosition - mid);
    p = mid + side / max(length(side), 1e-4) * aY.x * c.y; vS = vec2(length(aX.xyz), aY.x);
  } else {
    p = aO.xyz + vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * aX.x * c.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * aY.x * c.y; vS = vec2(aX.x, aY.x);
  }
  vec3 to = cameraPosition - p; float far = length(to); p += to / max(far, 1e-3) * min(aY.w * (1. + far * .06), far * .5);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

export const NOISE = /* glsl */ `
float h1(float p) { p = fract(p * .1031); p *= p + 33.33; return fract(p * (p + p)); }
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n1(float x) { float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1.)), f.x), f.y); }
float fbm(vec2 p) { return n2(p) * .55 + n2(p * 2.1 + 7.3) * .3 + n2(p * 4.3 + 1.7) * .15; }
/** Шестигранники: xy — клетка, z — расстояние до края 0..0.5. */
vec3 hex(vec2 p) { const vec2 s = vec2(1., 1.7320508); vec4 c = floor(vec4(p, p - vec2(.5, 1.)) / s.xyxy) + .5; vec4 h = vec4(p - c.xy * s, p - (c.zw + .5) * s); vec4 r = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw + .5); vec2 q = abs(r.xy); return vec3(r.zw, .5 - max(dot(q, s * .5), q.x)); }
`;

export const FRAG = /* glsl */ `
${kinds}
#define TAU 6.2831853
uniform float uTime; uniform sampler2D uArt;
varying vec2 vUv, vS; varying vec4 vC, vK; flat varying int vKind;
${NOISE}
void main() {
  vec2 c = vUv - .5; vec3 col = vC.rgb; float a = 0., add = 1.;
  if (vKind == GLOW) { float r = max(0., 1. - length(c) * 2.); a = vK.x > .5 ? smoothstep(0., .25, r) : r * r * (.35 + .65 * r * r); add = vK.x > .5 ? .35 : .92; }
  else if (vKind == BAR) {
    // Луч: белая жила и ореол; vK.x — пунктир на метр, vK.y — сколько метров растворяется на концах.
    float y = abs(c.y) * 2., u = vUv.x * vS.x, core = smoothstep(.27, .08, y), halo = pow(max(0., 1. - y), 2.4);
    float live = .9 + .1 * sin(uTime * 47. + u * 3.); col = mix(col, vec3(1.15) * max(1., max(col.r, max(col.g, col.b)) * .8), core * .62);
    a = (core + halo * .5) * live; add = .55;
    if (vK.x > 0.) a *= smoothstep(.0, .08, abs(fract(u * vK.x - uTime * 1.6) - .5) - .16);
    if (vK.y > 0.) a *= clamp(min(u, vS.x - u) / vK.y, 0., 1.);
  } else if (vKind == BOLT) {
    float u = vUv.x, y = c.y * 2., pin = pow(sin(3.14159 * clamp(u, 0., 1.)), .45), frame = floor(uTime * 17. + vK.x * 9.), glowing = 0., core = 0.;
    for (int i = 0; i < 3; i++) {
      float fi = float(i), s = frame * 13.7 + fi * 71.3 + vK.x * 31., q = u * vS.x * (2.2 + fi * 1.6);
      float way = ((n1(q + s) - .5) * 1.1 + (n1(q * 3.1 + s) - .5) * .5) * pin * (.75 + fi * .25), d = abs(y - way) * vS.y;
      float k = i == 0 ? 1. : step(.45, h1(s)) * .55; core += k * smoothstep(.035, .006, d); glowing += k * .018 / (d + .02);
    }
    glowing *= smoothstep(1., .55, abs(y)); col = mix(col, vec3(1.6), clamp(core, 0., 1.) * .8); a = min(1.4, core + glowing * .5) * (.7 + .3 * h1(frame));
  } else if (vKind == FIELD) {
    // Силовое поле: vK.x — насколько рассеялось (0 цело … 1 нет).
    vec2 p = vUv * vS; vec3 q = hex(p * 2.1); float id = h2(q.xy), mid = length(c * vec2(1., .8)) * 1.5;
    float gone = smoothstep(0., .22, vK.x * 1.35 - (mid * .6 + id * .4)), edge = smoothstep(.075, .015, q.z), rim = min(min(p.x, vS.x - p.x), min(p.y, vS.y - p.y));
    float wave = pow(.5 + .5 * sin(p.y * 1.7 - uTime * 2.6 + n2(p * .8 + uTime * .3) * 5.), 5.), spark = step(.93, h2(q.xy + floor(uTime * 3.))) * .5;
    a = .13 + edge * (.42 + .6 * wave) + wave * .16 + spark * (.4 + .6 * edge) + .75 * exp(-rim * 5.); a *= 1. - gone;
    a += smoothstep(0., .1, gone) * smoothstep(1., .6, gone) * .9; col = mix(col, vec3(1.3), edge * wave * .5); add = .72;
  } else if (vKind == GLASS) {
    vec2 p = vUv * vS; float s = p.x * .8 + p.y, rim = min(min(p.x, vS.x - p.x), min(p.y, vS.y - p.y));
    float shine = smoothstep(.5, .46, abs(fract(s * .27 + .12) - .5) + .22) * .16 + smoothstep(.02, .0, abs(fract(s * .27 + .3) - .5) - .012) * .1;
    a = .17 + shine + smoothstep(.05, .0, rim) * .4; add = clamp(shine * 3. + .15, 0., 1.);
  } else if (vKind == SPOT) {
    // Подсветка точки действия на полу: vK.x — доступна, vK.y — ход 0..1, vK.z — сделано.
    float r = length(c) * 2., m = vS.x * .5, w = fwidth(r) * 1.4, ang = atan(c.x, c.y) / TAU + .5, on = vK.x;
    float dash = smoothstep(.0, .06, abs(fract(ang * 12. + uTime * .16) - .5) - .12), ring = smoothstep(.045 / m + w, w * .3, abs(r - .86)) * mix(dash, 1., vK.z);
    float out1 = fract(uTime * .7), pulse = smoothstep(.09, 0., abs(r - .25 - out1 * .62)) * (1. - out1) * on;
    float prog = smoothstep(.055 / m + w, w * .3, abs(r - .7)) * step(ang, vK.y) * step(.001, vK.y);
    float base = (1. - smoothstep(.0, .9, r)) * .35 * on;
    a = ring * mix(.35, 1., on) + pulse * .8 + prog * 1.3 + base; a *= smoothstep(1., .93, r); add = .55;
  } else if (vKind == CHEVRONS) {
    // Стрелки вдоль верха листа: vK.x — скорость м/с, vK.y — шаг, м; vK.z — сколько метров растворяется на концах.
    float y = vUv.y * vS.y, q = (y - uTime * vK.x + abs(c.x) * min(vS.x, vK.y * 1.6) * .9) / vK.y, w = fwidth(q);
    a = smoothstep(.17 + w, .17 - w, abs(fract(q) - .5)) * smoothstep(.5, .4, abs(c.x)) * smoothstep(.02, .06, abs(c.x) + .06);
    if (vK.z > 0.) a *= clamp(min(y, vS.y - y) / vK.z, 0., 1.); add = .5;
  } else if (vKind == CODE) {
    // Экран терминала: vK.x — ход 0..1, vK.y — 0 спит, 1 ждёт, 2 готово.
    vec2 p = vUv * vec2(40., 40. * vS.y / vS.x); float rows = floor(40. * vS.y / vS.x), st = vK.y, live = step(.5, st), speed = live * (1. + vK.x * 14.);
    float head = step(rows - 4., p.y), foot = 1. - step(9., p.y); vec2 q = p; q.y += floor(uTime * speed * 2.) * 2.; float row = floor(q.y / 2.), in1 = floor(h1(row * 3.7) * 4.) * 2. + 2., len = 6. + h1(row) * 24.;
    float words = step(.22, h1(floor(q.x / 1.) * .37 + floor(h1(row + floor(q.x / 5.)) * 9.) + row * 17.)), ink = step(in1, q.x) * step(q.x, in1 + len) * words * step(fract(q.y / 2.), .58) * (1. - head) * (1. - foot);
    vec3 tone = mix(col, mix(vec3(1., .35, .7), vec3(1., .85, .3), step(.5, h1(row * 5.1))), step(.62, h1(row * 9.3 + floor(q.x / 7.))) * .8);
    vec3 bg = vec3(.012, .02, .05) + col * .035 * (1. + .6 * sin(vUv.y * 300.)); col = bg + tone * ink * (.35 + .75 * live);
    col += vC.rgb * head * (.22 + .5 * step(3., p.x) * step(p.x, 15.) * step(rows - 3., p.y) * step(p.y, rows - 1.4)) + vC.rgb * head * step(33., p.x) * step(p.x, 37.) * step(rows - 3., p.y) * step(p.y, rows - 1.4) * step(.5, fract(uTime * 1.3)) * live;
    vec2 b = vec2(p.x - 3., p.y - 3.); float in2 = step(0., b.x) * step(b.x, 34.) * step(0., b.y) * step(b.y, 4.), rim = in2 * (1. - step(.5, b.x) * step(b.x, 33.5) * step(.5, b.y) * step(b.y, 3.5));
    float k = st > 1.5 ? 1. : vK.x, seg = step(1., b.x) * step(b.x, 1. + 32. * k) * step(1., b.y) * step(b.y, 3.) * step(.18, fract((b.x - 1.) / 2.)); col = mix(col, vC.rgb * (.5 + .6 * live), rim); col += vC.rgb * seg * 1.5;
    if (st > 1.5) { vec2 z = (vUv - vec2(.5, .58)) * vec2(vS.x / vS.y, 1.); float tick = min(length(z - clamp(dot(z - vec2(-.05, -.12), vec2(-.7071, .7071)), 0., .13) * vec2(-.7071, .7071) - vec2(-.05, -.12)), length(z - clamp(dot(z - vec2(-.05, -.12), vec2(.6, .8)), 0., .32) * vec2(.6, .8) - vec2(-.05, -.12))); col = mix(col * .35, vC.rgb * 2., smoothstep(.034, .026, tick)); }
    float roll = smoothstep(.06, 0., abs(fract(vUv.y + uTime * .11) - .5)); col *= 1. + roll * .5; a = 1.; add = 0.;
  } else if (vKind == WARN) {
    // Полосатая разметка ловушки: vK.x — заливка 0..1, vK.y — бьёт прямо сейчас.
    vec2 p = vUv * vS; float rim = min(min(p.x, vS.x - p.x), min(p.y, vS.y - p.y)), w = fwidth(rim) * 1.5, diag = smoothstep(-.04, .04, abs(fract((p.x + p.y) * 1.1 - uTime * .35) - .5) - .25);
    float from = max(abs(c.x), abs(c.y)) * 2., full = step(from, vK.x), blink = .75 + .25 * sin(uTime * (10. + vK.x * 22.));
    a = smoothstep(.1 + w, .08, rim) * .95 + full * (.2 + .22 * diag) * blink + .1 * diag; a = mix(a, .7 + .3 * diag, vK.y); float rimDark = smoothstep(.03 + w, .02, rim); col *= 1. - rimDark * .9; a = max(a, rimDark * .8); add = .2 * (1. - rimDark);
  } else if (vKind == SWIRL) {
    // Смазанные лопасти или воронка: vK.x — оборотов/с, vK.y — лопастей, vK.z — закрутка.
    float r = length(c) * 2., an = atan(c.y, c.x) / TAU; float s = fract((an - uTime * vK.x + r * vK.z) * 1. * vK.y);
    a = pow(s, 2.2) * smoothstep(1., .9, r) * smoothstep(.12, .3, r); add = .6;
  } else if (vKind == COLUMN) {
    // Столб или занавес света: vK.x — струй на метр, vK.y — скорость вверх, vK.z — сила тумана, vK.w — 1 не растворять края.
    float x = vUv.x * vS.x, y = vUv.y * vS.y, up = pow(1. - vUv.y, 1.35), id = floor(x * vK.x), f = abs(fract(x * vK.x) - .5) * 2., sp = .6 + h1(id * 7.1) * .9;
    float run = fract(y * .22 / sp - uTime * vK.y * .22 * sp + h1(id)), line1 = pow(max(0., 1. - f), 3.) * smoothstep(0., .5, run) * smoothstep(1., .82, run);
    a = up * (vK.z + line1 * .85); a *= mix(smoothstep(0., .18, vUv.x) * smoothstep(1., .82, vUv.x), 1., vK.w) * smoothstep(0., .015, vUv.y);
  } else if (vKind == FLAME || vKind == STEAM) {
    // Струя вдоль ленты: vK.x — насколько выросла 0..1, vK.y — зерно.
    float u = vUv.x / max(vK.x, .02), y = c.y * 2., t = uTime * (vKind == FLAME ? 3.4 : 2.2); vec2 q = vec2(vUv.x * vS.x, c.y * vS.y);
    float wob = (fbm(vec2(q.x * 1.3 - t * 1.6, vK.y * 9. + t * .3)) - .5) * .7 * u, n = fbm(vec2(q.x * 1.9 - t * 2.4, q.y * 2.6 + vK.y * 13.)), n3 = fbm(vec2(q.x * 4.5 - t * 4.2, q.y * 6. + vK.y * 5.));
    float w = (.2 + .72 * pow(clamp(u, 0., 1.), .7)) * (1. - .55 * smoothstep(.55, 1.05, u)), body = 1. - abs(y + wob) / max(w, .02), k = body + (n - .5) * 1.1 + (n3 - .5) * .55 - smoothstep(.62, 1.06, u) * 1.25;
    if (vKind == FLAME) {
      float hot = clamp(k * 1.25 - u * .45, 0., 1.); a = smoothstep(.02, .22, k); col = mix(vec3(.6, .035, .01), vec3(1.6, .32, .03), smoothstep(.05, .42, hot)); col = mix(col, vec3(1.9, .92, .14), smoothstep(.4, .8, hot)); col = mix(col, vec3(2.1, 1.6, .75), smoothstep(.8, 1.05, hot)); col *= vC.rgb; add = .28;
    } else { a = smoothstep(.0, .75, k) * .8 * (1. - u * .5); col *= .72 + .42 * smoothstep(.2, .9, n + y * .25); add = .08; }
    a *= smoothstep(0., .02, vUv.x) * step(u, 1.12) * smoothstep(1., .8, abs(y));
  } else if (vKind == ARCS) {
    // Молнии по полу: vK.x — сила 0..1.
    vec2 p = vUv * vS; float beat = floor(uTime * 13.), sum = 0.; for (int i = 0; i < 3; i++) { float fi = float(i); vec2 o = vec2(h1(beat + fi * 5.), h1(beat * 1.7 + fi)) * 40.; float n = fbm(p * (1.1 + fi * .5) + o); sum += pow(max(0., 1. - abs(n - .5) * (9. - vK.x * 2.)), 9.) * step(.25, h1(beat + fi * 3.3)); }
    float rim = min(min(p.x, vS.x - p.x), min(p.y, vS.y - p.y)); a = (sum * 1.5 + .2 * fbm(p * 2. + uTime * 2.)) * vK.x * smoothstep(0., .12, rim); col = mix(col, vec3(1.8), clamp(sum, 0., 1.) * .7);
  } else if (vKind == PICTURE) { vec4 q = texture2D(uArt, vK.xy + vUv * vK.zw); col *= q.rgb; a = q.a; add = .12; }
  else if (vKind == WIND) {
    // Струи ветра вдоль X листа: vK.x — скорость м/с, vK.y — струй на метр.
    float y = vUv.y * vS.y * vK.y, id = floor(y), f = abs(fract(y) - .5) * 2., sp = (.7 + h1(id * 3.1) * .7) * vK.x, len = 2.2 + h1(id * 1.9) * 2.6, u = vUv.x * vS.x, r = fract((u - uTime * sp) / (len * 2.3) + h1(id * 7.7)), w = sin(u * .9 + id) * .25;
    a = smoothstep(.3 * smoothstep(.4, .95, r) + .02, .0, abs(f - .4 + w)) * smoothstep(.45, .97, r) * smoothstep(1., .955, r) * smoothstep(0., .12, vUv.x) * smoothstep(1., .88, vUv.x); add = .6;
  } else if (vKind == HELIX) {
    float u = vUv.x * vS.x, y = c.y * 2.; for (int i = 0; i < 2; i++) { float ph = u * 4.2 / max(vS.y, .15) * .5 - uTime * 16. + float(i) * 3.14159, d = abs(y - sin(ph) * .72); a += smoothstep(.16, .0, d) * (.55 + .45 * cos(ph)); }
  } else if (vKind == RIPPLE) { float r = length(c) * 2., w = max(.03, .09 / vS.x), f = fwidth(r); a = smoothstep(w + f, w * .4, abs(r - (1. - w * 1.6))) + pow(clamp(r, 0., 1.), 5.) * .3 * step(r, 1. - w); add = .55; }
  a = clamp(a * vC.a, 0., 1.);
  if (a < .004) discard;
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - add));
}`;
