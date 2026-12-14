// Pilzwald – Start: Spielstand laden, Offline-Ertrag, Spieltakt, Offline-Modus.
(function(){
var PW = window.PW, game = PW.game, store = PW.storage, ui = PW.ui;

store.load();
var gn=game.offlineGain(Date.now());
if(gn>0){ui.toast("Willkommen zurück! Während du weg warst, sind "+ui.fmt(gn)+" Nährstoffe gewachsen.");}
ui.update();

// Spieltakt: 10-mal pro Sekunde wachsen lassen.
var last=Date.now();
setInterval(function(){var now=Date.now();var dt=Math.min((now-last)/1000,3600);last=now;game.add(game.ps()*dt);ui.update();},100);
setInterval(store.save,5000);
document.addEventListener("visibilitychange",function(){if(document.hidden)store.save();});
window.addEventListener("pagehide",store.save);

// Offline-Modus (Service Worker). Geht nur über https oder localhost.
if("serviceWorker" in navigator&&window.isSecureContext){
  window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){});});
}
})();
