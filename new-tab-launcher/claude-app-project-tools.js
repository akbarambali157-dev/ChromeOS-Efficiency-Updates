/* Unified project and internal-workspace tools.
   Internal editor files are searchable across the current project. Writes are staged,
   baseline-checked and saved only after explicit user approval. */
(function(g){
'use strict';
var MAX_OUTPUT=16000,MAX_PROPOSAL_FILES=12,pending=Object.create(null),proposalSeq=0;
function folders(){if(!g.CCProjectFolders)throw new Error('Project-folder tools are not loaded.');return g.CCProjectFolders;}
function clip(value){var s=typeof value==='string'?value:JSON.stringify(value);return s.length>MAX_OUTPUT?s.slice(0,MAX_OUTPUT)+'\\n[Output clipped at the workspace safety limit.]':s;}
function internalFiles(app){if(!app||typeof app.getWorkspaceFiles!=='function')throw new Error('Internal workspace APIs are unavailable. Reload the workspace.');return app.getWorkspaceFiles();}
function validRelative(path){
 if(typeof path!=='string'||!path||path.length>500||path.charAt(0)==='/'||path.indexOf(':')!==-1||path.indexOf(String.fromCharCode(92))!==-1)return false;
 var parts=path.split('/');
 return parts.length<=6&&parts.every(function(p){return p&&p!=='.'&&p!=='..'&&p.length<=60&&!/[<>:"|?*]/.test(p)&&!p.split('').some(function(ch){return ch.charCodeAt(0)<32;});});
}
function sensitivePath(path){return /(^|\/)(?:\.env(?:\..*)?|credentials(?:\.json)?|secrets?(?:\.[^/]*)?|id_rsa|id_ed25519|.*\.pem|.*\.key)$/i.test(String(path||''));}
var definitions=[
{name:'workspace_status',description:'Report the active project and editor workspace status. Internal files are available without a separate folder connection.',parameters:{type:'object',properties:{},additionalProperties:false}},
{name:'workspace_list_files',description:'List every file path and safe metadata in the active internal project workspace. Does not read file contents.',parameters:{type:'object',properties:{},additionalProperties:false}},
{name:'workspace_find_files',description:'Find project files by a case-insensitive path/name substring. Returns paths and sizes only.',parameters:{type:'object',properties:{query:{type:'string'},maxResults:{type:'integer',minimum:1,maximum:100}},required:['query'],additionalProperties:false}},
{name:'workspace_grep',description:'Search source text across all files in the active internal project, including files not attached to chat context. Literal, case-insensitive search by default. Returns bounded file, line and excerpt matches.',parameters:{type:'object',properties:{query:{type:'string'},maxResults:{type:'integer',minimum:1,maximum:80},pathContains:{type:'string'},caseSensitive:{type:'boolean'}},required:['query'],additionalProperties:false}},
{name:'workspace_read_file',description:'Read a complete supported text file from the internal editor workspace by relative path, even if it is not open or attached to chat. Secret-like paths are blocked.',parameters:{type:'object',properties:{path:{type:'string'}},required:['path'],additionalProperties:false}},
{name:'workspace_create_folder',description:'Create a project folder in the internal workspace. No external folder is required.',parameters:{type:'object',properties:{path:{type:'string'}},required:['path'],additionalProperties:false}},
{name:'workspace_propose_file',description:'Stage one create/edit proposal for an internal project file. The user must review and approve it before anything is written.',parameters:{type:'object',properties:{path:{type:'string'},content:{type:'string'}},required:['path','content'],additionalProperties:false}},
{name:'workspace_propose_changes',description:'Stage a coordinated multi-file create/edit proposal (1–12 files) for the internal workspace. The user must review and approve the complete batch before any file is written.',parameters:{type:'object',properties:{changes:{type:'array',minItems:1,maxItems:12,items:{type:'object',properties:{path:{type:'string'},content:{type:'string'}},required:['path','content'],additionalProperties:false}}},required:['changes'],additionalProperties:false}},
{name:'project_folder_status',description:'Check whether an external local folder is connected to this project and whether access is granted.',parameters:{type:'object',properties:{},additionalProperties:false}},
{name:'project_list_files',description:'List supported text/code files in the currently selected external project folder.',parameters:{type:'object',properties:{},additionalProperties:false}},
{name:'project_read_file',description:'Read one supported text/code file from the external project folder using a project-relative path.',parameters:{type:'object',properties:{path:{type:'string'}},required:['path'],additionalProperties:false}},
{name:'project_grep',description:'Search file contents in the external connected project folder.',parameters:{type:'object',properties:{query:{type:'string'},maxResults:{type:'integer',minimum:1,maximum:40}},required:['query'],additionalProperties:false}},
{name:'project_propose_file',description:'Prepare a create/edit proposal for a supported text file in the external folder. User review is required.',parameters:{type:'object',properties:{path:{type:'string'},content:{type:'string'}},required:['path','content'],additionalProperties:false}}
 ,
{name:'connector_drive_search',description:'Search metadata in the connected Google Drive account. Read-only and does not return file content.',parameters:{type:'object',properties:{query:{type:'string'}},required:['query'],additionalProperties:false}},
{name:'connector_youtube_search',description:'Search YouTube videos with the connected Google account. Read-only.',parameters:{type:'object',properties:{query:{type:'string'}},required:['query'],additionalProperties:false}},
{name:'connector_x_profile',description:'Read a public X profile by username. Does not post, message or follow.',parameters:{type:'object',properties:{username:{type:'string'}},required:['username'],additionalProperties:false}},
{name:'connector_whatsapp_inbox',description:'Read the recent inbound WhatsApp Business messages received by the configured business sender. The private inbox is restricted by the deployment trigger secret.',parameters:{type:'object',properties:{limit:{type:'integer',minimum:1,maximum:50}},additionalProperties:false}},
{name:'connector_whatsapp_reply',description:'Prepare a WhatsApp Business reply to a recently inbound sender. This tool always pauses for explicit user confirmation before sending. Recipient must be allowlisted by the deployment; regular text is available within the 24-hour customer-service window, otherwise an approved template is required.',parameters:{type:'object',properties:{to:{type:'string'},message:{type:'string'}},required:['to','message'],additionalProperties:false}}
,
{name:'workspace_ask_user',description:'Pause the current task and ask the user to choose between 2–5 concrete options. Use only when a real decision is needed to avoid a wrong or risky outcome; do not ask about routine choices with a sensible default. The task resumes with the selected option.',parameters:{type:'object',properties:{question:{type:'string'},options:{type:'array',minItems:2,maxItems:5,items:{type:'string'}},recommendedIndex:{type:'integer',minimum:0,maximum:4}},required:['question','options'],additionalProperties:false}},
{name:'workspace_capability_catalog',description:'Look up what the Claude Workbench can actually do, including editor tools, labs, research, connectors, phone companion, notifications, approval choices and limitations. Use when a request involves a feature and you are unsure what is implemented or how to call it.',parameters:{type:'object',properties:{query:{type:'string'}},additionalProperties:false}}
];
function createInternalProposal(app,items){
 var projectInfo=app&&app.getProjectInfo?app.getProjectInfo():null;
 if(!projectInfo||!projectInfo.id)throw new Error('Open a project before proposing internal file changes.');
 var projectId=String(projectInfo.id),list=internalFiles(app),seen=Object.create(null),changes=[],total=0;
 if(!Array.isArray(items)||!items.length||items.length>MAX_PROPOSAL_FILES)throw new Error('A workspace proposal must contain 1–12 files.');
 items.forEach(function(item){
  var path=String(item&&item.path||''),content=String(item&&item.content===undefined?'':item.content);
  if(!validRelative(path)||sensitivePath(path))throw new Error('Unsafe or unsupported project path: '+path);
  if(content.length>1048576)throw new Error('Proposed file exceeds 1 MiB: '+path);
  total+=content.length;if(total>4*1024*1024)throw new Error('The complete proposal exceeds the 4 MiB batch limit.');
  var key=path.toLowerCase();if(seen[key])throw new Error('Duplicate path in proposal: '+path);seen[key]=true;
  var existing=list.filter(function(f){return String(f.name||'').toLowerCase()===key;})[0];
  if(existing&&typeof app.readWorkspaceFile!=='function')throw new Error('Workspace baseline reading is unavailable.');
  var before=existing?(app.readWorkspaceFile(existing.name)||{}).content:null;
  if(existing&&typeof before!=='string')throw new Error('Could not capture the current file baseline: '+path);
  if(!existing&&list.length+changes.filter(function(x){return !x.beforeExists;}).length>=400)throw new Error('Project file limit reached.');
  changes.push({path:path,content:content,beforeExists:!!existing,before:before});
 });
 var paths=changes.map(function(x){return x.path;});
 if(app&&typeof app.isWorkspacePathsAlwaysAllowed==='function'&&app.isWorkspacePathsAlwaysAllowed(paths)){
  var approved=changes.map(function(x){return {path:x.path,content:x.content,expectedExists:x.beforeExists,expectedBefore:x.before};});
  return Promise.resolve(app.applyWorkspaceFileChanges(approved)).then(function(result){
   return {status:'auto_applied',approvalSource:'saved_exact_path_rule',paths:paths,changedFiles:result.changedFiles||paths.length,approvalRequired:false};
  });
 }
 var id='workspace-proposal-'+(++proposalSeq)+'-'+Date.now().toString(36);
 pending[id]={type:'internal-write',app:app,projectId:projectId,changes:changes};
 return {status:'proposal_ready',proposalId:id,paths:changes.map(function(x){return x.path;}),changedFiles:changes.length,kind:changes.length===1?(changes[0].beforeExists?'edit':'create'):'batch',approvalRequired:true,preview:changes.slice(0,3).map(function(x){return {path:x.path,kind:x.beforeExists?'edit':'create',beforePreview:x.beforeExists?String(x.before).slice(0,700):'(new file)',afterPreview:x.content.slice(0,700)};})};
}
async function execute(app,name,args){
 args=args&&typeof args==='object'&&!Array.isArray(args)?args:{};
 if(name.indexOf('connector_')===0){if(!g.CCConnectors||typeof g.CCConnectors.execute!=='function')throw new Error('Connector hub is not loaded.');return Promise.resolve(g.CCConnectors.execute(name,args,app)).then(clip);}
 if(name==='connector_whatsapp_inbox'){
  if(!g.CCConnectors||typeof g.CCConnectors.getWhatsAppInbox!=='function')throw new Error('WhatsApp inbox connector is unavailable.');
  return Promise.resolve(g.CCConnectors.getWhatsAppInbox({limit:Math.min(50,Math.max(1,Number(args.limit)||25))})).then(clip);
 }
 if(name==='connector_whatsapp_reply'){
  if(!app||typeof app.askWorkspaceQuestion!=='function')throw new Error('User confirmation is unavailable; WhatsApp reply was not sent.');
  var recipient=String(args.to||'').replace(/^\+/,'').slice(0,20),message=String(args.message||'').trim().slice(0,300);
  if(!/^[0-9]{8,20}$/.test(recipient)||!message)throw new Error('A valid allowlisted recipient and message are required.');
  var choice=await app.askWorkspaceQuestion({question:'Send this exact WhatsApp message to +'+recipient+'?\\n\\n'+message,options:['Send this message','Cancel'],recommendedIndex:1});
  if(!choice||choice.selectedIndex!==0)return clip({sent:false,cancelled:true,message:'The WhatsApp reply was not sent.'});
  if(!g.CCConnectors||typeof g.CCConnectors.sendWhatsAppMessage!=='function')throw new Error('WhatsApp sending is unavailable.');
  return Promise.resolve(g.CCConnectors.sendWhatsAppMessage(recipient,message)).then(clip);
 }
 if(name==='workspace_ask_user'){
  if(!app||typeof app.askWorkspaceQuestion!=='function')throw new Error('Interactive decision cards are unavailable.');
  return Promise.resolve(app.askWorkspaceQuestion(args)).then(clip);
 }
 if(name==='workspace_capability_catalog'){
  var catalog=[
   {name:'Agentic work loop',description:'Follow the Claude Code-inspired gather context → take action → verify loop. Start with project-wide list/grep/read, stage bounded edits, verify saved state and report what was and was not tested. Official reference: https://code.claude.com/docs/en/how-claude-code-works.'},
   {name:'Permission decisions',description:'Use Allow once for one proposal, remember only exact approved paths when explicitly selected, and expose revoke controls. Do not bypass sensitive-path rules. Ask the user with workspace_ask_user only when a materially different or risky outcome requires a choice. Official reference: https://code.claude.com/docs/en/permissions.'},
   {name:'Queue and interrupt',description:'While a task is busy, up to 12 workspace or phone instructions are queued and handled sequentially after the active task finishes. The current queue is in-memory, and it waits until turn completion rather than the next tool boundary. Do not claim Esc interruption or durable queuing is implemented.'},
   {name:'Sessions and memory',description:'Project files, local chat state and Creation Lab drafts persist in local storage/IndexedDB, but there is no unified resume/fork session ledger, project CLAUDE.md manager or checkpoint/rewind across every file write yet. Official reference: https://code.claude.com/docs/en/sessions and https://code.claude.com/docs/en/memory.'},
   {name:'Subagents and background work',description:'AI Team is available as a workspace, but it is not yet the full Claude Code background subagent system with isolated contexts, per-worker tools/permissions, resumable tasks and permission forwarding. Do not claim persistent background agents. Official reference: https://code.claude.com/docs/en/sub-agents.'},
   {name:'Project-wide files',description:'List, find, grep, and read supported project files, including unopened editor files. Create project folders. Changes are approval-gated.'},
   {name:'File edits',description:'Stage create/edit proposals for up to 12 project files. Choose Allow once or remember approval for the exact paths. Sensitive paths and stale baselines remain blocked.'},
   {name:'Creation Lab',description:'Draft, edit, save, version, restore, delete and export writing/code artifacts. Stage output into the project for review.'},
   {name:'Recreation Lab',description:'Build structured creative experiments from references and pass plans/notes into Creation Lab.'},
   {name:'AI Team and research',description:'Open the Team and Research workspaces. Web research requires a configured Parallel Search key; the browser tool is not a local shell.'},
   {name:'Connectors',description:'User-authorized read-only Google Drive metadata, YouTube search and X public profile; GitHub uses the existing connection. WhatsApp Business inbox is readable and replies require a user confirmation card plus a server allowlist.'},
   {name:'Phone companion',description:'When paired, send/receive queued chat with this laptop workspace, transfer files over encrypted WebRTC and receive push completion alerts after VAPID setup. Online signalling uses the paired relay; offline LAN uses manual offer/answer on the same Wi-Fi/hotspot with no internet relay. The laptop browser still must be running to execute AI tasks. Official reference to compare: https://code.claude.com/docs/en/remote-control.'},
   {name:'Notifications',description:'Save workspace activity notifications and optionally display native Chrome alerts after permission.'},
   {name:'Limits',description:'No unrestricted local terminal, no ChromeOS system process access, no remote VS Code extension host, no automatic hotspot creation, and no personal WhatsApp Web automation.'}
  ];
  var q=String(args.query||'').trim().toLowerCase();
  return Promise.resolve(clip(q?catalog.filter(function(x){return (x.name+' '+x.description).toLowerCase().indexOf(q)>=0;}):catalog));
 }
 if(name==='workspace_status'){
  var info=app&&app.getProjectInfo?app.getProjectInfo():{},active=internalFiles(app).filter(function(f){return f.active;})[0];
  return Promise.resolve(clip({project:info.name||'Current project',projectId:info.id||null,fileCount:info.fileCount||internalFiles(app).length,activeFile:active?active.name:null,internalWorkspaceAvailable:true,externalFolderRequired:false}));
 }
 if(name==='workspace_list_files')return Promise.resolve(clip(internalFiles(app)));
 if(name==='workspace_find_files'){
  var query=String(args.query||'').trim().toLowerCase();if(!query)throw new Error('Enter a file-name or path search term.');
  var limit=Math.min(100,Math.max(1,Number(args.maxResults)||60));
  return Promise.resolve(clip(internalFiles(app).filter(function(f){return String(f.name||'').toLowerCase().indexOf(query)>=0;}).slice(0,limit)));
 }
 if(name==='workspace_grep'){
  var q=String(args.query||'');if(!q||q.length>300)throw new Error('Search text must contain 1–300 characters.');
  if(!app||typeof app.searchWorkspaceFiles!=='function')throw new Error('Internal project search is unavailable. Reload the workspace.');
  return Promise.resolve(app.searchWorkspaceFiles(q,{maxResults:Math.min(80,Math.max(1,Number(args.maxResults)||40)),pathContains:String(args.pathContains||'').slice(0,200),regex:args.regex===true,caseSensitive:args.caseSensitive===true})).then(clip);
 }
 if(name==='workspace_read_file'){
  var readPath=String(args.path||'');if(!validRelative(readPath)||sensitivePath(readPath))throw new Error('This path is unsafe or not supported for AI reading.');
  var file=app&&app.readWorkspaceFile?app.readWorkspaceFile(readPath):null;
  if(!file)throw new Error('File not found in internal workspace or invalid relative path.');
  if(file.content.length>1048576)throw new Error('This file is over the 1 MiB AI reading limit. Narrow the request with workspace_grep first.');
  return Promise.resolve(clip(file));
 }
 if(name==='workspace_create_folder'){
  var folderPath=String(args.path||'');if(!validRelative(folderPath))throw new Error('Invalid relative folder path.');
  if(internalFiles(app).some(function(f){return f.name===folderPath||f.name.indexOf(folderPath+'/')===0;}))throw new Error('Folder conflicts with an existing file path.');
  if(!app.createWorkspaceFolder)throw new Error('Internal folder creation is unavailable.');
  if(typeof app.getWorkspaceFolders==='function'&&app.getWorkspaceFolders().some(function(p){return String(p).toLowerCase()===folderPath.toLowerCase();}))return Promise.resolve(clip({created:false,alreadyExists:true,path:folderPath}));
  return Promise.resolve(app.createWorkspaceFolder(folderPath)).then(function(ok){if(!ok)throw new Error('Could not create or persist the folder.');return clip({created:true,path:folderPath});});
 }
 if(name==='workspace_propose_file')return Promise.resolve(createInternalProposal(app,[args])).then(clip);
 if(name==='workspace_propose_changes')return Promise.resolve(createInternalProposal(app,args.changes)).then(clip);
 var api=folders(),info=app&&app.getProjectInfo?app.getProjectInfo():null,id=info&&info.id;
 if(!id)throw new Error('Open a project before using external-folder tools.');
 if(name==='project_folder_status')return api.status(id).then(clip);
 if(name==='project_list_files')return api.list(id).then(clip);
 if(name==='project_read_file')return api.read(id,String(args.path||'')).then(clip);
 if(name==='project_grep')return api.search(id,String(args.query||''),{maxResults:Math.min(40,Math.max(1,Number(args.maxResults)||30))}).then(clip);
 if(name==='project_propose_file')return api.proposeWrite(id,String(args.path||''),String(args.content===undefined?'':args.content)).then(function(proposal){var proposalId='proposal-'+Date.now().toString(36)+'-'+(++proposalSeq);pending[proposalId]={type:'external',proposal:proposal};return clip({status:'proposal_ready',proposalId:proposalId,path:proposal.path,kind:proposal.kind,beforePreview:String(proposal.before||'').slice(0,1500),afterPreview:String(proposal.after||'').slice(0,1500),approvalRequired:true});});
 throw new Error('Unknown project tool: '+String(name));
}
function getProposal(id){
 var p=pending[String(id)]||null;if(!p)return null;
 if(p.type==='external')return p.proposal;
 var first=p.changes[0];return {path:first.path,kind:p.changes.length>1?'batch':(first.beforeExists?'edit':'create'),before:first.beforeExists?first.before:null,after:first.content,changes:p.changes.map(function(x){return {path:x.path,kind:x.beforeExists?'edit':'create',before:x.beforeExists?x.before:null,after:x.content};})};
}
function applyProposal(id){
 var key=String(id),p=pending[key];if(!p)return Promise.reject(new Error('This proposal is no longer available. Create a fresh proposal.'));
 if(p.type==='internal-write'){
  if(!p.app||typeof p.app.applyWorkspaceFileChanges!=='function')return Promise.reject(new Error('The workspace cannot safely persist batch changes. Reload the app and create a fresh proposal.'));
  var currentProject=p.app.getProjectInfo?p.app.getProjectInfo():null;
  if(!currentProject||String(currentProject.id)!==String(p.projectId))return Promise.reject(new Error('The active project changed after this proposal was created. Reopen the original project and create a fresh proposal.'));
  var ready=p.changes.map(function(x){return {path:x.path,content:x.content,expectedExists:x.beforeExists,expectedBefore:x.before};});
  return Promise.resolve(p.app.applyWorkspaceFileChanges(ready)).then(function(result){delete pending[key];return {applied:true,path:p.changes[0].path,paths:p.changes.map(function(x){return x.path;}),changedFiles:p.changes.length};});
 }
 return folders().applyProposal(p.proposal).then(function(result){delete pending[key];return result;});
}
function rejectProposal(id){delete pending[String(id)];return true;}
g.CCProjectTools=Object.freeze({definitions:definitions,execute:execute,getProposal:getProposal,applyProposal:applyProposal,rejectProposal:rejectProposal,test:Object.freeze({validRelative:validRelative,sensitivePath:sensitivePath,maxProposalFiles:MAX_PROPOSAL_FILES})});
})(window);
