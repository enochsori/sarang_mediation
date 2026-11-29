'use client';

import { useState } from 'react';
import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
import { ThemeMode } from './ThemeQTClient';
import { PenLine, Check, Copy } from 'lucide-react';

interface Props {
  date: string;
  title: string;
  theme?: ThemeMode;
}

export default function MeditationNote({ date, title, theme = 'day' }: Props) {
  return <NoteEditor key={date} date={date} title={title} theme={theme} />;
}

function NoteEditor({ date, title, theme }: Props) {
  const [raw, write] = useLocalStorageValue(`qt-note-${date}`, '');
  let stored = { verseNote: '', actionNote: '' };
  try {
    const parsed = JSON.parse(raw || '{}');
    stored = { verseNote: typeof parsed?.verseNote === 'string' ? parsed.verseNote : '', actionNote: typeof parsed?.actionNote === 'string' ? parsed.actionNote : '' };
  } catch { /* Invalid stored data: show empty fields. */ }
  const [verseDraft, setVerseNote] = useState<string | null>(null);
  const [actionDraft, setActionNote] = useState<string | null>(null);
  const verseNote = verseDraft ?? stored.verseNote;
  const actionNote = actionDraft ?? stored.actionNote;
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const isNight = theme === 'night';

  const handleSave = () => {
    write(JSON.stringify({ verseNote, actionNote }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleCopy = () => {
    const shareText = `[사랑교회 매일묵상 나눔 - ${date}]\n📖 ${title}\n\n📌 마음에 남는 구절 & 깨달음:\n${verseNote || '(기록 없음)'}\n\n🌱 오늘 나의 순종 결단:\n${actionNote || '(기록 없음)'}`;
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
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
          나의 묵상 기록 & 결단
        </h2>
      </div>
      <p
        className={`text-xs mb-5 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}
      >
        작성하신 내용은 현재 기기에 안전하게 저장되며, 복사해 소그룹에 나눌 수 있습니다.
      </p>

      <div className="space-y-4">
        <div>
          <label
            className={`block text-xs font-semibold mb-2 ${
              isNight ? 'text-slate-300' : 'text-slate-700'
            }`}
          >
            마음에 남는 한 구절 & 깨달음
          </label>
          <textarea
            rows={3}
            value={verseNote}
            onChange={(e) => setVerseNote(e.target.value)}
            placeholder="오늘 본문 중 가장 마음에 와닿은 구절과 주신 마음을 적어보세요."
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
            오늘 나의 구체적 순종 결단
          </label>
          <textarea
            rows={2}
            value={actionNote}
            onChange={(e) => setActionNote(e.target.value)}
            placeholder="가정과 일터에서 오늘 바로 실천할 한 가지 순종을 적어보세요."
            className={`w-full rounded-2xl border p-3.5 text-sm focus:outline-none focus:ring-2 transition ${
              isNight
                ? 'border-slate-700/80 bg-[#11171D] text-slate-100 placeholder:text-slate-500 focus:bg-[#141C24] focus:ring-[#7CA5C4]/30 focus:border-[#7CA5C4]'
                : 'border-slate-200 bg-[#F8F9FB] text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-[#2B4C65]/20 focus:border-[#2B4C65]'
            }`}
          />
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            onClick={handleSave}
            className={`flex-1 flex items-center justify-center gap-1.5 font-bold py-3 px-4 rounded-2xl text-xs tracking-wide transition cursor-pointer ${
              isNight
                ? 'bg-[#9CC0DC] hover:bg-[#B2D0E8] text-[#0F1419]'
                : 'bg-[#2B4C65] hover:bg-[#1E374B] text-white'
            }`}
          >
            {saved ? <Check className="w-4 h-4" /> : null}
            {saved ? '저장 완료' : '내 기기에 저장'}
          </button>

          <button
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
            {copied ? '복사됨' : '나눔용 복사'}
          </button>
        </div>
      </div>
    </section>
  );
}