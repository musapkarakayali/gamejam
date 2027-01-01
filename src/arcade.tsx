import { showcase } from "./api";
import { Application } from "./application";
import React, { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Gamepad2,
  LayoutDashboard,
  MapPin,
  Stars,
} from "lucide-react";
import { Avatar, Runner } from "./runner";
import "./arcade.css";

type Jam = {
  name: string;
  place: string;
  start: string;
  end: string;
  status: string;
  id: number;
};
const day = (s: string) =>
  new Date(s + "T12:00").toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
export function Arcade({
  events,
  current,
}: {
  events: Jam[];
  current: number;
}) {
  const open = events.filter((e) => e.status === "Başvurular açık");
  const event = open.find((e) => e.id === current) || open[0];
  const [tint, pick] = useState(0),
    [done, finish] = useState(""),
    [demo, preview] = useState(false);
  return (
    <div className="arcade">
      <div className="arc-wrap">
        <header>
          <div className="brand">
            <Gamepad2 size={34} />
            JamBase
          </div>
          {!showcase ? (
            <nav className="arc-nav">
              <a href="#ogrenci">
                {sessionStorage.student ? "Öğrenci panelim" : "Öğrenci girişi"}
              </a>
              <a href="#panel">
                <LayoutDashboard size={16} />
                Yönetim paneli
              </a>
            </nav>
          ) : (
            <span className="open">Oyun geliştirme kampı</span>
          )}
        </header>
        {event ? (
          <>
            <div className="intro">
              <span className="open">
                <u />
                Başvurular açık
              </span>
              {open.length > 1 && (
                <select
                  aria-label="Etkinlik"
                  value={event.id}
                  onChange={(e) => {
                    localStorage.event = e.target.value;
                    location.reload();
                  }}
                >
                  {open.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
              )}
              <h1>
                {event.name}
                <Stars aria-hidden />
              </h1>
              <div className="meta">
                <span>
                  <CalendarDays size={16} />
                  {day(event.start)} – {day(event.end)}
                </span>
                <span>
                  <MapPin size={16} />
                  {event.place}
                </span>
              </div>
            </div>
            <div className="lobby">
              <div>
                <Runner tint={tint} />
                <div className="player">
                  <div>
                    <h2>Karakterini seç</h2>
                    <p>Dikenleri aş, kristalleri topla ve kaleye ulaş.</p>
                  </div>
                  <div>
                    {["Nane", "Çilek", "Limon"].map((name, i) => (
                      <button
                        key={name}
                        aria-label={name}
                        aria-pressed={tint === i}
                        onClick={(e) => {
                          pick(i);
                          e.currentTarget.blur();
                        }}
                      >
                        <Avatar tint={i} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="entry" id="form">
                {done ? (
                  <div role="status">
                    <CheckCircle2 size={40} />
                    <h2>Başvurun alındı!</h2>
                    <p>
                      {showcase
                        ? "Kaydını Yönetici → Başvurular bölümünde inceleyebilirsin."
                        : demo
                          ? "Deneme kaydın geliştirici panelindeki Başvurular listesine gönderildi."
                          : "Başvurun etkinlik yöneticisine gönderildi."}{" "}
                      Başvuru kodunu sakla. Tekrar giriş yaparken e-posta
                      adresinle birlikte bu kodu kullanacaksın.
                    </p>
                    <code className="passcode">{done}</code>
                    <a href="#ogrenci" className="portal">
                      Öğrenci panelime git <ArrowRight size={16} />
                    </a>
                    {showcase && (
                      <a href="#panel" className="follow">
                        Yönetici olarak incele →
                      </a>
                    )}
                    <button onClick={() => finish("")}>
                      Yeni başvuru <ArrowRight size={16} />
                    </button>
                  </div>
                ) : (
                  <>
                    <h2>Jam’e katıl</h2>
                    <p>
                      {showcase
                        ? "Örnek bilgilerle başvur. Üst menüden yöneticiye geçip başvurunu değerlendir."
                        : "Oyun isteğe bağlı. Puanın başvurunu etkilemez."}
                    </p>
                    <a className="follow" href="#ogrenci">
                      Başvurdum, durumumu gör →
                    </a>
                    <Application
                      key={event.id}
                      eventId={event.id}
                      finish={(code, test) => {
                        finish(code);
                        preview(test);
                      }}
                    />
                  </>
                )}
              </div>
            </div>
          </>
        ) : (
          <h1>Henüz açık başvuru yok.</h1>
        )}
      </div>
    </div>
  );
}
