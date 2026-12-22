'use client';
import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import {Eye,EyeOff,Loader2,MailCheck} from 'lucide-react';
import AuthLayout,{useAuthAppearance} from './AuthLayout';
import {createClient} from '@/lib/supabase/client';
import {resetPassword} from '@/app/reset-password/actions';
export default function RecoveryForm({reset=false,allowed=false,invalidLink=false}:{reset?:boolean;allowed?:boolean;invalidLink?:boolean}){
 const a=useAuthAppearance(); const {t,isNight:n}=a;
 const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [confirm,setConfirm]=useState('');
 const [show,setShow]=useState(false); const [busy,setBusy]=useState(false); const [done,setDone]=useState(false);
 const [error,setError]=useState<keyof typeof t|null>(null);
 const input=`h-12 w-full rounded-xl border px-3 text-base outline-none focus:ring-2 ${n?'bg-[#1A1F26] border-[#3A4452] focus:ring-[#D4AF37]':'bg-white border-[#CBD5E1] focus:ring-[#2563EB]'}`;
 const primary=`flex h-12 w-full items-center justify-center gap-2 rounded-xl font-bold disabled:opacity-50 ${n?'bg-[#D4AF37] text-[#1A1F26]':'bg-[#1E3A5F] text-white'}`;
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy)return;setError(null);
 if(reset&&(!allowed||password.length<8||password!==confirm)){setError(allowed?'mismatch':'resetInvalid');return;}
 setBusy(true);try{
 if(reset){const result=await resetPassword(password);if(result!=='ok'){setError(result);return;}}
 else {const {error}=await createClient().auth.resetPasswordForEmail(email.trim(),{redirectTo:`${window.location.origin}/auth/recovery`});if(error){if(error.status===429){setError('rate');return;}if(error.status!==400&&error.status!==404){setError('retry');return;}}}
 setPassword('');setConfirm('');setDone(true);
 }catch{setError('retry');}finally{setBusy(false);}}
 return <AuthLayout appearance={a}><h2 className="text-xl font-bold">{reset?t.resetTitle:t.forgot}</h2>
 {done?<div className="mt-5 space-y-4 text-center" role="status"><MailCheck className="mx-auto" size={40}/><p>{reset?t.resetDone:t.resetSent}</p><Link href="/login" className={primary}>{t.login}</Link></div>:reset&&!allowed?<div className="mt-5 space-y-4"><p role="alert">{t.resetInvalid}</p><Link href="/forgot-password" className={primary}>{t.forgot}</Link></div>:<form onSubmit={submit} className="mt-5 space-y-4">
 {!reset?<><p className="text-sm opacity-80">{t.forgotIntro}</p><label className="block text-sm font-semibold">{t.email}<input className={`${input} mt-2`} type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label></>:<><label className="block text-sm font-semibold" htmlFor="new-password">{t.password}</label><div className="relative"><input id="new-password" className={`${input} pr-12`} type={show?'text':'password'} autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" aria-label={t.show} aria-pressed={show} onClick={()=>setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2">{show?<EyeOff size={20}/>:<Eye size={20}/>}</button></div><p className="text-xs opacity-80">{t.passwordHint}</p><label className="block text-sm font-semibold">{t.confirm}<input className={`${input} mt-2`} type={show?'text':'password'} autoComplete="new-password" required minLength={8} value={confirm} onChange={e=>setConfirm(e.target.value)}/></label></>}
 {invalidLink&&!error&&!done&&<p role="alert" className="text-sm text-red-500">{t.resetInvalid}</p>}{error&&<p role="alert" className="text-sm text-red-500">{t[error]}</p>}<button disabled={busy} className={primary}>{busy&&<Loader2 size={18} className="animate-spin"/>}{busy?t.busy:reset?t.changePassword:t.sendReset}</button><Link href="/login" className="block text-center text-sm underline">{t.login}</Link></form>}</AuthLayout>;
}
