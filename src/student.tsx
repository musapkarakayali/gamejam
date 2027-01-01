import { api, showcase } from "./api";
import { QuestHub } from "./quest-hub";
import React, { useState, useEffect } from "react";
import { ArrowRight, Gamepad2, LogOut } from "lucide-react";
import { Avatar } from "./runner";
import "./student.css";

export type Card = {
  person: {
    id: number;
    name: string;
    email: string;
    role: string;
    status: string;
    team: number | null;
    position?: number;
    day: string;
  };
  event: { id: number; name: string; place: string };
  agenda: { name: string; day: string; place: string; time: string }[];
};
export function Student({ admin = false }: { admin?: boolean }) {
  const [enabled, enable] = useState(false);
  useEffect(() => {
    api("/api/demo")
      .then((r) => r.json())
      .then((d) => enable(d.enabled))
      .catch(() => enable(false));
  }, []);
  async function preview(status = "") {
    warn("");
    wait(true);
    try {
      const res = await api("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: admin ? "organizer" : "student", status }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        warn(data.error || "Örnek oturum açılamadı.");
        return;
      }
      if (admin) {
        sessionStorage.organizer = data.token;
        sessionStorage.demoEvent = "1";
        location.reload();
      } else {
        sessionStorage.student = data.token;
        await refresh();
      }
    } catch {
      warn("Bağlantı kurulamadı.");
    } finally {
      wait(false);
    }
  }
  const [card, set] = useState<Card>(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  async function refresh() {
    wait(true);
    warn("");
    try {
      const token = sessionStorage.student;
      const res = await api("/api/me", {
        headers: { Authorization: "Bearer " + token },
      });
      if (token !== sessionStorage.student) return;
      if (!res.ok) {
        delete sessionStorage.student;
        set(undefined);
        warn(
          "Oturum sona erdi. E-posta ve güncel başvuru kodunla tekrar giriş yap.",
        );
        return;
      }
      set(await res.json());
    } catch {
      warn("Bağlantı kurulamadı.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (!admin && sessionStorage.student) refresh();
  }, []);
  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    try {
      const res = await api(admin ? "/api/manager" : "/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        warn(
          res.status === 429
            ? "Bir dakika sonra yeniden dene."
            : admin
              ? "E-posta veya parola hatalı."
              : "E-posta veya başvuru kodu hatalı.",
        );
        return;
      }
      if (admin) {
        sessionStorage.organizer = (await res.json()).token;
        delete sessionStorage.adminError;
        location.reload();
        return;
      }
      sessionStorage.student = (await res.json()).token;
      await refresh();
    } catch {
      warn("Bağlantı kurulamadı.");
    } finally {
      wait(false);
    }
  }
  const p = card?.person;
  return (
    <div className="arcade">
      <div className="arc-wrap">
        <header>
          <a href="#oyna">
            <div className="brand">
              <Gamepad2 size={34} />
              JamBase
            </div>
          </a>
          {card ? (
            <button
              onClick={() => {
                api("/api/logout", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + sessionStorage.student,
                  },
                  body: "{}",
                });
                delete sessionStorage.student;
                set(undefined);
                warn("");
              }}
            >
              <LogOut size={17} />
              Çıkış yap
            </button>
          ) : (
            <a href="#oyna">Ana sayfa</a>
          )}
        </header>
        {card && p ? (
          <QuestHub
            key={p.id}
            card={card}
            busy={busy}
            refresh={refresh}
            error={error}
          />
        ) : (
          <div className="entry login">
            <Avatar tint={admin ? 2 : 0} />
            <h2>{admin ? "Yönetici girişi" : "Öğrenci girişi"}</h2>
            {!admin || !showcase ? (
              <>
                <p>
                  {admin
                    ? "Kalıcı başvuruları yönetici hesabınla incele. İlk parola .env.organizer dosyasında."
                    : "Başvurunda kullandığın e-posta adresini ve kayıt sonunda verilen kodu gir."}
                </p>
                <form onSubmit={login}>
                  <label>
                    E-posta
                    <input
                      type="email"
                      name="email"
                      defaultValue={admin ? "yonetim@jambase.local" : ""}
                      autoComplete="username"
                      required
                    />
                  </label>
                  <label>
                    {admin ? "Parola" : "Başvuru kodu"}
                    <input
                      name="code"
                      type="password"
                      required
                      autoComplete="current-password"
                    />
                  </label>
                  {error && <div role="alert">{error}</div>}
                  {admin && sessionStorage.adminError && (
                    <div role="alert">Oturum sona erdi. Yeniden giriş yap.</div>
                  )}
                  <button disabled={busy}>
                    Giriş yap <ArrowRight size={17} />
                  </button>
                </form>
              </>
            ) : null}
            {!admin && (
              <>
                <p>
                  Kodun yoksa veya kaybettiysen organizatörden yeni kod iste.
                </p>
                <a href="#oyna">İlk kez mi geliyorsun? Başvuru yap →</a>
              </>
            )}
            {enabled && (
              <div className="dev-access">
                <h3>
                  <Gamepad2 size={20} /> Geliştirici girişi
                </h3>
                <p>
                  {showcase
                    ? "Öğrenci durumlarından birini seçerek incele."
                    : "Yalnızca örnek kayıtlar ve deneme başvuruları burada görünür. Sunucu yeniden başlayınca sıfırlanır."}
                </p>
                {admin ? (
                  <button disabled={busy} onClick={() => preview()}>
                    Organizatör olarak gir <ArrowRight size={16} />
                  </button>
                ) : (
                  ["Kabul edildi", "Bekliyor", "Reddedildi"].map(
                    (status, i) => (
                      <button
                        disabled={busy}
                        key={status}
                        onClick={() => preview(status)}
                      >
                        <Avatar tint={i} />
                        {
                          [
                            "Kabul edilen öğrenci",
                            "Başvurusu bekleyen öğrenci",
                            "Başvurusu reddedilen öğrenci",
                          ][i]
                        }
                        <ArrowRight size={16} />
                      </button>
                    ),
                  )
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
