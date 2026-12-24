import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { Quality } from '../contracts';
import { Shaders, visible } from './shaders';
import { Uploader } from './upload';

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
  private quality: Quality = 'medium';
  private scale = 1;
  private slow = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    // Проверка каждого шейдера заставляет ждать видеокарту; в собранной игре она ни к чему.
    this.gl.debug.checkShaderErrors = import.meta.env.DEV;
    this.shaders = new Shaders(this.gl); this.uploader = new Uploader(this.gl);
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1.05;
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
    this.quality = q; this.scale = 1; this.slow = 0;
    if (this.composer) { for (const p of this.composer.passes) p.dispose(); this.composer.dispose(); this.composer = null; }
    this.gl.shadowMap.enabled = q !== 'low';
    if (q === 'high') {
      const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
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
    const ratio = Math.min(devicePixelRatio, max) * this.scale;
    this.gl.setPixelRatio(ratio);
    this.gl.setSize(w, h, false);
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(w, h);
    this.camera.aspect = this.frontCamera.aspect = w / h;
    this.camera.updateProjectionMatrix(); this.frontCamera.updateProjectionMatrix();
  }

  /**
   * Если видеокарта стабильно не тянет, понемногу снижаем чёткость картинки: частота кадров в бою важнее.
   * Обратно не поднимаем, чтобы картинка не «дышала»; сбрасывает смена качества в настройках.
   */
  adapt(dt: number) {
    if (dt > 0.09 || document.hidden) return;
    this.slow = dt > 0.0215 ? this.slow + dt : Math.max(0, this.slow - dt * 2);
    if (this.slow < 2.5 || this.scale <= 0.6) return;
    this.slow = 0; this.scale = Math.max(0.6, this.scale - 0.12);
    this.resize();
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
    if (this.composer) { this.composer.render(); return; }
    this.gl.autoClear = true;
    this.gl.render(this.scene, this.camera);
    this.gl.autoClear = false;
    this.gl.clearDepth();
    this.gl.render(this.front, this.frontCamera);
  }
}
