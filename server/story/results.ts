/** Итоги уровня: звёзды и награды отряда. */
import { plural } from '../../shared/plural';
import type { Award, StoryResult } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import { nextLevel } from '../../shared/story';
import type { StoryLevel } from '../../shared/story/types';
import { awards } from '../room/awards';
import type { Crew, Member } from './crew';

/** За сколько секунд надо пройти уровень «Стажёру», чтобы получить третью звезду. */
const FAST_SEC = 12 * 60;
const MAX_AWARDS = 6;

/**
 * Три звезды — отряд ни разу не лёг целиком: на «Мидле» и «Сеньоре» этого достаточно, «Стажёру» нужно ещё уложиться в 12 минут.
 * Две — ложились не больше трёх раз (или «Стажёр» шёл не спеша). Одна — дошли, и на том спасибо.
 */
export function stars(wipes: number, hard: number, seconds: number): number {
  if (wipes === 0) return hard >= 1 || seconds <= FAST_SEC ? 3 : 2;
  return wipes <= 3 ? 2 : 1;
}

export function resultOf(level: StoryLevel, hard: number, wipes: number, seconds: number, players: Player[], crew: Crew): StoryResult {
  const own: Award[] = [];
  const top = (icon: string, title: string, score: (m: Member, p: Player) => number, text: (v: number) => string, min = 1) => {
    let best: Player | null = null, value = min - 1;
    for (const p of players) { const v = score(crew.of(p), p); if (v > value) { best = p; value = v; } }
    if (best) own.push({ icon, title, name: best.name, hero: best.hero, team: best.team, text: text(value) });
  };
  top('🩹', 'Первая линия поддержки', (_, p) => p.score.revived, (v) => `Поднял коллег ${plural(v, 'раз', 'раза', 'раз')}. Заявка закрыта, оцените обслуживание.`);
  top('🛏️', 'Горизонтальный рост', (m) => m.downs, (v) => `Прилёг ${plural(v, 'раз', 'раза', 'раз')}. Пол тёплый, коллеги добрые.`, 2);
  top('🕳️', 'Исследователь пропастей', (m) => m.falls, (v) => `Сорвался ${plural(v, 'раз', 'раза', 'раз')}. Дно изучено, отчёт прилагается.`, 2);
  top('🔘', 'Старший по кнопкам', (m) => m.uses, (v) => `Нажал, дёрнул и притащил: ${v}. Инструкцию не читал.`, 3);
  return { level: level.key, next: nextLevel(level.key)?.key ?? null, seconds: Math.round(seconds), wipes, hard, stars: stars(wipes, hard, seconds), awards: [...own, ...awards(players)].slice(0, MAX_AWARDS) };
}
