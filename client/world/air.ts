/** Воздух: лучи закатного солнца из окон и пылинки вокруг камеры. */
import * as THREE from 'three';
import type { MapDef } from '../../shared/maps/types';
import type { MapLook } from './looks/types';

export interface Air { group: THREE.Group; update(t: number, camera: THREE.Camera): void; dispose(): void }

const DUST = 260, SPAN = 13;

export function createAir(map: MapDef, look: MapLook): Air {
  const group = new THREE.Group();
  const shafts = new THREE.Mesh(shaftGeometry(map, look.sunDir), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color(look.air.shafts ?? '#000000') }, uT: { value: 0 } },
    vertexShader: 'attribute float fade; varying float vF; varying vec3 vP; void main(){ vF=fade; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform vec3 uColor; uniform float uT; varying float vF; varying vec3 vP;
      void main(){ float d=distance(vP,cameraPosition); float n=.75+.25*sin(vP.x*1.7+vP.z*2.3+uT*.35)*sin(vP.y*2.1-uT*.25);
        float a=vF*vF*.075*n*smoothstep(.4,3.,d); gl_FragColor=vec4(uColor*a,1.); }`,
  }));
  shafts.frustumCulled = false; shafts.renderOrder = 7; if (look.air.shafts) group.add(shafts);

  const pos = new Float32Array(DUST * 3), seed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = Math.random() * SPAN; seed[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  // Пылинки живут в кубе, который ездит за камерой: положение заворачивается по модулю прямо в шейдере.
  const dust = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uH: { value: 720 }, uTint: { value: new THREE.Color(look.air.dust ?? '#000000') } },
    vertexShader: `attribute float seed; uniform float uT; uniform vec3 uCam; uniform float uH; varying float vA;
      void main(){ vec3 p=position+vec3(sin(uT*.21+seed*40.)*.7+uT*.05,uT*(.03+seed*.05),cos(uT*.17+seed*70.)*.7);
        p=mod(p-uCam,${SPAN.toFixed(1)})-${(SPAN / 2).toFixed(1)}; float d=length(p); vA=smoothstep(${(SPAN / 2).toFixed(1)},2.5,d)*smoothstep(.35,1.,d)*(.45+.55*sin(uT*1.3+seed*50.));
        vec4 v=viewMatrix*vec4(p+uCam,1.); gl_Position=projectionMatrix*v; gl_PointSize=uH*(.0035+seed*.006)/max(.4,-v.z); }`,
    fragmentShader: 'uniform vec3 uTint; varying float vA; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(uTint*smoothstep(.5,.1,r)*max(vA,0.)*.5,1.); }',
  }));
  dust.frustumCulled = false; dust.renderOrder = 8; if (look.air.dust) group.add(dust);
  const su = (shafts.material as THREE.ShaderMaterial).uniforms, du = (dust.material as THREE.ShaderMaterial).uniforms;
  return {
    group,
    update(t, camera) { su.uT.value = t; du.uT.value = t; camera.getWorldPosition(du.uCam.value as THREE.Vector3); if (typeof innerHeight === 'number') du.uH.value = innerHeight; },
    dispose() { shafts.geometry.dispose(); (shafts.material as THREE.Material).dispose(); g.dispose(); (dust.material as THREE.Material).dispose(); },
  };
}

/** Каждое окно на солнечной стороне выдавливается вдоль луча до пола или на несколько метров. */
function shaftGeometry(map: MapDef, SUN_DIR: THREE.Vector3): THREE.BufferGeometry {
  const pos: number[] = [], fade: number[] = [], idx: number[] = [];
  for (const b of map.boxes) {
    if (b.mat !== 'window') continue;
    const dx = b.max[0] - b.min[0], dz = b.max[2] - b.min[2], alongX = dx > dz;
    const cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2;
    // Солнце светит только в окна, чья наружная сторона смотрит на него.
    if (alongX ? Math.sign(cz) !== Math.sign(SUN_DIR.z) : Math.sign(cx) !== Math.sign(SUN_DIR.x)) continue;
    const len = Math.min(9, (b.max[1] - 0.05) / SUN_DIR.y), y0 = b.min[1], y1 = b.max[1];
    const base: [number, number, number][] = alongX ? [[b.min[0], y0, cz], [b.max[0], y0, cz], [b.max[0], y1, cz], [b.min[0], y1, cz]] : [[cx, y0, b.min[2]], [cx, y0, b.max[2]], [cx, y1, b.max[2]], [cx, y1, b.min[2]]];
    const o = pos.length / 3;
    for (const p of base) { pos.push(...p); fade.push(1); }
    for (const p of base) { const l = Math.min(len, (p[1] - 0.02) / SUN_DIR.y); pos.push(p[0] - SUN_DIR.x * l, p[1] - SUN_DIR.y * l, p[2] - SUN_DIR.z * l); fade.push(Math.max(0, 1 - l / 9.5) * 0.6); }
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(o + i, o + j, o + 4 + j, o + i, o + 4 + j, o + 4 + i); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('fade', new THREE.Float32BufferAttribute(fade, 1)); g.setIndex(idx);
  return g;
}
