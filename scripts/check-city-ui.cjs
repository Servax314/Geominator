// Optional DOM integration check: make linkedom 0.18.x available through NODE_PATH.
// This validates real D3/DOM interactions; it is not browser visual QA.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {parseHTML}=require('linkedom');const repo=require('node:path').resolve(__dirname,'..');
const {window}=parseHTML(fs.readFileSync(repo+'/site/index.html','utf8'));const {document}=window;
// Supply browser-only focus, storage and SVG zoom hooks; map geometry and DOM rendering use real D3.
let active=document.body;Object.defineProperty(document,'activeElement',{get:()=>active});
window.HTMLElement.prototype.focus=function(){active=this;};window.HTMLElement.prototype.select=function(){active=this;};
Object.defineProperty(window.HTMLSelectElement.prototype,'value',{get(){return ((o)=>o?(o.getAttribute('value')??o.textContent):'')(Array.from(this.options).find(x=>x.hasAttribute('selected'))||this.options[0]);},set(value){for(const o of this.options){if((o.getAttribute('value')??o.textContent)===String(value))o.setAttribute('selected','');else o.removeAttribute('selected');}}});
window.HTMLElement.prototype.showModal=function(){this.open=true;};window.HTMLElement.prototype.close=function(){this.open=false;};
window.HTMLElement.prototype.scrollIntoView=function(){};window.HTMLElement.prototype.blur=function(){active=document.body;};
const storage=new Map(),errors=[];const context=vm.createContext({window,document,console:{log:console.log,error:error=>errors.push(error)},setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:()=>1,cancelAnimationFrame(){},navigator:{maxTouchPoints:0},SVGElement:window.SVGElement,Element:window.Element,performance,crypto:require('node:crypto').webcrypto,Uint32Array,Event:window.Event,AbortController,matchMedia:()=>({matches:true}),localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},fetch:async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(repo+'/site/'+url.split('?')[0],'utf8'))})});
window.getComputedStyle=el=>({getPropertyValue:key=>el.style[key]||''});
const total=206+require('../site/city-data.json').cities.length,cityRows=require('../site/city-data.json').cities,sf=cityRows.find(c=>c.name==='San Francisco'&&c.countryId==='USA'),ny=cityRows.find(c=>c.name==='New York City'),istanbul=cityRows.find(c=>c.name==='Istanbul');
storage.set('geominator-city-recall-v1',JSON.stringify({reverse:{selected:sf.id}}));
storage.set('geominator-placement-cities-v1',JSON.stringify({current:{id:istanbul.id,guess:null,done:false}}));
if(process.argv.includes('--resume'))storage.set('geominator-games-v1',JSON.stringify({game:'capitals',cityCollection:'extended',cities:{selected:sf.id,answers:{[sf.id]:'correct'}}}));
if(process.argv.includes('--selfcheck-resume')){
 storage.set('geominator-games-v1',JSON.stringify({game:'placement',cityCollection:'extended'}));
 storage.set('geominator-selfcheck-v1',JSON.stringify({active:true,games:{'placement-cities':{selected:istanbul.id,answers:{[istanbul.id]:'no'},elapsedMs:2500}}}));
}
if(process.argv.includes('--curation-migration')){
 const removed='ne:1159151131';
 storage.set('geominator-games-v1',JSON.stringify({game:'capitals',cityCollection:'extended',cities:{selected:removed,answers:{[sf.id]:'correct',[removed]:'revealed'}}}));
 storage.set('geominator-city-recall-v1',JSON.stringify({forward:{selected:'USA',answers:{USA:'correct',CIV:'revealed'},guesses:{USA:['Washington D.C.','New York City','Retired city']}},reverse:{selected:sf.id,answers:{[sf.id]:'correct',[removed]:'revealed'}}}));
 storage.set('geominator-placement-cities-v1',JSON.stringify({rounds:[{id:sf.id,guess:sf.point},{id:removed,guess:[0,0]}],current:{id:removed}}));
 storage.set('geominator-selfcheck-v1',JSON.stringify({games:{'capital-recall-cities':{selected:'USA',answers:{USA:'yes',CIV:'yes'}},cities:{answers:{[sf.id]:'yes',[removed]:'no'}}}}));
}
for(const name of ['vendor/d3.min.js','session.js','categories.js','filters.js','updates.js','map-settings.js','maritime.js','failures.js','app.js','game-core.js','water.js','pronunciations.js','modes.js','selfcheck.js','study.js','placement.js','capital-recall.js'])vm.runInContext(fs.readFileSync(repo+'/site/'+name,'utf8'),context,{filename:name});
const el=id=>document.getElementById(id),click=id=>{assert.ok(el(id).onclick,id+' handler');el(id).onclick();},submit=id=>el(id).onsubmit({preventDefault(){}}),run=code=>vm.runInContext(code,context);
(async()=>{
 await new Promise(setImmediate);await new Promise(setImmediate);assert.deepEqual(errors,[]);
 const state=k=>JSON.parse(storage.get(k)||'{}'),games=()=>state('geominator-games-v1');
 if(process.argv.includes('--curation-migration')){
  const removed='ne:1159151131';assert.equal(games().cities.answers[sf.id],'correct');assert.equal(games().cities.answers[removed],undefined);
  click('game-country-recall');assert.equal(state('geominator-city-recall-v1').reverse.answers[sf.id],'correct');assert.equal(state('geominator-city-recall-v1').reverse.answers[removed],undefined);
  click('game-capital-recall');const forward=state('geominator-city-recall-v1').forward;assert.equal(forward.answers.USA,undefined,'Changed grouped completion reopens');assert.equal(forward.answers.CIV,'revealed','Unchanged country retains completion');assert.deepEqual(forward.guesses.USA,['Washington D.C.','New York City']);assert.equal(state('geominator-city-recall-v1').citySelection,'curated-v1');
  click('style-selfcheck');const check=state('geominator-selfcheck-v1').games['capital-recall-cities'];assert.equal(check.answers.USA,undefined);assert.equal(check.answers.CIV,'yes');assert.equal(check.citySelection,'curated-v1');assert.equal(el('selfcheck-reveal').hidden,true);
  click('game-capitals');assert.equal(state('geominator-selfcheck-v1').games.cities.answers[sf.id],'yes');assert.equal(state('geominator-selfcheck-v1').games.cities.answers[removed],undefined);
  click('style-type');click('game-placement');assert.equal(state('geominator-placement-cities-v1').rounds.length,1);assert.equal(state('geominator-placement-cities-v1').rounds[0].id,sf.id);assert.deepEqual(errors,[]);
  console.log('Curated collection migration passed: retained city answers/ratings/placements, retired IDs removed, changed country prompts reopened, valid partial answers and unchanged country ratings kept.');return;
 }
 if(process.argv.includes('--selfcheck-resume')){
  assert.equal(window.GeominatorSelfCheck.active,true);assert.equal(el('practice-style').hidden,false);assert.equal(el('placement-workspace').hidden,true);assert.equal(el('selfcheck-workspace').hidden,false);assert.equal(el('selfcheck-answer').textContent,'Istanbul');assert.equal(el('selfcheck-time').textContent,'00:02');assert.equal(el('selfcheck-map').querySelectorAll('.capital-answer.selfcheck-incorrect').length,3);
  click('style-type');assert.equal(el('placement-workspace').hidden,false);assert.equal(el('placement-name').textContent,'Istanbul');console.log('City Self-check reload passed: saved placement rating, collection, timer, map and return to distance scoring.');return;
 }
 if(process.argv.includes('--resume')){assert.equal(window.GeominatorModes.extended,true);assert.equal(el('capital-answer').textContent,'San Francisco');click('capital-unguess');click('collection-capitals');}
 click('mode-capitals');assert.equal(el('capital-picker'),null,'Removed country dropdown');window.GeominatorModes.selectCapital('ZAF');el('capital-input').value='Pretoria';submit('capital-form');const capitalsBefore={answers:games().capitals.answers,guesses:games().capitals.guesses,selected:games().capitals.selected};
 click('collection-extended');click('collection-info');assert.match(el('dialog-content').textContent,/248 curated major cities/);assert.equal(el('curated-city-list').querySelectorAll('li').length,248);assert.match(el('curated-city-list').querySelector('[data-city-country=IND]').textContent,/Agra/);el('info-dialog').close();assert.equal(window.GeominatorModes.extended,true);assert.equal(el('collection-extended').getAttribute('aria-pressed'),'true');assert.match(el('game-capitals').textContent,/Name city/);
 assert.equal(el('capital-map').querySelectorAll('.mode-capital-marker').length,total*3);window.GeominatorModes.selectCapital(sf.id);assert.equal(el('capital-country').textContent,'United States');assert.equal(el('capital-revealed').hidden,true);assert.equal(el('capital-map').querySelectorAll('.mode-capital-marker.selected').length,3);
 const borders=()=>[...el('capital-map').querySelectorAll('.province-context')];
 const visibleBorders=()=>borders().map(layer=>[...layer.children].filter(g=>g.getAttribute('display')!=='none').map(g=>g.getAttribute('class')));
 const expectBorders=names=>assert.deepEqual(visibleBorders(),[names,names,names]);
 click('capital-map-reset');expectBorders([]);
 click('capital-zoom-in');click('capital-zoom-in');await new Promise(setImmediate);expectBorders(['province-states']);
 click('capital-zoom-in');expectBorders(['province-states','province-regions']);
 click('capital-zoom-in');click('capital-zoom-in');expectBorders(['province-states','province-regions','province-departments']);
 for(const layer of borders()){
  assert.equal(layer.getAttribute('pointer-events'),'none');assert.equal(layer.getAttribute('aria-hidden'),'true');
  for(const path of layer.querySelectorAll('path'))assert.match(path.getAttribute('d'),/^M(?!.*NaN)/);
 }
 click('capital-zoom-out');expectBorders(['province-states','province-regions']);
 click('capital-map-reset');expectBorders([]);
 assert.equal(el('capital-map').querySelectorAll('.mode-capital-marker.selected').length,3);
 el('capital-input').value='SF';submit('capital-form');assert.equal(games().cities.answers[sf.id],'correct');assert.equal(el('capital-answer').textContent,'San Francisco');assert.deepEqual({answers:games().capitals.answers,guesses:games().capitals.guesses,selected:games().capitals.selected},capitalsBefore);
 window.GeominatorModes.selectCapital(ny.id);el('capital-input').value='wrong';submit('capital-form');assert.equal(games().cities.answers[ny.id],undefined);assert.equal(el('capital-revealed').hidden,true);el('capital-input').value='NY';submit('capital-form');assert.equal(games().cities.answers[ny.id],'correct');
 click('collection-capitals');assert.equal(el('capital-map').querySelectorAll('.mode-capital-marker').length,618);assert.deepEqual({answers:games().capitals.answers,guesses:games().capitals.guesses,selected:games().capitals.selected},capitalsBefore);click('collection-extended');assert.equal(games().cities.answers[sf.id],'correct');
 click('game-country-recall');assert.equal(el('capital-recall-prompt').textContent,'San Francisco');assert.match(el('capital-recall-score').textContent,new RegExp(String(total)));el('capital-recall-input').value='USA';submit('capital-recall-form');assert.equal(state('geominator-city-recall-v1').reverse.answers[sf.id],'correct');
 click('collection-capitals');assert.match(el('capital-recall-score').textContent,/206/);click('collection-extended');assert.equal(el('capital-recall-answer').textContent,'United States');
 click('game-capital-recall');assert.match(el('capital-recall-direction').textContent,/CITIES/);click('collection-capitals');assert.match(el('capital-recall-direction').textContent,/CAPITAL/);click('collection-extended');
 click('game-placement');assert.equal(el('placement-name').textContent,'Istanbul');assert.equal(el('placement-map').querySelectorAll('.placement-actual,.placement-arc,.mode-capital-marker').length,0,'No city location leaks');window.GeominatorPlacement.choosePoint(istanbul.point);click('placement-submit');assert.equal(state('geominator-placement-cities-v1').rounds[0].distance,0);assert.equal(el('placement-map').querySelectorAll('.placement-actual').length,3);
 click('collection-capitals');assert.equal(state('geominator-placement-v1').rounds.length,0);assert.match(el('placement-count').textContent,/206/);click('collection-extended');assert.equal(el('placement-name').textContent,'Istanbul');assert.equal(el('placement-total').textContent,'0.0');assert.match(el('placement-count').textContent,new RegExp(String(total)));
 window.GeominatorModes.setFilter('continent','Africa');assert.equal(window.GeominatorModes.selfCheckData().cityTargets.find(c=>c.id===state('geominator-placement-cities-v1').current.id).region,'Africa');
 click('game-country-recall');const selected=state('geominator-city-recall-v1').reverse.selected;assert.equal(window.GeominatorModes.selfCheckData().cityTargets.find(c=>c.id===selected).region,'Africa');
 click('game-capitals');click('style-selfcheck');assert.equal(el('selfcheck-workspace').hidden,false);assert.ok(el('selfcheck-map').querySelectorAll('.capital-answer').length===3);click('selfcheck-show');assert.ok(el('selfcheck-map').querySelectorAll('.capital-answer.selfcheck-correct').length===3);click('selfcheck-revise');assert.ok(el('selfcheck-map').querySelectorAll('.capital-answer.selfcheck-incorrect').length===3);assert.ok(state('geominator-selfcheck-v1').games.cities);click('collection-capitals');assert.equal(window.GeominatorModes.extended,false);click('collection-extended');assert.equal(window.GeominatorModes.extended,true);
 assert.equal(el('mode-capitals').textContent,'Cities');
 window.GeominatorModes.setFilter('continent',null);
 for(const collection of ['capitals','extended']){
  click('collection-'+collection);
  for(const route of ['capital-recall','country-recall','placement']){
   click('game-'+route);assert.equal(el('practice-style').hidden,false);assert.equal(window.GeominatorSelfCheck.active,true,'Style survives game switches');assert.equal(el('selfcheck-workspace').hidden,false);assert.equal(el('capital-recall-workspace').hidden,true);assert.equal(el('placement-workspace').hidden,true);
   const key=route+(collection==='extended'?'-cities':''),snapshot=()=>state('geominator-selfcheck-v1').games[key],selected=snapshot().selected;
   assert.ok(selected);assert.equal(el('selfcheck-reveal').hidden,true);assert.equal(el('selfcheck-country-prompt').hidden,false);assert.equal(el('selfcheck-map').hasAttribute('hidden'),route!=='placement','Text recall hides map before rating');
   assert.ok(Array.from(el('selfcheck-map').querySelectorAll('.capital-answer')).every(p=>p.getAttribute('display')==='none'),'No answer location before rating');
   const before={recall:state(collection==='extended'?'geominator-city-recall-v1':'geominator-capital-recall-v1'),placement:state(collection==='extended'?'geominator-placement-cities-v1':'geominator-placement-v1')};
   click('selfcheck-show');click('selfcheck-revise');assert.equal(snapshot().answers[selected],'no');assert.ok(el('selfcheck-answer').textContent);assert.equal(el('selfcheck-map').hasAttribute('hidden'),false);assert.ok(el('selfcheck-map').querySelectorAll('.capital-answer.selfcheck-incorrect').length);
   click('selfcheck-revise');assert.equal(snapshot().answers[selected],'yes');assert.ok(el('selfcheck-map').querySelectorAll('.capital-answer.selfcheck-correct').length);assert.equal(el('selfcheck-map').querySelectorAll('.capital-answer.selfcheck-incorrect').length,0);
   assert.deepEqual(state(collection==='extended'?'geominator-city-recall-v1':'geominator-capital-recall-v1'),before.recall);assert.deepEqual(state(collection==='extended'?'geominator-placement-cities-v1':'geominator-placement-v1'),before.placement,'Self-rating does not change distance scores');
   click('selfcheck-next');assert.notEqual(snapshot().selected,selected);window.GeominatorModes.setFilter('continent','Oceania');const item=snapshot().selected;assert.ok(item);const target=route==='capital-recall'?require('../site/countries.json').countries.find(c=>c.properties.id===item).properties:window.GeominatorModes.selfCheckData().cityTargets.find(c=>c.id===item);assert.equal(target.region,'Oceania');window.GeominatorModes.setFilter('continent',null);
   click('about');assert.match(el('info-dialog').textContent,/Self-check/);el('info-dialog').close();
   click('style-type');assert.equal(window.GeominatorSelfCheck.active,false);assert.equal(el(route==='placement'?'placement-workspace':'capital-recall-workspace').hidden,false);assert.equal(el('practice-style').hidden,false);click('style-selfcheck');
  }
 }
 click('selfcheck-reset');click('selfcheck-confirm-reset');assert.deepEqual(state('geominator-selfcheck-v1').games['placement-cities'].answers,{});assert.ok(Object.keys(state('geominator-selfcheck-v1').games['country-recall-cities'].answers).length,'Reset isolates game');
 assert.deepEqual(errors,[]);console.log('City collection UI passed: all four games and both collections, Self-check routing/ratings/colors/no location leaks, style switches, filters, independent scores/timers and reset isolation.');
})();
