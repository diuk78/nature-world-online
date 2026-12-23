// 쉼온라인 서비스워커
// 주의: 게임은 온라인 멀티플레이가 핵심이라, 화면 파일만 가볍게 캐시하고
// 항상 네트워크를 먼저 확인합니다(새 버전이 바로 보이도록). 오프라인에서는
// 마지막으로 본 화면만 열리고 온라인 기능은 동작하지 않습니다.
const CACHE = 'swimonrain-v2.5';
const CORE = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // 소켓/실시간 통신과 외부 요청은 건드리지 않음
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('socket.io')) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(e.request).then((hit) => hit || caches.match('./index.html')))
  );
});
