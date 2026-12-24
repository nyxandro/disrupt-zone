/** Полдень над песчаным городом: небо с облаками, дома за стенами арены, башни, пальмы, ангар и реклама, отражения. */
import * as THREE from 'three';
import { DUST } from '../../shared/maps/dust';
import { canvasTexture } from '../gfx/kit';
import { text } from './props/paint';

/** Юго-запад, высоко: тени короче самих стен, но боковые стороны домов ещё освещены. */
export const DUST_SUN = new THREE.Vector3(-0.5, 0.79, 0.36).normalize();
/** Время для облаков и мигалок; двигают украшения карты. */
export const DUST_TIME = { value: 0 };
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const HAZE = new THREE.Color('#e9d2a6');

// ───────────────────────── Купол и облака ─────────────────────────
function dome(): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(215, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uSun: { value: DUST_SUN } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 uSun; varying vec3 vD;
      void main(){ vec3 d=normalize(vD); float h=max(d.y,0.);
        vec3 c=mix(vec3(.82,.74,.56),vec3(.36,.70,.98),smoothstep(.0,.15,h)); c=mix(c,vec3(.08,.38,.95),smoothstep(.08,.42,h)); c=mix(c,vec3(.02,.17,.72),smoothstep(.38,1.,h));
        float s=dot(d,uSun);
        c+=vec3(.34,.28,.16)*pow(max(s,0.),10.)+vec3(.5,.42,.25)*pow(max(s,0.),90.);
        c=mix(c,vec3(2.6,2.2,1.4),smoothstep(.9966,.9974,s));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  m.name = 'sky'; m.renderOrder = -10; m.matrixAutoUpdate = false; m.frustumCulled = false;
  return m;
}

/** Облака-игрушки: ватные шары с плоским низом, четыре формы на листе. */
function clouds(): THREE.Mesh {
  const W = 512, H = 256;
  const map = canvasTexture(W * 2, H * 2, (g) => {
    for (let i = 0; i < 4; i++) {
      const ox = (i % 2) * W, oy = Math.floor(i / 2) * H, puffs: [number, number, number][] = [], n = 11 + i * 2;
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, bell = Math.sin(t * Math.PI), r = 30 + bell * (30 + rnd(i * 31 + k) * 30); puffs.push([60 + t * (W - 120), 192 - r * 0.62 - bell * rnd(i * 17 + k + 3) * 54, r]); }
      g.save(); g.beginPath(); g.rect(ox, oy, W, 200); g.clip(); g.translate(ox, oy);
      const layer = (c: string, dx: number, dy: number, k: number) => { g.fillStyle = c; for (const [x, y, r] of puffs) { g.beginPath(); g.arc(x + dx * r, y + dy * r, r * k, 0, 7); g.fill(); } };
      layer('#a9c4de', 0, 0, 1); layer('#cfe0ee', -0.04, -0.09, 0.95); layer('#f1f6f8', -0.1, -0.2, 0.84); layer('#ffffff', -0.18, -0.32, 0.62);
      g.restore();
    }
  });
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], R = 200;
  for (let i = 0; i < 15; i++) {
    const a = ((i + rnd(i) * 0.7) / 15) * Math.PI * 2, el = 0.15 + rnd(i + 40) ** 1.6 * 0.42, w = 22 + rnd(i + 70) * 24, h = w * 0.5, cell = i % 4;
    const d = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), r = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), up = r.clone().cross(d), o = pos.length / 3;
    if (up.y < 0) up.negate();
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = d.clone().multiplyScalar(R).addScaledVector(r, x * w).addScaledVector(up, y * h); pos.push(p.x, p.y, p.z); uv.push(((cell % 2) + (x > 0 ? 0.99 : 0.01)) / 2, 1 - (Math.floor(cell / 2) + (y > 0 ? 0.01 : 0.99)) / 2); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mt = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.96 });
  // Плывут едва заметно: полный круг примерно за двадцать минут.
  mt.onBeforeCompile = (s) => { s.uniforms.uT = DUST_TIME; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', 'float an = uT * 0.005; vec3 transformed = vec3(position.x * cos(an) - position.z * sin(an), position.y, position.x * sin(an) + position.z * cos(an));'); };
  const m = new THREE.Mesh(geo, mt); m.name = 'clouds'; m.renderOrder = -9; m.frustumCulled = false; m.matrixAutoUpdate = false;
  return m;
}

// ───────────────────────── Город за стенами ─────────────────────────
/** Копилка граней: цвет сразу с солнцем, тенью и дымкой расстояния, поэтому город рисуется одним дешёвым вызовом. */
class Diorama {
  private pos: number[] = []; private col: number[] = []; private idx: number[] = [];
  private c = new THREE.Color(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private n = new THREE.Vector3();
  quad(p: readonly THREE.Vector3[], color: string, lit = true) {
    const o = this.pos.length / 3; this.n.copy(this.a.subVectors(p[1], p[0]).cross(this.b.subVectors(p[2], p[0]))).normalize();
    const cx = (p[0].x + p[1].x + p[2].x) / 3, cz = (p[0].z + p[1].z + p[2].z) / 3, sun = Math.max(0, this.n.dot(DUST_SUN));
    this.c.set(color); if (lit) this.shade(sun, this.n.y); this.c.lerp(HAZE, THREE.MathUtils.clamp((Math.hypot(cx, cz) - 38) / 190, 0, 0.62));
    for (const v of p) { this.pos.push(v.x, v.y, v.z); this.col.push(this.c.r, this.c.g, this.c.b); }
    for (let i = 1; i + 1 < p.length; i++) this.idx.push(o, o + i, o + i + 1);
  }
  private shade(sun: number, up: number) { const k = sun * 1.05, s = 0.40 + up * 0.08; this.c.setRGB(this.c.r * (s * 0.92 + k), this.c.g * (s * 1.0 + k * 0.96), this.c.b * (s * 1.2 + k * 0.84)); }
  /** Коробка с поворотом a вокруг Y; низ не рисуется. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, a = 0, top = color) {
    const c = Math.cos(a), s = Math.sin(a), P = (lx: number, ly: number, lz: number) => new THREE.Vector3(x + lx * c + lz * s, y + ly, z - lx * s + lz * c), W = w / 2, D = d / 2;
    this.quad([P(-W, 0, D), P(W, 0, D), P(W, h, D), P(-W, h, D)], color); this.quad([P(W, 0, -D), P(-W, 0, -D), P(-W, h, -D), P(W, h, -D)], color);
    this.quad([P(W, 0, D), P(W, 0, -D), P(W, h, -D), P(W, h, D)], color); this.quad([P(-W, 0, -D), P(-W, 0, D), P(-W, h, D), P(-W, h, -D)], color);
    this.quad([P(-W, h, D), P(W, h, D), P(W, h, -D), P(-W, h, -D)], top);
  }
  /** Тело вращения: пары [радиус, высота]. */
  lathe(x: number, y: number, z: number, prof: readonly (readonly [number, number])[], color: string, seg = 14) {
    for (let i = 0; i < seg; i++) for (let k = 0; k + 1 < prof.length; k++) {
      const a0 = (i / seg) * 6.2832, a1 = ((i + 1) / seg) * 6.2832, V = (a: number, [r, h]: readonly [number, number]) => new THREE.Vector3(x + Math.sin(a) * r, y + h, z + Math.cos(a) * r);
      const q = [V(a0, prof[k]), V(a1, prof[k]), V(a1, prof[k + 1]), V(a0, prof[k + 1])];
      this.quad(prof[k][0] === 0 ? [q[0], q[2], q[3]] : prof[k + 1][0] === 0 ? [q[0], q[1], q[2]] : q, color);
    }
  }
  beam(a: THREE.Vector3, b: THREE.Vector3, w: number, color: string) {
    const d = b.clone().sub(a), side = new THREE.Vector3(-(a.z + b.z), 0, a.x + b.x).cross(d).cross(d).normalize().multiplyScalar(w / 2);
    this.quad([a.clone().add(side), a.clone().sub(side), b.clone().sub(side), b.clone().add(side)], color, false);
  }
  build(name: string): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx);
    const mt = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    // Марево: дальние дома чуть дрожат в горячем воздухе, примерно на пиксель.
    mt.onBeforeCompile = (s) => { s.uniforms.uT = DUST_TIME; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.x += sin(position.y * 0.8 + uT * 2.3 + position.x * 0.05) * 0.0011 * gl_Position.w;'); };
    const m = new THREE.Mesh(g, mt); m.name = name; m.matrixAutoUpdate = false; m.frustumCulled = false;
    return m;
  }
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const { min: LO, max: HI } = DUST.bounds;
const CX = (LO[0] + HI[0]) / 2, CZ = (LO[2] + HI[2]) / 2, HX = (HI[0] - LO[0]) / 2, HZ = (HI[2] - LO[2]) / 2;
/** Точка за стеной арены: азимут (0 — север, дальше на восток) и расстояние от её прямоугольной границы. */
const outside = (deg: number, far: number): [number, number] => {
  const a = (deg * Math.PI) / 180, dx = Math.sin(a), dz = -Math.cos(a), k = Math.min((HX + far) / Math.max(1e-6, Math.abs(dx)), (HZ + far) / Math.max(1e-6, Math.abs(dz)));
  return [CX + dx * k, CZ + dz * k];
};
const GROUND = -0.6;
const WALLS = ['#e9c088', '#dfb077', '#f0cd9a', '#d8a56c', '#e6b98a', '#efd2a6'], SHUTTERS = ['#2f8fb5', '#35a39a', '#c8553d', '#7d5a36'];

function house(d: Diorama, i: number, x: number, z: number, w: number, h: number, l: number) {
  const wall = WALLS[i % WALLS.length], roof = '#d9b584'; d.box(x, GROUND, z, w, h, l, wall, 0, roof);
  const top = GROUND + h, t = 0.35;
  // Парапет с зубцами или простой бортик.
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const len = nx ? l : w, cx = x + nx * (w / 2 - t / 2), cz = z + nz * (l / 2 - t / 2);
    d.box(cx, top, cz, nx ? t : len, 0.6, nx ? len : t, wall);
    if (i % 3 === 0) for (let k = 0, n = Math.max(2, Math.floor(len / 1.7)); k < n; k++) { const o = ((k + 0.5) / n - 0.5) * len; d.box(cx + (nx ? 0 : o), top + 0.6, cz + (nx ? o : 0), nx ? t : 0.8, 0.7, nx ? 0.8 : t, wall); }
    if (nx * (CX - x) + nz * (CZ - z) <= 0) continue;
    // Окна со ставнями только на сторонах, обращённых к арене, и только выше её стен.
    const cols = Math.max(1, Math.floor(len / 2.8)), px = x + nx * (w / 2 + 0.03), pz = z + nz * (l / 2 + 0.03);
    for (let y = top - 2.6; y > 3.5; y -= 3.1) for (let k = 0; k < cols; k++) {
      if (rnd(i * 53 + k * 7 + y) < 0.22) continue;
      const o = ((k + 0.5) / cols - 0.5) * len, W = 0.55, q = (a: number, b: number, y0: number, y1: number, e: number, c: string) => { const f = (s: number, yy: number) => V(px + nx * e + nz * (o + s), yy, pz + nz * e - nx * (o + s)); const A = nx ? b : a, B = nx ? a : b; d.quad([f(A, y0), f(B, y0), f(B, y1), f(A, y1)], c, false); };
      q(-W, W, y, y + 1.6, 0, '#4b3a3a'); q(-W - 0.12, W + 0.12, y - 0.16, y, 0.02, '#f3d9ad');
      const sc = SHUTTERS[(i + k) % SHUTTERS.length]; if (rnd(i + k * 3) > 0.35) { q(-W * 2.1, -W * 1.05, y, y + 1.6, 0.02, sc); q(W * 1.05, W * 2.1, y, y + 1.6, 0.02, sc); }
    }
  }
  if (i % 4 === 1) d.box(x + w * 0.18, top, z - l * 0.12, w * 0.4, 2.6, l * 0.42, WALLS[(i + 2) % WALLS.length]);
}
function waterTower(d: Diorama, x: number, z: number, H: number, r: number) {
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) d.beam(V(x + sx * r * 0.95, GROUND, z + sz * r * 0.95), V(x + sx * r * 0.62, H, z + sz * r * 0.62), 0.5, '#6a4a3a');
  for (const k of [0.45, 0.75]) for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const s = lerp(0.95, 0.62, k) * r; d.beam(V(x + ax * s, H * k, z + az * s), V(x + bx * s, H * k, z + bz * s), 0.22, '#6a4a3a'); d.beam(V(x + ax * s, H * k, z + az * s), V(x + bx * lerp(0.95, 0.62, k - 0.3) * r, H * (k - 0.3), z + bz * lerp(0.95, 0.62, k - 0.3) * r), 0.14, '#8a6048'); }
  d.lathe(x, H, z, [[0, -r * 0.5], [r * 0.7, -r * 0.28], [r, 0], [r, r * 1.25]], '#e8efe9'); d.lathe(x, H, z, [[r * 1.02, r * 0.42], [r * 1.02, r * 0.72]], '#ff6b35');
  d.lathe(x, H, z, [[r * 1.12, r * 1.25], [r * 0.5, r * 1.75], [0, r * 1.95]], '#c8553d');
}
function mast(d: Diorama, x: number, z: number, H: number) {
  const n = 9; for (let i = 0; i < n; i++) {
    const y0 = (i / n) * H, y1 = ((i + 1) / n) * H, r0 = lerp(1.5, 0.3, i / n), r1 = lerp(1.5, 0.3, (i + 1) / n), c = i % 2 ? '#f7efe0' : '#e2483b';
    for (const s of [-1, 1]) { d.beam(V(x + s * r0, y0, z), V(x + s * r1, y1, z), 0.24, c); d.beam(V(x, y0, z + s * r0), V(x, y1, z + s * r1), 0.24, c); d.beam(V(x + s * r0, y0, z), V(x - s * r1, y1, z), 0.12, c); d.beam(V(x, y0, z + s * r0), V(x, y1, z - s * r1), 0.12, c); }
  }
  d.beam(V(x, H, z), V(x, H + 3, z), 0.14, '#e2483b');
}
function dish(d: Diorama, x: number, y: number, z: number, r: number, yaw: number) {
  const n = 16, c = Math.cos(yaw), s = Math.sin(yaw), P = (a: number, k: number, back: number) => { const lx = Math.cos(a) * r * k, ly = Math.sin(a) * r * k, lz = k * k * r * 0.42 - back; const yy = ly * 0.82 + lz * 0.57, zz = lz * 0.82 - ly * 0.57; return V(x + lx * c + zz * s, y + r + yy, z - lx * s + zz * c); };
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; d.quad([P(a, 0, 0), P(a, 0.55, 0), P(b, 0.55, 0)], '#e9eef2'); d.quad([P(a, 0.55, 0), P(a, 1, 0), P(b, 1, 0), P(b, 0.55, 0)], i % 2 ? '#f6f8fa' : '#dde5ec'); }
  d.beam(P(0, 0, 0), P(0, 0, -r * 0.8), 0.18, '#59607a'); d.box(x, GROUND, z, r * 0.45, y - GROUND + r * 0.6, r * 0.45, '#8c96ab', yaw);
}
function palm(d: Diorama, x: number, z: number, H: number, seed: number) {
  const lean = (rnd(seed) - 0.5) * 2.4; let p = V(x, GROUND, z);
  for (let i = 1; i <= 5; i++) { const q = V(x + lean * (i / 5) ** 2, GROUND + (H * i) / 5, z); d.beam(p, q, 0.62 - i * 0.05, i % 2 ? '#a5713f' : '#8e5f35'); p = q; }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.2832 + rnd(seed + i), L = 3.4 + rnd(seed + i * 3) * 1.4, dx = Math.cos(a), dz = Math.sin(a), c = i % 2 ? '#3f9c4a' : '#2f8443', at = (k: number, w: number) => V(p.x + dx * L * k - dz * w, p.y + Math.sin(k * 2.5) * 1.35 - k * k * 2.4, p.z + dz * L * k + dx * w);
    for (let k = 0; k < 3; k++) { const k0 = k / 3, k1 = (k + 1) / 3, w0 = [0.12, 0.62, 0.5][k], w1 = [0.62, 0.5, 0.02][k]; d.quad([at(k0, -w0), at(k0, w0), at(k1, w1), at(k1, -w1)], c); }
  }
}
/** Ангар дата-центра: полукруглый свод, вентиляторы, ворота. Возвращает место для вывески. */
function hangar(d: Diorama, x: number, z: number, yaw: number, L: number, R: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (lx: number, y: number, lz: number) => V(x + lx * c + lz * s, GROUND + y, z - lx * s + lz * c), n = 14, base = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI, ya = base + Math.sin(a) * R * 0.72, yb = base + Math.sin(b) * R * 0.72, xa = Math.cos(a) * R, xb = Math.cos(b) * R;
    d.quad([P(xa, ya, L / 2), P(xb, yb, L / 2), P(xb, yb, -L / 2), P(xa, ya, -L / 2)], i % 2 ? '#dfe7ee' : '#c3d0dd'); d.quad([P(0, base, L / 2), P(xa, ya, L / 2), P(xb, yb, L / 2)], '#eef3f6');
  }
  d.quad([P(-R, 0, L / 2), P(R, 0, L / 2), P(R, base, L / 2), P(-R, base, L / 2)], '#e4ebf0'); d.quad([P(R, 0, L / 2), P(R, 0, -L / 2), P(R, base, -L / 2), P(R, base, L / 2)], '#b7c5d4'); d.quad([P(-R, 0, -L / 2), P(-R, 0, L / 2), P(-R, base, L / 2), P(-R, base, -L / 2)], '#b7c5d4');
  for (let i = -2; i <= 2; i++) { const fx = i * R * 0.36, y = base + 1.4, r = R * 0.13; for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.2832, b = ((k + 1) / 12) * 6.2832; d.quad([P(fx, y, L / 2 + 0.1), P(fx + Math.cos(a) * r, y + Math.sin(a) * r, L / 2 + 0.1), P(fx + Math.cos(b) * r, y + Math.sin(b) * r, L / 2 + 0.1)], k % 2 ? '#1f3350' : '#22d3ee', false); } }
  return (y: number, w: number, h: number) => [P(-w / 2, y, L / 2 + 0.2), P(w / 2, y, L / 2 + 0.2), P(w / 2, y + h, L / 2 + 0.2), P(-w / 2, y + h, L / 2 + 0.2)] as const;
}

/** Щиты: рисованные плоскости, развёрнутые к арене. */
function boards(places: { cell: number; p: readonly THREE.Vector3[] }[]): THREE.Mesh {
  const map = canvasTexture(1024, 1024, (g) => {
    const cell = (y: number, h: number, bg: string, draw: () => void) => { g.save(); g.translate(0, y); g.beginPath(); g.rect(0, 0, 1024, h); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, 1024, h); draw(); g.restore(); };
    cell(0, 512, '#ffcf3a', () => {
      g.fillStyle = '#ffb62a'; for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(860, 420); g.arc(860, 420, 1200, (i / 18) * 6.2832, ((i + 0.5) / 18) * 6.2832); g.fill(); }
      text(g, 'ГАЛЛЮЦИНАЦИИ', 512, 128, { size: 150, max: 960, color: '#fff', stroke: '#1b1a2b', strokeW: 26 });
      text(g, 'НЕ ВОЗВРАЩАЕМ', 512, 278, { size: 140, max: 960, color: '#ff3b47', stroke: '#1b1a2b', strokeW: 26 });
      g.fillStyle = '#1b1a2b'; g.beginPath(); g.roundRect(48, 376, 640, 92, 24); g.fill(); text(g, 'и не обмениваем', 368, 424, { size: 56, max: 600, color: '#7cff5b' });
      // Шестипалая рука из генератора картинок.
      g.save(); g.translate(862, 430); g.fillStyle = '#ffb98a'; g.strokeStyle = '#1b1a2b'; g.lineWidth = 9; for (let i = 0; i < 6; i++) { g.save(); g.rotate(-0.95 + i * 0.36); g.beginPath(); g.roundRect(-14, -118 + Math.abs(i - 2.5) * 9, 28, 96, 14); g.fill(); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 6, 56, 0, 7); g.fill(); g.stroke(); g.restore();
      g.strokeStyle = '#1b1a2b'; g.lineWidth = 16; g.strokeRect(8, 8, 1008, 496);
    });
    cell(512, 200, '#103a56', () => { text(g, 'ДАТА-ЦЕНТР', 512, 78, { size: 118, max: 900, color: '#fff' }); text(g, 'охлаждение: сквозняк', 512, 162, { size: 46, max: 800, color: '#22d3ee' }); });
    cell(712, 312, '#c8402f', () => { text(g, 'ТОКЕНЫ НА РАЗЛИВ', 512, 104, { size: 104, max: 940, color: '#ffd23f', stroke: '#4a1210', strokeW: 18 }); text(g, 'контекст кончился — приходи', 512, 226, { size: 58, max: 920, color: '#fff' }); g.strokeStyle = '#ffd23f'; g.lineWidth = 12; g.strokeRect(10, 10, 1004, 292); });
  });
  const R: [number, number][] = [[1, 0.5], [0.5, 1 - 712 / 1024], [1 - 712 / 1024, 0]], pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const { cell, p } of places) { const o = pos.length / 3, [t, b] = R[cell]; p.forEach((v) => pos.push(v.x, v.y, v.z)); uv.push(0, b + 0.002, 1, b + 0.002, 1, t - 0.002, 0, t - 0.002); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, color: '#e8dcc8' })); m.name = 'boards'; m.matrixAutoUpdate = false; m.frustumCulled = false;
  return m;
}
const facing = (x: number, z: number) => Math.atan2(CX - x, CZ - z);

function town(): THREE.Object3D[] {
  const d = new Diorama();
  // Земля за стенами: кольцо с вырезом под арену, иначе оно вылезло бы в её тоннелях.
  const N = 48; for (let i = 0; i < N; i++) {
    const a = (i / N) * 360, b = ((i + 1) / N) * 360;
    for (const [f0, f1, c] of [[-0.4, 24, '#dcb47a'], [24, 60, '#d9b27c'], [60, 150, '#dfbd8c']] as const) { const [ax, az] = outside(a, f0), [bx, bz] = outside(b, f0), [ex, ez] = outside(b, f1), [gx, gz] = outside(a, f1); d.quad([V(ax, GROUND, az), V(gx, GROUND, gz), V(ex, GROUND, ez), V(bx, GROUND, bz)], c); }
  }
  // Дальние столовые горы и барханы.
  for (const [R, base, amp, c, s] of [[168, 9, 15, '#c98f68', 1], [146, 3, 8, '#dba873', 2]] as const) for (let i = 0; i < 90; i++) {
    const H = (k: number) => { const t = (k / 90) * 6.2832; const v = Math.sin(t * 3 + s) * 0.5 + Math.sin(t * 7 + s * 2) * 0.3 + Math.sin(t * 13 + s * 5) * 0.2; return base + amp * (s === 1 ? THREE.MathUtils.smoothstep(v, -0.1, 0.35) : 0.5 + v * 0.5); };
    const P = (k: number, y: number) => { const t = (k / 90) * 6.2832; return V(CX + Math.sin(t) * R, y, CZ + Math.cos(t) * R); };
    d.quad([P(i, GROUND), P(i + 1, GROUND), P(i + 1, H(i + 1)), P(i, H(i))], c, false);
  }
  const busy: [number, number, number][] = [], places: { cell: number; p: readonly THREE.Vector3[] }[] = [];
  const claim = (deg: number, far: number, r: number) => { const [x, z] = outside(deg, far); busy.push([x, z, r]); return [x, z] as const; };
  // Приметы по сторонам света: по ним удобно понимать, куда смотришь.
  const sign = (deg: number, far: number, cell: number, w: number, h: number, y: number) => {
    const [x, z] = claim(deg, far, w * 0.62), a = facing(x, z), c = Math.cos(a), s = Math.sin(a), P = (lx: number, yy: number, lz = 0) => V(x + lx * c + lz * s, yy, z - lx * s + lz * c);
    places.push({ cell, p: [P(-w / 2, y), P(w / 2, y), P(w / 2, y + h), P(-w / 2, y + h)] });
    d.quad([P(-w / 2 - 0.5, y - 0.5, -0.3), P(w / 2 + 0.5, y - 0.5, -0.3), P(w / 2 + 0.5, y + h + 0.5, -0.3), P(-w / 2 - 0.5, y + h + 0.5, -0.3)], '#4a3a3a', false);
    for (const k of [-0.36, 0.36]) { d.beam(P(w * k, GROUND, -0.5), P(w * k, y + h * 0.8, -0.5), 0.9, '#5b4a48'); d.beam(P(w * k, y, -0.5), P(w * k * 0.3, GROUND, -1), 0.4, '#6d5a55'); }
  };
  sign(8, 26, 0, 32, 16, 15.5); sign(118, 16, 2, 17, 5.4, 12.5); sign(250, 18, 2, 17, 5.4, 12);
  { const [x, z] = claim(58, 22, 21), put = hangar(d, x, z, facing(x, z), 24, 17); places.push({ cell: 1, p: put(13.4, 20, 4) }); }
  { const [x, z] = claim(326, 14, 5); waterTower(d, x, z, 16, 3.4); } { const [x, z] = claim(152, 20, 6); waterTower(d, x, z, 18, 3.8); }
  for (const [deg, far, H] of [[38, 20, 27], [286, 26, 30], [196, 24, 28]] as const) { const [x, z] = claim(deg, far, 2.5); mast(d, x, z, H); }
  { const [x, z] = claim(268, 22, 8); dish(d, x, 11, z, 6.5, facing(x, z)); } { const [x, z] = claim(95, 9, 5); dish(d, x, 9.5, z, 4, facing(x, z)); } { const [x, z] = claim(178, 18, 7); dish(d, x, 11, z, 5.5, facing(x, z)); }
  for (let i = 0; i < 26; i++) { const deg = i * 13.85 + rnd(i) * 9, far = 5 + rnd(i + 9) * 10, [x, z] = outside(deg, far); if (busy.some(([bx, bz, r]) => Math.hypot(bx - x, bz - z) < r)) continue; busy.push([x, z, 2]); palm(d, x, z, 10 + rnd(i + 20) * 6, i); }
  let made = 0;
  for (let i = 0; made < 90 && i < 1400; i++) {
    const far = 2.5 + rnd(i + 100) ** 2.6 * 62, [x, z] = outside(rnd(i) * 360, far), w = 6 + rnd(i + 2) * 7, l = 6 + rnd(i + 3) * 7, r = Math.max(w, l) * 0.62;
    if (Math.abs(x - CX) < HX + w / 2 + 1 && Math.abs(z - CZ) < HZ + l / 2 + 1 || busy.some(([bx, bz, br]) => Math.hypot(bx - x, bz - z) < r + br)) continue;
    busy.push([x, z, r]); house(d, i, x, z, w, 8.5 + rnd(i + 4) * 5 + Math.min(1, far / 30) * 8 * rnd(i + 5), l); made++;
  }
  return [d.build('town'), boards(places)];
}

/** Отражения: голубой верх, выбеленный горизонт, тёплый песок снизу и яркое пятно солнца. */
export function dustEnvironment(): THREE.DataTexture {
  const w = 128, h = 64, data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat, c = new THREE.Color(), d = new THREE.Vector3();
  const zenith = new THREE.Color(0.16, 0.36, 0.72), mid = new THREE.Color(0.42, 0.62, 0.84), horizon = new THREE.Color(0.95, 0.86, 0.68), sandNear = new THREE.Color(0.40, 0.27, 0.14), sandFar = new THREE.Color(0.66, 0.47, 0.27);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const el = ((y + 0.5) / h - 0.5) * Math.PI, az = ((x + 0.5) / w) * Math.PI * 2; // строка 0 — низ развёртки у DataTexture
    d.set(-Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    if (d.y > 0) c.copy(horizon).lerp(mid, THREE.MathUtils.smoothstep(d.y, 0.02, 0.3)).lerp(zenith, THREE.MathUtils.smoothstep(d.y, 0.3, 0.95)); else c.copy(sandFar).lerp(sandNear, Math.min(1, -d.y * 1.6));
    // Стены вокруг: светлые плоскости у горизонта дают глянцу форму.
    if (d.y > -0.08 && d.y < 0.24 && Math.floor((x / w) * 14) % 3 !== 0) c.set(d.x * DUST_SUN.x + d.z * DUST_SUN.z < 0 ? '#e2b273' : '#8f7458');
    const s = d.dot(DUST_SUN); if (s > 0.9) c.lerp(new THREE.Color(1.5, 1.3, 0.95), (s - 0.9) * 6); if (s > 0.985) c.setRGB(16, 14, 10);
    const o = (y * w + x) * 4; data[o] = half(c.r); data[o + 1] = half(c.g); data[o + 2] = half(c.b); data[o + 3] = half(1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}

export function dustSky(): THREE.Group {
  const g = new THREE.Group(); g.add(dome(), clouds(), ...town());
  return g;
}
