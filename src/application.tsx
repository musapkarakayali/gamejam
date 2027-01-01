import { api, showcase } from "./api";
import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Code2,
  Palette,
  Download,
  ExternalLink,
} from "lucide-react";
import { demoName } from "./profile";
import "./application.css";
const steps = ["İletişim", "Eğitim", "Belgeler"];
export function Application({
  eventId,
  finish,
}: {
  eventId: number;
  finish: (code: string, demo: boolean) => void;
}) {
  const [step, move] = useState(0),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [demo, mode] = useState(showcase),
    [allowed, allow] = useState(showcase);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (eventId === 1)
      api("/api/demo")
        .then((r) => r.json())
        .then((d) => allow(d.enabled))
        .catch(() => {});
  }, [eventId]);
  function next(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    warn("");
    for (const input of form.querySelectorAll<
      HTMLInputElement | HTMLSelectElement
    >("input,select,textarea")) {
      if (
        Number(input.closest("[data-step]")?.getAttribute("data-step")) > step
      )
        continue;
      if (!input.checkValidity()) {
        move(Number(input.closest("[data-step]")?.getAttribute("data-step")));
        requestAnimationFrame(() => input.reportValidity());
        return;
      }
    }
    if (step < 2) {
      move(step + 1);
      return;
    }
    send(form);
  }
  async function send(form: HTMLFormElement) {
    wait(true);
    try {
      const res = await api(
        "/api/register?event=" + eventId + (demo ? "&demo=1" : ""),
        { method: "POST", body: new FormData(form) },
      );
      const data = await res.json();
      if (!res.ok) {
        warn(data.error);
        return;
      }
      sessionStorage.student = data.token;
      if (demo) {
        sessionStorage.demoEvent = eventId;
        if (showcase) localStorage.event = eventId;
      } else localStorage.event = eventId;
      finish(data.code, demo);
    } catch {
      warn("Başvuru gönderilemedi. Bağlantıyı kontrol et.");
    } finally {
      wait(false);
    }
  }
  async function fill() {
    const form = formRef.current!;
    wait(true);
    try {
      const res = await api("/api/example");
      if (!res.ok) throw Error();
      const example = await res.blob(),
        n = String(Date.now()).slice(-10);
      const sample = {
        name: demoName,
        number: n,
        email: "demo" + n + "@example.invalid",
        phone: "05000000000",
        faculty: "Mühendislik Fakültesi",
        department: "Bilgisayar Mühendisliği",
        year: "3",
        gpa: "3.25",
        github: "https://github.com/octocat",
        tools: "Godot, TypeScript",
        motivation: "Ekip içinde oyun geliştirmeyi öğrenmek istiyorum.",
      };
      for (const [key, value] of Object.entries(sample))
        (form.elements.namedItem(key) as HTMLInputElement).value = value;
      for (const key of ["cv", "transcript"]) {
        const files = new DataTransfer();
        files.items.add(
          new File([example], key + ".pdf", { type: "application/pdf" }),
        );
        (form.elements.namedItem(key) as HTMLInputElement).files = files.files;
      }
      warn("");
    } catch {
      warn("Örnek veriler yüklenemedi.");
    } finally {
      wait(false);
    }
  }
  return (
    <form className="apply-flow" onSubmit={next} noValidate ref={formRef}>
      <div className="stepper">
        {steps.map((s, i) => (
          <span
            key={s}
            className={step >= i ? "reached" : ""}
            aria-current={i === step ? "step" : undefined}
          >
            {i + 1}. {s}
          </span>
        ))}
      </div>
      <div hidden={step !== 0} data-step="0">
        {" "}
        {allowed && (
          <>
            {!showcase && (
              <label className="tryout">
                <input
                  type="checkbox"
                  checked={demo}
                  onChange={(e) => {
                    mode(e.target.checked);
                    warn("");
                  }}
                />
                Geliştirici paneline deneme başvurusu
              </label>
            )}
            {demo && (
              <button
                className="sample"
                disabled={busy}
                type="button"
                onClick={fill}
              >
                Örnek bilgiler ve PDF’lerle doldur
              </button>
            )}
          </>
        )}
        <label>
          Ad soyad
          <input name="name" required maxLength={100} placeholder={demoName} />
        </label>
        <label>
          Üniversite e-postası
          <input
            name="email"
            type="email"
            maxLength={100}
            required
            placeholder="oyuncu@example.invalid"
          />
        </label>
        <label>
          Telefon
          <input
            type="tel"
            name="phone"
            pattern="[+]?[0-9 ]{10,20}"
            required
            placeholder="05XX XXX XX XX"
          />
        </label>
        <fieldset>
          <legend>Takımda hangi rolü istersin?</legend>
          {["Programcı", "Tasarımcı"].map((r, i) => (
            <label key={r}>
              <input type="radio" name="role" defaultChecked={!i} value={r} />
              {i ? <Palette size={17} /> : <Code2 size={17} />}
              {r}
            </label>
          ))}
        </fieldset>
      </div>
      <div hidden={step !== 1} data-step="1">
        <label>
          Öğrenci numarası
          <input
            name="number"
            required
            pattern="[0-9]{5,20}"
            inputMode="numeric"
            title="5–20 rakam"
          />
        </label>
        <label>
          Fakülte / yüksekokul
          <input name="faculty" required maxLength={100} />
        </label>
        <label>
          Bölüm
          <input name="department" required maxLength={100} />
        </label>
        <div className="half">
          <label>
            Sınıf
            <select name="year" required defaultValue="">
              <option value="" disabled>
                Seç
              </option>
              {["Hazırlık", "1", "2", "3", "4", "5", "6"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            GNO (4 üzerinden)
            <input
              name="gpa"
              required
              inputMode="decimal"
              pattern="[0-3]([.,][0-9]{1,2})?|4([.,]0{1,2})?"
              placeholder="3,25"
            />
          </label>
        </div>
      </div>
      <div hidden={step !== 2} data-step="2">
        {["transcript", "cv"].map((k, i) => (
          <label key={k}>
            {i ? "CV (isteğe bağlı)" : "Transkript (zorunlu)"}
            <input
              type="file"
              accept="application/pdf,.pdf"
              required={!i}
              name={k}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.setCustomValidity(
                  f && f.size > 10485760 ? "En fazla 10 MB dosya seç." : "",
                );
              }}
            />
          </label>
        ))}
        <small>PDF · Her dosya en fazla 10 MB</small>
        <label>
          GitHub profili (isteğe bağlı)
          <input
            name="github"
            type="url"
            maxLength={500}
            placeholder="https://github.com/kullanici"
          />
        </label>
        <label>
          Portfolyo (isteğe bağlı)
          <input
            name="portfolio"
            type="url"
            maxLength={500}
            placeholder="https://…"
          />
        </label>
        <details>
          <summary>Deneyim ve motivasyon (isteğe bağlı)</summary>
          <label>
            Oyun geliştirme deneyimin
            <textarea name="experience" maxLength={1000} />
          </label>
          <label>
            Kullandığın araçlar
            <input name="tools" maxLength={500} />
          </label>
          <label>
            Neden katılmak istiyorsun?
            <textarea name="motivation" maxLength={1000} />
          </label>
        </details>
      </div>
      {error && <div role="alert">{error}</div>}
      <div className="flow-actions">
        {step > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              move(step - 1);
              warn("");
            }}
          >
            <ArrowLeft size={15} />
            Geri
          </button>
        )}
        <button type="submit" disabled={busy}>
          {busy
            ? "Hazırlanıyor…"
            : step < 2
              ? "Devam et"
              : demo
                ? "Demoya gönder"
                : "Başvuruyu gönder"}
          <ArrowRight size={16} />
        </button>
      </div>
      <small>
        {showcase
          ? "Deneme için örnek bilgiler kullan. Gerçek belge yükleme."
          : demo
            ? "Yalnızca geliştirici panelinde görünür."
            : "Yönetici hesabına gider. Yalnızca örnek veri kullan."}
      </small>
    </form>
  );
}
export function Dossier({
  profile,
  id,
  event,
  cv,
}: {
  profile: string;
  id: number;
  event: number;
  cv: boolean;
}) {
  const [error, warn] = useState("");
  const data = JSON.parse(profile);
  async function download(kind: string) {
    try {
      const res = await api(
        "/api/document?event=" + event + "&applicant=" + id + "&kind=" + kind,
        { headers: { Authorization: "Bearer " + sessionStorage.organizer } },
      );
      if (!res.ok) throw Error();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = kind + "-" + id + ".pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      warn("Belge indirilemedi. Oturumunu kontrol et.");
    }
  }
  return (
    <div className="dossier">
      <dl>
        {Object.entries({
          number: "Öğrenci no",
          phone: "Telefon",
          faculty: "Fakülte",
          department: "Bölüm",
          year: "Sınıf",
          gpa: "GNO",
          experience: "Deneyim",
          tools: "Araçlar",
          motivation: "Motivasyon",
        }).map(
          ([key, label]) =>
            data[key] && (
              <React.Fragment key={key}>
                <dt>{label}</dt>
                <dd>{data[key]}</dd>
              </React.Fragment>
            ),
        )}
      </dl>
      <div>
        {["github", "portfolio"].map(
          (key, i) =>
            data[key] && (
              <a
                key={key}
                href={data[key]}
                target="_blank"
                rel="noopener noreferrer"
              >
                {i ? "Portfolyo" : "GitHub"}
                <ExternalLink size={14} />
              </a>
            ),
        )}
      </div>
      <div>
        <button onClick={() => download("transcript")}>
          <Download size={15} />
          Transkript
        </button>
        {cv && (
          <button onClick={() => download("cv")}>
            <Download size={15} />
            CV
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
