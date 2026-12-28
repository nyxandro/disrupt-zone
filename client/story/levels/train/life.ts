/** Живость «Релиз-трейна»: мир летит мимо, балки свистят, хвост отцепляется, позади маячит Дедлайн. */
import * as THREE from 'three';
import type { WorldView } from '../../../contracts';
import type { LevelLife, LevelScene } from '../../contracts';
import { BEAMS, CARS, CUT_Z, SIGNS, passIn } from '../../../../shared/story/levels/train/layout';
import { damp } from '../../../gfx/kit';
import { createLand } from './land';
import { createPassing } from './passing';
import { Parting, SIDE_X } from './part';
import { Chase } from './chase';
import { SKY_TIME } from './sky';
import { createTunnel } from './tunnel';
import { createWeather } from './weather';

/** Тик сервера считается от начала комнаты: мир едет по нему, поэтому балки совпадают с ловушками. */
const FOG = new THREE.FogExp2('#2c2f68', 0.0072), OUT = new THREE.Color('#2c2f68'), IN = new THREE.Color('#160f33');
/** Как быстро разгоняется отцепленное, м/с², и дальше какого расстояния его уже не видно. */
const PULL = 3.4, LOST = 260;
/** Отъехало на столько метров — побитого уже не разглядеть. */
const QUIET = 18;

/** Вентиль открыли: пар бьёт из горловины. */
function hiss(s: LevelScene, id: string): void {
  const at: [number, number, number] = id === 'ventA' ? [0, 4.1, 49.4] : id === 'ventB' ? [0, 4.1, 34.2] : [0, 2.7, 28.9];
  s.audio.play('sparks', { at, vol: 1, pitch: 0.5 }); for (let i = 0; i < 4; i++) s.fx.explosion('orb', [at[0], at[1] + i * 0.7, at[2]], [0, 1, 0]);
}
/** Полёт фичи из пушки: цепочка искр до циферблата. */
function tracer(s: LevelScene, a: readonly [number, number, number], b: readonly [number, number, number]): void {
  const p = new THREE.Vector3(); for (let i = 0; i <= 16; i++) { const k = i / 16; p.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * 2.2, a[2] + (b[2] - a[2]) * k); s.fx.trail('rocket', p, 0.1); }
}
export function createLife(s: LevelScene, view: WorldView): LevelLife {
  const { scene, world } = s, land = createLand(), passing = createPassing(), tunnel = createTunnel(), weather = createWeather(s.quality), chase = new Chase(s), parting = new Parting(view.group, scene, world.glassBoxes.length), before = scene.fog;
  scene.fog = FOG; scene.add(land.group, passing.group, tunnel.group, weather.group);
  const eye = new THREE.Vector3();
  let farewell = false, tail = 0, side = 0, tv = 0, sv = 0, horn = 9, ding = 9, wind = 0, sway = 0, deep = 0, tidy = 0;
  const off = (id: string) => world.switched.get(id) === false;
  /** Бой с Дедлайном: из VIP-вагона уже вышли, а парашют погас. Одного парашюта мало — он гаснет и на повторе прошлого отрезка. */
  const last = () => off('eject') && world.switched.get('vipOut') === true;
  /** Искры и дым побитых предметов тоже остались бы над рельсами: уехавшие тихо чиним. */
  const calm = () => world.map.props.forEach((p, i) => { if (p.x > SIDE_X ? side >= QUIET : p.z > CUT_Z && tail >= QUIET) view.setProp(i, 0); });
  /** Отцеплено: ворота за нами закрыты, а не «ещё не открывались». */
  const free = (on: boolean, d: number, v: number, dt: number): [number, number] => (on ? (d > LOST ? [d, v] : [d + v * dt, v + PULL * dt]) : [0, 0]);
  // Вошёл посреди уровня — всё уже давно уехало.
  if (off('tailShut') && world.switched.size) tail = LOST + 1;
  if (last()) side = LOST + 1;
  return {
    update(dt, t, camera) {
      const clock = s.clock(), sec = clock / 60;
      camera.getWorldPosition(eye);
      SKY_TIME.value = sec;
      land.update(sec, eye);
      // В тоннеле темнее и гулко.
      const inside = tunnel.update(sec, eye, farewell);
      deep = damp(deep, inside, 7, dt); FOG.color.lerpColors(OUT, IN, deep); FOG.density = 0.0072 + 0.006 * deep;
      if (deep > 0.05) s.audio.loop('wind', 'train-tunnel', { vol: 0.9 * deep, pitch: 0.55 });
      const arena = last();
      passing.update(clock, t, arena);
      // Вагон уезжает, а выбоины и следы пуль за ним не едут: стираем их в миг расцепки, иначе повисли бы над рельсами.
      if ((off('tailShut') && tail === 0) || (arena && side === 0)) s.fx.mend();
      [tail, tv] = free(off('tailShut'), tail, tv, dt); [side, sv] = free(arena, side, sv, dt);
      if ((tail >= QUIET || side >= QUIET) && (tidy -= dt) < 0) { tidy = 2; calm(); }
      parting.update(tail, side);
      // Состав покачивает: наклоняется не пол, а весь мир вокруг.
      sway += dt; land.group.rotation.z = tunnel.group.rotation.z = Math.sin(sway * 0.9) * 0.0035 + Math.sin(sway * 2.3) * 0.0012;
      wind = damp(wind, world.switched.get('gust') ? 9 : 0, 2.5, dt); weather.blow(wind * dt, deep);
      // Гудок — за полторы секунды до балки, и только тем, кому она достанется.
      const next = passIn(BEAMS, eye.z, clock), roof = eye.y > 3.9 && eye.x > -3.4 && eye.x < 3.4 && eye.z > CARS.tankB[0] && eye.z < CARS.reefer[1];
      if (roof && !arena && next < 1.9 && horn >= 1.9) s.audio.play('alarm', { at: [eye.x, eye.y + 1, eye.z - 14], vol: 0.55, pitch: 0.7 });
      horn = next;
      // Знак идёт только по правому краю цистерн: его гудок слышит тот, кто там стоит.
      const plate = passIn(SIGNS, eye.z, clock);
      if (!arena && eye.y > 3.9 && eye.x > 0.55 && eye.x < 3.4 && eye.z > CARS.step[0] && eye.z < CARS.tankA[1] && plate < 1.5 && ding >= 1.5) s.audio.play('alarm', { at: [eye.x + 1, eye.y, eye.z - 12], vol: 0.4, pitch: 1.7 });
      ding = plate;
      chase.update(dt, t, eye, tail);
    },
    cue(what, o) {
      if (what === 'switch') farewell = true; else if (what === 'chase' && o.n === 1) farewell = false;
      if (what === 'chase') chase.show(o.n ?? 1);
      else if (what === 'unhook') { chase.show(3); s.audio.play('gate', { at: [0, 1, -22], vol: 1, pitch: 0.7 }); s.shake([0, 0, -22], 0.8); }
      else if (what === 'hiss' && o.s) hiss(s, o.s);
      else if (what === 'gun') { const p: [number, number, number] = [2.4, 2.4, -77.4]; s.fx.explosion('rocket', p, [-1, 0.6, 0]); s.audio.play('bomb', { at: p, vol: 1, pitch: 0.8 }); s.shake(p, 0.7); if (o.p) tracer(s, p, o.p); }
      else if (what === 'bonk' && o.p) { s.audio.play('slam', { at: o.p, vol: 0.8, pitch: 1.5 }); s.fx.explosion('chunk', o.p, [0, 1, 0]); }
      else if (what === 'forked' || what === 'switch') { s.audio.play('gate', { at: what === 'switch' ? [0, 1, -98] : [11, 1, -58], vol: 1, pitch: 0.8 }); s.fx.burst('confetti', new THREE.Vector3(what === 'switch' ? 0 : 11, 2.6, what === 'switch' ? -96 : -58)); }
      else if (what === 'burn') { for (let i = 0; i < 5; i++) s.fx.explosion('bomb', [-3 + (i % 3) * 3, 0.4, -64 - i], [0, 1, 0]); s.audio.play('explosion', { at: [0, 0, -66], vol: 1 }); }
    },
    dispose() {
      scene.remove(land.group, passing.group, tunnel.group, weather.group); if (scene.fog === FOG) scene.fog = before;
      parting.update(0, 0); land.dispose(); passing.dispose(); tunnel.dispose(); weather.dispose(); chase.dispose();
    },
  };
}
