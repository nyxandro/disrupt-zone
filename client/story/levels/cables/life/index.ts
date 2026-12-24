/** Живость шахты: червь мелькает вдали, турбина раскручивается, ядро гудит, по кабелям летят пакеты. */
import * as THREE from 'three';
import type { WorldView } from '../../../../contracts';
import type { LevelLife, LevelScene } from '../../../contracts';
import { ARENA, DECKS } from '../../../../../shared/story/levels/cables/spots';
import { shaftClock } from '../shaft';
import { Coolant, Core, PhaseBoard, Turbine } from './gear';
import { Ghost } from './ghost';
import { drips, packets, spiders } from './small';

export function createLife(s: LevelScene, _view: WorldView): LevelLife {
  const { scene, world, audio, fx } = s, group = new THREE.Group(), turbine = new Turbine(), board = new PhaseBoard(), core = new Core(), coolant = new Coolant(), ghost = new Ghost(s), flock = packets(), crawl = spiders(group), rain = drips(), eye = new THREE.Vector3(), p = new THREE.Vector3();
  group.name = 'cables-life';
  rain.material = new THREE.ShaderMaterial({ uniforms: { uT: shaftClock }, transparent: true, depthWrite: false, vertexShader: 'uniform float uT; attribute vec3 aPar; varying float vA; void main() { float k = fract(uT * .32 + aPar.x), y = 46. * k * k; vA = (1. - aPar.y * .9) * smoothstep(0., .1, k) * smoothstep(1., .7, k); gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, position.y - y + aPar.y * (.12 + k * .7), position.z, 1.); }', fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(.45, .95, 1., vA * .8);\n#include <colorspace_fragment>\n}' }); rain.frustumCulled = false;
  group.add(turbine.group, board.mesh, core.group, coolant.group, flock.mesh, rain); scene.add(group);
  const on = (id: string) => world.switched.get(id) === true;
  let phase = on('fanLow') ? 3 : 0, spin = on('fanHigh') ? 1 : 0, cells = on('exit') ? 3 : 0, party = 0, next = 0;
  board.set(phase, spin);
  return {
    update(dt, t, camera) {
      camera.getWorldPosition(eye);
      const first = on('fanLow'), second = on('fanHigh');
      if (first && phase < 3) board.set(phase = 3, spin); if (second && spin < 1) board.set(phase, spin = 1);
      // Отряд начал отрезок заново: табло гаснет вместе с турбиной.
      if (!first && phase === 3) board.set(phase = 0, spin = 0);
      turbine.update(dt, first, second);
      if (!on('exit') && cells > 0 && !on('hall')) cells = 0;
      core.update(dt, t, on('exit') ? 3 : cells, 3); coolant.update(dt); ghost.update(dt, t); flock.update(t); crawl(dt, t);
      const at = turbine.at, far = Math.hypot(eye.x - at[0], eye.z - at[2]);
      if (first && far < 34) audio.loop('machine', 'turbine', { at: [at[0], Math.max(at[1], eye.y - 6), at[2]], vol: 0.5, pitch: 0.55 + turbine.power * 0.2 });
      if (cells > 0 && Math.hypot(eye.x - 36, eye.z + 22) < 30) audio.loop('machine', 'cold-core', { at: [36, 22, -22], vol: 0.3 + cells * 0.06, pitch: 1.2 + cells * 0.1 });
      if (party > 0) { party -= dt; next -= dt; if (next <= 0) { next = 0.28; const d = DECKS[Math.floor(Math.random() * 6)]; fx.burst('confetti', p.set(d.x + (Math.random() - 0.5) * 6, ARENA.y + 3 + Math.random() * 3, d.z + (Math.random() - 0.5) * 6)); } }
    },
    cue(what, o) {
      const n = o.n ?? 0;
      if (what === 'worm') ghost.show(n);
      else if (what === 'phase') { board.set(phase = n, spin = 0); if (n) audio.play('sparks', { at: [82, 14.6, 23], vol: 0.9 }); }
      else if (what === 'spin') board.set(3, spin = n);
      else if (what === 'fan') { const at = turbine.at; audio.play('charge', { at, pitch: n > 1 ? 1.1 : 0.8 }); s.shake([at[0], 8, at[2]], 0.6); }
      else if (what === 'cell') { cells = n; if (!n) return; core.kick(); audio.play('useDone', { at: [36, 21, -22], pitch: 0.7 }); s.shake([36, 18, -22], 0.4); }
      else if (what === 'core') { cells = 3; core.kick(); audio.play('charge', { at: [36, 21, -22], pitch: 0.7 }); fx.explosion('orb', [36, 25.5, -19.2], [0, 1, 0]); s.shake([36, 18, -22], 0.7); }
      else if (what === 'frost') audio.play('glass', { at: [36, 19, -22], vol: 0.5, pitch: 1.5 });
      else if (what === 'gift') { audio.play('alarm', { at: [40, 20, -8], vol: 0.6 }); fx.burst('confetti', p.set(40, 21, -9)); }
      else if (what === 'cool') { coolant.pour(1.6); audio.play('splat', { at: [ARENA.x, 20, ARENA.z], pitch: 0.5 }); audio.play('charge', { at: [ARENA.x, 20, ARENA.z], pitch: 1.5, vol: 0.6 }); }
      else if (what === 'zap') audio.play('sparks', { at: [ARENA.x, ARENA.y + 2, ARENA.z], pitch: 0.7 });
      else if (what === 'rumble' && o.p) { audio.play('charge', { at: o.p, vol: 0.8, pitch: 0.6 }); s.shake(o.p, 0.35); }
      else if (what === 'phase2') coolant.pour(0);
      else if (what === 'dead') party = 9;
    },
    switched(id, state) { if (id === 'cold' && state) audio.play('railOn', { at: [6, 18, -22] }); },
    dispose() { scene.remove(group); ghost.dispose(); group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material instanceof THREE.ShaderMaterial) { m.geometry.dispose(); m.material.dispose(); } }); board.mesh.geometry.dispose(); const bm = board.mesh.material as THREE.MeshBasicMaterial; bm.map?.dispose(); bm.dispose(); flock.mesh.geometry.dispose(); (flock.mesh.material as THREE.Material).dispose(); flock.mesh.dispose(); rain.geometry.dispose(); (rain.material as THREE.Material).dispose(); },
  };
}
