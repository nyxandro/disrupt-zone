/** Микрофон: захват, усиление с ограничителем, сжатие в Opus и упаковка в посылки. */
import { VOICE_FRAME_MS, VOICE_PACK, VOICE_RATE, packVoice, voiceFits } from '../../shared/voice';
import { ENCODER, VoiceFault, micFault } from './fault';
import { loudness, rmsOf, type MicIn, type MicOut } from './wire';

export interface MicHooks {
  /** Готовая посылка. */
  packet(bytes: Uint8Array): void;
  /** Громкость очередных 20 мс, 0..1. */
  level(v: number): void;
  /** Фраза ушла целиком, вместе с хвостом. */
  done(): void;
  /** Микрофон выдернули или у него забрали разрешение. */
  lost(fault: VoiceFault): void;
}

/** Спросит ли браузер игрока: granted — нет, denied — откажет сразу. Старые Firefox про микрофон не отвечают: считаем, что спросит. */
export async function micPermission(): Promise<PermissionState> {
  try { return (await navigator.permissions.query({ name: 'microphone' as PermissionName })).state; } catch { return 'prompt'; }
}

export class Mic {
  private readonly node: AudioWorkletNode;
  private readonly src: MediaStreamAudioSourceNode;
  private encoder: AudioEncoder | null = null;
  private frames: Uint8Array[] = [];
  private talk = Math.floor(Math.random() * 128);
  private seq = 0;
  private clock = 0;
  /** Идёт фраза; меняется номер — всё, что ещё в пути от прежней, выбрасываем. */
  private on = false;
  private closed = false;

  /** Просит у браузера микрофон. Частоту не навязываем: Firefox на чужой частоте звук не отдаёт. */
  static async open(ctx: AudioContext, hooks: MicHooks): Promise<Mic> {
    let stream: MediaStream;
    try {
      // all — убирать из микрофона весь звук компьютера, иначе игра из колонок полетит обратно всем. Кто режима не знает, просто включит подавление эха.
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: { ideal: 'all' }, noiseSuppression: true, autoGainControl: true, channelCount: { ideal: 1 } } });
    } catch (e) { throw micFault(e); }
    try { return new Mic(ctx, stream, hooks); } catch (e) { for (const t of stream.getTracks()) t.stop(); throw micFault(e); }
  }

  private constructor(ctx: AudioContext, private readonly stream: MediaStream, private readonly hooks: MicHooks) {
    this.src = ctx.createMediaStreamSource(stream);
    this.node = new AudioWorkletNode(ctx, 'dz-mic', { channelCount: 1, channelCountMode: 'explicit', outputChannelCount: [1] });
    this.node.port.onmessage = ({ data }: MessageEvent<MicOut>) => this.take(data);
    // Выход пустой: подключён, только чтобы браузер не усыпил обработчик.
    this.src.connect(this.node).connect(ctx.destination);
    stream.getAudioTracks()[0].addEventListener('ended', () => { if (!this.closed) hooks.lost(new VoiceFault('MIC_MISSING')); });
  }

  /** Во сколько раз усиливать, 0..2. */
  set gain(v: number) { this.tell({ gain: v }); }

  start() { if (!this.on) { this.on = true; this.talk = (this.talk + 1) & 127; this.seq = 0; this.frames = []; } this.tell({ air: 'on' }); }
  /** Кнопку отпустили: договариваем хвост и закрываемся. */
  stop() { this.tell({ air: 'tail' }); }
  /** Тишина сию секунду: недосказанное не уходит, слушателям — только знак конца. */
  cut() {
    this.tell({ air: 'off' });
    if (!this.on) return;
    this.on = false; this.frames = [];
    this.hooks.packet(packVoice({ talk: this.talk, seq: this.seq, end: true, frames: [] }));
  }

  close() {
    this.closed = true; this.on = false;
    this.tell({ bye: true });
    for (const t of this.stream.getTracks()) t.stop();
    this.node.port.onmessage = null;
    this.src.disconnect(); this.node.disconnect();
    if (this.encoder && this.encoder.state !== 'closed') this.encoder.close();
    this.encoder = null;
  }

  private tell(m: MicIn) { this.node.port.postMessage(m); }

  private take({ pcm, end }: MicOut) {
    if (!this.on) return;
    this.hooks.level(loudness(rmsOf(pcm)));
    const enc = this.encoder ??= this.build(), { talk } = this;
    const data = new AudioData({ format: 'f32-planar', sampleRate: VOICE_RATE, numberOfFrames: pcm.length, numberOfChannels: 1, timestamp: this.clock, data: pcm });
    this.clock += VOICE_FRAME_MS * 1000;
    enc.encode(data); data.close();
    if (!end) return;
    void enc.flush().then(() => {
      // Пока сжимался хвост, кнопку могли нажать снова, а эфир — оборвать.
      if (!this.on || this.talk !== talk) return;
      this.on = false;
      this.send(true);
      this.hooks.done();
    }, () => {}); // отказ приходит и в error кодировщика, там его и разбираем
  }

  private build(): AudioEncoder {
    const enc = new AudioEncoder({
      output: (chunk) => {
        if (!this.on) return;
        const bytes = new Uint8Array(chunk.byteLength);
        chunk.copyTo(bytes);
        if (!voiceFits(this.frames, bytes)) this.send(false);
        this.frames.push(bytes);
        if (this.frames.length === VOICE_PACK) this.send(false);
      },
      error: (e) => { if (!this.closed) this.hooks.lost(new VoiceFault('VOICE_BROKEN', e)); },
    });
    enc.configure(ENCODER);
    return enc;
  }

  private send(end: boolean) {
    if (!this.frames.length && !end) return;
    this.hooks.packet(packVoice({ talk: this.talk, seq: this.seq++, end, frames: this.frames }));
    this.frames = [];
  }
}
