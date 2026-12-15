// Pilzwald – Spieldaten (Pilze, Zonen, Bonus-Baum, Erfolge).
// Hier stehen nur feste Werte, keine Logik und keine Anzeige.
var PW = window.PW || (window.PW = {});

PW.data = {
  // Pilze und Fäden: n = Name, d = Beschreibung, c = Grundpreis, p = Produktion pro Sekunde
  G: [
    {n:"Sporenwolke",d:"Winzige Sporen treiben durch die Dunkelheit",c:15,p:0.2},
    {n:"Myzelfaden",d:"Feine Fäden suchen nach Nährstoffen",c:100,p:1.5},
    {n:"Leuchtpilz",d:"Sein Licht lockt Waldtiere an",c:1100,p:10},
    {n:"Hexenring",d:"Ein Pilzring, der sich selbst vermehrt",c:12000,p:75},
    {n:"Lernendes Netz",d:"Das Geflecht beginnt zu denken",c:130000,p:550},
    {n:"Kristallmyzel",d:"Wächst in funkelnden Adern",c:1.5e6,p:4200},
    {n:"Tiefenflüsterer",d:"Er spricht mit dem Gestein",c:1.8e7,p:32000},
    {n:"Irrlichtpilz",d:"Tanzt über dem Moorwasser",c:2.2e8,p:250000},
    {n:"Moorhexe",d:"Braut Nährstoffe aus Nebel",c:2.6e9,p:2e6},
    {n:"Waldgeist",d:"Ein uraltes Bewusstsein unter den Wurzeln",c:3.2e10,p:1.6e7},
    {n:"Mondmoos",d:"Es trinkt das silberne Licht",c:5e11,p:1.3e8},
    {n:"Silberpilz",d:"Sein Hut spiegelt den Nachthimmel",c:6e12,p:1e9},
    {n:"Mondbaum",d:"Seine Wurzeln reichen bis zum Waldgeist",c:7.5e13,p:8e9}
  ],

  // Regel jeder Pilzart auf dem Myzel-Feld (gleiche Reihenfolge wie G)
  R: [
    "+10 % für jede benachbarte Sporenwolke",
    "Gibt allen Nachbarn +15 %",
    "Gibt allen Nachbarn +25 %, nachts +50 %",
    "×3, wenn alle 6 Nachbarfelder bepflanzt sind",
    "+5 % für jede Kolonie, mit der es über Nachbarn verbunden ist",
    "Bekommt zusätzlich die Hälfte seines stärksten Nachbarn",
    "×2, wenn kein Nachbarfeld bepflanzt ist",
    "Nachts ×3, am Tag nur ×0,5",
    "In der Dämmerung ×3. Nachbarn welken 1,5-mal so schnell, geben beim Kompostieren aber doppelt Humus",
    "+20 % für jedes Humusfeld in bis zu 2 Feldern Abstand",
    "Bei Vollmond ×4. Nachbarn welken nicht",
    "Gibt allen Nachbarn nachts +50 %",
    "Alle Kolonien im Mondwald ×2. Nur einer pro Feld"
  ],

  // Zu welcher Zone (Index in Z) gehört welcher Pilz aus G?
  ZI: [0,0,0,0,1,1,1,2,2,2,3,3,3],

  // Zahlen-Kürzel für große Zahlen
  U: ["","Tsd","Mio","Mrd","Bio","Brd"],

  // Zonen: n = Name, c = Preis zum Freischalten, t = Meldung beim Freischalten
  Z: [
    {n:"Waldboden"},
    {n:"Höhle",c:25000,t:"Eine dunkle Höhle öffnet sich"},
    {n:"Moor",c:2e7,t:"Nebel zieht über ein stilles Moor"},
    {n:"Mondwald",c:3e11,t:"Silbernes Licht fällt durch die Baumkronen"}
  ],

  // Bonus-Baum (kostet Tiefenpunkte): m = höchste Stufe
  T: [
    {n:"Schnelleres Wachstum",d:"+25 % Produktion je Stufe",m:25},
    {n:"Starker Hut",d:"+50 % Tipp-Kraft je Stufe",m:20},
    {n:"Sparsames Myzel",d:"4 % günstigere Upgrades je Stufe",m:15},
    {n:"Traumschlaf",d:"+10 % Offline-Ertrag je Stufe, bis 100 %",m:5},
    {n:"Tiefe Wurzeln",d:"+10 % Tiefenpunkte je Stufe",m:10},
    {n:"Frühstart",d:"Nach dem Sinken: +500 Nährstoffe je Stufe",m:10}
  ],

  // Erfolge: f(s, sum) prüft den Spielstand s (sum = Summe einer Liste)
  A: [
    {n:"Erster Keim",d:"Sammle insgesamt 100 Nährstoffe",f:function(s){return s.all>=100;}},
    {n:"Dichter Teppich",d:"Sammle insgesamt 100 Tsd Nährstoffe",f:function(s){return s.all>=1e5;}},
    {n:"Pilzgarten",d:"Besitze 25 Pilze und Fäden",f:function(s,sum){return sum(s.own)>=25;}},
    {n:"Höhlenforscher",d:"Öffne die Höhle",f:function(s){return s.z>=2;}},
    {n:"Moorwanderer",d:"Öffne das Moor",f:function(s){return s.z>=3;}},
    {n:"Mondlicht",d:"Öffne den Mondwald",f:function(s){return s.z>=4;}},
    {n:"Erster Abstieg",d:"Sinke einmal in die Tiefe",f:function(s){return s.sk>=1;}},
    {n:"Tiefenmeister",d:"Sinke fünfmal in die Tiefe",f:function(s){return s.sk>=5;}},
    {n:"Wurzelkenner",d:"Kaufe 10 Stufen im Bonus-Baum",f:function(s,sum){return sum(s.tr)>=10;}},
    {n:"Gewaltiges Geflecht",d:"Sammle insgesamt 1 Bio Nährstoffe",f:function(s){return s.all>=1e12;}}
  ]
};

// ---------------------------------------------------------------
// Etappe 2: Wissen, Forschung, Weggabelungen, Lebensweisen
// ---------------------------------------------------------------

// Wissens-Gebäude (kosten Nährstoffe, Preis ×1,15 je Kauf).
// a = ab wie vielen fertigen Forschungen sichtbar
PW.data.WB = [
  {n:"Wurzelbibliothek",d:"Alte Wurzeln speichern, was der Wald erlebt",c:200,p:0.2,a:0},
  {n:"Lauschender Kreis",d:"Pilze lauschen gemeinsam in die Stille",c:30000,p:3,a:0},
  {n:"Uraltes Archiv",d:"Erinnerungen aus tausend Wintern",c:2e7,p:50,a:8}
];

// Kosten und Dauer der Forschung je Stufe (w = Wissen, m = Minuten)
PW.data.RT = [{w:30,m:2},{w:250,m:12},{w:2500,m:45},{w:25000,m:150},{w:250000,m:360}];

// Forschungsbaum: 4 Äste mit je 5 Forschungen und einer Weggabelung.
// Die Nummer einer Forschung ist Ast*5 + Stufe (0 bis 19).
// Die Weggabelung eines Astes geht auf, wenn Stufe 2 erforscht ist.
// Die Wirkungen stehen in game.js.
PW.data.BR = [
  {n:"Wachstum",r:[
    {n:"Dichtere Sporen",d:"Sporenwolke und Myzelfaden ×3"},
    {n:"Tiefere Fäden",d:"Meilensteine: jede Kolonie ×2 ab Stufe 25, ×4 ab 50, ×8 ab 100"},
    {n:"Nährstoffkreislauf",d:"Gespartes Wissen stärkt den Wald: +25 % Produktion bei 10 Wissen, +50 % bei 100, +75 % bei 1.000 usw."},
    {n:"Pilzsymbiose",d:"Benachbarte Kolonien verschiedener Arten geben sich je +10 %"},
    {n:"Großes Geflecht",d:"+1 % Produktion für jeden Pilz, den du besitzt"}
   ],
   f:[{n:"Schneller Start",d:"In der ersten Stunde einer Runde Produktion ×3"},
      {n:"Langer Atem",d:"Produktion wächst mit der Rundenzeit: von ×1 auf ×4 nach 6 Stunden"}]},
  {n:"Automatik",r:[
    {n:"Fleißige Sporen",d:"Auto-Kauf: Sporenwolke- und Myzelfaden-Kolonien wachsen von selbst"},
    {n:"Wachsende Ringe",d:"Auto-Kauf für alle Kolonien bis zum Hexenring"},
    {n:"Selbstwachsender Wald",d:"Auto-Kauf für alle Kolonien auf dem Feld"},
    {n:"Auto-Tippen",d:"Der Pilz tippt sich 2-mal pro Sekunde selbst an"},
    {n:"Schlaues Netz",d:"Auto-Kauf nimmt immer das beste Angebot und öffnet Zonen selbst"}
   ],
   f:[{n:"Kräftiger Hut",d:"Tippen ×3, der Pilz tippt selbst 3-mal pro Sekunde"},
      {n:"Stilles Myzel",d:"Pilze ×2, kauft selbst Hut-Upgrade und Wissens-Gebäude"}]},
  {n:"Erkundung",r:[
    {n:"Wegweiser",d:"Zonen 25 % billiger"},
    {n:"Höhlenkunde",d:"Höhlen-Pilze ×2"},
    {n:"Moorkunde",d:"Moor-Pilze ×2"},
    {n:"Mondkunde",d:"Mondwald-Pilze ×2"},
    {n:"Pfadfinder",d:"Zonen nochmal 25 % billiger, nach dem Sinken ist die Höhle sofort offen"}
   ],
   f:[{n:"Goldener Griff",d:"Jeder 10. eigene Tipp bringt 10 Sekunden Produktion obendrauf"},
      {n:"Dichtes Geflecht",d:"Produktion +15 % für jede Pilzart, die du hast"}]},
  {n:"Wissen",r:[
    {n:"Kluge Baumeister",d:"Wissens-Gebäude 20 % billiger"},
    {n:"Mehr Wissen",d:"Wissen ×1,5"},
    {n:"Schnelles Denken",d:"Forschung 25 % schneller"},
    {n:"Weitblick",d:"Offline-Ertrag bis 16 statt 8 Stunden"},
    {n:"Meisterdenker",d:"Wissen ×2 und Forschung 25 % schneller"}
   ],
   f:[{n:"Schneller Forscher",d:"Forschung 1,5-mal so schnell, aber 30 % weniger Wissen"},
      {n:"Tiefer Denker",d:"Wissen ×2, aber Forschung 30 % langsamer"}]}
];

// Lebensweisen: Wahl beim Sinken, gilt die ganze Runde.
// tap = Faktor fürs Tippen, auto = Faktor für die Produktion der Pilze,
// wis = Faktor fürs Wissen, tp = Anteil der Produktion, den jeder Tipp zusätzlich bringt.
// u(s) = freigeschaltet? Neue Lebensweisen einfach hier anhängen.
PW.data.LW = [
  {id:"leuchtend",n:"Leuchtend",d:"Tippen ×5, jeder Tipp bringt zusätzlich 5 % der Produktion. Pilze ×0,5",tap:5,auto:0.5,wis:1,tp:0.05,u:function(s){return true;}},
  {id:"wuchernd",n:"Wuchernd",d:"Pilze ×3, Tippen ×0,2",tap:0.2,auto:3,wis:1,tp:0,u:function(s){return true;}},
  {id:"lauschend",n:"Lauschend",d:"Wissen ×4, Pilze und Tippen ×0,6",tap:0.6,auto:0.6,wis:4,tp:0,u:function(s){return true;}}
];
