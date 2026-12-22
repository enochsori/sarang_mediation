import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  issueRecovery,
  recoveryCookie,
} from '@/lib/recovery-ticket';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');

  const fail = NextResponse.redirect(
    new URL('/forgot-password?error=recovery', url.origin)
  );

  // 기존 재설정 쿠키 삭제
  fail.cookies.delete(recoveryCookie);

  if (!code) {
    return fail;
  }

  const client = await createClient();

  // 인증 코드 검증 및 세션 생성
  const { data, error } =
    await client.auth.exchangeCodeForSession(code);

  if (error || !data.user || !data.session) {
    return fail;
  }

  // 인증 세션 검증
  const { data: verified, error: claimsError } =
    await client.auth.getClaims();

  const session = verified?.claims?.session_id;

  if (
    claimsError ||
    typeof session !== 'string' ||
    verified?.claims?.sub !== data.user.id
  ) {
    return fail;
  }

  // 비밀번호 재설정 페이지로 이동
  const response = NextResponse.redirect(
    new URL('/reset-password', url.origin)
  );

  // 서명된 비밀번호 재설정 쿠키 생성
  response.cookies.set(
    recoveryCookie,
    issueRecovery(data.user.id, session),
    {
      httpOnly: true,
      sameSite: 'lax',
      secure: url.protocol === 'https:',
      path: '/',
      maxAge: 600,
    }
  );

  return response;
}