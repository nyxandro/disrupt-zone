/** Отряд со стороны прохождения: что о каждом помнит сервер сверх обычного тела. */
import type { ServerMessages, V3 } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import type { StoryHost } from './host';

/** Чем комната делится со сценой помимо общего. */
export interface StageHost extends StoryHost {
  readonly props: StoryHost['props'] & { reset(): void };
  announce(text: string, sub: string | undefined, kind: ServerMessages['announce']['kind']): void;
}

export class Member {
  // ── ранение ──
  down = false;
  /** Встанет сам: страховка одиночки. */
  auto = false;
  /** Насколько подняли, 0..1, и кто поднимает прямо сейчас. */
  help = 0;
  readonly helpers: Player[] = [];
  /** Последнее место, куда не страшно вернуть упавшего. */
  safe: V3 = [0, 0, 0];

  // ── руки ──
  /** Нажал E с прошлого тика. */
  press = false;
  /** Этим нажатием ещё ничего не сделано: кнопка сработает, даже если E зажали заранее. */
  charge = false;
  /** Что сейчас держит: id точки или help:<игрок>. */
  busy = '';
  /** id груза в руках. */
  cargo = '';

  /** Подобрал джетпак. */
  jet = false;
  /** Тик последнего нажатия: по нему видно, что человек отошёл от компьютера. */
  seen = 0;
  // ── для наград ──
  downs = 0; falls = 0; uses = 0;
}

export class Crew {
  private readonly members = new Map<string, Member>();
  of(p: Player): Member {
    let m = this.members.get(p.id);
    if (!m) { m = new Member(); this.members.set(p.id, m); }
    return m;
  }
  forget(id: string) { this.members.delete(id); }
}
