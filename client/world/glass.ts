/** Разбиваемые стёкла: целые панели и торчащие осколки двумя наборами экземпляров вместо десятков отдельных мешей. */
import * as THREE from 'three';
import type { World } from '../../shared/sim/world';
import { canvasTexture } from '../gfx/kit';

export interface GlassView { group: THREE.Group; break(i: number): void; reset(broken: ReadonlySet<number>): void; dispose(): void }

const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

function pane(tall: boolean) {
  return canvasTexture(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(190,235,245,.17)'; g.fillRect(0, 0, w, h);
    // Косые блики.
    g.save(); g.transform(1, 0, -0.45, 1, 0, 0);
    for (const [x, bw, a] of [[180, 60, 0.17], [262, 18, 0.2], [520, 90, 0.12], [636, 22, 0.15]] as const) { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x, 0, bw, h); }
    g.restore();
    if (tall) {
      // Матовая полоса на уровне груди: стекло видно на бегу, а соперника за ним — тоже.
      g.fillStyle = 'rgba(255,255,255,.34)'; g.fillRect(0, h * 0.56, w, h * 0.075);
      g.fillStyle = 'rgba(133,115,230,.85)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(32 + i * 64, h * 0.598, 9, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, h * 0.655, w, h * 0.012);
    } else { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, 0, w, 20); }
    g.strokeStyle = 'rgba(214,250,255,.75)'; g.lineWidth = 7; g.strokeRect(3, 3, w - 6, h - 6);
  });
}

/** Зубцы по раме для разбитой панели: единичный квадрат -0.5..0.5. */
function shards(): THREE.BufferGeometry {
  const pos: number[] = [], r = (i: number) => { const s = Math.sin(i * 91.7) * 9583.1; return s - Math.floor(s); };
  const tooth = (x0: number, x1: number, y: number, tip: number, side: boolean) => { const m = x0 + (x1 - x0) * (0.3 + r(x0 * 77 + y) * 0.4); for (const [a, b] of [[x0, y], [x1, y], [m, tip]]) pos.push(side ? b : a, side ? a : b, 0); };
  for (let e = 0; e < 4; e++) { const y = e % 2 ? 0.5 : -0.5, n = 9; for (let i = 0; i < n; i++) { if (r(i + e * 20) < 0.22) continue; const len = 0.025 + r(i * 3 + e) ** 2 * (e === 0 ? 0.2 : 0.11); tooth(-0.5 + i / n, -0.5 + (i + 1) / n, y, y - Math.sign(y) * len, e > 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}

export function createGlass(world: World): GlassView {
  const group = new THREE.Group();
  group.name = 'glass';
  const n = world.glassBoxes.length;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  const whole: THREE.Matrix4[] = [], bits: THREE.Matrix4[] = [], tall: boolean[] = [];
  for (let i = 0; i < n; i++) {
    const o = world.glassBoxes[i] * 6, b = world.b;
    const w = b[o + 3] - b[o], h = b[o + 4] - b[o + 1], d = b[o + 5] - b[o + 2], alongZ = d > w;
    p.set((b[o] + b[o + 3]) / 2, (b[o + 1] + b[o + 4]) / 2, (b[o + 2] + b[o + 5]) / 2);
    q.setFromAxisAngle(up, alongZ ? Math.PI / 2 : 0);
    whole.push(m.compose(p, q, s.set(Math.max(w, d), h, Math.min(w, d) * 0.5)).clone());
    bits.push(m.compose(p, q, s.set(Math.max(w, d), h, 1)).clone());
    tall.push(h > 1.4);
  }
  const box = new THREE.BoxGeometry(1, 1, 1), jag = shards();
  const make = (isTall: boolean) => {
    const mat = new THREE.MeshStandardMaterial({ map: pane(isTall), transparent: true, roughness: 0.06, metalness: 0.1, depthWrite: false, envMapIntensity: 1.6 });
    return new THREE.InstancedMesh(box, mat, Math.max(1, n));
  };
  const sets = [make(false), make(true)];
  const broken = new THREE.InstancedMesh(jag, new THREE.MeshStandardMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.55, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }), Math.max(1, n));
  for (const x of [...sets, broken]) { x.count = n; x.frustumCulled = false; x.renderOrder = 5; group.add(x); }

  const gone = new Set<number>();
  const paint = () => {
    for (let i = 0; i < n; i++) {
      const off = gone.has(i);
      sets[0].setMatrixAt(i, !off && !tall[i] ? whole[i] : HIDDEN); sets[1].setMatrixAt(i, !off && tall[i] ? whole[i] : HIDDEN);
      broken.setMatrixAt(i, off ? bits[i] : HIDDEN);
    }
    // Наборов два — низкие и высокие панели; пустой не рисуем.
    for (const [k, x] of sets.entries()) x.visible = tall.some((high, i) => high === (k === 1) && !gone.has(i));
    broken.visible = gone.size > 0;
    for (const x of [...sets, broken]) x.instanceMatrix.needsUpdate = true;
  };
  paint();
  return {
    group,
    break(i) {
      if (!(i >= 0 && i < n)) throw new Error(`GLASS_UNKNOWN: нет стекла с номером ${i}, всего ${n}`);
      if (gone.has(i)) return;
      gone.add(i); paint();
    },
    reset(b) { gone.clear(); for (const i of b) gone.add(i); paint(); },
    dispose() { for (const x of [...sets, broken]) { (x.material as THREE.MeshStandardMaterial).map?.dispose(); (x.material as THREE.Material).dispose(); x.dispose(); } box.dispose(); jag.dispose(); },
  };
}
