import 'server-only';
import { createClient } from '@/lib/supabase/server';

// A validated Supabase session identifies the account. The database assigns
// administrators by UUID, not by editable metadata or a shared password/cookie.
export async function adminAccess() {
  const client = await createClient();
  const { data, error } = await client.auth.getClaims();
  const userId = !error ? data?.claims?.sub : undefined;
  if (!userId) return { userId: null, admin: false, unavailable: false };
  const role = await client.rpc('qt_is_admin');
  return {
    userId,
    admin: !role.error && role.data === true,
    unavailable: !!role.error,
  };
}

export async function isAdmin() {
  return (await adminAccess()).admin;
}
