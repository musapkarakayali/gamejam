import { api, showcase } from "./api";
import React, { useState } from "react";
import {
  Github,
  Star,
  ExternalLink,
  Download,
  Check,
  SlidersHorizontal,
  Medal,
} from "lucide-react";
import type { Person } from "./main";
import "./review.css";
export type Rating = { marks: number[]; note: string; total: number };
type Group = {
  role: string;
  quota: number;
  fixed: number[];
  main: number[];
  admitted: number[];
  wait: number[];
  missing: number;
};
export type Selection = { groups: Group[]; weights: number[]; version: string };
type Repo = {
  name: string;
  url: string;
  description?: string;
  language?: string;
  stars: number;
  pushed?: string;
  fork: boolean;
};
const labels = [
  "Proje / portfolyo",
  "Rol becerisi",
  "Motivasyon",
  "Akademik geçmiş",
];
const format = (n: number) =>
  n.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
type Save = { busy: boolean; archived: boolean; save: (body: object) => void };
function Projects({ id, event }: { id: number; event: number }) {
  const [repos, set] = useState<Repo[]>(),
    [err, warn] = useState(""),
    [loading, wait] = useState(false),
    [more, next] = useState(true),
    [page, go] = useState(1);
  async function load() {
    wait(true);
    warn("");
    try {
      const res = await api(
        "/api/github?event=" + event + "&applicant=" + id + "&page=" + page,
        { headers: { Authorization: "Bearer " + sessionStorage.organizer } },
      );
      const data = await res.json();
      if (!res.ok) throw Error(data.error);
      set([...(repos || []), ...data.repos]);
      next(data.next);
      go(page + 1);
    } catch (e) {
      warn(e instanceof Error ? e.message : "GitHub bağlantısı kurulamadı.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="repos">
      {repos && <strong>Herkese açık depolar · {repos.length}</strong>}
      {repos?.length === 0 && <p>Herkese açık depo yok.</p>}
      {repos && repos.length > 0 && (
        <div className="repo-list">
          {repos.map((r) => (
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={r.url}
              key={r.url}
            >
              <strong>
                {r.name} <ExternalLink size={13} />
              </strong>
              {r.description && <p>{r.description}</p>}
              <small>
                {r.language || "Dil belirtilmemiş"} <Star size={13} />
                {r.stars}
                {r.fork ? " · Fork" : ""} {r.pushed && " · " + r.pushed}
              </small>
            </a>
          ))}
        </div>
      )}
      {err && <p role="alert">{err}</p>}
      {more && (
        <button className="link" onClick={load} disabled={loading}>
          <Github size={17} />
          {loading
            ? "Yükleniyor…"
            : err
              ? "Tekrar dene"
              : repos
                ? "Daha fazla göster"
                : "GitHub projelerini getir"}
        </button>
      )}
    </div>
  );
}
export function Score({
  person,
  event,
  weights,
  save,
  busy,
  archived,
}: Save & { person: Person; event: number; weights: number[] }) {
  const [marks, set] = useState<string[]>(
    person.rating?.marks.map(String) || ["", "", "", ""],
  );
  const total = marks.reduce((a, m, i) => a + Number(m) * weights[i], 0) / 100;
  const gh = person.profile && JSON.parse(person.profile).github;
  return (
    <>
      {person.exampleGithub && <p>Demo için örnek GitHub profili · octocat</p>}
      {gh || person.exampleGithub ? (
        <Projects id={person.id} event={event} />
      ) : (
        <p>GitHub profili eklenmemiş.</p>
      )}
      <form
        className="scorecard"
        onSubmit={(e) => {
          e.preventDefault();
          save({
            action: "score",
            id: person.id,
            marks: marks.map(Number),
            note: new FormData(e.currentTarget).get("note"),
          });
        }}
      >
        <header>
          <h3>Aday puanı</h3>
          <strong>{marks.includes("") ? "—" : format(total)} / 100</strong>
        </header>
        <small>Her ölçüte 0–100 puan ver. GitHub isteğe bağlıdır.</small>
        {labels.map((label, i) => (
          <label key={label}>
            {label} <span>%{weights[i]}</span>
            <input
              aria-label={label}
              type="number"
              required
              min={0}
              max={100}
              value={marks[i]}
              disabled={archived}
              placeholder="—"
              onChange={(e) =>
                set(marks.map((m, j) => (i === j ? e.target.value : m)))
              }
            />
          </label>
        ))}
        <textarea
          name="note"
          maxLength={500}
          rows={2}
          disabled={archived}
          defaultValue={person.rating?.note}
          placeholder="Özel değerlendirme notu"
          aria-label="Özel değerlendirme notu"
        />
        {!archived && (
          <button className="primary" disabled={busy}>
            <Check size={16} />
            Puanı kaydet
          </button>
        )}
      </form>
    </>
  );
}
function csv(groups: Group[], byId: Map<number, Person>) {
  const rows = [["Kategori", "Liste", "Sıra", "Aday", "Puan", "Durum"]];
  for (const g of groups) {
    for (const [n, ids] of [g.admitted, g.wait].entries())
      ids.forEach((id, i) => {
        const p = byId.get(id)!;
        rows.push([
          g.role,
          n ? "Yedek" : "Asil",
          String(i + 1),
          p.name,
          p.rating ? format(p.rating.total) : "",
          p.status,
        ]);
      });
  }
  return (
    "data:text/csv;charset=utf-8," +
    encodeURIComponent(
      "\uFEFF" +
        rows
          .map((row) =>
            row
              .map(
                (s) =>
                  '"' +
                  s.replace(/^\s*[=+@-]/, "'$&").replaceAll('"', '""') +
                  '"',
              )
              .join(";"),
          )
          .join("\r\n"),
    )
  );
}
export function Rankings({
  people,
  selection,
  review,
  save,
  busy,
  archived,
}: Save & {
  people: Person[];
  selection: Selection;
  review: (p: Person) => void;
}) {
  const { weights, groups, version } = selection;
  const [tab, choose] = useState(0),
    [show, settings] = useState(false);
  const g = groups[tab],
    byId = new Map(people.map((p) => [p.id, p]));
  const missing = groups.reduce((a, r) => a + r.missing, 0);
  const changed = groups.some(
    (r) =>
      r.main.length || r.wait.some((id, i) => byId.get(id)?.position !== i + 1),
  );
  function list(ids: number[], label: string) {
    return (
      <div className="rank-block">
        <h3>
          {label} · {ids.length}
        </h3>
        {ids.map((id, i) => {
          const p = byId.get(id)!;
          return (
            <button key={id} onClick={() => review(p)}>
              <span>{i + 1}</span>
              <div>
                {p.name}
                <small>
                  {p.priority ? "Önceki ret · " : ""}
                  {p.middle ? "2–3. sınıf · " : ""}
                  {p.status === "Kabul edildi" ? "Mevcut kabul" : p.status}
                </small>
              </div>
              <strong>{p.rating ? format(p.rating.total) : "—"}</strong>
            </button>
          );
        })}
        {!ids.length && <p>Bu listede henüz aday yok.</p>}
      </div>
    );
  }
  return (
    <section className="rank">
      <header>
        <h2>Asil ve yedek ön izlemesi</h2>
        <button className="link" onClick={() => settings(!show)}>
          <SlidersHorizontal size={15} />
          Puan ağırlıkları
        </button>
      </header>
      {show && (
        <form
          className="weights"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            save({
              action: "weights",
              weights: labels.map((l) => Number(f.get(l))),
            });
          }}
        >
          {labels.map((l, i) => (
            <label key={l}>
              {l} (%)
              <input
                type="number"
                min={0}
                max={100}
                required
                defaultValue={weights[i]}
                disabled={archived}
                name={l}
              />
            </label>
          ))}
          <small>
            Toplam %100 olmalı. Değişiklik tüm puanları yeniden hesaplar. Mevcut
            kabuller korunur.
          </small>
          {!archived && (
            <button className="primary" disabled={busy}>
              Ağırlıkları kaydet
            </button>
          )}
        </form>
      )}
      <p>
        Mevcut kabuller kontenjana dahildir. Kalan yerler puan sırasıyla
        doldurulur. Eşitlikte önce geçmiş yıllarda ret alanlar, sonra 2. ve 3.
        sınıflar, ardından önce başvuranlar öne geçer.
      </p>
      <div className="category">
        {groups.map((r, i) => (
          <button key={i} aria-pressed={tab === i} onClick={() => choose(i)}>
            <b>{r.role}</b>
            <strong>
              {r.fixed.length + r.main.length} / {r.quota} asil
            </strong>
            <small>
              {r.wait.length} yedek · {r.missing} puanlanmadı
            </small>
          </button>
        ))}
      </div>
      <div className="publish-bar">
        <span>
          {g.fixed.length} mevcut kabul · {g.main.length} yeni asil
        </span>
        <a href={csv(groups, byId)} download="asil-yedek.csv">
          <Download size={15} />
          İki listeyi indir
        </a>
      </div>
      {!archived && (
        <div className="publish-bar">
          <small>
            İki kategori birlikte uygulanır. Puanlanmayan {missing} aday
            beklemede kalır.
          </small>
          <button
            className="primary"
            disabled={busy || !changed}
            onClick={() => {
              if (
                confirm(
                  "Her iki kategorideki yeni asiller kabul edilecek ve yedek sırası öğrenci paneline yansıyacak. Mevcut kabuller korunacak. " +
                    missing +
                    " puansız aday beklemede kalacak. Onaylıyor musun?",
                )
              )
                save({ action: "publish", version });
            }}
          >
            <Medal size={17} />
            {changed ? "Listeleri uygula" : "Değişiklik yok"}
          </button>
        </div>
      )}
      <div className="ranking">
        {list(g.admitted, "Asil")}
        {list(g.wait, "Yedek")}
      </div>
    </section>
  );
}
