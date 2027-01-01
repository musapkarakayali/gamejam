import { get, set, del } from "idb-keyval";
import { ready } from "./sqlite.mjs";
import { openStore } from "../store.mjs";
import { projects } from "../github.mjs";
import { seedScores } from "../sample.mjs";
const key = "jambase-showcase-1";
const json = (result, status = 200) => Response.json(result, { status });
const invalid = () =>
  json({ error: "Demo oturumu sona erdi. Tekrar giriş yap." }, 401);
let volatile;
async function read() {
  if (volatile) return volatile;
  try {
    return await get(key);
  } catch {
    return undefined;
  }
}
async function persist(data) {
  try {
    await set(key, data);
    volatile = null;
  } catch {
    volatile = data;
    window.dispatchEvent(new Event("jam-temporary"));
  }
}
const lock = (fn) =>
  navigator.locks ? navigator.locks.request(key, fn) : fn();
export async function reset() {
  await lock(async () => {
    volatile = null;
    await del(key).catch(() => {});
  });
  for (const name of [
    "demoEvent",
    "organizer",
    "student",
    "adminError",
    "lastApplication",
    "jam-organizer",
    "jam-student",
  ])
    sessionStorage.removeItem(name);
  for (const name of Object.keys(localStorage))
    if (name.startsWith("quest-") || name === "jamBest" || name === "event")
      localStorage.removeItem(name);
  history.replaceState(null, "", location.pathname);
  location.reload();
}
function start(role, id, applicant = false) {
  const token =
    (role === "student" && applicant ? "app-" : "demo-") + crypto.randomUUID();
  sessionStorage.setItem("jam-" + role, JSON.stringify({ token, id }));
  return token;
}
function identity(role) {
  return JSON.parse(sessionStorage.getItem("jam-" + role) || "{}");
}
export async function request(input, options = {}) {
  const { pathname: path, searchParams: params } = new URL(
    input,
    location.origin,
  );
  const token = new Headers(options.headers)
    .get("Authorization")
    ?.replace(/^Bearer /, "");
  const admin = !!token && identity("organizer").token === token;
  const student = identity("student");
  const post = options.method === "POST";
  if (path === "/api/demo" && !post) return json({ enabled: true });
  if (path === "/api/logout") {
    if (admin) sessionStorage.removeItem("jam-organizer");
    if (token === student.token) sessionStorage.removeItem("jam-student");
    return json({});
  }
  if (path === "/api/example") {
    const { PDFDocument } = await import("pdf-lib");
    const doc = await PDFDocument.create();
    doc
      .addPage()
      .drawText("JamBase - Demo / Ornek belge", { x: 40, y: 700, size: 18 });
    return new Response(await doc.save(), {
      headers: { "Content-Type": "application/pdf" },
    });
  }
  try {
    const body =
      options.body instanceof FormData
        ? await (await import("../applications.mjs")).application(options.body)
        : JSON.parse(options.body || "{}");
    const SQL = await ready;
    const result = await lock(async () => {
      const snapshot = await read();
      const sql = new SQL.Database(snapshot?.bytes);
      try {
        const db = openStore(sql);
        const sample = snapshot?.sample ?? seedScores(db);
        async function write() {
          await persist({ sample, bytes: sql.export() });
        }
        if (!snapshot || db.renamed) await write();
        let id = Number(params.get("event") || 1);
        const events = db.events();
        if (!events.some((e) => e.id === id)) id = events[0].id;
        if (path === "/api/events") return json({ id, events });
        if (path === "/api/demo") {
          if (body.role === "organizer")
            return json({ token: start("organizer") });
          const p = db
            .read(1)
            .people.find(
              (p) =>
                p.status === body.status &&
                !p.profile &&
                (p.status !== "Kabul edildi" || p.team),
            );
          if (!p)
            return json(
              { error: "Örnek aday bulunamadı. Demoyu sıfırlayabilirsin." },
              400,
            );
          return json({ token: start("student", p.id) });
        }
        if (path === "/api/register" || path === "/api/login") {
          const code =
            path === "/api/register" ? db.register(id, body) : body.code;
          const card = db.student(body.email, code);
          if (!card) return invalid();
          if (path === "/api/register") await write();
          return json({ code, token: start("student", card.person.id, true) });
        }
        if (path === "/api/me") {
          if (!token || student.token !== token) return invalid();
          const person = sql.exec(
            "SELECT a.*,r.position FROM applicants a LEFT JOIN reserves r ON r.applicant=a.id WHERE a.id=?",
            [student.id],
          )[0];
          if (!person) return invalid();
          const p = Object.fromEntries(
            person.columns.map((col, i) => [col, person.values[0][i]]),
          );
          return json({
            person: p,
            event: events.find((e) => e.id === p.event),
            agenda: db.read(p.event).agenda,
          });
        }
        if (!admin) return invalid();
        const aid = Number(params.get("applicant"));
        if (path === "/api/document") {
          const bytes = db.document(id, aid, params.get("kind"));
          return bytes
            ? new Response(bytes, {
                headers: { "Content-Type": "application/pdf" },
              })
            : invalid();
        }
        if (path === "/api/github") {
          const p = db.read(id).people.find((p) => p.id === aid);
          return {
            profile:
              p.id === sample
                ? "https://github.com/octocat"
                : JSON.parse(p.profile || "{}").github,
          };
        }
        if (path === "/api/issue") {
          const code = db.issue(body.id);
          if (body.id === student.id) sessionStorage.removeItem("jam-student");
          await write();
          return json({ code });
        }
        if (path !== "/api") return invalid();
        if (post) {
          id = db.mutate(id, body);
          await write();
        }
        const data = db.read(id);
        const person = data.people.find((p) => p.id === sample);
        if (person) person.exampleGithub = true;
        return json({ ...data, id });
      } finally {
        sql.close();
      }
    });
    if (result instanceof Response) return result;
    return json(
      await projects(result.profile, Number(params.get("page") || 1)),
    );
  } catch (error) {
    return json({ error: error.message || "Demo işlemi tamamlanamadı." }, 400);
  }
}
