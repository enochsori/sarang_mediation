'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Moon, Sun, RefreshCw, Search } from 'lucide-react';
import { useAuthAppearance } from '@/components/auth/AuthLayout';
import { normalizeLanguage } from '@/lib/i18n';
import { createClient } from '@/lib/supabase/client';

const COPY = {
  ko: {
    title: '묵상 참여 현황', admin: '관리자 대시보드',
    intro: '회원별 묵상 완료 기록과 참여 현황을 확인합니다.',
    registered: '가입 계정', confirmed: '이메일 인증 완료', today: '오늘 완료',
    active: '선택 월 참여 인원', daily: '일별 완료 인원', members: '회원별 완료 현황',
    month: '조회 월', refresh: '새로고침', search: '이름 또는 이메일 검색',
    name: '이름 / 이메일', verified: '인증', monthDays: '선택 월 완료', totalDays: '전체 완료',
    recent: '최근 완료', completeToday: '오늘', yes: '완료', no: '미완료',
    verifiedYes: '완료', verifiedNo: '미인증', none: '기록 없음', empty: '해당하는 회원이 없습니다.',
    loading: '참여 현황을 불러오는 중…', failed: '참여 현황을 불러오지 못했습니다. 다시 시도해 주세요.',
    denied: '관리자 권한이 필요합니다.', unavailable: '관리자 권한을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    scope: '몬트리올 시간 기준 · 서버에 저장된 실제 묵상 날짜별 완료 표시만 집계합니다. 비로그인·미동기화 기록은 포함되지 않으며 개인 묵상 글과 밑줄은 공개하지 않습니다.',
    count: '명', days: '일', preview: '묵상 검수로 이동', rate: '가입 계정 대비',
  },
  en: {
    title: 'Meditation participation', admin: 'Admin dashboard',
    intro: 'View recorded completion and participation by account.',
    registered: 'Registered accounts', confirmed: 'Email verified', today: 'Completed today',
    active: 'Participants this month', daily: 'Daily completions', members: 'Completion by member',
    month: 'Report month', refresh: 'Refresh', search: 'Search name or email',
    name: 'Name / email', verified: 'Verified', monthDays: 'Month completed', totalDays: 'All-time completed',
    recent: 'Last completed', completeToday: 'Today', yes: 'Completed', no: 'Not marked',
    verifiedYes: 'Yes', verifiedNo: 'No', none: 'No record', empty: 'No matching members.',
    loading: 'Loading participation…', failed: 'Could not load participation. Please try again.',
    denied: 'Administrator permission is required.', unavailable: 'Could not verify administrator access. Please try again.',
    scope: 'Montreal time · Counts saved completion marks for actual meditation dates. Guest and unsynced records are not included. Personal notes and underlines are not shown.',
    count: '', days: 'days', preview: 'Open meditation preview', rate: 'of registered accounts',
  },
  fr: {
    title: 'Participation aux méditations', admin: 'Administration',
    intro: 'Consultez les méditations marquées comme terminées par compte.',
    registered: 'Comptes inscrits', confirmed: 'Courriel vérifié', today: 'Terminées aujourd’hui',
    active: 'Participants du mois', daily: 'Participation quotidienne', members: 'Participation par membre',
    month: 'Mois du rapport', refresh: 'Actualiser', search: 'Rechercher un nom ou un courriel',
    name: 'Nom / courriel', verified: 'Vérifié', monthDays: 'Jours ce mois', totalDays: 'Total des jours',
    recent: 'Dernière méditation', completeToday: 'Aujourd’hui', yes: 'Terminée', no: 'Non marquée',
    verifiedYes: 'Oui', verifiedNo: 'Non', none: 'Aucune', empty: 'Aucun membre correspondant.',
    loading: 'Chargement de la participation…', failed: 'Impossible de charger les données. Réessayez.',
    denied: 'Les droits administrateur sont requis.', unavailable: 'Impossible de vérifier les droits administrateur. Réessayez.',
    scope: 'Heure de Montréal · Seules les méditations existantes marquées comme terminées et enregistrées sont comptées. Notes et soulignements privés ne sont pas affichés.',
    count: '', days: 'jours', preview: 'Ouvrir l’aperçu des méditations', rate: 'des comptes inscrits',
  },
} as const;

type Member = {
  id: string;
  name: string;
  email: string;
  confirmed: boolean;
  month_days: number;
  total_days: number;
  last_completed: string | null;
  completed_today: boolean;
};

type Report = {
  today: string;
  month: string;
  registered: number;
  confirmed: number;
  today_completed: number;
  month_participants: number;
  members: Member[];
  daily: { day: string; completed: number }[];
};

type LoadResult = { key: string; data: Report | null; denied: boolean };

function useAdminTheme() {
  const a = useAuthAppearance();
  const n = a.isNight;
  return {
    ...a,
    copy: COPY[a.language],
    shell: n ? 'bg-[#1F252D] text-[#E6E9EE]' : 'bg-[#F3F4F6] text-[#1E293B]',
    panel: n ? 'bg-[#252C35] border-[#3A4452]' : 'bg-white border-[#E2E5E9]',
    input: n ? 'bg-[#1A1F26] border-[#3A4452]' : 'bg-white border-[#CBD5E1]',
    accent: n ? 'text-[#D4AF37]' : 'text-[#1E3A5F]',
    button: n ? 'bg-[#D4AF37] text-[#1A1F26]' : 'bg-[#1E3A5F] text-white',
  };
}
type AdminTheme = ReturnType<typeof useAdminTheme>;

function Header({ a }: { a: AdminTheme }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <Link href="/" prefetch={false} className="inline-flex items-center gap-2 text-sm font-semibold">
        <ArrowLeft size={18} /> {a.t.back}
      </Link>
      <div className="flex items-center gap-2">
        <select aria-label={a.t.language} value={a.language}
          onChange={e => a.setLang(normalizeLanguage(e.target.value))}
          className={`h-10 rounded-lg border px-3 text-sm ${a.input}`}>
          <option value="ko">KO</option><option value="en">EN</option><option value="fr">FR</option>
        </select>
        <button type="button" aria-label={a.t.theme}
          onClick={() => a.setTheme(a.isNight ? 'day' : 'night')}
          className="grid h-10 w-10 place-items-center rounded-lg border border-current/30 cursor-pointer">
          {a.isNight ? <Sun size={18}/> : <Moon size={18}/>}
        </button>
      </div>
    </header>
  );
}

export function AdminAccessMessage({ unavailable = false }: { unavailable?: boolean }) {
  const a = useAdminTheme();
  return <main className={`min-h-dvh p-5 ${a.shell}`}>
    <div className="mx-auto max-w-lg space-y-8">
      <Header a={a}/>
      <section className={`rounded-2xl border p-7 text-center ${a.panel}`}>
        <ShieldCheck size={40} className={`mx-auto mb-4 ${a.accent}`}/>
        <h1 className="text-xl font-bold">{unavailable ? a.copy.unavailable : a.copy.denied}</h1>
        <Link href="/" prefetch={false} className={`mt-6 block rounded-lg p-3 font-semibold ${a.button}`}>{a.t.back}</Link>
      </section>
    </div>
  </main>;
}

export default function AdminDashboard({ userId, today }: { userId: string; today: string }) {
  const a = useAdminTheme();
  const t = a.copy;
  const [month, setMonth] = useState(today.slice(0, 7));
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState('');
  const [result, setResult] = useState<LoadResult | null>(null);
  const [sessionChanged, setSessionChanged] = useState(false);
  const requestKey = month + ':' + refresh;

  useEffect(() => {
    const client = createClient();
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      if (session?.user.id !== userId) {
        setSessionChanged(true);
        setResult(null);
        window.location.replace('/');
      }
    });
    // Recheck authorization if this page is restored from the browser's history cache.
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener('pageshow', restore);
    return () => {
      subscription.unsubscribe();
      window.removeEventListener('pageshow', restore);
    };
  }, [userId]);

  useEffect(() => {
    if (sessionChanged) return;
    const controller = new AbortController();
    let active = true;
    // Use the ordinary authenticated client; the SQL function itself checks the
    // caller's role on every request. No service role key is sent to the browser.
    async function read() {
      try {
        const { data, error } = await createClient()
          .rpc('qt_admin_participation', { p_month: month + '-01' })
          .abortSignal(controller.signal);
        if (!active) return;
        const report = !error && data && Array.isArray(data.members) && Array.isArray(data.daily)
          ? data as Report : null;
        setResult({ key: requestKey, data: report, denied: error?.code === '42501' });
      } catch {
        if (active) setResult({ key: requestKey, data: null, denied: false });
      }
    }
    void read();
    return () => { active = false; controller.abort(); };
  }, [month, requestKey, sessionChanged]);

  const current = !sessionChanged && result?.key === requestKey ? result : null;
  const report = current?.data;
  if (sessionChanged || current?.denied) return <AdminAccessMessage />;
  const rate = report && report.registered ? Math.round(100 * report.today_completed / report.registered) : 0;
  const matched = report?.members.filter(m => (m.name + ' ' + m.email).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())) ?? [];
  const max = Math.max(1, ...(report?.daily.map(d => d.completed) ?? []));
  const cards = report ? [
    { label: t.registered, number: report.registered, sub: '' },
    { label: t.confirmed, number: report.confirmed, sub: '' },
    { label: t.today, number: report.today_completed, sub: `${rate}% ${t.rate}` },
    { label: t.active, number: report.month_participants, sub: month },
  ] : [];

  return (
    <main className={`qt-screen-only min-h-dvh px-4 py-5 sm:px-6 sm:py-7 ${a.shell}`}>
      <div className="mx-auto max-w-6xl space-y-6">
        <Header a={a} />
        <section className={`rounded-2xl border p-5 sm:p-7 ${a.panel}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className={`mb-2 flex items-center gap-2 text-sm font-bold ${a.accent}`}><ShieldCheck size={20}/>{t.admin}</div>
              <h1 className="text-2xl font-bold sm:text-3xl">{t.title}</h1>
              <p className="mt-2 text-sm opacity-80">{t.intro}</p>
            </div>
            <Link href="/" prefetch={false} className={`rounded-lg px-4 py-3 text-sm font-semibold ${a.button}`}>{t.preview}</Link>
          </div>
          <div className="mt-6 flex flex-wrap items-end gap-3">
            <label className="space-y-1 text-sm font-medium">
              <span className="block">{t.month}</span>
              <input type="month" min="2000-01" max={today.slice(0, 7)} value={month}
                onChange={e => { if (/^\d{4}-\d{2}$/.test(e.target.value) && e.target.value >= '2000-01' && e.target.value <= today.slice(0, 7)) setMonth(e.target.value); }}
                className={`h-11 rounded-lg border px-3 text-base ${a.input}`}/>
            </label>
            <button type="button" onClick={() => setRefresh(v => v + 1)}
              className="flex h-11 items-center gap-2 rounded-lg border border-current/25 px-4 text-sm font-semibold cursor-pointer">
              <RefreshCw size={17}/>{t.refresh}
            </button>
          </div>
        </section>

        {!current && <p role="status" className="py-8 text-center text-sm opacity-80">{t.loading}</p>}
        {current && !report && <p role="alert" className={`rounded-xl border p-5 text-sm ${a.panel}`}>{t.failed}</p>}

        {report && <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {cards.map(card => <section key={card.label} className={`min-w-0 rounded-xl border p-4 sm:p-5 ${a.panel}`}>
              <p className="text-xs font-semibold opacity-80 sm:text-sm">{card.label}</p>
              <p className={`mt-2 text-3xl font-bold tabular-nums ${a.accent}`}>{card.number.toLocaleString(a.language)} <span className="text-sm font-normal">{t.count}</span></p>
              {card.sub && <p className="mt-1 text-xs opacity-75">{card.sub}</p>}
            </section>)}
          </div>

          <section className={`rounded-2xl border p-4 sm:p-6 ${a.panel}`}>
            <h2 className="mb-4 text-lg font-bold">{t.daily} · {month}</h2>
            <div className="overflow-x-auto pb-2">
              <div className="flex min-w-max items-end gap-1.5 sm:gap-2">
                {report.daily.map(d => <div key={d.day} title={d.day + ': ' + d.completed} className="flex w-7 flex-col items-center gap-1 text-xs sm:w-8">
                  <span className="tabular-nums font-semibold">{d.completed}</span>
                  <div className="flex h-24 w-full items-end rounded bg-current/5">
                    <div className={`w-full rounded-t ${a.isNight ? 'bg-[#D4AF37]' : 'bg-[#53654B]'}`} style={{height: (100 * d.completed/max) + '%'}}/>
                  </div>
                  <span className="opacity-75">{d.day.slice(-2)}</span>
                </div>)}
              </div>
            </div>
          </section>

          <section className={`rounded-2xl border p-4 sm:p-6 ${a.panel}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{t.members} <span className="text-sm font-normal opacity-70">({matched.length})</span></h2>
              <div className="relative w-full sm:w-72">
                <Search size={17} className="absolute left-3 top-3.5 opacity-60" aria-hidden="true" />
                <input type="search" aria-label={t.search} placeholder={t.search}
                  value={search} onChange={e => setSearch(e.target.value)}
                  className={`h-11 w-full rounded-lg border pl-10 pr-3 text-base ${a.input}`}/>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[710px] border-collapse text-sm">
                <thead className="border-b border-current/20 text-left">
                  <tr>{[t.name, t.verified, t.completeToday, t.monthDays, t.totalDays, t.recent].map(label => <th key={label} scope="col" className="px-3 py-3 font-semibold">{label}</th>)}</tr>
                </thead>
                <tbody>
                  {matched.map(m => <tr key={m.id} className="border-b border-current/10 last:border-0">
                    <td className="max-w-[250px] break-all px-3 py-3"><div className="font-semibold">{m.name || '—'}</div><div className="mt-1 text-xs opacity-75">{m.email}</div></td>
                    <td className="px-3 py-3">{m.confirmed ? t.verifiedYes : t.verifiedNo}</td>
                    <td className="px-3 py-3"><span className={m.completed_today ? `font-semibold ${a.isNight ? 'text-emerald-300' : 'text-emerald-700'}` : 'opacity-65'}>{m.completed_today ? t.yes : t.no}</span></td>
                    <td className="px-3 py-3 tabular-nums">{m.month_days} {t.days}</td>
                    <td className="px-3 py-3 tabular-nums">{m.total_days} {t.days}</td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums">{m.last_completed || t.none}</td>
                  </tr>)}
                  {!matched.length && <tr><td colSpan={6} className="p-5 text-center opacity-75">{t.empty}</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
          <p className="text-xs leading-relaxed opacity-75">{report.today} · {t.scope}</p>
        </>}
      </div>
    </main>
  );
}
