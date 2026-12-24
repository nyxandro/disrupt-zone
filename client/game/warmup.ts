import * as THREE from 'three';
import { HEROES } from '../../shared/heroes';
import { WEAPONS } from '../../shared/weapons';
import { PROJECTILES, type ProjectileKind } from '../../shared/sim/projectile';
import { buildProjectileModel, buildWeaponModel } from '../weapons/models';
import type { Parts } from './parts';

/** Образцы живут всё время: вместе с последним материалом three выбросил бы и собранный шейдер. */
let samples: THREE.Group | null = null;

function buildSamples(parts: Parts): THREE.Group {
  const g = new THREE.Group();
  for (const h of HEROES) {
    const c = parts.createCharacter(h.id, (h.id % 2) as 0 | 1);
    c.rig.setGhost(h.id > 3); c.rig.setSoak(0.5, 0.5);
    g.add(c.rig.root);
  }
  for (const w of WEAPONS) g.add(buildWeaponModel(w.id, 0).root);
  for (const k of Object.keys(PROJECTILES) as ProjectileKind[]) g.add(buildProjectileModel(k).object);
  return g;
}

/**
 * Шейдеры собираются при первом показе предмета, и каждый такой показ — рывок.
 * Рисуем один кадр, в котором видно всё сразу, под экраном загрузки.
 */
export function warmUp(parts: Parts): void {
  const { renderer, vm } = parts;
  samples ??= buildSamples(parts);
  vm.setHero(0, 0);
  renderer.scene.add(samples);
  const touched: { o: THREE.Object3D; visible: boolean; culled: boolean }[] = [];
  for (const scene of [renderer.scene, renderer.front]) scene.traverse((o) => {
    touched.push({ o, visible: o.visible, culled: o.frustumCulled });
    o.visible = true; o.frustumCulled = false;
    const light = o as THREE.DirectionalLight;
    if (light.isDirectionalLight && light.castShadow) light.shadow.needsUpdate = true;
  });
  renderer.draw();
  for (const t of touched) { t.o.visible = t.visible; t.o.frustumCulled = t.culled; }
  renderer.scene.remove(samples);
}
