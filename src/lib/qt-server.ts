import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { getMaxSelectableDate } from '@/lib/date-policy';
export function qtDb(admin: boolean) {
  if (!admin) return supabase;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('Admin database key missing');
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
export function todayToronto() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export async function maxDate(admin: boolean, today: string) {
  const publicMax = getMaxSelectableDate(today);
  if (!admin) return publicMax;
  const { data, error } = await qtDb(true).from('meditations').select('publish_date').order('publish_date', { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error('Unable to load preview range');
  return data?.publish_date && data.publish_date > publicMax ? data.publish_date as string : publicMax;
}
