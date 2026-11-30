/* Service worker de GB Admin: precache de la app + notificaciones push. */
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from "workbox-precaching"
import { registerRoute, NavigationRoute } from "workbox-routing"

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

// SPA: cualquier navegación sirve el index precacheado (excepto llamadas a la API)
registerRoute(new NavigationRoute(createHandlerBoundToURL("/index.html")))

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting()
})
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))

self.addEventListener("push", (event) => {
  const data = (() => {
    try {
      return event.data ? event.data.json() : {}
    } catch {
      return { title: "GB Admin", body: event.data?.text() }
    }
  })()

  const title = data.title || "GB Admin"
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/android-chrome-192x192.png",
      badge: "/favicon-32x32.png",
      tag: data.tag || undefined,
      renotify: !!data.tag,
      data: { url: data.url || "/" },
    })
  )
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const url = event.notification.data?.url || "/"

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
      for (const client of windows) {
        if ("focus" in client) {
          await client.focus()
          client.postMessage({ type: "NAVIGATE", url })
          return
        }
      }
      await self.clients.openWindow(url)
    })()
  )
})
