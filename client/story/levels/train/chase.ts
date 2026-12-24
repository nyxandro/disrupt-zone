/** Дедлайн до боя: огонёк далеко позади, часы с зубами за окном ресторана, пасть над отцепленным хвостом. Тот же гигант, но пока только пугает. */
import type * as THREE from 'three';
import type { LevelScene, MobFrame } from '../../contracts';
import { BX, CUT_Z, RAILTOP } from '../../../../shared/story/levels/train/layout';
import { BIG, DL, YAW, headAt } from '../../../../shared/story/levels/train/deadline';
import { DeadlineView } from './deadline/view';

/** Проезд: [секунда, z, наклон, действие]. Между ключами едет ровно. */
type Key = readonly [t: number, z: number, lean: number, act: number];
/** Насколько наклоняется к окнам ресторана: ещё чуть — и циферблат пройдёт сквозь стену. */
const CHEEK = 0.62;
const RUNS: Record<number, readonly Key[]> = {
  // Начало уровня: догоняет издали и отстаёт — пока.
  1: [[0, 250, 0, DL.ARRIVE], [6, 190, 0, DL.ARRIVE], [13, 142, 0, DL.ARRIVE], [18, 136, 0, DL.ROAR], [26, 250, 0, DL.IDLE]],
  // Ресторан: подъезжает к левым окнам, прижимается циферблатом, орёт и уходит назад.
  2: [[0, 60, 0.4, DL.ARRIVE], [2.6, 9, CHEEK, DL.IDLE], [4, 5, CHEEK, DL.ROAR], [6.8, 1, CHEEK, DL.ROAR], [9, 20, 0.4, DL.IDLE], [13, 130, 0, DL.IDLE]],
  // Расцепка: висит над хвостом, жуёт его и рвётся вслед.
  3: [[0, 58, 0, DL.ARRIVE], [2.4, 20, 0.3, DL.ROAR], [4, 26, 1, DL.RAM], [7, 44, 0.6, DL.RAM], [12, 90, 0, DL.ROAR], [18, 230, 0, DL.IDLE]],
};

/** Окна ресторана низкие, а он высокий: на втором проезде рельсы опускаем, чтобы в стекло смотрело лицо, а не ремень. */
const SINK: Record<number, number> = { 2: headAt(CHEEK, 0, { x: 0, y: 0, z: 0 }).y * BIG + RAILTOP - 1.2 };

export class Chase {
  private view: DeadlineView | null = null;
  private run: readonly Key[] | null = null;
  private t = 0; private act = -1; private actT = 0; private bitten = 0;
  private readonly f: Omit<MobFrame, 'p'> & { p: [number, number, number, number, number, number, number, number] };
  constructor(private readonly s: LevelScene) { this.f = { x: BX, y: RAILTOP, z: 200, yaw: YAW, pitch: 0, speed: 0, hp: 1, act: 0, actTime: 0, flags: 0, p: [0, 0, 0, 0, 0, 170, 0, 0], eye: null as never }; }
  /** Начать проезд номер n. */
  show(n: number): void {
    const run = RUNS[n]; if (!run) throw new Error(`CHASE_UNKNOWN: проезда ${n} нет, есть ${Object.keys(RUNS).join(', ')}`);
    if (!this.view) { this.view = new DeadlineView(this.s, true); this.view.root.rotation.y = YAW; this.s.scene.add(this.view.root); }
    this.run = run; this.t = 0; this.act = -1; this.bitten = 0; this.view.root.visible = true; this.f.p[5] = n === 1 ? 170 : n === 2 ? 120 : 90; this.f.y = RAILTOP - (SINK[n] ?? 0);
  }
  update(dt: number, t: number, eye: THREE.Vector3, tail: number): void {
    const { run, view, f } = this; if (!run || !view) return;
    this.t += dt; const end = run[run.length - 1];
    if (this.t >= end[0]) { this.run = null; view.root.visible = view.steam.mesh.visible = false; return; }
    let i = 0; while (run[i + 1][0] < this.t) i++;
    const a = run[i], b = run[i + 1], k = (this.t - a[0]) / (b[0] - a[0]), e = k * k * (3 - 2 * k);
    if (a[3] !== this.act) { this.act = a[3]; this.actT = 0; if (a[3] === DL.ROAR) view.play('roar'); } else this.actT += dt;
    f.z = a[1] + (b[1] - a[1]) * e; f.p[1] = a[2] + (b[2] - a[2]) * e; f.act = this.act; f.actTime = this.actT; f.eye = eye;
    f.p[0] = Math.max(-1.1, Math.min(1.1, Math.atan2(-(eye.z - f.z), Math.max(2, eye.x - f.x))));
    view.root.position.set(f.x, f.y, f.z); view.update(dt, t, f);
    // Доедает хвост: взрывы там, где он только что был.
    if (tail > 4 && this.t > 2.6 && this.t < 8 && (this.bitten -= dt) < 0) { this.bitten = 0.55; const z = CUT_Z + tail + 6 + Math.random() * 16; this.s.fx.explosion(Math.random() > 0.5 ? 'rocket' : 'bomb', [(Math.random() - 0.5) * 4, 1 + Math.random() * 3, z], [0, 1, 0]); this.s.shake([0, 1, z], 0.5); this.s.audio.play('slam', { at: [0, 1, z], vol: 0.9, pitch: 0.7 + Math.random() * 0.3 }); }
  }
  dispose(): void { const { view } = this; if (!view) return; this.s.scene.remove(view.root, view.steam.mesh, view.digits.mesh); view.dispose(); this.view = null; }
}
