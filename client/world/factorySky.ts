/** Ночь над промзоной: смог, подсвеченный снизу огнями, башни дата-центров, трубы и отражения неона для материалов. */
import * as THREE from 'three';
import { canvasTexture } from '../gfx/kit';
import { fill, rng } from './skins/paint';

/** Свет падает почти отвесно, будто из зенитных фонарей. */
export const FACTORY_SUN = new THREE.Vector3(-0.3, 0.92, 0.22).normalize();
const RADIUS = 190;

function skyTexture() {
  return canvasTexture(1024, 512, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h), r = rng(12);
    for (const [k, c] of [[0, '#16205c'], [0.2, '#1f2f7c'], [0.34, '#2f4a9f'], [0.43, '#4a6cb8'], [0.485, '#d98a62'], [0.51, '#ffb269'], [0.54, '#5a4a80'], [1, '#1b2150']] as const) q.addColorStop(k, c);
    g.fillStyle = q; g.fillRect(0, 0, w, h);
    // Смог: снизу рыжий от фонарей, выше бирюзовый от вывесок.
    g.filter = 'blur(7px)';
    for (let i = 0; i < 150; i++) {
      const x = r() * w, k = r(), y = h * (0.05 + k * 0.42), rx = 40 + r() * 130, ry = 5 + r() * 14, warm = k > 0.62;
      for (const ox of [-w, 0, w]) { g.fillStyle = warm ? 'rgba(255,150,95,.075)' : i % 3 ? 'rgba(96,170,235,.06)' : 'rgba(18,22,74,.14)'; g.beginPath(); g.ellipse(x + ox, y, rx, ry, 0, 0, 7); g.fill(); }
    }
    g.filter = 'none';
    for (let i = 0; i < 260; i++) { const y = r() ** 1.4 * h * 0.36, s = r() > 0.9 ? 2 : 1; g.fillStyle = `rgba(225,238,255,${0.3 + r() * 0.65})`; g.fillRect(r() * w, y, s, s); }
  });
}

function facade() {
  return canvasTexture(512, 512, (g, w, h) => {
    fill(g, '#2a3568', 0, 0, w, h); const r = rng(29);
    for (let y = 0; y < 32; y++) { const row = r(); for (let x = 0; x < 16; x++) { const lit = r() < (row > 0.75 ? 0.85 : 0.3); fill(g, lit ? ['#ffd08a', '#8fe9f7', '#5fd4ee', '#ffab63', '#cfe2ff'][Math.floor(r() * 5)] : '#1f2856', x * 32 + 5, y * 16 + 4, 22, 8); } }
  });
}

interface Buf { pos: number[]; uv: number[]; col: number[]; idx: number[] }
const quad = (b: Buf, p: readonly (readonly [number, number, number])[], uv: readonly (readonly [number, number])[], c: THREE.Color) => { const o = b.pos.length / 3; p.forEach((v, i) => { b.pos.push(...v); b.uv.push(...uv[i]); b.col.push(c.r, c.g, c.b); }); b.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };

/** Город одной сеткой: коробки с окнами, полосатые трубы, неоновые рёбра на башнях. Наружу смотрят только видимые от завода стороны. */
function city(): THREE.Mesh {
  const b: Buf = { pos: [], uv: [], col: [], idx: [] }, r = rng(404), near = new THREE.Color('#8fa4e6'), far = new THREE.Color('#e2a28f'), c = new THREE.Color();
  // Угол листа с потушенным окном годится как ровная заливка: туда смотрят развёртки однотонных деталей.
  const flat = [[0.001, 0.001], [0.002, 0.001], [0.002, 0.002], [0.001, 0.002]] as const, GROUND = -14;
  const tower = (x: number, z: number, w: number, l: number, top: number, k: number, neon: string | null) => {
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (nx * -x + nz * -z <= 0) continue;
      const hw = nx ? l / 2 : w / 2, cx = x + (nx * w) / 2, cz = z + (nz * l) / 2, tx = -nz, tz = nx, side = nx ? 0.82 : 1.05;
      c.copy(near).lerp(far, k * 0.75).multiplyScalar(side);
      const at = (s: number, y: number) => [cx + tx * s * -hw, y, cz + tz * s * -hw] as const, u0 = Math.floor(r() * 16) / 16, uw = (hw * 2) / 38, vh = (top - GROUND) / 90;
      quad(b, [at(-1, GROUND), at(1, GROUND), at(1, top), at(-1, top)], [[u0, 0], [u0 + uw, 0], [u0 + uw, vh], [u0, vh]], c);
      if (!neon) continue;
      const e = 0.25; c.set(neon).multiplyScalar(5);
      const off = (s: number, y: number) => { const p = at(s, y); return [p[0] + nx * 0.2, y, p[2] + nz * 0.2] as const; };
      for (const s of [-1, 1]) quad(b, [off(s - e / hw, GROUND), off(s + e / hw, GROUND), off(s + e / hw, top), off(s - e / hw, top)], flat, c);
      quad(b, [off(-1, top - 0.6), off(1, top - 0.6), off(1, top), off(-1, top)], flat, c);
    }
  };
  for (let i = 0; i < 130; i++) {
    const a = (i / 130) * Math.PI * 2 + r() * 0.05, k = r(), d = 58 + k * 85, tall = r() > 0.72;
    tower(Math.cos(a) * d * 1.1, Math.sin(a) * d, 8 + r() * 10, 8 + r() * 10, tall ? 26 + r() * 40 : 4 + r() * 16, k, tall && r() > 0.35 ? ['#22d3ee', '#ff7a36', '#8b6cff', '#ff4f9e'][i % 4] : null);
  }
  // Трубы: красно-белые кольца, огонёк на макушке.
  for (let i = 0; i < 7; i++) {
    const a = 0.5 + i * 0.93, d = 62 + (i % 3) * 13, x = Math.cos(a) * d, z = Math.sin(a) * d, H = 44 + (i % 3) * 9, n = 9, R = 2.6;
    const tx = -z / d, tz = x / d;
    for (let k = 0; k < n; k++) {
      const y0 = GROUND + ((H - GROUND) * k) / n, y1 = GROUND + ((H - GROUND) * (k + 1)) / n, w = (y: number) => R * (1.35 - (0.45 * (y - GROUND)) / (H - GROUND));
      for (const [s0, s1, lum] of [[-1, -0.2, 0.7], [-0.2, 0.5, 1.15], [0.5, 1, 0.85]]) { c.set(k % 2 ? '#e8ecff' : '#ff5a4a').multiplyScalar(lum * 1.6); quad(b, [[x - tx * w(y0) * s0, y0, z - tz * w(y0) * s0], [x - tx * w(y0) * s1, y0, z - tz * w(y0) * s1], [x - tx * w(y1) * s1, y1, z - tz * w(y1) * s1], [x - tx * w(y1) * s0, y1, z - tz * w(y1) * s0]], flat, c); }
    }
    c.set('#ff3b30').multiplyScalar(9); quad(b, [[x - tx, H, z - tz], [x + tx, H, z + tz], [x + tx, H + 1.8, z + tz], [x - tx, H + 1.8, z - tz]], flat, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); geo.setIndex(b.idx);
  const t = facade(); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide }));
  m.name = 'factory-city'; m.matrixAutoUpdate = false; return m;
}

/** Луна с кратером-улыбкой: висит там, где её видно в зенитный фонарь. */
function moon(): THREE.Mesh {
  const map = canvasTexture(256, 256, (g, w) => {
    const c = w / 2, q = g.createRadialGradient(c, c, 62, c, c, c); q.addColorStop(0, 'rgba(150,200,255,.55)'); q.addColorStop(1, 'rgba(110,160,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w);
    g.fillStyle = '#f3f7ff'; g.beginPath(); g.arc(c, c, 66, 0, 7); g.fill(); g.fillStyle = '#c5d3f2';
    for (const [x, y, r] of [[-26, -18, 13], [24, -22, 15], [-44, 20, 7], [44, 12, 8], [4, -48, 7]]) { g.beginPath(); g.arc(c + x, c + y, r, 0, 7); g.fill(); }
    g.strokeStyle = '#c5d3f2'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(c, c + 6, 32, 0.45, 2.7); g.stroke();
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(52, 52), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  m.position.set(-0.34, 0.86, -0.38).normalize().multiplyScalar(RADIUS * 0.94); m.lookAt(0, 0, 0); m.renderOrder = -9; m.name = 'moon'; return m;
}

export function createFactorySky(): THREE.Group {
  const g = new THREE.Group();
  const night = skyTexture(); night.wrapS = THREE.RepeatWrapping;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 40, 24), new THREE.MeshBasicMaterial({ map: night, side: THREE.BackSide, toneMapped: false, fog: false, depthWrite: false }));
  dome.name = 'sky'; dome.renderOrder = -10; dome.matrixAutoUpdate = false; dome.frustumCulled = false;
  g.add(dome, moon(), city());
  return g;
}

/** Что отражают лак пола и металл: синий полумрак, ряды холодных фонарей над головой и неоновые полосы на уровне глаз. */
export function factoryEnvironment(): THREE.DataTexture {
  const w = 128, h = 64, data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat, c = new THREE.Color();
  const top = new THREE.Color('#6d7f9e'), wall = new THREE.Color('#262f49'), floor = new THREE.Color('#565a78'), cyan = new THREE.Color('#22d3ee'), orange = new THREE.Color('#ff7a2e'), sky = new THREE.Color('#cfe4ff');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w, el = ((y + 0.5) / h - 0.5) * 180; // y=0 — низ развёртки
    c.copy(el > 0 ? wall : floor); if (el > 0) c.lerp(top, Math.min(1, el / 40)); else c.lerp(wall, Math.max(0, 1 + el / 30));
    // Полосы идут парами: с одной стороны цеха бирюза, с другой рыжий.
    const side = Math.floor(u * 8) % 2, gap = (u * 8) % 1 > 0.84;
    if (!gap && el > 10 && el < 13.5) c.copy(side ? orange : cyan).multiplyScalar(side ? 1.5 : 1.2);
    if (!gap && el > 25 && el < 28) c.copy(side ? cyan : orange).multiplyScalar(0.9);
    if (el > 42 && el < 78 && Math.floor(u * 12) % 3 !== 0 && Math.floor(el / 9) % 2 === 0) c.copy(sky).multiplyScalar(1.5);
    const o = (y * w + x) * 4; data[o] = half(c.r); data[o + 1] = half(c.g); data[o + 2] = half(c.b); data[o + 3] = half(1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}
