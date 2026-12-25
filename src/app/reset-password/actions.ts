'use server';

import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { recoveryCookie, validRecovery } from '@/lib/recovery-ticket';

export async function resetPassword(password: string) {
  if (typeof password !== 'string' || password.length < 8) return 'mismatch' as const;

  const jar = await cookies();
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  const { data, error: claimsError } = await client.auth.getClaims();
  const session = data?.claims?.session_id;

  if (error || claimsError || !user || data?.claims?.sub !== user.id ||
      typeof session !== 'string' ||
      !validRecovery(jar.get(recoveryCookie)?.value, user.id, session)) {
    jar.delete(recoveryCookie);
    return 'resetInvalid' as const;
  }

  const result = await client.auth.updateUser({ password });
  if (result.error) return 'retry' as const;

  jar.delete(recoveryCookie);

  // Password change succeeded. Request revocation of all refresh sessions.
  try {
    const { error: signOutError } = await client.auth.signOut({ scope: 'global' });
    if (!signOutError) return 'ok' as const;
  } catch {
    // Still report that the password was changed.
  }
  await client.auth.signOut({ scope: 'local' }).catch(() => {});
  return 'okLocal' as const;
}
