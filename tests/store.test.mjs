import test from "node:test";
import assert from "node:assert/strict";
import { openStore } from "../store.mjs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const event = {
  action: "create",
  name: "Deneme",
  place: "Kampüs",
  start: "2027-04-05",
  end: "2027-04-06",
  status: "Başvurular açık",
  dev: 1,
  art: 1,
};
const apply = {
  action: "apply",
  name: "Ada",
  email: "ada@example.invalid",
  role: "Programcı",
};
test("Etkinliğe özel mükerrer kontrolü", () => {
  const s = openStore(":memory:"),
    id = s.mutate(1, event);
  s.mutate(id, apply);
  assert.throws(
    () => s.mutate(id, { ...apply, email: apply.email.toUpperCase() }),
    /zaten/,
  );
  s.mutate(1, apply);
  assert.equal(s.read(id).people.length, 1);
});
test("Son kontenjan korunur", () => {
  const s = openStore(":memory:"),
    id = s.mutate(1, event);
  s.mutate(id, apply);
  s.mutate(id, { ...apply, email: "b@example.invalid" });
  const accept = (p) =>
    s.mutate(id, { action: "review", status: "Kabul edildi", id: p.id });
  const [a, b] = s.read(id).people;
  accept(a);
  assert.throws(() => accept(b), /kontenjan/);
  assert.equal(s.read(id).people[1].status, "Bekliyor");
});
test("Dağıtım mevcut takımları korur ve eksik takım kurmaz", () => {
  const s = openStore(":memory:"),
    make = () => s.mutate(1, { action: "teams", dev: 2, art: 1 });
  make();
  assert.throws(make, /yeterli/);
  const people = s.read(1).people;
  for (let i = 1; i <= 36; i++) {
    const team = people.filter((p) => p.team === i);
    assert.equal(team.length, 3);
    assert.equal(team.filter((p) => p.role === "Tasarımcı").length, 1);
  }
});
test("Yeni program veritabanı yeniden açılınca okunur", () => {
  const path = join(mkdtempSync(join(tmpdir(), "jam-")), "test.sqlite");
  const s = openStore(path),
    id = s.mutate(1, event);
  s.mutate(id, {
    action: "add",
    day: event.start,
    name: "Ders",
    time: "14:00",
    place: "Derslik",
  });
  s.close();
  const next = openStore(path);
  assert.equal(next.read(id).agenda[0].name, "Ders");
  next.close();
});
test("Arşive yeni başvuru yazılmaz", () =>
  assert.throws(() => openStore(":memory:").mutate(3, apply), /Arşiv/));
test("Öğrenci kodu sadece ilgili başvuruyu açar ve yenilenebilir", () => {
  const s = openStore(":memory:");
  const code = s.register(1, apply);
  const p = s.student(apply.email, code);
  assert.equal(p.person.status, "Bekliyor");
  assert.equal(s.student("aday0@example.invalid", code), null);
  assert.equal(s.student(apply.email, "wrong"), null);
  const newer = s.issue(p.person.id);
  assert.equal(s.student(apply.email, code), null);
  s.mutate(1, { action: "review", id: p.person.id, status: "Kabul edildi" });
  assert.equal(s.student(apply.email, newer).person.status, "Kabul edildi");
  s.close();
});
