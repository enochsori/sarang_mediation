import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
export const COOKIE = 'qt_admin_preview';
const TTL = 8 * 60 * 60;
function sign(value: string) {
  const secret = process.env.QT_ADMIN_SECRET;
  if (!secret || secret.length < 32) return null;
  return createHmac('sha256', secret).update(value).digest('hex');
}
export function equal(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
export async function isAdmin() {
  const token = (await cookies()).get(COOKIE)?.value ?? '';
  const [expiry, signature, extra] = token.split('.');
  if (!expiry || !signature || extra || !/^\d+$/.test(expiry) || Number(expiry) <= Date.now()) return false;
  const expected = sign(expiry);
  return !!expected && equal(signature, expected);
}
export async function login(password: string) {
  const expected = process.env.QT_ADMIN_PASSWORD;
  if (!expected || expected.length < 16 || !equal(password, expected)) return false;
  const expiry = String(Date.now() + TTL * 1000);
  const signature = sign(expiry);
  if (!signature) return false;
  (await cookies()).set(COOKIE, `${expiry}.${signature}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: TTL });
  return true;
}
export async function logout() { (await cookies()).delete(COOKIE); }
