/** Стройка под экраном загрузки: мир, мобы, герои и оружие, пока видеокарта в фоне собирает шейдеры. Всё длинное нарезано на куски, полоса живая. */
import type * as THREE from 'three';
import { getMap } from '../../shared/maps';
import type { HeroId } from '../../shared/heroes';
import type { LevelKey } from '../../shared/maps/types';
import { World } from '../../shared/sim/world';
import type { Quality } from '../contracts';
import { StoryKit } from '../story/kit';
import type { LevelClient } from '../story/contracts';
import { bakeWalls, createWorldView } from '../world';
import type { Parts } from './parts';
import { Samples, forget, spare, warmUp } from './warmup';
import { pause } from './shaders';

/** Карты уровней прохождения называются по их ключам. */
export const STORY_MAP = 'story-';
export const levelKey = (map: string) => (map.startsWith(STORY_MAP) ? map.slice(STORY_MAP.length) as LevelKey : null);
/** Самый короткий перерыв между делами впрок, мс. */
const REST = 60;
/** Доли полосы: до сборки мира, после неё и после подготовки уровня. */
const K = { walls: 0.08, world: 0.35, kit: 0.42 } as const;

export class Stage {
  private readonly samples: Samples;
  private spare: Generator<void> | null = null;
  private next = 0;
  /** Нынешняя карта уже подготовлена к бою целиком. */
  private armed = false;
  /** Мир начали строить, а стены ещё не встали: если стройка сорвалась, начинаем заново. */
  private hollow = false;

  /** hero — чьи руки понадобятся в бою. */
  constructor(private readonly parts: Parts, private readonly fetchLevel: (key: LevelKey) => Promise<LevelClient>, private readonly hero: () => HeroId) { this.samples = new Samples(parts.createCharacter, hero()); }

  /** Перейти на другую арену: мир собирается заново, эффекты и физика переезжают. Прежний остаётся, если карта та же. */
  async to(id: string, onWorld: () => void): Promise<World> {
    this.rest();
    const p = this.parts, { ui } = p, key = levelKey(id), fresh = this.hollow || p.world.map.id !== id;
    if (!fresh && this.armed && (!key || (p.kit && !p.kit.used))) return p.world;
    this.armed = false;
    const map = getMap(id);
    let title = key ? `Едем на уровень «${map.name}»…` : `Строим арену «${map.name}»…`;
    ui.loading(title, 0.02);
    await pause();
    // Свет, покрытия и предметы уровня приходят отдельным куском; без них мир не собрать.
    const client = key ? await this.fetchLevel(key) : null;
    if (fresh) {
      const world = new World(map), walls = bakeWalls(map, world, p.settings.quality);
      ui.loading(title, K.walls);
      await pause();
      p.kit?.dispose();
      p.fx.clear(); p.physics.clear();
      p.worldView.dispose();
      p.world = world; this.hollow = true;
      p.worldView = createWorldView(map, world, p.renderer.scene, p.settings.quality, walls);
      p.fx.setWorld(world); p.physics.setWorld(world);
      onWorld();
      p.renderer.prime(); p.renderer.upload(p.worldView.group);
      // Свет на стенах считается в фоновом потоке; пока он не готов, лепим образцы для боя.
      let ready = false;
      const done = p.worldView.ready.finally(() => { ready = true; });
      while (!ready && this.samples.next(key ? 'story' : 'fight')) await pause();
      await done;
      this.hollow = false;
    }
    ui.loading(title = client ? 'Нанимаем врагов…' : 'Раздаём оружие…', K.world);
    await pause();
    if (client) { p.kit?.dispose(); p.kit = new StoryKit(p, client); }
    p.vm.setHero(this.hero(), 0);
    ui.loading(title, K.kit);
    await warmUp(p, this.work(), (k) => ui.loading(title, K.kit + (1 - K.kit) * k));
    this.armed = true;
    return p.world;
  }

  /** Недостающее для боя, по одному предмету. */
  private *work(): Generator<THREE.Object3D[]> {
    const { kit, renderer } = this.parts, need = kit ? 'story' : 'fight';
    if (kit) yield* kit.sculpt();
    for (let o = this.samples.next(need); o; o = this.samples.next(need)) { renderer.order(o); renderer.upload(o); yield []; }
    while (this.parts.worldView.limber()) yield [];
    yield [this.samples.group];
  }

  /**
   * Кадр меню: пока игрок выбирает, по чуть-чуть лепим и показываем видеокарте то, что понадобится в бою.
   * Звать перед рисованием кадра: пробные показы пачкают холст.
   */
  idle(now: number): void {
    if (now < this.next) return;
    this.spare ??= spare(this.parts, this.samples, this.hero());
    const t = performance.now();
    // Чем дороже шаг, тем длиннее передышка: облёт офиса не должен дёргаться подряд.
    this.next = this.spare.next().done ? Infinity : now + Math.max(REST, (performance.now() - t) * 4);
  }
  /** Мир или качество поменялись: запас надо проверить заново. */
  private rest(): void { this.spare = null; this.next = 0; }

  /** Сменилось качество: другое число ламп и другой буфер — другие шейдеры. */
  async quality(q: Quality): Promise<void> {
    const { renderer, worldView, fx, ui } = this.parts, title = 'Перекрашиваем мир…';
    this.rest(); this.armed = false;
    ui.loading(title, 0);
    await pause(30);
    renderer.setQuality(q); worldView.setQuality(q); fx.setQuality(q); forget();
    await warmUp(this.parts, this.work(), (k) => ui.loading(title, k));
  }
}
