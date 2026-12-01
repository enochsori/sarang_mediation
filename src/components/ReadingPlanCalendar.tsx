'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { UI_TEXT, getLocalizedBookName } from '@/lib/i18n';
import { Language } from '@/types/qt';
import { ThemeMode } from './ThemeQTClient';
import { getMaxSelectableDate } from './DatePickerModal';
import { ChevronLeft, ChevronRight, CalendarDays, BookOpen } from 'lucide-react';

export interface PlanItem {
  publish_date: string;
  book: string;
  chapter_range: string;
}

interface Props {
  targetDate: string;
  todayStr: string;
  initialPlans: PlanItem[];
  onSelectComplete?: () => void;
  theme?: ThemeMode;
  language?: Language;
}

export default function ReadingPlanCalendar({
  targetDate,
  todayStr,
  initialPlans,
  onSelectComplete,
  theme = 'day',
  language = 'ko',
}: Props) {
  const router = useRouter();
  const isNight = theme === 'night';
  const p = UI_TEXT[language].plan;
  const maxDateStr = getMaxSelectableDate(todayStr);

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
  const [selectedDate, setSelectedDate] = useState(targetDate);

  useEffect(() => {
    const mm = String(viewMonth).padStart(2, '0');
    const startDate = `${viewYear}-${mm}-01`;
    const lastDay = new Date(viewYear, viewMonth, 0).getDate();
    const endDate = `${viewYear}-${mm}-${String(lastDay).padStart(2, '0')}`;

    let isMounted = true;

    supabase
      .from('meditations')
      .select('publish_date, book, chapter_range')
      .gte('publish_date', startDate)
      .lte('publish_date', endDate)
      .then(({ data, error }) => {
        if (!isMounted) return;
        if (error) {
          console.error('Failed to load reading plan:', error.message);
        }
        if (data) {
          const map: Record<string, PlanItem> = {};
          data.forEach((item) => {
            map[item.publish_date] = item;
          });
          setPlans((prev) => ({ ...prev, ...map }));
        }
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [viewYear, viewMonth]);

  const [maxYear, maxMonth] = maxDateStr.split('-').map(Number);
  const canGoNextMonth =
    viewYear < maxYear || (viewYear === maxYear && viewMonth < maxMonth);

  const handlePrevMonth = () => {
    setLoading(true);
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

  const handleCellClick = (fullDate: string, isDisabled: boolean) => {
    if (isDisabled) return;
    if (onSelectComplete) onSelectComplete();
    router.push(`/?date=${fullDate}`);
  };

  const monthPrefix = `${viewYear}-${String(viewMonth).padStart(2, '0')}-`;
  const activeDate = selectedDate.startsWith(monthPrefix)
    ? selectedDate
    : `${monthPrefix}01`;
  const activePlan = plans[activeDate];
  const accent = isNight ? 'text-[#9CC0DC]' : 'text-[#2B4C65]';

  const activeDayNum = Number(activeDate.slice(-2));
  const activeWeekdayLabel =
    p.weekdays[new Date(Date.UTC(viewYear, viewMonth - 1, activeDayNum)).getUTCDay()];

  const formatDayHeader = (y: number, m: number, d: number, wd: string) => {
    if (language === 'ko') return `${m}월 ${d}일 · ${wd}요일`;
    if (language === 'fr') return `${d}/${m}/${y} · ${wd}`;
    return `${wd}, ${m}/${d}/${y}`;
  };

  return (
    <section
      className={`qt-mobile-calendar rounded-3xl p-5 sm:p-7 border space-y-5 ${
        isNight
          ? 'bg-[#161D24] border-slate-800/90 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)]'
          : 'bg-white border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.03)]'
      }`}
    >
      <div className="qt-mobile-calendar-header flex items-center justify-between max-md:flex-col max-md:items-stretch">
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
              const disabled = date > maxDateStr;
              return (
                <button
                  key={date}
                  type="button"
                  disabled={disabled}
                  aria-label={p.cellAria(viewMonth, day, Boolean(plans[date]))}
                  aria-pressed={selected}
                  aria-current={today ? 'date' : undefined}
                  onClick={() => setSelectedDate(date)}
                  className={`relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-sm font-semibold disabled:opacity-30 ${
                    selected
                      ? isNight
                        ? 'bg-[#9CC0DC] text-[#11171D]'
                        : 'bg-[#2B4C65] text-white'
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
                  <span
                    aria-hidden="true"
                    className={`h-1 w-1 rounded-full ${
                      plans[date]
                        ? selected
                          ? 'bg-current'
                          : isNight
                          ? 'bg-[#D4AF37]'
                          : 'bg-[#9B784E]'
                        : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <div
            className={`mt-2 flex items-center gap-2 border-t pt-3 text-xs ${
              isNight ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#B99B73]" /> {p.legendLabel}
          </div>
        </div>
        <div
          className={`rounded-2xl border p-4 space-y-3 ${
            isNight ? 'border-slate-800 bg-[#11171D]' : 'border-slate-200 bg-[#F8F9FB]'
          }`}
        >
          <p className={`text-sm ${isNight ? 'text-slate-400' : 'text-slate-600'}`}>
            {formatDayHeader(viewYear, viewMonth, activeDayNum, activeWeekdayLabel)}
          </p>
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
              <button
                type="button"
                disabled={activeDate > maxDateStr}
                onClick={() => handleCellClick(activeDate, activeDate > maxDateStr)}
                className={`w-full min-h-11 rounded-xl px-3 py-2 text-sm font-bold disabled:opacity-40 ${
                  isNight ? 'bg-[#9CC0DC] text-[#11171D]' : 'bg-[#2B4C65] text-white'
                }`}
              >
                {p.openMeditationBtn}
              </button>
            </>
          ) : (
            <p className={`text-sm ${accent}`}>
              {loading ? p.loading : p.noPlanForDay}
            </p>
          )}
        </div>
      </div>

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
                disabled={isBeyondMax}
                aria-pressed={isSelected}
                aria-current={isToday ? 'date' : undefined}
                title={p.cellTitle(fullDate, localizedBook, plan?.chapter_range)}
                onClick={() => handleCellClick(fullDate, isBeyondMax)}
                className={`qt-mobile-calendar-cell min-h-[82px] sm:min-h-[96px] p-2 sm:p-2.5 text-left flex flex-col justify-between transition relative ${
                  isSelected
                    ? isNight
                      ? 'bg-[#1F2D3D] ring-2 ring-inset ring-[#9CC0DC]'
                      : 'bg-[#EFF4F8] ring-2 ring-inset ring-[#2B4C65]'
                    : isBeyondMax
                    ? isNight
                      ? 'bg-[#12171D]/70 cursor-not-allowed'
                      : 'bg-white/80 cursor-not-allowed'
                    : isNight
                    ? 'bg-[#161D24] hover:bg-[#1C2630] cursor-pointer'
                    : 'bg-white hover:bg-[#F8F9FB] cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs sm:text-sm font-bold tabular-nums ${
                      isBeyondMax
                        ? isNight
                          ? 'text-slate-600'
                          : 'text-slate-300'
                        : dayColorClass
                    }`}
                  >
                    {dayNum}
                  </span>
                  {isToday && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none ${
                        isNight
                          ? 'bg-[#9CC0DC] text-[#0F1419]'
                          : 'bg-[#2B4C65] text-white'
                      }`}
                    >
                      {p.todayBadge}
                    </span>
                  )}
                </div>

                {plan ? (
                  <div className="qt-mobile-plan-detail mt-2 space-y-0.5 leading-tight">
                    <div
                      className={`text-[11px] sm:text-xs md:text-sm font-semibold truncate ${
                        isBeyondMax
                          ? isNight
                            ? 'text-slate-600'
                            : 'text-slate-400'
                          : isNight
                          ? 'text-slate-200'
                          : 'text-slate-800'
                      }`}
                    >
                      {localizedBook}
                    </div>
                    <div
                      className={`text-[10px] sm:text-[11px] md:text-xs truncate tabular-nums ${
                        isBeyondMax
                          ? isNight
                            ? 'text-slate-700'
                            : 'text-slate-300'
                          : isNight
                          ? 'text-slate-400'
                          : 'text-slate-500'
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

      <div
        className={`hidden md:flex items-center justify-between text-xs pt-1 ${
          isNight ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        <span>{p.footerHint}</span>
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
