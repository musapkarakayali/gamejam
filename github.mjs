const cache = new Map();
export async function projects(link, page, request = fetch) {
  let user;
  try {
    const url = new URL(link);
    if (
      url.protocol !== "https:" ||
      !["github.com", "www.github.com"].includes(url.hostname)
    )
      throw Error();
    user = url.pathname.match(/^\/([a-z0-9-]{1,39})\/?$/i)?.[1];
    if (!user) throw Error();
  } catch {
    throw Error("Geçerli bir GitHub profili bulunamadı.");
  }
  if (!Number.isInteger(page) || page < 1 || page > 1000)
    throw Error("Geçersiz sayfa.");
  const key = user.toLowerCase() + ":" + page;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "JamBase-Review",
  };
  const res = await request(
    "https://api.github.com/users/" +
      user +
      "/repos?type=owner&sort=pushed&direction=desc&per_page=10&page=" +
      page,
    { headers, signal: AbortSignal.timeout(8000), redirect: "error" },
  ).catch(() => null);
  if (res?.status === 404) throw Error("GitHub kullanıcısı bulunamadı.");
  if ([403, 429].includes(res?.status))
    throw Error("GitHub istek sınırına ulaşıldı. Daha sonra tekrar dene.");
  if (!res?.ok)
    throw Error(
      "GitHub’a ulaşılamadı. Profili doğrudan açabilir veya tekrar deneyebilirsin.",
    );
  const data = await res.json();
  const repos = data
    .filter((r) => !r.private && typeof r.name === "string")
    .map((r) => ({
      name: r.name,
      url: "https://github.com/" + user + "/" + encodeURIComponent(r.name),
      language: r.language,
      description: r.description?.slice(0, 240),
      stars: r.stargazers_count,
      fork: r.fork,
      pushed: r.pushed_at?.slice(0, 10),
    }));
  const value = {
    repos,
    next: res.headers.get("link")?.includes('rel="next"') ?? false,
  };
  if (cache.size >= 150) cache.delete(cache.keys().next().value);
  cache.set(key, { value, expires: Date.now() + 300000 });
  return value;
}
