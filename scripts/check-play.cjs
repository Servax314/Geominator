const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const CountrySession=require('../dist/session.js');

// Exercise game transitions without a browser, with only presentation APIs stubbed.
const elements=new Map(),listeners=new Map(),intervals=[];
const document={activeElement:null,querySelector(selector){return selector.startsWith('[data-continent')?null:element(selector);},getElementById:element,addEventListener(type,callback){listeners.set(type,callback);}};
function element(id){
 if(!elements.has(id))elements.set(id,{id,value:'',hidden:false,disabled:false,open:false,style:{},textContent:'',attrs:{},
  addEventListener(type,callback){listeners.set(`${id}:${type}`,callback);},setAttribute(key,value){this.attrs[key]=value;},removeAttribute(key){delete this.attrs[key];},
  focus(){document.activeElement=this;},select(){this.focus();},scrollIntoView(){},closest(){return null;}
 });
 return elements.get(id);
}
const drawing={classed(){return this;},selectAll(){return this;},remove(){return this;},append(){return this;},attr(){return this;}};
let values=[],next=0;
const context=vm.createContext({document,CountrySession,console,Uint32Array,
 localStorage:{getItem(){return null;},setItem(){},removeItem(){}},setInterval(callback){intervals.push(callback);return intervals.length;},clearInterval(){},setTimeout(){},clearTimeout(){},
 window:{innerWidth:1280,addEventListener(){}},d3:{select(){return drawing;},selectAll(){return drawing;}},
 crypto:{getRandomValues(array){array[0]=values.length?values.shift():next++;return array;}},
 fetch(){return new Promise(()=>{});}
});
vm.runInContext(fs.readFileSync(require.resolve('../dist/app.js'),'utf8'),context);
const run=source=>vm.runInContext(source,context);
const catalog=JSON.parse(fs.readFileSync(require.resolve('../dist/countries.json'),'utf8')).countries;
context.catalog=catalog.map(country=>({...country,geometry:null}));
run('countries=catalog;byId=new Map(countries.map(c=>[c.properties.id,c]));');
run('clearSelection()');assert.equal(element('guess-form').hidden,true);assert.equal(element('country-name').disabled,true);

values=[0xffffffff,4];assert.equal(run('randomIndex(3)'),1,'Biased tail values must be redrawn');
run('randomCountry()');const first=run('selected.properties.id');
assert.equal(element('guess-form').hidden,false);assert.equal(element('country-name').disabled,false);
run('randomCountry()');assert.notEqual(run('selected.properties.id'),first,'Skip the current country when alternatives remain');
const beforeMiss=run('selected.properties.id');assert.equal(run("submitGuess('not a country').correct"),false);
assert.equal(run('selected.properties.id'),beforeMiss,'An incorrect answer stays available for retry');
const oldName=run('selected.properties.name');
assert.equal(run('submitGuess(selected.properties.aliases[0]).name'),oldName,'Return the completed answer');
assert.equal(run('selected.properties.id'),beforeMiss,'A correct guess keeps the country selected');assert.equal(run('solved.has(selected.properties.id)'),true);
assert.equal(element('question').textContent,oldName);assert.equal(element('unguess-country').hidden,false);
assert.equal(document.activeElement.id,'answer-card');
assert.equal(element('guess-form').hidden,true,'A guessed country has no answer form');assert.equal(element('country-name').disabled,true);
const completedCount=run('solved.size'),wrongCount=run('wrong.size');
listeners.get('guess-form:submit')({preventDefault(){}});
assert.equal(run('selected.properties.id'),beforeMiss,'Repeated Enter keeps a completed country selected');
assert.equal(run('solved.size'),completedCount);assert.equal(run('wrong.size'),wrongCount);
element('country-name').value='another answer';listeners.get('country-name:input')();
assert.equal(run('selected.properties.id'),beforeMiss,'Typing does not skip a completed country');
run('randomCountry()');
const beforeUncover=run('selected.properties.id'),uncoverName=run('selected.properties.name');
assert.equal(run('uncoverCountry().name'),uncoverName);assert.equal(run(`revealed.has(${JSON.stringify(beforeUncover)})`),true);
assert.equal(run('selected.properties.id'),beforeUncover,'Uncover keeps the country selected');
assert.equal(element('question').textContent,uncoverName);assert.equal(element('unguess-country').hidden,false);
assert.equal(element('guess-form').hidden,true,'An uncovered country has no answer form');
const uncoveredCount=run('solved.size'),uncoveredWrong=run('wrong.size');
run('uncoverCountry();submitGuess("anything")');
assert.equal(run('selected.properties.id'),beforeUncover);assert.equal(run('solved.size'),uncoveredCount);assert.equal(run('wrong.size'),uncoveredWrong);
assert.equal(run('unguessCountry().changed'),true);assert.equal(run('selected.properties.id'),beforeUncover);
assert.equal(run('revealed.has(selected.properties.id)'),false);assert.equal(element('check-button').disabled,false);
assert.equal(element('guess-form').hidden,false,'Unguessing restores the answer form');

for(const target of ['country-name','zoom-in','clear-selection']){
 let prevented=false;const before=run('selected.properties.id');
 listeners.get('keydown')({key:'Tab',target:element(target),preventDefault(){prevented=true;}});
 assert.equal(prevented,true);assert.notEqual(run('selected.properties.id'),before);assert.equal(document.activeElement.id,'country-name');
}
let prevented=false;
listeners.get('keydown')({key:'Tab',shiftKey:true,target:element('country-name'),preventDefault(){prevented=true;}});
assert.equal(prevented,false,'Shift+Tab keeps normal control navigation');
element('info-dialog').open=true;
listeners.get('keydown')({key:'Tab',target:element('close-dialog'),preventDefault(){prevented=true;}});
assert.equal(prevented,false,'Dialogs keep normal navigation');element('info-dialog').open=false;

for(const region of ['Africa','Asia','Europe','North America','South America','Oceania']){
 run(`session.reset();setRandomContinent(${JSON.stringify(region)});`);
 const total=catalog.filter(c=>c.properties.region===region).length,seenRegion=new Set();
 for(let i=0;i<total;i++){
  const id=run('selected.properties.id');assert.equal(run('selected.properties.region'),region);assert.equal(seenRegion.has(id),false);seenRegion.add(id);
  run('submitGuess(selected.properties.name)');
  if(i<total-1)listeners.get('keydown')({key:'Tab',target:element('answer-card'),preventDefault(){}});
 }
 assert.equal(run('randomCountry().selected'),false,'Completed continent never falls back to another continent');
 assert.equal(element('random-country').disabled,true);
 assert.equal(run('unguessCountry().changed'),true);assert.equal(element('random-country').disabled,false);
 assert.equal(run('randomCountry().region'),region,'Unguessing restores a pick in the same continent');
}
run('session.reset();setRandomContinent("Africa");chooseCountry(byId.get("FRA"));');
assert.equal(run('randomContinent'),'Africa','Manual map selections do not change the random scope');
assert.equal(run('randomCountry().region'),'Africa');
run('setRandomContinent(null)');assert.equal(run('randomContinent'),null);assert.equal(run('randomPool().length'),200);

run('session.reset();selected=null;randomCountry();');
const seen=new Set();
for(let i=0;i<catalog.length;i++){
 const id=run('selected.properties.id');assert.equal(seen.has(id),false,`Completed country ${id} recurred at guess ${i}`);seen.add(id);
 const result=run('submitGuess(selected.properties.name)');assert.equal(result.correct,true,`The canonical answer for ${id} must be accepted`);
 assert.equal(run('selected.properties.id'),id,'Completing any country retains the selection');
 if(i<catalog.length-1)run('randomCountry()');
}
assert.equal(seen.size,200);assert.equal(run('solved.size'),200);assert.equal(run('session.startedAt'),null);
assert.equal(run('randomCountry().selected'),false);assert.equal(element('country-name').disabled,true);
assert.equal(run('unguessCountry().changed'),true);assert.equal(element('country-name').disabled,false);
assert.equal(run('randomCountry().selected'),true,'The sole remaining country stays playable');
run('session.reset();clearSelection();pastSession={snapshot:{solved:["FRA"],wrong:["MCO"],revealed:[],startedAt:Date.now()-5000},until:Date.now()+15000};showResumeOffer();');
assert.equal(element('resume-notice').hidden,false);assert.equal(element('resume-countdown').textContent,15);
element('resume-quiz').onclick();assert.equal(run('solved.has("FRA")'),true);assert.equal(run('wrong.has("MCO")'),true);assert.equal(run('selected'),null);assert.equal(element('resume-notice').hidden,true);
run('session.reset();clearSelection();pastSession={snapshot:{solved:["FRA"]},until:Date.now()+15000};showResumeOffer();pastSession.until=Date.now()-1;');
intervals.at(-1)();assert.equal(element('resume-notice').hidden,true);assert.equal(run('pastSession'),null);assert.equal(run('solved.size'),0);assert.equal(run('session.elapsed()'),0);
run('pastSession={snapshot:{solved:["FRA"]},until:Date.now()+15000};showResumeOffer();randomCountry();submitGuess("wrong answer");');
assert.equal(element('resume-notice').hidden,true);assert.equal(run('pastSession'),null,'Starting fresh ends the old quiz offer');
console.log('Play checks passed: conditional answer form, continent scopes and exhaustion, random pool, rejection sampling, retained selection, repeated Enter, retry, global Tab, full completion, and unguess.');
console.log('Resume notice checks passed: countdown, restore, automatic dismissal, and starting fresh.');
