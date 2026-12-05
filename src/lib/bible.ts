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

const scriptureCache = new Map<string, { bookName: string; text: string }>();

const books: Record<string, string> = {
  "갈라디아서": "GAL",
  "고린도전서": "1CO",
  "고린도후서": "2CO",
  "골로새서": "COL",
  "나훔": "NAM",
  "누가복음": "LUK",
  "느헤미야": "NEH",
  "다니엘": "DAN",
  "데살로니가전서": "1TH",
  "데살로니가후서": "2TH",
  "디도서": "TIT",
  "디모데전서": "1TI",
  "디모데후서": "2TI",
  "레위기": "LEV",
  "로마서": "ROM",
  "룻기": "RUT",
  "마가복음": "MRK",
  "마태복음": "MAT",
  "말라기": "MAL",
  "미가": "MIC",
  "민수기": "NUM",
  "베드로전서": "1PE",
  "베드로후서": "2PE",
  "빌레몬서": "PHM",
  "빌립보서": "PHP",
  "사도행전": "ACT",
  "사무엘상": "1SA",
  "사무엘하": "2SA",
  "사사기": "JDG",
  "스가랴": "ZEC",
  "스바냐": "ZEP",
  "시편": "PSA",
  "신명기": "DEU",
  "아가": "SNG",
  "아모스": "AMO",
  "야고보서": "JAS",
  "에베소서": "EPH",
  "에스겔": "EZK",
  "에스더": "EST",
  "에스라": "EZR",
  "여호수아": "JOS",
  "역대상": "1CH",
  "역대하": "2CH",
  "열왕기상": "1KI",
  "열왕기하": "2KI",
  "예레미야": "JER",
  "예레미야애가": "LAM",
  "오바댜": "OBA",
  "요나": "JON",
  "요엘": "JOL",
  "요한1서": "1JN",
  "요한일서": "1JN",
  "요한2서": "2JN",
  "요한이서": "2JN",
  "요한3서": "3JN",
  "요한삼서": "3JN",
  "요한계시록": "REV",
  "요한복음": "JHN",
  "욥기": "JOB",
  "유다서": "JUD",
  "이사야": "ISA",
  "잠언": "PRO",
  "전도서": "ECC",
  "창세기": "GEN",
  "출애굽기": "EXO",
  "하박국": "HAB",
  "학개": "HAG",
  "호세아": "HOS",
  "히브리서": "HEB",
  "Genesis": "GEN",
  "Exodus": "EXO",
  "Leviticus": "LEV",
  "Numbers": "NUM",
  "Deuteronomy": "DEU",
  "Joshua": "JOS",
  "Judges": "JDG",
  "Ruth": "RUT",
  "1 Samuel": "1SA",
  "2 Samuel": "2SA",
  "1 Kings": "1KI",
  "2 Kings": "2KI",
  "1 Chronicles": "1CH",
  "2 Chronicles": "2CH",
  "Ezra": "EZR",
  "Nehemiah": "NEH",
  "Esther": "EST",
  "Job": "JOB",
  "Psalm": "PSA",
  "Psalms": "PSA",
  "Proverbs": "PRO",
  "Ecclesiastes": "ECC",
  "Song of Solomon": "SNG",
  "Isaiah": "ISA",
  "Jeremiah": "JER",
  "Lamentations": "LAM",
  "Ezekiel": "EZK",
  "Daniel": "DAN",
  "Hosea": "HOS",
  "Joel": "JOL",
  "Amos": "AMO",
  "Obadiah": "OBA",
  "Jonah": "JON",
  "Micah": "MIC",
  "Nahum": "NAM",
  "Habakkuk": "HAB",
  "Zephaniah": "ZEP",
  "Haggai": "HAG",
  "Zechariah": "ZEC",
  "Malachi": "MAL",
  "Matthew": "MAT",
  "Mark": "MRK",
  "Luke": "LUK",
  "John": "JHN",
  "Acts": "ACT",
  "Romans": "ROM",
  "1 Corinthians": "1CO",
  "2 Corinthians": "2CO",
  "Galatians": "GAL",
  "Ephesians": "EPH",
  "Philippians": "PHP",
  "Colossians": "COL",
  "1 Thessalonians": "1TH",
  "2 Thessalonians": "2TH",
  "1 Timothy": "1TI",
  "2 Timothy": "2TI",
  "Titus": "TIT",
  "Philemon": "PHM",
  "Hebrews": "HEB",
  "James": "JAS",
  "1 Peter": "1PE",
  "2 Peter": "2PE",
  "1 John": "1JN",
  "2 John": "2JN",
  "3 John": "3JN",
  "Jude": "JUD",
  "Revelation": "REV",
  "Ésaïe": "ISA",
  "Matthieu": "MAT",
  "Luc": "LUK",
  "Philippiens": "PHP",
  "Jean": "JHN",
  "1 Jean": "1JN",
  "Psaumes": "PSA",
  "Ecclésiaste": "ECC",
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
    bookName: rows[0].book_name,
    text: rows
      .map((r) => `${isMultiChapter ? `${r.chapter}:${r.verse}` : r.verse} ${r.content}`)
      .join('\n'),
  };

  scriptureCache.set(cacheKey, result);
  return result;
}