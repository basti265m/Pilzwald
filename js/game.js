// Pilzwald – Spiellogik.
// Hier wird gerechnet: Preise, Produktion, Wissen, Forschung, Kaufen, Sinken, Erfolge.
// Keine Anzeige (kein DOM) und kein Speichern.
// Funktionen mit "now" bekommen die aktuelle Zeit in Millisekunden (Date.now()).
(function(){
var PW = window.PW;
var D = PW.data, G = D.G, T = D.T, Z = D.Z, A = D.A, ZI = D.ZI;
var WB = D.WB, RT = D.RT, BR = D.BR, LW = D.LW;
var HOUR = 3600000;
var W = PW.world, CELLS = W.cells, NB = W.nb, NEAR2 = W.near2, NC = CELLS.length;
var BLOOM = 24*HOUR, WILT = 6*HOUR, HUMUS_MAX = 5;

// Der Spielstand. Die Felder bis "t" sind das ursprüngliche Format von
// "pilzwald-v2" und dürfen nicht umbenannt werden. Neue Felder (ab "w")
// bekommen beim Laden Standardwerte, darum laden alte Spielstände weiter.
//  w  = Wissen            wb = Wissens-Gebäude       rd = fertige Forschungen (Nummern)
//  rc = laufende Forschung {i: Nummer, s: Start, d: Dauer in ms, w: bezahltes Wissen} oder null
//  fk = Weggabelungen je Ast (0 = offen, 1 = Weg A, 2 = Weg B)
//  lw = Lebensweise ("" = keine)   rs = Start der Runde   ab = Auto-Kauf an (1) oder aus (0)
//  kc = Käufe in dieser Runde (für die Käufe-Meilensteine)
//  cells = das Myzel-Feld: 37 Waben {p: Pilzart (-1 = leer), l: Stufe, b: gepflanzt um, h: Humus 0–5}
//          "own" ist ab jetzt nur noch die Summe der Stufen je Pilzart (wird aus cells berechnet).
function fresh(){
  return {n:0,tot:0,all:0,sk:0,ac:[],z:1,dp:0,own:[0,0,0,0,0,0,0,0,0,0,0,0,0],tr:[0,0,0,0,0,0],cl:0,t:Date.now(),
    w:0,wb:[0,0,0],rd:[],rc:null,fk:[0,0,0,0],lw:"",rs:Date.now(),ab:1,kc:0,cells:freshCells()};
}
function freshCells(){var a=[];for(var i=0;i<NC;i++)a.push({p:-1,l:0,b:0,h:0});return a;}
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
  // Myzel-Feld: laden, oder aus einem alten Spielstand die Pilze einpflanzen
  if(Array.isArray(o.cells)&&o.cells.length===NC){
    for(var c=0;c<NC;c++){
      var x=o.cells[c]||{},sp=(typeof x.p==="number"&&x.p>=0&&x.p<G.length&&ZI[x.p]===CELLS[c].z)?x.p:-1;
      var lv=sp>=0?Math.max(0,Math.floor(num(x.l))):0;if(!lv)sp=-1;
      s.cells[c]={p:sp,l:lv,b:sp>=0?(num(x.b)||Date.now()):0,h:Math.max(0,Math.min(HUMUS_MAX,Math.floor(num(x.h))))};
    }
  }else{
    s.cells=freshCells();
    var t0=Date.now();
    for(var g2=0;g2<G.length;g2++){
      if(!s.own[g2])continue;
      for(var c2=0;c2<NC;c2++)if(CELLS[c2].z===ZI[g2]&&s.cells[c2].p<0){s.cells[c2]={p:g2,l:s.own[g2],b:t0,h:0};break;}
    }
  }
  syncOwn();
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

// --- Das Myzel-Feld ---
// own[i] = Summe der Stufen aller Kolonien der Pilzart i
function syncOwn(){for(var i=0;i<G.length;i++)s.own[i]=0;for(var c=0;c<NC;c++){var e=s.cells[c];if(e.p>=0)s.own[e.p]+=e.l;}}
function planted(c){var e=s.cells[c];return e.p>=0&&e.l>0;}
function nbHas(c,sp){var n=NB[c];for(var k=0;k<n.length;k++){var x=s.cells[n[k]];if(x.p===sp&&x.l>0)return true;}return false;}
function zoneOpen(z){return s.z>z;}
// Alter einer Kolonie (neben einer Moorhexe vergeht die Zeit 1,5-mal so schnell)
function cellAge(c,now){var e=s.cells[c];if(e.p<0)return 0;var a=Math.max(0,now-e.b);return nbHas(c,8)?a*1.5:a;}
// Kraft durch das Alter: 1 in der Blüte, danach über 6 Std bis 0,5. Neben Mondmoos welkt nichts.
function ageFactor(c,now){
  if(nbHas(c,10))return 1;
  var a=cellAge(c,now);if(a<=BLOOM)return 1;
  return Math.max(0.5,1-0.5*(a-BLOOM)/WILT);
}
function canCompost(c,now){return planted(c)&&cellAge(c,now)>BLOOM;}
// Kolonien, die über Nachbarn mit Kolonie c verbunden sind (ohne c selbst)
function netSize(c){
  var seen={},stack=[c],n=0;seen[c]=1;
  while(stack.length){var x=stack.pop();NB[x].forEach(function(y){if(!seen[y]&&planted(y)){seen[y]=1;n++;stack.push(y);}});}
  return n;
}
function hasMondbaum(){for(var c=0;c<NC;c++)if(s.cells[c].p===12&&s.cells[c].l>0)return true;return false;}

// Rohproduktion jeder Kolonie (ohne die allgemeinen Faktoren).
// Mit detail=true gibt es zusätzlich je Feld eine Liste [Name, Faktor] für die Anzeige.
function fieldRaw(now,detail){
  now=now||Date.now();
  var ph=W.phase(now),mo=W.moon(now),mb=hasMondbaum();
  var v=new Array(NC),parts=detail?new Array(NC):null;
  for(var c=0;c<NC;c++){
    v[c]=0;if(!planted(c))continue;
    var e=s.cells[c],i=e.p,m=1,P=detail?[]:null;
    function f(name,x){if(x!==1){m*=x;if(P)P.push([name,x]);}}
    if(i<2&&has(0,0))f("Dichtere Sporen",3);
    if(has(0,1))f("Meilenstein",e.l>=100?8:e.l>=50?4:e.l>=25?2:1);
    if((ZI[i]===1&&has(2,1))||(ZI[i]===2&&has(2,2))||(ZI[i]===3&&has(2,3)))f("Zonenkunde",2);
    // Einflüsse der Nachbarn
    var aura=0,same=0,any=0;
    NB[c].forEach(function(n){
      var x=s.cells[n];if(x.p<0||!x.l)return;
      any++;if(x.p===i)same++;
      if(x.p===1)aura+=0.15;
      if(x.p===2)aura+=ph==="night"?0.5:0.25;
      if(x.p===11&&ph==="night")aura+=0.5;
      if(has(0,3)&&x.p!==i)aura+=0.10;
    });
    f("Nachbarn",1+aura);
    // eigene Regel der Pilzart
    if(i===0)f("Sporen-Haufen",1+0.10*same);
    if(i===3&&NB[c].length===6&&any===6)f("Ring geschlossen",3);
    if(i===4)f("Netz",1+0.05*netSize(c));
    if(i===6&&any===0)f("Einzelgänger",2);
    if(i===7)f(ph==="night"?"Nacht":ph==="day"?"Tag":"Dämmerung",ph==="night"?3:ph==="day"?0.5:1);
    if(i===8&&ph==="dusk")f("Dämmerung",3);
    if(i===9){var hu=0;NEAR2[c].forEach(function(n){if(s.cells[n].h>0)hu++;});f("Humus in der Nähe",1+0.2*hu);}
    if(i===10&&mo==="full")f("Vollmond",4);
    if(CELLS[c].z===3&&mb)f("Mondbaum",2);
    f("Humus",1+0.25*e.h);
    f("Alter",ageFactor(c,now));
    v[c]=e.l*G[i].p*m;
    if(P)parts[c]=P;
  }
  // Kristallmyzel: + die Hälfte des stärksten Nachbarn
  var add2=new Array(NC);
  for(var k=0;k<NC;k++){
    add2[k]=0;
    if(planted(k)&&s.cells[k].p===5){var best=0;NB[k].forEach(function(n){if(v[n]>best)best=v[n];});add2[k]=best*0.5;if(parts&&best>0)parts[k].push(["Spiegelt Nachbarn","+"+(best*0.5)]);}
  }
  for(var j=0;j<NC;j++)v[j]+=add2[j];
  return {v:v,parts:parts,ph:ph,mo:mo};
}
// Allgemeine Faktoren (gelten für das ganze Feld), ohne Lebensweise
function globalMult(now){
  var t=(1+0.25*s.tr[0])*(1+0.05*s.ac.length);
  if(has(0,2))t*=1+0.25*Math.log10(s.w+1);                     // Nährstoffkreislauf
  if(has(0,4))t*=1+0.01*tsum(s.own);                           // Großes Geflecht
  var rt=runTime(now);
  if(fork(0)===1&&rt<HOUR)t*=3;                                // Schneller Start
  if(fork(0)===2)t*=1+3*Math.min(1,rt/(6*HOUR));               // Langer Atem
  if(fork(1)===2)t*=2;                                         // Stilles Myzel
  if(fork(2)===2){var k=0;for(var j=0;j<G.length;j++)if(s.own[j])k++;t*=1+0.15*k;} // Dichtes Geflecht
  return t;
}
// Produktion pro Sekunde ohne Lebensweise
function prodBase(now){
  var r=fieldRaw(now),t=0;for(var c=0;c<NC;c++)t+=r.v[c];
  return t*globalMult(now);
}
// Faktor, mit dem die Rohproduktion zur echten Produktion wird (inkl. Lebensweise und Boni)
function outMult(now){return globalMult(now)*lw().auto*(buffOn("grow",now)?7:1);}
// Produktion der Pilze pro Sekunde (mit Lebensweise)
function ps(now){return prodBase(now)*lw().auto*(buffOn("grow",now)?7:1);}
// Für die Anzeige: Produktion jeder Kolonie und ihre Faktoren auf einmal
function fieldInfo(now){
  var r=fieldRaw(now,true),m=outMult(now),out=[],tot=0;
  for(var c=0;c<NC;c++){out.push(r.v[c]*m);tot+=r.v[c]*m;}
  return {out:out,parts:r.parts,total:tot,ph:r.ph,mo:r.mo};
}
// Was eine Pilzart i insgesamt pro Sekunde beiträgt
function genOut(i,now){var f=fieldInfo(now),t=0;for(var c=0;c<NC;c++)if(s.cells[c].p===i)t+=f.out[c];return t;}
// Faktor einer Pilzart (nur noch für ältere Aufrufe)
function genMult(i){return 1;}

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
// In die größte Kolonie der Pilzart i eine Stufe kaufen (für ältere Aufrufe)
function buyGen(i){var best=-1;for(var c=0;c<NC;c++)if(s.cells[c].p===i&&(best<0||s.cells[c].l>s.cells[best].l))best=c;return best>=0?buyCell(best):false;}
// Eine Stufe in Kolonie c kaufen
function buyCell(c){var e=s.cells[c];if(!planted(c))return false;var k=cost(e.p);if(s.n>=k){s.n-=k;e.l++;s.own[e.p]++;countBuy();return true;}return false;}
// Darf Pilzart i auf Feld c gepflanzt werden?
function canPlant(c,i){
  var e=s.cells[c];
  if(e.p>=0||i<0||i>=G.length||ZI[i]!==CELLS[c].z||!zoneOpen(CELLS[c].z))return false;
  if(i===12&&hasMondbaum())return false;                       // nur ein Mondbaum
  return true;
}
function plant(c,i,now){
  if(!canPlant(c,i))return false;var k=cost(i);if(s.n<k)return false;
  s.n-=k;s.cells[c]={p:i,l:1,b:now||Date.now(),h:s.cells[c].h};s.own[i]++;countBuy();return true;
}
// Kompostieren: 1 Std volle Produktion sofort, Feld bekommt Humus (neben Moorhexe doppelt)
function compostGain(c,now){
  var e=s.cells[c];if(!planted(c))return 0;
  var b=e.b;e.b=now;var f=fieldRaw(now).v[c]*outMult(now);e.b=b;return f*3600;
}
function compostHumus(c){return nbHas(c,8)?2:1;}
function compost(c,now){
  if(!canCompost(c,now))return null;
  var gain=compostGain(c,now),hx=compostHumus(c),e=s.cells[c];
  add(gain);
  s.cells[c]={p:-1,l:0,b:0,h:Math.min(HUMUS_MAX,e.h+hx)};
  syncOwn();
  return {n:gain,h:s.cells[c].h,dh:hx};
}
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
    for(var i=0;i<NC;i++){var e=s.cells[i];if(planted(i)&&e.p<max&&zoneOpen(ZI[e.p]))cand.push(["g",i,cost(e.p)]);}
    if(still){cand.push(["c",0,ccost()]);for(var k=0;k<WB.length;k++)if(wbVisible(k))cand.push(["w",k,wbCost(k)]);}
    for(var c=0;c<cand.length;c++){
      var x=cand[c];if(s.n<x[2])continue;
      var val;
      if(smart&&x[0]==="g"){var ce=s.cells[x[1]],b=prodBase(now);ce.l++;s.own[ce.p]++;var a=prodBase(now);ce.l--;s.own[ce.p]--;val=(a-b)/x[2];}
      else val=1/x[2];                                         // sonst: das Günstigste zuerst
      if(x[0]!=="g"&&smart)val=Infinity;                       // Hut und Wissen kauft das Netz immer gleich
      if(val>bestVal){bestVal=val;best=x;}
    }
    if(!best)break;
    if(best[0]==="g")buyCell(best[1]);else if(best[0]==="c")buyClick();else buyWB(best[1]);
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
  // Etappe 4: Kolonien weg, Humus bleibt
  for(var c=0;c<NC;c++)s.cells[c]={p:-1,l:0,b:0,h:s.cells[c].h};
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
  s.w=0;s.wb=[0,0,0];s.rd=[];s.rc=null;s.fk=[0,0,0,0];s.lw="";s.rs=now||Date.now();s.ab=1;s.kc=0;s.cells=freshCells();goldCount=0;buffs.grow=0;buffs.tap=0;gold.queue=0;gold.until=0;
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
    var f=Math.min(1,0.5+0.1*s.tr[3]);
    // In bis zu 48 Abschnitten rechnen, weil Tag/Nacht und Welken die Produktion ändern
    var steps=Math.max(1,Math.min(48,Math.ceil(away/600))),sum=0;
    for(var k=0;k<steps;k++)sum+=income(s.t+(k+0.5)*away*1000/steps);
    var inc=sum/steps;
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
// Mehrfach-Kauf. kind: "c" = Kolonie (i = Feld), "g" = Pilzart (größte Kolonie), "w" = Wissens-Gebäude
function spOf(kind,i){return kind==="c"?s.cells[i].p:i;}
// Preis eines einzelnen Stücks auf Stufe lv (genau wie beim Einzelkauf gerundet)
function unitPrice(kind,i,lv){
  return kind==="w"?Math.ceil(WB[i].c*Math.pow(1.15,lv)*(has(3,0)?0.8:1))
                   :Math.ceil(G[spOf(kind,i)].c*Math.pow(1.15,lv)*Math.pow(0.96,s.tr[2]));
}
function priceLv(kind,i){return kind==="w"?s.wb[i]:s.own[spOf(kind,i)];}   // Stufe, nach der sich der Preis richtet
function markLv(kind,i){return kind==="c"?s.cells[i].l:priceLv(kind,i);}   // Stufe für "Nächste"
// Preis für n Stück ab dem jetzigen Bestand
function priceN(kind,i,n){var o=priceLv(kind,i),t=0;for(var j=0;j<n;j++)t+=unitPrice(kind,i,o+j);return t;}
// Was ein Kauf in diesem Modus bedeuten würde: {n: Anzahl, c: Preis}
// mode: 1, 10, 25, "next" oder "max"
function bulkInfo(kind,i,mode){
  var o=priceLv(kind,i);
  if(mode==="max"){
    var n=0,c=0;
    while(n<1000){var p=unitPrice(kind,i,o+n);if(c+p>s.n)break;c+=p;n++;}
    if(n===0)return {n:1,c:unitPrice(kind,i,o)};
    return {n:n,c:c};
  }
  var m=markLv(kind,i),k=mode==="next"?nextMark(m)-m:mode;
  return {n:k,c:priceN(kind,i,k)};
}
// Kauft im gewählten Modus. Gibt die Anzahl der Käufe zurück.
function buyBulk(kind,i,mode){
  if(kind==="w"&&!wbVisible(i))return 0;
  if(kind==="c"&&!planted(i))return 0;
  var b=bulkInfo(kind,i,mode);
  if(s.n<b.c)return 0;
  var got=0;
  for(var j=0;j<b.n;j++){if(kind==="c"?buyCell(i):kind==="g"?buyGen(i):buyWB(i))got++;else break;}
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
  nextKM:nextKM, takeKmHits:takeKmHits, nextMark:nextMark, priceN:priceN, bulkInfo:bulkInfo, buyBulk:buyBulk,
  syncOwn:syncOwn, planted:planted, cellAge:cellAge, ageFactor:ageFactor, canCompost:canCompost, compost:compost, compostGain:compostGain, compostHumus:compostHumus,
  canPlant:canPlant, plant:plant, buyCell:buyCell, fieldRaw:fieldRaw, fieldInfo:fieldInfo, zoneOpen:zoneOpen, hasMondbaum:hasMondbaum,
  BLOOM:BLOOM, WILT:WILT, HUMUS_MAX:HUMUS_MAX
};
})();
