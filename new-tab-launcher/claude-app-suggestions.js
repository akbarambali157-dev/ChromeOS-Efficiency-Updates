/* Lightweight deterministic project-aware suggestions. No provider calls or extra context reads. */
(function (g) {
  'use strict';
  function build(project) {
    var p=project&&typeof project==='object'?project:{};
    var tasks=Array.isArray(p.tasks)?p.tasks.filter(function(t){return t&&typeof t.title==='string';}):[];
    var open=tasks.filter(function(t){return !t.done;});
    var high=open.filter(function(t){return t.priority==='high';});
    var suggestions=[];
    function add(id,title,detail,action,label){suggestions.push({id:id,title:title,detail:detail,action:action,label:label});}
    if(Number(p.fileCount||0)<=0) add('files','Add project files','Import a folder or create a file so this project has working material.','files','Open files');
    if(Number(p.conversationCount||0)<=0) add('chat','Start a project conversation','Ask for an outline, plan, explanation, or next step using this project context.','chat','Open chat');
    if(open.length){
      var next=high[0]||open[0];
      var detail=(high.length?'High-priority task: ':'Next task: ')+next.title;
      add('task','Continue a project task',detail,'tasks','Review tasks');
    }else if(tasks.length){
      add('complete','All project tasks are complete','Capture what you learned or create the next milestone.','task-input','Add next task');
    }else{
      add('tasks','Define a first task','Add a small, concrete next step to make progress easier to track.','task-input','Add task');
    }
    if(!String(p.instructions||'').trim()&&!suggestions.some(function(s){return s.id==='instructions';}))
      add('instructions','Add project instructions','Set the project goal, constraints, or preferred workflow for future sessions.','instructions','Edit instructions');
    return suggestions.slice(0,3);
  }
  g.CCWorkspaceSuggestions={build:build};
})(window);
