import { useCallback, useSyncExternalStore } from 'react';

const eventName = 'qt-local-storage-change';
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(eventName, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(eventName, callback);
  };
}

export function useLocalStorageValue(key: string, fallback: string) {
  const getSnapshot = useCallback(() => {
    try { return localStorage.getItem(key) ?? fallback; }
    catch { return fallback; }
  }, [key, fallback]);
  const getServerSnapshot = useCallback(() => fallback, [fallback]);
  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const write = useCallback((next: string) => {
    localStorage.setItem(key, next);
    window.dispatchEvent(new Event(eventName));
  }, [key]);
  return [value, write] as const;
}
