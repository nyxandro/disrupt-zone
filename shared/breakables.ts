/** Что из обстановки ломается и насколько это крепкое. Чего здесь нет — то не ломается вовсе. */
import type { LevelKey } from './maps/types';
import type { AnyProp, PropKind } from './props';

/** Из чего сделан: какие обломки, искры и звук. cloth — тряпки, feather — курица, ceramic — унитазы и горшки, sand — мешки с песком. */
export type Stuff = 'wood' | 'electronics' | 'glass' | 'plastic' | 'metal' | 'soft' | 'paper' | 'water' | 'stone' | 'plant' | 'ceramic' | 'cloth' | 'feather' | 'sand';

export interface Breakable {
  /** Прочность. На половине предмет выглядит побитым, на нуле разлетается. Для сравнения: пуля токеномёта — 13, рельса — 78, взрыв в упор — до 300. */
  hp: number;
  stuff: Stuff;
  /** Слишком тяжёлый: выглядит побитым, но с места не денется. */
  stays?: true;
}

const b = (stuff: Stuff, hp: number): Breakable => ({ hp, stuff });
const heavy = (stuff: Stuff, hp: number): Breakable => ({ hp, stuff, stays: true });

/**
 * Мелочь и экраны — пара попаданий, мебель — сосредоточенный огонь или взрыв, укрытия — полмагазина команды.
 * Числа подобраны прогоном десятиминутных боёв ботов 5 на 5: за бой разбивается около 44 % ломаемого в офисе и около четверти
 * на заводе и в песках — там больше углов, куда бой не заходит, и дальше снижать прочность бесполезно.
 */
const BREAKABLES: Partial<Record<PropKind, Breakable>> = {
  // рабочие места
  desk: b('wood', 780), bossDesk: b('wood', 620), chair: b('plastic', 270), gamerChair: b('soft', 290), partition: b('soft', 760),
  monitor: b('electronics', 48), monitorDual: b('electronics', 72), laptopOpen: b('electronics', 39), deskClutter: b('paper', 39), paperStack: b('paper', 20), rubberDuck: b('plastic', 13),
  // кухня
  waterCooler: b('water', 120), coffeeMachine: b('electronics', 120), counter: b('wood', 460), fridge: heavy('metal', 700), microwave: b('electronics', 60),
  kitchenTable: b('wood', 280), barStool: b('wood', 80), vending: b('electronics', 900),
  // отдых
  sofa: b('soft', 560), beanbag: b('soft', 210), arcade: b('electronics', 420), pingpong: b('wood', 820), aquarium: b('water', 210),
  // переговорки
  meetingTable: b('wood', 560), whiteboard: b('plastic', 260), tv: b('electronics', 117),
  // серверная
  serverRack: heavy('electronics', 520),
  // туалет
  toilet: b('ceramic', 190), urinal: b('ceramic', 110), sink: b('ceramic', 200), mirror: b('glass', 24),
  // прочее
  plant: b('plant', 140), bigPlant: b('plant', 290), shelf: b('wood', 540), printer: b('electronics', 260), boxStack: b('paper', 290), trashBin: b('plastic', 50),
  receptionDesk: b('wood', 760), goldenRobot: heavy('metal', 900), floorLamp: b('glass', 52), ceilingLamp: b('glass', 52),
  poster: b('paper', 78), posterWide: b('paper', 104), neonSign: b('glass', 78), clock: b('plastic', 39), extinguisher: b('metal', 40), ledTicker: b('electronics', 78),

  // завод: линия
  conveyor: heavy('metal', 900), conveyorEnd: heavy('metal', 800), roboArm: b('electronics', 210), press: heavy('metal', 1400), cncMachine: heavy('electronics', 900), scanGate: heavy('electronics', 520),
  // агенты и роботы
  agentWorker: b('electronics', 65), chargePod: heavy('electronics', 600), deliveryBot: b('electronics', 78), drone: b('electronics', 26), bossHologram: b('electronics', 90),
  // склад
  palletBoxes: b('paper', 52), palletLow: b('paper', 52), forklift: heavy('metal', 900), barrelGroup: heavy('metal', 700), crateMetal: b('metal', 91), cableReel: b('wood', 143),
  // инженерия
  ventUnit: heavy('metal', 700), generator: heavy('electronics', 800), controlDesk: b('electronics', 91), powerCabinet: b('electronics', 91), turnstile: b('metal', 91),
  highbayLamp: b('glass', 13), warningBeacon: b('glass', 13), factorySign: b('metal', 26), factoryPoster: b('paper', 26), kpiBoard: b('electronics', 39), timeClock: b('electronics', 40), bigFan: heavy('metal', 420),

  // песчаный город: ящики и укрытия
  woodCrate: b('wood', 156), woodCrateBig: b('wood', 234), dataCrate: b('electronics', 169), barrelRust: b('metal', 65), sandbags: b('sand', 182),
  // техника
  oldCar: heavy('metal', 1100), cyberPickup: heavy('metal', 1300), dieselGen: heavy('electronics', 800), solarPanel: b('glass', 65), satDish: b('metal', 39),
  // базар
  gpuStall: b('wood', 104), clayPot: b('ceramic', 45), clayPots: b('ceramic', 65), rugStack: b('cloth', 220), stoneWell: heavy('stone', 1100),
  palmYoung: b('plant', 180), dryBush: b('plant', 13), chicken: b('feather', 13), bombDeploy: b('electronics', 50),
  // стены и верёвки
  wantedPoster: b('paper', 26), shutters: b('wood', 26), oldDoor: b('wood', 52), awning: b('cloth', 39), wallRug: b('cloth', 26), acUnit: b('electronics', 52), wallLantern: b('glass', 13), laundryLine: b('cloth', 40),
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
