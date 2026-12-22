import RecoveryForm from '@/components/auth/RecoveryForm';
import { Suspense } from 'react';
async function Content({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return <RecoveryForm invalidLink={params.error === 'recovery'} />;
}
export default function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <Suspense fallback={<RecoveryForm />}><Content searchParams={searchParams} /></Suspense>;
}
