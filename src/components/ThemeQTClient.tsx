'use client';

import { useEffect } from 'react';
import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
import Link from 'next/link';
import { DailyQT, Language } from '@/types/qt';
import {
  LANGUAGES,
  UI_TEXT,
  getLocalizedBookName,
  normalizeLanguage,
} from '@/lib/i18n';
import { PlanItem } from '@/components/ReadingPlanCalendar';
import QTReader from '@/components/QTReader';
import AccountMenu from '@/components/AccountMenu';
import PWAInstallBanner from '@/components/PWAInstallBanner';
import {
  BookOpen,
  Music,
  ChevronLeft,
  ChevronRight,
  Calendar,
  ExternalLink,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react';

export type ThemeMode = 'day' | 'night';

interface Props {
  qt: DailyQT | null;
  targetDate: string;
  todayStr: string;
  maxDateStr: string;
  admin: boolean;
  prevDate: string;
  nextDate: string;
  canGoNext: boolean;
  youtubeUrl: string | null;
  initialPlans: PlanItem[];
}

type SeasonBadge = {
  code: 'advent' | 'lent';
  label: string;
};

const LENT_RANGES: Record<number, { start: string; end: string }> = {
  2026: { start: '2026-02-18', end: '2026-04-04' },
  2027: { start: '2027-02-10', end: '2027-03-27' },
};

function getAdventStartDate(year: number): Date {
  const christmas = new Date(Date.UTC(year, 11, 25));
  const dayOfWeek = christmas.getUTCDay();
  const daysBackToFourthSunday = dayOfWeek === 0 ? 28 : dayOfWeek + 21;
  return new Date(Date.UTC(year, 11, 25 - daysBackToFourthSunday));
}

function getSeasonBadge(publishDateStr: string, language: Language): SeasonBadge | null {
  const date = new Date(`${publishDateStr}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;

  const year = date.getUTCFullYear();
  const t = UI_TEXT[language];

  const lent = LENT_RANGES[year];
  if (lent) {
    const start = new Date(`${lent.start}T00:00:00Z`);
    const end = new Date(`${lent.end}T00:00:00Z`);
    if (date >= start && date <= end) {
      return { code: 'lent', label: t.seasonLent };
    }
  }

  const adventStart = getAdventStartDate(year);
  const christmasEve = new Date(Date.UTC(year, 11, 24));
  if (date >= adventStart && date <= christmasEve) {
    return { code: 'advent', label: t.seasonAdvent };
  }

  return null;
}

export default function ThemeQTClient({
  qt,
  targetDate,
  todayStr,
  maxDateStr,
  admin,
  prevDate,
  nextDate,
  canGoNext,
  youtubeUrl,
  initialPlans,
}: Props) {
  const [storedTheme, setTheme] = useLocalStorageValue('qt-theme-mode', 'day');
  const [storedLang, setLanguage] = useLocalStorageValue('qt-language', 'ko');
  useEffect(() => {
    document.documentElement.lang = ['ko', 'en', 'fr'].includes(storedLang)
      ? storedLang
      : 'ko';
  }, [storedLang]);
  const theme: ThemeMode = storedTheme === 'night' ? 'night' : 'day';
  const language: Language = normalizeLanguage(storedLang);
  const t = UI_TEXT[language];

  const toggleTheme = () => {
    const nextTheme: ThemeMode = theme === 'day' ? 'night' : 'day';
    setTheme(nextTheme);
  };

  const isNight = theme === 'night';
  const seasonBadge = getSeasonBadge(targetDate, language);

  const activeTranslation = qt?.translations?.[language];
  const heroTitle = activeTranslation?.title || qt?.title || '';
  const heroPraiseSong = activeTranslation?.praise_song ?? qt?.praise_song ?? null;
  const heroBookName = qt ? getLocalizedBookName(qt.book, language) : '';

  return (
    <>
      <div
        className={`qt-screen-only qt-mobile-shell min-h-screen pb-24 transition-colors duration-200 ${
          isNight
            ? 'bg-[#1F252D] text-[#E6E9EE] selection:bg-[#D4AF37] selection:text-[#1A1F26]'
            : 'bg-[#F3F4F6] text-[#1E293B] selection:bg-[#2563EB] selection:text-white'
        }`}
      >

        {/* 모바일 앱 설치 안내 */}
        <PWAInstallBanner language={language} isNight={isNight} />

        {/* 상단 헤더 */}
        <header
          className={`sticky top-0 z-40 backdrop-blur-md border-b transition-colors duration-200 ${
            isNight
              ? 'bg-[#1A1F26]/90 border-[#323B46]'
              : 'bg-white/90 border-[#E2E5E9]'
          }`}
        >
          <div className="qt-mobile-header max-w-2xl mx-auto px-3.5 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2">
            <div className="qt-header-brand qt-brand flex-1 min-w-0">
              <span
                className={`qt-brand-en font-bold uppercase block truncate ${
                  isNight ? 'text-[#D4AF37]' : 'text-[#2563EB]'
                }`}
              >
                {t.brandSub}
              </span>
              <h1
                className={`qt-brand-ko font-bold truncate ${
                  isNight ? 'text-white' : 'text-[#0F172A]'
                }`}
              >
                {t.brandTitle}
              </h1>
            </div>

            <div className="qt-mobile-header-actions flex items-center gap-1.5 shrink-0">
              {/* 언어 셀렉터 (KO / EN / FR) */}
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => setLanguage(normalizeLanguage(e.target.value))}
                className={`h-8 sm:h-9 rounded-lg border px-1.5 sm:px-2 text-[11px] sm:text-xs font-bold transition cursor-pointer focus:outline-none ${
                  isNight
                    ? 'bg-[#28303A] border-[#3A4452] text-[#E6C35C] hover:bg-[#323C48]'
                    : 'bg-white border-[#CBD5E1] text-[#1E293B] hover:bg-[#F8FAFC]'
                }`}
              >
                {LANGUAGES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.shortLabel}
                  </option>
                ))}
              </select>

              {/* Day / Night 테마 스위치 */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isNight ? 'Day' : 'Night'}
                title={isNight ? 'Day' : 'Night'}
                className={`qt-header-theme h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 flex items-center justify-center gap-1 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                  isNight
                    ? 'bg-[#28303A] hover:bg-[#323C48] border-[#3A4452] text-[#D4AF37]'
                    : 'bg-white hover:bg-[#F8FAFC] border-[#CBD5E1] text-[#2563EB]'
                }`}
              >
                {isNight ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span className="hidden sm:inline">Day</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span className="hidden sm:inline">Night</span>
                  </>
                )}
              </button>
              <AccountMenu language={language} isNight={isNight} admin={admin} />

            </div>
          </div>
        </header>

        <main className="qt-mobile-main max-w-2xl mx-auto px-4 sm:px-5 pt-5 sm:pt-6 space-y-5">
            {admin && <Link href="/admin" prefetch={false} className="block rounded-lg bg-amber-100 p-2 text-center text-xs font-semibold text-amber-900">{{ko:'관리자 검수 모드 · 대시보드',en:'Admin preview · Dashboard',fr:'Aperçu administrateur · Tableau de bord'}[language]}</Link>}
          {/* 날짜 내비게이션 바 */}
          <div className="flex items-center justify-between">
            <div
              className={`qt-mobile-date h-11 w-full sm:w-auto flex items-center justify-between sm:justify-start gap-2 rounded-xl px-2 border ${
                isNight
                  ? 'bg-[#28303A] border-[#3A4452]'
                  : 'bg-white border-[#CBD5E1]'
              }`}
            >
              <div className="flex items-center gap-1">
                <Link
                  href={`/?date=${prevDate}`}
                  className={`p-1.5 rounded-lg transition ${
                    isNight
                      ? 'hover:bg-[#343E4B] text-[#9AA5B4] hover:text-white'
                      : 'hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A]'
                  }`}
                  title={t.prevDay}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Link>
                <span
                  className={`px-2 text-xs font-semibold flex items-center gap-1.5 tabular-nums whitespace-nowrap ${
                    isNight ? 'text-[#E6E9EE]' : 'text-[#334155]'
                  }`}
                >
                  <Calendar
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isNight ? 'text-[#D4AF37]' : 'text-[#2563EB]'
                    }`}
                  />
                  {targetDate}
                </span>
                {canGoNext ? (
                  <Link
                    href={`/?date=${nextDate}`}
                    className={`p-1.5 rounded-lg transition ${
                      isNight
                        ? 'hover:bg-[#343E4B] text-[#9AA5B4] hover:text-white'
                        : 'hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A]'
                    }`}
                    title={t.nextDay}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <span
                    className={`p-1.5 cursor-not-allowed ${
                      isNight ? 'text-[#475262]' : 'text-[#CBD5E1]'
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </span>
                )}
              </div>

              {targetDate === todayStr ? (
                <span
                  className={`h-7 min-w-[104px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                    isNight
                      ? 'bg-[#323C48] text-[#E6C35C] border border-[#D4AF37]/25'
                      : 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
                  }`}
                >
                  {t.todayBadge}
                </span>
              ) : (
                <Link
                  href="/"
                  className={`h-7 min-w-[104px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 transition ${
                    isNight
                      ? 'bg-[#323C48] hover:bg-[#3C4755] text-[#E6C35C] border border-[#D4AF37]/30'
                      : 'bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#2563EB] border border-[#CBD5E1]'
                  }`}
                >
                  {t.goTodayBtn}
                </Link>
              )}
            </div>
          </div>

          {/* 상단 타이틀 & 정체성 카드 */}
          {qt && (
            <section
              className={`qt-mobile-hero rounded-2xl p-6 sm:p-8 relative overflow-hidden transition-colors duration-200 ${
                isNight
                  ? 'bg-[#28303A] border border-[#3A4452] shadow-sm'
                  : 'bg-white border border-[#E2E5E9] shadow-xs'
              }`}
            >
              {/* 시안 포인트 컬러 바 (Night: 골드 / Day: 블루) */}
              <div
                className={`absolute top-0 left-0 right-0 h-1 ${
                  isNight ? 'bg-[#D4AF37]' : 'bg-[#2563EB]'
                }`}
              />

              {/* 성경 범위 배지 + 절기 뱃지 */}
              <div className="flex flex-wrap items-center gap-2 mb-3.5">
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-md tracking-wide ${
                    isNight
                      ? 'bg-[#323C48] text-[#E6C35C] border border-[#D4AF37]/25'
                      : 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {heroBookName} {qt.chapter_range}
                </div>

                {seasonBadge && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-md tracking-wide ${
                      seasonBadge.code === 'advent'
                        ? isNight
                          ? 'bg-indigo-950/80 text-indigo-200 border border-indigo-400/30'
                          : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                        : isNight
                        ? 'bg-purple-950/80 text-purple-200 border border-purple-400/30'
                        : 'bg-purple-50 text-purple-800 border border-purple-200'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    {seasonBadge.label}
                  </span>
                )}
              </div>

              <h2
                className={`text-xl sm:text-[25px] font-bold leading-snug tracking-tight mb-4 qt-desktop-title ${
                  isNight ? 'text-white' : 'text-[#0F172A]'
                }`}
              >
                {heroTitle}
              </h2>

              {/* 핵심 정체성(Identity) 강조 블록 */}
              <div
                className={`mb-0 pl-3 border-l-2 py-2 pr-3 rounded-r-lg ${
                  isNight
                    ? 'border-[#D4AF37] bg-[#222932]'
                    : 'border-[#2563EB] bg-[#F8FAFC]'
                }`}
              >
                <p
                  className={`text-xs sm:text-[13.5px] font-medium tracking-tight ${
                    isNight ? 'text-[#CBD2DC]' : 'text-[#475569]'
                  }`}
                >
                  <strong
                    className={`font-extrabold mr-1 ${
                      isNight ? 'text-[#E6C35C]' : 'text-[#1D4ED8]'
                    }`}
                  >
                    {t.meditationLabel}
                  </strong>
                  <span
                    className={`mr-1.5 ${isNight ? 'text-[#D4AF37]' : 'text-[#2563EB]'}`}
                  >
                    -
                  </span>
                  <span
                    className={`font-semibold ${
                      isNight ? 'text-white' : 'text-[#0F172A]'
                    }`}
                  >
                    {t.identityTagline}
                  </span>
                </p>
              </div>

              {/* 오늘의 찬양 */}
              {heroPraiseSong && youtubeUrl && (
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group mt-4 flex items-center justify-between gap-3 text-xs rounded-xl px-4 py-3 border transition ${
                    isNight
                      ? 'text-[#CBD2DC] bg-[#1F252D] hover:bg-[#2C3540] border-[#3A4452] hover:border-[#D4AF37]/50'
                      : 'text-[#475569] bg-[#F8FAFC] hover:bg-[#EFF6FF]/60 border-[#E2E5E9] hover:border-[#2563EB]/40'
                  }`}
                  title={t.todaysPraise}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Music
                      className={`w-4 h-4 shrink-0 ${
                        isNight ? 'text-[#D4AF37]' : 'text-[#2563EB]'
                      }`}
                    />
                    <span className="truncate">
                      <strong
                        className={`font-semibold mr-1.5 ${
                          isNight ? 'text-white' : 'text-[#0F172A]'
                        }`}
                      >
                        {t.todaysPraise}
                      </strong>
                      <span
                        className={`transition ${
                          isNight
                            ? 'group-hover:text-[#E6C35C]'
                            : 'group-hover:text-[#1D4ED8]'
                        }`}
                      >
                        {heroPraiseSong}
                      </span>
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 ${
                      isNight ? 'text-[#E6C35C]' : 'text-[#2563EB]'
                    }`}
                  >
                    <span>{t.listenPraise}</span>
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </a>
              )}
            </section>
          )}

          {/* 고정 폭 5탭 리더 */}
          <QTReader
            qt={qt}
            targetDate={targetDate}
            todayStr={todayStr}
            maxDateStr={maxDateStr}
            admin={admin}
            initialPlans={initialPlans}
            theme={theme}
            language={language}
          />
        </main>
      </div>

    </>
  );
}
