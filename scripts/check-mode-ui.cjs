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
for(const name of ['vendor/d3.min.js','session.js','categories.js','updates.js','map-settings.js','app.js','game-core.js','modes.js'])vm.runInContext(fs.readFileSync(repo+'/dist/'+name,'utf8'),context,{filename:name});
const el=id=>document.getElementById(id),click=id=>{assert.ok(el(id).onclick,id+' handler');el(id).onclick();},submit=id=>el(id).onsubmit({preventDefault(){}}),run=code=>vm.runInContext(code,context);
(async()=>{
 await new Promise(setImmediate);await new Promise(setImmediate);assert.deepEqual(errors,[],'Initialization errors');
 const sidebarCards=[el('shared-continent-card'),el('shared-category-card')];
 assert.equal(document.querySelector('.shared-filters'),null,'No duplicate top filters');
 const setFilter=(type,value)=>window.GeominatorModes.setFilter(type,value);
 const tab=(target='border-input',extra={})=>{let prevented=false;window.GeominatorModes.handleKeydown({key:'Tab',target:el(target),preventDefault(){prevented=true;},...extra});return prevented;};
 const state=()=>JSON.parse(storage.get('geominator-games-v1'));
 click('game-borders');assert.deepEqual(errors,[]);assert.equal(el('country-workspace').hidden,true);assert.equal(el('border-workspace').hidden,false);assert.equal(el('border-map-card').hidden,true);assert.equal(el('border-round-count').textContent,'0');assert.equal(el('border-asked-count').textContent,'0');assert.equal(el('border-incorrect-count').textContent,'0');
 assert.equal(sidebarCards[0].parentNode,el('border-sidebar'));
 setFilter('continent','Europe');setFilter('category','landlocked');
 assert.equal(document.querySelector('[data-category="landlocked"]').getAttribute('aria-pressed'),'true');
 click('game-map');assert.equal(run('randomContinent'),'Europe');assert.equal(run('randomCategory'),'landlocked');assert.equal(sidebarCards[0].parentNode,el('country-sidebar'));
 click('game-borders');el('border-input').value='nonsense';submit('border-form');assert.ok(el('border-entries').querySelector('.wrong'));assert.equal(el('border-map-card').hidden,true);
 const oldId=state().borders.easy.current.id;click('border-random');assert.notEqual(state().borders.easy.current.id,oldId);assert.equal(state().borders.easy.current.entries.length,0);assert.equal(state().borders.easy.rounds.length,0,'Skip does not submit');
 const oldTabId=state().borders.easy.current.id;assert.equal(tab(),true);assert.notEqual(state().borders.easy.current.id,oldTabId);assert.equal(tab('border-input',{shiftKey:true}),false);assert.equal(tab('border-input',{ctrlKey:true}),false);const dispatched=new window.Event('keydown',{bubbles:true,cancelable:true});Object.defineProperty(dispatched,'key',{value:'Tab'});const beforeDispatch=state().borders.easy.current.id;el('border-input').dispatchEvent(dispatched);assert.equal(dispatched.defaultPrevented,true);assert.notEqual(state().borders.easy.current.id,beforeDispatch,'Page keyboard handler routes Tab to the border game');assert.equal(tab('border-difficulty'),false);
 click('border-submit');assert.equal(el('border-map-card').hidden,false);assert.equal(el('border-correction').hidden,false);assert.equal(el('border-map-card').parentNode,document.querySelector('.border-content'));assert.ok(document.querySelector('.border-content').classList.contains('show-correction-map'));assert.ok(el('border-map').querySelectorAll('path').length>600);assert.equal(Number(el('border-asked-count').textContent),Number(el('border-correct-count').textContent)+Number(el('border-missed-count').textContent));
 const score=el('border-asked-count').textContent;click('border-submit');assert.equal(el('border-asked-count').textContent,score);
 const priorMax=score;const oldScale=el('border-map').__zoom.k;click('border-zoom-in');assert.ok(el('border-map').__zoom.k>=oldScale);const preservedScale=el('border-map').__zoom.k;click('border-random');assert.equal(el('border-map-card').hidden,true);assert.equal(document.querySelector('.border-content').classList.contains('show-correction-map'),false);assert.equal(el('border-asked-count').textContent,priorMax,'Previous denominator is retained');click('border-submit');assert.equal(el('border-map').__zoom.k,preservedScale,'Border random keeps zoom');
 setFilter('category','islands');assert.equal(state().borders.easy.current,null);assert.equal(el('border-random').disabled,true);assert.equal(el('border-map-card').hidden,true);setFilter('category',null);
 for(let i=0;i<20;i++){click('border-random');const id=state().borders.easy.current.id;assert.ok(require('../dist/mode-data.json').countries[id].borders.length);}
 el('border-difficulty').value='hard';el('border-difficulty').onchange();assert.equal(el('border-map-card').hidden,true);
 el('border-input').value='nonsense';submit('border-form');assert.equal(el('border-entries').querySelectorAll('.wrong,.correct').length,0,'Hard mode leaks no judgment');assert.doesNotMatch(el('border-feedback').textContent,/incorrect|correct|neighbour/i);assert.equal(el('border-map-card').hidden,true);
 el('border-entries').querySelector('button').onclick();assert.equal(el('border-entries').children.length,0);
 click('border-submit');assert.equal(el('border-correction').hidden,false);
 setFilter('continent','Oceania');setFilter('category',null);assert.equal(state().borders.hard.current.id,'PNG');
 el('border-input').value='France';submit('border-form');const previousIncorrect=Number(el('border-incorrect-count').textContent);click('border-submit');assert.equal(Number(el('border-incorrect-count').textContent),previousIncorrect+1);
 assert.equal(el('border-random').disabled,true);assert.equal(el('border-next').disabled,true);const completedRounds=state().borders.hard.rounds.length;tab();assert.equal(state().borders.hard.rounds.length,completedRounds);assert.equal(state().borders.hard.current.id,'PNG');assert.equal(el('border-map-card').hidden,false);assert.match(el('border-feedback').textContent,/complete/);
 setFilter('continent',null);for(let i=0;i<20;i++){click('border-random');assert.equal(state().borders.hard.rounds.some(r=>r.id===state().borders.hard.current.id),false,'Submitted countries never reappear');}
 const countrySnapshot=storage.get('geominator-countries-v1');click('mode-capitals');assert.equal(document.querySelector('[data-category="islands"]').getAttribute('aria-pressed'),'false','Capital filters are independent');assert.equal(sidebarCards[0].parentNode,el('capital-sidebar'));assert.equal(el('capital-workspace').hidden,false);assert.equal(el('border-workspace').hidden,true);assert.equal(el('capital-map').querySelectorAll('.mode-capital-pin').length,618);
 el('capital-picker').value='FRA';el('capital-picker').onchange();assert.equal(el('capital-country').textContent,'France');assert.equal(el('capital-form').hidden,false);assert.equal(el('capital-revealed').hidden,true);
 el('capital-input').value='Lyon';submit('capital-form');assert.equal(el('capital-input').getAttribute('aria-invalid'),'true');assert.equal(el('capital-form').hidden,false);
 el('capital-input').value='Paris';submit('capital-form');assert.equal(el('capital-form').hidden,true);assert.equal(el('capital-answer').textContent,'Paris');assert.equal(el('capital-score').textContent,'1 / 200');
 assert.equal(storage.get('geominator-countries-v1'),countrySnapshot,'Capital play must not change country progress');
 click('capital-unguess');assert.equal(el('capital-score').textContent,'0 / 200');assert.equal(el('capital-form').hidden,false);
 click('capital-uncover');assert.equal(el('capital-score').textContent,'0 / 200');assert.match(el('capital-progress-note').textContent,/1 uncovered/);
 setFilter('category','islands');assert.equal(document.querySelector('[data-category="islands"]').getAttribute('aria-pressed'),'true');
 const capScale=el('capital-map').__zoom.k;click('capital-zoom-in');assert.ok(el('capital-map').__zoom.k>capScale);const capZoom=el('capital-map').__zoom.k;assert.equal(tab('capital-input'),true);assert.equal(el('capital-map').__zoom.k,capZoom,'Capital random keeps zoom');
 const beforeRepeat=state().capitals.selected;assert.equal(tab('capital-input',{repeat:true}),true);assert.equal(state().capitals.selected,beforeRepeat);
 el('info-dialog').open=true;assert.equal(tab('capital-input'),false);el('info-dialog').open=false;
 for(let i=0;i<12;i++)click('capital-zoom-in');assert.equal(el('capital-map').__zoom.k,20);click('capital-map-reset');assert.equal(el('capital-map').__zoom.k,1);
 click('mode-countries');assert.equal(document.querySelector('[data-category="islands"]').getAttribute('aria-pressed'),'false');click('mode-capitals');assert.equal(document.querySelector('[data-category="islands"]').getAttribute('aria-pressed'),'true');
 assert.equal(document.querySelectorAll('#shared-continent-card').length,1);assert.equal(document.querySelectorAll('#shared-category-card').length,1);
 assert.ok(JSON.parse(storage.get('geominator-games-v1')).borders.hard.rounds.length);
 assert.deepEqual(errors,[]);console.log('DOM integration passed: both game UIs, hidden hard-mode feedback/map, submitted-round statistics, no-repeat pools and exhaustion, skips, neighbour-only pool, correction map paths, reused sidebar filters, uniform Tab and zoom, capital map pins, wrong/retry/correct/uncover/unguess, and session isolation.');
})();
