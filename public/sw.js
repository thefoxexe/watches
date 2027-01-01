// Reçoit les notifications, et montre une page propre quand le réseau manque. Rien d'autre n'est gardé en mémoire.
const OFF = '/hors-ligne.html';
addEventListener('install', (e) => { e.waitUntil(caches.open('hors-ligne-1').then((c) => c.add(OFF)).then(() => skipWaiting())); });
addEventListener('activate', (e) => { e.waitUntil(clients.claim()); });
addEventListener('fetch', (e) => { if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match(OFF).then((r) => r || Response.error()))); });
const look = (d) => ({ body: d.body || '', icon: '/marque/favicon-192.png', badge: '/marque/icone-badge.png', tag: d.tag, ...(d.now && { image: '/marque/alerte.jpg', requireInteraction: true, actions: [{ action: 'photo', title: d.now }] }), data: { url: d.url || '/activite', hush: d.hush } });
// L'alerte de 10 h 10, avec ses cinq minutes qui descendent. Le système coupe l'appareil au bout de 90 s : la base renvoie donc un message chaque minute, et le nouveau prend la suite.
const live = /Chrom/.test(navigator.userAgent) && !/iPhone|iPad/.test(navigator.userAgent); let run = 0;
const tell = async (to, as) => { const s = to && (await registration.pushManager.getSubscription().catch(() => null)); if (s) await fetch(to, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ hush: as + s.endpoint }) }).catch(() => {}); };
const hush = (n) => { run++; return tell(n.data.hush, ''); }; // fermée ou touchée : la base ne relance plus
async function count(d) {
  const mine = ++run, stop = Date.now() + 84e3, show = (title, more) => registration.showNotification(title, { ...look(d), silent: true, ...more }), up = async () => (await registration.getNotifications({ tag: d.tag })).length;
  if (d.tick && !(await up())) return; // fermée entre-temps : elle ne revient pas
  if (!d.tick) await registration.showNotification(d.title, { ...look(d), renotify: true, vibrate: [180, 90, 180, 90, 360] }).then(() => { void tell(d.hush, 'live:'); });
  for (;;) {
    const left = d.until - Date.now(); if (left <= 0) return show(d.end, { body: d.late });
    if (Date.now() > stop) return show(d.title); // sans relais, un temps figé serait faux : on revient à « jusqu'à 10 h 15 »
    const s = Math.ceil(left / 1000); await show(d.clock.replace('{0}', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`));
    await new Promise((f) => setTimeout(f, d.until - Date.now() - (s - 1) * 1000)); if (mine !== run || !(await up())) return;
  }
}
addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* message vide */ }
  if (d.tick && !live) return;
  e.waitUntil(Promise.all([d.until > Date.now() && live ? count(d) : registration.showNotification(d.title || '10-10', { ...look(d), renotify: !!((d.now || d.again) && d.tag), ...(d.now && { vibrate: [180, 90, 180, 90, 360] }) }), d.unread && navigator.setAppBadge ? navigator.setAppBadge(d.unread).catch(() => {}) : 0]));
});
addEventListener('notificationclose', (e) => { if (e.notification.data?.hush) e.waitUntil(hush(e.notification)); });
addEventListener('notificationclick', (e) => {
  e.notification.close(); const url = new URL(e.notification.data?.url || (typeof e.notification.data === 'string' ? e.notification.data : '/'), location.origin).href;
  if (e.notification.data?.hush) e.waitUntil(hush(e.notification));
  e.waitUntil(clients.matchAll({ type: 'window' }).then(async (l) => { const c = l[0]; if (!c) return clients.openWindow(url); await c.focus(); return c.navigate(url).catch(() => clients.openWindow(url)); }));
});
