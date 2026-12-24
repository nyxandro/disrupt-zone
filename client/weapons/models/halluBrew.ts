/**
 * Жижа Галлюциногена: колба и пять ампул одним мешем. Шейдер срезает жидкость по мировой горизонтали,
 * гонит пузыри вдоль стекла и пенит поверхность; уровень у каждого сосуда свой.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { turned } from './forge';
import { CALM, OPAQUE } from './uber';

/** Сосуд: место середины, радиус, полувысота (у шара — радиус), номер уровня; 0 — большая колба, 1..5 — ампулы. */
export interface Vessel { x: number; y: number; z: number; r: number; half: number; id: number; ball?: boolean }
export const DOSES = ['#ff2f4d', '#ff7a1a', '#ffd21f', '#4dff5e', '#19c8ff'] as const;
const VESSELS = 6;

export function brewGeometry(list: readonly Vessel[], seg: number): THREE.BufferGeometry {
  return mergeGeometries(list.map((v) => {
    const n = v.ball ? seg + 3 : seg, arc = seg > 6 ? 7 : 5, prof: number[][] = [];
    if (v.ball) for (let i = 0; i <= arc; i++) { const a = (i / arc) * Math.PI; prof.push([Math.sin(a) * v.r, Math.cos(a) * v.r]); }
    else { const c = v.r * 0.8; seg > 6 ? prof.push([0, v.half], [c, v.half - v.r * 0.35], [v.r, v.half - v.r], [v.r, -v.half + v.r], [c, -v.half + v.r * 0.35], [0, -v.half]) : prof.push([0, v.half], [v.r, v.half - v.r * 0.6], [v.r, -v.half + v.r * 0.6], [0, -v.half]); }
    const g = turned(prof, n, 80).rotateX(-Math.PI / 2).translate(v.x, v.y, v.z), k = g.getAttribute('position').count; g.deleteAttribute('uv'); g.deleteAttribute('loc');
    const c = new THREE.Color(v.id ? DOSES[v.id - 1] : '#9b4dff');
    g.setAttribute('aSpot', new THREE.Float32BufferAttribute(Array.from({ length: k }, () => [v.x, v.y, v.z]).flat(), 3));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(Array.from({ length: k }, () => [v.r, v.half, v.id]).flat(), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: k }, () => [c.r, c.g, c.b]).flat(), 3));
    return g;
  }));
}

const VERT_PARS = 'attribute vec3 aSpot, aSize; varying vec3 vQ, vSize;\n';
const FRAG_PARS = /* glsl */`
varying vec3 vQ, vSize; uniform vec3 uUp; uniform float uTime, uBoil, uFill[${VESSELS}];
float hash2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 rainbow(float h){ return clamp(abs(fract(h + vec3(0., .6667, .3333)) * 6. - 3.) - 1., 0., 1.); }
// Пузыри: сетка ячеек на стенке сосуда, столбики едут вверх каждый со своей скоростью
float bubbles(vec2 p, float n, float speed){
  float col = floor(p.x * n); p = vec2(p.x * n, p.y * n - uTime * speed * (.6 + hash2(vec2(col, 3.)))); vec2 id = floor(p), f = fract(p) - .5;
  float r = hash2(id) * .3 + .06, on = step(.42, hash2(id + 7.)); f += (vec2(hash2(id + 1.), hash2(id + 2.)) - .5) * (1. - 2. * r);
  float d = length(f); return on * (smoothstep(r, r * .75, d) * .35 + smoothstep(r * .35, 0., abs(d - r * .8)) * .8);
}
`;
const FRAG_COLOR = /* glsl */`
int vessel = int(vSize.z + .5); float up = dot(vQ, uUp), side = sqrt(max(0., 1. - uUp.y * uUp.y));
float reach = abs(uUp.y) * vSize.y + side * vSize.x, boil = .5 + uBoil;
float lid = mix(-reach * 1.02, reach * (vessel == 0 ? .35 : .86), uFill[vessel]) + (sin(vQ.x * 520. + uTime * 9.) + sin(vQ.z * 430. - uTime * 7.3)) * .00035 * boil;
float over = up - lid; if (over > 0. || uFill[vessel] < .01) discard;
float ang = atan(vQ.x, vQ.z) * vSize.x, big = vessel == 0 ? 1. : 0.;
vec3 q = vQ * (120. - 50. * big); float w = sin(q.x + sin(q.y * 1.3 - uTime * 1.6) * 1.4 + uTime * .5) * sin(q.y * .9 - uTime * 1.1 + sin(q.z * 1.2 + uTime * .7) * 1.5);
vec3 tone = big > .5 ? rainbow(w * .16 + vQ.y * 9. - uTime * .13) * .86 + .1 : vColor.rgb * (.72 + .4 * w);
float fizz = max(bubbles(vec2(ang, vQ.y), 190. - 60. * big, 1.6 * boil), bubbles(vec2(ang + .7, vQ.y), 330. - 90. * big, 2.4 * boil) * .7);
float foam = smoothstep(-.0042, -.0006, over) * (.55 + .45 * hash2(floor(vec2(ang, vQ.y) * 900.)));
tone = mix(tone, mix(tone, vec3(1.), .72), clamp(fizz + foam, 0., 1.));
if (!gl_FrontFacing) tone = mix(tone, vec3(1.), .35);
diffuseColor.rgb = tone * .55; vec3 lit = tone * tone * (big > .5 ? .62 : .8);
`;

export class HalluBrew {
  readonly mesh: THREE.Mesh;
  /** Уровни 0..1: колба, потом ампулы. */
  readonly fill = new Float32Array(VESSELS);
  private material: THREE.MeshStandardMaterial;
  private u = { uUp: { value: new THREE.Vector3(0, 1, 0) }, uTime: { value: 0 }, uBoil: { value: 0 }, uFill: { value: this.fill } };
  constructor(g: THREE.BufferGeometry) {
    const m = this.material = new THREE.MeshStandardMaterial({ roughness: 0.16, side: THREE.DoubleSide, vertexColors: true });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position - aSpot; vSize = aSize;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS).replace('#include <color_fragment>', FRAG_COLOR).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lit;').replace(OPAQUE, CALM);
    };
    m.customProgramCacheKey = () => 'dz-brew';
    this.mesh = new THREE.Mesh(g, m); this.mesh.castShadow = false; this.mesh.userData.soft = true; this.fill.fill(1);
  }
  update(t: number, boil: number) {
    const e = this.mesh.matrixWorld.elements;
    this.u.uUp.value.set(e[1], e[5], e[9]).normalize(); this.u.uTime.value = t; this.u.uBoil.value = boil;
  }
  dispose() { this.material.dispose(); }
}
