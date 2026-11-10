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
for(const name of ['vendor/d3.min.js','session.js','categories.js','filters.js','updates.js','map-settings.js','maritime.js','app.js','game-core.js','water.js','pronunciations.js','modes.js','selfcheck.js','study.js','placement.js','capital-recall.js','province.js'])vm.runInContext(fs.readFileSync(repo+'/site/'+name,'utf8'),context,{filename:name});
const el=id=>document.getElementById(id),click=id=>{assert.ok(el(id).onclick,id+' handler');el(id).onclick();},submit=id=>el(id).onsubmit({preventDefault(){}}),run=code=>vm.runInContext(code,context);
(async()=>{
 await new Promise(setImmediate);await new Promise(setImmediate);
 assert.equal(el('mode-review'),null);assert.equal(el('account-bar'),null);
 click('mode-province');await new Promise(setImmediate);await new Promise(setImmediate);
 assert.equal(el('province-workspace').hidden,false);assert.equal(el('country-workspace').hidden,true);assert.equal(el('practice-style').hidden,true);
 assert.equal(el('province-map').querySelectorAll('.province-state').length,50);
 const paths=()=>[...el('province-map').querySelectorAll('.province-state')],select=id=>{const p=paths().find(p=>p.__data__.properties.id===id);p.dispatchEvent(new window.Event('click'));};
 select('US-CA');assert.equal(el('province-question').textContent,'What’s this state?');
 el('province-input').value='wrong';submit('province-form');assert.equal(el('province-wrong').textContent,'1');
 el('province-input').value='California';submit('province-form');assert.match(el('province-feedback').textContent,/Correct/);assert.match(el('province-score').textContent,/1 \/ 50/);
 click('game-province-capitals');select('US-CA');assert.match(el('province-question').textContent,/California/);el('province-input').value='Sacramento';submit('province-form');assert.match(el('province-feedback').textContent,/Correct/);
 select('US-MN');el('province-input').value='St. Paul';submit('province-form');assert.match(el('province-feedback').textContent,/Correct/);
 click('province-unguess');assert.match(el('province-score').textContent,/1 \/ 50/);click('province-uncover');assert.match(el('province-feedback').textContent,/Saint Paul/);
 click('province-reset');click('province-cancel-reset');assert.match(el('province-score').textContent,/2 \/ 50/);click('province-reset');click('province-confirm-reset');assert.match(el('province-score').textContent,/0 \/ 50/);
 click('game-province');assert.match(el('province-score').textContent,/1 \/ 50/);click('province-random');assert.equal(el('province-form').hidden,false);
 click('mode-countries');assert.equal(el('province-workspace').hidden,true);assert.equal(el('country-workspace').hidden,false);assert.equal(el('mode-province').getAttribute('aria-pressed'),'false');
 click('mode-capitals');assert.equal(el('capital-workspace').hidden,false);click('mode-province');assert.equal(el('capital-workspace').hidden,true);
 const setCountry=async id=>{el('province-country').value=id;await el('province-country').onchange();};
 const usa=JSON.parse(storage.get('geominator-province-USA-v1'));
 assert.ok(el('province-map').querySelectorAll('.province-lakes path').length>0);
 assert.equal(el('province-map').querySelector('.province-lakes').getAttribute('pointer-events'),'none');
 await setCountry('FRA');assert.equal(paths().length,18);assert.match(el('province-score').textContent,/0 \/ 18/);assert.equal(el('province-map').querySelectorAll('.province-inset').length,5);
 for(const p of paths()){assert.ok(p.getAttribute('d'));assert.doesNotMatch(p.getAttribute('d'),/NaN|Infinity/);}
 const france=JSON.parse(fs.readFileSync(repo+'/site/provinces/FRA.json','utf8'));const target=france.features.find(f=>f.properties.name==='Île-de-France');
 select(target.properties.id);el('province-input').value='ile de france';submit('province-form');assert.match(el('province-feedback').textContent,/Correct/);
 click('game-province-capitals');select(target.properties.id);el('province-input').value='Paris';submit('province-form');assert.match(el('province-feedback').textContent,/Correct/);
 click('province-reset');click('province-confirm-reset');assert.match(el('province-score').textContent,/0 \/ 18/);
 click('game-province');assert.match(el('province-score').textContent,/1 \/ 18/);
 await setCountry('USA');assert.equal(paths().length,50);assert.deepEqual(JSON.parse(storage.get('geominator-province-USA-v1')).province.solved,usa.province.solved);
 await setCountry('FRA');assert.match(el('province-score').textContent,/1 \/ 18/);assert.equal(storage.get('geominator-province-country'),'FRA');
 const before=storage.get('geominator-province-FRA-v1');const lake=el('province-map').querySelector('.province-lakes path');lake.dispatchEvent(new window.Event('click'));assert.equal(storage.get('geominator-province-FRA-v1'),before);
 assert.deepEqual(errors,[]);console.log('Province UI passed: 50 selectable states, independent games, answers/aliases, retry, reveal, unguess, reset isolation and existing mode switching; Review today absent.');
})();
