/** Модели мобов, вторая половина: техника и нечисть. Каждая рисуется одним-тремя вызовами, геометрия общая на вид. */
import type { BuildMob } from '../contracts';
import { bug } from './tech/bug';
import { chatbot } from './tech/chatbot';
import { drone } from './tech/drone';
import { trojan } from './tech/trojan';
import { turret } from './tech/turret';
import { virus, virusling } from './tech/virus';

export const TECH: Record<string, BuildMob> = { virus, virusling, bug, chatbot, drone, trojan, turret };
