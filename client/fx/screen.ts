import { PLAYER } from '../../shared/config';
import type { CreateScreenFx } from '../contracts';
import { Captcha } from './overlay/captcha';
import { Flashes } from './overlay/flashes';
import { Liquid } from './overlay/liquid';

/**
 * Первый показ слоя браузер готовит десятки миллисекунд, и первое обливание в бою давало рывок. Поэтому первые кадры боя водяные слои
 * уже нарисованы, но почти прозрачны. Под экраном загрузки не годится: закрытое целиком браузер не рисует.
 */
const WARM_FRAMES = 6, FAINT = 0.004;

export const createScreenFx: CreateScreenFx = (root) => {
  const layer = document.createElement('div');
  layer.className = 'dz-screenfx';
  layer.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;user-select:none;contain:strict';
  const liquid = new Liquid(), flashes = new Flashes(), captcha = new Captcha();
  liquid.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:none';
  layer.append(flashes.root, liquid.canvas, captcha.root);
  root.append(layer);
  addEventListener('resize', () => liquid.resize());
  let shaking = false, t = 0, warm = 0;

  return {
    update(dt, s) {
      t += dt;
      flashes.update(dt, { pee: s.pee, soak: s.soak, thick: !s.glass, hp: s.hp, maxHp: PLAYER.maxHp, tilt: s.tilt, dead: s.dead });
      liquid.update(dt, { pee: s.pee, soak: s.soak, glass: s.glass, boost: s.boost, zoom: s.zoom });
      captcha.update(dt);
      if (warm > 0) { const faint = --warm > 0 ? FAINT : 0; flashes.rehearse(faint); if (faint) liquid.rehearse(faint); }
      // Дрожит только этот слой: камеру при тильте трясёт сама игра, если захочет.
      if (s.tilt) { shaking = true; liquid.canvas.style.transform = flashes.root.style.transform = `translate(${Math.sin(t * 71) * 3}px, ${Math.sin(t * 83 + 1) * 3}px)`; }
      else if (shaking) { shaking = false; liquid.canvas.style.transform = flashes.root.style.transform = ''; }
    },
    splash(kind, power) {
      if (kind !== 'pee' && kind !== 'coffee') throw new Error(`SCREEN_SPLASH_UNKNOWN: неизвестная жидкость «${String(kind)}»`);
      liquid.splash(kind, power);
    },
    rehearse() { warm = WARM_FRAMES; },
    captcha: (seconds) => captcha.open(seconds),
    hurt: (angle, dmg) => flashes.hurt(angle, dmg),
    douse(angle) { flashes.douse(angle); liquid.jet(angle); },
    hitmarker: (head, kill) => flashes.hitmarker(head, kill),
    clear() { liquid.clear(); flashes.clear(); captcha.clear(); },
  };
};
