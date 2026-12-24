/** Лицо директора: экран во всю голову. Глаза и рот рисует шейдер, служебные картинки — лист из четырёх кадров. */
import * as THREE from 'three';
import { FACE } from '../../../../../shared/story/levels/core/director';
import { canvasTexture } from '../../../../gfx/kit';
import { FAT, HASH, MONO, P, SANS, TIME, block, fill, rr, text } from '../pal';

/** Что на экране вместо лица. */
export const SHOW = { FACE: 0, THINK: 1, CRASH: 2, CAPTCHA: 3, SHUT: 4 } as const;
const sheet = () => canvasTexture(1024, 768, (g) => {
  const w = 512, h = 384, at = (i: number, draw: () => void) => { g.save(); g.translate((i % 2) * w, Math.floor(i / 2) * h); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(); g.restore(); };
  at(0, () => { fill(g, '#0a0b10', 0, 0, w, h); text(g, 'Думаю…', w / 2, 300, { size: 62, color: '#fff', font: SANS }); text(g, 'контекст закончился', w / 2, 352, { size: 28, color: '#8a90a4', font: MONO, weight: 700, max: w - 40 }); });
  at(1, () => { fill(g, '#eef0f6', 0, 0, w, h); text(g, ':(', 40, 74, { size: 110, color: '#15161e', font: SANS, align: 'left' }); block(g, ['У директора возникла', 'проблема, и он перестал', 'быть начальником.'], 40, 134, w - 70, 130, { color: '#15161e', font: SANS, weight: 700, align: 'left' }); text(g, 'код: STOLEN_IDEAS', 40, 304, { size: 28, color: P.red, font: MONO, align: 'left', max: w - 70 }); text(g, 'собрано 0 % совести', 40, 346, { size: 26, color: '#4a4f62', font: MONO, weight: 700, align: 'left', max: w - 70 }); });
  at(2, () => { fill(g, '#f3f5fa', 0, 0, w, h); fill(g, P.red, 20, 16, w - 40, 78); text(g, 'Выберите всех уволенных', w / 2, 56, { size: 34, color: '#fff', font: SANS, max: w - 70 }); for (let i = 0; i < 8; i++) { const x = 26 + (i % 4) * 118, y = 108 + Math.floor(i / 4) * 118; rr(g, x, y, 108, 108, 8, i % 3 ? '#ced2dd' : '#ffc2cc', '#15161e', 4); g.fillStyle = '#15161e'; g.beginPath(); g.arc(x + 54, y + 40, 20, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 54, y + 92, 34, 26, 0, Math.PI, 0); g.fill(); } text(g, 'Я НЕ РОБОТ  ▢', w / 2, 362, { size: 28, color: '#15161e', font: SANS }); });
  at(3, () => { fill(g, '#06060a', 0, 0, w, h); block(g, ['ЗАВЕРШЕНИЕ', 'РАБОТЫ'], 40, 70, w - 80, 170, { color: '#fff', font: FAT }); text(g, 'не выключайте директора', w / 2, 290, { size: 30, color: P.red, font: MONO, max: w - 60 }); });
});

export interface FaceState { look: THREE.Vector2; eye: number; anger: number; mouth: number; smile: number; show: number; mix: number; flash: number; glitch: number; on: number; hot: number }
export class Face {
  readonly mesh: THREE.Mesh;
  readonly s: FaceState = { look: new THREE.Vector2(), eye: 1, anger: 0.6, mouth: 0, smile: 0.5, show: 0, mix: 0, flash: 0, glitch: 0, on: 1, hot: 0 };
  private readonly u = { uT: TIME, uTex: { value: sheet() as THREE.Texture }, uLook: { value: this.s.look }, uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector4() } };
  constructor() {
    // Экран чуть вогнут к зрителю: на нём живёт блик.
    const g = new THREE.PlaneGeometry(FACE.w * 2, FACE.h * 2, 16, 10), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, 0.34 - 0.34 * ((p.getX(i) / FACE.w) ** 2 * 0.6 + (p.getY(i) / FACE.h) ** 2 * 0.4)); g.rotateY(Math.PI);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, fog: false, vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vP = mv.xyz; gl_Position = projectionMatrix * mv; }', fragmentShader: /* glsl */`
      uniform float uT; uniform sampler2D uTex; uniform vec2 uLook; uniform vec4 uA, uB, uC; varying vec2 vU; varying vec3 vP; ${HASH}
      float bx(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
      float on(float d){ return smoothstep(.018, -.018, d); }
      vec3 face(vec2 p){
        float eye = uA.x, ang = uA.y, mouth = uA.z, smile = uA.w, hot = uC.x;
        vec2 r = rain(vec2(p.x * 13. + 40., -p.y * 13.), uT, 1.4); vec3 c = mix(vec3(.018, .020, .030), vec3(.10, .008, .016), hot) + mix(vec3(.10, .11, .15), vec3(.42, .03, .06), hot) * r.x * .5; c += vec3(.03, .034, .05) * smoothstep(1.5, .2, length(p));
        vec3 ink = mix(vec3(.93, .96, 1.), vec3(1., .20, .22), hot * .55);
        for (int i = 0; i < 2; i++) { float s = i == 0 ? -1. : 1.; vec2 e = p - vec2(s * .60, .24); float inn = -s * e.x, lid = .36 - ang * (.20 + inn * .62), d = max(bx(e, vec2(.43, .30 * eye + .012), .12), e.y - lid * eye - .01); float m = on(d); c = mix(c, ink, m); vec2 q = e - uLook * vec2(.21, .13) - vec2(0., -.05); float pu = length(q); c = mix(c, vec3(.95, .03, .08), m * on(pu - .165)); c = mix(c, vec3(.02), m * on(pu - .075)); c = mix(c, vec3(1.), m * on(length(q - vec2(.05, .06)) - .028)); c += vec3(.9, .1, .14) * smoothstep(.16, .0, d) * (1. - m) * (.10 + .3 * hot); }
        // Рот: клавиши вместо зубов, в разинутом — красная бездна.
        vec2 m2 = p - vec2(0., -.56); m2.y -= smile * (m2.x * m2.x * .34 - .12); float half1 = .085 + .24 * mouth, d = bx(m2, vec2(.80, half1), .075), t = on(d); c = mix(c, vec3(.03, .0, .006) + vec3(.75, .02, .06) * mouth * smoothstep(half1, 0., abs(m2.y)), t);
        float col = floor(m2.x * 6.5 + .5), g = abs(fract(m2.x * 6.5 + .5) - .5), edge = half1 - abs(m2.y), tooth = step(.09, .5 - g) * smoothstep(.0, .012, edge) * step(edge, .10 + .05 * mouth + .02 * h11(col + 5.)); c = mix(c, ink, t * tooth); c += ink * smoothstep(.09, .0, abs(d)) * .05;
        return c;
      }
      vec3 pic(vec2 u, float n){ vec2 o = vec2(mod(n, 2.), floor(n / 2.)); vec2 q = vec2((o.x + u.x) / 2., 1. - (o.y + 1. - u.y) / 2.); return pow(texture2D(uTex, q).rgb, vec3(1.)); }
      void main(){
        vec2 u = vU; float gl = uB.w, row = floor(u.y * 26.), k = step(1. - gl * .55, h21(vec2(row, floor(uT * 17.)))); u.x += k * (h21(vec2(row, floor(uT * 23.))) - .5) * .5 * gl; u.y = fract(u.y + step(.93, gl) * uT * .7);
        vec2 p = (u - .5) * vec2(2.72, 2.); vec3 c = face(p);
        if (uB.y > .001) { float n = uB.x - 1.; vec3 t = pic(clamp(u, .002, .998), n);
          if (n < .5) { vec2 q = p - vec2(0., .24); float a = atan(q.x, q.y) / 6.28318 + .5, dots = floor(a * 12.), ring = length(q - .36 * vec2(sin((dots + .5) / 12. * 6.28318 - 3.14159), cos((dots + .5) / 12. * 6.28318 - 3.14159))); float lit = fract(dots / 12. - floor(uT * 12.) / 12.); t += mix(vec3(1.), vec3(1., .1, .16), step(.66, lit)) * smoothstep(.075, .055, ring) * (.15 + lit); }
          c = mix(c, t, uB.y); }
        // Развёртка, красно-голубая кромка, мерцание.
        c *= .86 + .14 * sin(vU.y * 420.); c += vec3(.20, .0, .0) * k * gl; c *= 1. + .05 * sin(uT * 60. + vU.y * 9.); vec2 v = vU - .5; c *= 1. - dot(v, v) * .7;
        // Выключение кинескопа: картинка схлопывается в полоску.
        float o = uB.z; if (o < .999) { float hy = max(.006, smoothstep(.25, 1., o)), hx = smoothstep(0., .3, o); c = abs(v.y) < hy * .5 && abs(v.x) < hx * .5 ? c + vec3(1.) * (1. - o) * 1.3 : vec3(.008, .008, .012); }
        c += vec3(1.) * uC.y; float gls = pow(1. - abs(normalize(vP).z), 3.); c += vec3(.12, .13, .18) * gls + vec3(.05) * smoothstep(.02, .0, abs(vU.x + vU.y * .35 - .92) - .05);
        gl_FragColor = vec4(c * 1.12, 1.);
        #include <colorspace_fragment>
      }` }));
  }
  /** Переложить состояние в шейдер; зовётся раз в кадр. */
  push(): void { const { s, u } = this; u.uA.value.set(s.eye, s.anger, s.mouth, s.smile); u.uB.value.set(s.show, s.mix, s.on, s.glitch); u.uC.value.set(s.hot, s.flash, 0, 0); }
  dispose(): void { this.u.uTex.value.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
