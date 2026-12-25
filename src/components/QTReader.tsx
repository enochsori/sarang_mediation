'use client';

import { useState, useEffect, useMemo } from 'react';
import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
import {
  BIBLE_VERSIONS,
  fetchScripture,
  resolveBookCode,
  type BibleVersion,
} from '@/lib/bible';
import QTRecordsProvider, { useQTRecords } from './QTRecordsProvider';
import { UI_TEXT, getLocalizedBookName } from '@/lib/i18n';
import { DailyQT, Language } from '@/types/qt';
import { ThemeMode } from './ThemeQTClient';
import OpeningPrayer from './OpeningPrayer';
import MeditationGuide from './MeditationGuide';
import MeditationNote from './MeditationNote';
import ReadingPlanCalendar, { PlanItem } from './ReadingPlanCalendar';
import Link from 'next/link';
import {
  Heart,
  BookOpen,
  Sparkles,
  PenLine,
  CalendarDays,
  HeartHandshake,
  Quote,
  Highlighter,
  RotateCcw,
} from 'lucide-react';

interface Props {
  qt: DailyQT | null;
  targetDate: string;
  todayStr: string;
  maxDateStr: string;
  admin: boolean;
  initialPlans: PlanItem[];
  theme?: ThemeMode;
  language?: Language;
}

type TabType = 'prayer' | 'scripture' | 'meditation' | 'note' | 'plan';
type FontScale = 'normal' | 'large' | 'xlarge';

interface ParsedVerseLine {
  verseKey: string;
  prefix: string;
  body: string;
}

const SCRIPTURE_UI_LABELS: Record<
  Language,
  {
    underlineMode: string;
    clearUnderlines: string;
    underlineHint: string;
    markComplete: string;
    completedDone: string;
  }
> = {
  ko: {
    underlineMode: '밑줄',
    clearUnderlines: '지우기',
    underlineHint: '구절을 눌러 밑줄을 긋거나 지울 수 있습니다',
    markComplete: '오늘 묵상 완료',
    completedDone: '묵상 완료됨',
  },
  en: {
    underlineMode: 'Underline',
    clearUnderlines: 'Clear',
    underlineHint: 'Tap a verse to toggle underline',
    markComplete: 'Complete Meditation',
    completedDone: 'Completed',
  },
  fr: {
    underlineMode: 'Souligner',
    clearUnderlines: 'Effacer',
    underlineHint: 'Appuyez sur un verset pour souligner',
    markComplete: 'Terminer la méditation',
    completedDone: 'Méditation terminée',
  },
};

function parseDefaultChapter(chapterRange: string): number {
  const match = chapterRange.trim().match(/^(\d+)/);
  return match ? Number(match[1]) : 1;
}

function parseScriptureLines(
  rawText: string,
  bookCode: string,
  defaultChapter: number
): ParsedVerseLine[] {
  const lines = rawText.split('\n').filter((line) => line.trim().length > 0);
  let currentChapter = defaultChapter;

  return lines.map((line, idx) => {
    const trimmed = line.trim();
    // "1:18 Voici..." 형태 (장:절)
    const chVerseMatch = trimmed.match(/^(\d+):(\d+)\s+([\s\S]+)$/);
    if (chVerseMatch) {
      currentChapter = Number(chVerseMatch[1]);
      const verseNum = Number(chVerseMatch[2]);
      return {
        verseKey: `${bookCode}:${currentChapter}:${verseNum}`,
        prefix: `${chVerseMatch[1]}:${chVerseMatch[2]}`,
        body: chVerseMatch[3],
      };
    }

    // "18 Voici..." 형태 (절)
    const verseMatch = trimmed.match(/^(\d+)\s+([\s\S]+)$/);
    if (verseMatch) {
      const verseNum = Number(verseMatch[1]);
      return {
        verseKey: `${bookCode}:${currentChapter}:${verseNum}`,
        prefix: verseMatch[1],
        body: verseMatch[2],
      };
    }

    return {
      verseKey: `${bookCode}:${currentChapter}:line-${idx + 1}`,
      prefix: '',
      body: trimmed,
    };
  });
}

function parseCommentarySections(commentary: string) {
  const sectionPattern = /(?:^|\n)(?=[1-3]\.\s+[^\n]+)/g;
  const parts = commentary
    .split(sectionPattern)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length !== 3) return [];

  const sections: { heading: string; body: string }[] = [];
  for (const part of parts) {
    const newlineIdx = part.indexOf('\n');
    if (newlineIdx === -1) return [];
    const heading = part.slice(0, newlineIdx).trim();
    const body = part.slice(newlineIdx + 1).trim();
    if (!heading || !body) return [];
    sections.push({ heading, body });
  }

  return sections;
}

function ScriptureContent({
  qt,
  isNight,
  sizeClass,
  language,
}: {
  qt: DailyQT;
  isNight: boolean;
  sizeClass: string;
  language: Language;
}) {
  const t = UI_TEXT[language];
  const labels = SCRIPTURE_UI_LABELS[language];
  const [stored, setVersion] = useLocalStorageValue('qt-bible-version', 'KRV');
  const records = useQTRecords();
  const underlinesMap = records.underlines;
  const [underlineMode, setUnderlineMode] = useState(false);
  const [underlineError, setUnderlineError] = useState(false);
  const canEditUnderlines = records.ready && !records.busy;
  const underlineErrorText = records.mode === 'cloud' ? {
    ko: '계정에 저장하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.',
    en: 'Could not save to your account. Check your connection and try again.',
    fr: 'Impossible d’enregistrer dans votre compte. Vérifiez votre connexion et réessayez.',
  }[language] : t.note.storageError;

  const version = BIBLE_VERSIONS.find((v) => v.id === stored)?.id ?? 'KRV';
  const key = JSON.stringify([qt.book, qt.chapter_range, version]);
  const [result, setResult] = useState<{
    key: string;
    text?: string;
    bookName?: string;
    error?: string;
  } | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (version === 'KRV') return;
    const controller = new AbortController();
    fetchScripture(qt.book, qt.chapter_range, version, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, ...data });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({
            key,
            error: error instanceof Error ? error.message : t.loadErrorFallback,
          });
        }
      });
    return () => controller.abort();
  }, [key, qt.book, qt.chapter_range, version, retry, t.loadErrorFallback]);

  const current = result?.key === key ? result : null;
  const displayBookName =
    version === 'KRV'
      ? getLocalizedBookName(qt.book, 'ko')
      : current?.bookName ?? getLocalizedBookName(qt.book, language);

  const activeText = version === 'KRV' ? qt.scripture_text : current?.text ?? '';
  const bookCode = resolveBookCode(qt.book) ?? qt.book.trim().toUpperCase();
  const defaultChapter = useMemo(
    () => parseDefaultChapter(qt.chapter_range),
    [qt.chapter_range]
  );

  const parsedVerses = useMemo(
    () => parseScriptureLines(activeText, bookCode, defaultChapter),
    [activeText, bookCode, defaultChapter]
  );

  const currentPassageUnderlinedKeys = useMemo(
    () =>
      parsedVerses
        .map((v) => v.verseKey)
        .filter((vKey) => Boolean(underlinesMap[vKey])),
    [parsedVerses, underlinesMap]
  );

  const toggleVerseUnderline = async (verseKey: string) => {
    if (!canEditUnderlines) return;
    try {
      await records.toggleUnderline(verseKey);
      setUnderlineError(false);
    } catch { setUnderlineError(true); }
  };

  const clearCurrentPassageUnderlines = async () => {
    if (!canEditUnderlines || currentPassageUnderlinedKeys.length === 0) return;
    try {
      await records.clearUnderlines(currentPassageUnderlinedKeys);
      setUnderlineError(false);
    } catch { setUnderlineError(true); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">
          {displayBookName} {qt.chapter_range}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setUnderlineMode((prev) => !prev)}
            disabled={!records.ready}
            aria-pressed={underlineMode}
            className={`h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
              underlineMode
                ? isNight
                  ? 'bg-[#323C48] border-[#D4AF37]/50 text-[#E6C35C]'
                  : 'bg-[#FEF3C7] border-[#F59E0B]/50 text-[#92400E]'
                : isNight
                ? 'bg-[#11171D] border-slate-700 text-slate-300 hover:bg-[#1E2936]'
                : 'bg-[#F8F9FB] border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Highlighter className="w-3.5 h-3.5" />
            <span>{labels.underlineMode}</span>
          </button>

          {underlineMode && currentPassageUnderlinedKeys.length > 0 && (
            <button
              type="button"
              onClick={clearCurrentPassageUnderlines}
              disabled={!canEditUnderlines}
              title={labels.clearUnderlines}
              className={`h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                isNight
                  ? 'bg-[#11171D] border-slate-700 text-slate-400 hover:text-slate-200'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              <span>{labels.clearUnderlines}</span>
            </button>
          )}

          <select
            aria-label={t.bibleVersionAria}
            value={version}
            onChange={(e) => {
              setResult(null);
              setVersion(e.target.value as BibleVersion);
            }}
            className={`h-9 rounded-lg border px-2.5 text-xs sm:text-sm font-semibold cursor-pointer ${
              isNight
                ? 'bg-[#23303E] border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            {BIBLE_VERSIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {underlineError && <p role="alert" className="text-xs text-red-500">{underlineErrorText}</p>}
      {underlineMode && (
        <p
          className={`text-xs px-3 py-2 rounded-xl border ${
            isNight
              ? 'bg-[#11171D] border-slate-800 text-[#E6C35C]'
              : 'bg-[#FFFBEB] border-amber-200/80 text-amber-900'
          }`}
        >
          {labels.underlineHint}
        </p>
      )}

      <div
        aria-live="polite"
        className={`${sizeClass} font-serif tracking-[-0.01em] ${
          isNight ? 'text-slate-200' : 'text-slate-800'
        }`}
      >
        {version !== 'KRV' && current?.error ? (
          <div className="text-sm" role="alert">
            {current.error}
            <button
              type="button"
              className="ml-2 underline cursor-pointer"
              onClick={() => {
                setResult(null);
                setRetry((n) => n + 1);
              }}
            >
              {t.retryBtn}
            </button>
          </div>
        ) : version !== 'KRV' && !current?.text ? (
          <p className="text-sm">{t.loadingScripture}</p>
        ) : (
          <div className="space-y-1.5">
            {parsedVerses.map((v) => {
              const isUnderlined = Boolean(underlinesMap[v.verseKey]);
              return (
                <p
                  key={v.verseKey}
                  onClick={() => {
                    if (underlineMode && canEditUnderlines) void toggleVerseUnderline(v.verseKey);
                  }}
                  role={underlineMode ? 'button' : undefined}
                  aria-disabled={underlineMode && !canEditUnderlines ? true : undefined}
                  tabIndex={underlineMode && canEditUnderlines ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (underlineMode && canEditUnderlines && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      void toggleVerseUnderline(v.verseKey);
                    }
                  }}
                  className={`rounded-lg px-1.5 py-0.5 -mx-1.5 transition ${
                    underlineMode
                      ? isNight
                        ? 'cursor-pointer hover:bg-slate-800/70'
                        : 'cursor-pointer hover:bg-amber-50/80'
                      : ''
                  }`}
                >
                  {v.prefix && (
                    <span
                      className={`font-sans text-xs font-bold mr-1.5 select-none ${
                        isNight ? 'text-[#9CC0DC]' : 'text-[#2B4C65]'
                      }`}
                    >
                      {v.prefix}
                    </span>
                  )}
                  <span
                    className={
                      isUnderlined
                        ? isNight
                          ? 'underline decoration-[#D4AF37] decoration-2 underline-offset-[5px] bg-[#D4AF37]/10 rounded-xs px-0.5'
                          : 'underline decoration-amber-500 decoration-2 underline-offset-[5px] bg-amber-100/70 rounded-xs px-0.5'
                        : undefined
                    }
                  >
                    {v.body}
                  </span>
                </p>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function FontSizeControl({
  isNight,
  fontScale,
  setFontScale,
  language,
}: {
  isNight: boolean;
  fontScale: FontScale;
  setFontScale: (value: FontScale) => void;
  language: Language;
}) {
  const t = UI_TEXT[language];
  const baseLabel = language === 'ko' ? '가' : 'A';
  return (
    <div
      className={`qt-mobile-font-control inline-flex items-center rounded-lg p-0.5 border ${
        isNight
          ? 'bg-[#11171D] border-slate-800'
          : 'bg-[#F4F5F7] border-slate-200/70'
      }`}
    >
      <button
        type="button"
        onClick={() => setFontScale('normal')}
        aria-pressed={fontScale === 'normal'}
        className={`px-2 py-0.5 md:px-3 md:py-1.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
          fontScale === 'normal'
            ? isNight
              ? 'bg-[#23303E] text-white shadow-2xs'
              : 'bg-white text-slate-900 shadow-2xs'
            : isNight
            ? 'text-slate-400 hover:text-slate-200'
            : 'text-slate-600 hover:text-slate-700'
        }`}
        title={t.fontNormal}
      >
        {baseLabel}
      </button>
      <button
        type="button"
        onClick={() => setFontScale('large')}
        aria-pressed={fontScale === 'large'}
        className={`px-2 py-0.5 md:px-3 md:py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
          fontScale === 'large'
            ? isNight
              ? 'bg-[#23303E] text-white shadow-2xs'
              : 'bg-white text-slate-900 shadow-2xs'
            : isNight
            ? 'text-slate-400 hover:text-slate-200'
            : 'text-slate-600 hover:text-slate-700'
        }`}
        title={t.fontLarge}
      >
        {baseLabel}+
      </button>
      <button
        type="button"
        onClick={() => setFontScale('xlarge')}
        aria-pressed={fontScale === 'xlarge'}
        className={`px-2 py-0.5 md:px-3 md:py-1.5 rounded-md text-[13px] font-bold transition cursor-pointer ${
          fontScale === 'xlarge'
            ? isNight
              ? 'bg-[#23303E] text-white shadow-2xs'
              : 'bg-white text-slate-900 shadow-2xs'
            : isNight
            ? 'text-slate-400 hover:text-slate-200'
            : 'text-slate-600 hover:text-slate-700'
        }`}
        title={t.fontXLarge}
      >
        {baseLabel}++
      </button>
    </div>
  );
}

export default function QTReader(props: Props) {
  return (
    <QTRecordsProvider
      date={props.qt?.publish_date ?? props.targetDate}
      language={props.language ?? 'ko'}
      isNight={props.theme === 'night'}
    >
      <QTReaderContent {...props} />
    </QTRecordsProvider>
  );
}

function QTReaderContent({
  qt,
  targetDate,
  todayStr,
  maxDateStr,
  admin,
  initialPlans,
  theme = 'day',
  language = 'ko',
}: Props) {
  const [activeTab, setActiveTab] = useState<TabType>('prayer');
  const [fontScale, setFontScale] = useState<FontScale>('normal');
  const records = useQTRecords();
  const isNight = theme === 'night';
  const t = UI_TEXT[language];
  const completedMap = records.completions;
  const activeDateKey = qt?.publish_date ?? targetDate;
  const isCurrentCompleted = Boolean(completedMap[activeDateKey]);

  const toggleMeditationComplete = () => records.toggleComplete(activeDateKey);

  const activeTranslation = qt?.translations?.[language];
  const resolvedTitle = activeTranslation?.title || qt?.title || '';
  const resolvedCommentary = activeTranslation?.commentary || qt?.commentary || '';
  const resolvedQuestionGod = activeTranslation?.question_god || qt?.question_god || '';
  const resolvedQuestionApply =
    activeTranslation?.question_apply || qt?.question_apply || '';
  const resolvedPrayer = activeTranslation?.prayer || qt?.prayer || '';
  const resolvedTheologianQuote =
    activeTranslation?.theologian_quote ?? qt?.theologian_quote ?? null;
  const localizedBook = qt ? getLocalizedBookName(qt.book, language) : '';

  const scriptureSizeClass = {
    normal: 'text-[16.5px] leading-[1.95]',
    large: 'text-[19.5px] leading-[2.0]',
    xlarge: 'text-[22.5px] leading-[2.05]',
  }[fontScale];

  const bodySizeClass = {
    normal: 'text-[15.5px] leading-[1.85]',
    large: 'text-[18px] leading-[1.9]',
    xlarge: 'text-[20.5px] leading-[1.95]',
  }[fontScale];

  const tabs: { id: TabType; label: string; icon: typeof Heart }[] = [
    { id: 'prayer', label: t.tabs.prayer, icon: Heart },
    { id: 'scripture', label: t.tabs.scripture, icon: BookOpen },
    { id: 'meditation', label: t.tabs.meditation, icon: Sparkles },
    { id: 'note', label: t.tabs.note, icon: PenLine },
    { id: 'plan', label: t.tabs.plan, icon: CalendarDays },
  ];

  const changeTab = (tab: TabType) => {
    setActiveTab(tab);
    if (window.matchMedia('(max-width: 767px)').matches) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const commentarySections = qt ? parseCommentarySections(resolvedCommentary) : [];

  return (
    <div className="qt-mobile-reader space-y-6 max-md:space-y-3">
      {/* 100% 고정 너비 5단 세그먼트 탭 바 */}
      <nav
        aria-label={t.tabNavAria}
        className={`qt-mobile-nav max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:rounded-none max-md:m-0 grid grid-cols-5 gap-1 p-1.5 rounded-2xl border transition-colors ${
          isNight
            ? 'bg-[#161D24] border-slate-800/90'
            : 'bg-[#ECEAE4]/80 border-slate-200/60 qt-mobile-nav-day'
        }`}
      >
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => changeTab(id)}
              aria-pressed={active}
              className={`flex max-md:flex-col items-center justify-center gap-1 py-2.5 rounded-xl text-xs md:text-sm tracking-tight transition-all cursor-pointer ${
                active
                  ? isNight
                    ? 'bg-[#23303E] text-[#9CC0DC] shadow-[0_1px_3px_rgba(0,0,0,0.4)] font-bold'
                    : 'bg-white text-[#2B4C65] shadow-[0_1px_3px_rgba(0,0,0,0.06)] font-bold'
                  : isNight
                  ? 'text-slate-400 hover:text-slate-200 font-semibold'
                  : 'text-slate-500 hover:text-slate-800 font-semibold'
              }`}
            >
              <Icon
                className={`qt-mobile-nav-icon w-3.5 h-3.5 max-md:w-5 max-md:h-5 inline ${
                  isNight ? 'text-[#C5A67C]' : 'text-[#9A7B56]'
                }`}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* 탭 0: 시작 기도 & 영적 선포 */}
      {activeTab === 'prayer' ? (
        <OpeningPrayer
          onNextTab={() => changeTab('scripture')}
          theme={theme}
          language={language}
        />
      ) : activeTab === 'plan' ? (
        <ReadingPlanCalendar
          targetDate={targetDate}
          todayStr={todayStr}
            maxDateStr={maxDateStr}
            admin={admin}
          initialPlans={initialPlans}
          completedDates={completedMap}
          onSelectComplete={() => changeTab('prayer')}
          theme={theme}
          language={language}
        />
      ) : !qt ? (
        <div
          className={`rounded-3xl p-12 text-center border space-y-4 ${
            isNight
              ? 'bg-[#161D24] border-slate-800/90 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)]'
              : 'bg-white border-slate-200/60 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)]'
          }`}
        >
          <p
            className={`text-sm font-medium ${
              isNight ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {t.noMeditationForDate(targetDate)}
          </p>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => changeTab('plan')}
              className={`text-xs md:text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer transition ${
                isNight
                  ? 'text-slate-200 bg-[#23303E] hover:bg-[#2C3C4E]'
                  : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
              }`}
            >
              {t.openPlanBtn}
            </button>
            {targetDate !== todayStr && (
              <Link
                href="/"
                className={`text-xs md:text-sm font-semibold px-4 py-2.5 rounded-xl transition ${
                  isNight
                    ? 'text-[#0F1419] bg-[#9CC0DC] hover:bg-[#B2D0E8]'
                    : 'text-white bg-[#2B4C65] hover:bg-[#1E374B]'
                }`}
              >
                {t.goTodayBtn}
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* 탭 1: 성경 본문 */}
          {activeTab === 'scripture' && (
            <section
              className={`qt-mobile-card rounded-3xl p-7 sm:p-9 border space-y-6 ${
                isNight
                  ? 'bg-[#161D24] border-slate-800/90 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)]'
                  : 'bg-white border-slate-200/70 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.03)]'
              }`}
            >
              <div
                className={`qt-mobile-reading-header flex items-center justify-between pb-4 border-b ${
                  isNight ? 'border-slate-800' : 'border-slate-100'
                }`}
              >
                <span className="text-sm font-bold">{t.todaysWord}</span>
                <FontSizeControl
                  isNight={isNight}
                  fontScale={fontScale}
                  setFontScale={setFontScale}
                  language={language}
                />
              </div>

              <ScriptureContent
                qt={qt}
                isNight={isNight}
                sizeClass={scriptureSizeClass}
                language={language}
              />

              <div
                className={`pt-5 border-t flex justify-end ${
                  isNight ? 'border-slate-800' : 'border-slate-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => changeTab('meditation')}
                  className={`text-xs md:text-sm qt-mobile-next font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer ${
                    isNight
                      ? 'text-[#9CC0DC] bg-[#1E2A36] hover:bg-[#263544] border border-[#7CA5C4]/20'
                      : 'text-[#2B4C65] bg-[#EFF4F8] hover:bg-[#E1EBF3]'
                  }`}
                >
                  {t.nextToMeditationBtn}
                </button>
              </div>
            </section>
          )}

          {/* 탭 2: 말씀 묵상 */}
          {activeTab === 'meditation' && (
            <div className="space-y-6">
              <section
                className={`qt-mobile-card rounded-3xl p-7 sm:p-9 border ${
                  isNight
                    ? 'bg-[#161D24] border-slate-800/90 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)]'
                    : 'bg-white border-slate-200/70 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.03)]'
                }`}
              >
                <div
                  className={`qt-mobile-reading-header flex items-center justify-between mb-5 pb-3.5 border-b ${
                    isNight ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  <h3
                    className={`text-sm qt-desktop-heading font-bold flex items-center gap-2 ${
                      isNight ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    <Sparkles
                      className={`w-4 h-4 ${
                        isNight ? 'text-[#C5A67C]' : 'text-[#9A7B56]'
                      }`}
                    />
                    {t.intoTheWord}
                  </h3>
                  <FontSizeControl
                    isNight={isNight}
                    fontScale={fontScale}
                    setFontScale={setFontScale}
                    language={language}
                  />
                </div>

                {commentarySections.length === 3 ? (
                  <div className="space-y-6">
                    {commentarySections.map((sec, index) => (
                      <div
                        key={sec.heading}
                        className={
                          index > 0
                            ? `pt-5 border-t ${
                                isNight ? 'border-slate-800/80' : 'border-slate-100'
                              }`
                            : ''
                        }
                      >
                        <h4
                          className={`text-xs sm:text-sm qt-desktop-heading font-bold mb-2 ${
                            isNight ? 'text-[#C5A67C]' : 'text-[#8C6D4F]'
                          }`}
                        >
                          {sec.heading}
                        </h4>
                        <p
                          className={`${bodySizeClass} whitespace-pre-line ${
                            isNight ? 'text-slate-300' : 'text-slate-700'
                          }`}
                        >
                          {sec.body}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className={`${bodySizeClass} whitespace-pre-line ${
                      isNight ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    {resolvedCommentary}
                  </div>
                )}

                {resolvedTheologianQuote && (
                  <div
                    className={`mt-6 pt-5 border-t ${
                      isNight ? 'border-slate-800' : 'border-slate-100'
                    }`}
                  >
                    <div
                      className={`rounded-2xl p-4 sm:p-5 border flex items-start gap-3 ${
                        isNight
                          ? 'bg-[#11171D] border-slate-800/90 text-slate-300'
                          : 'bg-[#F8F9FB] border-slate-200/70 text-slate-700'
                      }`}
                    >
                      <Quote
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isNight ? 'text-[#9CC0DC]' : 'text-[#2B4C65]'
                        }`}
                      />
                      <p className="text-xs sm:text-sm qt-desktop-guide leading-relaxed font-serif italic">
                        {resolvedTheologianQuote}
                      </p>
                    </div>
                  </div>
                )}
              </section>

              <MeditationGuide
                questionGod={resolvedQuestionGod}
                questionApply={resolvedQuestionApply}
                theme={theme}
                language={language}
              />

              <section
                className={`qt-mobile-card rounded-3xl p-7 sm:p-8 border ${
                  isNight
                    ? 'bg-[#192028] border-[#C5A67C]/20'
                    : 'bg-[#F6F5F2] border-[#E6E2D8]'
                }`}
              >
                <h3
                  className={`text-xs font-bold tracking-wider uppercase mb-3 flex items-center gap-1.5 ${
                    isNight ? 'text-[#C5A67C]' : 'text-[#8C6D4F]'
                  }`}
                >
                  <HeartHandshake className="w-4 h-4" />
                  {t.todaysPrayerTitle}
                </h3>
                <p
                  className={`${bodySizeClass} font-serif mb-3 ${
                    isNight ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  &ldquo;{resolvedPrayer}&rdquo;
                </p>
                <p
                  className={`text-xs ${
                    isNight ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {t.prayerPauseNote}
                </p>
              </section>

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => changeTab('note')}
                  className={`text-xs md:text-sm qt-mobile-next font-semibold px-5 py-3 rounded-xl transition cursor-pointer ${
                    isNight
                      ? 'text-[#0F1419] bg-[#9CC0DC] hover:bg-[#B2D0E8]'
                      : 'text-white bg-[#2B4C65] hover:bg-[#1E374B]'
                  }`}
                >
                  {t.nextToNoteBtn}
                </button>
              </div>
            </div>
          )}

          {/* 탭 3: 나의 기록 */}
          {activeTab === 'note' && (
            <MeditationNote
              date={qt.publish_date}
              title={`${localizedBook} ${qt.chapter_range} - ${resolvedTitle}`}
              theme={theme}
              language={language}
              completed={isCurrentCompleted}
              onToggleComplete={toggleMeditationComplete}
              onViewPlan={() => changeTab('plan')}
            />
          )}
        </>
      )}
    </div>
  );
}
