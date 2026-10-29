(function(root){
 'use strict';
 const selectionKey='geominator-country-collection',navigationKey='geominator-collection-navigation';let active='base',data=null,promise=null,navigationState=null,extrasOnly=false,extraIds=new Set();
 try{if(localStorage.getItem(selectionKey)==='iso')active='iso';extrasOnly=active==='iso'&&localStorage.getItem('geominator-country-extras-only')==='true';}catch{}
 function storageKey(key){return active==='iso'?key+'-iso3166-1':key;}
 function navigation(){try{const value=JSON.parse(localStorage.getItem(navigationKey)||'null');localStorage.removeItem(navigationKey);navigationState=value||{};return navigationState;}catch{return {};}}
 async function initialize(){
  if(active==='base')return;if(promise)return promise;
  promise=(async()=>{const r=await fetch('country-collections.json?v=62');if(!r.ok)throw new Error('The ISO country collection could not load.');data=await r.json();extraIds=new Set(data.extraIds);for(const category of root.CountryCategories||[])category.countryIds.splice(0,category.countryIds.length,...data.categories[category.id]);})();return promise;
 }
 function includesCountry(country){const c=country?.properties||country;return !extrasOnly||extraIds.has(c?.countryId||c?.id);}
 function filter(items){return items.filter(includesCountry);}
 function renderFlag(node,value){const flag=typeof value==='string'?value:value?.flag||value?.properties?.flag||'',chars=[...flag];node.replaceChildren();if(chars.length!==2){node.textContent=flag;return;}const code=chars.map(ch=>String.fromCharCode(ch.codePointAt(0)-0x1f1e6+97)).join('');if(!/^[a-z]{2}$/.test(code)){node.textContent=flag;return;}const image=document.createElement('img');image.className='country-flag-image';image.src='vendor/flags/'+code+'.svg';image.alt='Flag';image.width=160;image.height=120;image.decoding='async';node.append(image);}
 function pick(value,focus=extrasOnly){
  if(!['base','iso'].includes(value)||value===active&&focus===extrasOnly)return;
  if(root.GeominatorReviews?.unsavedCount){document.getElementById('country-collection-note').textContent='Finish saving reviews before changing country collection.';return;}
  root.GeominatorModes?.pausePractice();root.GeominatorSelfCheck?.pause();root.GeominatorPlacement?.pause();root.GeominatorCapitalRecall?.pause();
  try{localStorage.setItem(selectionKey,value);localStorage.setItem('geominator-country-extras-only',String(focus));localStorage.setItem(navigationKey,JSON.stringify({game:root.GeominatorModes?.activeGame||'map',cityCollection:root.GeominatorModes?.extended?'extended':'capitals',selfCheck:root.GeominatorSelfCheck?.active||false,...(root.GeominatorModes?.selfCheckData().filters?{[['capitals','placement','capital-recall','country-recall'].includes(root.GeominatorModes.activeGame)?'capitalFilters':'countryFilters']:root.GeominatorModes.selfCheckData().filters}:{})}));}
  catch{document.getElementById('country-collection-note').textContent='Enable browser storage to change collections.';return;}
  for(const button of document.querySelectorAll('[data-country-collection],#country-extras-only'))button.disabled=true;
  document.getElementById('country-collection-note').textContent='Loading '+(value==='iso'?(focus?'50 ISO extras':'ISO 3166-1'):'Base')+'…';root.location.reload();
 }
 function sync(game){
  const bar=document.getElementById('country-collection');if(!bar)return;bar.hidden=!['map','borders','shapes','flags','flags-map','capitals','placement','capital-recall','country-recall','review'].includes(game);
  for(const button of document.querySelectorAll('[data-country-collection]')){button.setAttribute('aria-pressed',String(active===button.dataset.countryCollection));button.onclick=()=>pick(button.dataset.countryCollection);}
  const toggle=document.getElementById('country-extras-only');toggle.hidden=active!=='iso';toggle.setAttribute('aria-pressed',String(extrasOnly));toggle.onclick=()=>pick('iso',!extrasOnly);
  document.getElementById('country-collection-note').textContent=extrasOnly?'Only the 50 ISO entries outside Base. Progress is shared with the full ISO collection.':active==='iso'&&['capitals','placement','capital-recall','country-recall'].includes(game)?'Capital / centre questions are available for 239 of the 249 areas.':'';
 }
 const api={get active(){return active;},get navigationState(){return navigationState;},storageKey,navigation,initialize,pick,sync,includesCountry,filter,renderFlag,get extrasOnly(){return extrasOnly;},get extraIds(){return [...extraIds];},world:base=>data?data.world:base,metadata:base=>data?data.metadata:base,cities:base=>data?{...base,cities:data.cities}:base,get ids(){return data?.ids||null;},get data(){return data;}};
 root.GeominatorCountryCollections=api;
})(window);
