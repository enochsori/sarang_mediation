'use client';

import { useState } from 'react';
import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
import { UI_TEXT } from '@/lib/i18n';
import { Language } from '@/types/qt';
import { ThemeMode } from './ThemeQTClient';
import { PenLine, Check, Copy, CheckCircle2, BookOpen, CalendarDays } from 'lucide-react';

interface Props {
  date: string;
  title: string;
  theme?: ThemeMode;
  language?: Language;
  completed: boolean;
  onToggleComplete: () => void;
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
  onToggleComplete: () => void;
  onViewPlan: () => void;
}) {
  const [raw, write] = useLocalStorageValue(`qt-note-${date}`, '');
  let stored = { verseNote: '', actionNote: '', prayerNote: '' };
  try {
    const parsed = JSON.parse(raw || '{}');
    stored = {
      verseNote: typeof parsed?.verseNote === 'string' ? parsed.verseNote : '',
      actionNote: typeof parsed?.actionNote === 'string' ? parsed.actionNote : '',
      prayerNote: typeof parsed?.prayerNote === 'string' ? parsed.prayerNote : '',
    };
  } catch {
    /* Invalid stored data: show empty fields. */
  }
  const [verseDraft, setVerseNote] = useState<string | null>(null);
  const [actionDraft, setActionNote] = useState<string | null>(null);
  const [prayerDraft, setPrayerNote] = useState<string | null>(null);
  const prayerNote = prayerDraft ?? stored.prayerNote;
  const verseNote = verseDraft ?? stored.verseNote;
  const actionNote = actionDraft ?? stored.actionNote;
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const isNight = theme === 'night';
  const n = UI_TEXT[language].note;

  const [storageError, setStorageError] = useState(false);
  const handleSave = () => {
    try {
      write(JSON.stringify({ verseNote, actionNote, prayerNote }));
      setVerseNote(null);
      setActionNote(null);
      setPrayerNote(null);
      setStorageError(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      return true;
    } catch {
      setStorageError(true);
      return false;
    }
  };

  const handleComplete = () => {
    if (!completed && (verseDraft !== null || actionDraft !== null || prayerDraft !== null) && !handleSave()) return;
    try {
      onToggleComplete();
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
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
        {n.description}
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
            onChange={(e) => setVerseNote(e.target.value)}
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
            onChange={(e) => setActionNote(e.target.value)}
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
            onChange={(e) => setPrayerNote(e.target.value)}
            placeholder={n.prayerPlaceholder}
            className={`w-full rounded-2xl border p-3.5 text-sm focus:outline-none focus:ring-2 transition ${
              isNight
                ? 'border-slate-700/80 bg-[#11171D] text-slate-100 placeholder:text-slate-500 focus:bg-[#141C24] focus:ring-[#7CA5C4]/30 focus:border-[#7CA5C4]'
                : 'border-slate-200 bg-[#F8F9FB] text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-[#2B4C65]/20 focus:border-[#2B4C65]'
            }`}
          />
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleSave}
            className={`flex-1 flex items-center justify-center gap-1.5 font-bold py-3 px-4 rounded-2xl text-xs tracking-wide transition cursor-pointer ${
              isNight
                ? 'bg-[#9CC0DC] hover:bg-[#B2D0E8] text-[#0F1419]'
                : 'bg-[#2B4C65] hover:bg-[#1E374B] text-white'
            }`}
          >
            {saved ? <Check className="w-4 h-4" /> : null}
            {saved ? n.savedBtn : n.saveBtn}
          </button>

          <button
            type="button"
            onClick={handleCopy}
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
      <p className={`text-xs ${isNight ? 'text-slate-400' : 'text-slate-600'}`}>{n.completionHint}</p>
      {storageError && <p role="alert" className="text-sm text-red-500">{n.storageError}</p>}
      <button type="button" aria-pressed={completed} onClick={handleComplete} className={`w-full rounded-xl py-3 px-4 font-semibold text-sm inline-flex items-center justify-center gap-2 border transition cursor-pointer ${completed ? (isNight ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40' : 'bg-emerald-50 text-emerald-800 border-emerald-300') : (isNight ? 'bg-[#9CC0DC] text-[#0F1419] border-transparent' : 'bg-[#2B4C65] text-white border-transparent')}`}>
        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />{completed ? n.completionUndo : n.completionButton}
      </button>
      {completed && <button type="button" onClick={onViewPlan} className="inline-flex items-center gap-2 text-xs font-semibold underline cursor-pointer"><CalendarDays className="w-4 h-4" aria-hidden="true" />{n.completionPlan}</button>}
    </section>
    </div>
  );
}