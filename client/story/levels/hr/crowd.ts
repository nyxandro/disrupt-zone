/** Мелкая живность этажей HR: резюме на лентах, бумажные самолётики и шары в атриуме, пылесосы-улыбаки. Каждый вид — один-два вызова. */
import * as THREE from 'three';
import { ATRIUM, BELT, LANES, STAMPS } from '../../../../shared/story/levels/hr/plan';
import { Builder } from '../../../world/props/build';
import * as F from '../../../world/props/forms';
import { ratio, tagArt } from './art';
import { C, X90, arc, ringForm } from './props/kit';

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), K = new THREE.Color();
const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, name: string) => { const o = new THREE.InstancedMesh(g, m, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.name = name; return o; };
export interface Bit { mesh: THREE.InstancedMesh[]; update(t: number, eye: THREE.Vector3): void }

/** До первого штампа едут резюме, после — отказы. */
function resumes(): Bit {
  const x0 = BELT.pit0 - 0.3, L = BELT.pit1 - BELT.pit0 + 0.6, n = 14, all = LANES.length * n;
  const sheet = (name: string) => { const r = tagArt(name), w = 0.62, g = new THREE.PlaneGeometry(w, w * ratio(name)).rotateX(-Math.PI / 2), uv = g.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, r.u0 + (r.u1 - r.u0) * uv.getX(i), r.v0 + (r.v1 - r.v0) * uv.getY(i)); return inst(g, r.mat, all, `hr-belt-${name}`); };
  const fresh = sheet('resume'), dead = sheet('refused'), first = LANES.map((l) => { const xs = STAMPS.filter((s) => s.at![2] === l.z).map((s) => s.at![0]); return l.v > 0 ? Math.min(...xs) : Math.max(...xs); });
  return { mesh: [fresh, dead], update(t, eye) {
    const near = eye.z < -8 && eye.x > -34 && eye.x < 22; fresh.visible = dead.visible = near; if (!near) return;
    for (const [k, l] of LANES.entries()) for (let i = 0; i < n; i++) {
      const o = k * n + i, u = (((t * l.v + (i / n) * L + k * 1.7) % L) + L) % L, x = x0 + u, z = l.z + Math.sin(i * 7.3 + k) * 0.75, past = l.v > 0 ? x > first[k]! : x < first[k]!, s = Math.min(1, u * 3, (L - u) * 3);
      M.compose(P.set(x, 0.05 + (i % 5) * 0.006, z), Q.setFromEuler(E.set(0, i * 1.9 + k, 0)), S.setScalar(s)); fresh.setMatrixAt(o, past ? ZERO : M); dead.setMatrixAt(o, past ? M : ZERO);
    }
    fresh.instanceMatrix.needsUpdate = dead.instanceMatrix.needsUpdate = true;
  } };
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

/** Заявления по собственному кружат под фонарём атриума. */
function planes(): Bit {
  const v = [[0, 0, -0.6], [-0.42, 0.06, 0.4], [-0.06, 0.02, 0.4], [0, -0.16, 0.36], [0.06, 0.02, 0.4], [0.42, 0.06, 0.4]], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5].flatMap((i) => v[i]!), 3)); g.computeVertexNormals();
  const n = 16, m = inst(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.22 }), n, 'hr-planes'); for (let i = 0; i < n; i++) m.setColorAt(i, K.set([C.paper, C.blush, C.gold, C.mint][i % 4]!));
  return { mesh: [m], update(t, eye) {
    m.visible = eye.x > -34 && eye.x < 16 && eye.z > -14; if (!m.visible) return;
    for (let i = 0; i < n; i++) { const r = 6 + (i % 5) * 2, w = (0.24 + (i % 4) * 0.05) * (i % 2 ? 1 : -1), a = t * w + i * 2.4, y = 13 + (i % 6) * 2.3 + Math.sin(t * 0.5 + i) * 1.6, vy = Math.cos(t * 0.5 + i) * 0.8; M.compose(P.set(ATRIUM.cx + Math.cos(a) * r * 1.2, y, ATRIUM.cz + Math.sin(a) * r), Q.setFromEuler(E.set(Math.atan2(vy, r * Math.abs(w)) * 0.7, w > 0 ? Math.PI - a : -a, w > 0 ? 0.5 : -0.5, 'YXZ')), S.setScalar(1.5)); m.setMatrixAt(i, M); }
    m.instanceMatrix.needsUpdate = true;
  } };
}
/** Шары с дежурной улыбкой всплывают с пола к фонарю. */
function balloons(): Bit {
  const b = new Builder(1.4, 0.8), o = { f: 'gloss' as const }; b.puff(0.8, 0.95, 0.8, '#ffffff', 0, 0, 0, { p: 2.1, seg: 4, ...o }); b.cyl(0.02, 0.07, 0.1, '#ffffff', 0, -0.5, 0, { seg: 6, c: 0, ...o }); b.tube([[0, -0.54, 0], [0.05, -0.95, 0.03], [-0.04, -1.35, 0]], 0.008, '#e9d7e4', { seg: 6, rad: 3, ...o });
  for (const q of [0, Math.PI]) b.in(0, 0, 0, [0, q, 0], () => { for (const s of [-1, 1]) b.puff(0.09, 0.12, 0.05, C.ink, s * 0.13, 0.12, 0.385, { p: 2.1, seg: 1, ...o }); b.tube(arc(0.22, Math.PI + 0.45, Math.PI * 2 - 0.45, 8, 0, 0.03, 0.378), 0.022, C.ink, { seg: 8, rad: 4, ...o }); });
  const k = b.bake()[0]!, n = 18, m = inst(k.geometry, k.material, n, 'hr-balloons'), tone = [C.hot, C.gold, C.teal, C.lilac, C.blush, C.mint]; for (let i = 0; i < n; i++) m.setColorAt(i, K.set(tone[i % tone.length]!));
  return { mesh: [m], update(t, eye) {
    m.visible = eye.x > -34 && eye.x < 16 && eye.z > -14; if (!m.visible) return;
    for (let i = 0; i < n; i++) { const H = 27, u = ((t * (0.5 + (i % 4) * 0.12) + i * 4.7) % H + H) % H, s = Math.min(1, u, (H - u) * 0.8) * (0.8 + (i % 3) * 0.15); M.compose(P.set(ATRIUM.cx + Math.cos(i * 2.7) * (8 + (i % 4)) + Math.sin(t * 0.6 + i) * 0.5, u + 1.2, ATRIUM.cz + Math.sin(i * 2.7) * (8 + (i % 5)) + Math.cos(t * 0.5 + i) * 0.5), Q.setFromEuler(E.set(Math.sin(t + i) * 0.1, i + t * 0.25, Math.cos(t * 0.8 + i) * 0.1)), S.setScalar(s)); m.setMatrixAt(i, M); }
    m.instanceMatrix.needsUpdate = true;
  } };
}

/** Пылесосы-улыбаки: ездят по коврам и поджидают крошки уволенных. */
const ROUTES: readonly (readonly [number, number, number, number, number, number])[] = [[-58, 20, 10, 12, 1.3, 0], [-44, 30, 5, 5, 1.1, 0.4], [-61.5, -4, 2.6, 14, 1.2, 0.1], [-34, -5, 3, 13, 1.4, 0.6], [-56, -21, 14, 3, 1.2, 0.2], [-19, 2, 9, 9, 1.4, 0.5], [2, 20, 8, 10, 1.2, 0.8], [30, 11, 22, 26, 1.6, 0.3]];
function cleaners(): Bit {
  const b = new Builder(0.3, 0.7), o = { f: 'gloss' as const }; b.cyl(0.34, 0.36, 0.13, '#ffffff', 0, 0.1, 0, { seg: 28, c: 0.03, ...o }); b.add(ringForm(0.35, 0.03, 32, 6), C.hot, 0, 0.09, 0, { r: X90, ...o }); b.cyl(0.15, 0.17, 0.04, C.pink, 0, 0.18, 0.05, { seg: 20, ...o }); for (const s of [-1, 1]) { b.puff(0.08, 0.05, 0.1, C.ink, s * 0.09, 0.17, -0.2, { p: 2.1, seg: 3, ...o }); b.cyl(0.05, 0.05, 0.03, C.gold, s * 0.24, 0.02, -0.2, { seg: 8, ...o }); } b.add(F.tube(arc(0.16, Math.PI + 0.5, Math.PI * 2 - 0.5, 8).map(([x, y]) => [x, 0.172, -0.14 + y * 0.9] as const), 0.013, 10, 5), C.ink, 0, 0, 0, o);
  const k = b.bake()[0]!, m = inst(k.geometry, k.material, ROUTES.length, 'hr-cleaners');
  return { mesh: [m], update(t) {
    for (const [i, [x, z, w, d, v, f]] of ROUTES.entries()) {
      // Прямоугольный обход с разворотом на углах.
      const L = 2 * (w + d), u = (t * v + f * L) % L, y = i === ROUTES.length - 1 ? 15 : 0; let px: number, pz: number, a: number, r: number; if (u < w) { px = u; pz = 0; a = -Math.PI / 2; r = u; } else if (u < w + d) { px = w; pz = u - w; a = Math.PI; r = u - w; } else if (u < 2 * w + d) { px = w - (u - w - d); pz = d; a = Math.PI / 2; r = u - w - d; } else { px = 0; pz = d - (u - 2 * w - d); a = 0; r = u - 2 * w - d; }
      M.compose(P.set(x - w / 2 + px, y + 0.015, z - d / 2 + pz), Q.setFromEuler(E.set(0, a + Math.max(0, 1 - r * 1.6) * (Math.PI / 2), 0)), S.setScalar(1.15)); m.setMatrixAt(i, M);
    }
    m.instanceMatrix.needsUpdate = true;
  } };
}
/** Дела уволенных едут под потолком архива по кругу: x0, z0, x1, z1 петли. */
export const LOOP = [-63.4, -36.2, -48.2, -20.2] as const, LOOP_Y = 4.62;
function hangers(): Bit {
  const b = new Builder(1, 0.85), o = { f: 'gloss' as const }; b.box(0.5, 0.62, 0.07, '#ffffff', 0, -0.52, 0, { c: 0.015, ...o }); b.box(0.42, 0.2, 0.075, '#fff6ea', 0, -0.42, 0, { c: 0, ...o }); b.box(0.3, 0.03, 0.08, C.ink, 0, -0.4, 0, { c: 0, ...o }); b.box(0.2, 0.05, 0.1, C.gold, 0, -0.2, 0, { c: 0.01, ...o }); b.tube([[0, -0.18, 0], [0.05, -0.08, 0], [0, 0, 0], [-0.04, -0.05, 0]], 0.012, C.gold, { seg: 8, rad: 4, ...o });
  const k = b.bake()[0]!, n = 44, m = inst(k.geometry, k.material, n, 'hr-hangers'), [x0, z0, x1, z1] = LOOP, w = x1 - x0, d = z1 - z0, L = 2 * (w + d); for (let i = 0; i < n; i++) m.setColorAt(i, K.set([C.pink, C.gold, C.mint, C.lilac, C.hot][(i * 7) % 5]!));
  return { mesh: [m], update(t, eye) {
    m.visible = eye.x < -44 && eye.z < -14 && eye.y < 5; if (!m.visible) return;
    for (let i = 0; i < n; i++) { const u = (t * 0.7 + (i / n) * L) % L, side = u < w ? 0 : u < w + d ? 1 : u < 2 * w + d ? 2 : 3, px = side === 0 ? x0 + u : side === 1 ? x1 : side === 2 ? x1 - (u - w - d) : x0, pz = side === 0 ? z0 : side === 1 ? z0 + u - w : side === 2 ? z1 : z1 - (u - 2 * w - d); M.compose(P.set(px, LOOP_Y, pz), Q.setFromEuler(E.set(0, side % 2 ? Math.PI / 2 : 0, Math.sin(t * 2.4 + i * 1.3) * 0.13, 'YXZ')), S.setScalar(1.15)); m.setMatrixAt(i, M); }
    m.instanceMatrix.needsUpdate = true;
  } };
}
export const crowd = (): Bit[] => [resumes(), planes(), balloons(), cleaners(), hangers()];
