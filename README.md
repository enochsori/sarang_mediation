# 사랑교회 매일 말씀 묵상 (Sarang Church Daily QT)

> **묵상 — 내가 말씀을, 말씀이 나를 읽어가는 시간**  
> *A time when I read the Word, and the Word reads me*  
> *Un temps où je lis la Parole, et où la Parole me lit*

캐나다 퀘벡 사랑교회(Sarang Church) 성도들을 위한 **다국어·다역본 매일 말씀 묵상(QT) 웹 애플리케이션**입니다. 모바일과 데스크톱 환경 모두에서 방해 없이 말씀에 집중할 수 있도록 설계되었습니다.

---

## 주요 기능

- **다국어 UI 및 묵상 콘텐츠 (`KO` / `EN` / `FR`)**
  - 상단 헤더의 언어 스위치를 통해 한국어, 영어, 프랑스어 인터페이스와 해당 언어의 묵상 해설·질문·기도문을 즉시 전환합니다 (`localStorage` 키: `qt-language`).
  - 번역 데이터가 없는 날짜에는 기본 한국어 본문으로 안전하게 폴백(Fallback)합니다.
- **독립적인 성경 번역본 선택**
  - 인터페이스 언어와 별도로 원하는 성경 번역본을 자유롭게 조합해 읽을 수 있습니다 (`localStorage` 키: `qt-bible-version`).
  - 지원 번역본: **개역한글 (`KRV`)**, **개역개정 (`NKRV`)**, **ESV**, **NASB 2020**, **NET**
  - 단일 장(`9:1-7`), 장 넘김(`1:57-2:7`), 불연속 절(`107:1-9, 43`) 범위 조회 및 클라이언트 메모리 캐싱을 지원합니다.
- **5단계 묵상 흐름 리더**
  1. **기도 (Prayer):** 마음 열기 기도, 사용자 이름 기반 영적 선포, 3단계 말씀 읽기 가이드
  2. **본문 (Scripture):** 번역본 전환 및 3단계 글자 크기 조절(`가` / `가+` / `가++`)
  3. **묵상 (Reflect):** 3단 구조 해설(`말씀의 자리와 문맥` · `영혼을 빚는 은혜` · `일상의 영성과 응답`), 신학자 인용문, 아코디언형 나눔 질문(Q1/Q2), 오늘의 기도
  4. **기록 (Journal):** 기기 내 자동/수동 저장 및 소그룹 나눔용 클립보드 복사
  5. **읽기표 (Plan):** 월별 묵상 일정 캘린더 및 날짜별 이동
- **Day / Night 테마 & 책자 인쇄 모드**
  - 주간/야간 읽기 테마 전환(`qt-theme-mode`)
  - 데스크톱에서 **주간(7일치) / 월간(한 달치)** 묵상을 Letter 가로 2단 소책자 레이아웃으로 일괄 인쇄 지원

---

## 기술 스택

- **Framework:** Next.js (App Router), React, TypeScript
- **Styling:** Tailwind CSS, Lucide Icons
- **Database & Backend:** Supabase (PostgreSQL)
- **Deployment:** Vercel

---

## 데이터베이스 구조 (Supabase)

### 1. `meditations` (공통 묵상 본체)
| 컬럼명 | 타입 | 설명 |
| :--- | :--- | :--- |
| `id` | `bigint` (PK) | 묵상 고유 ID |
| `publish_date` | `date` | 게시 날짜 (`YYYY-MM-DD`) |
| `book` | `text` | 성경 책 이름 (한글 표준명 기준) |
| `chapter_range` | `text` | 본문 장·절 범위 (예: `9:1-7`, `107:1-9, 43`) |
| `title` | `text` | 기본 제목 (`ko`) |
| `praise_song` | `text` | 오늘의 찬양 |
| `scripture_text` | `text` | 기본 성경 본문 (`KRV`) |
| `commentary` | `text` | 기본 3단 해설 (`ko`) |
| `question_god` | `text` | Q1. 하나님은 어떤 분이신가요? |
| `question_apply` | `text` | Q2. 나에게 주시는 교훈과 적용 |
| `prayer` | `text` | 오늘의 기도 |
| `theologian_quote` | `text` | 신학자 인용문 (선택) |

### 2. `meditation_translations` (다국어 묵상 번역)
- `(meditation_id, language)` 조합에 `UNIQUE` 제약 조건이 설정되어 있어 `upsert`로 중복 없이 갱신됩니다.
- `language`: `'ko' | 'en' | 'fr'`
- `status`: `'published'`인 항목만 프론트엔드에 노출됩니다.

### 3. `bible_verses` (다국어·다역본 성경 구절)
- `lang`, `version`, `book_code`, `book_name`, `chapter`, `verse`, `content`

---

## 디렉토리 구조

```text
├── src/
│   ├── app/
│   │   ├── page.tsx                 # 날짜별 묵상 및 다국어 번역 데이터 서버 조회
│   │   └── globals.css              # 반응형(모바일/데스크톱) 및 책자 인쇄 전용 CSS
│   ├── components/
│   │   ├── ThemeQTClient.tsx        # 헤더(언어·테마·인쇄), 날짜 내비게이션, 히어로 카드
│   │   ├── QTReader.tsx             # 5단계 묵상 탭 리더 및 성경 번역본 뷰어
│   │   ├── OpeningPrayer.tsx        # 시작 기도 및 영적 선포
│   │   ├── MeditationGuide.tsx      # 묵상과 나눔 질문 가이드 (Q1 / Q2)
│   │   ├── MeditationNote.tsx       # 개인 묵상 기록 및 공유 복사
│   │   └── ReadingPlanCalendar.tsx  # 월별 말씀 읽기표 달력
│   ├── hooks/
│   │   └── useLocalStorageValue.ts  # localStorage 상태 동기화 훅
│   ├── lib/
│   │   ├── supabase.ts              # Supabase 클라이언트 설정
│   │   ├── bible.ts                 # 다역본 성경 구절 조회 및 캐싱 로직
│   │   └── i18n.ts                  # KO/EN/FR UI 사전 및 성경 책 이름 매핑
│   └── types/
│       └── qt.ts                    # DailyQT 및 MeditationTranslation 타입 정의
└── scripts/
    ├── seed-meditations.mjs         # 기본 묵상(meditations) 적재 스크립트
    └── seed-meditation-translations.mjs # 다국어 묵상(ko/en/fr) 일괄 upsert 스크립트
```

---

## 로컬 실행 방법

1. **의존성 설치**
   ```bash
   npm install
   ```

2. **환경 변수 설정**  
   프로젝트 루트에 `.env.local` 파일을 생성하고 Supabase 키를 입력합니다.
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **개발 서버 실행**
   ```bash
   npm run dev
   ```
   브라우저에서 `http://localhost:3000`으로 접속합니다.

---

## 월간 다국어 묵상 데이터 업로드 (`scripts/`)

매월 다음 달 묵상 JSON 파일(`meditations_YYYY_MM_ko.json`, `_en.json`, `_fr.json`)을 준비한 뒤 `scripts/` 폴더에서 아래 명령어로 일괄 반영합니다.

```bash
cd scripts
node --env-file=.env.local seed-meditation-translations.mjs --template=./meditation/meditations_YYYY_MM_{lang}.json
```

> **참고:** `commentary` 필드는 `1. `, `2. `, `3. ` 번호 소제목 형식을 유지해야 웹앱의 3단 구분선 레이아웃으로 자동 파싱됩니다.