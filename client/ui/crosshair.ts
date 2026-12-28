/** Прицел: четыре плеча, которые разъезжаются по разбросу, и свой рисунок под каждое оружие. */
import { W, WEAPONS } from '../../shared/weapons';
import type { HudFrame } from '../contracts';
import type { Ctx } from './context';
import { Flag, h, Live, Mover } from './dom';

const RAD = Math.PI / 180;
/** Предел раздвижки, доля высоты экрана: прыжок на Shift ещё влезает целиком. */
const WIDEST = 0.3;

export function createCrosshair(ctx: Ctx) {
  const arms = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy], i) => {
    const e = h('i', `dz-arm a${i}`);
    return new Mover(e, 0.5, (v) => `translate(${dx * v}px, ${dy * v}px) rotate(${i * 90}deg)`);
  });
  const cross = h('div', 'dz-cross', ...arms.map((a) => a.el), h('i', 'dz-dot'));
  const name = new Live(h('div', 'dz-aim'));
  const el = h('div', 'dz-sight', cross, name.el);
  const hidden = new Flag(cross, 'is-off'), named = new Flag(name.el, 'is-on');
  const enemy = new Flag(el, 'is-enemy'), ally = new Flag(el, 'is-ally');
  let weapon = -1, aimTeam = -1;

  return {
    el,
    update(f: HudFrame) {
      hidden.set(!f.alive || (f.zoom && f.weapon === W.RAIL));
      if (weapon !== f.weapon) {
        if (!WEAPONS[f.weapon]) throw new Error(`UI_WEAPON_UNKNOWN: нет прицела для оружия ${f.weapon}`);
        weapon = f.weapon; cross.className = `dz-cross w${weapon}`;
        // className стёр отметку is-off: вернуть, если она нужна.
        cross.classList.toggle('is-off', !f.alive || (f.zoom && f.weapon === W.RAIL));
      }
      // Угол разброса → пиксели при текущем вертикальном угле обзора.
      const fov = f.zoom && WEAPONS[weapon].zoomFov > 0 ? WEAPONS[weapon].zoomFov : ctx.settings.fov;
      const px = (Math.tan(f.spread) * innerHeight * 0.5) / Math.tan(fov * 0.5 * RAD);
      const gap = Math.min(innerHeight * WIDEST, Math.max(innerHeight * 0.006, px));
      for (const a of arms) a.set(gap);
      const seen = f.alive && f.aimName !== '';
      if (seen) {
        name.set(f.aimName);
        if (aimTeam !== f.aimTeam) { aimTeam = f.aimTeam; name.el.classList.toggle('t0', aimTeam === 0); name.el.classList.toggle('t1', aimTeam === 1); }
      }
      named.set(seen);
      enemy.set(f.aimFoe || (seen && f.aimTeam !== f.myTeam));
      ally.set(seen && f.aimTeam === f.myTeam);
    },
  };
}
