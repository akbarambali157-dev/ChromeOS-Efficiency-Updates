/* Lightweight project preflight. Static checks only: never executes workspace files. */
(function(){
  function strip(text){return String(text||'').replace(/"[^"\\\\]*(?:\\\\.[^"\\\\]*)*"/g,'').replace(/'[^'\\\\]*(?:\\\\.[^'\\\\]*)*'/g,'').replace(/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/\\/\\/[^\\n]*/g,'');}
  function balance(text,pairs){var opens={},closes={},stack=[];for(var i=0;i<pairs.length;i+=2){opens[pairs[i]]=pairs[i+1];closes[pairs[i+1]]=pairs[i];}for(var n=0;n<text.length;n++){var c=text[n];if(opens[c])stack.push({c:c,n:n});else if(closes[c]){var x=stack.pop();if(!x||x.c!==closes[c])return {ok:false,message:'unexpected '+c+' near character '+n};}}if(stack.length)return {ok:false,message:'unclosed '+stack[stack.length-1].c+' near character '+stack[stack.length-1].n};return {ok:true};}
  function analyze(files,activeId){files=Array.isArray(files)?files:[];var results=[],names={},attached=files.filter(function(f){return f&&f.attached!==false;});
    function add(level,file,message,fix){results.push({level:level,file:file||'',message:message,fix:fix||''});}
    if(!files.length)add('info','','No files in this workspace yet.','Create or import a project file to begin.');
    files.forEach(function(f){if(!f||typeof f.name!=='string'||typeof f.content!=='string')return;var key=f.name.toLowerCase();if(names[key])add('error',f.name,'Duplicate file path/name (case-insensitive).','Rename one file so each path is unique.');else names[key]=true;
      if(!f.content.trim())add('warning',f.name,'File is empty.','Add content or remove the unused file.');if(f.attached===false)add('warning',f.name,'Not included in AI context.','Use the attachment toggle if the assistant needs to inspect this file.');
      var ext=(f.name.split('.').pop()||'').toLowerCase();if(ext==='json'){try{JSON.parse(f.content);}catch(e){add('error',f.name,'JSON parse error: '+String(e.message||e).slice(0,160),'Fix the JSON syntax and run preflight again.');}}
      else if(ext==='css'){var b=balance(strip(f.content),'{}');if(!b.ok)add('error',f.name,'CSS brace mismatch: '+b.message,'Match each opening and closing brace.');}
      else if(ext==='html'||ext==='htm'){var ids={},re=/\bid\s*=\s*"([^"]+)"/gi,m;while((m=re.exec(f.content)){if(ids[m[1]])add('warning',f.name,'Duplicate HTML id: '+m[1],'Give each element a unique id.');ids[m[1]]=true;}if(!/<\s*[a-z][\w:-]*\s*[^<>]*>/i.test(f.content))add('warning',f.name,'No recognizable HTML element found.','Check the file markup.');}
      else if(['js','mjs','cjs','ts','jsx','tsx'].indexOf(ext)>=0){var b=balance(strip(f.content),'{}[]()');if(!b.ok)add('warning',f.name,'Possible delimiter mismatch: '+b.message,'Review bracket/parenthesis pairs. This is not a full JavaScript parser.');}
      else if(['md','txt','csv','py','sql','xml','yaml','yml'].indexOf(ext)<0)add('info',f.name,'No syntax checker is available for this file type.','Review manually or use a trusted external validator.');
    });
    var chars=attached.reduce(function(n,f){return n+f.content.length;},0);if(chars>48000)add('warning','','Attached files total '+chars+' characters, above the 48,000-character context budget.','Detach or shorten files to prioritize context.');if(files.length>40)add('error','','Project exceeds the 40-file limit.','Remove files to meet the workspace limit.');if(activeId&&!files.some(function(f){return f&&f.id===activeId;}))add('warning','','Active file is not in this project list.','Select a current project file.');
    var counts={error:0,warning:0,info:0};results.forEach(function(r){counts[r.level]++;});return {results:results,counts:counts,checkedFiles:files.length,attachedChars:chars,summary:counts.error+' error(s), '+counts.warning+' warning(s), '+counts.info+' note(s)'};
  }window.CCPreflight={analyze:analyze};
})();
