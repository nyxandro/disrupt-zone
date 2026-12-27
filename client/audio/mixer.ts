/** Сведение: ограниченный набор голосов в пространстве, общая комната, лимитер. */
import type { LevelKey } from '../../shared/maps/types';
import type { V3 } from '../../shared/protocol';
import type { LoopId, SoundId } from '../contracts';
import type { Bank } from './bank';
import { SOUNDS } from './catalog';
import { LOOPS } from './loops';
import { room } from './rooms';
import { driveCurve } from './synth';

const SPATIAL_VOICES = 24;
const FLAT_VOICES = 8;
const MAX_LOOPS = 14;
const ROLLOFF = 1.15;
/** Тише этого уровня звук не стоит голоса. */
const INAUDIBLE = 0.006;
const STEAL_FADE = 0.005;
const LOOP_TIMEOUT = 0.12;
const LOOP_FADE_OUT = 0.07;
/** Если звук ещё рисуется, ждём его не дольше: опоздавший выстрел хуже пропавшего. */
const LATE_LIMIT_MS = 140;
const DEFAULT_JITTER = 0.035;
/** Звуки, слышные в полную силу дальше этого, — исполины: воздух глушит их медленнее. */
const BIG = 9;
/** Живой голос приходит с микрофона тише выстрелов: столько ему добавляем, чтобы бой его не съедал. */
const PEOPLE_GAIN = 1.6;
/** До какой доли громкости уступает музыка, пока люди говорят. */
const MUSIC_UNDER = 0.45;

interface Voice {
  gain: GainNode; lp: BiquadFilterNode | null; pan: PannerNode | null;
  src: AudioBufferSourceNode | null; from: number; end: number; loud: number;
}
interface LoopVoice {
  id: LoopId; spatial: boolean; gain: GainNode; lp: BiquadFilterNode | null; pan: PannerNode | null;
  src: AudioBufferSourceNode; seen: number; level: number; dying: number;
}
export interface PlayOpt { at?: V3; vol?: number; pitch?: number }

/** Громкость по расстоянию: та же формула, что у PannerNode с моделью inverse. */
const falloff = (dist: number, ref: number) => ref / (ref + ROLLOFF * Math.max(0, dist - ref));
/** Издалека звук глуше: воздух, стены, гипсокартон. */
const muffle = (dist: number, ref: number) => Math.max(900, 21000 * Math.exp(-Math.max(0, dist * (ref > BIG ? BIG / ref : 1) - 5) / 13));

export class Mixer {
  readonly master: GainNode;
  /** Музыка входит сюда; отдельный регулятор позволяет приглушать её под события. */
  readonly musicIn: GainNode;
  readonly voiceIn: GainNode;
  /** Голоса живых игроков: без эха зала, чтобы разбирать слова. */
  readonly peopleIn: GainNode;
  private duck: GainNode;
  /** Отдельно от duck: событие в бою не должно вернуть музыку посреди чужой фразы. */
  private under: GainNode;
  private yielding = false;
  private spatial: GainNode;
  private flat: GainNode;
  private spatialVoices: Voice[] = [];
  private flatVoices: Voice[] = [];
  private loops = new Map<LoopId, Map<string, LoopVoice>>();
  private loopCount = 0;
  private lastVar = new Map<SoundId, number>();
  private lastAt = new Map<SoundId, number>();
  private lx = 0; private ly = 0; private lz = 0;
  private duckUntil = 0;
  private conv: ConvolverNode;
  private wet: GainNode;
  private swap = 0;

  constructor(readonly ctx: AudioContext, private bank: Bank) {
    const c = ctx;
    this.master = c.createGain();
    const trim = c.createGain(), limiter = c.createDynamicsCompressor();
    // запас перед лимитером: одиночный выстрел должен его лишь касаться, иначе громкое и среднее сравняются
    trim.gain.value = 0.62;
    limiter.threshold.value = -9; limiter.knee.value = 6; limiter.ratio.value = 18; limiter.attack.value = 0.002; limiter.release.value = 0.14;
    // у компрессора есть встроенная подкачка громкости, поэтому за ним — мягкий потолок
    const ceil = c.createWaveShaper(); ceil.curve = driveCurve(1.25);
    this.master.connect(trim).connect(limiter).connect(ceil).connect(c.destination);

    this.spatial = c.createGain(); this.flat = c.createGain();
    this.voiceIn = c.createGain(); this.musicIn = c.createGain(); this.duck = c.createGain();
    this.peopleIn = c.createGain(); this.peopleIn.gain.value = PEOPLE_GAIN; this.peopleIn.connect(this.master);
    this.under = c.createGain();
    this.spatial.connect(this.master); this.flat.connect(this.master); this.voiceIn.connect(this.master);
    this.musicIn.connect(this.duck).connect(this.under).connect(this.master);

    this.conv = c.createConvolver(); this.wet = c.createGain();
    this.conv.normalize = true;
    const send = (from: GainNode, k: number) => { const g = c.createGain(); g.gain.value = k; from.connect(g).connect(this.conv); };
    send(this.spatial, 0.5); send(this.flat, 0.14); send(this.voiceIn, 0.3);
    this.conv.connect(this.wet).connect(this.master);
    const office = room(null, c.sampleRate);
    this.conv.buffer = office.buffer; this.wet.gain.value = office.wet;

    for (let i = 0; i < SPATIAL_VOICES; i++) this.spatialVoices.push(this.voice(true));
    for (let i = 0; i < FLAT_VOICES; i++) this.flatVoices.push(this.voice(false));
  }

  /** Сменить помещение: зал казино отзывается не так, как открытое небо. */
  setRoom(level: LevelKey | null) {
    const { buffer, wet } = room(level, this.ctx.sampleRate), g = this.wet.gain;
    // отклик подменяем в тишине, иначе оборванный хвост щёлкнет
    g.cancelScheduledValues(0); g.setTargetAtTime(0, this.ctx.currentTime, 0.015);
    clearTimeout(this.swap);
    this.swap = window.setTimeout(() => { this.conv.buffer = buffer; g.setTargetAtTime(wet, this.ctx.currentTime, 0.06); }, 100);
  }

  private voice(spatial: boolean): Voice {
    const gain = this.ctx.createGain();
    if (!spatial) { gain.connect(this.flat); return { gain, lp: null, pan: null, src: null, from: 0, end: 0, loud: 0 }; }
    const lp = this.ctx.createBiquadFilter(), pan = this.panner();
    lp.type = 'lowpass'; lp.Q.value = 0;
    gain.connect(lp).connect(pan).connect(this.spatial);
    return { gain, lp, pan, src: null, from: 0, end: 0, loud: 0 };
  }

  panner(): PannerNode {
    return new PannerNode(this.ctx, { panningModel: 'equalpower', distanceModel: 'inverse', refDistance: 3, rolloffFactor: ROLLOFF, maxDistance: 200 });
  }

  distance(at: V3): number { return Math.hypot(at[0] - this.lx, at[1] - this.ly, at[2] - this.lz); }

  place(v: { lp: BiquadFilterNode | null; pan: PannerNode | null }, at: V3, ref: number, dist: number) {
    const p = v.pan, lp = v.lp;
    if (!p || !lp) return;
    p.positionX.value = at[0]; p.positionY.value = at[1]; p.positionZ.value = at[2];
    if (p.refDistance !== ref) p.refDistance = ref;
    lp.frequency.value = muffle(dist, ref);
  }

  listener(px: number, py: number, pz: number, fx: number, fy: number, fz: number) {
    this.lx = px; this.ly = py; this.lz = pz;
    const flatLen = Math.hypot(fx, fz);
    // взгляд строго вверх или вниз: «вправо» не определено, оставляем прошлую ориентацию
    const turn = flatLen > 1e-3;
    const ux = turn ? -fx * fy / flatLen : 0, uy = flatLen, uz = turn ? -fz * fy / flatLen : 0;
    const l = this.ctx.listener;
    if (l.positionX) {
      l.positionX.value = px; l.positionY.value = py; l.positionZ.value = pz;
      if (!turn) return;
      l.forwardX.value = fx; l.forwardY.value = fy; l.forwardZ.value = fz;
      l.upX.value = ux; l.upY.value = uy; l.upZ.value = uz;
    } else {
      // Firefox до сих пор знает только старые методы
      l.setPosition(px, py, pz);
      if (turn) l.setOrientation(fx, fy, fz, ux, uy, uz);
    }
  }

  play(id: SoundId, opt?: PlayOpt) {
    const def = SOUNDS[id];
    if (!def) throw new Error(`AUDIO_UNKNOWN_SOUND: нет рецепта для звука «${id}»`);
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (def.gap) {
      if (now - (this.lastAt.get(id) ?? -1) < def.gap) return;
      this.lastAt.set(id, now);
    }
    const list = this.bank.shot(id);
    if (list) { this.start(id, list, opt); return; }
    const asked = performance.now();
    void this.bank.needShot(id).then(() => {
      const ready = this.bank.shot(id);
      if (ready && performance.now() - asked < LATE_LIMIT_MS) this.start(id, ready, opt);
    });
  }

  private start(id: SoundId, list: readonly AudioBuffer[], opt?: PlayOpt) {
    const def = SOUNDS[id], at = opt?.at, vol = opt?.vol ?? 1, dist = at ? this.distance(at) : 0;
    const loud = vol * (at ? falloff(dist, def.ref) : 1) * 10 ** ((def.db + 14) / 20);
    if (loud < INAUDIBLE) return;
    const now = this.ctx.currentTime, v = this.take(at ? this.spatialVoices : this.flatVoices, loud, now);
    if (!v) return;
    let n = Math.floor(Math.random() * list.length);
    if (list.length > 1 && n === this.lastVar.get(id)) n = (n + 1) % list.length;
    this.lastVar.set(id, n);
    const src = this.ctx.createBufferSource(), jitter = def.jitter ?? DEFAULT_JITTER;
    src.buffer = list[n];
    const rate = (opt?.pitch ?? 1) * (1 + (Math.random() * 2 - 1) * jitter);
    src.playbackRate.value = rate;
    let when = now;
    const g = v.gain.gain;
    if (v.src && v.end > now) {
      // вытесняем чужой голос без щелчка
      const cur = g.value;
      g.cancelScheduledValues(now); g.setValueAtTime(cur, now); g.linearRampToValueAtTime(0, now + STEAL_FADE);
      v.src.stop(now + STEAL_FADE);
      when = now + STEAL_FADE + 0.001;
    } else { v.src?.disconnect(); g.cancelScheduledValues(0); }
    g.setValueAtTime(vol, when);
    if (at) this.place(v, at, def.ref, dist);
    src.connect(v.gain); src.start(when);
    v.src = src; v.from = when; v.end = when + list[n].duration / rate; v.loud = loud;
  }

  /** Свободный голос, а если таких нет — самый тихий из звучащих, но только если новый громче. */
  private take(pool: Voice[], loud: number, now: number): Voice | null {
    let worst: Voice | null = null, min = Infinity;
    for (const v of pool) {
      if (v.end <= now) return v;
      const left = v.loud * (1 - 0.7 * (now - v.from) / (v.end - v.from));
      if (left < min) { min = left; worst = v; }
    }
    return min < loud ? worst : null;
  }

  loop(id: LoopId, key: string, opt?: PlayOpt) {
    const def = LOOPS[id];
    if (!def) throw new Error(`AUDIO_UNKNOWN_LOOP: нет рецепта для длящегося звука «${id}»`);
    if (this.ctx.state !== 'running') return;
    const at = opt?.at, vol = opt?.vol ?? 1, now = this.ctx.currentTime;
    const dist = at ? this.distance(at) : 0, quiet = vol * (at ? falloff(dist, def.ref) : 1) < INAUDIBLE * 2;
    let group = this.loops.get(id);
    if (!group) { group = new Map(); this.loops.set(id, group); }
    let v = group.get(key);
    if (v && v.spatial !== !!at) { this.killLoop(v, now); group.delete(key); v = undefined; }
    if (!v) {
      if (quiet || this.loopCount >= MAX_LOOPS) return;
      const buf = this.bank.loop(id);
      if (!buf) { void this.bank.needLoop(id); return; }
      const node = this.voice(!!at), src = this.ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      node.gain.gain.value = 0;
      src.connect(node.gain); src.start(now, Math.random() * buf.duration);
      v = { id, spatial: !!at, gain: node.gain, lp: node.lp, pan: node.pan, src, seen: now, level: 0, dying: 0 };
      group.set(key, v); this.loopCount++;
    }
    v.seen = now;
    if (v.dying) { v.dying = 0; v.level = -1; }
    if (Math.abs(v.level - vol) > 0.01) { v.level = vol; v.gain.gain.cancelScheduledValues(now); v.gain.gain.setTargetAtTime(vol, now, 0.02); }
    const pitch = opt?.pitch ?? 1;
    if (Math.abs(v.src.playbackRate.value - pitch) > 0.004) v.src.playbackRate.value = pitch;
    if (at) this.place(v, at, def.ref, dist);
  }

  /** Гасит кольца, которые перестали просить; зовётся и по таймеру, чтобы струя не лилась вечно в свёрнутой вкладке. */
  housekeep() {
    const now = this.ctx.currentTime;
    for (const group of this.loops.values()) for (const [key, v] of group) {
      if (v.dying) { if (now > v.dying) { this.killLoop(v, now); group.delete(key); } }
      else if (now - v.seen > LOOP_TIMEOUT) {
        v.gain.gain.cancelScheduledValues(now); v.gain.gain.setTargetAtTime(0, now, LOOP_FADE_OUT);
        v.dying = now + LOOP_FADE_OUT * 6;
      }
    }
    if (this.duckUntil && now > this.duckUntil) { this.duckUntil = 0; this.duck.gain.setTargetAtTime(1, now, 0.35); }
  }

  private killLoop(v: LoopVoice, now: number) {
    v.gain.gain.cancelScheduledValues(now); v.gain.gain.setTargetAtTime(0, now, 0.01);
    v.src.onended = () => { v.src.disconnect(); v.gain.disconnect(); v.lp?.disconnect(); v.pan?.disconnect(); };
    v.src.stop(now + 0.08);
    this.loopCount--;
  }

  /** Люди говорят: музыка держится тише, пока не скажут false. Можно звать каждый кадр. */
  yieldMusic(on: boolean) {
    if (on === this.yielding) return;
    this.yielding = on;
    this.under.gain.setTargetAtTime(on ? MUSIC_UNDER : 1, this.ctx.currentTime, on ? 0.06 : 0.35);
  }

  /** Музыка уступает место репликам и крупным событиям. */
  duckMusic(seconds: number, depth: number) {
    const now = this.ctx.currentTime;
    this.duck.gain.cancelScheduledValues(now); this.duck.gain.setTargetAtTime(depth, now, 0.06);
    this.duckUntil = Math.max(this.duckUntil, now + seconds);
  }
}
