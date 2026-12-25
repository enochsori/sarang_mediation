// Browser-only helpers. No auth state or subscription secrets in localStorage.
export type PushDevice = { id: string; device_label: string; language: 'ko' | 'en' | 'fr'; current: boolean };
export type PushSettings = { reminder_minute: number; skip_completed: boolean };
export type PushStatus = { publicKey: string | null; settings: PushSettings; devices: PushDevice[] };

export class PushApiError extends Error {
  constructor(public code: string) { super(code); }
}

export async function pushRequest<T>(body: object, signal?: AbortSignal): Promise<T> {
  const res = await fetch('/api/notifications', {
    method: 'POST', credentials: 'same-origin', cache: 'no-store',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new PushApiError(data?.error ?? 'server_error');
  return data as T;
}

// Platform detection is used only for human-readable instructions, except
// for the iOS Home Screen requirement. Feature support is checked separately.
export type PushGuidePlatform = 'ios' | 'android' | 'mac' | 'desktop';

export function pushGuidePlatform(): PushGuidePlatform {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/Mac/i.test(ua)) return 'mac';
  return 'desktop';
}

export function pushSupport(): 'supported' | 'install' | 'unsupported' {
  const ios = pushGuidePlatform() === 'ios';
  const standalone = window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (ios && !standalone) return 'install';
  if (!window.isSecureContext || !('serviceWorker' in navigator) ||
      !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  return 'supported';
}

function ourWorker(registration: ServiceWorkerRegistration) {
  return [registration.active, registration.installing, registration.waiting].some(worker =>
    worker && new URL(worker.scriptURL).pathname === '/qt-push-sw.js');
}

export async function preparePushWorker() {
  const existing = await navigator.serviceWorker.getRegistration('/');
  // Do not replace an unrelated worker already installed for the site.
  if (existing && !ourWorker(existing)) throw new PushApiError('worker_conflict');
  await navigator.serviceWorker.register('/qt-push-sw.js', { scope: '/', updateViaCache: 'none' });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new PushApiError('worker_wait')), 12000); }),
    ]);
    if (!ourWorker(registration)) throw new PushApiError('worker_conflict');
    return registration;
  } finally { if (timer) clearTimeout(timer); }
}

export function keyBytes(key: string) {
  const padded = key + '='.repeat((4 - key.length % 4) % 4);
  const bytes = Uint8Array.from(atob(padded.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  return bytes;
}

export function deviceName() {
  const ua = navigator.userAgent;
  const os = /iPhone/i.test(ua) ? 'iPhone' :
    (/iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) ? 'iPad' :
    /Android/i.test(ua) ? 'Android' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : 'Browser';
  const browser = /Edg/i.test(ua) ? 'Edge' : /Chrome|CriOS/i.test(ua) ? 'Chrome' : /Firefox|FxiOS/i.test(ua) ? 'Firefox' : /Safari/i.test(ua) ? 'Safari' : '';
  return browser ? os + ' · ' + browser : os;
}

// Called BEFORE local sign-out. Only the current browser is disconnected;
// other signed-in devices retain their preferences. If the server is offline,
// browser unsubscribe is attempted anyway and dead endpoints are pruned later.
export async function disableCurrentPushOnLogout() {
  try {
    if (!('serviceWorker' in navigator)) return;
    const reg = await navigator.serviceWorker.getRegistration('/');
    if (!reg || !ourWorker(reg)) return;
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return;
    await Promise.allSettled([
      pushRequest({ action: 'unsubscribe', endpoint: sub.endpoint }, AbortSignal.timeout(4000)),
      sub.unsubscribe(),
    ]);
  } catch { /* sign-out must remain usable */ }
}
