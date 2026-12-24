/**
 * Предметы арены «Dark Factory»: завод, где агенты собирают агентов. Что значат номера вариантов:
 * conveyor 0..2 — цвет борта (детали едут в сторону +X); roboArm — 0 сварщик, 1 трясёт головой, 2 с молотком;
 * agentWorker — 0 печатает, 1 курит трансформатор, 2 спит стоя, 3 листает показатели, 4 несёт душу, 5 бастует, 6 метёт;
 * chargePod — 0 спит, 1 выгорел, 2 пустая; bossHologram — 0 голубой, 1 в ярости; highbayLamp — 0 холодная, 1 тёплая, 2 погасшая;
 * rackTall 0..3, palletBoxes 0..3, palletLow — 0 коробки, 1 мешки, 2 головы; crateMetal 0..3; barrel 0..3, barrelGroup 0..2;
 * containerBlue — 0 синий, 1 рыжий, 2 бирюзовый (двери со стороны +X); tank — 0 интеллект, 1 кофе, 2 слёзы;
 * factorySign — 0 кожаным нельзя, 1 перерыв отменён, 2 комната для людей, 3 сборка, 4 пресс, 5 зарядная, 6 склад голов, 7 свет выключен;
 * kpiBoard — 0 людей на смене, 1 до последнего человека, 2 план и факт, 3 сотрудник месяца;
 * factoryPoster 0..12 — см. factoryPosters.ts; warningBeacon — 0 оранжевая, 1 красная; bigFan — 0 бирюзовая шахта, 1 оранжевая.
 */
import type { FactoryPropKind } from '../../../shared/propsets/factory';
import { AGENTS } from './factoryAgents';
import { LINE } from './factoryLine';
import { PLANT } from './factoryPlant';
import { STORE } from './factoryStore';
import { WALL } from './factoryWall';
import type { PropSpec } from './spec';

export const FACTORY: Record<FactoryPropKind, PropSpec> = { ...LINE, ...AGENTS, ...STORE, ...PLANT, ...WALL };
