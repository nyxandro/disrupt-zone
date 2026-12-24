/**
 * Сведение материалов обстановки к нескольким общим. Цвет, шероховатость и металличность уезжают в вершины,
 * мелкие картинки — в один лист, поэтому две сотни предметов рисуются за полтора десятка вызовов.
 */
import * as THREE from 'three';

export interface Fold {
  material: THREE.Material;
  /** Множитель цвета вершины; null — материал берётся как есть, вершины его не красят. */
  tint: THREE.Color | null;
  /** Светится сам: запечённый свет на него не действует. */
  glow: boolean;
  rough: number; metal: number;
  /** Сдвиг и масштаб картинки в листе. */
  uv: readonly [number, number, number, number] | null;
}

type Std = THREE.MeshStandardMaterial;
const PAD = 8, SHEET = 4096;

/** Общий материал: шероховатость и металл берутся из вершины. */
function pbr(map: THREE.Texture | null, side: THREE.Side): Std {
  const m = new THREE.MeshStandardMaterial({ map, side, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 surf; varying vec2 vSurf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSurf;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;');
  };
  m.customProgramCacheKey = () => 'world-surf';
  return m;
}

export class Folder {
  private readonly shared = new Map<string, Std>();
  private readonly plain = new Map<string, THREE.Material>();
  private readonly glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly spots = new Map<string, readonly [number, number, number, number]>();
  private sheet: THREE.CanvasTexture | null = null;

  /** uses — какие картинки встречаются и с какими развёртками: замощённые в лист класть нельзя. */
  constructor(uses: Iterable<{ material: THREE.Material; geometry: THREE.BufferGeometry }>) {
    const good = new Map<string, THREE.Texture>(), bad = new Set<string>(), inside = new Map<string, boolean>();
    for (const { material, geometry } of uses) {
      const s = material as Std, t = s.map;
      if (!foldable(s) || !t || t.generateMipmaps === false) continue;
      let ok = inside.get(geometry.uuid);
      if (ok === undefined) { ok = uvInside(geometry); inside.set(geometry.uuid, ok); }
      const still = t.offset.x === 0 && t.offset.y === 0 && t.repeat.x === 1 && t.repeat.y === 1 && t.image instanceof HTMLCanvasElement && t.image.width <= 1024 && t.image.height <= 1024;
      if (ok && still) good.set(t.uuid, t); else bad.add(t.uuid);
    }
    this.pack([...good.values()].filter((t) => !bad.has(t.uuid)));
  }

  private pack(list: THREE.Texture[]) {
    if (!list.length) return;
    const items = list.map((t) => ({ t, c: t.image as HTMLCanvasElement, x: 0, y: 0 })).sort((a, b) => b.c.height - a.c.height || b.c.width - a.c.width);
    let x = 0, y = 0, row = 0;
    const placed: typeof items = [];
    for (const i of items) {
      const w = i.c.width + PAD * 2, h = i.c.height + PAD * 2;
      if (x + w > SHEET) { x = 0; y += row; row = 0; }
      if (y + h > SHEET) continue; // не влезло — останется со своим материалом
      i.x = x + PAD; i.y = y + PAD; x += w; row = Math.max(row, h); placed.push(i);
    }
    // Высота по содержимому: округление до степени двойки заливало бы в видеокарту до половины пустого листа.
    const H = Math.ceil((y + row) / 64) * 64, canvas = document.createElement('canvas');
    canvas.width = SHEET; canvas.height = H;
    const g = canvas.getContext('2d');
    if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для листа картинок');
    for (const { t, c, x: px, y: py } of placed) {
      // Растянутая подложка заполняет поля краями картинки: вдали соседи не просачиваются друг в друга.
      g.drawImage(c, px - PAD, py - PAD, c.width + PAD * 2, c.height + PAD * 2); g.drawImage(c, px, py);
      this.spots.set(t.uuid, [px / SHEET, 1 - (py + c.height) / H, c.width / SHEET, c.height / H]);
    }
    this.sheet = new THREE.CanvasTexture(canvas);
    this.sheet.colorSpace = THREE.SRGBColorSpace; this.sheet.anisotropy = 4;
  }

  fold(source: THREE.Material): Fold {
    const s = source as Std;
    if (foldable(s)) {
      const spot = s.map ? this.spots.get(s.map.uuid) ?? null : null, map = spot ? this.sheet : s.map;
      const key = `${map?.uuid ?? 'none'}|${s.side}`;
      let m = this.shared.get(key);
      if (!m) { m = pbr(map, s.side); m.name = `props:${key}`; this.shared.set(key, m); }
      return { material: m, tint: s.color, glow: false, rough: s.roughness, metal: s.metalness, uv: spot };
    }
    if (s.isMeshStandardMaterial && !s.transparent && !s.map && !s.emissiveMap && s.emissiveIntensity > 0) {
      const c = s.emissive.clone().multiplyScalar(s.emissiveIntensity); c.r += s.color.r * 0.25; c.g += s.color.g * 0.25; c.b += s.color.b * 0.25;
      return { material: this.glow, tint: c, glow: true, rough: 1, metal: 0, uv: null };
    }
    // Прозрачное красим копией, экраны не трогаем: их сдвигом и яркостью управляют сами предметы.
    if (s.isMeshStandardMaterial && s.emissiveIntensity > 0 && s.emissive.getHex() !== 0) return { material: source, tint: null, glow: true, rough: 1, metal: 0, uv: null };
    let c = this.plain.get(source.uuid);
    if (!c) { c = source.clone(); (c as Std).vertexColors = true; this.plain.set(source.uuid, c); }
    return { material: c, tint: new THREE.Color(1, 1, 1), glow: false, rough: 1, metal: 0, uv: null };
  }

  dispose() { this.sheet?.dispose(); this.glow.dispose(); for (const m of this.shared.values()) m.dispose(); for (const m of this.plain.values()) m.dispose(); }
}

/** Обычный непрозрачный материал без особых карт. */
function foldable(s: Std): boolean {
  return !!s.isMeshStandardMaterial && !(s as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial && !s.transparent && s.alphaTest === 0 && !s.flatShading && !s.wireframe
    && (s.emissive.getHex() === 0 || s.emissiveIntensity === 0) && !s.normalMap && !s.bumpMap && !s.roughnessMap && !s.metalnessMap && !s.alphaMap && !s.aoMap && !s.envMap;
}
function uvInside(g: THREE.BufferGeometry): boolean {
  const u = g.getAttribute('uv');
  if (!u) return false;
  for (let i = 0; i < u.count; i++) if (u.getX(i) < -1e-3 || u.getX(i) > 1.001 || u.getY(i) < -1e-3 || u.getY(i) > 1.001) return false;
  return true;
}
