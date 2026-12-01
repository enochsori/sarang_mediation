import { Suspense } from 'react';
import { connection } from 'next/server';
import { supabase } from '@/lib/supabase';
import { DailyQT, Language, MeditationTranslation } from '@/types/qt';
import { PlanItem } from '@/components/ReadingPlanCalendar';
import ThemeQTClient from '@/components/ThemeQTClient';

export const instant = false;

function getTodayDateString() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getMaxSelectableDate(todayStr: string): string {
  const [yStr, mStr] = todayStr.split('-');
  const year = Number(yStr);
  const month = Number(mStr);

  if (month === 11) {
    return `${year}-12-31`;
  }

  return todayStr;
}

function isValidYMD(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

function shiftDate(dateStr: string, days: number) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().split('T')[0];
}

function getYoutubeUrl(praiseSong: string) {
  const trimmed = praiseSong.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const primarySong = trimmed.split('/')[0].trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(primarySong)}`;
}

async function QTContent({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const todayStr = getTodayDateString();
  const maxDateStr = getMaxSelectableDate(todayStr);

  const requestedDate = params.date && isValidYMD(params.date) ? params.date : null;
  const targetDate =
    requestedDate && requestedDate <= maxDateStr ? requestedDate : todayStr;

  const [year, month] = targetDate.split('-').map(Number);
  const mm = String(month).padStart(2, '0');
  const startDate = `${year}-${mm}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${mm}-${String(lastDay).padStart(2, '0')}`;

  const [{ data: baseQt }, { data: monthPlans }] = await Promise.all([
    supabase
      .from('meditations')
      .select('*')
      .eq('publish_date', targetDate)
      .maybeSingle<DailyQT>(),
    supabase
      .from('meditations')
      .select('publish_date, book, chapter_range')
      .gte('publish_date', startDate)
      .lte('publish_date', endDate)
      .returns<PlanItem[]>(),
  ]);

  let qt: DailyQT | null = baseQt ?? null;

  if (qt) {
    const { data: translationRows } = await supabase
      .from('meditation_translations')
      .select(
        'id, meditation_id, language, title, praise_song, commentary, question_god, question_apply, prayer, theologian_quote, status'
      )
      .eq('meditation_id', qt.id)
      .eq('status', 'published')
      .returns<MeditationTranslation[]>();

    if (translationRows && translationRows.length > 0) {
      const translations: Partial<Record<Language, MeditationTranslation>> = {};
      for (const row of translationRows) {
        translations[row.language] = row;
      }
      qt = {
        ...qt,
        translations,
      };
    }
  }

  const prevDate = shiftDate(targetDate, -1);
  const nextDate = shiftDate(targetDate, 1);
  const canGoNext = nextDate <= maxDateStr;
  const youtubeUrl = qt?.praise_song ? getYoutubeUrl(qt.praise_song) : null;

  return (
    <ThemeQTClient
      qt={qt}
      targetDate={targetDate}
      todayStr={todayStr}
      prevDate={prevDate}
      nextDate={nextDate}
      canGoNext={canGoNext}
      youtubeUrl={youtubeUrl}
      initialPlans={monthPlans || []}
    />
  );
}

export default function QTPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center text-sm text-slate-400">
          오늘의 묵상을 불러오는 중...
        </div>
      }
    >
      <QTContent searchParams={searchParams} />
    </Suspense>
  );
}
