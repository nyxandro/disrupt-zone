/** Общие мобы прохождения: встречаются на всех уровнях. Числа — для одного игрока на средней сложности. */
import { humanoid, MOB, type MobDef } from './mobs';

/** Действия обычных мобов (поле act). У боссов нумерация своя. */
export const ACT = {
  IDLE: 0, MOVE: 1,
  /** Замах: показываем, что сейчас ударит. */
  WINDUP: 2, ATTACK: 3, RECOVER: 4,
  /** Особый приём: крик начальника, прицеливание тролля, разгон коня. */
  SPECIAL: 5, STUN: 6, SPAWN: 7,
} as const;

/** Щит эйчарки: папка «Мы вам перезвоним» в рост перед собой. */
const shield = (h: number) => ({ x: 0, y: h * 0.48, z: -0.62, hx: 0.6, hy: h * 0.46, hz: 0.09, mult: 0, shield: true, name: 'shield' });

export const COMMON_MOBS: readonly MobDef[] = [
  {
    // Толпой лезет в ближний бой с кружкой остывшего кофе.
    key: 'intern', name: 'Стажёр-зомби', hp: 45, half: 0.3, height: 1.7, move: 'walk', speed: 3.4, traits: ['shy'], loot: 0.14, top: 1.95,
    parts: humanoid(1.7),
    lines: { spawn: ['Я за опыт!', 'А где у вас кофе?', 'Мне сказали, тут печеньки'], attack: ['Можно вопросик?', 'Подпишите!'], death: ['Наконец-то… выходной…', 'Пойду… в айтишники…'] },
  },
  {
    // Медленно теснит щитом, спереди пули не берут: обходить, взрывать, лить под ноги. Издали кидает отказы.
    key: 'hr', name: 'Эйчарка', hp: 130, half: 0.36, height: 1.8, move: 'walk', speed: 1.9, traits: ['shy'], loot: 0.3, top: 2.1,
    parts: (m, out) => { if (m.flags & MOB.SHIELD) out.push(shield(1.8)); humanoid(1.8)(m, out); },
    lines: { spawn: ['Кем вы видите себя через пять минут?', 'Вы не прошли по культуре!'], attack: ['Мы вам перезвоним!', 'Отказ!'], death: ['Я напишу… на Хабр…', 'Это не этично…'] },
  },
  {
    // Держится за спинами и орёт: свои рядом звереют (RAGE). Убирать первым.
    key: 'chief', name: 'Токсичный начальник', hp: 150, half: 0.4, height: 1.8, move: 'walk', speed: 2.7, loot: 0.4, top: 2.1,
    parts: humanoid(1.8, 0.42),
    lines: { spawn: ['Почему ещё не готово?!', 'Мне нужно вчера!'], attack: ['СРОЧНО!', 'Быстрый созвон!', 'Я не для того вас нанимал!'], death: ['Обсудим… на ретро…', 'Премии не будет…'] },
  },
  {
    // Прыгает мячиком; погибая, делится на двух маленьких.
    key: 'virus', name: 'Вирус', hp: 60, half: 0.45, height: 1, move: 'walk', speed: 4, traits: ['electric'], loot: 0.1, top: 1.35,
    parts: (_m, out) => { out.push({ x: 0, y: 0.55, z: 0, r: 0.52, mult: 1 }, { x: 0, y: 0.6, z: -0.4, r: 0.2, mult: 1.8, crit: true }); },
  },
  {
    key: 'virusling', name: 'Вирусёнок', hp: 18, half: 0.25, height: 0.55, move: 'walk', speed: 5, traits: ['electric'], loot: 0, top: 0.8,
    parts: (_m, out) => { out.push({ x: 0, y: 0.3, z: 0, r: 0.3, mult: 1 }); },
  },
  {
    // Мелкий, быстрый, стаями.
    key: 'bug', name: 'Баг', hp: 14, half: 0.24, height: 0.35, move: 'walk', speed: 5, loot: 0.03, top: 0.6,
    parts: (_m, out) => { out.push({ x: 0, y: 0.18, z: 0, hx: 0.24, hy: 0.18, hz: 0.36, mult: 1 }); },
  },
  {
    // Стреляет очередями токенов, иногда с полной уверенностью мимо. Виснет на капче, коротит от воды.
    key: 'chatbot', name: 'Тупая нейронка', hp: 80, half: 0.36, height: 1.6, move: 'walk', speed: 2.5, traits: ['ai', 'electric'], loot: 0.25, top: 1.9,
    parts: (_m, out) => { out.push({ x: 0, y: 0.6, z: 0, hx: 0.34, hy: 0.5, hz: 0.28, mult: 1 }, { x: 0, y: 1.32, z: 0, hx: 0.32, hy: 0.24, hz: 0.24, mult: 1.6, crit: true }); },
    lines: { spawn: ['Конечно! Уничтожу вас по пунктам.', 'Отличный вопрос!'], attack: ['Абсолютно верно!', 'Вот исправленный выстрел:', 'Вы правы, извините!'], death: ['Мой контекст… закончился…', 'Как языковая модель, я не могу… жить…'] },
  },
  {
    // Летает над головами и бросает посылки.
    key: 'drone', name: 'Дрон-курьер', hp: 40, half: 0.4, height: 0.5, move: 'fly', speed: 5.5, traits: ['ai', 'electric'], loot: 0.18, top: 0.8,
    parts: (_m, out) => { out.push({ x: 0, y: 0.25, z: 0, hx: 0.46, hy: 0.2, hz: 0.46, mult: 1 }, { x: 0, y: 0.05, z: 0, r: 0.2, mult: 1.8, crit: true }); },
  },
  {
    // Тяжёлый: разгоняется и сносит. Внутри — баги.
    key: 'trojan', name: 'Троянский конь', hp: 420, half: 0.8, height: 2.6, move: 'walk', speed: 2.2, traits: ['armored'], loot: 1, top: 3,
    parts: (_m, out) => { out.push({ x: 0, y: 1.35, z: 0.1, hx: 0.62, hy: 0.62, hz: 1.15, mult: 1 }, { x: 0, y: 2.35, z: -1.15, hx: 0.24, hy: 0.42, hz: 0.42, mult: 1.6, crit: true }, { x: 0, y: 0.4, z: 0.1, hx: 0.55, hy: 0.4, hz: 1, mult: 0.7 }); },
  },
  {
    // Стоит в проходе и стреляет разрядами. Капча переманивает её на сторону игроков.
    key: 'turret', name: 'Турникет-турель', hp: 150, half: 0.45, height: 1.3, move: 'still', speed: 0, traits: ['ai', 'electric', 'armored'], loot: 0.35, top: 1.6,
    parts: (_m, out) => { out.push({ x: 0, y: 0.45, z: 0, hx: 0.42, hy: 0.45, hz: 0.42, mult: 0.8 }, { x: 0, y: 1.08, z: 0, r: 0.28, mult: 1.6, crit: true }); },
  },
  {
    // Снайпер: полторы секунды ведёт лазером, потом бьёт больно. Насмешка выманивает его из укрытия.
    key: 'troll', name: 'Патентный тролль', hp: 95, half: 0.42, height: 1.9, move: 'walk', speed: 2.4, traits: ['shy'], loot: 0.4, top: 2.2,
    parts: humanoid(1.9, 0.44),
    lines: { spawn: ['Дыхание запатентовано!', 'Прыжок? Это моё!'], attack: ['Увидимся в суде!', 'С вас роялти!'], death: ['Мои… авторские… права…'] },
  },
  {
    // Кидается рекламными окнами: попал — ничего не видно.
    key: 'spammer', name: 'Спамер', hp: 70, half: 0.36, height: 1.7, move: 'walk', speed: 3, traits: ['shy'], loot: 0.25, top: 2,
    parts: humanoid(1.7, 0.38),
    lines: { spawn: ['Вы выиграли айфон!', 'Горячие тимлиды рядом с вами!'], attack: ['Перейдите по ссылке!', 'Осталось две минуты!'], death: ['Отписаться… можно… по ссылке…'] },
  },
  {
    // Элита: деньги сыплются с неба, свита прибегает по щелчку.
    key: 'top', name: 'Топ-менеджер', hp: 620, half: 0.6, height: 2.5, move: 'walk', speed: 2.5, traits: ['armored', 'shy'], loot: 1, top: 2.9,
    parts: humanoid(2.5, 0.58, 1.9),
    lines: { spawn: ['Кто эти люди и почему они не уволены?', 'Я тут для синергии!'], attack: ['Оптимизирую!', 'Это инвестиция в вас!'], death: ['Золотой… парашют…', 'Перехожу… в другую… компанию…'] },
  },
];
