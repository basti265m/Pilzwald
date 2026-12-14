// Pilzwald – kleine Bilder (SVG) für Pilze, Wissens-Gebäude, Zonen und Reiter.
// Nur Aussehen, keine Logik. "currentColor" ist die Akzentfarbe der Zone.
var PW = window.PW || (window.PW = {});
(function(){
function svg(body,vb){return '<svg viewBox="'+(vb||"0 0 48 48")+'" aria-hidden="true">'+body+'</svg>';}
var cap='fill="currentColor"', stem='fill="#d9ccb4"', dot='fill="#eafffa"';

PW.icons = {
  // Pilzarten (gleiche Reihenfolge wie PW.data.G)
  gen: [
    // Sporenwolke
    svg('<circle cx="16" cy="20" r="4" '+cap+' opacity=".9"/><circle cx="28" cy="14" r="3" '+cap+' opacity=".7"/><circle cx="32" cy="28" r="5" '+cap+'/><circle cx="20" cy="32" r="3" '+cap+' opacity=".6"/><circle cx="38" cy="18" r="2" '+cap+' opacity=".5"/><circle cx="11" cy="30" r="2" '+cap+' opacity=".5"/>'),
    // Myzelfaden
    svg('<path d="M6 36c8-2 10-10 18-12s12 4 18-4M18 28c-2-6 2-12 0-18M30 24c4 4 2 10 6 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="42" cy="20" r="2.5" '+cap+'/><circle cx="18" cy="10" r="2.5" '+cap+'/><circle cx="36" cy="38" r="2.5" '+cap+'/>'),
    // Leuchtpilz
    svg('<circle cx="24" cy="22" r="17" '+cap+' opacity=".18"/><rect x="20" y="24" width="8" height="16" rx="4" '+stem+'/><path d="M8 26c0-10 7-16 16-16s16 6 16 16z" '+cap+'/><circle cx="18" cy="18" r="2.4" '+dot+'/><circle cx="28" cy="15" r="1.8" '+dot+'/>'),
    // Hexenring
    svg('<ellipse cx="24" cy="30" rx="17" ry="7" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="2"/>'+
      [[8,29],[16,24],[27,23],[37,26],[40,32],[31,37],[18,37],[9,34]].map(function(p){return '<rect x="'+(p[0]-1)+'" y="'+(p[1]-1)+'" width="2.4" height="5" rx="1.2" '+stem+'/><path d="M'+(p[0]-4)+' '+(p[1]+0.5)+'c0-3 2-5 4.2-5s4.2 2 4.2 5z" '+cap+'/>';}).join('')),
    // Lernendes Netz
    svg('<path d="M10 14L24 24L38 12M24 24L14 36M24 24L36 36M10 14L14 36M38 12L36 36" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="2"/><circle cx="24" cy="24" r="4.5" '+cap+'/><circle cx="10" cy="14" r="3" '+cap+'/><circle cx="38" cy="12" r="3" '+cap+'/><circle cx="14" cy="36" r="3" '+cap+'/><circle cx="36" cy="36" r="3" '+cap+'/>'),
    // Kristallmyzel
    svg('<path d="M14 40l-4-14 6-14 6 14z" '+cap+' opacity=".75"/><path d="M26 40l-3-20 6-12 6 12-3 20z" '+cap+'/><path d="M36 40l-1-10 4-6 4 6-2 10z" '+cap+' opacity=".6"/><path d="M27 20l2-12" stroke="#eafffa" stroke-width="1.4" opacity=".7"/>'),
    // Tiefenflüsterer
    svg('<rect x="13" y="24" width="7" height="15" rx="3.5" '+stem+'/><path d="M4 26c0-8 6-13 12.5-13S29 18 29 26z" '+cap+'/><path d="M33 16c3 3 3 9 0 12M38 12c5 5 5 15 0 20M43 8c7 7 7 21 0 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".7"/>'),
    // Irrlichtpilz
    svg('<path d="M24 6c6 8 10 13 10 20a10 10 0 0 1-20 0c0-5 3-8 5-12 1 4 3 6 5 6-2-5-1-10 0-14z" '+cap+'/><circle cx="24" cy="28" r="4" '+dot+' opacity=".85"/><circle cx="10" cy="14" r="2" '+cap+' opacity=".6"/><circle cx="39" cy="10" r="1.6" '+cap+' opacity=".5"/>'),
    // Moorhexe
    svg('<rect x="20" y="28" width="8" height="13" rx="4" '+stem+'/><path d="M8 30c4-1 8-2 11-8l7-16 4 15c2 5 6 7 10 9z" '+cap+'/><circle cx="22" cy="23" r="1.8" '+dot+'/><circle cx="28" cy="18" r="1.4" '+dot+'/><path d="M30 8c3 0 5 2 5 4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>'),
    // Waldgeist
    svg('<path d="M12 42V22a12 12 0 0 1 24 0v20l-4-3-4 3-4-3-4 3-4-3z" '+cap+' opacity=".85"/><ellipse cx="19.5" cy="22" rx="2.4" ry="3.4" fill="#050d0c"/><ellipse cx="28.5" cy="22" rx="2.4" ry="3.4" fill="#050d0c"/><path d="M8 10l3 4M40 10l-3 4M24 4v4" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".6"/>'),
    // Mondmoos
    svg('<path d="M30 6a10 10 0 1 0 8 15 8 8 0 1 1-8-15z" '+cap+'/><path d="M4 42c2-6 6-6 8-3 2-5 7-5 9-1 2-5 8-5 10 0 2-4 7-4 9 0 2-2 4-1 4 4z" '+cap+' opacity=".55"/>'),
    // Silberpilz
    svg('<rect x="20" y="24" width="8" height="16" rx="4" '+stem+'/><path d="M6 26c0-10 8-17 18-17s18 7 18 17z" '+cap+'/><path d="M16 16l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM30 13l.8 1.6 1.6.8-1.6.8-.8 1.6-.8-1.6-1.6-.8 1.6-.8zM34 21l.7 1.4 1.4.7-1.4.7-.7 1.4-.7-1.4-1.4-.7 1.4-.7z" fill="#050d0c" opacity=".6"/>'),
    // Mondbaum
    svg('<circle cx="36" cy="10" r="5" '+cap+'/><path d="M22 42c1-6 1-12 0-16M22 30c-4-2-7-2-10 1M22 27c4-3 8-3 11 0" stroke="#d9ccb4" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="14" cy="22" r="7" '+cap+' opacity=".55"/><circle cx="24" cy="16" r="9" '+cap+' opacity=".7"/><circle cx="32" cy="24" r="6" '+cap+' opacity=".5"/>')
  ],
  // Wissens-Gebäude (gleiche Reihenfolge wie PW.data.WB)
  wb: [
    // Wurzelbibliothek
    svg('<path d="M8 12c6-2 11-1 16 3 5-4 10-5 16-3v22c-6-2-11-1-16 3-5-4-10-5-16-3z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 15v22" stroke="currentColor" stroke-width="2"/><path d="M14 38c-2 3-5 4-8 4M34 38c2 3 5 4 8 4M24 37v6" stroke="#d9ccb4" stroke-width="2" stroke-linecap="round" fill="none"/>'),
    // Lauschender Kreis
    svg('<circle cx="24" cy="24" r="4" '+cap+'/><circle cx="24" cy="24" r="10" fill="none" stroke="currentColor" stroke-width="2" opacity=".7"/><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4" opacity=".45"/>'),
    // Uraltes Archiv
    svg('<rect x="10" y="10" width="28" height="30" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15 18h18M15 24h18M15 30h12" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".7"/><circle cx="36" cy="36" r="6" '+cap+'/>')
  ],
  // Hut-Upgrade
  hut: svg('<rect x="20" y="24" width="8" height="16" rx="4" '+stem+'/><path d="M6 26c0-10 8-17 18-17s18 7 18 17z" '+cap+'/><path d="M24 22V8M18 14l6-6 6 6" stroke="#050d0c" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>'),
  // Zonen (gleiche Reihenfolge wie PW.data.Z)
  zone: [
    svg('<path d="M4 38c4-8 10-8 14-3 4-7 12-7 16 0 3-4 8-4 10 3z" '+cap+'/><rect x="21" y="20" width="5" height="12" rx="2.5" '+stem+'/><path d="M15 22c0-6 4-9 9-9s9 3 9 9z" '+cap+'/>'),
    svg('<path d="M4 42V22C4 12 13 6 24 6s20 6 20 16v20h-9V28a11 11 0 0 0-22 0v14z" '+cap+' opacity=".8"/><path d="M20 42l2-8 2 3 2-5 2 10z" '+cap+'/>'),
    svg('<path d="M4 34h40M8 40h32" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity=".6"/><path d="M6 24c6-4 12 4 18 0s12 4 18 0" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".45"/><circle cx="30" cy="14" r="4" '+cap+'/>'),
    svg('<path d="M28 6a12 12 0 1 0 12 18 10 10 0 1 1-12-18z" '+cap+'/><path d="M8 42l4-12 4 12zM14 42l5-16 5 16z" '+cap+' opacity=".55"/>')
  ],
  // Lebensweisen (nach id)
  lw: {
    leuchtend: svg('<circle cx="24" cy="24" r="8" '+cap+'/><path d="M24 4v7M24 37v7M4 24h7M37 24h7M10 10l5 5M33 33l5 5M38 10l-5 5M15 33l-5 5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'),
    wuchernd: svg('<path d="M24 44V22M24 30c-8 0-12-6-12-12 8 0 12 5 12 12zM24 24c0-9 5-14 14-14 0 9-5 14-14 14z" '+cap+'/><path d="M8 44h32" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>'),
    lauschend: svg('<path d="M16 20a10 10 0 0 1 20 0c0 7-6 8-6 15a5 5 0 0 1-10 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M22 20a4 4 0 0 1 8 0c0 3-3 4-3 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M40 14c3 4 3 10 0 14M8 14c-3 4-3 10 0 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".55"/>')
  },
  // Bonus-Baum (gleiche Reihenfolge wie PW.data.T)
  tr: [
    svg('<path d="M24 42V24M24 28c-7 0-11-5-11-11 7 0 11 4 11 11zM24 24c0-7 4-12 12-12 0 8-4 12-12 12z" '+cap+'/><path d="M34 34l6-6 6 6M40 28v14" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>'),
    svg('<rect x="20" y="24" width="8" height="16" rx="4" '+stem+'/><path d="M6 26c0-10 8-17 18-17s18 7 18 17z" '+cap+'/><path d="M34 4l-4 8h5l-4 8" stroke="#eafffa" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
    svg('<circle cx="24" cy="26" r="14" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M24 18v16M19 22h7a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h7" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M38 8l-6 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>'),
    svg('<path d="M30 6a14 14 0 1 0 12 20 12 12 0 1 1-12-20z" '+cap+'/><path d="M10 10h6l-6 6h6M18 4h4l-4 4h4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>'),
    svg('<path d="M24 4v14M24 18c-6 6-10 10-16 12M24 18c6 6 10 10 16 12M24 18v24M24 30c-4 4-8 6-12 12M24 30c4 4 8 6 12 12" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/>'),
    svg('<path d="M24 6l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" '+cap+'/>')
  ],
  // Erfolg (Stern) und Weggabelung
  star: svg('<path d="M24 5l5.6 12.4L43 19l-10 9.2L35.8 42 24 35.2 12.2 42 15 28.2 5 19l13.4-1.6z" '+cap+'/>'),
  fork: svg('<path d="M24 44V26M24 26L12 10M24 26l12-16M8 12l4-2 1 5M40 12l-4-2-1 5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  // Reiter
  tab: {
    wald: svg('<rect x="10" y="12" width="4" height="9" rx="2" fill="currentColor"/><path d="M3 13c0-5 4-9 9-9s9 4 9 9z" fill="currentColor"/>','0 0 24 24'),
    forschung: svg('<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7.5 15h9" stroke="currentColor" stroke-width="2"/>','0 0 24 24'),
    tiefe: svg('<path d="M12 12m-2 0a2 2 0 1 0 4 0a4 4 0 1 0-8 0a6 6 0 1 0 12 0a8 8 0 1 0-16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>','0 0 24 24'),
    mehr: svg('<circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/>','0 0 24 24')
  }
};
})();
