/** Парадный зал: фейсконтроль, галстук основателя, акулы из аквариума. */
import type { V3 } from '../../../../shared/protocol';
import { GEAR } from '../../../../shared/sim/step';
import { FOUNTAIN, PITCH } from '../../../../shared/story/levels/vc/layout';
import { SPAWNS } from '../../../../shared/story/levels/vc/points';
import type { Flow, Section, Stage } from '../../api';
import { chatter, gather, mop } from './kit';

const MATS: V3[] = [[-55, 0.8, 18.6], [-37, 0.8, 18.6]];
export const entrance: Section = {
  title: 'Парадный зал', spawn: SPAWNS[0],
  *run(s: Stage): Flow {
    s.mood('explore'); s.cue('scan', { n: 0 }); s.cue('tie');
    yield* s.cinema({ from: [-46, 12.4, 42], to: [-46, 7.6, 34], look: [-46, 5.4, 6], seconds: 5.4, title: 'ВДОВИЙ КЭПИТАЛ', sub: 'Подземный фонд. Вход по одёжке, выход по решению совета' });
    s.say('director', 'Добро пожаловать в фонд «Вдовий кэпитал». Мы инвестируем в мечты. Чужие. За ваш счёт.');
    s.goal('Пройди фейсконтроль', { hint: 'Рамка — в конце зала, под золотой головой', at: [-46, 1.4, 8] });
    s.go(chatter(s, 6.5, 20, [['clip', 'Казино и банк в одном подвале. Видите быка над дверью? Он настоящий. Был в отпуске, пока рынок падал.']]));
    yield* s.reach({ box: [-52, 0, 4.5, -40, 4, 13] }, 'any');
    s.cue('scan', { n: -1 });
    s.announce('ОТКАЗАНО', 'Дресс-код: галстук. Или миллиард', 'warn');
    s.say('director', 'Обнаружены люди без галстука. Охрана, предложите им опцион на выход.');
    s.mood('fight'); s.goal('Отбейся от охраны', { icon: 'kill' });
    const first = s.wave([
      { kind: 'intern', at: [[-61.6, 0, 8], [-31.6, 0, 9.4], [-52, 0, 29]], n: 3, how: 'poof' },
      { kind: 'hr', at: [[-55.4, 0, 7], [-36.6, 0, 7.8]], n: 1, how: 'door' },
    ], { every: 1.6 });
    yield* mop(s, first, 70);

    s.mood('explore');
    yield* mats(s);
    s.goal('Возьми галстук основателя', { hint: 'E — взять. Одного галстука хватит на всех: дресс-код у них один на компанию', at: [-46, 1.8, 26.2], icon: 'item' });
    yield* s.use('a_tie');

    // Галстук могут уронить: своя модель груза узнаёт, где он лежит, только от нас.
    let lies: V3 | undefined;
    s.go((function* () { for (let n = 0; ; n++) { const c = s.squad.find((p) => p.gear & GEAR.CARRY); if (c) lies = [c.x, c.y, c.z]; if (lies && n % 30 === 0) s.cue('tie', { p: lies }); yield; } })());
    // Сигнализация: из аквариума выходят владельцы долей.
    s.cue('tank'); s.mood('fight');
    s.say('bull', 'КТО ТРОГАЕТ МОЙ ГАЛСТУК?! Акулы! Фас! Доля — по факту!');
    s.goal('Донеси галстук до рамки', { hint: 'Плавник плывёт по полу: стреляй в него или отпрыгни, когда круг под ногами', at: [-41.4, 1.4, 7.6], icon: 'item' });
    const hunt = s.wave([
      { kind: 'vc:shark', at: [[-63.4, 0, 14], [-63.4, 0, 27], [-62.8, 0, 20]], n: 1.4, how: 'drop' },
      { kind: 'vc:bandit', at: [[-54.6, 0, 14.6], [-37.6, 0, 27.6]], n: 0.7, how: 'door' },
    ], { every: 2.2 });
    s.go((function* () { yield* s.wait(6); s.say('clip', 'Венчурные акулы! Ныряют прямо в мрамор. Насмешку не терпят: осмей — вынырнет ругаться.'); })());
    yield* s.use('a_scan');
    s.cue('scan', { n: 1 }); s.set('a_gate', true);
    s.announce('ДРЕСС-КОД ПРИНЯТ', 'Остальное простят', 'win');
    s.goal('Добей охрану зала', { icon: 'kill' });
    yield* mop(s, hunt, 60);
    s.mood('explore');
    s.say('clip', 'Дальше питч-зал. Говорите уверенно и ничего по существу. Бухгалтерия, кстати, на следующем этаже.');
    s.goal('В питч-зал', { at: [-46, 1.4, 3] });
    yield* gather(s, { box: [-49.5, 0, -3, -42.5, 4, 5.4] }, { box: [PITCH.x0, -3, PITCH.z0, PITCH.x1, 8, PITCH.z1] });
  },
};

/** Две плиты по разные стороны фонтана: витрина открыта, пока стоят на обеих. */
function* mats(s: Stage): Flow {
  s.say('clip', 'Галстук основателя — в витрине у лестницы. Сигнализация узнаёт важных людей: встаньте на оба VIP-коврика сразу.');
  s.goal('Встаньте на оба VIP-коврика одновременно', { hint: 'По одному с каждой стороны фонтана. Коврик помнит тебя ещё шесть секунд', at: MATS, icon: 'use' });
  s.arm('a_vip0', true); s.arm('a_vip1', true);
  s.go((function* () {
    yield* s.until(() => s.used('a_vip0') || s.used('a_vip1'));
    s.mood('fight'); s.wave([{ kind: 'intern', at: [[-46, 0, 10], [-50, 0, 28], [-41, 0, 28]], n: 2, how: 'poof' }]);
  })());
  for (let both = 0; both < 40;) { both = s.used('a_vip0') && s.used('a_vip1') ? both + 1 : 0; yield; }
  s.arm('a_vip0', false); s.arm('a_vip1', false);
  s.set('a_case', true); s.cue('jackpot', { p: [FOUNTAIN[0], 4, FOUNTAIN[2]] });
}
