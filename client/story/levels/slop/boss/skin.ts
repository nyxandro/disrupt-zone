/** Кожа Шестипалого: роспись ладони и тыльной стороны — линии судьбы, отпечатки, наколки, — ткань рукава и светящийся лишний палец. */
import * as THREE from 'three';
import { FINGERS } from '../../../../../shared/story/levels/slop/hand';
import { canvasTexture } from '../../../../gfx/kit';
import { HAND as SCRIPT, FAT } from '../../../../world/props/paint';
import { joint, restPose } from './rig';

/** Какой кусок ладони попадает на роспись, м: x, y, ширина, высота. Слева лист ладони, справа — тыльной стороны. */
const BOX = [-3.9, -2.2, 10.4, 13] as const, W = 820, H = 1024, K = H / BOX[3];

/** Роспись умножается на цвет кожи, поэтому бумага белая, а рисуем только тёмным. */
const paint = () => canvasTexture(W * 2, H, (g) => {
  const pose = restPose(), v = new THREE.Vector3(), at = (n: number, j: number, y: number) => { v.set(0, y, 0).applyMatrix4(pose[joint(n, j)]); return [v.x, v.y] as const; };
  g.fillStyle = '#fff'; g.fillRect(0, 0, W * 2, H); g.lineCap = g.lineJoin = 'round';
  const sheet = (back: boolean, draw: () => void) => { g.save(); g.beginPath(); g.rect(back ? W : 0, 0, W, H); g.clip(); g.translate((back ? W : 0) - BOX[0] * K, H + BOX[1] * K); g.scale(K, -K); draw(); g.restore(); };
  const line = (pts: readonly (readonly number[])[], w: number, c: string) => { for (const [k, a] of [[2.6, 0.16], [1.5, 0.3], [0.7, 0.9]]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); g.stroke(); } g.globalAlpha = 1; };
  /** Надпись; на ладонной стороне рисуем зеркально: на неё смотрят спереди. */
  const word = (t: string, x: number, y: number, size: number, a: number, back: boolean, c = '#5a3a9a', font: string = SCRIPT) => { g.save(); g.translate(x, y); g.scale(back ? 0.01 : -0.01, -0.01); g.rotate(a); g.font = `900 ${size * 100}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, 0, 0); g.restore(); };
  const crease = (n: number, j: number, back: boolean) => { const f = FINGERS[n], [x, y] = at(n, j, 0), e = pose[joint(n, j)].elements, ax = e[0], ay = e[1], r = f.r[j] * 0.95; for (const q of back ? [-0.2, -0.05, 0.1, 0.24] : [-0.09, 0.08]) { const ox = x + e[4] * q, oy = y + e[5] * q, b = back ? 0.16 * Math.sign(q || 1) : 0.03; line([[ox - ax * r, oy - ay * r], [ox + e[4] * b, oy + e[5] * b], [ox + ax * r, oy + ay * r]], back ? 0.05 : 0.075, back ? '#e08a70' : '#d0685c'); } };

  sheet(false, () => {
    // Линии судьбы, как в книжке по хиромантии.
    line([[-2.3, 3.9], [-1.4, 4.35], [0.2, 4.25], [1.2, 4.75], [1.7, 4.6]], 0.09, '#cc5a50'); line([[1.95, 3.45], [1.2, 3.75], [-0.9, 2.35], [-2.2, 1.9]], 0.09, '#cc5a50'); line([[1.95, 3.3], [1.05, 2.6], [0.75, 1.0], [1.05, -0.3]], 0.1, '#c85048'); line([[-0.4, 4.0], [-1.25, 2.4], [-0.75, 0.6], [-0.35, -0.2]], 0.06, '#d8746a');
    word('линия лайков', -1.0, 4.62, 0.3, -0.12, false); word('линия дедлайна', 1.72, 0.55, 0.27, -1.35, false); word('линия кредита', -1.72, 1.55, 0.27, 0.35, false); word('ум: не найден', -1.95, 3.15, 0.25, 0.42, false);
    for (let n = 0; n < 5; n++) { for (let j = 0; j < 3; j++) crease(n, j, false); const f = FINGERS[n], [x, y] = at(n, 2, f.len[2] * 0.68), e = pose[joint(n, 2)].elements, a = Math.atan2(-e[4], e[5]); g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = 'rgba(180,50,60,.5)'; g.lineWidth = 0.035; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(0, -i * 0.03, 0.05 + i * 0.066, 0.07 + i * 0.09, 0.12 * i, 0.25 * i, 6.1); g.stroke(); } g.restore(); }
    for (const s of [-1, 1]) { const q = g.createRadialGradient(s * 1.35, 1.5, 0.05, s * 1.35, 1.5, 0.62); q.addColorStop(0, 'rgba(255,90,110,.75)'); q.addColorStop(1, 'rgba(255,90,110,0)'); g.fillStyle = q; g.beginPath(); g.arc(s * 1.35, 1.5, 0.62, 0, 7); g.fill(); }
    // Штамп на пятке ладони.
    g.save(); g.translate(0, -0.1); g.strokeStyle = '#3a5ac8'; g.lineWidth = 0.05; g.beginPath(); g.ellipse(0, 0, 1.0, 0.3, 0, 0, 7); g.stroke(); g.restore(); word('СГЕНЕРИРОВАНО', 0, 0.0, 0.2, 0, false, '#3a5ac8', FAT); word('не проверено', 0, -0.19, 0.17, 0, false, '#3a5ac8', FAT);
  });
  sheet(true, () => {
    // Вены.
    for (const l of [[[-1.6, 0.2], [-1.3, 1.6], [-1.75, 2.8], [-1.15, 4.3]], [[0.2, -0.2], [0.5, 1.0], [-0.1, 2.3], [0.1, 4.6]], [[0.5, 1.0], [1.2, 2.0], [1.05, 3.2], [1.3, 4.5]], [[-0.1, 2.3], [-0.9, 3.1], [-1.15, 4.3]]]) line(l, 0.15, '#8fc0c4');
    for (let n = 0; n < 5; n++) for (let j = 0; j < 3; j++) crease(n, j, true);
    // Наколки: на фалангах «ПЯТЬ!», на тыльной стороне — сердце.
    ['!', 'Ь', 'Т', 'Я', 'П'].forEach((t, n) => { const [x, y] = at(n, 1, FINGERS[n].len[1] * 0.52), e = pose[joint(n, 1)].elements; word(t, x, y, n === 4 ? 0.72 : 0.86, Math.atan2(e[4], e[5]), true, '#23407a', FAT); });
    g.save(); g.translate(0, 2.2); g.beginPath(); g.moveTo(0, -1.05); g.bezierCurveTo(-2.1, 0.4, -1.0, 1.75, 0, 0.75); g.bezierCurveTo(1.0, 1.75, 2.1, 0.4, 0, -1.05); g.fillStyle = 'rgba(224,36,94,.72)'; g.fill(); g.strokeStyle = '#23407a'; g.lineWidth = 0.1; g.stroke(); g.restore();
    g.save(); g.translate(0, 2.35); g.fillStyle = '#ffe9b0'; g.strokeStyle = '#23407a'; g.lineWidth = 0.07; g.beginPath(); g.moveTo(-1.55, -0.34); g.quadraticCurveTo(0, -0.02, 1.55, -0.34); g.lineTo(1.5, 0.3); g.quadraticCurveTo(0, 0.62, -1.5, 0.3); g.closePath(); g.fill(); g.stroke(); g.restore(); word('МАМА, Я ИИ', 0, 2.42, 0.42, 0, true, '#23407a', FAT);
    // Волоски и веснушки.
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 130; i++) { const x = -2 + r() * 4.2, y = -0.4 + r() * 1.9; g.strokeStyle = 'rgba(90,40,30,.75)'; g.lineWidth = 0.022; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 0.06, y + 0.16, x + (r() - 0.3) * 0.3, y + 0.26 + r() * 0.1); g.stroke(); }
    for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(200,90,60,.5)'; g.beginPath(); g.arc(-2.2 + r() * 4.6, 0.2 + r() * 5, 0.02 + r() * 0.04, 0, 7); g.fill(); }
  });
});

const PARS = /* glsl */`
varying vec3 vKind, vRest, vRN; uniform sampler2D uPaint; uniform float uT, uFlash, uGone, uSix, uWet, uPee, uAct;
float hh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float nn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hh(i), hh(i + vec3(1, 0, 0)), f.x), mix(hh(i + vec3(0, 1, 0)), hh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hh(i + vec3(0, 0, 1)), hh(i + vec3(1, 0, 1)), f.x), mix(hh(i + vec3(0, 1, 1)), hh(i + vec3(1)), f.x), f.y), f.z); }
`;
const COLOR = /* glsl */`
diffuseColor.rgb = vColor.rgb; float gone = 0., shine = 0.; vec3 lit = vec3(0.);
if (uGone > 0.) { float k = hh(floor(vRest * 3.2)) * .55 + (vRest.y + 10.) / 21. * .45 - uGone * 1.1 + .05; if (k < 0.) discard; gone = 1. - smoothstep(0., .06, k); }
if (vKind.x < .5) {
  vec3 n = normalize(vRN); vec2 q = (vRest.xy - vec2(${BOX[0].toFixed(2)}, ${BOX[1].toFixed(2)})) / vec2(${(W / K).toFixed(3)}, ${BOX[3].toFixed(2)});
  vec3 a = texture2D(uPaint, vec2(q.x * .5, q.y)).rgb, b = texture2D(uPaint, vec2(.5 + q.x * .5, q.y)).rgb;
  diffuseColor.rgb *= mix(vec3(1.), a, smoothstep(.12, .5, -n.z)) * mix(vec3(1.), b, smoothstep(.12, .5, n.z));
  float m = nn(vRest * 1.7) * .6 + nn(vRest * 6.) * .4; diffuseColor.rgb *= vec3(.90, .84, .86) + vec3(.2, .3, .26) * m; shine = (nn(vRest * 13.) - .5) * .22;
} else if (vKind.x < 1.5) {
  float s = smoothstep(.44, .47, abs(fract(vKind.y * 2.5465) - .5)), w = sin(vKind.y * 130.) * sin(vKind.z * 40.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .16, .62) * (.35 + vColor.b), s * .85) * (1. + w * .06); shine = .3;
} else {
  float s = smoothstep(-.18, .18, sin(atan(vKind.y, vKind.z) * 2. + vRest.y * 5.4 - uT * (1. + uSix * 3.))); diffuseColor.rgb = vColor.rgb * mix(vec3(.55, 1., .06), vec3(.30, .05, .80), s); lit = mix(vec3(.55, 1., .1), vec3(.75, .1, 1.), s) * uSix * (.30 + .24 * sin(uT * 9.));
}
float runs = smoothstep(.45, .7, nn(vec3(vRest.x * 5., vRest.y * 1.1 + uT * .4, vRest.z * 5.))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .72, .02), uPee * (.15 + .65 * runs)); diffuseColor.rgb *= 1. - uWet * (.12 + .15 * runs);
`;
const EMIT = /* glsl */`
float rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.2);
totalEmissiveRadiance += vec3(.05, .62, .66) * rim * .42 + diffuseColor.rgb * uAct * .3 + lit + vec3(uFlash) * .5 + vec3(.4, 1.4, 1.9) * gone;
`;

export interface SkinUniforms { uFlash: { value: number }; /** 0 — цел, 1 — рассыпался, снизу вверх. */ uGone: { value: number }; /** Накал лишнего пальца. */ uSix: { value: number }; uWet: { value: number }; uPee: { value: number }; /** Румянец ярости. */ uAct: { value: number }; uT: { value: number } }
export interface HandSkin extends THREE.MeshStandardMaterial { u: SkinUniforms }
let sheet: THREE.CanvasTexture | null = null;
export function handSkin(): HandSkin {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52 }) as HandSkin; sheet ??= paint();
  m.u = { uFlash: { value: 0 }, uGone: { value: 0 }, uSix: { value: 0 }, uWet: { value: 0 }, uPee: { value: 0 }, uAct: { value: 0 }, uT: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.u, { uPaint: { value: sheet } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aKind; varying vec3 vKind, vRest, vRN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = aKind; vRest = position; vRN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <color_fragment>', COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + shine - uWet * .3, .08, 1.);').replace('#include <emissivemap_fragment>', EMIT);
  };
  m.customProgramCacheKey = () => 'dz-slop-hand';
  return m;
}
