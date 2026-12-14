# Pilzwald

Ein kleines Idle-Spiel: ein dunkler, mystischer Pilzwald mit leuchtenden Pilzen.
Läuft als installierbare Web-App (offline spielbar), gedacht fürs Handy.

## Aufbau
- `index.html` – Grundgerüst der Seite
- `style.css` – Aussehen
- `js/data.js` – Spieldaten (Pilze, Zonen, Bonus-Baum, Erfolge)
- `js/game.js` – Spiellogik
- `js/storage.js` – Speichern, Laden, Export/Import
- `js/ui.js` – Anzeige und Knöpfe
- `js/main.js` – Start und Spieltakt
- `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/` – Web-App und Offline-Modus

## Spielstand
Liegt im Browser (localStorage) unter dem Schlüssel `pilzwald-v2`.
Der Schlüssel darf nur geändert werden, wenn der alte Spielstand übernommen wird.
