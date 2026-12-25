'use server';

import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import {
  issueRecovery,
  pendingRecoveryCookie,
  pendingRecoveryToken,
  recoveryCookie,
  recoveryCookieOptions,
} from '@/lib/recovery-ticket';

export async function confirmRecovery(challenge: string) {
  const jar = await cookies();
  const tokenHash = pendingRecoveryToken(jar.get(pendingRecoveryCookie)?.value, challenge);

  if (!tokenHash) return 'resetInvalid' as const;

  // Consume the pending browser challenge only on an explicit POST.
  jar.delete(pendingRecoveryCookie);
  jar.delete(recoveryCookie);

  const client = await createClient();
  try {
    const { data, error } = await client.auth.verifyOtp({
      token_hash: tokenHash,
      type: 'recovery',
    });

    if (error || !data.user || !data.session) return 'resetInvalid' as const;

    try {
      const { data: verified, error: claimsError } = await client.auth.getClaims();
      const session = verified?.claims?.session_id;
      if (claimsError || typeof session !== 'string' || verified?.claims?.sub !== data.user.id) {
        throw new Error('Invalid recovery session');
      }

      jar.set(
        recoveryCookie,
        issueRecovery(data.user.id, session),
        recoveryCookieOptions()
      );

      return 'ok' as const;
    } catch {
      // Do not retain an unverified newly-created recovery session.
      await client.auth.signOut({ scope: 'local' }).catch(() => {});
      return 'resetInvalid' as const;
    }
  } catch {
    return 'resetInvalid' as const;
  }
}
