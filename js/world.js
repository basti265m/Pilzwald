// Pilzwald – die Welt: Aufbau des Myzel-Feldes (Waben), Tageszeit und Mondphase.
// Nur feste Geometrie und Zeitrechnung, kein Spielstand und keine Anzeige.
var PW = window.PW || (window.PW = {});
PW.world = (function(){
  // --- Das Feld: 37 Waben in Ringen um die Mitte (axiale Koordinaten q, r) ---
  // Ring 0 und 1 (7 Felder) = Waldboden, Ring 2 (12) = Höhle,
  // Ring 3 (18) = halb Moor, halb Mondwald.
  var R=3,cells=[],key={};
  for(var q=-R;q<=R;q++)for(var r=-R;r<=R;r++){
    var t=-q-r,d=Math.max(Math.abs(q),Math.abs(r),Math.abs(t));
    if(d>R)continue;
    var x=Math.sqrt(3)*(q+r/2),y=1.5*r;
    cells.push({q:q,r:r,d:d,x:x,y:y,a:Math.atan2(y,x)});
  }
  // Reihenfolge: von innen nach außen, im Ring im Uhrzeigersinn
  cells.sort(function(a,b){return a.d-b.d||a.a-b.a;});
  var ring3=[];
  cells.forEach(function(c,i){
    key[c.q+","+c.r]=i;
    c.z=c.d<=1?0:c.d===2?1:-1;
    if(c.d===3)ring3.push(i);
  });
  // Außenring: obere Hälfte (y < 0) Mondwald, untere Hälfte Moor
  ring3.sort(function(a,b){return cells[a].a-cells[b].a;});
  ring3.forEach(function(i,k){cells[i].z=k<9?3:2;});

  var DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  var nb=cells.map(function(c){
    var out=[];DIRS.forEach(function(v){var j=key[(c.q+v[0])+","+(c.r+v[1])];if(j!==undefined)out.push(j);});return out;
  });
  function dist(a,b){var A=cells[a],B=cells[b];return Math.max(Math.abs(A.q-B.q),Math.abs(A.r-B.r),Math.abs((-A.q-A.r)-(-B.q-B.r)));}
  // Felder im Abstand 1 bis 2 (für den Waldgeist)
  var near2=cells.map(function(c,i){var out=[];for(var j=0;j<cells.length;j++)if(j!==i&&dist(i,j)<=2)out.push(j);return out;});

  // --- Tageszeit nach der Uhr des Handys ---
  // Tag 7–19 Uhr, Dämmerung 5–7 und 19–21 Uhr, Nacht 21–5 Uhr
  function phase(now){
    var h=new Date(now||Date.now()).getHours();
    if(h>=7&&h<19)return "day";
    if((h>=5&&h<7)||(h>=19&&h<21))return "dusk";
    return "night";
  }
  var PHASE_NAME={day:"Tag",dusk:"Dämmerung",night:"Nacht"};

  // --- Mondphase (echter Mond, auf etwa einen halben Tag genau) ---
  var SYN=29.530588853,NEW0=Date.UTC(2000,0,6,18,14);
  function moonAge(now){var d=((now||Date.now())-NEW0)/86400000;return ((d%SYN)+SYN)%SYN;}
  // "full" (3 Tage um Vollmond), "new" (3 Tage um Neumond), "wax" (zunehmend), "wane" (abnehmend)
  function moon(now){
    var a=moonAge(now);
    if(Math.abs(a-SYN/2)<=1.5)return "full";
    if(a<1.5||a>SYN-1.5)return "new";
    return a<SYN/2?"wax":"wane";
  }
  var MOON_NAME={full:"Vollmond",new:"Neumond",wax:"zunehmender Mond",wane:"abnehmender Mond"};

  return {cells:cells,nb:nb,near2:near2,dist:dist,phase:phase,PHASE_NAME:PHASE_NAME,moon:moon,moonAge:moonAge,MOON_NAME:MOON_NAME};
})();
