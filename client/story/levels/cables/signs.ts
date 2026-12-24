/** Неоновые вывески шахты: один лист картинок, одна сетка. Мигают в шейдере, каждая по-своему. */
import * as THREE from 'three';
import { canvasTexture } from '../../../gfx/kit';
import { FAT, block, bug, cat, dot, finger, icon, line, rr, skull, text, type G } from '../../../world/props/paint';
import { shaftClock } from './shaft';

const CY = '#22e2f5', PK = '#ff3fa0', LM = '#8dff4a', AM = '#ffb04a', WH = '#f3f7ff', RD = '#ff3a48';
interface Art { w: number; h: number; draw(g: G, w: number, h: number): void }
/** Неоновая трубка: ореол и светлая сердцевина. */
const neon = (g: G, s: string, x: number, y: number, size: number, c: string, max: number) => {
  // Белая подпись мелкая: с ореолом она расплывается в пятно, поэтому просто чёткая.
  if (c === WH) { text(g, s, x, y, { size: size * 0.92, color: c, max }); return; }
  g.save(); g.shadowColor = c; g.shadowBlur = size * 0.42; text(g, s, x, y, { size, color: c, max }); g.shadowBlur = size * 0.12; text(g, s, x, y, { size, color: c, max });
  // Светлая сердцевина — тонкая: иначе буквы слипаются в пятно.
  g.shadowBlur = 0; g.globalAlpha = 0.5; text(g, s, x, y, { size, color: '#ffffff', max, weight: 800 }); g.restore();
};
const frame = (g: G, w: number, h: number, c: string, r = 26) => { g.save(); g.shadowColor = c; g.shadowBlur = 22; rr(g, 16, 16, w - 32, h - 32, r, undefined, c, 9); rr(g, 16, 16, w - 32, h - 32, r, undefined, '#ffffff', 2.5); g.restore(); };
const plate = (w: number, h: number, lines: readonly (readonly [string, string])[], edge = CY): Art => ({ w, h, draw(g) { rr(g, 8, 8, w - 16, h - 16, 30, 'rgba(8,10,34,.9)'); frame(g, w, h, edge); const step = (h - 60) / lines.length; lines.forEach(([s, c], i) => neon(g, s, w / 2, 30 + step * (i + 0.5), step * 0.78, c, w - 80)); } });
const warn = (w: number, h: number, head: string, sub: string, pic: (g: G) => void, c = AM): Art => ({ w, h, draw(g) { rr(g, 8, 8, w - 16, h - 16, 24, c); rr(g, 20, 20, w - 40, h - 40, 16, undefined, '#12143a', 8); icon(g, h * 0.5, h * 0.5, h * 0.3, pic); block(g, [head], h * 0.95, h * 0.14, w - h * 0.95 - 34, h * 0.42, { color: '#12143a', font: FAT }); block(g, [sub], h * 0.95, h * 0.56, w - h * 0.95 - 34, h * 0.28, { color: '#12143a', font: FAT }); } });
const jump = (g: G) => { dot(g, 10, -78, 20, '#12143a'); line(g, [[4, -52], [-14, 0], [22, 34], [4, 78]], '#12143a', 20); line(g, [[-14, 0], [-46, 32], [-78, 20]], '#12143a', 20); line(g, [[0, -40], [48, -62]], '#12143a', 16); line(g, [[-2, -36], [-46, -58]], '#12143a', 16); };
const duck = (g: G) => { line(g, [[-90, -84], [90, -84]], '#12143a', 18); dot(g, 46, -30, 20, '#12143a'); line(g, [[28, -16], [-26, 0], [10, 34], [-30, 74]], '#12143a', 20); line(g, [[-26, 0], [-58, 34], [-80, 74]], '#12143a', 20); };

const ART = {
  title: { w: 1700, h: 420, draw(g, w) { neon(g, 'КАБЕЛЬ-', w * 0.36, 120, 190, CY, w * 0.66); neon(g, 'МЕНЕДЖМЕНТ', w * 0.52, 300, 190, PK, w * 0.9); g.save(); g.lineCap = 'round'; g.shadowBlur = 26; for (const [c, o] of [[LM, 0], [AM, 26]] as const) { g.strokeStyle = g.shadowColor = c; g.lineWidth = 12; g.beginPath(); g.moveTo(w * 0.7, 96 + o); g.bezierCurveTo(w * 0.8, -40 + o, w * 0.82, 260 + o, w * 0.9, 110 + o); g.bezierCurveTo(w * 0.94, 30 + o, w * 0.98, 160 + o, w * 0.985, 90 + o); g.stroke(); } g.restore(); } } as Art,
  account: plate(820, 230, [['БУХГАЛТЕРИЯ', AM], ['↓ ещё 404 этажа', WH]], AM),
  red: plate(760, 210, [['КРАСНЫЙ НЕ РЕЗАТЬ', RD], ['синий тоже', CY]], RD),
  jump: warn(560, 220, 'ПРЫГАЙ', 'тут искрит', jump), duck: warn(560, 220, 'ПРИГНИСЬ', 'голова одна', duck, PK), swap: warn(620, 220, 'УЙДИ ВБОК', 'прыжок + влево/вправо', (g) => { for (const s of [-1, 1]) line(g, [[s * 20, -50], [s * 84, 0], [s * 20, 50]], '#12143a', 22); dot(g, 0, 0, 14, '#12143a'); }, LM),
  gap: warn(620, 220, 'ОБРЫВ', 'чинят с 2017-го', skull, RD),
  support: plate(1100, 270, [['ТЕХПОДДЕРЖКА', CY], ['ваш номер в очереди: 9 999', LM]], CY),
  fans: plate(900, 230, [['ВЕНТИЛЯТОРНАЯ', LM], ['держите парик', WH]], LM),
  phase1: plate(560, 340, [['ФАЗА 1', CY], ['↑ сюда', WH]], CY), phase2: plate(560, 340, [['ФАЗА 2', PK], ['прыг-скок', WH]], PK), phase3: plate(560, 340, [['ФАЗА 3', LM], ['на кабеле', WH]], LM),
  cold: { w: 1300, h: 300, draw(g, w, h) { rr(g, 8, 8, w - 16, h - 16, 40, 'rgba(8,22,60,.92)'); frame(g, w, h, '#bff2ff', 34); neon(g, 'ХОЛОДНЫЙ ЗАЛ', w / 2, 118, 150, '#bff2ff', w - 120); neon(g, 'лизать железо запрещено (Виталий!)', w / 2, 226, 62, CY, w - 160); } } as Art,
  prod: { w: 640, h: 640, draw(g, w, h) { rr(g, 8, 8, w - 16, h - 16, 40, 'rgba(38,10,16,.9)'); frame(g, w, h, RD, 34); neon(g, 'ПРОД', w / 2, 180, 230, RD, w - 80); neon(g, 'не будить', w / 2, 330, 96, AM, w - 90); neon(g, 'UPTIME', w / 2, 450, 74, WH, w - 200); neon(g, '13 870 ДНЕЙ', w / 2, 544, 92, LM, w - 80); } } as Art,
  dontoff: { w: 640, h: 330, draw(g, w, h) { rr(g, 8, 8, w - 16, h - 16, 20, '#f1e3b8', '#6b2f1c', 10); block(g, ['НЕ ВЫКЛЮЧАТЬ!', 'НА НЁМ ЗАРПЛАТА'], 34, 26, w - 68, 150, { color: '#c3202e', font: FAT }); block(g, ['и ещё что-то,', 'но Вася уволился'], 34, 184, w - 68, 116, { color: '#3a1c10', font: FAT }); } } as Art,
  // На полу: стрелки, очередь, край и герб корпорации.
  arrow: { w: 300, h: 300, draw(g) { g.lineCap = g.lineJoin = 'round'; g.shadowBlur = 18; for (let i = 0; i < 3; i++) { g.strokeStyle = g.shadowColor = ['#d8ff9a', LM, '#3f9a1c'][i]!; g.lineWidth = 26; g.beginPath(); g.moveTo(60, 130 + i * 62); g.lineTo(150, 54 + i * 62); g.lineTo(240, 130 + i * 62); g.stroke(); } } } as Art,
  line: { w: 300, h: 640, draw(g, w) { text(g, 'ОЧЕРЕДЬ', w / 2, 40, { size: 64, color: AM, max: w - 20 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { g.save(); g.translate(w / 2 + s * 44, 128 + i * 86 + (s > 0 ? 30 : 0)); g.rotate(s * 0.12); g.fillStyle = i % 2 ? CY : AM; g.beginPath(); g.ellipse(0, -14, 19, 30, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 30, 15, 16, 0, 0, 7); g.fill(); g.restore(); } } } as Art,
  edge: { w: 900, h: 150, draw(g, w, h) { rr(g, 6, 6, w - 12, h - 12, 14, 'rgba(8,10,34,.72)', AM, 6); icon(g, 74, h / 2, 48, skull); text(g, 'ДАЛЬШЕ ПОЛА НЕТ', w * 0.55, h / 2 + 4, { size: 84, color: AM, max: w - 190 }); } } as Art,
  crest: { w: 620, h: 620, draw(g, w) { const c = w / 2; g.strokeStyle = PK; g.lineWidth = 12; for (const r of [292, 212]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); } g.fillStyle = CY; for (let i = 0; i < 24; i++) { g.save(); g.translate(c, c); g.rotate(i * 0.2618); g.fillRect(-10, -276, 20, 42); g.restore(); } text(g, 'ГЧ', c, c + 4, { size: 230, color: '#ffffff', max: 330 }); text(g, 'мы всё видим', c, c + 128, { size: 40, color: CY, max: 300 }); } } as Art,
  days: plate(700, 260, [['ДНЕЙ БЕЗ АВАРИЙ', WH], ['0', RD]], AM),
  admin: { w: 620, h: 420, draw(g, w, h) { rr(g, 8, 8, w - 16, h - 16, 20, '#f3f7ff'); icon(g, w / 2, 120, 84, cat('#8d9bd6')); block(g, ['ПРОПАЛ АДМИН'], 30, 214, w - 60, 74, { color: RD, font: FAT }); block(g, ['ушёл за патч-кордом в 2014,', 'отзывается на «sudo»'], 30, 290, w - 60, 96, { color: '#12143a', font: FAT }); } } as Art,
  sorry: { w: 560, h: 300, draw(g, w, h) { rr(g, 8, 8, w - 16, h - 16, 20, '#ffe45c'); block(g, ['ЗДЕСЬ БЫЛИ', 'ПОДПИСАНЫ', 'ВСЕ ПРОВОДА', '(шутка)'], 30, 22, w - 60, h - 44, { color: '#12143a', font: FAT }); } } as Art,
  bugs: { w: 420, h: 420, draw(g, w, h) { rr(g, 8, 8, w - 16, h - 16, 24, 'rgba(8,10,34,.9)'); frame(g, w, h, LM); icon(g, w / 2, 160, 96, bug); neon(g, 'ТУТ ВОДЯТСЯ', w / 2, 340, 58, LM, w - 70); } } as Art,
  thisway: { w: 520, h: 260, draw(g, w, h) { rr(g, 8, 8, w - 16, h - 16, 24, 'rgba(8,10,34,.9)'); frame(g, w, h, PK); icon(g, 110, h / 2, 84, finger('#f0c8a4', PK), Math.PI / 2); neon(g, 'ТУДА', w * 0.64, 92, 100, PK, 260); neon(g, 'обратно нельзя', w * 0.64, 184, 54, WH, 270); } } as Art,
} satisfies Record<string, Art>;
export type SignName = keyof typeof ART;
/** Центр, ширина в метрах, поворот (0 — лицом в +Z) и нрав: 0 горит ровно, 1 барахлит. */
export interface Sign { name: SignName; x: number; y: number; z: number; w: number; yaw: number; bad?: number; tilt?: number; /** Нарисовано на полу: yaw — куда смотрит верх картинки, 0 — на север. */ flat?: boolean }

const SIZE = 2048;
export function signs(list: readonly Sign[]): THREE.Mesh {
  const spot = new Map<string, { x: number; y: number; k: number }>();
  let x = 0, y = 0, row = 0;
  // Уменьшаем всё в одинаковое число раз, чтобы лист точно вместил картинки.
  const K = 0.74, order = (Object.entries(ART) as [SignName, Art][]).sort((a, b) => b[1].h - a[1].h);
  for (const [name, a] of order) { const w = Math.ceil(a.w * K), h = Math.ceil(a.h * K); if (x + w > SIZE) { x = 0; y += row + 6; row = 0; } if (y + h > SIZE) throw new Error(`CABLES_SIGNS_FULL: вывеска ${name} не влезает в лист`); spot.set(name, { x, y, k: K }); x += w + 6; row = Math.max(row, h); }
  const map = canvasTexture(SIZE, SIZE, (g) => { for (const [name, a] of order) { const s = spot.get(name)!; g.save(); g.translate(s.x, s.y); g.scale(K, K); g.beginPath(); g.rect(0, 0, a.w, a.h); g.clip(); a.draw(g, a.w, a.h); g.restore(); } });
  // Ореолы неона полупрозрачны: без домножения на альфу шейдер делил бы их цвет почти на ноль и заливал полэкрана белым.
  map.anisotropy = 8; map.premultiplyAlpha = true;
  const pos: number[] = [], uv: number[] = [], par: number[] = [], idx: number[] = [], e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3();
  list.forEach((s, n) => {
    const a = ART[s.name], at = spot.get(s.name)!, h = (s.w * a.h) / a.w, o = pos.length / 3; q.setFromEuler(e.set(s.flat ? -Math.PI / 2 : 0, s.yaw, s.tilt ?? 0, 'YXZ'));
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set((i * s.w) / 2, (j * h) / 2, 0).applyQuaternion(q); pos.push(s.x + v.x, s.y + v.y, s.z + v.z); uv.push((at.x + (i > 0 ? a.w * K : 0)) / SIZE, 1 - (at.y + (j > 0 ? 0 : a.h * K)) / SIZE); par.push(n * 0.37, s.bad ?? 0); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aPar', new THREE.Float32BufferAttribute(par, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uT: shaftClock }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute vec2 aPar; varying vec2 vU, vP; void main() { vU = uv; vP = aPar; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform float uT; varying vec2 vU, vP;
      float h(float p) { return fract(sin(p * 127.1) * 43758.5); }
      void main() { vec4 c = texture2D(map, vU); if (c.a < .02) discard; vec3 l = pow(min(c.rgb / max(c.a, .02), vec3(1.)), vec3(1.5)); float s = floor(uT * 13.) + vP.x * 90., k = 1. + .06 * sin(uT * 3. + vP.x * 30.);
        k *= mix(1., step(.24, h(s)) * .8 + .2, vP.y * step(.62, h(floor(uT * .7) + vP.x * 9.)));
        gl_FragColor = vec4(l * k * (gl_FrontFacing ? 1.35 : .3), c.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  m.name = 'cables-signs'; m.matrixAutoUpdate = false; m.renderOrder = 3;
  (m.material as THREE.ShaderMaterial & { map?: THREE.Texture }).map = map;
  return m;
}
