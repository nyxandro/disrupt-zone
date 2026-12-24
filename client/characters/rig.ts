/** Сборка героя: общая на вид-и-команду сетка, свои косточки, материалы и мимика на каждый экземпляр. */
import * as THREE from 'three';
import type { BuildHero, Expression, HeroRig, JointName } from '../contracts';
import type { TeamId } from '../../shared/config';
import type { HeroId } from '../../shared/heroes';
import { clamp01, damp } from '../gfx/kit';
import type { Bones, HeroPlan } from './model/body';
import { Body } from './model/body';
import { Face, sculptFace } from './model/face';
import type { FaceRest } from './model/face';
import { Jiggle } from './model/jiggle';
import { heroMaterial, heroUniforms } from './model/material';
import { ScreenFace } from './model/screenFace';
import { JOINTS } from './model/sculpt';
import type { BoneDef } from './model/sculpt';
import { HERO_PLANS } from './heroes';

interface Blueprint { plan: HeroPlan; bones: readonly BoneDef[]; geometry: THREE.BufferGeometry; map: THREE.Texture; face: FaceRest | null; hose: THREE.Vector3 }

/** Лепка дорогая, поэтому делается один раз и живёт до конца страницы. */
const blueprints = new Map<string, Blueprint>();
function blueprint(hero: HeroId, team: TeamId): Blueprint {
  const key = `${hero}/${team}`, ready = blueprints.get(key);
  if (ready) return ready;
  const make = HERO_PLANS[hero];
  if (!make) throw new Error(`HERO_UNKNOWN: нет модели для героя с номером ${String(hero)}`);
  const plan = make(hero, team), face = plan.face ? sculptFace(plan.body, plan.face) : null, geometry = plan.body.s.build();
  const b: Blueprint = { plan, bones: plan.body.s.bones, geometry, map: plan.body.atlas.texture(), face, hose: new THREE.Vector3(0, -0.02, plan.hoseZ) };
  blueprints.set(key, b);
  return b;
}

const v3 = new THREE.Vector3();

export const buildHero: BuildHero = (hero, team) => {
  const bp = blueprint(hero, team), { plan } = bp;
  const root = new THREE.Group(); root.name = `hero-${plan.body.def.key}`;
  const nodes = new Map<string, THREE.Bone>();
  const list = bp.bones.map((d) => { const b = new THREE.Bone(); b.name = d.name; b.position.copy(d.at); nodes.set(d.name, b); return b; });
  const bones: Bones = (name) => { const b = nodes.get(name); if (!b) throw new Error(`HERO_BONE_UNKNOWN: у героя «${plan.body.def.key}» нет косточки «${name}»`); return b; };
  bp.bones.forEach((d, i) => (d.parent === null ? root : bones(d.parent)).add(list[i]));

  const u = heroUniforms(plan.body.teamColor), materials: THREE.Material[] = [];
  // Рот и экран — обычные меши: свой экземпляр материала, чтобы three не перебирал программы каждый кадр.
  const material = (map: THREE.Texture | null) => { const m = heroMaterial(map, u); materials.push(m); return m; };
  const body = new THREE.SkinnedMesh(bp.geometry, material(bp.map));
  body.castShadow = true; body.receiveShadow = true; body.name = 'body';
  body.bind(new THREE.Skeleton(list, bp.bones.map((d) => new THREE.Matrix4().makeTranslation(-d.world.x, -d.world.y, -d.world.z))), new THREE.Matrix4());
  // Сфера отсечения едет за тазом: при падении тело уезжает от корня.
  body.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7);
  root.add(body);

  const face = plan.face && bp.face ? new Face(plan.face, bp.face, bones, material(bp.map)) : null;
  let screen: ScreenFace | null = null;
  if (plan.screen) {
    const s = plan.screen;
    screen = new ScreenFace(s.w, s.h, s.bulge, material);
    screen.mesh.position.set(...s.at); bones(s.bone).add(screen.mesh);
  }
  const jiggles = plan.jiggles.map((s) => new Jiggle(bones(s.bone), s));
  const animate = plan.animate?.(bones);

  const joints = {} as Record<JointName, THREE.Object3D>, rest = {} as Record<JointName, THREE.Vector3>;
  for (const j of JOINTS) { joints[j] = bones(j); rest[j] = joints[j].position.clone(); }
  const grip = (side: -1 | 1) => {
    const g = new THREE.Object3D(), k = side < 0 ? 'L' : 'R';
    g.name = `grip${k}`; g.position.set(...Body.gripOffset(side, plan.gripScale));
    // Рука вниз: -Z хвата смотрит в пол, +Y — вперёд. При shoulder.rotation.x = +PI/2 рука уходит в -Z,
    // и тогда -Z хвата совпадает с -Z мира, а +Y — с верхом: ствол ложится вдоль предплечья.
    g.rotation.x = -Math.PI / 2;
    joints[`hand${k}`].add(g);
    return g;
  };
  const hose = new THREE.Object3D(); hose.name = 'hose'; hose.position.copy(bp.hose); joints.hips.add(hose);

  let ghost = 0, ghostTo = 0;
  return {
    root, joints, rest, gripR: grip(1), gripL: grip(-1), hose,
    setExpression(e: Expression) { face?.set(e); screen?.set(e); },
    setMouth(k) { face?.setMouth(k); screen?.setMouth(k); },
    update(dt, t, speed) {
      face?.update(dt, t); screen?.update(dt, t);
      animate?.(dt, t, speed);
      for (const j of jiggles) j.update(dt);
      ghost = damp(ghost, ghostTo, 14, dt); u.uGhost.value = ghost < 0.01 ? 0 : ghost; u.uTime.value = t;
      body.boundingSphere?.center.copy(root.worldToLocal(joints.hips.getWorldPosition(v3)));
    },
    setSoak(pee, wet) { u.uPee.value = clamp01(pee); u.uWet.value = clamp01(wet); },
    setFlash(k) { u.uFlash.value = clamp01(k); },
    setGhost(on) { ghostTo = on ? 1 : 0; },
    dispose() {
      root.removeFromParent();
      for (const m of materials) m.dispose();
      body.skeleton.dispose(); face?.mouth.mesh.geometry.dispose(); screen?.dispose();
    },
  } satisfies HeroRig;
};
