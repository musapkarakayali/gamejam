import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { application } from "../applications.mjs";
import { openStore } from "../store.mjs";
async function fixture() {
  const form = new FormData();
  const pdf = await PDFDocument.create();
  pdf.addPage();
  for (const [key, value] of Object.entries({
    name: "Örnek",
    email: "test@example.invalid",
    number: "123456",
    phone: "05000000000",
    faculty: "Mühendislik",
    department: "Bilgisayar",
    year: "3",
    gpa: "3,25",
    role: "Programcı",
    github: "https://github.com/example",
  }))
    form.set(key, value);
  form.set(
    "transcript",
    new Blob([await pdf.save()], { type: "application/pdf" }),
    "test.pdf",
  );
  return form;
}
test("Aynı öğrenci numarasıyla ikinci kayıt açılmaz ve PDF yalnızca ilgili etkinlikte bulunur", async () => {
  const db = openStore(":memory:"),
    body = await application(await fixture());
  const code = db.register(1, body);
  const id = db.student(body.email, code).person.id;
  assert.throws(
    () => db.register(1, { ...body, email: "b@example.invalid" }),
    /öğrenci numarası/,
  );
  assert.equal(db.read(1).people.length, 187);
  assert.deepEqual(
    Buffer.from(db.document(1, id, "transcript")),
    body.transcript,
  );
  assert.equal(db.document(2, id, "transcript"), undefined);
  assert.equal(db.document(1, id, "cv"), null);
  db.close();
});
test("Eksik transkript, sahte PDF ve geçersiz bağlantı reddedilir", async () => {
  const form = await fixture();
  form.set("github", "https://github.com.example.invalid/user");
  await assert.rejects(application(form), /GitHub/);
  form.delete("github");
  form.set("portfolio", "javascript:example");
  await assert.rejects(application(form), /HTTPS/);
  form.delete("portfolio");
  form.set(
    "cv",
    new Blob(["%PDF-1.4\ninvalid"], { type: "application/pdf" }),
    "cv.pdf",
  );
  await assert.rejects(application(form), /CV/);
  form.delete("cv");
  form.delete("transcript");
  await assert.rejects(application(form), /Transkript/);
});
