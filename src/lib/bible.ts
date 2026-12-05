import { supabase } from '@/lib/supabase';

export const BIBLE_VERSIONS = [
  { id: 'KRV', lang: 'ko', label: '개역한글' },
  { id: 'NKRV', lang: 'ko', label: '개역개정' },
  { id: 'ESV', lang: 'en', label: 'ESV' },
  { id: 'NASB2020', lang: 'en', label: 'NASB 2020' },
  { id: 'NET', lang: 'en', label: 'NET' },
  { id: 'S21', lang: 'fr', label: 'Segond 21' },
  ...(process.env.NEXT_PUBLIC_ENABLE_LSG1910 === 'true'
    ? [{ id: 'LSG1910', lang: 'fr', label: 'Louis Segond 1910' } as const]
    : []),
] as const;

export type BibleVersion = (typeof BIBLE_VERSIONS)[number]['id'];
export type BibleLang = (typeof BIBLE_VERSIONS)[number]['lang'];

const scriptureCache = new Map<string, { bookName: string; text: string }>();

const BOOK_NAMES_BY_CODE: Record<string, { ko: string; en: string; fr: string }> = {
  GEN: { ko: '창세기', en: 'Genesis', fr: 'Genèse' },
  EXO: { ko: '출애굽기', en: 'Exodus', fr: 'Exode' },
  LEV: { ko: '레위기', en: 'Leviticus', fr: 'Lévitique' },
  NUM: { ko: '민수기', en: 'Numbers', fr: 'Nombres' },
  DEU: { ko: '신명기', en: 'Deuteronomy', fr: 'Deutéronome' },
  JOS: { ko: '여호수아', en: 'Joshua', fr: 'Josué' },
  JDG: { ko: '사사기', en: 'Judges', fr: 'Juges' },
  RUT: { ko: '룻기', en: 'Ruth', fr: 'Ruth' },
  '1SA': { ko: '사무엘상', en: '1 Samuel', fr: '1 Samuel' },
  '2SA': { ko: '사무엘하', en: '2 Samuel', fr: '2 Samuel' },
  '1KI': { ko: '열왕기상', en: '1 Kings', fr: '1 Rois' },
  '2KI': { ko: '열왕기하', en: '2 Kings', fr: '2 Rois' },
  '1CH': { ko: '역대상', en: '1 Chronicles', fr: '1 Chroniques' },
  '2CH': { ko: '역대하', en: '2 Chronicles', fr: '2 Chroniques' },
  EZR: { ko: '에스라', en: 'Ezra', fr: 'Esdras' },
  NEH: { ko: '느헤미야', en: 'Nehemiah', fr: 'Néhémie' },
  EST: { ko: '에스더', en: 'Esther', fr: 'Esther' },
  JOB: { ko: '욥기', en: 'Job', fr: 'Job' },
  PSA: { ko: '시편', en: 'Psalms', fr: 'Psaumes' },
  PRO: { ko: '잠언', en: 'Proverbs', fr: 'Proverbes' },
  ECC: { ko: '전도서', en: 'Ecclesiastes', fr: 'Ecclésiaste' },
  SNG: { ko: '아가', en: 'Song of Solomon', fr: 'Cantique des cantiques' },
  ISA: { ko: '이사야', en: 'Isaiah', fr: 'Esaïe' },
  JER: { ko: '예레미야', en: 'Jeremiah', fr: 'Jérémie' },
  LAM: { ko: '예레미야애가', en: 'Lamentations', fr: 'Lamentations' },
  EZK: { ko: '에스겔', en: 'Ezekiel', fr: 'Ezéchiel' },
  DAN: { ko: '다니엘', en: 'Daniel', fr: 'Daniel' },
  HOS: { ko: '호세아', en: 'Hosea', fr: 'Osée' },
  JOL: { ko: '요엘', en: 'Joel', fr: 'Joël' },
  AMO: { ko: '아모스', en: 'Amos', fr: 'Amos' },
  OBA: { ko: '오바댜', en: 'Obadiah', fr: 'Abdias' },
  JON: { ko: '요나', en: 'Jonah', fr: 'Jonas' },
  MIC: { ko: '미가', en: 'Micah', fr: 'Michée' },
  NAM: { ko: '나훔', en: 'Nahum', fr: 'Nahum' },
  HAB: { ko: '하박국', en: 'Habakkuk', fr: 'Habakuk' },
  ZEP: { ko: '스바냐', en: 'Zephaniah', fr: 'Sophonie' },
  HAG: { ko: '학개', en: 'Haggai', fr: 'Aggée' },
  ZEC: { ko: '스가랴', en: 'Zechariah', fr: 'Zacharie' },
  MAL: { ko: '말라기', en: 'Malachi', fr: 'Malachie' },
  MAT: { ko: '마태복음', en: 'Matthew', fr: 'Matthieu' },
  MRK: { ko: '마가복음', en: 'Mark', fr: 'Marc' },
  LUK: { ko: '누가복음', en: 'Luke', fr: 'Luc' },
  JHN: { ko: '요한복음', en: 'John', fr: 'Jean' },
  ACT: { ko: '사도행전', en: 'Acts', fr: 'Actes des apôtres' },
  ROM: { ko: '로마서', en: 'Romans', fr: 'Romains' },
  '1CO': { ko: '고린도전서', en: '1 Corinthians', fr: '1 Corinthiens' },
  '2CO': { ko: '고린도후서', en: '2 Corinthians', fr: '2 Corinthiens' },
  GAL: { ko: '갈라디아서', en: 'Galatians', fr: 'Galates' },
  EPH: { ko: '에베소서', en: 'Ephesians', fr: 'Ephésiens' },
  PHP: { ko: '빌립보서', en: 'Philippians', fr: 'Philippiens' },
  COL: { ko: '골로새서', en: 'Colossians', fr: 'Colossiens' },
  '1TH': { ko: '데살로니가전서', en: '1 Thessalonians', fr: '1 Thessaloniciens' },
  '2TH': { ko: '데살로니가후서', en: '2 Thessalonians', fr: '2 Thessaloniciens' },
  '1TI': { ko: '디모데전서', en: '1 Timothy', fr: '1 Timothée' },
  '2TI': { ko: '디모데후서', en: '2 Timothy', fr: '2 Timothée' },
  TIT: { ko: '디도서', en: 'Titus', fr: 'Tite' },
  PHM: { ko: '빌레몬서', en: 'Philemon', fr: 'Philémon' },
  HEB: { ko: '히브리서', en: 'Hebrews', fr: 'Hébreux' },
  JAS: { ko: '야고보서', en: 'James', fr: 'Jacques' },
  '1PE': { ko: '베드로전서', en: '1 Peter', fr: '1 Pierre' },
  '2PE': { ko: '베드로후서', en: '2 Peter', fr: '2 Pierre' },
  '1JN': { ko: '요한1서', en: '1 John', fr: '1 Jean' },
  '2JN': { ko: '요한2서', en: '2 John', fr: '2 Jean' },
  '3JN': { ko: '요한3서', en: '3 John', fr: '3 Jean' },
  JUD: { ko: '유다서', en: 'Jude', fr: 'Jude' },
  REV: { ko: '요한계시록', en: 'Revelation', fr: 'Apocalypse' },
};

const books: Record<string, string> = {
  갈라디아서: 'GAL',
  고린도전서: '1CO',
  고린도후서: '2CO',
  골로새서: 'COL',
  나훔: 'NAM',
  누가복음: 'LUK',
  느헤미야: 'NEH',
  다니엘: 'DAN',
  데살로니가전서: '1TH',
  데살로니가후서: '2TH',
  디도서: 'TIT',
  디모데전서: '1TI',
  디모데후서: '2TI',
  레위기: 'LEV',
  로마서: 'ROM',
  룻기: 'RUT',
  마가복음: 'MRK',
  마태복음: 'MAT',
  말라기: 'MAL',
  미가: 'MIC',
  민수기: 'NUM',
  베드로전서: '1PE',
  베드로후서: '2PE',
  빌레몬서: 'PHM',
  빌립보서: 'PHP',
  사도행전: 'ACT',
  사무엘상: '1SA',
  사무엘하: '2SA',
  사사기: 'JDG',
  스가랴: 'ZEC',
  스바냐: 'ZEP',
  시편: 'PSA',
  신명기: 'DEU',
  아가: 'SNG',
  아모스: 'AMO',
  야고보서: 'JAS',
  에베소서: 'EPH',
  에스겔: 'EZK',
  에스더: 'EST',
  에스라: 'EZR',
  여호수아: 'JOS',
  역대상: '1CH',
  역대하: '2CH',
  열왕기상: '1KI',
  열왕기하: '2KI',
  예레미야: 'JER',
  예레미야애가: 'LAM',
  오바댜: 'OBA',
  요나: 'JON',
  요엘: 'JOL',
  요한1서: '1JN',
  요한일서: '1JN',
  요한2서: '2JN',
  요한이서: '2JN',
  요한3서: '3JN',
  요한삼서: '3JN',
  요한계시록: 'REV',
  요한복음: 'JHN',
  욥기: 'JOB',
  유다서: 'JUD',
  이사야: 'ISA',
  잠언: 'PRO',
  전도서: 'ECC',
  창세기: 'GEN',
  출애굽기: 'EXO',
  하박국: 'HAB',
  학개: 'HAG',
  호세아: 'HOS',
  히브리서: 'HEB',
  Genesis: 'GEN',
  Exodus: 'EXO',
  Leviticus: 'LEV',
  Numbers: 'NUM',
  Deuteronomy: 'DEU',
  Joshua: 'JOS',
  Judges: 'JDG',
  Ruth: 'RUT',
  '1 Samuel': '1SA',
  '2 Samuel': '2SA',
  '1 Kings': '1KI',
  '2 Kings': '2KI',
  '1 Chronicles': '1CH',
  '2 Chronicles': '2CH',
  Ezra: 'EZR',
  Nehemiah: 'NEH',
  Esther: 'EST',
  Job: 'JOB',
  Psalm: 'PSA',
  Psalms: 'PSA',
  Proverbs: 'PRO',
  Ecclesiastes: 'ECC',
  'Song of Solomon': 'SNG',
  Isaiah: 'ISA',
  Jeremiah: 'JER',
  Lamentations: 'LAM',
  Ezekiel: 'EZK',
  Daniel: 'DAN',
  Hosea: 'HOS',
  Joel: 'JOL',
  Amos: 'AMO',
  Obadiah: 'OBA',
  Jonah: 'JON',
  Micah: 'MIC',
  Nahum: 'NAM',
  Habakkuk: 'HAB',
  Zephaniah: 'ZEP',
  Haggai: 'HAG',
  Zechariah: 'ZEC',
  Malachi: 'MAL',
  Matthew: 'MAT',
  Mark: 'MRK',
  Luke: 'LUK',
  John: 'JHN',
  Acts: 'ACT',
  Romans: 'ROM',
  '1 Corinthians': '1CO',
  '2 Corinthians': '2CO',
  Galatians: 'GAL',
  Ephesians: 'EPH',
  Philippians: 'PHP',
  Colossians: 'COL',
  '1 Thessalonians': '1TH',
  '2 Thessalonians': '2TH',
  '1 Timothy': '1TI',
  '2 Timothy': '2TI',
  Titus: 'TIT',
  Philemon: 'PHM',
  Hebrews: 'HEB',
  James: 'JAS',
  '1 Peter': '1PE',
  '2 Peter': '2PE',
  '1 John': '1JN',
  '2 John': '2JN',
  '3 John': '3JN',
  Jude: 'JUD',
  Revelation: 'REV',
  Genèse: 'GEN',
  Exode: 'EXO',
  Lévitique: 'LEV',
  Nombres: 'NUM',
  Deutéronome: 'DEU',
  Josué: 'JOS',
  Juges: 'JDG',
  '1 Rois': '1KI',
  '2 Rois': '2KI',
  '1 Chroniques': '1CH',
  '2 Chroniques': '2CH',
  Néhémie: 'NEH',
  'Cantique des cantiques': 'SNG',
  Esaïe: 'ISA',
  Ésaïe: 'ISA',
  Jérémie: 'JER',
  Ezéchiel: 'EZK',
  Ézéchiel: 'EZK',
  Osée: 'HOS',
  Joël: 'JOL',
  Abdias: 'OBA',
  Michée: 'MIC',
  Sophonie: 'ZEP',
  Aggée: 'HAG',
  Zacharie: 'ZEC',
  Malachie: 'MAL',
  Matthieu: 'MAT',
  Marc: 'MRK',
  Luc: 'LUK',
  Jean: 'JHN',
  'Actes des apôtres': 'ACT',
  Romains: 'ROM',
  '1 Corinthiens': '1CO',
  '2 Corinthiens': '2CO',
  Galates: 'GAL',
  Ephésiens: 'EPH',
  Éphésiens: 'EPH',
  Philippiens: 'PHP',
  Colossiens: 'COL',
  '1 Thessaloniciens': '1TH',
  '2 Thessaloniciens': '2TH',
  '1 Timothée': '1TI',
  '2 Timothée': '2TI',
  Tite: 'TIT',
  Philémon: 'PHM',
  Hébreux: 'HEB',
  Jacques: 'JAS',
  '1 Pierre': '1PE',
  '2 Pierre': '2PE',
  '1 Jean': '1JN',
  '2 Jean': '2JN',
  '3 Jean': '3JN',
  Apocalypse: 'REV',
  Psaumes: 'PSA',
  Ecclésiaste: 'ECC',
};

export function resolveBookCode(book: string): string | undefined {
  const trimmed = book.trim();
  return (
    books[trimmed] ??
    (Object.values(books).includes(trimmed.toUpperCase())
      ? trimmed.toUpperCase()
      : undefined)
  );
}

export function getBookNameByLang(
  bookOrCode: string,
  lang: BibleLang,
  fallback?: string
): string {
  const code = resolveBookCode(bookOrCode);
  if (code && BOOK_NAMES_BY_CODE[code]) {
    return BOOK_NAMES_BY_CODE[code][lang];
  }
  return fallback ?? bookOrCode;
}

/**
 * 단일 장 범위 ("9:1-7"), 장 넘김 범위 ("1:57-2:7"),
 * 또는 쉼표로 구분된 불연속 절 ("107:1-9, 43") 모두 지원합니다.
 */
export async function fetchScripture(
  book: string,
  range: string,
  version: BibleVersion,
  signal: AbortSignal
) {
  const meta = BIBLE_VERSIONS.find((v) => v.id === version)!;
  const code = resolveBookCode(book);
  if (!code) throw new Error('지원하지 않는 성경 본문 범위입니다.');

  const cacheKey = `${version}:${code}:${range.trim()}`;
  const cached = scriptureCache.get(cacheKey);
  if (cached) return cached;

  const normalized = range.trim().replace(/[–—−~]/g, '-').replace(/\s+/g, '');
  const segments = normalized.split(',').filter(Boolean);
  if (segments.length === 0) throw new Error('지원하지 않는 성경 본문 범위입니다.');

  const rows: { book_name: string; chapter: number; verse: number; content: string }[] = [];
  let lastChapter = 0;
  let isMultiChapter = false;

  for (const seg of segments) {
    let startChapter: number;
    let startVerse: number;
    let endChapter: number;
    let endVerse: number;

    const fullMatch = seg.match(/^(\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/);
    const verseOnlyMatch =
      !fullMatch && lastChapter > 0 ? seg.match(/^(\d+)(?:-(\d+))?$/) : null;

    if (fullMatch) {
      startChapter = Number(fullMatch[1]);
      startVerse = Number(fullMatch[2]);
      endChapter = Number(fullMatch[3] ?? fullMatch[1]);
      endVerse = Number(fullMatch[4] ?? fullMatch[2]);
    } else if (verseOnlyMatch) {
      startChapter = lastChapter;
      startVerse = Number(verseOnlyMatch[1]);
      endChapter = lastChapter;
      endVerse = Number(verseOnlyMatch[2] ?? verseOnlyMatch[1]);
    } else {
      throw new Error('지원하지 않는 성경 본문 범위입니다.');
    }

    if (
      startChapter < 1 ||
      startVerse < 1 ||
      endVerse < 1 ||
      endChapter < startChapter ||
      (endChapter === startChapter && endVerse < startVerse)
    ) {
      throw new Error('잘못된 본문 범위입니다.');
    }

    if (startChapter !== endChapter || (lastChapter !== 0 && lastChapter !== startChapter)) {
      isMultiChapter = true;
    }
    lastChapter = endChapter;

    for (let chapter = startChapter; chapter <= endChapter; chapter++) {
      let query = supabase
        .from('bible_verses')
        .select('book_name,chapter,verse,content')
        .eq('lang', meta.lang)
        .eq('version', version)
        .eq('book_code', code)
        .eq('chapter', chapter);

      if (chapter === startChapter) query = query.gte('verse', startVerse);
      if (chapter === endChapter) query = query.lte('verse', endVerse);

      const { data, error } = await query.order('verse').abortSignal(signal);
      if (error) throw new Error(error.message);
      if (!data?.length) throw new Error('선택한 번역본에 본문이 없습니다.');
      rows.push(...data);
    }
  }

  const result = {
    bookName: getBookNameByLang(code, meta.lang, rows[0].book_name),
    text: rows
      .map((r) => `${isMultiChapter ? `${r.chapter}:${r.verse}` : r.verse} ${r.content}`)
      .join('\n'),
  };

  scriptureCache.set(cacheKey, result);
  return result;
}