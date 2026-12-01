'use client';

import { useState, useEffect } from 'react';
import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
import { BIBLE_VERSIONS, fetchScripture, type BibleVersion } from '@/lib/bible';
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
} from 'lucide-react';

interface Props {
  qt: DailyQT | null;
  targetDate: string;
  todayStr: string;
  initialPlans: PlanItem[];
  theme?: ThemeMode;
  language?: Language;
}

type TabType = 'prayer' | 'scripture' | 'meditation' | 'note' | 'plan';
type FontScale = 'normal' | 'large' | 'xlarge';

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
  const [stored, setVersion] = useLocalStorageValue('qt-bible-version', 'KRV');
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">
          {displayBookName} {qt.chapter_range}
        </span>
        <select
          aria-label={t.bibleVersionAria}
          value={version}
          onChange={(e) => {
            setResult(null);
            setVersion(e.target.value as BibleVersion);
          }}
          className={`rounded-lg border px-3 py-2 text-sm font-semibold cursor-pointer ${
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
      <div
        aria-live="polite"
        className={`${sizeClass} whitespace-pre-line font-serif tracking-[-0.01em] ${
          isNight ? 'text-slate-200' : 'text-slate-800'
        }`}
      >
        {version === 'KRV' ? (
          qt.scripture_text
        ) : current?.error ? (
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
        ) : (
          current?.text ?? <p className="text-sm">{t.loadingScripture}</p>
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

export default function QTReader({
  qt,
  targetDate,
  todayStr,
  initialPlans,
  theme = 'day',
  language = 'ko',
}: Props) {
  const [activeTab, setActiveTab] = useState<TabType>('prayer');
  const [fontScale, setFontScale] = useState<FontScale>('normal');

  const isNight = theme === 'night';
  const t = UI_TEXT[language];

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
          initialPlans={initialPlans}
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

              <div className="flex justify-end">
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
            />
          )}
        </>
      )}
    </div>
  );
}
