import { seedScores } from "./sample.mjs";
import { projects } from "./github.mjs";
import { PDFDocument } from "pdf-lib";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { openStore } from "./store.mjs";
import { application } from "./applications.mjs";
import { promisify } from "node:util";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const file = ".env.organizer";
const derive = promisify(scrypt);
const managerEmail = "yonetim@jambase.local";
let failures = [];
const sessions = new Map();
function session(email, code, preview = "") {
  const token =
    (preview && preview !== "manager" ? "demo-" : "") +
    randomBytes(32).toString("hex");
  sessions.set(token, { email, code, preview, expires: Date.now() + 3600000 });
  return token;
}
setInterval(() => {
  for (const [k, s] of sessions) if (s.expires < Date.now()) sessions.delete(k);
}, 60000).unref();
const port = Number(process.env.PORT || 5173);
const store = openStore();
if (!store.manager(managerEmail)) {
  if (!existsSync(file))
    writeFileSync(file, randomBytes(12).toString("hex"), {
      mode: 0o600,
      flag: "wx",
    });
  const password = readFileSync(file, "utf8").trim();
  if (!password) throw Error("Yerel yönetici parolası eksik.");
  const salt = randomBytes(16).toString("hex");
  store.createManager(managerEmail, salt, await derive(password, salt, 64));
}
const sandbox = process.argv.includes("--demo") ? openStore(":memory:") : null;
const sampleId = sandbox ? seedScores(sandbox) : undefined;
const prod = process.argv.includes("--production");
const app = prod
  ? null
  : await (
      await import("vite")
    ).createServer({
      server: {
        middlewareMode: true,
        hmr: false,
        fs: { deny: ["**/.env*", "**/*.sqlite*", "**/.git/**"] },
      },
    });
createServer(async (req, res) => {
  const host = req.headers.host;
  if (!["localhost:" + port, "127.0.0.1:" + port].includes(host))
    return res.writeHead(403).end();
  const { pathname, searchParams } = new URL(req.url, "http://localhost");
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      let id = Number(searchParams.get("event") || 1);
      let b = {};
      if (req.method === "POST") {
        const upload = pathname === "/api/register";
        const type = req.headers["content-type"] || "";
        if (
          req.headers.origin !== "http://" + host ||
          !(upload
            ? type.startsWith("multipart/form-data;")
            : type === "application/json")
        )
          return res.writeHead(403).end();
        const chunks = [];
        let length = 0;
        for await (const chunk of req) {
          length += chunk.length;
          if (length > (upload ? 21 * 1024 * 1024 : 4096))
            throw Error("İstek çok büyük.");
          chunks.push(chunk);
        }
        const buffer = Buffer.concat(chunks);
        b = upload
          ? await application(
              await new Response(buffer, {
                headers: { "Content-Type": type },
              }).formData(),
            )
          : JSON.parse(buffer.toString());
      }
      const send = (data) => res.end(JSON.stringify(data));
      const deny = () => {
        res.statusCode = 401;
        send({ error: "Giriş bilgilerini kontrol et veya yeniden giriş yap." });
      };
      if (pathname === "/api/manager" && req.method === "POST") {
        failures = failures.filter((t) => Date.now() - t < 60000);
        if (failures.length >= 8) {
          res.statusCode = 429;
          return send({ error: "Bir dakika sonra yeniden dene." });
        }
        failures.push(Date.now());
        const row = store.manager(managerEmail);
        const result = await derive(String(b.code ?? "").trim(), row.salt, 64);
        if (
          !timingSafeEqual(row.verifier, result) ||
          String(b.email).trim().toLowerCase() !== row.email
        )
          return deny();
        failures = [];
        return send({ token: session(row.email, null, "manager") });
      }
      if (pathname === "/api/example" && sandbox) {
        const pdf = await PDFDocument.create();
        pdf.addPage().drawText("JamBase - Ornek test belgesi / Gecersizdir", {
          x: 40,
          y: 700,
          size: 16,
        });
        res.setHeader("Content-Type", "application/pdf");
        return res.end(await pdf.save());
      }
      const token = req.headers.authorization?.slice(7);
      if (pathname === "/api/demo" && req.method === "POST" && sandbox) {
        if (b.role === "organizer")
          return send({ token: session(null, null, "organizer") });
        if (
          b.role !== "student" ||
          !["Bekliyor", "Kabul edildi", "Reddedildi"].includes(b.status)
        )
          return deny();
        const p = sandbox
          .read(1)
          .people.find(
            (x) =>
              x.status === b.status && (b.status !== "Kabul edildi" || x.team),
          );
        if (!p) {
          res.statusCode = 400;
          return send({ error: "Bu durumda örnek kayıt kalmadı." });
        }
        return send({ token: session(p.email, null, "student") });
      }
      const current = sessions.get(token);
      const preview = current?.expires > Date.now() ? current.preview : "";
      if (pathname === "/api/demo") return send({ enabled: !!sandbox });
      if (pathname === "/api/events")
        return send({ events: store.events(), id });
      if (pathname === "/api/register" && req.method === "POST") {
        const demo = searchParams.get("demo") === "1";
        if (demo && !sandbox) return deny();
        if (demo && id !== 1) return deny();
        const code = (demo ? sandbox : store).register(id, b);
        return send({
          code,
          token: session(b.email, code, demo ? "demoApplicant" : ""),
        });
      }
      if (pathname === "/api/login" && req.method === "POST") {
        if (sandbox?.student(b.email, b.code))
          return send({ token: session(b.email, b.code, "demoApplicant") });
        const data = store.student(b.email, b.code);
        return data ? send({ token: session(b.email, b.code) }) : deny();
      }
      if (pathname === "/api/logout" && req.method === "POST") {
        sessions.delete(token);
        return send({});
      }
      if (pathname === "/api/me") {
        if (preview === "student" && sandbox) {
          const { people, agenda, events } = sandbox.read(1);
          const { rating, priority, middle, ...person } = people.find(
            (p) => p.email === current.email,
          );
          return send({
            person,
            event: events.find((e) => e.id === 1),
            agenda,
          });
        }
        const s = sessions.get(token);
        if (preview === "demoApplicant" && sandbox) {
          const data = sandbox.student(s.email, s.code);
          return data ? send(data) : deny();
        }
        if (s?.preview) return deny();
        const data =
          s && s.expires > Date.now() && store.student(s.email, s.code);
        return data ? send(data) : deny();
      }
      const db =
        preview === "manager"
          ? store
          : preview === "organizer"
            ? sandbox
            : null;
      if (!db) return deny();
      if (pathname === "/api/github") {
        const p = db
          .read(id)
          .people.find((p) => p.id === Number(searchParams.get("applicant")));
        if (!p) return deny();
        const url =
          db === sandbox && p.id === sampleId
            ? "https://github.com/octocat"
            : JSON.parse(p.profile || "{}").github;
        return send(await projects(url, Number(searchParams.get("page") || 1)));
      }
      if (pathname === "/api/document") {
        const kind = searchParams.get("kind");
        const bytes = db.document(
          id,
          Number(searchParams.get("applicant")),
          kind,
        );
        if (!bytes) return res.writeHead(404).end();
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          'attachment; filename="' + kind + '.pdf"',
        );
        res.setHeader("X-Content-Type-Options", "nosniff");
        return res.end(bytes);
      }
      if (pathname === "/api/issue" && req.method === "POST")
        return send({ code: db.issue(b.id) });
      if (pathname !== "/api") return deny();
      if (req.method === "POST") id = db.mutate(id, b);
      const data = db.read(id);
      if (db === sandbox) {
        const sample = data.people.find((p) => p.id === sampleId);
        if (sample) sample.exampleGithub = true;
      }
      send({ ...data, id });
    } catch (e) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({
          error:
            e.constructor === Error && !e.code
              ? e.message
              : "Gönderilen bilgileri kontrol et.",
        }),
      );
    }
    return;
  }
  if (app) return app.middlewares(req, res);
  const path = pathname === "/" ? "/index.html" : pathname;
  if (!/^\/(assets\/)?[\w-]+\.(html|js|css|ttf|svg)$/.test(path))
    return res.writeHead(404).end();
  try {
    const file = await readFile("dist" + path);
    res.setHeader(
      "Content-Type",
      {
        html: "text/html",
        js: "text/javascript",
        css: "text/css",
        ttf: "font/ttf",
        svg: "image/svg+xml",
      }[path.split(".").pop()],
    );
    res.end(file);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
