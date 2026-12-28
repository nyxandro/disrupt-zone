/** Сборка героя: общая на вид-и-команду сетка, свои косточки, материалы и мимика на каждый экземпляр. */
import * as THREE from 'three';
import type { BuildHero, Expression, HeroRig, JointName } from '../contracts';
import type { TeamId } from '../../shared/config';
import { TEAMS } from '../../shared/config';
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
import { thin } from './model/thin';
import { SoftMesh, SoftSkeleton } from './model/soft';
import type { BoneDef } from './model/sculpt';
import { HERO_PLANS } from './heroes';

interface Blueprint { plan: HeroPlan; bones: readonly BoneDef[]; geometry: THREE.BufferGeometry; far: THREE.BufferGeometry | null; glass: THREE.BufferGeometry | null; map: THREE.Texture; face: FaceRest | null; hose: THREE.Vector3; /** Тела, собранные до прореживания: им сетку подменим. */ early: SoftMesh[] | null }

/** Треугольников тела вблизи и вдали: вместе с оружием герой укладывается в двадцать тысяч. */
const NEAR = 13300, FAR = 6000;

/** Лепка дорогая, поэтому делается один раз на вид и живёт до конца страницы: цвет команды даёт юниформа. */
const blueprints = new Map<HeroId, Blueprint>();
function blueprint(hero: HeroId): Blueprint {
  const ready = blueprints.get(hero);
  if (ready) return ready;
  const make = HERO_PLANS[hero];
  if (!make) throw new Error(`HERO_UNKNOWN: нет модели для героя с номером ${String(hero)}`);
  const plan = make(hero), face = plan.face ? sculptFace(plan.body, plan.face) : null, full = plan.body.s.build();
  if (!full) throw new Error(`HERO_EMPTY: у героя «${plan.body.def.key}» нет ни одной детали`);
  const lens = plan.body.s.build(true); plan.body.s.occlude(full); if (lens) plan.body.s.occlude(lens);
  const b: Blueprint = { plan, bones: plan.body.s.bones, geometry: full, far: null, glass: lens, map: plan.body.atlas.texture(), face, hose: new THREE.Vector3(0, -0.02, plan.hoseZ), early: [] };
  blueprints.set(hero, b);
  // Лишние треугольники убираем следующими шагами, чтобы кадр не ждал всё разом: до тех пор герой стоит в полной сетке.
  setTimeout(() => {
    const cut = thin(plan.body, full, NEAR, FAR); b.geometry = cut.near;
    for (const m of b.early ?? []) m.geometry = cut.near;
    b.early = null;
    full.dispose(); setTimeout(() => { b.far = cut.far(); });
  });
  return b;
}

const v3 = new THREE.Vector3();

export const buildHero: BuildHero = (hero, team) => {
  const bp = blueprint(hero), { plan } = bp;
  const root = new THREE.Group(); root.name = `hero-${plan.body.def.key}`;
  const nodes = new Map<string, THREE.Bone>();
  const list = bp.bones.map((d) => { const b = new THREE.Bone(); b.name = d.name; b.position.copy(d.at); nodes.set(d.name, b); return b; });
  const bones: Bones = (name) => { const b = nodes.get(name); if (!b) throw new Error(`HERO_BONE_UNKNOWN: у героя «${plan.body.def.key}» нет косточки «${name}»`); return b; };
  bp.bones.forEach((d, i) => (d.parent === null ? root : bones(d.parent)).add(list[i]));

  const u = heroUniforms(TEAMS[team].color), materials: THREE.Material[] = [];
  // Рот и экран — обычные меши: свой экземпляр материала, чтобы three не перебирал программы каждый кадр.
  const material = (map: THREE.Texture | null) => { const m = heroMaterial(map, u); materials.push(m); return m; };
  const body = new SoftMesh(bp.geometry, material(bp.map));
  body.castShadow = true; body.receiveShadow = true; body.name = 'body';
  const skeleton = new SoftSkeleton(list, bp.bones, plan.body.s.helpers, bones);
  body.bind(skeleton, new THREE.Matrix4()); body.soft = skeleton; body.lod(() => bp.geometry, () => bp.far);
  bp.early?.push(body);
  // Сфера отсечения едет за тазом: при падении тело уезжает от корня.
  body.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7);
  root.add(body);
  if (bp.glass) {
    const m = heroMaterial(null, u, { glass: true }), lens = new THREE.SkinnedMesh(bp.glass, m);
    materials.push(m); lens.bind(skeleton, new THREE.Matrix4()); lens.boundingSphere = body.boundingSphere; lens.name = 'glass'; lens.renderOrder = 2; root.add(lens);
  }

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
    // Пока сетка не прорежена, контуру её не отдаём: он успел бы собрать себе копию полной.
    shell: { body, near: () => (bp.early ? null : bp.geometry), far: () => bp.far },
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
