/**
 * Фактуры героев: вязка, джинса, кожа, шерсть, металл — рельеф и оттенок считаются в шейдере по метрам вдоль
 * ткани, поэтому петля остаётся петлёй на любом размере. Номер фактуры лежит в вершине, материал один на всех.
 */
export const KIND = {
  plain: 0, skin: 1, knit: 2, rib: 3, denim: 4, jersey: 5, suit: 6, cord: 7, leather: 8, hair: 9, metal: 10,
  rubber: 11, clay: 12, hide: 13, fleece: 14, team: 15, paper: 16, iris: 17, sclera: 18, shell: 19, shirt: 20,
} as const;
export type Kind = keyof typeof KIND;

/** Ширина повтора в метрах: развёртка округляется до целого числа повторов, и шов по кругу не виден. */
export const PERIOD: Partial<Record<Kind, number>> = { knit: 0.0105, rib: 0.0088, denim: 0.0036, cord: 0.0058, suit: 0.022, shirt: 0.012, team: 0.004 };

export const FABRIC = `
#define KIND(n) (dzKind == n)
float dzH2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float dzN2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dzH2(i), dzH2(i + vec2(1, 0)), f.x), mix(dzH2(i + vec2(0, 1)), dzH2(i + vec2(1, 1)), f.x), f.y);
}
/** Насколько повтор такого размера ещё различим при этом удалении. */
float dzSee(float period, float px) { return 1.0 - smoothstep(0.22, 0.55, px / period); }
/** Складки: длинные косые гребни и веер у локтя или колена (точка сгиба — ноль развёртки). */
float dzFold(vec2 f, float k, float fan, out float valley) {
  float h = 0.0; valley = 0.0;
  if (k > 0.01) {
    float w = dzN2(f * vec2(7.0, 5.0) + 3.1);
    float a = dzN2(vec2(f.x * 17.0 + f.y * 9.0 + w * 2.4, f.y * 6.0 - f.x * 3.0 + w)), b = dzN2(vec2(f.x * 26.0 - f.y * 21.0 + w * 3.0, f.y * 9.0 + f.x * 5.0 + 7.0));
    float ra = 1.0 - abs(a * 2.0 - 1.0), rb = 1.0 - abs(b * 2.0 - 1.0);
    ra = ra * ra * (3.0 - 2.0 * ra); rb = rb * rb * (3.0 - 2.0 * rb); ra *= ra; rb *= rb;
    h += (ra * 0.0042 + rb * 0.0021) * k; valley += k * (1.0 - ra * 0.75 - rb * 0.25) * 0.5;
  }
  if (fan > 0.01) {
    float d = length(f * vec2(0.8, 1.0)), an = atan(f.y, abs(f.x) + 0.006), s = sin(an * 6.0 + dzN2(f * 22.0) * 2.6 + step(0.0, f.x) * 1.3);
    // Заломы расходятся от сгиба в стороны, а не звездой: вверх и вниз ткань натянута.
    float env = smoothstep(0.004, 0.034, d) * exp(-d * d * 120.0) * fan * smoothstep(0.3, 0.85, abs(f.x) / max(d, 1e-4));
    h += s * 0.0034 * env; valley += (0.5 - 0.5 * s) * env * 0.7;
  }
  return h;
}
/** Рельеф (метры), оттенок, поправка блеска. */
void dzFabric(inout vec3 col, inout float rough, out float high) {
  vec2 f = vFab.xy; float px = length(fwidth(f)) * 0.7071, h = 0.0, tone = 1.0, valley = 0.0; high = 0.0;
  if (vFab.w > 0.005 || vAux.y > 0.005) { h += dzFold(f, vFab.w, vAux.y, valley); tone *= 1.0 - 0.3 * valley; }
  if (KIND(1)) {
    float s = dzSee(0.0035, px), a = dzN2(f * 620.0), b = dzN2(f * 45.0);
    h += (a - 0.5) * 0.00022 * s; rough += (b - 0.5) * 0.12;
    col *= mix(vec3(1.0), vec3(1.05, 0.97, 0.95), smoothstep(0.35, 0.8, b));
  } else if (KIND(2)) {
    // Петли косичками: в каждом столбике две наклонные пряди.
    vec2 q = f / vec2(0.0105, 0.0082); float s = dzSee(0.0105, px), c = fract(q.x) - 0.5, y = fract(q.y + abs(c) * 1.15);
    float lobe = sqrt(max(0.0, 1.0 - pow(abs(c) * 4.0 - 1.0, 2.0))), band = 1.0 - pow(abs(y * 2.0 - 1.0), 3.0), z = lobe * band;
    float hair = dzN2(vec2(q.x * 9.0 + y * 3.0, q.y * 7.0)); h += (z * 0.0017 + hair * 0.0003) * s;
    tone *= mix(1.0, mix(0.6, 1.1, z) * (0.93 + 0.14 * hair), s) * (0.96 + 0.08 * dzN2(f * 30.0));
  } else if (KIND(3)) {
    float s = dzSee(0.0088, px), r = abs(cos(f.x / 0.0088 * 3.14159)), y = 0.5 + 0.5 * sin(f.y / 0.0045 * 6.2832 + r * 2.0);
    h += (sqrt(r) * 0.002 + y * r * 0.00035) * s; tone *= mix(0.94, mix(0.52, 1.08, sqrt(r)) * (0.94 + 0.08 * y), s);
  } else if (KIND(4)) {
    float s = dzSee(0.0019, px), sl = dzSee(0.008, px), d = fract((f.x + f.y) / 0.0018), slub = dzN2(vec2(f.x * 820.0, f.y * 34.0)), fleck = dzN2(f * vec2(1500.0, 700.0));
    h += (0.5 - abs(d - 0.5)) * 0.0007 * s + slub * 0.0002 * sl;
    tone *= mix(1.0, 0.84 + 0.32 * slub, sl); col = mix(col, vec3(0.5, 0.6, 0.74), (step(0.72, fleck) * 0.34 * s + 0.05) * (0.5 + d * 0.5));
    // Потёртости: по гребням складок и вдоль швов.
    float wear = dzN2(f * 19.0) * dzN2(f * 160.0 + 9.0); col = mix(col, vec3(0.42, 0.55, 0.74), clamp(exp(-vFab.z * 90.0) * (0.25 + wear) + h * 45.0 * wear, 0.0, 0.55));
  } else if (KIND(5) || KIND(20)) {
    float s = dzSee(0.0016, px), v = abs(sin(f.x * 3927.0 * 0.5)), n = dzN2(f * 300.0);
    h += v * 0.00011 * s + n * 0.0001; tone *= mix(1.0, 0.93 + 0.1 * v, s) * (0.95 + 0.1 * n);
    if (KIND(20)) { float w = smoothstep(0.42, 0.46, abs(fract(f.x / 0.012) - 0.5)); col = mix(col, col * vec3(0.62, 0.74, 0.92), w * dzSee(0.006, px) * 0.7); }
  } else if (KIND(6)) {
    float s = dzSee(0.0026, px), hb = abs(fract(f.x / 0.011) - 0.5) * 2.0, d = fract((f.y + hb * 0.011) / 0.0026);
    float pin = 1.0 - smoothstep(0.03, 0.06, abs(fract(f.x / 0.022) - 0.5)), n = dzN2(f * 240.0);
    h += (0.5 - abs(d - 0.5)) * 0.0005 * s; tone *= mix(1.0, 0.86 + 0.26 * d, s) * (0.93 + 0.14 * n);
    col = mix(col, col * 1.7 + 0.06, pin * 0.6 * dzSee(0.005, px) * (0.6 + 0.4 * n));
  } else if (KIND(7)) {
    float s = dzSee(0.0058, px), r = abs(cos(f.x / 0.0058 * 3.14159)), pile = dzN2(vec2(f.x * 420.0, f.y * 150.0)), rub = dzN2(f * 14.0);
    h += sqrt(r) * 0.0014 * s + pile * 0.0002 * s; tone *= mix(0.86, mix(0.42, 1.12, r), s) * (0.9 + 0.2 * pile) * (0.88 + 0.24 * rub);
  } else if (KIND(8)) {
    vec2 q = f * 330.0, i = floor(q), g = fract(q); float d1 = 9.0, d2 = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), c = o + vec2(dzH2(i + o), dzH2(i + o + 17.0)) - g; float d = dot(c, c); if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d); }
    float cell = smoothstep(0.0, 0.35, sqrt(d2) - sqrt(d1)), s = dzSee(0.0021, px), rub = dzN2(f * 38.0);
    // Лаковая кожа гладкая: на ней зерно превращалось бы в рябь бликов.
    h += cell * 0.00034 * s * smoothstep(0.1, 0.5, rough); tone *= mix(1.0, 0.8 + 0.23 * cell, s) * (0.86 + 0.28 * rub); rough += (rub - 0.5) * 0.22;
  } else if (KIND(9)) {
    // Волосы: по ширине — тонкие пряди, вдоль — плавный изгиб.
    float bend = dzN2(f * vec2(38.0, 16.0)) * 0.012, x = f.x + bend, s = dzSee(0.0022, px), sm = dzSee(0.009, px);
    float a = dzN2(vec2(x * 1050.0, f.y * 9.0)), b = dzN2(vec2(x * 260.0, f.y * 7.0 + 4.0));
    h += a * 0.0006 * s + b * 0.0022 * sm; tone *= mix(1.0, 0.74 + 0.5 * a, s * 0.8) * mix(0.96, 0.66 + 0.64 * b, sm); rough += (0.5 - a) * 0.2 * s;
  } else if (KIND(10)) {
    float n = dzN2(vec2(f.x * 90.0, f.y * 2600.0)), w = dzN2(f * 55.0); rough = clamp(rough + (n - 0.5) * 0.16 * dzSee(0.0012, px) + (w - 0.5) * 0.18, 0.06, 1.0); tone *= 0.93 + 0.12 * w;
  } else if (KIND(11)) {
    float n = dzN2(f * 900.0), w = dzN2(f * 40.0); h += n * 0.00025 * dzSee(0.0022, px); tone *= 0.9 + 0.2 * w; rough += (w - 0.5) * 0.2;
  } else if (KIND(12)) {
    // Глина: оспинки и отпечатки пальцев мастера.
    vec2 q = f * 17.0, i = floor(q), c = vec2(dzH2(i), dzH2(i + 5.0)) * 0.5 + 0.25 - fract(q); float r = length(c * vec2(1.0, 0.8)), s = dzSee(0.0022, px);
    float print = smoothstep(0.36, 0.22, r) * step(0.45, dzH2(i + 9.0)), swirl = 0.5 + 0.5 * sin(r * 170.0 + atan(c.y, c.x) * 1.0 + dzN2(q * 5.0) * 2.0);
    float pit = smoothstep(0.78, 0.9, dzN2(f * 330.0)), lump = dzN2(f * 26.0);
    h += lump * 0.0016 - print * 0.0005 + print * swirl * 0.00035 * s - pit * 0.0005 * dzSee(0.004, px); tone *= (0.9 + 0.2 * lump) * (1.0 - print * (1.0 - swirl) * 0.13 * s) * (1.0 - pit * 0.18); rough += (0.5 - lump) * 0.16 + print * 0.06;
  } else if (KIND(13)) {
    float lump = dzN2(f * 32.0), fine = dzN2(vec2(f.x * 90.0 + lump * 4.0, f.y * 240.0)), spot = smoothstep(0.62, 0.86, dzN2(f * 48.0 + 11.0));
    h += fine * 0.00016 * dzSee(0.006, px) + lump * 0.0006; tone *= 0.92 + 0.14 * lump; col = mix(col, col * 1.18 + 0.02, spot * 0.45); rough += (fine - 0.5) * 0.14;
  } else if (KIND(14)) {
    float s = dzSee(0.004, px), a = dzN2(f * 420.0), b = dzN2(f * 150.0 + a), c = dzN2(f * 21.0);
    h += (a * 0.0003 + b * 0.0006) * s; tone *= mix(1.0, 0.84 + 0.3 * b, s) * (0.93 + 0.14 * c);
  } else if (KIND(15)) {
    float s = dzSee(0.004, px), w = abs(sin(f.x * 785.4)) , y = abs(sin(f.y * 785.4)), up = step(0.5, fract(floor(f.x / 0.004) * 0.5 + floor(f.y / 0.004) * 0.5));
    h += mix(w, y, up) * 0.0005 * s; tone *= mix(1.0, 0.86 + 0.18 * mix(w, y, up), s);
  } else if (KIND(16)) {
    float n = dzN2(f * vec2(300.0, 900.0)), w = dzN2(f * 60.0); h += n * 0.00012; tone *= 0.95 + 0.07 * n; rough += (w - 0.5) * 0.1;
  } else if (KIND(19)) {
    float o = dzN2(f * 210.0), scr = smoothstep(0.86, 0.95, dzN2(vec2(f.x * 60.0 + f.y * 700.0, f.y * 16.0))) * step(0.55, dzN2(f * 13.0)); h += o * 0.0001; rough += scr * 0.3 + (dzN2(f * 24.0) - 0.5) * 0.1; tone *= 1.0 - scr * 0.1;
  } else if (KIND(0)) { rough += (dzN2(f * 70.0) - 0.5) * 0.1; }
  // Шов: канавка у края, за ней строчка штрихами.
  if (vFab.z < 0.03 && dzKind > 1 && dzKind != 9 && dzKind != 10 && dzKind != 13 && dzKind < 17 || vFab.z < 0.03 && (KIND(19) || KIND(20))) {
    float s = dzSee(0.005, px), groove = 1.0 - smoothstep(0.0, 0.0026, vFab.z);
    h -= groove * 0.0014; tone *= 1.0 - groove * 0.5 * dzSee(0.012, px);
    if (!KIND(19) && !KIND(2) && !KIND(3)) {
      float run = fract((f.x + f.y) / 0.0062), line = 1.0 - smoothstep(0.0007, 0.0014, abs(vFab.z - 0.0068)), dash = smoothstep(0.08, 0.2, run) * (1.0 - smoothstep(0.62, 0.76, run)), st = line * dash * s;
      h += st * 0.0007 - line * (1.0 - dash) * 0.0004 * s;
      col = mix(col, KIND(4) ? vec3(0.72, 0.36, 0.1) : KIND(8) ? vec3(0.75, 0.66, 0.5) : col * 1.45 + 0.05, st * 0.85); tone *= 1.0 - line * (1.0 - dash) * 0.25 * s;
    }
  }
  col *= tone; rough = clamp(rough, 0.04, 1.0); high = h;
}
/** Радужка в глубине глаза: смещаем рисунок от взгляда, будто он лежит за роговицей. */
vec3 dzIris(vec3 col) {
  vec3 p1 = dFdx(vViewPosition), p2 = dFdy(vViewPosition); vec2 d1 = dFdx(vFab.xy), d2 = dFdy(vFab.xy); float det = d1.x * d2.y - d1.y * d2.x;
  vec2 f = vFab.xy;
  if (abs(det) > 1e-12) {
    vec3 T = (p1 * d2.y - p2 * d1.y) / det, B = (p2 * d1.x - p1 * d2.x) / det, V = normalize(vViewPosition), N = normalize(cross(p1, p2)); float nv = max(0.35, abs(dot(V, N)));
    f += clamp(vec2(dot(V, T) / dot(T, T), dot(V, B) / dot(B, B)) * length(T) / nv, -1.0, 1.0) * 0.26;
  }
  float r = length(f), a = atan(f.y, f.x), hole = vFab.z;
  float fib = dzN2(vec2(a * 9.0, r * 2.2)) * 0.6 + dzN2(vec2(a * 26.0 + 7.0, r * 3.0)) * 0.4, ring = smoothstep(hole + 0.02, hole + 0.16, r) * (1.0 - smoothstep(hole + 0.16, hole + 0.42, r));
  vec3 c = col * (0.42 + 1.0 * fib) * (1.0 + 0.9 * ring); c = mix(c, c * vec3(1.35, 1.05, 0.62), ring * 0.5);
  c *= 1.0 + 0.75 * smoothstep(0.1, 0.95, -f.y) * smoothstep(1.0, 0.5, r); c *= 1.0 - 0.5 * smoothstep(0.15, 1.0, f.y);
  c *= 1.0 - 0.85 * smoothstep(0.78, 1.0, length(vFab.xy));
  return mix(vec3(0.004, 0.003, 0.008), c, smoothstep(hole - 0.03, hole + 0.03, r));
}
`;
