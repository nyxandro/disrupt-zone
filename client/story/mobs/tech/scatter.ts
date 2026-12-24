/** Обломки: кости, оторванные от тела, летят по отдельности, прыгают по полу и замирают. */
import * as THREE from 'three';

const G = 15;
interface Piece { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; r: number; floor: number; rest: boolean }

export class Scatter {
  private readonly list: Piece[] = [];
  constructor(private readonly mesh: THREE.Object3D) { mesh.updateWorldMatrix(true, true); }
  /** r — на какой высоте деталь лежит; floor — уровень пола в осях моба. */
  add(o: THREE.Object3D, v: THREE.Vector3, spin: number, r: number, floor: number): void {
    this.mesh.attach(o);
    this.list.push({ o, v: v.clone(), w: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(spin * 2), r, floor, rest: false });
  }
  /** Отзывается, когда деталь ударилась о пол: скорость удара и место в осях моба. */
  step(dt: number, thud?: (p: THREE.Vector3, speed: number) => void): void {
    for (const p of this.list) {
      if (p.rest) continue;
      p.v.y -= G * dt; p.o.position.addScaledVector(p.v, dt);
      p.o.rotation.x += p.w.x * dt; p.o.rotation.y += p.w.y * dt; p.o.rotation.z += p.w.z * dt;
      const low = p.floor + p.r;
      if (p.o.position.y >= low) continue;
      p.o.position.y = low;
      if (p.v.y < -1.6) { thud?.(p.o.position, -p.v.y); p.v.y *= -0.34; p.v.x *= 0.7; p.v.z *= 0.7; p.w.multiplyScalar(0.5); }
      else { p.v.y = 0; p.v.x *= Math.exp(-dt * 7); p.v.z *= Math.exp(-dt * 7); p.w.multiplyScalar(Math.exp(-dt * 12)); if (Math.abs(p.v.x) + Math.abs(p.v.z) < 0.08) p.rest = true; }
    }
  }
}
