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

var BR = D.BR, WB = D.WB, LW = D.LW;
function now(){return Date.now();}
function fmtDur(ms){
  var t=Math.ceil(ms/1000),h=Math.floor(t/3600),m=Math.floor(t%3600/60),x=t%60;
  var p=function(v){return(v<10?"0":"")+v;};
  return h?h+":"+p(m)+":"+p(x):m+":"+p(x);
}
function fmtLen(ms){
  var m=ms/60000;
  if(m<60)return Math.max(1,Math.round(m))+" Min";
  var h=Math.round(m/6)/10;return String(h).replace(".",",")+" Std";
}
// Zweimal tippen zum Bestätigen: gibt true beim zweiten Tipp zurück
function armer(ms){var t=null,k=null;return function(key,first){
  if(k===key&&t){clearTimeout(t);t=null;k=null;return true;}
  clearTimeout(t);k=key;t=setTimeout(function(){t=null;k=null;update();},ms);if(first)first();return false;};}

// --- Reiter ---
var tabBtns=document.querySelectorAll("#tabs button");
function showTab(name){
  ["wald","forschung","tiefe","mehr"].forEach(function(t){$("tab-"+t).hidden=t!==name;});
  for(var i=0;i<tabBtns.length;i++)tabBtns[i].classList.toggle("on",tabBtns[i].getAttribute("data-tab")===name);
  window.scrollTo(0,0);update();
}
for(var ti=0;ti<tabBtns.length;ti++)tabBtns[ti].addEventListener("click",function(){showTab(this.getAttribute("data-tab"));});

// --- Wachstum: Auto-Kauf-Schalter, Tipp-Upgrade, Zonen, Pilze ---
var autoBtn=document.createElement("button");autoBtn.className="toggle";
autoBtn.innerHTML="<span>Auto-Kauf</span><em></em>";$("autobox").appendChild(autoBtn);
autoBtn.addEventListener("click",function(){s.ab=s.ab?0:1;store.save();update();});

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

// --- Wissens-Gebäude ---
var wr=[];
WB.forEach(function(b,k){wr.push(addRow("",function(){if(game.buyWB(k)){store.save();update();}},$("wissen")));});

// --- Forschung ---
var resArm=armer(4000),forkArm=armer(4000),cancelArm=armer(4000);
var cur=document.createElement("div");cur.className="cur";
cur.innerHTML='<b></b><div class="bar"><i></i></div><div class="row"><span class="mut small"></span><button class="small-btn" type="button">Abbrechen</button></div>';
$("rescur").appendChild(cur);
var curName=cur.querySelector("b"),curBar=cur.querySelector(".bar i"),curInfo=cur.querySelector(".row span"),curBtn=cur.querySelector("button");
var curIdle=document.createElement("p");curIdle.className="mut small";$("rescur").appendChild(curIdle);
curBtn.addEventListener("click",function(){
  if(!s.rc)return;
  if(cancelArm("c",function(){curBtn.textContent="Wirklich abbrechen?";})){game.cancelRes();store.save();toast("Forschung abgebrochen. Du hast dein Wissen zurück.");}
  update();
});
var rr=[],fr=[];
BR.forEach(function(br,b){
  var h=document.createElement("h3");h.textContent=br.n;$("research").appendChild(h);
  br.r.forEach(function(r,t){
    var id=b*5+t;
    rr[id]=addRow("",function(){
      var st=game.resState(id);
      if(st==="ok"){game.startRes(id,now());store.save();toast("Forschung gestartet: "+r.n+".");}
      else if(st==="poor")toast("Dafür fehlt dir noch Wissen.");
      else if(st==="busy")toast("Es läuft schon eine Forschung. Immer nur eine gleichzeitig.");
      else if(st==="lock")toast("Erst „"+game.resName(id-1)+"“ erforschen.");
      update();
    },$("research"));
    if(t===1){
      var f=document.createElement("div");f.className="fork";
      var p=document.createElement("p");f.appendChild(p);
      var two=document.createElement("div");two.className="two";f.appendChild(two);
      var opts=br.f.map(function(o,v){
        var bt=document.createElement("button");bt.type="button";bt.className="opt";
        var nb=document.createElement("b");nb.textContent=o.n;var sm=document.createElement("small");sm.textContent=o.d;
        bt.appendChild(nb);bt.appendChild(sm);two.appendChild(bt);
        bt.addEventListener("click",function(){
          if(!game.forkOpen(b)){toast("Diese Weggabelung geht auf, wenn „"+br.r[1].n+"“ erforscht ist.");return;}
          if(s.fk[b])return;
          if(forkArm(b+"-"+v,function(){toast("Nochmal tippen, um „"+o.n+"“ zu wählen. Der andere Weg ist dann bis zum nächsten Sinken gesperrt.");})){
            game.chooseFork(b,v+1,now());store.save();toast("Du gehst den Weg „"+o.n+"“.");
          }
          update();
        });
        return bt;
      });
      $("research").appendChild(f);
      fr[b]={box:f,p:p,opts:opts};
    }
  });
});

// --- Die Tiefe: Sinken, Lebensweise wählen, Bonus-Baum ---
var arm=false;
var sinkRow=addRow("up",function(){
  var g=game.dpGain();if(g<1)return;
  if(!arm&&lwBox.hidden){arm=true;toast("Nochmal tippen, um in die Tiefe zu sinken. Dein Fortschritt wird zurückgesetzt, die Tiefenpunkte und die Forschung bleiben. Danach wählst du eine Lebensweise.");setTimeout(function(){arm=false;},5000);return;}
  arm=false;lwBox.hidden=false;update();
},$("deep"));
var lwBox=document.createElement("div");lwBox.className="lwpick";lwBox.hidden=true;$("deep").appendChild(lwBox);
var lwHead=document.createElement("p");lwHead.textContent="Wähle deine Lebensweise für die neue Runde:";lwBox.appendChild(lwHead);
var lwRows=[];
LW.forEach(function(l){
  var r=addRow("up",function(){
    if(game.dpGain()<1){lwBox.hidden=true;update();return;}
    var g=game.sink(l.id,now());lwBox.hidden=true;
    store.save();toast("Du sinkst tiefer: +"+g+" Tiefenpunkte. Lebensweise: "+l.n+".");update();
  },lwBox);
  r.nm.textContent=l.n;r.ds.textContent=l.d;r.l=l;lwRows.push(r);
});
var lwCancel=document.createElement("button");lwCancel.className="small-btn";lwCancel.type="button";lwCancel.textContent="Doch nicht sinken";lwBox.appendChild(lwCancel);
lwCancel.addEventListener("click",function(){lwBox.hidden=true;update();});

// --- Erfolge ---
var ar=[];
A.forEach(function(a){var e=document.createElement("div");e.className="ach";var b=document.createElement("b");b.textContent=a.n;e.appendChild(b);e.appendChild(document.createTextNode(a.d));$("ach").appendChild(e);ar.push(e);});

var tr=[];
var trHead=document.createElement("h3");trHead.textContent="Bonus-Baum";$("deep").appendChild(trHead);
T.forEach(function(t,j){tr.push(addRow("up",function(){if(game.buyTrait(j)){store.save();update();}},$("deep")));});

// --- Alles neu anzeigen ---
function update(){
  var t=now();
  $("n").textContent=fmt(s.n);
  $("ps").textContent=fmt(game.income(t),1);
  $("wisline").hidden=false;
  $("wn").textContent=fmt(s.w);
  $("wps").textContent=fmt(game.wps(),1);
  var L=game.lwById(s.lw);
  $("lwline").hidden=!L;if(L)$("lwline").textContent="Lebensweise: "+L.n;

  // Wald
  autoBtn.style.display=game.hasAuto()?"":"none";
  autoBtn.classList.toggle("on",!!s.ab);autoBtn.querySelector("em").textContent=s.ab?"an":"aus";
  up.nm.textContent="Kräftigerer Hut";
  up.ds.textContent="Jeder Tipp bringt "+fmt(game.cp(t))+", danach "+fmt(game.cp(t)+(Math.pow(2,s.cl)*(1+0.5*s.tr[1]))*(game.fork(1)===1?3:1)*game.lw().tap);
  up.c.textContent=fmt(game.ccost());
  up.b.classList.toggle("ok",s.n>=game.ccost());
  var ms=game.has(0,1);
  G.forEach(function(g,i){
    var r=rows[i],o=s.own[i];
    r.nm.textContent=g.n+" ("+o+")";
    var hint="";
    if(ms){var nx=o<25?25:o<50?50:o<100?100:0;if(nx)hint=", Meilenstein bei "+nx;}
    r.ds.textContent=g.d+", je +"+fmt(g.p,1)+" pro Sekunde"+hint;
    r.c.textContent=fmt(game.cost(i));
    r.b.classList.toggle("ok",s.n>=game.cost(i));
  });
  zr.forEach(function(q,k){
    q.h.style.display=s.z>=k?"":"none";q.box.style.display=s.z>k?"":"none";
    if(q.u){var zc=game.zoneCost(k);q.u.b.style.display=s.z===k?"":"none";q.u.nm.textContent=Z[k].n+" erkunden";q.u.ds.textContent="Dort warten neue Pilze";q.u.c.textContent=fmt(zc);q.u.b.classList.toggle("ok",s.n>=zc);}
  });
  WB.forEach(function(b,k){
    var r=wr[k],vis=game.wbVisible(k),c=game.wbCost(k);
    r.b.style.display=vis?"":"none";
    r.nm.textContent=b.n+" ("+s.wb[k]+")";
    r.ds.textContent=b.d+", je +"+fmt(b.p,1)+" Wissen pro Sekunde";
    r.c.textContent=fmt(c);r.b.classList.toggle("ok",s.n>=c);
  });

  // Forschung
  var anyOk=false;
  if(s.rc){
    cur.hidden=false;curIdle.hidden=true;
    var left=game.resLeft(t);
    curName.textContent="In Arbeit: "+game.resName(s.rc.i);
    curBar.style.width=Math.min(100,100*(1-left/s.rc.d)).toFixed(1)+"%";
    curInfo.textContent="noch "+fmtDur(left);
  }else{
    cur.hidden=true;curIdle.hidden=false;
    curIdle.textContent=s.rd.length>=20?"Alles erforscht!":"Gerade wird nichts erforscht. Tippe unten auf eine Forschung, um sie zu starten.";
  }
  if(!s.rc)curBtn.textContent="Abbrechen";
  for(var id=0;id<20;id++){
    var r=rr[id],st=game.resState(id),info=BR[Math.floor(id/5)].r[id%5];
    r.b.className="item "+(st==="ok"?"ok":st==="done"?"done":st==="run"?"run":st==="lock"?"lock":st==="busy"?"busy":"");
    r.nm.textContent=info.n;
    r.ds.textContent=st==="lock"?info.d+" · Erst: "+game.resName(id-1):info.d;
    r.c.textContent=st==="done"?"✓ erforscht":st==="run"?"läuft":fmt(game.resCost(id))+" Wissen\n"+fmtLen(game.resDur(id));
    if(st==="ok")anyOk=true;
  }
  BR.forEach(function(br,b){
    var f=fr[b],open=game.forkOpen(b),ch=s.fk[b];
    f.box.classList.toggle("lock",!open);
    f.p.textContent=!open?"Weggabelung – geht auf, wenn „"+br.r[1].n+"“ erforscht ist":ch?"Weggabelung – gewählt bis zum nächsten Sinken":"Weggabelung – wähle einen Weg (gilt bis zum Sinken)";
    f.opts.forEach(function(bt,v){
      bt.classList.toggle("pick",ch===v+1);
      bt.classList.toggle("off",!!ch&&ch!==v+1);
    });
  });
  $("resdot").hidden=!(!s.rc&&anyOk&&s.rd.length<20);

  // Tiefe
  var gp=game.dpGain();
  if(gp<1)lwBox.hidden=true;
  sinkRow.nm.textContent="In die Tiefe sinken";
  sinkRow.ds.textContent=gp>0?"Neustart: du bekommst "+gp+" Tiefenpunkte":"Möglich ab 1 Mio Nährstoffen in einer Runde";
  sinkRow.c.textContent=gp>0?"+"+gp:"";
  sinkRow.b.classList.toggle("ok",gp>0);
  $("dpi").textContent="Tiefenpunkte: "+s.dp;
  $("lwinfo").textContent=L?"Lebensweise dieser Runde: "+L.n+" – "+L.d+".":"Noch keine Lebensweise. Du wählst sie beim Sinken.";
  var ch=game.lwChoices();
  lwRows.forEach(function(r){r.b.style.display=ch.indexOf(r.l)>=0?"":"none";});
  T.forEach(function(tt,j){var r=tr[j],lv=s.tr[j],full=lv>=tt.m,c=lv+1;
    r.nm.textContent=tt.n+" (Stufe "+lv+")";r.ds.textContent=tt.d;r.c.textContent=full?"max":c+" Pkt";
    r.b.classList.toggle("ok",!full&&s.dp>=c);});

  // Erfolge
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
function tapNow(x,y){
  var r=game.tap(now());pop(x,y,"+"+fmt(r.v));
  if(r.g>0)pop(x,y-34,"Goldener Griff! +"+fmt(r.g));
  update();
}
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
  game.resetAll(Date.now());lwBox.hidden=true;armed=false;rb.textContent="Neu anfangen";store.save();update();toast("Der Wald beginnt von vorn.");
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

PW.ui = {fmt:fmt, toast:toast, update:update, showTab:showTab};
})();
