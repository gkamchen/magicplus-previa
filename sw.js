/* Magic Plus: abre sem internet (roteiro e pedido) e mostra notificações. */
const CACHE = "magicplus-1";
/** Pasta em que o site está publicado ("/" no domínio próprio). */
const RAIZ = new URL("./", self.location.href).pathname;
const BASE = ["", "app/", "manifest.webmanifest", "icones/icone.svg"].map((x) => RAIZ + x);

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) =>
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  // filas dos parques e qualquer outro endereço externo nunca saem do cache: dado velho engana
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith(".mp4")) return;
  const guardar = (r) => { if (r.status === 200) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; };
  if (u.pathname.startsWith(RAIZ + "_next/static/")) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then(guardar)));
  else e.respondWith(fetch(e.request).then(guardar).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === "navigate" ? caches.match(RAIZ + "app/") : Response.error()))));
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = {}; }
  e.waitUntil(self.registration.showNotification(d.titulo || "Magic Plus", { body: d.texto || "", icon: RAIZ + "icones/icone-192.png", badge: RAIZ + "icones/icone-192.png", data: { url: d.url || RAIZ + "app/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || RAIZ + "app/", location.origin);
  if (url.origin !== location.origin) return;
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((cs) => { const c = cs.find((x) => "focus" in x); return c ? c.navigate(url.href).then((x) => x && x.focus()) : self.clients.openWindow(url.href); }));
});
