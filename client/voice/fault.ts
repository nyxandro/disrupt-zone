/** Почему голоса нет: код и текст, который можно показать игроку как есть. */
import { VOICE_BITRATE, VOICE_FRAME_MS, VOICE_RATE } from '../../shared/voice';

const TEXTS = {
  MIC_DENIED: 'Браузер не пускает к микрофону. Разреши его в значке слева от адреса сайта и попробуй ещё раз.',
  MIC_MISSING: 'Микрофон не найден. Воткни его и попробуй ещё раз.',
  MIC_BUSY: 'Микрофон занят другой программой. Закрой её и попробуй ещё раз.',
  VOICE_UNSUPPORTED: 'Этот браузер не умеет в голос. Обнови его или зайди через Chrome.',
  VOICE_INSECURE: 'Голос работает только по https или на localhost. Открой игру по обычному адресу.',
  VOICE_BROKEN: 'Голосовая связь сломалась. Обнови страницу, если она нужна.',
} as const;

export class VoiceFault extends Error {
  constructor(readonly code: keyof typeof TEXTS, cause?: unknown) { super(TEXTS[code], { cause }); }
}

/** application и signal есть в спецификации Opus для WebCodecs, но ещё не в типах; незнакомое браузер пропускает. */
export const ENCODER: AudioEncoderConfig = {
  codec: 'opus', sampleRate: VOICE_RATE, numberOfChannels: 1, bitrate: VOICE_BITRATE,
  opus: { frameDuration: VOICE_FRAME_MS * 1000, application: 'voip', signal: 'voice' } as OpusEncoderConfig,
};
export const DECODER: AudioDecoderConfig = { codec: 'opus', sampleRate: VOICE_RATE, numberOfChannels: 1 };

let known: Promise<VoiceFault | null> | null = null;
/** Умеет ли браузер в голос; null — умеет. Спрашиваем его один раз. */
export const voiceSupport = (): Promise<VoiceFault | null> => known ??= (async () => {
  // Вне https браузер прячет и микрофон, и сжатие звука: без этой проверки вина легла бы на браузер.
  if (!isSecureContext) return new VoiceFault('VOICE_INSECURE');
  if (!('AudioEncoder' in window && 'AudioDecoder' in window && 'AudioWorkletNode' in window) || !navigator.mediaDevices) return new VoiceFault('VOICE_UNSUPPORTED');
  const [enc, dec] = await Promise.all([AudioEncoder.isConfigSupported(ENCODER), AudioDecoder.isConfigSupported(DECODER)]);
  return enc.supported && dec.supported ? null : new VoiceFault('VOICE_UNSUPPORTED');
})().catch((e: unknown) => new VoiceFault('VOICE_UNSUPPORTED', e));

/** Отказ браузера → причина, понятная игроку. */
export function micFault(e: unknown): VoiceFault {
  if (e instanceof VoiceFault) return e;
  switch (e instanceof DOMException ? e.name : '') {
    case 'NotAllowedError': case 'SecurityError': return new VoiceFault('MIC_DENIED', e);
    case 'NotFoundError': case 'OverconstrainedError': return new VoiceFault('MIC_MISSING', e);
    case 'NotReadableError': case 'AbortError': return new VoiceFault('MIC_BUSY', e);
    default: return new VoiceFault('VOICE_BROKEN', e);
  }
}
