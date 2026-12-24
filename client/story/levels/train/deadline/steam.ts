/** Пар, дым и искры гиганта: мягкие клубы одним вызовом. Встречный ветер сносит их назад вдоль поезда. */
import * as THREE from 'three';
import { NOISE } from '../sky';

const MAX = 150, STRIDE = 13;
const c = new THREE.Color(), m = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
export class Steam {
  readonly mesh: THREE.InstancedMesh;
  private readonly d = new Float32Array(MAX * STRIDE);
  private readonly look: THREE.InstancedBufferAttribute;
  private next = 0; private live = 0;
  constructor(private readonly wind = 13) {
    const g = new THREE.PlaneGeometry(2, 2);
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); g.setAttribute('aLook', this.look);
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      vertexShader: /* glsl */`attribute vec2 aLook; varying vec2 vQ; varying vec3 vC; varying vec2 vL; void main(){ vQ = position.xy; vC = instanceColor; vL = aLook; vec4 p = instanceMatrix[3]; float s = length(instanceMatrix[0].xyz); vec4 v = viewMatrix * vec4(p.xyz, 1.); float a = aLook.y * 6.28 + aLook.x * 1.2; v.xy += mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy * s; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 vQ; varying vec3 vC; varying vec2 vL; ${NOISE} void main(){ float n = fbm(vQ * 1.5 + vL.y * 31.), a = smoothstep(1., .2, length(vQ) + (n - .5) * 1.1); gl_FragColor = vec4(vC * (.7 + n * .6), a * smoothstep(0., .08, vL.x) * smoothstep(1., .35, vL.x) * .72); if (gl_FragColor.a < .01) discard; }`,
    }), MAX);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    for (const a of [this.mesh.instanceMatrix, this.mesh.instanceColor, this.look]) a.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < MAX; i++) this.mesh.setMatrixAt(i, ZERO);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 12; this.mesh.visible = false; this.mesh.name = 'deadline-steam';
  }
  puff(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, color: string, k = 1): void {
    const o = this.next * STRIDE, { d } = this; this.next = (this.next + 1) % MAX; c.set(color).multiplyScalar(k);
    d.set([x, y, z, vx, vy, vz, 0, life, size, c.r, c.g, c.b, Math.random()], o); this.live = MAX;
  }
  update(dt: number): void {
    if (!this.live) return;
    const { d, mesh, look } = this; let n = 0;
    for (let i = 0; i < MAX; i++) {
      const o = i * STRIDE; if (d[o + 7] === 0) continue;
      d[o + 6] += dt; const k = d[o + 6] / d[o + 7]; if (k >= 1) { d[o + 7] = 0; continue; }
      const drag = Math.exp(-dt * 1.6); d[o + 3] *= drag; d[o + 4] = d[o + 4] * drag + 0.9 * dt; d[o + 5] = d[o + 5] * drag + this.wind * (1 - drag);
      d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
      const s = d[o + 8] * (0.4 + 1.5 * Math.sqrt(k));
      mesh.setMatrixAt(n, m.makeScale(s, s, s).setPosition(d[o], d[o + 1], d[o + 2])); mesh.setColorAt(n, c.setRGB(d[o + 9], d[o + 10], d[o + 11])); look.setXY(n, k, d[o + 12]); n++;
    }
    this.live = n; mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = look.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

const DIGITS = 14, FALL = 1.3;
/** Сроки с неба: каменные цифры перекидного календаря падают ровно туда, где горит разметка. */
export class Digits {
  readonly mesh: THREE.InstancedMesh;
  private readonly list = Array.from({ length: DIGITS }, () => ({ x: 0, y: 0, z: 0, t: 9, spin: 0 }));
  private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3();
  private next = 0;
  constructor(map: THREE.Texture, private readonly hit: (x: number, y: number, z: number) => void) {
    const g = new THREE.BoxGeometry(1.7, 2.1, 0.5), which = new Float32Array(DIGITS); for (let i = 0; i < DIGITS; i++) which[i] = [2, 3, 5, 9, 1, 0, 4, 6][i % 8]; g.setAttribute('aDigit', new THREE.InstancedBufferAttribute(which, 1));
    const mt = new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.7 });
    mt.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aDigit;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((abs(normal.z) > .5 ? uv.x + aDigit : 10.4) / 11., uv.y); vEmissiveMapUv = vMapUv;'); };
    mt.customProgramCacheKey = () => 'deadline-digit';
    this.mesh = new THREE.InstancedMesh(g, mt, DIGITS); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'deadline-digits'; for (let i = 0; i < DIGITS; i++) this.mesh.setMatrixAt(i, ZERO);
  }
  drop(x: number, y: number, z: number): void { const d = this.list[this.next++ % DIGITS]; d.x = x; d.y = y; d.z = z; d.t = 0; d.spin = Math.random() * 6; }
  update(dt: number): void {
    let any = false;
    this.list.forEach((d, i) => {
      if (d.t > FALL + 0.5) { this.mesh.setMatrixAt(i, ZERO); return; }
      const was = d.t; d.t += dt; any = true; const k = Math.min(1, d.t / FALL), y = d.y + 1 + 19 * (1 - k * k); if (was < FALL && d.t >= FALL) this.hit(d.x, d.y, d.z);
      const sink = Math.max(0, d.t - FALL) / 0.5; this.mesh.setMatrixAt(i, m.compose(this.p.set(d.x, y - sink * 2.4, d.z), this.q.setFromEuler(this.e.set((1 - k) * 3 + 0.12, d.spin * (1 - k * 0.7), (1 - k) * 2 - 0.1)), this.s.setScalar(1)));
    });
    this.mesh.visible = any; if (any) this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
