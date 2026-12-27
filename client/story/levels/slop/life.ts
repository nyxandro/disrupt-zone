/** Живость леса: часы неба и травы, река, крокодил в небе, приметы домиков, рука на горизонте и отклики на сценарий. */
import * as THREE from 'three';
import type { LevelLife, LevelScene } from '../../contracts';
import { ARENA, H, PLATES } from '../../../../shared/story/levels/slop/spots';
import { Horizon } from './boss/horizon';
import { croc } from './decor';
import { crumbs, grass, river } from './ground';
import { Homes } from './homes';
import { SLOP_TIME } from './sky';
import { stateOf } from './state';

export function slopLife(s: LevelScene): LevelLife {
  const st = stateOf(s), root = new THREE.Group(), lawn = grass(s.world, s.quality), dust = crumbs(s.quality), stream = river(), homes = new Homes(s), tease = new Horizon(s), plane = croc(), props = plane.children.filter((o) => o.name === 'prop'), v = new THREE.Vector3(), eye = new THREE.Vector3();
  root.name = 'slop-life'; root.add(...lawn.mesh, dust, stream, homes.root, tease.root, plane); s.scene.add(root);
  let plop = 0, party = 0;
  return {
    update(dt, t, camera) {
      SLOP_TIME.value = t; st.t = t; eye.setFromMatrixPosition(camera.matrixWorld); st.eye.copy(eye);
      lawn.update(eye); homes.update(t, eye); tease.update(dt, t, eye, st.far);
      // Крокодил закладывает вираж вокруг леса, то и дело проседая.
      const a = t * 0.085, R = 74; plane.position.set(Math.cos(a) * R * 0.8, 58 + Math.sin(t * 0.5) * 3, Math.sin(a) * R * 1.15 - 10); plane.rotation.set(Math.sin(t * 0.5) * 0.08, -a, 0.34 + Math.sin(t * 0.9) * 0.06, 'YXZ'); for (const p of props) p.rotation.y = t * 26;
      // Капли реки там, где она бьётся о скалы.
      plop -= dt; if (plop < 0 && Math.hypot(eye.x, eye.z + 18) < 40) { plop = 0.22; const q = Math.random() < 0.5; s.fx.burst('land', v.set((q ? -13 : 1) + Math.random() * 2, 21.8, -20 + Math.random() * 6), Math.random() < 0.7 ? '#8fe9ff' : '#ff8ad0'); }
      if (party > 0) { party -= dt; if (Math.random() < dt * 14) s.fx.burst('confetti', v.set(ARENA.x + (Math.random() - 0.5) * 26, H.arena + 3 + Math.random() * 7, ARENA.z + (Math.random() - 0.5) * 26)); }
    },
    cue(what, o) {
      switch (what) {
        case 'houses': st.odd = o.s ? o.s.split(',').map(Number) : null; st.out = o.n ?? 0; return;
        case 'captcha': st.pics = o.s ? o.s.split(',').map(Number) : []; st.round = (o.n ?? 0) >> 9; st.good = (o.n ?? 0) & 511; return;
        case 'nope': if ((o.n ?? 0) >= 100) { const i = o.n! - 100; st.bad.set(i, st.t + 1.1); s.audio.play('tilt', { at: [PLATES[i].x, H.temple, PLATES[i].z], vol: 0.7 }); } else s.audio.play('sad', { vol: 0.5 }); return;
        case 'right': s.audio.play('clap', { vol: 0.6 }); for (let i = 0; i < 9; i++) if (st.good >> i & 1) s.fx.burst('confetti', v.set(PLATES[i].x, H.temple + 1, PLATES[i].z)); return;
        case 'scratch': st.scratch = { n: o.n ?? -1, till: st.t + 1.1 }; if (o.p) { s.audio.play('meow', { at: o.p }); s.shake(o.p, 0.25); } return;
        case 'seed': st.seedAt = o.p ?? null; if (!o.p) st.bud = false; return;
        case 'plant': st.bud = true; if (o.p) { s.audio.play('launch', { at: o.p, pitch: o.n === 1 ? 1.1 : 0.6 }); s.fx.burst('spawn', v.set(o.p[0], o.p[1] + 1, o.p[2]), '#c8ff5a'); s.shake(o.p, 0.5); } return;
        case 'grown': s.audio.play('lift', { at: [9, H.far, -46] }); s.fx.burst('spawn', v.set(9, H.far + 1, -44), '#ffd23f'); return;
        case 'gulp': s.audio.play('gate', { at: [9, H.temple, -72], pitch: 0.6 }); s.shake([9, H.temple, -72], 0.6); return;
        case 'hand': st.far = (o.n ?? 1) > 0; return;
        case 'boing': if (o.p) { s.audio.play('launch', { at: o.p, pitch: 0.5 }); s.fx.burst('confetti', v.set(o.p[0], o.p[1] + 2, o.p[2])); } return;
        case 'pop': party = 7; s.audio.play('win', { vol: 0.7 }); return;
      }
    },
    dispose() {
      s.scene.remove(root); lawn.dispose(); tease.dispose(); for (const m of [dust, stream]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    },
  };
}
