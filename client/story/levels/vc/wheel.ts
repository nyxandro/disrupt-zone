/** Колесо рулетки в натуральную величину зала: диск, который крутит сервер, и сполохи на секторах, куда сейчас ударит. */
import * as THREE from 'three';
import { SPIN, WHEEL } from '../../../../shared/story/levels/vc/layout';
import { canvasTexture } from '../../../gfx/kit';
import { blotches, grain } from '../../../world/skins/paint';
import { FAT } from '../../../world/props/paint';
import { star, veins } from './ink';
import type { VcState } from './state';

const { r: R, sectors: N } = WHEEL, HOLE = 4.2, TAU = Math.PI * 2;
/** Числа вразнобой, как на настоящем колесе, плюс пара честных. */
const NUM = ['32', '15', '19', '4', '21', '2', '25', '17', '34', '6', '27', '13', '36', '11', '30', '8', '23', '10', '5', '24', '16', '33', '1', '20', '14', '31', '9', '22', '18', '29', '7', '28', '12', '35', '3', '26'];
/** Рисунок: сектора клиньями, кольцо карманов, золотые спицы, у ступицы — звезда. Угол a: вправо sin a, вниз cos a. */
const face = () => canvasTexture(2048, 2048, (g, w) => {
  const c = w / 2, s = c / R, slice = TAU / N, wedge = (r0: number, r1: number, a0: number, a1: number) => { g.beginPath(); g.arc(c, c, r1 * s, Math.PI / 2 - a0, Math.PI / 2 - a1, true); g.arc(c, c, r0 * s, Math.PI / 2 - a1, Math.PI / 2 - a0, false); g.closePath(); };
  g.fillStyle = '#5a2c1a'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
  for (let i = 0; i < N; i++) { const a = i * slice, red = i % 2 === 0; wedge(HOLE, 12.4, a, a + slice); const q = g.createRadialGradient(c, c, HOLE * s, c, c, 12.4 * s); q.addColorStop(0, red ? '#8a1830' : '#2a2030'); q.addColorStop(1, red ? '#c22c46' : '#43344a'); g.fillStyle = q; g.fill(); g.save(); g.clip(); g.translate(c, c); g.rotate(-a - slice / 2); g.strokeStyle = red ? 'rgba(255,190,150,.30)' : 'rgba(200,180,255,.20)'; g.lineWidth = 6; for (const k of [6.4, 8.2, 10, 11.8]) { const x = Math.sin(slice / 2) * k * s; g.beginPath(); g.moveTo(-x, (k - 0.7) * s); g.lineTo(0, k * s); g.lineTo(x, (k - 0.7) * s); g.stroke(); } g.restore(); }
  g.save(); g.beginPath(); g.arc(c, c, 12.4 * s, 0, 7); g.clip(); veins(g, w, w, 30, ['#ffcf8a', '#5a1020', '#c9a0ff'], 41, 4); g.restore();
  // Карманы: 36 чисел, по три на сектор.
  for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU, m = a + TAU / 72, red = Math.floor(i / 3) % 2 === 0; wedge(12.9, 16.2, a + 0.006, a + TAU / 36 - 0.006); g.fillStyle = i % 2 ? (red ? '#a81f38' : '#33283a') : red ? '#d8405a' : '#54445e'; g.fill(); g.save(); g.translate(c + Math.sin(m) * 14.7 * s, c + Math.cos(m) * 14.7 * s); g.rotate(-m); g.font = `900 ${1.25 * s}px ${FAT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff3d6'; g.fillText(NUM[i]!, 0, 0); g.restore(); }
  for (const [r, lw, col] of [[12.65, 0.42, '#e0a83e'], [12.65, 0.12, '#fff0b8'], [16.4, 0.36, '#e0a83e'], [16.4, 0.1, '#fff0b8'], [17.86, 0.26, '#e0a83e'], [HOLE + 0.5, 0.5, '#e0a83e'], [HOLE + 0.5, 0.14, '#fff0b8']] as const) { g.strokeStyle = col; g.lineWidth = lw * s; g.beginPath(); g.arc(c, c, r * s, 0, 7); g.stroke(); }
  for (let i = 0; i < N; i++) { const a = i * slice; for (const [lw, col] of [[0.26, '#c98a2a'], [0.09, '#fff0b8']] as const) { g.strokeStyle = col; g.lineWidth = lw * s; g.beginPath(); g.moveTo(c + Math.sin(a) * HOLE * s, c + Math.cos(a) * HOLE * s); g.lineTo(c + Math.sin(a) * 16.4 * s, c + Math.cos(a) * 16.4 * s); g.stroke(); } star(g, c + Math.sin(a) * 17.1 * s, c + Math.cos(a) * 17.1 * s, 0.5 * s, 4, '#ffe9a8', '#c98a2a'); }
  star(g, c, c, HOLE * s * 1.6, 16, '#f3cf78', '#a8702a'); blotches(g, w, w, 14, ['rgba(255,240,210,.07)', 'rgba(20,0,10,.12)'], 160, 420, 6); grain(g, w, w, 5);
});

export class Wheel {
  readonly group = new THREE.Group(); private readonly disc: THREE.Mesh; private readonly glow: THREE.Mesh; private readonly u = { uT: { value: 0 }, uBet: { value: -1 }, uK: { value: 0 }, uZero: { value: 0 } };
  private angle = 0; private speed = SPIN; private seen = NaN;
  constructor() {
    const map = face(); map.anisotropy = 12; const g = new THREE.RingGeometry(HOLE, R, 120, 1).rotateX(-Math.PI / 2);
    // Развёртка: вправо +X, вниз +Z — так, как нарисовано.
    const p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * R), 0.5 - p.getZ(i) / (2 * R));
    this.disc = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, color: '#a08c90', roughness: 0.34, metalness: 0.08 })); this.disc.receiveShadow = true;
    this.glow = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 vP; uniform float uT, uBet, uK, uZero; void main(){ float a = atan(vP.x, vP.z) / 6.28318; a = fract(a) * ${N.toFixed(1)}; float red = step(mod(floor(a), 2.), .5), on = uBet > .5 ? red : uBet > -.5 ? 1. - red : 0., r = length(vP.xz), e = min(fract(a), 1. - fract(a)); float edge = smoothstep(.0, .05, e) * (1. - smoothstep(.05, .13, e)); float wave = .5 + .5 * sin(r * 2.2 - uT * 15.); vec3 c = mix(vec3(.10, .22, .95), vec3(.95, .06, .08), red); float z = uZero * (.35 + .35 * sin(r * 1.4 - uT * 5.)); gl_FragColor = vec4(c * on * uK * (.22 + .42 * wave + edge * .8) + vec3(.12, .62, .32) * z, 1.); }` }));
    this.glow.position.y = 0.012; this.glow.renderOrder = 2; this.group.add(this.disc, this.glow); this.group.position.set(WHEEL.x, WHEEL.y + 0.02, WHEEL.z); this.group.name = 'vc-wheel';
  }
  update(dt: number, t: number, st: VcState): void {
    this.speed += ((SPIN * st.layers) / 3 - this.speed) * Math.min(1, dt * 14); this.angle += this.speed * dt;
    // Пришла весточка с сервера — подтягиваемся к ней; ставку показываем ровно там, где ударит.
    if (st.angle !== this.seen) { this.seen = st.angle; const off = st.angle - this.angle; this.angle += Math.abs(off) > 0.5 || st.layers === 0 ? off : off * 0.35; }
    this.group.rotation.y = this.angle; this.u.uT.value = t; this.u.uBet.value = st.bet >= 0 ? st.bet : this.u.uBet.value; this.u.uK.value += ((st.bet >= 0 ? 1 : 0) - this.u.uK.value) * Math.min(1, dt * 7); this.u.uZero.value += ((st.zero ? 1 : 0) - this.u.uZero.value) * Math.min(1, dt * 1.5);
  }
  dispose(): void { this.group.removeFromParent(); this.disc.geometry.dispose(); const m = this.disc.material as THREE.MeshStandardMaterial; m.map?.dispose(); m.dispose(); (this.glow.material as THREE.Material).dispose(); }
}
