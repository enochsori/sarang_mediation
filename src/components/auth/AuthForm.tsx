'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, MailCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import AuthLayout, { useAuthAppearance } from './AuthLayout';
export default function AuthForm({ signup = false }: { signup?: boolean }) {
  const a = useAuthAppearance(); const { t, isNight: n } = a;
  const router = useRouter();
  const [name,setName]=useState(''); const [email,setEmail]=useState('');
  const [password,setPassword]=useState(''); const [confirm,setConfirm]=useState('');
  const [show,setShow]=useState(false); const [busy,setBusy]=useState(false);
  const [error,setError]=useState<keyof typeof t | null>(null); const [success,setSuccess]=useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if(busy)return; setError(null);
    if(signup && !name.trim()){setError('nameRequired');return;}
    if(signup && (password.length<8 || password!==confirm)){setError('mismatch');return;}
    setBusy(true);
    try {
      const client=createClient();
      const result=signup ? await client.auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim()},emailRedirectTo:`${window.location.origin}/auth/callback`}}) : await client.auth.signInWithPassword({email:email.trim(),password});
      if(result.error){const code=result.error.code;setError(code==='email_not_confirmed'?'unconfirmed':code==='invalid_credentials'?'invalid':code==='over_email_send_rate_limit'?'rate':'retry');return;}
      if(signup && !result.data.session){setSuccess(true);return;}
      router.replace('/');router.refresh();
    } catch {setError('retry');} finally {setBusy(false);}
  }
  const input=`h-12 w-full rounded-xl border px-3 text-base outline-none focus:ring-2 ${n?'bg-[#1A1F26] border-[#3A4452] focus:ring-[#D4AF37]':'bg-white border-[#CBD5E1] focus:ring-[#2563EB]'}`;
  const primary=`flex h-12 w-full items-center justify-center gap-2 rounded-xl font-bold disabled:opacity-50 ${n?'bg-[#D4AF37] text-[#1A1F26]':'bg-[#1E3A5F] text-white'}`;
  const link=n?'text-[#E6C35C]':'text-[#2563EB]';
  return <AuthLayout appearance={a}>{success?<div className="space-y-4 text-center"><MailCheck className="mx-auto" size={44}/><h2 className="text-xl font-bold">{t.checkEmail}</h2><p className="break-all text-sm">{email}</p><p className="text-sm">{t.emailHelp}</p><Link href="/login" className={primary}>{t.login}</Link></div>:<>
    <h2 className="text-xl font-bold">{signup?t.signup:t.login}</h2><p className="mb-6 mt-2 text-sm opacity-80">{signup?t.signupIntro:t.intro}</p>
    <form onSubmit={submit} className="space-y-4">
      {signup&&<label className="block text-sm font-semibold">{t.name}<input className={`${input} mt-2`} autoComplete="name" required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>}
      <label className="block text-sm font-semibold">{t.email}<input className={`${input} mt-2`} type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></label>
      <div><label htmlFor="auth-password" className="block text-sm font-semibold">{t.password}</label><div className="relative mt-2"><input id="auth-password" className={`${input} pr-12`} type={show?'text':'password'} autoComplete={signup?'new-password':'current-password'} minLength={signup?8:undefined} required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" aria-label={t.show} aria-pressed={show} onClick={()=>setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2">{show?<EyeOff size={20}/>:<Eye size={20}/>}</button></div>{signup&&<p className="mt-1 text-xs opacity-80">{t.passwordHint}</p>}</div>
      {signup&&<label className="block text-sm font-semibold">{t.confirm}<input className={`${input} mt-2`} type={show?'text':'password'} autoComplete="new-password" required value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>}
      {error&&<p role="alert" className={`rounded-lg p-3 text-sm ${n?'bg-red-950 text-red-200':'bg-red-50 text-red-700'}`}>{t[error]}</p>}
      <button type="submit" disabled={busy} className={primary}>{busy&&<Loader2 size={18} className="animate-spin"/>}{busy?t.busy:signup?t.signup:t.login}</button>
    </form>{!signup&&<Link href="/forgot-password" className={`mt-4 block text-center text-sm font-semibold ${link}`}>{t.forgot}</Link>}<div className="mt-6 border-t border-current/15 pt-5 text-center text-sm">{signup?t.existing:t.newUser}{' '}<Link href={signup?'/login':'/signup'} className={`font-semibold ${link}`}>{signup?t.login:t.signup}</Link></div>
  </>}</AuthLayout>;
}
