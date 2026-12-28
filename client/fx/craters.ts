/**
 * Выбоины в стенах. Урон копится там, куда попадают: щербина, скол до нижнего слоя, яма почти в метр. Держатся до конца боя
 * или повтора отрезка. Сервер о них не знает: каждый клиент считает по попаданиям, которые видел. Сквозь стену не пробить.
 */
import * as THREE from 'three';
import type { World } from '../../shared/sim/world';
import type { Crumb } from '../world/skins/crumbs';
import { crumbOf } from '../world/surfaces';
import { touchOf } from '../world/touch';
import { CraterAtlas, type Tile } from './craterBake';
import { BOND, FAMILY, FLAT, REBAR, craterMaterial } from './craterShade';

/** Сколько выбоин держим и сколько кусков поверхности они занимают все вместе. */
const MAX = 96, SLOTS = 300;
/** Больное место, которое ещё не раскрошилось: столько помним. */
const SORE = 160;
/** Урон, с которого начинаются щербина, скол и яма, и сколько уходит на яму самого большого размера. */
const AT = [40, 130, 300, 620] as const;
/** Радиус на этих отметках, м. */
const SIZE = [0.115, 0.24, 0.44, 0.52] as const;
/** Попадания ближе этого считаются одним местом, м. */
const SAME = 0.34;
/** Во сколько раз рисунок шире самой выбоины: трещины и пыль выходят за её край. */
const WIDE = 1.75;
/** Щели между соседними блоками карты меньше этого не замечаем, м. */
const EPS = 2e-3;

interface Spot { x: number; y: number; z: number; axis: number; sign: number; dmg: number; r: number; level: number; crumb: Crumb; seed: number; age: number; slots: number[]; tiles: Map<string, Tile> }
/** Что случилось от попадания: на какую ступень перешло место (0 — ни на какую) и в яме ли точка. */
export interface Dig { step: 0 | 1 | 2 | 3; inside: boolean }

const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3(), light = new THREE.Color(), rgb = new THREE.Color();
const levelOf = (dmg: number) => (dmg < AT[0] ? 0 : dmg < AT[1] ? 0.4 + 0.6 * ((dmg - AT[0]) / (AT[1] - AT[0])) - 0.001 : dmg < AT[2] ? 1.1 + 0.89 * ((dmg - AT[1]) / (AT[2] - AT[1])) : Math.min(3, 2.1 + 0.9 * ((dmg - AT[2]) / (AT[3] - AT[2]))));
const sizeOf = (dmg: number) => { for (let i = 1; i < AT.length; i++) if (dmg < AT[i]) return SIZE[i - 1] + (SIZE[i] - SIZE[i - 1]) * ((dmg - AT[i - 1]) / (AT[i] - AT[i - 1])); return SIZE[3]; };

export class Craters {
  readonly mesh: THREE.InstancedMesh;
  private readonly shade = craterMaterial();
  /** Готовые слепки формы: у каждой плоскости, на которую вышла выбоина, свой. */
  private readonly atlas = new CraterAtlas(this.shade.uniforms.uNoise);
  private readonly spots: Spot[] = [];
  private readonly free = Array.from({ length: SLOTS }, (_, i) => SLOTS - 1 - i);
  private readonly data: Record<'aC' | 'aK' | 'aS' | 'aT' | 'aTop' | 'aNear' | 'aDeep', THREE.InstancedBufferAttribute>;
  /** Блок под каждым куском рисунка: ворота открылись — выбоины на них видеть не должны. */
  private readonly boxOf = new Int32Array(SLOTS).fill(-1);
  private clock = 0;
  private check = 0;

  constructor(public world: World) {
    const g = new THREE.PlaneGeometry(1, 1), attr = (name: string, n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(SLOTS * n), n); g.setAttribute(name, a); return a; };
    this.data = { aC: attr('aC', 4), aK: attr('aK', 4), aS: attr('aS', 4), aT: attr('aT', 3), aTop: attr('aTop', 3), aNear: attr('aNear', 3), aDeep: attr('aDeep', 3) };
    this.mesh = new THREE.InstancedMesh(g, this.shade.material, SLOTS);
    // Цвета заводим сразу: появление атрибута позже пересобрало бы шейдер посреди боя.
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(SLOTS * 3).fill(1), 3);
    this.mesh.instanceMatrix.array.fill(0);
    // Следы пуль и подков рисуются позже и ложатся поверх.
    this.mesh.name = 'craters'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.receiveShadow = true; this.mesh.count = 0; this.mesh.visible = false;
    [this.shade.uniforms.uShape.value, this.shade.uniforms.uMarks.value] = this.atlas.textures;
    this.mesh.add(this.atlas.herald); this.mesh.onBeforeRender = (gl) => this.atlas.bake(gl);
  }
  /** Сколько шагов вглубь делает самый косой взгляд: на слабой видеокарте меньше. */
  set detail(k: number) { this.shade.uniforms.uSteps.value = k < 0.5 ? 8 : k < 0.8 ? 16 : 24; }
  get count(): number { return this.spots.filter((s) => s.slots.length > 0).length; }

  /** Есть ли в этой точке уже скол глубже щербины: след пули там повис бы над дырой. */
  covers(x: number, y: number, z: number, axis: number): boolean {
    return this.spots.some((s) => s.level >= 1 && s.axis === axis && (s.x - x) ** 2 + (s.y - y) ** 2 + (s.z - z) ** 2 < (s.r * 0.75) ** 2);
  }

  /** Попадание урона dmg в грань с нормалью вдоль axis. least — не меньше такого радиуса: взрыв сразу выламывает большое. */
  hit(x: number, y: number, z: number, axis: number, sign: number, crumb: Crumb, dmg: number, least = 0): Dig {
    let s: Spot | undefined, near = Infinity;
    for (const q of this.spots) {
      // Плинтус под кирпичом — уже другое место: у каждого материала свой скол.
      if (q.axis !== axis || q.sign !== sign || q.crumb !== crumb) continue;
      const d = (q.x - x) ** 2 + (q.y - y) ** 2 + (q.z - z) ** 2;
      if (d < near && d < Math.max(SAME, q.r * 0.9) ** 2) { s = q; near = d; }
    }
    if (!s) {
      s = { x, y, z, axis, sign, dmg: 0, r: 0, level: 0, crumb, seed: Math.random() * 40, age: this.clock, slots: [], tiles: new Map() };
      this.spots.push(s);
      if (this.spots.length > MAX + SORE) this.forget((q) => q.level === 0);
    } else if (s.level < 1) {
      // Пока место только щербится, его середина тянется туда, куда бьют.
      const k = Math.min(0.5, dmg / (s.dmg + dmg)); s.x += (x - s.x) * k; s.y += (y - s.y) * k; s.z += (z - s.z) * k;
    }
    const was = Math.ceil(s.level), wasR = s.r;
    s.dmg += dmg; s.age = this.clock;
    if (least) s.dmg = Math.max(s.dmg, AT[1] + dmg * 0.2);
    s.level = levelOf(s.dmg); s.r = s.level ? Math.max(sizeOf(s.dmg), least, s.r) : 0;
    const now = Math.ceil(s.level), step = now > was ? (now as 1 | 2 | 3) : 0;
    if (s.level && (step || s.r - wasR > 0.012)) this.lay(s);
    return { step, inside: s.level >= 1 };
  }

  /** Освободить место: старейшее из подходящих. */
  private forget(fit: (s: Spot) => boolean): boolean {
    let k = -1;
    this.spots.forEach((s, i) => { if (fit(s) && (k < 0 || s.age < this.spots[k].age)) k = i; });
    if (k < 0) return false;
    this.wipe(this.spots.splice(k, 1)[0]);
    return true;
  }
  private wipe(s: Spot): void {
    for (const i of s.slots) { this.mesh.instanceMatrix.array.fill(0, i * 16, i * 16 + 16); this.boxOf[i] = -1; this.free.push(i); }
    for (const t of s.tiles.values()) this.atlas.give(t);
    s.slots.length = 0; s.tiles.clear(); this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** Слепок выбоины s на плоскости p поперёк axis: один на все куски этой плоскости. */
  private print(s: Spot, axis: number, sign: number, p: number, flags: number): Tile | null {
    const key = `${axis}${sign}${p.toFixed(3)}`, there = s.tiles.get(key);
    if (there) return there;
    let t = this.atlas.take(s.r);
    while (!t && this.forget((q) => q !== s && q.tiles.size > 0)) t = this.atlas.take(s.r);
    if (!t) return null;
    s.tiles.set(key, t);
    this.atlas.order(t, { x: s.x, y: s.y, z: s.z, r: s.r, family: FAMILY[s.crumb.family], level: s.level, seed: s.seed, flags, cell: s.crumb.cell ?? [1, 1], axis, plane: p });
    return t;
  }

  /** Разложить выбоину по граням блоков вокруг: рисунок не свисает с угла, а переходит на соседнюю грань. */
  private lay(s: Spot): void {
    this.wipe(s);
    while (this.count >= MAX && this.forget((q) => q !== s && q.slots.length > 0 && q.level < s.level + 1));
    const { world } = this, b = world.b, S = s.r * WIDE, c = [s.x, s.y, s.z], plane = c[s.axis], touch = touchOf(world), { crumb } = s;
    const flags = (crumb.bond ? BOND : 0) + (crumb.flat ? FLAT : 0) + (crumb.rebar ? REBAR : 0), cell = crumb.cell ?? [1, 1], n: [number, number, number] = [0, 0, 0];
    blocks: for (const i of [...world.near(s.x - S, s.z - S, s.x + S, s.z + S)]) {
      const mat = world.mats[i], o = i * 6;
      if (!mat || mat === 'glass' || mat === 'window' || mat === 'clip' || b[o + 1] > s.y + S || b[o + 4] < s.y - S) continue;
      for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
        const p = sign > 0 ? b[o + axis + 3] : b[o + axis], off = (p - c[axis]) * sign;
        // Своя плоскость целиком; соседняя грань — только если выбоина дошла до внешнего угла этого же блока.
        if (axis === s.axis) { if (sign !== s.sign || Math.abs(p - plane) > EPS) continue; } else if (off < -EPS || off > s.r * 0.95 || b[o + s.axis] > plane + EPS || b[o + s.axis + 3] < plane - EPS || Math.abs((s.sign > 0 ? b[o + s.axis + 3] : b[o + s.axis]) - plane) > EPS) continue;
        // У наличника, плинтуса и пояска своё нутро: скол в кирпиче на них не заходит, и наоборот, хотя плоскость общая.
        if (crumbOf(mat, axis, sign, axis === 1 ? p : 0) !== crumb) continue;
        const A = axis === 0 ? 2 : 0, B = axis === 1 ? 2 : 1, a0 = Math.max(b[o + A], c[A] - S), a1 = Math.min(b[o + A + 3], c[A] + S), b0 = Math.max(b[o + B], c[B] - S), b1 = Math.min(b[o + B + 3], c[B] + S);
        if (a1 - a0 < 0.01 || b1 - b0 < 0.01) continue;
        P.set(0, 0, 0).setComponent(axis, p + sign * 0.03).setComponent(A, (a0 + a1) / 2).setComponent(B, (b0 + b1) / 2);
        if (axis !== s.axis && this.buried(P, i)) continue;
        const tile = this.print(s, axis, sign, p, flags); if (!tile) break blocks;
        const slot = this.free.pop(); if (slot === undefined) break blocks;
        s.slots.push(slot); this.boxOf[slot] = i; n.fill(0); n[axis] = sign;
        Z.set(n[0], n[1], n[2]); X.set(0, 0, 0).setComponent(A, 1); Y.crossVectors(Z, X); const flip = Y.getComponent(B) < 0; if (flip) X.negate(); Y.crossVectors(Z, X);
        M.makeBasis(X.multiplyScalar(a1 - a0), Y.multiplyScalar(b1 - b0), Z).setPosition(P.setComponent(axis, p + sign * 0.002)); this.mesh.setMatrixAt(slot, M);
        P.set(s.x, s.y, s.z); if (axis !== s.axis) P.setComponent(axis, p); else P.setComponent(A, THREE.MathUtils.clamp(c[A], a0, a1)).setComponent(B, THREE.MathUtils.clamp(c[B], b0, b1));
        if (touch) touch.light(P.x, P.y, P.z, n[0], n[1], n[2], light); else light.setRGB(1, 1, 1);
        this.mesh.setColorAt(slot, light);
        this.data.aC.setXYZW(slot, s.x, s.y, s.z, s.r); this.data.aK.setXYZW(slot, FAMILY[crumb.family], s.level, s.seed, flags); this.data.aS.setXYZW(slot, cell[0], cell[1], 0, 0); this.data.aT.setXYZ(slot, ...this.atlas.place(tile));
        for (const [name, hex] of [['aTop', crumb.colors[0]], ['aNear', crumb.under[0]], ['aDeep', crumb.under[1]]] as const) { rgb.set(hex); this.data[name].setXYZ(slot, rgb.r, rgb.g, rgb.b); }
      }
    }
    for (const a of Object.values(this.data)) a.needsUpdate = true;
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true;
    this.mesh.count = SLOTS; this.mesh.visible = true;
  }
  /** Закрыта ли грань вплотную соседним блоком. */
  private buried(p: THREE.Vector3, own: number): boolean {
    const b = this.world.b;
    return this.world.near(p.x - 0.01, p.z - 0.01, p.x + 0.01, p.z + 0.01).some((i) => { const o = i * 6; return i !== own && this.world.mats[i] !== null && p.x > b[o] && p.x < b[o + 3] && p.y > b[o + 1] && p.y < b[o + 4] && p.z > b[o + 2] && p.z < b[o + 5]; });
  }

  update(dt: number): void {
    this.clock += dt;
    if (!this.mesh.visible) return;
    this.shade.uniforms.uTime.value = this.clock % 600;
    if ((this.check -= dt) > 0) return;
    this.check = 0.25;
    // Блок, на котором была выбоина, убрали: ворота открылись.
    for (const s of this.spots) if (s.slots.some((i) => this.boxOf[i] >= 0 && !this.world.solid(this.boxOf[i]))) { this.wipe(s); s.level = s.dmg = s.r = 0; }
  }
  clear(): void { for (const s of this.spots.splice(0)) this.wipe(s); this.mesh.count = 0; this.mesh.visible = false; }
}
