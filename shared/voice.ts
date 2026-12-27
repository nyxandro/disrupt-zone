/**
 * Голосовая связь: лимиты и состав посылки — одни у сервера и у браузера.
 * Посылка говорящего: номер фразы со знаком конца, номер посылки, дальше кусочки Opus, у каждого впереди длина (2 байта).
 * Сервер звук не раскодирует: дописывает спереди, чей это голос, и раздаёт остальным.
 */
export const VOICE_MSG = 'v';
export const VOICE_RATE = 48_000;
export const VOICE_BITRATE = 24_000;
/** Кусочек Opus, мс. В посылке их два: 25 посылок в секунду вместо 50. */
export const VOICE_FRAME_MS = 20;
export const VOICE_PACK = 2;
export const VOICE_LIMIT = {
  bytes: 400,
  /** Посылок в секунду и запас на сетевую заминку. */
  perSec: 30, burst: 15,
  /** Столько неотправленных байт у слушателя — связь не тянет, голос ему пропускаем: игра важнее. */
  backlog: 32 * 1024,
} as const;
/** Подтверждение «сервер тебя пересылает» приходит говорящему на каждую такую по счёту посылку. */
export const VOICE_ACK_EVERY = 5;

/** Убитый молчит до возрождения, раненый в истории жив и говорит, на итогах говорят все. */
export const canTalk = (alive: boolean, phase: string): boolean => alive || phase === 'ended';

const HEAD = 2, LEN = 2;

export interface VoicePacket { talk: number; seq: number; end: boolean; frames: Uint8Array[] }

/** Поместится ли в посылку ещё один кусочек. */
export const voiceFits = (frames: readonly Uint8Array[], next: Uint8Array): boolean =>
  frames.reduce((n, f) => n + LEN + f.length, HEAD) + LEN + next.length <= VOICE_LIMIT.bytes;

export function packVoice(p: VoicePacket): Uint8Array {
  const out = new Uint8Array(p.frames.reduce((n, f) => n + LEN + f.length, HEAD));
  out[0] = ((p.talk & 127) << 1) | (p.end ? 1 : 0); out[1] = p.seq & 255;
  let at = HEAD;
  for (const f of p.frames) { out[at] = f.length & 255; out[at + 1] = f.length >> 8; out.set(f, at + LEN); at += LEN + f.length; }
  return out;
}

/** Разбор посылки; null — она битая или великовата. Кусочки — окна в исходные байты, без копий. */
export function readVoice(b: unknown): VoicePacket | null {
  if (!(b instanceof Uint8Array) || b.length < HEAD || b.length > VOICE_LIMIT.bytes) return null;
  const frames: Uint8Array[] = [];
  for (let at = HEAD; at < b.length;) {
    const n = at + LEN <= b.length ? b[at] | (b[at + 1] << 8) : 0;
    if (n === 0 || at + LEN + n > b.length || frames.length === VOICE_PACK) return null;
    frames.push(b.subarray(at + LEN, at + LEN + n)); at += LEN + n;
  }
  return { talk: b[0] >> 1, seq: b[1], end: (b[0] & 1) === 1, frames };
}

/** Подписать посылку говорящим: длина его номера, номер, посылка. Без посылки — подтверждение самому говорящему. */
export function signVoice(id: string, packet?: Uint8Array): Uint8Array {
  const out = new Uint8Array(1 + id.length + (packet?.length ?? 0));
  out[0] = id.length;
  for (let i = 0; i < id.length; i++) out[i + 1] = id.charCodeAt(i);
  if (packet) out.set(packet, 1 + id.length);
  return out;
}
export function openVoice(b: Uint8Array): { id: string; body: Uint8Array } {
  const n = b[0];
  return { id: String.fromCharCode(...b.subarray(1, 1 + n)), body: b.subarray(1 + n) };
}
