(function(){
'use strict';
if(window.__launcherMarketplaceNotice)return;
window.__launcherMarketplaceNotice=true;
var root=null,currentKey='';
function send(message,callback){
 try{chrome.runtime.sendMessage(message,function(response){var error=chrome.runtime.lastError;if(callback)callback(error?null:response);});}
 catch(e){if(callback)callback(null);}
}
function dismiss(key){
 send({type:'marketplaceUpdatesDismiss'},function(){remove();});
}
function remove(){
 if(root&&root.parentNode)root.parentNode.removeChild(root);
 root=null;currentKey='';
}
function openStore(){
 send({type:'marketplaceUpdatesDismiss'},function(){});
 if(document.body&&document.body.getAttribute('data-app')==='apps'){
  window.dispatchEvent(new CustomEvent('marketplace:show-updates'));
  remove();
  return;
 }
 try{chrome.tabs.create({url:chrome.runtime.getURL('apps.html?updates=1')});}catch(e){}
 remove();
}
function show(state,dismissed){
 if(!state||state.available!==true||!state.noticeKey||state.noticeKey===dismissed){remove();return;}
 if(root&&currentKey===state.noticeKey)return;
 remove();currentKey=state.noticeKey;
 root=document.createElement('aside');root.className='launcher-update-toast';root.setAttribute('role','status');root.setAttribute('aria-live','polite');root.setAttribute('aria-atomic','true');
 var mark=document.createElement('span');mark.className='launcher-update-mark';mark.setAttribute('aria-hidden','true');mark.textContent='↑';
 var copy=document.createElement('div');copy.className='launcher-update-copy';
 var title=document.createElement('strong');title.textContent='Mini-app updates are available';
 var description=document.createElement('p');description.textContent=(state.summary||'The Vercel mini-app catalogue has changed.')+' Open the Store to review what changed.';
 var actions=document.createElement('div');actions.className='launcher-update-actions';
 var review=document.createElement('button');review.type='button';review.className='primary';review.textContent='Review updates';review.addEventListener('click',openStore);
 var later=document.createElement('button');later.type='button';later.textContent='Later';later.addEventListener('click',function(){dismiss(state.noticeKey);});
 actions.appendChild(review);actions.appendChild(later);copy.appendChild(title);copy.appendChild(description);copy.appendChild(actions);root.appendChild(mark);root.appendChild(copy);document.body.appendChild(root);
 requestAnimationFrame(function(){if(root)root.classList.add('visible');});
}
function readAndShow(){chrome.storage.local.get(['launcherMarketplaceUpdateState','launcherMarketplaceDismissedNotice'],function(data){show(data.launcherMarketplaceUpdateState,data.launcherMarketplaceDismissedNotice||'');});}
if(window.chrome&&chrome.storage&&chrome.storage.local){
 readAndShow();
 chrome.storage.onChanged.addListener(function(changes,area){if(area!=='local')return;if(changes.launcherMarketplaceUpdateState||changes.launcherMarketplaceDismissedNotice)readAndShow();});
 send({type:'marketplaceUpdatesCheck',force:false},function(response){if(response&&response.state)show(response.state,'');});
}
})();