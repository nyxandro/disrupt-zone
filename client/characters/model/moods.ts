/** Выражения лица числами. Герой может подправить любое под свой характер. */
import type { Expression } from '../../contracts';

/** up/low — веки (0 настежь, 1 закрыто), tilt — злой наклон век, brow* — брови (+tilt злые, − домиком), asym — одна бровь выше, shades — очки на лоб (1) или на кончик носа (−1). */
export const POSE_KEYS = ['up', 'low', 'tilt', 'browY', 'browTilt', 'asym', 'pupil', 'lookX', 'lookY', 'dart', 'w', 'open', 'smile', 'skew', 'teeth', 'tongue', 'wave', 'out', 'cross', 'tear', 'shake', 'shades'] as const;
export type PoseKey = (typeof POSE_KEYS)[number];
export type Pose = Record<PoseKey, number>;

const ZERO: Pose = { up: 0.22, low: 0.1, tilt: 0, browY: 0, browTilt: 0, asym: 0, pupil: 1, lookX: 0, lookY: 0, dart: 1, w: 1, open: 0, smile: 0.35, skew: 0, teeth: 0, tongue: 0, wave: 0, out: 0, cross: 0, tear: 0, shake: 0, shades: 0 };
const POSES: Record<Expression, Partial<Pose>> = {
  idle: {},
  angry: { up: 0.36, low: 0.34, tilt: 0.42, shades: -0.5, browY: -0.5, browTilt: 0.6, pupil: 0.85, dart: 0.25, w: 1.1, open: 0.5, smile: -0.55, teeth: 1 },
  smug: { up: 0.46, low: 0.32, tilt: -0.08, browY: 0.2, asym: 0.9, lookX: 0.3, dart: 0.4, w: 1.05, open: 0.14, smile: 0.75, skew: 0.8, teeth: 0.9 },
  pain: { up: 0.72, low: 0.84, tilt: -0.3, browY: -0.35, browTilt: -0.45, w: 1.12, open: 0.55, smile: -0.35, teeth: 1, shake: 0.6, dart: 0 },
  laugh: { up: 0.5, low: 1, browY: 0.6, browTilt: -0.12, w: 1.3, open: 1.05, smile: 0.95, teeth: 0.34, tongue: 1, shake: 0.35, dart: 0 },
  shock: { up: 0, low: 0, shades: 1, browY: 1.15, browTilt: -0.2, pupil: 0.72, w: 0.62, open: 1, smile: 0, tongue: 0.4, dart: 0.15 },
  cry: { shades: 1, up: 0.5, low: 0.42, tilt: -0.45, browY: 0.3, browTilt: -0.8, pupil: 1.12, w: 1.12, open: 0.62, smile: -0.95, teeth: 0.25, tongue: 0.6, tear: 1, shake: 0.5, dart: 0.2, wave: 0.6 },
  dead: { up: 0.1, low: 0.05, browY: 0.35, browTilt: -0.35, pupil: 0, cross: 1, w: 0.8, open: 0.4, smile: -0.25, skew: -0.2, tongue: 1, out: 1, dart: 0 },
  disgust: { up: 0.5, low: 0.55, tilt: 0.12, browY: -0.1, browTilt: 0.25, asym: 0.7, lookX: -0.35, lookY: -0.25, dart: 0.1, w: 1, open: 0.34, smile: -0.75, skew: -0.6, tongue: 1, out: 0.85, wave: 0.8 },
};

export function poseOf(e: Expression, moods: Partial<Record<Expression, Partial<Pose>>>): Pose {
  const p = POSES[e];
  if (!p) throw new Error(`HERO_EXPRESSION_UNKNOWN: нет выражения лица «${String(e)}»`);
  return { ...ZERO, ...(e === 'idle' ? moods.idle : {}), ...p, ...(moods[e] ?? {}) };
}
