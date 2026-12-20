'use client';
import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Moon, Sun } from 'lucide-react';
import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
import { normalizeLanguage, UI_TEXT } from '@/lib/i18n';
import { AUTH_TEXT } from '@/lib/auth-text';
export function useAuthAppearance() {
  const [theme, setTheme] = useLocalStorageValue('qt-theme-mode', 'day');
  const [lang, setLang] = useLocalStorageValue('qt-language', 'ko');
  const language = normalizeLanguage(lang);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  return { language, setLang, isNight: theme === 'night', setTheme, t: AUTH_TEXT[language] };
}
export type Appearance = ReturnType<typeof useAuthAppearance>;
export default function AuthLayout({ appearance: a, children }: { appearance: Appearance; children: ReactNode }) {
  const { isNight: n, t, language } = a;
  return <main className={`min-h-dvh px-5 py-6 ${n ? 'bg-[#1F252D] text-[#E6E9EE]' : 'bg-[#F3F4F6] text-[#0F172A]'}`}>
    <div className="mx-auto max-w-sm">
      <div className="flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-1 text-xs"><ArrowLeft size={18}/>{t.back}</Link>
        <div className="flex items-center gap-2">
          <select aria-label={t.language} value={language} onChange={e => a.setLang(normalizeLanguage(e.target.value))} className={`h-9 rounded-lg border px-2 text-xs ${n?'bg-[#28303A] border-[#3A4452]':'bg-white border-[#CBD5E1]'}`}><option value="ko">KO</option><option value="en">EN</option><option value="fr">FR</option></select>
          <button type="button" aria-label={t.theme} onClick={()=>a.setTheme(n?'day':'night')} className="grid h-9 w-9 place-items-center rounded-lg border border-current">{n?<Sun size={17}/>:<Moon size={17}/>}</button>
        </div>
      </div>
      <div className="my-8 text-center"><div className={`mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl ${n?'bg-[#D4AF37] text-[#1A1F26]':'bg-[#1E3A5F] text-white'}`}><BookOpen size={28}/></div><p className={`text-xs font-bold uppercase tracking-widest ${n?'text-[#D4AF37]':'text-[#2563EB]'}`}>{UI_TEXT[language].brandSub}</p><h1 className="mt-1 text-xl font-bold">{UI_TEXT[language].brandTitle}</h1></div>
      <section className={`rounded-2xl border p-6 shadow-sm ${n?'bg-[#252C35] border-[#3A4452]':'bg-white border-[#E2E5E9]'}`}>{children}</section>
      <Link href="/" className="mt-6 block text-center text-sm underline underline-offset-4">{t.guest}</Link><footer className="mt-8 text-center text-xs opacity-70">Sarang Church · Montreal</footer>
    </div>
  </main>;
}
