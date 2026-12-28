/**
 * Договорённости между частями клиента. Каждая часть живёт в своей папке
 * и общается с остальными только через эти типы.
 */
import type * as THREE from 'three';
import type { PropStage } from '../shared/breakables';
import type { HeroId } from '../shared/heroes';
import type { LevelKey, MapDef, PickupKind, PropPlacement } from '../shared/maps/types';
import type { AnyProp } from '../shared/props';
import type { Award, ChatMsg, RoomMeta, V3 } from '../shared/protocol';
import type { World } from '../shared/sim/world';
import type { ProjectileKind } from '../shared/sim/projectile';
import type { TeamId } from '../shared/config';
import type { StoryResult } from '../shared/protocol';
import type { SpeakerKey } from '../shared/story/speakers';
import type { BlockMesh } from './world/blocks';
import type { StoryHud } from './story/contracts';

export type Quality = 'low' | 'medium' | 'high';

// ───────────────────────── Предметы: client/world/props ─────────────────────────

/**
 * buildProp(kind, variant): неподвижные меши мир сам склеит по материалам.
 * Всё, что шевелится или меняет материал на ходу, помечается userData.dynamic = true и обновляется через update.
 */
export interface PropVisual { object: THREE.Object3D; update?(dt: number, t: number): void }
export type BuildProp = (kind: AnyProp, variant: number, placement?: PropPlacement) => PropVisual;

// ───────────────────────── Мир: client/world ─────────────────────────

export interface WorldView {
  group: THREE.Group;
  /** Стены на месте. Пока свет на них считается в фоновом потоке, мир стоит без стен. */
  readonly ready: Promise<void>;
  /** Фоновый гул этого места. */
  readonly ambience: LoopId;
  /** Направление на солнце. */
  readonly sun: THREE.Vector3;
  update(dt: number, t: number, camera: THREE.Camera): void;
  breakGlass(index: number): void;
  /** Предмет карты на этапе разрушения (shared/breakables.ts): 0 — цел, 4 — исчез. */
  setProp(index: number, stage: PropStage): void;
  resetGlass(broken: ReadonlySet<number>): void;
  /** Размять раскол мебели до боя, по одному предмету за вызов; false — готово. */
  limber(): boolean;
  setPickup(index: number, kind: PickupKind, x: number, y: number, z: number, active: boolean): void;
  setQuality(q: Quality): void;
  /** Облегчённый режим для слабого компьютера: без пылинок и лучей, тени реже. Включается на ходу, шейдеры те же. */
  setLight(on: boolean): void;
  dispose(): void;
}
/** walls — стены, посчитанные заранее в фоновом потоке (bakeWalls из client/world); без них считаются на месте. */
export type CreateWorldView = (map: MapDef, world: World, scene: THREE.Scene, quality: Quality, walls?: Promise<BlockMesh[]>) => WorldView;

// ───────────────────────── Герои: client/characters ─────────────────────────

/**
 * Суставы. Каждый — Object3D, поворот которого двигает всё, что ниже. Исходная поза: стоит прямо, руки вниз,
 * лицом в -Z (как камера), ноги на y=0, рост около 1.8. В исходной позе у всех суставов нулевые повороты.
 * hips → spine → chest → neck → head; chest → shoulderL/R → elbowL/R → handL/R; hips → hipL/R → kneeL/R → footL/R.
 * L — левая сторона самого героя, то есть -X. Локти сгибаются положительным rotation.x, колени — отрицательным.
 */
export type JointName =
  | 'hips' | 'spine' | 'chest' | 'neck' | 'head'
  | 'shoulderL' | 'elbowL' | 'handL' | 'shoulderR' | 'elbowR' | 'handR'
  | 'hipL' | 'kneeL' | 'footL' | 'hipR' | 'kneeR' | 'footR';

export type Expression = 'idle' | 'angry' | 'smug' | 'pain' | 'laugh' | 'shock' | 'cry' | 'dead' | 'disgust';

export interface HeroRig {
  /** Корень: стоит в точке ног, вращается по yaw. */
  root: THREE.Group;
  joints: Record<JointName, THREE.Object3D>;
  /** Исходные смещения суставов от родителя; анимация прибавляет к ним, а не затирает. */
  rest: Record<JointName, THREE.Vector3>;
  /** Точка хвата в правой ладони: -Z вперёд вдоль ствола, +Y вверх. */
  gripR: THREE.Object3D;
  gripL: THREE.Object3D;
  /** Откуда льётся струя: спереди таза, поверх одежды. */
  hose: THREE.Object3D;
  /** Для контура в прохождении: тело с косточками и две его сетки, подробная и дальняя; null — ещё не готова. */
  shell: { body: THREE.SkinnedMesh; near(): THREE.BufferGeometry | null; far(): THREE.BufferGeometry | null };
  setExpression(e: Expression): void;
  /** Моргание, вентиляторы, антенны, уши, хвосты, болтающиеся детали. */
  update(dt: number, t: number, speed: number): void;
  /** 0..1: жёлтые потёки и блеск воды поверх материалов. */
  setSoak(pee: number, wet: number): void;
  /** Белая вспышка при попадании, 0..1. */
  setFlash(k: number): void;
  /** Рот открывается под речь, 0..1. */
  setMouth(k: number): void;
  /** Полупрозрачность неуязвимости. */
  setGhost(on: boolean): void;
  dispose(): void;
}
/** buildHero(hero, team): цвет команды — повязка, ободок, светящиеся детали. */
export type BuildHero = (hero: HeroId, team: TeamId) => HeroRig;

/** Снимок игрока на текущий кадр, уже сглаженный. */
export interface CharacterFrame {
  x: number; y: number; z: number;
  yaw: number; pitch: number;
  vx: number; vy: number; vz: number;
  grounded: boolean; crouch: boolean; alive: boolean;
  weapon: number;
  firing: boolean; peeing: boolean; zoom: boolean;
  /** 0..1 ход перезарядки или доставания, -1 — не идёт. */
  reload: number; draw: number;
  /** Номер насмешки и секунды от её начала. */
  taunt: number; tauntTime: number;
  pee: number; wet: number; tilt: boolean; blind: boolean; boost: boolean; slow: boolean; shield: boolean;
  /** Идёт отсчёт или показ на витрине меню. */
  frozen: boolean;
}

export type CharacterEvent =
  | { k: 'shot' } | { k: 'swing'; heavy: boolean } | { k: 'throw' }
  | { k: 'hurt'; dir: V3; head: boolean; strong: boolean } | { k: 'jump' } | { k: 'land'; speed: number }
  | { k: 'soaked' } | { k: 'spawn' } | { k: 'kill' } | { k: 'talk'; seconds: number };

export interface CharacterView {
  rig: HeroRig;
  hero: HeroId; team: TeamId;
  /** Пока alive=false, позу не трогает: суставами управляет физика падения. */
  update(dt: number, t: number, f: CharacterFrame): void;
  play(e: CharacterEvent): void;
  /** Громкость настоящего голоса игрока, 0..1: звать каждый кадр, пока он говорит. Рот сам берёт сильнейшее из голоса, слов и мимики. */
  voice(level: number): void;
  /** Мировые точки дула и макушки. */
  muzzle(out: THREE.Vector3): THREE.Vector3;
  headTop(out: THREE.Vector3): THREE.Vector3;
  hose(out: THREE.Vector3): THREE.Vector3;
  dispose(): void;
}
export type CreateCharacter = (hero: HeroId, team: TeamId) => CharacterView;

// ───────────────────────── Оружие: client/weapons ─────────────────────────

/** Начало координат — рукоять (точка хвата), ствол смотрит в -Z, верх +Y. Размеры настоящие, в метрах. */
export interface WeaponModel {
  root: THREE.Group;
  muzzle: THREE.Object3D;
  /** Куда ложится левая рука; у одноручного — null. */
  foregrip: THREE.Object3D | null;
  /** Подвижные части для анимаций: магазин, барабан, крышка, вентиляторы, бутыль. */
  parts: Record<string, THREE.Object3D>;
  update(dt: number, t: number, s: { firing: boolean; ammo: number; mag: number; heat: number; reload: number }): void;
  dispose(): void;
}
export type BuildWeaponModel = (weapon: number, team: TeamId) => WeaponModel;
/** Модели брошенного и летящего: кружка, капча-граната, снаряд. */
export type BuildProjectileModel = (kind: ProjectileKind) => { object: THREE.Object3D; update?(dt: number, t: number): void };

export interface ViewModelFrame {
  weapon: number; ammo: number; mag: number;
  speed: number; grounded: boolean; crouch: boolean; sprint: boolean; zoom: boolean;
  firing: boolean; peeing: boolean;
  reload: number; draw: number;
  /** Скорость поворота камеры, рад/с, для инерции оружия. */
  turnX: number; turnY: number;
  vy: number; wet: number; pee: number; tilt: boolean; boost: boolean;
  taunt: number; frozen: boolean;
}
export type ViewModelEvent =
  | { k: 'shot'; kick: number } | { k: 'meleeImpact' }
  /** Удар оружием weapon: событие приходит раньше кадра, где оно уже в руках. quick — по V, прямо из-под ствола и без доставания. */
  | { k: 'swing'; weapon: number; quick: boolean; heavy: boolean; left: boolean }
  | { k: 'throw'; what: 'mug' | 'captcha' } | { k: 'dry' } | { k: 'land'; speed: number } | { k: 'hurt' } | { k: 'inspect' } | { k: 'soaked' };

/** Руки и оружие от первого лица. group кладётся в камеру: локальный -Z вперёд. */
export interface ViewModel {
  group: THREE.Group;
  setHero(hero: HeroId, team: TeamId): void;
  update(dt: number, t: number, f: ViewModelFrame): void;
  play(e: ViewModelEvent): void;
  /** Мировая точка дула для трассеров. */
  muzzle(out: THREE.Vector3): THREE.Vector3;
}
export type CreateViewModel = () => ViewModel;

// ───────────────────────── Эффекты: client/fx ─────────────────────────

/** Из стены выломало куски: bits — чем она крошится (client/fx/chips.ts), power: 1 — сильная пуля, 2 — скол, 3 — яма. */
export interface Rubble { bits: string; extra?: string; colors: readonly string[]; p: V3; n: V3; power: 1 | 2 | 3; /** Ронять ли настоящие куски: на слабых настройках хватает частиц и грохота. */ chunks: boolean }

export interface Fx {
  /** Перенести эффекты на другую арену: следы и частицы прежней убираются. */
  setWorld(world: World): void;
  update(dt: number, t: number, camera: THREE.PerspectiveCamera): void;
  /** Трассер и вспышка у дула. own — стреляем мы сами (вспышка крупнее и ближе). */
  muzzle(weapon: number, from: THREE.Vector3, dir: THREE.Vector3, own: boolean): void;
  tracer(weapon: number, from: THREE.Vector3, to: THREE.Vector3): void;
  /** Попадание в мир: искры, пыль, след на стене. */
  impact(weapon: number, p: V3, n: V3): void;
  /** Попадание в игрока: мультяшные звёздочки, байты, перья — не кровь. */
  hit(weapon: number, p: V3, dir: V3, head: boolean, killed: boolean): void;
  /** Струя: вызывается каждый кадр, пока льётся. */
  stream(kind: 'water' | 'pee', from: THREE.Vector3, dir: THREE.Vector3, dt: number): void;
  explosion(kind: ProjectileKind, p: V3, n: V3): void;
  /** Хвост за летящим снарядом, каждый кадр. */
  trail(kind: ProjectileKind, p: THREE.Vector3, dt: number): void;
  glass(p: V3, d: V3, size: [number, number, number]): void;
  /** Кто роняет настоящие куски стены и гремит ими; без него выбоины молчат. */
  onRubble: ((r: Rubble) => void) | null;
  /** Стереть следы внутри габарита: деталь, на которой они были, отлетела. */
  wipe(min: V3, max: V3): void;
  /** Стены снова целые: новый бой или повтор отрезка. */
  mend(): void;
  /** Мелкая постоянная живость вокруг героя: пар тильта, капли, мухи, искры бодрости. Каждый кадр. */
  aura(kind: 'tilt' | 'wet' | 'pee' | 'boost' | 'blind' | 'shield', p: THREE.Vector3, dt: number): void;
  /** Всплеск при возрождении, подборе, победе. */
  burst(kind: 'spawn' | 'pickup' | 'confetti' | 'soaked' | 'keys' | 'land', p: THREE.Vector3, color?: string): void;
  /** Всплывающая цифра урона. */
  damageNumber(p: V3, dmg: number, head: boolean): void;
  setQuality(q: Quality): void;
  /** Облегчённый режим для слабого компьютера: частиц столько, сколько на «Низком». */
  setLight(on: boolean): void;
  clear(): void;
}
export type CreateFx = (scene: THREE.Scene, world: World, quality: Quality) => Fx;

/** Мокрое стекло видеокарты (client/game/wetglass.ts): преломляет кадр и рисует на нём капли-линзы. */
export interface DropGlass {
  /** По восемь чисел на каплю: место (доли экрана, вверх), радиус в высотах экрана, видимость; растяжение вширь и ввысь, поворот, номер формы. */
  readonly list: Float32Array;
  /** Сколько капель записано в list. */
  drops(n: number): void;
}
/** Эффекты на стекле экрана: DOM/canvas поверх игры. */
export interface ScreenFx {
  /** k — сила 0..1. Уровни задаются каждый кадр и сами плавно гаснут. */
  /** soak — насколько залит водой экран (не путать с намоканием); glass — null на слабом компьютере: вода не искажает картинку, зато капли и пелена гуще. */
  update(dt: number, s: { pee: number; soak: number; glass: DropGlass | null; hp: number; tilt: boolean; boost: boolean; dead: boolean; zoom: number }): void;
  /** Свежие брызги на экран. */
  splash(kind: 'pee' | 'coffee', power: number): void;
  /** Капча во весь экран: «выберите все квадраты с…». Живёт seconds, клики по квадратам её не снимают, а дразнят. */
  captcha(seconds: number): void;
  /** Красная засветка со стороны удара; angle — угол относительно взгляда, 0 — спереди, по часовой. */
  hurt(angle: number, dmg: number): void;
  /** Попала струя воды: бело-голубой всплеск с той же стороны вместо красного. */
  douse(angle: number): void;
  hitmarker(head: boolean, kill: boolean): void;
  /** Подготовить слои воды в первые кадры боя, пока их не видно: иначе первое обливание дало бы рывок. */
  rehearse(): void;
  clear(): void;
}
export type CreateScreenFx = (root: HTMLElement) => ScreenFx;

// ───────────────────────── Физика падений и обломков: client/physics ─────────────────────────

export type DebrisKind = 'key' | 'glass' | 'paper' | 'mugShard' | 'token' | 'bolt' | 'hat';
export interface Physics {
  /** Пересобрать неподвижные препятствия под другую арену. */
  setWorld(world: World): void;
  update(dt: number): void;
  /** Тряпичная кукла: захватывает суставы героя и двигает их до release. */
  ragdoll(id: string, rig: HeroRig, velocity: V3, impulse: V3): void;
  release(id: string): void;
  debris(kind: DebrisKind, p: V3, velocity: V3, count: number): void;
  /** Толчок всего лежащего вокруг точки. */
  blast(p: V3, radius: number, power: number): void;
  clear(): void;
}
export type CreatePhysics = (scene: THREE.Scene, world: World) => Promise<Physics>;

// ───────────────────────── Звук: client/audio ─────────────────────────

export type SoundId =
  | 'shot0' | 'shot1' | 'shot2' | 'shot3' | 'shot6' | 'neigh' | 'snort' | 'swing' | 'swingHeavy' | 'hitKeyboard' | 'dry'
  | 'reloadStart' | 'reloadEnd' | 'draw' | 'throw' | 'explosion' | 'mugBreak' | 'captcha' | 'glass'
  | 'impactWall' | 'hitmarker' | 'headshot' | 'killConfirm' | 'hurt' | 'death' | 'respawn'
  | 'jump' | 'land' | 'step' | 'splat' | 'soaked' | 'slip'
  | 'pickup' | 'eat' | 'drink' | 'laugh' | 'clap' | 'sad' | 'tilt'
  | 'uiHover' | 'uiClick' | 'uiBack' | 'join' | 'chat' | 'countdown' | 'go' | 'win' | 'lose' | 'streak'
  | StorySound | CrumbSound;
/** Удар по поверхности: у каждого материала свой; crumble — отвалился кусок, quack — резиновая уточка. */
export type CrumbSound = 'hitTile' | 'hitPlaster' | 'hitStone' | 'hitWood' | 'hitMetal' | 'hitGold' | 'hitElectro' | 'hitIce' | 'hitEarth' | 'hitCloth' | 'hitPixel' | 'hitPlastic' | 'crumble' | 'quack';
/** Прохождение: мобы и боссы, потом механизмы. mobHit — попал по мобу, shieldHit — в щит; useTick — шаг удержания кнопки. */
export type StorySound =
  | 'mobSpawn' | 'mobHatch' | 'mobWhistle' | 'meow' | 'mobHit' | 'mobCrit' | 'shieldHit' | 'shieldBreak' | 'mobDie' | 'bugBite' | 'virusHop' | 'virusSplit'
  | 'botShot' | 'turretShot' | 'trollShot' | 'spam' | 'stamp' | 'coin' | 'bomb' | 'yell' | 'charge'
  | 'bossRoar' | 'bossHit' | 'bossDie' | 'slam' | 'shock' | 'laser'
  | 'gate' | 'lever' | 'useTick' | 'useDone' | 'lift' | 'launch' | 'railOn' | 'railOff' | 'jetOn'
  | 'alarm' | 'checkpoint' | 'goal' | 'down' | 'revive' | 'ammo' | 'propHit' | 'propBreak' | 'sparks';
export type LoopId = 'water' | 'pee' | 'token' | 'office' | 'factory' | 'dust' | 'jet' | 'ride' | 'wind' | 'machine' | `story:${LevelKey}`;

export interface AudioEngine {
  /** Браузер разрешает звук только после первого клика. */
  unlock(): void;
  listener(p: THREE.Vector3, forward: THREE.Vector3): void;
  /** Без at звук играет «в голове». */
  play(id: SoundId, opt?: { at?: V3; vol?: number; pitch?: number }): void;
  /** Длящийся звук: вызывать каждый кадр, пока нужен; сам гаснет, когда перестали. key различает источники. */
  loop(id: LoopId, key: string, opt?: { at?: V3; vol?: number; pitch?: number }): void;
  /** Реплика персонажа прохождения (shared/story/speakers.ts); возвращает длину в секундах. */
  speak(who: SpeakerKey, text: string): number;
  /** Выкрик босса в бою, его же голосом: без позывного и не поверх того, кто уже говорит. */
  shout(who: SpeakerKey, text: string): void;
  music(mode: MusicMode): void;
  /** Тема уровня: ею играют explore, fight и boss в прохождении; null — обычная музыка дедматча. */
  theme(level: LevelKey | null): void;
  setVolume(v: { master: number; music: number; voice: number }): void;
  /** Куда звучат живые голоса игроков (client/voice): слушаются только общей громкости. До первого щелчка — null. */
  people(): { ctx: AudioContext; out: AudioNode } | null;
  /** Кто-то говорит в эфире: музыка тише, пока не скажут false. Можно звать каждый кадр. */
  yieldMusic(on: boolean): void;
  update(dt: number): void;
}
/** explore — спокойные участки прохождения, boss — битва с боссом, won — уровень пройден. */
export type MusicMode = 'menu' | 'fight' | 'end' | 'off' | 'explore' | 'boss' | 'won';
export type CreateAudio = () => AudioEngine;

// ───────────────────────── Интерфейс: client/ui ─────────────────────────

export interface Settings {
  sensitivity: number; fov: number; quality: Quality;
  master: number; music: number; voice: number;
  /** Голосовая связь: включена ли, усиление своего микрофона 0..2 и громкость людей 0..1. Поле voice выше — про голоса в истории. */
  talk: boolean; mic: number; people: number;
  invertY: boolean; showFps: boolean;
  /** Разворачивать бой на весь экран: во вкладке только так Ctrl+W её не закроет. В приложении — разворачивать всю игру. */
  fullscreen: boolean;
}

export interface RoomRow extends RoomMeta { roomId: string; clients: number; maxClients: number }

export interface PlayerRow {
  id: string; name: string; hero: number; team: number; bot: boolean; alive: boolean; self: boolean; host: boolean;
  kills: number; deaths: number; assists: number; peed: number; mocked: number; damage: number; revived: number; ping: number;
}

/** Всё, что нужно интерфейсу боя, раз в кадр. Обновлять DOM только при изменении значений. */
export interface HudFrame {
  phase: string; secondsLeft: number; scoreA: number; scoreB: number; scoreLimit: number; myTeam: number;
  alive: boolean; hp: number; respawnIn: number;
  /** Набор режима по клавишам; ammo — в стволе, spare — в запасе. */
  kit: readonly number[];
  weapon: number; ammo: number; mag: number; spare: number; reload: number;
  bladder: number; mugCd: number; captchaCd: number;
  pee: number; wet: number; tilt: number; blind: number; boost: number; slow: number;
  streak: number; zoom: boolean; spread: number;
  /** sharp — чёткость картинки, 0..1: меньше единицы, когда её снизило автокачество. */
  fps: number; sharp: number; ping: number; players: PlayerRow[]; roomTitle: string; isHost: boolean; bots: boolean; botLevel: number;
  /** id арены: на ожидании и паузе показываем её название. */
  map: string;
  /** Кого видим под прицелом: ник и команда. */
  aimName: string; aimTeam: number;
  /** Под прицелом враг прохождения: прицел краснеет, но подписи нет — кто враг, видно по контуру. */
  aimFoe: boolean;
}

/** Живые голоса игроков, раз в кадр. */
export interface VoiceHud {
  /** Кто говорит прямо сейчас, кроме нас, в порядке, в котором начали; level — громкость 0..1. */
  talkers: { id: string; name: string; hero: number; team: number; level: number }[];
  /** Наш эфир: silent — сколько секунд микрофон ничего не ловит, heard — сервер подтверждает, что нас пересылает. */
  self: { onAir: boolean; level: number; silent: number; heard: boolean };
}
/** Почему голоса не будет: код и текст, который можно показать игроку. */
export interface VoiceTrouble { code: string; message: string }

/** Что интерфейс просит сделать. Ошибка из промиса показывается игроку понятным текстом. */
/** Личные успехи в прохождении: хранятся в браузере игрока. */
export type StoryProgress = Partial<Record<LevelKey, { stars: number; best: number; hard: number }>>;

/** Что браузер разрешает делать с окном игры и что сейчас. */
export interface WindowState { canFull: boolean; full: boolean; canInstall: boolean }

export interface UiActions {
  /** Зайти к людям; false — открытых комнат нет, пора предложить создать свою. */
  quickPlay(): Promise<boolean>;
  createRoom(o: { title: string; map: string; bots: boolean; botLevel: number }): Promise<void>;
  joinRoom(roomId: string): Promise<void>;
  /** Открыть комнату прохождения: уровень, сложность 0..2 и нужны ли боты-напарники. */
  createStory(o: { level: LevelKey; hard: number; bots: boolean }): Promise<void>;
  /** Экран итогов уровня: ехать дальше, не дожидаясь отсчёта. */
  advance(): void;
  leaveRoom(): void;
  setProfile(p: { name: string; hero: number }): void;
  setTeam(team: TeamId): void;
  setBots(on: boolean, level: number): void;
  startNow(): void;
  sendChat(text: string): void;
  taunt(id: number): void;
  setSettings(s: Settings): void;
  /** Вернуться в игру: захватить мышь. */
  resume(): void;
  toggleFullscreen(): void;
  /** Поставить игру на компьютер как приложение. */
  install(): Promise<void>;
  sound(id: SoundId): void;
  /** Умеет ли браузер в голосовую связь; null — умеет. */
  voiceSupport(): Promise<VoiceTrouble | null>;
  /** Проверить микрофон, никому ничего не отправляя: onLevel получает громкость 0..1 полсотни раз в секунду, null — закончить. Ответ — почему не вышло. */
  testMic(onLevel: ((level: number) => void) | null): Promise<VoiceTrouble | null>;
  /** Игрок прочитал, что нового в этой версии. */
  readNews(version: string): void;
}

export interface UI {
  /** Главное меню: ник, выбор героя, комнаты. Сам герой крутится в 3D позади — его рисует игра. */
  showMenu(profile: { name: string; hero: number }, settings: Settings): void;
  setRooms(rooms: RoomRow[]): void;
  setWindow(w: WindowState): void;
  setProgress(p: StoryProgress): void;
  /** Про какую версию игрок уже читал (client/changelog.ts); вышла новее — «Что нового» откроется само. */
  setNews(seen: string): void;
  /** Экран боя. Меню паузы открывается, когда мышь отпущена. */
  showGame(): void;
  setPaused(paused: boolean): void;
  hud(f: HudFrame): void;
  /** Показания прохождения, каждый кадр после hud(); null — дедматч. */
  story(h: StoryHud | null): void;
  /** Реплика персонажа с портретом внизу экрана. */
  dialog(who: SpeakerKey, text: string, seconds: number): void;
  /** Пролёт камеры: чёрные полосы и крупная подпись; null — конец. */
  cinema(o: { title?: string; sub?: string } | null): void;
  /** Итоги уровня; took — за сколько секунд прошли, seconds — через сколько поедем дальше сами, -1 — уровень последний. */
  finish(r: (StoryResult & { took: number; seconds: number; players: PlayerRow[] }) | null): void;
  scoreboard(open: boolean): void;
  tauntWheel(open: boolean): void;
  /** Движение мыши при открытом колесе; возвращает выбранную насмешку или 0. */
  tauntMove(dx: number, dy: number): number;
  chatOpen(open: boolean): void;
  readonly chatFocused: boolean;
  /** Строка списка убийств; note — подпись под ней: что тебя уложило. */
  kill(e: { killer: string; killerTeam: number; victim: string; victimTeam: number; weapon: number; head: boolean; mine: boolean; note?: string }): void;
  /** Пакость, которая касается тебя, в том же списке: обоссали живого, обоссали труп, сплясали на трупе. */
  prank(e: { by: string; byTeam: number; victim: string; victimTeam: number; what: 'soak' | 'corpse' | 'dance' }): void;
  chat(m: ChatMsg): void;
  announce(text: string, sub: string | undefined, kind: 'info' | 'streak' | 'win' | 'lose' | 'warn'): void;
  /** Реплика над головой: экранные координаты в пикселях; visible=false прячет. */
  bubble(id: string, text: string, team: number, seconds: number): void;
  /** Ник, полоска жизни и пузырь над головой; вызывается каждый кадр для видимых. */
  nameplate(id: string, x: number, y: number, scale: number, visible: boolean, info: { name: string; team: number; hp: number; ally: boolean; pee: number; bot: boolean; /** Громкость живого голоса 0..1; нет — молчит. */ voice?: number; /** Рядовой враг прохождения: только тонкая полоска, без имени. */ bar?: boolean }): void;
  removeNameplate(id: string): void;
  /** Экран смерти: кто, чем и с какой издёвкой. */
  death(e: { killer: string; hero: number; weapon: number; line: string } | null): void;
  results(r: { winner: number; myTeam: number; scoreA: number; scoreB: number; awards: Award[]; players: PlayerRow[] } | null): void;
  /** Кто сейчас в эфире и слышно ли нас, каждый кадр. */
  voices(v: VoiceHud): void;
  /** Подсказка вверху паузы, пока браузер спрашивает про микрофон; null или конец паузы убирает её. */
  micHint(text: string | null): void;
  /** Плашка ошибки: короткий код и понятный текст. */
  error(code: string, text: string): void;
  /** k — какая доля работы сделана, 0..1; без неё полоса просто бегает. */
  loading(text: string | null, k?: number): void;
}
export type CreateUI = (root: HTMLElement, actions: UiActions) => UI;
