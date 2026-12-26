/** Перезарядки. Времена — доли хода 0..1, они совпадают с тем, как двигаются крышки и магазины самих моделей. */
import { petting } from '../../weapons/models/dariolet';
import { gunPose, hand, handOnPart, palmOnPart, type Ctx } from './ctx';
import { hump, plateau, seg, TAU } from './keys';
import { follow, type Key } from './path';
import { C } from './pose';
import { LEFT } from './skeleton';

const TOKEN: readonly Key[] = [
  [0, 'gun', 0, 0, -0.345], [0.08, 'gun', -0.02, 0.19, -0.14, 0.03], [0.11, 'gun', 0, 0.19, -0.14], [0.2, 'gun', 0, 0.26, -0.27, 0.04],
  [0.29, 'hips', 0.03, -0.02, 0.02, 0.05], [0.34, 'hips', 0.03, -0.05, 0.02], [0.41, 'gun', -0.01, 0.31, -0.19, 0.12], [0.75, 'gun', -0.01, 0.3, -0.19],
  [0.79, 'gun', 0, 0.3, -0.3], [0.85, 'gun', 0, 0.18, -0.16, 0.06], [0.89, 'gun', -0.03, 0.2, -0.16], [0.96, 'gun', 0, 0, -0.345]];
const RAIL: readonly Key[] = [
  [0, 'gun', 0, 0, -0.33], [0.09, 'gun', -0.07, 0.14, -0.19], [0.18, 'gun', -0.12, 0.235, -0.17, 0.02], [0.24, 'gun', -0.13, 0.2, -0.16], [0.28, 'gun', -0.1, 0.16, -0.19], [0.4, 'gun', -0.085, 0.14, -0.19], [0.58, 'gun', -0.075, 0.137, -0.19],
  [0.62, 'gun', -0.12, 0.235, -0.17], [0.7, 'gun', -0.07, 0.137, -0.19], [0.74, 'gun', -0.15, 0.2, -0.05, 0.02], [0.8, 'gun', -0.09, 0.2, -0.05], [0.825, 'gun', -0.09, 0.1, -0.05], [0.85, 'gun', -0.09, 0.2, -0.19], [0.875, 'gun', -0.09, 0.1, -0.19], [0.9, 'gun', -0.09, 0.2, -0.33], [0.925, 'gun', -0.09, 0.08, -0.33], [0.98, 'gun', 0, 0, -0.33]];
const PRINTER: readonly Key[] = [
  [0, 'gun', 0, 0.01, -0.34], [0.1, 'gun', -0.01, 0.3, -0.12, 0.06], [0.13, 'gun', 0, 0.28, -0.12], [0.24, 'gun', -0.44, 0.23, -0.34, 0.03], [0.28, 'chest', -0.56, 0.1, -0.05, 0.05], [0.335, 'hips', 0.04, 0.02, 0.05], [0.4, 'gun', -0.44, 0.23, -0.34, 0.1], [0.52, 'gun', -0.44, 0.23, -0.34], [0.63, 'gun', 0, 0.28, -0.12], [0.69, 'gun', -0.05, 0.42, -0.15], [0.73, 'gun', -0.02, 0.26, -0.18], [0.78, 'gun', -0.06, 0.44, -0.16], [0.82, 'gun', -0.02, 0.26, -0.18], [0.88, 'gun', -0.1, 0.3, -0.25, 0.03], [0.96, 'gun', 0, 0.01, -0.34]];
const BOTTLE: readonly Key[] = [
  [0, 'gun', -0.07, 0.05, -0.2], [0.07, 'gun', -0.03, 0.37, -0.15, 0.06], [0.16, 'gun', 0.01, 0.36, -0.14], [0.24, 'gun', -0.05, 0.44, -0.14], [0.34, 'gun', -0.46, 0.12, -0.08], [0.38, 'gun', -0.5, 0.05, -0.04], [0.43, 'gun', -0.4, 0.18, -0.04],
  [0.58, 'gun', -0.07, 0.42, -0.14, 0.06], [0.63, 'gun', -0.03, 0.47, -0.14], [0.7, 'gun', -0.02, 0.37, -0.14], [0.77, 'gun', -0.02, 0.5, -0.14], [0.82, 'gun', -0.01, 0.38, -0.14], [0.9, 'gun', -0.1, 0.24, -0.18], [0.97, 'gun', -0.07, 0.05, -0.2]];

const progress = (c: Ctx) => (c.f.reload >= 0 && c.f.taunt === 0 && !c.f.peeing ? c.f.reload : -1);

/** Насколько левая рука занята перезарядкой, а не цевьём. */
export function reloadRelease(c: Ctx): number {
  const r = progress(c);
  if (r < 0) return 0;
  if (c.f.weapon === 1) return plateau(r, 0.11, 0.17, 0.8, 0.85);
  if (c.f.weapon === 6) return plateau(r, 0.02, 0.13, 0.9, 0.98);
  return plateau(r, 0.01, 0.06, 0.93, 0.985);
}

export function reloadBody(c: Ctx): void {
  const r = progress(c);
  if (r < 0) return;
  const { p, t } = c, w = plateau(r, 0, 0.09, 0.9, 1);
  // Смотрим на руки, но не теряем врага совсем.
  p[C.look] -= 0.3 * w; p[C.dp] -= 0.3 * w; p[C.dw] += 0.12 * w;
  switch (c.f.weapon) {
    case 0: {
      const pour = plateau(r, 0.38, 0.44, 0.72, 0.78), slap = hump(r, 0.82, 0.9), sh = Math.sin(t * 38);
      gunPose(c, 0.08, -0.22 - 0.05 * slap, -0.23, 0.12 - 0.12 * slap, 0.42, -0.12, w);
      p[C.gy] += 0.008 * sh * pour; p[C.cr] += 0.012 * sh * pour; p[C.cp] -= 0.06 * w + 0.08 * slap; p[C.hy] -= 0.03 * slap; p[C.dr] += 0.16 * pour; p[C.hr] += 0.05 * plateau(r, 0.22, 0.3, 0.34, 0.42); p[C.cr] += 0.14 * plateau(r, 0.2, 0.29, 0.34, 0.42);
      break;
    }
    case 1: {
      const load = plateau(r, 0.17, 0.24, 0.8, 0.85), beat = hump(((r - 0.24) / 0.0933 + 10) % 1, 0.35, 0.75) * load, rack = plateau(r, 0.87, 0.91, 0.93, 0.975);
      gunPose(c, 0.1, -0.13, -0.2, 0.5, 0.4, -0.75, load);
      p[C.gy] += 0.022 * beat; p[C.cr] -= 0.03 * beat; p[C.dp] -= 0.08 * beat; p[C.hw] += 0.05 * Math.sin(t * 9) * load; p[C.dr] += 0.12 * load;
      p[C.gp] += 0.55 * rack; p[C.gz] += 0.05 * rack; p[C.cp] += 0.1 * rack; p[C.hy] -= 0.04 * rack; p[C.dp] += 0.25 * rack;
      break;
    }
    case 2: {
      const smear = plateau(r, 0.41, 0.45, 0.56, 0.6), slap = hump(r, 0.66, 0.75), spin = plateau(r, 0.78, 0.81, 0.92, 0.95);
      gunPose(c, 0.14, -0.24, -0.2, 0.18, 0.45, -0.6, w);
      p[C.cp] -= 0.14 * w; p[C.dp] -= 0.12 * plateau(r, 0.24, 0.3, 0.56, 0.62); p[C.dw] += 0.15 * smear * Math.sin(r * 90); p[C.dr] -= 0.16 * w; p[C.gx] += 0.03 * slap; p[C.cr] -= 0.08 * slap; p[C.cw] -= 0.06 * spin * Math.sin((r - 0.8) * 125);
      if (r > 0.24 && r < 0.42) c.mouth = Math.max(c.mouth, 0.25); // Высунул язык от усердия
      break;
    }
    case 3: {
      const bang = hump(r, 0.69, 0.76) + hump(r, 0.78, 0.86), wind = hump(r, 0.63, 0.72) + hump(r, 0.74, 0.81), toss = hump(r, 0.2, 0.36);
      gunPose(c, 0.2, -0.12, -0.16, 0.18, 0.2, 0.12, w);
      p[C.cr] += 0.035 * plateau(r, 0.4, 0.42, 0.5, 0.52) * Math.sin(t * 36); p[C.gy] -= 0.045 * bang; p[C.hy] -= 0.05 * bang; p[C.cp] -= 0.14 * bang - 0.08 * wind; p[C.cr] += 0.1 * toss + 0.1 * plateau(r, 0.3, 0.37, 0.41, 0.48); p[C.cw] += 0.25 * toss; p[C.dw] += 0.2 * w; p[C.dr] -= 0.1 * bang; p[C.dp] += 0.2 * w;
      break;
    }
    case 4: {
      const lift = plateau(r, 0.14, 0.24, 0.3, 0.38), put = plateau(r, 0.61, 0.69, 0.72, 0.78), slap = hump(r, 0.77, 0.86), glug = plateau(r, 0.84, 0.88, 0.95, 1);
      gunPose(c, 0.15, -0.36, -0.26, 0.05, 0.12, 0, w);
      p[C.sp] += 0.12 * lift - 0.1 * put; p[C.hy] -= 0.06 * put + 0.05 * slap + 0.03 * w; p[C.cr] += 0.18 * lift; p[C.cw] += 0.3 * plateau(r, 0.28, 0.36, 0.46, 0.55); p[C.dw] += 0.3 * plateau(r, 0.26, 0.34, 0.46, 0.54); p[C.gr] += 0.05 * Math.sin(t * 24) * glug; p[C.hr] += 0.04 * Math.sin(t * 24) * glug;
      break;
    }
    case 6: { // Гладит лошадь: прижал к груди, склонил голову и млеет вместе с ней
      const { along, touch } = petting(r), k = plateau(r, 0.02, 0.14, 0.86, 1), pull = (along - 0.5) * touch, clap = hump(r, 0.86, 0.92);
      gunPose(c, 0.1, -0.3, -(c.m.chestFront + 0.2), 0.12, 1.2, -0.06, k);
      p[C.gx] -= 0.035 * pull * k; p[C.gy] -= (0.014 * touch + 0.02 * clap) * k; p[C.gr] += 0.05 * pull * k;
      p[C.look] -= 0.45 * k; p[C.dp] -= 0.16 * k; p[C.dw] += (0.16 - 0.1 * pull) * k; p[C.dr] += (0.3 + 0.07 * pull) * k;
      p[C.cr] += (0.06 + 0.05 * pull) * k; p[C.cw] += (0.12 - 0.14 * pull) * k; p[C.hx] += 0.03 * k; p[C.hr] -= 0.04 * k; p[C.hy] -= 0.012 * touch * k;
      if (k > 0.3) c.face = 'smug';
      break;
    }
    default: throw new Error(`ANIM_RELOAD_WEAPON: оружие ${c.f.weapon} не перезаряжается`);
  }
}

export function reloadHands(c: Ctx): void {
  const r = progress(c), w = reloadRelease(c);
  if (w <= 0) return;
  const g = c.sk.goals[LEFT];
  switch (c.f.weapon) {
    case 0: {
      const pour = plateau(r, 0.38, 0.44, 0.72, 0.78), s = Math.sin(c.t * 38);
      follow(c, LEFT, TOKEN, r, w); handOnPart(c, LEFT, 'lid', 0, 0.04, 0.08, w * (plateau(r, 0.07, 0.1, 0.19, 0.23) + plateau(r, 0.79, 0.81, 0.86, 0.89))); g.p.y += 0.022 * s * pour;
      g.aimElbow(-0.85, -0.35 + 0.35 * pour, 0.25, w).wrist(0.5 + 1.2 * pour, 0.2 + 0.7 * pour + 0.25 * s * pour, 0, 0, w);
      break;
    }
    case 1: {
      const k = (r - 0.24) / 0.0933, u = r < 0.24 ? 0 : r > 0.8 ? 0 : k % 1, at = r < 0.2 || r > 0.8 ? 0 : 0.5 - 0.5 * Math.cos(u * TAU);
      // Патроны с пояса в приёмник снизу, шесть ходок.
      hand(c, LEFT, 'hips', -0.1, 0.1, -c.m.belly - 0.05, w * (1 - at)); hand(c, LEFT, 'gun', -0.02, 0.01, -0.13, w * at);
      g.aimElbow(-0.9, -0.55, 0.2, w).wrist(1.4 * at, -0.3 * (1 - at), 0, 0, w);
      break;
    }
    case 2: {
      follow(c, LEFT, RAIL, r, w); handOnPart(c, LEFT, 'fan1', -0.045, 0, 0, w * (plateau(r, 0.08, 0.1, 0.2, 0.24) + plateau(r, 0.6, 0.63, 0.7, 0.73)));
      const squeeze = plateau(r, 0.27, 0.3, 0.38, 0.41), smear = plateau(r, 0.42, 0.45, 0.56, 0.6), a = r * 150;
      if (smear > 0) hand(c, LEFT, 'gun', -0.08, 0.137 + 0.035 * Math.sin(a), -0.19 + 0.035 * Math.cos(a), smear);
      g.p.y += 0.004 * Math.sin(c.t * 60) * squeeze;
      g.aimElbow(-0.95, -0.35, 0.25, w).wrist(0.9, 0.35, 0, 0, w);
      break;
    }
    case 3: follow(c, LEFT, PRINTER, r, w); handOnPart(c, LEFT, 'cart', -0.02, 0.085, 0, w * (plateau(r, 0.08, 0.13, 0.24, 0.27) + plateau(r, 0.36, 0.4, 0.63, 0.67))); g.aimElbow(-0.9, -0.1 + 0.4 * seg(r, 0.62, 0.68), 0.1, w).wrist(0, 0.4, 0, 0, w); break;
    case 4: follow(c, LEFT, BOTTLE, r, w); handOnPart(c, LEFT, 'bottle', -0.02, 0.24, 0, w * (plateau(r, 0.05, 0.09, 0.32, 0.35) + plateau(r, 0.39, 0.43, 0.72, 0.75))); g.aimElbow(-0.95, -0.2, 0.2, w).wrist(0.3, 0.3, 0, 0, w); break;
    case 6: {
      // Ладонь ведёт сама модель: деталь palm едет ото лба к холке и возвращается по воздуху
      const { along, touch } = petting(r), pat = plateau(r, 0.83, 0.87, 0.92, 0.96), hit = hump(r, 0.86, 0.92);
      palmOnPart(c, 'palm', 0.5 + 0.7 * along, 0.03, w * (1 - pat));
      if (pat > 0) hand(c, LEFT, 'gun', -0.12 + 0.06 * hit, 0.13, 0.0, w * pat);
      g.aimElbow(-0.95, 0.15 - 0.3 * along, 0.2, w); c.open[LEFT] = w * (0.75 + 0.25 * touch);
      break;
    }
    default: throw new Error(`ANIM_RELOAD_WEAPON: у оружия ${c.f.weapon} нет движения левой руки`);
  }
}
