'use client';

import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
import { ThemeMode } from './ThemeQTClient';
import { Sparkles, Heart, BookOpen, UserCheck } from 'lucide-react';

interface Props {
  onNextTab: () => void;
  theme?: ThemeMode;
}

export default function OpeningPrayer({ onNextTab, theme = 'day' }: Props) {
  const [userName, setUserName] = useLocalStorageValue('qt-user-name', '');
  const isNight = theme === 'night';

  const handleNameChange = (val: string) => {
    setUserName(val);
  };

  const displayName = userName.trim() || '000';

  const prayers = [
    {
      label: 'A',
      text: '예수님, 제 안에 가득 차 있는 죄와 잘못된 생각들을 십자가의 은혜로 용서해 주세요.',
    },
    {
      label: 'B',
      text: '성령님만이 하나님의 말씀을 알려주실 수 있는 분임을 믿습니다. 저에게 말씀의 의미를 가르쳐주세요.',
    },
    {
      label: 'C',
      text: '주님, 내가 듣고 싶은 말이 아니라, 주님이 말씀하기 원하시는 것을 듣게 해주세요. 나의 마음이 주님을 앞서가지 않기 원합니다.',
    },
  ];

  const declarations = [
    { label: 'A', text: '하나님, 나는 하나님의 존귀한 자녀입니다.' },
    { label: 'B', text: `${displayName}아(야), 나는 하나님의 존귀한 자녀야.` },
    { label: 'C', text: '사단아, 나는 하나님의 존귀한 자녀다.' },
  ];

  const guides = [
    { label: 'A', text: '눈으로 본문의 흐름을 파악하며 읽기' },
    { label: 'B', text: '가장 마음에 와닿는 단어나 구절에 밑줄 그으며 읽기' },
    { label: 'C', text: '한 번 더 소리 내어 크게 읽기' },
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
          묵상을 위한 기도
        </span>

        <blockquote
          className={`text-lg sm:text-xl qt-desktop-quote font-bold leading-snug font-serif pt-0.5 ${
            isNight ? 'text-white' : 'text-slate-900'
          }`}
        >
          &ldquo;주님 말씀해 주세요. 제가 듣고 따르기 원합니다.&rdquo;
        </blockquote>
      </section>

      <section className={`qt-mobile-card rounded-3xl p-6 sm:p-8 space-y-4 ${cardClass}`}>
        <h3
          className={`text-sm qt-desktop-heading font-bold flex items-center gap-2 ${
            isNight ? 'text-slate-100' : 'text-slate-900'
          }`}
        >
          <Heart className={`w-4 h-4 ${isNight ? 'text-[#7CA5C4]' : 'text-[#2B4C65]'}`} />
          1. 마음 열기 기도
        </h3>

        <div className="space-y-3">
          {prayers.map((item) => (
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
            2. 영적 선포 (믿음의 약 먹기)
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
              aria-label="내 이름"
              value={userName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="내 이름 입력 (예: 에녹)"
              className={`w-32 md:w-40 text-xs md:text-sm focus:outline-none bg-transparent ${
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
          3. 말씀 읽기 가이드
        </h3>

        <div className="qt-mobile-steps grid sm:grid-cols-3 gap-2.5">
          {guides.map((item) => (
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
                Step {item.label}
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
          기도를 마쳤습니다. 오늘의 본문 읽기 →
        </button>
      </div>
    </div>
  );
}