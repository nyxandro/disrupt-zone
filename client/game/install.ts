/** Установка игры как приложения: своё окно, иконка в системе. Умеют Chrome, Edge и их родня. */
interface InstallPrompt extends Event { prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }> }

/** Игра запущена из установленного приложения, а не во вкладке. */
export const isInstalled = matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches;

let offer: InstallPrompt | null = null;
export const canInstall = (): boolean => offer !== null;

/**
 * Браузер сам решает, когда предложить установку: Chrome ждёт щелчка и полминуты на странице.
 * onChange зовётся, когда предложение появилось или пропало.
 */
export function watchInstall(onChange: () => void): void {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as InstallPrompt; onChange(); });
  addEventListener('appinstalled', () => { offer = null; onChange(); });
}

/** Показать окно установки. Предложение одноразовое: после отказа браузер пришлёт новое, когда сочтёт нужным. */
export async function install(onChange: () => void): Promise<void> {
  const now = offer;
  if (!now) return;
  offer = null; onChange();
  await now.prompt();
}
