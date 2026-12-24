/** Подборы: дошик, шаурма, энергетик и кофе. По одному набору экземпляров на вид плюс общий набор подсветки. */
import * as THREE from 'three';
import { PICKUP_PLACES } from '../../shared/config';
import type { PickupKind } from '../../shared/maps/types';
import { canvasTexture, clamp01, ease, gBox, gCyl, gSphere, gTorus } from '../gfx/kit';

type G = CanvasRenderingContext2D;
const MAX = PICKUP_PLACES, S = 256;
/** Дальше этого припасы не рисуем: на таком расстоянии от них видно одно зернышко света, м. */
const FAR = 46;
const KINDS: readonly PickupKind[] = ['doshik', 'shawarma', 'energy', 'coffee', 'ammo', 'jet'];
const GLOW: Record<PickupKind, THREE.Color> = { doshik: new THREE.Color('#ffb02e'), shawarma: new THREE.Color('#7cff5b'), energy: new THREE.Color('#22d3ee'), coffee: new THREE.Color('#ff8a4f'), ammo: new THREE.Color('#ffd23f'), jet: new THREE.Color('#ff4fa3') };

/** Лист 3×2 с этикетками; угол каждой клетки — чистый белый под детали, крашенные цветом вершин. */
function labels() {
  const put = (g: G, s: string, x: number, y: number, size: number, color: string, stroke?: string) => {
    g.font = `900 ${size}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (stroke) { g.lineJoin = 'round'; g.strokeStyle = stroke; g.lineWidth = size * 0.2; g.strokeText(s, x, y); }
    g.fillStyle = color; g.fillText(s, x, y);
  };
  return canvasTexture(S * 3, S * 2, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, S * 3, S * 2);
    // Дошик: крышка.
    g.fillStyle = '#e5262f'; g.fillRect(8, 8, S - 16, S - 16); g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(128, 160, 96, 62, -0.12, 0, 7); g.fill();
    g.strokeStyle = '#fff3c4'; g.lineWidth = 7; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(52, 142 + i * 11); g.bezierCurveTo(90, 118 + i * 12, 150, 186 + i * 6, 206, 142 + i * 9); g.stroke(); }
    put(g, 'ДОШИК', 128, 58, 50, '#fff', '#7a0d14'); put(g, 'ВКУС ЗАРПЛАТЫ', 128, 226, 22, '#fff', '#7a0d14');
    // Шаурма: бумага.
    g.save(); g.translate(S, 0); g.fillStyle = '#fdf6e6'; g.fillRect(8, 8, S - 16, S - 16); g.fillStyle = '#10a37f'; for (let i = 0; i < 8; i++) g.fillRect(8, 20 + i * 30, S - 16, 8);
    g.fillStyle = '#e5262f'; g.fillRect(8, 86, S - 16, 84); put(g, 'ШАУРМА', 128, 112, 42, '#fff'); put(g, 'БЕЗ БАГОВ*', 128, 150, 26, '#ffd23f'); g.restore();
    // Энергетик.
    g.save(); g.translate(0, S); const q = g.createLinearGradient(0, 0, 0, S); q.addColorStop(0, '#22d3ee'); q.addColorStop(1, '#3b1fa8'); g.fillStyle = q; g.fillRect(8, 8, S - 16, S - 16);
    for (const x of [64, 192]) { g.fillStyle = '#ffe23a'; g.strokeStyle = '#1b1a2b'; g.lineWidth = 6; g.beginPath(); for (const [a, b] of [[10, -84], [-34, 14], [-4, 14], [-14, 84], [36, -20], [6, -20]]) g.lineTo(x + a, 104 + b); g.closePath(); g.stroke(); g.fill(); put(g, 'АГИ', x, 208, 40, '#fff', '#1b1a2b'); }
    g.restore();
    // Кофе: манжета.
    g.save(); g.translate(S, S); g.fillStyle = '#b5713f'; g.fillRect(8, 8, S - 16, S - 16); g.fillStyle = 'rgba(60,25,8,.3)'; for (let i = 0; i < 16; i++) g.fillRect(8 + i * 15, 8, 4, S - 16);
    for (const x of [64, 192]) { g.fillStyle = '#fff3df'; g.beginPath(); g.arc(x, 128, 50, 0, 7); g.fill(); put(g, 'ДЛЯ', x, 108, 26, '#5b2f14'); put(g, 'ПРОДА', x, 140, 27, '#c0392b'); }
    g.restore();
    // Токены: борт ящика, картинка сжата по высоте вдвое.
    g.save(); g.translate(S * 2, 0); g.fillStyle = '#ffd23f'; g.fillRect(8, 8, S - 16, S - 16); g.fillStyle = '#1b1a2b';
    for (const y of [8, S - 52]) for (let i = 0; i < 9; i++) { g.beginPath(); for (const [a, b] of [[0, 44], [16, 0], [32, 0], [16, 44]]) g.lineTo(Math.min(S - 8, 8 + i * 30 + a), y + b); g.fill(); }
    g.save(); g.scale(1, 1.7); put(g, 'ТОКЕНЫ', 128, 68, 44, '#1b1a2b'); put(g, 'НЕ ЕСТЬ', 128, 95, 20, '#d01530'); g.restore(); g.restore();
    // Огнетушитель джетпака.
    g.save(); g.translate(S * 2, S); g.fillStyle = '#e5262f'; g.fillRect(8, 8, S - 16, S - 16); g.fillStyle = '#fff3df'; g.fillRect(8, 70, S - 16, 112);
    for (const x of [64, 192]) { put(g, 'ВВЕРХ', x, 98, 30, '#d01530'); g.fillStyle = '#1b1a2b'; g.beginPath(); for (const [a, b] of [[0, -28], [26, 2], [11, 2], [11, 26], [-11, 26], [-11, 2], [-26, 2]]) g.lineTo(x + a, 148 + b); g.fill(); put(g, 'ОГОНЬ', x, 216, 24, '#ffd23f'); }
    g.restore();
  });
}

/** Накопитель деталей в одну геометрию: цвет в вершинах, картинка — клеткой листа. */
class Parts {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private col: number[] = []; private idx: number[] = [];
  add(g: THREE.BufferGeometry, color: string, p: [number, number, number], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1], cell = -1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s));
    const nm = new THREE.Matrix3().getNormalMatrix(m), P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv'), v = new THREE.Vector3(), c = new THREE.Color(color), o = this.pos.length / 3;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z); this.col.push(c.r, c.g, c.b);
      if (cell < 0) this.uv.push(0.003, 0.996); else { const cx = cell > 3 ? 2 : cell % 2, cy = cell === 0 || cell === 1 || cell === 4 ? 1 : 0, f = (x: number) => 0.035 + x * 0.93; this.uv.push((cx + f(U.getX(i))) / 3, (cy + f(U.getY(i))) / 2); }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(o + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.idx.push(o + i);
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx);
    return g;
  }
}

/** Модели крупнее настоящих раза в два: подбор должен читаться через весь опенспейс. */
const MODELS: Record<PickupKind, () => THREE.BufferGeometry> = {
  ammo: () => {
    const b = new Parts(), dark = '#2a2745';
    // Ящик без верха, полный монет; крышка откинута назад.
    b.add(gBox(0.52, 0.24, 0.34, 0.03), '#ffc21f', [0, -0.06, 0]).add(gBox(0.46, 0.03, 0.28, 0.01), '#7a4a12', [0, 0.062, 0]);
    for (const z of [1, -1]) b.add(new THREE.PlaneGeometry(0.47, 0.21), '#ffffff', [0, -0.06, z * 0.1715], [0, z > 0 ? 0 : Math.PI, 0], [1, 1, 1], 4);
    for (const x of [-1, 1]) { b.add(gBox(0.03, 0.26, 0.36, 0.01), dark, [x * 0.255, -0.06, 0]).add(gTorus(0.05, 0.014, 14), '#c7ced9', [x * 0.285, -0.03, 0], [0, Math.PI / 2, 0]); for (const z of [-1, 1]) b.add(gBox(0.05, 0.05, 0.05, 0.012), '#c7ced9', [x * 0.25, 0.05, z * 0.165]); }
    b.add(gBox(0.52, 0.035, 0.34, 0.014), '#ffd23f', [0, 0.2, -0.235], [-1.15, 0, 0]).add(gBox(0.44, 0.012, 0.26, 0.004), dark, [0, 0.207, -0.215], [-1.15, 0, 0]);
    const coin = (x: number, y: number, z: number, rx: number, rz: number, c: string) => b.add(gCyl(0.062, 0.062, 0.02, 16), c, [x, y, z], [rx, 0, rz]).add(gCyl(0.04, 0.04, 0.026, 6), '#fff3a8', [x, y, z], [rx, 0, rz]);
    for (let i = 0; i < 15; i++) coin(-0.18 + (i % 5) * 0.09, 0.085 + ((i * 7) % 4) * 0.012, -0.09 + Math.floor(i / 5) * 0.088, ((i * 5) % 7) * 0.13 - 0.4, ((i * 3) % 5) * 0.16 - 0.3, i % 4 ? '#ffb000' : '#22d3ee');
    coin(0.05, 0.16, 0.02, 1.35, 0.3, '#ffb000');
    return b.build();
  },
  jet: () => {
    const b = new Parts(), steel = '#c7ced9', dark = '#2a2745';
    for (const x of [-0.135, 0.135]) {
      b.add(gCyl(0.115, 0.115, 0.36, 22), '#ffffff', [x, 0, 0], [0, 0, 0], [1, 1, 1], 5).add(gSphere(0.115, 18), '#e5262f', [x, 0.18, 0], [0, 0, 0], [1, 0.7, 1]).add(gCyl(0.035, 0.045, 0.07, 12), steel, [x, 0.285, 0]);
      b.add(gBox(0.03, 0.03, 0.15, 0.01), dark, [x, 0.33, 0.03], [0.25, 0, 0]).add(gCyl(0.028, 0.028, 0.03, 12), '#fff7d6', [x, 0.29, 0.05], [Math.PI / 2, 0, 0]).add(gCyl(0.07, 0.115, 0.05, 18), dark, [x, -0.2, 0]).add(gCyl(0.1, 0.06, 0.1, 18), steel, [x, -0.27, 0]).add(gCyl(0.075, 0.075, 0.012, 16), '#ffb000', [x, -0.318, 0]);
    }
    // Термос-бак, изолента и лямки.
    b.add(gCyl(0.06, 0.06, 0.3, 16), steel, [0, 0.02, -0.07]).add(gCyl(0.045, 0.06, 0.06, 14), '#22d3ee', [0, 0.2, -0.07]).add(gBox(0.52, 0.045, 0.245, 0.012), '#ffd23f', [0, -0.1, 0]).add(gBox(0.52, 0.03, 0.245, 0.01), dark, [0, 0.12, 0]);
    for (const x of [-0.1, 0.1]) b.add(gTorus(0.14, 0.022, 16), dark, [x, 0.02, -0.12], [0, Math.PI / 2, 0], [1, 1.25, 1]);
    return b.build();
  },
  doshik: () => {
    const b = new Parts();
    b.add(gBox(0.46, 0.17, 0.36, 0.06), '#e5262f', [0, 0, 0]).add(gBox(0.472, 0.05, 0.372, 0.02), '#ffd23f', [0, -0.012, 0]).add(gBox(0.5, 0.035, 0.4, 0.015), '#ffffff', [0, 0.09, 0]).add(gBox(0.4, 0.02, 0.3, 0.008), '#ff9a3c', [0, 0.1, 0]);
    for (let i = 0; i < 9; i++) b.add(gTorus(0.052, 0.013, 12), i % 3 ? '#ffe08a' : '#ffcf5e', [-0.14 + (i % 3) * 0.13, 0.118 + (i % 2) * 0.012, -0.085 + Math.floor(i / 3) * 0.085], [1.35 + i * 0.12, 0.3 * i, 0.4]);
    b.add(gBox(0.09, 0.02, 0.07, 0.008), '#ff5d50', [0.13, 0.13, 0.07], [0.2, 0.4, 0.1]).add(gCyl(0.045, 0.045, 0.02, 12), '#fff7d6', [-0.1, 0.135, 0.09], [0.2, 0, 0.1]).add(gSphere(0.024, 8), '#ffb000', [-0.1, 0.142, 0.09]);
    // Крышка отогнута назад, картинкой к зрителю.
    b.add(new THREE.PlaneGeometry(0.46, 0.36), '#ffffff', [0, 0.27, -0.235], [-0.32, 0, 0], [1, 1, 1], 0).add(new THREE.PlaneGeometry(0.46, 0.36), '#ffffff', [0, 0.27, -0.238], [0.32, Math.PI, 0], [1, 1, 1], 0);
    // Вилка торчит из лапши.
    return b.add(gBox(0.026, 0.3, 0.014, 0.006), '#ff4fa3', [0.13, 0.26, -0.02], [0.25, 0, -0.4]).build();
  },
  shawarma: () => {
    const b = new Parts();
    b.add(gCyl(0.115, 0.075, 0.34, 18), '#ffffff', [0, -0.06, 0], [0, 0, 0], [1, 1, 1], 1).add(gCyl(0.077, 0.045, 0.07, 14), '#c7ced9', [0, -0.262, 0]).add(gCyl(0.112, 0.114, 0.16, 18), '#f0c786', [0, 0.17, 0]).add(gTorus(0.1, 0.022, 18), '#d99a4e', [0, 0.25, 0], [Math.PI / 2, 0, 0]);
    const f = ['#8a4a26', '#6cc24a', '#e84a3a', '#a65c30', '#fff3df', '#6cc24a', '#8a4a26', '#e84a3a'];
    f.forEach((c, i) => { const a = (i / f.length) * Math.PI * 2, r = i % 3 ? 0.056 : 0.022; b.add(gSphere(0.036, 8), c, [Math.cos(a) * r, 0.262 + (i % 2) * 0.016, Math.sin(a) * r], [i, i, 0], [1.2, 0.8, 1]); });
    for (const [a, y] of [[0.4, 0.11], [2.4, 0.2], [4.3, 0.15]]) b.add(gSphere(0.02, 6), '#b8742f', [Math.cos(a) * 0.107, y, Math.sin(a) * 0.107], [0, 0, 0], [1, 1.4, 1]);
    return b.add(gSphere(0.028, 8), '#fffbe8', [0.09, 0.222, 0.05], [0, 0, 0], [0.8, 1.9, 0.8]).build();
  },
  energy: () => {
    const b = new Parts();
    b.add(gCyl(0.105, 0.105, 0.36, 22), '#ffffff', [0, 0, 0], [0, 0, 0], [1, 1, 1], 2).add(gCyl(0.082, 0.107, 0.04, 22), '#dfe6ef', [0, 0.198, 0]).add(gCyl(0.107, 0.08, 0.035, 22), '#dfe6ef', [0, -0.197, 0]).add(gTorus(0.08, 0.009, 20), '#f7fbff', [0, 0.219, 0], [Math.PI / 2, 0, 0]);
    return b.add(gTorus(0.026, 0.007, 12), '#ffd23f', [0.022, 0.23, 0], [Math.PI / 2 - 0.35, 0, 0]).add(gCyl(0.022, 0.022, 0.012, 10), '#1b1a2b', [-0.035, 0.222, 0]).build();
  },
  coffee: () => {
    const b = new Parts();
    b.add(gCyl(0.128, 0.095, 0.36, 20), '#fffaf0', [0, 0, 0]).add(gCyl(0.1265, 0.1115, 0.17, 20), '#ffffff', [0, 0, 0], [0, 0, 0], [1.03, 1, 1.03], 3).add(gCyl(0.137, 0.139, 0.034, 20), '#4b3a63', [0, 0.19, 0]).add(gCyl(0.108, 0.124, 0.04, 20), '#5b4778', [0, 0.226, 0]);
    // Трубочка и питьевое отверстие.
    return b.add(gBox(0.035, 0.012, 0.014, 0.004), '#2a1f3b', [0, 0.25, 0.07]).add(gCyl(0.011, 0.011, 0.2, 8), '#ff4fa3', [-0.03, 0.31, -0.02], [0.1, 0, 0.22]).build();
  },
};

function halo(): THREE.BufferGeometry {
  // Диск на полу и два скрещённых столба; левая половина листа — круг, правая — столб.
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const quad = (p: number[][], u0: number, u1: number) => { const o = pos.length / 3; for (const v of p) pos.push(...v); uv.push(u0, 0, u1, 0, u1, 1, u0, 1); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const r = 0.5, w = 0.34, h = 1.5;
  quad([[-r, 0.02, r], [r, 0.02, r], [r, 0.02, -r], [-r, 0.02, -r]], 0, 0.5);
  for (const a of [0, Math.PI / 3, (Math.PI * 2) / 3]) quad([[-w * Math.cos(a), 0.03, -w * Math.sin(a)], [w * Math.cos(a), 0.03, w * Math.sin(a)], [w * Math.cos(a), h, w * Math.sin(a)], [-w * Math.cos(a), h, -w * Math.sin(a)]], 0.5, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
const haloTexture = () => canvasTexture(256, 128, (g) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 128);
  const c = g.createRadialGradient(64, 64, 0, 64, 64, 62); c.addColorStop(0, 'rgba(255,255,255,.75)'); c.addColorStop(0.55, 'rgba(255,255,255,.22)'); c.addColorStop(0.78, 'rgba(255,255,255,.9)'); c.addColorStop(0.86, 'rgba(255,255,255,.75)'); c.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = c; g.fillRect(0, 0, 128, 128);
  const d = g.getImageData(128, 0, 128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const k = Math.sin((x / 127) * Math.PI) ** 2 * (y / 127) ** 1.7 * 95, o = (y * 128 + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = k; d.data[o + 3] = 255; }
  g.putImageData(d, 128, 0);
}, true);

export interface Pickups { group: THREE.Group; set(i: number, kind: PickupKind, x: number, y: number, z: number, active: boolean): void; update(dt: number, t: number, camera: THREE.Camera): void; dispose(): void }
interface Slot { kind: PickupKind; x: number; y: number; z: number; active: boolean; /** 0..1 появление или исчезновение. */ k: number; phase: number }

export function createPickups(): Pickups {
  const group = new THREE.Group(), map = labels(), light = haloTexture(), eye = new THREE.Vector3();
  group.name = 'pickups';
  const mat = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.38, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.12, side: THREE.FrontSide });
  const sets = {} as Record<PickupKind, THREE.InstancedMesh>;
  for (const k of KINDS) { const m = new THREE.InstancedMesh(MODELS[k](), mat, MAX); m.count = 0; m.frustumCulled = false; m.castShadow = false; sets[k] = m; group.add(m); }
  const beams = new THREE.InstancedMesh(halo(), new THREE.MeshBasicMaterial({ map: light, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), MAX);
  beams.count = 0; beams.frustumCulled = false; beams.renderOrder = 6; group.add(beams);
  const slots: (Slot | undefined)[] = [];
  // Цвет заводим сразу: появись он позже, понадобился бы другой шейдер.
  beams.setColorAt(0, new THREE.Color());
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  return {
    group,
    set(i, kind, x, y, z, active) {
      if (!KINDS.includes(kind)) throw new Error(`PICKUP_UNKNOWN: неизвестный подбор «${String(kind)}»`);
      if (i < 0 || i >= MAX) throw new Error(`PICKUP_INDEX: подбор №${i}, а мест всего ${MAX}`);
      const o = slots[i];
      if (!o) { slots[i] = { kind, x, y, z, active, k: active ? 0 : 1, phase: i * 1.7 }; return; }
      o.kind = kind; o.x = x; o.y = y; o.z = z;
      if (o.active !== active) { o.active = active; o.k = 0; }
    },
    update(dt, t, camera) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      for (const k of KINDS) sets[k].count = 0;
      let b = 0;
      for (const o of slots) {
        if (!o) continue;
        o.k = clamp01(o.k + dt / (o.active ? 0.7 : 0.35));
        if (eye.distanceTo(p.set(o.x, o.y, o.z)) > FAR) continue;
        // Забрали — подпрыгивает, раскручивается и схлопывается; вернулся — выпрыгивает из пола с перелётом.
        const size = o.active ? ease.back(o.k) : (1 - ease.in(o.k)) * (1 + 0.5 * Math.sin(o.k * Math.PI));
        const lift = o.active ? (ease.back(o.k) - 1) * 0.5 : ease.out(o.k) * 0.75;
        if (size > 0.001) {
          const set = sets[o.kind], a = t * 1.5 + o.phase + (o.active ? (1 - o.k) * 9 : o.k * 12);
          q.setFromEuler(e.set(Math.sin(t * 1.3 + o.phase) * 0.12, a, Math.cos(t * 1.1 + o.phase) * 0.12));
          m.compose(p.set(o.x, o.y + 0.72 + lift + Math.sin(t * 2.1 + o.phase) * 0.07, o.z), q, s.setScalar(size * 1.25));
          set.setMatrixAt(set.count++, m);
        }
        // Пустая точка оставляет тусклый круг: видно, что тут что-то вернётся.
        const g = o.active ? 0.2 + 0.42 * o.k + Math.sin(t * 3 + o.phase) * 0.06 : 0.1 + (1 - o.k) * 1.4;
        m.compose(p.set(o.x, o.y, o.z), q.identity(), s.set(1, o.active ? ease.out(o.k) : 0.15 + 1.6 * (1 - o.k), 1));
        beams.setMatrixAt(b, m); beams.setColorAt(b, c.copy(GLOW[o.kind]).multiplyScalar(g)); b++;
      }
      beams.count = b;
      // Пустой набор прячем: это лишний вызов рисования и лишняя заливка матриц.
      for (const k of KINDS) { sets[k].visible = sets[k].count > 0; if (sets[k].visible) sets[k].instanceMatrix.needsUpdate = true; }
      beams.visible = b > 0;
      if (b) { beams.instanceMatrix.needsUpdate = true; beams.instanceColor!.needsUpdate = true; }
    },
    dispose() { for (const k of KINDS) { sets[k].geometry.dispose(); sets[k].dispose(); } beams.geometry.dispose(); (beams.material as THREE.Material).dispose(); beams.dispose(); mat.dispose(); map.dispose(); light.dispose(); },
  };
}
