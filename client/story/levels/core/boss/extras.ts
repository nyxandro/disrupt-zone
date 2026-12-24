/** Что директор разбрасывает вокруг: падающие окна с ошибками, окна процессов у головы и он сам после отмены — стажёр Скрепкин. */
import * as THREE from 'three';
import { bar } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import { cat, heart, icon, picture, poop, robot, skull, duck } from '../../../../world/props/paint';
import { clamp01, ease } from '../../../../gfx/kit';
import { FAT, P, SANS, build, fill, paper, text } from '../pal';
import { lit } from '../screens';
import { FACE } from '../../../../../shared/story/levels/core/director';

const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const COUNT = 18, FALL = 1.3;
/** Окна-ошибки падают плашмя ровно туда, где горит разметка, и разбиваются. */
export class Falling {
  readonly mesh: THREE.InstancedMesh; private readonly list = Array.from({ length: COUNT }, () => ({ x: 0, y: 0, z: 0, t: 9, a: 0 })); private next = 0;
  constructor(private readonly hit: (x: number, y: number, z: number) => void) {
    const reg = [0, 1, 2, 3, 4, 5].map((n) => lit(`err${n as 0}`)), base = reg[0], g = new THREE.PlaneGeometry(3.1, 1.94), uv = g.getAttribute('uv'), off = new Float32Array(COUNT * 2); for (let i = 0; i < uv.count; i++) uv.setXY(i, base.u0 + (base.u1 - base.u0) * uv.getX(i), base.v0 + (base.v1 - base.v0) * uv.getY(i));
    for (let i = 0; i < COUNT; i++) { off[i * 2] = reg[i % 6].u0 - base.u0; off[i * 2 + 1] = reg[i % 6].v0 - base.v0; } g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2));
    const m = new THREE.MeshBasicMaterial({ map: (base.mat as THREE.MeshStandardMaterial).emissiveMap, side: THREE.DoubleSide, toneMapped: true }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aOff;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv += aOff;'); }; m.customProgramCacheKey = () => 'core-falling';
    this.mesh = new THREE.InstancedMesh(g, m, COUNT); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'director-windows'; for (let i = 0; i < COUNT; i++) this.mesh.setMatrixAt(i, ZERO);
  }
  drop(x: number, y: number, z: number): void { const d = this.list[this.next++ % COUNT]; d.x = x; d.y = y; d.z = z; d.t = 0; d.a = (Math.random() - 0.5) * 1.2; }
  update(dt: number): void {
    let any = false; this.list.forEach((d, i) => { if (d.t > FALL + 0.35) { this.mesh.setMatrixAt(i, ZERO); return; } any = true; const was = d.t; d.t += dt; const k = Math.min(1, d.t / FALL), y = d.y + 0.12 + 22 * (1 - k * k); if (was < FALL && d.t >= FALL) this.hit(d.x, d.y, d.z); const s = 1 - clamp01((d.t - FALL) / 0.35); this.mesh.setMatrixAt(i, M.compose(V.set(d.x, y, d.z), Q.setFromEuler(E.set(-Math.PI / 2 + (1 - k) * 0.9, (1 - k) * 2.4, d.a, 'YXZ')), S.set(1 + (1 - s) * 0.4, s, s))); });
    this.mesh.visible = any; if (any) this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

const WHO: readonly (readonly [string, (g: CanvasRenderingContext2D) => void])[] = [['Эйчарица.exe', heart('#ff5f9e')], ['Легаси.exe', skull], ['Шестипалый.exe', cat('#ffb27a')], ['Дедлайн.exe', robot('#c23a44', '#ffd23f', 'evil')], ['Бык.exe', poop], ['Облако.exe', duck]];
const cards = () => picture('core-procs', 1024, 1152, (g) => WHO.forEach(([name, pic], i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * 384; g.save(); g.translate(x, y); fill(g, '#15161e', 0, 0, 512, 384); fill(g, P.red, 6, 6, 500, 62); text(g, name, 22, 38, { size: 38, color: '#fff', font: SANS, align: 'left', max: 380 }); text(g, '✕', 474, 38, { size: 40, color: '#fff', font: SANS }); fill(g, '#2b2e3b', 14, 76, 484, 236); icon(g, 150, 196, 104, pic); text(g, 'ЦП: 99 %', 370, 140, { size: 38, color: '#fff', font: SANS, max: 220 }); text(g, 'Идей: 0', 370, 194, { size: 38, color: '#fff', font: SANS, max: 220 }); text(g, 'Копия', 370, 250, { size: 44, color: P.red, font: FAT, max: 220 }); fill(g, P.red, 14, 322, 484, 50); text(g, 'СНЯТЬ ЗАДАЧУ — ПУЛЕЙ', 256, 348, { size: 32, color: '#fff', max: 460 }); g.restore(); }));
/** Окно процесса у головы. Кого показывать — ставит show(). */
export class Proc {
  readonly root = new THREE.Group(); private readonly uv: THREE.BufferAttribute; private who = -1; private k = 0; private shake = 0;
  constructor() {
    const g = new THREE.PlaneGeometry(3.7, 2.78).rotateY(Math.PI); this.uv = g.getAttribute('uv') as THREE.BufferAttribute; const pic = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: cards() })); pic.position.z = -0.2;
    this.root.add(pic, build(1, 1, (b) => { b.box(4.0, 3.08, 0.3, P.ink, 0, 0, 0, { c: 0.08 }); for (const s of [-1, 1]) { bar(b, 4.06, 0.09, 0.2, P.red, 3, 0, s * 1.52, -0.06); bar(b, 0.09, 3.06, 0.2, P.red, 3, s * 2.0, 0, -0.06); } b.puff(1.6, 1.2, 0.8, P.slate, 0, 0, 0.4, { p: 3, seg: 3 }); b.tube([[0, 0, 0.6], [0, -0.6, 1.4], [0, -0.2, 2.4]], 0.14, P.steel, { seg: 8 }); })); this.root.visible = false;
  }
  show(who: number): void { if (who === this.who) return; this.who = who; for (let i = 0; i < 4; i++) { const u = i % 2, v = i < 2 ? 1 : 0; this.uv.setXY(i, ((who % 2) + u) / 2, 1 - (Math.floor(who / 2) + 1 - v) / 3); } this.uv.needsUpdate = true; }
  hit(): void { this.shake = 1; }
  update(dt: number, t: number, on: boolean, n: number): void { this.k += ((on ? 1 : 0) - this.k) * Math.min(1, dt * (on ? 7 : 16)); this.shake = Math.max(0, this.shake - dt * 5); this.root.visible = this.k > 0.02; const s = Math.max(0.001, this.k * (1 + 0.1 * Math.sin(this.k * Math.PI) * 3)); this.root.scale.setScalar(s * FACE.k); this.root.rotation.set(Math.sin(t * 1.3 + n) * 0.06, (n - 1) * 0.18 + Math.sin(t * 0.9 + n * 2) * 0.08, Math.sin(t * 40) * 0.06 * this.shake); }
}

/** Стажёр Скрепкин: тот же директор, но скрепка, с галстуком и кружкой. */
export class Intern {
  readonly root = new THREE.Group(); private readonly arm: THREE.Object3D; private readonly body: THREE.Group; private t = -1;
  constructor() {
    const wire: [number, number, number][] = [[0.18, 0.62, 0.05], [0.18, 1.2, 0.05], [0, 1.44, 0.05], [-0.18, 1.2, 0.05], [-0.18, 0.42, 0], [0.06, 0.12, 0], [0.32, 0.42, 0], [0.32, 1.36, 0], [0, 1.78, 0], [-0.34, 1.36, 0], [-0.34, 0.56, 0]];
    this.body = build(1.8, 0.8, (b) => { b.tube(wire, 0.062, '#c9d2e6', { seg: 70, rad: 10, f: 'metal' }); for (const s of [-1, 1]) { b.puff(0.32, 0.36, 0.2, P.white, s * 0.18, 1.26, 0.12, { p: 2.2, seg: 5, f: 'gloss' }); b.puff(0.12, 0.15, 0.08, P.ink, s * 0.16, 1.24, 0.22, { p: 2.1, seg: 3 }); b.puff(0.04, 0.04, 0.04, P.white, s * 0.16 + 0.03, 1.29, 0.26, { p: 2, seg: 2 }); b.box(0.26, 0.055, 0.05, P.ink, s * 0.19, 1.5, 0.16, { r: [0, 0, s * -0.2], c: 0.02 }); } b.tube([[-0.13, 1.0, 0.12], [0, 0.94, 0.15], [0.13, 1.0, 0.12]], 0.022, P.ink, { seg: 8 });
      b.add(F.form('coreTie', () => { const s = new THREE.Shape([[-0.06, 0.1], [0.06, 0.1], [0.1, -0.32], [0, -0.44], [-0.1, -0.32]].map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }); }), P.red, 0, 0.8, 0.12); b.pic(0.42, 0.24, paper('internb', 256, 146, (g, w, h) => { fill(g, '#fff', 0, 0, w, h); fill(g, P.red, 0, 0, w, 44); text(g, 'СТАЖЁР', w / 2, 24, { size: 34, color: '#fff' }); text(g, 'Скрепкин Д. EXE', w / 2, 92, { size: 30, color: '#15161e', font: SANS, max: w - 20 }); }), -0.36, 0.7, 0.12, { r: [0, 0, 0.1] }); b.tube([[-0.34, 0.9, 0], [-0.6, 0.7, 0.1], [-0.56, 0.52, 0.3]], 0.035, '#c9d2e6', { seg: 8, f: 'metal' }); b.cyl(0.1, 0.09, 0.2, P.white, -0.54, 0.56, 0.36, { seg: 14, c: 0.02, f: 'gloss' }); b.cyl(0.085, 0.085, 0.01, '#3a1c10', -0.54, 0.655, 0.36, { seg: 12, c: 0 }); for (const s of [-1, 1]) b.puff(0.2, 0.1, 0.3, P.ink, s * 0.12, 0.05, 0.06, { p: 2.6, seg: 3, f: 'gloss' }); b.tube([[0.08, 0.14, 0], [0.12, 0.08, 0.02]], 0.03, '#c9d2e6'); b.tube([[-0.06, 0.2, 0], [-0.12, 0.08, 0.02]], 0.03, '#c9d2e6'); });
    this.arm = build(1, 1, (b) => { b.tube([[0, 0, 0], [0.22, 0.2, 0.05], [0.3, 0.52, 0.1]], 0.035, '#c9d2e6', { seg: 8, f: 'metal' }); b.puff(0.16, 0.18, 0.1, P.white, 0.31, 0.6, 0.1, { p: 2.4, seg: 3 }); }); this.arm.position.set(0.33, 0.95, 0.02); this.root.add(this.body, this.arm); this.root.visible = false;
  }
  appear(): void { this.t = 0; this.root.visible = true; }
  update(dt: number, t: number): void { if (this.t < 0) return; this.t += dt; const k = clamp01(this.t / 0.7), hop = Math.abs(Math.sin(this.t * 4.2)) * 0.12 * (this.t < 3 ? 1 : 0.25); this.root.scale.setScalar(ease.elastic(k)); this.body.position.y = hop; this.arm.position.y = 0.95 + hop; this.arm.rotation.z = Math.sin(t * 9) * 0.5 * (this.t % 5 < 2.4 ? 1 : 0.1); this.body.rotation.z = Math.sin(t * 2.1) * 0.05; this.body.scale.set(1 + hop * 0.3, 1 - hop * 0.4, 1); }
}
