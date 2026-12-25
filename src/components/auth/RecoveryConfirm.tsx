'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2, ShieldCheck } from 'lucide-react';
import AuthLayout, { useAuthAppearance } from './AuthLayout';
import { confirmRecovery } from '@/app/auth/recovery/confirm/actions';

export default function RecoveryConfirm({ challenge }: { challenge: string | null }) {
  const a = useAuthAppearance();
  const { t, isNight: n } = a;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(!challenge);

  const primary = `flex h-12 w-full items-center justify-center gap-2 rounded-xl font-bold disabled:opacity-50 ${n ? 'bg-[#D4AF37] text-[#1A1F26]' : 'bg-[#1E3A5F] text-white'}`;

  async function confirm() {
    if (!challenge || busy || failed) return;
    setBusy(true);
    try {
      const result = await confirmRecovery(challenge);
      if (result === 'ok') {
        window.location.replace('/reset-password');
        return;
      }
      setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout appearance={a}>
      <div className="space-y-4 text-center">
        <ShieldCheck className={`mx-auto ${n ? 'text-[#D4AF37]' : 'text-[#1E3A5F]'}`} size={40} />
        <h2 className="text-xl font-bold">{t.recoveryConfirmTitle}</h2>
        {failed ? (
          <>
            <p role="alert" className="text-sm leading-relaxed">{t.resetInvalid}</p>
            <Link href="/forgot-password" className={primary}>{t.requestNewLink}</Link>
          </>
        ) : (
          <>
            <p className="text-sm leading-relaxed opacity-85">{t.recoveryConfirmIntro}</p>
            <button type="button" onClick={confirm} disabled={busy} className={primary}>
              {busy && <Loader2 size={18} className="animate-spin" />}
              {busy ? t.busy : t.recoveryContinue}
            </button>
          </>
        )}
        <Link href="/login" className="block text-sm underline">{t.login}</Link>
      </div>
    </AuthLayout>
  );
}
