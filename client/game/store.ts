import { HEROES } from '../../shared/heroes';
import { VERSION } from '../changelog';
import { MAX_NAME_LEN } from '../../shared/config';
import type { Settings, StoryProgress } from '../contracts';
import type { StoryResult } from '../../shared/protocol';
import type { LevelKey } from '../../shared/maps/types';
import { LEVELS } from '../../shared/story';

const KEY = 'disrupt-zone';
interface Saved { name: string; hero: number; settings: Settings; /** Лучшее по каждому пройденному уровню. */ story: StoryProgress; /** Про какую версию уже прочитано «Что нового». */ seen: string }

const initial = (): Saved => ({
  // Новичку всё в игре новое: окно с изменениями ему ни к чему.
  name: '', hero: Math.floor(Math.random() * HEROES.length), story: {}, seen: VERSION,
  settings: { sensitivity: 1, fov: 85, quality: 'medium', master: 0.8, music: 0.35, voice: 0.9, talk: true, mic: 1, people: 1, invertY: false, showFps: true, fullscreen: true },
});

/** Ник, герой и настройки живут в браузере. Повреждённая запись — это просто чистый старт. */
export function load(): Saved {
  const base = initial();
  const raw = localStorage.getItem(KEY);
  if (!raw) return base;
  try {
    const s = JSON.parse(raw) as Partial<Saved>;
    return {
      name: typeof s.name === 'string' ? s.name.slice(0, MAX_NAME_LEN) : base.name,
      hero: typeof s.hero === 'number' && HEROES[s.hero] ? s.hero : base.hero,
      settings: { ...base.settings, ...s.settings },
      story: readProgress(s.story),
      // Записи без версии сделаны до того, как версии появились.
      seen: typeof s.seen === 'string' ? s.seen : '',
    };
  } catch (e) {
    console.warn('SETTINGS_BROKEN: сохранённые настройки не читаются, начинаем с чистых', e);
    return base;
  }
}
/** Берём только то, что похоже на наши записи: остальное считаем непройденным. */
function readProgress(raw: unknown): StoryProgress {
  const out: StoryProgress = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const { key } of LEVELS) {
    const r = (raw as StoryProgress)[key];
    if (r && [r.stars, r.best, r.hard].every(Number.isFinite)) out[key] = { stars: r.stars, best: r.best, hard: r.hard };
  }
  return out;
}

/** Записать пройденный уровень: звёзды, время и сложность запоминаются лучшие, каждое само по себе. */
export function record(p: StoryProgress, r: StoryResult): StoryProgress {
  const key = r.level as LevelKey, was = p[key];
  return { ...p, [key]: { stars: Math.max(r.stars, was?.stars ?? 0), best: Math.min(r.seconds, was?.best ?? Infinity), hard: Math.max(r.hard, was?.hard ?? 0) } };
}

export const save = (s: Saved) => localStorage.setItem(KEY, JSON.stringify(s));
