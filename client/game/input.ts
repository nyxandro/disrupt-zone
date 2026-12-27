import { W } from '../../shared/weapons';
import { BTN } from '../../shared/sim/step';
import { clamp, wrapAngle } from '../../shared/sim/math';

const KEYS: Record<string, number> = {
  KeyW: BTN.FWD, ArrowUp: BTN.FWD, KeyS: BTN.BACK, ArrowDown: BTN.BACK, KeyA: BTN.LEFT, ArrowLeft: BTN.LEFT, KeyD: BTN.RIGHT, ArrowRight: BTN.RIGHT,
  Space: BTN.JUMP, KeyC: BTN.CROUCH, ControlLeft: BTN.CROUCH, ShiftLeft: BTN.SPRINT, ShiftRight: BTN.SPRINT,
  KeyR: BTN.RELOAD, KeyF: BTN.PEE, KeyG: BTN.MUG, KeyQ: BTN.CAPTCHA, KeyV: BTN.MELEE, KeyE: BTN.USE,
};

export interface InputHooks {
  chat(): void;
  score(open: boolean): void;
  /** Открыть/закрыть колесо; при закрытии игра отправляет выбранную насмешку. */
  wheel(open: boolean): void;
  wheelMove(dx: number, dy: number): void;
  locked(on: boolean): void;
  inspect(): void;
  /** B: голосовая связь, пока держат. */
  talk(on: boolean): void;
  /** Клавиатура больше не наша: пауза, чат, другое окно. Эфир обрывается сразу. */
  hush(): void;
  /** Браузер так и не отдал мышь. */
  lockFailed(): void;
}

/** Клавиатура и мышь. Взгляд обновляется сразу по событию мыши, без ожидания кадра. */
export class Input {
  yaw = 0;
  pitch = 0;
  slot = 0;
  sensitivity = 1;
  invertY = false;
  /** Множитель чувствительности в прицеле. */
  zoomScale = 1;
  enabled = false;
  locked = false;
  /** Взгляд не слушается мыши: идёт пролёт камеры. */
  still = false;
  /** Поворот за кадр, радианы: для инерции оружия. */
  turnX = 0;
  turnY = 0;
  private held = 0;
  /** Короткие нажатия между тиками: живут, пока их не заберёт хотя бы один тик. */
  private latch = 0;
  /** Набор режима: место в списке — клавиша. */
  private kit: readonly number[] = [];
  private lastSlot: number = W.KEYBOARD;
  private wheelOpen = false;
  private wheelAcc = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly hooks: InputHooks) {
    addEventListener('keydown', (e) => this.key(e, true));
    addEventListener('keyup', (e) => this.key(e, false));
    addEventListener('mousedown', (e) => this.mouse(e, true));
    addEventListener('mouseup', (e) => this.mouse(e, false));
    addEventListener('mousemove', (e) => this.move(e));
    addEventListener('wheel', (e) => this.scroll(e), { passive: true });
    addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
    addEventListener('blur', () => this.release());
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) this.release();
      hooks.locked(this.locked);
    });
  }

  lock(tries = 2) {
    // Прямые данные мыши без системного ускорения; не все браузеры это умеют.
    const p = this.canvas.requestPointerLock({ unadjustedMovement: true }) as Promise<void> | undefined;
    p?.catch((e: DOMException) => {
      if (e.name === 'NotSupportedError') { (this.canvas.requestPointerLock() as Promise<void> | undefined)?.catch(() => this.hooks.lockFailed()); return; }
      // Сразу после Esc браузер секунду не отдаёт мышь: пробуем ещё, прежде чем беспокоить игрока.
      if (tries > 0) setTimeout(() => { if (!this.locked) this.lock(tries - 1); }, 650);
      else this.hooks.lockFailed();
    });
  }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }

  release() {
    this.held = 0; this.latch = 0;
    if (this.wheelOpen) { this.wheelOpen = false; this.hooks.wheel(false); }
    this.hooks.score(false);
    this.hooks.hush();
  }

  /** Кнопки для одного тика симуляции. */
  take(): number {
    const b = this.held | this.latch;
    this.latch = 0;
    return b;
  }
  /** Зажаты ли прямо сейчас эти кнопки; короткое нажатие при этом не теряется. */
  holds(bits: number): boolean { return ((this.held | this.latch) & bits) !== 0; }
  endFrame() { this.turnX = 0; this.turnY = 0; }

  /** Новый бой: другой набор оружия, а прежнее «прошлое» могло остаться от другого режима. */
  arm(kit: readonly number[], weapon: number) { this.kit = kit; this.slot = weapon; this.lastSlot = W.KEYBOARD; }

  look(yaw: number, pitch: number) { this.yaw = yaw; this.pitch = pitch; }
  kick(up: number, side: number) { this.pitch = clamp(this.pitch + up, -1.54, 1.54); this.yaw = wrapAngle(this.yaw + side); }

  private press(bit: number, down: boolean) {
    if (down) { this.held |= bit; this.latch |= bit; } else this.held &= ~bit;
  }

  private select(slot: number | undefined) {
    if (slot === undefined || slot === this.slot) return;
    this.lastSlot = this.slot; this.slot = slot;
  }

  private key(e: KeyboardEvent, down: boolean) {
    if (!this.enabled || !this.locked) return;
    // В окне Ctrl+W браузер забирает раньше нас, в полном экране (см. fullscreen.ts) он приходит сюда как обычный шаг.
    if (!/^F\d+$/.test(e.code)) e.preventDefault();
    if (e.repeat) return;
    // В полном экране Esc достаётся нам, а не браузеру: мышь отпускаем сами, это и есть пауза.
    if (e.code === 'Escape') { if (down) this.unlock(); return; }
    const bit = KEYS[e.code];
    if (bit) { this.press(bit, down); return; }
    if (e.code === 'Tab') { this.hooks.score(down); return; }
    if (e.code === 'KeyB') { this.hooks.talk(down); return; }
    if (e.code === 'KeyT') { this.wheelOpen = down; this.hooks.wheel(down); return; }
    if (!down) return;
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (digit) this.select(this.kit[Number(digit[1]) - 1]);
    else if (e.code === 'KeyX') this.select(this.lastSlot);
    else if (e.code === 'KeyY') this.hooks.inspect();
    else if (e.code === 'Enter') this.hooks.chat();
  }

  private mouse(e: MouseEvent, down: boolean) {
    if (!this.enabled || !this.locked) return;
    if (e.button === 0) this.press(BTN.FIRE, down);
    else if (e.button === 2) this.press(BTN.ALT, down);
    else if (e.button === 1) this.press(BTN.MELEE, down);
  }

  private move(e: MouseEvent) {
    if (!this.enabled || !this.locked) return;
    if (this.wheelOpen) { this.hooks.wheelMove(e.movementX, e.movementY); return; }
    if (this.still) return;
    const k = 0.0022 * this.sensitivity * this.zoomScale;
    const dx = -e.movementX * k, dy = -e.movementY * k * (this.invertY ? -1 : 1);
    this.yaw = wrapAngle(this.yaw + dx);
    this.pitch = clamp(this.pitch + dy, -1.54, 1.54);
    this.turnX += dx; this.turnY += dy;
  }

  private scroll(e: WheelEvent) {
    if (!this.enabled || !this.locked) return;
    this.wheelAcc += e.deltaY;
    if (Math.abs(this.wheelAcc) < 40) return;
    const n = this.kit.length;
    this.select(this.kit[(this.kit.indexOf(this.slot) + (this.wheelAcc > 0 ? 1 : -1) + n) % n]);
    this.wheelAcc = 0;
  }
}
