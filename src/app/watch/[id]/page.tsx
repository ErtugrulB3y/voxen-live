"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Gamepad2, LoaderCircle, MessageCircle, Send, ShieldCheck, UserRound, WifiOff } from "lucide-react";

type Stream = {
  id: string; streamer_id: string; title: string; category: string;
  status: string; started_at: string | null; thumbnail_url: string | null;
  playback_url: string | null;
  streamer: { username: string; display_name: string | null; avatar_url: string | null } | null;
};
type ChatMessage = {
  id: string; stream_id: string; sender_id: string; body: string; created_at: string;
  sender: { username: string; display_name: string | null; avatar_url: string | null } | null;
};

export default function WatchPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();
  const [stream, setStream] = useState<Stream | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [chatError, setChatError] = useState("");
  const [viewerCount, setViewerCount] = useState(0);
  const presenceKey = useRef("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadMessages = useCallback(async () => {
    if (!supabase || !params.id) return;
    const { data, error: queryError } = await supabase
      .from("chat_messages")
      .select("id,stream_id,sender_id,body,created_at,sender:profiles!chat_messages_sender_id_fkey(username,display_name,avatar_url)")
      .eq("stream_id", params.id)
      .order("created_at", { ascending: true })
      .limit(100);
    if (queryError) { setChatError("Sohbet henüz hazır değil. Veritabanı güncellemesini uygulayın."); return; }
    setMessages((data ?? []) as unknown as ChatMessage[]);
  }, [supabase, params.id]);

  useEffect(() => {
    let alive = true;
    if (!supabase) { setError("Supabase bağlantısı yapılandırılmamış."); setLoading(false); return; }
    (async () => {
      const [{ data: { user } }, { data, error: streamError }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("streams")
          .select("id,streamer_id,title,category,status,started_at,thumbnail_url,playback_url,streamer:profiles!streams_streamer_id_fkey(username,display_name,avatar_url)")
          .eq("id", params.id).maybeSingle()
      ]);
      if (!alive) return;
      setUserId(user?.id ?? null);
      if (streamError || !data) setError("Bu yayın bulunamadı veya artık erişilebilir değil.");
      else setStream(data as unknown as Stream);
      setLoading(false);
      await loadMessages();
    })();
    const channel = supabase.channel("voxen-chat-" + params.id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: "stream_id=eq." + params.id }, () => void loadMessages())
      .subscribe();
    return () => { alive = false; void supabase.removeChannel(channel); };
  }, [supabase, params.id, loadMessages]);

  useEffect(() => {
    if (!supabase || !stream) return;
    if (!presenceKey.current) presenceKey.current = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "viewer-" + Date.now() + "-" + Math.random().toString(36).slice(2);
    const channel = supabase.channel("voxen-viewers-" + stream.id, { config: { presence: { key: presenceKey.current } } });
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      setViewerCount(Object.values(state).reduce((total, entries) => total + entries.length, 0));
    });
    channel.subscribe(async status => {
      if (status === "SUBSCRIBED") {
        await channel.track({ user_id: userId, connected_at: new Date().toISOString() });
      }
    });
    return () => { void supabase.removeChannel(channel); };
  }, [supabase, stream?.id, userId]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);

  async function sendMessage(e: FormEvent) {
    e.preventDefault();
    const body = message.trim();
    if (!body || !supabase || !stream || sending) return;
    if (!userId) { router.push("/auth"); return; }
    setSending(true); setChatError("");
    const { error: insertError } = await supabase.from("chat_messages").insert({
      stream_id: stream.id, sender_id: userId, body
    });
    if (insertError) setChatError("Mesaj gönderilemedi. Sohbet tablosu ve izinlerini kontrol edin.");
    else setMessage("");
    setSending(false);
    if (!insertError) await loadMessages();
  }

  const streamerName = stream?.streamer?.display_name || stream?.streamer?.username || "Yayıncı";
  return <main className="watch-shell">
    <header className="watch-topbar">
      <Link href="/" className="watch-back"><ArrowLeft size={17}/> <span>VOXEN LIVE</span></Link>
      <span className="watch-top-label">CANLI YAYIN</span>
      <Link href={userId ? "/studio" : "/auth"} className="watch-start">Yayın başlat</Link>
    </header>
    {loading ? <div className="watch-loading"><LoaderCircle className="spin" size={24}/> Yayın yükleniyor…</div> :
    error ? <div className="watch-error"><WifiOff size={25}/><h1>Yayın açılamadı</h1><p>{error}</p><Link href="/">Ana sayfaya dön</Link></div> :
    stream && <div className="watch-layout">
      <section className="watch-main">
        <div className="watch-player">
          {stream.status === "live" && stream.playback_url ?
            <video key={stream.playback_url} src={stream.playback_url} controls autoPlay playsInline poster={stream.thumbnail_url || undefined}/>
            : <div className="watch-player-empty">
                {stream.thumbnail_url ? <img src={stream.thumbnail_url} alt="Yayın kapağı"/> : <Gamepad2 size={54}/>}
                <div className="watch-player-overlay"><span>{stream.status === "live" ? "YAYIN AKIŞI BEKLENİYOR" : "YAYIN ŞU AN ÇEVRİMDIŞI"}</span><p>{stream.status === "live" ? "Yayıncı video bağlantısını henüz eklemedi." : "Yayıncı canlı yayına geçtiğinde video burada görünecek."}</p></div>
              </div>}
        </div>
        <div className="watch-title-row">
          <div><div className="watch-category">{stream.category}</div><h1>{stream.title}</h1>
            <div className="watch-streamer"><span className="watch-avatar">{stream.streamer?.avatar_url ? <img src={stream.streamer.avatar_url} alt=""/> : streamerName[0]?.toUpperCase()}</span><span><b>{streamerName}</b><small>@{stream.streamer?.username || "yayinci"}</small></span></div>
          </div>
          <div className="watch-title-status"><span className={stream.status === "live" ? "watch-live-state" : "watch-offline-state"}>{stream.status === "live" ? "CANLI" : "ÇEVRİMDIŞI"}</span><span className="watch-viewers"><UserRound size={13}/> {viewerCount} izleyici</span></div>
        </div>
        <div className="watch-safety"><ShieldCheck size={16}/> İzleyici sayıları ve yayın durumu veritabanından alınır; sahte aktiflik gösterilmez.</div>
      </section>
      <aside className="watch-chat">
        <div className="watch-chat-head"><MessageCircle size={17}/><b>Canlı sohbet</b><span>{messages.length} mesaj</span></div>
        <div className="watch-chat-list">
          {messages.length === 0 ? <div className="watch-chat-empty"><MessageCircle size={24}/><b>Sohbeti başlat</b><span>İlk mesajı sen gönder.</span></div> :
            messages.map(m => <div className="watch-message" key={m.id}><span className="watch-message-avatar">{m.sender?.avatar_url ? <img src={m.sender.avatar_url} alt=""/> : (m.sender?.display_name || m.sender?.username || "V")[0].toUpperCase()}</span><div><b>{m.sender?.display_name || m.sender?.username || "Oyuncu"}</b><p>{m.body}</p></div></div>)}
          <div ref={bottomRef}/>
        </div>
        {chatError && <div className="watch-chat-error">{chatError}</div>}
        <form className="watch-chat-form" onSubmit={sendMessage}>
          <input value={message} onChange={e=>setMessage(e.target.value)} maxLength={500} placeholder={userId ? "Mesajını yaz…" : "Sohbet için giriş yap"} aria-label="Sohbet mesajı"/>
          <button disabled={sending || !message.trim()} aria-label="Mesaj gönder">{sending ? <LoaderCircle className="spin" size={17}/> : <Send size={17}/>}</button>
        </form>
        <div className="watch-chat-foot"><UserRound size={13}/> Topluluk kurallarına uygun sohbet et.</div>
      </aside>
    </div>}
  </main>;
}
