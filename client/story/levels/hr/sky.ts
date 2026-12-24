/** Ночь 31 декабря за окнами небоскрёба: лиловое зарево, город внизу, башня с часами на 23:59, снег. Салют — в fireworks.ts. */
import * as THREE from 'three';
import { canvasTexture } from '../../../gfx/kit';
import { fill, rng } from '../../../world/skins/paint';

export const HR_SUN = new THREE.Vector3(0.24, 0.93, 0.28).normalize();
const RADIUS = 260;
/** Улицы так далеко внизу: этажи HR — выше всех крыш. */
const GROUND = -95;

function dome(): THREE.Mesh {
  const map = canvasTexture(1024, 512, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h), r = rng(31);
    for (const [k, c] of [[0, '#140f3a'], [0.2, '#231a5c'], [0.36, '#4a2a86'], [0.45, '#8a3f9c'], [0.495, '#e0679f'], [0.52, '#ff9a8f'], [0.56, '#5a2f7a'], [0.7, '#2a1c52'], [1, '#191238']] as const) q.addColorStop(k, c);
    g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.filter = 'blur(8px)';
    for (let i = 0; i < 110; i++) { const x = r() * w, k = r(), y = h * (0.1 + k * 0.4), rx = 50 + r() * 150, ry = 4 + r() * 15; for (const o of [-w, 0, w]) { g.fillStyle = k > 0.7 ? 'rgba(255,170,190,.09)' : i % 3 ? 'rgba(150,110,220,.08)' : 'rgba(20,12,60,.16)'; g.beginPath(); g.ellipse(x + o, y, rx, ry, 0, 0, 7); g.fill(); } }
    g.filter = 'none';
    for (let i = 0; i < 380; i++) { const y = r() ** 1.3 * h * 0.4, s = r() > 0.92 ? 2 : 1; g.fillStyle = `rgba(255,240,255,${0.3 + r() * 0.7})`; g.fillRect(r() * w, y, s, s); }
  });
  map.wrapS = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 40, 24), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, toneMapped: false, fog: false, depthWrite: false }));
  m.name = 'hr-sky'; m.renderOrder = -10; m.matrixAutoUpdate = false; m.frustumCulled = false; return m;
}

/** Лист фасадов: четыре вида окон, внизу листа — узкая полоса чистых цветов для неона и крыш. */
const facades = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#241a4c', 0, 0, w, h); const r = rng(77);
  for (let k = 0; k < 4; k++) {
    const x0 = k * 256, tone = ['#2b2058', '#331f56', '#22204f', '#3a2458'][k]!; fill(g, tone, x0, 0, 256, h);
    for (let y = 0; y < 48; y++) { const row = r(); for (let x = 0; x < 12; x++) { const lit = r() < (row > 0.8 ? 0.9 : 0.36); fill(g, lit ? ['#ffd9a0', '#ff9ec4', '#9ff0dc', '#ffc27a', '#d8c4ff', '#fff2d8'][Math.floor(r() * 6)]! : '#1b1440', x0 + x * 21 + 4, y * 20 + 5, k % 2 ? 15 : 12, k > 1 ? 7 : 12); } }
  }
  ['#ffffff', '#1c1440', '#3a2a6e', '#ffffff'].forEach((c, i) => fill(g, c, i * 256, h - 20, 256, 20));
});
interface Buf { pos: number[]; uv: number[]; col: number[]; idx: number[] }
type V = readonly [number, number, number];
function face(b: Buf, p: readonly V[], uv: readonly (readonly [number, number])[], c: THREE.Color) { const o = b.pos.length / 3; p.forEach((v, i) => { b.pos.push(...v); b.uv.push(...uv[i]!); b.col.push(c.r, c.g, c.b); }); b.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }

function city(): THREE.Mesh {
  const b: Buf = { pos: [], uv: [], col: [], idx: [] }, r = rng(505), near = new THREE.Color('#b7a4f2'), far = new THREE.Color('#ff9fb4'), c = new THREE.Color();
  const pure = (k: number) => { const u = (k * 256 + 128) / 1024; return [[u, 0.006], [u + 0.01, 0.006], [u + 0.01, 0.012], [u, 0.012]] as const; };
  const tower = (x: number, z: number, w: number, l: number, top: number, k: number, neon: string | null) => {
    const kind = Math.floor(r() * 4), v1 = Math.min(0.97, (top - GROUND) / 190);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (nx * -x + nz * -z <= 0) continue;
      const hw = (nx ? l : w) / 2, cx = x + (nx * w) / 2, cz = z + (nz * l) / 2, tx = -nz, tz = nx, at = (s: number, y: number): V => [cx + tx * s * -hw, y, cz + tz * s * -hw];
      c.copy(near).lerp(far, k).multiplyScalar(nx ? 0.8 : 1.05); const u0 = kind / 4 + 0.004, u1 = kind / 4 + Math.min(0.245, (hw * 2) / 90), v0 = 0.03;
      face(b, [at(-1, GROUND), at(1, GROUND), at(1, top), at(-1, top)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c);
      if (!neon) continue;
      c.set(neon).multiplyScalar(3.4); const off = (s: number, y: number): V => { const p = at(s, y); return [p[0] + nx * 0.25, y, p[2] + nz * 0.25]; }, e = 0.4 / hw;
      for (const s of [-1, 1]) face(b, [off(s - e, top - 40), off(s + e, top - 40), off(s + e, top), off(s - e, top)], pure(0), c);
      for (const y of [top, top - 8]) face(b, [off(-1, y - 0.9), off(1, y - 0.9), off(1, y), off(-1, y)], pure(0), c);
    }
    // Крыши видно сверху: снег.
    c.set('#8f86c8').multiplyScalar(0.9 + r() * 0.3); face(b, [[x - w / 2, top, z + l / 2], [x + w / 2, top, z + l / 2], [x + w / 2, top, z - l / 2], [x - w / 2, top, z - l / 2]], pure(3), c);
  };
  for (let i = 0; i < 230; i++) {
    const a = (i / 230) * Math.PI * 2 + r() * 0.06, k = r(), d = 96 + k * 135, tall = r() > 0.8, x = Math.cos(a) * d * 1.12, z = Math.sin(a) * d;
    // Там, куда уходит бесконечная приёмная, башен нет: они торчали бы сквозь её стены.
    if (x < -60 && Math.abs(z + 5) < 34) continue;
    tower(x, z, 12 + r() * 16, 12 + r() * 16, tall ? 6 + r() * 34 * (0.4 + k) : -72 + r() * 62, k * 0.8, tall ? ['#ff4f9e', '#4ff0cf', '#ffc65a', '#b48cff'][i % 4]! : null);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); geo.setIndex(b.idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: facades(), vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide })); m.name = 'hr-city'; m.matrixAutoUpdate = false; m.renderOrder = -8; return m;
}

/** Улицы: сетка огней далеко внизу. */
function streets(): THREE.Mesh {
  const map = canvasTexture(1024, 1024, (g, w, h) => {
    fill(g, '#1a1238', 0, 0, w, h); const r = rng(12);
    for (let i = 0; i <= 12; i++) for (const v of [0, 1]) { const p = (i / 12) * w, q = v ? g.createLinearGradient(0, p - 9, 0, p + 9) : g.createLinearGradient(p - 9, 0, p + 9, 0); q.addColorStop(0, 'rgba(255,140,120,0)'); q.addColorStop(0.5, i % 3 ? 'rgba(255,170,120,.8)' : 'rgba(255,220,180,1)'); q.addColorStop(1, 'rgba(255,140,120,0)'); g.fillStyle = q; if (v) g.fillRect(0, p - 9, w, 18); else g.fillRect(p - 9, 0, 18, h); }
    for (let i = 0; i < 2600; i++) { const road = r() > 0.4, k = Math.floor(r() * 13) / 12, a = r() * w, o = (r() - 0.5) * 10; g.fillStyle = road ? (r() > 0.5 ? '#fff0d0' : '#ff4f6a') : ['#ffcf8a', '#9ff0dc', '#ff9ec4'][Math.floor(r() * 3)]!; if (road) { if (r() > 0.5) g.fillRect(k * w + o, a, 2, 3); else g.fillRect(a, k * h + o, 3, 2); } else g.fillRect(r() * w, r() * h, 2, 2); }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(3, 3); map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.CircleGeometry(RADIUS * 0.94, 48), new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.y = GROUND; m.renderOrder = -9; m.name = 'hr-streets'; return m;
}

/** Башня корпорации напротив окон кабинета и вестибюля: часы встали на 23:59, экран показывает директора. */
function clockTower(x: number, z: number, top: number): THREE.Mesh {
  const map = canvasTexture(512, 1024, (g, w, h) => {
    fill(g, '#2a1a52', 0, 0, w, h); const r = rng(9); for (let y = 0; y < 46; y++) for (let i = 0; i < 16; i++) fill(g, r() > 0.55 ? ['#ff9ec4', '#ffd9a0', '#9ff0dc'][i % 3]! : '#1b1140', 18 + i * 30, 420 + y * 13, 20, 7);
    g.fillStyle = '#ff4f96'; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); g.fillRect(0, 392, w, 10);
    const X = w / 2, Y = 200, R = 160; g.shadowColor = '#ff7db4'; g.shadowBlur = 40; g.fillStyle = '#fff2e2'; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#ff4f96'; g.lineWidth = 16; g.stroke();
    g.strokeStyle = '#3a1a56'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.lineWidth = i % 3 ? 7 : 15; g.beginPath(); g.moveTo(X + Math.sin(a) * R * 0.78, Y - Math.cos(a) * R * 0.78); g.lineTo(X + Math.sin(a) * R * 0.9, Y - Math.cos(a) * R * 0.9); g.stroke(); }
    const hand = (a: number, l: number, lw: number) => { g.lineWidth = lw; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.sin(a) * l, Y - Math.cos(a) * l); g.stroke(); }; hand(-0.0087, R * 0.52, 18); hand(-0.105, R * 0.76, 11);
    g.fillStyle = '#ff4f96'; g.beginPath(); g.arc(X, Y, 16, 0, 7); g.fill(); g.font = '900 60px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ff8fc0'; g.fillText('ГигаЧё', X, 38, 420);
  });
  const g = new THREE.PlaneGeometry(38, 76), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false, side: THREE.DoubleSide })); m.position.set(x, top - 38, z); m.rotation.y = Math.atan2(-x, -z); m.renderOrder = -7; m.name = 'hr-clock'; return m;
}

/** Снег за окнами: столб вокруг здания, внутрь не попадает. Падает сдвигом в шейдере. */
function snowfall(): THREE.Points {
  const n = 2600, r = rng(3), pos = new Float32Array(n * 3), seed = new Float32Array(n), X0 = -74, X1 = 70, Z0 = -45, Z1 = 45, OUT = 16;
  for (let i = 0; i < n; i++) {
    const k = r(), side = Math.floor(r() * 4), d = r() * OUT, x = side < 2 ? X0 + k * (X1 - X0) : side === 2 ? X1 + d - 4 : X0 - d, z = side === 0 ? Z1 + d - 4 : side === 1 ? Z0 - d + 4 : Z0 + k * (Z1 - Z0);
    pos.set([x, r() * 60, z], i * 3); seed[i] = r();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: SNOW,
    vertexShader: 'attribute float seed; uniform float uTime; varying float vA; void main(){ vec3 p = position; float v = 1.6 + seed * 1.9; p.y = mod(position.y - uTime * v, 60.) - 14.; p.x += sin(uTime * (.5 + seed) + seed * 40.) * .7; p.z += cos(uTime * (.4 + seed) + seed * 70.) * .7; vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = min(9., (46. + seed * 50.) / -q.z); vA = .55 + .45 * seed; }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(1., .95, 1., vA * smoothstep(.5, .15, d)); }',
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = -5; p.name = 'hr-snow'; return p;
}
/** Часы снега двигает живость уровня. */
export const SNOW = { uTime: { value: 0 } };

export function hrSky(): THREE.Group {
  const g = new THREE.Group();
  g.add(dome(), streets(), city(), clockTower(196, 34, 62), clockTower(-60, 190, 34), snowfall());
  return g;
}

/** Что отражают глянцевые полы: кремовый потолок с круглыми лампами, розовый и мятный неон по поясу, тёмное окно. */
export function hrEnvironment(): THREE.DataTexture {
  const w = 128, h = 64, data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat, c = new THREE.Color();
  const top = new THREE.Color('#d9b7c2'), wall = new THREE.Color('#a87a96'), floor = new THREE.Color('#8f6f88'), pink = new THREE.Color('#ff4f96'), mint = new THREE.Color('#43e6c0'), lamp = new THREE.Color('#fff0d8'), night = new THREE.Color('#3a2468');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w, el = ((y + 0.5) / h - 0.5) * 180; c.copy(el > 0 ? wall : floor);
    if (el > 0) c.lerp(top, Math.min(1, el / 46)); else c.lerp(wall, Math.max(0, 1 + el / 24));
    const s = Math.floor(u * 6) % 2; if (el > 4 && el < 44 && Math.floor(u * 9) % 3 === 0) c.copy(night);
    if (el > 7 && el < 10) c.copy(s ? pink : mint).multiplyScalar(1.7); if (el > 27 && el < 29) c.copy(s ? mint : pink).multiplyScalar(1.1);
    const du = ((u * 8) % 1) - 0.5, de = ((el - 46) / 18) % 1 - 0.5; if (el > 46 && el < 82 && du * du * 4 + de * de * 2 < 0.3) c.copy(lamp).multiplyScalar(2);
    const o = (y * w + x) * 4; data[o] = half(c.r); data[o + 1] = half(c.g); data[o + 2] = half(c.b); data[o + 3] = half(1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}
