/** Внешность обломков: по одной общей сетке и материалу на вид, разнообразие — цветом, масштабом и клеткой рисунка. */
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { DebrisKind } from '../contracts';
import { PALETTE, canvasTexture } from '../gfx/kit';
import { goodsDefs, type GoodsKind } from './goods';

/** Крошка разбитой мебели: щепа, пластик, жесть, поролон, перья, листья, платы, камень, земля, лоскуты и рыбки из аквариума. */
export type CrumbKind = 'splinter' | 'chip' | 'scrap' | 'foam' | 'feather' | 'leaf' | 'board' | 'stone' | 'soil' | 'rag' | 'fish';
export type AnyDebris = DebrisKind | CrumbKind | GoodsKind;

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
  /** Планирует, раскачиваясь, как лист. */
  flutter?: boolean;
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

/** Покрасить вершины: у составной крошки части разного цвета. */
function dye(g: THREE.BufferGeometry, c: string): THREE.BufferGeometry {
  const k = new THREE.Color(c), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) k.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
/** Щепка: вытянутый клин с неровными концами, светлый скол с одного бока. */
function splinter(): THREE.BufferGeometry {
  const s = new THREE.Shape([[-0.11, -0.006], [-0.075, -0.016], [0.02, -0.014], [0.1, -0.007], [0.13, 0.001], [0.07, 0.005], [0.045, 0.013], [-0.05, 0.015], [-0.085, 0.007]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 });
  g.translate(0, 0, -0.006); g.rotateX(Math.PI / 2);
  return g;
}
/** Осколок корпуса: гнутый многоугольник с толщиной. */
function chip(): THREE.BufferGeometry {
  const s = new THREE.Shape([[-0.045, -0.03], [0.012, -0.042], [0.05, -0.006], [0.02, 0.038], [-0.03, 0.022]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) ** 2 * 5);
  g.rotateX(Math.PI / 2); g.computeVertexNormals();
  return g;
}
/** Рваная полоска жести, скрученная ударом. */
function scrap(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(0.16, 0.006, 0.05, 7, 1, 2), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = x * 9, w = 1 - Math.abs(x) * 2.6 + Math.sin(x * 70) * 0.12;
    p.setXYZ(i, x * 0.85, p.getY(i) + x * x * 4 + z * w * Math.sin(a), z * w * Math.cos(a));
  }
  g.computeVertexNormals();
  return g;
}
/** Комок с неровной поверхностью: поролон, камень, земля. */
function lump(detail: number, rough: number, squash = 1): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.04, detail), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + rough * Math.sin(x * 97 + y * 61) * Math.cos(z * 83 - y * 47);
    p.setXYZ(i, x * k, y * k * squash, z * k);
  }
  g.computeVertexNormals();
  return g;
}
/** Перо: выгнутая лодочка с просветами по краю и белым стержнем. */
function feather(): THREE.BufferGeometry {
  const v: number[] = [], idx: number[] = [], N = 9;
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = 0.026 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.7 * (i % 3 === 2 ? 0.72 : 1), z = (t - 0.5) * 0.17, y = (t - 0.5) ** 2 * 0.09;
    v.push(-w, y + 0.008, z - 0.012, 0, y, z, w, y + 0.008, z - 0.012);
    if (i) { const a = i * 3; for (const j of [0, 1]) idx.push(a - 3 + j, a + j, a - 2 + j, a - 2 + j, a + j, a + 1 + j); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  const flat = dye(g.toNonIndexed(), '#ffffff'), rod = dye(new THREE.CylinderGeometry(0.0016, 0.0008, 0.2, 5).toNonIndexed().rotateX(Math.PI / 2).translate(0, 0.012, 0.012), '#f4dca8');
  flat.deleteAttribute('uv'); rod.deleteAttribute('uv');
  return merge([flat, rod]);
}
function foliage(): THREE.BufferGeometry {
  const v: number[] = [], idx: number[] = [], N = 6;
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = 0.042 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) ** 0.8, z = (t - 0.5) * 0.19, y = -((t - 0.45) ** 2) * 0.16;
    v.push(-w, y + 0.014, z, 0, y, z, w, y + 0.014, z);
    if (i) { const a = i * 3; for (const j of [0, 1]) idx.push(a - 3 + j, a + j, a - 2 + j, a - 2 + j, a + j, a + 1 + j); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** Обломок платы: зелёный текстолит с чипами, конденсатором и золотой гребёнкой. */
function board(): THREE.BufferGeometry {
  const s = new THREE.Shape([[-0.05, -0.034], [0.05, -0.034], [0.05, 0.012], [0.03, 0.02], [0.022, 0.036], [-0.012, 0.028], [-0.05, 0.034]].map(([x, y]) => new THREE.Vector2(x, y)));
  const at = (g: THREE.BufferGeometry, c: string, x: number, y: number, z: number) => dye(g.index ? g.toNonIndexed() : g, c).translate(x, y, z);
  const base = new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: false }).rotateX(Math.PI / 2);
  const list = [at(base, '#1fa35c', 0, 0.0025, 0), at(new THREE.BoxGeometry(0.03, 0.007, 0.026), '#17181f', -0.02, 0.006, 0.004), at(new THREE.BoxGeometry(0.016, 0.005, 0.012), '#17181f', 0.022, 0.005, 0.014), at(new THREE.CylinderGeometry(0.007, 0.007, 0.018, 9), '#3d7bff', 0.03, 0.011, -0.006)];
  for (let i = 0; i < 6; i++) list.push(at(new THREE.BoxGeometry(0.009, 0.0062, 0.011), '#ffc83a', -0.04 + i * 0.0155, 0, 0.0285));
  return merge(list);
}
/** Рыбка: пузатое тело, хвост, плавник и выпученные глаза. */
function fish(): THREE.BufferGeometry {
  const at = (g: THREE.BufferGeometry, c: string, x: number, y: number, z: number) => dye(g.index ? g.toNonIndexed() : g, c).translate(x, y, z), eye = (s: number, r: number, c: string, d: number) => at(new THREE.SphereGeometry(r, 7, 5), c, s * d, 0.014, -0.046);
  const tail = new THREE.ConeGeometry(0.036, 0.05, 8).scale(0.22, 1, 1).rotateX(-Math.PI / 2), fin = new THREE.ConeGeometry(0.02, 0.045, 6).scale(0.25, 1, 1).rotateX(0.5);
  return merge([at(new THREE.SphereGeometry(0.05, 12, 9).scale(0.5, 0.72, 1.25), '#ffffff', 0, 0, 0), at(tail, '#ffd0a8', 0, 0, 0.078), at(fin, '#ffd0a8', 0, 0.043, 0.004), eye(1, 0.012, '#ffffff', 0.018), eye(-1, 0.012, '#ffffff', 0.018), eye(1, 0.006, '#1b1a2b', 0.028), eye(-1, 0.006, '#1b1a2b', 0.028)]);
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

export function debrisDefs(): Record<AnyDebris, DebrisDef> {
  return {
    ...goodsDefs(),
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
      collider: (s) => C.cuboid(0.1 * s, 0.006, 0.14 * s).setContactSkin(0.004), mass: 0.01, friction: 0.9, bounce: 0, life: 14, spread: 1.7, spin: 5, gravity: 0.3, drag: 1.1, flutter: true, shadow: true,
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
    splinter: {
      capacity: 80, geometry: splinter(), material: std({ color: '#ffffff', roughness: 0.85 }), cells: [1, 1], colors: ['#e0ab6d', '#c98b55', '#f0c891', '#a86d3f'], scale: [0.45, 1.5], warp: 0.4,
      collider: (s) => C.cuboid(0.1 * s, 0.008, 0.013 * s), mass: 0.04, friction: 0.8, bounce: 0.25, life: 9, spread: 2.2, spin: 16, gravity: 1, drag: 0.2, shadow: false,
    },
    chip: {
      capacity: 80, geometry: chip(), material: std({ color: '#ffffff', roughness: 0.45, side: THREE.DoubleSide }), cells: [1, 1], colors: ['#3a3d4d', '#1b1a2b', '#e9eef2', '#9aa6b8', '#55586b'], scale: [0.5, 1.5], warp: 0.4,
      collider: (s) => C.cuboid(0.04 * s, 0.007, 0.034 * s), mass: 0.02, friction: 0.55, bounce: 0.42, life: 9, spread: 2.2, spin: 22, gravity: 1, drag: 0.15, shadow: false,
    },
    scrap: {
      capacity: 50, geometry: scrap(), material: std({ color: '#ffffff', roughness: 0.32, metalness: 0.7, side: THREE.DoubleSide }), cells: [1, 1], colors: ['#c3ccda', '#8f9bb0', '#d9a25a'], scale: [0.6, 1.5], warp: 0.35,
      collider: (s) => C.cuboid(0.06 * s, 0.014 * s, 0.022 * s), mass: 0.06, friction: 0.5, bounce: 0.4, life: 10, spread: 2.2, spin: 18, gravity: 1, drag: 0.1, shadow: false,
    },
    foam: {
      capacity: 70, geometry: lump(1, 0.24), material: std({ color: '#ffffff', roughness: 1 }), cells: [1, 1], colors: ['#ffe48f', '#fff0b8', '#f7cf6a'], scale: [0.45, 1.6], warp: 0.4,
      collider: (s) => C.ball(0.034 * s), mass: 0.01, friction: 0.9, bounce: 0.3, life: 9, spread: 2, spin: 8, gravity: 0.55, drag: 1.4, shadow: false,
    },
    feather: {
      capacity: 70, geometry: feather(), material: std({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide, vertexColors: true }), cells: [1, 1], colors: ['#ffffff', '#fff3df', '#ffffff', '#f2b46a'], scale: [0.7, 1.35], warp: 0.2,
      collider: (s) => C.cuboid(0.02 * s, 0.006, 0.08 * s).setContactSkin(0.004), mass: 0.004, friction: 0.9, bounce: 0, life: 12, spread: 2.4, spin: 6, gravity: 0.16, drag: 1.7, flutter: true, shadow: false,
    },
    leaf: {
      capacity: 60, geometry: foliage(), material: std({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide }), cells: [1, 1], colors: ['#3fae5a', '#2f8f4a', '#7ccf5b', '#c9b24a'], scale: [0.6, 1.4], warp: 0.3,
      collider: (s) => C.cuboid(0.034 * s, 0.006, 0.09 * s).setContactSkin(0.004), mass: 0.008, friction: 0.9, bounce: 0, life: 11, spread: 1.9, spin: 6, gravity: 0.3, drag: 1.2, flutter: true, shadow: false,
    },
    board: {
      capacity: 36, geometry: board(), material: std({ color: '#ffffff', roughness: 0.45, vertexColors: true }), cells: [1, 1], colors: ['#ffffff', '#d8ffe6', '#ffe0e0'], scale: [0.7, 1.5], warp: 0,
      collider: (s) => C.cuboid(0.048 * s, 0.009 * s, 0.033 * s), mass: 0.03, friction: 0.6, bounce: 0.35, life: 11, spread: 2, spin: 16, gravity: 1, drag: 0.15, shadow: false,
    },
    stone: {
      capacity: 60, geometry: lump(0, 0.3, 0.8), material: std({ color: '#ffffff', roughness: 0.95, flatShading: true }), cells: [1, 1], colors: ['#d9b98a', '#b89468', '#8f8ca6', '#cfc8c4'], scale: [0.4, 1.4], warp: 0.45,
      collider: (s) => C.ball(0.032 * s), mass: 0.08, friction: 0.9, bounce: 0.25, life: 9, spread: 1.9, spin: 14, gravity: 1, drag: 0.2, shadow: false,
    },
    soil: {
      capacity: 60, geometry: lump(0, 0.35, 0.75), material: std({ color: '#ffffff', roughness: 1, flatShading: true }), cells: [1, 1], colors: ['#5a3a26', '#452b1c', '#6f4a2f'], scale: [0.25, 0.95], warp: 0.5,
      collider: (s) => C.ball(0.03 * s), mass: 0.04, friction: 1, bounce: 0.1, life: 10, spread: 1.5, spin: 9, gravity: 1, drag: 0.5, shadow: false,
    },
    rag: {
      capacity: 30, geometry: sheet(), material: std({ color: '#ffffff', roughness: 1, side: THREE.DoubleSide }), cells: [1, 1], colors: ['#d9482b', '#2f6fb0', '#f2c14e', '#7b3f8c', '#efe3cf'], scale: [0.5, 1.15], warp: 0.4,
      collider: (s) => C.cuboid(0.09 * s, 0.006, 0.13 * s).setContactSkin(0.004), mass: 0.02, friction: 1, bounce: 0, life: 11, spread: 1.8, spin: 5, gravity: 0.4, drag: 1.1, flutter: true, shadow: false,
    },
    fish: {
      capacity: 14, geometry: fish(), material: std({ color: '#ffffff', roughness: 0.25, vertexColors: true }), cells: [1, 1], colors: ['#ff7a2e', '#ffc23a', '#ff5fa8', '#4fd6e8'], scale: [0.9, 1.5], warp: 0,
      collider: (s) => C.cuboid(0.022 * s, 0.034 * s, 0.06 * s), mass: 0.05, friction: 0.5, bounce: 0.35, life: 11, spread: 1.4, spin: 9, gravity: 1, drag: 0.1, shadow: true,
    },
  };
}
