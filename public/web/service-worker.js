self.addEventListener("install", event => {
  event.waitUntil(
    caches.open("my-cache").then(cache => {
      return cache.addAll([
		"./Build/PokerTwist.wasm",
		"./Build/PokerTwist.data",
		"./Build/PokerTwist.framework.js",
		"./Build/PokerTwist.loader.js",
		"./StreamingAssets/google-services-desktop.json",
		"./StreamingAssets/UnityServicesProjectConfiguration.json",
		"./TemplateData/styles.css",
        "index.html"
      ]);
    })
  );
});

self.addEventListener("fetch", event => {
  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request);
    })
  );
});
