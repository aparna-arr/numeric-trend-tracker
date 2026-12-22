const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const iPhoneOrIPad = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/**
 * On an iPhone the app runs only from the home screen. There it has storage of its own, while entries
 * logged in a Safari tab would be deleted with Safari's website data, or after 7 days without a visit.
 */
export const needsInstall = iPhoneOrIPad && !standalone;

/** Lets the web version open offline, and asks the browser not to clear entries when space runs low. */
export function prepareInstall(): void {
  if (process.env.NODE_ENV !== 'production') return;
  navigator.serviceWorker?.register(`${process.env.EXPO_BASE_URL ?? ''}/sw.js`).catch((e) => console.warn('Offline use is unavailable', e));
  if (!needsInstall) navigator.storage?.persist?.().catch(() => {});
}
