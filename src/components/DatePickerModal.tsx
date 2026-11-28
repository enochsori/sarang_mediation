'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface Props {
  targetDate: string; // YYYY-MM-DD
  todayStr: string;   // YYYY-MM-DD
}

export function getMaxSelectableDate(todayStr: string): string {
  const [yStr, mStr] = todayStr.split('-');
  const year = Number(yStr);
  const month = Number(mStr); // 1 ~ 12

  if (month === 11) {
    return `${year}-12-31`;
  }

  return todayStr;
}

export default function DatePickerModal({ targetDate, todayStr }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const maxDateStr = getMaxSelectableDate(todayStr);
  const isNovPreviewWindow = todayStr.slice(5, 7) === '11';

  const [initYear, initMonth] = targetDate.split('-').map(Number);
  const [viewYear, setViewYear] = useState(initYear);
  const [viewMonth, setViewMonth] = useState(initMonth); // 1 ~ 12

  const handleOpen = () => {
    const [y, m] = targetDate.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m);
    setIsOpen(true);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear(viewYear - 1);
      setViewMonth(12);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear(viewYear + 1);
      setViewMonth(1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const firstDayOfWeek = new Date(viewYear, viewMonth - 1, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();

  const handleSelectDate = (day: number) => {
    const mm = String(viewMonth).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const selected = `${viewYear}-${mm}-${dd}`;
    if (selected > maxDateStr) return;

    setIsOpen(false);
    router.push(`/?date=${selected}`);
  };

  const [maxYear, maxMonth] = maxDateStr.split('-').map(Number);
  const canGoNextMonth =
    viewYear < maxYear || (viewYear === maxYear && viewMonth < maxMonth);

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="px-2.5 py-1 text-xs font-semibold text-stone-700 hover:text-[#24332C] flex items-center gap-1.5 tabular-nums cursor-pointer transition"
        title="달력에서 날짜 선택"
      >
        <CalendarIcon className="w-3.5 h-3.5 text-[#8C6D4F]" />
        <span>{targetDate}</span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="bg-white rounded-3xl border border-stone-200 shadow-xl w-full max-w-sm p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 달력 상단 월 이동 헤더 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1.5 rounded-full hover:bg-stone-100 text-stone-600 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-base font-bold text-stone-900 tabular-nums">
                  {viewYear}년 {viewMonth}월
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  disabled={!canGoNextMonth}
                  className={`p-1.5 rounded-full ${
                    canGoNextMonth
                      ? 'hover:bg-stone-100 text-stone-600 cursor-pointer'
                      : 'text-stone-300 cursor-not-allowed'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 요일 표시 */}
            <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-stone-400 pt-1">
              <span className="text-rose-500">일</span>
              <span>월</span>
              <span>화</span>
              <span>수</span>
              <span>목</span>
              <span>금</span>
              <span className="text-indigo-500">토</span>
            </div>

            {/* 날짜 그리드 */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-9" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const mm = String(viewMonth).padStart(2, '0');
                const dd = String(day).padStart(2, '0');
                const fullDate = `${viewYear}-${mm}-${dd}`;
                const isFuture = fullDate > maxDateStr;
                const isSelected = fullDate === targetDate;
                const isToday = fullDate === todayStr;

                return (
                  <button
                    key={day}
                    type="button"
                    disabled={isFuture}
                    onClick={() => handleSelectDate(day)}
                    className={`h-9 w-9 mx-auto rounded-full text-xs font-medium flex items-center justify-center transition ${
                      isSelected
                        ? 'bg-[#24332C] text-white font-bold shadow-xs'
                        : isFuture
                        ? 'text-stone-300 cursor-not-allowed'
                        : isToday
                        ? 'border border-[#8C6D4F] text-[#8C6D4F] font-bold hover:bg-[#F6F4EF] cursor-pointer'
                        : 'text-stone-700 hover:bg-stone-100 cursor-pointer'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            {/* 하단 오늘로 바로가기 버튼 */}
            <div className="pt-2 border-t border-stone-100 flex justify-between items-center">
              <span className="text-[11px] text-stone-400">
                {isNovPreviewWindow
                  ? '11월 동안은 12월 말일까지 확인할 수 있습니다'
                  : '오늘 이후 날짜는 열리지 않습니다'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  router.push('/');
                }}
                className="text-xs font-semibold text-[#24332C] hover:underline cursor-pointer"
              >
                오늘 날짜로 이동
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}