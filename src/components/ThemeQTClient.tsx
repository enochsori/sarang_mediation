'use client';

import { useState, useEffect, useRef } from 'react';
import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { DailyQT, Language, MeditationTranslation } from '@/types/qt';
import {
  LANGUAGES,
  UI_TEXT,
  getLocalizedBookName,
  normalizeLanguage,
} from '@/lib/i18n';
import { PlanItem } from '@/components/ReadingPlanCalendar';
import QTReader from '@/components/QTReader';
import {
  BookOpen,
  Music,
  ChevronLeft,
  ChevronRight,
  Calendar,
  ExternalLink,
  Sun,
  Moon,
  Printer,
  Loader2,
  Sparkles,
} from 'lucide-react';

export type ThemeMode = 'day' | 'night';

interface Props {
  qt: DailyQT | null;
  targetDate: string;
  todayStr: string;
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

function getWeekRange(dateStr: string) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const current = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = current.getUTCDay();
  const sunday = new Date(Date.UTC(y, m - 1, d - dayOfWeek));
  const saturday = new Date(Date.UTC(y, m - 1, d - dayOfWeek + 6));
  return {
    start: sunday.toISOString().split('T')[0],
    end: saturday.toISOString().split('T')[0],
  };
}

function getMonthRange(dateStr: string) {
  const [y, m] = dateStr.split('-').map(Number);
  const mm = String(m).padStart(2, '0');
  const lastDay = new Date(y, m, 0).getDate();
  const dd = String(lastDay).padStart(2, '0');
  return {
    start: [y, mm, '01'].join('-'),
    end: [y, mm, dd].join('-'),
  };
}

export default function ThemeQTClient({
  qt,
  targetDate,
  todayStr,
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

  const [printMenuOpen, setPrintMenuOpen] = useState(false);
  const [printingScope, setPrintingScope] = useState<'week' | 'month' | null>(null);
  const [printItems, setPrintItems] = useState<DailyQT[]>([]);
  const [notesMap, setNotesMap] = useState<
    Record<string, { verseNote: string; actionNote: string; prayerNote: string }>
  >({});

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setPrintMenuOpen(false);
      }
    };
    if (printMenuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [printMenuOpen]);

  const toggleTheme = () => {
    const nextTheme: ThemeMode = theme === 'day' ? 'night' : 'day';
    setTheme(nextTheme);
  };

  const handleBatchPrint = async (scope: 'week' | 'month') => {
    setPrintMenuOpen(false);
    setPrintingScope(scope);

    const range = scope === 'week' ? getWeekRange(targetDate) : getMonthRange(targetDate);

    const { data, error } = await supabase
      .from('meditations')
      .select('*')
      .gte('publish_date', range.start)
      .lte('publish_date', range.end)
      .order('publish_date', { ascending: true })
      .returns<DailyQT[]>();

    if (error || !data || data.length === 0) {
      setPrintingScope(null);
      alert(
        scope === 'week'
          ? t.noWeekData(range.start, range.end)
          : t.noMonthData(range.start.slice(0, 7))
      );
      return;
    }

    let mergedItems = data;
    if (language !== 'ko') {
      const ids = data.map((d) => d.id);
      const { data: trRows } = await supabase
        .from('meditation_translations')
        .select(
          'id, meditation_id, language, title, praise_song, commentary, question_god, question_apply, prayer, theologian_quote, status'
        )
        .in('meditation_id', ids)
        .eq('language', language)
        .eq('status', 'published')
        .returns<MeditationTranslation[]>();

      if (trRows && trRows.length > 0) {
        const byMedId = new Map(trRows.map((r) => [String(r.meditation_id), r]));
        mergedItems = data.map((item) => {
          const tr = byMedId.get(String(item.id));
          if (!tr) return item;
          return {
            ...item,
            title: tr.title || item.title,
            praise_song: tr.praise_song ?? item.praise_song,
            commentary: tr.commentary || item.commentary,
            question_god: tr.question_god || item.question_god,
            question_apply: tr.question_apply || item.question_apply,
            prayer: tr.prayer || item.prayer,
            theologian_quote: tr.theologian_quote ?? item.theologian_quote,
          };
        });
      }
    }

    const loadedNotes: Record<string, { verseNote: string; actionNote: string; prayerNote: string }> = {};
    mergedItems.forEach((item) => {
      const raw = localStorage.getItem(`qt-note-${item.publish_date}`);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          loadedNotes[item.publish_date] = {
            verseNote: parsed.verseNote || '',
            actionNote: parsed.actionNote || '',
            prayerNote: typeof parsed.prayerNote === 'string' ? parsed.prayerNote : '',
          };
        } catch {
          // ignore malformed note
        }
      }
    });

    setNotesMap(loadedNotes);
    setPrintItems(mergedItems);
    setPrintingScope(null);

    setTimeout(() => {
      window.print();
    }, 150);
  };

  const isNight = theme === 'night';
  const weekRange = getWeekRange(targetDate);
  const monthLabel = targetDate.slice(0, 7);
  const seasonBadge = getSeasonBadge(targetDate, language);

  const activeTranslation = qt?.translations?.[language];
  const heroTitle = activeTranslation?.title || qt?.title || '';
  const heroPraiseSong = activeTranslation?.praise_song ?? qt?.praise_song ?? null;
  const heroBookName = qt ? getLocalizedBookName(qt.book, language) : '';

  return (
    <>
      {/* 화면용 UI (인쇄 시 숨김) */}
      <div
        className={`qt-screen-only qt-mobile-shell min-h-screen pb-24 transition-colors duration-200 ${
          isNight
            ? 'bg-[#1F252D] text-[#E6E9EE] selection:bg-[#D4AF37] selection:text-[#1A1F26]'
            : 'bg-[#F3F4F6] text-[#1E293B] selection:bg-[#2563EB] selection:text-white'
        }`}
      >
        {/* 상단 헤더 */}
        <header
          className={`sticky top-0 z-10 backdrop-blur-md border-b transition-colors duration-200 ${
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

              {/* 주간 / 월간 일괄 프린트 메뉴 (데스크톱) */}
              <div className="relative hidden md:block" ref={menuRef}>
                <button
                  type="button"
                  disabled={printingScope !== null}
                  onClick={() => setPrintMenuOpen((prev) => !prev)}
                  aria-label={t.printBtn}
                  title={t.printBtn}
                  className={`h-9 flex items-center gap-1 px-2.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                    isNight
                      ? 'bg-[#28303A] hover:bg-[#323C48] border-[#3A4452] text-[#E6E9EE]'
                      : 'bg-white hover:bg-[#F8FAFC] border-[#CBD5E1] text-[#334155]'
                  }`}
                >
                  {printingScope ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Printer className="w-3.5 h-3.5" />
                  )}
                  <span>{t.printBtn}</span>
                </button>

                {printMenuOpen && (
                  <div
                    className={`absolute right-0 mt-2 w-60 rounded-xl border p-1.5 shadow-lg z-20 ${
                      isNight
                        ? 'bg-[#28303A] border-[#3E4958] text-[#E6E9EE]'
                        : 'bg-white border-[#E2E5E9] text-[#1E293B]'
                    }`}
                  >
                    <p
                      className={`px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase ${
                        isNight ? 'text-[#9AA5B4]' : 'text-[#64748B]'
                      }`}
                    >
                      {t.printHeader}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleBatchPrint('week')}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition cursor-pointer flex flex-col gap-0.5 ${
                        isNight ? 'hover:bg-[#343E4B]' : 'hover:bg-[#F1F5F9]'
                      }`}
                    >
                      <span className="font-bold">{t.printWeekTitle}</span>
                      <span
                        className={`text-[10.5px] tabular-nums ${
                          isNight ? 'text-[#9AA5B4]' : 'text-[#64748B]'
                        }`}
                      >
                        {weekRange.start} ~ {weekRange.end}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchPrint('month')}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition cursor-pointer flex flex-col gap-0.5 ${
                        isNight ? 'hover:bg-[#343E4B]' : 'hover:bg-[#F1F5F9]'
                      }`}
                    >
                      <span className="font-bold">{t.printMonthTitle}</span>
                      <span
                        className={`text-[10.5px] tabular-nums ${
                          isNight ? 'text-[#9AA5B4]' : 'text-[#64748B]'
                        }`}
                      >
                        {monthLabel} {t.printMonthSub}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="qt-mobile-main max-w-2xl mx-auto px-4 sm:px-5 pt-5 sm:pt-6 space-y-5">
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
            initialPlans={initialPlans}
            theme={theme}
            language={language}
          />
        </main>
      </div>

      {/* 프린트 전용 레터(Letter) 2단 책자 시트 (항상 Day 모드 고정) */}
      {printItems.length > 0 && (
        <div className="qt-print-sheet bg-white text-stone-900 w-full">
          {printItems.map((item) => {
            const note = notesMap[item.publish_date] || { verseNote: '', actionNote: '', prayerNote: '' };
            const itemBook = getLocalizedBookName(item.book, language);
            return (
              <div key={item.publish_date} className="qt-print-page">
                <div className="border-b border-stone-800 pb-2 mb-3.5 flex items-baseline justify-between">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-stone-500">
                      SARANG CHURCH QT BOOKLET
                    </span>
                    <span className="text-sm font-bold text-stone-900">
                      {t.printBookletTitle}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-stone-600 tabular-nums">
                    {item.publish_date} · {itemBook} {item.chapter_range}
                  </span>
                </div>

                <div className="qt-print-spread">
                  <div className="qt-print-col space-y-3 pr-1">
                    <div className="border-l-2 border-stone-700 pl-2.5 py-0.5 bg-stone-50">
                      <p className="text-[10.5px] font-semibold text-stone-800">
                        <strong className="font-extrabold text-stone-950 mr-1">
                          {t.meditationLabel}
                        </strong>
                        <span className="text-stone-500 mr-1">-</span>
                        {t.identityTagline}
                      </p>
                    </div>

                    <div>
                      <h2 className="text-[14.5px] font-bold leading-snug text-stone-950">
                        {item.title}
                      </h2>
                      {item.praise_song && (
                        <p className="text-[10px] text-stone-600 mt-1">
                          {t.todaysPraise}: {item.praise_song}
                        </p>
                      )}
                    </div>

                    <div className="border-t border-stone-200 pt-2.5">
                      <div className="flex items-center justify-between mb-1.5">
                        <h3 className="text-[11px] font-bold text-stone-900">
                          {t.printScriptureHeading} ({itemBook} {item.chapter_range})
                        </h3>
                        <span className="text-[9.5px] text-stone-400">개역한글</span>
                      </div>
                      <div className="text-[10.5px] leading-[1.65] text-stone-800 whitespace-pre-line font-serif">
                        {item.scripture_text}
                      </div>
                    </div>
                  </div>

                  <div className="qt-print-col space-y-3 pl-1">
                    <div>
                      <h3 className="text-[11px] font-bold text-stone-900 mb-1">
                        {t.intoTheWord}
                      </h3>
                      <div className="text-[10px] leading-[1.62] text-stone-700 whitespace-pre-line">
                        {item.commentary}
                      </div>
                    </div>

                    {item.theologian_quote && (
                      <div className="border-t border-stone-200 pt-1.5">
                        <p className="text-[9.5px] italic text-stone-700 font-serif">
                          {item.theologian_quote}
                        </p>
                      </div>
                    )}

                    <div className="border-t border-stone-200 pt-2 space-y-1.5">
                      <h3 className="text-[11px] font-bold text-stone-900">
                        {t.printGuideHeading}
                      </h3>
                      <div className="space-y-0.5">
                        <p className="text-[10px] font-bold text-stone-800">
                          {t.printQ1}
                        </p>
                        <p className="text-[10px] leading-[1.55] text-stone-700 whitespace-pre-line">
                          {item.question_god}
                        </p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[10px] font-bold text-stone-800">
                          {t.printQ2}
                        </p>
                        <p className="text-[10px] leading-[1.55] text-stone-700 whitespace-pre-line">
                          {item.question_apply}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-stone-200 pt-2">
                      <h3 className="text-[11px] font-bold text-stone-900 mb-1">
                        {t.printPrayerHeading}
                      </h3>
                      <p className="text-[10px] leading-[1.6] text-stone-800 font-serif">
                        &ldquo;{item.prayer}&rdquo;
                      </p>
                    </div>

                    <div className="border-t border-stone-300 pt-2 space-y-1">
                      <h3 className="text-[11px] font-bold text-stone-900">
                        {t.printNoteHeading}
                      </h3>
                      {note.verseNote || note.actionNote || note.prayerNote ? (
                        <div className="space-y-1 text-[10px] leading-[1.55] text-stone-800">
                          {note.verseNote && (
                            <p className="whitespace-pre-line">
                              <strong>{t.printVerseNoteLabel}</strong> {note.verseNote}
                            </p>
                          )}
                          {note.actionNote && (
                            <p className="whitespace-pre-line">
                              <strong>{t.printActionNoteLabel}</strong> {note.actionNote}
                            </p>
                          )}
                          {note.prayerNote && (
                            <p className="whitespace-pre-line">
                              <strong>{t.printPrayerNoteLabel}</strong> {note.prayerNote}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2 pt-0.5">
                          <div className="border-b border-dotted border-stone-400 h-3.5" />
                          <div className="border-b border-dotted border-stone-400 h-3.5" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}