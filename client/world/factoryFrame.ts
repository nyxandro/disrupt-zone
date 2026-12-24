/** Всё, что висит под крышей: фермы, связи, воздуховоды, трубы, переплёты световых фонарей и столбы холодного света из них. */
import * as THREE from 'three';
import type { MapBox, MapDef } from '../../shared/maps/types';
import type { World } from '../../shared/sim/world';
import { mat } from '../gfx/kit';
import { Pile, type P3 } from './factoryBuild';
import { FACTORY_SUN } from './factorySky';

const span = (b: MapBox, k: number) => b.max[k] - b.min[k];
/** Запечённый свет на украшения не действует, поэтому полумрак крыши заложен прямо в цвет. */
const STEEL = '#7c3517', DUCT = '#4f6a7d', DARK = '#27324a', PIPE = '#1d7f8f', COPPER = '#8a4a26';

/** Решётчатая ферма от a до b: верхний и нижний пояс, раскосы зигзагом. */
function truss(p: Pile, a: P3, b: P3, h: number) {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(len / (h * 1.5))), at = (k: number, y: number): P3 => [a[0] + ((b[0] - a[0]) * k) / n, y, a[2] + ((b[2] - a[2]) * k) / n];
  p.beam([a[0], a[1], a[2]], [b[0], b[1], b[2]], 0.16, 0.12); p.beam([a[0], a[1] - h, a[2]], [b[0], b[1] - h, b[2]], 0.16, 0.12);
  for (let i = 0; i < n; i++) p.beam(at(i, i % 2 ? a[1] - h : a[1]), at(i + 1, i % 2 ? a[1] : a[1] - h), 0.07);
}

function structure(map: MapDef, blocks: World): THREE.Group {
  const steel = new Pile(), duct = new Pile(), dark = new Pile(), pipe = new Pile(), copper = new Pile(), all = map.boxes;
  /** Свободный отрезок вдоль оси через точку: упирается в стены. */
  const reach = (x: number, y: number, z: number, axis: 'x' | 'z'): [number, number] => {
    const d = axis === 'x' ? [1, 0] : [0, 1], f = blocks.ray(x, y, z, d[0], 0, d[1], 90), b = blocks.ray(x, y, z, -d[0], 0, -d[1], 90);
    if (!f || !b) throw new Error(`FACTORY_DECOR_NO_WALL: труба из точки ${x}, ${y}, ${z} не упёрлась в стену`);
    const c = axis === 'x' ? x : z; return [c - b.t, c + f.t];
  };
  /** Круглая труба от стены до стены с муфтами и подвесами; возвращает, где она кончилась. */
  const run = (p: Pile, x: number, y: number, z: number, axis: 'x' | 'z', r: number, joint: number): number => {
    const [a, b] = reach(x, y, z, axis), P = (k: number): P3 => (axis === 'x' ? [k, y, z] : [x, y, k]);
    p.pipe(P(a), P(b), r); for (let k = a + joint / 2; k < b; k += joint) { p.pipe(P(k - 0.06), P(k + 0.06), r * 1.14); dark.beam(P(k + 0.3), [P(k + 0.3)[0], y + r + 0.35, P(k + 0.3)[2]], 0.035); }
    return b;
  };

  // Балки цеха из карты: между ними крестовые связи.
  const beams = all.filter((b) => b.mat === 'steelBeam' && b.min[1] > 9 && span(b, 2) > 20 && span(b, 0) < 0.6).sort((a, b) => a.min[0] - b.min[0]);
  for (let i = 0; i + 1 < beams.length; i++) {
    const a = beams[i], b = beams[i + 1], x0 = a.max[0], x1 = b.min[0], y = a.max[1] - 0.12;
    for (const z of [-11, 0, 11]) steel.beam([x0, y, z], [x1, y, z], 0.1);
    if (i % 2 === 0) for (const [z0, z1] of [[-11, 0], [0, 11]]) { dark.beam([x0, y, z0], [x1, y, z1], 0.04); dark.beam([x0, y, z1], [x1, y, z0], 0.04); }
  }
  const hall = beams.length ? beams[0].min[1] : 0;
  if (hall) for (const s of [-1, 1]) { run(duct, 0, hall - 0.24, 12.4 * s, 'x', 0.25, 4); run(pipe, 0, hall - 0.12, 11.75 * s, 'x', 0.1, 6); run(copper, 0, hall - 0.12, 11.45 * s, 'x', 0.07, 6); }

  // Низкие корпуса: фермы поперёк потолка между лампами, вдоль — воздуховод и трубы.
  for (const c of all) {
    if (c.mat !== 'factoryCeil' || c.min[1] < 7 || c.min[1] > 9.5 || span(c, 0) < 8 || span(c, 2) < 8) continue;
    const alongX = span(c, 0) > span(c, 2), y = c.min[1], lo = Math.max(alongX ? c.min[0] : c.min[2], alongX ? map.bounds.min[0] + 0.5 : map.bounds.min[2] + 0.5), hi = Math.min(alongX ? c.max[0] : c.max[2], alongX ? map.bounds.max[0] - 0.5 : map.bounds.max[2] - 0.5);
    const mid = alongX ? (c.min[2] + c.max[2]) / 2 : (c.min[0] + c.max[0]) / 2, n = Math.round((hi - lo) / (alongX ? 9 : 7));
    for (let i = 0; i < n; i++) {
      const k = lo + ((i + 0.5) * (hi - lo)) / n, [a, b] = alongX ? reach(k, y - 0.3, mid, 'z') : reach(mid, y - 0.3, k, 'x');
      truss(steel, alongX ? [k, y - 0.07, a] : [a, y - 0.07, k], alongX ? [k, y - 0.07, b] : [b, y - 0.07, k], 0.78);
    }
    const wall = mid < 0 ? -1 : 1, off = (d: number) => mid + wall * d;
    /** Корпус может быть поделён перегородками: каждая комната получает свой отрезок трубы. */
    const rooms = (p: Pile, h: number, d: number, r: number, joint: number) => {
      const axis = alongX ? 'x' : 'z'; let end = -Infinity;
      for (let i = 0; i < 6; i++) { const k = lo + ((i + 0.5) * (hi - lo)) / 6; if (k > end) end = alongX ? run(p, k, h, off(d), axis, r, joint) : run(p, off(d), h, k, axis, r, joint); }
    };
    if (alongX) { rooms(duct, y - 1.2, 5.9, 0.32, 4.5); rooms(pipe, y - 0.98, 4.9, 0.11, 6); rooms(copper, y - 0.96, 4.6, 0.07, 6); }
    else { rooms(duct, y - 1.15, -3.2, 0.3, 4.5); rooms(pipe, y - 0.96, -2.5, 0.1, 6); }
  }

  // Переплёты световых фонарей и рама вокруг.
  for (const w of skylights(map)) {
    const y = w.min[1], [x0, x1, z0, z1] = [w.min[0], w.max[0], w.min[2], w.max[2]], nx = Math.max(1, Math.round((x1 - x0) / 1.3));
    for (let i = 1; i < nx; i++) { const x = x0 + ((x1 - x0) * i) / nx; dark.box(x - 0.035, y - 0.04, z0, x + 0.035, y + 0.06, z1); }
    dark.box(x0, y - 0.04, (z0 + z1) / 2 - 0.035, x1, y + 0.06, (z0 + z1) / 2 + 0.035);
    for (const [a, b, c, d] of [[x0 - 0.16, z0 - 0.16, x1 + 0.16, z0], [x0 - 0.16, z1, x1 + 0.16, z1 + 0.16], [x0 - 0.16, z0, x0, z1], [x1, z0, x1 + 0.16, z1]]) duct.box(a, y - 0.14, b, c, y - 0.001, d);
  }
  const g = new THREE.Group();
  g.add(steel.build(mat(STEEL, { rough: 0.6 })), duct.build(mat(DUCT, { rough: 0.42, metal: 0.35 })), dark.build(mat(DARK, { rough: 0.7 })), pipe.build(mat(PIPE, { rough: 0.45 })), copper.build(mat(COPPER, { rough: 0.4, metal: 0.4 })));
  return g;
}

/** Окна в крыше: лежат плашмя. */
const skylights = (map: MapDef) => map.boxes.filter((b) => b.mat === 'window' && b.min[1] > 6 && span(b, 1) < Math.min(span(b, 0), span(b, 2)) && span(b, 0) * span(b, 2) > 4);

/** Столбы света: по паре скрещенных полотнищ на фонарь, края растушёваны, ребром к зрителю полотнище гаснет. */
function shafts(map: MapDef, blocks: World): THREE.Mesh {
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [], d = FACTORY_SUN;
  for (const w of skylights(map)) {
    const y = w.min[1] - 0.02, cx = (w.min[0] + w.max[0]) / 2, cz = (w.min[2] + w.max[2]) / 2, hx = span(w, 0) / 2, hz = span(w, 2) / 2;
    const hit = blocks.ray(cx, y - 0.1, cz, -d.x, -d.y, -d.z, 60); if (!hit) throw new Error(`FACTORY_DECOR_NO_FLOOR: луч из фонаря ${cx}, ${cz} не нашёл пола`);
    const L = hit.t, down = new THREE.Vector3(-d.x, -d.y, -d.z).multiplyScalar(L);
    for (const [ax, az, ox, oz] of [[hx, 0, 0, -hz * 0.45], [hx, 0, 0, hz * 0.45], [0, hz, 0, 0]]) {
      const o = pos.length / 3, n = new THREE.Vector3(ax, 0, az).cross(down).normalize();
      for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(cx + ox + ax * s + down.x * t, y + down.y * t, cz + oz + az * s + down.z * t); uv.push((s + 1) / 2, t); nor.push(n.x, n.y, n.z); }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uColor: { value: new THREE.Color('#7fb8ff') } },
    vertexShader: 'varying vec2 vUv; varying vec3 vP, vN; void main(){ vUv=uv; vP=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uT; uniform vec3 uColor; varying vec2 vUv; varying vec3 vP, vN;
      void main(){ vec3 e=cameraPosition-vP; float d=length(e), side=smoothstep(.06,.5,abs(dot(e/d,vN))), soft=smoothstep(0.,.3,vUv.x)*smoothstep(1.,.7,vUv.x), fall=pow(1.-vUv.y,1.3)*.8+.10;
        float n=.7+.3*sin(vP.x*1.3+vP.y*.8+uT*.3)*sin(vP.z*1.7-vP.y*1.1-uT*.22);
        gl_FragColor=vec4(uColor*side*soft*fall*n*smoothstep(.5,4.,d)*.3,1.); }`,
  }));
  m.name = 'factory-shafts'; m.renderOrder = 7; m.frustumCulled = false; return m;
}

export interface Frame { statics: THREE.Object3D; meshes: THREE.Mesh[]; update(t: number): void }
export function factoryFrame(map: MapDef, blocks: World): Frame {
  const rays = shafts(map, blocks), u = (rays.material as THREE.ShaderMaterial).uniforms.uT;
  return { statics: structure(map, blocks), meshes: [rays], update(t) { u.value = t; } };
}
