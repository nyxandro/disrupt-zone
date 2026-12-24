/** За окнами фонда — не город, а пещера: башни из монет с горящими окнами, сталактиты, реки наличных. Отсюда же отражения для золота. */
import * as THREE from 'three';
import { canvasTexture } from '../../../gfx/kit';
import { fill, rng } from '../../../world/skins/paint';

/** Свет сверху, чуть с юго-запада: будто от люстр под самым сводом. */
export const VC_SUN = new THREE.Vector3(-0.3, 0.9, 0.26).normalize();

const vault = () => canvasTexture(1024, 512, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h), r = rng(5);
  for (const [k, c] of [[0, '#0b1d1c'], [0.2, '#123331'], [0.36, '#1d4f45'], [0.46, '#7d6a2e'], [0.5, '#ffb84a'], [0.54, '#a8521e'], [1, '#3a1420']] as const) q.addColorStop(k, c);
  g.fillStyle = q; g.fillRect(0, 0, w, h); g.filter = 'blur(6px)';
  for (let i = 0; i < 130; i++) { const x = r() * w, k = r(), y = h * (0.08 + k * 0.42), rx = 30 + r() * 120; for (const ox of [-w, 0, w]) { g.fillStyle = k > 0.75 ? 'rgba(255,200,110,.10)' : i % 2 ? 'rgba(80,200,170,.06)' : 'rgba(4,16,18,.18)'; g.beginPath(); g.ellipse(x + ox, y, rx, 5 + r() * 14, 0, 0, 7); g.fill(); } } g.filter = 'none';
  for (let i = 0; i < 160; i++) fill(g, `rgba(255,220,140,${0.3 + r() * 0.6})`, r() * w, h * (0.1 + r() * 0.36), 1.5, 1.5);
});
/** Башня из монет: рёбра-гурты и окошки кассиров. */
const stack = () => canvasTexture(256, 512, (g, w, h) => { const r = rng(3); for (let i = 0; i < 32; i++) { const y = (i * h) / 32; fill(g, ['#c98a2a', '#e0a436', '#b87a22', '#f0bd4e'][i % 4]!, 0, y, w, h / 32); fill(g, '#5a300c', 0, y, w, 2); fill(g, 'rgba(255,240,190,.6)', 0, y + 3, w, 2); for (let k = 0; k < 24; k++) fill(g, 'rgba(90,46,8,.35)', (k * w) / 24, y, 3, h / 32); if (i % 2) for (let k = 0; k < 8; k++) if (r() > 0.45) fill(g, r() > 0.3 ? '#fff2c0' : '#7cffc0', k * 32 + 8, y + 5, 12, 7); } });

export function vcSky(): THREE.Object3D {
  const root = new THREE.Group(), r = rng(11);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(190, 32, 20), new THREE.MeshBasicMaterial({ map: vault(), side: THREE.BackSide, toneMapped: false, fog: false, depthWrite: false })); dome.name = 'sky'; dome.renderOrder = -10; dome.frustumCulled = false; root.add(dome);
  // Видно пещеру только из южных окон: всё стоит к югу от зала.
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], near = new THREE.Color('#ffffff'), far = new THREE.Color('#5a7a58'), c = new THREE.Color();
  const tube = (x: number, z: number, y0: number, y1: number, R0: number, R1: number, k: number, dark: number) => { const n = 12, o = pos.length / 3; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, s = 0.55 + 0.45 * Math.max(0, Math.cos(a + 2.6)); for (const [y, R] of [[y0, R0], [y1, R1]] as const) { pos.push(x + Math.sin(a) * R, y, z + Math.cos(a) * R); uv.push((i / n) * 2, dark ? 0.001 : (y - y0) / 26); c.copy(near).lerp(far, k).multiplyScalar(s * (dark || 1)); col.push(c.r, c.g, c.b); } if (i) { const b = o + i * 2; idx.push(b - 2, b, b - 1, b - 1, b, b + 1); } } if (!dark) { const t = pos.length / 3; pos.push(x, y1, z); uv.push(0.5, 0.02); c.copy(near).lerp(far, k); col.push(c.r, c.g, c.b); for (let i = 0; i < n; i++) idx.push(t, o + i * 2 + 1, o + i * 2 + 3); } };
  for (let i = 0; i < 44; i++) { const k = r(), x = -46 + (r() - 0.5) * (70 + k * 150), z = 62 + k * 100, R = 3 + r() * 4; tube(x, z, -14, 2 + r() * (12 + k * 26), R, R, k * 0.8, 0); }
  for (let i = 0; i < 50; i++) { const k = r(), x = -46 + (r() - 0.5) * (60 + k * 160), z = 56 + k * 100, L = 8 + r() * 22; tube(x, z, 46 - L, 48, 0.1, 1.6 + r() * 3, k * 0.6, 0.22); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  const map = stack(); map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const towers = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide, toneMapped: false, fog: false })); towers.name = 'vc-cavern'; root.add(towers);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 130).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8a5a1c', fog: false })); ground.position.set(-46, -12, 112); root.add(ground);
  return root;
}

/** Что отражают мрамор и золото: тёмный зал, ряды тёплых ламп, изумрудная и бордовая полосы по горизонту. */
export function vcEnvironment(): THREE.DataTexture {
  const w = 128, h = 64, data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat, c = new THREE.Color(), top = new THREE.Color('#7a5638'), wall = new THREE.Color('#4a2230'), floor = new THREE.Color('#3a2a30'), lamp = new THREE.Color('#ffd89a'), em = new THREE.Color('#2fe0a0'), ro = new THREE.Color('#ff5a6a');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w, el = ((y + 0.5) / h - 0.5) * 180;
    c.copy(el > 0 ? wall : floor); if (el > 0) c.lerp(top, Math.min(1, el / 45)); else c.lerp(wall, Math.max(0, 1 + el / 25));
    const cell = Math.floor(u * 64) % 2; if (el > 7 && el < 10) c.copy(cell ? em : ro).multiplyScalar(0.5);
    if (el > 22 && el < 27 && (u * 20) % 1 < 0.6) c.copy(lamp).multiplyScalar(1.7);
    if (el > 48 && el < 72 && (u * 8) % 1 < 0.42) c.copy(lamp).multiplyScalar(2.6);
    const o = (y * w + x) * 4; data[o] = half(c.r); data[o + 1] = half(c.g); data[o + 2] = half(c.b); data[o + 3] = half(1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}
