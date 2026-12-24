/** Живая часть кассы Токеномёта: ламповые цифры, стрелка бюджета и чек, который ползёт из щели с каждым выстрелом. */
import * as THREE from 'three';
import { subRect } from './atlas';
import { paint } from './bits';
import { Forge, FX, part } from './forge';
import { ART, PIC } from './tokenArt';

/** Место кассы на крышке и её наклон к стрелку. */
export const DESK = { y: 0.1605, z: 0.058, rx: -0.27 } as const;
export const TUBE = { x: 0.0158, y: 0.0355, z: 0.0035, r: 0.0142 } as const;
/** Прибор на затыльнике. */
export const DIAL = { x: -0.0142, y: 0.1335, z: 0.1068 } as const;
/** Щель для чека на верху кассы. */
export const SLOT = { x: -0.002, y: 0.0625, z: -0.0065, w: 0.044 } as const;
const DIGIT = (d: number) => [PIC.vfd[0] * 10 + d, PIC.vfd[1], PIC.vfd[2] * 10, PIC.vfd[3]] as const;
const ON = '#5dffa8', LOW = '#ff4430', PAPER = 0.106, BITS = 13;

/** Форма бумаги: у щели стоит, дальше закручивается от стрелка. Точка и нормаль на расстоянии s от щели. */
const curl: number[][] = (() => {
  const out = [[0, 0, 0, 1]]; let y = 0, z = 0;
  for (let i = 1; i <= 80; i++) { const s = (i / 80) * PAPER, a = -0.2 + s * 6 + Math.max(0, s - 0.026) ** 1.25 * 95; y += (Math.cos(a) * PAPER) / 80; z -= (Math.sin(a) * PAPER) / 80; out.push([y, z, Math.sin(a), Math.cos(a)]); }
  return out;
})();

export class Register {
  readonly mesh: THREE.Mesh;
  private shown = -1; private low = false; private len = -1;
  private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute; private uv: THREE.BufferAttribute;
  private frame = new THREE.Matrix4().makeRotationX(DESK.rx).setPosition(0, DESK.y, DESK.z);
  constructor(fp: boolean) {
    const f = new Forge();
    f.at(0, DESK.y, DESK.z, { rx: DESK.rx }, () => { for (const s of [-1, 1]) f.decal(ART, 0.0236, 0.0345, ON, s * TUBE.x, TUBE.y, fp ? TUBE.z : 0.0076, { glow: FX.mask + 1.35, ao: 0, sub: DIGIT(0) }); });
    const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); n.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); n.setIndex([0, 1, 2]);
    f.add(n, '#d3232f', 0, 0, 0, { tex: 'none', ao: 0, rough: 0.4, glow: 0.25 });
    for (const side of [0, 1]) {
      const g = new THREE.PlaneGeometry(1, 1, 1, BITS); if (side) { const q = g.index!; for (let i = 0; i < q.count; i += 3) { const a = q.getX(i); q.setX(i, q.getX(i + 1)); q.setX(i + 1, a); } }
      f.add(g, side ? '#c9c2b2' : '#fffdf6', 0, 0, 0, side ? { tex: 'none', ao: 0, rough: 0.85 } : { cell: ART, sub: PIC.receipt, tex: 'none', ao: 0, rough: 0.85 });
    }
    const g = f.build();
    this.pos = g.getAttribute('position') as THREE.BufferAttribute; this.nor = g.getAttribute('normal') as THREE.BufferAttribute; this.uv = g.getAttribute('uv') as THREE.BufferAttribute;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0.06), 0.12);
    this.mesh = part(g); this.mesh.castShadow = false; this.paper(0.03); this.needle(1); this.set(0, false);
  }
  set(v: number, low: boolean) {
    const n = Math.max(0, Math.min(99, Math.round(v)));
    if (n !== this.shown) {
      this.shown = n;
      [Math.floor(n / 10), n % 10].forEach((d, i) => { const r = subRect(ART, ...DIGIT(d)), k = i * 4; this.uv.setXY(k, r[0], r[3]); this.uv.setXY(k + 1, r[2], r[3]); this.uv.setXY(k + 2, r[0], r[1]); this.uv.setXY(k + 3, r[2], r[1]); });
      this.uv.needsUpdate = true;
    }
    if (low !== this.low) { this.low = low; paint(this.mesh.geometry, 0, 8, low ? LOW : ON); }
  }
  /** Стрелка прибора: 0 — денег нет, 1 — ещё есть. */
  needle(k: number) {
    const a = Math.PI * (0.8 + 1.4 * k), c = -Math.cos(a), s = -Math.sin(a), at = (i: number, r: number, w: number) => this.pos.setXYZ(i, DIAL.x - c * r - s * w, DIAL.y + s * r - c * w, DIAL.z + 0.0036);
    at(8, 0.0126, 0); at(9, -0.0035, 0.0014); at(10, -0.0035, -0.0014); this.pos.needsUpdate = true;
  }
  /** Сколько бумаги вылезло, метры. */
  paper(len: number) {
    len = Math.min(PAPER, Math.max(0.004, len)); if (Math.abs(len - this.len) < 1e-4) return; this.len = len;
    const r = subRect(ART, ...PIC.receipt), p = new THREE.Vector3(), nn = new THREE.Vector3(), rows = BITS + 1;
    for (let i = 0; i < rows; i++) {
      const s = len * (1 - i / BITS), q = (s / PAPER) * 80, j = Math.min(79, Math.floor(q)), e = q - j, a = curl[j], b = curl[j + 1];
      for (const x of [0, 1]) for (const side of [0, 1]) {
        const k = 11 + side * rows * 2 + i * 2 + x;
        p.set(SLOT.x + (x - 0.5) * (SLOT.w - 0.004) + s * s * 1.1, SLOT.y + a[0] + (b[0] - a[0]) * e, SLOT.z + a[1] + (b[1] - a[1]) * e).applyMatrix4(this.frame);
        nn.set(0, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e).normalize().transformDirection(this.frame);
        this.pos.setXYZ(k, p.x, p.y, p.z); this.nor.setXYZ(k, side ? -nn.x : nn.x, side ? -nn.y : nn.y, side ? -nn.z : nn.z);
        // Чек лежит на листе боком: верхом влево
        if (!side) this.uv.setXY(k, r[0] + (r[2] - r[0]) * ((len - s) / PAPER), r[1] + (r[3] - r[1]) * x);
      }
    }
    this.pos.needsUpdate = this.nor.needsUpdate = this.uv.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); }
}
