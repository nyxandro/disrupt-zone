/** Чем звучат мобы: удары и крики — по смене действия, выстрелы — по снаряду, остальное — по разовым выходкам. */
import type { V3 } from '../../shared/protocol';
import type { MobShot, ProjectileKind } from '../../shared/sim/projectile';
import { ACT } from '../../shared/story/common';
import type { AudioEngine, SoundId } from '../contracts';
import type { Live } from './mobs-view';

type Cue = readonly [SoundId, number, number?];
/** Моб и его действие → звук, громкость, высота. Боссы звучат сами: у них свои действия. */
const ACTS: Record<string, Partial<Record<number, Cue>>> = {
  intern: { [ACT.ATTACK]: ['swing', 0.6, 0.9] },
  hr: { [ACT.ATTACK]: ['shieldHit', 0.5, 0.8] },
  bug: { [ACT.ATTACK]: ['bugBite', 0.7] },
  virus: { [ACT.ATTACK]: ['virusHop', 0.7] },
  virusling: { [ACT.ATTACK]: ['virusHop', 0.5, 1.5] },
  chief: { [ACT.ATTACK]: ['swing', 0.6, 0.8] },
  trojan: { [ACT.SPECIAL]: ['charge', 1], [ACT.ATTACK]: ['slam', 0.6, 1.2] },
};
/** Чей снаряд: у одного и того же разряда турели и тролля разный голос. */
const BY_OWNER: Record<string, Cue> = { chatbot: ['botShot', 0.7], turret: ['turretShot', 0.8], troll: ['trollShot', 1], spammer: ['spam', 0.7], hr: ['stamp', 0.7], top: ['coin', 0.8] };
const LAUNCH: Record<MobShot, Cue> = { paper: ['throw', 0.7, 1.2], token: ['botShot', 0.6], bolt: ['turretShot', 0.7], coin: ['coin', 0.6], bomb: ['throw', 0.6, 0.8], spam: ['spam', 0.6], orb: ['shock', 0.4, 1.5], chunk: ['throw', 0.8, 0.6] };
const LAND: Record<MobShot, Cue> = { paper: ['splat', 0.35, 1.5], token: ['impactWall', 0.35], bolt: ['sparks', 0.5], coin: ['coin', 0.45], bomb: ['bomb', 1], spam: ['splat', 0.5, 0.8], orb: ['shock', 0.6, 1.2], chunk: ['slam', 0.7] };
const DEEDS: Record<string, Cue> = {
  land: ['land', 0.8], toss: ['launch', 0.8, 1.15], shieldBreak: ['shieldBreak', 1], soaked: ['soaked', 0.6], short: ['sparks', 0.9], captcha: ['captcha', 0.3, 1.3], ally: ['useDone', 0.8], back: ['tilt', 0.5, 0.7],
  offended: ['tilt', 0.5], laugh: ['laugh', 0.45, 0.8], split: ['virusSplit', 0.9],
};

/** Выходки, которые звучат только у своего моба: у остальных тем же словом названо другое. */
const OWN: Record<string, Record<string, Cue>> = {
  chief: { roar: ['yell', 0.9] },
  top: { stomp: ['slam', 0.8], snap: ['clap', 0.9, 1.7] },
};

const play = (audio: AudioEngine, c: Cue | undefined, at: V3) => { if (c) audio.play(c[0], { at, vol: c[1], pitch: c[2] }); };
const heart = (l: Live): V3 => [l.f.x, l.f.y + l.def.height * 0.6, l.f.z];

export const actSound = (audio: AudioEngine, l: Live, act: number) => play(audio, ACTS[l.def.key]?.[act], heart(l));
export function deedSound(audio: AudioEngine, l: Live, what: string): void {
  // Топ-менеджер сперва объявляет номер «щелчок» и лишь потом щёлкает: звук нужен второму разу, когда приём уже идёт.
  if (what === 'snap' && l.f.act !== ACT.SPECIAL) return;
  play(audio, OWN[l.def.key]?.[what] ?? (Object.hasOwn(DEEDS, what) ? DEEDS[what] : undefined), heart(l));
}
/** Высота голоса исполина: чем он огромнее, тем ниже. */
export const giantPitch = (l: Live): number => Math.min(1.15, Math.max(0.7, 1.25 - l.def.height * 0.035));
export const isMobShot = (k: ProjectileKind): k is MobShot => Object.hasOwn(LAUNCH, k);
export const launchSound = (audio: AudioEngine, kind: MobShot, owner: Live | undefined, at: V3) => play(audio, (owner && BY_OWNER[owner.def.key]) ?? LAUNCH[kind], at);
export const landSound = (audio: AudioEngine, kind: MobShot, at: V3) => play(audio, LAND[kind], at);
