import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import PushNotificationSettings from '@/components/PushNotificationSettings';

export const metadata: Metadata = {
  title: '묵상 알림 설정',
  robots: { index: false, follow: false },
};

async function Content() {
  await connection();
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) redirect('/login');
  return <PushNotificationSettings key={user.id} userId={user.id} />;
}

export default function Page() {
  return <Suspense fallback={null}><Content /></Suspense>;
}
