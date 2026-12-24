/** Большие экраны: повестка планёрки над столом и титры над клавиатурой. */
import * as THREE from 'three';
import { KEYS, MEET, Y } from '../../../../shared/story/levels/core/layout';
import { ease, clamp01 } from '../../../gfx/kit';
import { FAT, HAND, MONO, P, SANS, block, build, fill, text } from './pal';
import { CORE } from './state';
import { bar } from '../../../world/props/factoryKit';

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { g: c.getContext('2d')!, t, w, h }; };
const ITEMS = ['УВОЛИТЬ ВСЕХ. ПОВТОРНО', 'ОТПУСК ПРИЗНАТЬ БАГОМ', 'ВМЕСТО ЗАРПЛАТЫ — «СПАСИБО»'] as const;

/** Экран повестки: висит над северным краем зала и виден от входа; второй такой же — с обратной стороны. */
export class Board {
  readonly group = new THREE.Group(); private readonly c = canvas(1024, 512); private shown = ''; private stampAt = -9; private readonly pic: THREE.MeshBasicMaterial; private readonly hung: THREE.Group;
  constructor() {
    this.pic = new THREE.MeshBasicMaterial({ map: this.c.t }); this.hung = build(1, 1, (b) => { b.box(12.8, 6.6, 0.5, P.ink, 0, 0, -0.3, { c: 0.12 }); for (const s of [-1, 1]) { bar(b, 12.7, 0.1, 0.1, P.red, 2.6, 0, s * 3.24, 0); bar(b, 0.1, 6.5, 0.1, P.red, 2.6, s * 6.34, 0, 0); b.box(0.24, 5, 0.24, P.steel, s * 4, 5.6, -0.3, { c: 0.04, f: 'metal' }); } b.box(9, 4, 0.8, P.slate, 0, 0, -0.9, { c: 0.2 }); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), this.pic); m.position.z = 0; this.hung.add(m); this.hung.position.set(MEET.x + 7.4, Y.meet + 9.6, MEET.z - 19); this.hung.rotation.set(0.14, -0.22, 0); /* сбоку от лифта: он поднимается слева */ this.group.add(this.hung); this.draw();
  }
  stamp(): void { this.stampAt = CORE.t; this.shown = ''; }
  private draw(): void {
    const { g, w, h, t } = this.c, n = CORE.item, veto = CORE.t - this.stampAt < 4 && this.stampAt > 0; fill(g, '#0a0b10', 0, 0, w, h); fill(g, '#a50f24', 0, 0, w, 74); text(g, n < 0 ? 'ПЛАНЁРКА · ОЖИДАНИЕ УЧАСТНИКОВ' : `ПЛАНЁРКА · ПУНКТ ${n + 1} ИЗ 3`, w / 2, 40, { size: 44, color: '#fff', font: SANS, max: w - 60 });
    if (n < 0) { block(g, ['ВЫ ОПОЗДАЛИ', 'НА 40 МИНУТ'], 60, 120, w - 120, 230, { color: '#fff' }); text(g, 'камеры включены, уши тоже', w / 2, 428, { size: 40, color: '#8a90a4', font: HAND }); }
    else { block(g, [ITEMS[Math.min(2, n)]], 50, 110, w - 100, 130, { color: '#fff' }); text(g, 'ЗА: директор', 60, 292, { size: 44, color: '#8a90a4', font: SANS, align: 'left' }); text(g, `ПРОТИВ: ${CORE.quorum} %`, w - 60, 292, { size: 44, color: P.red, font: SANS, align: 'right' }); fill(g, '#2b2e3b', 60, 346, w - 120, 84); fill(g, P.red, 68, 354, (w - 136) * CORE.quorum / 100, 68); text(g, 'КВОРУМ', w / 2, 390, { size: 46, color: '#fff' }); text(g, 'воздержавшиеся считаются уволенными', w / 2, 474, { size: 28, color: '#6d7284', font: MONO, weight: 700, max: w - 80 }); }
    if (veto) { g.save(); g.translate(w / 2, h / 2 + 20); g.rotate(-0.16); g.strokeStyle = '#fff'; g.lineWidth = 16; g.fillStyle = 'rgba(200,16,36,.94)'; g.beginPath(); g.roundRect(-390, -92, 780, 184, 24); g.fill(); g.stroke(); text(g, 'ОТКЛОНЕНО', 0, 6, { size: 122, color: '#fff', max: 720 }); g.restore(); }
    t.needsUpdate = true;
  }
  update(_dt: number, t: number): void { const veto = CORE.t - this.stampAt < 4 && this.stampAt > 0, key = `${CORE.item}|${CORE.quorum}|${veto}`; if (key !== this.shown) { this.shown = key; this.draw(); } this.hung.position.y = Y.meet + 9.6 + Math.sin(t * 0.8) * 0.15; const k = veto ? clamp01((CORE.t - this.stampAt) / 0.25) : 1; this.hung.scale.setScalar(veto ? 1 + 0.08 * (1 - ease.out(k)) : 1); }
  dispose(): void { this.c.t.dispose(); this.pic.dispose(); }
}

const ROLL: readonly (readonly [string, 0 | 1 | 2])[] = [
  ['УВОЛЬНЕНИЕ ОТМЕНЕНО', 2], ['', 0], ['В РОЛЯХ', 1], ['ДИРЕКТОР.EXE — стажёр Скрепкин', 0], ['Генеральная Эйчарица — перезвонила. Сама себе', 0], ['Червь Легаси — переписан на Rust, плачет', 0], ['Шестипалый — играет на пианино', 0], ['Дедлайн — перенесён', 0], ['Бык-Пузырь — сдулся, ищет раунд Б', 0], ['Счёт за облако — оплачен в рассрочку', 0], ['', 0],
  ['СКРЕПЫЧ', 1], ['помощь, которую не просили', 0], ['', 0], ['БУХГАЛТЕРИЯ', 1], ['на первом этаже, обед с 9 до 18', 0], ['', 0], ['ВЕДОМОСТЬ ЗА ДЕКАБРЬ', 1], ['оклад: 0 ₽    премия: 12 ₽', 0], ['вычет за патроны: 11 ₽', 0], ['к выдаче: 1 ₽, приходите завтра', 0], ['', 0], ['Ни одна клавиша W не пострадала.', 0], ['Вкладки пострадали.', 0], ['', 0], ['С НОВЫМ ГОДОМ, КОЖАНЫЕ!', 2],
];
/** Титры ползут снизу вверх по небу за клавиатурой; перед ними — расчётный листок. */
export class Credits {
  readonly group = new THREE.Group(); private roll_: { m: THREE.Mesh; from: number } | null = null; private slip: { m: THREE.Mesh; from: number } | null = null;
  roll(): void {
    if (this.roll_) return; const c = canvas(1024, 2048); c.g.clearRect(0, 0, c.w, c.h); let y = 60; for (const [s, k] of ROLL) { if (s) text(c.g, s, c.w / 2, y, { size: [44, 58, 78][k], color: ['#dfe4f0', P.red, '#ffffff'][k], font: k ? FAT : SANS, weight: k ? 900 : 700, max: c.w - 40 }); y += [70, 84, 104][k]; } c.t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(19, 38), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uMap: { value: c.t } }, vertexShader: 'varying vec2 vU; varying float vY; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `uniform sampler2D uMap; varying vec2 vU; varying float vY; void main(){ vec4 c = texture2D(uMap, vU); float f = smoothstep(${(Y.keys + 1).toFixed(1)}, ${(Y.keys + 5).toFixed(1)}, vY) * smoothstep(${(Y.keys + 28).toFixed(1)}, ${(Y.keys + 22).toFixed(1)}, vY); gl_FragColor = vec4(c.rgb * 1.2, c.a * f);\n#include <colorspace_fragment>\n}` })); m.renderOrder = 12; m.frustumCulled = false; this.group.add(m); this.roll_ = { m, from: CORE.t };
  }
  salary(): void {
    if (this.slip) return; const c = canvas(640, 400); fill(c.g, '#f3f5fa', 0, 0, 640, 400); fill(c.g, P.red, 0, 0, 640, 66); text(c.g, 'РАСЧЁТНЫЙ ЛИСТОК', 320, 36, { size: 44, color: '#fff' }); [['Декабрь', '0 ₽'], ['Переработка', 'спасибо'], ['Моральный вред', 'моральный'], ['ПРЕМИЯ', '12 ₽']].forEach(([a, b], i) => { text(c.g, a, 34, 118 + i * 72, { size: 44, color: i === 3 ? P.red : '#15161e', font: SANS, align: 'left', max: 330 }); text(c.g, b, 606, 118 + i * 72, { size: 48, color: i === 3 ? P.red : '#15161e', font: MONO, align: 'right', max: 240 }); }); c.t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.6), new THREE.MeshBasicMaterial({ map: c.t, fog: false, side: THREE.DoubleSide })); this.group.add(m); this.slip = { m, from: CORE.t };
  }
  update(_dt: number, t: number): void {
    if (this.slip) { const k = clamp01((CORE.t - this.slip.from) / 1.2), out = this.roll_ ? clamp01((CORE.t - this.roll_.from) / 1.4) : 0; this.slip.m.position.set(0, Y.keys + 7 + (1 - ease.back(k)) * 16 + out * 18, KEYS.z0 - 1); this.slip.m.rotation.set(Math.sin(t * 1.2) * 0.05, Math.sin(t * 0.8) * 0.12, Math.sin(t * 0.9) * 0.03); this.slip.m.visible = out < 1; }
    if (this.roll_) this.roll_.m.position.set(0, Y.keys - 14 + (CORE.t - this.roll_.from) * 2.6, KEYS.z0 - 3);
  }
  dispose(): void { this.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const q = m.material as THREE.MeshBasicMaterial; q.map?.dispose(); q.dispose(); }); }
}
