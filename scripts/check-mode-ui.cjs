// Optional DOM integration check: make linkedom 0.18.x available through NODE_PATH.
// This validates real D3/DOM interactions; it is not browser visual QA.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const waterTotal=require('../site/water-data.json').features.length;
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
 await new Promise(setImmediate);await new Promise(setImmediate);assert.deepEqual(errors,[],'Initialization errors');
 const sidebarCards=[el('shared-continent-card'),el('shared-category-card')];
 assert.equal(document.querySelector('.shared-filters'),null,'No duplicate top filters');
 const setFilter=(type,value)=>window.GeominatorModes.setFilter(type,value);
 const tab=(target='border-input',extra={})=>{let prevented=false;window.GeominatorModes.handleKeydown({key:'Tab',target:el(target),preventDefault(){prevented=true;},...extra});return prevented;};
 const state=()=>JSON.parse(storage.get('geominator-games-v1'));
 if(!process.argv.includes('--flags-only')){
 click('game-borders');assert.deepEqual(errors,[]);assert.equal(el('country-workspace').hidden,true);assert.equal(el('border-workspace').hidden,false);assert.equal(el('border-map-card').hidden,true);assert.equal(el('border-elapsed-time').textContent,'00:00');assert.match(el('border-timer-status').textContent,/first answer/);assert.equal(el('border-round-count').textContent,'0');assert.equal(el('border-asked-count').textContent,'0');assert.equal(el('border-incorrect-count').textContent,'0');
 assert.equal(sidebarCards[0].parentNode,el('border-sidebar'));
 setFilter('continent','Europe');setFilter('category','landlocked');
 assert.equal(document.querySelector('[data-category="landlocked"]').getAttribute('aria-pressed'),'true');
 click('game-map');assert.equal(run('randomContinent'),'Europe');assert.equal(run('randomCategory'),'landlocked');assert.equal(sidebarCards[0].parentNode,el('country-sidebar'));
 click('game-borders');el('border-input').value='nonsense';submit('border-form');assert.ok(el('border-entries').querySelector('.wrong'));assert.equal(el('border-map-card').hidden,true);
 assert.ok(state().borders.easy.startedAt>0);assert.match(el('border-timer-status').textContent,/Running/);const oldId=state().borders.easy.current.id;click('border-random');assert.notEqual(state().borders.easy.current.id,oldId);assert.equal(state().borders.easy.current.entries.length,0);assert.equal(state().borders.easy.rounds.length,0,'Skip does not submit');
 const oldTabId=state().borders.easy.current.id;assert.equal(tab(),true);assert.notEqual(state().borders.easy.current.id,oldTabId);assert.equal(tab('border-input',{shiftKey:true}),false);assert.equal(tab('border-input',{ctrlKey:true}),false);const dispatched=new window.Event('keydown',{bubbles:true,cancelable:true});Object.defineProperty(dispatched,'key',{value:'Tab'});const beforeDispatch=state().borders.easy.current.id;el('border-input').dispatchEvent(dispatched);assert.equal(dispatched.defaultPrevented,true);assert.notEqual(state().borders.easy.current.id,beforeDispatch,'Page keyboard handler routes Tab to the border game');assert.equal(tab('border-difficulty'),false);
 click('border-submit');assert.equal(el('border-map-card').hidden,false);assert.equal(el('border-correction').hidden,false);assert.equal(el('border-map-card').parentNode,document.querySelector('.border-content'));assert.ok(document.querySelector('.border-content').classList.contains('show-correction-map'));assert.ok(el('border-map').querySelectorAll('path').length>600);assert.equal(Number(el('border-asked-count').textContent),Number(el('border-correct-count').textContent)+Number(el('border-missed-count').textContent));
 const score=el('border-asked-count').textContent;click('border-submit');assert.equal(el('border-asked-count').textContent,score);
 const priorMax=score;const oldScale=el('border-map').__zoom.k;click('border-zoom-in');assert.ok(el('border-map').__zoom.k>=oldScale);const preservedScale=el('border-map').__zoom.k;click('border-random');assert.equal(el('border-map-card').hidden,true);assert.equal(document.querySelector('.border-content').classList.contains('show-correction-map'),false);assert.equal(el('border-asked-count').textContent,priorMax,'Previous denominator is retained');click('border-submit');assert.equal(el('border-map').__zoom.k,preservedScale,'Border random keeps zoom');
 setFilter('category','islands');assert.ok(state().borders.easy.current.targets.some(id=>id.startsWith('oceans-')||id.startsWith('seas-')));assert.equal(el('border-random').disabled,false);assert.equal(el('border-map-card').hidden,true);setFilter('category',null);
 for(let i=0;i<20;i++){click('border-random');const id=state().borders.easy.current.id;assert.ok(state().borders.easy.current.targets.length);}
 el('border-difficulty').value='hard';el('border-difficulty').onchange();assert.equal(el('border-map-card').hidden,true);
 el('border-input').value='nonsense';submit('border-form');assert.equal(el('border-entries').querySelectorAll('.wrong,.correct').length,0,'Hard mode leaks no judgment');assert.doesNotMatch(el('border-feedback').textContent,/incorrect|correct|neighbour/i);assert.equal(el('border-map-card').hidden,true);
 el('border-entries').querySelector('button').onclick();assert.equal(el('border-entries').children.length,0);
 click('border-submit');assert.equal(el('border-correction').hidden,false);
 setFilter('continent','Oceania');setFilter('category',null);const oceanicId=state().borders.hard.current.id;
 el('border-input').value='France';submit('border-form');const previousIncorrect=Number(el('border-incorrect-count').textContent);click('border-submit');assert.equal(Number(el('border-incorrect-count').textContent),previousIncorrect+1);
 assert.equal(el('border-random').disabled,false);const completedRounds=state().borders.hard.rounds.length;tab();assert.equal(state().borders.hard.rounds.length,completedRounds);assert.notEqual(state().borders.hard.current.id,oceanicId);assert.equal(el('border-map-card').hidden,true);
 setFilter('continent',null);for(let i=0;i<20;i++){click('border-random');assert.equal(state().borders.hard.rounds.some(r=>r.id===state().borders.hard.current.id),false,'Submitted countries never reappear');}
 // Submitted map results: correct, missed, resolvable incorrect, unknown and duplicate alias.
 const world=require('../site/countries.json'),data=require('../site/mode-data.json');
 click('border-random');let selected=state().borders.hard.current.id;
 while(data.countries[selected].borders.length<2){click('border-random');selected=state().borders.hard.current.id;}
 const neighbours=data.countries[selected].borders,correctId=neighbours[0],missedId=neighbours[1],wrongId=world.countries.find(f=>f.properties.id!==selected&&!neighbours.includes(f.properties.id)).properties.id;
 const names=id=>world.countries.find(f=>f.properties.id===id).properties;
 for(const name of [names(correctId).name,names(wrongId).name,'unknown planet',...names(correctId).aliases.slice(0,1)]){el('border-input').value=name;submit('border-form');}
 click('border-submit');
 const pathsFor=(map,id)=>Array.from(el(map).querySelectorAll('.mode-country')).filter(p=>p.__data__.properties.id===id);
 assert.ok(pathsFor('border-map',correctId).every(p=>p.classList.contains('guess-correct')&&!p.classList.contains('guess-incorrect')));
 assert.ok(pathsFor('border-map',missedId).every(p=>p.classList.contains('guess-missed')));
 assert.ok(pathsFor('border-map',wrongId).every(p=>p.classList.contains('guess-incorrect')));
 assert.equal(el('border-map').querySelectorAll('.guess-incorrect').length,3,'Only resolvable wrong country is painted red');
 click('game-shapes');setFilter('continent',null);setFilter('category',null);
 assert.equal(el('shape-workspace').hidden,false);assert.equal(sidebarCards[0].parentNode,el('shape-sidebar'));
 assert.equal(el('shape-map-card').hidden,true);assert.equal(el('shape-revealed').hidden,true);assert.equal(el('shape-score').textContent,'0 / 0');assert.equal(el('shape-elapsed-time').textContent,'00:00');assert.match(el('shape-timer-status').textContent,/first answer/);
 assert.equal(el('shape-outline').querySelectorAll('path').length,1);assert.equal(el('shape-outline').querySelector('title'),null);
 const firstShape=state().shapes.current.id;click('shape-random');assert.notEqual(state().shapes.current.id,firstShape);assert.equal(state().shapes.rounds.length,0);
 assert.equal(tab('shape-input'),true);const shapeId=state().shapes.current.id;
 const outlineScale=el('shape-outline').__zoom.k;click('shape-outline-zoom-in');assert.ok(el('shape-outline').__zoom.k>outlineScale);click('shape-outline-reset');assert.equal(el('shape-outline').__zoom.k,1);
 el('shape-input').value=names(shapeId).aliases.find(a=>/[a-z]/i.test(a))||names(shapeId).name;submit('shape-form');
 assert.equal(el('shape-score').textContent,'1 / 1');assert.ok(state().shapes.startedAt>0);assert.match(el('shape-timer-status').textContent,/Running/);assert.equal(el('shape-map-card').hidden,false);assert.equal(el('shape-outline-card').hidden,true);assert.equal(el('shape-answer').textContent,names(shapeId).name);
 assert.equal(el('shape-neighbours').children.length,data.countries[shapeId].borders.length||1);
 assert.ok(pathsFor('shape-map',shapeId).every(p=>p.classList.contains('selected')));
 for(const id of data.countries[shapeId].borders)assert.ok(pathsFor('shape-map',id).every(p=>p.classList.contains('neighbour')));
 submit('shape-form');assert.equal(el('shape-score').textContent,'1 / 1','One scored submission per question');
 click('shape-next');assert.notEqual(state().shapes.current.id,shapeId);assert.equal(el('shape-map-card').hidden,true);assert.equal(el('shape-revealed').hidden,true);
 el('shape-input').value='not a country';submit('shape-form');assert.equal(el('shape-score').textContent,'1 / 2');assert.match(el('shape-feedback').textContent,/The country is/);
 const shapeZoom=el('shape-map').__zoom.k;click('shape-zoom-in');assert.ok(el('shape-map').__zoom.k>=shapeZoom);click('shape-map-reset');assert.equal(el('shape-map').__zoom.k,1);
 setFilter('category','islands');assert.ok(!data.countries[state().shapes.current.id].borders.length,'Islands are playable in shapes');el('shape-input').value=names(state().shapes.current.id).name;submit('shape-form');assert.match(el('shape-neighbours').textContent,/No international land neighbours/);
 for(let i=0;i<8;i++){click('shape-random');assert.ok(!state().shapes.rounds.some(r=>r.id===state().shapes.current.id));}
 setFilter('category',null);click('game-borders');
 // Italy's waters are hidden until submission; correct and incorrect waters are colored.
 setFilter('continent',null);setFilter('category',null);el('border-difficulty').value='hard';el('border-difficulty').onchange();click('border-reset');click('mode-confirm-reset');
 const originalRandom=run('randomIndex');
 // Restore the native picker after each deterministic selection.
 context.originalRandomForTest=originalRandom;
 const chooseCoastal=id=>{if(state().borders.hard.current.id===id)return;const filters=state().countryFilters;const options=world.countries.filter(f=>!state().borders.hard.rounds.some(r=>r.id===f.properties.id)&&f.properties.id!==state().borders.hard.current.id&&(!filters.continent||f.properties.region===filters.continent)&&(!filters.category||require('../site/categories.js').find(c=>c.id===filters.category).countryIds.includes(f.properties.id)));const index=options.findIndex(f=>f.properties.id===id);assert.ok(index>=0);run('randomIndex = () => '+index);click('border-random');run('randomIndex = originalRandomForTest');assert.equal(state().borders.hard.current.id,id);};
 chooseCoastal('ITA');assert.equal(el('border-map-card').hidden,true);assert.equal(el('border-asked-count').textContent,'0');
 for(const text of ['France','Adriatic Sea','Mediterranean Sea','Black Sea']){el('border-input').value=text;submit('border-form');}
 assert.equal(el('border-entries').querySelectorAll('.correct,.wrong').length,0);click('border-submit');assert.equal(el('border-asked-count').textContent,'11');assert.equal(el('border-correct-count').textContent,'3');assert.equal(el('border-incorrect-count').textContent,'1');
 const waterPaths=(id)=>Array.from(el('border-map').querySelectorAll('.border-water')).filter(p=>p.__data__.properties.id===id);
 assert.ok(waterPaths('seas-mediterranean-sea').length===3&&waterPaths('seas-mediterranean-sea').every(p=>p.classList.contains('guess-correct')));
 assert.ok(waterPaths('seas-black-sea').length===3&&waterPaths('seas-black-sea').every(p=>p.classList.contains('guess-incorrect')));assert.match(el('border-correct-list').textContent,/Mediterranean Sea/);
 setFilter('continent','Asia');setFilter('category','islands');chooseCoastal('LKA');assert.equal(el('border-map-card').hidden,true);assert.equal(el('border-asked-count').textContent,'11');click('border-submit');assert.equal(el('border-asked-count').textContent,'13');assert.equal(waterPaths('gulfs-gulf-of-mannar').length,0);assert.doesNotMatch(el('border-correct-list').textContent,/Gulf|Bay/);assert.ok(waterPaths('oceans-indian-ocean').length===3&&waterPaths('oceans-indian-ocean').every(p=>p.classList.contains('guess-missed')));
 setFilter('continent',null);setFilter('category',null);
 // Mediterranean must not validate the unguessed Aegean or Marmara seas.
 chooseCoastal('TUR');el('border-input').value='Mediterranean Sea';submit('border-form');click('border-submit');
 assert.ok(waterPaths('seas-mediterranean-sea').every(p=>p.classList.contains('guess-correct')));
 for(const id of ['seas-aegean-sea','seas-sea-of-marmara','seas-black-sea']){assert.equal(waterPaths(id).length,3);assert.ok(waterPaths(id).every(p=>p.classList.contains('guess-missed')));}
 // Recheck the original report in Easy, including neutral same-feature aliases.
 el('border-difficulty').value='easy';el('border-difficulty').onchange();click('border-reset');click('mode-confirm-reset');
 // This picker uses the same pool for either difficulty.
 const chooseEasy=id=>{const saved=state().borders.easy;const options=world.countries.filter(f=>f.properties.id!==saved.current.id&&!saved.rounds.some(r=>r.id===f.properties.id));if(saved.current.id!==id){run('randomIndex = () => '+options.findIndex(f=>f.properties.id===id));click('border-random');run('randomIndex = originalRandomForTest');}};
 chooseEasy('TUR');for(const name of ['Aegean Sea','Mediterranean Sea']){el('border-input').value=name;submit('border-form');assert.match(el('border-feedback').textContent,/is correct/);}
 el('border-input').value='Mer Égée';submit('border-form');assert.match(el('border-feedback').textContent,/already been counted/);assert.equal(el('border-entries').querySelectorAll('.wrong').length,0);assert.equal(el('border-entries').querySelectorAll('.duplicate').length,1);click('border-submit');
 assert.equal(el('border-correct-count').textContent,'2');assert.equal(el('border-incorrect-count').textContent,'0');assert.equal(el('border-asked-count').textContent,'12');assert.ok(waterPaths('seas-sea-of-marmara').every(p=>p.classList.contains('guess-missed')));
 const countrySnapshot=storage.get('geominator-countries-v1');click('mode-capitals');assert.equal(document.querySelector('[data-category="islands"]').getAttribute('aria-pressed'),'false','Capital filters are independent');assert.equal(sidebarCards[0].parentNode,el('capital-sidebar'));assert.equal(el('capital-workspace').hidden,false);assert.equal(el('border-workspace').hidden,true);assert.equal(el('capital-map').querySelectorAll('.mode-capital-marker').length,618);
 window.GeominatorModes.selectCapital('FRA');assert.equal(el('capital-country').textContent,'France');assert.equal(el('capital-form').hidden,false);assert.equal(el('capital-revealed').hidden,true);
 assert.equal(el('capital-elapsed-time').textContent,'00:00');assert.match(el('capital-timer-status').textContent,/first answer/);el('capital-input').value='Lyon';submit('capital-form');assert.equal(el('capital-input').getAttribute('aria-invalid'),'true');assert.ok(state().capitals.startedAt>0);assert.match(el('capital-timer-status').textContent,/Running/);assert.equal(el('capital-form').hidden,false);
 el('capital-input').value='Paris';submit('capital-form');assert.equal(el('capital-form').hidden,true);assert.equal(el('capital-answer').querySelector('.capital-name-label').textContent,'Paris');assert.equal(el('capital-score').textContent,'1 / 200');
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
 // Water reuses mode navigation but owns its multi-category selection and saved answers.
 const countriesBeforeWater=storage.get('geominator-countries-v1'),gamesBeforeWater=state();
 click('mode-water');assert.equal(el('water-workspace').hidden,false);assert.equal(el('capital-workspace').hidden,true);assert.equal(el('game-water').hidden,false);assert.equal(el('game-map').hidden,true);
 assert.equal(el('mode-water').getAttribute('aria-pressed'),'true');assert.equal(el('mode-countries').getAttribute('aria-pressed'),'false');
 assert.equal(el('water-map').querySelectorAll('.water-marker').length,require('../site/water-data.json').features.length*3);assert.equal(el('water-score').textContent,'0 / '+waterTotal);assert.equal(el('water-elapsed-time').textContent,'00:00');assert.equal(el('water-wrong-count').textContent,'0');assert.match(el('water-timer-status').textContent,/first answer/);
 assert.equal(document.querySelectorAll('#shared-continent-card').length,1);assert.notEqual(sidebarCards[0].parentNode,el('water-sidebar'),'Country filters are not reused as water categories');
 const waterState=()=>JSON.parse(storage.get('geominator-water-v1'));
 const waterToggle=type=>document.querySelector('[data-water-category="'+type+'"]').onclick();
 const waterClick=id=>{const node=Array.from(el('water-map').querySelectorAll('.water-marker')).find(p=>p.__data__.properties.id===id);assert.ok(node,id);node.dispatchEvent(new window.Event('click',{bubbles:true}));};
 waterToggle('seas');waterToggle('straits');waterToggle('lakes');waterToggle('gulfs');assert.deepEqual(waterState().categories,['rivers']);
 assert.ok(Array.from(el('water-map').querySelectorAll('.water-area')).every(p=>p.style.display==='none'));
 assert.equal(tab('water-input'),true);assert.ok(waterState().selected.startsWith('rivers-'));
 const randomWater=waterState().selected;assert.equal(tab('water-input',{shiftKey:true}),false);assert.equal(tab('water-input',{repeat:true}),true);assert.equal(waterState().selected,randomWater);
 waterClick('rivers-volta');assert.equal(el('water-outline-note').hidden,true);assert.equal(el('water-outline-note').textContent,'');assert.match(el('water-prompt').textContent,/dashed/);
 const voltaConnectors=Array.from(el('water-map').querySelectorAll('.water-lake-connector')).filter(p=>p.__data__.properties.id==='rivers-volta');assert.equal(voltaConnectors.length,3);assert.ok(voltaConnectors.every(p=>p.getAttribute('d')&&p.classList.contains('selected')));
 waterClick('rivers-seine');assert.match(el('water-question').textContent,/river/);assert.equal(el('water-revealed').hidden,true);assert.equal(Array.from(el('water-map').querySelectorAll('.water-label')).some(p=>p.textContent==='Seine'),false);
 assert.equal(el('water-uncover').hidden,false);assert.equal(el('water-uncover').textContent,'Uncover');el('water-input').value='Nile';submit('water-form');assert.equal(el('water-wrong-count').textContent,'1');assert.ok(waterState().startedAt>0);assert.match(el('water-timer-status').textContent,/Running/);el('water-input').value='Nile';submit('water-form');assert.equal(el('water-wrong-count').textContent,'1');assert.equal(el('water-input').getAttribute('aria-invalid'),'true');assert.equal(el('water-score').textContent,'0 / '+waterTotal);
 el('water-input').value='Seine River';submit('water-form');assert.equal(el('water-form').hidden,true);assert.equal(el('water-answer').textContent,'Seine');assert.equal(el('water-outline-note').hidden,false);assert.ok(el('water-outline-note').textContent);assert.equal(el('water-wrong-count').textContent,'1');assert.equal(el('water-uncover').hidden,true);assert.equal(el('water-score').textContent,'1 / '+waterTotal);submit('water-form');assert.equal(el('water-score').textContent,'1 / '+waterTotal);
 assert.ok(Array.from(el('water-map').querySelectorAll('.water-marker')).filter(p=>p.__data__.properties.id==='rivers-seine').every(p=>p.classList.contains('completed')));
 click('water-next');assert.notEqual(waterState().selected,'rivers-seine');assert.equal(el('water-map').querySelectorAll('.selected.water-marker').length,3);
 waterToggle('seas');waterToggle('straits');waterClick('seas-black-sea');assert.match(el('water-question').textContent,/sea/);click('water-uncover');assert.equal(el('water-answer').textContent,'Black Sea');assert.equal(el('water-wrong-count').textContent,'2');assert.equal(el('water-score').textContent,'1 / '+waterTotal);assert.match(el('water-progress-note').textContent,/1 uncovered/);
 click('water-unguess');assert.equal(el('water-wrong-count').textContent,'2');assert.equal(el('water-uncover').hidden,false);assert.equal(el('water-form').hidden,false);assert.equal(el('water-revealed').hidden,true);
 waterClick('straits-strait-of-dover');el('water-input').value='Pas de Calais';submit('water-form');assert.equal(el('water-answer').textContent,'Strait of Dover');assert.equal(el('water-score').textContent,'2 / '+waterTotal);
 const priorWaterScale=el('water-map').__zoom.k;click('water-zoom-in');assert.ok(el('water-map').__zoom.k>priorWaterScale);const waterZoom=el('water-map').__zoom.k;click('water-random');assert.equal(el('water-map').__zoom.k,waterZoom);click('water-map-reset');assert.equal(el('water-map').__zoom.k,1);
 waterToggle('seas');waterToggle('rivers');waterToggle('straits');assert.equal(waterState().categories.length,0);assert.equal(waterState().selected,null);assert.equal(el('water-random').disabled,true);assert.equal(el('water-form').hidden,true);assert.match(el('water-scope').textContent,/No categories/);assert.ok(Array.from(el('water-map').querySelectorAll('.water-feature')).every(p=>p.style.display==='none'));
 click('water-all');assert.equal(waterState().categories.length,5);assert.equal(el('water-random').disabled,false);assert.equal(waterState().answers['rivers-seine'],'correct');
 // New categories share the same answer, wrong count, timer and persistence behavior.
 for(const type of ['seas','rivers','straits','gulfs'])waterToggle(type);
 assert.deepEqual(waterState().categories,['lakes']);assert.equal(tab('water-input'),true);assert.ok((require('../site/water-data.json').features.find(f=>f.properties.id===waterState().selected).properties.categories||['lakes']).includes('lakes'));
 waterClick('lakes-lake-geneva');assert.match(el('water-question').textContent,/lake/);assert.equal(el('water-revealed').hidden,true);el('water-input').value='Lac Leman';submit('water-form');assert.equal(el('water-answer').textContent,'Lake Geneva');assert.equal(el('water-score').textContent,'3 / '+waterTotal);
 waterClick('seas-caspian-sea');el('water-input').value='Caspian Sea';submit('water-form');assert.equal(el('water-score').textContent,'4 / '+waterTotal);waterToggle('seas');waterClick('seas-caspian-sea');submit('water-form');assert.equal(el('water-score').textContent,'4 / '+waterTotal,'Caspian is one answer across both categories');
 waterToggle('lakes');waterToggle('seas');waterToggle('gulfs');waterClick('gulfs-gulf-of-mexico');assert.match(el('water-question').textContent,/gulf/);el('water-input').value='Gulf of Mexico';submit('water-form');assert.equal(el('water-answer').textContent,'Gulf of Mexico');assert.equal(el('water-score').textContent,'5 / '+waterTotal);click('water-all');
 click('mode-capitals');assert.equal(el('water-workspace').hidden,true);assert.equal(el('water-map').querySelectorAll('.water-marker').length,require('../site/water-data.json').features.length*3);click('mode-water');assert.equal(el('water-score').textContent,'5 / '+waterTotal);assert.equal(storage.get('geominator-countries-v1'),countriesBeforeWater);
 const afterWater=state();assert.deepEqual(afterWater.borders,gamesBeforeWater.borders);assert.deepEqual(afterWater.capitals,gamesBeforeWater.capitals);assert.deepEqual(afterWater.shapes,gamesBeforeWater.shapes);assert.deepEqual(afterWater.countryFilters,gamesBeforeWater.countryFilters);
 click('water-reset');click('water-cancel-reset');assert.equal(el('water-score').textContent,'5 / '+waterTotal);click('water-reset');click('water-confirm-reset');assert.equal(el('water-wrong-count').textContent,'0');assert.equal(el('water-elapsed-time').textContent,'00:00');assert.match(el('water-timer-status').textContent,/first answer/);assert.equal(el('water-score').textContent,'0 / '+waterTotal);assert.equal(waterState().categories.length,5);
 assert.ok(JSON.parse(storage.get('geominator-games-v1')).borders.hard.rounds.length);
 }
 assert.equal(el('border-form').closest('.border-play').parentNode,el('border-sidebar'));assert.equal(el('border-country').closest('.border-prompt-card').parentNode,document.querySelector('.border-content'));
 // Maritime guides make existing island answers selectable without adding quiz entries.
 const maritime=window.GeominatorMaritime;assert.equal(maritime.ready,true);
 assert.equal(el('world-map').querySelectorAll('.marker-hit[data-id=MDV]').length,0);assert.equal(el('world-map').querySelectorAll('.marker-hit[data-id=KIR]').length,0);
 for(const id of ['VAT','MCO'])assert.equal(el('world-map').querySelectorAll('.marker-hit[data-id='+id+']').length,3);
 const maldives=el('world-map').querySelector('.country[data-id=MDV]');assert.ok(maldives.classList.contains('island-land'));assert.ok(maldives.getAttribute('d').length>100);assert.equal(maldives.classList.contains('solved'),false);
 maldives.dispatchEvent(new window.Event('click',{bubbles:true}));assert.equal(run('selected.properties.id'),'MDV');assert.equal(run('solved.has("MDV")'),false);
 const zones=(map,id)=>Array.from(el(map).querySelectorAll('.maritime-zone')).filter(path=>path.__data__.properties.countryId===id);
 click('game-map');assert.equal(el('world-map').querySelectorAll('.maritime-zone').length,maritime.features.length*3);
 assert.equal(zones('world-map','KIR').length,9,'All three Kiribati EEZ groups repeat across the world seam');
 const nauru=zones('world-map','NRU')[0],beforeMaritime=run('solved.size');assert.ok(nauru.classList.contains('maritime-interactive'));assert.ok(!nauru.querySelector('title').textContent.includes('Nauru'),'No unsolved country-name tooltip');
 nauru.dispatchEvent(new window.Event('click',{bubbles:true}));assert.equal(run('selected.properties.id'),'NRU');assert.equal(run('solved.size'),beforeMaritime,'Selecting sea area never awards a point');
 assert.ok(nauru.classList.contains('maritime-selected'));assert.equal(run("window.GeominatorMaritime.focusFeature(byId.get('NRU')).properties.maritime"),true);
 const maritimeToggle=document.querySelector('[data-maritime-toggle]');maritimeToggle.checked=false;maritimeToggle.onchange();assert.equal(maritime.visible,false);assert.ok(maldives.getAttribute('d'));assert.ok(maldives.classList.contains('island-land'));assert.equal(run("window.GeominatorMaritime.focusFeature(byId.get('NRU')).properties.maritime"),undefined);assert.ok(Array.from(document.querySelectorAll('[data-maritime-toggle]')).every(input=>!input.checked));assert.ok(Array.from(el('world-map').querySelectorAll('.maritime-layer')).every(layer=>layer.style.display==='none'));
 maritime.setVisible(true);assert.ok(Array.from(document.querySelectorAll('[data-maritime-toggle]')).every(input=>input.checked));
 assert.ok(Array.from(el('world-map').querySelectorAll('.maritime-context')).some(path=>path.__data__.properties.territoryCode==='PYF'&&path.getAttribute('role')==='img'));
 // Flags hide geography through unlimited wrong retries; correct/uncover reveals it.
 click('game-map');const flagsCountrySnapshot=storage.get('geominator-countries-v1');
 click('mode-flags');assert.equal(window.GeominatorModes.activeGame,'flags');assert.equal(el('flag-voice'),null);assert.equal(window.GeominatorFlagVoice,undefined);
 assert.equal(el('country-workspace').hidden,false);assert.equal(el('mode-countries').getAttribute('aria-pressed'),'false');
 assert.equal(el('mode-flags').getAttribute('aria-pressed'),'true');assert.equal(el('game-flags').hidden,false);assert.equal(el('game-map').hidden,true);
 assert.equal(sidebarCards[0].parentNode,el('country-sidebar'));
 setFilter('continent','Europe');setFilter('category','landlocked');
 run('randomCountry()');assert.equal(run('selected.properties.region'),'Europe');assert.equal(run('categoryIds.get("landlocked").has(selected.properties.id)'),true);
 assert.equal(el('flag-preview').hidden,false);assert.equal(el('flag-preview').textContent,run('selected.properties.flag'));
 assert.equal(el('country-preview').hidden,true);assert.equal(el('question').textContent,'Whose flag is this?');
 assert.equal(el('country-map-card').hidden,true);assert.equal(el('region-label').hidden,true);assert.equal(el('answer-card').parentNode,el('country-sidebar'));assert.equal(el('flag-preview').closest('section'),el('flag-prompt-card'));assert.equal(el('flag-prompt-card').parentNode,el('flag-content'));assert.equal(el('flag-next').hidden,true);
 const submittedFlag=run('selected.properties.id');
 assert.equal(run('submitGuess("   ").correct'),false);assert.equal(el('country-map-card').hidden,true);assert.equal(el('wrong-count').textContent,'0');
 for(const answer of ['wrong answer','still wrong','another wrong answer']){
  assert.equal(run(`submitGuess(${JSON.stringify(answer)}).correct`),false);assert.equal(el('wrong-count').textContent,'1');
  assert.equal(run('selected.properties.id'),submittedFlag);assert.equal(el('solved-count').textContent,'0');
  assert.equal(el('country-map-card').hidden,true);assert.equal(el('region-label').hidden,true);assert.equal(el('question').textContent,'Whose flag is this?');
  assert.equal(el('flag-next').hidden,true);assert.equal(el('guess-form').hidden,false);assert.equal(el('quiz-input').disabled,false);assert.equal(el('uncover-country').hidden,false);
  assert.equal(run('revealed.has(selected.properties.id)'),false);assert.ok(!el('feedback').textContent.includes(run('selected.properties.name')));
 }
 assert.equal(run('submitGuess(selected.properties.name).correct'),true);assert.equal(el('solved-count').textContent,'1');assert.equal(el('wrong-count').textContent,'1');
 assert.equal(el('country-map-card').hidden,false);assert.equal(el('region-label').hidden,false);assert.equal(el('question').textContent,run('selected.properties.name'));assert.equal(el('flag-next').hidden,false);assert.equal(el('guess-form').hidden,true);
 click('flag-next');assert.notEqual(run('selected.properties.id'),submittedFlag);assert.equal(el('country-map-card').hidden,true);assert.equal(el('region-label').hidden,true);
 assert.equal(run('submitGuess(selected.properties.name).correct'),true);assert.equal(el('solved-count').textContent,'2');assert.equal(el('country-map-card').hidden,false);assert.equal(run('revealed.has(selected.properties.id)'),false);
 assert.equal(run('session.startedAt!==null'),true);assert.equal(el('quiz-input').disabled,true);
 run('randomCountry()');click('uncover-country');assert.equal(el('solved-count').textContent,'3');assert.equal(el('wrong-count').textContent,'2');
 const completedFlags=JSON.parse(storage.get('geominator-flags-v1')).solved;
 const uncoveredFlag=run('selected.properties.id');
 for(let i=0;i<12;i++){click('flag-random');assert.ok(!completedFlags.includes(run('selected.properties.id')),'Guessed and uncovered flags are never proposed');}
 click('mode-capitals');click('mode-flags');assert.ok(!completedFlags.includes(run('selected.properties.id')),'Returning to Flags skips completed flags');
 setFilter('continent','Europe');assert.ok(!completedFlags.includes(run('selected.properties.id')),'Filter changes skip completed flags');
 // Reconstruct persisted sets to check the reload candidate pool too.
 run(`session.restore(JSON.parse(localStorage.getItem('geominator-flags-v1')));randomCountry()`);assert.ok(!completedFlags.includes(run('selected.properties.id')));
 run(`chooseCountry(byId.get(${JSON.stringify(uncoveredFlag)}))`);
 assert.equal(run('unguessCountry().changed'),true);assert.equal(el('solved-count').textContent,'2');assert.equal(el('country-map-card').hidden,true);
 const flagSnapshot=storage.get('geominator-flags-v1');assert.ok(JSON.parse(flagSnapshot).solved.length);
 assert.equal(storage.get('geominator-countries-v1'),flagsCountrySnapshot,'Flag actions preserve country progress');
 click('mode-capitals');click('mode-flags');assert.equal(el('solved-count').textContent,'2');assert.equal(el('country-map-card').hidden,true);
 click('mode-countries');assert.equal(el('country-map-card').hidden,false);assert.equal(el('answer-card').parentNode,el('country-sidebar'));assert.equal(el('flag-preview').hidden,true);assert.equal(el('country-preview').hidden,false);assert.equal(storage.get('geominator-countries-v1'),flagsCountrySnapshot);
 click('mode-flags');assert.equal(storage.get('geominator-flags-v1'),flagSnapshot);click('restart');click('confirm-reset');assert.equal(el('solved-count').textContent,'0');assert.equal(el('wrong-count').textContent,'0');assert.equal(el('elapsed-time').textContent,'00:00');assert.equal(storage.get('geominator-countries-v1'),flagsCountrySnapshot);
 // Exhaustion clears the old answer and never falls back outside the filters.
 setFilter('continent','Europe');setFilter('category','landlocked');
 run('for(const c of scopeCountries())session.complete(c.properties.id,{reveal:true});persist();updateProgress();');
 assert.equal(run('randomCountry().selected'),false);assert.equal(run('selected'),null);assert.equal(el('flag-preview').hidden,true);assert.equal(el('flag-prompt-empty').hidden,false);assert.equal(el('guess-form').hidden,true);assert.equal(el('country-map-card').hidden,true);assert.equal(el('flag-random').disabled,true);assert.equal(el('flag-next').disabled,true);assert.match(el('continent-scope').textContent,/completed/);
 run('session.reset();persist();clearSelection()');
 click('mode-countries');setFilter('continent',null);setFilter('category',null);
 click('mode-water');click('water-french-rivers');assert.equal(el('water-french-rivers').getAttribute('aria-pressed'),'true');assert.ok(window.GeominatorWater.candidates.every(c=>c.frenchDepartmentRiver));assert.equal(window.GeominatorWater.candidates.length,require('../site/french-department-rivers.json').features.length);
 [...el('water-map').querySelectorAll('.water-marker')].find(p=>p.__data__.properties.id==='rivers-orne').dispatchEvent(new window.Event('click',{bubbles:true}));el('water-input').value='Orne';submit('water-form');assert.equal(el('water-answer').textContent,'Orne');assert.match(el('water-outline-note').textContent,/Orne \(61\)/);
 click('water-all');assert.equal(el('water-french-rivers').getAttribute('aria-pressed'),'false');assert.equal(window.GeominatorWater.candidates.length,waterTotal);
 assert.deepEqual(errors,[]);console.log(process.argv.includes('--flags-only')?'Flags checks passed: hidden map through repeated wrong answers, retries then correct, uncover, next, filters, timers and isolated progress.':'DOM integration passed: country, capital, shape and water UIs, multi-category water filtering, click/type answers, alias checking, uncover, reset and isolated progress, hidden hard-mode feedback/map, submitted-round statistics, no-repeat pools and exhaustion, skips, neighbour-only pool, correction map paths, reused sidebar filters, uniform Tab and zoom, capital map pins, wrong/retry/correct/uncover/unguess, and session isolation.');
})();
