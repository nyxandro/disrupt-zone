/**
 * Побитые предметы одного материала — один растущий буфер. Предмет, который переехал сюда из общих сеток мира,
 * можно перерисовать на месте или убрать, не трогая остальные; вызов отрисовки на всех один.
 */
import * as THREE from 'three';
import { STRIDE } from './fracture';

interface Entry { v0: number; verts: number; i0: number; indices: number }

/** Раскладка вершин та же, что у расколотых кусков: их числа копируются как есть. */
export function layout(g: THREE.BufferGeometry, b: THREE.InterleavedBuffer): void {
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 3));
  g.setAttribute('color', new THREE.InterleavedBufferAttribute(b, 3, 6)); g.setAttribute('surf', new THREE.InterleavedBufferAttribute(b, 2, 9)); g.setAttribute('uv', new THREE.InterleavedBufferAttribute(b, 2, 11));
}

export class Patch {
  readonly mesh: THREE.Mesh;
  private verts = new Float32Array(0);
  private idx = new Uint32Array(0);
  private buffer!: THREE.InterleavedBuffer;
  private index!: THREE.BufferAttribute;
  private vn = 0;
  private in = 0;
  private readonly entries = new Map<number, Entry>();

  constructor(material: THREE.Material) {
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.visible = false; this.mesh.name = 'patch';
    this.make(4000, 6000);
  }

  private make(vcap: number, icap: number): void {
    const verts = new Float32Array(vcap * STRIDE), idx = new Uint32Array(icap);
    let vn = 0, n = 0;
    for (const e of this.entries.values()) {
      verts.set(this.verts.subarray(e.v0 * STRIDE, (e.v0 + e.verts) * STRIDE), vn * STRIDE);
      for (let i = 0; i < e.indices; i++) idx[n + i] = this.idx[e.i0 + i] - e.v0 + vn;
      e.v0 = vn; e.i0 = n; vn += e.verts; n += e.indices;
    }
    this.verts = verts; this.idx = idx; this.vn = vn; this.in = n;
    const g = this.mesh.geometry;
    g.dispose();
    this.buffer = new THREE.InterleavedBuffer(verts, STRIDE); this.buffer.setUsage(THREE.DynamicDrawUsage);
    this.index = new THREE.BufferAttribute(idx, 1); this.index.setUsage(THREE.DynamicDrawUsage);
    layout(g, this.buffer); g.setIndex(this.index); g.setDrawRange(0, n);
  }

  put(id: number, verts: Float32Array, idx: readonly number[]): void {
    this.drop(id);
    const nv = verts.length / STRIDE;
    if ((this.vn + nv) * STRIDE > this.verts.length || this.in + idx.length > this.idx.length) {
      // Сначала выбрасываем дыры от убранных предметов и только потом растём.
      let v = nv, n = idx.length;
      for (const e of this.entries.values()) { v += e.verts; n += e.indices; }
      const vcap = this.verts.length / STRIDE, icap = this.idx.length;
      this.make(v > vcap * 0.75 ? Math.ceil(v * 1.6) : vcap, n > icap * 0.75 ? Math.ceil(n * 1.6) : icap);
    }
    const e: Entry = { v0: this.vn, verts: nv, i0: this.in, indices: idx.length };
    this.verts.set(verts, e.v0 * STRIDE); for (let i = 0; i < idx.length; i++) this.idx[e.i0 + i] = idx[i] + e.v0;
    this.vn += nv; this.in += idx.length; this.entries.set(id, e);
    this.buffer.addUpdateRange(e.v0 * STRIDE, verts.length); this.buffer.needsUpdate = true;
    this.touch(e);
  }
  drop(id: number): void {
    const e = this.entries.get(id);
    if (!e) return;
    this.entries.delete(id);
    this.idx.fill(0, e.i0, e.i0 + e.indices); this.touch(e);
    if (this.entries.size === 0) this.vn = this.in = 0;
  }
  private touch(e: Entry): void {
    this.index.addUpdateRange(e.i0, e.indices); this.index.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, this.in); this.mesh.visible = this.entries.size > 0;
  }
  dispose(): void { this.mesh.geometry.dispose(); }
}
