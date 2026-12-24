/** Стороны тела и готовые материалы: ткани, кожа, металл, пластик. */
import * as THREE from 'three';
import type { Look } from './sculpt';

/** -1 — левая сторона героя (-X), 1 — правая. */
export type Side = -1 | 1;
export const SIDES: readonly Side[] = [-1, 1];
export const suf = (s: Side) => (s < 0 ? 'L' : 'R');
export type { Look };

type Color = Look['color'];
export const vinyl = (color: Color, rough = 0.42): Look => ({ color, rough });
/** Кожа под ярким солнцем выгорает в мел: заранее берём её теплее и плотнее. */
export const flesh = (hex: string): string => { const c = new THREE.Color(hex), q = { h: 0, s: 0, l: 0 }; c.getHSL(q); return `#${c.setHSL(q.h - 0.006, Math.min(1, q.s * 1.12), q.l * 0.9).getHexString()}`; };
export const skinned = (color: Color, rough = 0.48): Look => ({ color, rough, kind: 'skin' });
export const knit = (color: Color): Look => ({ color, rough: 0.95, kind: 'knit' });
export const rib = (color: Color): Look => ({ color, rough: 0.95, kind: 'rib' });
export const denim = (color: Color): Look => ({ color, rough: 0.88, kind: 'denim' });
export const jersey = (color: Color): Look => ({ color, rough: 0.88, kind: 'jersey' });
export const fleece = (color: Color): Look => ({ color, rough: 0.95, kind: 'fleece' });
export const suiting = (color: Color): Look => ({ color, rough: 0.8, kind: 'suit' });
export const cord = (color: Color): Look => ({ color, rough: 0.92, kind: 'cord' });
export const shirting = (color: Color): Look => ({ color, rough: 0.8, kind: 'shirt' });
export const leather = (color: Color, rough = 0.42): Look => ({ color, rough, kind: 'leather' });
export const strands = (color: Color, rough = 0.45): Look => ({ color, rough, kind: 'hair' });
export const rubbery = (color: Color, rough = 0.72): Look => ({ color, rough, kind: 'rubber' });
export const claylike = (color: Color, rough = 0.6): Look => ({ color, rough, kind: 'clay' });
export const hide = (color: Color, rough = 0.32): Look => ({ color, rough, kind: 'hide' });
export const paper = (color: Color, rough = 0.85): Look => ({ color, rough, kind: 'paper' });
export const shell = (color: Color, rough = 0.28): Look => ({ color, rough, kind: 'shell' });
export const metal = (color: Color, rough = 0.28): Look => ({ color, rough, metal: 0.92, kind: 'metal' });
export const gold: Look = metal('#ffc04a', 0.24);
export const chrome: Look = metal('#cfd6df', 0.2);
export const lit = (color: string, glow = 1.3): Look => ({ color, rough: 0.4, glow });
/** Цвет команды приходит из юниформы, поэтому сетка у обеих команд одна. */
export const teamLook: Look = { color: '#ffffff', rough: 0.62, glow: 0.3, kind: 'team' };
/** Стекло: metal — плотность, 0 — почти невидимо. */
export const glass = (color: string, density = 0.12, rough = 0.03): Look => ({ color, rough, metal: density });
