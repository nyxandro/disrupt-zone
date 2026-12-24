/** Рисунок разметки ударов. Лист нарезан клетками, лежащими на настоящем полу; рисунок у всех клеток удара общий. */
import { NOISE } from './sheetShader';

/** Сколько ударов видно одновременно. */
export const SLOTS = 28;

export const CELL_VERT = /* glsl */ `
attribute vec4 aCell; attribute float aId;
uniform vec4 uA[${SLOTS}], uB[${SLOTS}], uC[${SLOTS}]; uniform vec3 uTint[${SLOTS}];
varying vec2 vQ; varying float vVoid; flat varying vec4 vA, vB, vC; flat varying vec3 vTint;
void main() {
  int i = int(aId + .5); vA = uA[i]; vB = uB[i]; vC = uC[i]; vTint = uTint[i];
  vVoid = step(aCell.w, 0.); float size = abs(aCell.w); vec3 p = vec3(aCell.x + position.x * size, aCell.y, aCell.z + position.y * size);
  // q — метры в системе удара: x вбок, y вперёд.
  vec2 d = p.xz - vA.xz; float s = sin(vA.w), c = cos(vA.w); vQ = vec2(d.x * c - d.y * s, -d.x * s - d.y * c);
  vec3 to = cameraPosition - p; float far = length(to); p += to / max(far, .001) * min(.05 + far * .004, far * .4);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

/** vA: центр и поворот; vB: форма, r, r2, w; vC: доля предупреждения, секунд после удара (меньше нуля — ещё не ударил), узор, случайность. */
export const CELL_FRAG = /* glsl */ `
uniform float uTime; uniform sampler2D uArt; uniform vec4 uPrint;
varying vec2 vQ; varying float vVoid; flat varying vec4 vA, vB, vC; flat varying vec3 vTint;
${NOISE}
/** Знаки единиц и нулей на сетке 5×7. */
float bit(vec2 p, float one) { vec2 q = floor(p * vec2(5., 7.)); if (q.x < 0. || q.y < 0. || q.x > 4. || q.y > 6.) return 0.; if (one > .5) return step(1.5, q.x) * step(q.x, 2.5) + step(q.y, .5) * step(.5, q.x) * step(q.x, 3.5); return step(.5, q.x) * step(q.x, 3.5) - step(1.5, q.x) * step(q.x, 2.5) * step(.5, q.y) * step(q.y, 5.5); }
void main() {
  float shape = vB.x, r = vB.y, k = vC.x, age = vC.y, look = vC.z, dist = length(vQ), an = atan(vQ.x, vQ.y);
  // d — метры до края (внутри меньше нуля), go — доля пути заливки в этой точке.
  float d, go;
  if (shape < .5) { d = dist - r; go = dist / r; }
  else if (shape < 1.5) { d = dist - r; go = dist / r; }
  else if (shape < 2.5) { vec2 e = vec2(abs(vQ.x) - vB.w * .5, abs(vQ.y - r * .5) - r * .5); d = max(e.x, e.y); go = vQ.y / r; }
  else { float side = (abs(an) - vB.w * .5) * dist; d = max(dist - r, side); go = dist / r; }
  float w = fwidth(d) + .001; if (d > .22 + w) discard;
  float in1 = smoothstep(w, -w, d), line1 = smoothstep(.075 + w, .035, abs(d + .075)), ink = smoothstep(.06 + w, .03, abs(d - .04));
  vec3 col = vTint; float a = 0., add = .22;
  if (age < 0.) {
    float full = smoothstep(.02, -.02, go - k), front = smoothstep(.12 / r + .02, 0., abs(go - k)) * in1, blink = k > .8 ? .5 + .5 * sin(uTime * 46.) : 0., pat = 0.;
    vec2 q = vQ + vC.w * 3.;
    if (look < .5) { float n = fbm(q * 1.3); pat = smoothstep(.07, .0, abs(n - .5)) * .9; }                                            // трещины
    else if (look < 1.5) { float n = fbm(q * 1.5 + floor(uTime * 12.) * 3.1); pat = pow(max(0., 1. - abs(n - .5) * 9.), 5.) * 1.6; }     // разряд
    else if (look < 2.5) pat = smoothstep(.45, .75, fbm(q * 1.6 - vec2(0., uTime * 1.7))) * .9;                                        // пламя
    else if (look < 3.5) { vec2 z = vQ / (r * vec2(1.5, .75)) + .5; if (shape > 1.5) z = (vQ - vec2(0., r * .5)) / (min(r, vB.w * 2.) * vec2(.8, .4)) + .5; pat = z.x > 0. && z.x < 1. && z.y > 0. && z.y < 1. ? texture2D(uArt, uPrint.xy + z * uPrint.zw).a * 1.1 : 0.; }
    else if (look < 4.5) { vec2 c = fract(q * .9) - .5; float e = length(c); pat = smoothstep(.04, .0, abs(e - .33)) + smoothstep(.05, .02, abs(c.x)) * step(abs(c.y), .16) + smoothstep(.05, .02, abs(c.y - .14)) * step(abs(c.x), .13); pat *= .8; }
    else if (look < 5.5) { vec3 h = hex(q * 1.4); pat = smoothstep(.09, .0, h.z) * .8 + h2(h.xy) * .25; }                                    // лёд
    else if (look < 6.5) { float f = sin(dist * 7. - uTime * 6. + n2(q * 2.) * 3.); pat = smoothstep(.75, 1., f) * .8; }                  // вода
    else if (look < 7.5) { vec2 c = q * vec2(2.2, 1.6); c.y += uTime * (1. + h1(floor(c.x))) * 1.2; vec2 id = floor(c); pat = bit((fract(c) - .15) / .7, step(.5, h2(id + floor(uTime * 4.)))) * (.4 + .8 * h2(id)); }
    else { float cr = min(abs(vQ.x), abs(shape > 1.5 && shape < 2.5 ? vQ.y - r * .5 : vQ.y)); pat = smoothstep(.05, .02, cr) + smoothstep(.05 + w, .02, abs(dist - r * .5)) + smoothstep(.05 + w, .02, abs(dist - r * .22)); }
    float hatch = smoothstep(-.05, .05, abs(fract((vQ.x + vQ.y) * .85 - uTime * .5) - .5) - .25);
    a = in1 * (.3 + .16 * hatch + full * (.42 + .14 * blink) + pat * (.22 + .4 * full)) + front * .6; add = .06; col = mix(col * .82, vec3(1.25, 1.2, 1.05), front * .55 + blink * full * .35 + pat * full * .28);
    if (shape > .5 && shape < 1.5) { // Место, откуда побежит волна: кольца и лучи наружу.
      float ray = smoothstep(.35, .0, abs(fract(an * 2.5465) - .5)) * fract(dist * .8 - uTime * 2.2); a = max(a, in1 * ray * .7); }
    if (shape > 1.5) { float ar = fract((vQ.y - abs(vQ.x) * (shape < 2.5 ? .7 : .0)) * .55 - uTime * 1.3); a += in1 * smoothstep(.0, .06, ar) * smoothstep(.3, .24, ar) * .2; }
  } else {
    // Удар: белая вспышка, волна от середины и гаснущий след.
    float f = exp(-age * 7.), white = exp(-age * 17.), run = smoothstep(.25, 0., abs(go - age * 4.5)) * smoothstep(.45, .1, age), scar = smoothstep(1.1, .15, age) * (.25 + .5 * smoothstep(.42, .62, fbm(vQ * 2. + vC.w * 5.)));
    if (look > 2.5 && look < 3.5) { vec2 z = vQ / (r * vec2(1.5, .75)) + .5; if (shape > 1.5) z = (vQ - vec2(0., r * .5)) / (min(r, vB.w * 2.) * vec2(.8, .4)) + .5; float m = z.x > 0. && z.x < 1. && z.y > 0. && z.y < 1. ? texture2D(uArt, uPrint.xy + z * uPrint.zw).a : 0.; scar = max(scar * .4, m * smoothstep(1.1, .5, age)); }
    a = in1 * (f * .95 + run * .8 + scar * .55); col = mix(vTint * (1. + f * .8), vec3(2.2, 2.1, 1.8), clamp(white * 1.2 + run * .35, 0., 1.)); line1 *= smoothstep(.5, .0, age); ink *= smoothstep(.3, .0, age); add = .22 + .4 * f;
  }
  a = max(a, line1 * .98); col = mix(col, vTint * 1.3 + .03, line1 * step(age, 0.) * .9);
  // Тёмный кант снаружи: светлая разметка читается и на белом полу.
  float out1 = smoothstep(-w * .5, w * .5, d); col = mix(col, vec3(.01, .01, .03), out1); a = mix(a, ink * .8, out1); add *= 1. - out1;
  a *= 1. - vVoid * .45;
  if (a < .01) discard;
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  a = min(a, 1.); gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - add));
}`;

/** Бегущая волна: профиль гребня, обёрнутый вокруг точки. position.x — доля круга, y — точка профиля 0..1. */
export const WAVE_VERT = /* glsl */ `
attribute vec2 aSide; uniform float uTime;
attribute vec4 aFrom, aRun; attribute vec3 aTint;
varying vec3 vN, vAt; varying vec2 vP; varying float vLife, vAcross; flat varying vec3 vTint; flat varying float vLook;
${NOISE}
void main() {
  float an = position.x * 6.2831853, r = aRun.x, h = aRun.y; vec2 dir = vec2(cos(an), sin(an)); float wob = n1(position.x * 40. + aRun.w * 7. + uTime * 3.) * .5 + n1(position.x * 160. - uTime * 6.) * .5;
  // Волна живёт полную высоту: по ней и прыгают, поэтому шум лишь слегка треплет гребень.
  float tall = h * (.93 + .14 * wob * position.y) * smoothstep(0., .04, aRun.z) * (1. - .6 * smoothstep(.9, 1., aRun.z)); vec3 p = aFrom.xyz + vec3(dir.x * (r + aSide.x), position.z * tall, dir.y * (r + aSide.x));
  vN = normalize(vec3(dir.x * aSide.y, 1. - abs(aSide.y) * .8, dir.y * aSide.y)); vP = vec2(an * max(r, 1.), position.z); vLife = aRun.z; vTint = aTint; vLook = aFrom.w; vAcross = position.y; vAt = cameraPosition - p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
export const WAVE_FRAG = /* glsl */ `
uniform float uTime; varying vec3 vN, vAt; varying vec2 vP; varying float vLife, vAcross; flat varying vec3 vTint; flat varying float vLook;
${NOISE}
void main() {
  float y = vP.y, n = fbm(vec2(vP.x * 1.4, y * 3. - uTime * 2.4)), fine = fbm(vec2(vP.x * 4., y * 7. - uTime * 5.)), crest = smoothstep(.72, .96, y + (n - .5) * .25), foot = smoothstep(.16, .0, y);
  float lit = .55 + .45 * max(0., dot(normalize(vN), normalize(vec3(.4, .8, .3)))), rim = pow(1. - abs(dot(normalize(vN), normalize(vAt))), 2.);
  vec3 deep = vTint * .3, col = mix(deep, vTint, smoothstep(.1, .8, y + (n - .5) * .5)) * lit;
  if (vLook > .5 && vLook < 1.5) { float z = pow(max(0., 1. - abs(fbm(vec2(vP.x * 1.8, y * 2.4) + floor(uTime * 15.) * 2.7) - .5) * 8.), 5.); col = vTint * (.25 + .4 * n) + vec3(1.4, 1.7, 2.) * z; }
  else if (vLook > 1.5 && vLook < 2.5) { float f = smoothstep(.42, 1.12, n * 1.1 + (1. - y) * .42 + (fine - .5) * .6); col = mix(vec3(.55, .04, .01), mix(vec3(1.35, .3, .02), vec3(1.7, .95, .2), smoothstep(.62, 1., f)), f); foot *= .3; }
  else if (vLook > 6.5 && vLook < 7.5) { vec2 g = vec2(floor(vP.x * 5.), floor(y * 7. + uTime * 7. * (.5 + h1(floor(vP.x * 5.))))); float on = step(.45, h2(g)); col = vTint * (.12 + 1.3 * on); }
  else if (vLook > 4.5 && vLook < 5.5) { float s = abs(fract(vP.x * 1.3 + floor(y * 3.) * .37) - .5) * 2.; col = mix(vTint * .7, vec3(1.3, 1.45, 1.6), smoothstep(.55, .9, s) * .7 + rim * .4) * (lit + .2); }
  else col += vec3(1.) * smoothstep(.62, .75, fine) * .25 * y;
  col = mix(col, vec3(1.7, 1.65, 1.5) * mix(vec3(1.), vTint, .35), crest * .85); col += vTint * foot * .7; float a = smoothstep(1., .92, vLife);
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a);
}`;
