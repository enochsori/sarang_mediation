'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { UI_TEXT, getLocalizedBookName } from '@/lib/i18n';
import { PLAN_EXTRA_TEXT } from '@/lib/planNotice';
import { CompletedDatesMap } from '@/lib/qtLocalStore';
import { Language } from '@/types/qt';
import { ThemeMode } from './ThemeQTClient';
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  BookOpen,
  Lock,
  CheckCircle2,
} from 'lucide-react';

export interface PlanItem {
  publish_date: string;
  book: string;
  chapter_range: string;
}

interface Props {
  targetDate: string;
  todayStr: string;
  maxDateStr: string;
  admin: boolean;
  initialPlans: PlanItem[];
  completedDates?: CompletedDatesMap;
  onSelectComplete?: () => void;
  theme?: ThemeMode;
  language?: Language;
}

const PLAN_END_YEAR = 2030;
const PLAN_END_MONTH = 6;

const CALENDAR_PROGRESS_LABELS: Record<
  Language,
  {
    completedBadge: string;
    monthCount: (count: number) => string;
  }
> = {
  ko: {
    completedBadge: '묵상 완료',
    monthCount: (count) => `이번 달 참여 ${count}일`,
  },
  en: {
    completedBadge: 'Completed',
    monthCount: (count) => `${count} day${count === 1 ? '' : 's'} this month`,
  },
  fr: {
    completedBadge: 'Terminé',
    monthCount: (count) => `${count} jour${count > 1 ? 's' : ''} ce mois-ci`,
  },
};

export default function ReadingPlanCalendar({
  targetDate,
  todayStr,
  maxDateStr,
  admin,
  initialPlans,
  completedDates = {},
  onSelectComplete,
  theme = 'day',
  language = 'ko',
}: Props) {
  const router = useRouter();
  const isNight = theme === 'night';
  const p = UI_TEXT[language].plan;
  const extra = PLAN_EXTRA_TEXT[language];
  const progressLabels = CALENDAR_PROGRESS_LABELS[language];


  const [initYear, initMonth] = targetDate.split('-').map(Number);
  const [viewYear, setViewYear] = useState(initYear);
  const [viewMonth, setViewMonth] = useState(initMonth);
  const [plans, setPlans] = useState<Record<string, PlanItem>>(() => {
    const map: Record<string, PlanItem> = {};
    initialPlans.forEach((item) => {
      map[item.publish_date] = item;
    });
    return map;
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selectedDate, setSelectedDate] = useState(targetDate);
  const [futureNoticeDate, setFutureNoticeDate] = useState<string | null>(null);

  const effectiveCompletedSet = useMemo(() => {
    const set = new Set<string>(Object.keys(completedDates));
    return set;
  }, [completedDates]);

  useEffect(() => {
    const mm = String(viewMonth).padStart(2, '0');
    const startDate = `${viewYear}-${mm}-01`;
    const lastDay = new Date(viewYear, viewMonth, 0).getDate();
    const endDate = `${viewYear}-${mm}-${String(lastDay).padStart(2, '0')}`;

    let isMounted = true;

    fetch(`/api/reading-plan?start=${startDate}&end=${endDate}`, { cache: 'no-store' })
      .then(async (response): Promise<{ data?: PlanItem[]; error?: { message: string } }> => {
        if (!response.ok) throw new Error('Reading plan unavailable');
        return { data: await response.json() };
      })
      .catch(() => ({ error: { message: 'Reading plan unavailable' } }))
      .then((result) => {
        const { data, error } = result as {
          data?: PlanItem[];
          error?: { message: string };
        };
        if (!isMounted) return;
        if (error) {
          setLoadError(true);
          console.error('Failed to load reading plan:', error.message);
        }
        if (data) {
          const map: Record<string, PlanItem> = {};
          data.forEach((item: PlanItem) => {
            map[item.publish_date] = item;
          });
          setLoadError(false);
          setPlans((prev) => ({ ...prev, ...map }));
        }
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [viewYear, viewMonth, retry, admin]);

  const canGoNextMonth =
    admin || viewYear < PLAN_END_YEAR ||
    (viewYear === PLAN_END_YEAR && viewMonth < PLAN_END_MONTH);

  const handlePrevMonth = () => {
    setLoading(true);
    setFutureNoticeDate(null);
    if (viewMonth === 1) {
      setViewYear(viewYear - 1);
      setViewMonth(12);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNextMonth) return;
    setLoading(true);
    setFutureNoticeDate(null);
    if (viewMonth === 12) {
      setViewYear(viewYear + 1);
      setViewMonth(1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const firstDayOfWeek = new Date(viewYear, viewMonth - 1, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  const totalCells = Math.ceil((firstDayOfWeek + daysInMonth) / 7) * 7;

  const handleOpenDate = (fullDate: string) => {
    if (fullDate > maxDateStr) {
      setFutureNoticeDate(fullDate);
      return;
    }
    setFutureNoticeDate(null);
    if (onSelectComplete) onSelectComplete();
    router.push(`/?date=${fullDate}`);
  };

  const monthPrefix = `${viewYear}-${String(viewMonth).padStart(2, '0')}-`;
  const monthCompletedCount = useMemo(() => {
    let count = 0;
    effectiveCompletedSet.forEach((d) => {
      if (d.startsWith(monthPrefix)) count++;
    });
    return count;
  }, [effectiveCompletedSet, monthPrefix]);

  const activeDate = selectedDate.startsWith(monthPrefix)
    ? selectedDate
    : `${monthPrefix}01`;
  const activePlan = plans[activeDate];
  const isActiveFuture = activeDate > maxDateStr;
  const isActiveCompleted = effectiveCompletedSet.has(activeDate);
  const accent = isNight ? 'text-[#9CC0DC]' : 'text-[#2B4C65]';

  const activeDayNum = Number(activeDate.slice(-2));
  const activeWeekdayLabel =
    p.weekdays[new Date(Date.UTC(viewYear, viewMonth - 1, activeDayNum)).getUTCDay()];

  const formatDayHeader = (y: number, m: number, d: number, wd: string) => {
    if (language === 'ko') return `${m}월 ${d}일 · ${wd}요일`;
    if (language === 'fr') return `${d}/${m}/${y} · ${wd}`;
    return `${wd}, ${m}/${d}/${y}`;
  };

  if (loadError && !loading) {
    return (
      <div role="alert" className="p-4">
        <p>
          {{
            ko: '읽기표를 불러오지 못했습니다.',
            en: 'Could not load reading plan.',
            fr: 'Impossible de charger le calendrier.',
          }[language]}
        </p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setRetry((v) => v + 1);
          }}
          className="underline cursor-pointer"
        >
          {UI_TEXT[language].retryBtn}
        </button>
      </div>
    );
  }

  return (
    <section
      className={`qt-mobile-calendar rounded-3xl p-5 sm:p-7 border space-y-5 ${
        isNight
          ? 'bg-[#161D24] border-slate-800/90 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)]'
          : 'bg-white border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.03)]'
      }`}
    >
      <div className="qt-mobile-calendar-header flex items-center justify-between gap-2 max-md:flex-col max-md:items-stretch">
        <div className="flex items-center justify-between sm:justify-start gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays
              className={`w-4 h-4 ${isNight ? 'text-[#9CC0DC]' : 'text-[#2B4C65]'}`}
            />
            <h3
              className={`text-sm qt-desktop-heading font-bold ${
                isNight ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              {p.heading}
            </h3>
          </div>

          <span
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 ${
              isNight
                ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}
          >
            <CheckCircle2 className="w-3 h-3" />
            {progressLabels.monthCount(monthCompletedCount)}
          </span>

          {loading && (
            <span
              className={`text-[11px] ${
                isNight ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              {p.loading}
            </span>
          )}
        </div>

        <div
          className={`flex items-center justify-between gap-1.5 rounded-full px-2 py-1 border ${
            isNight
              ? 'bg-[#11171D] border-slate-800'
              : 'bg-[#F8F9FB] border-slate-200/70'
          }`}
        >
          <button
            type="button"
            onClick={handlePrevMonth}
            className={`p-1 rounded-full transition cursor-pointer ${
              isNight
                ? 'hover:bg-slate-800 text-slate-400 hover:text-slate-100'
                : 'hover:bg-white text-slate-600'
            }`}
            title={p.prevMonth}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span
            className={`px-2 text-xs md:text-sm font-bold tabular-nums ${
              isNight ? 'text-slate-200' : 'text-slate-800'
            }`}
          >
            {p.monthFormat(viewYear, viewMonth)}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            disabled={!canGoNextMonth}
            className={`p-1 rounded-full transition ${
              canGoNextMonth
                ? isNight
                  ? 'hover:bg-slate-800 text-slate-400 hover:text-slate-100 cursor-pointer'
                  : 'hover:bg-white text-slate-600 cursor-pointer'
                : 'text-slate-500/40 cursor-not-allowed'
            }`}
            title={p.nextMonth}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 모바일 달력 + 선택 날짜 본문 계획/안내 패널 */}
      <div className="md:hidden space-y-4">
        <div
          className={`rounded-2xl border p-2 ${
            isNight ? 'border-slate-800 bg-[#11171D]' : 'border-slate-200 bg-[#F8F9FB]'
          }`}
        >
          <div className="grid grid-cols-7 text-center text-xs font-semibold mb-2">
            {p.weekdays.map((day, i) => (
              <span
                key={day}
                className={`py-2 ${
                  i === 0
                    ? 'text-rose-500'
                    : i === 6
                    ? 'text-sky-500'
                    : isNight
                    ? 'text-slate-400'
                    : 'text-slate-600'
                }`}
              >
                {day}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {Array.from({ length: totalCells }, (_, idx) => {
              const day = idx - firstDayOfWeek + 1;
              if (day < 1 || day > daysInMonth) return <div key={`empty-${idx}`} />;
              const date = `${monthPrefix}${String(day).padStart(2, '0')}`;
              const selected = date === activeDate;
              const today = date === todayStr;
              const isFuture = date > maxDateStr;
              const isCompleted = effectiveCompletedSet.has(date);

              return (
                <button
                  key={date}
                  type="button"
                  aria-label={p.cellAria(viewMonth, day, Boolean(plans[date]))}
                  aria-pressed={selected}
                  aria-current={today ? 'date' : undefined}
                  onClick={() => {
                    setSelectedDate(date);
                    setFutureNoticeDate(isFuture ? date : null);
                  }}
                  className={`relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-sm font-semibold cursor-pointer ${
                    selected
                      ? isNight
                        ? 'bg-[#9CC0DC] text-[#11171D]'
                        : 'bg-[#2B4C65] text-white'
                      : isFuture
                      ? isNight
                        ? 'text-slate-400/80'
                        : 'text-slate-500'
                      : idx % 7 === 0
                      ? 'text-rose-500'
                      : idx % 7 === 6
                      ? 'text-sky-500'
                      : isNight
                      ? 'text-slate-200'
                      : 'text-slate-800'
                  } ${today ? 'ring-1 ring-inset ring-sky-500' : ''}`}
                >
                  {day}
                  {isCompleted ? (
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${
                        selected
                          ? 'bg-emerald-300'
                          : isNight
                          ? 'bg-emerald-400'
                          : 'bg-emerald-600'
                      }`}
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className={`h-1 w-1 rounded-full ${
                        plans[date]
                          ? selected
                            ? 'bg-current'
                            : isFuture
                            ? isNight
                              ? 'bg-amber-400/60'
                              : 'bg-amber-600/60'
                            : isNight
                            ? 'bg-[#D4AF37]'
                            : 'bg-[#9B784E]'
                          : 'bg-transparent'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <div
            className={`mt-2 flex flex-wrap items-center gap-4 border-t pt-3 text-xs ${
              isNight ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B99B73]" /> {p.legendLabel}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isNight ? 'bg-emerald-400' : 'bg-emerald-600'
                }`}
              />
              {progressLabels.completedBadge}
            </span>
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 space-y-3 ${
            isNight ? 'border-slate-800 bg-[#11171D]' : 'border-slate-200 bg-[#F8F9FB]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className={`text-sm ${isNight ? 'text-slate-400' : 'text-slate-600'}`}>
              {formatDayHeader(viewYear, viewMonth, activeDayNum, activeWeekdayLabel)}
            </p>
            {isActiveCompleted && (
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                  isNight
                    ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                {progressLabels.completedBadge}
              </span>
            )}
          </div>
          {activePlan ? (
            <>
              <div className="flex items-center gap-3">
                <BookOpen className={`h-6 w-6 shrink-0 ${accent}`} />
                <p
                  className={`text-lg font-bold ${
                    isNight ? 'text-slate-100' : 'text-slate-900'
                  }`}
                >
                  {getLocalizedBookName(activePlan.book, language)}{' '}
                  {activePlan.chapter_range}
                </p>
              </div>

              {isActiveFuture ? (
                <div
                  role="status"
                  className={`rounded-xl border p-3 text-xs leading-relaxed flex items-start gap-2 ${
                    isNight
                      ? 'bg-amber-950/35 border-amber-500/30 text-amber-200'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{extra.futureNotice(activeDate)}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleOpenDate(activeDate)}
                  className={`w-full min-h-11 rounded-xl px-3 py-2 text-sm font-bold cursor-pointer ${
                    isNight ? 'bg-[#9CC0DC] text-[#11171D]' : 'bg-[#2B4C65] text-white'
                  }`}
                >
                  {p.openMeditationBtn}
                </button>
              )}
            </>
          ) : (
            <p className={`text-sm ${accent}`}>
              {loading ? p.loading : p.noPlanForDay}
            </p>
          )}

          {futureNoticeDate && futureNoticeDate !== activeDate && (
            <div
              role="status"
              className={`rounded-xl border p-3 text-xs leading-relaxed flex items-start gap-2 ${
                isNight
                  ? 'bg-amber-950/35 border-amber-500/30 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{extra.futureNotice(futureNoticeDate)}</span>
            </div>
          )}
        </div>
      </div>

      {/* 데스크톱 달력 */}
      <div
        className={`hidden md:block border rounded-2xl overflow-hidden ${
          isNight ? 'border-slate-800' : 'border-slate-200'
        }`}
      >
        <div
          className={`qt-mobile-weekdays grid grid-cols-7 border-b text-center py-2.5 text-xs font-bold ${
            isNight
              ? 'bg-[#11171D] border-slate-800'
              : 'bg-[#F8F9FB] border-slate-200'
          }`}
        >
          {p.weekdays.map((day, idx) => (
            <span
              key={day}
              className={
                idx === 0
                  ? isNight
                    ? 'text-rose-400'
                    : 'text-rose-600'
                  : idx === 6
                  ? isNight
                    ? 'text-sky-400'
                    : 'text-indigo-600'
                  : isNight
                  ? 'text-slate-300'
                  : 'text-slate-700'
              }
            >
              {day}
            </span>
          ))}
        </div>

        <div
          className={`grid grid-cols-7 gap-px ${
            isNight ? 'bg-slate-800' : 'bg-slate-200'
          }`}
        >
          {Array.from({ length: totalCells }).map((_, idx) => {
            const dayNum = idx - firstDayOfWeek + 1;
            const isValidDay = dayNum >= 1 && dayNum <= daysInMonth;

            if (!isValidDay) {
              return (
                <div
                  key={`blank-${idx}`}
                  className={`qt-mobile-calendar-blank min-h-[82px] sm:min-h-[96px] ${
                    isNight ? 'bg-[#0E1318]' : 'bg-slate-50/60'
                  }`}
                />
              );
            }

            const mm = String(viewMonth).padStart(2, '0');
            const dd = String(dayNum).padStart(2, '0');
            const fullDate = `${viewYear}-${mm}-${dd}`;
            const plan = plans[fullDate];

            const isBeyondMax = fullDate > maxDateStr;
            const isSelected = fullDate === targetDate;
            const isToday = fullDate === todayStr;
            const isCompleted = effectiveCompletedSet.has(fullDate);
            const dayOfWeek = idx % 7;

            const dayColorClass =
              dayOfWeek === 0
                ? isNight
                  ? 'text-rose-400'
                  : 'text-rose-600'
                : dayOfWeek === 6
                ? isNight
                  ? 'text-sky-400'
                  : 'text-indigo-600'
                : isNight
                ? 'text-slate-200'
                : 'text-slate-800';

            const localizedBook = plan ? getLocalizedBookName(plan.book, language) : '';

            return (
              <button
                key={fullDate}
                type="button"
                onClick={() => {
                  setSelectedDate(fullDate);
                  handleOpenDate(fullDate);
                }}
                aria-pressed={isSelected}
                aria-current={isToday ? 'date' : undefined}
                title={p.cellTitle(fullDate, localizedBook, plan?.chapter_range)}
                className={`qt-mobile-calendar-cell min-h-[82px] sm:min-h-[96px] p-2 sm:p-2.5 text-left flex flex-col justify-between transition relative cursor-pointer ${
                  isSelected
                    ? isNight
                      ? 'bg-[#1F2D3D] ring-2 ring-inset ring-[#9CC0DC]'
                      : 'bg-[#EFF4F8] ring-2 ring-inset ring-[#2B4C65]'
                    : isBeyondMax
                    ? isNight
                      ? 'bg-[#121920] hover:bg-[#18212B]'
                      : 'bg-slate-50/80 hover:bg-slate-100/80'
                    : isNight
                    ? 'bg-[#161D24] hover:bg-[#1C2630]'
                    : 'bg-white hover:bg-[#F8F9FB]'
                }`}
              >
                <div className="flex items-center justify-between w-full gap-1">
                  <span className={`text-xs sm:text-sm font-bold tabular-nums ${dayColorClass}`}>
                    {dayNum}
                  </span>
                  <div className="flex items-center gap-1">
                    {isCompleted && (
                      <CheckCircle2
                        aria-label={progressLabels.completedBadge}
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isNight ? 'text-emerald-400' : 'text-emerald-600'
                        }`}
                      />
                    )}
                    {isToday ? (
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none ${
                          isNight
                            ? 'bg-[#9CC0DC] text-[#0F1419]'
                            : 'bg-[#2B4C65] text-white'
                        }`}
                      >
                        {p.todayBadge}
                      </span>
                    ) : isBeyondMax && plan ? (
                      <Lock
                        className={`w-3 h-3 shrink-0 ${
                          isNight ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      />
                    ) : null}
                  </div>
                </div>

                {plan ? (
                  <div className="qt-mobile-plan-detail mt-2 space-y-0.5 leading-tight">
                    <div
                      className={`text-[11px] sm:text-xs md:text-sm font-semibold truncate ${
                        isNight ? 'text-slate-200' : 'text-slate-800'
                      }`}
                    >
                      {localizedBook}
                    </div>
                    <div
                      className={`text-[10px] sm:text-[11px] md:text-xs truncate tabular-nums ${
                        isNight ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {plan.chapter_range}
                    </div>
                  </div>
                ) : (
                  <div className="h-6" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {futureNoticeDate && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2 ${
            isNight
              ? 'bg-amber-950/35 border-amber-500/30 text-amber-200'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>{extra.futureNotice(futureNoticeDate)}</span>
          </div>
          {targetDate !== todayStr && (
            <button
              type="button"
              onClick={() => {
                if (onSelectComplete) onSelectComplete();
                router.push('/');
              }}
              className="font-bold underline cursor-pointer"
            >
              {extra.goTodayAction}
            </button>
          )}
        </div>
      )}

      <div
        className={`hidden md:flex items-center justify-between text-xs pt-1 ${
          isNight ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        <div className="flex items-center gap-4">
          <span>{p.footerHint}</span>
          <span
            className={`inline-flex items-center gap-1 font-semibold ${
              isNight ? 'text-emerald-400' : 'text-emerald-700'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {progressLabels.completedBadge}
          </span>
        </div>
        {targetDate !== todayStr && (
          <button
            type="button"
            onClick={() => {
              if (onSelectComplete) onSelectComplete();
              router.push('/');
            }}
            className={`font-bold hover:underline cursor-pointer ${
              isNight ? 'text-[#9CC0DC]' : 'text-[#2B4C65]'
            }`}
          >
            {p.goTodayBtn}
          </button>
        )}
      </div>
    </section>
  );
}