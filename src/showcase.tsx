import { useEffect, useState } from "react";
import {
  RotateCcw,
  Gamepad2,
  GraduationCap,
  LayoutDashboard,
} from "lucide-react";
import { api } from "./api";
import "./showcase.css";

export function DemoBar() {
  const [temp, mark] = useState(false);
  const [hash, route] = useState(location.hash);
  const [busy, wait] = useState(false);
  useEffect(() => {
    const navigate = () => route(location.hash);
    const warn = () => mark(true);
    window.addEventListener("hashchange", navigate);
    window.addEventListener("jam-temporary", warn);
    return () => {
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("jam-temporary", warn);
    };
  }, []);
  async function go(target: string) {
    wait(true);
    try {
      if (target === "#panel" && !sessionStorage.organizer) {
        const r = await api("/api/demo", {
          method: "POST",
          body: JSON.stringify({ role: "organizer" }),
        });
        if (!r.ok) throw Error();
        sessionStorage.organizer = (await r.json()).token;
      }
      if (target === "#ogrenci" && !sessionStorage.student) {
        const r = await api("/api/demo", {
          method: "POST",
          body: JSON.stringify({ role: "student", status: "Kabul edildi" }),
        });
        if (r.ok) sessionStorage.student = (await r.json()).token;
      }
      location.hash = target;
    } catch {
      alert("Demo açılamadı. Sayfayı yenileyip tekrar dene.");
    } finally {
      wait(false);
    }
  }
  return (
    <nav className="demo-strip" aria-label="Demo rolleri">
      <strong>DEMO</strong>
      {["#oyna", "#ogrenci", "#panel"].map((target, i) => {
        const Icon = [Gamepad2, GraduationCap, LayoutDashboard][i];
        return (
          <button
            disabled={busy}
            key={target}
            aria-pressed={(hash || "#oyna") === target}
            onClick={() => go(target)}
          >
            <Icon size={16} />
            {["Başvuru", "Öğrenci", "Yönetici"][i]}
          </button>
        );
      })}
      <small>
        {temp
          ? "Değişiklikler sayfa yenilenince silinir."
          : "Veriler sadece bu tarayıcıda saklanır."}
      </small>
      <button
        aria-label="Demoyu sıfırla"
        title="Demoyu sıfırla"
        onClick={async () => {
          if (
            confirm(
              "Bu tarayıcıdaki demo başvuruları, puanlar ve oyun ilerlemesi silinsin mi?",
            )
          )
            if(import.meta.env.MODE==="showcase") await (await import("../demo/engine.mjs")).reset();
        }}
      >
        <RotateCcw size={15} />
        <span>Sıfırla</span>
      </button>
    </nav>
  );
}
