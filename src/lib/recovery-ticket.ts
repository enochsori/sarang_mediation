import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const recoveryCookie = 'qt-recovery-user';
export const pendingRecoveryCookie = 'qt-recovery-pending';
export const recoveryLifetimeSeconds = 600;

function sign(purpose: string, body: string) {
  const secret = process.env.QT_ADMIN_SECRET;
  if (!secret) throw new Error('Recovery signing secret missing');
  return createHmac('sha256', secret)
    .update(purpose + ':' + body)
    .digest('base64url');
}

function seal(purpose: string, data: object) {
  const body = Buffer.from(JSON.stringify({
    ...data,
    expires: Date.now() + recoveryLifetimeSeconds * 1000,
  })).toString('base64url');
  return body + '.' + sign(purpose, body);
}

function unseal(purpose: string, ticket: string | undefined) {
  if (!ticket || ticket.length > 4096) return null;
  try {
    const [body, signature, extra] = ticket.split('.');
    if (!body || !signature || extra !== undefined) return null;
    const expected = Buffer.from(sign(purpose, body));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
    const value = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (!value || !Number.isFinite(value.expires) || value.expires <= Date.now()) return null;
    return value;
  } catch {
    return null;
  }
}

export function isRecoveryToken(token: unknown): token is string {
  // Supabase sends a URL-safe token hash; reject empty or oversized values.
  return typeof token === 'string' && /^[A-Za-z0-9_-]{16,256}$/.test(token);
}

export function issuePendingRecovery(tokenHash: string) {
  const challenge = randomBytes(24).toString('base64url');
  return {
    challenge,
    ticket: seal('qt-recovery-pending-v1', { tokenHash, challenge }),
  };
}

export function pendingRecoveryToken(ticket: string | undefined, challenge: unknown): string | null {
  if (typeof challenge !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(challenge)) return null;
  const value = unseal('qt-recovery-pending-v1', ticket);
  return value?.challenge === challenge && isRecoveryToken(value.tokenHash)
    ? value.tokenHash
    : null;
}

export function issueRecovery(user: string, session: string) {
  return seal('qt-recovery-v2', { user, session });
}

export function validRecovery(ticket: string | undefined, user: string, session: string) {
  if (!user || !session) return false;
  const value = unseal('qt-recovery-v2', ticket);
  return value?.user === user && value?.session === session;
}

export function recoveryCookieOptions(secure = process.env.NODE_ENV === 'production') {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure,
    path: '/',
    maxAge: recoveryLifetimeSeconds,
  };
}
