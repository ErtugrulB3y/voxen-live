"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Bell, Compass, Gamepad2, Heart, Home, MessageCircle, MonitorPlay, Search, Settings, Sparkles, Trophy, Users, Video, Wallet, Zap, UserRound, Radio, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Stream={id:string;streamer_id:string;title:string;category:string;started_at:string|null;streamer:{username:string;display_name:string|null;avatar_url:string|null}|null};
type Creator={id:string;username:string;display_name:string|null;avatar_url:string|null;bio:string|null};
const categories=["Tümü","FPS","Sohbet","Sandbox","MOBA","Battle Royale"];
export default function HomePage(){
 const [streams,setStreams]=useState<Stream[]>([]);
 const [creators,setCreators]=useState<Creator[]>([]);
 const [following,setFollowing]=useState<string[]>([]);
 const [userId,setUserId]=useState<string|null>(null);
 const [username,setUsername]=useState("Misafir");
 const [query,setQuery]=useState("");
 const [category,setCategory]=useState("Tümü");
 const [active,setActive]=useState("Genel Bakış");
 const [notice,setNotice]=useState("");
 const [loading,setLoading]=useState(true);
 const [busyFollow,setBusyFollow]=useState<string|null>(null);
 const supabase=useMemo(()=>createClient(),[]);
 const load=useCallback(async()=>{
  if(!supabase){setNotice("Supabase bağlantısı yapılandırılmamış.");setLoading(false);return;}
  setLoading(true);
  const [{data:{user}},{data:liveData,error:liveError},{data:creatorData},{data:followData}] = await Promise.all([
   supabase.auth.getUser(),
   supabase.from("streams").select("id,streamer_id,title,category,started_at,streamer:profiles!streams_streamer_id_fkey(username,display_name,avatar_url)").eq("status","live").order("started_at",{ascending:false}).limit(30),
   supabase.from("profiles").select("id,username,display_name,avatar_url,bio").order("created_at",{ascending:false}).limit(12),
   supabase.from("follows").select("followed_id")
  ]);
  setUserId(user?.id??null);
  if(user){
   const own=creatorData?.find((p:any)=>p.id===user.id);
   setUsername(own?.display_name||own?.username||user.email?.split("@")[0]||"Oyuncu");
   const {data:mine}=await supabase.from("follows").select("followed_id").eq("follower_id",user.id);
   setFollowing((mine??[]).map((x:any)=>x.followed_id));
  }else{setUsername("Misafir");setFollowing([]);}
  if(liveError)setNotice("Canlı yayınlar şu anda yüklenemedi.");
  setStreams((liveData??[]) as unknown as Stream[]);
  setCreators((creatorData??[]) as Creator[]);
  setLoading(false);
 },[supabase]);
 useEffect(()=>{void load();},[load]);
 const visibleStreams=streams.filter(s=>(category==="Tümü"||s.category.toLowerCase()===category.toLowerCase())&&((s.title+(s.streamer?.display_name??"")+(s.streamer?.username??"")+s.category).toLowerCase().includes(query.toLowerCase()))&&(active!=="Takip Ettiklerim"||following.includes(s.streamer_id)));
 const visibleCreators=creators.filter(c=>(c.display_name||c.username).toLowerCase().includes(query.toLowerCase()));
 async function toggleFollow(id:string){
  if(!supabase)return;
  if(!userId){window.location.href="/auth";return;}
  setBusyFollow(id);
  if(following.includes(id)){
   const {error}=await supabase.from("follows").delete().eq("follower_id",userId).eq("followed_id",id);
   if(error)setNotice("Takip kaldırma işlemi başarısız: "+error.message);else setFollowing(v=>v.filter(x=>x!==id));
  }else{
   const {error}=await supabase.from("follows").insert({follower_id:userId,followed_id:id});
   if(error)setNotice("Takip işlemi başarısız: "+error.message);else setFollowing(v=>[...v,id]);
  }
  setBusyFollow(null);
 }
 const nav=[[ "Genel Bakış",Home ],[ "Keşfet",Compass ],[ "Takip Ettiklerim",Heart ],[ "Topluluklar",Users ]] as const;
 return <main className="shell"><aside className="sidebar"><a className="brand" href="/"><span className="brandIcon"><Zap fill="currentColor"/></span> VOXEN<span className="brandLight">LIVE</span></a><small className="label">MENÜ</small>{nav.map(([n,I])=><button key={n} onClick={()=>setActive(n)} className={active===n?"nav active":"nav"}><I size={18}/>{n}{n==="Takip Ettiklerim"&&<em>{following.length}</em>}</button>)}<small className="label personal">KİŞİSEL</small><button className="nav" onClick={()=>setNotice("Cüzdan, güvenli ödeme altyapısı bağlandığında açılacak.")}><Wallet size={18}/>Cüzdanım</button><button className="nav" onClick={()=>setNotice("Başarımlar yakında.")}><Trophy size={18}/>Başarımlar</button><button className="nav" onClick={()=>window.location.href="/profile"}><Settings size={18}/>Profil ayarları</button><div className="sideBottom"><div className="creator"><Sparkles/><b>Yayınını sahneye taşı</b><p>Yayın bilgilerini ve yayın hazırlığını yönet.</p><button onClick={()=>window.location.href="/studio"}>Yayıncı merkezini aç ↗</button></div><div className="account"><span>{username[0]?.toUpperCase()||"V"}</span><div><b>{username}</b><small>{userId?"VOXEN hesabı":"Misafir ziyaretçi"}</small></div><button title="Oturumu kapat" onClick={async()=>{await supabase?.auth.signOut();window.location.href="/";}}><LogOut size={15}/></button></div></div></aside><section className="main"><header className="top"><div className="crumb">VOXEN LIVE <i>/</i> <b>{active}</b></div><div className="actions"><label className="search"><Search size={17}/><input placeholder="Yayıncı veya oyun ara..." value={query} onChange={e=>setQuery(e.target.value)}/></label><button className="bell" aria-label="Bildirimler" onClick={()=>setNotice("Henüz bildirim yok.")}><Bell size={18}/></button><button className="bell" aria-label="Profilim" onClick={()=>window.location.href=userId?"/profile":"/auth"}><UserRound size={18}/></button><button className="primary" onClick={()=>window.location.href=userId?"/studio":"/auth"}><Video size={16}/> Yayıncı merkezi</button></div></header><div className="content">{notice&&<div className="notice">{notice}<button onClick={()=>setNotice("")}>✕</button></div>}<section className="hero"><div><div className="eyebrow">● OYUNCU TOPLULUĞU</div><h1>Oyunun sahnesi <span>burada.</span></h1><p>Gerçek yayınları keşfet, yayıncıları takip et ve kendi topluluğunu oluştur.</p><div className="hero-actions"><button onClick={()=>{setActive("Keşfet");document.getElementById("live-section")?.scrollIntoView({behavior:"smooth"});}}>Yayınları keşfet <Compass size={15}/></button><button className="secondary" onClick={()=>window.location.href=userId?"/studio":"/auth"}>Yayıncı ol <Video size={15}/></button></div></div><div className="heroArt"><div><Gamepad2 size={65}/></div><b>✦</b></div></section><section className="trust-strip"><div><Radio/><span><b>Gerçek yayınlar</b><small>Yalnızca sistemde aktif olanlar</small></span></div><div><Users/><span><b>Gerçek topluluk</b><small>Üye profillerinden keşfet</small></span></div><div><ShieldCheckIcon/><span><b>Hesabın sana ait</b><small>Supabase kimlik doğrulaması</small></span></div></section><section className="section" id="live-section"><div className="sectionHead"><div><small className="eyebrow">CANLI YAYINLAR</small><h2>Şu anda yayında olanlar</h2></div><span className="data-note">Canlı veritabanından</span></div><div className="chips">{categories.map(c=><button className={category===c?"chosen":""} key={c} onClick={()=>setCategory(c)}>{c}</button>)}</div>{loading?<div className="empty">Canlı yayınlar yükleniyor…</div>:visibleStreams.length===0?<div className="empty-state"><div><Radio size={25}/></div><h3>Şu anda listelenecek canlı yayın yok</h3><p>Bir yayıncı yayınını başlattığında burada gerçek zamanlı olarak görünecek. Sahte izleyici veya canlı yayın sayısı göstermiyoruz.</p><button onClick={()=>window.location.href=userId?"/studio":"/auth"}>İlk yayınını hazırlamaya başla</button></div>:<div className="grid">{visibleStreams.map(s=><article className="stream" key={s.id}><div className="thumbnail real-live"><span className="symbol"><Radio size={48}/></span><b className="liveTag">● CANLI</b><small>{s.category}</small></div><div className="streamInfo"><div className="avatar">{(s.streamer?.display_name||s.streamer?.username||"V")[0].toUpperCase()}</div><div className="streamText"><b>{s.streamer?.display_name||s.streamer?.username||"Yayıncı"}</b><span>{s.title}</span><small>{s.category}</small></div></div></article>)}</div>}</section><section className="section creator-section"><div className="sectionHead"><div><small className="eyebrow">TOPLULUĞU KEŞFET</small><h2>Yayıncılar ve oyuncular</h2></div><span className="data-note">Kayıtlı profiller</span></div>{loading?<div className="empty">Profiller yükleniyor…</div>:visibleCreators.length===0?<div className="empty">Henüz profil bulunamadı.</div>:<div className="creator-grid">{visibleCreators.map(c=><article className="creator-card" key={c.id}><div className="creator-avatar">{c.avatar_url?<img src={c.avatar_url} alt=""/>:(c.display_name||c.username)[0].toUpperCase()}</div><div className="creator-meta"><b>{c.display_name||c.username}</b><small>@{c.username}</small><p>{c.bio||"VOXEN LIVE topluluğunun bir üyesi."}</p></div>{userId!==c.id&&<button disabled={busyFollow===c.id} className={following.includes(c.id)?"creator-follow is-following":"creator-follow"} onClick={()=>void toggleFollow(c.id)}>{busyFollow===c.id?"…":following.includes(c.id)?"Takiptesin":"Takip et"}</button>}</article>)}</div>}</section><section className="bottom"><div><Sparkles/><small className="eyebrow">YAYINCI ARAÇLARI</small><h3>Kendi sahneni kur.</h3><p>Yayın bilgilerini hazırla, yayın altyapısı bağlandığında OBS üzerinden sahneye çık.</p><button onClick={()=>window.location.href=userId?"/studio":"/auth"}>Yayıncı merkezini aç →</button></div><div><MessageCircle/><small className="eyebrow">TOPLULUK</small><h3>Takip ederek bağ kur.</h3><p>İlgini çeken yayıncıları takip et; keşif akışın gerçek profillerle şekillensin.</p><button onClick={()=>setActive("Takip Ettiklerim")}>Takip ettiklerini gör →</button></div></section><footer>© 2026 VOXEN LIVE <span>Oyuncular için, oyuncularla.</span></footer></div></section></main>
}
function ShieldCheckIcon(){return <span className="shield-mark">✓</span>}
