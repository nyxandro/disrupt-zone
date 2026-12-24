import { PLAYER } from '../../shared/config';
import type { CreateScreenFx } from '../contracts';
import { Captcha } from './overlay/captcha';
import { Flashes } from './overlay/flashes';
import { Liquid } from './overlay/liquid';

export const createScreenFx: CreateScreenFx = (root) => {
  const layer = document.createElement('div');
  layer.className = 'dz-screenfx';
  layer.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;user-select:none;contain:strict';
  const liquid = new Liquid(), flashes = new Flashes(), captcha = new Captcha();
  liquid.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:none';
  layer.append(flashes.root, liquid.canvas, captcha.root);
  root.append(layer);
  addEventListener('resize', () => liquid.resize());
  let shaking = false, t = 0;

  return {
    update(dt, s) {
      t += dt;
      flashes.update(dt, { pee: s.pee, wet: s.wet, hp: s.hp, maxHp: PLAYER.maxHp, tilt: s.tilt, dead: s.dead });
      liquid.update(dt, { pee: s.pee, wet: s.wet, boost: s.boost, zoom: s.zoom });
      captcha.update(dt);
      // Дрожит только этот слой: камеру при тильте трясёт сама игра, если захочет.
      if (s.tilt) { shaking = true; liquid.canvas.style.transform = flashes.root.style.transform = `translate(${Math.sin(t * 71) * 3}px, ${Math.sin(t * 83 + 1) * 3}px)`; }
      else if (shaking) { shaking = false; liquid.canvas.style.transform = flashes.root.style.transform = ''; }
    },
    splash(kind, power) {
      if (kind !== 'pee' && kind !== 'water' && kind !== 'coffee') throw new Error(`SCREEN_SPLASH_UNKNOWN: неизвестная жидкость «${String(kind)}»`);
      liquid.splash(kind, power);
    },
    captcha: (seconds) => captcha.open(seconds),
    hurt: (angle, dmg) => flashes.hurt(angle, dmg),
    hitmarker: (head, kill) => flashes.hitmarker(head, kill),
    clear() { liquid.clear(); flashes.clear(); captcha.clear(); },
  };
};
