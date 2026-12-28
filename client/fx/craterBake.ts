/**
 * Слепки выбоин. Глубину и наклон дна видеокарта считает один раз, когда место раскрошилось, и кладёт в общую текстуру:
 * в кадре остаётся достать готовое.
 */
import * as THREE from 'three';
import { BAKE, REACH } from './craterForm';

/** Сторона общей текстуры и её клеток, точек. Клетка целиком отдаётся слепкам одного размера. */
const SIDE = 4096, CELL = 512, SIZES = [128, 256, 512] as const;
/** Сколько метров стены приходится на точку слепка: мельче — чётче вблизи. */
const PITCH = 0.0038;
/** Когда свободных клеток меньше, новые слепки делаем не крупнее четверти клетки: лучше чуть мягче, чем стереть старую яму. */
const TIGHT = 16;

export interface Print { x: number; y: number; z: number; r: number; family: number; level: number; seed: number; flags: number; cell: readonly [number, number]; axis: number; plane: number }
export interface Tile { readonly x: number; readonly y: number; readonly size: number; readonly block: number; print: Print | null }

export class CraterAtlas {
  private readonly target = new THREE.WebGLRenderTarget(SIDE, SIDE, { count: 2, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  private readonly blocks: { size: number; busy: number }[] = Array.from({ length: (SIDE / CELL) ** 2 }, () => ({ size: 0, busy: 0 }));
  private readonly tiles = new Set<Tile>();
  private readonly fresh = new Set<Tile>();
  private readonly material: THREE.RawShaderMaterial;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.Camera();
  /** Пустышка для сцены: по ней программа слепков собирается под экраном загрузки вместе с остальными. */
  readonly herald: THREE.Mesh;
  private owner: THREE.WebGLRenderer | null = null;

  constructor(noise: THREE.IUniform) {
    this.material = new THREE.RawShaderMaterial({ name: 'fx-crater-bake', glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...BAKE,
      uniforms: { uNoise: noise, uCells: { value: 9 }, uProbes: { value: 8 }, vC: { value: new THREE.Vector4() }, vK: { value: new THREE.Vector4() }, vS: { value: new THREE.Vector4() }, vNw: { value: new THREE.Vector3() }, uPlane: { value: 0 }, uSize: { value: 1 } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const sheet = new THREE.Mesh(g, this.material); sheet.frustumCulled = false; this.scene.add(sheet);
    this.scene.matrixWorldAutoUpdate = false;
    this.herald = new THREE.Mesh(new THREE.BufferGeometry(), this.material); this.herald.name = 'crater-bake'; this.herald.visible = false;
  }
  /** Глубина с наклоном и слои с краем: описаны у программы слепка. */
  get textures(): THREE.Texture[] { return this.target.textures; }

  /** Место под слепок выбоины радиусом r; null — всё занято. */
  take(r: number): Tile | null {
    const need = (2 * REACH * r) / PITCH, tight = this.blocks.filter((b) => !b.busy).length <= TIGHT, size = SIZES.find((s) => s >= need || (tight && s === 256)) ?? CELL;
    const n = CELL / size, all = 2 ** (n * n) - 1, fits = (b: { size: number; busy: number }) => b.size === size && b.busy !== 0 && b.busy !== all;
    let k = this.blocks.findIndex(fits); if (k < 0) k = this.blocks.findIndex((b) => b.busy === 0);
    if (k < 0) return null;
    const b = this.blocks[k]; b.size = size;
    let i = 0; while (b.busy & (1 << i)) i++;
    b.busy |= 1 << i;
    const row = SIDE / CELL, t: Tile = { x: (k % row) * CELL + (i % n) * size, y: Math.floor(k / row) * CELL + Math.floor(i / n) * size, size, block: k, print: null };
    this.tiles.add(t);
    return t;
  }
  give(t: Tile): void {
    if (!this.tiles.delete(t)) return;
    const n = CELL / t.size;
    this.blocks[t.block].busy &= ~(1 << (((t.y % CELL) / t.size) * n + (t.x % CELL) / t.size)); this.fresh.delete(t);
  }
  order(t: Tile, print: Print): void { t.print = print; this.fresh.add(t); }
  /** Угол и сторона слепка в долях текстуры. */
  place(t: Tile): [number, number, number] { return [t.x / SIDE, t.y / SIDE, t.size / SIDE]; }

  private renew(): void { for (const t of this.tiles) if (t.print) this.fresh.add(t); }

  /** Снять заказанные слепки. Звать прямо перед показом выбоин. */
  bake(gl: THREE.WebGLRenderer): void {
    const first = this.owner !== gl;
    if (first) {
      this.owner = gl;
      // Видеокарта сбросила память (сон ноутбука, сбой драйвера): слепки пропали, снимаем заново.
      gl.domElement.addEventListener('webglcontextrestored', () => this.renew());
      this.renew();
    }
    if (!this.fresh.size && !first) return;
    const was = gl.getRenderTarget(), face = gl.getActiveCubeFace(), mip = gl.getActiveMipmapLevel(), clear = gl.autoClear, shadows = gl.shadowMap.autoUpdate, u = this.material.uniforms, { target } = this;
    gl.autoClear = false; gl.shadowMap.autoUpdate = false; target.scissorTest = true;
    const shoot = (x: number, y: number, size: number) => { target.viewport.set(x, y, size, size); target.scissor.copy(target.viewport); gl.setRenderTarget(target); gl.render(this.scene, this.camera); };
    // Первый раз — под экраном загрузки и вхолостую: память под текстуру и сама программа займутся сейчас, а не при первом попадании.
    if (first) shoot(0, 0, SIZES[0]);
    for (const t of this.fresh) {
      const p = t.print!;
      u.vC.value.set(p.x, p.y, p.z, p.r); u.vK.value.set(p.family, p.level, p.seed, p.flags); u.vS.value.set(p.cell[0], p.cell[1], 0, 0); u.vNw.value.set(0, 0, 0).setComponent(p.axis, 1); u.uPlane.value = p.plane; u.uSize.value = t.size;
      shoot(t.x, t.y, t.size);
    }
    this.fresh.clear();
    gl.autoClear = clear; gl.shadowMap.autoUpdate = shadows; gl.setRenderTarget(was, face, mip);
  }
}
