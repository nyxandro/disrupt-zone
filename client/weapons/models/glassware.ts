/** Стеклянная посуда: всё стекло ствола склеено в один меш и рисуется одним проходом общим просветлённым материалом. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lensGlass } from './forge';

const cache = new Map<string, THREE.BufferGeometry>();
type Put = (g: THREE.BufferGeometry, x?: number, y?: number, z?: number, rx?: number, ry?: number, sag?: number) => void;

/**
 * Геометрия строится один раз на вид ствола; put ставит готовую форму на место.
 * sag клонит нормали вниз: блик от окна ложится по нормали и иначе закрыл бы цифры или деления за стеклом.
 */
export function glassware(key: string, make: (put: Put) => void): THREE.Mesh {
  let g = cache.get(key);
  if (!g) {
    const all: THREE.BufferGeometry[] = [];
    make((s, x = 0, y = 0, z = 0, rx = 0, ry = 0, sag = 0) => {
      const c = s.index ? s : s.clone().setIndex([...Array(s.getAttribute('position').count).keys()]);
      for (const n of Object.keys(c.attributes)) if (n !== 'position' && n !== 'normal') c.deleteAttribute(n);
      c.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).setPosition(x, y, z));
      if (sag) { const n = c.getAttribute('normal'), v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); v.y -= sag; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
      all.push(c);
    });
    g = mergeGeometries(all); g.computeBoundingSphere(); cache.set(key, g);
  }
  const m = new THREE.Mesh(g, lensGlass());
  m.castShadow = false; m.receiveShadow = false;
  return m;
}
