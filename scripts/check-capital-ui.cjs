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
for(const name of ['vendor/d3.min.js','session.js','categories.js','filters.js','updates.js','map-settings.js','maritime.js','failures.js','app.js','game-core.js','water.js','pronunciations.js','modes.js','selfcheck.js','study.js','placement.js','capital-recall.js'])vm.runInContext(fs.readFileSync(repo+'/site/'+name,'utf8'),context,{filename:name});
const el=id=>document.getElementById(id),click=id=>{assert.ok(el(id).onclick,id+' handler');el(id).onclick();},submit=id=>el(id).onsubmit({preventDefault(){}}),run=code=>vm.runInContext(code,context);
(async()=>{
 await new Promise(setImmediate);await new Promise(setImmediate);assert.deepEqual(errors,[]);
 const saved=()=>JSON.parse(storage.get('geominator-games-v1')).capitals;
 click('mode-capitals');window.GeominatorModes.selectCapital('ZAF');
 assert.equal(el('capital-question').textContent,'What are the capitals of');assert.equal(el('capital-partial').hidden,false);assert.match(el('capital-found-count').textContent,/0 \/ 3/);
 const guess=text=>{el('capital-input').value=text;submit('capital-form');};
 guess('Cape Town');assert.equal(saved().answers.ZAF,undefined);assert.equal(el('capital-form').hidden,false);assert.equal(el('capital-input').value,'');assert.equal(document.activeElement,el('capital-input'));assert.equal(el('capital-score').textContent,'0 / 200');assert.match(el('capital-found-count').textContent,/1 \/ 3/);assert.equal(el('capital-found-list').querySelector('.capital-name-label').textContent,'✓ Cape Town');assert.equal(el('capital-revealed').hidden,true);
 guess('cape-town');assert.match(el('capital-feedback').textContent,/already counted/);assert.match(el('capital-found-count').textContent,/1 \/ 3/);
 guess('Johannesburg');assert.equal(el('capital-input').getAttribute('aria-invalid'),'true');assert.equal(saved().guesses.ZAF.length,1);
 window.GeominatorModes.selectCapital('FRA');assert.equal(el('capital-question').textContent,'What is the capital of');assert.equal(el('capital-partial').hidden,true);
 window.GeominatorModes.selectCapital('ZAF');assert.match(el('capital-found-count').textContent,/1 \/ 3/);
 guess('Pretoria');assert.equal(el('capital-form').hidden,false);assert.match(el('capital-found-count').textContent,/2 \/ 3/);guess('Bloemfontein');assert.equal(saved().answers.ZAF,'correct');assert.equal(el('capital-score').textContent,'1 / 200');assert.equal(el('capital-form').hidden,true);assert.equal(el('capital-revealed').hidden,false);assert.equal(document.activeElement,el('capital-next'));
 click('capital-unguess');assert.equal(el('capital-score').textContent,'0 / 200');assert.match(el('capital-found-count').textContent,/0 \/ 3/);guess('Pretoria');click('capital-uncover');assert.equal(saved().answers.ZAF,'revealed');assert.equal(el('capital-score').textContent,'0 / 200');assert.match(el('capital-answer').textContent,/Cape Town/);assert.match(el('capital-answer').textContent,/Bloemfontein/);
 run('randomIndex = () => '+require('../site/countries.json').countries.findIndex(f=>f.properties.id==='ZAF'));click('style-selfcheck');assert.equal(el('selfcheck-question'),null);assert.match(el('selfcheck-visual-label').textContent,/South Africa · 3 capitals/);click('selfcheck-show');click('selfcheck-yes');for(const cap of ['Pretoria','Cape Town','Bloemfontein'])assert.match(el('selfcheck-answer').textContent,new RegExp(cap));
 assert.deepEqual(errors,[]);console.log('Capital UI passed: unordered sets, partial count/list, no early score or reveal, aliases, retries, saved country switching, final focus, uncover/unguess, singular prompt and full-set Self-check.');
})();
