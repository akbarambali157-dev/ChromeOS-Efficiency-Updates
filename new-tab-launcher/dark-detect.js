(function () {
  'use strict';
  var de = document.documentElement;
  if (window.__darkInit) { window.__darkRevive(); return; }
  window.__darkInit = true;
  var host = location.hostname;
  function parse(value) {
    var m = /rgba?\(([^)]+)\)/.exec(value || '');
    if (!m) return null;
    var p = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat);
    return { r:p[0], g:p[1], b:p[2], a:p.length>3?p[3]:1 };
  }
  function lum(c) { return (0.299*c.r + 0.587*c.g + 0.114*c.b) / 255; }
  function verdict(el) {
    var cur=el;
    while(cur) {
      var c=parse(getComputedStyle(cur).backgroundColor);
      if(c && c.a>.6) return lum(c)<.45;
      cur=cur.parentElement;
    }
    var t=parse(getComputedStyle(el).color);
    if(t && t.a>.5) return lum(t)>.55;
    return null;
  }
  function isDark() {
    var scheme=getComputedStyle(de).colorScheme||'';
    if(/dark/.test(scheme) && !/light/.test(scheme)) return true;
    var pts=[[.5,.15],[.5,.33],[.5,.5],[.5,.7],[.5,.85],[.15,.5],[.85,.5],[.25,.25],[.75,.75]];
    var dark=0,light=0;
    for(var i=0;i<pts.length;i++) {
      var el=document.elementFromPoint(innerWidth*pts[i][0],innerHeight*pts[i][1]);
      if(!el) continue;
      var v=verdict(el);
      if(v===true) dark++; else if(v===false) light++;
    }
    if(dark+light<4) return null;
    return dark>light?true:(light>dark?false:null);
  }
  function remember(dark) {
    if(typeof dark!=='boolean' || !chrome.storage || !chrome.storage.local) return;
    try {
      chrome.storage.local.get('nativeDark',function(d) {
        var map=d.nativeDark||{};
        if(dark && !map[host]) {
          if(Object.keys(map).length>300) map={};
          map[host]=1;
        } else if(!dark && map[host]) delete map[host];
        else return;
        chrome.storage.local.set({nativeDark:map});
      });
    } catch(e) {}
  }
  var selectors='body,main,header,nav,section,article,aside,footer,form,fieldset,table,th,td,button,input,textarea,select,dialog,[role="main"],[role="dialog"],[role="menu"],[class*="card" i],[class*="panel" i],[class*="surface" i],[class*="modal" i],[style*="background-color" i]';
  function toneVisibleElements() {
    if(de.hasAttribute('data-dark-off') || de.hasAttribute('data-nodark')) return;
    var nodes=document.querySelectorAll(selectors);
    var count=Math.min(nodes.length,360);
    for(var i=0;i<count;i++) {
      var el=nodes[i];
      if(!el || el.closest('svg,canvas,video,audio,picture,img,iframe')) continue;
      var cs;
      try { cs=getComputedStyle(el); } catch(e) { continue; }
      if(cs.backgroundImage && cs.backgroundImage!=='none') continue;
      var bg=parse(cs.backgroundColor);
      if(bg && bg.a>.62 && lum(bg)>.76) el.setAttribute('data-ld-dark-bg','');
      var color=parse(cs.color);
      if(color && color.a>.6 && lum(color)<.33) el.setAttribute('data-ld-dark-text','');
      var border=parse(cs.borderTopColor);
      if(border && border.a>.3 && lum(border)>.72) el.setAttribute('data-ld-dark-border','');
    }
  }
  function decide() {
    if(de.hasAttribute('data-dark-off')) return;
    de.setAttribute('data-nodark','1');
    var dark=null;
    try { dark=isDark(); } catch(e) {}
    if(dark===false) {
      de.removeAttribute('data-nodark');
      toneVisibleElements();
    }
    remember(dark);
  }
  var scheduled=false;
  function schedule() {
    if(scheduled) return;
    scheduled=true;
    requestAnimationFrame(function(){scheduled=false;toneVisibleElements();});
  }
  window.__darkRevive=function() {
    de.removeAttribute('data-dark-off');
    de.removeAttribute('data-nodark');
    decide();
  };
  try {
    chrome.storage.local.get('nativeDark',function(d) {
      if(d.nativeDark && d.nativeDark[host] && !de.hasAttribute('data-dark-off')) de.setAttribute('data-nodark','1');
    });
  } catch(e) {}
  function start() {
    decide();
    setTimeout(decide,900);
    try {
      var observer=new MutationObserver(function(records) {
        var meaningful=records.some(function(r) {
          if(r.type==='childList') return true;
          return r.target!==de && !String(r.target.tagName||'').match(/^(STYLE|LINK)$/);
        });
        if(meaningful) schedule();
      });
      observer.observe(de,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','data-theme','data-color-mode','aria-expanded']});
      window.addEventListener('resize',schedule,{passive:true});
      window.addEventListener('load',function(){decide();schedule();});
      window.addEventListener('pageshow',function(){decide();schedule();});
    } catch(e) {}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();