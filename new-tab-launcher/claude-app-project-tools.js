/* Project and internal-workspace tool adapter. Internal editor files are available without
   connecting an external folder. External-folder operations retain their privacy boundary. */
(function(g){
'use strict';
var MAX_OUTPUT=12000,pending=Object.create(null),proposalSeq=0;
function folders(){if(!g.CCProjectFolders)throw new Error('Project folder tools are not loaded.');return g.CCProjectFolders;}
function clip(value){var s=typeof value==='string'?value:JSON.stringify(value);return s.length>MAX_OUTPUT?s.slice(0,MAX_OUTPUT)+'\\n[Output clipped for memory safety.]':s;}
function internalFiles(app){if(!app||typeof app.getWorkspaceFiles!=='function')throw new Error('Internal workspace APIs are unavailable. Reload the workspace.');return app.getWorkspaceFiles();}
function validRelative(path){if(typeof path!=='string'||!path||path.length>500||path.charAt(0)==='/'||path.indexOf(':')!==-1||path.indexOf(String.fromCharCode(92))!==-1)return false;var parts=path.split('/');return parts.length<=6&&parts.every(function(p){return p&&p!=='.'&&p!=='..'&&p.length<=60&&!/[<>:"|?*]/.test(p)&&!p.split('').some(function(ch){return ch.charCodeAt(0)<32;});});}
var definitions=[
{name:'workspace_status',description:'Report active project and open editor file. Internal workspace is always available; no external folder required.',parameters:{type:'object',properties:{},additionalProperties:false}},
{name:'workspace_list_files',description:'List files in the internal editor workspace, including nested paths.',parameters:{type:'object',properties:{},additionalProperties:false}},
{name:'workspace_read_file',description:'Read a file from the internal workspace by relative path. Can read the open file and files excluded from prompt context.',parameters:{type:'object',properties:{path:{type:'string'}},required:['path'],additionalProperties:false}},
{name:'workspace_create_folder',description:'Create and persist a folder in the internal workspace, including nested paths. Does not require external folder connection.',parameters:{type:'object',properties:{path:{type:'string'}},required:['path'],additionalProperties:false}},
{name:'workspace_propose_file',description:'Propose creation of a new internal workspace file. User approval is required before saving.',parameters:{type:'object',properties:{path:{type:'string'},content:{type:'string'}},required:['path','content'],additionalProperties:false}},
{name:'project_folder_status',description:'Check whether an external local folder is connected to this project and whether access is granted.',parameters:{type:'object',properties:{},additionalProperties:false}},
{name:'project_list_files',description:'List supported text/code files in the currently selected external project folder.',parameters:{type:'object',properties:{},additionalProperties:false}},
{name:'project_read_file',description:'Read one supported text/code file from the external project folder using a project-relative path.',parameters:{type:'object',properties:{path:{type:'string'}},required:['path'],additionalProperties:false}},
{name:'project_grep',description:'Search file contents in the external connected project folder.',parameters:{type:'object',properties:{query:{type:'string'},maxResults:{type:'integer',minimum:1,maximum:40}},required:['query'],additionalProperties:false}},
{name:'project_propose_file',description:'Prepare a create/edit proposal for a supported text file in the external folder. User review is required.',parameters:{type:'object',properties:{path:{type:'string'},content:{type:'string'}},required:['path','content'],additionalProperties:false}}
];
function execute(app,name,args){
args=args&&typeof args==='object'?args:{};
if(name==='workspace_status'){var info=app&&app.getProjectInfo?app.getProjectInfo():{},active=internalFiles(app).filter(function(f){return f.active;})[0];return Promise.resolve(clip({project:info.name||'Current project',fileCount:info.fileCount||internalFiles(app).length,activeFile:active?active.name:null,internalWorkspaceAvailable:true,externalFolderRequired:false}));}
if(name==='workspace_list_files')return Promise.resolve(clip(internalFiles(app)));
if(name==='workspace_read_file'){var file=app&&app.readWorkspaceFile?app.readWorkspaceFile(String(args.path||'')):null;if(!file)throw new Error('File not found in internal workspace or invalid relative path.');return Promise.resolve(clip(file));}
{if(name==='workspace_create_folder'){var path=String(args.path||'');if(!validRelative(path))throw new Error('Invalid relative folder path.');if(internalFiles(app).some(function(f){return f.name===path||f.name.indexOf(path+'/')===0;}))throw new Error('Folder conflicts with an existing file path.');if(!app.createWorkspaceFolder)throw new Error('Internal folder creation is unavailable.');return Promise.resolve(app.createWorkspaceFolder(path)).then(function(ok){if(!ok)throw new Error('Could not create or persist folder.');return clip({created:true,path:path});});}}if(name==='workspace_propose_file'){var path=String(args.path||''),content=String(args.content===undefined?'':args.content),list=internalFiles(app);if(!validRelative(path))throw new Error('Invalid relative file path.');if(content.length>1048576)throw new Error('Proposed file exceeds 1 MiB.');var existing=list.filter(function(f){return f.name.toLowerCase()===path.toLowerCase();})[0],before=existing?(app.readWorkspaceFile(path)||{}).content:null,id='workspace-proposal-'+(++proposalSeq)+'-'+Date.now().toString(36);pending[id]={type:'internal-write',app:app,path:path,content:content,before:before};return Promise.resolve(clip({status:'proposal_ready',proposalId:id,path:path,kind:existing?'edit':'create',beforePreview:existing?String(before||'').slice(0,1500):'(new file)',afterPreview:content.slice(0,1500),approvalRequired:true}));}
var api=folders(),info=app&&app.getProjectInfo?app.getProjectInfo():null,id=info&&info.id;
if(!id)throw new Error('Open a project before using external-folder tools.');
if(name==='project_folder_status')return api.status(id).then(clip);
if(name==='project_list_files')return api.list(id).then(clip);
if(name==='project_read_file')return api.read(id,String(args.path||'')).then(clip);
if(name==='project_grep')return api.search(id,String(args.query||''),{maxResults:Math.min(40,Math.max(1,Number(args.maxResults)||30))}).then(clip);
if(name==='project_propose_file')return api.proposeWrite(id,String(args.path||''),String(args.content===undefined?'':args.content)).then(function(proposal){var proposalId='proposal-'+Date.now().toString(36)+'-'+(++proposalSeq);pending[proposalId]={type:'external',proposal:proposal};return clip({status:'proposal_ready',proposalId:proposalId,path:proposal.path,kind:proposal.kind,beforePreview:String(proposal.before||'').slice(0,1500),afterPreview:String(proposal.after||'').slice(0,1500),approvalRequired:true});});
throw new Error('Unknown project tool: '+String(name));
}
function getProposal(id){var p=pending[String(id)]||null;return p&&p.type==='external'?p.proposal:p;}
function applyProposal(id){var key=String(id),p=pending[key];if(!p)return Promise.reject(new Error('This proposal is no longer available. Create a fresh proposal.'));if(p.type==='internal-write'){if(!p.app)return Promise.reject(new Error('Internal workspace is unavailable.'));var ok=p.before!==null?(typeof p.app.writeWorkspaceFile==='function'&&p.app.writeWorkspaceFile(p.path,p.content)):(typeof p.app.importFile==='function'&&p.app.importFile(p.path,p.content));if(!ok)return Promise.reject(new Error('The workspace could not save the new file. Check project storage and file limits.'));delete pending[key];return Promise.resolve({applied:true,path:p.path});}return folders().applyProposal(p.proposal).then(function(result){delete pending[key];return result;});}
function rejectProposal(id){delete pending[String(id)];return true;}
g.CCProjectTools=Object.freeze({definitions:definitions,execute:execute,getProposal:getProposal,applyProposal:applyProposal,rejectProposal:rejectProposal});
})(window);
