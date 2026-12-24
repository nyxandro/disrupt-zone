import * as THREE from 'three';
import type { TeamId } from '../../shared/config';
import type { HeroId } from '../../shared/heroes';
import { TAUNTS } from '../../shared/taunts';
import { WEAPONS } from '../../shared/weapons';
import type { CharacterFrame, CharacterView } from '../contracts';
import type { Parts } from './parts';

/** Фон главного меню: облёт офиса и выбранный герой, который не может стоять спокойно. */
export class MenuScene {
  private path!: THREE.CatmullRomCurve3;
  private hero: CharacterView | null = null;
  private heroId = -1;
  /** Видеокарта ещё собирает шейдер героя: показать его сейчас — значит заморозить страницу. */
  private waits = false;
  private t = 0;
  private tauntAt = 2.5;
  private tauntStart = 0;
  private weaponAt = 7;
  private readonly at = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private readonly f: CharacterFrame = {
    x: 0, y: 0, z: 0, yaw: Math.PI, pitch: 0, vx: 0, vy: 0, vz: 0, grounded: true, crouch: false, alive: true, weapon: 0,
    firing: false, peeing: false, zoom: false, reload: -1, draw: -1, taunt: 0, tauntTime: 0,
    pee: 0, wet: 0, tilt: false, blind: false, boost: false, slow: false, shield: false, frozen: false,
  };

  constructor(private readonly parts: Parts) { this.follow(); }

  /** Облёт строится по точкам текущей арены. */
  follow() {
    const { parts } = this;
    this.path = new THREE.CatmullRomCurve3(parts.world.map.menuPath.map((p) => new THREE.Vector3(...p)), true, 'centripetal');
  }

  setHero(id: number) {
    if (id === this.heroId) return;
    this.drop();
    this.heroId = id;
    this.hero = this.parts.createCharacter(id as HeroId, (id % 2) as TeamId);
    const { root } = this.hero.rig, { renderer } = this.parts;
    renderer.front.add(root);
    renderer.upload(root); renderer.order(root, true);
    this.waits = true;
  }

  frame(dt: number) {
    this.t += dt;
    const { renderer, worldView, fx, audio } = this.parts;
    const u = (this.t / 75) % 1;
    this.path.getPointAt(u, this.at);
    this.path.getPointAt((u + 0.035) % 1, this.ahead);
    renderer.camera.position.copy(this.at);
    renderer.camera.lookAt(this.ahead);
    if (renderer.camera.fov !== 70) { renderer.camera.fov = 70; renderer.camera.updateProjectionMatrix(); }

    if (renderer.frontCamera.fov !== 72) { renderer.frontCamera.fov = 72; renderer.frontCamera.updateProjectionMatrix(); }
    renderer.frontCamera.position.set(0, 0, 0);
    renderer.frontCamera.quaternion.identity();
    const f = this.f;
    if (this.hero) {
      const { root } = this.hero.rig;
      if (this.waits) { root.visible = true; this.waits = !renderer.shaders.readyFor(root); root.visible = !this.waits; }
      // Новый герой сразу что-нибудь отмочит.
      if (this.waits) { f.taunt = 0; this.tauntAt = this.t + 0.7; }
      f.y = -1.32; f.z = -3.5;
      // Середина свободного места справа от панели меню.
      const half = Math.tan((renderer.frontCamera.fov * Math.PI) / 360) * -f.z * renderer.frontCamera.aspect;
      f.x = half * (innerWidth > 1500 ? 0.55 : 0.63);
      f.yaw = Math.PI - 0.32 + Math.sin(this.t * 0.4) * 0.22;
      if (f.taunt) {
        f.tauntTime = this.t - this.tauntStart;
        if (f.tauntTime * 60 >= TAUNTS[f.taunt - 1].ticks) { f.taunt = 0; this.tauntAt = this.t + 4 + Math.random() * 4; }
      } else if (this.t > this.tauntAt) { f.taunt = 1 + Math.floor(Math.random() * TAUNTS.length); f.tauntTime = 0; this.tauntStart = this.t; }
      if (this.t > this.weaponAt && !f.taunt) { this.weaponAt = this.t + 6; f.weapon = (f.weapon + 1) % WEAPONS.length; }
      this.hero.update(dt, this.t, f);
    }
    worldView.update(dt, this.t, renderer.camera);
    fx.update(dt, this.t, renderer.camera);
    audio.update(dt);
  }

  drop() {
    if (!this.hero) return;
    this.parts.renderer.front.remove(this.hero.rig.root);
    this.hero.dispose();
    this.hero = null; this.heroId = -1;
  }
}
