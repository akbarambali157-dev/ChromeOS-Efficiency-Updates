(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var THEMES = window.LAUNCHER_THEMES;
  var WALL_LABELS = {
    none: 'None', aurora: 'Aurora', blockworld: 'Overworld', ridges: 'Ridges', dunes: 'Dunes', waves: 'Waves',
    grid: 'Grid', stars: 'Stars', canopy: 'Canopy', bloom: 'Bloom', embers: 'Embers',
    mountains: 'Mountains', void: 'Void', felt: 'Felt', fluted: 'Fluted Glass',
    thermal: 'Thermal', ripple: 'Ripples', speckle: 'Speckle', monohue: 'Single Hue',
    blueprint: 'Blueprint', halftone: 'Halftone', grass: 'Grass', dither: 'Dither',
    paper: 'Paper', contour: 'Contour', clouds: 'Cloud Sky'
  };
  var WALLS = window.WALLPAPER_MODES.map(function (id) { return [id, WALL_LABELS[id] || id]; });
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lset(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function say(msg, err) { var s = $('lookStatus'); s.textContent = msg || ''; s.className = 'status' + (err ? ' err' : ''); }

  /* Theme options are named, keyboard-operable swatches rather than anonymous circles. */
  function markTheme() {
    var cur = ls('theme') || 'slate';
    Array.prototype.forEach.call($('swatches').children, function (b) {
      b.className = 'sw' + (b.dataset.id === cur ? ' on' : '');
      b.setAttribute('aria-pressed', b.dataset.id === cur ? 'true' : 'false');
    });
  }
  THEMES.forEach(function (t) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'sw'; b.dataset.id = t.id; b.title = t.name;
    b.setAttribute('aria-label', t.name + ' theme');
    var preview = document.createElement('span');
    preview.className = 'swatch-mark'; preview.setAttribute('aria-hidden', 'true');
    preview.style.setProperty('--swatch-preview', 'linear-gradient(135deg,' + t.bg + ' 38%,' + t.a + ' 38% 68%,' + t.b + ' 68%)');
    var name = document.createElement('span');
    name.className = 'swatch-name'; name.textContent = t.name;
    b.appendChild(preview); b.appendChild(name);
    b.addEventListener('click', function () {
      lset('theme', t.id);
      chrome.storage.local.set({ theme: t.id });
      document.documentElement.setAttribute('data-theme', t.id);
      markTheme();
      var w = window.THEME_WALL && window.THEME_WALL[t.id];
      if (w) chooseWall(w);
    });
    $('swatches').appendChild(b);
  });
  markTheme();
  chrome.storage.local.get(['theme', 'wallMode', 'motion'], function (d) {
    if (d.theme && d.theme !== ls('theme')) {
      lset('theme', d.theme);
      document.documentElement.setAttribute('data-theme', d.theme);
      markTheme();
    }
    if (d.motion && d.motion !== ls('motion')) { lset('motion', d.motion); applyMotion(d.motion); $('motionSel').value = d.motion; }
    if (d.wallMode && d.wallMode !== ls('wallMode')) { lset('wallMode', d.wallMode); window.setWall(d.wallMode); markWall(); }
  });

  /* Wallpapers remain a compact set of labelled options, not a second theme picker. */
  function markWall() {
    var cur = ls('wallMode') || 'aurora';
    Array.prototype.forEach.call($('wallModes').children, function (b) {
      if (b.dataset.id) b.className = 'filebtn' + (b.dataset.id === cur ? ' main' : '');
    });
  }
  function chooseWall(id) {
    lset('wallMode', id);
    chrome.storage.local.set({ wallMode: id, wallpaperPhotoCurrent: '' });
    window.setWall(id);
    markWall();
  }
  WALLS.forEach(function (w) {
    var b = document.createElement('button');
    b.type = 'button'; b.dataset.id = w[0]; b.textContent = w[1];
    b.addEventListener('click', function () { chooseWall(w[0]); });
    $('wallModes').appendChild(b);
  });
  markWall();

  var collections = [], activeCollection = '', rotationOn = false;
  var validWallIds = WALLS.map(function (w) { return w[0]; });
  var photoCount = 0;
  function photoDb() { return new Promise(function(resolve,reject){ var r=indexedDB.open('launcher-wallpapers',1); r.onupgradeneeded=function(){if(!r.result.objectStoreNames.contains('photos'))r.result.createObjectStore('photos',{keyPath:'id'});}; r.onsuccess=function(){resolve(r.result);}; r.onerror=function(){reject(r.error||Error('Photo library unavailable.'));}; }); }
  function photoPut(record) { return photoDb().then(function(db){return new Promise(function(resolve,reject){var tx=db.transaction('photos','readwrite');tx.objectStore('photos').put(record);tx.oncomplete=function(){db.close();resolve();};tx.onerror=function(){db.close();reject(tx.error||Error('Could not save photo.'));};});}); }
  function photoDelete(id) { return photoDb().then(function(db){return new Promise(function(resolve,reject){var tx=db.transaction('photos','readwrite');tx.objectStore('photos').delete(id);tx.oncomplete=function(){db.close();resolve();};tx.onerror=function(){db.close();reject(tx.error||Error('Could not delete photo.'));};});}); }
  function photoName(id) { return id.indexOf('photo:')===0 ? 'Photo · '+id.slice(6,14) : id; }
  function validEntry(id) { return validWallIds.indexOf(id)>=0 || /^photo:[a-z0-9-]{6,80}$/i.test(id); }
  function randomEntry(c,callback) { if(!c||!c.wallpapers.length){callback(null);return;} chrome.storage.local.get('wallpaperRotationLast',function(d){var current=d.wallpaperRotationLast||'',options=c.wallpapers.filter(function(id){return id!==current;});if(!options.length)options=c.wallpapers;callback(options[Math.floor(Math.random()*options.length)]);}); }
  function applyEntry(entry) {
    if(/^photo:/.test(entry)) { chrome.storage.local.set({wallpaperPhotoCurrent:entry,wallMode:'custom',wallpaperRotationLast:entry});
      try{localStorage.setItem('wallMode','custom');}catch(e){}
      photoDb().then(function(db){return new Promise(function(resolve,reject){var tx=db.transaction('photos','readonly'),r=tx.objectStore('photos').get(entry.slice(6));r.onsuccess=function(){db.close();resolve(r.result);};r.onerror=function(){db.close();reject(r.error);};});}).then(function(record){if(!record||!record.blob)throw Error('That photo is no longer in your wallpaper library.');if(window.__launcherWallObjectUrl)URL.revokeObjectURL(window.__launcherWallObjectUrl);window.__launcherWallObjectUrl=URL.createObjectURL(record.blob);window.setCustomWall(window.__launcherWallObjectUrl);window.setWall('custom');}).catch(function(){collectionSay('Could not load this photo. It may have been removed.',true);});
    } else { chrome.storage.local.set({wallpaperPhotoCurrent:'',wallpaperRotationLast:entry}); chooseWall(entry); }
  }
  function collectionSay(msg, err) {
    var el = $('wallCollectionStatus'); el.textContent = msg || '';
    el.className = 'status' + (err ? ' err' : '');
  }
  function saveCollections(callback) {
    chrome.storage.local.set({ wallpaperCollections: collections, activeWallpaperCollection: activeCollection, wallpaperRotation: rotationOn }, function () {
      if (chrome.runtime.lastError) collectionSay('Could not save wallpaper collections.', true);
      else if (callback) callback();
    });
  }
  function selectedCollection() {
    return collections.filter(function (c) { return c.id === activeCollection; })[0] || null;
  }
  function renderCollections() {
    var select = $('wallCollectionSelect'); select.textContent = '';
    collections.forEach(function (c) {
      var option = document.createElement('option'); option.value = c.id;
      option.textContent = c.name + ' (' + c.wallpapers.length + ')'; select.appendChild(option);
    });
    if (!collections.length) {
      var empty = document.createElement('option'); empty.value = ''; empty.textContent = 'No collections yet'; select.appendChild(empty);
    }
    select.value = activeCollection;
    var c = selectedCollection();
    $('wallCollectionAdd').disabled = !c || c.wallpapers.length >= 20;
    $('wallCollectionApply').disabled = !c || !c.wallpapers.length;
    $('wallCollectionDelete').disabled = !c;
    $('wallRotate').disabled = !c || c.wallpapers.length < 2;
    $('wallRotate').checked = !!rotationOn && !!c && c.wallpapers.length > 1;
    $('wallCollectionPhotos').disabled = !c || c.wallpapers.length >= 20;
    $('wallCollectionPhotosBtn').classList.toggle('disabled', !c || c.wallpapers.length >= 20);
    $('wallCollectionPhotosBtn').setAttribute('aria-disabled', String(!c || c.wallpapers.length >= 20));
    $('wallCollectionCreate').disabled = collections.length >= 8;
  }
  function currentBuiltInWall() {
    var id = ls('wallMode') || 'aurora'; return validWallIds.indexOf(id) >= 0 ? id : '';
  }
  function saved(message) { saveCollections(function () { renderCollections(); if (message) collectionSay(message); }); }
  chrome.storage.local.get(['wallpaperCollections', 'activeWallpaperCollection', 'wallpaperRotation'], function (data) {
    var seenNames = {}, seenIds = {};
    collections = Array.isArray(data.wallpaperCollections) ? data.wallpaperCollections.filter(function (c) {
      if (!c || typeof c.name !== 'string' || !c.name.trim() || !Array.isArray(c.wallpapers)) return false;
      var name = c.name.trim().toLowerCase(), id = String(c.id || '');
      if (seenNames[name] || (id && seenIds[id]) || collections.length >= 8) return false;
      seenNames[name] = true; if (id) seenIds[id] = true; return true;
    }).map(function (c, i) {
      return { id: String(c.id || ('wall-' + i)).slice(0, 48), name: c.name.trim().slice(0, 24),
        wallpapers: c.wallpapers.filter(function (id, i, a) { return validEntry(id) && a.indexOf(id) === i; }).slice(0, 20) };
    }) : [];
    activeCollection = collections.some(function (c) { return c.id === data.activeWallpaperCollection; })
      ? data.activeWallpaperCollection : (collections[0] ? collections[0].id : '');
    rotationOn = !!data.wallpaperRotation; renderCollections();
  });
  $('wallCollectionSelect').addEventListener('change', function () {
    activeCollection = $('wallCollectionSelect').value; rotationOn = false;
    saved('Collection selected. Automatic rotation is off until enabled.');
  });
  $('wallCollectionCreate').addEventListener('click', function () {
    var name = $('wallCollectionName').value.trim(), wall = currentBuiltInWall();
    if (!name) { collectionSay('Enter a name for the collection.', true); return; }
    if (!wall) { collectionSay('Choose a built-in wallpaper before saving a collection.', true); return; }
    if (collections.length >= 8) { collectionSay('You can save up to 8 collections.', true); return; }
    if (collections.some(function (c) { return c.name.toLowerCase() === name.toLowerCase(); })) { collectionSay('A collection with that name already exists.', true); return; }
    collections.push({ id: 'wall-' + Date.now().toString(36), name: name.slice(0, 24), wallpapers: [wall] });
    activeCollection = collections[collections.length - 1].id; rotationOn = false; $('wallCollectionName').value = '';
    saved('Collection saved with ' + wall + '.');
  });
  $('wallCollectionAdd').addEventListener('click', function () {
    var c = selectedCollection(), wall = currentBuiltInWall();
    if (!c || !wall) { collectionSay('Choose a built-in wallpaper first.', true); return; }
    if (c.wallpapers.indexOf(wall) >= 0) { collectionSay('That wallpaper is already in this collection.', true); return; }
    if (c.wallpapers.length >= 20) { collectionSay('A collection can contain up to 20 wallpapers.', true); return; }
    c.wallpapers.push(wall); saved('Added ' + wall + ' to ' + c.name + '.');
  });
  function applyCollectionNext() {
    var c = selectedCollection(); if (!c || !c.wallpapers.length) return;
    randomEntry(c,function(next){if(!next)return;applyEntry(next);collectionSay('Randomly selected '+photoName(next)+' from '+c.name+'.');});
  }
  $('wallCollectionApply').addEventListener('click', applyCollectionNext);
  $('wallCollectionPhotos').addEventListener('change',function(e){
    var c=selectedCollection(),files=Array.prototype.slice.call(e.target.files||[]);e.target.value='';
    if(!c){collectionSay('Create or select a wallpaper collection first.',true);return;}if(!files.length)return;
    var remaining=Math.max(0,20-c.wallpapers.length);if(!remaining){collectionSay('This collection already has 20 wallpapers.',true);return;}
    files=files.filter(function(f){return /^image\//i.test(f.type)&&f.size<=20*1048576;}).slice(0,remaining);
    if(!files.length){collectionSay('Choose image files smaller than 20 MB each.',true);return;}
    var chain=Promise.resolve(),added=0;
    files.forEach(function(file){chain=chain.then(function(){var url=URL.createObjectURL(file),img=new Image();return new Promise(function(resolve,reject){img.onload=function(){try{if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>40000000)throw Error('Image dimensions are too large.');var scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(1,Math.round(img.naturalWidth*scale)),h=Math.max(1,Math.round(img.naturalHeight*scale)),cv=document.createElement('canvas');cv.width=w;cv.height=h;var ctx=cv.getContext('2d');if(!ctx)throw Error('Canvas unavailable.');ctx.drawImage(img,0,0,w,h);cv.toBlob(function(blob){URL.revokeObjectURL(url);if(!blob){reject(Error('Could not process image.'));return;}var id='photo-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);photoPut({id:id,name:file.name.slice(0,100),blob:blob,addedAt:Date.now()}).then(function(){c.wallpapers.push('photo:'+id);added++;resolve();}).catch(reject);},'image/jpeg',.78);}catch(err){URL.revokeObjectURL(url);reject(err);}};img.onerror=function(){URL.revokeObjectURL(url);reject(Error('Could not open image.'));};img.src=url;});});});
    chain.then(function(){saved(added+' personal wallpaper photo'+(added===1?'':'s')+' added to '+c.name+'.');}).catch(function(){saved(added+' photo(s) added. One or more remaining files could not be processed.');collectionSay('Some images could not be saved. Check available device storage.',true);});
  });
  $('wallCollectionDelete').addEventListener('click', function () {
    var c = selectedCollection(); if (!c || !window.confirm('Delete the wallpaper collection "' + c.name + '"?')) return;
    var photoIds=c.wallpapers.filter(function(id){return /^photo:/.test(id);}).map(function(id){return id.slice(6);});
    Promise.all(photoIds.map(photoDelete)).catch(function(){});
    collections = collections.filter(function (item) { return item.id !== c.id; });
    activeCollection = collections[0] ? collections[0].id : ''; rotationOn = false; saved('Wallpaper collection deleted.');
  });
  $('wallRotate').addEventListener('change', function () {
    var c = selectedCollection(); rotationOn = !!$('wallRotate').checked && !!c && c.wallpapers.length > 1;
    saved(rotationOn ? 'Wallpaper rotates when you open a new tab.' : 'Automatic wallpaper rotation is off.');
  });

  /* Bound custom-photo work before creating a canvas/storage payload on low-memory devices. */
  $('wallPick').addEventListener('change', function (e) {
    var f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (f.size > 20 * 1048576) { say('Choose an image smaller than 20 MB.', true); return; }
    say('Preparing photo…');
    var img = new Image(), url = URL.createObjectURL(f);
    img.onload = function () {
      try {
        var sourceW = img.naturalWidth, sourceH = img.naturalHeight;
        if (!sourceW || !sourceH || sourceW * sourceH > 40000000) { say('That image has too many pixels. Choose a smaller image.', true); return; }
        var scale = Math.min(1, 1280 / Math.max(sourceW, sourceH));
        var w = Math.max(1, Math.round(sourceW * scale)), h = Math.max(1, Math.round(sourceH * scale));
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        var ctx = cv.getContext('2d'); if (!ctx) throw new Error('Canvas is unavailable.');
        ctx.drawImage(img, 0, 0, w, h);
        var data = cv.toDataURL('image/jpeg', 0.72);
        chrome.storage.local.set({ wallpaper: data }, function () {
          if (chrome.runtime.lastError) { say('That image is too large to save. Try a smaller one.', true); return; }
          window.setCustomWall(data); chooseWall('custom'); say('Photo set as wallpaper.');
        });
      } catch (err) { say('Could not prepare that image. Try a smaller JPG or PNG.', true); }
      finally { URL.revokeObjectURL(url); }
    };
    img.onerror = function () { URL.revokeObjectURL(url); say('Could not open that image.', true); };
    img.src = url;
  });

  function applyMotion(v) {
    if (v === 'off') document.documentElement.setAttribute('data-motion', 'off');
    else document.documentElement.removeAttribute('data-motion');
  }
  $('motionSel').value = ls('motion') === 'off' ? 'off' : 'on';
  $('motionSel').addEventListener('change', function () {
    var v = $('motionSel').value === 'off' ? 'off' : 'on';
    lset('motion', v); chrome.storage.local.set({ motion: v }); applyMotion(v);
  });

  function applyAutoTheme() {
    var at = window.autoTheme();
    lset('theme', at); chrome.storage.local.set({ theme: at });
    document.documentElement.setAttribute('data-theme', at); markTheme();
    var w = window.THEME_WALL && window.THEME_WALL[at]; if (w) chooseWall(w);
  }
  var tmSel = $('themeModeSel');
  if (tmSel) {
    tmSel.value = ls('themeMode') === 'auto' ? 'auto' : 'fixed';
    tmSel.addEventListener('change', function () {
      var v = tmSel.value === 'auto' ? 'auto' : 'fixed';
      lset('themeMode', v); chrome.storage.local.set({ themeMode: v });
      if (v === 'auto') applyAutoTheme();
    });
  }
})();