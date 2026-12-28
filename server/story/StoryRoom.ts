/** Комната прохождения: отряд до трёх человек, боты добирают недостающих. Что происходит на уровне — решает сцена. */
import { ServerError, matchMaker, type Client, type StepContext } from '@colyseus/core';
import { MAX_NAME_LEN, SQUAD_SIZE, STORY_ROOM, sec } from '../../shared/config';
import type { FxEvent, JoinOptions, RoomMeta, ServerMessages, StoryResult } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import { BTN, type Cmd } from '../../shared/sim/step';
import { LEVELS } from '../../shared/story';
import type { StoryLevel } from '../../shared/story/types';
import type { Nav } from '../bots/nav';
import { MODES } from '../modes';
import { BattleRoom, clean, isHero } from '../room/BattleRoom';
import { Buddies } from './buddy';
import type { StageHost } from './crew';
import { SCRIPTS } from './levels';
import { COMMON_BRAINS } from './mobs';
import { MobSystem } from './mobsys';
import { levelNav } from './nav';
import { resultOf } from './results';
import { StoryStage } from './stage';

/** Экран итогов: сколько ждём, прежде чем ехать дальше самим или закрыть последний уровень. */
const NEXT_MS = 25_000;
const LAST_MS = 40_000;
/** Сколько старая комната ждёт, пока все пересядут в новую. */
const LEAVE_MS = 30_000;
/** Клиент подписывается на сообщения не сразу после входа: важное шлём чуть погодя. */
const WELCOME_MS = 500;
/** Сколько новая комната не показывается чужим. */
const HIDE_MS = 20_000;
/** Сценарий стартует с первым нажатием человека; если вкладка в фоне — не позже этого. */
const START_WAIT = sec(15);

/** from — комната, из которой отряд едет: пишет сама игра, когда уровень пройден. */
interface StoryOptions extends JoinOptions { from?: string }

export class StoryRoom extends BattleRoom implements StageHost {
  maxClients = SQUAD_SIZE;
  level!: StoryLevel;
  nav!: Nav;
  hard: 0 | 1 | 2 = 1;
  declare mobs: MobSystem;
  /** Отряд уже едет дальше: второй раз комнату не открываем. */
  moving = false;
  private stage!: StoryStage;
  private buddies!: Buddies;
  private begun = false;
  private result: StoryResult | null = null;
  /** Комната следующего уровня, когда она уже открыта. */
  private nextRoom = '';
  private waitFrom = 0;
  private standing: Player[] = [];
  /** Отрезок, о котором уже знает витрина комнат. */
  private shown = 0;
  private chatterAt = sec(120);
  /** Напарники с прошлого уровня: едут дальше под теми же именами и лицами. */
  private vets: { name: string; hero: number }[] = [];

  async onCreate(o: StoryOptions) {
    const level = LEVELS.find((l) => l.key === o.level);
    if (!level) throw new ServerError(400, 'LEVEL_UNKNOWN: Такого уровня нет. Обнови страницу и попробуй ещё раз.');
    const script = SCRIPTS[level.key];
    if (!script.sections.length) throw new ServerError(503, 'LEVEL_NOT_READY: Этот уровень ещё строят. Выбери другой.');
    this.level = level;
    this.hard = o.hard === 0 || o.hard === 2 ? o.hard : 1;
    const old = typeof o.from === 'string' ? matchMaker.getLocalRoomById(o.from) : null, from = old instanceof StoryRoom && old.moving ? old : null;
    await this.prepare(level.map, MODES.story, clean(o.title, 28) || `Отряд №${100 + Math.floor(Math.random() * 900)}`, from?.roomId);
    // Пока отряд пересаживается, комнаты нет на витрине: иначе чужой успел бы занять место.
    if (from) { void this.setPrivate(true); this.clock.setTimeout(() => void this.setPrivate(false), HIDE_MS); }
    if (from) this.vets = [...from.state.players.values()].filter((p) => p.bot).map(({ name, hero }) => ({ name, hero }));
    this.nav = levelNav(level);
    this.rewind.attachAll(this.state.story.mobs, { fields: ['x', 'y', 'z'] });
    this.mobs = new MobSystem(this, (kind) => {
      const make = COMMON_BRAINS[kind] ?? script.brains[kind];
      if (!make) throw new Error(`BRAIN_UNKNOWN: у моба «${kind}» нет мозгов ни среди общих, ни у уровня «${level.key}»`);
      return make();
    });
    this.buddies = new Buddies(this, this.mobs, () => this.stage);
    this.stage = new StoryStage(this, this.mobs, this.buddies, script);
    this.state.bots = o.bots === true;
    this.listen();
    this.setPhase('playing', 0);
    this.balance();
    this.run();
  }

  // ───────────── StageHost ─────────────

  get size() { return Math.min(SQUAD_SIZE, Math.max(1, this.state.players.size)); }
  /** Живые и на ногах. Список новый, только когда состав изменился: им пользуются сотни раз за тик. */
  get squad(): readonly Player[] {
    let n = 0, same = true;
    for (const p of this.state.players.values()) if (p.alive && p.downT === 0) { if (this.standing[n] !== p) same = false; n++; }
    if (!same || n !== this.standing.length) this.standing = [...this.state.players.values()].filter((p) => p.alive && p.downT === 0);
    return this.standing;
  }
  get paused() { return !!this.stage && this.stage.paused; }
  rnd() { return Math.random(); }
  announce(text: string, sub: string | undefined, kind: ServerMessages['announce']['kind']) { this.broadcast('announce', { text, sub, kind }); }

  onDown(victim: Player, by: string, _weapon: number, said: string) { return this.state.phase === 'playing' && this.stage.downed(victim, by, said); }
  onFell(p: Player) { this.stage.rescue.fell(p); return true; }
  onKill(victim: Player) { this.stage.died(victim); }
  onHurt() {}
  onSoaked(victim: Player) { if (victim.bot && Math.random() < 0.25) this.botChats(victim, 'soaked'); }

  // ───────────── люди ─────────────

  onJoin(client: Client, o: JoinOptions) {
    if (this.state.players.size >= SQUAD_SIZE) { const bot = [...this.state.players.values()].findLast((p) => p.bot); if (bot) this.remove(bot); }
    const p = this.newPlayer(client.sessionId, clean(o.name, MAX_NAME_LEN), o.hero, 0, false);
    if (!this.state.hostId) this.state.hostId = p.id;
    if (!this.waitFrom) this.waitFrom = this.tick + 1;
    this.stage.join(p, !this.begun);
    this.balance();
    this.system(`Пополнение в отряде: ${p.name}`);
    this.showFlying(client);
    client.send('fx', this.mobs.shots.flying.map((s): FxEvent => ({ k: 'proj', id: s.id, kind: s.kind, owner: s.owner, p: [s.x, s.y, s.z], v: [s.vx, s.vy, s.vz] })));
    // Что он пропустил: музыку, а если вошёл после конца — итоги и приглашение ехать дальше.
    const { result, nextRoom } = this;
    this.clock.setTimeout(() => {
      if (!this.state.players.has(p.id)) return;
      client.send('fx', [{ k: 'mood', mood: this.stage.mooded }] satisfies FxEvent[]);
      if (result) client.send('finish', result);
      if (nextRoom) client.send('travel', { roomId: nextRoom });
    }, WELCOME_MS);
    this.publishMeta();
  }

  onLeave(client: Client) {
    const p = this.state.players.get(client.sessionId);
    if (p) { this.system(`Минус один: ${p.name}. Характеристику испортим`); this.remove(p); }
    if (this.state.hostId === client.sessionId) this.state.hostId = [...this.state.players.values()].find((x) => !x.bot)?.id ?? '';
    this.balance();
    this.publishMeta();
  }

  private remove(p: Player) {
    this.stage.leave(p);
    this.buddies.forget(p.id);
    this.state.players.delete(p.id);
    this.bodies.delete(p.id);
    // Последним: ссылка на того, у кого больше нет тела, роняет комнату при первом же попадании.
    this.mobs.forget(p);
  }
  protected newBot(team: number): Player {
    const p = super.newBot(team), old = this.vets.shift();
    if (old && ![...this.state.players.values()].some((x) => x.name === old.name)) { p.name = old.name; p.hero = old.hero; }
    return p;
  }
  /** Боты добирают отряд до трёх, если их просили. */
  private balance() {
    if (!this.state.bots) { for (const p of [...this.state.players.values()]) if (p.bot) this.remove(p); return; }
    while (this.state.players.size < SQUAD_SIZE) this.stage.join(this.newBot(0), !this.begun);
  }

  private listen() {
    this.on('hero', (_p, m, b) => { if (isHero(m)) b.nextHero = m; });
    this.on('team', (p) => this.tell(p, 'Тут все свои', 'В прохождении одна команда, и она против корпорации'));
    this.on('bots', (p, m) => {
      if (p.id !== this.state.hostId || !m) return;
      this.state.bots = !!m.on;
      this.balance();
      this.publishMeta();
    });
    this.on('start', () => { if (this.state.phase === 'ended' && this.level.key !== LEVELS.at(-1)!.key) void this.travel(); });
  }

  // ───────────── ход ─────────────

  protected human(...a: Parameters<BattleRoom['human']>) {
    // Раз пришли нажатия, картинка у человека уже есть: можно начинать.
    if (!this.begun && this.inputs.get(a[0].id).size > 0) this.begin();
    super.human(...a);
  }
  protected apply(p: Player, cmd: Cmd, dt: number, owed = 0) {
    if (cmd.buttons) { const m = this.stage.crew.of(p); m.seen = this.tick; if (cmd.buttons & ~p.btn & BTN.USE && !this.paused) m.press = true; }
    super.apply(p, cmd, dt, owed);
  }
  private begin() { this.begun = true; this.state.story.startedAt = this.now(); }

  protected step(ctx: StepContext) {
    this.tick = ctx.tick;
    const s = this.state, playing = s.phase === 'playing';
    this.world.setClock(this.tick);
    if (!this.begun && this.waitFrom && this.tick > this.waitFrom + START_WAIT) this.begin();
    for (const p of s.players.values()) {
      if (p.bot) this.apply(p, this.buddies.think(p), ctx.dt);
      else this.human(p, this.body(p.id), ctx.dt);
      if (p.alive) this.combat.decay(p);
    }
    if (playing && this.begun) {
      this.stage.step();
      this.mobs.tick(this.stage);
      if (this.stage.finished) this.finish(); else this.chatter();
    }
    this.combat.tick();
    this.props.tick();
    if (s.phase === 'ended' && s.phaseEndsAt && this.now() >= s.phaseEndsAt) this.away();
    if (s.story.section !== this.shown) { this.shown = s.story.section; this.publishMeta(); }
    this.flush();
  }

  /** В затишье кто-нибудь из ботов несёт чушь. */
  private chatter() {
    if (this.tick < this.chatterAt || this.stage.mooded !== 'explore') return;
    this.chatterAt = this.tick + sec(120 + Math.random() * 120);
    const bots = this.squad.filter((p) => p.bot), p = bots[Math.floor(Math.random() * bots.length)];
    if (p) this.botChats(p, 'idle');
  }

  // ───────────── финал ─────────────

  private finish() {
    const s = this.state, r = resultOf(this.level, this.hard, s.story.wipes, (this.now() - s.story.startedAt) / 1000, [...s.players.values()], this.stage.crew);
    this.stage.win();
    this.combat.clear();
    s.winner = 0;
    this.setPhase('ended', r.next ? NEXT_MS : LAST_MS);
    this.result = r;
    this.broadcast('finish', r, { afterNextPatch: true });
  }
  /** Экран итогов досмотрели. */
  private away() {
    this.state.phaseEndsAt = 0;
    if (this.level.key === LEVELS.at(-1)!.key) void this.disconnect(); else void this.travel();
  }
  /** Открыть комнату следующего уровня и позвать туда отряд. */
  private async travel() {
    if (this.moving) return;
    this.moving = true;
    try {
      const next = LEVELS[LEVELS.indexOf(this.level) + 1];
      const room = await matchMaker.createRoom(STORY_ROOM, { level: next.key, hard: this.hard, bots: this.state.bots, title: this.state.title, from: this.roomId });
      this.nextRoom = room.roomId;
      this.broadcast('travel', { roomId: room.roomId });
      this.clock.setTimeout(() => void this.disconnect(), LEAVE_MS);
    } catch (e) {
      // Следующий уровень не открылся — отряд остаётся на экране итогов и может попробовать ещё раз.
      console.error(`STORY_TRAVEL_FAILED: комната ${this.roomId}, после уровня ${this.level.key}`, e);
      this.moving = false;
      this.announce('Лифт застрял', 'STORY_TRAVEL_FAILED: Следующий уровень не открылся. Попробуем ещё раз через минуту, или жми «Дальше».', 'warn');
      this.setPhase('ended', 60_000);
    }
  }

  // ───────────── витрина комнат ─────────────

  protected meta(): RoomMeta {
    const s = this.state, humans = this.humans(0), { section, sections, hard } = s.story;
    return {
      title: s.title, map: s.map, mode: s.mode, phase: s.phase, teamA: humans, teamB: 0, bots: s.players.size - humans,
      score: `${section + 1}/${sections}`, story: { level: this.level.key, section, sections, hard },
    };
  }
}
