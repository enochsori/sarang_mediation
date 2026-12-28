'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Cloud, CloudOff, RefreshCw } from 'lucide-react';
import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
import { createClient } from '@/lib/supabase/client';
import {
  COMPLETED_DATES_STORAGE_KEY, UNDERLINES_STORAGE_KEY,
  migrateLegacyCompletions, parseCompletedDates, parseUnderlines,
  type CompletedDatesMap, type UnderlinesMap, type QTNotePayload,
} from '@/lib/qtLocalStore';
import {
  emptyNote, getCloudRecords, importCloudRecords, localImportRows, readNotePayload,
  saveCloudMarks, saveCloudNote, QTNoteConflict, type CloudRecords,
} from '@/lib/qtCloudStore';
import type { Language } from '@/types/qt';
import { canToggleQTCompletion } from '@/lib/date-policy';

type Records = {
  mode: 'checking' | 'guest' | 'cloud';
  accountId: string | null;
  accountName: string;
  ready: boolean;
  busy: boolean;
  completions: CompletedDatesMap;
  underlines: UnderlinesMap;
  note: QTNotePayload;
  noteRevision: number | null;
  saveNote: (note: QTNotePayload, expected: number | null) => Promise<void>;
  toggleComplete: (date: string) => Promise<void>;
  toggleUnderline: (verse: string) => Promise<void>;
  clearUnderlines: (verses: string[]) => Promise<void>;
};

type ProviderProps = {
  date: string;
  language: Language;
  isNight: boolean;
  children: ReactNode;
};

const unavailable = async () => { throw new Error('QT records not ready'); };
const EMPTY_RECORDS: Records = {
  mode: 'checking', accountId: null, accountName: '', ready: false, busy: false,
  completions: {}, underlines: {}, note: emptyNote, noteRevision: null,
  saveNote: unavailable, toggleComplete: unavailable,
  toggleUnderline: unavailable, clearUnderlines: unavailable,
};

const QTRecordsContext = createContext<Records>(EMPTY_RECORDS);
export function useQTRecords() { return useContext(QTRecordsContext); }

const labels = {
  ko: {
    checking: '계정을 확인하는 중…',
    guest: '이 기기에만 기록 저장 · 로그인하면 동기화할 수 있어요.',
    synced: '내 계정에 기록 동기화',
    syncing: '기록 동기화 중…',
    failed: '동기화하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.',
    refresh: '새로고침',
    importTitle: '이 기기의 기존 묵상 기록 가져오기',
    importBody: '비로그인 상태에서 저장한 본인의 기록만 가져오세요. 계정에 이미 있는 기록은 변경하지 않습니다.',
    importCount: (n: number) => `가져올 수 있는 기록 ${n}개`,
    importAction: '내 계정으로 가져오기',
    later: '나중에',
    importDone: (n: number, skipped: number) => `${n}개 가져옴 · 기존 기록 ${skipped}개 유지`,
    importError: '가져오기를 완료하지 못했습니다. 기기의 기존 기록은 그대로이며 다시 시도할 수 있습니다.',
  },
  en: {
    checking: 'Checking your account…',
    guest: 'Records are saved on this device only. Sign in to sync.',
    synced: 'Records synced to your account',
    syncing: 'Syncing your records…',
    failed: 'Could not sync. Check your internet connection and try again.',
    refresh: 'Refresh',
    importTitle: 'Import records from this device',
    importBody: 'Import only your own records saved as a guest. Existing account records will not be changed.',
    importCount: (n: number) => `${n} records available to import`,
    importAction: 'Import into my account',
    later: 'Later',
    importDone: (n: number, skipped: number) => `${n} imported · ${skipped} existing records kept`,
    importError: 'Import did not finish. Device records are unchanged; you can try again.',
  },
  fr: {
    checking: 'Vérification de votre compte…',
    guest: 'Les notes restent sur cet appareil. Connectez-vous pour les synchroniser.',
    synced: 'Données synchronisées avec votre compte',
    syncing: 'Synchronisation en cours…',
    failed: 'Échec de la synchronisation. Vérifiez votre connexion et réessayez.',
    refresh: 'Actualiser',
    importTitle: 'Importer les notes de cet appareil',
    importBody: 'Importez uniquement vos propres données enregistrées sans connexion. Les données du compte ne seront pas modifiées.',
    importCount: (n: number) => `${n} éléments à importer`,
    importAction: 'Importer dans mon compte',
    later: 'Plus tard',
    importDone: (n: number, skipped: number) => `${n} importés · ${skipped} existants conservés`,
    importError: 'Importation incomplète. Les données de cet appareil sont intactes ; réessayez.',
  },
};

function readGuestNote(raw: string) {
  try { return readNotePayload(JSON.parse(raw || '{}')); } catch { return emptyNote; }
}

function GuestRecords({ date, language, isNight, children }: ProviderProps) {
  const [completedRaw, writeCompleted] = useLocalStorageValue(COMPLETED_DATES_STORAGE_KEY, '{}');
  const [underlinesRaw, writeUnderlines] = useLocalStorageValue(UNDERLINES_STORAGE_KEY, '{}');
  const [noteRaw, writeNote] = useLocalStorageValue('qt-note-' + date, '');
  useEffect(() => {
    try { migrateLegacyCompletions(writeCompleted); } catch { /* Retry on next load. */ }
  }, [writeCompleted]);
  const completions = useMemo(() => parseCompletedDates(completedRaw), [completedRaw]);
  const underlines = useMemo(() => parseUnderlines(underlinesRaw), [underlinesRaw]);
  const note = useMemo(() => readGuestNote(noteRaw), [noteRaw]);
  const value: Records = {
    mode: 'guest', accountId: null, accountName: '', ready: true, busy: false,
    completions, underlines, note, noteRevision: null,
    saveNote: async payload => { writeNote(JSON.stringify(payload)); },
    toggleComplete: async target => {
      if (!canToggleQTCompletion(target)) throw new Error('Completion is only available today');
      const next = parseCompletedDates(localStorage.getItem(COMPLETED_DATES_STORAGE_KEY) || '');
      if (next[target]) delete next[target];
      else next[target] = { completedAt: new Date().toISOString(), source: 'manual' };
      writeCompleted(JSON.stringify(next));
    },
    toggleUnderline: async verse => {
      const next = parseUnderlines(localStorage.getItem(UNDERLINES_STORAGE_KEY) || '');
      if (next[verse]) delete next[verse];
      else next[verse] = { color: 'gold', updatedAt: new Date().toISOString() };
      writeUnderlines(JSON.stringify(next));
    },
    clearUnderlines: async verses => {
      const next = parseUnderlines(localStorage.getItem(UNDERLINES_STORAGE_KEY) || '');
      for (const verse of verses) delete next[verse];
      writeUnderlines(JSON.stringify(next));
    },
  };
  return (
    <QTRecordsContext.Provider value={value}>
      <p className={`mb-3 text-xs ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>{labels[language].guest}</p>
      {children}
    </QTRecordsContext.Provider>
  );
}

function CloudRecordsView({ userId, accountName, date, language, isNight, children }: ProviderProps & { userId: string; accountName: string }) {
  const t = labels[language];
  const [data, setData] = useState<CloudRecords | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [importCount, setImportCount] = useState(0);
  const [importOpen, setImportOpen] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number } | null>(null);
  const [importFailed, setImportFailed] = useState(false);

  // Serialize reads and writes. The generation guard ignores old responses after
  // logout, account switch or date navigation (also safe on Strict Mode remounts).
  const gate = useRef({ active: false, running: false, generation: 0, lastRead: 0 });
  const begin = useCallback(() => {
    const g = gate.current;
    if (!g.active || g.running) return null;
    g.running = true;
    const token = ++g.generation;
    setBusy(true);
    setFailed(false);
    return token;
  }, []);
  const current = useCallback((token: number) => {
    const g = gate.current;
    return g.active && g.generation === token;
  }, []);
  const end = useCallback((token: number) => {
    if (!current(token)) return;
    gate.current.running = false;
    setBusy(false);
  }, [current]);

  const refresh = useCallback(async () => {
    const token = begin();
    if (token === null) return;
    try {
      const next = await getCloudRecords(userId, date);
      if (!current(token)) return;
      setData(next);
      gate.current.lastRead = Date.now();
    } catch {
      if (current(token)) setFailed(true);
    } finally {
      end(token);
    }
  }, [begin, current, date, end, userId]);

  useEffect(() => {
    const mountedGate = gate.current;
    mountedGate.active = true;
    let alive = true;
    // The initial load is asynchronous; never perform auth or DB requests inside
    // an onAuthStateChange callback or synchronously set state inside an effect.
    void Promise.resolve().then(() => {
      if (!alive) return;
      void refresh();
      try {
        const rows = localImportRows();
        setImportCount(rows.length);
        const marker = 'qt-legacy-import:' + userId;
        const alreadyHandled = localStorage.getItem(marker) || sessionStorage.getItem(marker);
        setImportOpen(rows.length > 0 && !alreadyHandled);
      } catch { /* Storage may be unavailable, but cloud sync still works. */ }
    });
    const onFocus = () => {
      if (!document.hidden && Date.now() - gate.current.lastRead > 15000) void refresh();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      alive = false;
      mountedGate.active = false;
      mountedGate.running = false;
      mountedGate.generation++;
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [refresh, userId]);

  async function mutate(operation: () => Promise<(previous: CloudRecords) => CloudRecords>) {
    if (!data || failed) throw new Error('QT records not ready');
    const token = begin();
    if (token === null) throw new Error('QT records busy');
    try {
      const apply = await operation();
      if (!current(token)) throw new Error('QT records context changed');
      setData(previous => previous ? apply(previous) : previous);
    } catch (error) {
      if (current(token)) {
        if (error instanceof QTNoteConflict) {
          // Refresh the DB revision but keep the caller's unsaved draft.
          try {
            const latest = await getCloudRecords(userId, date);
            if (current(token)) setData(latest);
          } catch { if (current(token)) setFailed(true); }
        } else setFailed(true);
      }
      throw error;
    } finally { end(token); }
  }

  const value: Records = {
    mode: 'cloud', accountId: userId, accountName, ready: data !== null && !failed, busy,
    completions: data?.completions ?? {},
    underlines: data?.underlines ?? {},
    note: data?.note ?? emptyNote,
    noteRevision: data?.noteRevision ?? null,
    saveNote: (payload, expected) => mutate(async () => {
      const row = await saveCloudNote(userId, date, payload, expected);
      return previous => ({ ...previous, note: readNotePayload(row.payload), noteRevision: row.revision });
    }),
    toggleComplete: async target => {
      if (!canToggleQTCompletion(target)) throw new Error('Completion is only available today');
      await mutate(async () => {
        const payload = data?.completions[target] ? null : { completedAt: new Date().toISOString(), source: 'manual' as const };
        await saveCloudMarks(userId, [{ record_key: 'completion:' + target, payload }]);
        return previous => {
          const completions = { ...previous.completions };
          if (payload) completions[target] = payload;
          else delete completions[target];
          return { ...previous, completions };
        };
      });
    },
    toggleUnderline: verse => mutate(async () => {
      const payload = data?.underlines[verse] ? null : { color: 'gold' as const, updatedAt: new Date().toISOString() };
      await saveCloudMarks(userId, [{ record_key: 'underline:' + verse, payload }]);
      return previous => {
        const underlines = { ...previous.underlines };
        if (payload) underlines[verse] = payload;
        else delete underlines[verse];
        return { ...previous, underlines };
      };
    }),
    clearUnderlines: verses => mutate(async () => {
      await saveCloudMarks(userId, [...new Set(verses)].map(verse => ({ record_key: 'underline:' + verse, payload: null })));
      return previous => {
        const underlines = { ...previous.underlines };
        for (const verse of verses) delete underlines[verse];
        return { ...previous, underlines };
      };
    }),
  };

  async function importRecords() {
    if (!data || failed) return;
    const token = begin();
    if (token === null) return;
    setImportFailed(false);
    setImportResult(null);
    try {
      // Read again at consent time; all existing DB rows take precedence.
      const rows = localImportRows();
      const result = await importCloudRecords(userId, rows);
      const next = await getCloudRecords(userId, date);
      if (!current(token)) return;
      setData(next);
      setImportResult(result);
      setImportOpen(false);
      try { localStorage.setItem('qt-legacy-import:' + userId, 'done'); } catch {}
    } catch {
      if (current(token)) {
        setImportFailed(true);
        // Some batches may already be imported; retry is safe.
        try {
          const next = await getCloudRecords(userId, date);
          if (current(token)) setData(next);
        } catch { if (current(token)) setFailed(true); }
      }
    } finally { end(token); }
  }

  function deferImport() {
    setImportOpen(false);
    try { sessionStorage.setItem('qt-legacy-import:' + userId, 'later'); } catch {}
  }

  const card = isNight ? 'bg-[#28303A] border-[#3A4452] text-slate-100' : 'bg-white border-slate-200 text-slate-800';
  const accent = isNight ? 'bg-[#D4AF37] text-[#1A1F26]' : 'bg-[#1E3A5F] text-white';
  return (
    <QTRecordsContext.Provider value={value}>
      <div className="mb-3 space-y-2">
        <div className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${card}`}>
          <div className="flex min-w-0 items-center gap-2" role="status">
            {failed ? <CloudOff size={16} className="shrink-0 text-red-500" /> : <Cloud size={16} className="shrink-0 text-emerald-500" />}
            <span>{failed ? t.failed : busy || !data ? t.syncing : t.synced}</span>
          </div>
          <button type="button" disabled={busy} onClick={() => void refresh()} className="inline-flex shrink-0 items-center gap-1 font-semibold underline disabled:opacity-50 cursor-pointer">
            <RefreshCw size={13} className={busy ? 'animate-spin' : ''} />{t.refresh}
          </button>
        </div>
        {importCount > 0 && !importOpen && !importResult && (
          <button type="button" className="text-xs font-semibold underline cursor-pointer" onClick={() => setImportOpen(true)}>{t.importTitle}</button>
        )}
        {importOpen && (
          <section className={`rounded-xl border p-4 space-y-3 ${card}`}>
            <h3 className="text-sm font-bold">{t.importTitle}</h3>
            <p className="text-xs leading-relaxed opacity-85">{t.importBody}</p>
            <p className="text-xs font-semibold">{t.importCount(importCount)}</p>
            {importFailed && <p role="alert" className="text-xs text-red-500">{t.importError}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!data || failed || busy} onClick={() => void importRecords()} className={`rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer ${accent}`}>{t.importAction}</button>
              <button type="button" disabled={busy} onClick={deferImport} className="rounded-lg border border-current/20 px-3 py-2 text-xs cursor-pointer">{t.later}</button>
            </div>
          </section>
        )}
        {importResult && <p role="status" className="text-xs font-semibold">{t.importDone(importResult.imported, importResult.skipped)}</p>}
      </div>
      {children}
    </QTRecordsContext.Provider>
  );
}

export default function QTRecordsProvider(props: ProviderProps) {
  const [account, setAccount] = useState<{ id: string | null; name: string } | null>(null);
  useEffect(() => {
    let active = true;
    const client = createClient();
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      if (active) {
        const id = session?.user?.id ?? null;
        // The signup form stores the member's name in full_name. Reuse the
        // existing auth event (including USER_UPDATED); no extra DB request.
        const fullName = session?.user?.user_metadata?.full_name;
        const legacyName = session?.user?.user_metadata?.name;
        const name = id
          ? (typeof fullName === 'string' ? fullName.trim() : '') ||
            (typeof legacyName === 'string' ? legacyName.trim() : '')
          : '';
        setAccount(previous =>
          previous && previous.id === id && previous.name === name
            ? previous
            : { id, name }
        );
      }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  // Never render the guest's record values while the identity is unresolved.
  if (!account) return (
    <QTRecordsContext.Provider value={EMPTY_RECORDS}>
      <p role="status" className="mb-3 text-xs opacity-70">{labels[props.language].checking}</p>
      {props.children}
    </QTRecordsContext.Provider>
  );
  if (!account.id) return <GuestRecords key="guest" {...props} />;
  return <CloudRecordsView key={account.id + ':' + props.date} userId={account.id} accountName={account.name} {...props} />;
}
