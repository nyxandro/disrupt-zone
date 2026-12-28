/** Всё тяжёлое для одного прохождения уровня: модели мобов, механизмы и декорации. Собирается под экраном загрузки, до входа в комнату. */
import type * as THREE from 'three';
import type { V3 } from '../../shared/protocol';
import { levelOf } from '../../shared/story';
import { mobDef } from '../../shared/story/mobs';
import type { StoryLevel } from '../../shared/story/types';
import type { Parts } from '../game/parts';
import type { LevelClient, LevelLife, LevelScene, MobView } from './contracts';
import { Entries } from './entries';
import { Machines } from './machines';
import { COMMON_VIEWS } from './mobs';
import { MobOutline, outlineSamples } from './outline';

/** Модель, то, что она сама положила в сцену мимо своего корня, и её контур; у босса контура нет: его и так не перепутать. */
export interface Made { view: MobView; extras: THREE.Object3D[]; outline: MobOutline | null }

export class StoryKit {
  /** Часы и тряска боя; пока боя нет, моделям отвечать нечего. */
  readonly link = { clock: () => 0, shake: (_p: V3, _k: number): void => {} };
  readonly scene: LevelScene;
  readonly level: StoryLevel;
  readonly machines: Machines;
  readonly life: LevelLife | null;
  /** Люки, двери и кольца, из которых вылезают враги. */
  readonly entries: Entries;
  /** Комната на нём уже играла: для следующей собираем заново. */
  used = false;
  private readonly samples = new Map<string, Made>();
  private pals: ReturnType<typeof outlineSamples> | null = null;

  constructor(private readonly parts: Parts, readonly client: LevelClient) {
    const { link } = this, { renderer, world, fx, audio, physics, worldView } = parts;
    this.level = levelOf(client.key);
    this.scene = {
      scene: renderer.scene, world, fx, audio, physics,
      get quality() { return parts.settings.quality; },
      clock: () => link.clock(), shake: (p, k) => link.shake(p, k),
    };
    this.machines = new Machines(this.scene, this.level, client);
    this.life = client.life?.(this.scene, worldView) ?? null;
    this.entries = new Entries(this.scene);
  }

  /** Вылепить всех мобов уровня по одному: первая сборка и первый показ дорогие и в бою дёрнули бы кадр. Отдаёт корни, чтобы видеокарта собрала их шейдеры заранее. */
  *sculpt(): Generator<THREE.Object3D[]> {
    for (const kind of new Set([...Object.keys(COMMON_VIEWS), ...Object.keys(this.client.mobs ?? {})])) {
      if (this.samples.has(kind)) continue;
      let m: Made;
      try { m = this.build(kind); } catch (e) { console.error(`MOB_VIEW_FAILED: не удалось слепить моба «${kind}»`, e); continue; }
      this.samples.set(kind, m);
      const roots = [m.view.root, ...m.extras, ...m.outline?.parts ?? []];
      // Вместе с первым мобом — то, чем обводят напарников.
      if (!this.pals && m.outline) { this.pals = outlineSamples(m.view.root); roots.push(...this.pals.parts); }
      yield roots;
    }
  }

  private build(kind: string): Made {
    const make = this.client.mobs?.[kind] ?? COMMON_VIEWS[kind];
    if (!make) throw new Error(`MOB_VIEW_MISSING: у моба «${kind}» нет модели`);
    const { scene } = this.scene, before = new Set(scene.children);
    const view = make(this.scene), extras = scene.children.filter((o) => !before.has(o));
    for (const o of extras) scene.remove(o);
    return { view, extras, outline: mobDef(kind).boss ? null : MobOutline.of(view.root) };
  }

  /** Модель для боя. Босс один на уровень, поэтому берётся сам образец; у остальных образец остаётся хранить шейдеры. */
  take(kind: string): Made {
    const ready = mobDef(kind).boss ? this.samples.get(kind) : undefined;
    if (ready) this.samples.delete(kind);
    const m = ready ?? this.build(kind);
    this.scene.scene.add(m.view.root, ...m.extras, ...m.outline?.parts ?? []);
    return m;
  }
  drop(m: Made): void {
    m.outline?.dispose(); m.view.dispose();
    m.view.root.removeFromParent();
    for (const o of m.extras) o.removeFromParent();
  }

  dispose(): void {
    for (const m of this.samples.values()) this.drop(m);
    this.samples.clear(); this.pals?.free(); this.pals = null;
    this.life?.dispose(); this.machines.dispose(); this.entries.dispose();
    this.link.clock = () => 0; this.link.shake = () => {};
    this.parts.kit = null;
  }
}
