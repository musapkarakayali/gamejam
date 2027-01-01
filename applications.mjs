import {Buffer} from "buffer"
import { PDFDocument, PDFName } from "pdf-lib";
function requireValue(ok, message) {
  if (!ok) throw new Error(message);
}
async function pdf(file, label, required) {
  if (!file || (!file.name && !file.size)) {
    requireValue(!required, label + " yüklenmeli.");
    return null;
  }
  requireValue(
    typeof file.name === "string" &&
      /\.pdf$/i.test(file.name) &&
      file.type === "application/pdf" &&
      file.size > 0 &&
      file.size <= 10 * 1024 * 1024,
    label + " için en fazla 10 MB boyutunda PDF seç.",
  );
  const data = Buffer.from(await file.arrayBuffer());
  try {
    if (
      data.subarray(0, 5).toString() !== "%PDF-" ||
      !data.subarray(-1024).includes("%%EOF")
    )
      throw Error();
    const doc = await PDFDocument.load(data, {
      throwOnInvalidObject: true,
      updateMetadata: false,
    });
    if (!doc.getPageCount()) throw Error();
    for (const [, obj] of doc.context.enumerateIndirectObjects()) {
      const dict = obj.dict ?? obj;
      if (typeof dict.get !== "function") continue;
      for (const name of [
        "JavaScript",
        "JS",
        "OpenAction",
        "AA",
        "EmbeddedFiles",
        "RichMedia",
        "XFA",
        "EF",
      ])
        if (dict.get(PDFName.of(name))) throw Error();
      if (
        ["/Launch", "/JavaScript", "/SubmitForm"].includes(
          String(dict.get(PDFName.of("S"))),
        )
      )
        throw Error();
    }
  } catch {
    throw Error(
      label +
        " okunamıyor. Şifresiz ve etkileşimli içerik barındırmayan bir PDF seç.",
    );
  }
  return data;
}
export async function application(form) {
  const text = (key, max = 100, required = true) => {
    const value = form.get(key) ?? "";
    requireValue(
      typeof value === "string" &&
        value.trim().length <= max &&
        (!required || value.trim()),
      "Eksik veya geçersiz bilgi var.",
    );
    return value.trim();
  };
  const number = text("number", 20),
    phone = text("phone", 25),
    year = text("year"),
    gpa = text("gpa").replace(",", ".");
  requireValue(
    /^\d{5,20}$/.test(number),
    "Öğrenci numarası 5–20 rakam olmalı.",
  );
  requireValue(
    /^\+?[0-9 ()-]+$/.test(phone) &&
      /^\d{10,15}$/.test(phone.replace(/\D/g, "")),
    "Telefon numarasını kontrol et.",
  );
  requireValue(
    ["Hazırlık", "1", "2", "3", "4", "5", "6"].includes(year) &&
      /^\d(?:\.\d{1,2})?$/.test(gpa) &&
      Number(gpa) <= 4,
    "Sınıfı ve 4 üzerinden not ortalamanı kontrol et.",
  );
  function link(key) {
    const value = text(key, 500, false);
    if (!value) return "";
    try {
      const u = new URL(value);
      if (u.protocol !== "https:" || u.username || u.password || u.port)
        throw Error();
      if (
        key === "github" &&
        (!["github.com", "www.github.com"].includes(u.hostname) ||
          !/^\/[\w-]+\/?$/.test(u.pathname))
      )
        throw Error();
      return u.href;
    } catch {
      throw Error(
        key === "github"
          ? "GitHub profil adresi https://github.com/kullanici biçiminde olmalı."
          : "Portfolyo için geçerli bir HTTPS bağlantısı gir.",
      );
    }
  }
  const profile = {
    number,
    phone,
    year,
    gpa,
    faculty: text("faculty"),
    department: text("department"),
    github: link("github"),
    portfolio: link("portfolio"),
    experience: text("experience", 1000, false),
    tools: text("tools", 500, false),
    motivation: text("motivation", 1000, false),
  };
  return {
    name: text("name"),
    email: text("email"),
    role: text("role"),
    profile,
    transcript: await pdf(form.get("transcript"), "Transkript", true),
    cv: await pdf(form.get("cv"), "CV", false),
  };
}
