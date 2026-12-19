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
const storage=new Map(JSON.parse(process.env.PROVINCE_SNAPSHOT||'[]')),errors=[];const context=vm.createContext({window,document,console:{log:console.log,error:error=>errors.push(error)},setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:()=>1,cancelAnimationFrame(){},navigator:{maxTouchPoints:0},SVGElement:window.SVGElement,Element:window.Element,performance,crypto:require('node:crypto').webcrypto,Uint32Array,Event:window.Event,AbortController,matchMedia:()=>({matches:true}),localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},fetch:async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(repo+'/site/'+url.split('?')[0],'utf8'))})});
window.getComputedStyle=el=>({getPropertyValue:key=>el.style[key]||''});
for(const name of ['vendor/d3.min.js','session.js','categories.js','filters.js','updates.js','map-settings.js','maritime.js','failures.js','app.js','game-core.js','water.js','pronunciations.js','province-catalog.js','modes.js','selfcheck.js','study.js','placement.js','capital-recall.js','province.js'])vm.runInContext(fs.readFileSync(repo+'/site/'+name,'utf8'),context,{filename:name});
const el=id=>document.getElementById(id),click=id=>{assert.ok(el(id).onclick,id+' handler');el(id).onclick();},submit=id=>el(id).onsubmit({preventDefault(){}}),run=code=>vm.runInContext(code,context);
(async()=>{
 await new Promise(setImmediate);await new Promise(setImmediate);
 if(process.argv.includes('--resume-province')){
  assert.equal(window.GeominatorModes.activeGame,'province-locate');
  assert.equal(el('province-division').value,'regions');
  assert.match(el('province-score').textContent,/1 \/ 18/);
  assert.equal(el('province-map').querySelector('.province-state.selected'),null);
  assert.equal(el('province-map').querySelectorAll('.province-state.solved').length,1);
  assert.deepEqual(errors,[]);return;
 }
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
 await setCountry('FRA');assert.equal(paths().length,101);assert.match(el('province-score').textContent,/0 \/ 101/);assert.equal(el('province-map').querySelectorAll('.province-inset').length,5);
 for(const p of paths()){assert.ok(p.getAttribute('d'));assert.doesNotMatch(p.getAttribute('d'),/NaN|Infinity/);}
 const france=JSON.parse(fs.readFileSync(repo+'/site/provinces/FRA.json','utf8'));const target=france.features.find(f=>f.properties.code==='33');
 select(target.properties.id);el('province-input').value='Gironde (33)';submit('province-form');assert.match(el('province-feedback').textContent,/Correct/);
 click('game-province-capitals');select(target.properties.id);el('province-input').value='Bordeaux';submit('province-form');assert.match(el('province-feedback').textContent,/Correct/);
 click('province-reset');click('province-confirm-reset');assert.match(el('province-score').textContent,/0 \/ 101/);
 click('game-province');assert.match(el('province-score').textContent,/1 \/ 101/);
 await setCountry('USA');assert.equal(paths().length,50);assert.deepEqual(JSON.parse(storage.get('geominator-province-USA-v1')).province.solved,usa.province.solved);
 await setCountry('FRA');assert.match(el('province-score').textContent,/1 \/ 101/);assert.equal(storage.get('geominator-province-country'),'FRA');
 const before=storage.get('geominator-province-FRA-departments-v1');const lake=el('province-map').querySelector('.province-lakes path');lake.dispatchEvent(new window.Event('click'));assert.equal(storage.get('geominator-province-FRA-departments-v1'),before);
 const typedFrance=JSON.parse(storage.get('geominator-province-FRA-departments-v1')).province;
 run('window.savedProvincePick=randomIndex;randomIndex=length=>length-1');
 click('province-style-selfcheck');assert.equal(paths().find(p=>p.classList.contains('selected')).__data__.properties.id,france.features.at(-1).properties.id,'First Self-check pick uses randomness, not alphabetical order');
 click('province-random');assert.equal(paths().find(p=>p.classList.contains('selected')).__data__.properties.id,france.features.at(-2).properties.id,'Skipping randomly picks another unrated feature');
 run('randomIndex=window.savedProvincePick');
 assert.equal(el('province-form').hidden,true);assert.equal(el('province-reveal').hidden,false);assert.equal(el('province-rating'),null,'No separate rating step');
 const seen=new Set();
 for(let n=0;n<101;n++){
  const selected=paths().find(p=>p.classList.contains('selected'));assert.ok(selected);assert.ok(!seen.has(selected.__data__.properties.id));seen.add(selected.__data__.properties.id);
  assert.equal(el('province-question').textContent,'What’s this department?');assert.equal(selected.getAttribute('aria-label'),'Unanswered department');
  click('province-reveal');assert.equal(el('province-question').textContent,selected.__data__.properties.name+' ('+selected.__data__.properties.code+')');
  assert.equal(el('province-next').hidden,false);assert.equal(el('province-revise').textContent,'Mark as Fail');if(n===0){click('province-revise');assert.equal(el('province-wrong').textContent,'1');click('province-revise');assert.equal(el('province-wrong').textContent,'0');}
  click('province-next');
 }
 assert.match(el('province-score').textContent,/101 \/ 101/);assert.match(el('province-feedback').textContent,/reviewed every/);assert.equal(el('province-random').disabled,true);
 assert.deepEqual(JSON.parse(storage.get('geominator-province-FRA-departments-v1')).province,typedFrance,'Self-check does not modify typed session');
 click('province-reset');click('province-confirm-reset');assert.match(el('province-score').textContent,/0 \/ 101/);
 click('province-style-type');assert.match(el('province-score').textContent,/1 \/ 101/);
 select(target.properties.id);assert.equal(el('province-question').textContent,'Gironde (33)');
 await setCountry('USA');run('window.savedProvincePick=randomIndex;randomIndex=length=>length-1');click('province-style-selfcheck');assert.equal(paths().find(p=>p.classList.contains('selected')).__data__.properties.id,JSON.parse(fs.readFileSync(repo+'/site/provinces/USA.json','utf8')).features.at(-1).properties.id,'US states use the same random picker');run('randomIndex=window.savedProvincePick');assert.match(el('province-score').textContent,/0 \/ 50/);click('province-reveal');click('province-next');assert.match(el('province-score').textContent,/1 \/ 50/);
 click('game-province-capitals');assert.match(el('province-score').textContent,/0 \/ 50/);click('province-reveal');click('province-style-type');assert.match(el('province-score').textContent,/0 \/ 50/);
 click('mode-countries');assert.equal(el('province-style').hidden,true);
 click('mode-province');await setCountry('FRA');click('province-style-type');click('game-province');
 for(const code of ['75','01','2A','2B','971','976']){
  const f=france.features.find(f=>f.properties.code===code);select(f.properties.id);
  if(el('province-unguess').hidden===false)click('province-unguess');
  el('province-input').value=code.toLowerCase();submit('province-form');assert.match(el('province-feedback').textContent,/Correct/,'Accept department '+code);
  assert.equal(el('province-question').textContent,f.properties.name+' ('+code+')');click('province-unguess');
  el('province-input').value=f.properties.name;submit('province-form');assert.match(el('province-feedback').textContent,/Correct/,'Still accept name '+f.properties.name);
 }
 const ain=france.features.find(f=>f.properties.code==='01');select(ain.properties.id);click('province-unguess');el('province-input').value='1';submit('province-form');assert.match(el('province-feedback').textContent,/Correct/);
 click('game-province-capitals');const paris=france.features.find(f=>f.properties.code==='75');select(paris.properties.id);el('province-input').value='75';submit('province-form');assert.match(el('province-feedback').textContent,/Not quite/,'Number is not a capital answer');el('province-input').value='Paris';submit('province-form');assert.match(el('province-feedback').textContent,/Correct/);
 const change=async(field,value)=>{el(field).value=value;await el(field).onchange();};
 const guess=text=>{el('province-input').value=text;submit('province-form');};
 const score=(n,total)=>assert.equal(el('province-score').textContent,n+' / '+total);
 const visible=()=>[...document.querySelectorAll('[data-province-game]')].filter(b=>!b.hidden).map(b=>b.textContent);
 assert.deepEqual(visible(),['Name','Locate','Préfecture','Number','From number','Région']);
 click('game-province-number');select('FR-DEP-2A');assert.doesNotMatch(el('province-question').textContent,/2A/);
 guess('Corse-du-Sud');score(0,101);guess('2a');score(1,101);
 select('FR-DEP-01');guess('1');score(2,101);
 await change('province-region','FR-REG-53');score(0,4);assert.equal(paths().length,4);
 select('FR-DEP-29');guess('29');score(1,4);
 click('game-province-from-number');score(0,4);
 const code=el('province-question').textContent.match(/(\d+)\?/)[1];
 assert.ok(['22','29','35','56'].includes(code));assert.ok(!paths().some(p=>p.classList.contains('selected')));
 guess(code);score(0,4);guess(france.features.find(f=>f.properties.code===code).properties.name);score(1,4);
 click('game-province-region');score(0,101);assert.equal(el('province-region-field').hidden,true);
 select('FR-DEP-29');guess('Bretagne');score(1,101);
 click('game-province-number');score(1,4);click('province-reset');click('province-confirm-reset');score(0,4);
 await change('province-region','');score(2,101);
 await change('province-division','regions');score(0,18);
 assert.deepEqual(visible(),['Name','Locate','Capital']);assert.equal(paths().length,18);
 assert.equal(el('province-map').querySelectorAll('.province-inset').length,5);
 select('FR-REG-53');guess('Brittany');score(1,18);
 click('game-province-capitals');select('FR-REG-53');guess('Rennes');score(1,18);
 click('game-province-locate');score(0,18);
 const goal=paths().find(p=>el('province-question').textContent==='Find '+p.__data__.properties.name+' on the map.');
 assert.ok(goal);assert.ok(!paths().some(p=>p.classList.contains('selected')));
 select(paths().find(p=>p!==goal).__data__.id);score(0,18);assert.equal(el('province-wrong').textContent,'1');
 select(goal.__data__.id);score(1,18);assert.ok(goal.classList.contains('selected'));
 click('province-style-selfcheck');score(0,18);assert.ok(!paths().some(p=>p.classList.contains('selected')));
 click('province-reveal');score(1,18);assert.ok(paths().some(p=>p.classList.contains('selected')));
 click('province-style-type');score(1,18);
 await setCountry('USA');assert.equal(el('province-division-field').hidden,true);
 assert.deepEqual(visible(),['Name','Locate','Capital','Abbreviation']);
 click('game-province-abbreviation');select('US-CA');guess('California');score(0,50);guess('ca');score(1,50);
 await setCountry('FRA');score(1,18);click('game-province-locate');score(1,18);
 const resumed=require('node:child_process').spawnSync(process.execPath,[__filename,'--resume-province'],{env:{...process.env,PROVINCE_SNAPSHOT:JSON.stringify([...storage])},encoding:'utf8'});
 assert.equal(resumed.status,0,resumed.stderr||resumed.stdout);
 console.log('Province divisions, region filters, isolated resets, codes both ways, abbreviations, Locate and browser reload passed.');
 assert.deepEqual(errors,[]);console.log('Province UI passed: 50 selectable states, independent games, answers/aliases, retry, reveal, unguess, reset isolation and existing mode switching; Review today absent.');
})();
