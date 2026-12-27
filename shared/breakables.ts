/**
 * Что из обстановки ломается, насколько оно крепкое и через какие этапы проходит. Одна таблица на дедматч и прохождение:
 * предметы уровней дописывают себя сами (registerBreakables). Чего здесь нет — от того летит только крошка по цвету модели.
 */
import type { LevelKey } from './maps/types';
import type { AnyProp, PropKind } from './props';

/** Из чего сделан: какие обломки, искры и звук. cloth — тряпки, feather — курица, ceramic — унитазы и горшки, sand — мешки с песком. */
export type Stuff = 'wood' | 'electronics' | 'glass' | 'plastic' | 'metal' | 'soft' | 'paper' | 'water' | 'stone' | 'plant' | 'ceramic' | 'cloth' | 'feather' | 'sand';

/**
 * Этап разрушения: 0 — цел, 1 — слетела мелочь и приоткрылись дверцы, 2 — отлетели дверцы, ящики и экраны, каркас треснул,
 * 3 — осталась половина каркаса, всё стоявшее сверху упало, 4 — предмета нет, место свободно.
 */
export type PropStage = 0 | 1 | 2 | 3 | 4;
export const GONE = 4;

export interface Breakable {
  /** Прочность. Для сравнения: пуля токеномёта — 13, Дариолет — 53, Рельса — 78, взрыв в упор — до 300. */
  hp: number;
  stuff: Stuff;
  /** Прикручен к полу или стене, держит опору или укрытие: теряет детали и крошится, но остов стоит всегда. */
  stays?: true;
  /** Механизм или опора прохождения: летит только крошка этого материала, вид не меняется никогда. */
  proof?: true;
}

/** Подвижное: разваливается до конца. */
export const movable = (stuff: Stuff, hp: number): Breakable => ({ hp, stuff });
/** Прикрученное: остов остаётся. */
export const fixed = (stuff: Stuff, hp: number): Breakable => ({ hp, stuff, stays: true });
/** Только крошка: прочность не считается. */
export const proof = (stuff: Stuff): Breakable => ({ hp: 1, stuff, stays: true, proof: true });

/** Доли прочности, ниже которых наступают этапы 1, 2 и 3; на нуле — 4. */
const STAGE_AT = [0.8, 0.55, 0.25] as const;
/** Мелочь прочнее первого числа проходит все этапы, между числами — два (треснула и нет её), слабее второго бьётся сразу. */
const SMALL = 60, TINY = 26;

/** Какой этап у предмета, когда от прочности осталось hp. Одна функция у сервера и у лаборатории. */
export function stageOf(d: Breakable, hp: number): PropStage {
  if (d.proof) return 0;
  if (hp <= 0) return d.stays ? 3 : GONE;
  const k = hp / d.hp;
  if (d.hp < SMALL && !d.stays) return d.hp <= TINY || k > 0.5 ? 0 : 2;
  return k > STAGE_AT[0] ? 0 : k > STAGE_AT[1] ? 1 : k > STAGE_AT[2] ? 2 : 3;
}

const b = movable, heavy = fixed;

/**
 * Мелочь и экраны — пара попаданий, мебель — от трети до целой обоймы, крупное — две обоймы.
 * Числа стартовые: вполовину от тех, что были при базуке, но не ниже 130. Окончательно подбираются прогоном .lab/wreck.mts.
 */
const BREAKABLES: Partial<Record<PropKind, Breakable>> = {
  // рабочие места
  desk: b('wood', 390), bossDesk: b('wood', 310), chair: b('plastic', 135), gamerChair: b('soft', 145), partition: b('soft', 380),
  monitor: b('electronics', 48), monitorDual: b('electronics', 72), laptopOpen: b('electronics', 39), deskClutter: b('paper', 39), paperStack: b('paper', 20), rubberDuck: b('plastic', 13),
  // кухня
  waterCooler: b('water', 120), coffeeMachine: b('electronics', 120), counter: b('wood', 230), fridge: b('metal', 350), microwave: b('electronics', 60),
  kitchenTable: b('wood', 140), barStool: b('metal', 80), vending: b('electronics', 450),
  // отдых
  sofa: b('soft', 280), beanbag: b('soft', 130), arcade: b('electronics', 210), pingpong: b('wood', 410), aquarium: b('water', 130),
  // переговорки
  meetingTable: b('wood', 280), whiteboard: b('plastic', 130), tv: b('electronics', 117),
  // серверная
  serverRack: b('electronics', 260), cableMess: proof('electronics'),
  // туалет
  toilet: b('ceramic', 130), urinal: b('ceramic', 110), sink: b('ceramic', 130), mirror: b('glass', 24),
  // прочее
  plant: b('plant', 140), bigPlant: b('plant', 145), shelf: b('wood', 270), printer: b('electronics', 130), boxStack: b('paper', 145), trashBin: b('plastic', 50),
  receptionDesk: b('wood', 380), goldenRobot: b('metal', 450), floorLamp: b('glass', 52), ceilingLamp: b('glass', 52),
  poster: b('paper', 78), posterWide: b('paper', 104), neonSign: b('glass', 78), clock: b('plastic', 39), extinguisher: b('metal', 40), ledTicker: b('electronics', 78),

  // завод: линия
  conveyor: heavy('metal', 450), conveyorEnd: heavy('metal', 400), roboArm: b('electronics', 130), press: heavy('metal', 700), cncMachine: heavy('electronics', 450), scanGate: heavy('electronics', 260),
  // агенты и роботы
  agentWorker: b('electronics', 65), chargePod: b('electronics', 300), deliveryBot: b('electronics', 78), drone: b('electronics', 26), bossHologram: b('electronics', 90),
  // склад
  palletBoxes: b('paper', 52), palletLow: b('paper', 52), forklift: b('metal', 450), barrelGroup: b('metal', 350), crateMetal: b('metal', 91), cableReel: b('wood', 143),
  rackTall: heavy('metal', 500), containerBlue: heavy('metal', 700),
  // инженерия
  ventUnit: b('metal', 350), generator: b('electronics', 400), controlDesk: b('electronics', 91), powerCabinet: b('electronics', 91), turnstile: b('metal', 91),
  highbayLamp: b('glass', 13), warningBeacon: b('glass', 13), factorySign: b('metal', 26), factoryPoster: b('paper', 26), kpiBoard: b('electronics', 39), timeClock: b('electronics', 40), bigFan: heavy('metal', 210),
  tank: heavy('metal', 700), pipeRun: heavy('metal', 500), pipesWall: heavy('metal', 400), craneHook: heavy('metal', 300),

  // песчаный город: ящики и укрытия
  woodCrate: b('wood', 130), woodCrateBig: b('wood', 130), dataCrate: b('electronics', 130), barrelRust: b('metal', 65), sandbags: b('sand', 130), scaffold: heavy('wood', 300),
  // техника
  oldCar: b('metal', 550), cyberPickup: b('metal', 650), dieselGen: b('electronics', 400), solarPanel: b('glass', 65), satDish: b('metal', 39),
  // базар
  gpuStall: b('wood', 104), clayPot: b('ceramic', 45), clayPots: b('ceramic', 65), rugStack: b('cloth', 130), stoneWell: heavy('stone', 550), camel: heavy('cloth', 400),
  palm: b('plant', 300), palmYoung: b('plant', 130), dryBush: b('plant', 13), chicken: b('feather', 13), bombDeploy: b('electronics', 50),
  // стены и верёвки
  wantedPoster: b('paper', 26), shutters: b('wood', 26), oldDoor: b('wood', 52), awning: b('cloth', 39), wallRug: b('cloth', 26), acUnit: b('electronics', 52), wallLantern: b('glass', 13), laundryLine: b('cloth', 40),
  siteArrow: proof('wood'), graffiti: proof('stone'), siteMark: proof('stone'), cableBundle: proof('electronics'),
};

const own = new Map<string, Breakable>();
/** Предметы уровня прохождения: ключи без приставки, как в registerProps. */
export function registerBreakables(level: LevelKey, defs: Record<string, Breakable>): void {
  for (const [k, d] of Object.entries(defs)) {
    if (!(d.hp > 0)) throw new Error(`BREAKABLE_HP_INVALID: у предмета «${level}:${k}» прочность ${d.hp}, а должна быть больше нуля`);
    own.set(`${level}:${k}`, d);
  }
}
export const breakable = (kind: AnyProp): Breakable | undefined => (Object.hasOwn(BREAKABLES, kind) ? BREAKABLES[kind as PropKind] : own.get(kind));
