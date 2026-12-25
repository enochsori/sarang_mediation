'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, BellOff, Smartphone, Clock, Check, Loader2 } from 'lucide-react';
import AuthLayout, { useAuthAppearance } from './auth/AuthLayout';
import { PUSH_TEXT } from '@/lib/qt-push-text';
import { createClient } from '@/lib/supabase/client';
import {
  deviceName, keyBytes, preparePushWorker, PushApiError, pushRequest, pushSupport, pushGuidePlatform,
  type PushStatus, type PushGuidePlatform,
} from '@/lib/qt-push-client';

type Support = ReturnType<typeof pushSupport> | 'checking' | 'worker';
type Message = { [K in keyof typeof PUSH_TEXT.ko]: typeof PUSH_TEXT.ko[K] extends string ? K : never }[keyof typeof PUSH_TEXT.ko];

function errorMessage(error: unknown): Message {
  if (error instanceof PushApiError) {
    if (error.code === 'device_limit') return 'limit';
    if (error.code === 'test_wait') return 'testWait';
    if (error.code === 'expired') return 'expired';
    if (error.code === 'unauthorized') return 'loginRequired';
    if (error.code === 'not_configured') return 'notConfigured';
    if (error.code.startsWith('worker_')) return 'worker';
  }
  return 'failed';
}

export default function PushNotificationSettings({ userId }: { userId: string }) {
  const appearance = useAuthAppearance();
  const t = PUSH_TEXT[appearance.language];
  const n = appearance.isNight;
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [minute, setMinute] = useState(420);
  const [skip, setSkip] = useState(true);
  const [support, setSupport] = useState<Support>('checking');
  const [guidePlatform, setGuidePlatform] = useState<PushGuidePlatform>('desktop');
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Message | null>(null);
  const [notice, setNotice] = useState<Message | null>(null);
  const [retry, setRetry] = useState(0);
  const [authorized, setAuthorized] = useState(true);
  const generation = useRef(0);

  useEffect(() => {
    let active = true;
    const visit = ++generation.current;
    const invalidate = () => { generation.current += 1; };
    const controller = new AbortController();
    const client = createClient();
    const { data: { subscription: authSubscription } } = client.auth.onAuthStateChange((event, session) => {
      if (!active || event === 'INITIAL_SESSION' && !session) return;
      if (session?.user.id !== userId) {
        invalidate();
        setAuthorized(false);
        setStatus(null);
        setSubscription(null);
        setLoading(false);
        controller.abort();
      }
    });
    async function initialize() {
      const supported = pushSupport();
      let reg: ServiceWorkerRegistration | null = null;
      let sub: PushSubscription | null = null;
      let state: Support = supported;
      if (supported === 'supported') {
        try {
          reg = await preparePushWorker();
          sub = await reg.pushManager.getSubscription();
        } catch { state = 'worker'; }
      }
      if (!active || visit !== generation.current) return;
      setSupport(state);
      setGuidePlatform(pushGuidePlatform());
      setRegistration(reg);
      setSubscription(sub);
      if ('Notification' in window) setPermission(Notification.permission);
      try {
        const current = await pushRequest<PushStatus>({ action: 'status', endpoint: sub?.endpoint }, controller.signal);
        if (!active || visit !== generation.current) return;
        setStatus(current);
        setMinute(current.settings.reminder_minute);
        setSkip(current.settings.skip_completed);
        setError(null);
        setAuthorized(true);
      } catch (e) {
        if (!active || visit !== generation.current) return;
        if (e instanceof PushApiError && e.code === 'unauthorized') setAuthorized(false);
        setError(errorMessage(e));
      } finally { if (active && visit === generation.current) setLoading(false); }
    }
    void initialize();
    const onFocus = () => { if ('Notification' in window) setPermission(Notification.permission); };
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      invalidate();
      controller.abort();
      authSubscription.unsubscribe();
      window.removeEventListener('focus', onFocus);
      // Cache Components may hide the page instead of unmounting it.
      setLoading(true);
      setStatus(null);
      setSubscription(null);
      setRegistration(null);
      setNotice(null);
      setError(null);
      setBusy(false);
    };
  }, [userId, retry]);

  const currentDevice = status?.devices.find(device => device.current);
  const hasDevices = Boolean(status?.devices.length);
  const isActive = Boolean(currentDevice && permission === 'granted');
  const dirty = status !== null && (minute !== status.settings.reminder_minute || skip !== status.settings.skip_completed);
  const accent = n ? 'bg-[#D4AF37] text-[#1A1F26]' : 'bg-[#1E3A5F] text-white';
  const primary = `flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${accent}`;
  const secondary = 'flex w-full items-center justify-center gap-2 rounded-xl border border-current/25 px-4 py-3 text-sm font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';
  const input = `w-full rounded-lg border p-2.5 text-base ${n ? 'bg-[#1A1F26] border-[#3A4452]' : 'bg-white border-slate-300'}`;

  async function refreshStatus(sub: PushSubscription | null, visit: number, preserveDraft = false) {
    const data = await pushRequest<PushStatus>({ action: 'status', endpoint: sub?.endpoint });
    if (visit !== generation.current) return;
    setStatus(data);
    setSubscription(sub);
    if (!preserveDraft) { setMinute(data.settings.reminder_minute); setSkip(data.settings.skip_completed); }
  }

  async function action(work: (visit: number) => Promise<void>) {
    if (busy || loading || !authorized) return;
    const visit = generation.current;
    setError(null); setNotice(null); setBusy(true);
    try { await work(visit); }
    catch (e) {
      if (visit === generation.current) {
        if (e instanceof PushApiError && e.code === 'unauthorized') { setAuthorized(false); setStatus(null); }
        setError(errorMessage(e));
        if (e instanceof PushApiError && e.code === 'expired') {
          await subscription?.unsubscribe().catch(() => false);
          if (visit === generation.current) {
            setSubscription(null);
            await refreshStatus(null, visit, true).catch(() => {});
          }
        }
      }
    } finally { if (visit === generation.current) setBusy(false); }
  }

  function save() {
    void action(async visit => {
      await pushRequest({ action: 'settings', minute, skip });
      await refreshStatus(subscription, visit);
      if (visit === generation.current) setNotice('saved');
    });
  }

  function enable() {
    if (!registration || !status?.publicKey || busy || !authorized || loading) return;
    // This subscribe call originates directly in the click handler, preserving
    // the user activation required by Safari/iOS. It may ask for permission.
    void action(async visit => {
      let sub = subscription;
      // A browser may keep a subscription while notification permission is
      // reset. Re-request permission only in this explicit user click.
      if (sub && Notification.permission !== 'granted') {
        const result = await Notification.requestPermission();
        if (visit !== generation.current) return;
        setPermission(result);
        if (result !== 'granted') {
          if (result === 'denied') setError('denied');
          return;
        }
      }
      if (!sub) {
        try {
          sub = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: keyBytes(status.publicKey!),
          });
        } catch (e) {
          if (visit === generation.current && Notification.permission === 'denied') {
            setPermission('denied'); setError('denied'); return;
          }
          throw e;
        }
      }
      if (visit !== generation.current) return;
      setPermission(Notification.permission);
      setSubscription(sub);
      const json = sub.toJSON();
      if (dirty) await pushRequest({ action: 'settings', minute, skip });
      if (visit !== generation.current) return;
      await pushRequest({
        action: 'subscribe', endpoint: sub.endpoint, p256dh: json.keys?.p256dh,
        auth: json.keys?.auth, label: deviceName(), language: appearance.language,
      });
      await refreshStatus(sub, visit);
      if (visit === generation.current) setNotice('enabled');
    });
  }

  function disable() {
    if (!subscription) return;
    const sub = subscription;
    void action(async visit => {
      await pushRequest({ action: 'unsubscribe', endpoint: sub.endpoint });
      await sub.unsubscribe().catch(() => false);
      await refreshStatus(null, visit, true);
      if (visit === generation.current) setNotice('removed');
    });
  }

  function remove(id: string) {
    if (currentDevice?.id === id && subscription) { disable(); return; }
    void action(async visit => {
      await pushRequest({ action: 'remove', id });
      await refreshStatus(subscription, visit, true);
      if (visit === generation.current) setNotice('removed');
    });
  }

  function test() {
    if (!currentDevice) return;
    void action(async visit => {
      await pushRequest({ action: 'test', id: currentDevice.id });
      if (visit === generation.current) setNotice('testSent');
    });
  }

  function recheck() {
    setLoading(true);
    setRetry(v => v + 1);
  }

  const helpSteps = (
    <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
      {t.permissionSteps[guidePlatform].map(step => <li key={step}>{step}</li>)}
    </ol>
  );
  const guideBox = 'rounded-xl border border-current/15 p-3 space-y-3';

  return (
    <AuthLayout appearance={appearance}>
      <div className="flex items-center gap-2">
        <Bell size={22} aria-hidden="true" className={n ? 'text-[#D4AF37]' : 'text-[#1E3A5F]'} />
        <h2 className="text-xl font-bold">{t.menu}</h2>
      </div>
      <p className="mt-2 text-sm opacity-80">{t.intro}</p>

      {!authorized ? <div className="mt-5 space-y-3">
        <p role="alert" className="text-sm">{t.loginRequired}</p>
        <Link href="/login" className={primary}>{appearance.t.login}</Link>
      </div> : loading ? <p role="status" className="mt-6 flex items-center gap-2 text-sm"><Loader2 className="animate-spin" size={18} />{t.wait}</p>
      : !status ? <div className="mt-5 space-y-3">
        <p role="alert" className="text-sm">{t[error ?? 'failed']}</p>
        <button type="button" onClick={recheck} className={secondary}>{t.retry}</button>
      </div> : <div className="mt-6 space-y-6">
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold"><Smartphone size={17} />{t.device}</h3>
          {!status.publicKey ? <p className="text-sm opacity-80">{t.notConfigured}</p>
            : support === 'install' ? <div className={guideBox}>
                <p className="text-sm font-semibold leading-relaxed">{t.install}</p>
                <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
                  {t.installSteps.map(step => <li key={step}>{step}</li>)}
                </ol>
              </div>
            : support === 'unsupported' ? <p className="text-sm">{t.unsupported}</p>
            : support === 'worker' ? <><p className="text-sm">{t.worker}</p><button type="button" onClick={recheck} className={secondary}>{t.retry}</button></>
            : <>
              <p className="flex items-start gap-2 text-sm leading-relaxed">
                {isActive ? <Check size={18} className="shrink-0 text-emerald-500" /> : <BellOff className="shrink-0 opacity-65" size={18} />}
                {isActive ? t.active : t.inactive}
              </p>
              {permission === 'denied' ? <div className={guideBox}>
                <p role="alert" className="text-sm font-semibold">{t.denied}</p>
                {helpSteps}
                <button type="button" onClick={recheck} disabled={busy} className={secondary}>{t.recheck}</button>
              </div> : isActive ? (
                <button type="button" className={primary} disabled={busy} onClick={test}>{t.test}</button>
              ) : <>
                <button type="button" className={primary} disabled={busy || !registration} onClick={enable}><Bell size={17} />{t.on}</button>
                <p className="text-xs leading-relaxed opacity-75">{t.enableHint}</p>
              </>}
              {currentDevice && <button type="button" className={secondary} disabled={busy} onClick={disable}>{t.off}</button>}
            </>}
        </section>

        {busy && <p role="status" className="flex items-center gap-2 text-sm"><Loader2 size={17} className="animate-spin" />{t.wait}</p>}
        {notice && notice !== 'saved' && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm">{t[notice]}</p>}
        {isActive && notice === 'testSent' && <details className={guideBox}>
          <summary className="cursor-pointer text-sm font-semibold">{t.help}</summary>
          {helpSteps}
        </details>}
        {error && !(error === 'denied' && permission === 'denied') && <p role="alert" className={`rounded-lg p-3 text-sm ${n ? 'bg-red-950 text-red-200' : 'bg-red-50 text-red-700'}`}>{t[error]}</p>}

        {hasDevices && <section className="space-y-3 border-t border-current/15 pt-5">
          <h3 className="flex items-center gap-2 text-sm font-bold"><Clock size={17} />{t.schedule}</h3>
          <div className="grid grid-cols-2 gap-2">
            <select aria-label={t.hour} className={input} disabled={busy} value={Math.floor(minute / 60)} onChange={e => setMinute(Number(e.target.value) * 60 + minute % 60)}>
              {Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{String(i).padStart(2, '0')} {t.hour}</option>)}
            </select>
            <select aria-label={t.minute} className={input} disabled={busy} value={minute % 60} onChange={e => setMinute(Math.floor(minute / 60) * 60 + Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i * 5}>{String(i * 5).padStart(2, '0')} {t.minute}</option>)}
            </select>
          </div>
          <p className="text-xs opacity-75">{t.timezone}</p>
          <label className="flex items-start gap-2.5 text-sm leading-relaxed">
            <input type="checkbox" checked={skip} disabled={busy} onChange={e => setSkip(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[#53734F]" />
            {t.skip}
          </label>
          <button type="button" disabled={busy || !dirty} onClick={save} className={secondary}>{t.save}</button>
          <p className="text-xs opacity-75">{t.info}</p>
          {notice === 'saved' && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm">{t.saved}</p>}
        </section>}

        {hasDevices && <details className="space-y-2 border-t border-current/15 pt-5">
          <summary className="cursor-pointer text-sm font-semibold">{t.devices} ({status.devices.length})</summary>
          {status.devices.map(device => (
            <div key={device.id} className="flex items-center justify-between gap-2 rounded-lg border border-current/15 p-2.5">
              <div className="min-w-0">
                <p className="break-words text-sm font-medium">{device.device_label}</p>
                {device.current && <p className="text-xs text-emerald-600 dark:text-emerald-400">{t.current}</p>}
              </div>
              <button type="button" disabled={busy} onClick={() => remove(device.id)} aria-label={t.remove + ' ' + device.device_label} className="shrink-0 rounded-lg border border-current/25 px-2.5 py-1.5 text-xs cursor-pointer disabled:opacity-50">{t.remove}</button>
            </div>
          ))}
        </details>}
      </div>}
    </AuthLayout>
  );
}
