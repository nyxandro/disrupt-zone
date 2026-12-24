/** Три маяка: свободное небо. «Амазонка» ждёт линзу с соседней кочки, «Ажур» — двух человек на плитах, «Гугля» — согласия на cookies. */
import type { V3 } from '../../../../shared/protocol';
import { LIGHTS } from '../../../../shared/story/levels/cloud/spots';
import type { Flow, Section, Stage } from '../../api';
import { air, isle, mid, press, round, unstick } from './kit';

/** Метка маяка — у входа, а не в башне: к ней ведут и людей, и ботов. */
const DOOR: Record<Beacon, V3> = { amazon: [-28.2, 10, 32.8], azure: [-26, 23, 7], google: [31.4, 18, 14.4] };
type Beacon = keyof typeof LIGHTS;
/** Сколько держать обе плиты, с. */
const FACTORS = 2.5;

function* beacons(s: Stage): Flow {
  s.jetpacks(true);
  s.mood('fight');
  s.say('clip', 'Узел маршрутизации. Впереди грозовой фронт, без света трёх маяков его не пробить. Маяки держат три конкурента, и все три врут.');
  s.goal('Отбейте узел', { icon: 'kill' });
  const hub = s.wave([{ kind: 'chatbot', at: round('hub', 4, 0.4, 0.66), n: 2 }, { kind: 'spammer', at: round('hub', 3, 1, 0.7), n: 1 }, { kind: 'cloud:architect', at: [[4, 18, 15]], n: 1 }, { kind: 'cloud:invoice', at: air('hub', 5, 6, 1.5), n: 1 }], { every: 1.2 });
  yield* hub.cleared();
  s.cue('whale', { n: 2 });

  let lit = 0;
  const left = new Set(Object.keys(LIGHTS) as Beacon[]);
  /** Что сейчас просит маяк: по этому ведём ботов, к одному маяку за раз. */
  const ask = new Map<Beacon, () => string>();
  const task = () => s.goal('Зажгите три маяка', { hint: 'Можно разделиться. На «Гуглю» бросает облако-батут, на остальные — кочками на джетпаке', need: 3, have: lit, at: [...left].map((k) => DOOR[k]), icon: 'use' });
  const done = (k: Beacon, line: string) => {
    left.delete(k); lit++; s.cue('beam', { n: Object.keys(LIGHTS).indexOf(k), p: LIGHTS[k] });
    s.say('clip', line); if (left.size) task(); else s.progress(3);
  };
  task();

  const amazon = function* (): Flow {
    yield* s.reach(isle('amazon', 9), 'any');
    const w = s.wave([{ kind: 'drone', at: air('amazon', 4, 6, 1.4), n: 2 }, { kind: 'spammer', at: [[-26, 9, 34.4], [-33.6, 9, 27.8]], n: 1 }, { kind: 'chatbot', at: [[-28, 9, 28], [-34.4, 9, 33.2]], n: 1 }], { every: 1.6 });
    s.say('clip', '«Амазонка»: доставим всё, кроме линзы. Линза на кочке повыше. Принесите — руки будут заняты, стрелять не выйдет.');
    s.arm('lamp', true); ask.set('amazon', () => (s.used('lamp') ? 'lampBase' : 'lamp'));
    const off = s.go(unstick(s, () => [s.used('lamp') ? 'lampBase' : 'lamp']));
    yield* s.use('lampBase');
    off();
    done('amazon', '«Амазонка» светит! За доставку света уже списали.');
    yield* w.cleared();
  };
  const azure = function* (): Flow {
    yield* s.reach(isle('azure', 9), 'any');
    const w = s.wave([{ kind: 'cloud:architect', at: [[-24, 26, 1]], n: 1 }, { kind: 'cloud:invoice', at: air('azure', 4, 5), n: 2 }], { every: 1.2 });
    s.say('clip', '«Ажур» просит второй фактор. Факторов два, плиты две: встаньте на обе разом. Одному плита поверит на шесть секунд.');
    s.arm('plateA', true); s.arm('plateB', true); ask.set('azure', () => (s.used('plateA') ? 'plateB' : 'plateA'));
    const off = s.go(unstick(s, () => ['plateA', 'plateB']));
    for (let held = 0; held < FACTORS * 60; yield) held = s.used('plateA') && s.used('plateB') ? held + 1 : Math.max(0, held - 1);
    off(); s.arm('plateA', false); s.arm('plateB', false);
    done('azure', '«Ажур» подтвердил, что вы — это вы. Он не уверен, но подтвердил.');
    yield* w.cleared();
  };
  const google = function* (): Flow {
    yield* s.reach(isle('google', 9), 'any');
    const w = s.wave([{ kind: 'cloud:invoice', at: air('google', 5, 5), n: 4 }, { kind: 'chatbot', at: [[36.4, 17, 17.8], [28.4, 17, 14.6], [33.6, 17, 8]], n: 2 }], { every: 1.8 });
    s.say('clip', '«Гугля» не светит, пока вы не примете cookies. Их тысяча четыреста восемьдесят восемь. Держите E, остальные прикрывают.');
    ask.set('google', () => 'cookie');
    yield* press(s, 'cookie');
    done('google', '«Гугля» теперь знает о вас всё и поэтому светит вслед.');
    yield* w.cleared();
  };
  const lead = s.go(leader(s, left, ask));
  yield* s.all(amazon(), azure(), google());
  lead(); s.guide(null);

  s.set('front', true); s.set('tail', true);
  s.cue('front');
  yield* s.cinema({ from: [12, 24, 32], to: [6, 20.5, 25], look: [4, 17, -8], seconds: 5.4, title: 'ФРОНТ ПРОБИТ', sub: 'Три луча, три счёта, одна дыра в туче' });
  s.mood('explore');
  s.say('director', 'Свет маяков тарифицируется по люмену. Счёт уже в пути. Он крупный.');
  s.goal('В грозу, по ветру', { hint: 'Попутный ветер помогает: летите к пролому', at: [mid('m3', 1), mid('t1', 1)] });
  yield* s.reach(isle('t1'));
}

/** Ведёт ботов: ближний из незажжённых маяков, пока он не загорится. */
function* leader(s: Stage, left: ReadonlySet<Beacon>, ask: ReadonlyMap<Beacon, () => string>): Flow {
  let now: Beacon | null = null;
  for (;; yield* s.wait(0.5)) {
    if (!now || !left.has(now)) {
      const p = s.squad.find((x) => !x.bot) ?? s.squad[0];
      if (!p || !left.size) continue;
      const far = (k: Beacon) => Math.hypot(DOOR[k][0] - p.x, DOOR[k][1] - p.y, DOOR[k][2] - p.z);
      now = [...left].sort((a, b) => far(a) - far(b))[0];
    }
    const use = ask.get(now)?.();
    s.guide(use ? { use } : { go: DOOR[now] });
  }
}

export const BEACONS: Section = {
  title: 'Три маяка', spawn: [{ x: 4, y: 14, z: 32, yaw: 0 }, { x: 2, y: 14, z: 32.6, yaw: 0 }, { x: 6, y: 14, z: 32.4, yaw: 0 }], on: { up: true, pay: true }, run: beacons,
};
