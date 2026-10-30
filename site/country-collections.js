(function(root){
 'use strict';
 const selectionKey='geominator-country-collection',navigationKey='geominator-collection-navigation';let active='base',data=null,promise=null,navigationState=null,extrasOnly=false,extraIds=new Set(),affiliations={};
 try{if(localStorage.getItem(selectionKey)==='iso')active='iso';extrasOnly=active==='iso'&&localStorage.getItem('geominator-country-extras-only')==='true';}catch{}
 // Corrected flag cues must be learned separately from the former national-flag cue.
 function migrateLocalFlags(){
  try{if(localStorage.getItem('geominator-local-flags-v2-migrated')==='true')return;const ids=new Set(['BLM','GUF','GLP','MTQ','MYT','REU','SPM','WLF']);
   for(const key of ['geominator-flags-v1-iso3166-1','geominator-flags-map-v1-iso3166-1']){const raw=localStorage.getItem(key);if(!raw)continue;const snapshot=JSON.parse(raw);localStorage.setItem(key+'-before-local-v2',raw);for(const prop of ['solved','wrong','revealed'])if(Array.isArray(snapshot[prop]))snapshot[prop]=snapshot[prop].filter(id=>!ids.has(id));localStorage.setItem(key,JSON.stringify(snapshot));}
   const key='geominator-selfcheck-v1-iso3166-1',raw=localStorage.getItem(key);if(raw){const saved=JSON.parse(raw);localStorage.setItem(key+'-before-local-v2',raw);for(const game of ['flags','flags-map'])for(const id of ids)if(saved.games?.[game]?.answers)delete saved.games[game].answers[id];localStorage.setItem(key,JSON.stringify(saved));}localStorage.setItem('geominator-local-flags-v2-migrated','true');
  }catch{/* Keep playable session state if browser storage is unavailable. */}
 }
 function migrateConstituentFlags(){
  try{if(localStorage.getItem('geominator-constituent-flags-v3-migrated')==='true')return;const ids=new Set(['SHN','BES','NLD']);
   for(const key of ['geominator-flags-v1-iso3166-1','geominator-flags-map-v1-iso3166-1']){const raw=localStorage.getItem(key);if(!raw)continue;const snapshot=JSON.parse(raw);localStorage.setItem(key+'-before-constituents-v3',raw);for(const prop of ['solved','wrong','revealed'])if(Array.isArray(snapshot[prop]))snapshot[prop]=snapshot[prop].filter(id=>!ids.has(id));localStorage.setItem(key,JSON.stringify(snapshot));}
   const key='geominator-selfcheck-v1-iso3166-1',raw=localStorage.getItem(key);if(raw){const saved=JSON.parse(raw);localStorage.setItem(key+'-before-constituents-v3',raw);for(const game of ['flags','flags-map'])for(const id of ids)if(saved.games?.[game]?.answers)delete saved.games[game].answers[id];localStorage.setItem(key,JSON.stringify(saved));}localStorage.setItem('geominator-constituent-flags-v3-migrated','true');
  }catch{/* Keep playable session state if browser storage is unavailable. */}
 }
 function migrateSingleFlag(){
  try{if(localStorage.getItem('geominator-single-flag-v4-migrated')==='true')return;const ids=new Set(['SHN']);
   for(const key of ['geominator-flags-v1-iso3166-1','geominator-flags-map-v1-iso3166-1']){const raw=localStorage.getItem(key);if(!raw)continue;const snapshot=JSON.parse(raw);localStorage.setItem(key+'-before-single-v4',raw);for(const prop of ['solved','wrong','revealed'])if(Array.isArray(snapshot[prop]))snapshot[prop]=snapshot[prop].filter(id=>!ids.has(id));localStorage.setItem(key,JSON.stringify(snapshot));}
   const key='geominator-selfcheck-v1-iso3166-1',raw=localStorage.getItem(key);if(raw){const saved=JSON.parse(raw);localStorage.setItem(key+'-before-single-v4',raw);for(const game of ['flags','flags-map'])for(const id of ids)if(saved.games?.[game]?.answers)delete saved.games[game].answers[id];localStorage.setItem(key,JSON.stringify(saved));}localStorage.setItem('geominator-single-flag-v4-migrated','true');
  }catch{/* Keep playable session state if browser storage is unavailable. */}
 }
 if(active==='iso'){migrateLocalFlags();migrateConstituentFlags();migrateSingleFlag();}
 const jsonCache=new Map(),baseCategories=(root.CountryCategories||[]).map(c=>[c.id,[...c.countryIds]]);
 function json(url){if(!jsonCache.has(url))jsonCache.set(url,fetch(url).then(r=>{if(!r.ok)throw new Error('Data unavailable');return r.json();}).catch(e=>{jsonCache.delete(url);throw e;}));return jsonCache.get(url);}
 function storageKey(key){return active==='iso'?key+'-iso3166-1':key;}
 function navigation(){try{const value=JSON.parse(localStorage.getItem(navigationKey)||'null');localStorage.removeItem(navigationKey);navigationState=value||{};return navigationState;}catch{return {};}}
 async function loadISO(){
  if(!promise)promise=Promise.all([json('country-collections.json?v=67'),json('country-affiliations.json?v=64')]).then(([d,a])=>{data=d;affiliations=a.areas;extraIds=new Set(data.extraIds);}).catch(e=>{promise=null;throw e;});return promise;
 }
 async function initialize(){
  if(active==='iso')await loadISO();
  for(const category of root.CountryCategories||[])category.countryIds.splice(0,category.countryIds.length,...(active==='iso'?data.categories[category.id]:baseCategories.find(([id])=>id===category.id)[1]));
 }
 function includesCountry(country){const c=country?.properties||country;return !extrasOnly||extraIds.has(c?.countryId||c?.id);}
 function filter(items){return items.filter(includesCountry);}
 function flagSource(value){const flag=typeof value==='string'?value:value?.flag||value?.properties?.flag||'',chars=[...flag];if(chars.length!==2)return null;const code=chars.map(ch=>String.fromCharCode(ch.codePointAt(0)-0x1f1e6+97)).join('');return /^[a-z]{2}$/.test(code)?'vendor/flags/'+code+'.webp?v=67':null;}
 function renderFlag(node,value){const src=flagSource(value);if(!src){node.textContent=typeof value==='string'?value:value?.flag||'';return;}if(node.firstElementChild?.dataset.flagSource===src)return;const image=document.createElement('img');image.className='country-flag-image';image.dataset.flagSource=src;image.addEventListener('error',()=>{const code=src.split('/').pop().slice(0,2),local=['bl','gf','gp','yt','re','pm','wf'].includes(code);image.src='vendor/'+(local?'territory-flags/':'flags/')+code+'.svg?v=67';},{once:true});image.src=src;image.alt='Flag';image.width=160;image.height=120;image.decoding='async';image.fetchPriority='high';node.replaceChildren(image);}
 const preloaded=new Map(),flagQueues=new Map();
 function preloadFlags(values){for(const value of values){const src=flagSource(value);if(!src||preloaded.has(src))continue;const image=document.createElement('img');image.decoding='async';image.src=src;preloaded.set(src,image);image.decode?.().catch(()=>{});}}
 function nextFlag(items,currentId,key='practice'){
  const id=c=>c.properties?.id||c.id,flag=c=>c.properties?.flag||c.flag,eligible=new Map(items.filter(c=>id(c)!==currentId||items.length===1).map(c=>[id(c),c]));let queue=(flagQueues.get(key)||[]).filter(cid=>eligible.has(cid));
  const fill=()=>{const candidates=[...eligible.keys()].filter(cid=>!queue.includes(cid));while(queue.length<4&&candidates.length)queue.push(candidates.splice(Math.floor(Math.random()*candidates.length),1)[0]);};fill();const selected=eligible.get(queue.shift());if(selected)eligible.delete(id(selected));fill();flagQueues.set(key,queue);preloadFlags(queue.slice(0,3).map(cid=>flag(eligible.get(cid))));return selected;
 }
 // Add context only beside a country name already visible to the player.
 function affiliation(value){const c=value?.properties||value,id=typeof c==='string'?c:c?.countryId||c?.id;if(affiliations[id])return affiliations[id];const f=data?.world?.countries.find(f=>f.properties.name===value);return f?affiliations[f.properties.id]||null:null;}
 function affiliationBelow(node,values){
  const inside=['LI','BUTTON','SPAN'].includes(node.tagName),key=node.id?node.id+'-affiliation':null;let line=key?document.getElementById(key):inside?node.querySelector('.country-affiliation'):node.nextElementSibling?.classList.contains('country-affiliation')?node.nextElementSibling:null;
  const entries=[...new Set((Array.isArray(values)?values:[values]).map(affiliation).filter(Boolean))];
  if(!entries.length){if(line)line.remove();return;}
  if(!line){line=document.createElement('span');if(key)line.id=key;line.className='country-affiliation';if(inside)node.append(line);else node.after(line);}line.replaceChildren();
  for(const entry of entries){const badge=document.createElement('span');badge.className='country-affiliation-badge';badge.title=entry.label;badge.dataset.label=entry.label;badge.setAttribute('role','img');badge.setAttribute('aria-label',entry.label);badge.tabIndex=0;
   if(entry.flag){renderFlag(badge,entry.flag);badge.querySelector('img')?.setAttribute('alt','');}else{badge.textContent='No single sovereign country';badge.classList.add('country-affiliation-neutral');}line.append(badge);}
 }
 let switching=false;
 async function pick(value,focus=extrasOnly){
  focus=value==='iso'&&focus;
  if(switching||!['base','iso'].includes(value)||value===active&&focus===extrasOnly)return;
  const note=document.getElementById('country-collection-note');
  if(root.GeominatorReviews?.unsavedCount){note.textContent='Finish saving reviews before changing country collection.';return;}
  switching=true;const previous=active,oldFocus=extrasOnly,currentGame=root.GeominatorModes?.activeGame||'map';
  for(const button of document.querySelectorAll('[data-country-collection],#country-extras-only'))button.disabled=true;
  note.textContent='Loading '+(value==='iso'?(focus?'50 ISO extras':'ISO 3166-1'):'Base')+'…';
  for(const workspace of document.querySelectorAll('[id$="-workspace"]'))workspace.inert=true;
  try{
   if(value==='iso')await loadISO();
   root.GeominatorModes?.pausePractice();root.GeominatorSelfCheck?.pause();root.GeominatorPlacement?.pause();root.GeominatorCapitalRecall?.pause();
   if(root.GeominatorReviews?.unsavedCount)throw new Error('Finish saving reviews before changing collection.');const changed=value!==active;active=value;extrasOnly=focus;if(active==='iso'){migrateLocalFlags();migrateConstituentFlags();migrateSingleFlag();}flagQueues.clear();root.GeominatorReviews?.changeCountryCollection();
   localStorage.setItem(selectionKey,value);localStorage.setItem('geominator-country-extras-only',String(focus));
   if(changed){
    await initialize();root.GeominatorPlacement?.changeCountryCollection();root.GeominatorCapitalRecall?.changeCountryCollection();root.GeominatorSelfCheck?.changeCountryCollection();root.GeominatorStudy?.changeCountryCollection();
    await root.GeominatorMaritime?.changeCountryCollection();
    await root.GeominatorCountryRuntime.changeCollection();await root.GeominatorModes.changeCountryCollection();
   }else{root.GeominatorCountryRuntime.refreshFocus();root.GeominatorModes?.refreshCountryFocus();}
   if(currentGame==='review')await root.GeominatorReviews?.open();
  }catch(error){console.error(error);note.textContent='Collection could not load. Try again.';active=previous;extrasOnly=oldFocus;}
  finally{switching=false;for(const workspace of document.querySelectorAll('[id$="-workspace"]'))workspace.inert=false;for(const button of document.querySelectorAll('[data-country-collection],#country-extras-only'))button.disabled=false;sync(currentGame);}
 }
 function sync(game){
  const bar=document.getElementById('country-collection');if(!bar)return;bar.hidden=!['map','borders','shapes','flags','flags-map','capitals','placement','capital-recall','country-recall','review'].includes(game);
  for(const button of document.querySelectorAll('[data-country-collection]')){button.setAttribute('aria-pressed',String(active===button.dataset.countryCollection));button.onclick=()=>pick(button.dataset.countryCollection);}
  const toggle=document.getElementById('country-extras-only');toggle.hidden=active!=='iso';toggle.setAttribute('aria-pressed',String(extrasOnly));toggle.onclick=()=>pick('iso',!extrasOnly);
  document.getElementById('country-collection-note').textContent=extrasOnly?'Only the 50 ISO entries outside Base. Progress is shared with the full ISO collection.':active==='iso'&&['capitals','placement','capital-recall','country-recall'].includes(game)?'Capital / centre questions are available for 239 of the 249 areas.':'';
 }
 const api={get active(){return active;},get navigationState(){return navigationState;},storageKey,navigation,initialize,json,warmISO:()=>loadISO().catch(()=>{}),pick,sync,includesCountry,filter,renderFlag,preloadFlags,nextFlag,affiliation,affiliationBelow,get extrasOnly(){return extrasOnly;},get extraIds(){return [...extraIds];},world:base=>active==='iso'&&data?data.world:base,metadata:base=>active==='iso'&&data?data.metadata:base,cities:base=>active==='iso'&&data?{...base,cities:data.cities}:base,get ids(){return active==='iso'?data?.ids||null:null;},get data(){return data;}};
 root.GeominatorCountryCollections=api;
})(window);
