/** Горячие светящиеся клубы: пламя джетпака и искры из-под троса. Гаснут в чёрный, поэтому прозрачность не нужна. */
import * as THREE from 'three';

const MAX = 180, STRIDE = 12;
const enum P { X, Y, Z, VX, VY, VZ, AGE, LIFE, SIZE, R, G, B }
const mat = new THREE.Matrix4(), color = new THREE.Color();

export class Puffs {
  readonly mesh: THREE.InstancedMesh;
  private readonly d = new Float32Array(MAX * STRIDE);
  private next = 0;
  private live = 0;

  constructor(private readonly gravity = 0) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }), MAX);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.count = 0; this.mesh.name = 'puffs';
  }

  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, hex: string): void {
    const o = this.next * STRIDE, { d } = this;
    this.next = (this.next + 1) % MAX;
    color.set(hex);
    d[o + P.X] = x; d[o + P.Y] = y; d[o + P.Z] = z; d[o + P.VX] = vx; d[o + P.VY] = vy; d[o + P.VZ] = vz;
    d[o + P.AGE] = 0; d[o + P.LIFE] = life; d[o + P.SIZE] = size; d[o + P.R] = color.r; d[o + P.G] = color.g; d[o + P.B] = color.b;
    this.live = MAX;
  }

  update(dt: number): void {
    if (this.live === 0) return;
    const { d, mesh } = this, col = mesh.instanceColor!.array as Float32Array;
    let n = 0;
    for (let i = 0; i < MAX; i++) {
      const o = i * STRIDE;
      if (d[o + P.LIFE] === 0) continue;
      d[o + P.AGE] += dt;
      const k = d[o + P.AGE] / d[o + P.LIFE];
      if (k >= 1) { d[o + P.LIFE] = 0; continue; }
      d[o + P.VY] -= this.gravity * dt;
      d[o + P.X] += d[o + P.VX] * dt; d[o + P.Y] += d[o + P.VY] * dt; d[o + P.Z] += d[o + P.VZ] * dt;
      const s = d[o + P.SIZE] * (0.55 + k * 0.9) * (1 - k * k * 0.6), f = (1 - k) * (1 - k);
      mesh.setMatrixAt(n, mat.makeScale(s, s, s).setPosition(d[o + P.X], d[o + P.Y], d[o + P.Z]));
      col[n * 3] = d[o + P.R] * f; col[n * 3 + 1] = d[o + P.G] * f; col[n * 3 + 2] = d[o + P.B] * f;
      n++;
    }
    this.live = n; mesh.count = n; mesh.visible = n > 0;
    if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true; }
  }

  clear(): void { this.d.fill(0); this.live = 0; this.mesh.count = 0; this.mesh.visible = false; }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
