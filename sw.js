// Dùng được khi mất mạng: luôn ưu tiên bản mới trên mạng, mất mạng mới lấy bản đã lưu.
const CACHE = "todolist-v5";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("todolist-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener("message", (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.allSettled(e.data.map(async (url) => {
    const request = new Request(url, { mode: new URL(url, location).origin === location.origin ? "same-origin" : "no-cors" });
    if (request.url.startsWith("http") && !(await cache.match(request))) await cache.put(request, await fetch(request));
  }));
})()));
self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || !request.url.startsWith("http")) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Thư viện trên CDN có số phiên bản trong địa chỉ nên không bao giờ đổi
    const pinned = request.url.startsWith("https://cdnjs.cloudflare.com/");
    const saved = pinned && await cache.match(request);
    if (saved) return saved;
    try {
      const res = await fetch(request);
      if (res.ok || res.type === "opaque") cache.put(request, res.clone());
      return res;
    } catch (err) {
      const old = await cache.match(request);
      if (old) return old;
      throw err;
    }
  })());
});
