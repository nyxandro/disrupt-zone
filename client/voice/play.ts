/** Чужой голос: раскодировать, выровнять неровную сеть и поставить звук туда, где стоит говорящий. */
import { VOICE_FRAME_MS, readVoice } from '../../shared/voice';
import type { V3 } from '../../shared/protocol';
import { DECODER } from './fault';
import { EAR, loudness, type EarIn } from './wire';

/** До near метров слышно в полную силу, к far громкость плавно падает до floor и тише уже не становится: слышно всю карту. */
const HEARD = { near: 10, far: 40, floor: 0.45 };
/** Столько не слушаем того, чей звук сломал раскодировщик, мс. */
const BROKEN_MS = 2000;

export class Ear {
  /** Когда звучал в последний раз (performance.now) и насколько громко, 0..1. */
  heardAt = -Infinity;
  level = 0;
  private readonly node: AudioWorkletNode;
  private readonly pan: PannerNode;
  private decoder: AudioDecoder | null = null;
  private clock = 0;
  private talk = -1;
  /** Фраза, которую оборвали: её остаток из сети не играем. */
  private hushed = -1;
  private brokenAt = -Infinity;

  constructor(ctx: AudioContext, out: AudioNode, private readonly id: string) {
    this.node = new AudioWorkletNode(ctx, 'dz-ear', { numberOfInputs: 0, outputChannelCount: [1] });
    this.node.port.onmessage = ({ data }: MessageEvent<number>) => {
      if (data === EAR.over) { this.heardAt = -Infinity; this.level = 0; return; }
      this.level = loudness(data); this.heardAt = performance.now();
    };
    this.pan = new PannerNode(ctx, { panningModel: 'equalpower', distanceModel: 'linear', refDistance: HEARD.near, maxDistance: HEARD.far, rolloffFactor: 1 - HEARD.floor });
    this.node.connect(this.pan).connect(out);
  }

  /** Посылка от сервера. Битую выбрасываем: чужой сломанный браузер не должен ломать нашу игру. */
  take(body: Uint8Array) {
    const p = readVoice(body);
    if (!p || performance.now() - this.brokenAt < BROKEN_MS) return;
    if (p.talk === this.hushed) return;
    this.hushed = -1; this.talk = p.talk;
    const dec = this.decoder ??= this.build();
    try {
      for (const f of p.frames) {
        dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: this.clock, data: f as Uint8Array<ArrayBuffer> }));
        this.clock += VOICE_FRAME_MS * 1000;
      }
    } catch (e) { this.fail(e); return; }
    // Знак конца обгонять звук не должен: ждём, пока раскодируется всё, что пришло до него.
    if (p.end) void dec.flush().then(() => { if (this.talk === p.talk) this.tell({ end: true }); }, () => {}); // отказ разберёт error раскодировщика
  }

  place(at: V3) {
    const { pan } = this;
    pan.positionX.value = at[0]; pan.positionY.value = at[1]; pan.positionZ.value = at[2];
  }

  /** Замолчать на полуслове: говорящего убили. Остаток этой фразы, который ещё в пути, тоже не прозвучит. */
  hush() {
    if (this.talk === this.hushed) return;
    this.hushed = this.talk;
    this.tell({ hush: true });
  }
  /** Забыть всё несыгранное, но слушать дальше: у нас моргнула связь, а человек, может, ещё говорит. */
  drop() { this.tell({ hush: true }); }

  dispose() {
    this.tell({ bye: true });
    this.node.port.onmessage = null;
    this.node.disconnect(); this.pan.disconnect();
    if (this.decoder && this.decoder.state !== 'closed') this.decoder.close();
    this.decoder = null;
  }

  private tell(m: EarIn, move: Transferable[] = []) { this.node.port.postMessage(m, move); }

  private build(): AudioDecoder {
    const dec = new AudioDecoder({
      output: (data) => {
        if (this.talk !== this.hushed) {
          const pcm = new Float32Array(data.numberOfFrames);
          data.copyTo(pcm, { planeIndex: 0, format: 'f32-planar' });
          this.tell({ pcm, end: false }, [pcm.buffer]);
        }
        data.close();
      },
      error: (e) => this.fail(e),
    });
    dec.configure(DECODER);
    return dec;
  }

  private fail(e: unknown) {
    console.warn(`VOICE_DECODE_FAILED: голос игрока ${this.id} не раскодировался`, e);
    if (this.decoder && this.decoder.state !== 'closed') this.decoder.close();
    this.decoder = null; this.brokenAt = performance.now();
  }
}
