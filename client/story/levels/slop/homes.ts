/** Приметы пяти домиков: дым, вывеска-ладонь, часы, окно и табличка — в верном и в ошибочном виде. Дверь рисует machines.ts. */
import * as THREE from 'three';
import * as F from '../../../world/props/forms';
import type { LevelScene } from '../../contracts';
import { H, HOUSE, HOUSES, ODD } from '../../../../shared/story/levels/slop/spots';
import { C, words } from './art';
import { build } from './decor';
import { fingerBulbs, flesh, sculpt, type Bulb } from './flesh';
import { softClock } from './props/things';
import { stateOf } from './state';

const PUFFS = 9;
/** Вывеска-ладонь: пальцы можно пересчитать с середины поляны. */
const hand = (n: number) => build(1.4, 1, (b) => {
  b.add(sculpt(`slop-shop${n}`, () => { const l: Bulb[] = [{ a: [0, -0.2, 0], b: [0, 0.02, 0], ra: 0.27, rb: 0.3, s: [1.15, 1, 0.5] }]; for (let i = 0; i < n - 1; i++) { const k = (i / (n - 2)) * 2 - 1; l.push(...fingerBulbs([k * 0.25, 0.2, 0], [k * 0.32, 1, 0], 0.52 - Math.abs(k) * 0.08, 0.078, { bend: [0, 0, 1], curl: 0.04 }).list); } l.push(...fingerBulbs([0.27, -0.12, 0], [1, 0.75, 0], 0.4, 0.085, { bend: [0, 1, 0], curl: 0.15 }).list); return flesh(l, { cell: 0.05, k: 0.06 }); }), '#ffb27a', 0, 0, 0, { f: 'gloss' });
  b.box(0.5, 0.22, 0.2, C.pink, 0, -0.5, 0, { c: 0.04 }); b.box(0.08, 0.5, 0.08, C.wood, 0, -0.75, 0);
});
const clock = (wrong: boolean) => build(1, 1, (b) => { b.cyl(0.47, 0.47, 0.09, '#c9922e', 0, 0, -0.03, { r: [Math.PI / 2, 0, 0], seg: 26, f: 'metal' }); softClock(b, wrong ? 'h13' : 'h12', 0.42, wrong ? 13 : 12, wrong ? 0.55 : 0); });
const pane = () => build(1, 1, (b) => { b.box(0.92, 0.92, 0.07, '#9fe4f4', 0, 0, 0, { c: 0.02, f: 'gloss' }); for (const q of [-1, 1]) { b.box(0.1, 1.08, 0.13, '#d8487a', q * 0.48, 0, 0, { c: 0.03 }); b.box(1.08, 0.1, 0.13, '#d8487a', 0, q * 0.48, 0, { c: 0.03 }); } b.box(0.06, 0.9, 0.1, '#d8487a', 0, 0, 0); b.box(0.9, 0.06, 0.1, '#d8487a', 0, 0, 0); b.box(1.2, 0.2, 0.26, '#7a3f22', 0, -0.62, 0.08, { c: 0.03 }); for (let i = 0; i < 4; i++) b.puff(0.2, 0.2, 0.2, [C.pink, C.sun, C.violet, C.orange][i], -0.42 + i * 0.28, -0.46, 0.1, { p: 2.2, seg: 2 }); });
const plate = (wrong: boolean) => build(1, 1, (b) => { b.box(0.92, 0.4, 0.05, '#2a4a9a', 0, 0, 0, { c: 0.03 }); b.pic(0.86, 0.34, words(wrong ? 'addr-1' : 'addr5', 256, 100, [wrong ? 'дом √−1' : 'дом 5'], '#2a5ac8', '#ffffff'), 0, 0, 0.028); });
const fake = () => build(1, 1, (b) => { for (const a of [0.7, -0.7]) b.box(0.24, 2.7, 0.08, '#8a3a2a', 0, 0, 0, { r: [0, 0, a], c: 0.03 }); b.box(1.7, 0.5, 0.1, '#e0245e', 0, 0, 0.09, { c: 0.04, r: [0, 0, -0.1] }); b.pic(1.6, 0.42, words('fake', 320, 84, ['ПОДДЕЛКА'], '#e0245e', '#ffffff'), 0, 0, 0.145, { r: [0, 0, -0.1] }); });

export class Homes {
  readonly root = new THREE.Group();
  private readonly sets: { ok: THREE.Object3D[]; bad: THREE.Object3D[]; fake: THREE.Object3D }[] = [];
  private readonly smoke = new THREE.InstancedMesh(F.puff(1, 1, 1, 2.2, 3), new THREE.MeshStandardMaterial({ color: '#fff4fa', roughness: 1, emissive: '#ffb0d8', emissiveIntensity: 0.18 }), HOUSES.length * PUFFS);
  private readonly m = new THREE.Matrix4(); private readonly spot = new THREE.Vector3();
  constructor(private readonly s: LevelScene) {
    HOUSES.forEach((h) => {
      const g = new THREE.Group(), z = HOUSE.half; g.position.set(h.x, H.houses, h.z); g.rotation.y = h.rot * Math.PI / 2;
      const at = (o: THREE.Object3D, x: number, y: number, d: number, tilt = 0) => { o.position.set(x, y, z + d); o.rotation.z = tilt; g.add(o); return o; };
      // Порядок — как в ODD: дым, ладонь, часы, дверь, окно, табличка.
      const none = () => new THREE.Group(), ok = [none(), at(hand(5), -1.55, 3.75, 0.72), at(clock(false), -1.5, 2.42, 0.14), none(), at(pane(), -1.5, 1.32, 0.05), at(plate(false), 1.42, 2.05, 0.04)];
      // Подделке дым льётся с крыши водопадом: это видно и издалека, и вблизи.
      const bad = [none(), at(hand(6), -1.55, 3.75, 0.72), at(clock(true), -1.5, 2.5, 0.14), none(), at(pane(), -2.85, 1.8, 0.6, 0.5), at(plate(true), 1.42, 2.05, 0.04)];
      for (const o of [ok[2], bad[2], ok[4]]) o.scale.setScalar(0.88);
      const f = at(fake(), 0, 1.35, 0.3); this.sets.push({ ok, bad, fake: f }); this.root.add(g);
      g.traverse((o) => { o.castShadow = false; });
    });
    this.smoke.frustumCulled = false; this.root.add(this.smoke);
  }
  update(t: number, eye: THREE.Vector3): void {
    const st = stateOf(this.s); this.root.visible = Math.hypot(eye.x - (-22), eye.z - 22) < 52;
    if (!this.root.visible) return;
    this.sets.forEach((q, i) => {
      const odd = st.odd ? st.odd[i] : -1; for (let k = 0; k < ODD.length; k++) { q.ok[k].visible = k !== odd; q.bad[k].visible = k === odd; } q.fake.visible = (st.out >> i & 1) === 1;
      q.bad[ODD.indexOf('window')].position.y = 1.95 + Math.sin(t * 1.4 + i) * 0.12; const h = HOUSES[i], a = h.rot * Math.PI / 2, c = Math.cos(a), n = Math.sin(a), down = odd === 0, x = 1.5, z = -0.7;
      for (let k = 0; k < PUFFS; k++) { const l = (t * 0.16 + k / PUFFS) % 1, r = (0.16 + l * 0.42) * Math.min(1, l * 9) * (1 - (down ? l ** 6 : l * l * l)), y = HOUSE.high + 2.95 + (down ? -l * l * 5.4 : l * 3.8), ox = x + (down ? 0.4 + Math.sqrt(l) * 2.3 : Math.sin(l * 7 + i) * 0.28 + l * 0.5), oz = z + Math.cos(l * 5 + k) * 0.16 + (down ? l * 1.4 : 0); this.spot.set(h.x + ox * c + oz * n, H.houses + y, h.z - ox * n + oz * c); this.smoke.setMatrixAt(i * PUFFS + k, this.m.makeScale(r * 2, r * 1.8, r * 2).setPosition(this.spot)); }
    });
    this.smoke.instanceMatrix.needsUpdate = true;
  }
}
