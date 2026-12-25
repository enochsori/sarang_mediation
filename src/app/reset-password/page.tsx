import type { Metadata } from 'next';
import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { recoveryCookie, validRecovery } from '@/lib/recovery-ticket';
import RecoveryForm from '@/components/auth/RecoveryForm';

export const metadata: Metadata = {
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};

async function Content() {
  await connection();
  const jar = await cookies();
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  const { data, error: claimsError } = await client.auth.getClaims();
  const session = data?.claims?.session_id;
  const allowed = !error && !claimsError && !!user &&
    data?.claims?.sub === user.id &&
    typeof session === 'string' &&
    validRecovery(jar.get(recoveryCookie)?.value, user.id, session);

  return <RecoveryForm reset allowed={allowed} />;
}

export default function Page() {
  return <Suspense fallback={null}><Content /></Suspense>;
}
