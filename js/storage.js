// Pilzwald – Speichern, Laden, Export und Import.
// WICHTIG: Der Schlüssel "pilzwald-v2" darf nur geändert werden, wenn der alte
// Spielstand dabei übernommen wird.
(function(){
var PW = window.PW, game = PW.game;
var KEY = "pilzwald-v2";
var PREFIX = "PILZWALD:";

function load(){
  try{var r=localStorage.getItem(KEY);if(r){game.applyObject(JSON.parse(r));}}catch(e){}
}

function save(){
  game.s.t=Date.now();
  try{localStorage.setItem(KEY,JSON.stringify(game.s));}catch(e){}
}

// Spielstand als Text: "PILZWALD:" + Base64 des gespeicherten JSON.
function exportCode(){
  save();
  var json=JSON.stringify(game.s);
  return PREFIX+btoa(unescape(encodeURIComponent(json)));
}

// Liest einen Export-Text (oder rohes JSON) und gibt das Objekt zurück,
// oder null, wenn der Text kein gültiger Spielstand ist.
function parseCode(text){
  var t=String(text||"").replace(/\s+/g,"");
  if(!t)return null;
  try{
    var json;
    if(t.charAt(0)==="{"){json=t;}
    else{
      if(t.indexOf(PREFIX)===0)t=t.slice(PREFIX.length);
      json=decodeURIComponent(escape(atob(t)));
    }
    var o=JSON.parse(json);
    if(o&&typeof o.n==="number"&&isFinite(o.n))return o;
  }catch(e){}
  return null;
}

// Übernimmt einen Export-Text in das laufende Spiel und speichert sofort.
function importCode(text){
  var o=parseCode(text);
  if(!o||!game.applyObject(o))return false;
  save();
  return true;
}

PW.storage = {KEY:KEY, load:load, save:save, exportCode:exportCode, parseCode:parseCode, importCode:importCode};
})();
