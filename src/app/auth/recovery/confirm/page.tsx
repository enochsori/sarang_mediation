import type { Metadata } from 'next';
import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import RecoveryConfirm from '@/components/auth/RecoveryConfirm';
import { pendingRecoveryCookie, pendingRecoveryToken } from '@/lib/recovery-ticket';

export const metadata: Metadata = {
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ challenge?: string | string[] }>;
};

async function Content({ searchParams }: Props) {
  await connection();
  const { challenge } = await searchParams;
  const jar = await cookies();
  const valid = typeof challenge === 'string' &&
    !!pendingRecoveryToken(jar.get(pendingRecoveryCookie)?.value, challenge);

  return <RecoveryConfirm challenge={valid && typeof challenge === 'string' ? challenge : null} />;
}

export default function Page(props: Props) {
  return <Suspense fallback={null}><Content {...props} /></Suspense>;
}
