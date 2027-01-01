import { api, showcase } from "./api";
import { Score, Rankings, type Rating, type Selection } from "./review";
import { Dossier } from "./application";
import { demoName } from "./profile";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  ClipboardList,
  UsersRound,
  Settings,
  ChevronDown,
  Plus,
  ArrowRight,
  MapPin,
  Search,
  Bell,
  Menu,
  X,
  Clock3,
  ChevronRight,
  BarChart3,
  Trash2,
  Download,
  CheckCircle2,
  CalendarClock,
  Gamepad2,
  GraduationCap,
} from "lucide-react";
import { Landscape } from "./landscape";
import "./style.css";
type EventInfo = {
  id: number;
  name: string;
  start: string;
  end: string;
  status: string;
  place: string;
  dev: number;
  art: number;
};
export type Person = {
  rating: Rating | null;
  position?: number;
  priority: boolean;
  middle: boolean;
  exampleGithub?: boolean;
  profile?: string;
  hasCV?: number;
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  day: string;
  team: number | null;
};
type Session = {
  id: number;
  name: string;
  place: string;
  day: string;
  time: string;
};
type Data = {
  selection: Selection;
  id: number;
  events: EventInfo[];
  people: Person[];
  agenda: Session[];
};
const pages = [
  "Genel bakış",
  "Etkinlikler",
  "Başvurular",
  "Katılımcılar",
  "Takımlar",
  "Program",
  "Raporlar",
  "Ayarlar",
];
const icons = [
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  Users,
  UsersRound,
  CalendarClock,
  BarChart3,
  Settings,
];
const date = (
  d: string,
  fmt: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
) => new Date(d + "T12:00").toLocaleDateString("tr-TR", fmt);
const initials = (s: string) =>
  s === demoName
    ? "AK"
    : s
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toLocaleUpperCase("tr");
const lower = (s: string) => s.toLocaleLowerCase("tr");
const statuses = ["Bekliyor", "Kabul edildi", "Reddedildi", "Yedek"];
function Chart({ people }: { people: Person[] }) {
  const [days, range] = useState(7);
  const [hover, point] = useState(-1);
  const data = Array.from({ length: days }, (_, i) => {
    const day = new Date(Date.now() - (days - i - 1) * 86400000)
      .toISOString()
      .slice(0, 10);
    return { day, n: people.filter((p) => p.day === day).length };
  });
  const max = Math.max(4, Math.ceil(Math.max(...data.map((a) => a.n)) / 4) * 4);
  const x = (i: number) => (i * 500) / (days - 1),
    y = (i: number) => 144 - (data[i].n / max) * 140;
  let path = "M0 " + y(0);
  data.slice(1).forEach((_, i) => {
    const m = (x(i) + x(i + 1)) / 2;
    path +=
      " C" +
      m +
      " " +
      y(i) +
      " " +
      m +
      " " +
      y(i + 1) +
      " " +
      x(i + 1) +
      " " +
      y(i + 1);
  });
  return (
    <section>
      <header>
        <h2>Başvuru hareketleri</h2>
        <select
          aria-label="Grafik dönemi"
          value={days}
          onChange={(e) => {
            range(+e.target.value);
            point(-1);
          }}
        >
          {[7, 14, 30].map((n) => (
            <option value={n} key={n}>
              Son {n} gün
            </option>
          ))}
        </select>
      </header>
      <div className="plot">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} style={{ top: 100 - i * 25 + "%" }}>
            {(i * max) / 4}
          </span>
        ))}
        <svg
          viewBox="0 0 500 144"
          preserveAspectRatio="none"
          onMouseMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            point(Math.round(((e.clientX - b.left) / b.width) * (days - 1)));
          }}
          onMouseLeave={() => point(-1)}
        >
          <defs>
            <linearGradient id="fade" x2="0" y2="1">
              <stop stopColor="#7956ff" stopOpacity=".3" />
              <stop offset="1" stopColor="#7956ff" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <path d={path + " L500 144H0Z"} fill="url(#fade)" />
          <path d={path} fill="none" stroke="#7352ee" strokeWidth="3" />
          {data.map((a, i) => (
            <circle
              key={i}
              cx={x(i)}
              cy={y(i)}
              r={i === hover ? 6 : days === 7 ? 4 : 2}
              fill="white"
              stroke="#7352ee"
              strokeWidth="2.5"
            >
              <title>{a.n} başvuru</title>
            </circle>
          ))}
        </svg>
        {data.map(
          (a, i) =>
            (days === 7 || i % Math.ceil(days / 6) === 0) && (
              <small key={i} style={{ left: x(i) / 5 + "%" }}>
                {date(a.day)}
              </small>
            ),
        )}
        {data[hover] && (
          <b style={{ left: x(hover) / 5 + "%", top: y(hover) / 1.44 + "%" }}>
            {data[hover].n}
          </b>
        )}
      </div>
    </section>
  );
}
import { Arcade } from "./arcade";
import { Student } from "./student";
const demoAdmin = () => sessionStorage.organizer?.startsWith("demo-");
function selectedEvent() {
  return location.hash === "#panel" && demoAdmin()
    ? +sessionStorage.demoEvent || 1
    : +localStorage.event || 1;
}
function App() {
  const [hash, updateHash] = useState(location.hash);
  const [pass, issue] = useState("");

  const [panel, route] = useState(location.hash === "#panel");
  useEffect(() => {
    const navigate = () => {
      updateHash(location.hash);
      route(location.hash === "#panel");
      nav(0);
      load(selectedEvent());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    document.title = panel
      ? "JamBase · Yönetim paneli"
      : "JamBase · Kristal Koşusu";
  }, [panel]);

  const [data, set] = useState<Data>(),
    [page, go] = useState(0),
    [modal, show] = useState(""),
    [menu, toggle] = useState(false),
    [q, search] = useState(""),
    [ranking, rank] = useState(false),
    [formsOnly, limitForms] = useState(false),
    [filter, select] = useState(""),
    [err, error] = useState(""),
    [person, pick] = useState<Person>(),
    [busy, wait] = useState(false);
  function open(m = "") {
    issue("");
    show(m);
    error("");
    toggle(false);
  }
  function nav(i: number) {
    rank(false);
    limitForms(false);
    go(i);
    search("");
    select("");
    open();
  }
  async function load(id: number, body?: object, to?: number) {
    wait(true);
    try {
      const managing = location.hash === "#panel";
      if (showcase && managing && !sessionStorage.organizer) {
        const response = await api("/api/demo", {
          method: "POST",
          body: JSON.stringify({ role: "organizer" }),
        });
        if (!response.ok) throw Error("Demo yüklenemedi.");
        sessionStorage.organizer = (await response.json()).token;
      }
      if (managing && !sessionStorage.organizer) {
        wait(false);
        return;
      }
      const auth = { Authorization: "Bearer " + sessionStorage.organizer };
      const res = await api(
        (managing ? "/api?event=" : "/api/events?event=") + id,
        body
          ? {
              method: "POST",
              headers: { ...auth, "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : managing
            ? { headers: auth }
            : {},
      );
      if (res.status === 401 && managing) {
        delete sessionStorage.organizer;
        sessionStorage.adminError = "1";
        set(undefined);
        return;
      }
      if (managing) delete sessionStorage.adminError;
      if (managing !== (location.hash === "#panel")) return;
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      set(result);
      if (managing && demoAdmin()) {
        sessionStorage.demoEvent = result.id;
        if (showcase) localStorage.event = result.id;
      } else localStorage.event = result.id;
      open();
      if (to !== undefined) nav(to);
    } catch (e) {
      error(String(e instanceof Error ? e.message : e));
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    load(selectedEvent());
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") open();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  if (hash === "#ogrenci") return <Student key="student" />;
  if (panel && !sessionStorage.organizer && !showcase)
    return <Student key="admin" admin />;
  if (!data || (panel && !data.people))
    return (
      <div style={{ padding: "15vh 25px", textAlign: "center" }}>
        <h2>JamBase</h2>
        <p>{err || (showcase ? "Demo hazırlanıyor…" : "Yükleniyor…")}</p>
      </div>
    );
  const { events, people, id, agenda } = data,
    ev = events.find((e) => e.id === id) || events[0];
  if (!panel) return <Arcade events={events} current={id} />;
  const accepted = people.filter((p) => p.status === statuses[1]),
    pending = people.filter((p) => p.status === statuses[0]),
    free = accepted.filter((p) => !p.team);
  const teams = [...new Set(accepted.map((p) => p.team).filter(Boolean))].sort(
    (a, b) => a! - b!,
  );
  const archived = ev.status === "Arşiv",
    upcoming = agenda.filter(
      (s) => new Date(s.day + "T" + s.time) >= new Date(),
    );
  const match = (s: string) => lower(s).includes(lower(q));
  const rows = (
    page === 3 && modal !== "Başvurularda ara" ? accepted : people
  ).filter(
    (p) =>
      (!formsOnly || modal === "Başvurularda ara" || !!p.profile) &&
      match(
        p.name +
          " " +
          p.email +
          " " +
          p.role +
          " " +
          (p.profile ? JSON.parse(p.profile).number : ""),
      ) &&
      (!filter ||
        modal === "Başvurularda ara" ||
        p.status === filter ||
        (filter === "unscored" && !p.rating)),
  );
  const review = (p: Person) => {
    pick(p);
    open("Başvuru detayı");
  };
  const action = [
    "Yeni etkinlik",
    "Yeni etkinlik",
    "Başvuru ekle",
    "",
    "Takım oluştur",
    "Programa ekle",
    "",
    "Etkinliği düzenle",
  ][page];
  const editing = modal === "Etkinliği düzenle",
    eventForm = editing || modal === "Yeni etkinlik",
    teamForm = modal === "Takım oluştur",
    apply = modal === "Başvuru ekle";
  function field(
    label: string,
    name: string,
    type = "text",
    value: string | number = "",
  ) {
    return (
      <label>
        {label}
        <input
          required
          maxLength={100}
          name={name}
          type={type}
          defaultValue={value}
          min={type === "number" ? 1 : undefined}
        />
      </label>
    );
  }
  const schedule = (list: Session[]) => (
    <>
      {list.map((s, i) => (
        <article key={s.id}>
          <div className={"date tone" + (i % 4)}>
            {s.day.slice(-2)}
            <small>
              {date(s.day, { month: "short" }).toLocaleUpperCase("tr")}
            </small>
          </div>
          <div>
            <strong>{s.name}</strong>
            <small>
              <Clock3 size={13} />
              {s.time} · {s.place}
            </small>
          </div>
          {page === 5 && !archived && (
            <button
              aria-label="Programdan kaldır"
              onClick={() => {
                if (confirm(s.name + " kaldırılsın mı?"))
                  load(id, { action: "remove", id: s.id });
              }}
            >
              <Trash2 size={16} />
            </button>
          )}
        </article>
      ))}
      {!list.length && <p>Planlanmış etkinlik yok.</p>}
    </>
  );
  const eventList = events.map((e) => (
    <button
      className="item"
      key={e.id}
      onClick={() => load(e.id, undefined, 0)}
    >
      <CalendarDays />
      {e.name}
      <small>{e.status}</small>
      <ChevronRight size={16} />
    </button>
  ));
  const table = (list: Person[]) => (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>Ad soyad</th>
            <th>Kategori</th>
            <th>Tarih</th>
            <th>Puan</th>
            <th>Durum</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {list.map((p) => (
            <tr key={p.id} onClick={() => review(p)}>
              <td>
                <button>
                  <i className={"tone" + (p.id % 4)}>{initials(p.name)}</i>
                  {p.name}
                </button>
              </td>
              <td>{p.role}</td>
              <td>{date(p.day)}</td>
              <td>
                <b>{p.rating ? p.rating.total.toLocaleString("tr-TR") : "—"}</b>
              </td>
              <td>
                <span
                  className={
                    "tag tone" + [2, 1, 3, 0][statuses.indexOf(p.status)]
                  }
                >
                  {p.status}
                  {p.position ? " #" + p.position : ""}
                </span>
              </td>
              <td>
                <ChevronRight size={15} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!list.length && <p>Kayıt bulunamadı.</p>}
    </div>
  );
  const stats = [people.length, accepted.length, teams.length, pending.length];
  const statNames = [
    "Toplam başvuru",
    "Katılımcı",
    "Takım",
    "Bekleyen başvuru",
  ];
  return (
    <>
      {menu && <div className="shade" onClick={() => toggle(false)} />}
      <aside className={menu ? "visible" : ""}>
        <a
          href="#oyna"
          style={{ textDecoration: "none", color: "white" }}
          className="brand"
        >
          <Gamepad2 size={34} strokeWidth={2.4} />
          JamBase
        </a>
        <button className="switch" onClick={() => open("Etkinlik seç")}>
          <span>
            <GraduationCap size={20} />
          </span>
          <div>
            <small>Aktif etkinlik</small>
            <strong>{ev.name}</strong>
          </div>
          <ChevronDown size={16} />
        </button>
        {pages.map((s, i) => {
          const Icon = icons[i];
          return (
            <React.Fragment key={s}>
              {[0, 2, 6].includes(i) && (
                <h4>
                  {i === 0 ? "GENEL" : i === 2 ? "ORGANİZASYON" : "SİSTEM"}
                </h4>
              )}
              <button
                className={page === i ? "active" : ""}
                onClick={() => nav(i)}
              >
                <Icon size={19} />
                {s}
                {i === 2 && pending.length > 0 && <em>{pending.length}</em>}
              </button>
            </React.Fragment>
          );
        })}
        <button
          onClick={() => {
            api("/api/logout", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + sessionStorage.organizer,
              },
              body: "{}",
            });
            delete sessionStorage.organizer;
            location.hash = "oyna";
          }}
        >
          Yönetimden çık
        </button>
        <div className="profile">
          <i>AK</i>
          <div>
            {demoName}
            <small>{demoAdmin() ? "Demo organizatör" : "Yönetici"}</small>
          </div>
        </div>
      </aside>
      <main>
        <div className="bar">
          <button className="mobile" onClick={() => toggle(true)}>
            <Menu />
          </button>
          <span>Yönetim paneli</span>
          <ChevronRight size={15} />
          <strong>{pages[page]}</strong>
          {demoAdmin() && <b className="tag tone0">Demo</b>}
          <div className="push" />
          <button
            onClick={() => {
              search("");
              open("Başvurularda ara");
            }}
            aria-label="Ara"
          >
            <Search size={20} />
          </button>
          <button
            className="bell"
            onClick={() => open("Bildirimler")}
            aria-label="Bildirimler"
          >
            <Bell size={20} />
            {!!pending.length && <u />}
          </button>
          <i>AK</i>
        </div>
        <div className="content">
          <header className="title">
            <div>
              <h1>{pages[page]}</h1>
              <small>
                {page === 0
                  ? "Etkinliğinin güncel durumunu buradan takip et."
                  : ev.name}
              </small>
            </div>
            {action &&
              (page !== 2 || ev.status === "Başvurular açık") &&
              (!archived || [0, 1, 7].includes(page)) && (
                <button className="primary" onClick={() => open(action)}>
                  {page === 7 ? <Settings size={17} /> : <Plus size={18} />}
                  {action}
                </button>
              )}
          </header>
          {err && !modal && <p role="alert">{err}</p>}
          {page === 0 && (
            <div className="hero">
              <Landscape />
              <div className="veil" />
              <div className="copy">
                <span className="badge">
                  <u />
                  {ev.status}
                </span>
                <h1>{ev.name}</h1>
                <div className="meta">
                  <CalendarDays size={16} />
                  {date(ev.start)} –{" "}
                  {date(ev.end, {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                  <MapPin size={16} />
                  {ev.place}
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button onClick={() => (location.hash = "oyna")}>
                    <Gamepad2 size={16} />
                    Oyna ve başvur
                  </button>
                  <button onClick={() => nav(7)}>
                    Etkinliği yönet <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}
          {[0, 6].includes(page) && (
            <>
              <div className="stats">
                {stats.map((n, i) => {
                  const Icon = [ClipboardList, Users, UsersRound, Clock3][i];
                  return (
                    <button
                      key={i}
                      onClick={() => {
                        nav([2, 3, 4, 2][i]);
                        if (i === 3) select(statuses[0]);
                      }}
                    >
                      <i className={"tone" + i}>
                        <Icon size={22} />
                      </i>
                      <div>
                        {statNames[i]}
                        <b>{n}</b>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="grid">
                <Chart people={people} />
                <section>
                  <header>
                    <h2>Yaklaşan program</h2>
                    <button className="link" onClick={() => nav(5)}>
                      Tümü <ArrowRight size={15} />
                    </button>
                  </header>
                  {schedule(upcoming.slice(0, 3))}
                </section>
              </div>
              {page === 0 ? (
                <section>
                  <header>
                    <h2>Son başvurular</h2>
                    <button className="link" onClick={() => nav(2)}>
                      Tümünü gör <ArrowRight size={15} />
                    </button>
                  </header>
                  {table(people.slice(0, 5))}
                </section>
              ) : (
                <section>
                  <h2>Kontenjan kullanımı</h2>
                  {["Programcı", "Tasarımcı"].map((r, i) => (
                    <p key={r}>
                      {r} · {accepted.filter((p) => p.role === r).length} /{" "}
                      {i ? ev.art : ev.dev}
                    </p>
                  ))}
                  <a
                    download="basvurular.csv"
                    href={
                      "data:text/csv;charset=utf-8," +
                      encodeURIComponent(
                        "\uFEFFAd;Kategori;Durum;Tarih\n" +
                          people
                            .map((p) =>
                              [p.name, p.role, p.status, p.day]
                                .map(
                                  (s) =>
                                    '"' +
                                    s
                                      .replace(/^[=+@-]/, "'$&")
                                      .replaceAll('"', '""') +
                                    '"',
                                )
                                .join(";"),
                            )
                            .join("\n"),
                      )
                    }
                  >
                    <Download size={16} /> CSV indir
                  </a>
                </section>
              )}
            </>
          )}
          {page === 1 && <section>{eventList}</section>}
          {page === 2 && (
            <div className="review-tabs">
              <button aria-pressed={!ranking} onClick={() => rank(false)}>
                Adaylar · {people.length}
              </button>
              <button aria-pressed={ranking} onClick={() => rank(true)}>
                Asil / Yedek
              </button>
              <button onClick={() => load(id)} disabled={busy}>
                Yenile
              </button>
            </div>
          )}
          {page === 2 && ranking && (
            <Rankings
              key={id}
              people={people}
              selection={data.selection}
              review={review}
              archived={archived}
              busy={busy}
              save={(body) => load(id, body)}
            />
          )}
          {((page === 2 && !ranking) || page === 3) && (
            <section>
              <header>
                <input
                  placeholder="Ad, e-posta veya kategori ara"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
                {page === 2 && (
                  <select
                    aria-label="Durum"
                    value={filter}
                    onChange={(e) => select(e.target.value)}
                  >
                    <option value="">Tüm durumlar</option>
                    <option value="unscored">Puanlanmadı</option>
                    {statuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                )}
              </header>
              {page === 2 && (
                <p>
                  {showcase
                    ? "Formdan gönderdiğin başvurular da bu listede. Aday adına tıklayarak belgeleri incele ve puan ver."
                    : demoAdmin()
                      ? "Demo kayıtları ve deneme başvuruları. Kalıcı kayıtlar için yönetimden çıkıp e-posta ve parola ile giriş yap."
                      : "Bu etkinliğe ait başvurular. Belgeleri incelemek ve karar vermek için adayın adına tıkla."}
                </p>
              )}
              {page === 2 && (
                <div className="sources">
                  <label>
                    <input
                      type="checkbox"
                      checked={formsOnly}
                      onChange={(e) => limitForms(e.target.checked)}
                    />
                    Yalnızca formdan gelenler (
                    {people.filter((p) => p.profile).length})
                  </label>
                  <span>
                    {people.filter((p) => p.rating).length} aday puanlandı
                  </span>
                </div>
              )}
              {table(rows)}
            </section>
          )}
          {page === 4 && (
            <>
              <p>{free.length} katılımcı takım bekliyor.</p>
              <div className="teams">
                {teams.map((t) => (
                  <section key={t}>
                    <h2>Takım {t}</h2>
                    {accepted
                      .filter((p) => p.team === t)
                      .map((p) => (
                        <p key={p.id}>
                          {p.name} · {p.role}
                        </p>
                      ))}
                  </section>
                ))}
              </div>
            </>
          )}
          {page === 5 && <section>{schedule(agenda)}</section>}
          {page === 7 && (
            <section>
              <h2>{ev.name}</h2>
              <p>
                {ev.status} · {ev.place}
              </p>
              <p>
                {ev.start} / {ev.end}
              </p>
              <p>
                Kontenjan · {ev.dev} programcı, {ev.art} tasarımcı
              </p>
              <hr />
              <p>
                Yerel demo · Sentetik kayıtlar kullanın. Gerçek öğrenci verisi
                girmeyin.
              </p>
            </section>
          )}
        </div>
      </main>
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) open();
          }}
        >
          <section role="dialog" aria-label={modal}>
            <header>
              <h2>{modal}</h2>
              <button aria-label="Kapat" onClick={() => open()}>
                <X />
              </button>
            </header>
            {modal === "Etkinlik seç" ? (
              eventList
            ) : modal === "Bildirimler" ? (
              <>
                <button
                  className="item"
                  onClick={() => {
                    nav(2);
                    select(statuses[0]);
                  }}
                >
                  {pending.length} başvuru değerlendirme bekliyor{" "}
                  <ChevronRight />
                </button>
                {schedule(upcoming.slice(0, 2))}
              </>
            ) : modal === "Başvurularda ara" ? (
              <>
                <input
                  autoFocus
                  placeholder="Aday adı veya e-posta"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
                {rows.slice(0, 8).map((p) => (
                  <button className="item" key={p.id} onClick={() => review(p)}>
                    {p.name}
                    <small>{p.role}</small>
                  </button>
                ))}
                {!rows.length && <p>Sonuç yok.</p>}
              </>
            ) : modal === "Başvuru detayı" && person ? (
              <>
                <h3>{person.name}</h3>
                <p>{person.email}</p>
                {person.profile && (
                  <Dossier
                    id={person.id}
                    event={id}
                    profile={person.profile}
                    cv={!!person.hasCV}
                  />
                )}
                <Score
                  person={person}
                  key={person.id}
                  event={id}
                  weights={data.selection.weights}
                  busy={busy}
                  archived={archived}
                  save={(body) => load(id, body)}
                />
                {pass ? (
                  <code className="passcode">{pass}</code>
                ) : (
                  <button
                    className="item"
                    onClick={async () => {
                      if (
                        !confirm(
                          "Önceki kod geçersiz olacak. Yeni başvuru kodu oluşturulsun mu?",
                        )
                      )
                        return;
                      try {
                        const res = await api("/api/issue", {
                          method: "POST",
                          headers: {
                            Authorization: "Bearer " + sessionStorage.organizer,
                            "Content-Type": "application/json",
                          },
                          body: JSON.stringify({ id: person.id }),
                        });
                        if (!res.ok) throw Error();
                        issue((await res.json()).code);
                      } catch {
                        error("Kod oluşturulamadı.");
                      }
                    }}
                  >
                    Başvuru kodu oluştur
                  </button>
                )}
                <p>
                  {person.role} · {date(person.day)} · {person.status}
                </p>
                {person.team ? (
                  <p>Takım {person.team}</p>
                ) : (
                  !archived &&
                  statuses
                    .filter((s) => s !== person.status && s !== "Yedek")
                    .map((s) => (
                      <button
                        className="item"
                        key={s}
                        disabled={busy}
                        onClick={() =>
                          load(id, {
                            action: "review",
                            id: person.id,
                            status: s,
                          })
                        }
                      >
                        {s === statuses[1]
                          ? "Kabul et"
                          : s === statuses[2]
                            ? "Reddet"
                            : "Beklemeye al"}
                        <ArrowRight size={17} />
                      </button>
                    ))
                )}
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  load(
                    id,
                    {
                      ...Object.fromEntries(new FormData(e.currentTarget)),
                      action: eventForm
                        ? editing
                          ? "edit"
                          : "create"
                        : teamForm
                          ? "teams"
                          : apply
                            ? "apply"
                            : "add",
                    },
                    modal === "Yeni etkinlik" ? 0 : undefined,
                  );
                }}
              >
                {!teamForm &&
                  field(
                    apply ? "Ad soyad" : "Başlık",
                    "name",
                    "text",
                    editing ? ev.name : "",
                  )}
                {!teamForm &&
                  !apply &&
                  field("Konum", "place", "text", editing ? ev.place : "")}
                {eventForm && (
                  <>
                    {field(
                      "Başlangıç",
                      "start",
                      "date",
                      editing ? ev.start : "",
                    )}
                    {field("Bitiş", "end", "date", editing ? ev.end : "")}
                    <label>
                      Durum
                      <select
                        name="status"
                        defaultValue={editing ? ev.status : undefined}
                      >
                        <option>Başvurular açık</option>
                        <option>Devam ediyor</option>
                        <option>Arşiv</option>
                      </select>
                    </label>
                  </>
                )}
                {teamForm && (
                  <p>
                    Boştaki {free.filter((p) => p.role === "Programcı").length}{" "}
                    programcı ve{" "}
                    {free.filter((p) => p.role === "Tasarımcı").length}{" "}
                    tasarımcı rastgele dağıtılır. Eksik takım kurulmaz.
                  </p>
                )}
                {eventForm || teamForm ? (
                  <>
                    {field(
                      teamForm
                        ? "Takım başına programcı"
                        : "Programcı kontenjanı",
                      "dev",
                      "number",
                      editing ? ev.dev : teamForm ? 2 : 96,
                    )}
                    {field(
                      teamForm
                        ? "Takım başına tasarımcı"
                        : "Tasarımcı kontenjanı",
                      "art",
                      "number",
                      editing ? ev.art : teamForm ? 1 : 48,
                    )}
                  </>
                ) : apply ? (
                  <>
                    {field("Demo e-posta", "email", "email")}
                    <label>
                      Kategori
                      <select name="role">
                        <option>Programcı</option>
                        <option>Tasarımcı</option>
                      </select>
                    </label>
                  </>
                ) : (
                  <>
                    {field("Tarih", "day", "date")}
                    {field("Saat", "time", "time")}
                  </>
                )}
                <button className="primary" disabled={busy}>
                  {teamForm ? "Takımları oluştur" : "Kaydet"}
                </button>
              </form>
            )}
            {err && <p role="alert">{err}</p>}
          </section>
        </div>
      )}
    </>
  );
}
import { DemoBar } from "./showcase";
createRoot(document.getElementById("root")!).render(
  <>
    {showcase && <DemoBar />}
    <App />
  </>,
);
