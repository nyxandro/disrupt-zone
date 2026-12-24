import * as THREE from 'three';

/** Что сценарий рассказал картинке: события уровня складывает сюда живость, читают её же части, предметы и механизмы. */
export interface CoreState {
  /** Процент загрузки. */ pct: number;
  /** Отключённые правила файрвола и отключённые докладчики: биты. */ rules: number; dead: number;
  /** Когда голограмма n била в последний раз, по часам показа. */ holo: number[];
  /** Пункт повестки и набранный кворум. */ item: number; quorum: number;
  /** Идёт бой в кабинете: призрак директора больше не нужен. */ office: boolean;
  /** Когда нажали Ctrl+Z, выключение началось, закрыли вкладку, победили; когда началась зарплата и титры. */ undoAt: number; shutAt: number; tabAt: number; wonAt: number; salaryAt: number; creditsAt: number;
  /** До какого мига показа клавиша залипла без человека и сколько ей ещё секунд. */ stuck: Record<string, { till: number; left: number }>;
  /** Ход последнего нажатия, 0..100. */ final: number;
  /** Кого пародирует директор: номера прошлых боссов по окнам процессов. */ cast: number[];
  /** Где лежит уроненная клавиша Z. */ zAt: [number, number, number] | null;
  /** Где глаз; далёкие механизмы по нему не рисуются. */ readonly eye: THREE.Vector3;
  t: number;
}
const fresh = (): CoreState => ({ pct: 0, rules: 0, dead: 0, holo: [-99, -99, -99, -99, -99, -99], item: -1, quorum: 0, office: false, undoAt: -99, shutAt: -99, tabAt: -99, wonAt: -1, salaryAt: -1, creditsAt: -1, stuck: {}, final: 0, cast: [0, 3, 2], zAt: null, eye: new THREE.Vector3(1e6, 0, 0), t: 0 });
/** Одна на загруженный уровень: предметы и модели не знают, в чьей они комнате, а комната у клиента одна. */
export const CORE: CoreState = fresh();
export const resetCore = (): void => { const { eye } = CORE; Object.assign(CORE, fresh(), { eye }); };
