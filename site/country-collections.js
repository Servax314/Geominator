(function(root){
 'use strict';
 const selectionKey='geominator-country-collection',navigationKey='geominator-collection-navigation';let active='base',data=null,promise=null,navigationState=null;
 try{if(localStorage.getItem(selectionKey)==='iso')active='iso';}catch{}
 function storageKey(key){return active==='iso'?key+'-iso3166-1':key;}
 function navigation(){try{const value=JSON.parse(localStorage.getItem(navigationKey)||'null');localStorage.removeItem(navigationKey);navigationState=value||{};return navigationState;}catch{return {};}}
 async function initialize(){
  if(active==='base')return;if(promise)return promise;
  promise=(async()=>{const r=await fetch('country-collections.json?v=61');if(!r.ok)throw new Error('The ISO country collection could not load.');data=await r.json();for(const category of root.CountryCategories||[])category.countryIds.splice(0,category.countryIds.length,...data.categories[category.id]);})();return promise;
 }
 function pick(value){
  if(!['base','iso'].includes(value)||value===active)return;
  if(root.GeominatorReviews?.unsavedCount){document.getElementById('country-collection-note').textContent='Finish saving reviews before changing country collection.';return;}
  root.GeominatorModes?.pausePractice();root.GeominatorSelfCheck?.pause();root.GeominatorPlacement?.pause();root.GeominatorCapitalRecall?.pause();
  try{localStorage.setItem(selectionKey,value);localStorage.setItem(navigationKey,JSON.stringify({game:root.GeominatorModes?.activeGame||'map',cityCollection:root.GeominatorModes?.extended?'extended':'capitals',selfCheck:root.GeominatorSelfCheck?.active||false,...(root.GeominatorModes?.selfCheckData().filters?{[['capitals','placement','capital-recall','country-recall'].includes(root.GeominatorModes.activeGame)?'capitalFilters':'countryFilters']:root.GeominatorModes.selfCheckData().filters}:{})}));}
  catch{document.getElementById('country-collection-note').textContent='Enable browser storage to change collections.';return;}
  for(const button of document.querySelectorAll('[data-country-collection]'))button.disabled=true;
  document.getElementById('country-collection-note').textContent='Loading '+(value==='iso'?'ISO 3166-1':'Base')+' collection…';root.location.reload();
 }
 function sync(game){
  const bar=document.getElementById('country-collection');if(!bar)return;bar.hidden=!['map','borders','shapes','flags','flags-map','capitals','placement','capital-recall','country-recall','review'].includes(game);
  for(const button of document.querySelectorAll('[data-country-collection]')){button.setAttribute('aria-pressed',String(active===button.dataset.countryCollection));button.onclick=()=>pick(button.dataset.countryCollection);}
  document.getElementById('country-collection-note').textContent=active==='iso'&&['capitals','placement','capital-recall','country-recall'].includes(game)?'Capital / centre questions are available for 239 of the 249 areas.':'';
 }
 const api={get active(){return active;},get navigationState(){return navigationState;},storageKey,navigation,initialize,pick,sync,world:base=>data?data.world:base,metadata:base=>data?data.metadata:base,cities:base=>data?{...base,cities:data.cities}:base,get ids(){return data?.ids||null;},get data(){return data;}};
 root.GeominatorCountryCollections=api;
})(window);
