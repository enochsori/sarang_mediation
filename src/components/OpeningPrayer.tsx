'use client';

import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
import { useQTRecords } from './QTRecordsProvider';
import { UI_TEXT } from '@/lib/i18n';
import { Language } from '@/types/qt';
import { ThemeMode } from './ThemeQTClient';
import { Sparkles, Heart, BookOpen, UserCheck } from 'lucide-react';

interface Props {
  onNextTab: () => void;
  theme?: ThemeMode;
  language?: Language;
}

export default function OpeningPrayer({
  onNextTab,
  theme = 'day',
  language = 'ko',
}: Props) {
  const { mode, accountId, accountName } = useQTRecords();
  const checkingAccount = mode === 'checking';
  const hasAccountName = mode === 'cloud' && Boolean(accountName);
  // Never overwrite the guest's saved name with a signed-in member's name.
  // Older accounts with no profile name may type their own device-local fallback.
  const storageKey = mode === 'cloud' && accountId
    ? 'qt-user-name:' + accountId
    : 'qt-user-name';
  const [savedName, setSavedName] = useLocalStorageValue(storageKey, '');
  const userName = checkingAccount ? '' : hasAccountName ? accountName : savedName;
  const isNight = theme === 'night';
  const o = UI_TEXT[language].opening;

  const displayName = userName.trim() || o.defaultName;

  const declarations = [
    { label: 'A', text: o.declarations.a },
    { label: 'B', text: o.declarations.b(displayName) },
    { label: 'C', text: o.declarations.c },
  ];

  const cardClass = isNight
    ? 'bg-[#161D24] border border-slate-800/90 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)]'
    : 'bg-white border border-slate-200/70 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.03)]';

  return (
    <div className="qt-mobile-prayer space-y-5 max-md:space-y-3">
      <section className={`qt-mobile-card rounded-3xl p-6 sm:p-8 space-y-3 ${cardClass}`}>
        <span
          className={`inline-block text-[11px] font-bold tracking-wider px-3 py-1 rounded-full ${
            isNight
              ? 'text-[#9CC0DC] bg-[#1E2A36] border border-[#7CA5C4]/20'
              : 'text-[#2B4C65] bg-[#EFF4F8]'
          }`}
        >
          {o.badge}
        </span>

        <blockquote
          className={`text-lg sm:text-xl qt-desktop-quote font-bold leading-snug font-serif pt-0.5 ${
            isNight ? 'text-white' : 'text-slate-900'
          }`}
        >
          {o.quote}
        </blockquote>
      </section>

      <section className={`qt-mobile-card rounded-3xl p-6 sm:p-8 space-y-4 ${cardClass}`}>
        <h3
          className={`text-sm qt-desktop-heading font-bold flex items-center gap-2 ${
            isNight ? 'text-slate-100' : 'text-slate-900'
          }`}
        >
          <Heart className={`w-4 h-4 ${isNight ? 'text-[#7CA5C4]' : 'text-[#2B4C65]'}`} />
          {o.prayersHeading}
        </h3>

        <div className="space-y-3">
          {o.prayers.map((item) => (
            <div
              key={item.label}
              className={`flex items-start gap-3 qt-mobile-inner rounded-2xl p-4 border ${
                isNight
                  ? 'bg-[#11171D] border-slate-800/80'
                  : 'bg-[#F8F9FB] border-slate-100'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                  isNight
                    ? 'bg-[#23303E] text-[#9CC0DC] border border-[#7CA5C4]/25'
                    : 'bg-[#2B4C65] text-white'
                }`}
              >
                {item.label}
              </span>
              <p
                className={`text-sm qt-desktop-body leading-relaxed ${
                  isNight ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        className={`qt-mobile-card rounded-3xl p-6 sm:p-8 border space-y-4 ${
          isNight
            ? 'bg-[#192028] border-[#C5A67C]/20'
            : 'bg-[#F6F5F2] border-[#E6E2D8]'
        }`}
      >
        <div className="qt-mobile-name-row flex flex-wrap items-center justify-between gap-2">
          <h3
            className={`text-sm qt-desktop-heading font-bold flex items-center gap-2 ${
              isNight ? 'text-slate-100' : 'text-slate-900'
            }`}
          >
            <Sparkles
              className={`w-4 h-4 ${isNight ? 'text-[#C5A67C]' : 'text-[#9A7B56]'}`}
            />
            {o.declarationsHeading}
          </h3>

          <div
            className={`qt-mobile-name flex items-center gap-1.5 rounded-xl px-2.5 py-1 border ${
              isNight
                ? 'bg-[#11171D] border-slate-700/80'
                : 'bg-white border-slate-200/80'
            }`}
          >
            <UserCheck
              className={`w-3.5 h-3.5 ${isNight ? 'text-[#C5A67C]' : 'text-[#9A7B56]'}`}
            />
            <input
              type="text"
              aria-label={o.nameInputAria}
              value={userName}
              readOnly={checkingAccount || hasAccountName}
              onChange={(e) => {
                if (!checkingAccount && !hasAccountName) setSavedName(e.target.value);
              }}
              autoComplete="name"
              placeholder={o.namePlaceholder}
              className={`w-36 md:w-44 text-xs md:text-sm focus:outline-none bg-transparent ${
                isNight
                  ? 'text-slate-100 placeholder:text-slate-400'
                  : 'text-slate-800 placeholder:text-slate-500'
              }`}
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {declarations.map((item) => (
            <div
              key={item.label}
              className={`flex items-center gap-3 qt-mobile-inner rounded-2xl px-4 py-3.5 border ${
                isNight
                  ? 'bg-[#12181F] border-slate-800/80'
                  : 'bg-white/90 border-[#E6E2D8]/80'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                  isNight
                    ? 'bg-[#2B241B] text-[#D8BC94] border border-[#C5A67C]/30'
                    : 'bg-[#9A7B56] text-white'
                }`}
              >
                {item.label}
              </span>
              <p
                className={`text-sm qt-desktop-body font-semibold ${
                  isNight ? 'text-slate-100' : 'text-slate-800'
                }`}
              >
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className={`qt-mobile-card rounded-3xl p-6 sm:p-8 space-y-4 ${cardClass}`}>
        <h3
          className={`text-sm qt-desktop-heading font-bold flex items-center gap-2 ${
            isNight ? 'text-slate-100' : 'text-slate-900'
          }`}
        >
          <BookOpen className={`w-4 h-4 ${isNight ? 'text-[#7CA5C4]' : 'text-[#2B4C65]'}`} />
          {o.guidesHeading}
        </h3>

        <div className="qt-mobile-steps grid sm:grid-cols-3 gap-2.5">
          {o.guides.map((item) => (
            <div
              key={item.label}
              className={`qt-mobile-inner rounded-2xl p-4 border space-y-1.5 ${
                isNight
                  ? 'bg-[#11171D] border-slate-800/80'
                  : 'bg-[#F8F9FB] border-slate-200/60'
              }`}
            >
              <span
                className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-md ${
                  isNight
                    ? 'text-[#9CC0DC] bg-[#1E2A36]'
                    : 'text-[#2B4C65] bg-[#EFF4F8]'
                }`}
              >
                {o.stepPrefix} {item.label}
              </span>
              <p
                className={`text-xs qt-desktop-guide font-medium leading-relaxed ${
                  isNight ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onNextTab}
          className={`w-full sm:w-auto text-xs md:text-sm font-bold px-6 py-3.5 rounded-2xl shadow-sm transition cursor-pointer ${
            isNight
              ? 'text-[#0F1419] bg-[#9CC0DC] hover:bg-[#B2D0E8]'
              : 'text-white bg-[#2B4C65] hover:bg-[#1E374B]'
          }`}
        >
          {o.nextBtn}
        </button>
      </div>
    </div>
  );
}
