'use client';

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, Loader2, MailCheck } from 'lucide-react';
import AuthLayout, { useAuthAppearance } from './AuthLayout';
import { createClient } from '@/lib/supabase/client';
import { resetPassword } from '@/app/reset-password/actions';

export default function RecoveryForm({
  reset = false,
  allowed = false,
  invalidLink = false,
}: {
  reset?: boolean;
  allowed?: boolean;
  invalidLink?: boolean;
}) {
  const a = useAuthAppearance();
  const { t, isNight: n } = a;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);
  const [error, setError] = useState<keyof typeof t | null>(null);
  const [resendUntil, setResendUntil] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const visit = useRef(0);

  const input = `h-12 w-full rounded-xl border px-3 text-base outline-none focus:ring-2 ${n ? 'bg-[#1A1F26] border-[#3A4452] focus:ring-[#D4AF37]' : 'bg-white border-[#CBD5E1] focus:ring-[#2563EB]'}`;
  const primary = `flex h-12 w-full items-center justify-center gap-2 rounded-xl font-bold disabled:opacity-50 ${n ? 'bg-[#D4AF37] text-[#1A1F26]' : 'bg-[#1E3A5F] text-white'}`;
  const alert = `rounded-lg p-3 text-sm ${n ? 'bg-red-950 text-red-200' : 'bg-red-50 text-red-700'}`;

  // Next.js Cache Components hides routes with Activity instead of unmounting.
  // Clear transient recovery UI on navigation, but retain the resend cooldown.
  useLayoutEffect(() => {
    if (reset) return;
    return () => {
      visit.current += 1;
      setEmail('');
      setDone(false);
      setError(null);
    };
  }, [reset]);

  useEffect(() => {
    if (!resendUntil) return;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((resendUntil - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining === 0) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [resendUntil]);

  function startCooldown() {
    setResendUntil(Date.now() + 60000);
    setSeconds(60);
  }

  async function sendEmail() {
    if (busy || !email.trim() || Date.now() < resendUntil) return;
    const requestVisit = visit.current;
    setError(null);
    setBusy(true);
    try {
      const { error: sendError } = await createClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/recovery`,
      });
      if (sendError) {
        if (sendError.status === 429 || sendError.code === 'over_email_send_rate_limit') {
          startCooldown();
          if (requestVisit === visit.current) setError('rate');
          return;
        }
        // Do not reveal whether the address has an account.
        if (sendError.status !== 400 && sendError.status !== 404) {
          if (requestVisit === visit.current) setError('retry');
          return;
        }
      }
      startCooldown();
      if (requestVisit === visit.current) setDone(true);
    } catch {
      if (requestVisit === visit.current) setError('retry');
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (!reset) {
      await sendEmail();
      return;
    }
    setError(null);
    if (!allowed || password.length < 8 || password !== confirm) {
      setError(allowed ? 'mismatch' : 'resetInvalid');
      return;
    }
    setBusy(true);
    try {
      const result = await resetPassword(password);
      if (result !== 'ok' && result !== 'okLocal') {
        setError(result);
        return;
      }
      setLocalOnly(result === 'okLocal');
      setPassword('');
      setConfirm('');
      setDone(true);
    } catch {
      setError('retry');
    } finally {
      setBusy(false);
    }
  }

  const resendLabel = seconds > 0 ? `${seconds} ${t.resendWait}` : t.resendReset;

  return (
    <AuthLayout appearance={a}>
      <h2 className="text-xl font-bold">{reset ? t.resetTitle : t.forgot}</h2>

      {done ? (
        <div className="mt-5 space-y-4 text-center">
          <MailCheck className="mx-auto" size={40} />
          <p role="status">{reset ? (localOnly ? t.resetDoneLocal : t.resetDone) : t.resetSent}</p>
          {!reset && (
            <>
              {error && <p role="alert" className={alert}>{t[error]}</p>}
              <button
                type="button"
                onClick={sendEmail}
                disabled={busy || seconds > 0}
                className={`flex h-12 w-full items-center justify-center rounded-xl border border-current font-bold disabled:opacity-50 ${n ? 'text-[#E6E9EE]' : 'text-[#1E3A5F]'}`}
              >
                {busy ? t.busy : resendLabel}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setEmail('');
                  setDone(false);
                  setError(null);
                }}
                className="w-full rounded-xl px-3 py-2 text-sm font-semibold underline underline-offset-4 cursor-pointer disabled:opacity-50"
              >
                {t.useAnotherEmail}
              </button>
            </>
          )}
          <Link href="/login" className={primary}>{t.login}</Link>
        </div>
      ) : reset && (!allowed || error === 'resetInvalid') ? (
        <div className="mt-5 space-y-4">
          <p role="alert">{t.resetInvalid}</p>
          <Link href="/forgot-password" className={primary}>{t.requestNewLink}</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4">
          {!reset ? (
            <>
              <p className="text-sm opacity-80">{t.forgotIntro}</p>
              <label className="block text-sm font-semibold">
                {t.email}
                <input className={`${input} mt-2`} type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
              </label>
            </>
          ) : (
            <>
              <label className="block text-sm font-semibold" htmlFor="new-password">{t.password}</label>
              <div className="relative">
                <input id="new-password" className={`${input} pr-12`} type={show ? 'text' : 'password'} autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
                <button type="button" aria-label={t.show} aria-pressed={show} onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2">
                  {show ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              <p className="text-xs opacity-80">{t.passwordHint}</p>
              <label className="block text-sm font-semibold">
                {t.confirm}
                <input className={`${input} mt-2`} type={show ? 'text' : 'password'} autoComplete="new-password" required minLength={8} value={confirm} onChange={e => setConfirm(e.target.value)} />
              </label>
            </>
          )}

          {invalidLink && !error && <p role="alert" className={alert}>{t.resetInvalid}</p>}
          {error && <p role="alert" className={alert}>{t[error]}</p>}
          <button type="submit" disabled={busy || (!reset && seconds > 0)} className={primary}>
            {busy && <Loader2 size={18} className="animate-spin" />}
            {busy ? t.busy : reset ? t.changePassword : seconds > 0 ? resendLabel : t.sendReset}
          </button>
          <Link href="/login" className="block text-center text-sm underline">{t.login}</Link>
        </form>
      )}
    </AuthLayout>
  );
}
