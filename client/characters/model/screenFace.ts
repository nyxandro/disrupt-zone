/** Лицо-монитор: зелёные «светодиодные» глаза и рот на холсте. Перерисовывается только при переменах. */
import * as THREE from 'three';
import type { Expression } from '../../contracts';
import { clamp01, damp } from '../../gfx/kit';
import { FONT } from './atlas';
import { grid } from './shapes';

const W = 256, H = 208;
const CAPTION: Record<Expression, string> = {
  idle: 'УВЕРЕН НА 99%', angry: 'ERROR 429', smug: 'ОТЛИЧНЫЙ ВОПРОС', pain: 'ТОКЕНЫ УТЕКАЮТ', laugh: 'LOL.EXE', shock: 'КОНТЕКСТ ПЕРЕПОЛНЕН', cry: 'ЛИМИТ ИСЧЕРПАН', dead: 'ПОПРОБУЙТЕ ПОЗЖЕ', disgust: 'ФУ, ПРОМПТ',
};
const INK: Record<Expression, string> = { idle: '#4dffb0', angry: '#ff5a4d', smug: '#4dffb0', pain: '#ffd04d', laugh: '#7cff5b', shock: '#ffffff', cry: '#6fd3ff', dead: '#dfe9ff', disgust: '#c6e03a' };
const BACK: Record<Expression, string> = { idle: '#06231c', angry: '#2b0808', smug: '#06231c', pain: '#2a1f05', laugh: '#0c2a0a', shock: '#0b4030', cry: '#071d30', dead: '#1446d8', disgust: '#1d2606' };

export class ScreenFace {
  readonly mesh: THREE.Mesh;
  private readonly g: CanvasRenderingContext2D;
  private readonly tex: THREE.CanvasTexture;
  private expr: Expression = 'idle';
  private talk = 0; private talkTo = 0; private wait = 0; private blink = 0; private nextBlink = 2;
  private lookX = 0; private lookY = 0; private toX = 0; private toY = 0; private nextGaze = 0; private since = 0; private key = '';
  constructor(w: number, h: number, bulge: number, material: (map: THREE.Texture) => THREE.Material) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для экрана робота');
    this.g = g;
    this.tex = new THREE.CanvasTexture(c);
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter;
    this.mesh = new THREE.Mesh(screenGeometry(w, h, bulge), material(this.tex));
  }
  set(e: Expression): void {
    if (!(e in CAPTION)) throw new Error(`HERO_EXPRESSION_UNKNOWN: нет выражения экрана «${String(e)}»`);
    if (e !== this.expr) { this.expr = e; this.since = 0; this.wait = 0; }
  }
  setMouth(k: number): void { this.talkTo = clamp01(k); }
  dispose(): void { this.tex.dispose(); this.mesh.geometry.dispose(); }

  update(dt: number, t: number): void {
    this.since += dt;
    this.talk = damp(this.talk, this.talkTo, 26, dt);
    if ((this.nextBlink -= dt) < 0) { this.blink = 1; this.nextBlink = 1.4 + Math.random() * 3.5; }
    this.blink = Math.max(0, this.blink - dt / 0.2);
    if ((this.nextGaze -= dt) < 0) { this.nextGaze = 0.4 + Math.random() * 1.6; const home = Math.random() < 0.4; this.toX = home ? 0 : Math.random() * 28 - 14; this.toY = home ? 0 : Math.random() * 16 - 8; }
    this.lookX = damp(this.lookX, this.toX, 20, dt); this.lookY = damp(this.lookY, this.toY, 20, dt);
    if ((this.wait -= dt) > 0) return;
    this.wait = 1 / 20;
    const moving = this.expr !== 'idle' && this.expr !== 'smug' && this.expr !== 'dead';
    const key = `${this.expr}|${this.lookX.toFixed(0)}|${this.lookY.toFixed(0)}|${this.blink.toFixed(1)}|${this.talk > 0.03 || moving || this.since < 0.4 ? t.toFixed(2) : ''}`;
    if (key === this.key) return;
    this.key = key; this.paint(t); this.tex.needsUpdate = true;
  }

  private paint(t: number): void {
    const { g, expr } = this, ink = INK[expr];
    g.globalAlpha = 1; g.fillStyle = BACK[expr]; g.fillRect(0, 0, W, H);
    // Помеха при смене настроения: строки разъезжаются.
    const glitch = Math.max(0, 1 - this.since / 0.3);
    g.save(); g.translate(glitch * Math.sin(t * 90) * 16, 0);
    g.strokeStyle = g.fillStyle = ink; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 15; g.shadowColor = ink; g.shadowBlur = 14;
    const sh = expr === 'pain' || expr === 'laugh' ? Math.sin(t * 44) * 3 : 0;
    for (const s of [-1, 1]) this.eye(g, W / 2 + s * 55 + (expr === 'shock' || expr === 'dead' ? 0 : this.lookX), 78 + sh + (expr === 'idle' || expr === 'smug' ? this.lookY : 0), s, t);
    if (this.talk > 0.04 && expr !== 'dead') {
      // Речь — столбики эквалайзера.
      for (let i = 0; i < 7; i++) { const h = 7 + this.talk * 42 * Math.abs(Math.sin(t * (17 + i * 3.1) + i * 1.7)) * (1 - Math.abs(i - 3) * 0.16); g.fillRect(W / 2 - 53 + i * 16, 146 - h / 2, 10, h); }
    } else this.lips(g, 140 + sh, t);
    g.shadowBlur = 0; g.globalAlpha = 0.85;
    g.font = `900 15px ${FONT}`; g.textAlign = 'center'; g.fillText(CAPTION[expr], W / 2, 197, W - 44);
    g.restore();
    g.globalAlpha = 0.17; g.fillStyle = '#000';
    for (let y = 0; y < H; y += 5) g.fillRect(0, y, W, 2);
    g.globalAlpha = 1;
  }

  private line(g: CanvasRenderingContext2D, ...p: number[]): void { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }
  private eye(g: CanvasRenderingContext2D, x: number, y: number, s: number, t: number): void {
    const pill = (w: number, h: number) => { g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, w / 2); g.fill(); };
    switch (this.expr) {
      case 'idle': pill(28, Math.max(7, 56 * (1 - Math.sin(this.blink * Math.PI)))); break;
      case 'angry': g.beginPath(); g.moveTo(x - s * 32, y - 8); g.lineTo(x + s * 30, y - 34); g.lineTo(x + s * 26, y + 22); g.quadraticCurveTo(x, y + 34, x - s * 24, y + 20); g.closePath(); g.fill(); break;
      case 'smug': g.beginPath(); g.arc(x, y - 4, 27, 0, Math.PI); g.closePath(); g.fill(); this.line(g, x - 30, y - (s > 0 ? 46 : 26), x + 30, y - (s > 0 ? 40 : 26)); break;
      case 'pain': this.line(g, x + s * 24, y - 26, x - s * 20, y, x + s * 24, y + 26); break;
      case 'laugh': g.beginPath(); g.arc(x, y + 14, 27, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); break;
      case 'shock': g.beginPath(); g.arc(x, y, 31, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); break;
      case 'cry': this.line(g, x - 26, y - 20, x + 26, y - 20); for (let i = 0; i < 4; i++) g.fillRect(x - 11, y - 12 + ((i * 26 + t * 120) % 100), 22, 17); break;
      case 'dead': this.line(g, x - 23, y - 23, x + 23, y + 23); this.line(g, x - 23, y + 23, x + 23, y - 23); break;
      case 'disgust': this.line(g, x - 25, y - s * 7, x + 25, y + s * 7); break;
    }
  }
  private lips(g: CanvasRenderingContext2D, y: number, t: number): void {
    const x = W / 2;
    const arc = (w: number, d: number) => { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + d, x + w, y); g.stroke(); };
    switch (this.expr) {
      case 'idle': arc(42, 42); break;
      case 'angry': case 'pain': g.lineWidth = 8; g.strokeRect(x - 48, y - 12, 96, 28); for (let i = -2; i <= 2; i++) this.line(g, x + i * 18, y - 12, x + i * 18, y + 16); break;
      case 'smug': g.beginPath(); g.moveTo(x - 34, y + 8); g.quadraticCurveTo(x + 14, y + 26, x + 46, y - 14); g.stroke(); break;
      case 'laugh': g.beginPath(); g.moveTo(x - 52, y - 14); g.lineTo(x + 52, y - 14); g.quadraticCurveTo(x + 40, y + 40, x, y + 40); g.quadraticCurveTo(x - 40, y + 40, x - 52, y - 14); g.fill(); break;
      case 'shock': g.beginPath(); g.ellipse(x, y + 8, 15, 22, 0, 0, 7); g.stroke(); break;
      case 'cry': case 'dead': g.beginPath(); g.moveTo(x - 40, y + 20); g.quadraticCurveTo(x, y - 26, x + 40, y + 20); g.stroke(); break;
      case 'disgust': g.beginPath(); for (let i = 0; i <= 16; i++) { const px = x - 48 + i * 6, py = y + Math.sin(i * 1.1 + t * 9) * 9; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); break;
    }
  }
}

/** Выпуклое стекло кинескопа: скруглённый прямоугольник лицом к -Z. */
function screenGeometry(w: number, h: number, bulge: number): THREE.BufferGeometry {
  const nx = 12, ny = 10, cols = nx + 1, rows = ny + 1, pos = new Float32Array(cols * rows * 3), uv = new Float32Array(cols * rows * 2);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const u = i / nx, v = j / ny, a = u * 2 - 1, b = v * 2 - 1, k = j * cols + i;
    // Углы подтягиваются внутрь, чтобы экран не был кирпичом.
    const sx = 1 - 0.1 * b ** 6, sy = 1 - 0.1 * a ** 6;
    pos[k * 3] = (-a * sx * w) / 2; pos[k * 3 + 1] = (b * sy * h) / 2; pos[k * 3 + 2] = -bulge * (1 - a * a * 0.6) * (1 - b * b * 0.6);
    uv[k * 2] = u; uv[k * 2 + 1] = v;
  }
  const g = grid(pos, uv, cols, rows, false), n = cols * rows, white = new Float32Array(n * 3).fill(1), surf = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { surf[i * 3] = 0.14; surf[i * 3 + 2] = 1.15; }
  g.setAttribute('color', new THREE.BufferAttribute(white, 3)); g.setAttribute('surf', new THREE.BufferAttribute(surf, 3));
  return g;
}
