import { timingSafeEqual } from 'node:crypto';
import { pushConfig, pushDb, sendQTNotification, type PushRow } from '@/lib/qt-push-server';

export const maxDuration = 60;

function allowed(request: Request) {
  const secret = process.env.QT_PUSH_CRON_SECRET;
  if (!secret || secret.length < 32) return false;
  const expected = Buffer.from('Bearer ' + secret);
  const actual = Buffer.from(request.headers.get('authorization') ?? '');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function POST(request: Request) {
  if (!allowed(request)) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!pushConfig()) return Response.json({ error: 'not_configured' }, { status: 503 });
  try {
    const db = pushDb();
    const { data, error } = await db.rpc('qt_claim_due_pushes', { p_limit: 200 });
    if (error) throw new Error('claim failed');
    const rows = (data ?? []) as PushRow[];
    const counts = { accepted: 0, failed: 0, expired: 0 };
    // Bounded fan-out. No unbounded jobs or per-recipient invocation.
    // Five-second network timeout x 8 waves for at most 200 subscriptions.
    for (let i = 0; i < rows.length; i += 25) {
      const batch = await Promise.allSettled(rows.slice(i, i + 25).map(row => sendQTNotification(db, row)));
      for (const result of batch) counts[result.status === 'fulfilled' ? result.value : 'failed']++;
    }
    return Response.json({ claimed: rows.length, ...counts }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'dispatch_failed' }, { status: 500 });
  }
}
