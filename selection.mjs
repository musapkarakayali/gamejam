import { createHash } from "node:crypto";
const defaults = [40, 25, 20, 15];
function validate(values, weights = false) {
  if (
    !Array.isArray(values) ||
    values.length !== 4 ||
    !values.every((x) => Number.isInteger(x) && x >= 0 && x <= 100)
  )
    throw Error("Dört alanı da 0–100 arasında tam sayılarla doldurun.");
  if (weights && values.reduce((a, b) => a + b, 0) !== 100)
    throw Error("Ağırlıkların toplamı 100 olmalı.");
}
export function selections(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS ratings(applicant INTEGER PRIMARY KEY REFERENCES applicants, marks TEXT NOT NULL, note TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS rules(event INTEGER PRIMARY KEY REFERENCES events, weights TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reserves(applicant INTEGER PRIMARY KEY REFERENCES applicants, position INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS selection_history(id INTEGER PRIMARY KEY,event INTEGER REFERENCES events,created TEXT DEFAULT CURRENT_TIMESTAMP, snapshot TEXT NOT NULL);`);
  function read(ev, people) {
    const weights =
      JSON.parse(
        db.prepare("SELECT weights FROM rules WHERE event=?").get(ev.id)
          ?.weights ?? "null",
      ) ?? defaults;
    const rows = db
      .prepare(
        `SELECT a.id,r.marks,r.note,w.position,
 EXISTS(SELECT 1 FROM applicants past JOIN events old ON old.id=past.event LEFT JOIN dossiers od ON od.applicant=past.id
 WHERE past.status='Reddedildi' AND substr(old.start,1,4)<substr(?,1,4) AND (past.email=a.email OR od.number=d.number)) AS prior
 FROM applicants a LEFT JOIN dossiers d ON d.applicant=a.id LEFT JOIN ratings r ON a.id=r.applicant LEFT JOIN reserves w ON w.applicant=a.id WHERE a.event=?`,
      )
      .all(ev.start, ev.id);
    const byId = new Map(rows.map((r) => [r.id, r]));
    for (const p of people) {
      const r = byId.get(p.id);
      const marks = JSON.parse(r.marks);
      p.rating = marks
        ? {
            marks,
            note: r.note,
            total: marks.reduce((sum, x, i) => sum + x * weights[i], 0) / 100,
          }
        : null;
      p.priority = !!r.prior;
      p.middle = ["2", "3"].includes(JSON.parse(p.profile || "{}").year);
      p.position = r.position;
    }
    function compare(a, b) {
      return (
        (b.rating?.total ?? -1) - (a.rating?.total ?? -1) ||
        Number(b.priority) - Number(a.priority) ||
        Number(b.middle) - Number(a.middle) ||
        a.id - b.id
      );
    }
    const groups = ["Programcı", "Tasarımcı"].map((role, i) => {
      const group = people.filter((p) => p.role === role);
      const fixed = group
        .filter((p) => p.status === "Kabul edildi")
        .sort(compare);
      const eligible = group.filter((p) =>
        ["Bekliyor", "Yedek"].includes(p.status),
      );
      const ranked = eligible.filter((p) => p.rating).sort(compare);
      const quota = i ? ev.art : ev.dev;
      const slots = Math.max(0, quota - fixed.length);
      const ids = (list) => list.map((p) => p.id);
      return {
        role,
        quota,
        fixed: ids(fixed),
        main: ids(ranked.slice(0, slots)),
        admitted: ids([...fixed, ...ranked.slice(0, slots)].sort(compare)),
        wait: ids(ranked.slice(slots)),
        missing: eligible.length - ranked.length,
      };
    });
    const version = createHash("sha256")
      .update(
        JSON.stringify([
          weights,
          groups,
          people.map((p) => [p.id, p.status, p.rating?.total, p.position]),
        ]),
      )
      .digest("hex");
    return { groups, weights, version };
  }
  function change(ev, people, selection, b) {
    if (b.action === "score") {
      const p = people.find((x) => x.id === b.id);
      if (!p) throw Error("Aday bulunamadı.");
      validate(b.marks);
      if (typeof b.note !== "string" || b.note.length > 500)
        throw Error("Not en fazla 500 karakter olmalı.");
      db.prepare("INSERT OR REPLACE INTO ratings VALUES(?,?,?)").run(
        p.id,
        JSON.stringify(b.marks),
        b.note.trim(),
      );
    } else if (b.action === "weights") {
      validate(b.weights, true);
      db.prepare("INSERT OR REPLACE INTO rules VALUES(?,?)").run(
        ev.id,
        JSON.stringify(b.weights),
      );
    } else {
      if (selection.version !== b.version)
        throw Error("Liste değişti. Yenileyip tekrar kontrol edin.");
      const update = db.prepare(
        "UPDATE applicants SET status=? WHERE event=? AND id=?",
      );
      const position = db.prepare(
        "INSERT OR REPLACE INTO reserves VALUES(?,?)",
      );
      for (const g of selection.groups) {
        for (const id of g.main) {
          update.run("Kabul edildi", ev.id, id);
          clear(id);
        }
        g.wait.forEach((id, i) => {
          update.run("Yedek", ev.id, id);
          position.run(id, i + 1);
        });
      }
      db.prepare(
        "INSERT INTO selection_history(event,snapshot) VALUES(?,?)",
      ).run(
        ev.id,
        JSON.stringify({
          ...selection,
          totals: people.map((p) => [p.id, p.rating?.total]),
        }),
      );
    }
  }
  function clear(id) {
    db.prepare("DELETE FROM reserves WHERE applicant=?").run(id);
  }
  function position(id) {
    return db.prepare("SELECT position FROM reserves WHERE applicant=?").get(id)
      ?.position;
  }
  return { read, change, clear, position };
}
