"use client";
import { FormEvent,useEffect,useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Radio, Video, ShieldCheck, LoaderCircle, Plus, ExternalLink, CircleHelp } from "lucide-react";
type OwnStream={id:string;title:string;category:string;status:string;created_at:string};
const categories=["VALORANT","Counter-Strike 2","League of Legends","Minecraft","PUBG: Battlegrounds","Fortnite","Just Chatting","Other"];
export default function StudioPage(){
 const router=useRouter();
 const [userId,setUserId]=useState<string|null>(null);
 const [title,setTitle]=useState("");
 const [category,setCategory]=useState("VALORANT");
 const [playbackUrl,setPlaybackUrl]=useState("");
 const [streams,setStreams]=useState<OwnStream[]>([]);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [success,setSuccess]=useState("");
 const supabase=createClient();
 useEffect(()=>{let active=true;(async()=>{
  if(!supabase){setError("Supabase ayarları bulunamadı.");setLoading(false);return;}
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){router.replace("/auth");return;}
  if(!active)return;setUserId(user.id);
  const {data,error}=await supabase.from("streams").select("id,title,category,status,created_at").eq("streamer_id",user.id).order("created_at",{ascending:false}).limit(10);
  if(!active)return;if(error)setError(error.message);else setStreams(data??[]);
  setLoading(false);
 })();return()=>{active=false};},[router]);
 async function createBroadcast(e:FormEvent){
  e.preventDefault();setError("");setSuccess("");
  if(!supabase||!userId)return;
  if(title.trim().length<3){setError("Yayın başlığı en az 3 karakter olmalı.");return;}
  setSaving(true);
  const normalizedPlayback=playbackUrl.trim();
  if(normalizedPlayback){try{const parsed=new URL(normalizedPlayback);if(parsed.protocol!=="https:"&&parsed.protocol!=="http:")throw new Error();}catch{setError("Video bağlantısı geçerli bir HTTP veya HTTPS adresi olmalı.");setSaving(false);return;}}
  const {data,error}=await supabase.from("streams").insert({streamer_id:userId,title:title.trim(),category,status:normalizedPlayback?"live":"offline",started_at:normalizedPlayback?new Date().toISOString():null,ingest_type:"rtmp",playback_url:normalizedPlayback||null}).select("id,title,category,status,created_at").single();
  if(error)setError("Yayın taslağı oluşturulamadı: "+error.message);
  else{setStreams(old=>[data,...old]);setTitle("");setPlaybackUrl("");setSuccess(normalizedPlayback?"Harici video bağlantılı yayın kaydı oluşturuldu ve canlı listesine eklendi. Bağlantının gerçekten yayın verdiğinden emin ol.":"Yayın taslağın kaydedildi; canlı yayın olarak gösterilmiyor.");}
  setSaving(false);
 }
 return <main className="studio-shell"><header className="studio-top"><Link href="/" className="studio-back"><ArrowLeft size={16}/> VOXEN LIVE'a dön</Link><div className="studio-brand"><span><Video size={18}/></span> YAYINCI MERKEZİ</div><Link href="/profile" className="studio-profile">Profilim</Link></header><div className="studio-wrap"><div className="studio-heading"><div className="studio-kicker"><Radio size={14}/> CREATOR STUDIO</div><h1>Yayınını hazırla.</h1><p>Yayın bilgilerini yönet, geçmiş yayınlarını gör ve yayın altyapısı bağlandığında sahneye çık.</p></div><div className="studio-grid"><section className="studio-panel"><div className="studio-panel-title"><div><span className="studio-icon"><Video size={18}/></span><h2>Yeni yayın ayarları</h2></div><span className="offline-pill">Şu an çevrimdışı</span></div><form onSubmit={createBroadcast}><label>Yayın başlığı<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} minLength={3} required placeholder="Örn. Ranked maçları — birlikte oynuyoruz"/></label><label>Oyun / kategori<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(x=><option key={x}>{x}</option>)}</select></label><label>HLS / video oynatma bağlantısı (isteğe bağlı)<input type="url" value={playbackUrl} onChange={e=>setPlaybackUrl(e.target.value)} placeholder="https://.../index.m3u8"/><small>Harici bir yayın servisinden aldığın HTTPS oynatma adresi. RTMP yayın alımı bu alandan kurulmaz.</small></label>{error&&<div className="studio-error">{error}</div>}{success&&<div className="studio-success">{success}</div>}<button className="studio-submit" disabled={saving}>{saving?<LoaderCircle className="spin"/>:<Plus size={17}/>} Yayın ayarlarını kaydet</button></form><div className="studio-note"><ShieldCheck size={16}/><span>Bu işlem yalnızca yayın taslağı oluşturur. Uygulama, RTMP sunucusu bağlı olmadığı için seni canlı göstermez ve sahte izleyici sayısı üretmez.</span></div></section><section className="studio-panel requirements"><div className="studio-panel-title"><div><span className="studio-icon"><CircleHelp size={18}/></span><h2>Canlı yayın bağlantısı</h2></div></div><p>OBS veya mobil yayın gönderebilmek için VOXEN LIVE'a bir yayın alım ve video dağıtım servisi bağlanmalı.</p><div className="requirement-row"><b>RTMP ingest sunucusu</b><span className="not-ready">Bağlanmadı</span></div><div className="requirement-row"><b>HLS / playback dağıtımı</b><span className="not-ready">Bağlanmadı</span></div><div className="requirement-row"><b>Canlı sohbet</b><span className="planned">Veritabanı hazır · UI sırada</span></div><div className="studio-note"><ExternalLink size={15}/><span>Sunucu adresi ve gizli yayın anahtarı, gerçek servis kurulmadan oluşturulmayacak. Güvenlik için yayın anahtarını herkese açık istemci koduna koymuyoruz.</span></div></section></div><section className="studio-panel studio-history"><div className="studio-panel-title"><div><span className="studio-icon"><Radio size={18}/></span><h2>Yayınların</h2></div><span className="history-count">{streams.length} kayıt</span></div>{loading?<p className="studio-muted">Yayın kayıtları yükleniyor…</p>:streams.length===0?<div className="studio-empty">Henüz yayın taslağın yok. İlk yayın ayarlarını yukarıdan oluşturabilirsin.</div>:<div className="studio-list">{streams.map(s=><div className="studio-list-item" key={s.id}><div><b>{s.title}</b><small>{s.category} · {new Date(s.created_at).toLocaleDateString("tr-TR")}</small></div><span className={s.status==="live"?"live-status":"offline-status"}>{s.status==="live"?"CANLI":s.status==="ended"?"SONLANDI":"ÇEVRİMDIŞI"}</span></div>)}</div>}</section><footer className="studio-footer">VOXEN LIVE · Creator Studio</footer></div></main>
}
