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
