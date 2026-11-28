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
}