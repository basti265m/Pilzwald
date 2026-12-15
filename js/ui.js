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
var toastH;
function toast(t){
  toastEl.textContent=t;toastEl.hidden=false;clearTimeout(toastT);clearTimeout(toastH);
  requestAnimationFrame(function(){toastEl.classList.add("show");});
  toastT=setTimeout(function(){toastEl.classList.remove("show");toastH=setTimeout(function(){toastEl.hidden=true;},350);},6000);
}
toastEl.addEventListener("click",function(){clearTimeout(toastT);toastEl.classList.remove("show");toastH=setTimeout(function(){toastEl.hidden=true;},350);});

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
for(var tj=0;tj<tabBtns.length;tj++){var ic=document.createElement("span");ic.className="tico";ic.innerHTML=PW.icons.tab[tabBtns[tj].getAttribute("data-tab")];tabBtns[tj].insertBefore(ic,tabBtns[tj].firstChild);}
for(var ti=0;ti<tabBtns.length;ti++)tabBtns[ti].addEventListener("click",function(){showTab(this.getAttribute("data-tab"));});

// --- Karten (Pilze, Hut, Wissens-Gebäude) ---
var IC=PW.icons;
$("sico-n").innerHTML=IC.gen[2];$("sico-w").innerHTML=IC.wb[0];
var ZACC=["#8fe08a","#5cc8ff","#e6b35c","#dfe7f7"];   // Akzentfarbe je Zone
function el(tag,cls,par){var e=document.createElement(tag);if(cls)e.className=cls;if(par)par.appendChild(e);return e;}
function flash(c){c.el.classList.remove("flash");void c.el.offsetWidth;c.el.classList.add("flash");}
function addCard(par,icon,onBuy,acc){
  var c={};c.el=el("div","card",par);if(acc)c.el.style.setProperty("--acc",acc);
  c.buy=el("button","buy",c.el);c.buy.type="button";
  var ico=el("span","ico",c.buy);ico.innerHTML=icon;
  var tx=el("span","txt",c.buy);
  var top=el("span","nmrow",tx);c.nm=el("b","",top);c.cnt=el("span","cnt",top);
  c.st=el("span","st",tx);
  c.price=el("em","price",c.buy);c.pv=el("span","",c.price);c.pq=el("small","",c.price);
  c.inf=el("button","inf",c.el);c.inf.type="button";c.inf.textContent="i";c.inf.setAttribute("aria-label","Beschreibung zeigen");
  c.desc=el("p","desc",c.el);c.desc.hidden=true;
  var pr=el("i","prog",c.el);c.bar=el("i","",pr);
  c.buy.addEventListener("click",function(){if(onBuy()){flash(c);store.save();update();}});
  c.inf.addEventListener("click",function(){c.desc.hidden=!c.desc.hidden;c.inf.classList.toggle("on",!c.desc.hidden);});
  return c;
}
function setCard(c,name,count,stat,price,have,desc,qty){
  c.nm.textContent=name;
  c.cnt.textContent=count===null?"":count;c.cnt.style.display=count===null?"none":"";
  c.st.textContent=stat;c.pv.textContent=fmt(price);c.pq.textContent=qty||"";c.pq.style.display=qty?"":"none";
  if(c.desc.textContent!==desc)c.desc.textContent=desc;
  var ok=have>=price;c.el.classList.toggle("ok",ok);
  c.bar.style.width=(ok?100:Math.max(0,Math.min(100,100*have/price))).toFixed(1)+"%";
}

// Zugeklappte Zonen merken (nur Anzeige, nicht im Spielstand)
var UIKEY="pilzwald-ui",uiPref={col:[]};
try{var up0=JSON.parse(localStorage.getItem(UIKEY));if(up0){if(Array.isArray(up0.col))uiPref.col=up0.col;uiPref.br=up0.br;uiPref.bm=up0.bm;}}catch(e){}
function saveUi(){try{localStorage.setItem(UIKEY,JSON.stringify(uiPref));}catch(e){}}

// --- Wachstum: Auto-Kauf-Schalter, Hut, Zonen, Pilze ---
var autoBtn=document.createElement("button");autoBtn.className="toggle";
autoBtn.innerHTML="<span>Auto-Kauf</span><em></em>";$("autobox").appendChild(autoBtn);
autoBtn.addEventListener("click",function(){s.ab=s.ab?0:1;store.save();update();});

// --- Kaufmenge: ×1, ×10, ×25, Nächste, Max ---
var BM=[[1,"×1"],[10,"×10"],[25,"×25"],["next","Nächste"],["max","Max"]];
if(!BM.some(function(m){return m[0]===uiPref.bm;}))uiPref.bm=1;
function bm(){return uiPref.bm;}
var bmBtns=BM.map(function(m){
  var x=el("button","bm",$("bulk"));x.type="button";x.textContent=m[1];x.setAttribute("role","radio");
  x.addEventListener("click",function(){uiPref.bm=m[0];saveUi();update();});
  return x;
});
function qtyLabel(b,o){
  var m=bm();
  if(m===1)return "";
  if(m==="next")return "bis "+(o+b.n)+" (+"+b.n+")";
  if(m==="max")return "Max ("+(s.n>=b.c?b.n:0)+")";
  return "×"+m;
}

var hut=addCard($("hutbox"),IC.hut,function(){return game.buyClick();},"#5ef2d0");
hut.el.classList.add("hut");
// --- Das Myzel-Feld ---
var W=PW.world,CELLS=W.cells,R=D.R;
var fieldBox=el("div","fieldbox",$("shop"));
var sky=el("div","sky",fieldBox);
var fieldEl=el("div","field",fieldBox);
var panel=el("div","cpanel",$("shop"));
var fhint=el("p","fhint",$("shop"));fhint.textContent="Tippe auf ein Feld, um zu pflanzen oder eine Kolonie anzusehen.";
var exBox=el("div","",$("shop"));
var sel=-1,panelKey="",compArmed=null,compT=null;
var hexes=CELLS.map(function(cl,c){
  var b=el("button","hex",fieldEl);b.type="button";b.style.setProperty("--acc",ZACC[cl.z]);
  var inner=el("span","hin",b);
  var ic=el("span","hic",inner),lv=el("b","hlv",inner),hu=el("span","hhu",inner);
  b.addEventListener("click",function(){sel=sel===c?-1:c;panelKey="";update();});
  return {b:b,ic:ic,lv:lv,hu:hu,p:-2};
});
function layoutField(){
  var wd=Math.min(fieldBox.clientWidth||340,440),size=wd/(7*Math.sqrt(3)),hw=Math.sqrt(3)*size;
  fieldEl.style.height=(size*2+size*1.5*6)+"px";
  CELLS.forEach(function(cl,c){
    var x=size*Math.sqrt(3)*(cl.q+cl.r/2),y=size*1.5*cl.r,st=hexes[c].b.style;
    st.width=hw+"px";st.height=(2*size)+"px";
    st.left="calc(50% + "+(x-hw/2)+"px)";st.top=(y+size*4.5)+"px";
  });
}
window.addEventListener("resize",layoutField);
var exCards=Z.map(function(zn,k){
  if(!k)return null;
  var c=addCard(exBox,IC.zone[k],function(){if(game.buyZone(k)){toast(zn.t+". Neue Felder sind frei!");return true;}return false;},ZACC[k]);
  c.el.classList.add("explore");return c;
});
function pct(x){return Math.round(x*100)+" %";}
function factorTxt(f){
  if(typeof f[1]==="string")return f[0]+" "+f[1].replace("+","+ ");
  return f[0]+" ×"+(Math.round(f[1]*100)/100).toString().replace(".",",");
}
// Ein Knopf im Detailbereich: Klicks laufen über data-a (Aktion) und data-i (Pilzart)
panel.addEventListener("click",function(e){
  var t=e.target.closest("[data-a]");if(!t||sel<0)return;
  var a=t.getAttribute("data-a"),ok=false;
  if(a==="plant"){var i=+t.getAttribute("data-i");ok=game.plant(sel,i,now());if(ok)toast(G[i].n+" gepflanzt.");}
  else if(a==="lv"){ok=game.buyBulk("c",sel,bm())>0;}
  else if(a==="comp"){
    // zweimal tippen zum Bestätigen
    if(compArmed!=="c"+sel){compArmed="c"+sel;clearTimeout(compT);compT=setTimeout(function(){compArmed=null;update();},3500);update();return;}
    compArmed=null;clearTimeout(compT);
    var r=game.compost(sel,now());
    if(r){ok=true;toast("Kompostiert: +"+fmt(r.n)+" Pilze, Humus jetzt "+r.h+(r.dh>1?" (doppelt dank Moorhexe)":"")+".");panelKey="";}
  }
  else if(a==="close"){sel=-1;panelKey="";update();return;}
  if(ok){store.save();update();}
});
function stateOf(c){var e=s.cells[c];return !game.zoneOpen(CELLS[c].z)?"lock":e.p>=0?"col":"empty";}
function updateField(t){
  if(!fieldEl.style.height)layoutField();
  var fi=game.fieldInfo(t);
  var ph=W.PHASE_NAME[fi.ph],mo=W.MOON_NAME[fi.mo];
  sky.innerHTML="<span class='ph ph-"+fi.ph+"'>"+ph+"</span><span>"+mo+"</span>";
  CELLS.forEach(function(cl,c){
    var h=hexes[c],e=s.cells[c],st=stateOf(c);
    h.b.className="hex "+st+(c===sel?" sel":"");
    if(h.p!==e.p){h.p=e.p;h.ic.innerHTML=e.p>=0?IC.gen[e.p]:"";}
    h.lv.textContent=e.p>=0?e.l:"";
    h.hu.textContent=e.h?"•".repeat(e.h):"";
    var af=e.p>=0?game.ageFactor(c,t):1;
    h.b.style.setProperty("--wilt",((1-af)*2).toFixed(2));   // 0 = frisch, 1 = ganz welk
    h.b.classList.toggle("ripe",e.p>=0&&game.canCompost(c,t));
  });
  // Detailbereich
  fhint.hidden=sel>=0;
  if(sel<0){panel.hidden=true;panelKey="";}
  else{
    panel.hidden=false;
    var e=s.cells[sel],cl=CELLS[sel],st=stateOf(sel),key=sel+"|"+st+"|"+e.p+"|"+s.z;
    panel.style.setProperty("--acc",ZACC[cl.z]);
    if(key!==panelKey){
      panelKey=key;
      var hd="<div class='cphead'><b>"+(st==="col"?G[e.p].n:Z[cl.z].n)+"</b><small>"+(st==="col"?Z[cl.z].n:"Feld")+(e.h?" · Humus "+e.h:"")+"</small><button type='button' class='cpx' data-a='close' aria-label='Schließen'>×</button></div>";
      var body="";
      if(st==="lock")body="<p class='cphint'>Dieses Feld gehört zur Zone <b>"+Z[cl.z].n+"</b>. Erkunde sie zuerst (unten).</p>";
      else if(st==="empty"){
        body="<p class='cphint'>Was soll hier wachsen?</p>";
        G.forEach(function(g,i){if(D.ZI[i]!==cl.z)return;
          body+="<button type='button' class='pl' data-a='plant' data-i='"+i+"'><span class='ico'>"+IC.gen[i]+"</span><span class='txt'><b>"+g.n+"</b><small>"+R[i]+"</small></span><em data-f='pp"+i+"'></em></button>";});
      }else{
        body="<div class='cpstat'><span data-f='out'></span><span data-f='age'></span></div>"+
          "<div class='chips' data-f='chips'></div>"+
          "<p class='cprule'>"+R[e.p]+"</p>"+
          "<div class='cpbtns'><button type='button' class='lvb' data-a='lv'><span>Stufe&nbsp;+</span><em data-f='lvp'></em></button>"+
          "<button type='button' class='cmb' data-a='comp'><span data-f='cmt'>Kompostieren</span><small data-f='cmg'></small></button></div>";
      }
      panel.innerHTML=hd+body;
    }
    var q=function(f){return panel.querySelector("[data-f='"+f+"']");};
    if(st==="empty"){
      G.forEach(function(g,i){var x=q("pp"+i);if(!x)return;
        var can=game.canPlant(sel,i),c=game.cost(i);
        x.textContent=can?fmt(c):"schon da";x.parentNode.classList.toggle("ok",can&&s.n>=c);x.parentNode.disabled=!can;});
    }else if(st==="col"){
      var out=fi.out[sel],age=game.cellAge(sel,t),af=game.ageFactor(sel,t);
      q("out").textContent="Stufe "+e.l+" · +"+fmt(out,1)+"/s";
      q("age").textContent=age<game.BLOOM?"blüht noch "+fmtLen(game.BLOOM-age):af>0.5?"welkt · "+pct(af)+" Kraft":"verwelkt · 50 % Kraft";
      var parts=fi.parts[sel]||[];
      var ch=parts.map(function(f){var bad=typeof f[1]==="number"&&f[1]<1;return "<span class='chip"+(bad?" bad":"")+"'>"+factorTxt(f)+"</span>";}).join("");
      var cx=q("chips");if(cx.innerHTML!==ch)cx.innerHTML=ch||"<span class='chip'>keine Boni</span>";
      var bk=game.bulkInfo("c",sel,bm()),lb=q("lvp");
      lb.textContent=fmt(bk.c)+(bm()===1?"":" · "+qtyLabel(bk,e.l));lb.parentNode.classList.toggle("ok",s.n>=bk.c);
      var cc=game.canCompost(sel,t),cb=q("cmt").parentNode;
      cb.disabled=!cc;cb.classList.toggle("ok",cc);
      q("cmt").textContent=cc&&compArmed==="c"+sel?"Sicher? Nochmal tippen":"Kompostieren";
      q("cmg").textContent=cc?"+"+fmt(game.compostGain(sel,t))+" · Humus +"+game.compostHumus(sel):"geht nach der Blüte";
    }
  }
  exCards.forEach(function(c,k){
    if(!c)return;var teaser=s.z===k;
    c.el.style.display=teaser?"":"none";
    if(teaser)setCard(c,Z[k].n+" erkunden",null,"Öffnet neue Felder am Rand",game.zoneCost(k),s.n,Z[k].t+". Dort wachsen 3 neue Pilzarten.");
  });
}

// --- Wissens-Gebäude ---
var wr=[];
WB.forEach(function(b,k){wr.push(addCard($("wissen"),IC.wb[k],function(){return game.buyBulk("w",k,bm())>0;},"#b58cff"));});

// --- Forschung ---
var BRACC=["#8fe08a","#5ef2d0","#5cc8ff","#b58cff"];   // Akzentfarbe je Ast
var cancelArm=armer(4000),forkArm=armer(4000);
// Laufende Forschung oben
var cur=el("div","cur",$("rescur"));
cur.innerHTML='<span class="ico"></span><span class="ctxt"><span class="lbl">In Arbeit</span><b></b><span class="bar"><i></i></span><span class="mut small"></span></span><button class="small-btn" type="button">Abbrechen</button>';
var curIco=cur.querySelector(".ico"),curName=cur.querySelector("b"),curBar=cur.querySelector(".bar i"),curInfo=cur.querySelector(".ctxt .small"),curBtn=cur.querySelector("button");
curIco.innerHTML=IC.tab.forschung;
var curIdle=el("div","cur idle",$("rescur"));
curIdle.innerHTML='<span class="ico"></span><span class="ctxt"><b></b><span class="mut small"></span></span>';
curIdle.querySelector(".ico").innerHTML=IC.tab.forschung;
curBtn.addEventListener("click",function(){
  if(!s.rc)return;
  if(cancelArm("c",function(){curBtn.textContent="Wirklich?";})){game.cancelRes();store.save();toast("Forschung abgebrochen. Du hast dein Wissen zurück.");}
  update();
});
// Ast-Auswahl
if(!(uiPref.br>=0&&uiPref.br<BR.length))uiPref.br=0;
var bt=[];
BR.forEach(function(br,b){
  var x=el("button","brt",$("brtabs"));x.type="button";x.setAttribute("role","tab");x.style.setProperty("--acc",BRACC[b]);
  x.innerHTML='<b></b><small></small><i class="dot" hidden></i>';x.querySelector("b").textContent=br.n;
  x.addEventListener("click",function(){uiPref.br=b;saveUi();update();});
  bt.push(x);
});
// Die Bäume: Knoten auf einer Linie, die Gabelung teilt die Linie
var trees=[],rr=[],fr=[];
BR.forEach(function(br,b){
  var tree=el("div","tree",$("research"));tree.style.setProperty("--acc",BRACC[b]);
  br.r.forEach(function(r,t){
    var id=b*5+t;
    var n=el("div","node",tree);
    el("span","pin",n);
    var c=el("button","ncard",n);c.type="button";
    var top=el("span","nrow",c);var nm=el("b","",top);nm.textContent=r.n;var mark=el("em","",top);
    var ds=el("span","nd",c);ds.textContent=r.d;
    var meta=el("span","nmeta",c);
    c.addEventListener("click",function(){
      var st=game.resState(id);
      if(st==="ok"){game.startRes(id,now());store.save();toast("Forschung gestartet: "+r.n+".");}
      else if(st==="poor")toast("Dafür fehlt dir noch Wissen.");
      else if(st==="busy")toast("Es läuft schon eine Forschung. Immer nur eine gleichzeitig.");
      else if(st==="lock")toast("Erst „"+game.resName(id-1)+"“ erforschen.");
      update();
    });
    rr[id]={n:n,mark:mark,meta:meta};
    if(t===1){
      var f=el("div","node fnode",tree);
      var pin=el("span","pin",f);pin.innerHTML=IC.fork;
      var fb=el("div","fbox",f);
      var p=el("p","flbl",fb);
      var sp=el("span","split",fb);
      sp.innerHTML='<svg viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 1H75M25 1V14M75 1V14" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
      var two=el("div","two",fb);
      var opts=br.f.map(function(o,v){
        var x=el("button","opt",two);x.type="button";
        var nb=el("b","",x);nb.textContent=o.n;var sm=el("small","",x);sm.textContent=o.d;
        x.addEventListener("click",function(){
          if(!game.forkOpen(b)){toast("Diese Weggabelung geht auf, wenn „"+br.r[1].n+"“ erforscht ist.");return;}
          if(s.fk[b])return;
          if(forkArm(b+"-"+v,function(){toast("Nochmal tippen, um „"+o.n+"“ zu wählen. Der andere Weg ist dann bis zum nächsten Sinken gesperrt.");})){
            game.chooseFork(b,v+1,now());store.save();toast("Du gehst den Weg „"+o.n+"“.");
          }
          update();
        });
        return x;
      });
      fr[b]={n:f,p:p,opts:opts};
    }
  });
  trees.push(tree);
});

// --- Die Tiefe: Sinken, Lebensweise, Bonus-Baum ---
var LWACC={leuchtend:"#ffd36e",wuchernd:"#8fe08a",lauschend:"#b58cff"};
function lwAcc(id){return LWACC[id]||"#5ef2d0";}
var hero=el("button","hero",$("deephero"));hero.type="button";
hero.innerHTML='<span class="ico"></span><span class="htxt"><b>In die Tiefe sinken</b><span class="mut small hs1"></span><span class="bar"><i></i></span><span class="mut small hs2"></span></span><em></em>';
hero.querySelector(".ico").innerHTML=IC.tab.tiefe;
var heroS1=hero.querySelector(".hs1"),heroS2=hero.querySelector(".hs2"),heroBar=hero.querySelector(".bar i"),heroEm=hero.querySelector("em");
var arm=false,lwBox=$("lwpick");
hero.addEventListener("click",function(){
  var g=game.dpGain();
  if(g<1){toast("Sinken geht erst, wenn du in dieser Runde genug Nährstoffe gesammelt hast.");return;}
  if(!arm&&lwBox.hidden){arm=true;toast("Nochmal tippen, um in die Tiefe zu sinken. Dein Fortschritt wird zurückgesetzt, die Tiefenpunkte und die Forschung bleiben. Danach wählst du eine Lebensweise.");setTimeout(function(){arm=false;},5000);return;}
  arm=false;lwBox.hidden=false;update();
});
var lwHead=el("p","",lwBox);lwHead.textContent="Wähle deine Lebensweise für die neue Runde:";
var lwRows=[];
LW.forEach(function(l){
  var x=el("button","lwc",lwBox);x.type="button";x.style.setProperty("--acc",lwAcc(l.id));
  x.innerHTML='<span class="ico"></span><span class="ltxt"><b></b><small></small></span>';
  x.querySelector(".ico").innerHTML=IC.lw[l.id]||IC.star;x.querySelector("b").textContent=l.n;x.querySelector("small").textContent=l.d;
  x.addEventListener("click",function(){
    if(game.dpGain()<1){lwBox.hidden=true;update();return;}
    var g=game.sink(l.id,now());lwBox.hidden=true;
    store.save();toast("Du sinkst tiefer: +"+g+" Tiefenpunkte. Lebensweise: "+l.n+".");showTab("wald");
  });
  lwRows.push({b:x,l:l});
});
var lwCancel=el("button","small-btn",lwBox);lwCancel.type="button";lwCancel.textContent="Doch nicht sinken";
lwCancel.addEventListener("click",function(){lwBox.hidden=true;update();});
var lwNow=el("div","lwnow",$("lwnow"));
lwNow.innerHTML='<span class="ico"></span><span class="ltxt"><span class="lbl">Lebensweise dieser Runde</span><b></b><small></small></span>';
var lwNowIco=lwNow.querySelector(".ico"),lwNowB=lwNow.querySelector("b"),lwNowS=lwNow.querySelector("small");
var tr=[];
T.forEach(function(t,j){tr.push(addCard($("deep"),IC.tr[j],function(){return game.buyTrait(j);},"#b58cff"));});

// --- Erfolge ---
var ar=[];
A.forEach(function(a){
  var e=el("div","badge",$("ach"));
  e.innerHTML='<span class="ico"></span><b></b><small></small>';
  e.querySelector(".ico").innerHTML=IC.star;e.querySelector("b").textContent=a.n;e.querySelector("small").textContent=a.d;
  ar.push(e);
});

// --- Alles neu anzeigen ---
function update(){
  var t=now();
  var inc=game.income(t),wp=game.wps();
  $("n").textContent=fmt(s.n);
  $("ps").textContent=fmt(inc,1);
  $("hn").textContent=fmt(s.n);$("hps").textContent=fmt(inc,1);
  $("hw").textContent=fmt(s.w);$("hwps").textContent=fmt(wp,1);
  var L=game.lwById(s.lw);
  $("lwline").hidden=!L;if(L)$("lwline").textContent="Lebensweise: "+L.n;

  // Wald
  autoBtn.style.display=game.hasAuto()?"":"none";
  autoBtn.classList.toggle("on",!!s.ab);autoBtn.querySelector("em").textContent=s.ab?"an":"aus";
  bmBtns.forEach(function(x,j){var on=BM[j][0]===bm();x.classList.toggle("on",on);x.setAttribute("aria-checked",on?"true":"false");});
  var km=game.nextKM(s.kc);
  $("kcline").textContent="Käufe in dieser Runde: "+s.kc+" · goldener Pilz bei "+km+" (noch "+(km-s.kc)+")";
  renderBuffs(t);
  var cpv=game.cp(t),nxt=cpv+(Math.pow(2,s.cl)*(1+0.5*s.tr[1]))*(game.fork(1)===1?3:1)*game.lw().tap;
  setCard(hut,"Kräftigerer Hut",null,"Tipp: "+fmt(cpv)+" → "+fmt(nxt),game.ccost(),s.n,"Jeder Kauf verdoppelt, was ein Tipp auf den Pilz bringt.");
  updateField(t);
  WB.forEach(function(b,k){
    var c=wr[k],vis=game.wbVisible(k),o=s.wb[k];
    c.el.style.display=vis?"":"none";
    var mult=o?game.wps()/(function(){var x=0;for(var j=0;j<WB.length;j++)x+=s.wb[j]*WB[j].p;return x||1;})():1;
    var bw=game.bulkInfo("w",k,bm());
    setCard(c,b.n,o||null,o?"+"+fmt(o*b.p*mult,1)+" Wissen/s":"je +"+fmt(b.p,1)+" Wissen/s",bw.c,s.n,b.d+".",qtyLabel(bw,o));
  });

  // Forschung
  var sel=uiPref.br,anyOk=false,forkWait=false;
  bt.forEach(function(x,b){
    var d=0,ok=false;for(var q=0;q<5;q++){if(game.has(b,q))d++;if(game.resState(b*5+q)==="ok")ok=true;}
    var fw=game.forkOpen(b)&&!s.fk[b];
    if(ok)anyOk=true;if(fw)forkWait=true;
    x.classList.toggle("on",b===sel);x.setAttribute("aria-selected",b===sel?"true":"false");
    x.querySelector("small").textContent=d+"/5";
    x.querySelector(".dot").hidden=!((ok&&!s.rc)||fw);
  });
  trees.forEach(function(tr,b){tr.hidden=b!==sel;});
  if(s.rc){
    cur.hidden=false;curIdle.hidden=true;
    var left=game.resLeft(t),rb=Math.floor(s.rc.i/5);
    cur.style.setProperty("--acc",BRACC[rb]);
    curName.textContent=game.resName(s.rc.i);
    curBar.style.width=Math.min(100,100*(1-left/s.rc.d)).toFixed(1)+"%";
    curInfo.textContent="noch "+fmtDur(left)+" · "+BR[rb].n;
  }else{
    cur.hidden=true;curIdle.hidden=false;curBtn.textContent="Abbrechen";
    var all=s.rd.length>=20;
    curIdle.querySelector("b").textContent=all?"Alles erforscht!":"Gerade wird nichts erforscht";
    curIdle.querySelector(".small").textContent=all?"Der Wald weiß alles, was es zu wissen gibt.":"Wähle einen Ast und tippe auf eine leuchtende Forschung.";
  }
  for(var id=0;id<20;id++){
    var r=rr[id],st=game.resState(id);
    r.n.className="node s-"+st;
    r.mark.textContent=st==="done"?"✓":"";
    r.meta.textContent=st==="done"?"erforscht":st==="run"?"läuft · noch "+fmtDur(game.resLeft(t)):
      (st==="lock"?"Erst: "+game.resName(id-1)+" · ":"")+fmt(game.resCost(id))+" Wissen · "+fmtLen(game.resDur(id));
  }
  BR.forEach(function(br,b){
    var f=fr[b],open=game.forkOpen(b),ch=s.fk[b];
    f.n.className="node fnode "+(!open?"s-lock":ch?"s-done":"s-ok");
    f.p.textContent=!open?"Weggabelung · geht auf nach „"+br.r[1].n+"“":ch?"Weggabelung · gewählt bis zum nächsten Sinken":"Weggabelung · wähle einen Weg";
    f.opts.forEach(function(x,v){x.classList.toggle("pick",ch===v+1);x.classList.toggle("off",!!ch&&ch!==v+1);});
  });
  $("resdot").hidden=!((!s.rc&&anyOk)||forkWait);

  // Tiefe
  var gp=game.dpGain(),mult=1+0.1*s.tr[4];
  var lo=Math.pow(gp/mult,2)*1e6,hi=Math.pow((gp+1)/mult,2)*1e6;
  if(gp<1)lwBox.hidden=true;
  hero.classList.toggle("ok",gp>0);
  heroS1.textContent=gp>0?"Neustart: du bekommst "+gp+" Tiefenpunkte":"Möglich ab "+fmt(hi)+" Nährstoffen in einer Runde";
  heroBar.style.width=Math.max(0,Math.min(100,100*(s.tot-lo)/(hi-lo))).toFixed(1)+"%";
  heroS2.textContent=(gp>0?"Nächster Punkt bei ":"Diese Runde: "+fmt(s.tot)+" von ")+fmt(hi);
  heroEm.textContent=gp>0?"+"+gp:"";
  $("dpi").textContent=s.dp+" Punkte";
  lwNow.style.setProperty("--acc",L?lwAcc(L.id):"#7ea89e");
  lwNowIco.innerHTML=L?(IC.lw[L.id]||IC.star):IC.star;
  lwNowB.textContent=L?L.n:"Noch keine";
  lwNowS.textContent=L?L.d:"Du wählst sie beim Sinken. Sie gilt dann für die ganze Runde.";
  var chs=game.lwChoices();
  lwRows.forEach(function(r){r.b.style.display=chs.indexOf(r.l)>=0?"":"none";});
  T.forEach(function(tt,j){
    var c=tr[j],lv=s.tr[j],full=lv>=tt.m,k=lv+1;
    setCard(c,tt.n,lv+"/"+tt.m,tt.d,full?1:k,full?0:s.dp,"Stufe "+lv+" von "+tt.m+". Die nächste Stufe kostet "+k+" Tiefenpunkte.");
    c.pv.textContent=full?"max":k+" Pkt";
    c.el.classList.toggle("full",full);if(full){c.el.classList.remove("ok");c.bar.style.width="100%";}
  });

  // Erfolge
  game.checkAch().forEach(function(a){toast("Erfolg: "+a.n+" (+5 % Produktion)");});
  $("achi").textContent=s.ac.length+" von "+A.length+" erreicht · jeder gibt +5 % Produktion";
  A.forEach(function(a,i){ar[i].classList.toggle("done",s.ac.indexOf(i)>=0);});
}

// --- Boni-Leiste unter dem Kopf ---
var buffBox=$("buffs"),buffEls={};
[["grow","Wachstumsschub ×7"],["tap","Tipp-Rausch ×15"]].forEach(function(b){
  var x=el("span","buff "+b[0],buffBox);x.hidden=true;buffEls[b[0]]={el:x,txt:b[1]};
});
function renderBuffs(t){
  var any=false;
  for(var k in buffEls){var left=game.buffLeft(k,t),e=buffEls[k];e.el.hidden=!left;if(left){any=true;e.el.textContent=e.txt+" · "+fmtDur(left);}}
  buffBox.classList.toggle("on",any);
}

// --- Goldener Pilz ---
var goldBtn=$("gold");
function goldShow(){
  var w=window.innerWidth,h=window.innerHeight;
  var x=16+Math.random()*Math.max(0,w-32-84),y=90+Math.random()*Math.max(0,h-90-170-84);
  goldBtn.style.left=Math.round(x)+"px";goldBtn.style.top=Math.round(y)+"px";
  goldBtn.classList.remove("fade");goldBtn.hidden=false;goldBtn._until=Date.now()+15000;
}
function goldHide(){goldBtn.hidden=true;goldBtn.classList.remove("fade");}
goldBtn.addEventListener("click",function(e){
  var t=now(),r=game.goldClaim(t);goldHide();if(!r)return;
  var txt=r.k==="grow"?"Wachstumsschub! Pilze ×7 für 30 Sekunden.":r.k==="tap"?"Tipp-Rausch! Tippen ×15 für 20 Sekunden.":
          r.k==="wis"?"Wissensfunke! +"+fmt(r.v)+" Wissen.":"Nährstoff-Regen! +"+fmt(r.v)+" Nährstoffe.";
  pop(e.clientX||w2(),e.clientY||200,r.n+"!");toast(txt);store.save();update();
});
function w2(){return window.innerWidth/2;}
// Wird vom Spieltakt aufgerufen
function goldStep(t){
  game.takeKmHits().forEach(function(k){toast(k+" Käufe! Ein goldener Pilz wächst.");});
  if(document.hidden)return;
  var r=game.goldTick(t);
  if(r==="spawn")goldShow();
  else if(r==="gone")goldHide();
  else if(!goldBtn.hidden&&goldBtn._until-t<4000)goldBtn.classList.add("fade");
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

PW.ui = {fmt:fmt, toast:toast, update:update, showTab:showTab, goldStep:goldStep};
})();
