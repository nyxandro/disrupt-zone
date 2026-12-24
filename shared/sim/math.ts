/** Взгляд: yaw=0 смотрит в -Z (как камера three.js с порядком YXZ), pitch вверх положительный. */
export function lookDir(yaw: number, pitch: number, out: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 }) {
  const c = Math.cos(pitch);
  out.x = -Math.sin(yaw) * c; out.y = Math.sin(pitch); out.z = -Math.cos(yaw) * c;
  return out;
}

/** Повторяемая «случайность»: сервер и клиент получают одинаковый разброс из одного зерна. */
export function hash01(seed: number, i: number): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(i + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Направление дробины i с разбросом spread вокруг взгляда. */
export function spreadDir(yaw: number, pitch: number, spread: number, seed: number, i: number) {
  const a = hash01(seed, i * 2) * Math.PI * 2;
  const r = Math.sqrt(hash01(seed, i * 2 + 1)) * spread;
  const f = lookDir(yaw, pitch);
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);
  // up = right × forward, где right = (rx, 0, rz)
  const upx = 0 * f.z - rz * f.y, upy = rz * f.x - rx * f.z, upz = rx * f.y - 0 * f.x;
  const k1 = Math.cos(a) * r, k2 = Math.sin(a) * r;
  const x = f.x + rx * k1 + upx * k2, y = f.y + upy * k2, z = f.z + rz * k1 + upz * k2;
  const l = Math.hypot(x, y, z);
  return { x: x / l, y: y / l, z: z / l };
}

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const wrapAngle = (a: number) => { const t = (a + Math.PI) % (Math.PI * 2); return (t < 0 ? t + Math.PI * 2 : t) - Math.PI; };
