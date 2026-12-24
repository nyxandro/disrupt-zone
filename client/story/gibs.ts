/** Разлёт моба на куски: детали модели летят, скачут по полу и съёживаются; следом сыплется мелочь тех же цветов. */
import * as THREE from 'three';
import type { V3 } from '../../shared/protocol';
import type { World } from '../../shared/sim/world';

const GRAVITY = 17, MAX_PARTS = 14, MAX_CRUMBS = 260, CRUMBS = 16, SHRINK = 0.35;
interface Flight { x: number; y: number; z: number; vx: number; vy: number; vz: number; ax: number; ay: number; az: number; r: number; age: number; life: number; rest: boolean }
interface Piece extends Flight { pivot: THREE.Object3D; scale: number; from: Wreck }
interface Crumb extends Flight { size: number; q: THREE.Quaternion; color: THREE.Color }
interface Wreck { left: number; done(): void }

const rnd = (a: number, b: number) => a + Math.random() * (b - a), sym = (k: number) => (Math.random() * 2 - 1) * k;
const c = new THREE.Vector3(), size = new THREE.Vector3(), axis = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), at = new THREE.Vector3(), sc = new THREE.Vector3(), box = new THREE.Box3();

export class Gibs {
  private readonly pieces: Piece[] = [];
  private readonly crumbs: Crumb[] = [];
  private readonly mesh: THREE.InstancedMesh;

  constructor(private readonly scene: THREE.Scene, private readonly world: World) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.55 }), MAX_CRUMBS);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_CRUMBS * 3), 3);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.name = 'gibs';
    scene.add(this.mesh);
  }

  /** Разобрать модель. done зовётся, когда последний кусок исчез: только тогда её можно освобождать. */
  burst(root: THREE.Object3D, impulse: V3, done: () => void): void {
    root.updateMatrixWorld(true);
    const found: { o: THREE.Mesh; r: number; x: number; y: number; z: number }[] = [], colors: THREE.Color[] = [];
    box.setFromObject(root); box.getCenter(at); box.getSize(size);
    const cx = at.x, cy = at.y, cz = at.z, big = size.length() / 2;
    root.traverseVisible((o) => {
      const e = o as THREE.Mesh;
      if (!e.isMesh) return;
      const col = (Array.isArray(e.material) ? e.material[0] : e.material) as THREE.MeshStandardMaterial;
      if (col.color) colors.push(col.color);
      // Кости и россыпи экземпляров отдельно от корня не живут.
      if ((e as THREE.SkinnedMesh).isSkinnedMesh || (e as THREE.InstancedMesh).isInstancedMesh) return;
      if (!e.geometry.boundingSphere) e.geometry.computeBoundingSphere();
      const s = e.geometry.boundingSphere!;
      c.copy(s.center).applyMatrix4(e.matrixWorld);
      found.push({ o: e, r: s.radius * e.matrixWorld.getMaxScaleOnAxis(), x: c.x, y: c.y, z: c.z });
    });
    const flat = Math.hypot(impulse[0], impulse[2]), k = Math.min(1, 7 / Math.max(1, flat));
    const ix = impulse[0] * k, iz = impulse[2] * k, up = Math.min(6, Math.max(0, impulse[1]) * 0.6);
    const fly = (x: number, y: number, z: number, r: number, life: number): Flight => {
      const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1, out = rnd(1.2, 3.4);
      return { x, y, z, r, life, age: 0, rest: false, vx: ix * rnd(0.5, 1) + (dx / l) * out + sym(0.8), vy: up + rnd(2.4, 5.6), vz: iz * rnd(0.5, 1) + (dz / l) * out + sym(0.8), ax: sym(11), ay: sym(7), az: sym(11) };
    };

    const wreck: Wreck = { left: 0, done };
    found.sort((a, b) => b.r - a.r);
    for (const f of found.slice(0, MAX_PARTS)) {
      const pivot = new THREE.Object3D();
      pivot.position.set(f.x, f.y, f.z);
      this.scene.add(pivot); pivot.updateMatrixWorld(); pivot.attach(f.o);
      wreck.left++;
      this.pieces.push({ ...fly(f.x, f.y, f.z, Math.min(0.45, f.r * 0.5), rnd(1.5, 2.4)), pivot, scale: 1, from: wreck });
    }
    root.removeFromParent();
    if (wreck.left === 0) done();
    for (let i = 0; i < CRUMBS && colors.length; i++) {
      if (this.crumbs.length >= MAX_CRUMBS) this.crumbs.shift();
      const s = rnd(0.05, 0.13) * Math.min(1.8, 0.6 + big * 0.5);
      this.crumbs.push({ ...fly(cx + sym(size.x * 0.35), cy + sym(size.y * 0.35), cz + sym(size.z * 0.35), s * 0.5, rnd(1.1, 2)), size: s, q: new THREE.Quaternion().random(), color: colors[(Math.random() * colors.length) | 0] });
    }
  }

  update(dt: number): void {
    if (!this.pieces.length && !this.crumbs.length) { this.mesh.count = 0; return; }
    dt = Math.min(dt, 1 / 30);
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const p = this.pieces[i], left = this.step(p, dt);
      if (left <= 0) {
        this.pieces.splice(i, 1);
        this.finish(p);
        continue;
      }
      p.pivot.position.set(p.x, p.y, p.z); p.pivot.quaternion.premultiply(this.turn(p, dt));
      p.pivot.scale.setScalar(Math.min(1, left / SHRINK));
    }
    let n = 0;
    for (let i = this.crumbs.length - 1; i >= 0; i--) {
      const p = this.crumbs[i], left = this.step(p, dt);
      if (left <= 0) { this.crumbs.splice(i, 1); continue; }
      p.q.premultiply(this.turn(p, dt));
      const s = p.size * Math.min(1, left / SHRINK);
      this.mesh.setMatrixAt(n, m.compose(at.set(p.x, p.y, p.z), p.q, sc.set(s, s * 0.7, s))); this.mesh.setColorAt(n, p.color);
      n++;
    }
    this.mesh.count = n;
    if (n) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true; }
  }

  private turn(p: Flight, dt: number): THREE.Quaternion {
    const w = p.rest ? 0 : Math.hypot(p.ax, p.ay, p.az);
    return w < 1e-3 ? q.identity() : q.setFromAxisAngle(axis.set(p.ax / w, p.ay / w, p.az / w), w * dt);
  }

  /** Шаг полёта с отскоком; возвращает, сколько ещё жить. */
  private step(p: Flight, dt: number): number {
    p.age += dt;
    if (p.rest) return p.life - p.age;
    p.vy -= GRAVITY * dt;
    const v = Math.hypot(p.vx, p.vy, p.vz), d = v * dt;
    const h = d > 1e-5 ? this.world.ray(p.x, p.y, p.z, p.vx / v, p.vy / v, p.vz / v, d + p.r) : null;
    if (h) {
      const go = Math.max(0, h.t - p.r) / v, vn = p.vx * h.nx + p.vy * h.ny + p.vz * h.nz;
      p.x += p.vx * go; p.y += p.vy * go; p.z += p.vz * go;
      p.vx = (p.vx - 1.4 * vn * h.nx) * 0.68; p.vy = (p.vy - 1.4 * vn * h.ny) * (h.ny ? 1 : 0.8); p.vz = (p.vz - 1.4 * vn * h.nz) * 0.68;
      p.ax *= 0.6; p.ay *= 0.6; p.az *= 0.6;
      if (h.ny > 0.5 && Math.hypot(p.vx, p.vy, p.vz) < 0.9) p.rest = true;
    } else { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
    return p.life - p.age;
  }

  private finish(p: Piece): void {
    p.pivot.removeFromParent();
    if (--p.from.left === 0) p.from.done();
  }

  clear(): void {
    for (const p of this.pieces.splice(0)) this.finish(p);
    this.crumbs.length = 0; this.mesh.count = 0;
  }
  dispose(): void { this.clear(); this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
