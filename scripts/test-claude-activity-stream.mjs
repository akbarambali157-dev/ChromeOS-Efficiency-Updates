import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('new-tab-launcher/claude-app-activity.js','utf8');
const html=fs.readFileSync('new-tab-launcher/claude-app.html','utf8');
assert.match(html,/id="activitySteps"[^>]*aria-label="Recent activity stages"/,'activity timeline needs an accessible label');
assert.match(source,/fmt\(step\.time\)/,'activity stages should display elapsed time');

class Element{
  constructor(){this.children=[];this.attributes={};this.hidden=false;this._text='';this.className='';this.listeners={};this.classList={toggle(){},remove(){}};}
  set textContent(value){this._text=String(value);this.children=[];}
  get textContent(){return this._text;}
  appendChild(n){this.children.push(n);return n;}
  setAttribute(k,v){this.attributes[k]=String(v);}
  addEventListener(k,fn){this.listeners[k]=fn;}
}
const ids=['activityIndicator','activityTitle','activityDetail','activityTime','activityDetails','activityExpand','activityTaskDetail','activityStateDetail','activityElapsedDetail','activitySteps'];
const nodes=Object.fromEntries(ids.map(id=>[id,new Element()]));
const listeners={};
const document={hidden:false,getElementById(id){return nodes[id]||null;},createElement(){return new Element();},addEventListener(name,fn){listeners[name]=fn;}};
const window={};
const context={window,document,Date,setInterval(){return 1;},clearInterval(){}};
vm.runInNewContext(source,context);
const activity=window.CCActivity;
activity.begin('Thinking','Inspect workspace files');
assert.equal(nodes.activityIndicator.hidden,false);
assert.equal(nodes.activityTitle.textContent,'Thinking');
activity.toggleDetails();
assert.equal(nodes.activityDetails.hidden,false);
assert.equal(nodes.activitySteps.children.length,1);
activity.phase('Reviewing proposed changes','Compare file baselines');
assert.equal(nodes.activitySteps.children.length,2);
activity.agent('Reviewer','Check safety and regressions');
assert.equal(nodes.activitySteps.children.length,3);
for(let i=0;i<8;i++)activity.phase('Stage '+i,'Bounded history');
assert.ok(nodes.activitySteps.children.length<=6,'activity history must stay bounded');
activity.end();
assert.equal(nodes.activityIndicator.hidden,true);
assert.equal(nodes.activitySteps.children.length,0);
console.log('Activity timeline transitions, accessibility and bounded history passed.');
