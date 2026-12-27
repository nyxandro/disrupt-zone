/** Радужный шлейф за летящей клавиатурой: подсветка размазывается в воздухе, и размах видно целиком, а не одним кадром. */
import * as THREE from 'three';

/** Сколько прошлых положений помним, точек вдоль ребра и секунд до полного угасания. */
const PAST = 9, ACROSS = 5, LIFE = 0.11;
const HUES = ['#22d3ee', '#7cff5b', '#ffd23f', '#ff4fa3', '#a06bff'].map((c) => new THREE.Color(c));

export class Swoosh {
  readonly mesh: THREE.Mesh;
  private readonly pos: THREE.BufferAttribute; private readonly col: THREE.BufferAttribute;
  /** Возраст каждого следа; новейший — нулевой. */
  private readonly age = new Float32Array(PAST).fill(LIFE);
  constructor() {
    const g = new THREE.BufferGeometry(), n = PAST * ACROSS, idx: number[] = [];
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.col = new THREE.BufferAttribute(new Float32Array(n * 4), 4);
    for (let i = 0; i < n; i++) { const c = HUES[i % ACROSS]; this.col.setXYZW(i, c.r, c.g, c.b, 0); }
    for (let i = 0; i + 1 < PAST; i++) for (let j = 0; j + 1 < ACROSS; j++) { const a = i * ACROSS + j; idx.push(a, a + 1, a + ACROSS, a + 1, a + ACROSS + 1, a + ACROSS); }
    g.setAttribute('position', this.pos); g.setAttribute('color', this.col); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = -1;
  }
  /** Каждый кадр. edge — концы ребра, которое тянет след; null — удара нет, прежний след дотает. */
  update(dt: number, edge: readonly [THREE.Vector3, THREE.Vector3] | null) {
    const { pos, col, age } = this, p = pos.array as Float32Array, row = ACROSS * 3;
    if (!edge && age[0] >= LIFE) { this.mesh.visible = false; return; }
    // Первый кадр удара: все следы начинаются здесь, иначе лента протянется от прошлого
    const fresh = age[0] >= LIFE;
    p.copyWithin(row, 0, p.length - row); age.copyWithin(1, 0, PAST - 1);
    for (let i = 1; i < PAST; i++) age[i] += dt;
    if (edge) { for (let j = 0; j < ACROSS; j++) { const k = j / (ACROSS - 1), [a, b] = edge; pos.setXYZ(j, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k); } age[0] = 0; } else age[0] += dt;
    if (fresh) for (let i = 1; i < PAST; i++) p.copyWithin(i * row, 0, row);
    for (let i = 0; i < PAST; i++) { const k = Math.max(0, 1 - age[i] / LIFE); for (let j = 0; j < ACROSS; j++) col.setW(i * ACROSS + j, 0.5 * k * k); }
    pos.needsUpdate = col.needsUpdate = true; this.mesh.visible = true;
  }
}
