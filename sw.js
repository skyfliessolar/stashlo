// Stashlo Service Worker v24 - stashlo.com
const CACHE = 'stashlo-v177';
const OFFLINE_URL = '/offline.html';
const PRECACHE = [
  '/',
  '/index.html',
  '/merchant.html', 
  '/manifest.json',
  '/pos.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/offline.html',
  '/privacy.html',
  '/terms.html'
];

// Install - precache core files
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(PRECACHE)).catch(() => {})
  );
});

// Activate - clean old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch - network first, cache fallback
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (!e.request.url.startsWith('https://stashlo.com') && 
      !e.request.url.startsWith('https://gcwevgaymahywqjorhnn.supabase.co')) return;
  
  e.respondWith(
    fetch(e.request)
      .then(res => {
        // Keep pages, plus only the product list and shop profile for offline selling. Never customers, sales or receipts.
        const u = new URL(e.request.url);
        const api = u.hostname.endsWith('.supabase.co');
        if (res.ok && (!api || /\/rest\/v1\/(products|merchants|pos_promotions)$/.test(u.pathname))) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request)
        .then(cached => cached || caches.match(OFFLINE_URL))
      )
  );
});

// Push notifications
self.addEventListener('push', e => {
  const data = e.data ? e.data.json() : {};
  e.waitUntil(
    self.registration.showNotification(data.title || 'Stashlo', {
      body: data.body || 'You have a new notification',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: data.url || '/'
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data || '/'));
});
