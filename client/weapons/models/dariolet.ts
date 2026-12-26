/** Дариолет: пистолет, у которого вместо ствола голова лошади. Начало координат — рукоять, морда смотрит в −Z. */
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { clamp01, damp, Spring } from '../../gfx/kit';
import { B, BONES, EYE_TILT, HEAD, headShare, type BoneName } from './darioletClay';
import { bridleOf, collarOf, earsOf, eyesOf, handleOf, hideOf, maneOf, mouthOf } from './darioletHead';
import { Beast, lean, MM, ss, stick } from './darioletShape';
import { anchor, ownUber, type UberMaterial } from './forge';

/** Точки, за которые держатся хваты, вспышка и поглаживание, в системе рукояти, м. */
export const HORSE = { muzzle: [0, 0.095, -0.262], brow: [0, 0.183, -0.092], poll: [0, 0.187, -0.045], withers: [0, 0.126, 0.041] } as const;
/** У чужих голова крупнее: издалека её должно быть видно. Растёт от воротника. */
const FAR = 1.22, ROOT = 0.062;
/** Ход одной ласки: три поглаживания по 0,24 перезарядки, ладонь касается головы с from по to своего поглаживания. */
export const STROKE = { start: 0.12, each: 0.24, count: 3, from: 0.12, to: 0.8 } as const;
/** Где ладонь: along — 0 лоб, 1 холка; touch — прижата ли; lift — насколько поднята, когда возвращается ко лбу. Всё 0..1. */
export function petting(reload: number): { along: number; touch: number; lift: number } {
  const { from, to, count } = STROKE, x = (reload - STROKE.start) / STROKE.each; if (x < 0) return { along: 0, touch: 0, lift: 1 }; if (x >= count) return { along: 1, touch: 0, lift: 1 };
  const k = Math.floor(x), q = x - k, touch = ss(from - 0.08, from + 0.04, q) * (1 - ss(to, to + 0.1, q));
  if (q >= from && q <= to) return { along: ss(from, to, q), touch, lift: 0 };
  if (k === 0 && q < from) return { along: 0, touch, lift: 1 - ss(0, from, q) };
  if (k === count - 1 && q > to) return { along: 1, touch, lift: ss(to, 1, q) };
  const r = (q > to ? q - to : q + 1 - to) / (1 - to + from); return { along: 1 - ss(0, 1, r), touch, lift: Math.sin(r * Math.PI) };
}
/** Дорожка ладони по гребню: место, мм, и наклон поверхности вокруг X, рад. Прижатая грива — ещё 4 мм. */
let trail: { p: THREE.Vector3; tilt: number }[] | undefined;
const track = () => (trail ??= [[178, -104], [184, -88], [188, -69], [188, -45], [184, -21], [172, 9], [149, 30], [126, 41]].map(([y, z]) => { const p = stick(HEAD, [0, y, z], 4), n = lean(HEAD, p[0], p[1], p[2], 3); return { p: new THREE.Vector3(...p), tilt: Math.atan2(n[2], n[1]) }; }));

interface Shape { hide: THREE.BufferGeometry; mane: THREE.BufferGeometry }
const shapes = new Map<string, Shape>(), twins = new Map<string, Beast>();
let skin: UberMaterial | undefined;
/** Геометрия одна на команду и подробность; затенение второй команды берём у готового близнеца. */
function shape(team: TeamId, fp: boolean): Shape {
  const key = `${team}${fp}`; let g = shapes.get(key); if (g) return g;
  const color = TEAMS[team].color, K = fp ? 1 : FAR, back = (p: THREE.Vector3) => p.set(p.x / K, ROOT + (p.y - ROOT) / K, p.z / K).multiplyScalar(1 / MM);
  const make = (name: string, fill: (f: Beast) => void) => { const f = new Beast(), twin = twins.get(name + fp); fill(f); const out = f.dress(f.build(twin?.shade ?? undefined), back); twins.set(name + fp, f); return out; };
  const grow = (f: Beast, fill: () => void) => f.at(0, ROOT * (1 - K), 0, { s: K }, fill);
  g = {
    hide: make('hide', (f) => { handleOf(f, fp); grow(f, () => { hideOf(f, fp, back); mouthOf(f, fp); eyesOf(f, fp); earsOf(f, fp, back); bridleOf(f, color, fp); collarOf(f, color, fp); }); }),
    mane: make('mane', (f) => grow(f, () => maneOf(f, color, fp))),
  };
  shapes.set(key, g); return g;
}

const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), side = new THREE.Quaternion();
/** Оси век: петля вдоль морды и ось взгляда, обе развёрнуты вместе с глазом. */
const HINGE = [-1, 1].map((s) => new THREE.Vector3(Math.sin(EYE_TILT) * s, 0, Math.cos(EYE_TILT))), OUT = [-1, 1].map((s) => new THREE.Vector3(Math.cos(EYE_TILT) * s, 0, -Math.sin(EYE_TILT)));
/** Где глаза хозяина относительно рукояти, пока камеры над моделью нет: чуть левее, выше и позади. */
const OWNER = new THREE.Vector3(-0.21, 0.25, 0.48);
/** Дальше этого глаз в сторону не выворачивается, рад: зрачок ушёл бы под веко. Враг смотрит спереди и сбоку: для него зрачок почти на середине, иначе видна одна белая слива. */
const REACH = [1.05, 0.15] as const, FRONT = new THREE.Vector3(0, 0, -1);
const RAD = Math.PI / 180, TUFTS = ['fore', 'mane', 'mane2', 'mane3', 'mane4', 'mane5'] as const;

export function darioletGun(team: TeamId, fp = false): WeaponModel {
  const root = new THREE.Group(), g = shape(team, fp), K = fp ? 1 : FAR;
  const spot = (at: readonly [number, number, number]) => new THREE.Vector3(at[0] * MM * K, ROOT + (at[1] * MM - ROOT) * K, at[2] * MM * K);
  const bones = BONES.map(({ name, at }) => { const o = new THREE.Bone(); o.name = name; if (name === 'base') return o; if (name === 'hammer') o.position.set(at[0] * MM, at[1] * MM, at[2] * MM); else o.position.copy(spot(at)); return o; });
  const bind = bones.map((o) => o.position.clone());
  BONES.forEach(({ parent }, i) => { if (!parent) { root.add(bones[i]); return; } const p = B[parent as BoneName]; bones[i].position.sub(bind[p]); bones[p].add(bones[i]); });
  const o = Object.fromEntries(BONES.map(({ name }, i) => [name, bones[i]])) as Record<BoneName, THREE.Bone>, rest = Object.fromEntries(BONES.map(({ name }, i) => [name, bones[i].position.clone()])) as Record<BoneName, THREE.Vector3>;
  const skeleton = new THREE.Skeleton(bones, bind.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
  skin ??= ownUber();
  const mesh = (geo: THREE.BufferGeometry) => { const m = new THREE.SkinnedMesh(geo, skin); m.castShadow = m.receiveShadow = true; m.bind(skeleton, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.1, -0.09), 0.36); root.add(m); return m; };
  mesh(g.hide); const hair = mesh(g.mane); hair.userData.soft = true; o.mane.userData.soft = true;
  const muzzle = anchor(...spot(HORSE.muzzle.map((n) => n / MM) as [number, number, number]).sub(bind[B.head]).toArray()); o.head.add(muzzle);

  const jaw = new Spring(0.03, 900, 34), pitch = new Spring(0, 190, 15), yaw = new Spring(0, 130, 15), roll = new Spring(0, 130, 13), pop = new Spring(0, 420, 15), lip = new Spring(0, 500, 13), tongue = new Spring(0, 160, 9), tag = new Spring(0, 90, 4), cock = new Spring(0, 900, 40);
  const lids = [new Spring(50, 420, 30), new Spring(50, 420, 30)], ears = [0, 1].map(() => ({ back: new Spring(0, 260, 15), out: new Spring(0, 200, 13), turn: new Spring(0, 220, 18) })), tufts = TUFTS.map((_, i) => new Spring(0, 150 - i * 8, 8));
  const gaze = [new THREE.Vector3(-1, 0, -0.2), new THREE.Vector3(1, 0, -0.2)], aim = [gaze[0].clone(), gaze[1].clone()];
  const seed = team * 7.3 + Math.random() * 40, chance = (t: number, k: number) => { const n = Math.sin((t + seed) * 71.7 + k * 13.1) * 43758.5; return n - Math.floor(n); };
  let ammo = -1, shot = 9, shake = 9, was = -1, blink = 1.5, glance = 1.2, look = 0, wander = 0, twitch = 1, love = 0, sorrow = 0; const low = [-56, -56];

  /** Место p (в покое) едет за шеей и головой, как кожа под ним; bend — доворот вокруг X. */
  const ride = (to: THREE.Object3D, p: THREE.Vector3, bend: number) => {
    const h = headShare(((p.y - ROOT) / K + ROOT) / MM, p.z / K / MM);
    a.copy(p).sub(bind[B.neck]).applyQuaternion(o.neck.quaternion).add(o.neck.position); b.copy(p).sub(bind[B.head]).applyQuaternion(o.head.quaternion).add(o.head.position).applyQuaternion(o.neck.quaternion).add(o.neck.position);
    to.position.lerpVectors(a, b, h); to.quaternion.setFromAxisAngle(X, bend).premultiply(q.identity().slerp(o.head.quaternion, h).premultiply(o.neck.quaternion));
  };
  // Ладонь, которая гладит: сама едет ото лба к холке и обратно по воздуху, +Y — от кожи, −Z — к морде. К ней крепят руку.
  const palm = anchor(0, 0, 0), path = track().map(({ p, tilt }) => ({ p: spot(p.toArray()), tilt })), at = new THREE.Vector3(); root.add(palm);
  const caress = (along: number, lift: number) => {
    const u = along * (path.length - 1), i = Math.min(path.length - 2, Math.floor(u)), f = u - i, tilt = path[i].tilt + (path[i + 1].tilt - path[i].tilt) * f;
    at.lerpVectors(path[i].p, path[i + 1].p, f); at.y += lift * 0.06 * K * Math.cos(tilt * 0.5); at.z += lift * 0.06 * K * Math.sin(tilt * 0.5); ride(palm, at, tilt);
  };
  const orbit = [[o.eyeL, o.lidL, o.lowL], [o.eyeR, o.lidR, o.lowR]];
  const eye = (i: number, x: number, y: number, z: number) => aim[i].set(x, y, z).normalize();
  const boss = new THREE.Vector3(); let camera: THREE.Object3D | null = null;
  /** Направление на хозяина в системе головы: из глаз — на настоящую камеру, как бы ни повернули пистолет. */
  const seek = () => {
    if (fp && !camera) { let p = root.parent; while (p && !(p as THREE.Camera).isCamera) p = p.parent; camera = p; }
    if (camera) root.worldToLocal(boss.setFromMatrixPosition(camera.matrixWorld)); else boss.copy(OWNER);
    boss.sub(bind[B.head]).applyQuaternion(q.copy(o.neck.quaternion).multiply(o.head.quaternion).invert()).normalize();
  };
  const reach = REACH[fp ? 0 : 1], stare = (i: number) => { if (boss.angleTo(OUT[i]) <= reach) aim[i].copy(boss); else aim[i].copy(boss).addScaledVector(OUT[i], -boss.dot(OUT[i])).normalize().multiplyScalar(Math.sin(reach)).addScaledVector(OUT[i], Math.cos(reach)); };

  return {
    root, muzzle, foregrip: null, parts: { head: o.head, jaw: o.jaw, earL: o.earL, earR: o.earR, eyeL: o.eyeL, eyeR: o.eyeR, lidL: o.lidL, lidR: o.lidR, mane: o.mane, palm },
    update(dt, t, s) {
      const rl = s.reload, pet = petting(rl), sad = s.ammo === 0 && rl < 0 && shot > 0.5;
      if (ammo > s.ammo && rl < 0) { shot = 0; jaw.kick(-6); pop.kick(16); lip.kick(9); tongue.kick(14); tag.kick(10); pitch.kick(4.5); for (const e of ears) e.back.kick(9); tufts.forEach((f, i) => f.kick(-11 + i)); }
      if (rl >= 0.845 && was < 0.845 && was >= 0) { shake = 0; blink = 9; }
      ammo = s.ammo; was = rl; shot += dt; shake += dt;
      const bang = shot < 0.1 ? 1 : Math.max(0, 1 - (shot - 0.1) / 0.12), brr = shake < 1 ? Math.exp(-shake * 4.2) * ss(0, 0.05, shake) : 0, wag = Math.sin(shake * 47);
      love = damp(love, rl >= 0.08 && rl < 0.85 ? 1 : 0, 9, dt);

      // Куда смотрит: по сторонам врозь, временами косится на хозяина
      if ((glance -= dt) < 0) { look = 1.1 + chance(t, 1) * 0.9; glance = look + 1.8 + chance(t, 2) * 2.6; }
      look -= dt; seek(); const near = boss.dot(FRONT) > -0.35, owner = look > 0 || rl >= 0 || sad || near;
      if ((wander -= dt) < 0) { wander = 0.4 + chance(t, 3) * 1.3; eye(0, -1, chance(t, 4) * 0.7 - 0.3, chance(t, 5) * 1.1 - 0.75); eye(1, 1, chance(t, 6) * 0.7 - 0.3, chance(t, 7) * 1.1 - 0.75); }
      if (owner) { stare(0); stare(1); }
      if (bang > 0) { eye(0, -1, 0.05, -0.35); eye(1, 1, 0.05, -0.35); }
      for (const i of [0, 1]) { gaze[i].lerp(aim[i], 1 - Math.exp(-dt * 24)).normalize(); const e = orbit[i][0], r = i ? rest.eyeR : rest.eyeL; e.quaternion.setFromUnitVectors(OUT[i], gaze[i]); if (!i) pop.update(0, dt); const k = Math.max(-0.12, Math.min(0.5, pop.x)); for (const n of orbit[i]) { n.scale.setScalar(1 + 0.5 * k); n.position.set(r.x + (i ? 1 : -1) * 0.016 * k, r.y + 0.004 * k, r.z); } }

      // Веки: градусы над серединой глаза. Моргает, жмурится от ласки, грустит уголками вниз
      if ((blink -= dt) < -0.12) blink = chance(t, 8) < 0.25 ? 0.12 : 1.6 + chance(t, 9) * 2.8;
      const bliss = love * (0.35 + 0.65 * pet.touch), shut = blink < 0 && bang === 0, top = shut ? -10 : sad ? 26 : 52 + 28 * bang + 10 * brr - 36 * bliss, floor = shut ? -14 : sad ? -38 : -56 - 10 * bang + 72 * bliss;
      sorrow = damp(sorrow, sad ? -0.42 : 0, 9, dt);
      for (const i of [0, 1]) {
        const u = i ? -1 : 1, [, up, under] = orbit[i]; low[i] = damp(low[i], floor, 26, dt);
        up.quaternion.setFromAxisAngle(OUT[i], sorrow * u).multiply(side.setFromAxisAngle(HINGE[i], (40 - lids[i].update(top + (i && !bang ? 6 : 0), dt)) * RAD * u)); under.quaternion.setFromAxisAngle(HINGE[i], (-46 - low[i]) * RAD * u);
      }

      // Уши: дёргаются по одному, прижимаются, расходятся под ладонью, виснут
      if ((twitch -= dt) < 0) { twitch = 0.7 + chance(t, 10) * 2.4; const e = ears[chance(t, 11) < 0.5 ? 0 : 1]; chance(t, 12) < 0.6 ? e.back.kick(9) : e.turn.kick(14); }
      ears.forEach((e, i) => {
        const u = i ? -1 : 1, ear = i ? o.earR : o.earL, wide = sad ? 1.75 : 0.85 * love + 0.35 * pet.touch;
        ear.rotation.set(e.back.update(0.9 * bang + (sad ? 0.75 : 0) + 0.12 * love, dt), e.turn.update((i || sad ? 0 : fp && (!near || rl >= 0) ? 1.05 : owner ? 0.7 : 0) + (sad ? 0.4 : 0) + 0.4 * bang, dt) * u, (e.out.update(wide + 0.42 * bang, dt) + brr * wag * 0.55 * u) * u);
      });

      // Пасть: рявкает на выстрел, болтает под ласку, фыркает губой
      const talk = love * (0.1 + 0.2 * Math.abs(Math.sin(t * 13.7) * Math.sin(t * 4.3 + 1))), chew = rl < 0 && !sad ? 0.05 * Math.max(0, Math.sin(t * 9)) * ss(0.86, 0.95, Math.sin(t * 0.9 + seed)) : 0;
      o.jaw.rotation.set(-Math.max(0, jaw.update(0.03 + 0.62 * bang + talk + chew + (sad ? 0.05 : 0) + 0.1 * brr, dt)), (chew * 1.6 + 0.07 * love) * Math.sin(t * 4.5), 0);
      o.lip.rotation.x = lip.update(0.35 * bang + 0.3 * talk + brr * 0.5 * Math.sin(shake * 95), dt); o.lip.position.y = rest.lip.y + 0.003 * talk;
      const puff = 1 + 0.07 * Math.sin(t * 2.1) + 0.28 * bang + 0.35 * brr; o.nosL.scale.setScalar(puff); o.nosR.scale.setScalar(puff);
      const lick = tongue.update(0, dt); o.tongue.rotation.x = -lick * 0.25; o.tip.rotation.set(-lick, 0, 0.09 * Math.sin(t * 1.7) + brr * wag * 0.9 + lick * 0.4);
      o.tag.rotation.x = tag.update(-pitch.x * 0.8, dt) + brr * wag * 0.8;

      // Голова: тянется под ладонь, поворачивается к хозяину, отряхивается
      const idle = Math.sin(t * 1.3 + seed) * 0.02;
      o.neck.rotation.set(0.05 * love + (sad ? -0.05 : 0) - 0.02 * bang, yaw.x * 0.3, 0);
      o.head.rotation.set(pitch.update(idle + 0.1 * bang + love * (0.05 + 0.2 * pet.touch * (0.4 + 0.6 * pet.along)) - (sad ? 0.2 : 0), dt), yaw.update((owner && rl < 0 && !sad ? 0.2 : 0) + (sad ? 0.14 : 0) + love * 0.07 * Math.sin(t * 5), dt) + brr * wag * 0.2, roll.update((owner && rl < 0 && !sad ? 0.08 : 0) + love * 0.1, dt) + brr * wag * 0.38, 'YXZ');
      TUFTS.forEach((n, i) => {
        const press = pet.touch * clamp01(1 - Math.abs(pet.along - i / (TUFTS.length - 1)) * 2.6), bend = tufts[i].update((i ? 1.25 : 0.55) * press + 0.05 * Math.sin(t * 2.3 + i), dt) + brr * Math.sin(shake * 47 - i * 0.7) * 0.5;
        if (i) ride(o[n], bind[B[n]], bend); else o[n].rotation.x = bend;
      });
      caress(pet.along, pet.lift);
      const fire = shot < 0.05 ? 1 : 0; o.hammer.rotation.x = cock.update(fire ? -0.25 : shot < 0.2 ? 0.7 * clamp01((shot - 0.05) / 0.06) : 0, dt);
    },
    dispose() { skeleton.dispose(); },
  };
}
