/**
 * Живые части предмета при поломке: вентилятор, рука агента, голова робота. У них нет места в общих буферах мира,
 * поэтому кусок снимается с того, что нарисовано сейчас, а сама часть прячется: узел — слоем, кость — масштабом.
 */
import * as THREE from 'three';
import { STRIDE } from './fracture';
import { sampler, type Chunk } from './carve';

const DARK = new THREE.Color('#0c0e18'), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), M = new THREE.Matrix4(), c = new THREE.Color();
const NOWHERE = 1e-4;

/** Одна отрывающаяся часть: узел целиком или кость со всеми, кто на ней держится. */
interface Bit { node: THREE.Object3D; /** Кость; иначе узел. */ bone: number; mesh: THREE.SkinnedMesh | null; /** С неё что-то отлетает; пузыри и пар просто гаснут. */ solid: boolean; rank: number }

export class LiveBits {
  private readonly bits: Bit[] = [];
  /** Спрятанное: узел и прежняя маска слоёв; у костей масштаб возвращаем к единице. */
  private readonly off = new Map<Bit, number[]>();

  /** root — предмет на карте; всё неподвижное из него уже забрала склейка. alone — кроме живого в нём ничего нет: тогда последней уходит кость, на которой держатся остальные. */
  constructor(root: THREE.Object3D, private readonly alone: boolean) {
    const visit = (o: THREE.Object3D) => {
      // keep — часть, которая не отваливается никогда: морда верблюда.
      if (o.userData.dynamic === true) { if (o.userData.keep !== true) this.take(o); return; }
      for (const k of o.children) visit(k);
    };
    visit(root);
    this.bits.sort((a, b) => a.rank - b.rank);
  }
  private take(o: THREE.Object3D): void {
    const skinned: THREE.SkinnedMesh[] = []; let solid = false;
    o.traverse((x) => { if ((x as THREE.SkinnedMesh).isSkinnedMesh) skinned.push(x as THREE.SkinnedMesh); solid ||= tangible(x); });
    if (!skinned.length) { this.bits.push({ node: o, bone: -1, mesh: null, solid, rank: solid ? 1 : 0.5 }); return; }
    // Кости: первыми отваливаются концы — кисти, головы, антенны, последним остаётся то, на чём всё держится.
    const { bones } = skinned[0].skeleton, depth = (b: THREE.Object3D): number => (b.parent && (b.parent as THREE.Bone).isBone ? depth(b.parent) + 1 : 0), top = Math.max(...bones.map(depth));
    bones.forEach((b, i) => this.bits.push({ node: b, bone: i, mesh: skinned[0], solid: true, rank: depth(b) === 0 ? 9 : 1 + (top - depth(b)) + (i % 3) * 0.2 }));
  }
  get empty(): boolean { return this.bits.length === 0; }
  /** Весь предмет живой и без костей-частей. */
  get count(): number { return this.bits.length; }

  /** Сорвать первые части: доля share от всех, 1 — все до последней. Возвращает отлетевшие куски в мире. */
  tear(share: number): Chunk[] {
    const out: Chunk[] = [], most = this.alone ? this.bits.filter((b) => b.rank < 9).length : this.bits.length, want = share >= 1 ? this.bits.length : Math.min(most, Math.ceil(this.bits.length * share));
    for (const b of this.bits.slice(0, want)) {
      if (this.off.has(b)) continue;
      b.node.updateWorldMatrix(true, true);
      if (b.solid && !this.sunk(b.node)) { const k = b.mesh ? this.limb(b) : grab(b.node); if (k) out.push(k); }
      this.hide(b);
    }
    return out;
  }
  /** Кость уже исчезла вместе с той, на которой держалась. */
  private sunk(o: THREE.Object3D): boolean { for (const b of this.off.keys()) for (let p = o.parent; p; p = p.parent) if (p === b.node) return true; return false; }
  private hide(b: Bit): void {
    const masks: number[] = [];
    if (b.bone < 0) b.node.traverse((o) => { masks.push(o.layers.mask); o.layers.mask = 0; }); else b.node.scale.setScalar(NOWHERE);
    this.off.set(b, masks);
  }
  /** Анимация предмета могла вернуть масштаб: звать после неё. */
  hold(): void { for (const b of this.off.keys()) if (b.bone >= 0) b.node.scale.setScalar(NOWHERE); }
  restore(): void {
    for (const [b, masks] of this.off) if (b.bone < 0) { let i = 0; b.node.traverse((o) => { o.layers.mask = masks[i++]; }); } else b.node.scale.setScalar(1);
    this.off.clear();
  }

  /** Кость и всё, что на ней висит, одним куском. */
  private limb(b: Bit): Chunk | null {
    const { bones, boneInverses } = b.mesh!.skeleton, mine = new Set<number>(), out: number[] = [], idx: number[] = [];
    bones.forEach((x, i) => { for (let p: THREE.Object3D | null = x; p; p = p.parent) if (p === b.node) { mine.add(i); break; } });
    b.mesh!.parent!.traverse((o) => {
      const m = o as THREE.SkinnedMesh, g = m.geometry;
      if (!m.isSkinnedMesh || (m.material as THREE.Material).transparent) return;
      const W = g.getAttribute('skinIndex'), seat = new Map<number, number>(), I = g.index!;
      for (let t = 0; t < I.count; t += 3) {
        if (!mine.has(W.getX(I.getX(t)))) continue;
        for (let r = 0; r < 3; r++) {
          const j = I.getX(t + r); let s = seat.get(j);
          if (s === undefined) { s = out.length / STRIDE; seat.set(j, s); const w = W.getX(j); M.multiplyMatrices(bones[w].matrixWorld, boneInverses[w]); nm.getNormalMatrix(M); vertex(g, m.material as THREE.MeshStandardMaterial, j, M, nm, out); }
          idx.push(s);
        }
      }
    });
    return pack(out, idx);
  }
}

const tangible = (o: THREE.Object3D): boolean => { const m = o as THREE.Mesh, s = m.material as THREE.MeshStandardMaterial; return m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !!s.isMeshStandardMaterial && !s.transparent; };

function grab(root: THREE.Object3D): Chunk | null {
  const out: number[] = [], idx: number[] = [];
  root.traverse((o) => {
    if (!tangible(o) || !o.visible) return;
    const m = o as THREE.Mesh, g = m.geometry, base = out.length / STRIDE, I = g.index, count = I ? I.count : g.getAttribute('position').count;
    nm.getNormalMatrix(m.matrixWorld);
    for (let j = 0; j < g.getAttribute('position').count; j++) vertex(g, m.material as THREE.MeshStandardMaterial, j, m.matrixWorld, nm, out);
    for (let t = 0; t < count; t++) idx.push(base + (I ? I.getX(t) : t));
  });
  return pack(out, idx);
}

/** Вершина живой части: место в мире, цвет без света, матовость. Лампочки — погасшие. */
function vertex(g: THREE.BufferGeometry, m: THREE.MeshStandardMaterial, j: number, at: THREE.Matrix4, normal: THREE.Matrix3, out: number[]): void {
  const U = g.getAttribute('uv'), C = g.getAttribute('color'), S = g.getAttribute('aSurf'), G = g.getAttribute('aGlow'), pick = m.map && U ? sampler(m.map) : null;
  v.fromBufferAttribute(g.getAttribute('position'), j).applyMatrix4(at); n.fromBufferAttribute(g.getAttribute('normal'), j).applyMatrix3(normal).normalize();
  if (pick) pick(U.getX(j), U.getY(j), c); else c.setRGB(m.map ? 0.3 : 1, m.map ? 0.32 : 1, m.map ? 0.4 : 1);
  c.multiply(m.color);
  if (C && m.vertexColors) { c.r *= C.getX(j); c.g *= C.getY(j); c.b *= C.getZ(j); }
  if (G && G.getX(j) + G.getY(j) + G.getZ(j) > 0) { const top = Math.max(1, G.getX(j), G.getY(j), G.getZ(j)); c.setRGB(G.getX(j) / top, G.getY(j) / top, G.getZ(j) / top).lerp(DARK, 0.62); }
  out.push(v.x, v.y, v.z, n.x, n.y, n.z, c.r, c.g, c.b, S ? S.getX(j) : m.roughness, S ? S.getY(j) : m.metalness, 0, 0);
}

function pack(out: number[], idx: number[]): Chunk | null {
  if (!idx.length) return null;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], verts = Float32Array.from(out);
  for (let o = 0; o < verts.length; o += STRIDE) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], verts[o + k]); hi[k] = Math.max(hi[k], verts[o + k]); }
  const x = (lo[0] + hi[0]) / 2, y = (lo[1] + hi[1]) / 2, z = (lo[2] + hi[2]) / 2;
  if (!(hi[0] - lo[0] < 50)) return null; // часть уже спрятана нулевым масштабом
  for (let o = 0; o < verts.length; o += STRIDE) { verts[o] -= x; verts[o + 1] -= y; verts[o + 2] -= z; }
  return { x, y, z, hx: (hi[0] - lo[0]) / 2, hy: (hi[1] - lo[1]) / 2, hz: (hi[2] - lo[2]) / 2, verts, faces: [{ skin: 0, idx: Uint32Array.from(idx) }] };
}
