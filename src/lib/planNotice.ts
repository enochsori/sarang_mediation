export interface PlanExtraText {
  futureNotice: (date: string) => string;
  goTodayAction: string;
}

export const PLAN_EXTRA_TEXT: Record<'ko' | 'en' | 'fr', PlanExtraText> = {
  ko: {
    futureNotice: (d) =>
      `${d} 묵상 본문은 해당 날짜에 열립니다. 현재는 말씀 읽기 계획만 미리 볼 수 있습니다.`,
    goTodayAction: '오늘 묵상으로 이동 →',
  },
  en: {
    futureNotice: (d) =>
      `The meditation for ${d} opens on its scheduled date. Only the reading plan is previewed here.`,
    goTodayAction: "Go to Today's QT →",
  },
  fr: {
    futureNotice: (d) =>
      `La méditation du ${d} sera disponible à sa date prévue. Seul le plan de lecture est visible ici.`,
    goTodayAction: "Aller au QT d'aujourd'hui →",
  },
};
