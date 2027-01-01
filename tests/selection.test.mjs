import test from "node:test";
import assert from "node:assert/strict";
import { openStore } from "../store.mjs";
import { projects } from "../github.mjs";
function setup() {
  const db = openStore(":memory:");
  const ev = db.mutate(1, {
    action: "create",
    name: "Kamp",
    start: "2029-02-01",
    end: "2029-02-05",
    status: "Başvurular açık",
    place: "Salon",
    dev: 1,
    art: 1,
  });
  const add = (name, role = "Programcı", year = "1") => {
    const email = name + "@example.invalid";
    const code = db.register(ev, {
      name,
      email,
      role,
      profile: { year, number: name },
      transcript: Buffer.from("test"),
      cv: null,
    });
    return {
      id: db.student(email, code).person.id,
      read: () => db.student(email, code).person,
    };
  };
  const rate = (p, n) =>
    db.mutate(ev, {
      action: "score",
      id: p.id,
      marks: Array.isArray(n) ? n : [n, n, n, n],
      note: "özel",
    });
  const state = () => db.read(ev).selection;
  const publish = (version = state().version) =>
    db.mutate(ev, { action: "publish", version });
  return { db, ev, add, rate, state, publish };
}
test("Ayrı kontenjanlar, puansızlar, yedek sırası ve terfi", () => {
  const { db, ev, add, rate, state, publish } = setup();
  const a = add("a"),
    b = add("b"),
    c = add("c", "Tasarımcı"),
    d = add("d"),
    e = add("e");
  rate(a, 10);
  rate(b, 90);
  rate(c, 0);
  rate(e, 40);
  assert.deepEqual(state().groups[0].wait, [e.id, a.id]);
  assert.equal(a.read().status, "Bekliyor");
  publish();
  assert.equal(a.read().position, 2);
  assert.equal(a.read().status, "Yedek");
  assert.equal(c.read().status, "Kabul edildi");
  assert.equal(d.read().status, "Bekliyor");
  assert.equal(b.read().rating, undefined);
  rate(e, 100);
  publish();
  assert.equal(b.read().status, "Kabul edildi");
  db.mutate(ev, { action: "review", id: b.id, status: "Reddedildi" });
  publish();
  assert.equal(e.read().status, "Kabul edildi");
  assert.equal(a.read().position, 1);
  db.close();
});
test("Eşitlik önceliği, ağırlık ve eski ön izlemenin reddi", () => {
  const { db, ev, add, rate, state, publish } = setup();
  const a = add("first"),
    b = add("middle", "Programcı", "2"),
    c = add("aday108");
  rate(a, 50);
  rate(b, 50);
  rate(c, 50);
  assert.deepEqual(state().groups[0].main, [c.id]);
  assert.deepEqual(state().groups[0].wait, [b.id, a.id]);
  const old = state().version;
  assert.throws(() => rate(a, 101));
  assert.throws(() =>
    db.mutate(ev, { action: "weights", weights: [1, 2, 3, 4] }),
  );
  rate(a, [90, 0, 0, 0]);
  db.mutate(ev, { action: "weights", weights: [100, 0, 0, 0] });
  assert.throws(() => publish(old), /değişti/);
  assert.deepEqual(state().groups[0].main, [a.id]);
  db.close();
});
test("GitHub istekleri sabit alan adıyla sınırlı, gizli depolar dışarıda", async () => {
  await assert.rejects(projects("https://example.com/user", 1));
  const response = await projects(
    "https://github.com/jam-test",
    1,
    async (url) => {
      assert.match(url, /^https:\/\/api.github.com\/users\/jam-test\/repos/);
      return Response.json([
        { name: "example", description: "demo" },
        { name: "secret", private: true },
      ]);
    },
  );
  assert.equal(response.repos.length, 1);
  await assert.rejects(
    projects(
      "https://github.com/missing",
      1,
      async () => new Response(null, { status: 404 }),
    ),
    /bulunamadı/,
  );
});
