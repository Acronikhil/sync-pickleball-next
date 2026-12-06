/*
 * Sync Club's service worker (scope /club/). It makes the club installable,
 * shows a friendly page when there's no signal, and shows notifications that
 * arrive through Firebase, opening the right page when tapped.
 */
const OFFLINE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sync Club</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0d0820;color:#f6f1e7;font-family:system-ui,sans-serif;text-align:center;padding:24px}
h1{font-size:1.4rem;margin:.5rem 0}p{opacity:.7;line-height:1.5}button{margin-top:1rem;background:#d8f65a;color:#0d0820;border:0;border-radius:999px;padding:.8rem 1.4rem;font-weight:700;font-size:1rem}</style></head>
<body><div><img src="/club-icons/icon-192.png" width="72" height="72" alt="" style="border-radius:50%"><h1>No signal right now</h1><p>Sync Club needs the internet for bookings and the café.<br>It'll be back as soon as you're online.</p><button onclick="location.reload()">Try again</button></div></body></html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open("club-v1").then((c) => c.addAll(["/club-icons/icon-192.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Pages come from the network as usual; only when that fails is the offline page shown.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() => new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } })),
  );
});

/** What came in, whichever shape Firebase used. */
function readPush(event) {
  let msg = {};
  try {
    msg = event.data ? event.data.json() : {};
  } catch {
    msg = { notification: { title: "Sync Club", body: event.data ? event.data.text() : "" } };
  }
  const data = msg.data || (msg.FCM_MSG && msg.FCM_MSG.data) || {};
  const note = msg.notification || (msg.FCM_MSG && msg.FCM_MSG.notification) || {};
  const link = data.link || (msg.fcmOptions && msg.fcmOptions.link) || "/club/";
  return { title: note.title || data.title || "Sync Club", body: note.body || data.body || "", link, tag: data.tag };
}

self.addEventListener("push", (event) => {
  const n = readPush(event);
  event.waitUntil(
    self.registration.showNotification(n.title, {
      body: n.body,
      icon: "/club-icons/icon-192.png",
      badge: "/club-icons/badge-96.png",
      data: { link: n.link },
      tag: n.tag,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.link) || "/club/", self.location.origin);
  // Only ever open pages on this site.
  const url = target.origin === self.location.origin ? target.href : new URL("/club/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if (new URL(w.url).pathname.startsWith("/club") && "focus" in w) {
          w.navigate(url);
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
