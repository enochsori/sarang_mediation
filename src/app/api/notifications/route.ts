import { createClient } from '@/lib/supabase/server';
import { pushConfig, pushDb, sendQTNotification, validPushEndpoint, validPushKeys, type PushRow } from '@/lib/qt-push-server';


function respond(value: object, status = 200) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'private, no-store' } });
}
const bad = (error = 'invalid_request', status = 400) => respond({ error }, status);
const validId = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export async function POST(request: Request) {
  // Browser-only same-origin JSON requests; no cross-origin account mutations.
  if (request.headers.get('origin') !== new URL(request.url).origin ||
      !request.headers.get('content-type')?.startsWith('application/json')) return bad('forbidden', 403);
  try {
    const client = await createClient();
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError || !user) return bad('unauthorized', 401);
    const text = await request.text();
    if (text.length > 6000) return bad();
    let body: Record<string, unknown>;
    try { body = JSON.parse(text); } catch { return bad(); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return bad();
    const db = pushDb();
    const userId = user.id; // Never accept a user_id from the request body.
    const config = pushConfig();

    if (body.action === 'status') {
      const endpoint = validPushEndpoint(body.endpoint) ? body.endpoint : null;
      const [settingsResult, devicesResult] = await Promise.all([
        db.from('qt_notification_settings').select('reminder_minute,skip_completed').eq('user_id', userId).maybeSingle(),
        db.from('qt_push_subscriptions').select('id,device_label,language,endpoint').eq('user_id', userId).order('created_at'),
      ]);
      if (settingsResult.error || devicesResult.error) throw new Error('status failed');
      return respond({
        publicKey: config?.publicKey ?? null,
        settings: settingsResult.data ?? { reminder_minute: 420, skip_completed: true },
        devices: (devicesResult.data ?? []).map(({ id, device_label, language, endpoint: storedEndpoint }) => ({
          id, device_label, language, current: endpoint === storedEndpoint,
        })),
      });
    }

    if (body.action === 'settings') {
      const minute = body.minute;
      if (typeof minute !== 'number' || !Number.isInteger(minute) || minute < 0 || minute > 1435 || minute % 5 !== 0 || typeof body.skip !== 'boolean') return bad();
      const { error } = await db.rpc('qt_save_push_settings', { p_user: userId, p_minute: minute, p_skip: body.skip });
      if (error) throw new Error('settings failed');
      return respond({ ok: true });
    }

    if (body.action === 'subscribe') {
      if (!config) return bad('not_configured', 503);
      const label = typeof body.label === 'string' ? body.label.trim().slice(0, 80) : '';
      if (!validPushEndpoint(body.endpoint) || !validPushKeys(body.p256dh, body.auth) || !label ||
          !['ko','en','fr'].includes(String(body.language))) return bad('unsupported_subscription');
      const { error } = await db.rpc('qt_register_push', {
        p_user: userId, p_endpoint: body.endpoint, p_p256dh: body.p256dh, p_auth: body.auth,
        p_label: label, p_language: body.language,
      });
      if (error?.message.includes('device_limit')) return bad('device_limit', 409);
      if (error?.message.includes('subscription_conflict')) return bad('subscription_conflict', 409);
      if (error) throw new Error('subscription failed');
      return respond({ ok: true });
    }

    if (body.action === 'unsubscribe') {
      if (!validPushEndpoint(body.endpoint)) return bad();
      const { error } = await db.from('qt_push_subscriptions').delete().eq('user_id', userId).eq('endpoint', body.endpoint);
      if (error) throw new Error('unsubscribe failed');
      return respond({ ok: true });
    }

    if (body.action === 'remove') {
      if (!validId(body.id)) return bad();
      const { error } = await db.from('qt_push_subscriptions').delete().eq('user_id', userId).eq('id', body.id);
      if (error) throw new Error('remove failed');
      return respond({ ok: true });
    }

    if (body.action === 'test') {
      if (!config) return bad('not_configured', 503);
      if (!validId(body.id)) return bad();
      const { data, error } = await db.rpc('qt_claim_test_push', { p_user: userId, p_id: body.id });
      if (error) throw new Error('test claim failed');
      const row = (data as PushRow[] | null)?.[0];
      if (!row) return bad('test_wait', 429);
      const result = await sendQTNotification(db, row, true);
      if (result === 'expired') return bad('expired', 409);
      if (result !== 'accepted') return bad('send_failed', 502);
      return respond({ ok: true });
    }

    return bad();
  } catch {
    return bad('server_error', 500);
  }
}
