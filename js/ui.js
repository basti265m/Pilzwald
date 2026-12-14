// Pilzwald – Anzeige.
// Baut die Liste der Pilze, Zonen, Tiefe und Erfolge auf, zeigt Zahlen an
// und reagiert auf Tipps und Knöpfe. Rechnen tut game.js, Speichern storage.js.
(function(){
var PW = window.PW, game = PW.game, store = PW.storage, s = game.s;
var D = PW.data, G = D.G, Z = D.Z, T = D.T, A = D.A, U = D.U, ZI = D.ZI;

function fmt(x,d){
  if(x<1000){return(d&&x%1!==0?x.toFixed(d):String(Math.floor(x))).replace(".",",");}
  var e=Math.min(Math.floor(Math.log10(x)/3),U.length-1);
  return(x/Math.pow(10,3*e)).toFixed(2).replace(".",",")+" "+U[e];
}
var $=function(id){return document.getElementById(id);};

var toastEl=$("toast"),toastT;
function toast(t){toastEl.textContent=t;toastEl.hidden=false;clearTimeout(toastT);toastT=setTimeout(function(){toastEl.hidden=true;},6000);}

// Eine Zeile (Knopf) mit Name, Beschreibung und Preis rechts.
function addRow(cls,onclick,par){
  var b=document.createElement("button");b.className="item "+cls;
  var l=document.createElement("span"),nm=document.createElement("b"),ds=document.createElement("small"),c=document.createElement("em");
  l.appendChild(nm);l.appendChild(ds);b.appendChild(l);b.appendChild(c);
  b.addEventListener("click",onclick);(par||$("shop")).appendChild(b);
  return{b:b,nm:nm,ds:ds,c:c};
}

// --- Wachstum: Tipp-Upgrade, Zonen, Pilze ---
var up=addRow("up",function(){if(game.buyClick()){store.save();update();}});
var zr=[];
Z.forEach(function(zn,k){
  var h=document.createElement("h3");h.textContent=zn.n;$("shop").appendChild(h);
  var box=document.createElement("div");$("shop").appendChild(box);
  var u=null;
  if(k>0){u=addRow("up",function(){if(game.buyZone(k)){store.save();toast(zn.t+".");update();}});}
  zr.push({h:h,box:box,u:u});
});
var rows=[];
G.forEach(function(g,i){rows.push(addRow("",function(){if(game.buyGen(i)){store.save();update();}},zr[ZI[i]].box));});

// --- Die Tiefe: Sinken und Bonus-Baum ---
var arm=false;
var sinkRow=addRow("up",function(){
  var g=game.dpGain();if(g<1)return;
  if(!arm){arm=true;toast("Nochmal tippen, um in die Tiefe zu sinken. Dein Fortschritt wird zurückgesetzt, die Tiefenpunkte bleiben.");setTimeout(function(){arm=false;},5000);return;}
  arm=false;g=game.sink();
  store.save();toast("Du sinkst tiefer: +"+g+" Tiefenpunkte.");update();
},$("deep"));

// --- Erfolge ---
var ar=[];
A.forEach(function(a){var e=document.createElement("div");e.className="ach";var b=document.createElement("b");b.textContent=a.n;e.appendChild(b);e.appendChild(document.createTextNode(a.d));$("ach").appendChild(e);ar.push(e);});

var tr=[];
T.forEach(function(t,j){tr.push(addRow("up",function(){if(game.buyTrait(j)){store.save();update();}},$("deep")));});

// --- Alles neu anzeigen ---
function update(){
  $("n").textContent=fmt(s.n);
  $("ps").textContent=fmt(game.ps(),1);
  up.nm.textContent="Kräftigerer Hut";
  up.ds.textContent="Jeder Tipp bringt "+fmt(game.cp())+", danach "+fmt(game.cp()*2);
  up.c.textContent=fmt(game.ccost());
  up.b.classList.toggle("ok",s.n>=game.ccost());
  G.forEach(function(g,i){
    var r=rows[i];
    r.nm.textContent=g.n+" ("+s.own[i]+")";
    r.ds.textContent=g.d+", je +"+fmt(g.p,1)+" pro Sekunde";
    r.c.textContent=fmt(game.cost(i));
    r.b.classList.toggle("ok",s.n>=game.cost(i));
  });
  zr.forEach(function(q,k){
    q.h.style.display=s.z>=k?"":"none";q.box.style.display=s.z>k?"":"none";
    if(q.u){q.u.b.style.display=s.z===k?"":"none";q.u.nm.textContent=Z[k].n+" erkunden";q.u.ds.textContent="Dort warten neue Pilze";q.u.c.textContent=fmt(Z[k].c);q.u.b.classList.toggle("ok",s.n>=Z[k].c);}
  });
  var gp=game.dpGain();
  sinkRow.nm.textContent="In die Tiefe sinken";
  sinkRow.ds.textContent=gp>0?"Neustart: du bekommst "+gp+" Tiefenpunkte":"Möglich ab 1 Mio Nährstoffen in einer Runde";
  sinkRow.c.textContent=gp>0?"+"+gp:"";
  sinkRow.b.classList.toggle("ok",gp>0);
  $("dpi").textContent="Tiefenpunkte: "+s.dp;
  T.forEach(function(t,j){var r=tr[j],lv=s.tr[j],full=lv>=t.m,c=lv+1;
    r.nm.textContent=t.n+" (Stufe "+lv+")";r.ds.textContent=t.d;r.c.textContent=full?"max":c+" Pkt";
    r.b.classList.toggle("ok",!full&&s.dp>=c);});
  game.checkAch().forEach(function(a){toast("Erfolg: "+a.n+" (+5 % Produktion)");});
  $("achi").textContent="Erfolge: "+s.ac.length+" von "+A.length+", jeder gibt +5 % Produktion";
  A.forEach(function(a,i){ar[i].classList.toggle("done",s.ac.indexOf(i)>=0);});
}

// --- Tippen auf den Pilz ---
function pop(x,y,t){
  var p=document.createElement("div");p.className="pop";p.textContent=t;
  p.style.left=(x-12)+"px";p.style.top=(y-30)+"px";
  document.body.appendChild(p);setTimeout(function(){p.remove();},900);
}
function tapNow(x,y){game.add(game.cp());pop(x,y,"+"+fmt(game.cp()));update();}
var tap=$("tap");
tap.addEventListener("pointerdown",function(e){tapNow(e.clientX,e.clientY);});
tap.addEventListener("click",function(e){if(e.detail===0){var r=tap.getBoundingClientRect();tapNow(r.left+r.width/2,r.top+40);}});

// --- Schwebende Sporen im Hintergrund ---
var sp=$("spores");
for(var k=0;k<14;k++){var d=document.createElement("span");d.className="sp";d.style.left=(Math.random()*100)+"%";d.style.animationDuration=(6+Math.random()*7)+"s";d.style.animationDelay=(-Math.random()*10)+"s";sp.appendChild(d);}

// --- Neu anfangen ---
var armed=false,rb=$("reset");
rb.addEventListener("click",function(){
  if(!armed){armed=true;rb.textContent="Wirklich alles löschen? Nochmal tippen";setTimeout(function(){armed=false;rb.textContent="Neu anfangen";},4000);return;}
  game.resetAll();armed=false;rb.textContent="Neu anfangen";store.save();update();toast("Der Wald beginnt von vorn.");
});

// --- Spielstand sichern: Export und Import ---
var box=$("savecode"),info=$("saveinfo");
function say(t){info.textContent=t;}
function copyText(t){
  if(navigator.clipboard&&window.isSecureContext){return navigator.clipboard.writeText(t).then(function(){return true;},function(){return false;});}
  return Promise.resolve(false);
}
$("export").addEventListener("click",function(){
  var code=store.exportCode();
  box.value=code;
  copyText(code).then(function(ok){
    if(ok){say("Code kopiert. Füge ihn z. B. in eine Notiz ein, um ihn aufzuheben.");}
    else{box.focus();box.select();say("Code steht im Feld. Markiere ihn und kopiere ihn von Hand.");}
  });
});
var impArmed=false,ib=$("import");
$("import").addEventListener("click",function(){
  var o=store.parseCode(box.value);
  if(!o){say("Das ist kein gültiger Spielstand. Füge den ganzen Code ein, der mit PILZWALD: beginnt.");return;}
  if(!impArmed){impArmed=true;ib.textContent="Wirklich laden? Nochmal tippen";say("Achtung: Dein jetziger Spielstand wird dabei ersetzt.");setTimeout(function(){impArmed=false;ib.textContent="Importieren";},4000);return;}
  impArmed=false;ib.textContent="Importieren";
  if(store.importCode(box.value)){box.value="";say("Spielstand geladen.");update();toast("Dein Spielstand wurde geladen.");}
  else{say("Laden hat nicht geklappt.");}
});

PW.ui = {fmt:fmt, toast:toast, update:update};
})();
