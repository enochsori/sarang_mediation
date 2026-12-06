export type CompletionSource = 'manual' | 'note';

export interface CompletionEntry {
  completedAt: string;
  source: CompletionSource;
}

export interface UnderlineEntry {
  color: 'gold';
  updatedAt: string;
}

export interface QTNotePayload {
  verseNote: string;
  actionNote: string;
  prayerNote: string;
}

export type CompletedDatesMap = Record<string, CompletionEntry>;
export type UnderlinesMap = Record<string, UnderlineEntry>;

export const COMPLETED_DATES_STORAGE_KEY = 'qt-completed-dates';
export const UNDERLINES_STORAGE_KEY = 'qt-underlines';

export function hasAnyNoteContent(parsed: unknown): parsed is Partial<QTNotePayload> {
  if (!parsed || typeof parsed !== 'object') return false;
  const p = parsed as Partial<QTNotePayload>;
  return Boolean(
    p.verseNote?.trim() || p.actionNote?.trim() || p.prayerNote?.trim()
  );
}

export function parseCompletedDates(raw: string): CompletedDatesMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: CompletedDatesMap = {};
    for (const [date, val] of Object.entries(parsed)) {
      if (val === true) {
        result[date] = { completedAt: new Date().toISOString(), source: 'manual' };
      } else if (val && typeof val === 'object' && 'completedAt' in val) {
        const entry = val as CompletionEntry;
        result[date] = {
          completedAt: String(entry.completedAt),
          source: entry.source === 'note' ? 'note' : 'manual',
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function getLegacyNoteDates(): string[] {
  if (typeof window === 'undefined') return [];
  const dates: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (!key || !key.startsWith('qt-note-')) continue;
    const dateStr = key.slice('qt-note-'.length);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) continue;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (hasAnyNoteContent(parsed)) {
        dates.push(dateStr);
      }
    } catch {
      // ignore malformed entry
    }
  }
  return dates;
}

// Infer legacy completions only when no explicit completion store exists.
// An existing map may contain deliberate cancellations, which must be respected.
export function migrateLegacyCompletions(write?: (raw: string) => void) {
  if (typeof window === 'undefined') return;
  const storage = window.localStorage;
  if (storage.getItem(COMPLETED_DATES_STORAGE_KEY) !== null) return;
  const completions: CompletedDatesMap = {};
  for (const date of getLegacyNoteDates()) {
    completions[date] = { completedAt: new Date().toISOString(), source: 'note' };
  }
  const raw = JSON.stringify(completions);
  if (write) write(raw);
  else storage.setItem(COMPLETED_DATES_STORAGE_KEY, raw);
}

export function parseUnderlines(raw: string): UnderlinesMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: UnderlinesMap = {};
    for (const [verseKey, val] of Object.entries(parsed)) {
      if (val === true) {
        result[verseKey] = { color: 'gold', updatedAt: new Date().toISOString() };
      } else if (val && typeof val === 'object' && 'updatedAt' in val) {
        result[verseKey] = {
          color: 'gold',
          updatedAt: String((val as UnderlineEntry).updatedAt),
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

/**
 * 추후 로그인 기능 연동 시 브라우저 로컬 데이터를 한 번에 추출해
 * Supabase 테이블(qt_completions, qt_underlines, qt_notes)로 upsert할 때 사용합니다.
 */
export function exportLocalQTDataForSync() {
  if (typeof window === 'undefined') {
    return {
      completions: {} as CompletedDatesMap,
      underlines: {} as UnderlinesMap,
      notes: {} as Record<string, QTNotePayload>,
    };
  }

  migrateLegacyCompletions();
  const completions = parseCompletedDates(
    window.localStorage.getItem(COMPLETED_DATES_STORAGE_KEY) || ''
  );

  const underlines = parseUnderlines(
    window.localStorage.getItem(UNDERLINES_STORAGE_KEY) || ''
  );

  const notes: Record<string, QTNotePayload> = {};
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (!key || !key.startsWith('qt-note-')) continue;
    const dateStr = key.slice('qt-note-'.length);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) continue;
    try {
      const parsed = JSON.parse(window.localStorage.getItem(key) || '{}');
      if (hasAnyNoteContent(parsed)) {
        notes[dateStr] = {
          verseNote: typeof parsed.verseNote === 'string' ? parsed.verseNote : '',
          actionNote: typeof parsed.actionNote === 'string' ? parsed.actionNote : '',
          prayerNote: typeof parsed.prayerNote === 'string' ? parsed.prayerNote : '',
        };
      }
    } catch {
      // ignore
    }
  }

  return { completions, underlines, notes };
}