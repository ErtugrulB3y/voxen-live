"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Camera, LoaderCircle, Save, ShieldCheck, UserRound, Zap } from "lucide-react";

type Profile={username:string;display_name:string|null;bio:string;avatar_url:string|null};
export default function ProfilePage(){
 const router=useRouter();
 const [profile,setProfile]=useState<Profile>({username:"",display_name:"",bio:"",avatar_url:""});
 const [email,setEmail]=useState("");
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");
 useEffect(()=>{let alive=true;(async()=>{
  const supabase=createClient();
  if(!supabase){if(alive){setError("Supabase yapılandırması bulunamadı.");setLoading(false);}return;}
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user){router.replace("/auth");return;}
  const {data,error:profileError}=await supabase.from("profiles").select("username,display_name,bio,avatar_url").eq("id",user.id).single();
  if(!alive)return;
  setEmail(user.email??"");
  if(data)setProfile({username:data.username??"",display_name:data.display_name??"",bio:data.bio??"",avatar_url:data.avatar_url??""});
  else if(profileError)setError("Profil bilgileri yüklenemedi: "+profileError.message);
  setLoading(false);
 })();return()=>{alive=false};},[router]);
 async function save(e:FormEvent){
  e.preventDefault();setSaving(true);setError("");setNotice("");
  const supabase=createClient();if(!supabase){setError("Supabase yapılandırması bulunamadı.");setSaving(false);return;}
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){router.replace("/auth");return;}
  const username=profile.username.trim().toLowerCase();
  if(!/^[a-z0-9_]{3,24}$/.test(username)){setError("Kullanıcı adı 3-24 karakter olmalı; yalnızca harf, rakam ve alt çizgi kullan.");setSaving(false);return;}
  const {error}=await supabase.from("profiles").update({username,display_name:profile.display_name?.trim()||username,bio:profile.bio.trim(),avatar_url:profile.avatar_url?.trim()||null,updated_at:new Date().toISOString()}).eq("id",user.id);
  if(error)setError(error.code==="23505"?"Bu kullanıcı adı zaten kullanılıyor.":error.message);
  else setNotice("Profilin kaydedildi.");
  setSaving(false);
 }
 async function logout(){const supabase=createClient();await supabase?.auth.signOut();router.replace("/auth");}
 if(loading)return <main className="profile-shell"><div className="profile-card"><LoaderCircle className="spin"/> Profil yükleniyor…</div></main>;
 return <main className="profile-shell"><Link href="/" className="profile-back"><ArrowLeft size={16}/> Ana sayfaya dön</Link><section className="profile-card"><div className="profile-brand"><span><Zap fill="currentColor"/></span> VOXEN<span>LIVE</span></div><div className="profile-kicker"><UserRound size={15}/> YAYINCI PROFİLİN</div><h1>Profilini düzenle.</h1><p className="profile-sub">Topluluğun seni tanısın. Profil bilgilerini istediğin zaman güncelleyebilirsin.</p><div className="profile-email"><ShieldCheck size={15}/><span>{email}</span></div><form onSubmit={save}><label>Kullanıcı adı<input required minLength={3} maxLength={24} value={profile.username} onChange={e=>setProfile({...profile,username:e.target.value})}/><small>Profil bağlantında kullanılacak. Harf, rakam ve _</small></label><label>Görünen ad<input maxLength={40} value={profile.display_name??""} onChange={e=>setProfile({...profile,display_name:e.target.value})} placeholder="Toplulukta görünecek adın"/></label><label>Profil fotoğrafı URL'si<input type="url" value={profile.avatar_url??""} onChange={e=>setProfile({...profile,avatar_url:e.target.value})} placeholder="https://..."/><small><Camera size={12}/> Görseli herkese açık bir bağlantıdan ekleyebilirsin.</small></label><label>Hakkımda<textarea rows={4} maxLength={300} value={profile.bio} onChange={e=>setProfile({...profile,bio:e.target.value})} placeholder="Oyunların, yayınların ve kendin hakkında…"/></label>{error&&<div className="profile-error">{error}</div>}{notice&&<div className="profile-success">{notice}</div>}<button className="profile-save" disabled={saving}>{saving?<LoaderCircle className="spin" size={17}/>:<Save size={17}/>} Değişiklikleri kaydet</button></form><button className="profile-logout" onClick={logout}>Oturumu kapat</button></section></main>;
}
