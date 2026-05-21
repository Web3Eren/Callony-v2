// src/App.jsx
// ✅ Bu dosyada Anthropic API key YOKTUR.
// ✅ AI çağrıları sadece /api/ai endpoint'ine yapılır.

import { useState, useEffect, useRef } from "react";
import { HOTELS, FAQS } from "./data/hotels.js";
import { searchAll, buildHotelContext } from "./utils/search.js";

const GOOGLE_FONTS = `@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700&family=Inter:wght@400;500;600&display=swap');`;

// ─── RENK SİSTEMİ ────────────────────────────────────────────
const C = {
  bg:       "#0B1120",
  surface:  "#0F1829",
  surface2: "#131e33",
  surface3: "#172238",
  border:   "#1a2a42",
  border2:  "#1f3350",
  cyan:     "#38BDF8",
  cyanDim:  "rgba(56,189,248,0.10)",
  cyanGlow: "rgba(56,189,248,0.18)",
  gold:     "#D4AF37",
  goldDim:  "rgba(212,175,55,0.12)",
  text:     "#E8EFF8",
  textSub:  "#8A9FBA",
  textDim:  "#3D5470",
  green:    "#34D399",
  greenDim: "rgba(52,211,153,0.10)",
  red:      "#F87171",
  redDim:   "rgba(248,113,113,0.10)",
  amber:    "#FBBF24",
};

const QUICK_ACCESS = [
  { id: "hotels",   icon: "🏨", label: "Oteller",           sub: "3 aktif otel" },
  { id: "visa",     icon: "📋", label: "Vize & Pasaport",   sub: "SSS & şablonlar" },
  { id: "transfer", icon: "🚐", label: "Transfer",          sub: "Havalimanı bilgileri" },
  { id: "scripts",  icon: "💬", label: "Satış Scriptleri",  sub: "İtiraz cevapları" },
  { id: "whatsapp", icon: "📱", label: "WhatsApp Mesajları", sub: "Hazır şablonlar" },
  { id: "general",  icon: "❓", label: "Genel SSS",          sub: "Check-in, bagaj, ödeme" },
];

const QUICK_SEARCHES = [
  "Rixos aquapark", "adult only şarm", "çocuk kulübü",
  "balayı", "pasaport 6 ay", "transfer şarm", "golf villa",
];

// ─── YARDIMCI BİLEŞENLER ─────────────────────────────────────

function HotelBadge({ type }) {
  const map = {
    "top-seller": { label: "🔥 En Çok Satan", color: C.amber,  bg: "rgba(251,191,36,0.12)" },
    "vip":        { label: "⭐ VIP",           color: C.gold,   bg: C.goldDim },
    "balayı":     { label: "💑 Balayı",        color: "#F9A8D4", bg: "rgba(249,168,212,0.1)" },
    "adult-only": { label: "18+ Adult Only",   color: C.red,    bg: C.redDim },
    "aile":       { label: "👨‍👩‍👧 Aile Dostu",  color: C.green,  bg: C.greenDim },
  };
  const b = map[type];
  if (!b) return null;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", padding: "2px 9px",
      borderRadius: 99, fontSize: 10, fontWeight: 600, letterSpacing: 0.3,
      color: b.color, background: b.bg, border: `1px solid ${b.color}44`,
      whiteSpace: "nowrap", fontFamily: "Inter, sans-serif",
    }}>
      {b.label}
    </span>
  );
}

function Chip({ icon, label, color, bg }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "3px 9px", borderRadius: 99, fontSize: 10, fontWeight: 600,
      color, background: bg, border: `1px solid ${color}44`,
      fontFamily: "Inter, sans-serif",
    }}>
      {icon} {label}
    </span>
  );
}

function SectionLabel({ children }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 700, color: C.textDim,
      letterSpacing: 2, textTransform: "uppercase",
      marginBottom: 12, fontFamily: "Inter, sans-serif",
    }}>
      {children}
    </div>
  );
}

function CopyBtn({ text, label = "WhatsApp'a Kopyala" }) {
  const [ok, setOk] = useState(false);
  const handle = () => {
    navigator.clipboard.writeText(text);
    setOk(true);
    setTimeout(() => setOk(false), 2200);
  };
  return (
    <button onClick={handle} style={{
      display: "flex", alignItems: "center", gap: 7,
      padding: "9px 18px", borderRadius: 9,
      border: `1px solid ${ok ? C.green : C.cyan}`,
      background: ok ? C.greenDim : C.cyanDim,
      color: ok ? C.green : C.cyan,
      cursor: "pointer", fontSize: 12, fontWeight: 600,
      fontFamily: "Inter, sans-serif", transition: "all .2s", letterSpacing: 0.3,
    }}>
      {ok ? "✓ Kopyalandı!" : `📋 ${label}`}
    </button>
  );
}

// ─── DETAIL PANEL ─────────────────────────────────────────────
function DetailPanel({ hotel, onClose }) {
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    const handle = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [onClose]);

  const tabs = [
    { id: "overview",    label: "Genel Bakış" },
    { id: "rooms",       label: "Oda Tipleri" },
    { id: "restaurants", label: "Restoranlar" },
    { id: "sales",       label: "Satış & İtiraz" },
    { id: "whatsapp",    label: "WhatsApp" },
  ];

  return (
    <>
      <div onClick={onClose} style={{
        position: "fixed", inset: 0, background: "rgba(5,10,20,.75)",
        zIndex: 200, backdropFilter: "blur(4px)",
      }} />
      <div style={{
        position: "fixed", top: 0, right: 0, bottom: 0,
        width: "min(680px,100vw)", background: C.surface,
        borderLeft: `1px solid ${C.border2}`, zIndex: 201,
        display: "flex", flexDirection: "column",
        animation: "slideIn .22s cubic-bezier(.16,1,.3,1)",
      }}>
        {/* Header */}
        <div style={{
          padding: "20px 24px 0", borderBottom: `1px solid ${C.border}`, flexShrink: 0,
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 2, marginBottom: 4, fontFamily: "Inter, sans-serif", fontWeight: 500 }}>
                {hotel.region.toUpperCase()}
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: C.text, marginBottom: 8, fontFamily: "Poppins, sans-serif", lineHeight: 1.2 }}>
                {hotel.name}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {hotel.badges.map((b) => <HotelBadge key={b} type={b} />)}
                <span style={{
                  fontSize: 10, color: C.cyan, background: C.cyanDim,
                  padding: "2px 9px", borderRadius: 99,
                  border: `1px solid ${C.cyan}44`, fontWeight: 600, fontFamily: "Inter, sans-serif",
                }}>
                  {hotel.concept}
                </span>
              </div>
            </div>
            <button onClick={onClose} style={{
              width: 34, height: 34, borderRadius: 8, flexShrink: 0,
              border: `1px solid ${C.border2}`, background: "transparent",
              color: C.textSub, cursor: "pointer", fontSize: 18,
              display: "flex", alignItems: "center", justifyContent: "center", marginLeft: 12,
            }}>×</button>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 2, overflowX: "auto" }}>
            {tabs.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                padding: "8px 14px", background: "transparent", border: "none",
                color: tab === t.id ? C.cyan : C.textSub,
                borderBottom: `2px solid ${tab === t.id ? C.cyan : "transparent"}`,
                cursor: "pointer", fontSize: 12, fontWeight: 600,
                fontFamily: "Inter, sans-serif", transition: "all .15s",
                whiteSpace: "nowrap", letterSpacing: 0.3,
              }}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px 40px" }}>

          {/* GENEL BAKIŞ */}
          {tab === "overview" && (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 20 }}>
                {[
                  ["Havuz",       `${hotel.pools} adet`,               C.cyan],
                  ["Check-in",    hotel.checkin,                        C.green],
                  ["Check-out",   hotel.checkout,                       C.textSub],
                  ["Aquapark",    hotel.hasAquapark ? "✓ Var" : "✗ Yok", hotel.hasAquapark ? C.green : C.red],
                  ["Çocuk Kulübü", hotel.hasKidsClub ? hotel.kidsAge : "Yok", hotel.hasKidsClub ? C.green : C.textSub],
                  ["Yaş Sınırı",  hotel.ageLimit > 0 ? `${hotel.ageLimit}+` : "Yok", hotel.ageLimit > 0 ? C.amber : C.textSub],
                ].map(([l, v, col]) => (
                  <div key={l} style={{ background: C.surface2, borderRadius: 10, padding: "10px 13px", border: `1px solid ${C.border}` }}>
                    <div style={{ fontSize: 10, color: C.textDim, marginBottom: 4, fontFamily: "Inter, sans-serif", letterSpacing: 0.5 }}>{l.toUpperCase()}</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: col, fontFamily: "Inter, sans-serif" }}>{v}</div>
                  </div>
                ))}
              </div>

              <SectionLabel>💪 Güçlü Yönler</SectionLabel>
              {hotel.strengths.map((s, i) => (
                <div key={i} style={{ display: "flex", gap: 10, marginBottom: 8, alignItems: "flex-start" }}>
                  <span style={{ color: C.cyan, fontSize: 14, flexShrink: 0, marginTop: 1 }}>›</span>
                  <span style={{ fontSize: 13, color: C.text, lineHeight: 1.55, fontFamily: "Inter, sans-serif" }}>{s}</span>
                </div>
              ))}

              <div style={{ marginTop: 20 }}>
                <SectionLabel>⚠️ Önemli Notlar</SectionLabel>
                {hotel.importantNotes.map((n, i) => (
                  <div key={i} style={{
                    fontSize: 12, color: C.textSub, padding: "7px 12px",
                    background: C.goldDim, border: `1px solid ${C.gold}33`,
                    borderRadius: 8, marginBottom: 7, fontFamily: "Inter, sans-serif",
                  }}>{n}</div>
                ))}
              </div>
            </div>
          )}

          {/* ODA TİPLERİ */}
          {tab === "rooms" && (
            <div>
              <SectionLabel>🛏 Oda Tipleri</SectionLabel>
              {hotel.roomTypes.map((r, i) => (
                <div key={i} style={{
                  padding: "13px 16px", background: C.surface2, borderRadius: 10,
                  border: `1px solid ${C.border}`, marginBottom: 10,
                }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: C.text, marginBottom: 4, fontFamily: "Poppins, sans-serif" }}>{r.name}</div>
                  <div style={{ display: "flex", gap: 16 }}>
                    <span style={{ fontSize: 12, color: C.cyan, fontFamily: "Inter, sans-serif" }}>📐 {r.size}</span>
                    <span style={{ fontSize: 12, color: C.textSub, fontFamily: "Inter, sans-serif" }}>🪟 {r.view}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* RESTORANLAR */}
          {tab === "restaurants" && (
            <div>
              <SectionLabel>🍽 Restoranlar & Barlar</SectionLabel>
              {hotel.restaurants.map((r, i) => (
                <div key={i} style={{
                  padding: "13px 16px", background: C.surface2, borderRadius: 10,
                  border: `1px solid ${C.border}`, marginBottom: 10,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: C.text, fontFamily: "Poppins, sans-serif" }}>{r.name}</span>
                    <span style={{ fontSize: 11, color: C.cyan, fontFamily: "Inter, sans-serif" }}>{r.hours}</span>
                  </div>
                  <div style={{ fontSize: 12, color: C.textSub, fontFamily: "Inter, sans-serif" }}>
                    {r.cuisine}
                    {r.note && <span style={{ color: C.amber }}> · ⚠️ {r.note}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SATIŞ & İTİRAZ */}
          {tab === "sales" && (
            <div>
              <SectionLabel>🎯 Hedef Müşteri</SectionLabel>
              <div style={{
                padding: "12px 16px", background: C.cyanDim,
                border: `1px solid ${C.cyan}33`, borderRadius: 10,
                marginBottom: 20, fontSize: 13, color: C.text, fontFamily: "Inter, sans-serif",
              }}>
                {hotel.targetCustomer}
              </div>

              <SectionLabel>💬 İtiraz Cevapları</SectionLabel>
              {hotel.objections.map((o, i) => (
                <div key={i} style={{
                  marginBottom: 14, background: C.surface2,
                  borderRadius: 10, border: `1px solid ${C.border}`, overflow: "hidden",
                }}>
                  <div style={{
                    padding: "10px 16px", background: "rgba(56,189,248,0.07)",
                    borderBottom: `1px solid ${C.border}`,
                    fontSize: 13, fontWeight: 600, color: C.cyan, fontFamily: "Inter, sans-serif",
                  }}>
                    ❓ {o.q}
                  </div>
                  <div style={{ padding: "10px 16px", fontSize: 13, color: C.text, lineHeight: 1.6, fontFamily: "Inter, sans-serif" }}>
                    {o.a}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* WHATSAPP */}
          {tab === "whatsapp" && (
            <div>
              <SectionLabel>📱 Hazır WhatsApp Mesajı</SectionLabel>
              <div style={{
                background: "#0a1520", border: `1px solid ${C.cyan}33`,
                borderRadius: 12, padding: "16px 18px", marginBottom: 14,
              }}>
                <pre style={{
                  margin: 0, whiteSpace: "pre-wrap", fontSize: 13,
                  color: C.text, fontFamily: "Inter, sans-serif", lineHeight: 1.8,
                }}>
                  {hotel.whatsapp}
                </pre>
              </div>
              <CopyBtn text={hotel.whatsapp} />
              <div style={{
                marginTop: 16, padding: "12px 16px",
                background: C.goldDim, border: `1px solid ${C.gold}33`,
                borderRadius: 10, fontSize: 12, color: C.gold, fontFamily: "Inter, sans-serif",
              }}>
                💡 Mesajı kopyaladıktan sonra müşteri adını ve tarih bilgisini ekleyin.
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ─── OTEL KARTI ───────────────────────────────────────────────
function HotelCard({ hotel, onClick }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: C.surface, borderRadius: 16, overflow: "hidden",
        cursor: "pointer", transition: "all .2s",
        border: `1px solid ${hov ? C.cyan + "55" : C.border}`,
        transform: hov ? "translateY(-2px)" : "translateY(0)",
        boxShadow: hov ? `0 8px 32px rgba(56,189,248,0.08)` : "none",
      }}
    >
      <div style={{ height: 140, overflow: "hidden", position: "relative" }}>
        <img src={hotel.image} alt={hotel.name} style={{
          width: "100%", height: "100%", objectFit: "cover",
          transition: "transform .4s", transform: hov ? "scale(1.04)" : "scale(1)",
        }} />
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(to bottom, transparent 40%, rgba(11,17,32,.85))",
        }} />
        <div style={{ position: "absolute", bottom: 10, left: 12, display: "flex", gap: 5, flexWrap: "wrap" }}>
          {hotel.badges.map((b) => <HotelBadge key={b} type={b} />)}
        </div>
      </div>

      <div style={{ padding: "14px 16px" }}>
        <div style={{ fontSize: 10, color: C.textDim, letterSpacing: 2, marginBottom: 4, fontFamily: "Inter, sans-serif", fontWeight: 600 }}>
          {hotel.region.toUpperCase()}
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 3, fontFamily: "Poppins, sans-serif", lineHeight: 1.2 }}>
          {hotel.name}
        </div>
        <div style={{ fontSize: 11, color: C.textSub, marginBottom: 12, fontFamily: "Inter, sans-serif" }}>
          {"★".repeat(hotel.stars)} · {hotel.concept}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {hotel.hasAquapark  && <Chip icon="🌊" label="Aquapark"      color={C.cyan}  bg={C.cyanDim} />}
          {hotel.hasKidsClub  && <Chip icon="👧" label="Çocuk Kulübü" color={C.green} bg={C.greenDim} />}
          {hotel.hasPrivateBeach && <Chip icon="🏖" label="Özel Plaj"  color={C.gold}  bg={C.goldDim} />}
          {hotel.ageLimit > 0 && <Chip icon="🔞" label={`${hotel.ageLimit}+ Only`} color={C.red} bg={C.redDim} />}
        </div>
        <div style={{
          marginTop: 12, fontSize: 11, fontWeight: 600,
          color: C.cyan, fontFamily: "Inter, sans-serif",
          opacity: hov ? 1 : 0, transition: ".2s",
          display: "flex", alignItems: "center", gap: 4,
        }}>
          Detayları Görüntüle →
        </div>
      </div>
    </div>
  );
}

// ─── FAQ KARTI ────────────────────────────────────────────────
function FaqCard({ faq }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{
      background: C.surface,
      border: `1px solid ${open ? C.border2 : C.border}`,
      borderRadius: 12, overflow: "hidden", transition: "border-color .2s",
    }}>
      <button onClick={() => setOpen(!open)} style={{
        width: "100%", padding: "13px 18px", background: "transparent",
        border: "none", color: C.text, cursor: "pointer",
        display: "flex", justifyContent: "space-between", alignItems: "center",
        textAlign: "left", fontSize: 13, fontFamily: "Inter, sans-serif",
        fontWeight: 500, gap: 12,
      }}>
        <div>
          <span style={{
            fontSize: 9, fontWeight: 700, color: C.cyan, letterSpacing: 2,
            display: "block", marginBottom: 3,
          }}>
            {faq.category.toUpperCase()}
          </span>
          {faq.question}
        </div>
        <span style={{
          color: C.cyan, fontSize: 18, flexShrink: 0,
          transform: open ? "rotate(45deg)" : "none", transition: ".2s",
        }}>+</span>
      </button>
      {open && (
        <div style={{ padding: "0 18px 16px", borderTop: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 13, color: C.textSub, lineHeight: 1.75, margin: "12px 0 14px", fontFamily: "Inter, sans-serif" }}>
            {faq.answer}
          </div>
          {faq.whatsapp && (
            <>
              <div style={{
                background: "#0a1520", border: `1px solid ${C.border2}`,
                borderRadius: 10, padding: "12px 14px", marginBottom: 10,
              }}>
                <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontSize: 12, color: C.text, fontFamily: "Inter, sans-serif", lineHeight: 1.75 }}>
                  {faq.whatsapp}
                </pre>
              </div>
              <CopyBtn text={faq.whatsapp} />
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── AI PANEL ─────────────────────────────────────────────────
function AiPanel({ onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const send = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: q }]);
    setLoading(true);

    try {
      // ✅ Sadece /api/ai endpoint'ine istek atılır — API key frontend'de YOK
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          hotelContext: buildHotelContext(HOTELS),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Sunucu hatası");
      }

      setMessages((m) => [...m, { role: "assistant", text: data.answer }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "assistant", text: `Hata: ${err.message}` }]);
    }

    setLoading(false);
  };

  return (
    <div style={{
      position: "fixed", bottom: 90, right: 28,
      width: "min(380px, calc(100vw - 56px))",
      background: C.surface, border: `1px solid ${C.border2}`,
      borderRadius: 16, zIndex: 149, overflow: "hidden",
      boxShadow: "0 16px 64px rgba(0,0,0,.5)",
      animation: "fadeUp .2s ease",
      display: "flex", flexDirection: "column",
    }}>
      {/* Header */}
      <div style={{
        padding: "14px 18px", borderBottom: `1px solid ${C.border}`,
        background: C.surface2, display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 8, height: 8, borderRadius: "50%",
            background: C.cyan, boxShadow: `0 0 8px ${C.cyan}`,
            animation: "pulse 2s infinite",
          }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.text, fontFamily: "Poppins, sans-serif" }}>Callony AI</div>
            <div style={{ fontSize: 10, color: C.textDim, fontFamily: "Inter, sans-serif" }}>Satış Asistanı</div>
          </div>
        </div>
        <button onClick={onClose} style={{
          background: "transparent", border: "none", color: C.textDim,
          cursor: "pointer", fontSize: 18, lineHeight: 1,
        }}>×</button>
      </div>

      {/* Messages */}
      <div style={{ height: 240, overflowY: "auto", padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
        {messages.length === 0 && (
          <div style={{ textAlign: "center", color: C.textDim, fontSize: 12, marginTop: 48, fontFamily: "Inter, sans-serif" }}>
            <div style={{ fontSize: 24, marginBottom: 8 }}>✨</div>
            Soru sorun, satış scripti alın
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
            <div style={{
              maxWidth: "85%", padding: "9px 13px", borderRadius: 12,
              background: m.role === "user" ? C.cyanDim : C.surface2,
              border: `1px solid ${m.role === "user" ? C.cyan + "44" : C.border}`,
              fontSize: 12, color: C.text, lineHeight: 1.6, fontFamily: "Inter, sans-serif",
            }}>
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: "flex", gap: 5, paddingLeft: 4 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{
                width: 7, height: 7, borderRadius: "50%", background: C.cyan,
                animation: `pulse 1s ease ${i * 0.18}s infinite`,
              }} />
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: "10px 14px", borderTop: `1px solid ${C.border}`,
        background: C.surface2, display: "flex", gap: 8,
      }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Balayı çiftine nasıl anlatırım?"
          style={{
            flex: 1, padding: "8px 12px", borderRadius: 8,
            border: `1px solid ${C.border2}`, background: C.bg,
            color: C.text, fontSize: 12, outline: "none", fontFamily: "Inter, sans-serif",
          }}
        />
        <button
          onClick={send}
          disabled={loading}
          style={{
            padding: "8px 14px", borderRadius: 8,
            background: `linear-gradient(135deg, ${C.cyan}, #0ea5e9)`,
            border: "none", color: "#fff", cursor: loading ? "not-allowed" : "pointer",
            fontSize: 12, fontWeight: 600, fontFamily: "Inter, sans-serif",
            opacity: loading ? 0.6 : 1,
          }}
        >
          →
        </button>
      </div>
    </div>
  );
}

// ─── ANA UYGULAMA ─────────────────────────────────────────────
export default function App() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ hotels: [], faqs: [] });
  const [selected, setSelected] = useState(null);
  const [aiOpen, setAiOpen] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setResults(searchAll(query, HOTELS, FAQS)), 160);
    return () => clearTimeout(t);
  }, [query]);

  const isSearching = query.trim().length >= 2;
  const total = results.hotels.length + results.faqs.length;

  return (
    <>
      <style>{GOOGLE_FONTS}{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: ${C.bg}; }
        ::-webkit-scrollbar-thumb { background: ${C.border2}; border-radius: 4px; }
        input::placeholder { color: ${C.textDim}; }
        @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes fadeUp  { from { transform: translateY(8px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes pulse   { 0%,100% { opacity: .4; } 50% { opacity: 1; } }
      `}</style>

      <div style={{ background: C.bg, minHeight: "100vh", color: C.text, fontFamily: "Inter, sans-serif" }}>

        {/* ── HEADER ── */}
        <div style={{
          background: C.surface, borderBottom: `1px solid ${C.border}`,
          padding: "0 28px", height: 60, display: "flex", alignItems: "center", gap: 20,
          position: "sticky", top: 0, zIndex: 100,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 9, flexShrink: 0,
              background: `linear-gradient(135deg, ${C.cyan}, #0ea5e9)`,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17,
            }}>✈️</div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.text, fontFamily: "Poppins, sans-serif", letterSpacing: -0.2 }}>Callony</div>
              <div style={{ fontSize: 9, color: C.textDim, letterSpacing: 2, fontWeight: 600 }}>TRAVEL OPS</div>
            </div>
          </div>

          <div style={{ width: 1, height: 28, background: C.border }} />

          <div style={{ flex: 1, maxWidth: 520, position: "relative" }}>
            <span style={{
              position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
              fontSize: 14, color: C.textDim, pointerEvents: "none",
            }}>🔍</span>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Otel, soru veya anahtar kelime arayın…"
              style={{
                width: "100%", padding: "8px 36px 8px 36px", borderRadius: 9,
                border: `1px solid ${query ? C.cyan + "66" : C.border2}`,
                background: C.surface2, color: C.text, fontSize: 13,
                outline: "none", fontFamily: "Inter, sans-serif", transition: "border-color .2s",
              }}
            />
            {query && (
              <button onClick={() => setQuery("")} style={{
                position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                background: "transparent", border: "none", color: C.textDim, cursor: "pointer", fontSize: 16,
              }}>×</button>
            )}
          </div>

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              fontSize: 11, color: C.textDim, padding: "4px 10px", borderRadius: 6,
              background: C.surface2, border: `1px solid ${C.border}`, fontFamily: "Inter, sans-serif",
            }}>🇪🇬 Şarm El Şeyh</div>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.green, boxShadow: `0 0 6px ${C.green}` }} />
            <div style={{ fontSize: 12, color: C.textSub }}>Canlı</div>
          </div>
        </div>

        {/* ── İÇERİK ── */}
        <div style={{ maxWidth: 1120, margin: "0 auto", padding: "32px 24px" }}>

          {/* ANA SAYFA */}
          {!isSearching && (
            <div style={{ animation: "fadeUp .3s ease" }}>
              <div style={{ textAlign: "center", marginBottom: 40, paddingTop: 8 }}>
                <div style={{ fontSize: 26, fontWeight: 700, color: C.text, marginBottom: 8, fontFamily: "Poppins, sans-serif", letterSpacing: -0.5 }}>
                  Mısır Otel Bilgi Sistemi
                </div>
                <div style={{ fontSize: 13, color: C.textSub, marginBottom: 24, fontFamily: "Inter, sans-serif" }}>
                  Şarm El Şeyh · Rixos Koleksiyonu
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
                  {QUICK_SEARCHES.map((q) => (
                    <button key={q} onClick={() => { setQuery(q); inputRef.current?.focus(); }}
                      style={{
                        padding: "6px 14px", borderRadius: 99,
                        border: `1px solid ${C.border2}`, background: "transparent",
                        color: C.textSub, cursor: "pointer", fontSize: 12,
                        fontFamily: "Inter, sans-serif", transition: "all .15s",
                      }}
                      onMouseOver={(e) => { e.currentTarget.style.borderColor = C.cyan; e.currentTarget.style.color = C.cyan; }}
                      onMouseOut={(e) => { e.currentTarget.style.borderColor = C.border2; e.currentTarget.style.color = C.textSub; }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hızlı Erişim */}
              <div style={{ marginBottom: 40 }}>
                <SectionLabel>HIZLI ERİŞİM</SectionLabel>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10 }}>
                  {QUICK_ACCESS.map((item) => (
                    <div key={item.id}
                      style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 16px", cursor: "pointer", transition: "all .18s" }}
                      onMouseOver={(e) => { e.currentTarget.style.borderColor = C.cyan + "55"; e.currentTarget.style.boxShadow = `0 4px 20px ${C.cyanGlow}`; }}
                      onMouseOut={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.boxShadow = "none"; }}
                    >
                      <div style={{ fontSize: 22, marginBottom: 8 }}>{item.icon}</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: C.text, marginBottom: 3, fontFamily: "Poppins, sans-serif" }}>{item.label}</div>
                      <div style={{ fontSize: 11, color: C.textDim, fontFamily: "Inter, sans-serif" }}>{item.sub}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Oteller */}
              <div style={{ marginBottom: 40 }}>
                <SectionLabel>AKTİF OTELLER ({HOTELS.length})</SectionLabel>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: 16 }}>
                  {HOTELS.map((h) => <HotelCard key={h.id} hotel={h} onClick={() => setSelected(h)} />)}
                </div>
              </div>

              {/* SSS */}
              <div>
                <SectionLabel>SIK SORULAN SORULAR ({FAQS.length})</SectionLabel>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {FAQS.map((f) => <FaqCard key={f.id} faq={f} />)}
                </div>
              </div>
            </div>
          )}

          {/* ARAMA SONUÇLARI */}
          {isSearching && (
            <div style={{ animation: "fadeUp .2s ease" }}>
              <div style={{ marginBottom: 20 }}>
                <span style={{ fontSize: 13, color: C.textSub }}>
                  "<span style={{ color: C.text, fontWeight: 600 }}>{query}</span>"{" "}
                  <span style={{ color: total > 0 ? C.cyan : C.red, fontWeight: 700 }}>
                    {total > 0 ? `${total} sonuç` : "Sonuç bulunamadı"}
                  </span>
                </span>
              </div>

              {results.hotels.length > 0 && (
                <div style={{ marginBottom: 28 }}>
                  <SectionLabel>OTELLER ({results.hotels.length})</SectionLabel>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: 16 }}>
                    {results.hotels.map((h) => <HotelCard key={h.id} hotel={h} onClick={() => setSelected(h)} />)}
                  </div>
                </div>
              )}

              {results.faqs.length > 0 && (
                <div>
                  <SectionLabel>SIK SORULAN SORULAR ({results.faqs.length})</SectionLabel>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {results.faqs.map((f) => <FaqCard key={f.id} faq={f} />)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── FLOATING AI BUTTON ── */}
        <button
          onClick={() => setAiOpen(!aiOpen)}
          style={{
            position: "fixed", bottom: 28, right: 28,
            width: 52, height: 52, borderRadius: "50%",
            background: `linear-gradient(135deg, ${C.cyan}, #0ea5e9)`,
            border: "none", color: "#fff", fontSize: 22, cursor: "pointer", zIndex: 150,
            boxShadow: "0 4px 24px rgba(56,189,248,0.4)", transition: "transform .2s",
            display: "flex", alignItems: "center", justifyContent: "center",
            transform: aiOpen ? "scale(.9)" : "scale(1)",
          }}
        >
          {aiOpen ? "×" : "✨"}
        </button>

        {/* ── AI PANEL ── */}
        {aiOpen && <AiPanel onClose={() => setAiOpen(false)} />}

        {/* ── DETAIL PANEL ── */}
        {selected && <DetailPanel hotel={selected} onClose={() => setSelected(null)} />}
      </div>
    </>
  );
}
