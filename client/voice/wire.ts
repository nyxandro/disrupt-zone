/** О чём страница переговаривается со звуковым потоком (worklet.ts). Все глубины — в отсчётах на частоте голоса. */
import { VOICE_FRAME_MS, VOICE_PACK, VOICE_RATE } from '../../shared/voice';

const ms = (n: number) => VOICE_RATE * n / 1000;
export const EAR = {
  packet: ms(VOICE_FRAME_MS * VOICE_PACK),
  /** Запас перед приходом посылки: вместе с самой посылкой выходит 80–85 мс. */
  reserve: ms(45), reserveMax: ms(160), slack: ms(8),
  /** Отстали сильнее — лишнее выбрасываем. */
  max: ms(300),
  /** Через столько отсчётов сообщаем громкость: примерно 47 раз в секунду. */
  report: 1024,
  /** Вместо громкости: фраза доиграна, человек замолчал. */
  over: -1,
} as const;

/**
 * air: on — эфир открыт, tail — кнопку отпустили, off — тишина сию секунду.
 * bye — узел больше не нужен: без этих слов браузер держит обработчик и зовёт его до перезагрузки страницы, даже отсоединённый.
 */
export interface MicIn { gain?: number; air?: 'on' | 'tail' | 'off'; bye?: true }
export interface MicOut { pcm: Float32Array<ArrayBuffer>; end: boolean }
/** hush — забыть всё, что ещё не сыграно; bye — как у микрофона. Обратно приходит число: громкость только что сыгранного или EAR.over. */
export interface EarIn { pcm?: Float32Array<ArrayBuffer>; end?: boolean; hush?: true; bye?: true }

/** Среднеквадратичная громкость → 0..1 так, как её слышит ухо: шёпот около нуля, крик у единицы. */
export const loudness = (rms: number): number => Math.max(0, Math.min(1, (20 * Math.log10(rms + 1e-6) + 52) / 42));
export function rmsOf(pcm: Float32Array): number {
  let s = 0;
  for (let i = 0; i < pcm.length; i++) s += pcm[i] * pcm[i];
  return Math.sqrt(s / pcm.length);
}
