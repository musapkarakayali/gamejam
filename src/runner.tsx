import React, { useRef, useEffect, useState } from "react";
import { Heart, Gem, Play, RotateCcw, Pause, Trophy } from "lucide-react";
import { Landscape } from "./landscape";

const colors = ["#59f7bb", "#ff89be", "#ffcf54"];
const sprite = [
  "     ######     ",
  "   ##oooooo##   ",
  "  #oowwoooooo#  ",
  " #oowooooooooo# ",
  " #oooooooooooo# ",
  "##oo########oo##",
  "#so#dddddddd#os#",
  "#so#ddwddwdw#os#",
  "#so#ddwddwdw#os#",
  "##oo########oo##",
  " #oooooooooooo# ",
  " #ssooooooooss# ",
  "  ############  ",
];
function paint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tint: number,
) {
  const palette: Record<string, string> = {
    "#": "#1a123e",
    o: colors[tint],
    s: ["#18bbad", "#cd4390", "#ff8445"][tint],
    d: "#372463",
    w: "#fff",
  };
  sprite.forEach((row, i) =>
    [...row].forEach((v, j) => {
      if (v !== " ") {
        ctx.fillStyle = palette[v];
        ctx.fillRect(x + j, y + i, 1, 1);
      }
    }),
  );
}
export function Avatar({ tint }: { tint: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    paint(ref.current!.getContext("2d")!, 0, 0, tint);
  }, [tint]);
  return <canvas width={16} height={13} ref={ref} aria-hidden />;
}
type State = "ready" | "run" | "paused" | "over" | "won";
function fresh() {
  const objects = [] as {
    x: number;
    y: number;
    spike: boolean;
    used: boolean;
  }[];
  for (let i = 0; i < 13; i++) {
    const x = 133 + i * 139 + Math.round(Math.sin(i * 4) * 17);
    for (const dx of [-24, 0, 24])
      objects.push({ x: x + dx, y: dx ? 95 : 86, spike: false, used: false });
    if (i % 4 !== 2) objects.push({ x, y: 113, spike: true, used: false });
    else objects.push({ x: x + 55, y: 110, spike: false, used: false });
  }
  return {
    objects,
    meters: 0,
    height: 0,
    v: 0,
    flash: 0,
    score: 0,
    hp: 3,
    particles: [] as {
      x: number;
      y: number;
      dx: number;
      dy: number;
      life: number;
    }[],
  };
}
export function Runner({
  tint,
  scoreKey = "jamBest",
  onScore,
}: {
  tint: number;
  scoreKey?: string;
  onScore?: (points: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    state = useRef(fresh()),
    mode = useRef<State>("ready");
  const [phase, setPhase] = useState<State>("ready"),
    [score, points] = useState(0),
    [hp, health] = useState(3),
    [best, record] = useState(Number(localStorage[scoreKey]) || 0);
  const finished = phase === "won" || phase === "over";
  function change(s: State) {
    mode.current = s;
    setPhase(s);
  }
  function act() {
    if (mode.current === "run") {
      if (state.current.height === 0) state.current.v = 177;
      return;
    }
    if (mode.current !== "paused") {
      state.current = fresh();
      points(0);
      health(3);
    }
    change("run");
  }
  useEffect(() => {
    const canvas = ref.current!,
      c = canvas.getContext("2d")!;
    let frame = 0,
      prev = performance.now();
    function rect(x: number, y: number, w: number, h: number, col: string) {
      c.fillStyle = col;
      c.fillRect(Math.round(x), Math.round(y), w, h);
    }
    function render(now: number) {
      const g = state.current,
        run = mode.current === "run";
      const dt = run ? Math.min((now - prev) / 1000, 0.04) : 0;
      prev = now;
      g.meters += dt * 92;
      g.height = Math.max(0, g.height + g.v * dt - 215 * dt * dt);
      g.v = g.height > 0 ? g.v - 430 * dt : 0;
      g.flash = Math.max(0, g.flash - dt);
      c.clearRect(0, 0, 320, 144);
      for (let i = 0; i < 30; i++) {
        const x = i * 14 - Math.floor(g.meters % 14);
        rect(x, 118, 14, 26, "#181337");
        rect(x, 118, 14, 2, "#94ffdf");
        rect(x, 120, 14, 3, "#35c4b7");
        rect(x + 1, 123, 10, 2, "#236686");
        rect(x + 3, 125, 4, 3, "#304073");
        rect(x + 6, 131, 6, 3, "#322260");
        rect(x, 137, 5, 4, "#271c50");
      }
      for (const obj of g.objects) {
        const x = obj.x - g.meters,
          y = obj.y;
        if (obj.used || x < -10 || x > 330) continue;
        if (obj.spike) {
          for (let i = 0; i < 11; i++) {
            const w = Math.floor(i / 2);
            rect(x - w, y - 6 + i, w * 2 + 1, 1, "#451644");
            if (i > 1)
              rect(x - w + 1, y - 6 + i, Math.max(1, w * 2 - 1), 1, "#ff527d");
          }
          rect(x - 1, 109, 2, 4, "#ffe0ea");
        } else {
          c.shadowColor = "#ffc534";
          c.shadowBlur = 6;
          for (let i = -5; i <= 5; i++) {
            const w = 4 - Math.round(Math.abs(i) * 0.8);
            rect(x - w, y + i, w * 2 + 1, 1, i < 0 ? "#fff58a" : "#ffad21");
          }
          c.shadowBlur = 0;
          rect(x - 1, y - 3, 2, 5, "white");
          rect(x + 1, y, 2, 2, "#ffdb49");
        }
        if (!run || Math.abs(x - 49) > (obj.spike ? 9 : 11)) continue;
        if (obj.spike ? g.height < 9 : Math.abs(111 - g.height - y) < 12) {
          obj.used = true;
          if (obj.spike) {
            g.hp--;
            health(g.hp);
            g.flash = 0.35;
          } else {
            g.score += 10;
            points(g.score);
            if (g.score > (Number(localStorage[scoreKey]) || 0)) {
              localStorage[scoreKey] = String(g.score);
              record(g.score);
              onScore?.(g.score);
            }
          }
          for (let i = 0; i < 9; i++)
            g.particles.push({
              x,
              y,
              dx: Math.random() * 80 - 40,
              dy: -Math.random() * 60,
              life: 0.35,
            });
        }
      }
      g.particles = g.particles.filter((p) => p.life > 0);
      for (const p of g.particles) {
        p.x += p.dx * dt;
        p.y += p.dy * dt;
        p.dy += 150 * dt;
        p.life -= dt;
        rect(p.x, p.y, 2, 2, "#ffed91");
      }
      const lift = Math.round(g.height);
      if (run && !lift) {
        rect(34 + Math.floor(g.meters % 6), 114, 3, 2, "#fff9");
        rect(30, 116, 2, 1, "#fff9");
      }
      paint(c, 41, 103 - lift, tint);
      rect(44, 116 - lift, 4, 2, "#141035");
      rect(51, 116 - lift, 4, 2, "#141035");
      if (g.flash > 0) rect(0, 0, 320, 144, "#ff245833");
      if (run && (g.hp === 0 || g.meters >= 1830)) {
        change(g.hp ? "won" : "over");
      }
      if (run) frame = requestAnimationFrame(render);
    }
    frame = requestAnimationFrame(render);
    const pause = () => {
      if (mode.current === "run") change("paused");
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") pause();
      if (
        e.target instanceof HTMLElement &&
        e.target.closest("input,select,textarea,button:not(.track),a")
      )
        return;
      if (["Space", "ArrowUp"].includes(e.code)) {
        e.preventDefault();
        if (!e.repeat) act();
      }
    };
    window.addEventListener("keydown", key);
    window.addEventListener("blur", pause);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", pause);
    };
  }, [tint, phase]);
  return (
    <div className="machine">
      <div className="hud">
        <div>
          {[1, 2, 3].map((i) => (
            <Heart
              key={i}
              size={20}
              fill={hp >= i ? "#ff698e" : "transparent"}
              color={hp >= i ? "#ff698e" : "#695c89"}
            />
          ))}
        </div>
        <div>
          <Gem size={18} color="#ffda68" />
          {String(score).padStart(4, "0")}
        </div>
        <div>
          <Trophy size={16} />
          Rekor {best}
        </div>
        {phase === "run" && (
          <button aria-label="Duraklat" onClick={() => change("paused")}>
            <Pause size={18} />
          </button>
        )}
      </div>
      <button
        className="track"
        aria-label={phase === "run" ? "Zıpla" : "Koşuyu başlat veya sürdür"}
        onClick={(e) => {
          e.currentTarget.focus();
          act();
        }}
      >
        <Landscape />
        <canvas width={320} height={144} ref={ref} aria-hidden />
        {phase !== "run" && (
          <div className="splash">
            <b>
              {phase === "ready"
                ? "Kristal Koşusu"
                : phase === "paused"
                  ? "Mola"
                  : phase === "won"
                    ? "Kaleye ulaştın!"
                    : "Tur bitti"}
            </b>
            <span>
              {finished ? (
                <RotateCcw size={17} />
              ) : (
                <Play fill="currentColor" size={16} />
              )}
              {finished
                ? score + " puan · Tekrar oyna"
                : phase === "paused"
                  ? "Devam et"
                  : "Oyuna başla"}
            </span>
          </div>
        )}
      </button>
      <div className="hint">
        <span>
          <kbd>Boşluk</kbd> veya dokunarak zıpla
        </span>
        <span>20 sn</span>
      </div>
    </div>
  );
}
