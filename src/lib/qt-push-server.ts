import 'server-only';

import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';

export type PushRow = {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  language: 'ko' | 'en' | 'fr';
  due_date?: string;
};

export function pushDb() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('Push database key missing');
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function pushConfig() {
  const publicKey = process.env.QT_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.QT_VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.QT_VAPID_SUBJECT?.trim();
  if (!publicKey || !privateKey || !subject) return null;
  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    return { publicKey, privateKey, subject };
  } catch {
    return null;
  }
}

// A subscription is user-controlled data. Only send to recognized public push
// provider hosts. No arbitrary HTTPS URLs, private addresses or redirects.
export function validPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length < 20 || value.length > 2048) return false;
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.username || u.password || u.port || u.hash || u.pathname === '/') return false;
    const h = u.hostname;
    return h === 'fcm.googleapis.com' || h === 'updates.push.services.mozilla.com'
      || h === 'push.apple.com' || h.endsWith('.push.apple.com')
      || h === 'notify.windows.com' || h.endsWith('.notify.windows.com');
  } catch { return false; }
}

export function validPushKeys(p256dh: unknown, auth: unknown): boolean {
  return typeof p256dh === 'string' && /^[A-Za-z0-9_-]{87}$/.test(p256dh)
    && Buffer.from(p256dh, 'base64url').length === 65
    && Buffer.from(p256dh, 'base64url')[0] === 4
    && typeof auth === 'string' && /^[A-Za-z0-9_-]{22}$/.test(auth)
    && Buffer.from(auth, 'base64url').length === 16;
}

const messages = {
  ko: { title: '사랑 말씀묵상', daily: '오늘도 말씀과 함께 하루를 보내세요.', test: '묵상 알림이 정상적으로 연결되었습니다.' },
  en: { title: 'Sarang Daily Meditation', daily: 'Spend a moment with God’s Word today.', test: 'Your meditation notifications are connected.' },
  fr: { title: 'Méditation Sarang', daily: 'Prenez un moment avec la Parole de Dieu aujourd’hui.', test: 'Vos notifications de méditation sont activées.' },
};

export async function sendQTNotification(db: ReturnType<typeof pushDb>, row: PushRow, test = false) {
  const config = pushConfig();
  if (!config) return 'failed' as const;
  if (!validPushEndpoint(row.endpoint) || !validPushKeys(row.p256dh, row.auth)) return 'failed' as const;
  const message = messages[row.language] ?? messages.ko;
  const date = row.due_date;
  const href = !test && date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? '/?date=' + date : '/';
  try {
    await webpush.sendNotification(
      { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
      JSON.stringify({
        title: message.title, body: test ? message.test : message.daily,
        href, tag: test ? 'qt-test' : 'qt-' + date,
      }),
      { vapidDetails: config, TTL: test ? 120 : 1800, urgency: 'normal', timeout: 5000 },
    );
    return 'accepted' as const;
  } catch (error) {
    const status = typeof error === 'object' && error !== null && 'statusCode' in error ? error.statusCode : 0;
    if (status === 404 || status === 410) {
      // Delete only the exact claimed subscription; it may have been replaced.
      const { error: deletionError } = await db.from('qt_push_subscriptions').delete()
        .eq('id', row.id).eq('user_id', row.user_id).eq('endpoint', row.endpoint)
        .eq('p256dh', row.p256dh).eq('auth', row.auth);
      return deletionError ? 'failed' as const : 'expired' as const;
    }
    // Do not log subscription URLs, encryption keys or raw push-service errors.
    return 'failed' as const;
  }
}
