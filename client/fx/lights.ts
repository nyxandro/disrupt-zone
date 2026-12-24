import * as THREE from 'three';

/** Две лампы на все вспышки боя. Из сцены не убираются: смена числа ламп пересобирает все шейдеры. */
export class FlashLights {
  readonly group = new THREE.Group();
  private readonly lamps: { light: THREE.PointLight; power: number; age: number; life: number }[] = [];
  enabled = true;

  constructor() {
    for (let i = 0; i < 2; i++) {
      const light = new THREE.PointLight('#ffffff', 0, 9, 1.8);
      this.lamps.push({ light, power: 0, age: 1, life: 1 });
      this.group.add(light);
    }
  }

  /** Слабая вспышка не перебивает сильную, которая ещё горит. */
  flash(x: number, y: number, z: number, color: THREE.Color, power: number, life: number, distance: number): void {
    if (!this.enabled) return;
    const [a, b] = this.lamps;
    const slot = a.light.intensity <= b.light.intensity ? a : b;
    if (slot.light.intensity > power * 1.5) return;
    slot.light.position.set(x, y, z); slot.light.color.copy(color); slot.light.distance = distance;
    slot.power = power; slot.age = 0; slot.life = life; slot.light.intensity = power;
  }

  update(dt: number): void {
    for (const l of this.lamps) {
      if (l.light.intensity === 0) continue;
      l.age += dt;
      const k = Math.max(0, 1 - l.age / l.life);
      l.light.intensity = l.power * k * k;
    }
  }
  clear(): void { for (const l of this.lamps) { l.light.intensity = 0; l.age = l.life; } }
}
