'use client';
import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const [stored] = useLocalStorageValue('qt-language', 'ko');
  const lang = stored === 'en' || stored === 'fr' ? stored : 'ko';
  const t = {ko:['묵상을 불러오지 못했습니다.','다시 시도'],en:['Unable to load meditation.','Retry'],fr:['Impossible de charger la méditation.','Réessayer']}[lang];
  return <main lang={lang} className="mx-auto max-w-2xl p-8"><p role="alert">{t[0]}</p><button className="mt-4 rounded border p-3" onClick={reset}>{t[1]}</button></main>;
}
