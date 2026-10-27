const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const CountrySession=require('../site/session.js');
const CountryCategories=require('../site/categories.js');
const GeominatorUpdates=require('../site/updates.js');

// Exercise game transitions without a browser, with only presentation APIs stubbed.
const elements=new Map(),listeners=new Map(),intervals=[],storage=new Map();
const document={activeElement:null,querySelector(selector){return selector.startsWith('[data-continent')?null:element(selector);},getElementById:element,addEventListener(type,callback){listeners.set(type,callback);}};
function element(id){
 if(!elements.has(id))elements.set(id,{id,value:'',hidden:false,disabled:false,open:false,style:{},textContent:'',attrs:{},
  addEventListener(type,callback){listeners.set(`${id}:${type}`,callback);},setAttribute(key,value){this.attrs[key]=value;},removeAttribute(key){delete this.attrs[key];},
  focus(){document.activeElement=this;},select(){this.focus();},scrollIntoView(){},closest(){return null;},
  querySelector(selector){return element(id+' '+selector);},showModal(){this.open=true;},close(){this.open=false;}
 });
 return elements.get(id);
}
const drawing={classed(){return this;},selectAll(){return this;},remove(){return this;},append(){return this;},attr(){return this;}};
let values=[],next=0;
const context=vm.createContext({document,CountrySession,CountryCategories,GeominatorUpdates,console,Uint32Array,
 localStorage:{getItem(key){return storage.get(key)??null;},setItem(key,value){storage.set(key,value);},removeItem(key){storage.delete(key);}},setInterval(callback){intervals.push(callback);return intervals.length;},clearInterval(){},setTimeout(){},clearTimeout(){},
 window:{innerWidth:1280,addEventListener(){}},d3:{select(){return drawing;},selectAll(){return drawing;}},
 crypto:{getRandomValues(array){array[0]=values.length?values.shift():next++;return array;}},
 fetch(){return new Promise(()=>{});}
});
const appSource=fs.readFileSync(require.resolve('../site/app.js'),'utf8');
vm.runInContext(fs.readFileSync(require.resolve('../site/filters.js'),'utf8'),context);
vm.runInContext(appSource,context);
const run=source=>vm.runInContext(source,context);
const catalog=JSON.parse(fs.readFileSync(require.resolve('../site/countries.json'),'utf8')).countries;
context.catalog=catalog.map(country=>({...country,geometry:null}));
run('countries=catalog;byId=new Map(countries.map(c=>[c.properties.id,c]));');
run('clearSelection()');assert.equal(element('guess-form').hidden,true);assert.equal(element('quiz-input').disabled,true);

values=[0xffffffff,4];assert.equal(run('randomIndex(3)'),1,'Biased tail values must be redrawn');
run('randomCountry()');const first=run('selected.properties.id');
assert.equal(element('guess-form').hidden,false);assert.equal(element('quiz-input').disabled,false);
run('randomCountry()');assert.notEqual(run('selected.properties.id'),first,'Skip the current country when alternatives remain');
const beforeMiss=run('selected.properties.id');assert.equal(run("submitGuess('not a country').correct"),false);
assert.equal(run('selected.properties.id'),beforeMiss,'An incorrect answer stays available for retry');
const oldName=run('selected.properties.name');
assert.equal(run('submitGuess(selected.properties.aliases[0]).name'),oldName,'Return the completed answer');
assert.equal(run('selected.properties.id'),beforeMiss,'A correct guess keeps the country selected');assert.equal(run('solved.has(selected.properties.id)'),true);
assert.equal(element('question').textContent,oldName);assert.equal(element('unguess-country').hidden,false);
assert.equal(document.activeElement.id,'answer-card');
assert.equal(element('guess-form').hidden,true,'A guessed country has no answer form');assert.equal(element('quiz-input').disabled,true);
const completedCount=run('solved.size'),wrongCount=run('wrong.size');
listeners.get('guess-form:submit')({preventDefault(){}});
assert.equal(run('selected.properties.id'),beforeMiss,'Repeated Enter keeps a completed country selected');
assert.equal(run('solved.size'),completedCount);assert.equal(run('wrong.size'),wrongCount);
element('quiz-input').value='another answer';listeners.get('quiz-input:input')();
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

for(const target of ['quiz-input','zoom-in','clear-selection']){
 let prevented=false;const before=run('selected.properties.id');
 listeners.get('keydown')({key:'Tab',target:element(target),preventDefault(){prevented=true;}});
 assert.equal(prevented,true);assert.notEqual(run('selected.properties.id'),before);assert.equal(document.activeElement.id,'quiz-input');
}
let prevented=false;
listeners.get('keydown')({key:'Tab',shiftKey:true,target:element('quiz-input'),preventDefault(){prevented=true;}});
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

// Membership, intersections, empty scopes, and complete-category exhaustion.
const knownIds=new Set(catalog.map(c=>c.properties.id));
for(const category of CountryCategories){
 assert.equal(new Set(category.countryIds).size,category.countryIds.length);
 assert.equal(category.countryIds.every(id=>knownIds.has(id)),true,'Every category member must exist in the challenge');
}
const islands=CountryCategories.find(c=>c.id==='islands').countryIds;
assert.equal(islands.length,41);assert.equal(CountryCategories.find(c=>c.id==='landlocked').countryIds.length,45);
for(const id of ['FJI','STP','AUS','SGP','COK','NIU'])assert.equal(islands.includes(id),true);
for(const id of ['GBR','IRL','HTI','DOM','IDN','PNG','TLS','CYP'])assert.equal(islands.includes(id),false,'Shared land borders exclude '+id);
assert.throws(()=>run('setRandomCategory("unknown")'),/Unknown category/);
for(const category of CountryCategories){
 run(`session.reset();setRandomContinent(null);setRandomCategory(${JSON.stringify(category.id)});`);
 const seenCategory=new Set();
 for(let i=0;i<category.countryIds.length;i++){
  const id=run('selected.properties.id');assert.equal(category.countryIds.includes(id),true);assert.equal(seenCategory.has(id),false);seenCategory.add(id);
  run('submitGuess(selected.properties.name)');
  if(i<category.countryIds.length-1)listeners.get('keydown')({key:'Tab',target:element('answer-card'),preventDefault(){}});
 }
 assert.equal(run('randomCountry().selected'),false,'Completed category must not pick outside the category');
 assert.equal(element('random-country').disabled,true);
 assert.equal(element(`[data-category="${category.id}"] .continent-count`).textContent,`${category.countryIds.length} / ${category.countryIds.length}`);
 assert.equal(run('unguessCountry().changed'),true);assert.equal(element('random-country').disabled,false);
 assert.equal(run('randomPool().length'),1,'Unguessing restores exactly one pick');
 assert.equal(run('randomCountry().selected'),true);
}
run('session.reset();setRandomContinent("Oceania");setRandomCategory("islands");');
const oceanicIslands=catalog.filter(c=>c.properties.region==='Oceania'&&islands.includes(c.properties.id));
assert.equal(run('randomPool().length'),oceanicIslands.length);
for(let i=0;i<30;i++){run('randomCountry()');assert.equal(run('selected.properties.region'),'Oceania');assert.equal(islands.includes(run('selected.properties.id')),true);}
run('chooseCountry(byId.get("FRA"));');assert.equal(run('randomCategory'),'islands');assert.equal(run('randomContinent'),'Oceania');
run('setRandomContinent("South America")');assert.equal(run('randomCountry().selected'),false);assert.equal(run('selected'),null);assert.equal(element('random-country').disabled,true);
assert.match(element('category-scope').textContent,/No countries match/);
run('setRandomContinent(null)');assert.equal(run('randomCategory'),'islands');assert.equal(run('randomPool().length'),41);
run('chooseCountry(byId.get("FJI"));submitGuess("Fiji");chooseCountry(byId.get("STP"));uncoverCountry();');
assert.equal(element('[data-category="islands"] .continent-count').textContent,'2 / 41','Counts include uncovered countries like the continent tracker');
assert.equal(run('readProgress().categories.find(c=>c.id==="islands").completed'),2);
assert.equal(run('readProgress().randomCategory'),'islands');
run('unguessCountry()');assert.equal(element('[data-category="islands"] .continent-count').textContent,'1 / 41');
run('setRandomContinent("Africa");');element('all-categories').onclick();assert.equal(run('randomCategory'),null);assert.equal(run('randomContinent'),'Africa','Clearing category preserves the continent');
run('setRandomCategory("landlocked")');element('all-continents').onclick();assert.equal(run('randomContinent'),null);assert.equal(run('randomCategory'),'landlocked','Clearing continent preserves the category');
run('setRandomCategory(null);setRandomContinent(null);session.reset();');

// Reading releases acknowledges only update history, and persists across reloads.
assert.equal(element('updates-badge').hidden,false);
assert.equal(GeominatorUpdates.unreadSince(2).length,GeominatorUpdates.releases.filter(r=>r.version>2).length);
const quizBeforeUpdates=storage.get('geominator-countries-v1');
element('show-updates').onclick();assert.equal(element('updates-badge').hidden,true);assert.equal(storage.get('geominator-updates-read'),String(GeominatorUpdates.latest));
assert.match(element('dialog-content').innerHTML,/Find your next island/);assert.match(element('dialog-content').innerHTML,/class="updates-badge">New/);
assert.equal(storage.get('geominator-countries-v1'),quizBeforeUpdates,'Reading updates must not change saved quiz progress');
element('info-dialog').close();

run('session.reset();selected=null;randomCountry();');
const seen=new Set();
for(let i=0;i<catalog.length;i++){
 const id=run('selected.properties.id');assert.equal(seen.has(id),false,`Completed country ${id} recurred at guess ${i}`);seen.add(id);
 const result=run('submitGuess(selected.properties.name)');assert.equal(result.correct,true,`The canonical answer for ${id} must be accepted`);
 assert.equal(run('selected.properties.id'),id,'Completing any country retains the selection');
 if(i<catalog.length-1)run('randomCountry()');
}
assert.equal(seen.size,200);assert.equal(run('solved.size'),200);assert.equal(run('session.startedAt'),null);
assert.equal(run('randomCountry().selected'),false);assert.equal(element('quiz-input').disabled,true);
assert.equal(run('unguessCountry().changed'),true);assert.equal(element('quiz-input').disabled,false);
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
const reloadContext=vm.createContext({...context});vm.runInContext(appSource,reloadContext);
assert.equal(element('updates-badge').hidden,true,'Read releases stay read on a new visit');
console.log('Category and update checks passed: membership, intersections, empty scopes, exhaustion, counts, unguess, filter clearing, and persistent read history.');
