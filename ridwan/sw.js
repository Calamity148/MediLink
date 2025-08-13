const CACHE_NAME = "medilink-cache-v7" // Increment cache version to force update
const urlsToCache = [
  "./", // Caches index.html when accessed via root
  "./index.html",
  "./signin.html", // New auth page
  "./signup.html", // New auth page
  "./styles.css",
  "./main.js",
  "./manifest.json",
  "./icon-192x192.png",
  "./icon-512x512.png",
]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("Service Worker: Opened cache")
      return cache.addAll(urlsToCache).catch((error) => {
        console.error("Service Worker: Failed to cache some URLs:", error)
      })
    }),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log("Service Worker: Deleting old cache:", cacheName)
            return caches.delete(cacheName)
          }
        }),
      )
    }),
  )
  self.clients.claim() // Take control of clients immediately
})

self.addEventListener("fetch", (event) => {
  // Only cache GET requests
  if (event.request.method !== "GET") {
    return
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      // Cache hit - return response
      if (response) {
        return response
      }

      // No cache hit - fetch from network
      return fetch(event.request)
        .then((response) => {
          // Check if we received a valid response
          if (!response || response.status !== 200 || response.type !== "basic") {
            return response
          }

          // IMPORTANT: Clone the response. A response is a stream
          // and can only be consumed once. We must clone it so that
          // both the browser and the cache can consume it.
          const responseToCache = response.clone()

          // Only cache if the request is for a known type (e.g., HTML, CSS, JS, images)
          const url = new URL(event.request.url)
          const isAsset =
            urlsToCache.includes(url.pathname) || url.pathname.match(/\.(png|jpg|jpeg|gif|svg|css|js|json)$/)

          if (isAsset) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache)
            })
          }

          return response
        })
        .catch((error) => {
          console.error("Service Worker: Fetch failed:", error)
          // Fallback for network failures: try to serve from cache if available
          // For a simple app, redirecting to index.html might be sufficient
          return caches.match("./index.html") || caches.match("./")
        })
    }),
  )
})

// Listen for notificationclick events
self.addEventListener("notificationclick", (event) => {
  event.notification.close() // Close the notification

  const urlToOpen = event.notification.data?.url || "./index.html" // Now points to index.html

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(urlToOpen) && "focus" in client) {
          return client.focus()
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen)
      }
    }),
  )
})
