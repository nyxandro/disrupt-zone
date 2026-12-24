/** Экраны, которые ведёт сценарий: слайды питча с быком-судьёй, доска с кодом сейфа, табло фейсконтроля. */
import * as THREE from 'three';
import { BOARD, CODE, PITCH, SAFE, SCREEN } from '../../../../shared/story/levels/vc/layout';
import { FAT, HAND, block, dot, fill, icon, line, rays, rr, skull, text, type G } from '../../../world/props/paint';
import { GLYPHS, bullFace, rocket, unicorn } from './art';
import type { VcState } from './state';

const PALE = '#ffe9b0';
class Panel {
  readonly mesh: THREE.Mesh; private readonly g: G; private readonly tex: THREE.CanvasTexture; private key = '';
  constructor(readonly w: number, readonly h: number, W: number, H: number, private readonly draw: (g: G, w: number, h: number) => void) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для экрана'); this.g = g; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false, fog: false })); this.mesh.matrixAutoUpdate = true;
  }
  /** Копия экрана в другом месте. */
  twin(W: number, H: number): THREE.Mesh { return new THREE.Mesh(new THREE.PlaneGeometry(W, H), this.mesh.material); }
  show(key: string): void { if (key === this.key) return; this.key = key; this.g.save(); this.draw(this.g, this.w, this.h); this.g.restore(); this.tex.needsUpdate = true; }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.tex.dispose(); }
}

const bulbIcon = (g: G) => { dot(g, 0, -24, 62, '#3a3a4a', '#8a8aa0', 8); line(g, [[-22, -10], [0, -40], [22, -10]], '#ff5a5a', 8); rr(g, -26, 36, 52, 44, 8, '#8a8aa0'); };
/** Слайды по порядку: титул, проблема, рынок, пивот, конкуренты, вопросы, сделка. */
const SLIDES: ((g: G, w: number, h: number) => void)[] = [
  (g, w, h) => { rays(g, w / 2, h * 0.55, 18, '#3a1020', '#4c1830', w, h); block(g, ['ПИТЧ-СЕССИЯ'], 40, 40, w - 80, 120, { color: '#ffcf5a' }); icon(g, w / 2, 255, 84, unicorn); text(g, 'пять слайдов до денег', w / 2, 372, { size: 36, font: HAND, color: PALE }); },
  (g, w, h) => { fill(g, '#0c0a14', 0, 0, w, h); block(g, ['ПРОБЛЕМА:'], 30, 24, w - 60, 86, { color: '#ff5a5a' }); icon(g, 120, 260, 96, bulbIcon); block(g, ['темно', 'и нет денег'], 240, 150, w - 270, 180, { color: '#fff' }); text(g, 'решение: дайте денег', w / 2, 372, { size: 32, font: HAND, color: PALE }); },
  (g, w, h) => { fill(g, '#103a2c', 0, 0, w, h); block(g, ['РЫНОК'], 30, 18, w - 60, 70, { color: '#38f0a0' }); for (const [r, c, s] of [[128, '#1f7a5a', 'ВСЕ'], [88, '#2fae7a', 'ВСЕ'], [48, '#ffcf5a', 'МЫ']] as const) { dot(g, 170, 240, r, c); text(g, s, 170, 240 - r + 24, { size: 24, color: r < 60 ? '#2a1018' : '#fff' }); } block(g, ['$1 000 000 000 000', '(мы так чувствуем)'], 320, 140, w - 350, 160, { color: PALE }); text(g, 'источник: салфетка', 170, 390, { size: 22, font: HAND }); },
  (g, w, h) => { fill(g, '#3a2a0a', 0, 0, w, h); block(g, ['ПИВОТ'], 30, 18, w - 60, 90, { color: '#ffcf5a' }); for (const s of [-1, 1]) { const x = w / 2 + s * 170; line(g, [[x - s * 90, 230], [x + s * 90, 230]], s > 0 ? '#38f0a0' : '#ff5a5a', 34); line(g, [[x + s * 40, 170], [x + s * 100, 230], [x + s * 40, 290]], s > 0 ? '#38f0a0' : '#ff5a5a', 34); } block(g, ['теперь мы — доставка воздуха'], 40, 318, w - 80, 70, { color: PALE, font: HAND }); },
  (g, w, h) => { fill(g, '#0e2a44', 0, 0, w, h); block(g, ['КОНКУРЕНТОВ НЕТ*'], 30, 20, w - 60, 90, { color: '#fff' }); for (let i = 0; i < 4; i++) { const x = 90 + i * 150, y = 260 + (i % 2) * 22; line(g, [[x - 46, y + 40], [x - 6, y - 64], [x + 44, y + 40]], '#0a1a2c', 6, true, '#6f8fb0'); } for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo((i / 40) * w, 306 + k * 22 + Math.sin(i * 0.9 + k) * 7); g.strokeStyle = '#4fd8ff'; g.lineWidth = 6; g.stroke(); } text(g, '* см. под ногами', w / 2, 388, { size: 28, font: HAND, color: PALE }); },
  (g, w, h) => { rays(g, w / 2, h / 2, 20, '#4a1030', '#5c1a3c', w, h); block(g, ['ВОПРОСЫ?'], 40, 60, w - 80, 170, { color: '#ffcf5a' }); block(g, ['просим 1 трлн', 'отдаём 0,1 % и кота'], 60, 250, w - 120, 130, { color: '#fff' }); },
  (g, w, h) => { rays(g, w / 2, h / 2, 24, '#0f5a3c', '#13704a', w, h); icon(g, 120, 210, 92, rocket); g.save(); g.translate(w / 2 + 70, 210); g.rotate(-0.12); rr(g, -230, -80, 460, 160, 22, undefined, '#ffcf5a', 14); block(g, ['ИНВЕСТИРОВАНО'], -205, -56, 410, 112, { color: '#ffcf5a' }); g.restore(); text(g, 'возврат не предусмотрен', w / 2, 380, { size: 28, font: HAND, color: PALE }); },
];
const SAYS = ['жду', 'темнота — мой любимый цвет', 'ТРИЛЛИОН? МАЛО', 'бегите, бегите', 'ням-ням', 'ГДЕ ТРЕКШН?!', 'БЕРУ!'];

export class Screens {
  readonly group = new THREE.Group(); private readonly pitch: Panel; private readonly board: Panel; private readonly keys: Panel; private readonly gate: Panel; private frame = 0; private st!: VcState;
  constructor() {
    this.pitch = new Panel(1024, 410, SCREEN.w, SCREEN.h, (g, w, h) => {
      const { slide, k } = this.st, i = Math.min(SLIDES.length - 1, slide + 1), W = 690; g.save(); g.beginPath(); g.rect(0, 0, W, h); g.clip(); SLIDES[i]!(g, W, h); g.restore();
      // Справа — судья: живой, моргает и меняется в лице.
      const mood = i === 6 ? 2 : i === 0 ? 0 : k > 70 ? 2 : k > 30 ? 0 : 1, sx = W, sw = w - W; fill(g, '#160a12', sx, 0, sw, h); fill(g, '#c98a2a', sx, 0, 8, h); icon(g, sx + sw / 2 + 4, 148 + Math.sin(this.frame * 0.9) * 6, 118, bullFace(mood), Math.sin(this.frame * 0.55) * 0.07); text(g, 'ЖЮРИ', sx + sw / 2, 26, { size: 26, color: '#ffcf5a' }); rr(g, sx + 22, 282, sw - 40, 52, 14, '#fff6e0'); text(g, SAYS[i]!, sx + sw / 2 + 2, 309, { size: 26, color: '#2a1018', font: HAND, max: sw - 60 });
      rr(g, sx + 22, 350, sw - 40, 40, 10, '#2a1420', '#c98a2a', 4); rr(g, sx + 28, 356, Math.max(8, (sw - 52) * (i === 6 ? 1 : k / 100)), 28, 7, k > 70 || i === 6 ? '#38f0a0' : '#ffcf5a'); text(g, i > 0 && i < 6 ? `${k} %` : i ? 'ПРОДАНО' : 'НАЧНЁМ', sx + sw / 2, 371, { size: 24, color: k > 45 || i === 6 ? '#2a1018' : '#fff' });
    });
    this.pitch.mesh.position.set(SCREEN.x, SCREEN.y, SCREEN.z); const back = this.pitch.twin(13, 5.2); back.position.set(SCREEN.x, 9.2, PITCH.z1 - 0.26); back.rotation.y = Math.PI;
    this.board = new Panel(768, 292, BOARD.w, BOARD.h, (g, w, h) => {
      const { board, code, got } = this.st; fill(g, board ? '#0c2a20' : '#1a1218', 0, 0, w, h); rr(g, 8, 8, w - 16, h - 16, 18, undefined, board ? '#38f0a0' : '#6a4a50', 8); if (!board || code.length < CODE) { block(g, ['ВСТАНЬ НА КОВРИК', 'доска стесняется'], 60, 60, w - 120, h - 120, { color: '#c98a8a' }); return; }
      code.forEach((c, i) => { const x = 106 + i * 185, y = 150; rr(g, x - 78, y - 88, 156, 176, 20, i < got ? '#1f6a4a' : '#fff6e2', '#ffcf5a', 7); icon(g, x, y, 64, GLYPHS[c]!); text(g, String(i + 1), x - 56, y - 64, { size: 34, color: i < got ? '#fff' : '#a8304a' }); }); text(g, 'никому не говорите. то есть скажите', w / 2, h - 26, { size: 22, font: HAND, color: PALE });
    }); this.board.mesh.position.set(BOARD.x, BOARD.y, BOARD.z);
    this.keys = new Panel(640, 160, 5.6, 1.4, (g, w, h) => { const { got, nope, t } = this.st, bad = nope > t; fill(g, bad ? '#3a0a14' : '#120c16', 0, 0, w, h); rr(g, 6, 6, w - 12, h - 12, 16, undefined, bad ? '#ff3a4a' : got === CODE ? '#38f0a0' : '#ffcf5a', 7); if (bad) { block(g, ['ЭТО ПАРОЛЬ ОТ ВАЙ-ФАЯ'], 30, 26, w - 60, h - 52, { color: '#ff6a6a' }); return; } for (let i = 0; i < CODE; i++) { dot(g, 110 + i * 140, h / 2, 42, i < got ? '#38f0a0' : '#2a2028', '#ffcf5a', 7); if (i < got) line(g, [[92 + i * 140, h / 2], [106 + i * 140, h / 2 + 16], [130 + i * 140, h / 2 - 18]], '#0c2a20', 11); } });
    this.keys.mesh.position.set(SAFE.x1 - 0.54, SAFE.y + 3.3, 28); this.keys.mesh.rotation.y = -Math.PI / 2;
    this.gate = new Panel(640, 110, 4.0, 0.69, (g, w, h) => { const { scan } = this.st; fill(g, '#140a10', 0, 0, w, h); const c = scan > 0 ? '#38f0a0' : scan < 0 ? '#ff3a4a' : '#ffcf5a'; rr(g, 5, 5, w - 10, h - 10, 14, undefined, c, 6); text(g, scan > 0 ? 'ПРОХОДИ, КРАСАВЧИК' : scan < 0 ? 'ОТКАЗ: НЕТ ГАЛСТУКА' : 'ПОКАЖИ ГАЛСТУК', w / 2, h / 2 + 3, { size: 50, color: c, max: w - 50, font: FAT }); if (scan < 0) icon(g, 38, h / 2, 24, skull); });
    this.gate.mesh.position.set(-46, 4.24, 6.74); this.group.add(this.pitch.mesh, back, this.board.mesh, this.keys.mesh, this.gate.mesh);
  }
  update(t: number, st: VcState, eye: THREE.Vector3): void {
    this.st = st; const hall = eye.x < -22 && eye.z < 14;
    // Перерисовываем, только когда на экран есть кому смотреть, и не чаще шести раз в секунду.
    if (hall) { this.frame = Math.floor(t * 6); this.pitch.show(`${st.slide}|${st.k}|${this.frame}`); } else this.pitch.show(`${st.slide}`);
    this.board.show(`${st.board}|${st.code.join()}|${st.got}`); this.keys.show(`${st.got}|${st.nope > t}`); this.gate.show(String(st.scan));
  }
  dispose(): void { this.group.removeFromParent(); for (const p of [this.pitch, this.board, this.keys, this.gate]) p.dispose(); }
}
