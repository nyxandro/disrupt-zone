/** Реквизит в руках: стакан с мелочью, патрон-выдумка, шприц термопасты, кружка и капча перед броском. */
import * as THREE from 'three';
import { PALETTE as C } from '../../gfx/kit';
import { forged, FX, METAL, part } from '../models/forge';
import { captchaMesh, mugMesh } from '../models/projectiles';

const UP = { rx: Math.PI / 2 } as const;
export type ItemName = 'cup' | 'shell' | 'paste' | 'mug' | 'captcha';

export function buildItems(): Record<ItemName, THREE.Object3D> {
  return {
    // Стакан стоит по оси Y, горлышко сверху
    cup: part(forged('vm/cup', (f) => {
      f.lathe([[0.002, 0.062], [0.029, 0.062], [0.039, -0.05], [0.041, -0.056], [0.036, -0.054], [0.034, -0.036]], '#fff3df', 0, 0, 0, { ...UP, rough: 0.8 }, 16);
      f.lathe([[0.0335, 0.03], [0.0372, -0.018]], '#ff6b35', 0, 0, 0, { ...UP, rough: 0.8 }, 16);
      f.decal('pay', 0.05, 0.03, '#ff6b35', 0, 0.0, 0.0385, { rx: 0.06 }); f.decal('pay', 0.05, 0.03, '#ff6b35', 0, 0.0, -0.0385, { ry: Math.PI, rx: 0.06 });
      for (let i = 0; i < 6; i++) f.add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.006, 8), '#ffc21f', Math.cos(i * 2.1) * 0.016, 0.046 + (i % 3) * 0.006, Math.sin(i * 2.1) * 0.016, { rx: 0.5 * Math.sin(i * 3), rz: 0.6 * Math.cos(i * 5), glow: 0.6, rough: 0.3, metal: 0.4 });
    })),
    shell: part(forged('vm/shell', (f) => {
      f.drum(0.0135, 0.046, '#fff', 0, 0, 0, { glow: FX.rainbow + 1.2, phase: (p) => p.z * 12 }, 12);
      f.drum(0.0148, 0.016, '#ffc531', 0, 0, 0.026, METAL, 12);
      f.ball(0.0125, '#7cff5b', 0, 0, -0.022, { glow: 1.2 }, 8);
    })),
    paste: part(forged('vm/paste', (f) => {
      // Шприц лежит вдоль −Z: носик вперёд, поршень к себе
      f.drum(0.014, 0.075, '#dfe6f2', 0, 0, -0.03, { rough: 0.15 }, 12); f.drum(0.0115, 0.05, '#8f9bb0', 0, 0, -0.036, { rough: 0.2 }, 10);
      f.cone(0.009, 0.003, 0.03, '#f4f7fa', 0, 0, -0.082, {}, 8, 0.0005); f.ring(0.024, 0.01, 0.006, '#dfe6f2', 0, 0, 0.008, {}, 12);
      f.rod(0.0055, 0.05, '#dfe6f2', 0, 0, 0.03, {}, 7); f.drum(0.014, 0.005, C.red, 0, 0, 0.055, {}, 10); f.ring(0.0148, 0.012, 0.022, '#76e600', 0, 0, -0.03, { glow: 0.3 }, 12);
    })),
    mug: mugMesh(), captcha: captchaMesh(),
  };
}
