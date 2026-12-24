/** Внешность обломков: по одной общей сетке и материалу на вид, разнообразие — цветом, масштабом и клеткой рисунка. */
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { DebrisKind } from '../contracts';
import { PALETTE, canvasTexture } from '../gfx/kit';

export interface DebrisDef {
  capacity: number;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  /** Клеток рисунка по горизонтали и вертикали; 1×1 — без разнообразия. */
  cells: readonly [number, number];
  colors: readonly string[];
  scale: readonly [number, number];
  /** Насколько осколок может быть неправильной формы, 0..1. */
  warp: number;
  collider: (s: number) => RAPIER.ColliderDesc;
  mass: number; friction: number; bounce: number;
  life: number;
  /** Разлёт вокруг заданной скорости, м/с, и вращение, рад/с. */
  spread: number; spin: number;
  gravity: number; drag: number;
  shadow: boolean;
}
const FONT = '900 {}px "Arial Black", "Roboto Black", Arial, sans-serif';
const font = (n: number) => FONT.replace('{}', String(n));

/** Всем нужны одинаковые атрибуты, иначе склейка откажется работать. */
function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(list.map((x) => (x.index ? x.toNonIndexed() : x)));
  if (!g) throw new Error('DEBRIS_MERGE_FAILED: не удалось склеить сетку обломка');
  return g;
}

function keycap(): THREE.BufferGeometry {
  const g = new RoundedBoxGeometry(0.05, 0.03, 0.05, 2, 0.007), p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) {
    const top = p.getY(i) > 0 ? 0.8 : 1;
    // Буква только на верхней грани, бока берут цвет из пустого угла клетки.
    if (n.getY(i) > 0.75) uv.setXY(i, p.getX(i) / 0.05 + 0.5, 0.5 - p.getZ(i) / 0.05); else uv.setXY(i, 0.04, 0.04);
    p.setX(i, p.getX(i) * top); p.setZ(i, p.getZ(i) * top);
  }
  g.computeVertexNormals();
  return g;
}
function shard(): THREE.BufferGeometry {
  const s = new THREE.Shape([[-0.07, -0.05], [0.02, -0.075], [0.085, 0.01], [-0.01, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 });
  g.translate(0, 0, -0.006); g.rotateX(Math.PI / 2);
  return g;
}
function sheet(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(0.21, 0.297, 4, 5), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 11 + p.getY(i) * 6) * 0.014 + p.getY(i) ** 2 * 0.35);
  g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  return g;
}
function mugPiece(): THREE.BufferGeometry {
  const pts = [[0.04, -0.03], [0.047, -0.032], [0.048, 0.024], [0.045, 0.034], [0.04, 0.028], [0.04, -0.03]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 6, -0.62, 1.24);
  g.translate(0, 0, -0.04);
  return g;
}
function hexBolt(): THREE.BufferGeometry {
  const head = new THREE.CylinderGeometry(0.02, 0.02, 0.014, 6), rod = new THREE.CylinderGeometry(0.0095, 0.0095, 0.05, 8);
  head.translate(0, 0.025, 0); rod.translate(0, -0.005, 0);
  return merge([head, rod]);
}
function cap(): THREE.BufferGeometry {
  const dome = new THREE.SphereGeometry(0.13, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 0.92, 1.1);
  const visor = new THREE.CylinderGeometry(0.105, 0.105, 0.012, 16, 1, false, Math.PI / 2, Math.PI); visor.scale(1, 1, 1.15); visor.rotateX(0.16); visor.translate(0, 0.004, -0.115);
  const button = new THREE.SphereGeometry(0.014, 8, 6); button.translate(0, 0.122, 0);
  const g = merge([dome, visor, button]); g.translate(0, -0.05, 0);
  return g;
}

const LETTERS = ['W', 'A', 'S', 'D', 'Ы', 'F5', 'Esc', 'Ctrl'];
const lettersMap = () => canvasTexture(512, 256, (g) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 256); g.fillStyle = PALETTE.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  LETTERS.forEach((t, i) => { g.font = font(t.length > 1 ? 44 : 76); g.fillText(t, (i % 4) * 128 + 64, (i >> 2) * 128 + 68); });
});
const PAGES = [['ЗАЯВЛЕНИЕ', 'по собственному', '#ff3b47'], ['ОТЧЁТ', 'всё сгенерено', '#3d7bff'], ['KPI', '0 из 100', '#10a37f'], ['СЧЁТ', 'за токены', '#ff6b35']] as const;
const pagesMap = () => canvasTexture(512, 512, (g) => {
  PAGES.forEach(([title, sub, c], i) => {
    g.save(); g.translate((i & 1) * 256, (i >> 1) * 256); g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = c; g.fillRect(0, 0, 256, 16); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = PALETTE.ink; g.font = font(i ? 40 : 32); g.fillText(title, 128, 52); g.fillStyle = c; g.font = font(23); g.fillText(sub, 128, 88);
    g.fillStyle = '#b9bccb'; for (let y = 0; y < 6; y++) g.fillRect(24, 116 + y * 17, 208 - ((y * 53) % 90), 7);
    g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.arc(196, 216, 24, 0, 6.3); g.stroke(); g.restore();
  });
});
const coinMap = () => canvasTexture(128, 128, (g) => {
  g.fillStyle = '#f2a50c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffd04a'; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.fill(); g.fillStyle = '#a85c00'; g.font = font(70); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Т', 64, 69); g.fillStyle = '#fff2b8'; g.fillText('Т', 61, 66);
});

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const C = RAPIER.ColliderDesc;

export function debrisDefs(): Record<DebrisKind, DebrisDef> {
  return {
    key: {
      capacity: 90, geometry: keycap(), material: std({ map: lettersMap(), roughness: 0.5 }), cells: [4, 2], colors: ['#fff3df', '#fff3df', '#3a3d4d', '#ff6b35', '#22d3ee', '#7cff5b', '#ff4fa3'], scale: [0.95, 1.25], warp: 0,
      collider: (s) => C.cuboid(0.024 * s, 0.014 * s, 0.024 * s), mass: 0.02, friction: 0.6, bounce: 0.45, life: 11, spread: 1.9, spin: 22, gravity: 1, drag: 0.1, shadow: false,
    },
    glass: {
      capacity: 70, geometry: shard(), material: std({ color: '#ffffff', emissive: '#4fb8e8', emissiveIntensity: 0.18, roughness: 0.08, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }), cells: [1, 1], colors: ['#c8f0ff', '#9fdcff', '#e4faff'], scale: [0.6, 1.9], warp: 0.5,
      collider: (s) => C.cuboid(0.06 * s, 0.008, 0.06 * s), mass: 0.05, friction: 0.45, bounce: 0.22, life: 9, spread: 1.3, spin: 12, gravity: 1, drag: 0.1, shadow: false,
    },
    paper: {
      capacity: 44, geometry: sheet(), material: std({ map: pagesMap(), roughness: 0.95, side: THREE.DoubleSide }), cells: [2, 2], colors: ['#ffffff'], scale: [0.9, 1.1], warp: 0,
      collider: (s) => C.cuboid(0.1 * s, 0.006, 0.14 * s).setContactSkin(0.004), mass: 0.01, friction: 0.9, bounce: 0, life: 14, spread: 1.7, spin: 5, gravity: 0.3, drag: 1.1, shadow: true,
    },
    mugShard: {
      capacity: 40, geometry: mugPiece(), material: std({ color: '#ffffff', roughness: 0.3, side: THREE.DoubleSide }), cells: [1, 1], colors: ['#fff8ec', '#fff8ec', '#ff6b35', '#22d3ee'], scale: [0.7, 1.35], warp: 0.35,
      collider: (s) => C.cuboid(0.028 * s, 0.03 * s, 0.01 * s), mass: 0.06, friction: 0.6, bounce: 0.3, life: 10, spread: 1.9, spin: 18, gravity: 1, drag: 0.1, shadow: false,
    },
    token: {
      capacity: 70, geometry: new THREE.CylinderGeometry(0.04, 0.04, 0.012, 18), material: std({ map: coinMap(), roughness: 0.28, metalness: 0.45, emissive: '#8a4a00', emissiveIntensity: 0.35 }), cells: [1, 1], colors: ['#ffffff', '#fff1c8'], scale: [0.9, 1.15], warp: 0,
      collider: (s) => C.cylinder(0.006 * s, 0.04 * s), mass: 0.03, friction: 0.4, bounce: 0.55, life: 9, spread: 1.6, spin: 24, gravity: 1, drag: 0.05, shadow: false,
    },
    bolt: {
      capacity: 40, geometry: hexBolt(), material: std({ color: '#ffffff', roughness: 0.35, metalness: 0.6 }), cells: [1, 1], colors: ['#c3ccda', '#98a3b5', '#e8c06a'], scale: [1, 1.5], warp: 0,
      collider: (s) => C.cuboid(0.016 * s, 0.03 * s, 0.016 * s), mass: 0.05, friction: 0.5, bounce: 0.35, life: 10, spread: 1.8, spin: 22, gravity: 1, drag: 0.05, shadow: false,
    },
    hat: {
      capacity: 12, geometry: cap(), material: std({ color: '#ffffff', roughness: 0.75, side: THREE.DoubleSide }), cells: [1, 1], colors: ['#ff3b47', '#3d7bff', '#7b3ff2', '#ffd23f', '#1d1f27', '#10a37f'], scale: [0.95, 1.1], warp: 0,
      collider: (s) => C.cuboid(0.12 * s, 0.055 * s, 0.14 * s), mass: 0.12, friction: 0.7, bounce: 0.35, life: 15, spread: 0.7, spin: 11, gravity: 0.8, drag: 0.25, shadow: true,
    },
  };
}
