import { plural } from '../../shared/plural';
import type { Award } from '../../shared/protocol';
import type { Player } from '../../shared/schema';

/** Награды по итогам боя: только за реальные достижения, не больше пяти. */
export function awards(players: Player[]): Award[] {
  const out: Award[] = [];
  const top = (icon: string, title: string, score: (p: Player) => number, text: (p: Player, v: number) => string, min = 1) => {
    let best: Player | null = null, value = min - 1e-9;
    for (const p of players) { const v = score(p); if (v > value) { best = p; value = v; } }
    if (best) out.push({ icon, title, name: best.name, hero: best.hero, team: best.team, text: text(best, value) });
  };
  top('👑', 'Незаменимый сотрудник', (p) => p.score.kills, (_, v) => `${plural(v, 'убийство', 'убийства', 'убийств')}. Премию не дадут всё равно.`);
  top('💦', 'Золотой дождь квартала', (p) => p.score.peed, (_, v) => `Обоссал коллег: ${v}. Ковролин списан.`);
  top('🤣', 'Токсик года', (p) => p.score.mocked, (_, v) => `Осмеял ${plural(v, 'раз', 'раза', 'раз')}. Эйчар уже в пути.`);
  top('🪦', 'Балласт команды', (p) => p.score.deaths, (_, v) => `Умер ${plural(v, 'раз', 'раза', 'раз')}. Зато стабильно.`, 3);
  top('🧮', 'Сжёг весь бюджет', (p) => (p.score.kills < 3 ? 0 : p.score.damage), (_, v) => `${v} урона. Окупаемость — никогда.`);
  top('🤝', 'Чужая слава', (p) => p.score.assists, (_, v) => `${plural(v, 'помощь', 'помощи', 'помощей')}. Начальник доложил как свои.`, 2);
  return out.slice(0, 5);
}
