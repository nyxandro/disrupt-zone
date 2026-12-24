/**
 * Затенение в щелях: считается один раз при сборке и лежит в вершинах.
 * Модель раскладывается по мелкой сетке кубиков, и каждая вершина смотрит, сколько неба видно вокруг неё.
 * Заодно выбрасываются треугольники, которых никто никогда не увидит: замурованные внутри других деталей.
 */

const RAYS = 26, DX = new Float32Array(RAYS), DY = new Float32Array(RAYS), DZ = new Float32Array(RAYS);
for (let i = 0; i < RAYS; i++) { const y = 1 - ((i + 0.5) / RAYS) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996323; DX[i] = Math.cos(a) * r; DY[i] = y; DZ[i] = Math.sin(a) * r; }
/** Шаги луча в клетках и вес попадания: чем ближе преграда, тем темнее. */
const STEPS = [1.1, 2.2, 3.6, 5.4, 7.6], WEIGHT = [1, 0.92, 0.72, 0.46, 0.22], FAR = STEPS.length;
/** Те же шаги для каждого луча в клетках сетки: [луч × шаг] → x, y, z. */
const RX = new Float32Array(RAYS * FAR), RY = new Float32Array(RAYS * FAR), RZ = new Float32Array(RAYS * FAR);
for (let k = 0; k < RAYS; k++) for (let s = 0; s < FAR; s++) { const i = k * FAR + s; RX[i] = DX[k] * STEPS[s]; RY[i] = DY[k] * STEPS[s]; RZ[i] = DZ[k] * STEPS[s]; }
/** Поля сетки в клетках: самый длинный луч из самой крайней точки остаётся внутри, поэтому границы не проверяются. */
const PAD = 11, MAX_CELLS = 3.2e6;
const edge = (p: readonly number[], a: number, b: number) => (p[a] - p[b]) ** 2 + (p[a + 1] - p[b + 1]) ** 2 + (p[a + 2] - p[b + 2]) ** 2;

/** own — заданное вручную затенение (< 0 — посчитать), лежит с шагом 4 со сдвигом 3. */
export function occlusion(pos: readonly number[], nor: readonly number[], idx: readonly number[], own: readonly number[]): { shade: Float32Array; seen: number[] } {
  const n = pos.length / 3, out = new Float32Array(n);
  if (idx.length < 90) return { shade: out, seen: idx as number[] };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < pos.length; i++) { const a = i % 3; if (pos[i] < lo[a]) lo[a] = pos[i]; if (pos[i] > hi[a]) hi[a] = pos[i]; }
  // Клетка — около 4 мм у ствола и крупнее у больших моделей; сетка не разрастается сверх пары миллионов.
  let c = Math.max(0.004, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 260);
  const dims = () => hi.map((h, a) => Math.ceil((h - lo[a]) / c) + 1 + PAD * 2);
  let [X, Y, Z] = dims();
  while (X * Y * Z > MAX_CELLS) { c *= 1.25; [X, Y, Z] = dims(); }
  const grid = new Uint8Array(X * Y * Z), XY = X * Y, per = 1 / c, ox = PAD - lo[0] * per, oy = PAD - lo[1] * per, oz = PAD - lo[2] * per;
  for (let t = 0; t < idx.length; t += 3) {
    let a = idx[t] * 3, b = idx[t + 1] * 3, d = idx[t + 2] * 3;
    // Идём рядами вдоль самой длинной стороны: тонкие длинные грани труб и пластин стоят столько, сколько занимают клеток
    const ab = edge(pos, a, b), bd = edge(pos, b, d), da = edge(pos, d, a);
    if (bd > ab && bd >= da) { const e = a; a = b; b = d; d = e; } else if (da > ab) { const e = a; a = d; d = b; b = e; }
    const ax = pos[a] * per + ox, ay = pos[a + 1] * per + oy, az = pos[a + 2] * per + oz, ux = pos[b] * per + ox - ax, uy = pos[b + 1] * per + oy - ay, uz = pos[b + 2] * per + oz - az, vx = pos[d] * per + ox - ax, vy = pos[d + 1] * per + oy - ay, vz = pos[d + 2] * per + oz - az, l2 = ux * ux + uy * uy + uz * uz;
    const k = l2 > 0 ? (ux * vx + uy * vy + uz * vz) / l2 : 0, along = Math.sqrt(l2) / 0.9, rows = Math.max(1, Math.ceil(Math.sqrt((vx - ux * k) ** 2 + (vy - uy * k) ** 2 + (vz - uz * k) ** 2) / 0.9));
    for (let j = 0; j <= rows; j++) {
      const q = j / rows, w = 1 - q, m = Math.max(1, Math.ceil(along * w)), x = ax + vx * q, y = ay + vy * q, z = az + vz * q;
      for (let i = 0; i <= m; i++) { const p = (i / m) * w; grid[((z + uz * p) | 0) * XY + ((y + uy * p) | 0) * X + ((x + ux * p) | 0)] = 1; }
    }
  }
  let blind = false;
  /** Доля закрытого неба; blind — не видно вообще ничего. */
  const look = (px: number, py: number, pz: number, nx: number, ny: number, nz: number) => {
    const x = px * per + ox + nx * 1.5, y = py * per + oy + ny * 1.5, z = pz * per + oz + nz * 1.5; let hit = 0, all = 0; blind = true;
    for (let k = 0; k < RAYS; k++) {
      const w = DX[k] * nx + DY[k] * ny + DZ[k] * nz; if (w < 0.12) continue;
      all += w; let s = 0;
      for (let i = k * FAR; s < FAR; s++, i++) if (grid[((z + RZ[i]) | 0) * XY + ((y + RY[i]) | 0) * X + ((x + RX[i]) | 0)]) { hit += w * WEIGHT[s]; break; }
      if (s === FAR) blind = false;
    }
    return all > 0 ? hit / all : 0;
  };
  // У больших граней вершина в тёмном углу затемнила бы всю грань, поэтому половину веса отдаём серединам соседних граней.
  const at = new Float32Array(n), dark = new Uint8Array(n), sum = new Float32Array(n), area = new Float32Array(n), seen: number[] = [];
  for (let i = 0; i < n; i++) { if (own[i * 4 + 3] >= 0) continue; const p = i * 3; at[i] = look(pos[p], pos[p + 1], pos[p + 2], nor[p], nor[p + 1], nor[p + 2]); dark[i] = blind ? 1 : 0; }
  const near = (c * 2.5) ** 2; let mate = -1, shared = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], d = idx[t + 2], A = a * 3, B = b * 3, D = d * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[D] - pos[A], vy = pos[D + 1] - pos[A + 1], vz = pos[D + 2] - pos[A + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const s = Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12; nx /= s; ny /= s; nz /= s;
    const spot = (p: number, q: number) => look(pos[A] + ux * p + vx * q, pos[A + 1] + uy * p + vy * q, pos[A + 2] + uz * p + vz * q, nx, ny, nz);
    // Детали с заданным вручную затенением не считаем и не выбрасываем.
    if (own[a * 4 + 3] >= 0) { seen.push(a, b, d); continue; }
    // Мелкой грани хватает её же углов, двум половинкам четырёхугольника — одного взгляда с общей диагонали; замурованные проверяем каждую.
    const wall = dark[a] && dark[b] && dark[d]; let o: number;
    if (!wall && t === mate) o = shared;
    else if (!wall && ux * ux + uy * uy + uz * uz < near && vx * vx + vy * vy + vz * vz < near) o = (at[a] + at[b] + at[d]) / 3;
    else {
      const e = idx[t + 3], g = idx[t + 4], h = idx[t + 5], A2 = a === e || a === g || a === h, B2 = b === e || b === g || b === h, D2 = d === e || d === g || d === h;
      if (!wall && +A2 + +B2 + +D2 === 2) { o = shared = A2 && B2 ? spot(0.5, 0) : A2 ? spot(0, 0.5) : spot(0.5, 0.5); mate = t + 3; } else o = spot(1 / 3, 1 / 3);
    }
    if (wall && blind) {
      // Углы и середина в темноте — проверяем остальную площадь с шагом около сантиметра.
      const m = Math.min(12, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz)) / (c * 2))); let hidden = true;
      for (let i = 0; i <= m && hidden; i++) for (let j = 0; j <= m - i && hidden; j++) { spot(i / m, j / m); hidden = blind; }
      if (hidden) continue;
    }
    seen.push(a, b, d);
    for (const i of [a, b, d]) { sum[i] += o * s; area[i] += s; }
  }
  for (let i = 0; i < n; i++) out[i] = own[i * 4 + 3] >= 0 ? own[i * 4 + 3] : Math.min(at[i] * 0.45 + (area[i] ? sum[i] / area[i] : at[i]) * 0.55, 1);
  return { shade: out, seen };
}
