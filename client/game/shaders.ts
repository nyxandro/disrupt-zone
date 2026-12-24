/**
 * Заблаговременная сборка шейдеров. Three собирает программу при первом показе предмета и тут же ждёт видеокарту — по 80–200 мс на каждую.
 * Здесь все программы отдаются разом: видеокарта собирает их в несколько потоков, а игра тем временем строит остальное.
 */
import * as THREE from 'three';

/** isReady есть у three, но забыт в описании типов. */
type Program = NonNullable<THREE.WebGLRenderer['info']['programs']>[number] & { isReady?(): boolean };
interface Cast { material: THREE.Material; object: THREE.Object3D }

/** Подставное дерево для gl.compile: ему нужен только обход. Ничего из сцены не перевешивается. */
const flat = (list: THREE.Object3D[]) => ({ traverse: (f: (o: THREE.Object3D) => void) => list.forEach(f), traverseVisible: () => {} }) as unknown as THREE.Object3D;
/** Видимая часть дерева. Лампы compile возьмёт из самой сцены. */
export function visible(scene: THREE.Scene): THREE.Object3D {
  const list: THREE.Object3D[] = [];
  scene.traverseVisible((o) => { list.push(o); });
  return flat(list);
}

export class Shaders {
  private readonly kept = new WeakSet<Program>();
  /** Материалы теней, по одному на каждую разновидность: живут вечно, чтобы их программы не выбрасывались. */
  private readonly depth = new Map<string, THREE.Material>();

  constructor(private readonly gl: THREE.WebGLRenderer) {}

  /**
   * Заказать программы для root и всего под ним, включая невидимое. Лампы берутся из scene, target — куда она рисуется на самом деле:
   * от них зависит программа.
   */
  order(scene: THREE.Scene, camera: THREE.Camera, target: THREE.WebGLRenderTarget | null, root: THREE.Object3D = scene): void {
    const { gl } = this;
    gl.setRenderTarget(target);
    gl.compile(root, camera, scene);
    gl.setRenderTarget(null);
    this.keep();
  }

  /** Программы теней three наружу не отдаёт: подсматриваем, чем он собрался рисовать карту теней, и заказываем то же самое. Предметы должны быть видимы. */
  orderShadows(scene: THREE.Scene, camera: THREE.Camera): void {
    const { gl } = this, suns: THREE.DirectionalLight[] = [];
    scene.traverseVisible((o) => { const l = o as THREE.DirectionalLight; if (l.isDirectionalLight && l.castShadow) suns.push(l); });
    if (!gl.shadowMap.enabled || !suns.length) return;
    scene.updateMatrixWorld();
    const fresh: Cast[] = [], draw = gl.renderBufferDirect, fog = scene.fog;
    gl.renderBufferDirect = (_camera, _scene, _geometry, material, object) => {
      const m = material as THREE.MeshDepthMaterial, o = object as THREE.InstancedMesh & THREE.SkinnedMesh;
      const key = [m.isMeshDepthMaterial ? '' : m.uuid, m.side, !!m.map, m.alphaTest > 0, !!m.alphaMap, !!o.isInstancedMesh, !!o.instanceColor, !!o.isSkinnedMesh].join();
      if (this.depth.has(key)) return;
      // Материал теней один на всех и меняется от предмета к предмету, поэтому запоминаем снимок.
      const own = m.isMeshDepthMaterial ? m.clone() : m;
      this.depth.set(key, own); fresh.push({ material: own, object: o });
    };
    try { for (const s of suns) s.shadow.needsUpdate = true; gl.shadowMap.render(suns, scene, camera); } finally { gl.renderBufferDirect = draw; }
    for (const s of suns) s.shadow.needsUpdate = true;
    if (!fresh.length) return;
    // Карта теней рисуется без тумана и в свой буфер.
    scene.fog = null; gl.setRenderTarget(suns[0].shadow.map as THREE.WebGLRenderTarget | null);
    gl.compile(flat(fresh.map(({ material, object }) => Object.create(object, { material: { value: material } }) as THREE.Object3D)), camera, scene);
    gl.setRenderTarget(null); scene.fog = fog;
    this.keep();
  }

  /** Готово ли всё видимое под root: можно ли его рисовать, не заставляя страницу ждать. */
  readyFor(root: THREE.Object3D): boolean {
    let ok = true;
    root.traverseVisible((o) => {
      const { material } = o as THREE.Mesh;
      for (const m of ok && material ? (Array.isArray(material) ? material : [material]) : []) {
        const { currentProgram } = this.gl.properties.get(m) as { currentProgram?: Program };
        if (currentProgram && !currentProgram.isReady!()) ok = false;
      }
    });
    return ok;
  }

  /** Доля собранных программ, 0..1. */
  get ready(): number {
    const list = this.gl.info.programs ?? [];
    let n = 0;
    for (const p of list as Program[]) if (p.isReady!()) n++;
    return list.length ? n / list.length : 1;
  }

  /**
   * Не выбрасывать собранное при смене карты: почти всё пригодится на следующей. Разновидностей конечное число, поэтому запас не растёт.
   * Программы с собственным текстом three узнаёт по номеру, который меняется, — их хранить бесполезно.
   */
  keep(): void {
    for (const p of this.gl.info.programs ?? []) if (!this.kept.has(p) && !/^\d+,\d+/.test(p.cacheKey)) { p.usedTimes++; this.kept.add(p); }
  }

  /** Дождаться, пока видеокарта выполнит всё отправленное: иначе первые кадры боя встанут за очередью загрузки текстур. */
  async settle(): Promise<void> {
    const c = this.gl.getContext() as WebGL2RenderingContext, sync = c.fenceSync(c.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) return;
    c.flush();
    while (!c.isContextLost()) {
      const s = c.clientWaitSync(sync, 0, 0);
      if (s !== c.TIMEOUT_EXPIRED) break;
      await pause(8);
    }
    c.deleteSync(sync);
  }
}

export const pause = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms));
