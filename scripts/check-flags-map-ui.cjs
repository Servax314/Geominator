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
if(process.argv.includes('--resume-flags-map'))storage.set('geominator-games-v1',JSON.stringify({game:'flags-map',flagGame:'flags-map'}));
for(const name of ['vendor/d3.min.js','session.js','categories.js','filters.js','updates.js','map-settings.js','maritime.js','failures.js','app.js','game-core.js','water.js','pronunciations.js','modes.js','selfcheck.js','study.js','placement.js','capital-recall.js'])vm.runInContext(fs.readFileSync(repo+'/site/'+name,'utf8'),context,{filename:name});
const el=id=>document.getElementById(id),click=id=>{assert.ok(el(id).onclick,id+' handler');el(id).onclick();},submit=id=>el(id).onsubmit({preventDefault(){}}),run=code=>vm.runInContext(code,context);
(async()=>{
 await new Promise(setImmediate);await new Promise(setImmediate);assert.deepEqual(errors,[]);
 const state=k=>JSON.parse(storage.get(k)||'{}');
 if(process.argv.includes('--resume-flags-map')){assert.equal(window.GeominatorModes.activeGame,'flags-map');assert.equal(el('country-map-card').hidden,false);}
 click('game-map');const countriesBefore=state('geominator-countries-v1').solved;
 click('game-flags-map');assert.equal(window.GeominatorModes.activeGame,'flags-map');assert.equal(el('game-flags').hidden,false);assert.equal(el('game-flags-map').hidden,false);assert.equal(el('country-map-card').hidden,false);assert.equal(el('country-map-card').parentNode,el('country-workspace'));assert.equal(el('flag-preview').parentNode,el('country-map-card'));assert.equal(el('flag-content').hidden,true);assert.equal(el('flag-preview').hidden,false);
 run("chooseCountry(byId.get('FRA'))");assert.equal(el('flag-preview').textContent,run("byId.get('FRA').properties.flag"));run("submitGuess('France')");assert.ok(state('geominator-flags-map-v1').solved.includes('FRA'));assert.deepEqual(state('geominator-flags-v1').solved||[],[]);
 // Actual D3 map interaction selects a new flag while the map remains visible.
 const mapCountry=Array.from(el('world-map').querySelectorAll('.country')).find(n=>n.__data__?.properties.id==='DEU');assert.ok(mapCountry);mapCountry.dispatchEvent(new window.Event('click',{bubbles:true}));assert.equal(run('selected.properties.id'),'DEU');assert.equal(el('flag-preview').textContent,run("byId.get('DEU').properties.flag"));assert.equal(el('country-map-card').hidden,false);
 run("submitGuess('wrong')");assert.equal(el('country-map-card').hidden,false);run('uncoverCountry()');assert.ok(state('geominator-flags-map-v1').revealed.includes('DEU'));const mapSolved=state('geominator-flags-map-v1').solved;
 click('game-flags');assert.equal(el('country-map-card').hidden,true);assert.equal(el('flag-content').hidden,false);assert.equal(el('flag-preview').closest('section'),el('flag-prompt-card'));assert.equal(el('solved-count').textContent,'0');run("chooseCountry(byId.get('FRA'));submitGuess('France')");assert.ok(state('geominator-flags-v1').solved.includes('FRA'));assert.deepEqual(state('geominator-flags-map-v1').solved,mapSolved);
 click('game-flags-map');assert.equal(el('solved-count').textContent,'2');assert.equal(el('country-map-card').hidden,false);click('mode-capitals');click('mode-flags');assert.equal(window.GeominatorModes.activeGame,'flags-map');assert.equal(el('country-map-card').hidden,false);click('restart');click('confirm-reset');assert.equal(el('solved-count').textContent,'0');assert.ok(state('geominator-flags-v1').solved.includes('FRA'));assert.deepEqual(state('geominator-countries-v1').solved,countriesBefore);
 click('mode-countries');assert.equal(el('flag-preview').hidden,true);assert.equal(el('country-map-card').parentNode,el('country-workspace'));assert.equal(el('game-flags-map').hidden,true);assert.equal(el('game-flags').hidden,true);
 assert.deepEqual(errors,[]);console.log('Flags map UI passed: both games, visible/selectable map, flag prompt retained, retry/uncover, independent sessions and reset, remembered navigation and restored map layout.');
})();
