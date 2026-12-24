/** Живость «Счёта за облако»: туча темнеет вокруг глаз, водопады льются в никуда, маяки прожигают фронт, мимо проплывает кит. */
import * as THREE from 'three';
import type { WorldView } from '../../../contracts';
import type { V3 } from '../../../../shared/protocol';
import { LIGHTS } from '../../../../shared/story/levels/cloud/spots';
import type { LevelLife, LevelScene } from '../../contracts';
import { damp } from '../../../gfx/kit';
import { AIR, BOLT, FOG_CLEAR, FOG_STORM, flash, stormAt } from './air';
import { Beams, Zaps, createBackdrop } from './backdrop';
import { Cameo } from './whale/cameo';

const HAZE_CLEAR = 0.0036, HAZE_STORM = 0.0206;
/** Где карта делится на «до тучи», «в туче» и «за тучей»: соседей, которых туча закрывает целиком, не рисуем. */
const FRONT_Z = -3, BACK_Z = -50;

export function createLife(s: LevelScene, view: WorldView): LevelLife {
  const { scene, world } = s, before = scene.fog, fog = new THREE.FogExp2(FOG_CLEAR.getHex(), HAZE_CLEAR);
  scene.fog = fog;
  const eye = new THREE.Vector3(), lamps: { l: THREE.Light; k: number }[] = [], zones: { o: THREE.Object3D; zone: number }[] = [], box = new THREE.Box3();
  view.group.traverse((o) => {
    const l = o as THREE.DirectionalLight & THREE.HemisphereLight, m = o as THREE.Mesh;
    if (l.isDirectionalLight || l.isHemisphereLight) lamps.push({ l, k: l.intensity });
    if (!m.isMesh) return;
    // Полосы столкновений под гладкими островами показывать незачем.
    if ((m.material as THREE.Material).name === 'skin:cloud:isle') { m.visible = false; return; }
    const puffs = m.name === 'puffs' ? (m as THREE.InstancedMesh).boundingSphere : null;
    if (puffs) { box.setFromCenterAndSize(puffs.center, new THREE.Vector3(1, 1, 1)); } else if (!m.matrixAutoUpdate && m.geometry.hasAttribute('surf')) { m.geometry.computeBoundingBox(); box.copy(m.geometry.boundingBox!); } else return;
    const z = (box.min.z + box.max.z) / 2, long = !puffs && box.max.z - box.min.z > 110; if (!long) zones.push({ o: m, zone: z > FRONT_Z ? 0 : z > BACK_Z ? 1 : 2 });
  });
  const back = createBackdrop(s.quality), zaps = new Zaps(), cameo = new Cameo(s), keys = Object.keys(LIGHTS) as (keyof typeof LIGHTS)[];
  const beams = new Beams(keys.map((k) => [LIGHTS[k][0], LIGHTS[k][1] + 13.5, LIGHTS[k][2]] as const), [4, 18.5, -2], ['#ffb04a', '#5ab4ff', '#ff8a78']);
  scene.add(back.group, zaps.group, beams.group);
  // Вошёл посреди уровня: фронт уже пробит — лучи горят.
  if (world.switched.get('front')) keys.forEach((_, n) => beams.light(n, true));
  let next = 3, wild = false;
  const thunder = (p: V3, k: number) => { flash(k); s.audio.play('shock', { at: p, vol: 0.5 + k * 0.4, pitch: 0.45 + Math.random() * 0.2 }); };
  return {
    update(dt, t, camera) {
      camera.getWorldPosition(eye);
      AIR.uT.value = s.clock() / 60;
      const deep = stormAt(eye.x, eye.y, eye.z), u = AIR.uStorm; u.value = damp(u.value, deep, deep > u.value ? 2.6 : 3.4, dt);
      const k = u.value; BOLT.k = Math.max(0, BOLT.k - dt * 4.5); AIR.uFlash.value = BOLT.k;
      fog.color.copy(FOG_CLEAR).lerp(FOG_STORM, k); fog.density = HAZE_CLEAR + (HAZE_STORM - HAZE_CLEAR) * k;
      for (const { l, k: full } of lamps) l.intensity = full * (1 - ((l as THREE.HemisphereLight).isHemisphereLight ? 0.42 : 0.86) * k) + BOLT.k * 1.6;
      const hole = world.switched.get('front') === true;
      for (const { o, zone } of zones) o.visible = zone === 0 ? eye.z > -16 : zone === 1 ? eye.z > BACK_Z - 34 ? eye.z < 8 || hole || o.name === 'puffs' : o.name === 'puffs' : eye.z < -28;
      if ((next -= dt) < 0) { next = 1.6 + Math.random() * (wild ? 3 : 6); if (k > 0.4 || (eye.z > -2 && eye.z < 60)) { const x = (Math.random() - 0.5) * 44, z = -8 - Math.random() * 34; thunder([x, 24, z], k > 0.4 ? 0.55 : 0.35); if (k > 0.4) zaps.hit(x + Math.sign(x) * 10, 4, z); } }
      back.update(dt, t, eye); zaps.update(dt, eye); beams.update(dt, k); cameo.update(dt, t, eye);
    },
    cue(what, o) {
      if (what === 'whale') cameo.show(o.n ?? 1);
      else if (what === 'beam') { beams.light(o.n ?? 0, true); if (o.p) { s.audio.play('useDone', { at: o.p, vol: 1, pitch: 0.7 }); s.fx.burst('confetti', new THREE.Vector3(o.p[0], o.p[1] + 14, o.p[2])); } }
      else if (what === 'front') { keys.forEach((_, n) => beams.light(n, true)); thunder([4, 18, -4], 1); s.shake([4, 16, 10], 0.6); }
      else if (what === 'storm') wild = o.n === 1;
      else if (what === 'zap' && o.p) { zaps.hit(o.p[0], o.p[1], o.p[2]); thunder(o.p, 0.9); s.fx.explosion('bolt', o.p, [0, 1, 0]); }
      else if (what === 'cancel') { s.audio.play('glass', { vol: 0.8, pitch: 1.3 }); s.fx.burst('confetti', new THREE.Vector3(0, 27, -74.4)); }
      else if (what === 'smash' && o.p) { const [x, y, z] = o.p; s.audio.play('slam', { at: o.p, vol: 1, pitch: 0.7 }); s.shake(o.p, 1); for (let i = 0; i < 6; i++) s.fx.explosion(i % 2 ? 'bomb' : 'rocket', [x + Math.cos(i) * 3.4, y + 0.2, z + Math.sin(i) * 3.4], [0, 1, 0]); s.physics.debris('bolt', [x, y + 1, z], [0, 8, 2], 14); }
      else if (what === 'dock' || what === 'undock') s.audio.play('gate', { at: [0, 28, -126], vol: 1, pitch: what === 'dock' ? 0.7 : 1.1 });
      else if (what === 'fall') for (let i = 0; i < 6; i++) s.fx.burst('confetti', new THREE.Vector3(-7 + i * 2.8, 32 + (i % 2) * 3, -104 - (i % 3) * 3));
    },
    dispose() {
      if (scene.fog === fog) scene.fog = before; for (const { l, k } of lamps) l.intensity = k; AIR.uStorm.value = AIR.uFlash.value = BOLT.k = 0;
      scene.remove(back.group, zaps.group, beams.group); back.dispose(); zaps.dispose(); beams.dispose(); cameo.dispose();
    },
  };
}
