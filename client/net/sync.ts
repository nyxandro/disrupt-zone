/** Мир предсказания повторяет состояние комнаты: стёкла, предметы, механизмы и вызванные площадки. Работает и при входе посреди боя. */
import { GONE, type PropStage } from '../../shared/breakables';
import type { ArenaState, MoverMove } from '../../shared/schema';
import type { World } from '../../shared/sim/world';

export type { PropStage };

/** Подписки Colyseus, без его многоэтажных типов: у вложенных коллекций первым идёт владелец. */
export interface Hooks {
  onAdd(k: string, f: (v: never, key: string) => void): void;
  onAdd(o: object, k: string, f: (v: never, key: string) => void): void;
  onRemove(k: string, f: (v: never, key: string) => void): void;
  onRemove(o: object, k: string, f: (v: never, key: string) => void): void;
  /** При удалении приходит с v = undefined. */
  onChange(o: object, f: () => void): void;
  onChange(k: string, f: (key: string, v: never) => void): void;
  onChange(o: object, k: string, f: (key: string, v: never) => void): void;
}

/** Пока комната наша: последние вести после выхода уже чужого мира не касаются. */
export function gated(cb: Hooks, open: () => boolean): Hooks {
  const wrap = (on: (...a: never[]) => void) => (...a: unknown[]) => {
    const f = a.pop() as (...x: unknown[]) => void;
    (on as (...x: unknown[]) => void)(...a, (...x: unknown[]) => { if (open()) f(...x); });
  };
  return { onAdd: wrap(cb.onAdd.bind(cb)), onRemove: wrap(cb.onRemove.bind(cb)), onChange: wrap(cb.onChange.bind(cb)) };
}

export function syncWorld(cb: Hooks, state: ArenaState, world: World, onProp: (i: number, stage: PropStage) => void): void {
  cb.onAdd('broken', (_v, key) => { world.broken.add(Number(key)); });
  cb.onRemove('broken', (_v, key) => { world.broken.delete(Number(key)); });

  const prop = (key: string, stage: PropStage) => { world.setWrecked(Number(key), stage === GONE); onProp(Number(key), stage); };
  cb.onAdd('props', (v, key) => prop(key, v));
  cb.onChange('props', (key, v) => { if (v !== undefined) prop(key, v); });
  cb.onRemove('props', (_v, key) => prop(key, 0));

  const story = state.story;
  cb.onAdd(story, 'on', (v, key) => world.setSwitch(key, v));
  cb.onChange(story, 'on', (key, v) => { if (v !== undefined) world.setSwitch(key, v); });
  // Забытый механизм возвращается к тому, что написано в карте.
  cb.onRemove(story, 'on', (_v, key) => { world.setSwitch(key, false); world.switched.delete(key); });

  const mover = (id: string) => {
    const m = world.movers.find((x) => x.def.id === id);
    if (!m) throw new Error(`MOVER_UNKNOWN: сервер отправил площадку «${id}», а на карте «${world.map.id}» её нет`);
    return m;
  };
  cb.onAdd(story, 'movers', (v: MoverMove, id) => {
    const m = mover(id), take = () => { m.run = { from: v.from, to: v.to, at: v.at }; };
    take(); cb.onChange(v, take);
  });
  cb.onRemove(story, 'movers', (_v, id) => { const m = mover(id), d = m.path.at[m.def.start ?? 0]; m.run = { from: d, to: d, at: 0 }; });
}
