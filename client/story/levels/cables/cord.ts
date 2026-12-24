/** Гадюка RJ-45: патч-корд, который никто не обжал. Ползёт змейкой, встаёт в стойку кобры и бросается штекером вперёд. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { clamp01, damp, ease } from '../../../gfx/kit';
import { TechMob } from '../../mobs/tech/base';
import { GLOW, METAL } from '../../mobs/tech/forge';
import { rigGeo, type RigForge } from '../../mobs/tech/rig';

const LINKS = 11, STEP = 0.155;
type Link = 's0' | 's1' | 's2' | 's3' | 's4' | 's5' | 's6' | 's7' | 's8' | 's9' | 's10';
type Bones = 'all' | 'head' | 'latch' | 'jaw' | 'hoodL' | 'hoodR' | Link | 'plug';
const name = (i: number) => `s${i}` as Link;
/** Расцветки изоляции: у каждой змеи своя категория. */
const COATS = [['#19b7d6', '#0c6f92'], ['#ff4f9c', '#a81f63'], ['#7ddb3a', '#3f8a1c']] as const;

function build(coat: number) {
  const [main, dark] = COATS[coat]!;
  return (r: RigForge): void => {
    r.bone('all', null, 0, 0, 0);
    // Туловище: короткие бочонки внахлёст, каждый — своя кость; полоски и стяжки на них.
    for (let i = 0; i < LINKS; i++) {
      const w = 0.105 * (1 - Math.max(0, i - 6) * 0.075) * (i === 0 ? 0.86 : 1), s = r.bone(name(i), 'all', 0, 0.12, 0.1 + i * STEP);
      s.ball(w * 1.02, main, 0, 0, 0, { sz: 1.35, rough: 0.32 }, 11); s.drum(w * 1.03, STEP * 0.62, main, 0, 0, STEP * 0.5, { rough: 0.32 }, 11); s.ring(w * 1.09, w * 0.9, 0.05, dark, 0, 0, 0.0, { rough: 0.4 }, 12);
      s.box(w * 1.1, 0.02, STEP * 0.7, 0.006, '#f3ead2', 0, -w * 0.95, 0.03, { rough: 0.6 }); if (i % 3 === 1) { s.ring(w * 1.2, w, 0.045, '#1b1a2b', 0, 0, 0.05, { rough: 0.4 }, 10); s.box(0.035, 0.11, 0.03, 0.005, '#1b1a2b', 0.02, w + 0.05, 0.05, { rz: -0.4 }); }
      if (i % 2 === 0) s.box(0.03, 0.05, 0.07, 0.008, dark, 0, w + 0.01, 0.02, { rx: 0.4 });
    }
    // Хвост — второй штекер, погремушкой.
    const p = r.bone('plug', 'all', 0, 0.12, 0.1 + LINKS * STEP); p.box(0.1, 0.075, 0.17, 0.014, '#cfe9ff', 0, 0, 0.08, { rough: 0.12 }); for (let i = 0; i < 5; i++) p.box(0.01, 0.012, 0.07, 0, '#ffd06a', -0.032 + i * 0.016, 0.034, 0.13, METAL); p.ring(0.05, 0.03, 0.03, dark, 0, 0, -0.01, undefined, 9);
    // Голова — штекер RJ-45: прозрачный корпус, под ним восемь жил, золотые контакты вместо зубов.
    const h = r.bone('head', 'all', 0, 0.16, 0);
    h.ball(0.115, main, 0, 0, 0.03, { sz: 1.2, rough: 0.3 }, 11); h.box(0.26, 0.15, 0.3, 0.03, '#d9f1ff', 0, 0.035, -0.17, { rough: 0.1, glow: 0.12 }); h.box(0.2, 0.02, 0.24, 0.004, '#ffffff', 0, 0.112, -0.17, { rough: 0.2, glow: 0.3 });
    const wires = ['#ff9a2e', '#fff3df', '#3fb85a', '#fff3df', '#2a6fe0', '#fff3df', '#8a4a22', '#ff9a2e']; wires.forEach((c, i) => h.box(0.018, 0.014, 0.25, 0, c, -0.087 + i * 0.025, 0.118, -0.16, { rough: 0.4, glow: 0.25 }));
    for (let i = 0; i < 8; i++) h.cone(0.012, 0.002, 0.085, '#ffd06a', -0.094 + i * 0.027, -0.055, -0.3, { ...METAL, rx: -1.25 }, 5);
    for (const s of [-1, 1]) { h.ball(0.052, '#ffffff', s * 0.105, 0.115, -0.1, { glow: GLOW.accent + 1.3 }, 9); h.box(0.016, 0.062, 0.012, 0, '#160a1c', s * 0.115, 0.118, -0.15, { ry: s * -0.35 }); h.box(0.1, 0.028, 0.05, 0.008, dark, s * 0.1, 0.17, -0.12, { rz: s * 0.42, rx: 0.15 }); }
    // Защёлка — гребень, челюсть снизу, капюшон кобры по бокам.
    r.bone('latch', 'head', 0, 0.118, -0.28).box(0.09, 0.02, 0.26, 0.006, '#e9f7ff', 0, 0.03, 0.13, { rough: 0.12, rx: 0.16, glow: 0.2 });
    const j = r.bone('jaw', 'head', 0, -0.03, -0.05); j.box(0.22, 0.045, 0.26, 0.014, '#bfe2f7', 0, -0.025, -0.13, { rough: 0.15 }); j.box(0.05, 0.012, 0.26, 0.004, '#ff3b6a', 0, 0.006, -0.2, { rough: 0.3, glow: 0.4 }); for (const s of [-1, 1]) { j.box(0.02, 0.012, 0.07, 0, '#ff3b6a', s * 0.018, 0.006, -0.35, { ry: s * -0.4, glow: 0.4 }); j.cone(0.014, 0.002, 0.07, '#ffd06a', s * 0.085, 0.025, -0.24, { ...METAL, rx: 1.5 }, 5); }
    for (const s of [-1, 1]) { const w = r.bone(s < 0 ? 'hoodL' : 'hoodR', 's0', s * 0.05, 0.02, 0); for (let i = 0; i < 4; i++) w.tube([[0, 0.05 - i * 0.045, 0.02], [s * 0.13, 0.08 - i * 0.055, 0.01], [s * (0.22 - i * 0.03), 0.02 - i * 0.075, 0.02]], 0.026, i % 2 ? '#fff3df' : ['#ff9a2e', '', '#2a6fe0'][i]!, { rough: 0.35 }, 6, 6); }
  };
}

class CordView extends TechMob<Bones> {
  private wave = 0; private up = 0; private gape = 0; private hood = 0; private stretch = 0;
  private readonly bits: { x: number; y: number; z: number; v: THREE.Vector3; w: number }[] = [];
  private floor = 0;
  constructor(scene: LevelScene, coat: number) { super(scene, rigGeo(`cables-cord${coat}`, 0.7, build(coat)), { reach: 2.6, block: 26, accent: '#ffb01f', light: 1 }); }

  protected pose(dt: number, t: number, f: MobFrame): void {
    const { b } = this, a = this.act, T = this.at, limp = this.stun;
    this.wave += dt * (1.6 + f.speed * 2.5) * (1 - limp * 0.8);
    let up = 0.34 + this.go * 0.06, gape = 0.12 + Math.max(0, Math.sin(t * 2.7 + this.seed)) * 0.14, hood = 0.5, stretch = 0;
    if (a === ACT.WINDUP) { const k = clamp01(T / 0.45); up = 0.4 + k * 0.45; hood = 1.35; gape = 0.4 + k * 0.5; stretch = -0.5 * k; }
    else if (a === ACT.ATTACK) { up = 0.3; hood = 0.2; gape = 1; stretch = 1; }
    else if (a === ACT.RECOVER) { up = 0.08; hood = 0.1; gape = 0.5; }
    if (this.laugh > 0.05) { up = 0.62; gape = 0.4 + Math.abs(Math.sin(t * 15)) * 0.5; }
    up *= 1 - limp; this.up = damp(this.up, up, 13, dt); this.gape = damp(this.gape, limp > 0.5 ? 0.7 : gape, 18, dt); this.hood = damp(this.hood, hood * (1 - limp), 12, dt); this.stretch = damp(this.stretch, stretch, 16, dt);
    const s = this.rise * 1.16 * (1 + this.rage * 0.12), k = 1 + this.stretch * 0.32, l = this.look(f, 0.5, 0.7); b.all.scale.setScalar(s); b.all.position.y = limp * Math.max(0, Math.sin(t * 27)) * 0.02;
    // Тело стелется волной, передняя треть поднята шеей; голова держится ровно.
    let py = 0, pz = 0, px = 0; const rear = 4;
    for (let i = 0; i < LINKS; i++) {
      const lift = i < rear ? this.up * (1 - i / rear) ** 1.5 : 0, free = Math.min(1, i / 3), coil = this.stretch < 0 ? -this.stretch : 0, w = Math.sin(this.wave * 3 - i * 0.78) * (0.1 + 0.05 * this.go + coil * 0.22) * free * (1 - Math.max(0, this.stretch) * 0.85), z = 0.1 + (i * STEP * k) * (1 - coil * 0.4), n = b[name(i)];
      n.position.set(w, 0.11 + lift + Math.max(0, Math.sin(t * 38 + i * 2)) * 0.05 * limp, z);
      if (i) { const q = b[name(i - 1)]; q.rotation.y = Math.atan2(n.position.x - px, n.position.z - pz); q.rotation.x = -Math.atan2(n.position.y - py, Math.max(0.05, n.position.z - pz)); }
      px = n.position.x; py = n.position.y; pz = n.position.z;
    }
    const last = b[name(LINKS - 1)], tail = b.plug; last.rotation.y = b[name(LINKS - 2)].rotation.y; tail.position.set(last.position.x + Math.sin(last.rotation.y) * STEP * k, 0.12 + (0.09 + Math.sin(t * 31 + this.seed) * 0.03) * (a === ACT.WINDUP ? 1.6 : 0.5), last.position.z + STEP * k * 0.9); tail.rotation.set(-0.35, last.rotation.y + Math.sin(t * 33) * 0.25 * (a === ACT.WINDUP ? 1 : 0.2), 0);
    b.head.position.set(b.s0.position.x * 0.5, 0.17 + this.up + Math.sin(t * 3.1 + this.seed) * 0.018 * (1 - limp), 0.02 - Math.max(0, this.stretch) * 0.12); b.head.rotation.set(-0.12 + l.pitch * 0.6 * (1 - limp) + this.tiltX.x * 0.7 + (a === ACT.WINDUP ? -0.28 : 0) + limp * 0.4, l.yaw * (1 - limp) * (a === ACT.ATTACK ? 0 : 1), this.tiltZ.x * 0.7 + Math.sin(t * 1.9 + this.seed) * 0.07 + limp * Math.sin(t * 9) * 0.3);
    b.jaw.rotation.x = -this.gape * 0.75; b.latch.rotation.x = 0.1 + this.gape * 0.35 + (this.hurtAgo < 0.3 ? 0.4 : 0); b.hoodL.rotation.y = 0.9 - this.hood * 0.85; b.hoodR.rotation.y = -0.9 + this.hood * 0.85; const w = 0.45 + this.hood * 0.55; b.hoodL.scale.setScalar(w); b.hoodR.scale.setScalar(w);
    if (limp > 0.4) this.fizz(b.head, 0.2, 14, dt); else if (a === ACT.WINDUP) this.fizz(b.head, 0.18, 9, dt);
  }
  protected override emote(what: string): void { if (what === 'bite') for (let i = 0; i < 4; i++) this.fizz(this.b.head, 0.2, 99, 1); }

  protected drop(ix: number, _iy: number, iz: number): number {
    this.floor = this.ground(); this.bits.length = 0; const side = new THREE.Vector3(ix, 0, iz).clampLength(0.5, 5);
    // Рвётся на куски кабеля: каждый подпрыгивает сам по себе, голова ещё щёлкает.
    for (const n of [...Array.from({ length: LINKS }, (_, i) => name(i)), 'plug', 'head'] as const) { const o = this.b[n].position; this.bits.push({ x: o.x, y: o.y, z: o.z, v: new THREE.Vector3(side.x * 0.4 + (Math.random() - 0.5) * 2.6, 2 + Math.random() * 2.8, side.z * 0.4 + (Math.random() - 0.5) * 2.6), w: (Math.random() - 0.5) * 16 }); }
    this.junk('bolt', this.b.head, 3); return 1.5;
  }
  protected fall(dt: number, t: number, k: number): void {
    const list = [...Array.from({ length: LINKS }, (_, i) => name(i)), 'plug', 'head'] as const;
    list.forEach((n, i) => { const p = this.bits[i]!, o = this.b[n]; p.v.y -= 13 * dt; p.x += p.v.x * dt; p.y += p.v.y * dt; p.z += p.v.z * dt; const low = this.floor + 0.1; if (p.y < low) { p.y = low; p.v.y = p.v.y < -1.4 ? -p.v.y * 0.35 : 0; p.v.x *= 0.7; p.v.z *= 0.7; p.w *= 0.6; } o.position.set(p.x, p.y, p.z); o.rotation.x += p.w * dt; o.rotation.y += p.w * 0.6 * dt; });
    this.b.jaw.rotation.x = -Math.abs(Math.sin(t * 19)) * 0.8 * (1 - ease.out(k));
  }
}
export const cord: BuildMob = (scene) => new CordView(scene, Math.floor(Math.random() * COATS.length));
