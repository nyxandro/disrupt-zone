/**
 * Монеты Токеномёта: россыпь в барабане — настоящие кружки, которые падают, катятся и пересыпаются,
 * и лента, что тащит их в приёмник. Всё лежит в одном меше с повторами.
 */
import * as THREE from 'three';
import { damp } from '../../gfx/kit';
import { FX, forged, GOLD, STEEL, turned, uber } from './forge';
import { ART, PIC } from './tokenArt';

export const DRUM = { y: -0.008, z: -0.185, r: 0.094, half: 0.038 } as const;
const R = 0.0186, WALL = DRUM.r - 0.0035 - R, HUB = 0.016 + R, BELT_SCALE = 0.7;

/** Монета лицом в +Z: рельеф с обеих сторон, фаска спереди ловит свет. Подробную берут и брызги токенов у рук: имя 'token/coin' не менять. */
const coinGeo = (fp: boolean) => forged(fp ? 'token/coin' : 'token/coin/far', (f) => {
  const h = 0.0029; f.add(turned(fp ? [[0, h], [R - 0.0016, h], [R, h - 0.0012], [R, -h], [0, -h]] : [[0, h], [R, h], [R, -h], [0, -h]], fp ? 10 : 7), '#ffc02e', 0, 0, 0, { ...GOLD, rough: 0.3, tex: 'none', cell: ART, sub: PIC.coin, glow: FX.engrave + 1.6, ao: 0, wear: 0 });
});
/** Звено ленты: пластина с усиками, на которой сидит монета. X — вдоль ленты, Z — наружу. */
const linkGeo = () => forged('token/link', (f) => {
  f.box(PITCH * 0.98, 0.0105, 0.0016, 0, '#5a6070', 0, 0, -0.0035, { ...STEEL, ao: 0.1 });
  for (const s of [-1, 1]) f.box(0.0074, 0.0026, 0.0062, 0, '#8b93a3', 0, s * 0.0142, -0.0012, { ...STEEL, ao: 0 });
});

const PITCH = 0.0225, ROWS = 48;
/** Путь ленты: из барабана вверх по левому боку и дугой в приёмник. */
const PATH = new THREE.CatmullRomCurve3([[-0.03, 0.02, -0.106], [-0.052, 0.05, -0.11], [-0.0735, 0.088, -0.123], [-0.0745, 0.119, -0.141], [-0.061, 0.1325, -0.1605], [-0.028, 0.1265, -0.176]].map((p) => new THREE.Vector3(...(p as [number, number, number]))), false, 'centripetal');
const LEN = PATH.getLength(), LINKS = Math.floor(LEN / PITCH);
/** Готовые места вдоль ленты: в бою выбираем ближайшее, а не считаем кривую заново. */
let rows: THREE.Matrix4[] | undefined;
function track() {
  if (rows) return rows;
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), out = new THREE.Vector3(-1, 0.35, 0.5);
  return rows = Array.from({ length: ROWS * (LINKS + 1) + 1 }, (_, i) => {
    const u = Math.min(1, ((i / ROWS) * PITCH) / LEN), p = PATH.getPointAt(u); PATH.getTangentAt(u, X);
    // Лицо монеты смотрит наружу от ствола и чуть к стрелку
    Z.copy(out).addScaledVector(X, -out.dot(X)).normalize(); Y.crossVectors(Z, X);
    return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(p);
  });
}

const M = new THREE.Matrix4(), T = new THREE.Matrix4();

export class CoinBin {
  readonly coins: THREE.InstancedMesh; readonly links: THREE.InstancedMesh;
  private y: Float32Array; private z: Float32Array; private vy: Float32Array; private vz: Float32Array; private a: Float32Array; private lane: Float32Array;
  private pose: THREE.Matrix4[] = [];
  private alive = 0; private still = 0; private gy = -1; private gz = 0; private feed = 0; private fed = 0; private seed = 7; private stale = true; private load = -1;
  constructor(private n: number, private lanes: number, fp: boolean) {
    const mesh = (g: THREE.BufferGeometry, k: number) => { const m = new THREE.InstancedMesh(g, uber(), k); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m; };
    this.coins = mesh(coinGeo(fp), n + LINKS + 1); this.links = mesh(linkGeo(), LINKS + 1);
    const arr = () => new Float32Array(n);
    this.y = arr(); this.z = arr(); this.vy = arr(); this.vz = arr(); this.a = arr(); this.lane = arr();
    for (let i = 0; i < n; i++) {
      this.lane[i] = i % lanes; this.a[i] = this.rnd() * 6;
      const x = lanes > 1 ? ((i % lanes) / (lanes - 1) - 0.5) * 2 * (DRUM.half - 0.0105) : 0;
      this.pose.push(new THREE.Matrix4().makeTranslation(x, 0, 0).multiply(T.makeRotationFromEuler(new THREE.Euler(0, (this.rnd() - 0.5) * 0.24, (this.rnd() - 0.5) * 0.24))).multiply(new THREE.Matrix4().makeRotationY(x > 0.001 ? Math.PI / 2 : -Math.PI / 2)));
    }
    this.fill(n); for (let i = 0; i < 90; i++) this.step(1 / 90, 0);
  }
  /** Свой ряд псевдослучайных чисел: россыпь у всех одинаковая и не тратит общий Math.random. */
  private rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  private swap(i: number, j: number) { for (const q of [this.y, this.z, this.vy, this.vz]) { const v = q[i]; q[i] = q[j]; q[j] = v; } }

  /** Сколько монет в барабане: лишняя уходит с верха кучи, новая сыплется из воронки. */
  fill(k: number) {
    while (this.alive > k) {
      const last = this.alive - 1; let top = last;
      for (let i = last; i >= 0; i--) if (this.lane[i] === this.lane[last] && this.y[i] * -this.gy + this.z[i] * -this.gz > this.y[top] * -this.gy + this.z[top] * -this.gz) top = i;
      this.swap(top, last); this.alive--; this.still = 0;
    }
    while (this.alive < k) { const i = this.alive++; this.y[i] = WALL * (0.55 + 0.4 * this.rnd()); this.z[i] = (this.rnd() - 0.5) * 0.05; this.vy[i] = -0.5; this.vz[i] = (this.rnd() - 0.5) * 0.4; this.still = 0; }
  }
  /** Толчок: на выстреле вся куча подпрыгивает. */
  jolt(k: number) { for (let i = 0; i < this.alive; i++) { this.vy[i] -= this.gy * k * this.rnd(); this.vz[i] += (this.rnd() - 0.35) * k; } this.still = 0; }

  private step(dt: number, omega: number) {
    const { y, z, vy, vz, a, lane, alive } = this, G = 5.4, drag = Math.exp(-1.6 * dt);
    for (let i = 0; i < alive; i++) {
      vy[i] = (vy[i] + this.gy * G * dt) * drag; vz[i] = (vz[i] + this.gz * G * dt) * drag;
      y[i] += vy[i] * dt; z[i] += vz[i] * dt;
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < alive; i++) for (let j = i + 1; j < alive; j++) {
        if (lane[i] !== lane[j]) continue;
        const dy = y[j] - y[i], dz = z[j] - z[i], d2 = dy * dy + dz * dz; if (d2 >= 4 * R * R) continue;
        const d = Math.sqrt(d2) || 1e-4, ny = d2 ? dy / d : 1, nz = dz / d, p = (2 * R - d) / 2, rel = (vy[j] - vy[i]) * ny + (vz[j] - vz[i]) * nz;
        y[i] -= ny * p; z[i] -= nz * p; y[j] += ny * p; z[j] += nz * p;
        if (rel < 0) { const q = rel * 0.62; vy[i] += ny * q; vz[i] += nz * q; vy[j] -= ny * q; vz[j] -= nz * q; }
      }
      for (let i = 0; i < alive; i++) {
        const r = Math.hypot(y[i], z[i]) || 1e-4, ny = y[i] / r, nz = z[i] / r, wall = r > WALL, core = r < HUB; if (!wall && !core) continue;
        const to = wall ? WALL : HUB; y[i] = ny * to; z[i] = nz * to;
        const vn = vy[i] * ny + vz[i] * nz; if (wall ? vn > 0 : vn < 0) { vy[i] -= ny * vn * 1.25; vz[i] -= nz * vn * 1.25; }
        // Стенка увлекает монету за собой: на ходу барабана куча ползёт вверх и осыпается
        const vt = -nz * vy[i] + ny * vz[i], want = omega * to, k = Math.min(1, dt * (omega ? 9 : 5)); vy[i] += -nz * (want - vt) * k; vz[i] += ny * (want - vt) * k;
        a[i] += ((vt - want) / R) * dt * 0.33;
      }
    }
  }

  /** up — столбец поворота ствола: куда для барабана направлен верх мира. omega — ход барабана, load — остаток в обойме. */
  update(dt: number, m: THREE.Matrix4, omega: number, load: number) {
    const e = m.elements, gx = -e[1], gy = -e[5], gz = -e[9], l = Math.hypot(gx, gy, gz) || 1;
    if (Math.abs(gy / l - this.gy) + Math.abs(gz / l - this.gz) > 0.02) { this.gy = gy / l; this.gz = gz / l; this.still = 0; }
    if (Math.abs(omega) > 0.2) this.still = 0;
    const moving = this.still < 0.7 && dt > 0;
    if (moving) { this.still += dt; const n = Math.min(4, Math.ceil(dt / 0.009)); for (let i = 0; i < n; i++) this.step(Math.min(dt, 0.04) / n, omega); }
    // Лента протягивается на звено за выстрел; хвост пустеет вместе с обоймой
    if (Math.abs(this.feed - this.fed) > 0.002) { this.fed = damp(this.fed, this.feed, 26, dt); this.stale = true; }
    if (load !== this.load) { this.load = load; this.stale = true; }
    if (!moving && !this.stale) return;
    this.stale = false;
    let k = 0;
    for (let i = 0; i < this.alive; i++) { M.makeRotationX(this.a[i]).setPosition(0, DRUM.y + this.y[i], DRUM.z + this.z[i]).multiply(this.pose[i]); this.coins.setMatrixAt(k++, M); }
    const T0 = track(), shift = this.fed - Math.floor(this.fed); let c = 0;
    for (let i = 0; i <= LINKS; i++) {
      const at = Math.round((i + shift) * ROWS); if (at >= T0.length || LINKS - i > load) continue;
      this.links.setMatrixAt(c++, T0[at]); this.coins.setMatrixAt(k++, M.copy(T0[at]).multiply(T.makeScale(BELT_SCALE, BELT_SCALE, BELT_SCALE)));
    }
    this.coins.count = k; this.links.count = c;
    this.coins.instanceMatrix.needsUpdate = true; this.links.instanceMatrix.needsUpdate = true;
  }
  pull() { this.feed++; this.stale = true; }
  dispose() { this.coins.dispose(); this.links.dispose(); }
}
