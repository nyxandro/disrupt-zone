/** Звуковой движок: всё синтезируется кодом, буферы готовятся в фоне ещё до первого клика. */
import type { HeroId } from '../../shared/heroes';
import type { LevelKey } from '../../shared/maps/types';
import type { V3 } from '../../shared/protocol';
import type { AudioEngine, CreateAudio, SoundId } from '../contracts';
import { Babble, planSyllables } from './babble';
import { Bank } from './bank';
import { Mixer, type PlayOpt } from './mixer';
import { Music, type MusicMode } from './music';
import { Speech } from './speech';
import { planSpeech } from './voicebox';

const HOUSEKEEP_MS = 50;
/** Под крупные события музыка приседает: секунды и глубина. */
const DUCK: Partial<Record<SoundId, readonly [number, number]>> = { win: [2.6, 0.12], lose: [2.3, 0.12], go: [0.9, 0.4], streak: [1, 0.5], sad: [1.8, 0.4], captcha: [1.4, 0.3], checkpoint: [1.5, 0.45], down: [1.4, 0.45], alarm: [1.8, 0.5] };
/** Исполинов слышно поверх музыки, где бы они ни стояли. */
const DUCK_ANYWHERE: Partial<Record<SoundId, readonly [number, number]>> = { bossRoar: [2, 0.35], bossDie: [4.2, 0.2] };

interface Live { mix: Mixer; speech: Speech; music: Music }

/** Ухо слышит громкость логарифмически: квадрат делает ползунок ровным по ощущению. */
const taper = (v: number) => v * v;

export const createAudio: CreateAudio = () => {
  const bank = new Bank();
  // Синтез звуков не должен отбирать процессор у загрузки мира: ждём первой передышки.
  if ('requestIdleCallback' in window) requestIdleCallback(() => bank.preload(), { timeout: 8000 }); else setTimeout(() => bank.preload(), 2500);
  let live: Live | null = null;
  let mode: MusicMode = 'off', level: LevelKey | null = null;
  const volume = { master: 1, music: 1, voice: 1 };

  const applyVolume = () => {
    if (!live) return;
    const t = live.mix.ctx.currentTime;
    live.mix.master.gain.setTargetAtTime(taper(volume.master), t, 0.03);
    live.mix.musicIn.gain.setTargetAtTime(taper(volume.music), t, 0.03);
    live.mix.voiceIn.gain.setTargetAtTime(taper(volume.voice), t, 0.03);
    live.speech.setVolume(volume.master, volume.voice);
  };

  const wake = () => {
    const ctx = live?.mix.ctx;
    if (ctx && ctx.state !== 'running') ctx.resume().catch((e) => console.error('AUDIO_UNLOCK_FAILED: браузер не включил звук', e));
  };

  const engine: AudioEngine = {
    unlock() {
      if (!live) {
        const ctx = new AudioContext({ latencyHint: 'interactive' });
        const mix = new Mixer(ctx, bank);
        live = { mix, speech: new Speech(mix, new Babble(mix, bank), bank), music: new Music(ctx, bank, mix.musicIn) };
        applyVolume();
        if (level) { live.music.theme(level); mix.setRoom(level); }
        live.music.set(mode);
        // отдельно от кадров игры: в свёрнутой вкладке кадров нет, а музыка и затухания нужны
        const { mix: m, speech, music } = live;
        // первый жест мог не засчитаться (Esc, касание), а система — усыпить звук позже: пробуем на каждом следующем
        for (const e of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(e, wake, { passive: true });
        setInterval(() => { m.housekeep(); music.tick(); speech.pump(); }, HOUSEKEEP_MS);
      }
      wake();
    },
    listener(p, f) { live?.mix.listener(p.x, p.y, p.z, f.x, f.y, f.z); },
    play(id, opt?: PlayOpt) {
      if (!live) return;
      live.mix.play(id, opt);
      const d = DUCK_ANYWHERE[id] ?? (opt?.at ? undefined : DUCK[id]);
      if (d) live.mix.duckMusic(d[0], d[1]);
    },
    loop(id, key, opt?: PlayOpt) { live?.mix.loop(id, key, opt); },
    // до первого клика звука нет, но длина реплики нужна: по ней живут рот и пузырь
    say(text: string, hero: HeroId, at?: V3) { return live ? live.speech.say(text, hero, at) : planSyllables(text, hero).seconds; },
    speak(who, text) { return live ? live.speech.tell(who, text) : planSpeech(text, who).seconds; },
    theme(to) {
      if (to === level) return;
      level = to;
      if (to) bank.story(to);
      live?.music.theme(to); live?.mix.setRoom(to);
    },
    music(m) { mode = m; live?.music.set(m); },
    setVolume(v) {
      for (const k of ['master', 'music', 'voice'] as const) if (!(v[k] >= 0 && v[k] <= 1)) throw new Error(`AUDIO_BAD_VOLUME: громкость «${k}» должна быть от 0 до 1, пришло ${v[k]}`);
      Object.assign(volume, { master: v.master, music: v.music, voice: v.voice });
      applyVolume();
    },
    update() { live?.mix.housekeep(); },
  };
  return engine;
};
