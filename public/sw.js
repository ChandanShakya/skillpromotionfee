const CACHE = "sip-shulka-v2";
const ASSETS = [
  "/", "/logo.svg", "/favicon.svg", "/manifest.webmanifest",
  "/images/skill-promotion-fee/step2-login.jpg",
  "/images/skill-promotion-fee/step2-payment-voucher-link.jpg",
  "/images/skill-promotion-fee/step2-make-payment.jpg",
  "/images/skill-promotion-fee/step3-register.jpg",
  "/images/skill-promotion-fee/step3-load-excel.jpg",
  "/images/skill-promotion-fee/step4-add-voucher.jpg",
  "/images/skill-promotion-fee/step5-verify.jpg",
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
