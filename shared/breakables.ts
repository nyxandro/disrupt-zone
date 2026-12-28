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
  /**
   * До какой высоты, м от низа, предмет ещё виден на этапе 3 (low) и уже на этапе 2 (mid): до неё оседает и преграда,
   * иначе пули вязли бы в пустоте, а стоящего за обломками игра не рисовала бы. Без числа преграда остаётся в полный рост.
   * Мерка снята с моделей: .lab/pack/remains.mjs; изменилась модель — перемерить.
   */
  low?: number;
  mid?: number;
}

/** Подвижное: разваливается до конца. Два последних числа — до какой высоты виден остаток на этапах 3 и 2. */
export const movable = (stuff: Stuff, hp: number, low?: number, mid?: number): Breakable => ({ hp, stuff, low, mid });
/** Прикрученное: остов остаётся. */
export const fixed = (stuff: Stuff, hp: number, low?: number, mid?: number): Breakable => ({ hp, stuff, stays: true, low, mid });
/** Только крошка: прочность не считается. */
export const proof = (stuff: Stuff): Breakable => ({ hp: 1, stuff, stays: true, proof: true });

/** Доли прочности, ниже которых наступают этапы 1, 2 и 3; на нуле — 4. */
const STAGE_AT = [0.8, 0.55, 0.25] as const;
/** Мелочь прочнее первого числа проходит все этапы, между числами — два (треснула и нет её), слабее второго бьётся сразу: это одна пуля токеномёта. */
const SMALL = 60, TINY = 25;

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
 * Прочность офиса — в пулях токеномёта, по 13: мелочь и экраны — 2–3, растения и коробки — 5, стул — 10, мебель — 7–14, стойка ресепшена — 17.
 * Подобрано прогонами .lab/wreck-fit.mts: боты-мидлы разносят в офисе около 165 предметов за 10 минут (половину — в срывах между боями, server/bots/vandal.ts), крупное не исчезает с одного выстрела:
 * Рельса (78) и Дариолет (53 × wreck) всегда оставляют хотя бы один битый вид, поэтому у крупного — от 91.
 * Третье и четвёртое числа — высота остатка на этапах 3 и 2.
 */
const BREAKABLES: Partial<Record<PropKind, Breakable>> = {
  // рабочие места
  desk: b('wood', 182), bossDesk: b('wood', 208), chair: b('plastic', 130, 0.25), gamerChair: b('soft', 130, 0.2), partition: b('soft', 91, 0.6),
  monitor: b('electronics', 26), monitorDual: b('electronics', 39), laptopOpen: b('electronics', 26), deskClutter: b('paper', 26), paperStack: b('paper', 20), rubberDuck: b('plastic', 13),
  // кухня
  waterCooler: b('water', 65, 0.65, 0.95), coffeeMachine: b('electronics', 65, 0.3), counter: b('wood', 130, 0.8), fridge: b('metal', 182, 0.95), microwave: b('electronics', 39),
  kitchenTable: b('wood', 130, 0.1), barStool: b('metal', 39), vending: b('electronics', 156, 1.05),
  // отдых
  sofa: b('soft', 130, 0.4), beanbag: b('soft', 65, 0.25), arcade: b('electronics', 130, 1.1), pingpong: b('wood', 182), aquarium: b('water', 91, 0.65, 0.75),
  // переговорки
  meetingTable: b('wood', 182), whiteboard: b('plastic', 65), tv: b('electronics', 39),
  // серверная
  serverRack: b('electronics', 143, 1.25), cableMess: proof('electronics'),
  // туалет
  toilet: b('ceramic', 91), urinal: b('ceramic', 65), sink: b('ceramic', 91, 0.6), mirror: b('glass', 26),
  // прочее
  plant: b('plant', 65, 0.3, 0.35), bigPlant: b('plant', 65, 0.4), shelf: b('wood', 130, 1.5), printer: b('electronics', 91, 0.75), boxStack: b('paper', 65, 0.4, 0.45), trashBin: b('plastic', 50),
  receptionDesk: b('wood', 221, 0.95), goldenRobot: b('metal', 208, 0.5, 0.7), floorLamp: b('glass', 26), ceilingLamp: b('glass', 26),
  poster: b('paper', 26), posterWide: b('paper', 26), neonSign: b('glass', 39), clock: b('plastic', 26), extinguisher: b('metal', 40), ledTicker: b('electronics', 39),

  /*
   * Завод и пески — те же ступени, что в офисе: лампа, куст и курица — 1 пуля, бумага и тряпки — 2, мелкая техника, бочка и горшки — 3, ящик, коробки, мешки, щит и робот — 5
   * (по этапу почти на каждую пулю), крупное — 6–8, генератор — 10, погрузчик и машины — 14–18. Прикрученное стоит вечно: обшивка начинает слетать с 3–5 пуль, до скелета — 8–16.
   * Мидлы за 10 минут: завод около 145 разлётов, пески около 205. В самом бою — лишь полсотни: девять пуль из десяти там летят в стены и пол, остальное боты крушат нарочно.
   */
  // завод: линия
  conveyor: heavy('metal', 195, 0.55, 0.55), conveyorEnd: heavy('metal', 182), roboArm: b('electronics', 65, 0.6), press: heavy('metal', 260), cncMachine: heavy('electronics', 208), scanGate: heavy('electronics', 130),
  // агенты и роботы
  agentWorker: b('electronics', 65, 0.75, 1.2), chargePod: b('electronics', 104, 1.6), deliveryBot: b('electronics', 65, 0.25, 0.25), drone: b('electronics', 26), bossHologram: b('electronics', 65),
  // склад
  palletBoxes: b('paper', 65, 0.6, 0.8), palletLow: b('paper', 65, 0.55), forklift: b('metal', 182, 0.8, 0.9), barrel: b('metal', 39), barrelGroup: b('metal', 91, 0.55), crateMetal: b('metal', 65, 0.95), cableReel: b('wood', 65, 0.75),
  rackTall: heavy('metal', 195), containerBlue: heavy('metal', 260),
  // инженерия
  ventUnit: b('metal', 78), generator: b('electronics', 130, 0.7, 1.3), controlDesk: b('electronics', 65), powerCabinet: b('electronics', 65, 1.4), turnstile: b('metal', 65, 0.85),
  highbayLamp: b('glass', 13), warningBeacon: b('glass', 13), factorySign: b('metal', 26), factoryPoster: b('paper', 26), kpiBoard: b('electronics', 39), timeClock: b('electronics', 39), bigFan: heavy('metal', 104),
  tank: heavy('metal', 260), pipeRun: heavy('metal', 182), pipesWall: heavy('metal', 130), craneHook: heavy('metal', 78),

  // песчаный город: ящики и укрытия
  woodCrate: b('wood', 65, 0.95), woodCrateBig: b('wood', 78, 1.1), dataCrate: b('electronics', 78, 1.1), barrelRust: b('metal', 39), sandbags: b('sand', 65, 0.45, 0.45), scaffold: heavy('wood', 156),
  // техника
  oldCar: b('metal', 208, 0.95), cyberPickup: b('metal', 234, 0.75, 1.15), dieselGen: b('electronics', 130, 1, 1), solarPanel: b('glass', 39), satDish: b('metal', 26),
  // базар
  gpuStall: b('wood', 78, 0.9, 1.15), clayPot: b('ceramic', 26), clayPots: b('ceramic', 39), rugStack: b('cloth', 78, 0.4, 0.4), stoneWell: heavy('stone', 234), camel: heavy('cloth', 156),
  palm: b('plant', 78, 0.6, 1.95), palmYoung: b('plant', 65), dryBush: b('sand', 13), chicken: b('feather', 13), bombDeploy: b('electronics', 52),
  // стены и верёвки
  wantedPoster: b('paper', 26), siteArrow: b('wood', 26), shutters: b('wood', 26), oldDoor: b('wood', 65), awning: b('cloth', 26), wallRug: b('cloth', 26), acUnit: b('electronics', 39), wallLantern: b('glass', 13), laundryLine: b('cloth', 26),
  graffiti: proof('stone'), siteMark: proof('stone'), cableBundle: proof('electronics'),
};

const own = new Map<string, Breakable>();
/** Предметы уровня прохождения: ключи без приставки, как в registerProps. */
export function registerBreakables(level: LevelKey, defs: Record<string, Breakable>): void {
  for (const [k, d] of Object.entries(defs)) {
    if (!(d.hp > 0)) throw new Error(`BREAKABLE_HP_INVALID: у предмета «${level}:${k}» прочность ${d.hp}, а должна быть больше нуля`);
    own.set(`${level}:${k}`, d);
  }
}
/** До какой высоты от низа предмета доходит преграда на этом этапе; Infinity — в полный рост. */
export const standing = (d: Breakable | undefined, stage: PropStage): number => (stage === 3 ? d?.low : stage === 2 ? d?.mid : undefined) ?? Infinity;
export const breakable = (kind: AnyProp): Breakable | undefined => (Object.hasOwn(BREAKABLES, kind) ? BREAKABLES[kind as PropKind] : own.get(kind));
