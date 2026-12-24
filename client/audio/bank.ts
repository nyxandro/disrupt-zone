/** Склад готовых буферов: всё рисуется заранее в фоне, самое нужное — без очереди. */
import type { LoopId, SoundId } from '../contracts';
import { SOUNDS, SOUND_IDS } from './catalog';
import { LOOPS, LOOP_IDS } from './loops';
import { renderLoop, renderShot } from './render';

const PARALLEL = 3;
/** Долгий гул мест: готовим последним. */
const AMBIENT: ReadonlySet<LoopId> = new Set<LoopId>(['office', 'factory', 'dust']);
export const DEFAULT_VARS = 4;

/** Зерно зависит только от имени и номера вариации: звук одинаков у всех игроков. */
export const renderVariant = (id: SoundId, v: number) =>
  renderShot(id, SOUNDS[id], id.length * 131 + id.charCodeAt(id.length - 1) * 7 + v * 1009, SOUNDS[id].db, v);

interface Job { key: string; run(): Promise<void>; done: Promise<void>; finish(): void }

export class Bank {
  private jobs: Job[] = [];
  private byKey = new Map<string, Job>();
  private active = 0;
  private shots = new Map<SoundId, AudioBuffer[]>();
  private loops = new Map<LoopId, AudioBuffer>();

  /** Сначала по одной вариации каждого звука, потом струи, потом остальные вариации; долгий гул офиса — последним. */
  preload() {
    const vars = (id: SoundId) => SOUNDS[id].vars ?? DEFAULT_VARS;
    for (const id of SOUND_IDS) this.addShot(id, 0);
    for (const id of LOOP_IDS) if (!AMBIENT.has(id)) this.addLoop(id);
    for (let v = 1; v < 10; v++) for (const id of SOUND_IDS) if (v < vars(id)) this.addShot(id, v);
    for (const id of AMBIENT) this.addLoop(id);
  }

  /** Поставить отрисовку в очередь; повторный ключ возвращает ту же работу. */
  add(key: string, run: () => Promise<void>, urgent = false): Promise<void> {
    let job = this.byKey.get(key);
    if (!job) {
      let finish!: () => void;
      const done = new Promise<void>((res) => { finish = res; });
      job = { key, run, done, finish };
      this.byKey.set(key, job);
      if (urgent) this.jobs.unshift(job); else this.jobs.push(job);
    } else if (urgent) {
      const i = this.jobs.indexOf(job);
      if (i > 0) { this.jobs.splice(i, 1); this.jobs.unshift(job); }
    }
    this.pump();
    return job.done;
  }

  shot(id: SoundId): readonly AudioBuffer[] | undefined { return this.shots.get(id); }
  loop(id: LoopId): AudioBuffer | undefined { return this.loops.get(id); }
  needShot(id: SoundId): Promise<void> { return this.addShot(id, 0, true); }
  needLoop(id: LoopId): Promise<void> { return this.addLoop(id, true); }

  private addShot(id: SoundId, v: number, urgent = false) {
    return this.add(`shot:${id}:${v}`, async () => {
      const b = await renderVariant(id, v);
      const list = this.shots.get(id);
      if (list) list.push(b); else this.shots.set(id, [b]);
    }, urgent);
  }

  private addLoop(id: LoopId, urgent = false) {
    return this.add(`loop:${id}`, async () => {
      const d = LOOPS[id];
      this.loops.set(id, await renderLoop(id, d, id.length * 53 + 7, d.db, d.channels));
    }, urgent);
  }

  private pump() {
    while (this.active < PARALLEL && this.jobs.length) {
      const job = this.jobs.shift()!;
      this.active++;
      job.run()
        // фоновая работа, ждать её некому: сообщаем здесь, игра остаётся без одного звука
        .catch((e) => console.error(`AUDIO_RENDER_FAILED: не удалось приготовить «${job.key}»`, e))
        .finally(() => { this.active--; job.finish(); this.pump(); });
    }
  }
}
