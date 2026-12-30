// Reçoit les notifications, et montre une page propre quand le réseau manque. Rien d'autre n'est gardé en mémoire.
const OFF = '/hors-ligne.html';
addEventListener('install', (e) => { e.waitUntil(caches.open('hors-ligne-1').then((c) => c.add(OFF)).then(() => skipWaiting())); });
addEventListener('activate', (e) => { e.waitUntil(clients.claim()); });
addEventListener('fetch', (e) => { if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match(OFF).then((r) => r || Response.error()))); });
addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* message vide */ }
  e.waitUntil(Promise.all([registration.showNotification(d.title || '10-10', { body: d.body || '', icon: '/marque/favicon-192.png', badge: '/marque/icone-badge.png', tag: d.tag, renotify: !!(d.now && d.tag), ...(d.now && { image: '/marque/alerte.jpg', requireInteraction: true, vibrate: [180, 90, 180, 90, 360], actions: [{ action: 'photo', title: d.now }] }), data: d.url || '/activite' }), d.unread && navigator.setAppBadge ? navigator.setAppBadge(d.unread).catch(() => {}) : 0]));
});
addEventListener('notificationclick', (e) => {
  e.notification.close(); const url = new URL(e.notification.data || '/', location.origin).href;
  e.waitUntil(clients.matchAll({ type: 'window' }).then(async (l) => { const c = l[0]; if (!c) return clients.openWindow(url); await c.focus(); return c.navigate(url).catch(() => clients.openWindow(url)); }));
});
