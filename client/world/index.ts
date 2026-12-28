/** Показ арены: собирает неподвижный мир в считаные меши и ведёт всё, что в нём шевелится. */
import * as THREE from 'three';
import type { BuildProp, CreateWorldView, PropVisual, Quality, WorldView } from '../contracts';
import type { World } from '../../shared/sim/world';
import type { MapDef } from '../../shared/maps/types';
import { createAir } from './air';
import { createBaker } from './bake';
import { RAYS, bakeAside, bakeJob, runBake } from './bakery';
import { chunker, type BlockMesh } from './blocks';
import { Breakage, type Broken, type LivePart } from './breakage';
import { contactShadows } from './contact';
import { createGlass } from './glass';
import { createLights, SHADOW_LAYER } from './lights';
import { lookOf } from './looks';
import { solidsOf } from './occlude';
import { createPickups } from './pickups';
import { buildProp } from './props';
import type { Model } from './props/build';
import { Quirks } from './quirks';
import { StaticMerger } from './statics';
import { dropSkins, sidesOf, skinMaterial, skinScale } from './surfaces';
import { setTouch } from './touch';

const WRECKS: Record<Quality, number> = { low: 0.35, medium: 0.7, high: 1 };

/** Мир вместе с тем, что нужно только разлёту мебели (shatter.ts). */
export interface WreckView extends WorldView { readonly breakage: Breakage; readonly quirks: Quirks }
export type { Broken };

interface Live extends LivePart { sphere: THREE.Sphere; update?: PropVisual['update']; /** До какого момента считаем предмет видимым. */ until: number }
/** Сколько предметов за кадр проверяем на «не за стеной ли», и как долго держим показ после последней видимости. */
const PEEKS = 10, LINGER = 0.9;

const job = (map: MapDef, world: World, quality: Quality) => bakeJob(map, world, quality, lookOf(map.id), sidesOf, skinScale);
/** Посчитать стены карты в фоновом потоке заранее: это самая долгая часть сборки мира. */
export const bakeWalls = (map: MapDef, world: World, quality: Quality): Promise<BlockMesh[]> => bakeAside(job(map, world, quality));

/** Сборщик предметов передаётся снаружи: лаборатория может подставить коробки. walls — обещанные стены от bakeWalls; без них считаются на месте. */
export const makeWorldView = (build: BuildProp) => (map: MapDef, world: World, scene: THREE.Scene, quality: Quality, walls?: Promise<BlockMesh[]>): WreckView => {
  const group = new THREE.Group();
  group.name = `world:${map.id}`;
  const look = lookOf(map.id), chunkOf = chunker(look.cuts);
  const baker = createBaker(map, solidsOf(world), RAYS[quality], look.bake);

  // Блоки: стены, полы, потолки.
  const solid = new THREE.Group();
  const raise = (list: BlockMesh[]) => {
    for (const { skin, pos, nor, uv, col, idx } of list) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geometry.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(geometry, skinMaterial(skin));
      m.receiveShadow = true; m.matrixAutoUpdate = false; geometry.computeBoundingSphere();
      solid.add(m);
    }
  };
  const ready = walls ? walls.then(raise) : Promise.resolve(raise(runBake(job(map, world, quality))));

  // Предметы: неподвижное уходит в общие меши, живое остаётся узлами.
  const merger = new StaticMerger(chunkOf), live: Live[] = [], shared = new Set<NonNullable<PropVisual['update']>>();
  const updates = new Map<NonNullable<PropVisual['update']>, number>();
  const visuals = map.props.map((p) => {
    const v = build(p.kind, p.variant ?? 0, p);
    v.object.position.set(p.x, p.y, p.z); v.object.rotation.y = (p.rot ?? 0) * (Math.PI / 2) + (p.yaw ?? 0);
    if (v.update) updates.set(v.update, (updates.get(v.update) ?? 0) + 1);
    return v;
  });
  const parts = new Map<number, LivePart>(), models = visuals.map((v) => (v.object.userData.model as Model | undefined) ?? null);
  for (const [i, v] of visuals.entries()) {
    v.object.updateMatrixWorld(true);
    const sphere = new THREE.Box3().setFromObject(v.object).getBoundingSphere(new THREE.Sphere());
    const kept = merger.add(v.object, baker, i);
    if (kept) group.add(v.object);
    if (v.update && updates.get(v.update)! > 1) {
      // Движение у таких общее на всех, а узлы свои: при поломке их надо убрать вместе с предметом.
      shared.add(v.update);
      if (kept) parts.set(i, { root: v.object });
    } else if (kept || v.update) { const l: Live = { root: kept ? v.object : null, sphere, update: v.update, until: Infinity }; live.push(l); parts.set(i, l); }
  }
  const decor = look.decor?.();
  if (decor) { merger.add(decor.statics); group.add(...decor.extra); }

  merger.build(solid).dispose();
  const contact = contactShadows(map);
  const panes = windows(map), casters = shadowProxy(world);
  group.add(solid, panes, casters.mesh);
  if (contact.mesh) group.add(contact.mesh);

  const lights = createLights(map, look, quality), glass = createGlass(world), pickups = createPickups(), air = createAir(map, look), sky = look.sky();
  group.add(lights.group, glass.group, pickups.group, air.group, sky);
  /**
   * Лампы, выключенные настройкой качества, держим вне сцены. Прогрев шейдеров (client/game/warmup.ts) показывает всё скрытое,
   * а программа зависит от числа ламп: собрались бы не те, и первый же выстрел или разлёт мебели в бою вставал бы на полсекунды.
   */
  const dark = new Set<THREE.Object3D>(), stow = () => {
    for (const o of [...lights.group.children]) if (!o.visible) { dark.add(o); o.removeFromParent(); }
    for (const o of dark) if (o.visible) { dark.delete(o); lights.group.add(o); }
  };
  stow();
  const breakage = new Breakage({ map, world, merger, contact, casters, live: parts, models, refreshShadow: () => lights.refreshShadow() }), sample = breakage.sample();
  const quirks = new Quirks(breakage.puffs, (p) => breakage.near(p), map.props, parts);
  breakage.detail = WRECKS[quality];
  group.add(breakage.group, sample);
  setTouch(world, { light: (x, y, z, nx, ny, nz, out) => baker.sample(x, y, z, nx, ny, nz, out), prop: (i, x, y, z) => breakage.touch(i, [x, y, z]) });
  for (const [i, p] of map.pickups.entries()) pickups.set(i, p.kind, p.x, p.y, p.z, true);

  const env = look.environment(), before = { env: scene.environment, k: scene.environmentIntensity, bg: scene.background };
  scene.environment = env; scene.environmentIntensity = look.envIntensity; scene.background = new THREE.Color(look.background);
  scene.add(group);

  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), eye = new THREE.Vector3();
  let airy = quality !== 'low';
  air.group.visible = airy;
  let peek = 0;
  /** Долетает ли взгляд хотя бы до края предмета. Сам предмет себе не помеха, поэтому хватает подлёта на радиус. */
  const inSight = (s: THREE.Sphere) => {
    const c = s.center, r = s.radius;
    for (let k = 0; k < 5; k++) {
      const x = c.x + (k === 1 ? r : k === 2 ? -r : 0) * 0.8, y = c.y + (k === 0 ? 0 : k > 2 ? r * 0.7 : 0), z = c.z + (k === 3 ? r : k === 4 ? -r : 0) * 0.8;
      const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = Math.hypot(dx, dy, dz);
      if (d < r + 1) return true;
      const h = world.ray(eye.x, eye.y, eye.z, dx / d, dy / d, dz / d, d, true);
      if (!h || h.t > d - r - 0.2) return true;
    }
    return false;
  };
  return {
    group, ready, ambience: look.ambience, sun: look.sunDir,
    update(dt, t, camera) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      eye.setFromMatrixPosition(camera.matrixWorld);
      for (const u of shared) u(dt, t);
      for (let n = Math.min(PEEKS, live.length); n > 0; n--) { const l = live[peek = (peek + 1) % live.length]; if (inSight(l.sphere)) l.until = t + LINGER; else if (l.until === Infinity) l.until = t; }
      for (const l of live) {
        if (l.off) continue;
        const seen = l.until >= t && l.sphere.center.distanceTo(eye) < look.liveRange + l.sphere.radius && frustum.intersectsSphere(l.sphere);
        if (l.root) l.root.visible = seen;
        // Побитое заедает: движется короткими рывками. Кроме того, что качается само от толчков (push).
        if (seen && !(l.hurt && !l.root?.userData.push && Math.sin(t * 5.3 + l.sphere.center.x) + Math.sin(t * 13.7) < 0.55)) l.update?.(dt, t);
      }
      lights.update(dt, camera); pickups.update(dt, t, camera); decor?.update?.(dt, t, camera);
      if (air.group.visible) air.update(t, camera);
      breakage.update(dt, eye); quirks.update(dt);
    },
    breakGlass: (i) => glass.break(i),
    resetGlass: (broken) => glass.reset(broken),
    breakage, quirks,
    setProp: (i, stage) => breakage.set(i, stage), limber: () => breakage.limber(),
    setPickup: (i, kind, x, y, z, active) => pickups.set(i, kind, x, y, z, active),
    setQuality(q) { lights.setQuality(q); stow(); air.group.visible = airy = q !== 'low'; breakage.detail = WRECKS[q]; },
    setLight(on) { lights.setLight(on); air.group.visible = airy && !on; },
    dispose() {
      scene.remove(group);
      if (scene.environment === env) { scene.environment = before.env; scene.environmentIntensity = before.k; scene.background = before.bg; }
      env.dispose(); breakage.dispose(); sample.geometry.dispose(); merger.dispose(); lights.dispose(); glass.dispose(); pickups.dispose(); air.dispose();
      group.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).skeleton.dispose(); });
      // Склеенные геометрии наши; материалы kit и исходные геометрии предметов общие и переживут смену карты.
      solid.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      for (const m of [panes, casters.mesh]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); }
      if (map.id.startsWith('story-')) dropSkins(map.id.slice('story-'.length));
      const own = [sky, ...(contact.mesh ? [contact.mesh] : []), ...(decor?.extra ?? [])];
      for (const root of own) root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const mt = m.material as THREE.MeshBasicMaterial; mt.map?.dispose(); mt.dispose(); });
    },
  };
};

export const createWorldView = makeWorldView(buildProp) satisfies CreateWorldView;

/** Небьющиеся окна: один прозрачный меш на все. */
function windows(map: MapDef): THREE.InstancedMesh {
  const panes = map.boxes.filter((b) => b.mat === 'window'), box = new THREE.BoxGeometry(1, 1, 1);
  const m = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: '#ffe3d0', transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.2, depthWrite: false }), Math.max(1, panes.length));
  m.count = panes.length;
  const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  panes.forEach((b, i) => m.setMatrixAt(i, mat.compose(p.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2), q, s.set(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]))));
  m.frustumCulled = false; m.renderOrder = 4; m.name = 'windows';
  return m;
}

/**
 * Копия неподвижного мира для карты теней: блоки столкновений вместо полных моделей.
 * Тени чуть проще по форме, зато перерисовка вдвое легче. Основной камере копия не видна.
 * set — убрать или вернуть тень разбитого предмета; rest — от него остался кусок с таким габаритом.
 */
function shadowProxy(world: World): { mesh: THREE.InstancedMesh; set(prop: number, on: boolean, rest?: THREE.Box3): void } {
  const b = world.b, windows = world.map.boxes, list: number[] = [];
  // Блоки карты идут в World первыми и в том же порядке, за ними — мебель.
  for (let i = 0; i < world.count; i++) if (world.glassOf[i] < 0 && !world.clip[i] && windows[i]?.mat !== 'window') list.push(i);
  // Пишем в карту ближние к солнцу грани: с дальними свет просачивался полосой под потолком.
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ shadowSide: THREE.FrontSide }), list.length);
  const mat = new THREE.Matrix4(), own = new Map<number, number[]>();
  // Коробки мебели чуть поджимаем: они больше моделей, и тень рябила бы на самих предметах.
  const put = (i: number) => { const n = list[i], o = n * 6, k = n < windows.length ? 0 : 0.07; m.setMatrixAt(i, mat.makeScale(Math.max(0.02, b[o + 3] - b[o] - k), Math.max(0.02, b[o + 4] - b[o + 1] - k), Math.max(0.02, b[o + 5] - b[o + 2] - k)).setPosition((b[o] + b[o + 3]) / 2, (b[o + 1] + b[o + 4]) / 2, (b[o + 2] + b[o + 5]) / 2)); };
  list.forEach((n, i) => { put(i); const p = world.propOf[n]; if (p >= 0) own.set(p, [...(own.get(p) ?? []), i]); });
  m.castShadow = true; m.frustumCulled = false; m.layers.set(SHADOW_LAYER);
  return {
    mesh: m,
    set(prop, on, rest) {
      for (const [k, i] of (own.get(prop) ?? []).entries()) {
        if (rest && k === 0) m.setMatrixAt(i, mat.makeScale(rest.max.x - rest.min.x, rest.max.y - rest.min.y, rest.max.z - rest.min.z).setPosition((rest.min.x + rest.max.x) / 2, (rest.min.y + rest.max.y) / 2, (rest.min.z + rest.max.z) / 2));
        else if (on && !rest) put(i); else m.setMatrixAt(i, mat.makeScale(0, 0, 0));
        m.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
