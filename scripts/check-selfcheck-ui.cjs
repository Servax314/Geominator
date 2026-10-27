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
for(const name of ['vendor/d3.min.js','session.js','categories.js','filters.js','updates.js','map-settings.js','maritime.js','app.js','game-core.js','water.js','pronunciations.js','modes.js','selfcheck.js','study.js','placement.js','capital-recall.js'])vm.runInContext(fs.readFileSync(repo+'/site/'+name,'utf8'),context,{filename:name});
const el=id=>document.getElementById(id),click=id=>{assert.ok(el(id).onclick,id+' handler');el(id).onclick();},submit=id=>el(id).onsubmit({preventDefault(){}}),run=code=>vm.runInContext(code,context);
(async()=>{
 await new Promise(setImmediate);await new Promise(setImmediate);assert.deepEqual(errors,[]);
 const modes=window.GeominatorModes,read=()=>JSON.parse(storage.get('geominator-selfcheck-v1')),game=()=>modes.activeGame;
 const typedBefore={countries:JSON.parse(storage.get('geominator-countries-v1')),flags:JSON.parse(storage.get('geominator-flags-v1')||'{"solved":[]}'),water:JSON.parse(storage.get('geominator-water-v1'))};
 click('style-selfcheck');assert.equal(window.GeominatorSelfCheck.active,true);assert.equal(el('selfcheck-workspace').hidden,false);assert.equal(el('country-workspace').hidden,true);assert.equal(el('shared-continent-card').parentNode,el('selfcheck-sidebar'));
 assert.equal(el('style-selfcheck').textContent,'Self-check');assert.equal(document.querySelector('.intro'),null);
 assert.equal(el('selfcheck-map').hasAttribute('hidden'),false,'SVG prompt must actually be visible, not just have an expando property');
 for(const id of ['selfcheck-eyebrow','selfcheck-question','selfcheck-instruction'])assert.equal(el(id),null,'Removed answer-box copy');
 assert.equal(el('selfcheck-yes').textContent,'Pass');assert.equal(el('selfcheck-no').textContent,'Fail');
 const actions=el('selfcheck-actions'),scrolls=[];assert.equal(actions.firstElementChild,el('selfcheck-show'));assert.equal(el('selfcheck-next').parentNode,actions);assert.equal(actions.nextElementSibling,el('selfcheck-revise'));assert.equal(el('selfcheck-revise').nextElementSibling,el('selfcheck-reveal'));assert.ok(el('selfcheck-revise').classList.contains('selfcheck-revise'));
 actions.getBoundingClientRect=()=>({top:el('selfcheck-reveal').hidden?200:320});window.scrollBy=(x,y)=>scrolls.push(y);
 const finished={};
 for(const [button,key] of [['game-map','map'],['mode-flags','flags'],['game-flags-map','flags-map'],['game-shapes','shapes'],['game-borders','borders'],['mode-capitals','capitals'],['mode-water','water']]){
  click(button);assert.equal(game(),key);assert.equal(el('selfcheck-show').hidden,false);assert.equal(el('selfcheck-rating').hidden,true);assert.equal(el('selfcheck-answer').textContent,'');assert.equal(el('selfcheck-reveal').hidden,true);assert.equal(el('selfcheck-revise').hidden,true);assert.equal(el('selfcheck-next').hidden,true);assert.equal(el('selfcheck-actions').parentNode.firstElementChild,actions);
  if(['flags','flags-map','borders'].includes(key))assert.equal(el(['flags','flags-map'].includes(key)?'selfcheck-flag':'selfcheck-country-prompt').hidden,false);else assert.equal(el('selfcheck-map').hasAttribute('hidden'),false,key+' SVG prompt visible');
  if(['flags','borders'].includes(key))assert.equal(el('selfcheck-map').hasAttribute('hidden'),true);
  const baseLand=el('selfcheck-map').querySelector('.mode-country');assert.ok(baseLand,key+' correction map prepared');const id=read().games[key].selected;assert.ok(id);const started=performance.now();click('selfcheck-show');assert.equal(el('selfcheck-rating').hidden,false);assert.equal(read().games[key].answers[id],undefined,'Reveal does not classify');click('selfcheck-yes');assert.equal(el('selfcheck-next').hidden,false);assert.equal(el('selfcheck-rating').hidden,true);assert.equal(el('selfcheck-revise').hidden,false);assert.equal(el('selfcheck-revise').textContent,'Change to Fail');console.log(key+' rating: '+Math.round(performance.now()-started)+'ms');assert.equal(el('selfcheck-map').querySelector('.mode-country'),baseLand,key+' rating reuses prepared geometry');assert.equal(read().games[key].answers[id],'yes');assert.equal(el('selfcheck-known').textContent,'1');assert.equal(el('selfcheck-reveal').hidden,false);assert.ok(el('selfcheck-answer').textContent);assert.equal(el('selfcheck-map').hasAttribute('hidden'),false);assert.ok(el('selfcheck-map').querySelectorAll('path').length);
  assert.ok(el('selfcheck-map').querySelectorAll('.selfcheck-correct').length,key+' known answers are green');click('selfcheck-yes');assert.equal(el('selfcheck-known').textContent,'1');click('selfcheck-revise');assert.equal(el('selfcheck-known').textContent,'0');assert.equal(el('selfcheck-unknown').textContent,'1');assert.equal(el('selfcheck-revise').textContent,'Change to Pass');
  assert.equal(el('selfcheck-map').querySelector('.mode-country'),baseLand,key+' revision reuses geometry');assert.ok(el('selfcheck-map').querySelectorAll('.selfcheck-incorrect').length,key+' revised answers are red');assert.equal(el('selfcheck-map').querySelectorAll('.selfcheck-correct').length,0,key+' revision clears green');
  if(key==='borders')assert.ok(el('selfcheck-answer-list').children.length);
  click('selfcheck-next');assert.notEqual(read().games[key].selected,id);assert.equal(el('selfcheck-answer').textContent,'');click('selfcheck-show');click('selfcheck-no');assert.equal(el('selfcheck-unknown').textContent,'2');finished[key]=JSON.stringify(read().games[key].answers);
 }
 // Shared country filters keep self-check within scope and do not touch typed rounds.
 click('game-map');modes.setFilter('continent','Europe');modes.setFilter('category','landlocked');
 let selected=read().games.map.selected;assert.equal(run(`byId.get(${JSON.stringify(selected)}).properties.region`),'Europe');assert.equal(run(`categoryIds.get('landlocked').has(${JSON.stringify(selected)})`),true);
 assert.equal(el('shared-continent-card').parentNode,el('selfcheck-sidebar'));click('all-categories');assert.equal(run('randomCategory'),null);
 // Independent capital settings and water category intersection/empty handling.
 click('mode-capitals');modes.setFilter('continent','Oceania');assert.ok(el('selfcheck-visual-label').textContent.includes(require('../site/countries.json').countries.find(f=>f.properties.id===read().games.capitals.selected).properties.name),'Country prompt remains with the map');
 click('mode-water');assert.equal(document.querySelector('.water-categories').parentNode,el('selfcheck-sidebar'));
 const toggle=type=>document.querySelector('[data-water-category="'+type+'"]').onclick();for(const type of ['seas','straits','lakes','gulfs'])toggle(type);
 assert.ok(read().games.water.selected.startsWith('rivers-'));toggle('rivers');assert.equal(read().games.water.selected,null);assert.equal(el('selfcheck-rating').hidden,true);assert.match(el('selfcheck-empty').textContent,/No items/);click('water-all');assert.ok(read().games.water.selected);
 // Reset only this self-check, keeping other games and typed scores.
 click('selfcheck-reset');click('selfcheck-cancel-reset');assert.equal(el('selfcheck-unknown').textContent,'2');click('selfcheck-reset');click('selfcheck-confirm-reset');assert.equal(el('selfcheck-unknown').textContent,'0');assert.equal(JSON.stringify(read().games.flags.answers),finished.flags);
 click('style-type');assert.equal(window.GeominatorSelfCheck.active,false);assert.equal(el('selfcheck-workspace').hidden,true);assert.equal(el('water-workspace').hidden,false);assert.equal(document.querySelector('.water-categories').parentNode,el('water-sidebar'));
 click('mode-countries');click('game-map');assert.equal(el('country-workspace').hidden,false);assert.equal(el('shared-continent-card').parentNode,el('country-sidebar'));
 assert.deepEqual(JSON.parse(storage.get('geominator-countries-v1')).solved,typedBefore.countries.solved);assert.deepEqual(JSON.parse(storage.get('geominator-flags-v1')||'{"solved":[]}').solved,typedBefore.flags.solved);assert.deepEqual(JSON.parse(storage.get('geominator-water-v1')).answers,typedBefore.water.answers);
 const typed=JSON.parse(storage.get('geominator-games-v1'));assert.equal(typed.shapes.rounds.length,0);assert.equal(typed.borders.easy.rounds.length,0);assert.deepEqual(typed.capitals.answers,{});
 assert.deepEqual(errors,[]);console.log('Self-check UI passed for all seven games: hidden answers, Reveal then Pass/Fail, reversible classifications, reveal maps and border lists, next, country/capital/water filters, empty collections, reset isolation, return to typing and untouched typed scores.');
})();
