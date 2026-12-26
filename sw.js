// Открытие трекера без интернета: сначала сеть, при её отсутствии — последняя сохранённая версия.
const CACHE = "trainings-v1", PAGE = "./", WAIT_MS = 4000;
const FONTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", ev => {
  self.skipWaiting();
  ev.waitUntil(caches.open(CACHE).then(c => c.add(PAGE)));
});
self.addEventListener("activate", ev => ev.waitUntil(self.clients.claim()));

async function page(ev){
  const cache = await caches.open(CACHE);
  const net = fetch(ev.request.url, {cache: "no-cache"}).then(async r => { if (r.ok) await cache.put(PAGE, r.clone()); return r; });
  ev.waitUntil(net.catch(() => {}));
  const saved = await cache.match(PAGE);
  if (!saved) return net;
  // Медленная сеть у бассейна: ждём недолго и открываем сохранённое
  const late = new Promise(res => setTimeout(() => res(saved), WAIT_MS));
  return Promise.race([net.then(r => r.ok ? r : saved, () => saved), late]);
}
async function font(ev){
  const cache = await caches.open(CACHE), saved = await cache.match(ev.request);
  if (saved) return saved;
  const r = await fetch(ev.request);
  if (r.ok || r.type === "opaque") ev.waitUntil(cache.put(ev.request, r.clone()));
  return r;
}
self.addEventListener("fetch", ev => {
  if (ev.request.method !== "GET") return;
  if (ev.request.mode === "navigate") ev.respondWith(page(ev));
  else if (FONTS.includes(new URL(ev.request.url).hostname)) ev.respondWith(font(ev));
});
