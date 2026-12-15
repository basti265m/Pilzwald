// Pilzwald – Service Worker: macht das Spiel offline spielbar.
// Ablauf: Mit Internet wird immer die neueste Version geladen und gemerkt.
// Ohne Internet (oder wenn es zu lange dauert) kommt die gemerkte Version.
// Bei Änderungen an der Dateiliste VERSION hochzählen.
var VERSION = "pilzwald-5";
var FILES = [
  "./", "index.html", "style.css", "manifest.webmanifest",
  "js/data.js", "js/icons.js","js/world.js", "js/game.js", "js/storage.js", "js/ui.js", "js/main.js",
  "fonts/cormorant-latin.woff2", "fonts/cormorant-latin-ext.woff2",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"
];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){return c.addAll(FILES);}).then(function(){return self.skipWaiting();}));
});

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==VERSION;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method!=="GET" || new URL(req.url).origin!==self.location.origin) return;
  e.respondWith(caches.open(VERSION).then(function(cache){
    var net = fetch(req).then(function(res){
      if(res && res.ok) cache.put(req, res.clone());
      return res;
    });
    var fromCache = function(){
      return cache.match(req, {ignoreSearch:true}).then(function(hit){
        return hit || (req.mode==="navigate" ? cache.match("index.html") : undefined) || net;
      });
    };
    // Höchstens 3 Sekunden auf das Netz warten, dann gemerkte Version nehmen.
    var timeout = new Promise(function(resolve){setTimeout(resolve, 3000);}).then(function(){
      return cache.match(req, {ignoreSearch:true}).then(function(hit){return hit || net;});
    });
    return Promise.race([net.catch(fromCache), timeout]);
  }));
});
