'use client';

import { useState, useSyncExternalStore } from 'react';
import { canToggleQTCompletion } from '@/lib/date-policy';
import { useQTRecords } from './QTRecordsProvider';
import { QTNoteConflict } from '@/lib/qtCloudStore';
import type { QTNotePayload } from '@/lib/qtLocalStore';
import { UI_TEXT } from '@/lib/i18n';
import { Language } from '@/types/qt';
import { ThemeMode } from './ThemeQTClient';
import { PenLine, Check, Copy, CheckCircle2, BookOpen, CalendarDays } from 'lucide-react';

// Keep a PWA left open overnight up to date. The boolean snapshot only changes
// at the Montreal date boundary, and focus/visibility also refresh it.
function subscribeToCompletionDay(onChange: () => void) {
  const timer = window.setInterval(onChange, 1000);
  window.addEventListener('focus', onChange);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener('focus', onChange);
    document.removeEventListener('visibilitychange', onChange);
  };
}

interface Props {
  date: string;
  title: string;
  theme?: ThemeMode;
  language?: Language;
  completed: boolean;
  onToggleComplete: () => Promise<void>;
  onViewPlan: () => void;
}

export default function MeditationNote({
  date,
  title,
  theme = 'day',
  language = 'ko',
  completed,
  onToggleComplete,
  onViewPlan,
}: Props) {
  return (
    <NoteEditor
      key={date}
      date={date}
      title={title}
      theme={theme}
      language={language}
      completed={completed}
      onToggleComplete={onToggleComplete}
      onViewPlan={onViewPlan}
    />
  );
}

function NoteEditor({
  date,
  title,
  theme,
  language,
  completed,
  onToggleComplete,
  onViewPlan,
}: {
  date: string;
  title: string;
  theme: ThemeMode;
  language: Language;
  completed: boolean;
  onToggleComplete: () => Promise<void>;
  onViewPlan: () => void;
}) {
  const records = useQTRecords();
  const canComplete = useSyncExternalStore(
    subscribeToCompletionDay,
    () => canToggleQTCompletion(date),
    () => false,
  );
  const [draft, setDraft] = useState<{ payload: QTNotePayload; revision: number | null } | null>(null);
  const { verseNote, actionNote, prayerNote } = draft?.payload ?? records.note;
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [conflict, setConflict] = useState(false);
  const isNight = theme === 'night';
  const n = UI_TEXT[language].note;
  const cloudText = {
    ko: {
      description: '작성하신 내용은 내 계정에 저장되며, 다른 기기에서도 확인하고 소그룹에 나눌 수 있습니다.',
      save: '내 계정에 저장',
      saved: '계정에 저장 완료',
      error: '계정에 저장하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.',
      checking: '계정 확인 중…',
      saving: '저장 중…',
    },
    en: {
      description: 'Your notes are saved to your account. Access them on other devices or copy them to share with your small group.',
      save: 'Save to Account',
      saved: 'Saved to Account',
      error: 'Could not save to your account. Check your connection and try again.',
      checking: 'Checking account…',
      saving: 'Saving…',
    },
    fr: {
      description: 'Vos notes sont enregistrées dans votre compte. Retrouvez-les sur vos autres appareils ou copiez-les pour les partager.',
      save: 'Enregistrer dans mon compte',
      saved: 'Enregistré dans mon compte',
      error: 'Impossible d’enregistrer dans votre compte. Vérifiez votre connexion et réessayez.',
      checking: 'Vérification du compte…',
      saving: 'Enregistrement…',
    },
  }[language];
  const isCloud = records.mode === 'cloud';
  const isChecking = records.mode === 'checking';
  const noteDescription = isChecking ? cloudText.checking : isCloud ? cloudText.description : n.description;
  const saveLabel = isChecking ? cloudText.checking : isCloud ? cloudText.save : language === 'fr' ? 'Enregistrer sur cet appareil' : n.saveBtn;
  const savedLabel = isCloud ? cloudText.saved : n.savedBtn;
  const errorLabel = isCloud ? cloudText.error : n.storageError;

  const blocked = !records.ready || records.busy || saving;
  const completionDateHint = {
    ko: '묵상 완료 및 완료 취소는 당일에만 가능합니다.',
    en: 'You can mark or undo completion only on the scheduled day.',
    fr: 'La validation et son annulation sont possibles uniquement le jour prévu.',
  }[language];
  const conflictText = {
    ko: {
      message: '다른 기기에서 이 날짜의 기록이 변경되었습니다. 작성 중인 내용은 유지했습니다. 복사하거나, 원하는 기록을 선택해 주세요.',
      latest: '최신 기록 사용',
      overwrite: '내 작성 내용으로 저장',
    },
    en: {
      message: 'This note changed on another device. Your draft is still here. Copy it or choose which version to keep.',
      latest: 'Use latest note',
      overwrite: 'Keep my draft',
    },
    fr: {
      message: 'Cette note a été modifiée sur un autre appareil. Votre brouillon est intact. Copiez-le ou choisissez une version.',
      latest: 'Utiliser la note récente',
      overwrite: 'Conserver mon brouillon',
    },
  }[language];

  const edit = (field: keyof QTNotePayload, value: string) => {
    setSaved(false);
    setDraft(previous => ({
      payload: { ...(previous?.payload ?? records.note), [field]: value },
      revision: previous ? previous.revision : records.noteRevision,
    }));
  };

  const saveDraft = async (overwrite = false) => {
    setSaved(false);
    const payload = draft?.payload ?? records.note;
    const expected = overwrite ? records.noteRevision : draft ? draft.revision : records.noteRevision;
    try {
      await records.saveNote(payload, expected);
      setDraft(null);
      setStorageError(false);
      setConflict(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      return true;
    } catch (error) {
      if (error instanceof QTNoteConflict) {
        setDraft(previous => previous ?? { payload, revision: expected });
        setConflict(true);
        setStorageError(false);
      } else setStorageError(true);
      return false;
    }
  };

  const handleSave = async (overwrite = false) => {
    if (blocked) return;
    setSaving(true);
    try { await saveDraft(overwrite); }
    finally { setSaving(false); }
  };

  const handleComplete = async () => {
    if (blocked || conflict || !canToggleQTCompletion(date)) return;
    setSaving(true);
    try {
      if (!completed && draft && !(await saveDraft())) return;
      if (!canToggleQTCompletion(date)) return;
      await onToggleComplete();
      setStorageError(false);
    } catch {
      setStorageError(true);
    } finally { setSaving(false); }
  };

  const handleCopy = async () => {
    const shareText = [
      n.shareHeader(date),
      `📖 ${title}`,
      '',
      `📌 ${n.shareVerseLabel}`,
      verseNote || n.emptyNote,
      '',
      `🌱 ${n.shareActionLabel}`,
      actionNote || n.emptyNote,
      '',
      `🙏 ${n.sharePrayerLabel}`,
      prayerNote || n.emptyNote,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      setCopied(false);
      window.alert(
        {
          ko: '복사하지 못했습니다. 다시 시도해주세요.',
          en: 'Copy failed. Please try again.',
          fr: 'La copie a échoué. Réessayez.',
        }[language]
      );
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5">
    <section
      className={`qt-mobile-card rounded-3xl p-7 border ${
        isNight
          ? 'bg-[#161D24] border-slate-800/90 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)]'
          : 'bg-white border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.03)]'
      }`}
    >
      <div className="flex items-center gap-2 mb-1.5">
        <PenLine
          className={`w-4 h-4 ${isNight ? 'text-[#9CC0DC]' : 'text-[#2B4C65]'}`}
        />
        <h2
          className={`text-sm font-bold ${
            isNight ? 'text-slate-100' : 'text-slate-900'
          }`}
        >
          {n.heading}
        </h2>
      </div>
      <p
        className={`text-xs mb-5 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}
      >
        {noteDescription}
      </p>

      <div className="space-y-4">
        <div>
          <label
            className={`block text-xs font-semibold mb-2 ${
              isNight ? 'text-slate-300' : 'text-slate-700'
            }`}
          >
            {n.verseLabel}
          </label>
          <textarea
            rows={3}
            value={verseNote}
            onChange={(e) => edit('verseNote', e.target.value)}
            disabled={blocked}
            placeholder={n.versePlaceholder}
            className={`w-full rounded-2xl border p-3.5 text-sm focus:outline-none focus:ring-2 transition ${
              isNight
                ? 'border-slate-700/80 bg-[#11171D] text-slate-100 placeholder:text-slate-500 focus:bg-[#141C24] focus:ring-[#7CA5C4]/30 focus:border-[#7CA5C4]'
                : 'border-slate-200 bg-[#F8F9FB] text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-[#2B4C65]/20 focus:border-[#2B4C65]'
            }`}
          />
        </div>

        <div>
          <label
            className={`block text-xs font-semibold mb-2 ${
              isNight ? 'text-slate-300' : 'text-slate-700'
            }`}
          >
            {n.actionLabel}
          </label>
          <textarea
            rows={2}
            value={actionNote}
            onChange={(e) => edit('actionNote', e.target.value)}
            disabled={blocked}
            placeholder={n.actionPlaceholder}
            className={`w-full rounded-2xl border p-3.5 text-sm focus:outline-none focus:ring-2 transition ${
              isNight
                ? 'border-slate-700/80 bg-[#11171D] text-slate-100 placeholder:text-slate-500 focus:bg-[#141C24] focus:ring-[#7CA5C4]/30 focus:border-[#7CA5C4]'
                : 'border-slate-200 bg-[#F8F9FB] text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-[#2B4C65]/20 focus:border-[#2B4C65]'
            }`}
          />
        </div>

        <div>
          <label
            htmlFor="qt-prayer-note"
            className={`block text-xs font-semibold mb-2 ${
              isNight ? 'text-slate-300' : 'text-slate-700'
            }`}
          >
            {n.prayerLabel}
          </label>
          <textarea
            id="qt-prayer-note"
            rows={4}
            value={prayerNote}
            onChange={(e) => edit('prayerNote', e.target.value)}
            disabled={blocked}
            placeholder={n.prayerPlaceholder}
            className={`w-full rounded-2xl border p-3.5 text-sm focus:outline-none focus:ring-2 transition ${
              isNight
                ? 'border-slate-700/80 bg-[#11171D] text-slate-100 placeholder:text-slate-500 focus:bg-[#141C24] focus:ring-[#7CA5C4]/30 focus:border-[#7CA5C4]'
                : 'border-slate-200 bg-[#F8F9FB] text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-[#2B4C65]/20 focus:border-[#2B4C65]'
            }`}
          />
        </div>

        {conflict && (
          <div role="alert" className="space-y-2 rounded-xl border border-amber-500/50 p-3 text-xs">
            <p>{conflictText.message}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={blocked} onClick={() => { setDraft(null); setConflict(false); setStorageError(false); }} className="rounded-lg border border-current/30 px-3 py-2 font-semibold cursor-pointer">{conflictText.latest}</button>
              <button type="button" disabled={blocked} onClick={() => void handleSave(true)} className="rounded-lg border border-current/30 px-3 py-2 font-semibold cursor-pointer">{conflictText.overwrite}</button>
            </div>
          </div>
        )}
        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={blocked || conflict}
            className={`flex-1 flex items-center justify-center gap-1.5 font-bold py-3 px-4 rounded-2xl text-xs tracking-wide transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isNight
                ? 'bg-[#9CC0DC] hover:bg-[#B2D0E8] text-[#0F1419]'
                : 'bg-[#2B4C65] hover:bg-[#1E374B] text-white'
            }`}
          >
            {saved ? <Check className="w-4 h-4" /> : null}
            {saving ? cloudText.saving : saved ? savedLabel : saveLabel}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!records.ready && !draft}
            className={`flex items-center justify-center gap-1.5 font-medium py-3 px-4 rounded-2xl text-xs tracking-wide border transition cursor-pointer ${
              isNight
                ? 'bg-[#1E2A36] hover:bg-[#263544] text-slate-200 border-slate-700/80'
                : 'bg-[#F6F5F2] hover:bg-[#ECE8E0] text-slate-800 border-slate-200/80'
            }`}
          >
            {copied ? (
              <Check
                className={`w-4 h-4 ${isNight ? 'text-[#9CC0DC]' : 'text-[#2B4C65]'}`}
              />
            ) : (
              <Copy
                className={`w-4 h-4 ${isNight ? 'text-slate-400' : 'text-slate-600'}`}
              />
            )}
            {copied ? n.copiedBtn : n.copyBtn}
          </button>
        </div>
      </div>
    </section>
    <section className={`flex flex-col items-center gap-3 px-3 py-5 text-center ${isNight ? 'text-slate-100' : 'text-slate-900'}`}>
      {completed ? <CheckCircle2 className="w-8 h-8 text-emerald-500" /> : <BookOpen className={`w-8 h-8 ${isNight ? 'text-[#9CC0DC]' : 'text-[#2B4C65]'}`} />}
      <h2 className="text-base font-bold">{completed ? n.completionDone : n.completionHeading}</h2>
      <p className={`text-xs ${isNight ? 'text-slate-400' : 'text-slate-600'}`}>{canComplete ? n.completionHint : completionDateHint}</p>
      {storageError && <p role="alert" className="text-sm text-red-500">{errorLabel}</p>}
      <button type="button" aria-pressed={completed} onClick={handleComplete} disabled={blocked || conflict || !canComplete} className={`w-full rounded-xl py-3 px-4 font-semibold text-sm inline-flex items-center justify-center gap-2 border transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${completed ? (isNight ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40' : 'bg-emerald-50 text-emerald-800 border-emerald-300') : (isNight ? 'bg-[#9CC0DC] text-[#0F1419] border-transparent' : 'bg-[#2B4C65] text-white border-transparent')}`}>
        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />{completed ? (canComplete ? n.completionUndo : n.completionDone) : n.completionButton}
      </button>
      {completed && <button type="button" onClick={onViewPlan} className="inline-flex items-center gap-2 text-xs font-semibold underline cursor-pointer"><CalendarDays className="w-4 h-4" aria-hidden="true" />{n.completionPlan}</button>}
    </section>
    </div>
  );
}
