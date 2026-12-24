import { getMap } from '../shared/maps';
import { HEROES } from '../shared/heroes';
import { TIPS } from '../shared/phrases';
import { World } from '../shared/sim/world';
import type { LevelKey } from '../shared/maps/types';
import type { StoryResult } from '../shared/protocol';
import type { AudioEngine, RoomRow, Settings, UI, UiActions } from './contracts';
import { createAudio } from './audio';
import { createCharacter } from './characters';
import { createFx } from './fx';
import { createScreenFx } from './fx/screen';
import { Arena } from './game/arena';
import { handleFx } from './game/events';
import { canFullscreen, endFight, enterFullscreen, isFullscreen, leaveFullscreen, toggleFullscreen } from './game/fullscreen';
import { canInstall, install, isInstalled, watchInstall } from './game/install';
import { Input } from './game/input';
import { MenuScene } from './game/menu';
import type { Parts } from './game/parts';
import { Renderer } from './game/render';
import { load, record, save } from './game/store';
import { warmUp } from './game/warmup';
import { GameError, NO_ROOMS, Session, explain, watchLobby, type OpenKind } from './net/session';
import { createPhysics } from './physics';
import { StoryKit } from './story/kit';
import { loadLevel } from './story/levels';
import { createUI } from './ui';
import { createViewModel } from './weapons/viewmodel';
import { createWorldView } from './world';

/** Арена, на фоне которой открывается меню; дальше меню показывает последнюю сыгранную. */
const FIRST_MAP = 'office';
const MODE_ID = 'deathmatch';
const STORY_MODE = 'story';
/** Карты уровней прохождения называются по их ключам. */
const STORY_MAP = 'story-';
const levelKey = (map: string) => (map.startsWith(STORY_MAP) ? map.slice(STORY_MAP.length) as LevelKey : null);
/** Дать порадоваться последнему взрыву, прежде чем закрыть его итогами, с. */
const FINISH_WAIT = 1.6;

/** С чем заходим в комнату. */
interface Entry { title?: string; map?: string; bots?: boolean; botLevel?: number; mode?: string; level?: LevelKey; hard?: number }

const el = <T extends HTMLElement>(id: string) => {
  const e = document.getElementById(id);
  if (!e) throw new Error(`PAGE_BROKEN: на странице нет элемента #${id}`);
  return e as T;
};

/** Дать браузеру нарисовать надпись загрузки перед тяжёлым куском работы. */
const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));

class App {
  private readonly saved = load();
  private readonly audio: AudioEngine = createAudio();
  private readonly ui: UI = createUI(el('ui'), this.actions());
  private parts!: Parts;
  private menu!: MenuScene;
  private arena: Arena | null = null;
  private stopLobby: (() => void) | null = null;
  private lobbyTry = 0;
  private rooms: RoomRow[] = [];
  private wheel = 0;
  private last = 0;
  private busy = false;
  /** Номер нынешнего входа: запоздалые вести от прошлой комнаты с ним не сходятся. */
  private visit = 0;
  private lockFails = 0;
  private quality: Settings['quality'] | null = null;

  async start() {
    this.ui.loading('Обучаем модель офиса…');
    this.audio.setVolume(this.saved.settings);
    await nextFrame();
    const canvas = el<HTMLCanvasElement>('game');
    const renderer = new Renderer(canvas);
    const world = new World(getMap(FIRST_MAP));
    const q = this.saved.settings.quality;
    const worldView = createWorldView(world.map, world, renderer.scene, q);
    this.ui.loading('Раздаём клавиатуры…');
    const physics = await createPhysics(renderer.scene, world);
    const vm = createViewModel();
    vm.group.visible = false;
    renderer.frontCamera.add(vm.group);
    const input = new Input(canvas, {
      chat: () => this.openChat(),
      score: (open) => { if (this.arena) this.ui.scoreboard(open); },
      wheel: (open) => {
        this.ui.tauntWheel(open);
        if (!open && this.wheel) this.arena?.taunt(this.wheel);
        this.wheel = 0;
      },
      wheelMove: (dx, dy) => { this.wheel = this.ui.tauntMove(dx, dy); },
      locked: (on) => this.onLock(on),
      inspect: () => vm.play({ k: 'inspect' }),
      lockFailed: () => {
        if (!this.arena) return;
        this.arena.paused = true; this.ui.setPaused(true);
        if (++this.lockFails > 1) this.ui.error('MOUSE_LOCK_DENIED', 'Браузер не отдаёт мышь. Открой игру в обычной вкладке и нажми «Продолжить» ещё раз.');
      },
    });
    this.parts = {
      renderer, world, worldView, physics, vm, input, createCharacter, audio: this.audio, ui: this.ui,
      fx: createFx(renderer.scene, world, q), screen: createScreenFx(el('screen')), settings: this.saved.settings, kit: null,
    };
    // Все герои лепятся заранее: первая сборка дорогая и в бою дёрнула бы кадр.
    this.ui.loading('Лепим сотрудников…');
    await nextFrame();
    for (const h of HEROES) for (const team of [0, 1] as const) createCharacter(h.id, team).dispose();
    this.menu = new MenuScene(this.parts);
    this.ui.loading('Греем видеокарту…');
    await nextFrame();
    this.applySettings(this.saved.settings);
    canvas.addEventListener('mousedown', () => { if (this.arena && !input.locked) this.resume(); });
    const unlock = () => { this.audio.unlock(); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); };
    addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
    // Ctrl+W в окне закрыл бы вкладку посреди боя: браузер переспросит. Мышь к этому моменту уже может быть отпущена, поэтому смотрим только на бой.
    addEventListener('beforeunload', (e) => { if (this.arena) e.preventDefault(); });
    document.addEventListener('fullscreenchange', () => this.showWindow());
    watchInstall(() => this.showWindow());
    this.showWindow();
    // Открыться сразу на весь экран приложению на компьютере нельзя: браузер ждёт действия игрока. Берём первый же щелчок,
    // именно click: на нажатии кнопка уехала бы из-под мыши, и щелчок по ней пропал бы.
    if (isInstalled) addEventListener('click', () => { if (this.saved.settings.fullscreen) void enterFullscreen(true); }, { once: true });

    this.toMenu();
    this.ui.setProgress(this.saved.story);
    this.ui.loading(null);
    requestAnimationFrame((t) => this.loop(t));
  }

  private loop(now: number) {
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(0.1, Math.max(0.0001, (now - this.last) / 1000));
    this.last = now;
    if (this.arena) { this.arena.frame(now, dt); this.parts.renderer.adapt(dt); } else this.menu.frame(dt);
    this.parts.renderer.draw();
  }

  // ───────────── меню ─────────────

  private toMenu() {
    this.parts.input.enabled = false;
    this.parts.input.unlock();
    this.menu.setHero(this.saved.hero);
    this.ui.showMenu({ name: this.saved.name, hero: this.saved.hero }, this.saved.settings);
    this.audio.music('menu');
    void this.openLobby();
  }

  private async openLobby() {
    const attempt = ++this.lobbyTry;
    try {
      const stop = await watchLobby((r: RoomRow[]) => { this.rooms = r; this.ui.setRooms(r); }, () => {
        this.stopLobby = null; this.rooms = []; this.ui.setRooms([]);
        setTimeout(() => { if (attempt === this.lobbyTry && !this.arena) void this.openLobby(); }, 3000);
      });
      if (attempt !== this.lobbyTry || this.arena) { stop(); return; }
      this.stopLobby = stop;
    } catch (e) {
      if (attempt !== this.lobbyTry) return;
      const x = explain(e);
      console.error(x.code, e);
      this.ui.error(x.code, x.message);
      // Сервер в разработке часто перезапускается: меню само дождётся его возвращения.
      setTimeout(() => { if (attempt === this.lobbyTry && !this.arena) void this.openLobby(); }, 3000);
    }
  }
  private closeLobby() { this.lobbyTry++; this.stopLobby?.(); this.stopLobby = null; }

  // ───────────── бой ─────────────

  /** Перейти на другую арену: мир собирается заново, эффекты и физика переезжают. Прежний остаётся, если карта та же. */
  private async stage(id: string): Promise<World> {
    const p = this.parts, key = levelKey(id);
    if (p.world.map.id !== id) {
      const map = getMap(id);
      this.ui.loading(key ? `Едем на уровень «${map.name}»…` : `Строим арену «${map.name}»…`);
      await nextFrame();
      // Свет, покрытия и предметы уровня приходят отдельным куском; без них мир не собрать.
      if (key) await this.fetchLevel(key);
      p.kit?.dispose();
      p.fx.clear(); p.physics.clear();
      p.worldView.dispose();
      p.world = new World(map);
      p.worldView = createWorldView(map, p.world, p.renderer.scene, p.settings.quality);
      p.fx.setWorld(p.world); p.physics.setWorld(p.world);
      this.menu.follow();
    } else if (!key || (p.kit && !p.kit.used)) return p.world;
    if (key) {
      this.ui.loading('Нанимаем врагов…');
      await nextFrame();
      p.kit?.dispose();
      p.kit = new StoryKit(p, await this.fetchLevel(key));
      p.kit.warm(() => warmUp(p));
    } else warmUp(p);
    return p.world;
  }
  private async fetchLevel(key: LevelKey) {
    try { return await loadLevel(key); } catch (e) { throw new GameError('LEVEL_LOAD_FAILED', 'Уровень не загрузился: связь прервалась или игра обновилась. Обнови страницу и попробуй ещё раз.', e); }
  }

  /** moved — отряд переезжает на следующий уровень: мышь и полный экран остаются как были. */
  private async enter(kind: OpenKind, extra: Entry = {}, moved = false) {
    if (this.busy || this.arena) return;
    if (this.saved.name.trim().length < 2) throw new GameError('NAME_TOO_SHORT', 'Сначала придумай ник — хотя бы две буквы.');
    this.busy = true;
    const visit = ++this.visit, here = () => visit === this.visit;
    this.ui.loading(TIPS[Math.floor(Math.random() * TIPS.length)]);
    // Мышь и полный экран просим сразу, пока браузер считает это ответом на клик: арена может строиться дольше, чем он готов ждать.
    const sure = kind !== 'quick' || this.guessMap(kind) !== undefined;
    if (sure && !moved) this.grab();
    let session: Session | null = null;
    try {
      // Известную арену строим до входа: иначе герой стоял бы под огнём, пока грузится картинка.
      const known = extra.map ?? this.guessMap(kind);
      if (known) await this.stage(known);
      let arena: Arena | null = null;
      const early: (() => void)[] = [];
      // До создания боя события копятся и проигрываются сразу после него.
      const when = (f: (a: Arena) => void) => { if (!here()) return; if (arena) f(arena); else early.push(() => f(arena!)); };
      session = await Session.open(kind, { name: this.saved.name, hero: this.saved.hero, mode: MODE_ID, ...extra }, (map) => this.stage(map), {
        onFinish: (m) => when((a) => this.finish(a, m)),
        onTravel: (m) => when((a) => { this.travel(a, m.roomId); }),
        onProp: (i, stage) => when((a) => a.setProp(i, stage)),
        onFx: (list) => when((a) => {
          // Сбой показа одного события не должен съедать остальные из той же пачки.
          for (const e of list) try { handleFx(a, e); } catch (err) { console.error(`FX_EVENT_FAILED: не удалось показать событие «${e.k}»`, err); }
        }),
        onChat: (m) => when((a) => a.onChat(m)),
        onAnnounce: (m) => when(() => this.ui.announce(m.text, m.sub, m.kind)),
        onAwards: (awards) => when((a) => {
          const s = a.session.state;
          this.ui.results({ winner: s.winner, myTeam: a.session.self.team, scoreA: s.scoreA, scoreB: s.scoreB, awards, players: a.playerRows(true) });
        }),
        onPlayerAdd: (p) => when((a) => a.addPlayer(p)),
        onPlayerRemove: (id) => when((a) => a.removePlayer(id)),
        onLocal: (e) => arena?.onLocal(e),
        onDrop: () => { if (here()) this.ui.loading('Связь моргнула. Возвращаемся…'); },
        onReconnect: () => { if (here()) this.ui.loading(null); },
        onLeave: (code) => { if (here()) this.onLeft(code); },
      });
      this.audio.theme(levelKey(session.state.map));
      this.closeLobby();
      this.menu.drop();
      this.ui.showGame();
      arena = new Arena(this.parts, session);
      this.arena = arena;
      // Среди накопленного мог быть и приказ ехать дальше: после него этот бой уже закрыт.
      for (const f of early) if (here()) f();
      this.audio.play('join');
      this.parts.input.enabled = true;
      this.onLock(this.parts.input.locked);
      if (!sure && !moved) this.grab();
    } catch (e) {
      this.visit++;
      // Впустили, а показать не вышло: не оставляем в комнате пустого игрока.
      session?.leave(); this.arena = null;
      this.parts.input.unlock(); endFight();
      const x = explain(e);
      if (x !== e) console.error(`${x.code}: не удалось войти в комнату`, x.cause ?? e);
      throw x;
    } finally {
      this.busy = false;
      this.ui.loading(null);
    }
  }

  /** Карта комнаты по списку из лобби; для быстрой игры — той, куда сервер скорее всего и отправит. */
  private guessMap(kind: OpenKind): string | undefined {
    if (typeof kind === 'object') return this.rooms.find((r) => r.roomId === kind.join)?.map;
    if (kind !== 'quick') return undefined;
    return this.rooms.filter((r) => !r.story && r.clients < r.maxClients).sort((a, b) => b.clients - a.clients)[0]?.map;
  }

  // ───────────── прохождение ─────────────

  /** Уровень пройден: запоминаем успехи и показываем итоги. */
  private finish(a: Arena, m: StoryResult) {
    this.saved.story = record(this.saved.story, m);
    save(this.saved); this.ui.setProgress(this.saved.story);
    // Следующий уровень качаем заранее, пока отряд читает итоги.
    if (m.next) this.fetchLevel(m.next as LevelKey).catch((e: unknown) => console.warn('LEVEL_PRELOAD_FAILED: следующий уровень заранее не загрузился, попробуем при переезде', e));
    a.after(FINISH_WAIT, () => {
      const r = { ...m, took: m.seconds, seconds: m.next ? Math.ceil(a.secondsLeft) : -1, players: a.playerRows(true) };
      this.ui.finish(r);
    });
  }

  /** Отряд едет дальше: меню не показываем, мышь и полный экран не отдаём. */
  private travel(a: Arena, roomId: string) {
    this.visit++;
    this.ui.loading('Едем на следующий уровень…');
    this.arena = null;
    this.parts.input.enabled = false;
    a.session.leave(); a.dispose();
    // Весть могла прийти, пока прежний вход ещё не закончился: он сперва должен освободить место.
    // Уровень строится уже внутри комнаты: пустую сервер долго не держит, а на слабом компьютере стройка затягивается.
    setTimeout(() => {
      this.enter({ join: roomId }, { mode: STORY_MODE }, true).catch((e: unknown) => {
        const x = explain(e);
        console.error(x.code, e);
        this.toMenu();
        this.ui.error(x.code, x.message);
      });
    }, 0);
  }

  private quit() { this.arena?.session.leave(); this.closeArena(); this.ui.loading(null); }

  private onLeft(code: number) {
    this.ui.loading(null);
    if (!this.arena) return;
    const done = this.arena.session.state.phase === 'ended' && !!this.arena.story;
    this.closeArena();
    // 4000 — вышли сами. После финала сервер закрывает комнату первым: это не обрыв.
    if (code !== 4000 && !done) this.ui.error('ROOM_LOST', 'Связь с комнатой потеряна. Возвращайся через список комнат.');
  }

  private closeArena() {
    const a = this.arena;
    if (!a) return;
    this.arena = null; this.visit++;
    a.dispose();
    this.audio.theme(null);
    endFight();
    this.toMenu();
  }

  /** Захватить мышь и, если так настроено, весь экран. Мышь первой: просьба о полном экране тратит разрешение, данное щелчком. */
  private grab() {
    const { input } = this.parts;
    input.lock();
    // Разворот на весь экран может сбросить только что захваченную мышь: просим её ещё раз.
    if (this.saved.settings.fullscreen) void enterFullscreen().then(() => { if (!input.locked) input.lock(); });
  }

  private showWindow() { this.ui.setWindow({ canFull: canFullscreen(), full: isFullscreen(), canInstall: canInstall() }); }

  private resume() { this.ui.chatOpen(false); this.grab(); }

  private onLock(on: boolean) {
    if (on) this.lockFails = 0;
    if (!this.arena) return;
    this.arena.paused = !on;
    this.ui.setPaused(!on && !this.ui.chatFocused);
  }

  private openChat() { this.ui.chatOpen(true); this.parts.input.unlock(); }

  private applySettings(s: Settings) {
    const { input, renderer, worldView, fx, settings } = this.parts;
    // Настройка про бой: в меню весь экран переключает своя кнопка.
    if (this.arena && settings.fullscreen && !s.fullscreen) leaveFullscreen();
    Object.assign(settings, s);
    input.sensitivity = s.sensitivity; input.invertY = s.invertY;
    // Ползунки шлют настройки на каждое движение, а смена качества пересобирает буферы.
    if (s.quality !== this.quality) {
      this.quality = s.quality;
      renderer.setQuality(s.quality); worldView.setQuality(s.quality); fx.setQuality(s.quality);
      warmUp(this.parts);
    }
    this.audio.setVolume(s);
  }

  private actions(): UiActions {
    return {
      quickPlay: async () => {
        try { await this.enter('quick'); return true; } catch (e) {
          if (e instanceof GameError && e.code === NO_ROOMS) return false;
          throw e;
        }
      },
      createRoom: (o) => this.enter('create', o),
      joinRoom: (id) => this.enter({ join: id }),
      createStory: ({ level, hard, bots }) => this.enter('story', { mode: STORY_MODE, map: STORY_MAP + level, level, hard, bots }),
      advance: () => this.arena?.session.send('start', null),
      leaveRoom: () => this.quit(),
      setProfile: (p) => {
        this.saved.name = p.name.trim(); this.saved.hero = p.hero; save(this.saved);
        if (this.arena) this.arena.session.send('hero', p.hero); else this.menu?.setHero(p.hero);
      },
      setTeam: (team) => this.arena?.session.send('team', team),
      setBots: (on, level) => this.arena?.session.send('bots', { on, level }),
      startNow: () => this.arena?.session.send('start', null),
      sendChat: (text) => this.arena?.session.send('chat', text),
      taunt: (id) => this.arena?.taunt(id),
      setSettings: (s) => { this.saved.settings = { ...s }; save(this.saved); this.applySettings(s); },
      resume: () => this.resume(),
      toggleFullscreen,
      install: () => install(() => this.showWindow()),
      sound: (id) => this.audio.play(id, { vol: 0.5 }),
    };
  }
}

const app = new App();
// Ручка для отладки из консоли; в собранную игру не попадает.
if (import.meta.env.DEV) Object.assign(window, { __dz: app });
app.start().catch((e: unknown) => {
  console.error('APP_START_FAILED', e);
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;display:grid;place-content:center;text-align:center;padding:24px;font-size:20px;background:#1b1a2b;z-index:99';
  box.textContent = 'Игра не запустилась: браузеру не хватило 3D-графики или что-то сломалось при загрузке. Обнови страницу, а если не поможет — открой в свежем Chrome. (APP_START_FAILED)';
  document.body.append(box);
});
