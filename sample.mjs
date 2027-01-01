export function seedScores(sandbox) {
  const waiting = sandbox.read(1).people.filter((p) => p.status === "Bekliyor");
  const sampleId = waiting[0]?.id;
  for (const [i, p] of waiting.slice(1, 46).entries()) {
    sandbox.mutate(1, {
      action: "score",
      id: p.id,
      marks: [
        50 + ((i * 13) % 50),
        60 + ((i * 7) % 40),
        40 + ((i * 9) % 60),
        50 + ((i * 3) % 50),
      ],
      note: "Örnek demo puanı",
    });
  }
  return sampleId;
}
