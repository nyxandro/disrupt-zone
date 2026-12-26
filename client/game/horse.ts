/** Лошадь Дариолета, пока её гладят: ржание, фраза в пузыре и фырканье. Идёт по ходу перезарядки, отдельных событий для этого нет. */
import * as THREE from 'three';
import { HORSE_ID, horseLine } from '../../shared/phrases';
import type { V3 } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import { W, WEAPONS } from '../../shared/weapons';
import type { Arena } from './arena';
import type { Avatar } from './players';

/** Доли перезарядки: первое поглаживание и фырканье. До первой пистолет только подносят к себе. */
const PET = 0.12, SNORT = 0.84;
const SECONDS = (WEAPONS[W.DARIOLET].reload / 60) * (SNORT - PET);
/** 0 — не гладят, 1 — подносит, 2 — гладит, 3 — фыркнула. */
type Stage = 0 | 1 | 2 | 3;
const at = new THREE.Vector3();

export class HorseTalk {
  private readonly stage = new Map<string, Stage>();
  /** У кого над головой сейчас именно слова лошади, а не его собственные. */
  private readonly saying = new Set<string>();
  /** До какого времени боя над игроком висят его собственные слова. */
  private readonly busy = new Map<string, number>();
  /** Что лошадь сказала каждому в последний раз: подряд она не повторяется. */
  private readonly line = new Map<string, string>();
  private shown = false;

  constructor(private readonly a: Arena) {}

  /** Каждый кадр на каждого игрока, после обновления его аватара. src — откуда брать счётчик выстрелов: у себя — из предсказания. */
  follow(av: Avatar, src: Player, own: boolean): void {
    const { frame: f, p } = av, { ui, audio } = this.a.parts;
    const petting = f.alive && f.weapon === W.DARIOLET && f.reload >= 0;
    const was = this.stage.get(p.id) ?? 0, now: Stage = !petting ? 0 : f.reload < PET ? 1 : f.reload < SNORT ? 2 : 3;
    if (now === was) return;
    this.stage.set(p.id, now);
    const place: V3 | undefined = own ? undefined : [f.x, f.y + 1.3, f.z], vol = own ? 0.7 : 0.8;
    if (was === 0) this.line.set(p.id, horseLine(src.shots, this.line.get(p.id)));
    const line = this.line.get(p.id)!;
    if (own && was === 0) ui.bubble(HORSE_ID, line, p.team, WEAPONS[W.DARIOLET].reload / 60);
    if (now === 2) {
      audio.play('neigh', { at: place, vol });
      // Боты дедматча молчат: пятеро болтливых коней разом закрыли бы весь экран.
      // Собственные слова игрока важнее: пока их не дочитали, лошадь только ржёт.
      if (!own && (!p.bot || this.a.story) && this.a.t >= (this.busy.get(p.id) ?? 0)) { ui.bubble(p.id, line, p.team, SECONDS); this.saying.add(p.id); }
    } else if (was === 2) {
      if (now === 3) audio.play('snort', { at: place, vol });
      // Не догладил: лошадь обиженно замолкает.
      if (this.saying.delete(p.id)) ui.bubble(p.id, '', p.team, 0);
    }
  }
  /** Над игроком на столько секунд появились его собственные слова: лошади их не стереть и не перебить. */
  hush(id: string, seconds: number): void { this.saying.delete(id); this.busy.set(id, this.a.t + seconds); }

  /** Свой пузырь держится у морды; после обновления рук. inHands — пистолет вообще виден. */
  hold(inHands: boolean): void {
    const { ui, vm, renderer } = this.a.parts, { id, self } = this.a.session, on = inHands && this.stage.get(id) === 2;
    if (!on && !this.shown) return;
    this.shown = on;
    if (on) vm.muzzle(at).project(renderer.frontCamera);
    ui.nameplate(HORSE_ID, (at.x * 0.5 + 0.5) * innerWidth, (-at.y * 0.5 + 0.5) * innerHeight, 1, on, { name: '', team: self.team, hp: 0, ally: true, pee: 0, bot: false });
  }

  forget(id: string): void { this.stage.delete(id); this.saying.delete(id); this.busy.delete(id); this.line.delete(id); }
  dispose(): void { this.a.parts.ui.removeNameplate(HORSE_ID); }
}
