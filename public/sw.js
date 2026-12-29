// Service worker mínimo: permite instalar o app (PWA) e mostra uma página
// simples quando não há internet. Dados financeiros NUNCA são guardados em cache.
// Ao trocar um ícone, troque também o nome do arquivo: o Chrome e o Edge só
// atualizam o app já instalado quando o endereço do ícone muda.
const CACHE = "fucitalo-shell-v4";
const OFFLINE_URL = "/offline.html";
const FONTS = [
  "/fonts/chakra-petch-400.woff2",
  "/fonts/chakra-petch-500.woff2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll([OFFLINE_URL, "/icons/fucitalo-192.png", ...FONTS]),
      ),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(OFFLINE_URL)),
    );
  } else if (FONTS.includes(new URL(event.request.url).pathname)) {
    // Só a página sem conexão pede a fonte por este endereço.
    event.respondWith(
      caches.match(event.request).then((hit) => hit ?? fetch(event.request)),
    );
  }
});
