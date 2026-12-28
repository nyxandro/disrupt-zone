/**
 * Вид от первого лица: руки героя и оружие. Группа крепится к камере, −Z — вперёд.
 * Внутри всё считается в метрах, но рисуется уменьшенным к глазу: на экране то же самое, а ствол не протыкает стены.
 */
import * as THREE from 'three';
import { HEROES, type HeroId } from '../../shared/heroes';
import { MOVE, type TeamId } from '../../shared/config';
import { W, WEAPONS } from '../../shared/weapons';
import type { CreateViewModel, ViewModelEvent, ViewModelFrame, WeaponModel } from '../contracts';
import { clamp01, damp, lerp, Spring } from '../gfx/kit';
import { buildFirstPersonModel } from './models';
import { PUMP } from './models/hallu';
import { type Carry, type Clip, type Fit, type Grab, handState, type Hold, type Places, setDeg } from './vm/anim';
import { Arm, GRIP_AT } from './vm/hands';
import { type Pose, POSES } from './vm/poses';
import { fitGrip, grabFit, type Grip } from './vm/grip';
import { armMaterial } from './vm/armMat';
import { armOf, type ArmPlan } from './vm/heroArms';
import { Paint } from './vm/paint';
import { webbing } from './vm/trinkets';
import { Digit } from './vm/shape';
import { KITS } from './vm/kits';
import { buildItems, type ItemName } from './vm/items';
import { DRY, SHAKE_OFF, SWINGS, swingOf, THROW, THROWN, TRAILS } from './vm/swings';
import { peeing, TAUNT_GESTURES, type Scene } from './vm/gestures';
import { type HorseStage, petEffects, SCRATCH, snort } from './vm/horse';
import { Puffs } from './vm/puffs';
import { Swoosh } from './vm/swoosh';
import { KB } from './models/keycaps';

/** Во сколько раз поджимаем вид к глазу: 1.05 м рельсы укладываются в полуширину игрока. */
const SQUEEZE = 0.3;
/** Угол обзора самих рук: не зависит от настройки игрока и приближения, поэтому поза всегда одна. */
const VM_TAN = Math.tan((62 / 2) * (Math.PI / 180));

/** Передняя грань спуска в системе рукояти: сюда ложится подушечка указательного. */
const TRIGGER = new THREE.Vector3(0, 0.032, -0.0495);

type Blow = Extract<ViewModelEvent, { k: 'swing' }>;
type Mode = 'none' | 'taunt' | 'pee' | 'draw' | 'reload' | 'swing' | 'dry' | 'inspect' | 'soaked';
const KEYS = ['#ff6b35', '#7b3ff2', '#2b2f40', '#e8e4da', '#ff3b47', '#10a37f'];
const RAINBOW = ['#ff3b47', '#ffd23f', '#7cff5b', '#22d3ee', '#7b3ff2', '#ff4fa3'];

export const createViewModel: CreateViewModel = () => {
  const group = new THREE.Group(), root = new THREE.Group(), gun = new THREE.Group();
  group.name = 'viewmodel'; group.add(root); root.add(gun);
  gun.rotation.order = 'YXZ';
  const skinMat = armMaterial();
  let skinTex: ReturnType<Paint['bake']> | null = null;
  const armR = new Arm(false, skinMat), armL = new Arm(true, skinMat);
  root.add(armR.group, armL.group);
  const weapons: WeaponModel[] = [];
  /** Детали каждого ствола под именами привязок «part:имя». */
  const holds: Record<string, THREE.Object3D>[] = [];
  /**
   * Хваты под пальцы этого героя: [правая, левая] у каждого ствола и все предметы из клипов.
   * Подбираются по одному за кадр, а нужный прямо сейчас — сразу: разом они задержали бы первый кадр боя.
   */
  let grips: (Grip | null)[][] = [], fits = new Map<Grab, Fit>(), todo: (() => void)[] = [];
  const held = new Map<HeroId, { grips: (Grip | null)[][]; fits: Map<Grab, Fit>; todo: (() => void)[] }>(), source = new Map<Grab, Clip['grabs'][number] & { weapon: number }>();
  const learn = (weapon: number, c?: Clip) => { for (const g of c?.grabs ?? []) if (!source.has(g.grab)) source.set(g.grab, { ...g, weapon }); };
  KITS.forEach((k, i) => { for (const c of [k.reload, k.draw, k.inspect, k.dry]) learn(i, c); });
  for (const [i, s] of Object.entries(SWINGS)) for (const c of Object.values(s) as Clip[]) learn(Number(i), c);
  learn(-1, THROW);
  /** Штатные места подвижных деталей. */
  const rests: Record<string, { p: THREE.Vector3; q: THREE.Quaternion }>[] = [];
  let team: TeamId | null = null, hero: HeroId | null = null;
  let puffs: Puffs | null = null;
  const swoosh = new Swoosh(), edge = [new THREE.Vector3(), new THREE.Vector3()] as const; root.add(swoosh.mesh);
  const items = buildItems(), itemList = Object.values(items);
  for (const o of itemList) { o.visible = false; quiet(o); root.add(o); }

  // Состояние анимации
  let cur = -1, mode: Mode = 'none', modeKey = '', time = 0, dur = 1, active: Clip | null = null, prevP = 0, lastP = 0;
  let throwT = -1, thrown: 'mug' | 'captcha' = 'mug', throwing = false, lastDraw = -1;
  /** Удар, который пришёл раньше своей клавиатуры: сыграет в ближайшем кадре. Правые пальцы при этом сразу на ребре: сжиматься на глазах некогда. */
  let blow: Blow | null = null, snap = false;
  /** Первые кадры рисуем все стволы невидимо мелкими: шейдеры собираются сразу, а не рывком при смене оружия. */
  let warm = 0;
  let fade = 0, fadeLen = 0.12, fadeGun = true, overFade = 0;
  let zoom = 0, sprint = 0, crouch = 0, pace = 0, walk = 0, phase = 0, air = 0, fire = 0, tremble = 0, wet = 0, pee = 0, idle = 0, trig = 0, stop = 0, drip = 0, steam = 0, emit = 0, pumpT = 9, heat = 0, clench = 0, regrip = 0;
  const kz = new Spring(0, 200, 16), ky = new Spring(0, 200, 16), kp = new Spring(0, 200, 16), kr = new Spring(0, 200, 16);
  const sx = new Spring(0, 110, 13), sy = new Spring(0, 110, 13), land = new Spring(0, 170, 13), jx = new Spring(0, 260, 14);
  /** Где оружие было бы без клипа: к этому месту привязана рука, когда оно крутится на пальце. */
  const base = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const gunFrom = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const L = handState(), R = handState(), Lf = handState(), Rf = handState(), Lo = handState(), Ll = handState(), Rl = handState();
  const scene: Scene = { L, R, gun: new Float32Array(6), spark(kind, x, y, z) {
    tmp.set(x, y, z);
    if (kind === 'tear') puffs?.drop(tmp, (Math.random() - 0.5) * 0.2, 0.05, 0, 0.007 + Math.random() * 0.004, 0.6, '#8fdcff');
    else for (let i = 0; i < 5; i++) puffs?.bit(tmp, (Math.random() - 0.5) * 0.7, Math.random() * 0.5, (Math.random() - 0.5) * 0.3, 0.006, 0.3, RAINBOW[i], 1);
  } };
  const tmp = new THREE.Vector3(), tq = new THREE.Quaternion(), iq = new THREE.Quaternion(), off = new THREE.Vector3();
  const zero6 = new Float32Array(6);

  const places: Places = {
    place(on: Hold, side, p, q): Pose | null {
      p.set(0, 0, 0); q.identity();
      if (on === 'cam') return null;
      if (on === 'base') { p.copy(base.p); q.copy(base.q); return null; }
      const w = weapons[cur], kit = KITS[cur];
      let pose: Pose | null = null;
      if (on === 'home') {
        const h = side > 0 ? kit.right : kit.left;
        const g = gripOf(cur)[side > 0 ? 0 : 1];
        p.fromArray(h.p as unknown as number[]); setDeg(q, h.r[0], h.r[1], h.r[2]); pose = POSES[h.f];
        if (g) { pose = g.pose; p.add(off.set(-g.shift * side, 0, 0).applyQuaternion(q)); }
        if (side < 0 && kit.left.guard) { p.y += Math.sin(phase + 1) * 0.02 * walk + sprint * 0.02; p.z += Math.sin(phase) * 0.05 * walk * (0.4 + sprint); p.x += sx.x * 0.4; return pose; }
        if (side < 0) { if (!w.foregrip) throw new Error(`VIEWMODEL_FOREGRIP_MISSING: у оружия ${cur} нет места для левой руки`); climb(w.foregrip, p, q); }
      } else if (on !== 'gun') {
        const part = holds[cur][on.replace('rest:', 'part:')];
        if (!part) throw new Error(`VIEWMODEL_PART_UNKNOWN: у оружия ${cur} нет детали «${on}»`);
        if (on.startsWith('rest:')) { const h = rests[cur][on.slice(5)]; p.copy(h.p); q.copy(h.q); } else climb(part, p, q);
      }
      p.applyQuaternion(gun.quaternion).add(gun.position); q.premultiply(gun.quaternion);
      return pose;
    },
    fit: (g): Fit => fits.get(g) ?? seize(g),
  };
  /** Поднимаемся от детали до самого оружия: место в системе рукояти. */
  function climb(from: THREE.Object3D, p: THREE.Vector3, q: THREE.Quaternion) {
    for (let o: THREE.Object3D | null = from; o && o !== weapons[cur].root; o = o.parent) { p.applyQuaternion(o.quaternion).add(o.position); q.premultiply(o.quaternion); }
  }
  function quiet(o: THREE.Object3D) { o.traverse((m) => { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; }); }

  /** Клип оборван или сменён: детали, которые он держал в руке или прятал, снова на виду и стоят ровно. Вернуть их больше некому — это умеет только сам клип. */
  function drop() { for (const c of active?.carry ?? []) if (c.part) { const o = weapons[cur].parts[c.part]; o.visible = true; o.rotation.set(0, 0, 0); } active = null; }
  function enter(m: Mode, key: string, c: Clip | null, seconds: number, blend: number, blendGun = true) {
    drop(); mode = m; modeKey = key; active = c; time = 0; dur = seconds; prevP = 0; lastP = 0;
    fade = 1; fadeLen = blend; fadeGun = blendGun;
    gunFrom.p.copy(gun.position); gunFrom.q.copy(gun.quaternion);
    Lf.pos.copy(Ll.pos); Lf.quat.copy(Ll.quat); Rf.pos.copy(Rl.pos); Rf.quat.copy(Rl.quat);
  }
  const passed = (at: number) => prevP < at && lastP >= at;
  function strike(e: Blow) {
    const name = swingOf(e), c = SWINGS[e.weapon]?.[name];
    if (!c) throw new Error(`VIEWMODEL_SWING_MISSING: у оружия ${e.weapon} нет удара «${name}»`);
    // Быстрый удар начинается сразу с замаха: проявляться из прежней позы ему некогда
    enter('swing', name, c, c.dur!, c.fade ?? 0.06, !e.quick); snap = e.quick;
  }

  function pickMode(f: ViewModelFrame) {
    const free = mode === 'none' || mode === 'inspect' || mode === 'soaked' || mode === 'dry';
    if (f.taunt > 0) { if (modeKey !== `t${f.taunt}`) { if (!TAUNT_GESTURES[f.taunt - 1]) throw new Error(`VIEWMODEL_TAUNT_UNKNOWN: нет жеста для насмешки ${f.taunt}`); enter('taunt', `t${f.taunt}`, null, 1e9, 0.16); } return; }
    if (f.peeing) { if (mode !== 'pee') enter('pee', 'pee', null, 1e9, 0.24); return; }
    if (f.draw >= 0) { if (mode !== 'draw' || f.draw < lastDraw - 0.2) enter('draw', 'draw', KITS[cur].draw, 1, 0.1, false); lastDraw = f.draw; return; }
    if (f.reload >= 0) { const c = KITS[cur].reload; if (c && mode !== 'reload') enter('reload', 'reload', c, 1, 0.12); return; }
    if (mode === 'swing') { if (time < dur) return; }
    else if (free && mode !== 'none' && time < dur && !(mode === 'inspect' && (f.firing || f.zoom || f.sprint))) return;
    if (mode !== 'none') enter('none', '', null, 1e9, mode === 'taunt' || mode === 'pee' ? 0.26 : 0.14);
  }

  const vm = {
    group,
    setHero(h: HeroId, tm: TeamId) {
      if (team !== tm) {
        for (const w of weapons) { gun.remove(w.root); w.dispose(); }
        weapons.length = 0; holds.length = 0; rests.length = 0;
        for (const d of WEAPONS) { const w = buildFirstPersonModel(d.id, tm); quiet(w.root); w.root.visible = false; gun.add(w.root); weapons.push(w); holds.push(Object.fromEntries(Object.entries(w.parts).map(([k, o]) => [`part:${k}`, o]))); rests.push(Object.fromEntries(Object.entries(w.parts).map(([k, o]) => [k, { p: o.position.clone(), q: o.quaternion.clone() }]))); }
        if (cur >= 0) weapons[cur].root.visible = true;
        warm = 3;
      }
      if (!puffs) { puffs = new Puffs(); quiet(puffs.group); root.add(puffs.group); }
      if (hero !== h || team !== tm) { const plan = armOf(HEROES[h]); if (hero !== h) dye(plan); armR.dress(plan, tm); armL.dress(plan, tm); }
      if (hero !== h || team !== tm) {
        // Хваты зависят от пальцев и формы оружия, но не от команды: смена стороны их не пересчитывает
        let known = held.get(h);
        if (!known) held.set(h, known = { grips: [], fits: new Map(), todo: [...[...source.keys()].reverse().map((g) => () => { places.fit(g); }), ...weapons.map((_, i) => () => { gripOf(i); })] });
        ({ grips, fits, todo } = known);
      }
      hero = h; team = tm;
    },

    play(e: ViewModelEvent) {
      if (cur < 0) return;
      const kit = KITS[cur], k = kit.kick;
      idle = 0;
      switch (e.k) {
        case 'shot': {
          const soft = zoom > 0.5 ? 0.55 : 1, s = Math.random() < 0.5 ? -1 : 1;
          kz.kick(k.back * soft); ky.kick(k.up * soft); kp.kick(k.pitch * soft); kr.kick(k.roll * soft * (cur === W.TOKEN || cur === W.COOLER ? s : 1)); jx.kick((Math.random() - 0.5) * k.back * 0.25);
          trig = 1; clench = 1; if (mode === 'inspect' || mode === 'soaked' || mode === 'dry') enter('none', '', null, 1e9, 0.08);
          if (cur === W.TOKEN) puffs?.coin(at(0.045, 0.125, -0.1), 0.75 + Math.random() * 0.5, 0.55 + Math.random() * 0.5, 0.15 + rnd(0.3), 0.55); // потраченный токен летит вбок
          if (cur === W.HALLU) pumpT = 0;
          if (cur === W.RAIL) { steam = 1.5; heat = 1; }
          if (cur === W.DIFFUSER) steam = 0.35;
          if (cur === W.DARIOLET) steam = 0.4;
          break;
        }
        case 'swing': {
          if (e.weapon === cur) strike(e); else blow = e;
          break;
        }
        case 'meleeImpact': {
          // Удар «вязнет» на пару кадров, потом оружие отбрасывает назад.
          stop = modeKey === 'quick' ? 0.034 : 0.05; kz.kick(1.5); kp.kick(modeKey === 'heavy' ? 420 : 170); kr.kick((Math.random() - 0.5) * 500); jx.kick((Math.random() - 0.5) * 0.9);
          // Клавиши брызжут из-за полотна: выбивает их на той стороне, а видно, когда вылетят за край
          if (cur === W.KEYBOARD) for (let i = 0; i < 16; i++) { const s = i & 1 ? 1 : -1; at(-0.03, s * 0.095, -0.03 - Math.random() * 0.38); off.set(0, s * (0.9 + Math.random()), rnd(1.6)).applyQuaternion(gun.quaternion); puffs?.bit(tmp, off.x, off.y + 0.5, 0.2 + Math.random() * 0.5, 0.013 + Math.random() * 0.008, 0.6, KEYS[i % KEYS.length], 3.5); }
          break;
        }
        case 'throw': throwT = 0; thrown = e.what; throwing = true; overFade = 1; Lo.pos.copy(Ll.pos); Lo.quat.copy(Ll.quat); break;
        case 'dry': { const c = kit.dry ?? DRY; trig = 1; if (mode === 'none' || mode === 'dry') enter('dry', 'dry', c, c.dur!, 0.04); break; }
        case 'land': land.kick(-Math.min(1.5, e.speed * 0.13)); break;
        case 'hurt': kp.kick((Math.random() - 0.5) * 260 - 60); kr.kick((Math.random() - 0.5) * 420); jx.kick((Math.random() - 0.5) * 0.9); land.kick(-0.25); break;
        case 'inspect': if (mode === 'none') enter('inspect', 'inspect', kit.inspect, kit.inspect.dur!, 0.12); break;
        case 'soaked': if (mode === 'none' || mode === 'inspect') enter('soaked', 'soaked', SHAKE_OFF, SHAKE_OFF.dur!, 0.1); break;
      }
    },

    update(rawDt: number, t: number, f: ViewModelFrame) {
      if (team === null) throw new Error('VIEWMODEL_NO_HERO: перед первым кадром нужен setHero');
      const dt = Math.min(rawDt, 0.05);
      const switched = cur !== f.weapon;
      if (switched) {
        if (!KITS[f.weapon]) throw new Error(`VIEWMODEL_WEAPON_UNKNOWN: нет вида от первого лица для оружия ${f.weapon}`);
        if (cur >= 0) { drop(); weapons[cur].root.visible = false; }
        cur = f.weapon; weapons[cur].root.visible = true;
        const k = KITS[cur].kick;
        for (const s of [kz, ky, kp, kr]) { s.x = 0; s.v = 0; s.stiffness = k.stiff; s.damping = k.damp; }
        pumpT = 9; steam = 0; mode = 'none'; modeKey = ''; lastDraw = 2; time = 0;
      }
      if (blow) { if (blow.weapon === cur) strike(blow); blow = null; }
      if (warm > 0 && --warm >= 0) for (let i = 0; i < weapons.length; i++) { const r = weapons[i].root, on = i === cur || warm > 0; r.visible = on; r.scale.setScalar(i === cur || warm === 0 ? 1 : 1e-4); }
      const w = weapons[cur], kit = KITS[cur];
      todo.pop()?.();
      pickMode(f);

      // Ход текущего клипа
      if (stop > 0) stop -= dt; else time += dt;
      prevP = switched ? 0 : lastP;
      lastP = mode === 'draw' ? Math.max(0, f.draw) : mode === 'reload' ? Math.max(0, f.reload) : clamp01(time / dur);
      if (lastP < prevP) prevP = 0;

      // Плавные состояния
      const two = !kit.left.guard, busy = mode !== 'none';
      zoom = damp(zoom, f.zoom && kit.aim && !busy ? 1 : 0, 15, dt);
      sprint = damp(sprint, f.sprint && f.speed > MOVE.run * 0.65 && f.grounded && (mode === 'none' || mode === 'dry') && !throwing && !f.firing ? 1 : 0, 9, dt);
      crouch = damp(crouch, f.crouch ? 1 : 0, 10, dt);
      // Под энергетиком шаг частит, но размах ограничен: иначе ствол мотало бы на весь экран.
      pace = damp(pace, f.grounded && !f.frozen ? f.speed / MOVE.run : 0, 8, dt); walk = Math.min(1.35, pace);
      air = damp(air, f.grounded ? 0 : 1, 9, dt);
      fire = damp(fire, f.firing ? 1 : 0, 18, dt);
      tremble = damp(tremble, f.tilt ? 1 : f.boost ? 0.22 : 0, 5, dt);
      wet = damp(wet, clamp01(f.wet), 5, dt); pee = damp(pee, clamp01(f.pee), 5, dt);
      heat = Math.max(0, heat - dt * 0.4);
      phase += dt * (3.4 + pace * 6 + sprint * 1.6);
      idle += dt; if (f.speed > 0.5 || f.firing || busy) idle = 0;

      // Поза: бедро → прицел → бег
      const wt = kit.weight, bobK = walk * (1 - zoom * 0.8) * (busy && mode !== 'dry' ? 0.6 : 1), P = kit.hip, A = kit.aim ?? kit.hip, S = kit.sprint;
      const rise = kit.aim ? Math.sin(zoom * Math.PI) * 0.05 : 0;
      let x = lerp(lerp(P[0], A[0], zoom), S[0], sprint), y = lerp(lerp(P[1], A[1], zoom), S[1], sprint) + rise, z = lerp(lerp(P[2], A[2], zoom), S[2], sprint);
      let pitch = lerp(lerp(P[3], A[3], zoom), S[3], sprint), yaw = lerp(lerp(P[4], A[4], zoom), S[4], sprint), roll = lerp(lerp(P[5], A[5], zoom), S[5], sprint);
      x -= crouch * 0.018 * (1 - zoom); y += crouch * 0.012 * (1 - zoom); roll += crouch * 7 * (1 - zoom);

      if (kit.gallop) { pitch += Math.sin(phase * 2) * kit.gallop * sprint * walk; y += Math.sin(phase * 2 + 1.2) * 0.006 * sprint * walk; }

      // Инерция поворота, шаг, дыхание, прыжок
      const lim = (v: number, m: number) => (v > m ? m : v < -m ? -m : v), hold = 1 - zoom * 0.72;
      sx.stiffness = sy.stiffness = 120 / wt; sx.damping = sy.damping = 13 / Math.sqrt(wt);
      sx.update(lim(f.turnX * 0.0075 * wt, 0.05) * hold, dt); sy.update(lim(f.turnY * 0.0075 * wt, 0.04) * hold, dt);
      x += sx.x; y -= sy.x; yaw -= sx.x * 150; pitch -= sy.x * 130; roll += sx.x * 130;
      const big = 1 + sprint * 1.5, s1 = Math.sin(phase), c2 = Math.cos(phase * 2);
      x += s1 * 0.0105 * bobK * big; y += c2 * 0.0065 * bobK * big - 0.004 * walk; z += Math.sin(phase * 2 + 0.6) * 0.005 * bobK;
      roll += s1 * 1.5 * bobK * big; pitch += c2 * 0.7 * bobK * big; yaw += s1 * (1 + sprint * 5) * bobK;
      y += Math.sin(t * 1.65) * 0.0026 * hold; pitch += Math.sin(t * 1.65 + 0.9) * 0.35 * hold; roll += Math.sin(t * 0.83) * 0.5 * hold;
      y -= lim(f.vy * 0.0055, 0.045) * air; pitch += lim(f.vy * 1.3, 9) * air * hold; roll += air * 4 * hold;
      y += land.update(0, dt); pitch += land.x * 90;

      // Отдача
      z += kz.update(0, dt); y += ky.update(0, dt); pitch += kp.update(0, dt); roll += kr.update(0, dt); x += jx.update(0, dt);
      if (cur === W.COOLER) { x += Math.sin(t * 71) * 0.0022 * fire; y += Math.sin(t * 63) * 0.0022 * fire + 0.006 * fire; z += 0.022 * fire; pitch += Math.sin(t * 11) * 1.1 * fire; roll += Math.sin(t * 57) * 0.8 * fire; }
      const pumpWas = pumpT;
      if (cur === W.HALLU && (pumpT += dt) < 1) {
        // Передёргивание: ствол клюёт назад и возвращается вслед за цевьём
        const p = pumpT - PUMP.delay, a = p > 0 ? Math.sin(clamp01(p / (PUMP.back + PUMP.forward + 0.06)) * Math.PI) : 0;
        if (pumpWas < PUMP.delay + PUMP.back && pumpT >= PUMP.delay + PUMP.back) for (let i = 0; i < 3; i++) puffs!.bit(at(0.055, 0.12, -0.08), 0.6 + Math.random() * 0.5, 0.5 + Math.random() * 0.5, rnd(0.4), 0.014, 0.6, RAINBOW[(Math.random() * 6) | 0], 5);
        z += a * 0.03; pitch += a * 7; roll += a * 13; yaw += a * 4; y -= a * 0.006;
      }
      if (tremble > 0.01) { // тильт: руки ходят ходуном
        const n1 = Math.sin(t * 47) + Math.sin(t * 61.3 + 1), n2 = Math.sin(t * 53.7 + 2) + Math.sin(t * 71.1);
        x += n1 * 0.0022 * tremble; y += n2 * 0.0022 * tremble; roll += n1 * 1.1 * tremble; pitch += n2 * 0.7 * tremble;
      }

      // Клип или жест
      let g: Float32Array = zero6;
      if (mode === 'taunt') { scene.gun.fill(0); TAUNT_GESTURES[f.taunt - 1](time, dt, scene); g = scene.gun; }
      else if (mode === 'pee') { scene.gun.fill(0); peeing(time, dt, scene); g = scene.gun; }
      else if (active?.gun) g = active.gun.at(lastP);
      base.p.set(x, y, z); setDeg(base.q, pitch, yaw, roll);
      x += g[0]; y += g[1]; z += g[2]; pitch += g[3]; yaw += g[4]; roll += g[5];
      if (throwing) {
        throwT += dt; const q = throwT / THROW.dur!;
        if (q >= 1) { throwing = false; overFade = 1; Lo.pos.copy(Ll.pos); Lo.quat.copy(Ll.quat); }
        else if (two) { const o = THROW.gun!.at(q); x += o[0]; y += o[1]; z += o[2]; pitch += o[3]; yaw += o[4]; roll += o[5]; }
      }
      gun.position.set(x, y, z); setDeg(gun.quaternion, pitch, yaw, roll);
      fade = Math.max(0, fade - dt / fadeLen);
      const fk = fade * fade * (3 - 2 * fade);
      if (fade > 0 && fadeGun) { gun.position.lerp(gunFrom.p, fk); gun.quaternion.slerp(gunFrom.q, fk); }

      // Детали оружия
      if (active?.carry) for (const c of active.carry) if (c.part) { w.parts[c.part].rotation.set(0, 0, 0); w.parts[c.part].visible = true; }
      w.update(dt, t, { firing: f.firing, ammo: f.ammo, mag: f.mag, heat, reload: mode === 'reload' ? lastP : -1 });

      // Руки
      if (mode !== 'taunt' && mode !== 'pee') {
        if (active?.R) active.R.at(lastP, 1, places, R); else { R.fingers = places.place('home', 1, R.pos, R.quat) ?? POSES.grip; }
        if (active?.L) active.L.at(lastP, -1, places, L); else { L.fingers = places.place('home', -1, L.pos, L.quat) ?? POSES.grip; }
      }
      if (active?.carry) for (const c of active.carry) if (c.grab && lastP >= c.a - 0.012 && lastP < c.b) L.fingers = places.fit(c.grab).pose;
      if (fade > 0) {
        L.pos.lerp(Lf.pos, fk); L.quat.slerp(Lf.quat, fk);
        if (fadeGun && (mode === 'taunt' || mode === 'pee' || fadeLen > 0.2)) { R.pos.lerp(Rf.pos, fk); R.quat.slerp(Rf.quat, fk); }
      }
      if (throwing && mode !== 'taunt') { THROW.L!.at(throwT / THROW.dur!, -1, places, L); if (throwT < 0.085) L.fingers = places.fit(THROWN[thrown]).pose; }
      if (overFade > 0) { overFade = Math.max(0, overFade - dt / (throwing ? 0.05 : 0.14)); L.pos.lerp(Lo.pos, overFade); L.quat.slerp(Lo.quat, overFade); }
      if (tremble > 0.01) { L.pos.x += Math.sin(t * 58) * 0.0022 * tremble; L.pos.y += Math.sin(t * 66) * 0.0022 * tremble; if (mode === 'taunt') R.pos.y += Math.sin(t * 62) * 0.002 * tremble; }
      Ll.pos.copy(L.pos); Ll.quat.copy(L.quat); Rl.pos.copy(R.pos); Rl.quat.copy(R.quat);
      trig = damp(trig, f.firing && cur !== W.HALLU ? 1 : 0, 13, dt);
      armR.curl = trig;
      // Живой хват: сжимается на отдаче, дышит, а от безделья левая рука перехватывает цевьё
      clench = damp(clench, f.firing ? 0.6 : 0, 7, dt); const breath = Math.sin(t * 1.65) * 0.12;
      armR.squeeze = clench * 0.9 + breath; armL.squeeze = clench + breath + sprint * 0.5;
      regrip = two && !busy && zoom < 0.1 && idle > 2.2 ? (regrip + dt / 0.85) % 7.4 : 0; armL.loose = regrip > 1 && regrip < 2 ? regrip - 1 : 0;
      if (armL.loose > 0) { const k = Math.sin(armL.loose * Math.PI); L.pos.add(off.set(-0.004 * k, -0.002 * k, 0.005 * Math.sin(armL.loose * 6.28)).applyQuaternion(L.quat)); }
      armR.drift.set(-sx.x * 1.6 + s1 * 0.012 * bobK, sy.x * 1.2 + land.x * 0.6 - c2 * 0.008 * bobK, kz.x * 0.35); armL.drift.set(-sx.x * 1.9 + s1 * 0.014 * bobK, sy.x * 1.4 + land.x * 0.6 - c2 * 0.01 * bobK, kz.x * 0.35);
      // От скуки барабанит пальцами; при осмотре печатает на клавиатуре и чешет лошадь
      armL.tap = mode === 'inspect' && (cur === W.KEYBOARD && lastP < 0.52 || cur === W.DARIOLET && lastP > SCRATCH.from && lastP < SCRATCH.to) ? 1.6 : idle > 4 && idle % 7 < 1.6 ? 1 : 0;
      const now = switched || (mode === 'draw' && prevP === 0);
      armR.reach(active?.reachR && lastP < active.reachR.until ? active.reachR : null, dt, now); armL.hold(active?.elbowL && !throwing ? active.elbowL.at(lastP) : null, dt, now);
      setArm(armR, R); setArm(armL, L); if (snap) { armR.snapFingers(); snap = false; }
      armR.update(dt, t); armL.update(dt, t);
      const gloss = Math.max(wet, pee * 0.55, tremble * (f.tilt ? 0.35 : 0));
      skinMat.u.uWet.value = gloss; skinMat.u.uPee.value = pee; skinMat.u.uTime.value = t;
      // Тень от корпуса и от рукояти на руки: две капсулы едут вместе с оружием
      const ca = skinMat.u.uCapA.value, cb = skinMat.u.uCapB.value, sh = kit.shade;
      for (let i = 0; i < 2; i++) { const c = sh[i]; if (!c) { ca[i].w = 0; continue; } at(c[0], c[1], c[2]); ca[i].set(tmp.x, tmp.y, tmp.z, c[6]); at(c[3], c[4], c[5]); cb[i].set(tmp.x, tmp.y, tmp.z, 0); }

      // Реквизит
      for (let i = 0; i < itemList.length; i++) itemList[i].visible = false;
      if (active?.carry) for (const c of active.carry) if (lastP >= c.a && lastP < c.b) carry(c, w);
      if (throwing && throwT < 0.085 && mode !== 'taunt') { const f = places.fit(THROWN[thrown]); put(items[thrown], tmp.copy(f.op).applyQuaternion(L.quat).add(L.pos), tq.copy(L.quat).multiply(f.oq), 1); }
      effects(dt, t, f);
      const trail = mode === 'swing' ? TRAILS[modeKey as keyof typeof TRAILS] : null, flies = trail && time >= trail.from && time <= trail.to;
      if (flies) { const y = trail.edge * KB.h * 0.5; edge[0].copy(at(0, y, KB.z0)); edge[1].copy(at(0, y, KB.z0 - KB.len)); }
      swoosh.update(dt, flies ? edge : null);
      puffs!.update(dt);

      // Поджатие к глазу и независимость от угла обзора камеры
      const cam = group.parent as THREE.PerspectiveCamera | null;
      const k = cam?.isPerspectiveCamera ? Math.tan((cam.fov * Math.PI) / 360) / cam.zoom / VM_TAN : 1;
      root.scale.set(SQUEEZE * k, SQUEEZE * k, SQUEEZE);
    },

    muzzle(out: THREE.Vector3) {
      // Точка на той же линии взгляда, но на настоящем расстоянии: вспышка и трассер выходят нужного размера.
      if (cur < 0) return group.getWorldPosition(out);
      tq.identity(); out.set(0, 0, 0); climb(weapons[cur].muzzle, out, tq);
      out.applyQuaternion(gun.quaternion).add(gun.position);
      const k = root.scale.x / root.scale.z;
      out.x *= k; out.y *= k;
      group.updateWorldMatrix(true, false);
      return out.applyMatrix4(group.matrixWorld);
    },
  };

  const gripOf = (i: number) => (grips[i] ??= [fit(i, 1), KITS[i].left.guard ? null : fit(i, -1)]);
  /** Смыкаем пальцы вокруг рукояти или цевья настоящей модели. */
  function fit(i: number, side: 1 | -1): Grip {
    const kit = KITS[i], h = side > 0 ? kit.right : kit.left, w = weapons[i], arm = side > 0 ? armR : armL, p = new THREE.Vector3(...h.p), q = setDeg(new THREE.Quaternion(), ...h.r);
    if (side < 0) { if (!w.foregrip) throw new Error(`VIEWMODEL_FOREGRIP_MISSING: у оружия ${i} нет места для левой руки`); for (let o: THREE.Object3D | null = w.foregrip; o && o !== w.root; o = o.parent) { p.applyQuaternion(o.quaternion).add(o.position); q.premultiply(o.quaternion); } }
    const at = new THREE.Vector3(GRIP_AT.x * side, GRIP_AT.y, GRIP_AT.z), m = new THREE.Matrix4().compose(p.sub(at.clone().applyQuaternion(q)), q, new THREE.Vector3(1, 1, 1));
    return fitGrip(arm.rig, arm.stiff, w.root, m, at, { from: POSES[h.f], seat: 0.012, trigger: side > 0 && i !== W.KEYBOARD ? TRIGGER : undefined, thumb: h.thumb });
  }
  /** Хват предмета из клипа: обычно левой рукой. */
  function seize(g: Grab): Fit {
    const at = source.get(g); if (!at) throw new Error('VIEWMODEL_GRAB_UNKNOWN: хват не подобран: его нет среди клипов');
    if (g.live !== undefined) { const f = feel(g, at.weapon, at.part, g.live); fits.set(g, f); return f; }
    const o = at.item ? items[at.item as ItemName] : at.part ? weapons[at.weapon]?.parts[at.part] : null; if (!o && !g.tip) throw new Error(`VIEWMODEL_PART_UNKNOWN: у оружия ${at.weapon} нет детали «${at.part ?? at.item}»`);
    const arm = at.right ? armR : armL, f = grabFit(arm.rig, arm.stiff, o, g, GRIP_AT); fits.set(g, f); return f;
  }
  /** Мерка с живого оружия: отдельная копия доживает до нужной доли перезарядки, и пальцы ложатся на неё, где бы ни была сейчас настоящая. */
  function feel(g: Grab, weapon: number, part: string | undefined, share: number): Fit {
    const w = buildFirstPersonModel(weapon, team!), d = WEAPONS[weapon], s = { firing: false, ammo: d.mag, mag: d.mag, heat: 0, reload: -1 }, dt = 1 / 30, anchor = part ? w.parts[part] : w.root;
    if (!anchor) throw new Error(`VIEWMODEL_PART_UNKNOWN: у оружия ${weapon} нет детали «${part}»`);
    let t = 0; do { s.reload = share < 0 ? -1 : Math.min(share, (t += dt * 60 / d.reload)); w.update(dt, t, s); } while (s.reload < share);
    w.root.updateMatrixWorld(true); const f = grabFit(armL.rig, armL.stiff, w.root, g, GRIP_AT, anchor.matrixWorld); w.dispose(); return f;
  }
  /** Краски рук: одна текстура на обе, живёт до смены героя. */
  function dye(plan: ArmPlan) {
    const paint = new Paint(plan.base, plan.rough);
    plan.paint(paint, plan.hand.digits.map((d, i) => new Digit(d, i, plan.hand.shape)));
    webbing(paint); skinTex?.dispose(); skinTex = paint.bake();
    skinMat.u.uTint.value = skinTex.tint; skinMat.u.uRelief.value = skinTex.relief; skinMat.u.uFuzz.value = plan.fuzz; skinMat.u.uWarm.value.set(plan.glowUnder);
  }
  function setArm(a: Arm, h: typeof L) {
    tmp.set(GRIP_AT.x * a.side, GRIP_AT.y, GRIP_AT.z).applyQuaternion(h.quat);
    a.pos.copy(h.pos).sub(tmp); a.quat.copy(h.quat); a.fingers(h.fingers);
  }
  function put(o: THREE.Object3D, p: THREE.Vector3, q: THREE.Quaternion, s: number) { o.visible = true; o.position.copy(p); o.quaternion.copy(q); o.scale.setScalar(s); }
  function carry(c: Carry, w: WeaponModel) {
    if (c.hide && c.part) { w.parts[c.part].visible = false; return; }
    const f = places.fit(c.grab!); tmp.copy(f.op).applyQuaternion(L.quat).add(L.pos); tq.copy(L.quat).multiply(f.oq);
    if (c.part) {
      const o = w.parts[c.part]; iq.copy(gun.quaternion).invert();
      o.position.copy(tmp).sub(gun.position).applyQuaternion(iq); o.quaternion.copy(iq).multiply(tq); o.visible = true;
    } else {
      const age = (lastP - c.a) / 0.035;
      put(items[c.item as ItemName], tmp, tq, c.pop && age < 1 ? 1.9 - 0.9 * age : 1);
    }
  }
  const at = (x: number, y: number, z: number) => tmp.set(x, y, z).applyQuaternion(gun.quaternion).add(gun.position);
  const rnd = (k: number) => (Math.random() - 0.5) * k;

  const horse: HorseStage = { get puffs() { return puffs!; }, passed, spot(part, x, y, z) { const o = holds[cur][`part:${part}`]; tq.identity(); climb(o, tmp.set(x, y, z), tq); return tmp.applyQuaternion(gun.quaternion).add(gun.position); } };

  /** Разовые искры, пар, капли и толчки в нужные мгновения клипов. */
  function effects(dt: number, t: number, f: ViewModelFrame) {
    const p = puffs!;
    emit -= dt;
    if (mode === 'reload') {
      if (cur === W.TOKEN) {
        if (lastP > 0.42 && lastP < 0.755 && emit <= 0) { emit = 0.022; off.set(0, 0.06, 0).applyQuaternion(items.cup.quaternion).add(items.cup.position); p.coin(off, rnd(0.12) + 0.05, -0.35, rnd(0.1), 0.2); }
        if (passed(0.845)) { kp.kick(-120); land.kick(-0.35); for (let i = 0; i < 4; i++) p.coin(at(rnd(0.04), 0.18, -0.17), rnd(0.8), 0.6 + Math.random() * 0.5, rnd(0.4), 0.6); }
        if (passed(0.93)) kr.kick(90);
      } else if (cur === W.HALLU) {
        for (let i = 0; i < 3; i++) {
          if (passed(0.165 + i * 0.2)) for (let j = 0; j < 9; j++) { const a = j * 0.7; p.bit(L.pos, Math.cos(a) * 0.45, Math.sin(a) * 0.45, rnd(0.3), 0.007 + Math.random() * 0.004, 0.42, RAINBOW[j % 6], 0.4); }
          if (passed(0.3 + i * 0.2)) { kp.kick(70); kr.kick(-60); }
        }
        if (passed(0.89)) { kz.kick(0.7); kp.kick(-90); } if (passed(0.95)) { kz.kick(-0.6); kp.kick(110); }
      } else if (cur === W.RAIL) {
        if (passed(0.125)) { kr.kick(-160); for (let i = 0; i < 4; i++) p.puff(at(-0.06, 0.14 + rnd(0.05), -0.19), -0.12 + rnd(0.1), 0.12, rnd(0.1), 0.05, 0.6, '#b8b3a6'); }
        if (passed(0.71)) { kr.kick(140); kz.kick(0.3); }
        for (let i = 0; i < 3; i++) if (passed(0.793 + i * 0.055)) { kr.kick(55); p.bit(at(-0.07, 0.14, -0.335 + i * 0.145), -0.3, 0.4, rnd(0.4), 0.005, 0.3, '#76e600', 1); }
      } else if (cur === W.DIFFUSER) {
        if (passed(0.15)) { kp.kick(90); for (let i = 0; i < 6; i++) p.drop(at(rnd(0.08), 0.24, -0.12), rnd(0.5), 0.5, rnd(0.3), 0.006, 0.5, ['#22d3ee', '#ff4fa3', '#ffd23f'][i % 3]); }
        if (passed(0.315) || passed(0.375)) for (let i = 0; i < 4; i++) p.drop(at(rnd(0.09), 0.22, -0.12), rnd(0.4) - 0.2, 0.25, rnd(0.3), 0.006, 0.5, ['#22d3ee', '#ff4fa3', '#ffd23f'][i % 3]);
        if (passed(0.64)) { kp.kick(-130); land.kick(-0.4); } if (passed(0.745)) { kp.kick(-110); land.kick(-0.3); }
        if (lastP > 0.7 && lastP < 0.95) { gun.position.x += Math.sin(t * 90) * 0.0009; }
      } else if (cur === W.DARIOLET) petEffects(horse);
      else if (cur === W.COOLER) {
        if (passed(0.17) || passed(0.2)) for (let i = 0; i < 5; i++) p.drop(at(rnd(0.05), 0.17, -0.13), rnd(0.5), 0.5 + Math.random() * 0.4, rnd(0.3), 0.007, 0.55, '#9fe0ff');
        if (passed(0.69)) { land.kick(-0.55); kp.kick(-120); for (let i = 0; i < 12; i++) p.drop(at(rnd(0.08), 0.18, -0.13), rnd(1.1), 0.6 + Math.random() * 0.7, rnd(0.6), 0.008, 0.6, '#9fe0ff'); }
      }
    } else if (mode === 'inspect') {
      if (cur === W.TOKEN && passed(0.5)) { off.copy(L.pos); p.coin(off, 0.01, 1.18, 0, 0.62); }
      if (cur === W.TOKEN && (passed(0.18) || passed(0.31))) kr.kick(60);
      if (cur === W.RAIL && passed(0.36)) { kr.kick(70); for (let i = 0; i < 7; i++) p.puff(at(-0.07, 0.14 + rnd(0.1), -0.1 - Math.random() * 0.25), -0.1 + rnd(0.1), 0.1, rnd(0.1), 0.06, 0.9, '#c9c2b2'); }
      if (cur === W.COOLER && lastP > 0.56 && lastP < 0.8 && emit <= 0) { emit = 0.07; p.drop(at(-0.085, 0.075, -0.145), 0, 0, 0, 0.0055, 0.28, '#9fe0ff'); }
      if (cur === W.KEYBOARD && passed(0.72)) for (let i = 0; i < 6; i++) p.bit(at(-0.03, rnd(0.1), -0.22 + rnd(0.2)), rnd(0.2), -0.1, rnd(0.2), 0.004, 0.6, '#e0b070', 2.5);
    } else if (mode === 'soaked' && lastP > 0.18 && lastP < 0.85 && emit <= 0) { emit = 0.03; off.set(-0.03, 0, -0.16).applyQuaternion(L.quat).add(L.pos); p.drop(off, rnd(0.8) - 0.3, rnd(0.5), rnd(0.4), 0.006, 0.5, pee > wet ? '#ffe23a' : '#9fe0ff'); }

    // Пар от раскалённой рельсы и дымок Диффузора
    if (steam > 0) {
      steam -= dt;
      // Лошадь пыхтит не дымом, а паром из ноздрей, и не в саму вспышку, а следом
      if (emit <= 0 && cur === W.DARIOLET) { if (mode === 'none' && steam < 0.25) { emit = 0.09; snort(horse, 0.045); } }
      else if (emit <= 0) {
        emit = 0.045;
        if (cur === W.RAIL) { if (mode === 'none') p.puff(at(0.05 + rnd(0.04), 0.2, -0.26 - Math.random() * 0.34), 0.12 + rnd(0.08), 0.12 + Math.random() * 0.1, 0.05, 0.05 + Math.random() * 0.045, 0.7, '#f4f7fb'); } // уносит вправо: облачко на конце ствола висело бы прямо на прицеле
        else { p.puff(at(rnd(0.05), 0.13, 0.25), rnd(0.3), 0.15, 0.4, 0.1, 0.5, '#d8d2e6'); p.bit(at(rnd(0.05), 0.13 + rnd(0.05), -0.56), rnd(0.5), rnd(0.5), -0.3, 0.012, 0.35, RAINBOW[(t * 60 | 0) % 6], 0.5); }
      }
    }
    if (cur === W.COOLER && f.firing && emit <= 0) { emit = 0.035; p.drop(at(rnd(0.05), 0.1 + rnd(0.04), -0.45), rnd(0.5), 0.15 + rnd(0.4), -0.2, 0.005, 0.35, '#9fe0ff'); }
    // Капает с рук, пока не высохли
    if ((wet > 0.15 || pee > 0.15) && (drip -= dt) <= 0) { drip = 0.12 + Math.random() * 0.25; const h = Math.random() < 0.5 ? L : R; off.copy(h.pos).y -= 0.03; p.drop(off, 0, 0, 0, 0.0055, 0.6, pee > wet ? '#ffe23a' : '#9fe0ff'); }
  }
  return vm;
};
