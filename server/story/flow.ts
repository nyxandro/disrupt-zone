/** Прогон сценариев: один yield — один тик. */
import { sec } from '../../shared/config';
import type { Flow } from './api';

export function* wait(seconds: number): Flow { for (let n = sec(seconds); n > 0; n--) yield; }

/** Ждём по своим шагам, а не по часам комнаты: пока идёт пролёт камеры, срок не тикает. */
export function* until(cond: () => boolean, seconds = Infinity): Flow {
  for (let n = seconds === Infinity ? Infinity : sec(seconds); n > 0 && !cond(); n--) yield;
}

/** Все вместе: до последнего или, если race, до первого. Недоигранные закрываются со своими finally. */
export function* together(flows: Flow[], race: boolean): Flow {
  const live = [...flows];
  try {
    while (live.length) {
      for (let i = 0; i < live.length;) {
        if (!live[i].next().done) { i++; continue; }
        live.splice(i, 1);
        if (race) return;
      }
      if (live.length) yield;
    }
  } finally { for (const f of live) f.return(); }
}

export interface Track { readonly flow: Flow; done: boolean; busy: boolean; stop: boolean }

/** Идущие рядом сценарии отрезка. Первым запускают главный. */
export class Flows {
  private tracks: Track[] = [];
  /** Кто сейчас выполняется. */
  now: Track | null = null;

  go(flow: Flow): Track {
    const t: Track = { flow, done: false, busy: false, stop: false };
    this.tracks.push(t);
    return t;
  }
  /** Остановить. Сам себя сценарий может остановить только после своего yield: генератор нельзя закрыть на ходу. */
  end(t: Track): void {
    if (t.done) return;
    t.stop = true;
    if (!t.busy) { t.done = true; t.flow.return(); }
  }
  /** Один тик для всех; only — только для одного: он показывает кино, остальные ждут. */
  step(only: Track | null): void {
    for (let i = 0; i < this.tracks.length; i++) {
      const t = this.tracks[i];
      if (t.done || (only && t !== only)) continue;
      this.now = t; t.busy = true;
      try { t.done = !!t.flow.next().done; } finally { this.now = null; t.busy = false; }
      if (t.stop) this.end(t);
    }
    if (this.tracks.some((t) => t.done)) this.tracks = this.tracks.filter((t) => !t.done);
  }
  clear(): void { for (const t of this.tracks) this.end(t); this.tracks = []; }
}
