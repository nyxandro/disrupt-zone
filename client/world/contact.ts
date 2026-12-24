/** Мягкие тени под мебелью: по пятну на предмет, все одним вызовом. Держат мебель на полу там, куда не достаёт солнце. */
import * as THREE from 'three';
import { propDef, type AnyProp, type PropDef, type PropKind } from '../../shared/props';
import type { MapDef } from '../../shared/maps/types';
import { canvasTexture } from '../gfx/kit';

const SPREAD = 0.22;
/** Не стоят на полу, бродят или держатся на тонких ножках: пятно под ними было бы лишним. */
const FLOATING: ReadonlySet<AnyProp> = new Set<PropKind>(['ceilingLamp', 'highbayLamp', 'craneHook', 'drone', 'laundryLine', 'chicken', 'scaffold']);
/** Ширина основания, если она заметно меньше габарита. */
const BASE: Partial<Record<AnyProp, number>> = { palm: 0.5, palmYoung: 0.45, roboArm: 1, satDish: 0.6, camel: 0.9 };

export function contactShadows(map: MapDef): THREE.Mesh {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], col: number[] = [];
  for (const p of map.props) {
    const def: PropDef = propDef(p.kind), h = def.size[1], base = BASE[p.kind], w = base ?? def.size[0], d = base ?? def.size[2];
    // У пальмы на земле стоит только ствол, у лесов — тонкие стойки: пятно по габариту кроны выглядело бы ямой.
    if (def.wall || h < 0.2 || FLOATING.has(p.kind)) continue;
    // На столах — пятно поменьше и послабее.
    const table = Math.abs(p.y % 0.3) > 0.02 && Math.abs(p.y - 3.6) > 0.02, s = table ? 0.05 : SPREAD, k = table ? 0.4 : h > 1.2 ? 0.75 : 0.55;
    const a = (p.rot ?? 0) * (Math.PI / 2) + (p.yaw ?? 0), c = Math.cos(a), n = Math.sin(a), hw = w / 2 + s, hd = d / 2 + s, o = pos.length / 3;
    for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
      const lx = x * hw, lz = z * hd;
      pos.push(p.x + lx * c + lz * n, p.y + 0.004, p.z - lx * n + lz * c); uv.push((x + 1) / 2, (1 - z) / 2); col.push(1, 1, 1, k);
    }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
  const t = canvasTexture(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.filter = 'blur(11px)'; c.fillStyle = '#1a1030'; c.beginPath(); c.roundRect(26, 26, w - 52, h - 52, 14); c.fill(); });
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  m.name = 'contact'; m.matrixAutoUpdate = false;
  return m;
}
