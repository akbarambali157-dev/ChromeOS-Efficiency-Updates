import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../new-tab-launcher/claude-app-project-tools.js',import.meta.url),'utf8');
const calls={folder:[],external:[],internal:[],connector:[]};
let files=[
 {name:'src/app.js',id:'a',active:true,characters:14,attached:true},
 {name:'src/util.js',id:'b',active:false,characters:20,attached:true},
 {name:'notes/readme.md',id:'c',active:false,characters:9,attached:true}
];
const content={'src/app.js':'const answer = 42;','src/util.js':'export function greet(){ return "hello"; }','notes/readme.md':'project notes'};
const folders=['existing'];
const alwaysAllowed=[];
let activeProjectId='demo';
const external={
 status:async id=>({connected:true,permission:'granted',id}),
 list:async id=>[{path:'remote/a.js'}],
 read:async(id,path)=>({path,content:'remote file'}),
 search:async(id,q,options)=>({query:q,matches:[{path:'remote/a.js'}],options}),
 proposeWrite:async(id,path,after)=>({projectId:id,path,kind:'create',before:null,after}),
 applyProposal:async proposal=>{calls.external.push(proposal);return{applied:true,path:proposal.path};}
};
const connectors={execute:async(name,args,app)=>{calls.connector.push({name,args,hasApp:!!app});return{ok:true,name,args};}};
const app={
 getProjectInfo:()=>({id:activeProjectId,name:'Demo',fileCount:files.length}),
 getWorkspaceFiles:()=>files.map(f=>({...f})),
 readWorkspaceFile:path=>content[path]?{name:path,content:content[path]}:null,
 searchWorkspaceFiles:(q,o)=>({query:q,filesScanned:3,totalMatches:1,matches:[{path:'src/app.js',line:1,excerpt:content['src/app.js']}],options:o}),
 getWorkspaceFolders:()=>folders.slice(),
 getWorkspaceAlwaysAllowPaths:()=>alwaysAllowed.slice(),
 isWorkspacePathsAlwaysAllowed:paths=>paths.every(path=>alwaysAllowed.includes(path)),
 saveWorkspaceAlwaysAllowPaths:async paths=>{alwaysAllowed.splice(0,alwaysAllowed.length,...paths);return alwaysAllowed.slice();},
 askWorkspaceQuestion:async payload=>({selectedOption:payload.options[1],selectedIndex:1}),
 createWorkspaceFolder:path=>{calls.folder.push(path);folders.push(path);return Promise.resolve(true);},
 applyWorkspaceFileChanges:async changes=>{calls.internal.push(changes);changes.forEach(x=>{content[x.path]=x.content;});return{saved:true,changedFiles:changes.length};}
};
const context={window:{CCProjectFolders:external,CCConnectors:connectors},JSON,Promise,String,Math,Date,Error};
vm.runInNewContext(source,context);
const tools=context.window.CCProjectTools;
const names=tools.definitions.map(d=>d.name);
for(const name of ['workspace_status','workspace_list_files','workspace_find_files','workspace_grep','workspace_read_file','workspace_create_folder','workspace_propose_file','workspace_propose_changes','project_grep','connector_drive_search','connector_youtube_search','connector_x_profile','connector_whatsapp_inbox','connector_whatsapp_reply','workspace_ask_user','workspace_capability_catalog'])assert.ok(names.includes(name),'missing tool '+name);
const parse=async promise=>JSON.parse(await promise);
assert.equal((await parse(tools.execute(app,'workspace_status',{}))).project,'Demo');
assert.equal((await parse(tools.execute(app,'workspace_list_files',{}))).length,3);
assert.equal((await parse(tools.execute(app,'workspace_find_files',{query:'util'})))[0].name,'src/util.js');
const grep=await parse(tools.execute(app,'workspace_grep',{query:'answer',maxResults:5}));
assert.equal(grep.totalMatches,1);
assert.equal((await parse(tools.execute(app,'workspace_read_file',{path:'src/util.js'}))).content,content['src/util.js']);
await assert.rejects(()=>tools.execute(app,'workspace_read_file',{path:'../secrets.json'}),/unsafe/i);
await assert.rejects(()=>tools.execute(app,'workspace_read_file',{path:'.env'}),/unsafe/i);
const folder=await parse(tools.execute(app,'workspace_create_folder',{path:'new/folder'}));
assert.equal(folder.created,true);assert.deepEqual(calls.folder,['new/folder']);
const existingFolder=await parse(tools.execute(app,'workspace_create_folder',{path:'existing'}));
assert.equal(existingFolder.alreadyExists,true);
const proposal=await parse(tools.execute(app,'workspace_propose_changes',{changes:[
 {path:'src/app.js',content:'const answer = 43;'},
 {path:'src/new.js',content:'export const added = true;'}
]}));
assert.equal(proposal.status,'proposal_ready');assert.equal(proposal.changedFiles,2);assert.equal(proposal.approvalRequired,true);
assert.equal(calls.internal.length,0,'proposals must not write before approval');
assert.equal(tools.getProposal(proposal.proposalId).changes.length,2);
const applied=await tools.applyProposal(proposal.proposalId);
assert.equal(applied.applied,true);assert.equal(calls.internal.length,1);assert.equal(content['src/app.js'],'const answer = 43;');
await assert.rejects(()=>tools.applyProposal(proposal.proposalId),/no longer available/i);
const single=await parse(tools.execute(app,'workspace_propose_file',{path:'notes/new.md',content:'new note'}));
assert.equal(tools.getProposal(single.proposalId).after,'new note');
await tools.applyProposal(single.proposalId);
assert.equal(content['notes/new.md'],'new note');
alwaysAllowed.push('notes/new.md');
const auto=await parse(tools.execute(app,'workspace_propose_file',{path:'notes/new.md',content:'updated note'}));
assert.equal(auto.status,'auto_applied');assert.equal(auto.approvalSource,'saved_exact_path_rule');assert.equal(calls.internal.length,3);
const choice=await parse(tools.execute(app,'workspace_ask_user',{question:'Choose a direction',options:['A','B']}));
assert.equal(choice.selectedIndex,1);
const catalog=await parse(tools.execute(app,'workspace_capability_catalog',{query:'offline'}));
assert.ok(Array.isArray(catalog));
const whatsappInbox=await parse(tools.execute(app,'connector_whatsapp_inbox',{limit:10}));
assert.equal(whatsappInbox.name,'connector_whatsapp_inbox');
const isolated=await parse(tools.execute(app,'workspace_propose_file',{path:'src/app.js',content:'const answer = 45;'}));
activeProjectId='another-project';
await assert.rejects(()=>tools.applyProposal(isolated.proposalId),/active project changed/i);
activeProjectId='demo';
const remote=await parse(tools.execute(app,'project_read_file',{path:'remote/a.js'}));
assert.equal(remote.content,'remote file');
const connector=await parse(tools.execute(app,'connector_drive_search',{query:'budget'}));
assert.equal(connector.name,'connector_drive_search');assert.deepEqual(calls.connector.map(x=>x.name),['connector_whatsapp_inbox','connector_drive_search']);
await assert.rejects(()=>tools.execute({getProjectInfo:()=>null},'project_list_files',{}),/open a project/i);
console.log('Project-wide workspace tools, safe paths, batch approval and connector forwarding tests passed.');
