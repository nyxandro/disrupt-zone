/** Живой свет: закатное солнце с тенями, рассеянный свет и пул точечных источников у камеры. */
import * as THREE from 'three';
import type { MapDef } from '../../shared/maps/types';
import type { Quality } from '../contracts';
import type { MapLook } from './looks/types';

/** Слой, который видит только камера теней: там лежит упрощённая копия всего неподвижного. */
export const SHADOW_LAYER = 1;
const PROFILE: Record<Quality, { map: number; every: number; points: number }> = {
  // every: раз в сколько кадров перерисовывать тени; 0 — один раз, тогда тени только у обстановки.
  low: { map: 2048, every: 0, points: 0 },
  medium: { map: 3072, every: 2, points: 3 },
  high: { map: 4096, every: 1, points: 5 },
};
/** Облегчённый режим: тени перерисовываются реже. */
const LIGHT_EVERY = 4;
const POOL = 5;
/** Доля силы лампы, которая достаётся живому источнику: остальное уже запечено в стены. */
const LIVE = 0.55;

export interface Lights { group: THREE.Group; update(dt: number, camera: THREE.Camera): void; setQuality(q: Quality): void; setLight(on: boolean): void; refreshShadow(): void; dispose(): void }

export function createLights(map: MapDef, look: MapLook, quality: Quality): Lights {
  const group = new THREE.Group();
  const sun = new THREE.DirectionalLight(look.sun.color, look.sun.intensity);
  const hemi = new THREE.HemisphereLight(look.hemi.sky, look.hemi.ground, look.hemi.intensity);
  group.add(sun, sun.target, hemi);
  fitSun(sun, map, look.sunDir);

  const all = map.lights.map((l) => ({ l, color: new THREE.Color(l.color), used: false, score: 0 }));
  const slots = Array.from({ length: Math.min(POOL, all.length) }, () => {
    // Источники всегда включены и меняют только силу: смена их числа пересобирала бы шейдеры на ходу.
    const light = new THREE.PointLight('#ffffff', 0, 10, 2);
    group.add(light);
    return { light, at: -1, k: 0 };
  });
  const cam = new THREE.Vector3();
  const worth = (i: number) => (slots[i].at >= 0 ? all[slots[i].at].score : 0);
  let prof = PROFILE[quality], every = prof.every, frame = 0;

  const setQuality = (q: Quality) => {
    prof = PROFILE[q]; every = prof.every;
    for (const [i, s] of slots.entries()) s.light.visible = i < prof.points;
    if (sun.shadow.mapSize.x !== prof.map) { sun.shadow.mapSize.set(prof.map, prof.map); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    sun.shadow.needsUpdate = true;
  };
  setQuality(quality);

  return {
    group, setQuality,
    setLight(on) { every = on && prof.every > 0 ? LIGHT_EVERY : prof.every; },
    refreshShadow() { sun.shadow.needsUpdate = true; },
    update(dt, camera) {
      frame++;
      if (every > 0 && frame % every === 0) sun.shadow.needsUpdate = true;
      const live = Math.min(prof.points, slots.length);
      if (!live) return;
      camera.getWorldPosition(cam);
      for (const a of all) {
        const d = Math.hypot(a.l.x - cam.x, (a.l.y - cam.y) * 1.6, a.l.z - cam.z);
        // Занятому источнику небольшая фора, чтобы лампы не перещёлкивались на границе.
        a.score = (a.used ? 1.25 : 1) * Math.sqrt(a.l.intensity) / (3 + d);
      }
      // Меняем не больше одного источника за раз: самый слабый уступает место лучшей свободной лампе.
      let next = -1, weak = 0;
      for (let j = 0; j < all.length; j++) if (!all[j].used && (next < 0 || all[j].score > all[next].score)) next = j;
      for (let i = 1; i < live; i++) if (worth(i) < worth(weak)) weak = i;
      for (let i = 0; i < live; i++) {
        const s = slots[i], leave = i === weak && next >= 0 && all[next].score > worth(i);
        s.k = leave ? Math.max(0, s.k - dt * 2.5) : Math.min(1, s.k + dt * 1.8);
        if (leave && s.k === 0) {
          if (s.at >= 0) all[s.at].used = false;
          s.at = next; const a = all[next]; a.used = true;
          // Чуть ниже самой лампы, иначе на потолке над ней выжигает пятно.
          s.light.position.set(a.l.x, a.l.y - 0.75, a.l.z); s.light.color.copy(a.color); s.light.distance = a.l.distance;
        }
        s.light.intensity = s.at >= 0 ? all[s.at].l.intensity * LIVE * s.k : 0;
      }
    },
    dispose() { sun.shadow.map?.dispose(); sun.dispose(); hemi.dispose(); for (const s of slots) s.light.dispose(); },
  };
}

/** Камера теней накрывает всю арену ровно по габаритам: иначе за её краем солнце светило бы сквозь стены. */
function fitSun(sun: THREE.DirectionalLight, map: MapDef, dir: THREE.Vector3) {
  const { min, max } = map.bounds;
  const c = new THREE.Vector3((min[0] + max[0]) / 2, 2, (min[2] + max[2]) / 2);
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(dir, 90);
  sun.castShadow = true;
  const view = new THREE.Matrix4().lookAt(sun.position, c, new THREE.Vector3(0, 1, 0)).setPosition(sun.position).invert();
  const box = new THREE.Box3(), v = new THREE.Vector3();
  for (const x of [min[0], max[0]]) for (const y of [-0.4, max[1]]) for (const z of [min[2], max[2]]) box.expandByPoint(v.set(x, y, z).applyMatrix4(view));
  const s = sun.shadow, k = s.camera;
  k.left = box.min.x - 0.5; k.right = box.max.x + 0.5; k.bottom = box.min.y - 0.5; k.top = box.max.y + 0.5; k.near = -box.max.z - 1; k.far = -box.min.z + 1;
  k.updateProjectionMatrix();
  k.layers.enable(0); k.layers.enable(SHADOW_LAYER);
  s.autoUpdate = false; s.bias = -0.0006; s.normalBias = 0.035; s.radius = 2.2;
  s.needsUpdate = true;
}
