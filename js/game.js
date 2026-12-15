// Pilzwald – Spiellogik.
// Hier wird gerechnet: Preise, Produktion, Wissen, Forschung, Kaufen, Sinken, Erfolge.
// Keine Anzeige (kein DOM) und kein Speichern.
// Funktionen mit "now" bekommen die aktuelle Zeit in Millisekunden (Date.now()).
(function(){
var PW = window.PW;
var D = PW.data, G = D.G, T = D.T, Z = D.Z, A = D.A, ZI = D.ZI;
var WB = D.WB, RT = D.RT, BR = D.BR, LW = D.LW;
var HOUR = 3600000;

// Der Spielstand. Die Felder bis "t" sind das ursprüngliche Format von
// "pilzwald-v2" und dürfen nicht umbenannt werden. Neue Felder (ab "w")
// bekommen beim Laden Standardwerte, darum laden alte Spielstände weiter.
//  w  = Wissen            wb = Wissens-Gebäude       rd = fertige Forschungen (Nummern)
//  rc = laufende Forschung {i: Nummer, s: Start, d: Dauer in ms, w: bezahltes Wissen} oder null
//  fk = Weggabelungen je Ast (0 = offen, 1 = Weg A, 2 = Weg B)
//  lw = Lebensweise ("" = keine)   rs = Start der Runde   ab = Auto-Kauf an (1) oder aus (0)
//  kc = Käufe in dieser Runde (für die Käufe-Meilensteine)
function fresh(){
  return {n:0,tot:0,all:0,sk:0,ac:[],z:1,dp:0,own:[0,0,0,0,0,0,0,0,0,0,0,0,0],tr:[0,0,0,0,0,0],cl:0,t:Date.now(),
    w:0,wb:[0,0,0],rd:[],rc:null,fk:[0,0,0,0],lw:"",rs:Date.now(),ab:1,kc:0};
}
var s = fresh();

function num(x){return typeof x==="number"&&isFinite(x)?x:0;}

// Übernimmt einen gespeicherten Stand o in s. Gibt false zurück, wenn o kein
// gültiger Spielstand ist. Alte Felder genau wie früher, neue mit Standardwerten.
function applyObject(o){
  if(!(o && typeof o.n === "number")) return false;
  s.n=o.n;s.tot=o.tot||0;s.all=o.all||o.tot||0;s.sk=o.sk||0;s.ac=o.ac||[];s.z=o.z||1;s.dp=o.dp||0;s.cl=o.cl||0;
  for(var i=0;i<G.length;i++)s.own[i]=(o.own&&o.own[i])||0;
  for(var j=0;j<T.length;j++)s.tr[j]=(o.tr&&o.tr[j])||0;
  s.t=o.t||Date.now();
  // neue Felder
  s.w=Math.max(0,num(o.w));
  for(var k=0;k<WB.length;k++)s.wb[k]=Math.max(0,num(o.wb&&o.wb[k]));
  s.rd=[];
  if(Array.isArray(o.rd))o.rd.forEach(function(x){if(typeof x==="number"&&x>=0&&x<20&&s.rd.indexOf(x)<0)s.rd.push(x);});
  var rc=o.rc;
  s.rc=(rc&&typeof rc.i==="number"&&rc.i>=0&&rc.i<20&&s.rd.indexOf(rc.i)<0&&isFinite(rc.s)&&isFinite(rc.d))?{i:rc.i,s:rc.s,d:rc.d,w:num(rc.w)}:null;
  for(var f=0;f<4;f++){var v=o.fk&&o.fk[f];s.fk[f]=(v===1||v===2)?v:0;}
  s.lw=lwById(o.lw)?o.lw:"";
  s.rs=num(o.rs)||Date.now();
  s.ab=o.ab===0?0:1;
  s.kc=Math.max(0,Math.floor(num(o.kc)));
  return true;
}

function tsum(a){var t=0;for(var i=0;i<a.length;i++)t+=a[i];return t;}

// --- Forschung, Gabelungen, Lebensweise: kleine Helfer ---
function has(b,r){return s.rd.indexOf(b*5+r)>=0;}            // Ast b, Stufe r erforscht?
function fork(b){return s.fk[b];}                            // 0, 1 (Weg A) oder 2 (Weg B)
function lwById(id){for(var i=0;i<LW.length;i++)if(LW[i].id===id)return LW[i];return null;}
var NOLW={tap:1,auto:1,wis:1,tp:0};
function lw(){return lwById(s.lw)||NOLW;}
function runTime(now){return Math.max(0,(now||Date.now())-s.rs);}

// --- Produktion ---
// Faktor einer einzelnen Pilzart i (ohne die allgemeinen Faktoren)
function genMult(i){
  var m=1,o=s.own[i];
  if(i<2&&has(0,0))m*=3;                                        // Dichtere Sporen
  if(has(0,1))m*=o>=100?8:o>=50?4:o>=25?2:1;                   // Tiefere Fäden
  if(i>0&&has(0,3))m*=1+0.02*s.own[i-1];                       // Pilzsymbiose
  if((ZI[i]===1&&has(2,1))||(ZI[i]===2&&has(2,2))||(ZI[i]===3&&has(2,3)))m*=2; // Zonenkunde
  return m;
}
// Produktion pro Sekunde ohne Lebensweise
function prodBase(now){
  var t=0;
  for(var i=0;i<G.length;i++)if(s.own[i])t+=s.own[i]*G[i].p*genMult(i);
  t*=(1+0.25*s.tr[0])*(1+0.05*s.ac.length);
  if(has(0,2))t*=1+0.25*Math.log10(s.w+1);                     // Nährstoffkreislauf
  if(has(0,4))t*=1+0.01*tsum(s.own);                           // Großes Geflecht
  var rt=runTime(now);
  if(fork(0)===1&&rt<HOUR)t*=3;                                // Schneller Start
  if(fork(0)===2)t*=1+3*Math.min(1,rt/(6*HOUR));               // Langer Atem
  if(fork(1)===2)t*=2;                                         // Stilles Myzel
  if(fork(2)===2){var k=0;for(var j=0;j<G.length;j++)if(s.own[j])k++;t*=1+0.15*k;} // Dichtes Geflecht
  return t;
}
// Produktion der Pilze pro Sekunde (mit Lebensweise)
function ps(now){return prodBase(now)*lw().auto*(buffOn("grow",now)?7:1);}

// Was eine Pilzart i insgesamt pro Sekunde beiträgt (mit allen Faktoren)
function genOut(i,now){
  var raw=0;for(var j=0;j<G.length;j++)if(s.own[j])raw+=s.own[j]*G[j].p*genMult(j);
  if(!raw||!s.own[i])return 0;
  return s.own[i]*G[i].p*genMult(i)/raw*ps(now);
}

// Wert eines Tipps
function cp(now){
  var base=Math.pow(2,s.cl)*(1+0.5*s.tr[1]);
  var L=lw();
  var v=base+L.tp*prodBase(now);
  if(fork(1)===1)v*=3;                                         // Kräftiger Hut
  return v*L.tap*(buffOn("tap",now)?15:1);
}
// Automatische Tipps pro Sekunde
function autoTaps(){return (has(1,3)?2:0)+(fork(1)===1?3:0);}
// Alles zusammen pro Sekunde (Pilze + automatische Tipps)
function income(now){return ps(now)+autoTaps()*cp(now);}

// --- Wissen ---
function wps(){
  var t=0;for(var k=0;k<WB.length;k++)t+=s.wb[k]*WB[k].p;
  if(has(3,1))t*=1.5;if(has(3,4))t*=2;
  if(fork(3)===1)t*=0.7;if(fork(3)===2)t*=2;
  return t*lw().wis;
}
function wbCost(k){return Math.ceil(WB[k].c*Math.pow(1.15,s.wb[k])*(has(3,0)?0.8:1));}
function wbVisible(k){return s.rd.length>=WB[k].a;}

// --- Preise ---
function cost(i){return Math.ceil(G[i].c*Math.pow(1.15,s.own[i])*Math.pow(0.96,s.tr[2]));}
function ccost(){return Math.ceil(50*Math.pow(4,s.cl)*Math.pow(0.96,s.tr[2]));}
function zoneCost(k){return Math.ceil(Z[k].c*(has(2,0)?0.75:1)*(has(2,4)?0.75:1));}
function dpGain(){return Math.floor(Math.sqrt(s.tot/1e6)*(1+0.1*s.tr[4]));}
function add(x){s.n+=x;s.tot+=x;s.all+=x;}

// --- Forschung ---
function resSpeed(){
  var v=1;if(has(3,2))v*=1.25;if(has(3,4))v*=1.25;
  if(fork(3)===1)v*=1.5;if(fork(3)===2)v/=1.3;
  return v;
}
function resCost(id){return RT[id%5].w;}
function resDur(id){return Math.round(RT[id%5].m*60000/resSpeed());}
// Zustand einer Forschung: "done", "run", "lock" (Stufe davor fehlt), "busy" (andere läuft), "ok" oder "poor" (zu wenig Wissen)
function resState(id){
  if(s.rd.indexOf(id)>=0)return "done";
  if(s.rc&&s.rc.i===id)return "run";
  if(id%5>0&&s.rd.indexOf(id-1)<0)return "lock";
  if(s.rc)return "busy";
  return s.w>=resCost(id)?"ok":"poor";
}
function startRes(id,now){
  if(resState(id)!=="ok")return false;
  var c=resCost(id);s.w-=c;s.rc={i:id,s:now,d:resDur(id),w:c};return true;
}
function cancelRes(){if(!s.rc)return false;s.w+=s.rc.w;s.rc=null;return true;}
function resLeft(now){return s.rc?Math.max(0,s.rc.s+s.rc.d-now):0;}
// Fertige Forschung abschließen. Gibt die Nummer zurück oder -1.
function checkRes(now){
  if(s.rc&&now>=s.rc.s+s.rc.d){var id=s.rc.i;s.rd.push(id);s.rc=null;return id;}
  return -1;
}
function resName(id){return BR[Math.floor(id/5)].r[id%5].n;}

// --- Weggabelungen ---
function forkOpen(b){return has(b,1);}
function chooseFork(b,v,now){
  if(!forkOpen(b)||s.fk[b]||!(v===1||v===2))return false;
  // Schneller Start / Langer Atem zählen ab der Runde, nicht ab der Wahl: nichts weiter nötig.
  s.fk[b]=v;return true;
}

// --- Kaufen (gibt true zurück, wenn gekauft wurde) ---
function buyClick(){var c=ccost();if(s.n>=c){s.n-=c;s.cl++;countBuy();return true;}return false;}
function buyGen(i){var c=cost(i);if(s.n>=c){s.n-=c;s.own[i]++;countBuy();return true;}return false;}
function buyZone(k){var c=zoneCost(k);if(s.z===k&&s.n>=c){s.n-=c;s.z++;return true;}return false;}
function buyTrait(j){var lv=s.tr[j];if(lv<T[j].m&&s.dp>=lv+1){s.dp-=lv+1;s.tr[j]++;return true;}return false;}
function buyWB(k){if(!wbVisible(k))return false;var c=wbCost(k);if(s.n>=c){s.n-=c;s.wb[k]++;countBuy();return true;}return false;}

// --- Auto-Kauf ---
// Welche Pilzarten darf der Auto-Kauf kaufen?
function autoGenMax(){
  if(has(1,2))return G.length;if(has(1,1))return 4;if(has(1,0))return 2;return 0;
}
function hasAuto(){return autoGenMax()>0||fork(1)===2;}
// Kauft, was der Auto-Kauf darf. Gibt die Anzahl der Käufe zurück.
function autoBuy(now){
  if(!s.ab)return 0;
  var bought=0,max=autoGenMax(),smart=has(1,4),still=fork(1)===2;
  for(var guard=0;guard<200;guard++){
    // Schlaues Netz öffnet die nächste Zone zuerst
    if(smart&&s.z<Z.length&&s.n>=zoneCost(s.z)){buyZone(s.z);bought++;continue;}
    var best=null,bestVal=-1;
    // Kandidaten: [Art, Nummer, Preis, Nutzen]
    var cand=[];
    for(var i=0;i<max;i++)if(ZI[i]<s.z)cand.push(["g",i,cost(i)]);
    if(still){cand.push(["c",0,ccost()]);for(var k=0;k<WB.length;k++)if(wbVisible(k))cand.push(["w",k,wbCost(k)]);}
    for(var c=0;c<cand.length;c++){
      var x=cand[c];if(s.n<x[2])continue;
      var val;
      if(smart&&x[0]==="g"){var b=prodBase(now);s.own[x[1]]++;var a=prodBase(now);s.own[x[1]]--;val=(a-b)/x[2];}
      else val=1/x[2];                                         // sonst: das Günstigste zuerst
      if(x[0]!=="g"&&smart)val=Infinity;                       // Hut und Wissen kauft das Netz immer gleich
      if(val>bestVal){bestVal=val;best=x;}
    }
    if(!best)break;
    if(best[0]==="g")buyGen(best[1]);else if(best[0]==="c")buyClick();else buyWB(best[1]);
    bought++;
  }
  return bought;
}

// --- Spieltakt: dt Sekunden vergehen lassen ---
function tick(dt,now){add(ps(now)*dt);s.w+=wps()*dt;}

// --- Goldener Griff: zählt eigene Tipps ---
var goldCount=0;
// Ein eigener Tipp. Gibt {v: Wert, g: Goldbonus oder 0} zurück.
function tap(now){
  var v=cp(now),g=0;add(v);
  if(fork(2)===1){goldCount++;if(goldCount>=10){goldCount=0;g=ps(now)*10;add(g);}}
  return {v:v,g:g};
}
// Automatische Tipps (zählen nicht für den Goldenen Griff)
var tapAcc=0;
function autoTap(dt,now){
  var r=autoTaps();if(!r){tapAcc=0;return 0;}
  tapAcc+=r*dt;var n=Math.floor(tapAcc);
  if(n>0){tapAcc-=n;add(n*cp(now));}
  return n;
}

// --- In die Tiefe sinken (Prestige) mit gewählter Lebensweise ---
// Gibt die neuen Tiefenpunkte zurück.
function sink(lwId,now){
  var g=dpGain();
  s.sk++;s.dp+=g;s.n=500*s.tr[5];s.tot=0;s.cl=0;s.z=1;for(var i=0;i<s.own.length;i++)s.own[i]=0;
  // Etappe 2: Wissens-Gebäude zurück, Wissen bleibt, Forschung bleibt, Gabelungen neu wählen
  for(var k=0;k<s.wb.length;k++)s.wb[k]=0;
  for(var f=0;f<4;f++)s.fk[f]=0;
  s.lw=lwById(lwId)?lwId:"";
  s.rs=now;goldCount=0;s.kc=0;
  if(has(2,4))s.z=2;                                           // Pfadfinder: Höhle offen
  return g;
}
function lwChoices(){return LW.filter(function(l){return l.u(s);});}

// Alles auf Anfang (Knopf "Neu anfangen").
function resetAll(now){
  s.n=0;s.tot=0;s.all=0;s.sk=0;s.ac=[];s.z=1;s.dp=0;s.tr=[0,0,0,0,0,0];s.cl=0;s.own=[0,0,0,0,0,0,0,0,0,0,0,0,0];
  s.w=0;s.wb=[0,0,0];s.rd=[];s.rc=null;s.fk=[0,0,0,0];s.lw="";s.rs=now||Date.now();s.ab=1;s.kc=0;goldCount=0;buffs.grow=0;buffs.tap=0;gold.queue=0;gold.until=0;
}

// Prüft Erfolge und gibt die neu erreichten zurück (für die Meldung).
function checkAch(){
  var neu=[];
  A.forEach(function(a,i){if(s.ac.indexOf(i)<0&&a.f(s,tsum)){s.ac.push(i);neu.push(a);}});
  return neu;
}

// Ertrag während der Abwesenheit (höchstens 8 Stunden, mit Weitblick 16).
// Gerechnet mit der Produktion zur Mitte der Abwesenheit (wegen Langer Atem / Schneller Start).
// Gibt {n: Nährstoffe, w: Wissen} zurück.
function offlineGain(now){
  var cap=has(3,3)?57600:28800;
  var away=Math.min((now-s.t)/1000,cap);
  var res={n:0,w:0};
  if(away>30){
    var f=Math.min(1,0.5+0.1*s.tr[3]),mid=s.t+away*500;
    var inc=income(mid);
    if(inc>0){res.n=inc*away*f;add(res.n);}
    var wi=wps();
    if(wi>0){res.w=wi*away*f;s.w+=res.w;}
  }
  return res;
}

// --- Goldener Pilz und Boni (nicht im Spielstand: kurzlebig) ---
var GOLD_MIN=4*60000,GOLD_MAX=8*60000,GOLD_SHOW=15000;
var buffs={grow:0,tap:0};                     // Ende des Bonus (Zeit in ms)
function buffOn(k,now){return (now||Date.now())<buffs[k];}
function buffLeft(k,now){return Math.max(0,buffs[k]-(now||Date.now()));}
var gold={next:0,until:0,queue:0};            // nächster Auftritt, sichtbar bis, Meilenstein-Pilze in der Warteschlange
function goldPlan(now){gold.next=now+GOLD_MIN+Math.random()*(GOLD_MAX-GOLD_MIN);}
// Spieltakt für den goldenen Pilz. Gibt "spawn" zurück, wenn er jetzt erscheinen soll,
// "gone", wenn er unberührt verblasst ist, sonst "".
function goldTick(now){
  if(!gold.next)goldPlan(now);
  if(gold.until){if(now>=gold.until){gold.until=0;return "gone";}return "";}
  if(gold.queue>0){gold.queue--;gold.until=now+GOLD_SHOW;return "spawn";}
  if(now>=gold.next){goldPlan(now);gold.until=now+GOLD_SHOW;return "spawn";}
  return "";
}
function goldVisible(){return gold.until>0;}
// Ertrag pro Sekunde ohne laufende Boni (für den Nährstoff-Regen)
function baseIncome(now){var g=buffs.grow,t=buffs.tap;buffs.grow=0;buffs.tap=0;var v=income(now);buffs.grow=g;buffs.tap=t;return v;}
// Goldenen Pilz antippen. Gibt {k: Art, n: Name, v: Menge oder Sekunden} zurück, oder null.
function goldClaim(now){
  if(!gold.until)return null;
  gold.until=0;
  var r=Math.random(),k=r<0.40?"grow":r<0.75?"rain":r<0.90?"tap":"wis";
  if(k==="wis"&&wps()<=0)k="rain";
  if(k==="grow"){buffs.grow=now+30000;return {k:k,n:"Wachstumsschub",v:30};}
  if(k==="tap"){buffs.tap=now+20000;return {k:k,n:"Tipp-Rausch",v:20};}
  if(k==="wis"){var w=wps()*600;s.w+=w;return {k:k,n:"Wissensfunke",v:w};}
  var x=Math.max(100,baseIncome(now)*600);add(x);return {k:"rain",n:"Nährstoff-Regen",v:x};
}

// --- Käufe-Meilensteine: 10, 25, 50, 100, 250, 500, 1000, dann alle 500 ---
var KM=[10,25,50,100,250,500,1000];
function nextKM(kc){for(var i=0;i<KM.length;i++)if(KM[i]>kc)return KM[i];return Math.floor(kc/500)*500+500;}
var kmHits=[];                                 // erreichte Meilensteine für die Meldung
function countBuy(){
  s.kc++;
  if(s.kc===nextKM(s.kc-1)){gold.queue++;kmHits.push(s.kc);}
}
function takeKmHits(){var h=kmHits;kmHits=[];return h;}

// --- Mehrfach-Kauf ---
// Ziel für "Nächste": 10, 25, 50, 100, danach alle 50
function nextMark(o){if(o<10)return 10;if(o<25)return 25;if(o<50)return 50;if(o<100)return 100;return Math.floor(o/50)*50+50;}
// Preis eines einzelnen Stücks auf Stufe lv (genau wie beim Einzelkauf gerundet)
function unitPrice(kind,i,lv){
  return kind==="g"?Math.ceil(G[i].c*Math.pow(1.15,lv)*Math.pow(0.96,s.tr[2]))
                   :Math.ceil(WB[i].c*Math.pow(1.15,lv)*(has(3,0)?0.8:1));
}
// Preis für n Stück ab dem jetzigen Bestand
function priceN(kind,i,n){
  var o=kind==="g"?s.own[i]:s.wb[i],t=0;
  for(var j=0;j<n;j++)t+=unitPrice(kind,i,o+j);
  return t;
}
// Was ein Kauf in diesem Modus bedeuten würde: {n: Anzahl, c: Preis}
// mode: 1, 10, 25, "next" oder "max"
function bulkInfo(kind,i,mode){
  var o=kind==="g"?s.own[i]:s.wb[i];
  if(mode==="max"){
    var n=0,c=0;
    while(n<1000){var p=unitPrice(kind,i,o+n);if(c+p>s.n)break;c+=p;n++;}
    if(n===0)return {n:1,c:unitPrice(kind,i,o)};
    return {n:n,c:c};
  }
  var k=mode==="next"?nextMark(o)-o:mode;
  return {n:k,c:priceN(kind,i,k)};
}
// Kauft im gewählten Modus. Gibt die Anzahl der Käufe zurück.
function buyBulk(kind,i,mode){
  if(kind==="w"&&!wbVisible(i))return 0;
  var b=bulkInfo(kind,i,mode);
  if(s.n<b.c)return 0;
  var got=0;
  for(var j=0;j<b.n;j++){if(kind==="g"?buyGen(i):buyWB(i))got++;else break;}
  return got;
}

PW.game = {
  s:s, fresh:fresh, applyObject:applyObject, tsum:tsum,
  has:has, fork:fork, lw:lw, lwById:lwById, lwChoices:lwChoices, runTime:runTime,
  genMult:genMult, genOut:genOut, prodBase:prodBase, ps:ps, cp:cp, autoTaps:autoTaps, income:income,
  wps:wps, wbCost:wbCost, wbVisible:wbVisible,
  cost:cost, ccost:ccost, zoneCost:zoneCost, dpGain:dpGain, add:add,
  resCost:resCost, resDur:resDur, resState:resState, startRes:startRes, cancelRes:cancelRes,
  resLeft:resLeft, checkRes:checkRes, resName:resName,
  forkOpen:forkOpen, chooseFork:chooseFork,
  buyClick:buyClick, buyGen:buyGen, buyZone:buyZone, buyTrait:buyTrait, buyWB:buyWB,
  autoGenMax:autoGenMax, hasAuto:hasAuto, autoBuy:autoBuy,
  tick:tick, tap:tap, autoTap:autoTap,
  sink:sink, resetAll:resetAll, checkAch:checkAch, offlineGain:offlineGain,
  buffOn:buffOn, buffLeft:buffLeft, goldTick:goldTick, goldVisible:goldVisible, goldClaim:goldClaim,
  nextKM:nextKM, takeKmHits:takeKmHits, nextMark:nextMark, priceN:priceN, bulkInfo:bulkInfo, buyBulk:buyBulk
};
})();
