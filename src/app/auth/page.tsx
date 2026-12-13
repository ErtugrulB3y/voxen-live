"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Eye, EyeOff, Gamepad2, LoaderCircle, ShieldCheck, Zap } from "lucide-react";

export default function AuthPage(){
 const [mode,setMode]=useState<"login"|"signup">("signup");
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [username,setUsername]=useState("");
 const [showPassword,setShowPassword]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 async function submit(e:FormEvent){
  e.preventDefault();setBusy(true);setMessage("");setError("");
  const supabase=createClient();
  if(!supabase){setError("Supabase bağlantısı henüz yapılandırılmadı. .env.local dosyasına proje URL ve anon key eklenmeli.");setBusy(false);return;}
  try{
   if(mode==="signup"){
    const {data,error}=await supabase.auth.signUp({email,password,options:{data:{username:username.trim()}}});
    if(error)throw error;
    if(data.session){window.location.href="/";return;}
    setMessage("Kayıt isteğin alındı. E-posta adresine gelen doğrulama bağlantısını kontrol et.");
   }else{
    const {error}=await supabase.auth.signInWithPassword({email,password});
    if(error)throw error;
    window.location.href="/";
   }
  }catch(err){setError(err instanceof Error?err.message:"İşlem tamamlanamadı.");}
  finally{setBusy(false);}
 }
 return <main className="auth-shell"><Link href="/" className="auth-back"><ArrowLeft size={16}/> Ana sayfaya dön</Link><section className="auth-card"><div className="auth-brand"><span><Zap fill="currentColor"/></span> VOXEN<span>LIVE</span></div><div className="auth-kicker"><Gamepad2 size={15}/> OYUNUN TOPLULUĞUNA KATIL</div><h1>{mode==="signup"?"Sahne senin.":"Tekrar hoş geldin."}</h1><p className="auth-sub">{mode==="signup"?"VOXEN LIVE hesabını oluştur, yayıncıları keşfet ve kendi topluluğunu kur.":"Hesabına giriş yap ve topluluğuna kaldığın yerden katıl."}</p><div className="auth-tabs"><button className={mode==="signup"?"selected":""} onClick={()=>{setMode("signup");setError("");setMessage("")}}>Kayıt ol</button><button className={mode==="login"?"selected":""} onClick={()=>{setMode("login");setError("");setMessage("")}}>Giriş yap</button></div><form onSubmit={submit}>{mode==="signup"&&<label>Kullanıcı adı<input required minLength={3} maxLength={24} value={username} onChange={e=>setUsername(e.target.value)} placeholder="ör. voxenoyuncu"/></label>}<label>E-posta adresi<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="ornek@email.com"/></label><label>Şifre<div className="password-field"><input required minLength={8} type={showPassword?"text":"password"} autoComplete={mode==="signup"?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="En az 8 karakter"/><button type="button" onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>{error&&<div className="auth-error">{error}</div>}{message&&<div className="auth-success">{message}</div>}<button className="auth-submit" disabled={busy}>{busy?<LoaderCircle className="spin" size={17}/>:null}{mode==="signup"?"Hesap oluştur":"Giriş yap"}</button></form><div className="auth-note"><ShieldCheck size={15}/> Şifren güvenli kimlik doğrulama altyapısında yönetilir.</div></section><footer className="auth-footer">© 2026 VOXEN LIVE · Oyuncular için, oyuncularla.</footer></main>;
}
