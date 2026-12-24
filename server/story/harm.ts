/** Чем снаряды и удары мобов достают до людей: общий стык с MobSystem. */
import type { V3 } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import type { MobHit } from '../room/host';
import type { StoryHost } from './host';
import type { Unit } from './mobmove';

export interface Harm {
  readonly host: StoryHost;
  /** Кого можно бить в этот тик: живые и на ногах. */
  readonly squad: readonly Player[];
  /** Ранить игрока с поправкой на сложность, ярость и толпу. v — добавка к скорости, м/с. */
  hurt(p: Player, dmg: number, at: V3, v: V3, by: Unit | null): boolean;
  /** Моб по id: луч называют именем моба, иногда с хвостом «id:что-то». */
  unit(id: string): Unit | undefined;
  also(p: Player, what: 'slow' | 'blind' | 'tilt' | 'wet', by: string): void;
  /** Первый враг игроков на луче: по нему стреляет переманенная турель. */
  foeRay(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number, fat: number): MobHit | null;
  /** Взрыв моба задевает и других мобов. */
  splash(x: number, y: number, z: number, r: number, dmg: number, by: Unit | null): void;
}
