(function(){
'use strict';
var root=document.documentElement,current={};
function rgb(hex){var h=String(hex||'').replace('#','');if(!/^[0-9a-f]{6}$/i.test(h))return '';return parseInt(h.slice(0,2),16)+','+parseInt(h.slice(2,4),16)+','+parseInt(h.slice(4,6),16);}
function apply(data){
  Object.keys(data||{}).forEach(function(k){current[k]=data[k];});
  var palette=current.customPalette&&typeof current.customPalette==='object'?current.customPalette:{};
  var a=rgb(palette.accent),b=rgb(palette.accent2);
  if(a)root.style.setProperty('--accent-rgb',a);else root.style.removeProperty('--accent-rgb');
  if(b)root.style.setProperty('--accent2-rgb',b);else root.style.removeProperty('--accent2-rgb');
  var p=current.accessibilityPrefs||{},ui=current.uiPreferences||{};
  root.setAttribute('data-text-size',['small','normal','large'].indexOf(p.textSize)>=0?p.textSize:'normal');
  root.setAttribute('data-density',['compact','comfortable','spacious'].indexOf(p.density||ui.density)>=0?(p.density||ui.density):'comfortable');
  root.setAttribute('data-ui-radius',['sharp','soft','round'].indexOf(ui.radius)>=0?ui.radius:'soft');
  root.setAttribute('data-ui-surface',ui.surface==='glass'?'glass':'solid');
  root.setAttribute('data-ui-depth',['flat','soft','raised'].indexOf(ui.depth)>=0?ui.depth:'soft');
  root.setAttribute('data-ui-font',['system','rounded','mono'].indexOf(ui.font)>=0?ui.font:'system');
  if(p.highContrast)root.setAttribute('data-contrast','high');else root.removeAttribute('data-contrast');
  if(current.motion==='off')root.setAttribute('data-motion','off');else root.removeAttribute('data-motion');
  if(typeof current.theme==='string')root.setAttribute('data-theme',current.theme);
}
chrome.storage.local.get(['theme','customPalette','accessibilityPrefs','uiPreferences','motion'],apply);
chrome.storage.onChanged.addListener(function(changes,area){
  if(area!=='local')return;
  var next={};
  ['theme','customPalette','accessibilityPrefs','uiPreferences','motion'].forEach(function(k){if(changes[k])next[k]=changes[k].newValue;});
  if(Object.keys(next).length)apply(next);
});
})();