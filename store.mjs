import { selections } from "./selection.mjs";
import { DatabaseSync } from "node:sqlite";
import { randomInt, randomBytes, createHash } from "node:crypto";
const eventName = "BAÜN Game Jam 2027";
export function openStore(file = "jambase.sqlite") {
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,name TEXT,place TEXT,start TEXT,end TEXT,status TEXT,dev INTEGER,art INTEGER);
 CREATE TABLE IF NOT EXISTS applicants(id INTEGER PRIMARY KEY,event INTEGER REFERENCES events,name TEXT,email TEXT,role TEXT,status TEXT,day TEXT,team INTEGER, UNIQUE(event,email));
 CREATE TABLE IF NOT EXISTS agenda(id INTEGER PRIMARY KEY,event INTEGER REFERENCES events,name TEXT,day TEXT,time TEXT,place TEXT);`);
  db.exec(
    "CREATE TABLE IF NOT EXISTS passes(applicant INTEGER PRIMARY KEY REFERENCES applicants, digest TEXT UNIQUE)",
  );
  db.exec(`CREATE TABLE IF NOT EXISTS dossiers(
 applicant INTEGER PRIMARY KEY REFERENCES applicants, event INTEGER NOT NULL REFERENCES events,
 number TEXT NOT NULL, profile TEXT NOT NULL, transcript BLOB NOT NULL, cv BLOB, UNIQUE(event,number));
 CREATE TABLE IF NOT EXISTS managers(email TEXT PRIMARY KEY, salt TEXT, verifier BLOB);`);
  const scoring = selections(db);
  const hash = (code) =>
    createHash("sha256")
      .update(code.trim().toUpperCase().replaceAll("-", ""))
      .digest("hex");
  function issue(id) {
    check(query("SELECT id FROM applicants WHERE id=?", id).length);
    const code = randomBytes(10)
      .toString("hex")
      .toUpperCase()
      .match(/.{4}/g)
      .join("-");
    run("INSERT OR REPLACE INTO passes VALUES(?,?)", id, hash(code));
    return code;
  }
  function student(email, code) {
    const p = query(
      "SELECT a.* FROM applicants a JOIN passes b ON b.applicant=a.id WHERE b.digest=? AND a.email=?",
      hash(code),
      email.trim().toLowerCase(),
    )[0];
    if (!p) return null;
    return {
      person: { ...p, position: scoring.position(p.id) },
      event: query("SELECT * FROM events WHERE id=?", p.event)[0],
      agenda: query(
        "SELECT name,place,day,time FROM agenda WHERE event=? ORDER BY day,time",
        p.event,
      ),
    };
  }
  const query = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const day = (n) =>
    new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
  function seed() {
    const first =
      "Deniz Ece Arda İrem Tuna Ceren Ayaz Duru Can Selin Mert Aslı Emre Elif Umut Sude Yiğit Ada Ali Naz Oya Ege Cem".split(
        " ",
      );
    const last =
      "Yılmaz Demir Aydın Kurt Kaya Aksoy Arslan Ergin Şahin Çelik Koç Sezer Kara Yıldız Gül Duman Kılıç Akın".split(
        " ",
      );
    for (const [id, name, start, status, n] of [
      [1, eventName, 20, "Başvurular açık", 186],
      [2, "Kış Oyun Kampı", -2, "Devam ediyor", 48],
      [3, "BAÜN Game Jam 2025", -400, "Arşiv", 36],
    ]) {
      run(
        "INSERT INTO events VALUES(?,?,?,?,?,?,?,?)",
        id,
        name,
        "Çağış Kampüsü",
        day(start),
        day(start + 3),
        status,
        96,
        48,
      );
      for (let i = 0; i < n; i++) {
        const idx = i % 3,
          accepted = i < (id === 1 ? 108 : n);
        run(
          "INSERT INTO applicants VALUES(NULL,?,?,?,?,?,?,?)",
          id,
          first[i % first.length] + " " + last[Math.floor(i / first.length)],
          "aday" + i + "@example.invalid",
          idx === 2 ? "Tasarımcı" : "Programcı",
          accepted ? "Kabul edildi" : i < 120 ? "Reddedildi" : "Bekliyor",
          day(
            id === 1
              ? -[
                  26, 43, 72, 85, 104, 112, 124, 131, 145, 158, 163, 176, 182,
                  186,
                ].findIndex((k) => n - i <= k)
              : start - 9,
          ),
          i < (id === 1 ? 72 : n) ? Math.floor(i / 3) + 1 : null,
        );
      }
      [
        "Başvuru son günü",
        "Sonuçların açıklanması",
        "Açılış ve tanışma",
        "Oyun tasarımı atölyesi",
        "Proje sunumları",
      ].forEach((a, i) =>
        run(
          "INSERT INTO agenda VALUES(NULL,?,?,?,?,?)",
          id,
          a,
          day(start + [-17, -14, 0, 1, 3][i]),
          ["23:59", "14:00", "10:00", "13:30", "16:00"][i],
          i < 2 ? "Çevrim içi" : "Mühendislik Fakültesi",
        ),
      );
    }
  }
  function atomic(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const value = fn();
      db.exec("COMMIT");
      return value;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  if (!query("select id from events").length) atomic(seed);
  const previousName = query("SELECT name FROM events WHERE id=1")[0]?.name;
  const renamed = !!previousName && createHash("sha256").update(previousName).digest("hex") === "4b56c91e7fb455f2752d1443c63f02ee87be5a45c60fca70df500a0d5bc14c2a";
  if (renamed) run("UPDATE events SET name=? WHERE id=1",eventName);
  function read(id) {
    const data = {
      events: query("SELECT * FROM events"),
      people: query(
        "SELECT a.*,d.profile,d.cv IS NOT NULL AS hasCV FROM applicants a LEFT JOIN dossiers d ON a.id=d.applicant WHERE a.event=? ORDER BY a.day DESC,a.id DESC",
        id,
      ),
      agenda: query("SELECT * FROM agenda WHERE event=? ORDER BY day,time", id),
    };
    const ev = data.events.find((e) => e.id === id);
    if (!ev) throw Error("Etkinlik bulunamadı.");
    return { ...data, selection: scoring.read(ev, data.people) };
  }
  const check = (ok, msg = "Alanları kontrol edin.") => {
    if (!ok) throw new Error(msg);
  };
  function mutate(id, b, register = false) {
    return atomic(() => {
      const ev = query("SELECT * FROM events WHERE id=?", id)[0];
      check(ev);
      const str = (k) => {
        const s = b[k]?.trim();
        check(s && s.length <= 100);
        return s;
      };
      const date = (k) => {
        const s = str(k);
        check(
          /^\d{4}-\d\d-\d\d$/.test(s) &&
            new Date(s).toISOString().slice(0, 10) === s,
        );
        return s;
      };
      const num = (k) => {
        const v = Number(b[k]);
        check(Number.isInteger(v) && v > 0 && v <= 5000);
        return v;
      };
      const { people, selection } = read(id);
      const count = (r) =>
        people.filter((p) => p.role === r && p.status === "Kabul edildi")
          .length;
      if (["create", "edit"].includes(b.action)) {
        const fields = [
          str("name"),
          str("place"),
          date("start"),
          date("end"),
          str("status"),
          num("dev"),
          num("art"),
        ];
        check(
          fields[2] <= fields[3] &&
            ["Başvurular açık", "Devam ediyor", "Arşiv"].includes(b.status),
        );
        if (b.action === "create")
          return Number(
            run("INSERT INTO events VALUES(NULL,?,?,?,?,?,?,?)", ...fields)
              .lastInsertRowid,
          );
        check(
          count("Programcı") <= fields[5] && count("Tasarımcı") <= fields[6],
          "Kontenjan kabul sayısından küçük olamaz.",
        );
        run(
          "UPDATE events SET name=?,place=?,start=?,end=?,status=?,dev=?,art=? WHERE id=?",
          ...fields,
          id,
        );
      } else {
        check(ev.status !== "Arşiv", "Arşiv salt okunur.");
        if (["score", "weights", "publish"].includes(b.action))
          scoring.change(ev, people, selection, b);
        else if (b.action === "apply") {
          check(
            ev.status === "Başvurular açık" &&
              ["Programcı", "Tasarımcı"].includes(b.role),
          );
          const email = str("email").toLowerCase();
          check(/^[^ @]+@[^ @]+\.[^ @]+$/.test(email));
          check(
            !people.some((p) => p.email === email),
            "Bu e-posta zaten kayıtlı.",
          );
          const inserted = run(
            "INSERT INTO applicants VALUES(NULL,?,?,?,?,'Bekliyor',?,NULL)",
            id,
            str("name"),
            email,
            b.role,
            day(0),
          );
          if (register) {
            const aid = Number(inserted.lastInsertRowid);
            if (b.profile) {
              check(
                !query(
                  "SELECT applicant FROM dossiers WHERE event=? AND number=?",
                  id,
                  b.profile.number,
                ).length,
                "Bu öğrenci numarasıyla başvuru yapıldı.",
              );
              run(
                "INSERT INTO dossiers VALUES(?,?,?,?,?,?)",
                aid,
                id,
                b.profile.number,
                JSON.stringify(b.profile),
                b.transcript,
                b.cv,
              );
            }
            return issue(aid);
          }
        } else if (b.action === "review") {
          const p = people.find((x) => x.id === b.id);
          check(
            p &&
              !p.team &&
              ["Kabul edildi", "Bekliyor", "Reddedildi"].includes(b.status),
            "Takımdaki adayın durumu değiştirilemez.",
          );
          if (b.status === "Kabul edildi" && p.status !== b.status)
            check(
              count(p.role) < (p.role === "Programcı" ? ev.dev : ev.art),
              "Bu kategoride kontenjan doldu.",
            );
          scoring.clear(p.id);
          run("UPDATE applicants SET status=? WHERE id=?", b.status, p.id);
          if (p.status === "Yedek")
            run(
              "UPDATE reserves SET position=position-1 WHERE position>? AND applicant IN (SELECT id FROM applicants WHERE event=? AND role=?)",
              p.position,
              id,
              p.role,
            );
        } else if (b.action === "add") {
          check(/^([01]\d|2[0-3]):[0-5]\d$/.test(str("time")));
          run(
            "INSERT INTO agenda VALUES(NULL,?,?,?,?,?)",
            id,
            str("name"),
            date("day"),
            b.time,
            str("place"),
          );
        } else if (b.action === "remove")
          run("DELETE FROM agenda WHERE event=? AND id=?", id, b.id);
        else if (b.action === "teams") {
          let next = Math.max(0, ...people.map((p) => p.team || 0));
          const pool = (role) =>
            people.filter(
              (p) => !p.team && p.status === "Kabul edildi" && p.role === role,
            );
          const dev = pool("Programcı"),
            art = pool("Tasarımcı"),
            d = num("dev"),
            a = num("art");
          check(
            dev.length >= d && art.length >= a,
            "Takım için yeterli boşta katılımcı yok.",
          );
          while (dev.length >= d && art.length >= a) {
            next++;
            for (const [arr, size] of [
              [dev, d],
              [art, a],
            ])
              for (let i = 0; i < size; i++)
                run(
                  "UPDATE applicants SET team=? WHERE id=?",
                  next,
                  arr.splice(randomInt(arr.length), 1)[0].id,
                );
          }
        } else check(false);
      }
      return id;
    });
  }
  return {
    renamed,
    read,
    mutate,
    issue,
    student,
    manager: (email) => query("SELECT * FROM managers WHERE email=?", email)[0],
    createManager: (email, salt, verifier) =>
      run("INSERT INTO managers VALUES(?,?,?)", email, salt, verifier),
    document: (event, aid, kind) =>
      ["transcript", "cv"].includes(kind)
        ? query(
            "SELECT " +
              kind +
              " AS bytes FROM dossiers WHERE event=? AND applicant=?",
            event,
            aid,
          )[0]?.bytes
        : null,
    events: () => query("SELECT id,name,start,end,place,status FROM events"),
    register: (id, b) => mutate(id, { ...b, action: "apply" }, true),
    close: () => db.close(),
  };
}
