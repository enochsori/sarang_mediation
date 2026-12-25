import { NextResponse } from 'next/server';
import {
  isRecoveryToken,
  issuePendingRecovery,
  pendingRecoveryCookie,
  recoveryCookieOptions,
} from '@/lib/recovery-ticket';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get('token_hash');

  const failure = () => {
    const response = NextResponse.redirect(
      new URL('/forgot-password?error=recovery', url.origin),
      303
    );
    response.headers.set('Cache-Control', 'private, no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
  };

  // The GET request never consumes the email link or creates a session.
  // Old PKCE recovery URLs are not accepted by this endpoint.
  if (!isRecoveryToken(tokenHash) || url.searchParams.has('code')) {
    return failure();
  }

  try {
    const { challenge, ticket } = issuePendingRecovery(tokenHash);
    const next = new URL('/auth/recovery/confirm', url.origin);
    next.searchParams.set('challenge', challenge);

    const response = NextResponse.redirect(next, 303);
    response.headers.set('Cache-Control', 'private, no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    response.cookies.set(
      pendingRecoveryCookie,
      ticket,
      recoveryCookieOptions(url.protocol === 'https:')
    );
    return response;
  } catch {
    return failure();
  }
}
