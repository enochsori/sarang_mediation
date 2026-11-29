'use client';

import { useState } from 'react';
import { ThemeMode } from './ThemeQTClient';
import { MessageCircleQuestion, ChevronDown } from 'lucide-react';

interface Props {
  questionGod: string;
  questionApply: string;
  theme?: ThemeMode;
}

export default function MeditationGuide({
  questionGod,
  questionApply,
  theme = 'day',
}: Props) {
  const [openQ1, setOpenQ1] = useState(false);
  const [openQ2, setOpenQ2] = useState(false);
  const isNight = theme === 'night';

  return (
    <section
      className={`qt-mobile-card rounded-3xl p-7 border space-y-3.5 ${
        isNight
          ? 'bg-[#161D24] border-slate-800/90 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)]'
          : 'bg-white border-slate-200/70 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.03)]'
      }`}
    >
      <div className="flex items-center justify-between mb-1">
        <h3
          className={`text-sm qt-desktop-heading font-bold flex items-center gap-2 ${
            isNight ? 'text-slate-100' : 'text-slate-900'
          }`}
        >
          <MessageCircleQuestion
            className={`w-4 h-4 ${isNight ? 'text-[#7CA5C4]' : 'text-[#2B4C65]'}`}
          />
          묵상과 나눔 가이드
        </h3>
        <span
          className={`text-[11px] md:text-xs ${isNight ? 'text-slate-400' : 'text-slate-600'}`}
        >
          질문을 눌러 묵상 포인트 보기
        </span>
      </div>

      <div
        className={`rounded-2xl border overflow-hidden transition ${
          isNight ? 'bg-[#11171D] border-slate-800' : 'bg-[#F6F5F2] border-[#E6E2D8]'
        }`}
      >
        <button
          type="button"
          onClick={() => setOpenQ1(!openQ1)}
          aria-expanded={openQ1}
          className={`qt-mobile-question w-full p-5 flex items-center justify-between text-left cursor-pointer transition ${
            isNight ? 'hover:bg-[#172029]' : 'hover:bg-[#EFECE6]/70'
          }`}
        >
          <span
            className={`text-[13.5px] md:text-base font-bold tracking-wide ${
              isNight ? 'text-[#C5A67C]' : 'text-[#8C6D4F]'
            }`}
          >
            Q1. 하나님은 어떤 분이신가요?
          </span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
              isNight ? 'text-[#C5A67C]' : 'text-[#8C6D4F]'
            } ${openQ1 ? 'rotate-180' : ''}`}
          />
        </button>

        {openQ1 && (
          <div
            className={`px-5 pb-5 pt-3 border-t ${
              isNight ? 'border-slate-800/80' : 'border-[#E6E2D8]/80'
            }`}
          >
            <p
              className={`text-sm qt-desktop-body leading-relaxed whitespace-pre-line ${
                isNight ? 'text-slate-200' : 'text-slate-800'
              }`}
            >
              {questionGod}
            </p>
          </div>
        )}
      </div>

      <div
        className={`rounded-2xl border overflow-hidden transition ${
          isNight ? 'bg-[#11171D] border-slate-800' : 'bg-[#F2F6F9] border-[#2B4C65]/15'
        }`}
      >
        <button
          type="button"
          onClick={() => setOpenQ2(!openQ2)}
          aria-expanded={openQ2}
          className={`qt-mobile-question w-full p-5 flex items-center justify-between text-left cursor-pointer transition ${
            isNight ? 'hover:bg-[#172029]' : 'hover:bg-[#E7EFF5]/70'
          }`}
        >
          <span
            className={`text-[13.5px] md:text-base font-bold tracking-wide ${
              isNight ? 'text-[#9CC0DC]' : 'text-[#2B4C65]'
            }`}
          >
            Q2. 나에게 주시는 교훈과 적용은 무엇인가요?
          </span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
              isNight ? 'text-[#9CC0DC]' : 'text-[#2B4C65]'
            } ${openQ2 ? 'rotate-180' : ''}`}
          />
        </button>

        {openQ2 && (
          <div
            className={`px-5 pb-5 pt-3 border-t ${
              isNight ? 'border-slate-800/80' : 'border-[#2B4C65]/10'
            }`}
          >
            <p
              className={`text-sm qt-desktop-body leading-relaxed whitespace-pre-line ${
                isNight ? 'text-slate-200' : 'text-slate-800'
              }`}
            >
              {questionApply}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}