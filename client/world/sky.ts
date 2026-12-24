/** Закат над городом, сам город за окнами и отражения для материалов. */
import * as THREE from 'three';
import { canvasTexture } from '../gfx/kit';

/** Откуда светит солнце: юго-запад, низко. */
export const SUN_DIR = new THREE.Vector3(-0.74, 0.44, 0.52).normalize();
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** Азимут солнца на развёртке сферы three.js: u=0 смотрит в -X, дальше через +Z. */
const uOf = (x: number, z: number) => { const a = Math.atan2(z, -x) / (Math.PI * 2); return a < 0 ? a + 1 : a; };

function skyTexture() {
  return canvasTexture(2048, 1024, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    for (const [k, c] of [[0, '#2c2a6b'], [0.2, '#5a3f9a'], [0.34, '#b0569f'], [0.43, '#ff7f7a'], [0.485, '#ffb469'], [0.51, '#ffd792'], [0.54, '#d98a86'], [0.7, '#6b4a83'], [1, '#33295c']] as const) q.addColorStop(k, c);
    g.fillStyle = q; g.fillRect(0, 0, w, h);
    const sx = uOf(SUN_DIR.x, SUN_DIR.z) * w, sy = h * 0.455;
    for (const ox of [-w, 0, w]) {
      const r = g.createRadialGradient(sx + ox, sy, 0, sx + ox, sy, 520);
      r.addColorStop(0, 'rgba(255,244,205,1)'); r.addColorStop(0.07, 'rgba(255,238,180,1)'); r.addColorStop(0.085, 'rgba(255,205,130,.75)'); r.addColorStop(0.35, 'rgba(255,150,100,.32)'); r.addColorStop(1, 'rgba(255,120,120,0)');
      g.fillStyle = r; g.fillRect(sx + ox - 520, sy - 520, 1040, 1040);
    }
    // Слоистые облака: снизу подсвечены, сверху сиреневые.
    for (let i = 0; i < 64; i++) {
      const cx = rnd(i) * w, cy = h * (0.17 + rnd(i + 90) * 0.28), len = 80 + rnd(i + 40) * 230, t = 5 + rnd(i + 70) * 13;
      for (let k = 0; k < 7; k++) {
        const x = cx + (rnd(i * 9 + k) - 0.5) * len * 1.5, y = cy + (rnd(i * 7 + k + 3) - 0.5) * t * 2.2, rx = len * (0.22 + rnd(i + k) * 0.3);
        for (const ox of [-w, 0, w]) {
          g.fillStyle = `rgba(255,${150 + Math.floor(rnd(k + i) * 60)},150,.16)`; g.beginPath(); g.ellipse(x + ox, y + t * 0.45, rx, t, 0, 0, 7); g.fill();
          g.fillStyle = 'rgba(120,80,165,.13)'; g.beginPath(); g.ellipse(x + ox, y - t * 0.3, rx * 0.9, t * 0.8, 0, 0, 7); g.fill();
        }
      }
    }
    // Дальние силуэты, тающие в дымке.
    for (const [base, c, k] of [[0.512, 'rgba(196,112,140,.75)', 1], [0.522, 'rgba(140,78,130,.85)', 2]] as const) {
      g.fillStyle = c;
      for (let i = 0; i < 150; i++) { const x = (i / 150) * w, bw = 8 + rnd(i * k + 5) * 18, bh = 8 + rnd(i * k + 200) ** 2 * 62; g.fillRect(x, h * base - bh, bw, bh + 40); }
      g.fillRect(0, h * base + 30, w, 20);
    }
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + rnd(i) * 0.5})`; g.fillRect(rnd(i + 300) * w, rnd(i + 500) * h * 0.17, 2, 2); }
  });
}

function facade() {
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#6a5480'; g.fillRect(0, 0, w, h);
    const cs = ['#ffd58a', '#ffbe6b', '#ffe9b8', '#8fe3f5', '#4c3a68', '#4c3a68', '#54406f', '#5d4779'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = cs[Math.floor(rnd(x * 31 + y * 17) * cs.length)]; g.fillRect(x * 32 + 6, y * 32 + 7, 20, 18); }
  });
}

/** Город: одна сетка на все здания, дальние растворены в закате цветом вершин. */
function city(): THREE.Mesh {
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  const near = new THREE.Color('#9a7fb0'), far = new THREE.Color('#f29c8c'), warm = new THREE.Color('#ffb27a'), c = new THREE.Color();
  const GROUND = -46;
  let made = 0;
  for (let i = 0; made < 150 && i < 900; i++) {
    const a = rnd(i) * Math.PI * 2, d = 48 + rnd(i + 1000) ** 0.8 * 92, x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d;
    if (Math.abs(x) < 42 && Math.abs(z) < 34) continue;
    made++;
    const w = 7 + rnd(i + 2) * 11, l = 7 + rnd(i + 3) * 11, k = (d - 48) / 92;
    // Ближние дома ниже нашего этажа, чтобы закат не закрывало; башни торчат только вдали.
    const top = k > 0.45 && rnd(i + 4) > 0.72 ? 6 + rnd(i + 5) * 24 : -24 + rnd(i + 5) * (14 + k * 24);
    const f = 3.4;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (nx * -x + nz * -z <= 0) continue; // видны только стороны, обращённые к офису
      const hw = nx ? l / 2 : w / 2, cx = x + (nx * w) / 2, cz = z + (nz * l) / 2, tx = -nz, tz = nx;
      const sun = Math.max(0, nx * SUN_DIR.x + nz * SUN_DIR.z);
      c.copy(near).lerp(far, 0.15 + k * 0.7).lerp(warm, sun * 0.5);
      const o = pos.length / 3, uo = Math.floor(rnd(i + 8) * 16) / 16;
      for (const [s, y] of [[-1, GROUND], [1, GROUND], [1, top], [-1, top]]) {
        pos.push(cx + tx * s * -hw, y, cz + tz * s * -hw); uv.push(uo + (s * hw) / (f * 16), (y - GROUND) / (f * 16));
        const fog = y < 0 ? 1.12 : 1; col.push(c.r * fog, c.g * fog, c.b * fog);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const o = pos.length / 3; c.copy(near).lerp(far, 0.25 + k * 0.6);
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) { pos.push(x + (sx * w) / 2, top, z + (sz * l) / 2); uv.push(0.001, 0.001); col.push(c.r * 1.3, c.g * 1.2, c.b * 1.2); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  const t = facade(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide }));
  m.name = 'city'; m.matrixAutoUpdate = false;
  return m;
}

/** Окружение для бликов: полоса закатных окон, светлые потолочные панели, тёплый пол. Яркости выше единицы. */
export function environmentMap(): THREE.DataTexture {
  const w = 128, h = 64, data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat;
  const c = new THREE.Color(), ceil = new THREE.Color('#cfc6da'), wall = new THREE.Color('#a596b4'), floor = new THREE.Color('#8a6a5c'), sunset = new THREE.Color('#ffb070'), lamp = new THREE.Color('#fff0dc');
  const su = uOf(SUN_DIR.x, SUN_DIR.z);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = (y + 0.5) / h, u = (x + 0.5) / w; // v=0 — низ развёртки у DataTexture
    const el = (v - 0.5) * 180, ud = Math.min(Math.abs(u - su), 1 - Math.abs(u - su));
    c.copy(el > 0 ? wall : floor);
    if (el > 0) c.lerp(ceil, Math.min(1, el / 45)); else c.lerp(wall, Math.max(0, 1 + el / 25) * 0.7);
    if (el > -4 && el < 24 && Math.floor(u * 24) % 3 !== 0) c.copy(sunset).multiplyScalar(1.1 + 3.4 * Math.max(0, 1 - ud * 5));
    if (el > 38 && el < 74 && Math.floor(u * 16) % 4 === 0 && Math.floor(el / 9) % 2 === 0) c.copy(lamp).multiplyScalar(5);
    const o = (y * w + x) * 4;
    data[o] = half(c.r); data[o + 1] = half(c.g); data[o + 2] = half(c.b); data[o + 3] = half(1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}

export function createSky(): THREE.Group {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(190, 40, 24), new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, toneMapped: false, fog: false, depthWrite: false }));
  dome.name = 'sky'; dome.renderOrder = -10; dome.matrixAutoUpdate = false; dome.frustumCulled = false;
  g.add(dome, city());
  return g;
}
