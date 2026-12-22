import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
export const recoveryCookie = 'qt-recovery-user';
function sign(body: string) {
  const secret = process.env.QT_ADMIN_SECRET;
  if (!secret) throw new Error('Recovery signing secret missing');
  return createHmac('sha256', secret).update('qt-recovery-v1:' + body).digest('base64url');
}
export function issueRecovery(user: string, session: string) {
  const body = Buffer.from(JSON.stringify({ user, session, expires: Date.now() + 600000 })).toString('base64url');
  return `${body}.${sign(body)}`;
}
export function validRecovery(ticket: string | undefined, user: string, session: string) {
  if (!ticket || !session) return false;
  try {
    const [body, signature, extra] = ticket.split('.');
    if (!body || !signature || extra !== undefined) return false;
    const expected = Buffer.from(sign(body));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return false;
    const value = JSON.parse(Buffer.from(body, 'base64url').toString());
    return value.user === user && value.session === session && Number.isFinite(value.expires) && value.expires > Date.now();
  } catch { return false; }
}
