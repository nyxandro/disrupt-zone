/** Мелочь перед глазами: сыплющиеся токены, пар, капли, искры выдумки. Пулы фиксированного размера. */
import * as THREE from 'three';
import { canvasTexture } from '../../gfx/kit';
import { forged, uber } from '../models/forge';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), AX = new THREE.Vector3(), C = new THREE.Color();

class Pool {
  readonly mesh: THREE.InstancedMesh;
  private d: Float32Array; private next = 0; private alive = 0;
  /** На частицу: x y z vx vy vz возраст срок размер вращение тяжесть. grow — облачко: растёт и тает; sign — картинка стоит ровно и чуть качается. */
  constructor(g: THREE.BufferGeometry, m: THREE.Material, private n: number, private grow: boolean, private sign = false) {
    this.mesh = new THREE.InstancedMesh(g, m, n);
    this.mesh.frustumCulled = false; this.mesh.visible = false;
    this.d = new Float32Array(n * 11);
    for (let i = 0; i < n; i++) { this.d[i * 11 + 7] = 0; this.mesh.setColorAt(i, C.set('#ffffff')); }
  }
  add(p: THREE.Vector3, vx: number, vy: number, vz: number, life: number, size: number, grav: number, color?: string) {
    const i = this.next, o = i * 11, d = this.d; this.next = (i + 1) % this.n;
    d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 6] = 0; d[o + 7] = life; d[o + 8] = size; d[o + 9] = Math.random() * 6.28; d[o + 10] = grav;
    if (color) { this.mesh.setColorAt(i, C.set(color)); this.mesh.instanceColor!.needsUpdate = true; }
    this.alive = Math.max(this.alive, life);
  }
  update(dt: number) {
    if (this.alive <= 0) { this.mesh.visible = false; return; }
    this.alive -= dt; this.mesh.visible = true;
    const d = this.d;
    for (let i = 0, o = 0; i < this.n; i++, o += 11) {
      const age = (d[o + 6] += dt), life = d[o + 7];
      if (age >= life) { M.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, M); continue; }
      d[o + 4] -= d[o + 10] * dt; d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
      const k = age / life, s = d[o + 8] * (this.grow ? (0.35 + k * 1.3) * Math.min(1, (1 - k) * 2.2) : Math.min(1, (1 - k) * 4));
      if (this.sign) Q.setFromAxisAngle(AX.set(0, 0, 1), Math.sin(age * 9) * 0.22); else if (this.grow) Q.setFromAxisAngle(AX.set(0, 0, 1), d[o + 9] + age); else Q.setFromAxisAngle(AX.set(0.6, 0.64, 0.48), d[o + 9] + age * 11);
      M.compose(P.set(d[o], d[o + 1], d[o + 2]), Q, S.setScalar(s)); this.mesh.setMatrixAt(i, M);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export class Puffs {
  readonly group = new THREE.Group();
  private coins: Pool; private steam: Pool; private bits: Pool; private drops: Pool; private hairs: Pool; private hearts: Pool;
  constructor() {
    const cloud = canvasTexture(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(0.55, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    this.coins = new Pool(forged('token/coin', () => { throw new Error('VIEWMODEL_ORDER: монета берётся из модели Токеномёта, её надо построить раньше'); }), uber(), 26, false);
    this.steam = new Pool(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloud, transparent: true, depthWrite: false, opacity: 0.6 }), 22, true);
    this.bits = new Pool(forged('vm/bit', (f) => { f.box(1, 1, 1, 0, '#ffffff', 0, 0, 0, { glow: 0.9 }); }), uber(), 30, false);
    this.drops = new Pool(forged('vm/drop', (f) => { f.ball(1, '#ffffff', 0, 0, 0, { rough: 0.05, glow: 0.12 }, 6); }), uber(), 26, false);
    this.hairs = new Pool(forged('vm/hair', (f) => { f.hose([[0, -0.5, 0], [0.1, -0.2, 0.03], [0.12, 0.15, 0], [0.02, 0.5, -0.04]], 0.03, '#ffffff', { rough: 0.6, rad: 3 }, 5); }), uber(), 12, false);
    const love = canvasTexture(64, 64, (g) => { g.translate(32, 36); for (const [k, c] of [[1.12, '#ffffff'], [1, '#ff4f7b']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 22 * k); g.bezierCurveTo(-34 * k, -4 * k, -20 * k, -30 * k, 0, -13 * k); g.bezierCurveTo(20 * k, -30 * k, 34 * k, -4 * k, 0, 22 * k); g.fill(); } g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-11, -10, 4, 6, 0.6, 0, 7); g.fill(); });
    this.hearts = new Pool(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: love, transparent: true, depthWrite: false }), 4, false, true);
    this.group.add(this.coins.mesh, this.bits.mesh, this.drops.mesh, this.hairs.mesh, this.steam.mesh, this.hearts.mesh);
  }
  update(dt: number) { this.coins.update(dt); this.steam.update(dt); this.bits.update(dt); this.drops.update(dt); this.hairs.update(dt); this.hearts.update(dt); }
  coin(p: THREE.Vector3, vx: number, vy: number, vz: number, life = 0.45) { this.coins.add(p, vx, vy, vz, life, 0.8 + Math.random() * 0.35, 5.5); }
  puff(p: THREE.Vector3, vx: number, vy: number, vz: number, size: number, life: number, color = '#ffffff') { this.steam.add(p, vx, vy, vz, life, size, -0.05, color); }
  bit(p: THREE.Vector3, vx: number, vy: number, vz: number, size: number, life: number, color: string, grav = 2.5) { this.bits.add(p, vx, vy, vz, life, size, grav, color); }
  drop(p: THREE.Vector3, vx: number, vy: number, vz: number, size: number, life: number, color: string) { this.drops.add(p, vx, vy, vz, life, size, 5, color); }
  hair(p: THREE.Vector3, vx: number, vy: number, vz: number, size: number, life: number, color: string) { this.hairs.add(p, vx, vy, vz, life, size, 0.55, color); }
  heart(p: THREE.Vector3, vx: number, vy: number, vz: number, size: number, life: number) { this.hearts.add(p, vx, vy, vz, life, size, 0.12); }
}
