export type Language = 'ko' | 'en' | 'fr';

export interface MeditationTranslation {
  id?: string | number;
  meditation_id: string | number;
  language: Language;
  title: string;
  praise_song: string | null;
  commentary: string;
  question_god: string;
  question_apply: string;
  prayer: string;
  theologian_quote?: string | null;
  status?: string;
}

export interface DailyQT {
  id: string | number;
  publish_date: string;
  book: string;
  chapter_range: string;
  title: string;
  praise_song: string | null;
  scripture_text: string;
  commentary: string;
  question_god: string;
  question_apply: string;
  prayer: string;
  theologian_quote?: string | null;
  created_at?: string;
  translations?: Partial<Record<Language, MeditationTranslation>>;
}
