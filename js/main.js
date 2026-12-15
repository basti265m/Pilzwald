// Pilzwald – Start: Spielstand laden, Offline-Ertrag, Spieltakt, Offline-Modus.
(function(){
var PW = window.PW, game = PW.game, store = PW.storage, ui = PW.ui;

store.load();
var t0=Date.now();
// Was ist passiert, während die App zu war?
var off=game.offlineGain(t0);
var msg=[];
if(off.n>0)msg.push("Willkommen zurück! Während du weg warst, sind "+ui.fmt(off.n)+" Nährstoffe gewachsen"+(off.w>0?" und "+ui.fmt(off.w)+" Wissen dazugekommen":"")+".");
else if(off.w>0)msg.push("Willkommen zurück! Während du weg warst, sind "+ui.fmt(off.w)+" Wissen dazugekommen.");
var done=game.checkRes(t0);
if(done>=0)msg.push("Fertig erforscht: „"+game.resName(done)+"“.");
if(msg.length)ui.toast(msg.join(" "));
if(done>=0)store.save();
ui.update();

// Spieltakt: 10-mal pro Sekunde wachsen lassen.
var last=Date.now();
setInterval(function(){
  var now=Date.now();var dt=Math.min((now-last)/1000,3600);last=now;
  game.tick(dt,now);
  game.autoTap(dt,now);
  if(game.autoBuy(now)>0)store.save();
  ui.goldStep(now);
  var id=game.checkRes(now);
  if(id>=0){store.save();ui.toast("Fertig erforscht: „"+game.resName(id)+"“.");}
  ui.update();
},100);
setInterval(store.save,5000);
document.addEventListener("visibilitychange",function(){if(document.hidden)store.save();});
window.addEventListener("pagehide",store.save);

// Offline-Modus (Service Worker). Geht nur über https oder localhost.
if("serviceWorker" in navigator&&window.isSecureContext){
  window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){});});
}
})();
