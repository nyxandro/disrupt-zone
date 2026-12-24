/** Фоновый поток запекания: получает задание, отдаёт сетки без копирования. */
import { runBake, type BakeJob, type BakeReply } from './bakery';

const port = self as unknown as { onmessage: ((e: MessageEvent<{ id: number; job: BakeJob }>) => void) | null; postMessage(m: BakeReply, move?: Transferable[]): void };
port.onmessage = ({ data: { id, job } }) => {
  try {
    const blocks = runBake(job);
    port.postMessage({ id, blocks }, blocks.flatMap((b) => [b.pos.buffer, b.nor.buffer, b.uv.buffer, b.col.buffer, b.idx.buffer]));
  } catch (e) { port.postMessage({ id, error: String(e) }); }
};
