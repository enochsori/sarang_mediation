import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { adminAccess } from '@/lib/admin-auth';
import { getQTDate } from '@/lib/date-policy';
import AdminDashboard, { AdminAccessMessage } from '@/components/AdminDashboard';

export const instant = false;
export const metadata: Metadata = {
  title: '관리자 · 묵상 참여 현황',
  robots: { index: false, follow: false },
};

async function Content() {
  await connection();
  const { userId, admin, unavailable } = await adminAccess();
  if (!userId) redirect('/login');
  if (!admin) return <AdminAccessMessage unavailable={unavailable} />;

  return <AdminDashboard key={userId} userId={userId} today={getQTDate()} />;
}

export default function Page() {
  return <Suspense fallback={null}><Content /></Suspense>;
}
