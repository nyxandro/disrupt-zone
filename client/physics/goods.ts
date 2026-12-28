/** Содержимое мебели и куски стен: книги, пельмени, папки, купюры, плитка, штукатурка. Устройство то же, что у обломков в shapes.ts. */
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture } from '../gfx/kit';
import type { DebrisDef } from './shapes';

/** Стены: квадратик плитки, чешуя штукатурки, обломок кирпича, льдинка, битый пиксель. Нутро: книга, папка, купюра, пакет снеков, стаканчик, пельмень, яйцо, тарелка, ручка. */
export type GoodsKind = 'tilePart' | 'flake' | 'bricklet' | 'icicle' | 'cube' | 'book' | 'folder' | 'bill' | 'snack' | 'cup' | 'dumpling' | 'egg' | 'plate' | 'pen';

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o), D = RAPIER.ColliderDesc, V2 = THREE.Vector2;
const hue = new THREE.Color();
/** Деталь сборной крошки: свой цвет в вершинах, общий — у экземпляра. */
function dye(g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0): THREE.BufferGeometry {
  const s = (g.index ? g.toNonIndexed() : g).translate(x, y, z), n = s.getAttribute('position').count, a = new Float32Array(n * 3);
  hue.set(color); for (let i = 0; i < n; i++) hue.toArray(a, i * 3);
  s.setAttribute('color', new THREE.BufferAttribute(a, 3)); s.deleteAttribute('uv');
  return s;
}
function fuse(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(list);
  if (!g) throw new Error('DEBRIS_MERGE_FAILED: не удалось склеить сетку обломка');
  return g;
}
const slab = (pts: readonly (readonly [number, number])[], depth: number, bevel: number) => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new V2(x, y))), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 });
  return g.translate(0, 0, -depth / 2).rotateX(Math.PI / 2);
};
/** Неровный ком: вершины сдвинуты повторяемо. */
function rough(g: THREE.BufferGeometry, k: number): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + k * Math.sin(x * 131 + y * 71) * Math.cos(z * 97 - y * 53); p.setXYZ(i, x * f, y * f, z * f); }
  g.computeVertexNormals();
  return g;
}
const book = () => fuse([dye(new THREE.BoxGeometry(0.034, 0.2, 0.15), '#ffffff'), dye(new THREE.BoxGeometry(0.026, 0.192, 0.152), '#f4ead2', 0, 0, 0.004), dye(new THREE.BoxGeometry(0.0355, 0.03, 0.05), '#fff3cf', 0, 0.045, -0.052)]);
const folder = () => fuse([dye(new THREE.BoxGeometry(0.02, 0.21, 0.27), '#ffffff'), dye(new THREE.BoxGeometry(0.012, 0.2, 0.285), '#fffdf4', 0, 0.004, 0.004), dye(new THREE.BoxGeometry(0.0215, 0.045, 0.1), '#fff8ea', 0, 0.02, -0.02), dye(new THREE.BoxGeometry(0.018, 0.03, 0.07), '#ffffff', 0, 0.115, 0.06)]);
function pillow(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(0.13, 0.17, 0.05, 6, 6, 1), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.065, y = p.getY(i) / 0.085, w = (1 - x * x) * (1 - y * y); p.setZ(i, p.getZ(i) * (0.12 + 1.15 * Math.sqrt(Math.max(0, w)))); p.setY(i, p.getY(i) * (1 + 0.05 * Math.cos(x * 24) * Math.abs(y) ** 6)); }
  g.computeVertexNormals();
  const s = dye(g, '#ffffff'), q = s.getAttribute('position'), c = s.getAttribute('color') as THREE.BufferAttribute;
  // Кружок с картинкой и светлые запайки сверху и снизу.
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); if (Math.abs(y) > 0.07) c.setXYZ(i, 1.3, 1.3, 1.3); else if (Math.hypot(x, y) < 0.042) c.setXYZ(i, 1.6, 1.5, 1.05); }
  return s;
}
const cup = () => fuse([dye(new THREE.CylinderGeometry(0.043, 0.031, 0.085, 12), '#ffffff'), dye(new THREE.CylinderGeometry(0.047, 0.047, 0.007, 12), '#f5f7ff', 0, 0.044, 0), dye(new THREE.CylinderGeometry(0.0405, 0.0365, 0.034, 12, 1, true), '#fff4c8', 0, 0.004, 0)]);
function dumpling(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.036, 12, 8), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), rim = Math.max(0, -x - 0.012); p.setXYZ(i, x * 0.86, y * (0.62 - rim * 9) + 0.0016 * Math.sin(z * 300) * (rim > 0 ? 1 : 0), z * (1.12 + rim * 6)); }
  g.computeVertexNormals();
  return g;
}
const plate = () => new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.058, 0.004], [0.088, 0.015], [0.09, 0.019], [0.055, 0.009], [0, 0.007]].map(([x, y]) => new V2(x, y)), 18);
const pen = () => fuse([dye(new THREE.CylinderGeometry(0.0055, 0.0055, 0.12, 7), '#ffffff'), dye(new THREE.ConeGeometry(0.0055, 0.018, 7), '#ffe2b0', 0, 0.069, 0), dye(new THREE.CylinderGeometry(0.0062, 0.0062, 0.016, 7), '#d8dce8', 0, -0.058, 0)]);
const billMap = () => canvasTexture(256, 128, (g) => {
  g.fillStyle = '#c9efc6'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#2f8f55'; g.lineWidth = 8; g.strokeRect(9, 9, 238, 110); g.lineWidth = 2; g.strokeRect(19, 19, 218, 90);
  g.fillStyle = '#2f8f55'; g.beginPath(); g.arc(128, 64, 33, 0, 7); g.fill(); g.fillStyle = '#eafbe6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 44px "Arial Black", Arial, sans-serif'; g.fillText('Т', 128, 68);
  g.fillStyle = '#1f6b3e'; g.font = '900 21px "Arial Black", Arial, sans-serif'; for (const [x, y] of [[48, 34], [208, 34], [48, 96], [208, 96]]) g.fillText('1000', x, y);
});
function bill(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(0.17, 0.08, 5, 2), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 26 + p.getY(i) * 9) * 0.008);
  g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  return g;
}

export function goodsDefs(): Record<GoodsKind, DebrisDef> {
  const one = [1, 1] as const;
  return {
    tilePart: {
      // Целый квадратик 14 см: ровно плитка кухни и туалета, мельче — его осколки.
      capacity: 60, geometry: slab([[-0.07, -0.07], [0.07, -0.07], [0.07, 0.07], [-0.07, 0.07]], 0.009, 0.002), material: std({ color: '#ffffff', roughness: 0.25 }), cells: one, colors: ['#f8f5ee'], scale: [0.45, 1.05], warp: 0.12,
      collider: (s) => D.cuboid(0.066 * s, 0.006, 0.066 * s), mass: 0.06, friction: 0.55, bounce: 0.3, life: 8, spread: 1.4, spin: 15, gravity: 1, drag: 0.1, shadow: false,
    },
    flake: {
      capacity: 60, geometry: slab([[-0.06, -0.02], [-0.01, -0.05], [0.055, -0.026], [0.042, 0.03], [-0.004, 0.05], [-0.05, 0.026]], 0.01, 0.003), material: std({ color: '#ffffff', roughness: 1 }), cells: one, colors: ['#f0e4d2'], scale: [0.4, 1.4], warp: 0.4,
      collider: (s) => D.cuboid(0.05 * s, 0.008, 0.04 * s), mass: 0.03, friction: 0.9, bounce: 0.12, life: 8, spread: 1.3, spin: 11, gravity: 1, drag: 0.5, shadow: false,
    },
    bricklet: {
      capacity: 46, geometry: rough(new THREE.BoxGeometry(0.1, 0.062, 0.078, 3, 2, 2), 0.16), material: std({ color: '#ffffff', roughness: 1, flatShading: true }), cells: one, colors: ['#b85c42', '#a44c36', '#c96b4a'], scale: [0.35, 1.15], warp: 0.35,
      collider: (s) => D.cuboid(0.046 * s, 0.028 * s, 0.036 * s), mass: 0.12, friction: 0.9, bounce: 0.18, life: 8, spread: 1.3, spin: 11, gravity: 1, drag: 0.1, shadow: false,
    },
    icicle: {
      capacity: 46, geometry: rough(new THREE.OctahedronGeometry(0.05, 0).scale(0.6, 1.3, 0.5), 0.2), material: std({ color: '#ffffff', roughness: 0.06, emissive: '#5fb8ff', emissiveIntensity: 0.22, flatShading: true }), cells: one, colors: ['#d8f2ff', '#a9ddff', '#f4fcff'], scale: [0.35, 1.4], warp: 0.4,
      collider: (s) => D.cuboid(0.024 * s, 0.05 * s, 0.02 * s), mass: 0.05, friction: 0.12, bounce: 0.3, life: 8, spread: 1.6, spin: 14, gravity: 1, drag: 0.05, shadow: false,
    },
    cube: {
      capacity: 50, geometry: new THREE.BoxGeometry(0.052, 0.052, 0.052), material: std({ color: '#ffffff', roughness: 0.6 }), cells: one, colors: ['#ffffff', '#101014', '#ff2fd0'], scale: [0.5, 1.5], warp: 0,
      collider: (s) => D.cuboid(0.026 * s, 0.026 * s, 0.026 * s), mass: 0.04, friction: 0.7, bounce: 0.35, life: 8, spread: 1.7, spin: 9, gravity: 0.8, drag: 0.1, shadow: false,
    },
    book: {
      capacity: 40, geometry: book(), material: std({ color: '#ffffff', roughness: 0.75, vertexColors: true }), cells: one, colors: ['#ff6b35', '#22b8d6', '#ffd23f', '#7b3ff2', '#ff4fa3', '#10a37f', '#d01530', '#3d7bff'], scale: [0.8, 1.25], warp: 0.2,
      collider: (s) => D.cuboid(0.017 * s, 0.1 * s, 0.075 * s), mass: 0.15, friction: 0.8, bounce: 0.12, life: 9, spread: 1.5, spin: 9, gravity: 1, drag: 0.2, shadow: true,
    },
    folder: {
      capacity: 36, geometry: folder(), material: std({ color: '#ffffff', roughness: 0.85, vertexColors: true }), cells: one, colors: ['#e8b25a', '#d9965a', '#8fc9b4', '#e58aa6'], scale: [0.85, 1.1], warp: 0,
      collider: (s) => D.cuboid(0.011 * s, 0.11 * s, 0.14 * s), mass: 0.1, friction: 0.85, bounce: 0.06, life: 9, spread: 1.5, spin: 7, gravity: 0.9, drag: 0.4, shadow: true,
    },
    bill: {
      capacity: 50, geometry: bill(), material: std({ map: billMap(), roughness: 0.95, side: THREE.DoubleSide }), cells: one, colors: ['#ffffff', '#f3ffe9', '#fff3e0'], scale: [0.95, 1.1], warp: 0,
      collider: (s) => D.cuboid(0.08 * s, 0.006, 0.038 * s).setContactSkin(0.004), mass: 0.006, friction: 0.9, bounce: 0, life: 10, spread: 1.9, spin: 6, gravity: 0.26, drag: 1.2, flutter: true, shadow: false,
    },
    snack: {
      capacity: 40, geometry: pillow(), material: std({ color: '#ffffff', roughness: 0.32, vertexColors: true }), cells: one, colors: ['#ff6b35', '#7b3ff2', '#22d3ee', '#ff4f92', '#5fc45a', '#ffb020'], scale: [0.85, 1.15], warp: 0,
      collider: (s) => D.cuboid(0.06 * s, 0.08 * s, 0.024 * s), mass: 0.04, friction: 0.6, bounce: 0.28, life: 9, spread: 1.5, spin: 9, gravity: 1, drag: 0.4, shadow: true,
    },
    cup: {
      capacity: 40, geometry: cup(), material: std({ color: '#ffffff', roughness: 0.4, vertexColors: true }), cells: one, colors: ['#ff8fb8', '#8fd8ff', '#ff6b35', '#b5f59a', '#ffd23f'], scale: [0.85, 1.4], warp: 0,
      collider: (s) => D.cylinder(0.044 * s, 0.04 * s), mass: 0.05, friction: 0.5, bounce: 0.3, life: 9, spread: 1.5, spin: 12, gravity: 1, drag: 0.15, shadow: true,
    },
    dumpling: {
      capacity: 50, geometry: dumpling(), material: std({ color: '#ffffff', roughness: 0.55 }), cells: one, colors: ['#f6e6c6', '#fbeed6', '#ecd6ac'], scale: [0.85, 1.25], warp: 0.1,
      collider: (s) => D.ball(0.026 * s), mass: 0.04, friction: 0.8, bounce: 0.16, life: 9, spread: 1.6, spin: 12, gravity: 1, drag: 0.2, shadow: false,
    },
    egg: {
      capacity: 16, geometry: new THREE.SphereGeometry(0.027, 10, 8).scale(1, 1.28, 1), material: std({ color: '#ffffff', roughness: 0.4 }), cells: one, colors: ['#fff6ea', '#f0cfa6'], scale: [0.9, 1.1], warp: 0,
      collider: (s) => D.ball(0.028 * s), mass: 0.04, friction: 0.4, bounce: 0.1, life: 9, spread: 1.2, spin: 9, gravity: 1, drag: 0.05, shadow: false,
    },
    plate: {
      capacity: 24, geometry: plate(), material: std({ color: '#ffffff', roughness: 0.2, side: THREE.DoubleSide }), cells: one, colors: ['#ffffff', '#ffe3d0', '#d5f0f4'], scale: [0.9, 1.35], warp: 0,
      collider: (s) => D.cylinder(0.009 * s, 0.086 * s), mass: 0.09, friction: 0.5, bounce: 0.3, life: 8, spread: 1.5, spin: 10, gravity: 1, drag: 0.1, shadow: true,
    },
    pen: {
      capacity: 40, geometry: pen(), material: std({ color: '#ffffff', roughness: 0.45, vertexColors: true }), cells: one, colors: ['#ff3b47', '#3d7bff', '#10a37f', '#ffd23f', '#2b2d3d'], scale: [0.9, 1.25], warp: 0,
      collider: (s) => D.cuboid(0.0065 * s, 0.066 * s, 0.0065 * s), mass: 0.02, friction: 0.5, bounce: 0.35, life: 8, spread: 1.7, spin: 16, gravity: 1, drag: 0.1, shadow: false,
    },
  };
}
