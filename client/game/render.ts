import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { Quality } from '../contracts';
import { Meter, Tuner, type Verdict } from './adapt';
import { Shaders, visible } from './shaders';
import { Uploader } from './upload';
import { WetGlass } from './wetglass';

/** Выдержка: насколько светел кадр. */
export const EXPOSURE = 1.05;

/**
 * Две сцены: мир и передний план (руки с оружием или витрина меню).
 * Передний план рисуется поверх с чистой глубиной, поэтому ствол не втыкается в стены.
 */
export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  readonly shaders: Shaders;
  private readonly uploader: Uploader;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(80, 1, 0.05, 260);
  readonly front = new THREE.Scene();
  readonly frontCamera = new THREE.PerspectiveCamera(72, 1, 0.02, 40);
  private composer: EffectComposer | null = null;
  private readonly probe = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial());
  /** Вода на стекле: рисуется последней, поверх готового кадра. */
  readonly glass = new WetGlass();
  /** Сколько кадров в секунду на самом деле. */
  readonly pace = new Meter();
  private readonly tuner = new Tuner();
  private quality: Quality = 'medium';

  constructor(canvas: HTMLCanvasElement) {
    // Трафарет (стенсил) нужен контурам прохождения: client/story/outline.ts. На дедматч он не влияет.
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
    // Проверка каждого шейдера заставляет ждать видеокарту; в собранной игре она ни к чему.
    this.gl.debug.checkShaderErrors = import.meta.env.DEV;
    this.shaders = new Shaders(this.gl); this.uploader = new Uploader(this.gl);
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = EXPOSURE;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    const pm = new THREE.PMREMGenerator(this.gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.scene.environment = env; this.scene.environmentIntensity = 0.45;
    this.front.environment = env; this.front.environmentIntensity = 0.6;
    this.front.add(this.frontCamera, new THREE.HemisphereLight('#e6eeff', '#6b4a3a', 0.9));
    const key = new THREE.DirectionalLight('#fff1da', 2);
    key.position.set(1.5, 3, 2);
    // Свет привязан к камере: руки освещены одинаково, куда бы ни смотрел игрок.
    this.frontCamera.add(key, key.target);
    key.target.position.set(0, 0, -1);
    this.scene.add(this.camera);
    // Туман нулевой густоты: на половине уровней он настоящий, а с ним у каждого материала другой шейдер. Пусть будет всегда — тогда шейдеры общие.
    this.scene.fog = new THREE.FogExp2('#000000', 0);
    addEventListener('resize', () => this.resize());
    this.setQuality('medium');
  }

  setQuality(q: Quality) {
    this.quality = q; this.tuner.reset(); this.glass.off = false;
    if (this.composer) { for (const p of this.composer.passes) p.dispose(); this.composer.dispose(); this.composer = null; }
    this.gl.shadowMap.enabled = q !== 'low';
    if (q === 'high') {
      // Глубина и трафарет нужны только внутри прохода. Сводить их из четырёх проб в одну, как three делает сам, незачем: трафарет в Windows сводится 140 мс на кадр.
      const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4, stencilBuffer: true, resolveDepthBuffer: false, resolveStencilBuffer: false });
      const c = new EffectComposer(this.gl, target);
      c.addPass(new RenderPass(this.scene, this.camera));
      const front = new RenderPass(this.front, this.frontCamera);
      front.clear = false; front.clearDepth = true;
      c.addPass(front);
      c.addPass(new UnrealBloomPass(new THREE.Vector2(2, 2), 0.24, 0.5, 1.4));
      c.addPass(new OutputPass());
      this.composer = c;
    }
    this.resize();
  }

  resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    const max = this.quality === 'low' ? 1 : 1.5;
    const ratio = Math.min(devicePixelRatio, max) * this.tuner.scale;
    this.gl.setPixelRatio(ratio);
    this.gl.setSize(w, h, false);
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(w, h);
    this.camera.aspect = this.frontCamera.aspect = w / h;
    this.camera.updateProjectionMatrix(); this.frontCamera.updateProjectionMatrix();
  }

  /** Кадр сперва рисуется в свой буфер, а краски проявляет последний проход: так на «высоком». */
  get chained(): boolean { return this.composer !== null; }
  /** Доля полной чёткости, которую автокачество оставило сейчас, 0.6..1. */
  get sharpness(): number { return this.tuner.scale; }
  /** Облегчённый режим для слабых компьютеров: эффекты и мир экономят, вода не искажает картинку. */
  get light(): boolean { return this.tuner.light; }
  /** Начался новый бой: звать под экраном загрузки, чёткость может подняться. */
  begin(): void { this.retune(() => this.tuner.begin()); }
  /** Кадр боя длиной sec на самом деле; judge — показателен ли он. Правило — в adapt.ts. */
  adapt(sec: number, judge: boolean): Verdict | null {
    if (!judge) { this.tuner.pause(); return null; }
    return this.retune(() => this.tuner.frame(sec));
  }
  private retune<T>(turn: () => T): T {
    const was = this.tuner.scale, out = turn();
    this.glass.off = this.tuner.light;
    // Новый размер пересоздаёт буферы экрана, поэтому только при настоящей перемене.
    if (this.tuner.scale !== was) this.resize();
    return out;
  }

  /** Заказать видеокарте шейдеры обеих сцен или одного предмета, который ещё не в мире; near — он из переднего плана. */
  order(root?: THREE.Object3D, near = false) {
    const target = this.composer?.renderTarget1 ?? null;
    if (!root || !near) this.shaders.order(this.scene, this.camera, target, root);
    if (!root || near) this.shaders.order(this.front, this.frontCamera, target, root);
  }
  /** То же, но только для видимого: спрятанное подождёт. */
  orderVisible() {
    const target = this.composer?.renderTarget1 ?? null;
    this.shaders.order(this.scene, this.camera, target, visible(this.scene)); this.shaders.order(this.front, this.frontCamera, target, visible(this.front));
  }
  /** Залить рисунки в память видеокарты прямо сейчас: она делает это сама, пока страница строит остальное. Только между кадрами. */
  upload(root?: THREE.Object3D) { for (const o of root ? [root] : [this.scene, this.front]) this.uploader.upload(o); }
  /** Освободить видеопамять от рисунков, которых сейчас нет ни в одной из сцен. */
  trim() { this.uploader.trim([this.scene, this.front]); }
  /** Приготовить карту отражений нового мира. Three считает её при первом же блестящем предмете и ждёт видеокарту, поэтому — раньше, чем той задали работы. */
  prime() { this.shaders.order(this.scene, this.camera, null, this.probe); }
  orderShadows() { this.shaders.orderShadows(this.scene, this.camera); }
  /** Нарисовать кадр в уголок экрана: всё показанное попадает в память видеокарты, а красить почти нечего. */
  touch() {
    const { gl } = this, size = gl.getSize(new THREE.Vector2());
    if (this.composer) { this.composer.render(); return; }
    gl.setViewport(0, 0, 8, 8);
    this.draw();
    gl.setViewport(0, 0, size.x, size.y);
  }

  draw() {
    const { gl } = this;
    if (this.composer) this.composer.render();
    else {
      gl.autoClear = true;
      gl.render(this.scene, this.camera);
      gl.autoClear = false;
      gl.clearDepth();
      gl.render(this.front, this.frontCamera);
    }
    this.glass.draw(gl);
  }
  /** Собрать под экраном загрузки то, что в бою появится внезапно. Звать сразу после draw(). */
  rehearse() { this.glass.rehearse(this.gl); }
}
