// Pilzwald – Spiellogik.
// Hier wird gerechnet: Preise, Produktion, Kaufen, Sinken, Erfolge.
// Keine Anzeige (kein DOM) und kein Speichern.
(function(){
var PW = window.PW;
var D = PW.data, G = D.G, T = D.T, Z = D.Z, A = D.A;

// Der Spielstand. Die Reihenfolge und Namen der Felder sind das Speicherformat
// von "pilzwald-v2" und dürfen nicht geändert werden.
function fresh(){
  return {n:0,tot:0,all:0,sk:0,ac:[],z:1,dp:0,own:[0,0,0,0,0,0,0,0,0,0,0,0,0],tr:[0,0,0,0,0,0],cl:0,t:Date.now()};
}
var s = fresh();

// Übernimmt einen gespeicherten Stand o in s (genau wie früher beim Laden).
// Gibt false zurück, wenn o kein gültiger Spielstand ist.
function applyObject(o){
  if(!(o && typeof o.n === "number")) return false;
  s.n=o.n;s.tot=o.tot||0;s.all=o.all||o.tot||0;s.sk=o.sk||0;s.ac=o.ac||[];s.z=o.z||1;s.dp=o.dp||0;s.cl=o.cl||0;
  for(var i=0;i<G.length;i++)s.own[i]=(o.own&&o.own[i])||0;
  for(var j=0;j<T.length;j++)s.tr[j]=(o.tr&&o.tr[j])||0;
  s.t=o.t||Date.now();
  return true;
}

function tsum(a){var t=0;for(var i=0;i<a.length;i++)t+=a[i];return t;}

function cost(i){return Math.ceil(G[i].c*Math.pow(1.15,s.own[i])*Math.pow(0.96,s.tr[2]));}
function ps(){var t=0;for(var i=0;i<G.length;i++)t+=s.own[i]*G[i].p;return t*(1+0.25*s.tr[0])*(1+0.05*s.ac.length);}
function cp(){return Math.pow(2,s.cl)*(1+0.5*s.tr[1]);}
function ccost(){return Math.ceil(50*Math.pow(4,s.cl)*Math.pow(0.96,s.tr[2]));}
function dpGain(){return Math.floor(Math.sqrt(s.tot/1e6)*(1+0.1*s.tr[4]));}
function add(x){s.n+=x;s.tot+=x;s.all+=x;}

// Kauf-Aktionen: geben true zurück, wenn gekauft wurde.
function buyClick(){var c=ccost();if(s.n>=c){s.n-=c;s.cl++;return true;}return false;}
function buyGen(i){var c=cost(i);if(s.n>=c){s.n-=c;s.own[i]++;return true;}return false;}
function buyZone(k){if(s.z===k&&s.n>=Z[k].c){s.n-=Z[k].c;s.z++;return true;}return false;}
function buyTrait(j){var lv=s.tr[j];if(lv<T[j].m&&s.dp>=lv+1){s.dp-=lv+1;s.tr[j]++;return true;}return false;}

// In die Tiefe sinken (Prestige). Gibt die neuen Tiefenpunkte zurück.
function sink(){
  var g=dpGain();
  s.sk++;s.dp+=g;s.n=500*s.tr[5];s.tot=0;s.cl=0;s.z=1;for(var i=0;i<s.own.length;i++)s.own[i]=0;
  return g;
}

// Alles auf Anfang (Knopf "Neu anfangen").
function resetAll(){
  s.n=0;s.tot=0;s.all=0;s.sk=0;s.ac=[];s.z=1;s.dp=0;s.tr=[0,0,0,0,0,0];s.cl=0;s.own=[0,0,0,0,0,0,0,0,0,0,0,0,0];
}

// Prüft Erfolge und gibt die neu erreichten zurück (für die Meldung).
function checkAch(){
  var neu=[];
  A.forEach(function(a,i){if(s.ac.indexOf(i)<0&&a.f(s,tsum)){s.ac.push(i);neu.push(a);}});
  return neu;
}

// Ertrag während der Abwesenheit (höchstens 8 Stunden). 0 = nichts.
function offlineGain(now){
  var away=Math.min((now-s.t)/1000,28800);
  if(away>30&&ps()>0){var gn=ps()*away*Math.min(1,0.5+0.1*s.tr[3]);add(gn);return gn;}
  return 0;
}

PW.game = {
  s:s, fresh:fresh, applyObject:applyObject, tsum:tsum,
  cost:cost, ps:ps, cp:cp, ccost:ccost, dpGain:dpGain, add:add,
  buyClick:buyClick, buyGen:buyGen, buyZone:buyZone, buyTrait:buyTrait,
  sink:sink, resetAll:resetAll, checkAch:checkAch, offlineGain:offlineGain
};
})();
