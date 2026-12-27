/** Кто разговаривает в прохождении: имя, портрет и голос. */
export interface Speaker { name: string; color: string; /** Высота и темп голоса, 1 — обычные. */ pitch: number; rate: number; robot?: boolean }

export const SPEAKERS = {
  /** Старый помощник-скрепка: уволен в 2007-м, теперь помогает людям. */
  clip: { name: 'Скрепыч', color: '#ffd23f', pitch: 1.5, rate: 1.15 },
  /** Главный злодей: искусственный директор, говорит из всех громкоговорителей. */
  director: { name: 'ДИРЕКТОР.EXE', color: '#ff3b47', pitch: 0.55, rate: 0.9, robot: true },
  hr: { name: 'Генеральная Эйчарица', color: '#ff4fa3', pitch: 1.25, rate: 1.05 },
  legacy: { name: 'Легаси', color: '#7cff5b', pitch: 0.45, rate: 0.75, robot: true },
  hand: { name: 'Шестипалый', color: '#ff6b35', pitch: 0.8, rate: 1.3, robot: true },
  deadline: { name: 'Дедлайн', color: '#ff3b47', pitch: 0.6, rate: 1.35 },
  bull: { name: 'Бык-Пузырь', color: '#ffd23f', pitch: 0.7, rate: 1 },
  bill: { name: 'Счёт за облако', color: '#22d3ee', pitch: 0.5, rate: 0.85 },
} satisfies Record<string, Speaker>;
export type SpeakerKey = keyof typeof SPEAKERS;

/** Чьим голосом босс кричит посреди боя: ключ моба → говорящий. Рядовые мобы молчат, им голос не положен. */
const BOSS_VOICE: Readonly<Record<string, SpeakerKey>> = {
  'hr:boss': 'hr', 'cables:worm': 'legacy', 'slop:hand': 'hand', 'train:deadline': 'deadline', 'vc:bull': 'bull', 'cloud:bill': 'bill', 'core:director': 'director',
};
export function bossVoice(kind: string): SpeakerKey {
  const who = BOSS_VOICE[kind];
  if (!who) throw new Error(`BOSS_VOICE_MISSING: боссу «${kind}» не назначен голос в shared/story/speakers.ts`);
  return who;
}
