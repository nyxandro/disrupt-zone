/** Тело Шестипалого: кожа, вылепленная одним куском и привязанная к костям, лишний палец отдельно и рукав пиджака. */
import * as THREE from 'three';
import { FINGERS, SIXTH } from '../../../../../shared/story/levels/slop/hand';
import { distance, flesh, type Bulb, type FleshOpt } from '../flesh';
import { FACE, PALM, SLEEVE, SLEEVES, SLEEVE_STEP, SLEEVE_TOP, joint, restPose } from './rig';

type V = [number, number, number];
const REST_POSE = restPose(), P = new THREE.Vector3(), Q = new THREE.Vector3(), N = new THREE.Vector3(), C = new THREE.Color();
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Точка в системе сустава j пальца n → в систему ладони (поза покоя). */
const from = (n: number, j: number, x: number, y: number, z: number): V => { P.set(x, y, z).applyMatrix4(REST_POSE[joint(n, j)]); return [P.x, P.y, P.z]; };

/** Палец каплями: фаланги, шишки суставов, подушечки. */
function finger(n: number, extraKnobs: boolean): Bulb[] {
  const f = FINGERS[n], [r0, r1, r2] = f.r, [l0, l1, l2] = f.len, o: Bulb[] = [], k = extraKnobs ? 1.16 : 1.05;
  o.push({ a: from(n, 0, 0, -0.35, 0), b: from(n, 0, 0, l0 * 0.9, 0), ra: r0 * 0.94, rb: r0 * 0.84 });
  o.push({ a: from(n, 1, 0, 0, 0.05), ra: (r0 * 0.86 + r1) * 0.5 * k }, { a: from(n, 1, 0, l1 * 0.12, 0), b: from(n, 1, 0, l1 * 0.92, 0), ra: r1 * 0.98, rb: r1 * 0.88 });
  o.push({ a: from(n, 2, 0, 0, 0.04), ra: (r1 * 0.88 + r2) * 0.5 * k }, { a: from(n, 2, 0, l2 * 0.15, 0), b: from(n, 2, 0, l2 * 0.98, 0), ra: r2, rb: r2 * 0.9 });
  // Подушечки: на них папиллярные линии.
  o.push({ a: from(n, 0, 0, l0 * 0.5, -r0 * 0.3), ra: r0 * 0.82 }, { a: from(n, 1, 0, l1 * 0.5, -r1 * 0.28), ra: r1 * 0.84 }, { a: from(n, 2, 0, l2 * 0.72, -r2 * 0.24), ra: r2 * 0.92 });
  for (let i = 1; i < o.length; i++) o[i].k = 0.2;
  return o;
}

function handBulbs(): Bulb[] {
  const l: Bulb[] = [
    { a: [0, -1.5, 0], b: [0, 0.5, 0], ra: 1.28, rb: 1.4, s: [1.14, 1, 0.78] },
    { a: [0, 2.5, 0.05], ra: 2.05, s: [1.06, 1.2, 0.5] },
    // Бугры большого пальца и ребра ладони.
    { a: [0.85, 0.5, -0.4], b: [2.05, 1.55, -0.3], ra: 1.02, rb: 0.98 }, { a: [1.35, 1.75, -0.62], ra: 0.92 }, { a: [-1.2, 0.6, -0.25], b: [-1.8, 2.7, -0.2], ra: 0.98, rb: 0.92 }, { a: [1.95, 2.9, 0.05], ra: 0.82, s: [0.9, 1.5, 0.8] },
    // Перепонка между большим и указательным.
    { a: [2.0, 1.9, -0.1], b: [1.85, 3.9, 0], ra: 0.6, rb: 0.7, s: [1, 1, 0.75] },
  ];
  for (let n = 1; n < 5; n++) { const b = FINGERS[n].base, r = FINGERS[n].r[0]; l.push({ a: [b[0] * 0.55, 0.9, 0.12], b: [b[0] * 0.96, b[1] - 0.25, 0], ra: 0.98, rb: r * 1.16 }, { a: [b[0], b[1] - 0.12, 0.42], ra: r * 0.92 }, { a: [b[0] * 0.98, b[1] - 0.7, -0.4], ra: r * 0.82 }); }
  for (let n = 0; n < 5; n++) l.push(...finger(n, false));
  // Впадина ладони и глазница.
  l.push({ a: [0, 2.5, -2.55], ra: 1.35, cut: true, k: 0.8 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; l.push({ a: [FACE.eye[0] + Math.cos(a) * 1.05, FACE.eye[1] + Math.sin(a) * 0.98, -0.8], ra: 0.27, k: 0.3 }); }
  l.push({ a: [0, FACE.eye[1], -1.55], ra: 0.92, cut: true, k: 0.2 });
  return l;
}

/** Вес костей в точке. У основания палец плавно переходит в ладонь, у суставов — фаланга в фалангу. */
function weigh(p: THREE.Vector3, fingers: readonly number[], out: Map<number, number>): void {
  out.clear();
  let sum = 0;
  const parts: [number, number][] = [];
  for (const n of fingers) {
    const f = FINGERS[n], J = [0, 1, 2].map((j) => REST_POSE[joint(n, j)]);
    let near = 1e9;
    for (let j = 0; j < 3; j++) { Q.copy(p).applyMatrix4(inv(joint(n, j))); const y = Math.min(f.len[j] * 1.1, Math.max(j ? 0 : -0.6, Q.y)); near = Math.min(near, Math.hypot(Q.x, Q.y - y, Q.z) / f.r[j]); }
    Q.copy(p).applyMatrix4(inv(joint(n, 0)));
    const a = (1 - smooth(1.2, 1.9, near)) * smooth(-0.7 * f.r[0], 0.75 * f.r[0], Q.y);
    if (a < 0.004) continue;
    const cut = (j: number, r: number) => { N.setFromMatrixColumn(J[j - 1], 1); const e = J[j].elements; N.x += e[4]; N.y += e[5]; N.z += e[6]; N.normalize(); return smooth(-0.62 * r, 0.62 * r, (p.x - e[12]) * N.x + (p.y - e[13]) * N.y + (p.z - e[14]) * N.z); };
    const t1 = cut(1, f.r[1]), t2 = cut(2, f.r[2]);
    parts.push([joint(n, 0), a * (1 - t1)], [joint(n, 1), a * t1 * (1 - t2)], [joint(n, 2), a * t1 * t2]); sum += a;
  }
  const k = sum > 1 ? 1 / sum : 1;
  for (const [b, w] of parts) if (w * k > 0.004) out.set(b, (out.get(b) ?? 0) + w * k);
  if (sum < 1) out.set(fingers[0] === SIXTH ? joint(SIXTH, 0) : PALM, (out.get(fingers[0] === SIXTH ? joint(SIXTH, 0) : PALM) ?? 0) + 1 - sum);
}
const inverses = REST_POSE.map((x) => x.clone().invert());
const inv = (b: number) => inverses[b];
export const bindInverses = (): THREE.Matrix4[] => inverses.map((x) => x.clone());

/** Красит, тенит складки и привязывает к костям. aKind: 0 — кожа, 1 — ткань (угол и длина), 2 — лишний палец (место поперёк него). */
function dress(g: THREE.BufferGeometry, fingers: readonly number[], kind: number, far: ((x: number, y: number, z: number) => number), color: (p: THREE.Vector3, n: THREE.Vector3, o: THREE.Color) => void): THREE.BufferGeometry {
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), n = pos.count, bone = new Uint8Array(n * 4), weight = new Float32Array(n * 4), col = new Float32Array(n * 3), k3 = new Float32Array(n * 3), w = new Map<number, number>();
  const root = kind === 2 ? inv(joint(SIXTH, 0)) : null;
  for (let i = 0; i < n; i++) {
    P.fromBufferAttribute(pos, i); const p = P.clone(); weigh(p, fingers, w);
    const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, x) => s + x[1], 0);
    top.forEach(([b, x], j) => { bone[i * 4 + j] = b; weight[i * 4 + j] = x / sum; });
    N.fromBufferAttribute(nor, i); const m = N.clone(); color(p, m, C);
    let ao = 1; for (const [d, s] of [[0.35, 0.5], [0.9, 0.5]] as const) ao -= Math.max(0, 1 - far(p.x + m.x * d, p.y + m.y * d, p.z + m.z * d) / d) * s;
    ao = 0.45 + 0.55 * Math.max(0, ao); col.set([C.r * ao, C.g * ao * (0.94 + 0.06 * ao), C.b * ao], i * 3);
    if (root) { Q.copy(p).applyMatrix4(root); k3.set([kind, Q.x, Q.z], i * 3); } else k3.set([kind, 0, 0], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(k3, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4)); g.deleteAttribute('uv');
  return g;
}

/** Рукав: труба со складками, привязанная к цепочке костей. */
function sleeve(lite: boolean): THREE.BufferGeometry {
  const seg = lite ? 12 : 26, rows = lite ? 14 : 46, pos: number[] = [], col: number[] = [], k3: number[] = [], bone: number[] = [], weight: number[] = [], idx: number[] = [], long = SLEEVE_STEP * (SLEEVES - 1);
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) {
    const v = j / rows, a = (i / seg) * 6.283, y = SLEEVE_TOP - v * long, fold = Math.sin(v * 46 + Math.sin(a * 2) * 1.6) * 0.09 * smooth(0, 0.12, v) + Math.sin(v * 19 + a * 3) * 0.06, r = (lite ? 1.95 : 1.81) + smooth(0, 0.5, v) * 0.3 + fold, flat = 1 - smooth(0, 0.3, v);
    pos.push(Math.sin(a) * r * (1 + 0.1 * flat), y, Math.cos(a) * r * (1 - 0.16 * flat));
    const dark = 0.62 + fold * 3.2; C.set('#4a34c8').multiplyScalar(Math.max(0.3, dark)); col.push(C.r, C.g, C.b); k3.push(1, a, v * 9);
    const b = Math.min(SLEEVES - 1.001, Math.max(0, (y - SLEEVE_TOP) / SLEEVE_STEP + SLEEVES - 1)), lo = Math.floor(b); bone.push(SLEEVE + lo, SLEEVE + lo + 1, 0, 0); weight.push(1 - (b - lo), b - lo, 0, 0);
    if (i < seg && j < rows) { const o = j * (seg + 1) + i; idx.push(o, o + seg + 1, o + 1, o + 1, o + seg + 1, o + seg + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(k3, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bone), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4));
  return g;
}
function join(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), n = a.getAttribute('position').count;
  for (const k of ['position', 'normal', 'color', 'aKind', 'skinWeight', 'skinIndex']) { const x = a.getAttribute(k) as THREE.BufferAttribute, y = b.getAttribute(k) as THREE.BufferAttribute, T = k === 'skinIndex' ? Uint8Array : Float32Array, arr = new T(x.array.length + y.array.length); arr.set(x.array); arr.set(y.array, x.array.length); g.setAttribute(k, new THREE.BufferAttribute(arr, x.itemSize)); }
  g.setIndex([...Array.from(a.index!.array), ...Array.from(b.index!.array, (i) => i + n)]);
  return g;
}

const SKIN = { back: new THREE.Color('#ff9a6e'), front: new THREE.Color('#ffc4a0'), tip: new THREE.Color('#ff6f7f'), wrist: new THREE.Color('#e8674f') };
interface Body { hand: THREE.BufferGeometry; six: THREE.BufferGeometry }
const made = new Map<boolean, Body>();
/** lite — та же рука для горизонта: втрое легче. */
export function handBody(lite: boolean): Body {
  const ready = made.get(lite); if (ready) return ready;
  const o: FleshOpt = { cell: lite ? 0.32 : 0.18, k: 0.42, keep: 1 }, l = handBulbs(), all = [0, 1, 2, 3, 4];
  const hand = dress(flesh(l, o), all, 0, distance(l, o), (p, n, c) => {
    c.copy(SKIN.back).lerp(SKIN.front, smooth(0.3, -0.5, n.z));
    for (const i of all) { Q.copy(p).applyMatrix4(inv(joint(i, 2))); if (Q.y > -0.2 && Math.hypot(Q.x, Q.z) < FINGERS[i].r[2] * 1.5) c.lerp(SKIN.tip, 0.75 * smooth(0, FINGERS[i].len[2], Q.y)); }
    c.lerp(SKIN.wrist, 0.6 * smooth(0.6, -1.4, p.y));
  });
  const so: FleshOpt = { cell: lite ? 0.24 : 0.13, k: 0.24, keep: 1 }, sl = [...finger(SIXTH, true), { a: from(SIXTH, 0, 0, -0.5, 0), ra: FINGERS[SIXTH].r[0] * 1.02 }];
  // Лишний палец кривоват: на нём шишки, которых у пальцев не бывает.
  for (let i = 0; i < 5; i++) sl.push({ a: from(SIXTH, i % 3, Math.sin(i * 2.3) * 0.48, 0.5 + (i % 2) * 0.6, Math.cos(i * 2.3) * 0.48), ra: 0.2 });
  const six = dress(flesh(sl, so), [SIXTH], 2, distance(sl, so), (_p, _n, c) => { c.set('#ffffff'); });
  const body = { hand: join(hand, sleeve(lite)), six }; made.set(lite, body);
  return body;
}
