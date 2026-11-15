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
const storage=new Map(),errors=[],frames=new Map();let frameId=0;const context=vm.createContext({window,document,console:{log:console.log,error:error=>errors.push(error)},setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id),navigator:{maxTouchPoints:0},SVGElement:window.SVGElement,Element:window.Element,performance,crypto:require('node:crypto').webcrypto,Uint32Array,Event:window.Event,AbortController,matchMedia:()=>({matches:true}),localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},fetch:async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(repo+'/site/'+url.split('?')[0],'utf8'))})});
window.getComputedStyle=el=>({getPropertyValue:key=>el.style[key]||''});
storage.set('geominator-games-v1',JSON.stringify({game:'placement'}));storage.set('geominator-placement-v1',JSON.stringify({rounds:[{id:'FRA:0',guess:[0,0],distance:-50}],current:{id:'FRA:0',guess:[0,0],done:true},elapsedMs:1234}));
for(const name of ['vendor/d3.min.js','session.js','categories.js','filters.js','updates.js','map-settings.js','maritime.js','failures.js','app.js','game-core.js','water.js','pronunciations.js','modes.js','selfcheck.js','study.js','placement.js','capital-recall.js'])vm.runInContext(fs.readFileSync(repo+'/site/'+name,'utf8'),context,{filename:name});
vm.runInContext(`window.placementZooms=[];const originalZoom=d3.zoom;d3.zoom=function(){const z=originalZoom();window.placementZooms.push(z);return z;};`,context);
const el=id=>document.getElementById(id),click=id=>{assert.ok(el(id).onclick,id+' handler');el(id).onclick();},submit=id=>el(id).onsubmit({preventDefault(){}}),run=code=>vm.runInContext(code,context);
(async()=>{
 await new Promise(setImmediate);await new Promise(setImmediate);assert.deepEqual(errors,[]);const read=()=>JSON.parse(storage.get('geominator-placement-v1'));
 assert.equal(window.GeominatorModes.activeGame,'placement');assert.equal(el('placement-workspace').hidden,false);assert.equal(el('mode-capitals').getAttribute('aria-pressed'),'true');assert.equal(el('game-placement').getAttribute('aria-pressed'),'true');assert.equal(el('placement-name').textContent,'Paris');assert.equal(el('placement-map').querySelectorAll('.placement-actual').length,3);assert.ok(Number(el('placement-total').textContent)>0);assert.equal(read().elapsedMs,1234);
 click('placement-next');assert.notEqual(read().current.id,'FRA:0');assert.equal(el('placement-map').querySelectorAll('.placement-actual,.placement-arc').length,0);window.GeominatorPlacement.choosePoint([12,30]);const staged=read().current.id;
 click('mode-study');assert.equal(el('study-workspace').hidden,false);assert.equal(el('placement-workspace').hidden,true);click('study-water-none');window.GeominatorStudy.select('FRA');assert.equal(el('study-information').querySelector('.capital-name-label').textContent,'Paris');click('mode-capitals');click('game-placement');assert.equal(read().current.id,staged);assert.deepEqual(read().current.guess,[12,30]);assert.equal(el('placement-map').querySelectorAll('.placement-actual').length,0);
 // Exercise the actual placement zoom callback: pan must not rebuild geometry,
 // rapid scale events must share a frame, and gesture end must flush final detail.
 const placementZoom=window.placementZooms.find(z=>String(z.on('zoom')).includes('pendingScale'));
 assert.ok(placementZoom,'Captured real placement zoom');
 let paths=0;const settings=run('GeominatorMap'),originalLand=settings.landPath;settings.landPath=(...args)=>{paths++;return originalLand(...args);};
 const map=el('placement-map'),zoomEvent=placementZoom.on('zoom'),endEvent=placementZoom.on('end');
 const transform=(scale,x=0)=>run(`d3.zoomIdentity.translate(${x},0).scale(${scale})`);
 const startScale=map.__zoom.k;
 for(let i=0;i<30;i++)zoomEvent({transform:transform(startScale,i)});
 assert.equal(paths,0,'Panning does not rebuild island paths');
 zoomEvent({transform:transform(5)});zoomEvent({transform:transform(6)});zoomEvent({transform:transform(7)});
 assert.equal(paths,0,'Scale details wait for a frame');assert.equal(frames.size,1,'Rapid zoom events share one frame');
 for(const [id,fn] of [...frames]){frames.delete(id);fn();}
 assert.ok(paths>0);assert.equal(Number(map.querySelector('.placement-country-dot').getAttribute('r')),3/7);
 paths=0;zoomEvent({transform:transform(8)});endEvent();assert.equal(frames.size,0);assert.ok(paths>0,'Gesture end flushes final geometry');
 paths=0;zoomEvent({transform:transform(8,20)});assert.equal(paths,0,'Panning after zoom remains geometry-free');
 settings.landPath=originalLand;
 assert.deepEqual(errors,[]);console.log('Placement resume UI passed: persisted mode, recalculated distance, submitted correction, next prompt without clues, partial guess, elapsed time and independent Study selection.');
})();
