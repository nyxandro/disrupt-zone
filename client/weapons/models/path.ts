/**
 * Гладкий путь через точки: та же центростремительная кривая Catmull–Rom, что в three, но коэффициенты участков считаются один раз.
 * Штатная пересчитывает их при каждом запросе точки, а у шлангов и пальцев таких запросов тысячи.
 */
import * as THREE from 'three';

export class Path extends THREE.CatmullRomCurve3 {
  /** На участок — по четыре коэффициента для x, y, z. */
  private spans: Float64Array | null = null;
  constructor(pts: readonly (readonly number[])[], closed = false) { super(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed, 'centripetal'); }

  private solve(): Float64Array {
    const P = this.points, l = P.length, n = this.closed ? l : l - 1, out = new Float64Array(n * 12), ends = [new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < n; i++) {
      // За крайними точками открытого пути путь продолжается по прямой
      const p1 = P[i], p2 = P[(i + 1) % l], p0 = this.closed || i > 0 ? P[(i - 1 + l) % l] : ends[0].copy(p1).multiplyScalar(2).sub(p2), p3 = this.closed || i + 2 < l ? P[(i + 2) % l] : ends[1].copy(p2).multiplyScalar(2).sub(p1);
      let a = p0.distanceToSquared(p1) ** 0.25, b = p1.distanceToSquared(p2) ** 0.25, c = p2.distanceToSquared(p3) ** 0.25;
      if (b < 1e-4) b = 1; if (a < 1e-4) a = b; if (c < 1e-4) c = b;
      for (let k = 0; k < 3; k++) {
        const x0 = p0.getComponent(k), x1 = p1.getComponent(k), x2 = p2.getComponent(k), x3 = p3.getComponent(k);
        const u = ((x1 - x0) / a - (x2 - x0) / (a + b) + (x2 - x1) / b) * b, v = ((x2 - x1) / b - (x3 - x1) / (b + c) + (x3 - x2) / c) * b;
        out.set([x1, u, -3 * x1 + 3 * x2 - 2 * u - v, 2 * x1 - 2 * x2 + u + v], i * 12 + k * 4);
      }
    }
    return out;
  }
  override getPoint(t: number, out = new THREE.Vector3()): THREE.Vector3 {
    const c = (this.spans ??= this.solve()), n = c.length / 12, p = n * t, i = this.closed ? ((Math.floor(p) % n) + n) % n : Math.min(n - 1, Math.max(0, Math.floor(p))), w = p - (this.closed ? Math.floor(p) : i), o = i * 12;
    return out.set(c[o] + w * (c[o + 1] + w * (c[o + 2] + w * c[o + 3])), c[o + 4] + w * (c[o + 5] + w * (c[o + 6] + w * c[o + 7])), c[o + 8] + w * (c[o + 9] + w * (c[o + 10] + w * c[o + 11])));
  }
}
