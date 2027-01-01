import React, { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  CalendarDays,
  Check,
  ChevronRight,
  Crown,
  Flag,
  Gamepad2,
  Gem,
  Heart,
  LockKeyhole,
  Palette,
  Pencil,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { Avatar, Runner } from "./runner";
import { Landscape } from "./landscape";
import { demoName } from "./profile";
import type { Card } from "./student";
import "./quest.css";

const faces = [Crown, Gem, Heart, Star, Zap, Swords];
const names = ["Taç", "Kristal", "Kalp", "Yıldız", "Şimşek", "Kılıç"];
const colors = [
  "#ffdc69",
  "#7cecdd",
  "#ff83ae",
  "#d3a1ff",
  "#a8caff",
  "#ffb27c",
];
function shuffle() {
  const deck = faces.flatMap((_, i) => [i, i]);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
function Memory({ win }: { win: (moves: number) => void }) {
  const [deck, deal] = useState(shuffle),
    [shown, flip] = useState<number[]>([]),
    [found, match] = useState<number[]>([]),
    [moves, count] = useState(0);
  useEffect(() => {
    if (shown.length === 2) {
      const id = setTimeout(() => flip([]), 750);
      return () => clearTimeout(id);
    }
  }, [shown]);
  function reveal(i: number) {
    if (shown.length === 2 || shown.includes(i) || found.includes(deck[i]))
      return;
    if (!shown.length) {
      flip([i]);
      return;
    }
    count(moves + 1);
    if (deck[shown[0]] === deck[i]) {
      match([...found, deck[i]]);
      flip([]);
      if (found.length + 1 === faces.length) win(moves + 1);
    } else flip([shown[0], i]);
  }
  return (
    <>
      <div className="pairs-info" role="status">
        {found.length === 6
          ? "Tüm çiftleri buldun!"
          : found.length + " / 6 çift"}{" "}
        · {moves} hamle
        <button
          onClick={() => {
            deal(shuffle());
            flip([]);
            match([]);
            count(0);
          }}
        >
          <RotateCcw size={15} />
          Yeniden
        </button>
      </div>
      <div className="pairs">
        {deck.map((v, i) => {
          const Face = faces[v],
            solved = found.includes(v),
            on = solved || shown.includes(i);
          return (
            <button
              key={i}
              aria-label={on ? names[v] : "Kart " + (i + 1)}
              disabled={solved}
              className={solved ? "solved" : on ? "turned" : ""}
              onClick={() => reveal(i)}
            >
              {on ? <Face color={colors[v]} /> : <span>?</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}
const longDate = (d: string) =>
  new Date(d + "T12:00").toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const keyFor = (a: Card["agenda"][number]) =>
  JSON.stringify([a.name, a.time, a.day, a.place]);
type Progress = {
  tint?: number;
  stars: string[];
  saved?: boolean;
  best?: number;
};
const medals = [
  "İlk adım",
  "Stil sahibi",
  "Gezgin",
  "Kristal avcısı",
  "Hafıza ustası",
];
const screens = [
  "Başvuru detayları",
  "Karakterini seç",
  "Etkinlik programı",
  "Kristal Koşusu",
  "Hafıza Arenası",
  "Rozet koleksiyonu",
];
const icons = [ShieldCheck, Palette, Flag, Gem, Crown];
export function QuestHub({
  card,
  busy,
  refresh,
  error,
}: {
  card: Card;
  busy: boolean;
  refresh: () => void;
  error: string;
}) {
  const { person: p, event, agenda } = card;
  const demo = sessionStorage.student?.startsWith("demo-");
  const key = ["quest", demo ? "demo" : "student", event.id, p.id].join("-");
  const [progress, update] = useState<Progress>(() =>
    JSON.parse(localStorage.getItem(key) || '{"stars":[]}'),
  );
  const [score, record] = useState(Number(localStorage[key + "-score"]) || 0);
  const [view, open] = useState(-1);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (view >= 0) dialog.current?.showModal();
    else dialog.current?.close();
  }, [view]);
  function save(change: Partial<Progress>) {
    const next = { ...progress, ...change };
    localStorage.setItem(key, JSON.stringify(next));
    update(next);
  }
  const tint = progress.tint ?? (p.role === "Programcı" ? 0 : 1);
  const picked = progress.stars;
  const done = [
    true,
    progress.tint !== undefined,
    progress.saved === true,
    score >= 30,
    !!progress.best,
  ];
  const rewards = [50, 50, 50, 100, 50];
  const xp = done.reduce((v, ok, i) => v + (ok ? rewards[i] : 0), 0),
    level = 1 + Math.floor(xp / 100),
    total = done.filter(Boolean).length;
  const lastXp = useRef(xp);
  const [bonus, notify] = useState(0);
  useEffect(() => {
    if (xp <= lastXp.current) return;
    notify(xp - lastXp.current);
    lastXp.current = xp;
    const id = setTimeout(() => notify(0), 2600);
    return () => clearTimeout(id);
  }, [xp]);
  const tasks = [
    "Başvurunu gönder",
    "Karakterini seç",
    "Bir oturumu kaydet",
    "Tek turda 30 puan topla",
    "Altı kart çiftini bul",
  ];
  const details = [
    p.status,
    "Avatarına bir renk ver",
    agenda.length ? "Programdaki yer imine dokun" : "Program henüz açıklanmadı",
    "Kristal Koşusu · Rekor " + score,
    "Hafıza Arenası" +
      (progress.best ? " · En iyi " + progress.best + " hamle" : ""),
  ];
  const label =
    p.status === "Yedek"
      ? "Yedek · " + p.position + ". sıra"
      : p.status === "Bekliyor"
        ? "Değerlendirme bekliyor"
        : p.status;
  const program = (all: boolean) => (
    <div className="agenda-list">
      {(all ? agenda : agenda.slice(0, 3)).map((a) => {
        const d = new Date(a.day + "T12:00"),
          k = keyFor(a),
          marked = picked.includes(k);
        return (
          <div className="slot" key={k}>
            <div className="stamp">
              {d.getDate()}
              <small>
                {d
                  .toLocaleDateString("tr-TR", { month: "short" })
                  .toLocaleUpperCase("tr")}
              </small>
            </div>
            <div>
              <strong>{a.name}</strong>
              <p>
                {a.time} · {a.place}
              </p>
            </div>
            <button
              aria-label={a.name + " kaydet"}
              aria-pressed={marked}
              onClick={() =>
                save({
                  saved: true,
                  stars: marked
                    ? picked.filter((s) => s !== k)
                    : [...picked, k],
                })
              }
            >
              <Bookmark size={19} fill={marked ? "#ffd769" : "none"} />
            </button>
          </div>
        );
      })}
      {!agenda.length && <p>Program henüz açıklanmadı.</p>}
    </div>
  );
  return (
    <div className="quest">
      {bonus > 0 && view < 0 && (
        <div className="xp-toast" role="status">
          <Trophy size={18} />
          {xp === 300 ? "Tüm görevler tamamlandı!" : "Rozet kazandın!"} +{bonus}{" "}
          XP
        </div>
      )}
      <div className="world">
        <Landscape />
        <div className="mist" />
        <div className="identity">
          <button
            className="portrait"
            onClick={() => open(1)}
            aria-label="Karakterini düzenle"
          >
            <Avatar tint={tint} />
            <Pencil size={25} />
          </button>
          <div className="who">
            <div className="eyebrow">
              {event.name}
              {demo ? " · DEMO" : ""}
            </div>
            <h1>{demo ? demoName : p.name}</h1>
            <div className="bio">
              {p.role}
              {p.team && (
                <>
                  <Users size={15} />
                  Takım {p.team}
                </>
              )}
            </div>
            <div className="xp" aria-live="polite">
              <strong>
                <Zap size={15} fill="currentColor" />
                Seviye {level}
              </strong>
              <b>{xp} / 300 XP</b>
            </div>
            <div className="meter">
              <div style={{ width: xp / 3 + "%" }} />
            </div>
          </div>
        </div>
        <button className="status-btn" onClick={() => open(0)}>
          <span
            className={
              "lamp " +
              (p.status === "Bekliyor" || p.status === "Yedek"
                ? "waiting"
                : p.status === "Reddedildi"
                  ? "declined"
                  : "")
            }
          />
          {label}
          <ChevronRight size={15} />
        </button>
      </div>
      <div className="quest-layout">
        <div className="board">
          <div className="board-title">
            <h2>
              <Swords /> Görev panosu
            </h2>
            <span>{total} / 5 tamamlandı</span>
          </div>
          {[3, 4, 1, 2, 0].map((i) => {
            const Icon = icons[i];
            return (
              <button
                className={"mission m" + i}
                key={i}
                onClick={() => open(i)}
              >
                <span className="symbol">
                  <Icon size={24} />
                </span>
                <div>
                  {tasks[i]}
                  <p>{details[i]}</p>
                </div>
                <b className={done[i] ? "earned" : ""}>
                  {done[i] && <Check size={15} />}+{rewards[i]} XP
                </b>
                <ChevronRight size={16} />
              </button>
            );
          })}
          <div className="footnote">
            XP ve rozetler bu tarayıcıda saklanır. Başvuru sonucunu etkilemez.
          </div>
        </div>
        <div className="rail">
          <div className="board">
            <div className="board-title">
              <h2>
                <Trophy /> Rozetlerim
              </h2>
              <button onClick={() => open(5)}>
                {total} / 5 <ChevronRight size={16} />
              </button>
            </div>
            <div className="badges">
              {icons.map((Icon, i) => (
                <button
                  key={i}
                  className={"m" + i + (done[i] ? " unlocked" : "")}
                  onClick={() => open(5)}
                  title={medals[i]}
                  aria-label={medals[i]}
                >
                  <Icon />
                  {!done[i] && <LockKeyhole size={14} />}
                </button>
              ))}
            </div>
          </div>
          <div className="board">
            <div className="board-title">
              <h2>
                <CalendarDays />
                Programım
              </h2>
              <button onClick={() => open(2)}>
                Tümü
                <ChevronRight size={16} />
              </button>
            </div>
            {program(false)}
          </div>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      <dialog
        ref={dialog}
        aria-label={screens[view]}
        onCancel={() => open(-1)}
        onClick={(e) => {
          if (e.target === e.currentTarget) open(-1);
        }}
      >
        <div className="pop">
          <div className="board-title">
            <h2>{screens[view]}</h2>
            <button aria-label="Kapat" onClick={() => open(-1)}>
              <X />
            </button>
          </div>
          {view === 0 && (
            <>
              <h3>{label}</h3>
              <p>
                {p.email} · {longDate(p.day)}
              </p>
              <p>
                {event.name} · {event.place}
              </p>
              <p>
                {p.status === "Kabul edildi"
                  ? p.team
                    ? "Takım " + p.team
                    : "Henüz bir takıma atanmadın."
                  : p.status === "Yedek"
                    ? "Kontenjan açılırsa sıran güncellenebilir."
                    : p.status === "Bekliyor"
                      ? "Organizatör kararını buradan takip edebilirsin."
                      : "Bu etkinlikte yer alamadın. Yeni etkinliklerde tekrar başvurabilirsin."}
              </p>
              <button className="recheck" disabled={busy} onClick={refresh}>
                <RefreshCw size={15} />
                Durumu yenile
              </button>
              {error && <p role="alert">{error}</p>}
            </>
          )}
          {view === 1 && (
            <div className="personas">
              {["Nane", "Çilek", "Limon"].map((s, i) => (
                <button
                  key={s}
                  aria-pressed={progress.tint === i}
                  onClick={() => {
                    save({ tint: i });
                    open(-1);
                  }}
                >
                  <Avatar tint={i} />
                  {s}
                </button>
              ))}
            </div>
          )}
          {view === 2 && program(true)}
          {view === 3 && (
            <Runner tint={tint} scoreKey={key + "-score"} onScore={record} />
          )}
          {view === 4 && (
            <Memory
              win={(moves) =>
                save({ best: Math.min(progress.best ?? Infinity, moves) })
              }
            />
          )}
          {view === 5 &&
            medals.map((m, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={m}
                  className={"mission m" + i}
                  onClick={() => open(i)}
                >
                  <span className="symbol">
                    <Icon />
                  </span>
                  <div>
                    {m}
                    <p>{tasks[i]}</p>
                  </div>
                  {done[i] ? <Check color="#71efc1" /> : <LockKeyhole />}
                </button>
              );
            })}
          {view >= 1 && view <= 4 && (
            <div className="prize" role="status">
              {done[view] ? (
                <>
                  <Trophy size={18} />
                  {medals[view]} · +{rewards[view]} XP kazanıldı
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  {tasks[view]} · +{rewards[view]} XP
                </>
              )}
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
