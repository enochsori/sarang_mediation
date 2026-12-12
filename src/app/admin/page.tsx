import Link from "next/link";
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { isAdmin, login, logout } from '@/lib/admin-auth';
export const instant = false;
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await connection();
  const admin = await isAdmin();
  const params = await searchParams;
  async function signIn(form: FormData) {
    'use server';
    if (!(await login(String(form.get('password') ?? '')))) redirect('/admin?error=1');
    redirect('/');
  }
  async function signOut() { 'use server'; await logout(); redirect('/'); }
  return <main className="min-h-screen flex items-center justify-center bg-stone-100 p-6 text-stone-900"><div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow space-y-5"><h1 className="text-2xl font-bold">말씀묵상 관리자</h1>{admin ? <><Link className="block underline" href="/">묵상 검수 시작</Link><form action={signOut}><button className="underline">로그아웃</button></form></> : <form action={signIn} className="space-y-4"><label className="block">관리자 비밀번호<input name="password" type="password" required autoComplete="current-password" className="block w-full border rounded-lg p-3 mt-2" /></label>{params.error && <p className="text-red-700">로그인할 수 없습니다.</p>}<button className="w-full bg-stone-800 text-white rounded-lg p-3">로그인</button></form>}<Link href="/" className="text-sm underline">묵상 홈</Link></div></main>;
}
