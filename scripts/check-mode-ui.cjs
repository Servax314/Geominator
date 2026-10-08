// Optional DOM integration check: make linkedom 0.18.x available through NODE_PATH.
// This validates real D3/DOM interactions; it is not browser visual QA.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {parseHTML}=require('linkedom');const repo=require('node:path').resolve(__dirname,'..');
const {window}=parseHTML(fs.readFileSync(repo+'/dist/index.html','utf8'));const {document}=window;
// Supply browser-only focus, storage and SVG zoom hooks; map geometry and DOM rendering use real D3.
let active=document.body;Object.defineProperty(document,'activeElement',{get:()=>active});
window.HTMLElement.prototype.focus=function(){active=this;};window.HTMLElement.prototype.select=function(){active=this;};
Object.defineProperty(window.HTMLSelectElement.prototype,'value',{get(){return ((o)=>o?(o.getAttribute('value')??o.textContent):'')(Array.from(this.options).find(x=>x.hasAttribute('selected'))||this.options[0]);},set(value){for(const o of this.options){if((o.getAttribute('value')??o.textContent)===String(value))o.setAttribute('selected','');else o.removeAttribute('selected');}}});
window.HTMLElement.prototype.showModal=function(){this.open=true;};window.HTMLElement.prototype.close=function(){this.open=false;};
window.HTMLElement.prototype.scrollIntoView=function(){};
const storage=new Map(),errors=[];const context=vm.createContext({window,document,console:{log:console.log,error:error=>errors.push(error)},setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:()=>1,cancelAnimationFrame(){},navigator:{maxTouchPoints:0},SVGElement:window.SVGElement,Element:window.Element,performance,crypto:require('node:crypto').webcrypto,Uint32Array,Event:window.Event,AbortController,matchMedia:()=>({matches:true}),localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},fetch:async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(repo+'/dist/'+url.split('?')[0],'utf8'))})});
window.getComputedStyle=el=>({getPropertyValue:key=>el.style[key]||''});
for(const name of ['vendor/d3.min.js','session.js','categories.js','updates.js','app.js','game-core.js','modes.js'])vm.runInContext(fs.readFileSync(repo+'/dist/'+name,'utf8'),context,{filename:name});
const el=id=>document.getElementById(id),click=id=>{assert.ok(el(id).onclick,id+' handler');el(id).onclick();},submit=id=>el(id).onsubmit({preventDefault(){}}),run=code=>vm.runInContext(code,context);
(async()=>{
 await new Promise(setImmediate);await new Promise(setImmediate);assert.deepEqual(errors,[],'Initialization errors');
 click('game-borders');assert.deepEqual(errors,[]);assert.equal(el('country-workspace').hidden,true);assert.equal(el('border-workspace').hidden,false);assert.equal(el('border-map-card').hidden,true);assert.match(el('border-score').textContent,/…/);
 el('mode-continent').value='Europe';el('mode-category').value='landlocked';el('mode-category').onchange();
 click('game-map');assert.equal(run('randomContinent'),'Europe');assert.equal(run('randomCategory'),'landlocked');assert.equal(el('mode-category').value,'landlocked');
 click('game-borders');el('border-input').value='nonsense';submit('border-form');assert.ok(el('border-entries').querySelector('.wrong'));assert.equal(el('border-map-card').hidden,true);
 click('border-submit');assert.equal(el('border-map-card').hidden,false);assert.equal(el('border-correction').hidden,false);assert.ok(el('border-map').querySelectorAll('path').length>200);assert.doesNotMatch(el('border-score').textContent,/…/);
 const score=el('border-score').textContent;click('border-submit');assert.equal(el('border-score').textContent,score);
 el('border-difficulty').value='hard';el('border-difficulty').onchange();assert.equal(el('border-map-card').hidden,true);
 el('border-input').value='nonsense';submit('border-form');assert.equal(el('border-entries').querySelectorAll('.wrong,.correct').length,0,'Hard mode leaks no judgment');assert.doesNotMatch(el('border-feedback').textContent,/incorrect|correct|neighbour/i);assert.equal(el('border-map-card').hidden,true);
 el('border-entries').querySelector('button').onclick();assert.equal(el('border-entries').children.length,0);
 click('border-submit');assert.equal(el('border-correction').hidden,false);
 const countrySnapshot=storage.get('geominator-countries-v1');click('mode-capitals');assert.equal(el('mode-category').value,'','Capital filters are independent');assert.equal(el('capital-workspace').hidden,false);assert.equal(el('border-workspace').hidden,true);assert.equal(el('capital-map').querySelectorAll('.mode-capital-pin').length,206);
 el('capital-picker').value='FRA';el('capital-picker').onchange();assert.equal(el('capital-country').textContent,'France');assert.equal(el('capital-form').hidden,false);assert.equal(el('capital-revealed').hidden,true);
 el('capital-input').value='Lyon';submit('capital-form');assert.equal(el('capital-input').getAttribute('aria-invalid'),'true');assert.equal(el('capital-form').hidden,false);
 el('capital-input').value='Paris';submit('capital-form');assert.equal(el('capital-form').hidden,true);assert.equal(el('capital-answer').textContent,'Paris');assert.equal(el('capital-score').textContent,'1 / 200');
 assert.equal(storage.get('geominator-countries-v1'),countrySnapshot,'Capital play must not change country progress');
 click('capital-unguess');assert.equal(el('capital-score').textContent,'0 / 200');assert.equal(el('capital-form').hidden,false);
 click('capital-uncover');assert.equal(el('capital-score').textContent,'0 / 200');assert.match(el('capital-progress-note').textContent,/1 uncovered/);
 el('mode-category').value='islands';el('mode-category').onchange();click('mode-countries');assert.equal(el('mode-category').value,'landlocked');click('mode-capitals');assert.equal(el('mode-category').value,'islands');
 assert.ok(JSON.parse(storage.get('geominator-games-v1')).borders.hard.rounds.length);
 assert.deepEqual(errors,[]);console.log('DOM integration passed: both game UIs, hidden hard-mode feedback/count/map, correction map paths, shared and independent filters, capital map pins, wrong/retry/correct/uncover/unguess, and session isolation.');
})();
