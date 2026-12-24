import * as THREE from 'three';
import { HEROES, type HeroId } from '../../shared/heroes';
import { WEAPONS } from '../../shared/weapons';
import { PROJECTILES, type ProjectileKind } from '../../shared/sim/projectile';
import { buildProjectileModel, buildWeaponModel } from '../weapons/models';
import type { CreateCharacter } from '../contracts';
import { Sheets } from '../story/machines/sheets';
import { Motes } from '../story/machines/shop';
import type { Parts } from './parts';
import type { Renderer } from './render';
import { pause } from './shaders';

/** Сколько предметов показываем видеокарте в первый раз и к какой длине куска стремимся дальше, мс. */
const FIRST = 12, SLICE = 45, SPARE = 5;
/** Доли полосы: пока лепим, пока видеокарта собирает шейдеры; остальное — заливка. */
const WORK = 0.45, WAIT = 0.75;

/** Для чего лепим: прохождению чужие герои не нужны — в отряде трое, они слепятся при входе, — зато нужны механизмы. */
export type Need = 'fight' | 'story' | 'all';
type Make = () => THREE.Object3D;

/**
 * Образцы всего, что бывает в любом бою: герои, оружие в чужих руках и снаряды. Живут до конца страницы:
 * вместе с последним материалом three выбросил бы и собранный шейдер. Лепятся по одному, чтобы экран загрузки не замирал.
 */
export class Samples {
  readonly group = new THREE.Group();
  /** Свой герой первым: по нему соберутся шейдеры всех остальных. */
  private readonly first: Make[];
  private readonly common: Make[];
  private readonly others: Make[];
  /** Свет и частицы механизмов — один огромный шейдер, который собирается дольше всех. */
  private readonly gears: Make[] = [() => new Sheets().mesh, () => new Motes(1).mesh];

  constructor(create: CreateCharacter, own: HeroId) {
    const hero = (id: HeroId): Make => () => {
      const { rig } = create(id, (id % 2) as 0 | 1);
      rig.setGhost(id > 3); rig.setSoak(0.5, 0.5);
      return rig.root;
    };
    this.first = [hero(own)];
    this.others = HEROES.filter((h) => h.id !== own).map((h) => hero(h.id));
    this.common = [...WEAPONS.map((w) => () => buildWeaponModel(w.id, 0).root), ...(Object.keys(PROJECTILES) as ProjectileKind[]).map((k) => () => buildProjectileModel(k).object)];
  }
  /** Оружие уже выковано: руки соберутся из тех же деталей быстро. */
  get armed(): boolean { return this.common.length === 0; }
  /** Вылепить следующий; null — больше нечего. */
  next(need: Need): THREE.Object3D | null {
    const make = this.first.shift() ?? this.common.shift() ?? (need === 'fight' ? undefined : this.gears.shift()) ?? (need === 'story' ? undefined : this.others.shift());
    if (!make) return null;
    const o = make();
    this.group.add(o);
    return o;
  }
}

interface Shown { o: THREE.Object3D; visible: boolean; culled: boolean; layers: number; draws: boolean }
/** Показать всё, что спрятано или за кадром. Лампы не трогаем: программа зависит от их числа. */
function reveal(scenes: THREE.Object3D[]): Shown[] {
  const out: Shown[] = [];
  const go = (o: THREE.Object3D, seen: boolean) => {
    const lit = seen && o.visible, m = o as THREE.Mesh & THREE.Points & THREE.Line & THREE.Sprite;
    out.push({ o, visible: o.visible, culled: o.frustumCulled, layers: o.layers.mask, draws: !!(m.isMesh || m.isPoints || m.isLine || m.isSprite) });
    // Лампа внутри спрятанной группы должна остаться погасшей, хотя сама группа теперь видна.
    o.visible = (o as THREE.Light).isLight ? lit : true; o.frustumCulled = false;
    for (const c of o.children) go(c, lit);
  };
  for (const s of scenes) go(s, true);
  return out;
}
/** Что видеокарта уже рисовала при нынешнем качестве: второй раз показывать незачем. */
let seen = new WeakSet<THREE.Object3D>();
export const forget = (): void => { seen = new WeakSet(); };
const restore = (shown: Shown[]) => { for (const s of shown) { s.o.visible = s.visible; s.o.frustumCulled = s.culled; s.o.layers.mask = s.layers; } };
const sunsOf = (scene: THREE.Scene) => { const out: THREE.DirectionalLight[] = []; scene.traverseVisible((o) => { const l = o as THREE.DirectionalLight; if (l.isDirectionalLight && l.castShadow) out.push(l); }); return out; };

/** Показать видеокарте следующие n непоказанных предметов: их сетки и рисунки зальются в память, а драйвер дособерёт шейдеры. */
function show(renderer: Renderer, all: Shown[], fresh: Shown[], suns: THREE.DirectionalLight[], n: number): number {
  const part = fresh.splice(0, n), t = performance.now();
  for (const s of all) s.o.layers.mask = 0;
  for (const s of part) { s.o.layers.mask = s.layers; seen.add(s.o); }
  for (const s of suns) s.shadow.needsUpdate = true;
  renderer.touch();
  for (const s of suns) s.shadow.needsUpdate = true;
  return performance.now() - t;
}

/**
 * Показать видеокарте всё, что может появиться в бою, пока игрок смотрит на полосу загрузки: шейдеры собираются разом и в фоне,
 * сетки и рисунки заливаются небольшими кусками. work лепит недостающее по одному и отдаёт корни, которых в сцене ещё нет.
 */
export async function warmUp({ renderer }: Parts, work: Iterable<THREE.Object3D[]>, step: (k: number) => void): Promise<void> {
  const { scene, front, shaders } = renderer, guests: THREE.Object3D[] = [];
  renderer.order();
  let k = 0;
  for (const roots of work) {
    for (const o of roots) { scene.add(o); guests.push(o); renderer.order(o); renderer.upload(o); }
    step(WORK * (k += (1 - k) * 0.12));
    await pause();
  }
  renderer.upload();
  const shown = reveal([scene, front]);
  try {
    renderer.orderShadows();
    for (let r = shaders.ready; r < 1; r = shaders.ready) { step(WORK + (WAIT - WORK) * r); await pause(16); }
    const all = shown.filter((s) => s.draws), fresh = all.filter((s) => !seen.has(s.o)), suns = sunsOf(scene), total = fresh.length;
    for (let n = FIRST; fresh.length;) {
      n = Math.max(4, Math.min(400, Math.round((n * SLICE) / Math.max(4, show(renderer, all, fresh, suns, n)))));
      step(WAIT + (1 - WAIT) * (1 - fresh.length / total));
      await pause();
    }
    renderer.trim();
    await shaders.settle();
  } finally {
    restore(shown);
    for (const o of guests) scene.remove(o);
    shaders.keep();
  }
}

/** Только то, что видно прямо сейчас: меню должно открыться быстро, остальное догрузит spare. */
export async function warmView({ renderer }: Parts, step: (k: number) => void): Promise<void> {
  const { scene, shaders } = renderer;
  renderer.orderVisible(); renderer.orderShadows(); renderer.upload();
  // Герой выйдет, когда будет готов сам: его шейдер собирается дольше, чем у всего офиса.
  while (!shaders.readyFor(scene)) { step(0.8 * shaders.ready); await pause(16); }
  step(0.8);
  renderer.touch();
  await shaders.settle();
}

/** То же, что warmUp, но по чуть-чуть между кадрами меню: каждый шаг короткий, прервать можно на любом. */
export function *spare(parts: Parts, samples: Samples, hero: HeroId): Generator<void> {
  const { renderer } = parts, { scene, front, shaders } = renderer;
  // Сначала то, что страница делает быстро, а видеокарта долго: шейдеры героя при полном свете, потом всего спрятанного.
  const model = () => { const o = samples.next('all'); if (o) { renderer.order(o); renderer.upload(o); } return !!o; };
  model(); yield;
  for (const root of [...scene.children, ...front.children]) for (const o of root.children.length ? [...root.children] : [root]) { renderer.upload(o); renderer.order(o, root === front || root.parent === front); yield; }
  while (!samples.armed && model()) yield;
  void parts.vm; yield;
  parts.vm.setHero(hero, 0); yield;
  while (model()) yield;
  const glance = <T>(f: (shown: Shown[]) => T): T => {
    scene.add(samples.group);
    const shown = reveal([scene, front]);
    try { return f(shown); } finally { restore(shown); scene.remove(samples.group); }
  };
  glance(() => renderer.orderShadows());
  while (parts.worldView.limber()) yield;
  do yield; while (shaders.ready < 1);
  for (let left = 1; left > 0;) {
    left = glance((shown) => {
      const all = shown.filter((s) => s.draws), fresh = all.filter((s) => !seen.has(s.o));
      if (fresh.length) show(renderer, all, fresh, sunsOf(scene), SPARE);
      return fresh.length;
    });
    yield;
  }
}
