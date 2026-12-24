/** Обмер модели: герои разные (борода, пузо, монитор вместо головы), а ладони должны ложиться на поверхность. */
import * as THREE from 'three';
import type { HeroId } from '../../../shared/heroes';
import type { HeroRig, JointName } from '../../contracts';

export interface Measure {
  /** Высота глаз и макушки над суставом головы, лицо и бок головы — расстояния от её оси. */
  eyeY: number; topY: number; face: number; side: number;
  /** Грудь и спина от оси груди, на высоте чуть ниже плеч. */
  chestFront: number; chestBack: number; chestSide: number;
  /** Живот, поясница и бок таза от оси таза. */
  belly: number; back: number; waist: number;
  /** Толщина бедра спереди. */
  thigh: number;
  /** Перед туловища по высоте: о него опирается оружие. */
  trunk: Trunk;
  /** Цвет кисти: вытянутые пальцы делаются под него. */
  hand: string;
}

/** Срезы туловища вниз от середины плеч. */
export class Trunk {
  constructor(private readonly top: number, private readonly step: number, private readonly fronts: readonly number[], private readonly sides: readonly number[]) {}
  /** Вынос передней стенки в точке (x, y) от оси груди; 0 — тела здесь нет. */
  front(x: number, y: number): number {
    const s = (this.top - y) / this.step, i = Math.floor(s); if (i < 0 || i >= this.fronts.length - 1) return 0;
    const k = s - i, side = this.sides[i] + (this.sides[i + 1] - this.sides[i]) * k, a = Math.abs(x) / side; if (a >= 1) return 0;
    return (this.fronts[i] + (this.fronts[i + 1] - this.fronts[i]) * k) * (1 - a ** 2.4) ** (1 / 2.4);
  }
}

const EYE_HEIGHT = 1.6;
type Group = 'head' | 'body' | 'arm' | 'leg';
const GROUP: Record<JointName, Group> = {
  hips: 'body', spine: 'body', chest: 'body', neck: 'body', head: 'head',
  shoulderL: 'arm', elbowL: 'arm', handL: 'arm', shoulderR: 'arm', elbowR: 'arm', handR: 'arm',
  hipL: 'leg', kneeL: 'leg', footL: 'leg', hipR: 'leg', kneeR: 'leg', footR: 'leg',
};
/** Треугольники исходной позы, по девять чисел. */
type Soup = Record<Group, number[]>;

const cache = new Map<HeroId, Measure>();
/** Обмер одного героя делается один раз: модели одного вида одинаковы. */
export function measure(hero: HeroId, rig: HeroRig): Measure {
  let m = cache.get(hero);
  if (!m) { m = take(rig); cache.set(hero, m); }
  return m;
}

function collect(rig: HeroRig): Soup {
  const soup: Soup = { head: [], body: [], arm: [], leg: [] };
  const names = new Map<THREE.Object3D, JointName>(Object.entries(rig.joints).map(([n, o]) => [o, n as JointName]));
  const groupOf = (o: THREE.Object3D | null): Group | null => {
    for (; o; o = o.parent) { const n = names.get(o); if (n) return GROUP[n]; }
    return null;
  };
  rig.root.updateMatrixWorld(true);
  const inv = rig.root.matrixWorld.clone().invert(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  rig.root.traverse((o) => {
    const me = o as THREE.SkinnedMesh;
    if (!me.isMesh || !me.visible) return;
    const pos = me.geometry.getAttribute('position'), idx = me.geometry.index, si = me.isSkinnedMesh ? me.geometry.getAttribute('skinIndex') : null, sw = si ? me.geometry.getAttribute('skinWeight') : null;
    const own = groupOf(me), bones = si ? me.skeleton.bones.map(groupOf) : [];
    m.multiplyMatrices(inv, me.matrixWorld);
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < n; i += 3) {
      const a = idx ? idx.getX(i) : i;
      let g = own;
      if (si && sw) {
        let best = 0;
        for (let k = 1; k < 4; k++) if (sw.getComponent(a, k) > sw.getComponent(a, best)) best = k;
        g = bones[si.getComponent(a, best)];
      }
      if (!g) continue;
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(m); soup[g].push(v.x, v.y, v.z); }
    }
  });
  return soup;
}

/** Самый частый цвет вершин правой кисти. */
function handColor(rig: HeroRig): string {
  const count = new Map<string, number>(), c = new THREE.Color();
  rig.root.traverse((o) => {
    const me = o as THREE.SkinnedMesh;
    if (!me.isSkinnedMesh) return;
    const g = me.geometry, col = g.getAttribute('color'), si = g.getAttribute('skinIndex'), bone = me.skeleton.bones.indexOf(rig.joints.handR as THREE.Bone);
    if (!col || bone < 0) return;
    for (let i = 0; i < si.count; i++) if (si.getX(i) === bone) { const k = c.fromBufferAttribute(col as THREE.BufferAttribute, i).getHexString(); count.set(k, (count.get(k) ?? 0) + 1); }
  });
  let best = '', n = 0;
  for (const [k, v] of count) if (v > n) { best = k; n = v; }
  if (!best) throw new Error('ANIM_MEASURE_HAND: у модели героя не нашлись вершины правой кисти');
  return `#${best}`;
}

/** Самая дальняя поверхность вдоль оси: axis 0 — вбок (+X), 2 — вперёд или назад по sign. */
function surface(s: number[], axis: 0 | 2, sign: number, across: number, y: number): number {
  const o = axis === 0 ? 2 : 0;
  let best = 0;
  for (let i = 0; i < s.length; i += 9) {
    const ax = s[i + o] - across, ay = s[i + 1] - y, bx = s[i + 3 + o] - across, by = s[i + 4] - y, cx = s[i + 6 + o] - across, cy = s[i + 7] - y;
    const w0 = bx * cy - by * cx, w1 = cx * ay - cy * ax, w2 = ax * by - ay * bx, sum = w0 + w1 + w2;
    if (sum === 0 || (w0 < 0 || w1 < 0 || w2 < 0) && (w0 > 0 || w1 > 0 || w2 > 0)) continue;
    best = Math.max(best, ((s[i + axis] * w0 + s[i + 3 + axis] * w1 + s[i + 6 + axis] * w2) / sum) * sign);
  }
  return best;
}

function take(rig: HeroRig): Measure {
  const soup = collect(rig), { rest: r } = rig;
  const at = (...n: JointName[]) => n.reduce((v, k) => v.add(r[k]), new THREE.Vector3());
  const head = at('hips', 'spine', 'chest', 'neck', 'head'), sh = at('hips', 'spine', 'chest', 'shoulderR'), hips = r.hips, hip = at('hips', 'hipR'), knee = at('hips', 'hipR', 'kneeR');
  let top = 0;
  for (let i = 1; i < soup.head.length; i += 3) top = Math.max(top, soup.head[i]);
  const eye = Math.min(EYE_HEIGHT, top - 0.08);
  const wide = (g: Group, what: string, axis: 0 | 2, sign: number, across: number, ys: readonly number[], origin: number): number => {
    let best = 0;
    for (const y of ys) best = Math.max(best, surface(soup[g], axis, sign, across, y));
    if (best <= 0) throw new Error(`ANIM_MEASURE_MISS: у модели героя не нашлась поверхность (${what})`);
    return best - origin * sign;
  };
  const cy = [sh.y - 0.06, sh.y - 0.12, sh.y - 0.2], by = [hips.y + 0.12, hips.y + 0.05, hips.y], ey = [eye - 0.05, eye, eye + 0.04];
  // Плечевой скат держат уже руки, поэтому там ширину берём со среза ниже.
  const cuts = Array.from({ length: 12 }, (_, i) => sh.y + 0.02 - i * 0.04), fronts = cuts.map((y) => surface(soup.body, 2, -1, 0.05, y) + sh.z), sides = cuts.map((y) => surface(soup.body, 0, 1, sh.z, y));
  for (let i = cuts.length - 2; i >= 0; i--) if (sides[i] < 0.12) sides[i] = sides[i + 1];
  if (fronts.some((z) => z <= 0)) throw new Error('ANIM_MEASURE_TRUNK: у модели героя дыра в туловище');
  return {
    trunk: new Trunk(0.02, 0.04, fronts, sides),
    eyeY: eye - head.y, topY: top - head.y,
    face: wide('head', 'лицо', 2, -1, 0.02, ey, head.z), side: wide('head', 'бок головы', 0, 1, head.z, ey, 0),
    chestFront: wide('body', 'грудь', 2, -1, 0.05, cy, sh.z), chestBack: wide('body', 'спина', 2, 1, 0.05, cy, sh.z), chestSide: wide('body', 'бок груди', 0, 1, sh.z, cy, 0),
    belly: wide('body', 'живот', 2, -1, 0.04, by, hips.z), back: wide('body', 'поясница', 2, 1, 0.04, by, hips.z), waist: wide('body', 'бок таза', 0, 1, hips.z, by, 0),
    thigh: wide('leg', 'бедро', 2, -1, hip.x, [(hip.y + knee.y) / 2], hip.z),
    hand: handColor(rig),
  };
}
