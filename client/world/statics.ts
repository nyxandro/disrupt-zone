/**
 * Склейка неподвижного. Меши раскладываются по сведённым материалам и кускам карты в общие буферы,
 * подвижное (userData.dynamic) остаётся отдельными узлами на своих местах.
 * Для каждого предмета карты помним, какие отрезки буферов его: по ним его можно спрятать, вернуть и расколоть.
 */
import * as THREE from 'three';
import type { Baker } from './bake';
import type { ChunkOf } from './blocks';
import { Folder, type Fold } from './fold';

/** Свет в точке по шести направлениям: предмет в неоновой серверной окрашивается как стены вокруг него. */
export class LightCube {
  readonly c = Array.from({ length: 6 }, () => new THREE.Color(1, 1, 1));
  constructor(baker?: Baker, box?: THREE.Box3) {
    if (!baker || !box) return;
    const m = box.getCenter(new THREE.Vector3()), pad = 0.05;
    baker.sample(box.max.x + pad, m.y, m.z, 1, 0, 0, this.c[0]); baker.sample(box.min.x - pad, m.y, m.z, -1, 0, 0, this.c[1]);
    baker.sample(m.x, box.max.y + pad, m.z, 0, 1, 0, this.c[2]); baker.sample(m.x, Math.max(0.02, box.min.y), m.z, 0, -1, 0, this.c[3]);
    baker.sample(m.x, m.y, box.max.z + pad, 0, 0, 1, this.c[4]); baker.sample(m.x, m.y, box.min.z - pad, 0, 0, -1, this.c[5]);
    // Полная чернота у вплотную стоящих предметов читается дырой.
    for (const c of this.c) { const l = Math.max(c.r, c.g, c.b); if (l < 0.45) c.multiplyScalar(0.45 / Math.max(l, 0.01)); }
  }
  at(nx: number, ny: number, nz: number, out: Float32Array, o: number) {
    const x = this.c[nx > 0 ? 0 : 1], y = this.c[ny > 0 ? 2 : 3], z = this.c[nz > 0 ? 4 : 5];
    const a = nx * nx, b = ny * ny, c = nz * nz;
    out[o] = x.r * a + y.r * b + z.r * c; out[o + 1] = x.g * a + y.g * b + z.g * c; out[o + 2] = x.b * a + y.b * b + z.b * c;
  }
}

interface Piece { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4; cube: LightCube; source: THREE.Material; shadow: boolean; owner: number; fold?: Fold }
/** Отрезок общего буфера, занятый предметом: вершины и индексы. from — сетка модели, из которой он скопирован: порядок вершин и треугольников тот же. */
export interface Span { geometry: THREE.BufferGeometry; from: THREE.BufferGeometry; source: THREE.Material; fold: Fold; v0: number; verts: number; i0: number; indices: number }
export interface Owned { cube: LightCube; spans: Span[] }
interface Pile { material: THREE.Material; pieces: Piece[]; indices: number }

export class StaticMerger {
  constructor(private readonly chunkOf: ChunkOf) {}

  private readonly pieces: Piece[] = [];
  private readonly identity = new LightCube();
  private folder: Folder | null = null;
  private readonly owned = new Map<number, Owned>();

  /** Забирает из дерева всё неподвижное. Возвращает true, если внутри остались живые узлы. owner — номер предмета карты. */
  add(root: THREE.Object3D, baker?: Baker, owner = -1): boolean {
    root.updateMatrixWorld(true);
    const cube = baker ? new LightCube(baker, new THREE.Box3().setFromObject(root)) : this.identity;
    if (owner >= 0) this.owned.set(owner, { cube, spans: [] });
    return this.strip(root, cube, owner);
  }
  /** Что от предмета лежит в общих буферах; полно после build. */
  of(owner: number): Owned {
    const o = this.owned.get(owner);
    if (!o) throw new Error(`STATIC_OWNER_UNKNOWN: предмета с номером ${owner} нет в склеенном мире`);
    return o;
  }
  /** Сведённый материал мира для посторонней сетки: те же текстуры и та же программа видеокарты. */
  skin(source: THREE.Material): Fold {
    if (!this.folder) throw new Error('STATIC_NOT_BUILT: материалы мира появляются только после склейки');
    return this.folder.fold(source);
  }

  private strip(o: THREE.Object3D, cube: LightCube, owner: number): boolean {
    if (o.userData.dynamic === true) return true;
    let kept = false;
    for (const c of [...o.children]) if (this.strip(c, cube, owner)) kept = true; else o.remove(c);
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return kept || !((o as THREE.Group).isGroup || o.type === 'Object3D');
    if (Array.isArray(mesh.material) || (mesh as THREE.InstancedMesh).isInstancedMesh || (mesh as THREE.SkinnedMesh).isSkinnedMesh) return true;
    if (o.visible) this.pieces.push({ geometry: mesh.geometry, source: mesh.material, matrix: mesh.matrixWorld.clone(), cube, shadow: mesh.castShadow && !mesh.material.transparent, owner });
    if (!kept) return false;
    // У неподвижного меша есть живые дети: оставляем пустой узел с тем же положением.
    const stub = new THREE.Object3D();
    stub.position.copy(o.position); stub.quaternion.copy(o.quaternion); stub.scale.copy(o.scale);
    for (const c of [...o.children]) stub.add(c);
    if (o.parent) { o.parent.add(stub); o.parent.remove(o); }
    return true;
  }

  /** Складывает общие меши в group и возвращает геометрию для карты теней. */
  build(group: THREE.Group): THREE.BufferGeometry {
    const folder = (this.folder = new Folder(this.pieces.map((p) => ({ material: p.source, geometry: p.geometry }))));
    const byMat = new Map<string, Map<number, Pile>>();
    for (const p of this.pieces) {
      p.fold = folder.fold(p.source);
      const m = p.fold.material, e = p.matrix.elements, chunk = this.chunkOf(e[12], e[14]);
      let piles = byMat.get(m.uuid); if (!piles) { piles = new Map(); byMat.set(m.uuid, piles); }
      let pile = piles.get(chunk); if (!pile) { pile = { material: m, pieces: [], indices: 0 }; piles.set(chunk, pile); }
      pile.pieces.push(p); pile.indices += indexCount(p.geometry);
    }
    for (const piles of byMat.values()) {
      const list = [...piles.values()], total = list.reduce((s, p) => s + p.indices, 0);
      // Кусками держим только тяжёлое: мелочь дешевле нарисовать целиком, чем лишними вызовами.
      const out = total < HEAVY ? [{ material: list[0].material, pieces: list.flatMap((p) => p.pieces) }] : list;
      for (const p of out) {
        const mesh = new THREE.Mesh(merge(p.pieces, true, this.owned), p.material);
        mesh.receiveShadow = !(p.material as THREE.MeshBasicMaterial).isMeshBasicMaterial; mesh.matrixAutoUpdate = false;
        group.add(mesh);
      }
    }
    return merge(this.pieces.filter((p) => p.shadow), false);
  }
  dispose() { this.folder?.dispose(); }
}

const HEAVY = 60000;
const indexCount = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count);

function merge(pieces: Piece[], full: boolean, owned?: Map<number, Owned>): THREE.BufferGeometry {
  let verts = 0, indices = 0;
  for (const p of pieces) { verts += p.geometry.getAttribute('position').count; indices += indexCount(p.geometry); }
  const pos = new Float32Array(verts * 3), idx = new Uint32Array(indices);
  const nor = full ? new Float32Array(verts * 3) : null, uv = full ? new Float32Array(verts * 2) : null, col = full ? new Float32Array(verts * 3) : null, surf = full ? new Float32Array(verts * 2) : null;
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  const g = new THREE.BufferGeometry();
  for (const { geometry, matrix, cube, fold, source, owner } of pieces) {
    const P = geometry.getAttribute('position'), N = geometry.getAttribute('normal'), U = geometry.getAttribute('uv');
    nm.getNormalMatrix(matrix);
    for (let i = 0; i < P.count; i++) {
      const a = (vo + i) * 3, b = (vo + i) * 2;
      v.fromBufferAttribute(P, i).applyMatrix4(matrix).toArray(pos, a);
      if (!full) continue;
      if (N) v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); else v.set(0, 1, 0);
      v.toArray(nor!, a);
      const f = fold!, t = f.tint;
      if (f.glow) col!.fill(1, a, a + 3); else cube.at(v.x, v.y, v.z, col!, a);
      if (t) { col![a] *= t.r; col![a + 1] *= t.g; col![a + 2] *= t.b; }
      surf![b] = f.rough; surf![b + 1] = f.metal;
      if (U) { uv![b] = f.uv ? f.uv[0] + U.getX(i) * f.uv[2] : U.getX(i); uv![b + 1] = f.uv ? f.uv[1] + U.getY(i) * f.uv[3] : U.getY(i); }
    }
    const ix = geometry.index, n = indexCount(geometry), mirrored = matrix.determinant() < 0;
    for (let i = 0; i < n; i += 3) {
      const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
      idx[io + i] = vo + a; idx[io + i + 1] = vo + (mirrored ? c : b); idx[io + i + 2] = vo + (mirrored ? b : c);
    }
    if (owned && owner >= 0) owned.get(owner)!.spans.push({ geometry: g, from: geometry, source, fold: fold!, v0: vo, verts: P.count, i0: io, indices: n });
    vo += P.count; io += n;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (full) {
    g.setAttribute('normal', new THREE.BufferAttribute(nor!, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv!, 2));
    g.setAttribute('color', new THREE.BufferAttribute(col!, 3)); g.setAttribute('surf', new THREE.BufferAttribute(surf!, 2));
  }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}
