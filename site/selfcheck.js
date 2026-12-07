(function(){
 'use strict';
 const el=id=>document.getElementById(id);let KEY=(window.GeominatorCountryCollections?.storageKey('geominator-selfcheck-v1')||'geominator-selfcheck-v1');const gameNames={map:'Countries',flags:'Flags', 'flags-map':'Flags on map',shapes:'Country shapes',borders:'Borders & waters',capitals:'Cities','capital-recall':'Country → cities','country-recall':'City → country',placement:'Place city',water:'Water'};
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
 let active=window.GeominatorCountryCollections?.navigationState?.selfCheck??saved.active===true,currentKey=null,mapController=null,scene=null,revealKey=null;const games=new Map();
 const waterCategoryCard=document.querySelector('.water-categories');
 const source=()=>window.GeominatorModes.selfCheckData();
 const sessionKey=d=>d.game==='capitals'&&d.extended?'cities':d.extended&&['capital-recall','country-recall','placement'].includes(d.game)?d.game+'-cities':d.game;
 const gameName=d=>d.game==='capital-recall'?(d.extended?'Country → cities':'Country → capital'):d.game==='country-recall'?(d.extended?'City → country':'Capital → country'):d.game==='placement'?(d.extended?'Place city':'Place capitals'):gameNames[d.game];
 function data(){
  let d=source();if(d.game==='capitals'&&d.extended)d={...d,catalog:d.cityCatalog};
  if(['capital-recall','country-recall','placement'].includes(d.game)){
   const ids=new Set(d.pool.map(c=>c.id)),locations=d.cityTargets.filter(c=>d.extended||c.isCapital);
   const all=d.game==='capital-recall'?d.catalog.map(c=>({...c,capitals:locations.filter(t=>t.countryId===c.id)})):locations.map(t=>({...t,point:d.catalog.find(c=>c.id===t.countryId)?.point||t.point,capitals:[t]}));
   return {...d,all,candidates:all.filter(c=>ids.has(c.countryId||c.id)),water:false};
  }
  return d.game==='water'?{...d,all:window.GeominatorWater.catalog||[],candidates:window.GeominatorWater.candidates||[],water:true}:{...d,all:d.eligible,candidates:d.pool,water:false};
 }
 function session(d){
  const key=sessionKey(d);
  if(!games.has(key)){
   let snapshot=saved.games?.[key];
   if(key==='capital-recall-cities'&&snapshot?.citySelection!==d.citySelection){snapshot={...snapshot,answers:{...snapshot?.answers}};for(const id of d.changedCityCountries)delete snapshot.answers[id];}
   games.set(key,new GeominatorGames.SelfCheckGame(d.all,snapshot));
  }
  return games.get(key);
 }
 function persist(){try{localStorage.setItem(KEY,JSON.stringify({active,games:{...(saved.games||{}),...Object.fromEntries([...games].map(([key,value])=>[key,{...value.serialize(),...(key==='capital-recall-cities'?{citySelection:source().citySelection}:{})}]))}}));}catch{el('selfcheck-saved').textContent='Progress is available for this visit';}}
 function pause(){if(currentKey&&games.has(currentKey)){games.get(currentKey).timer.stop();persist();}}
 function chooseNext(g,d){if(['flags','flags-map'].includes(d.game)&&window.GeominatorCountryCollections){const item=window.GeominatorCountryCollections.nextFlag(g.remaining(d.candidates),g.selected,'selfcheck:'+d.game);g.selected=item?.id||null;}else g.next(d.candidates,randomIndex);}
 function filters(d,g){
  for(const id of ['shared-continent-card','shared-category-card']){const parent=el(d.water?'country-sidebar':'selfcheck-sidebar');if(el(id).parentNode!==parent)parent.append(el(id));}
  const parent=el(d.water?'selfcheck-sidebar':'water-sidebar');if(waterCategoryCard.parentNode!==parent)parent.append(waterCategoryCard);
  if(d.water){
   for(const row of waterCategoryCard.querySelectorAll('[data-water-category]')){const type=row.dataset.waterCategory,entries=d.all.filter(c=>(c.categories||[c.category]).includes(type)),score=g.score(entries);row.setAttribute('aria-pressed',String(window.GeominatorWater.enabledCategories.includes(type)));row.querySelector('.continent-count').textContent=score.reviewed+' / '+score.total;row.querySelector('.continent-fill').style.width=(score.total?score.reviewed/score.total*100:0)+'%';}
   el('water-scope').textContent='Self-check: '+g.remaining(d.candidates).length+' left in these categories.';
   return;
  }
  el('all-continents').setAttribute('aria-pressed',String(!d.filters.continent));el('all-categories').setAttribute('aria-pressed',String(!d.filters.category));
  for(const row of document.querySelectorAll('[data-continent],[data-category]')){
   const type=row.dataset.continent?'continent':'category',value=row.dataset.continent||row.dataset.category,entries=d.all.filter(c=>(!window.GeominatorCountryCollections||window.GeominatorCountryCollections.includesCountry(c))&&(type==='continent'?c.region===value:categoryIds.get(value).has(c.countryId||c.id))),score=g.score(entries);
   row.setAttribute('aria-pressed',String(GeominatorFilters.has(d.filters[type],value)));row.querySelector('.continent-count').textContent=score.reviewed+' / '+score.total;row.querySelector('.continent-fill').style.width=(score.total?score.reviewed/score.total*100:0)+'%';
  }
  el('continent-scope').textContent=el('category-scope').textContent='Self-check: counts show Pass + Fail ratings. Filters combine.';
 }
 function clock(){if(!active||!currentKey||!games.has(currentKey))return;const timer=games.get(currentKey).timer;el('selfcheck-time').textContent=formatTime(timer.elapsed());el('selfcheck-timer-status').textContent=timer.startedAt!==null?'Running · no time limit':timer.elapsedMs?'Paused until your next rating':'Starts on your first rating';}
 function answer(d,c){
  if(['capitals','capital-recall','placement'].includes(d.game))return {name:c.capitals.map(cap=>cap.name).join(' / '),note:c.note||''};
  if(d.game==='country-recall')return {name:c.countryName,note:c.promptName||c.name};
  if(d.game==='borders'){
   const ids=[...new Set([...c.borders,...(c.coastalWaters||[])])],names=[...d.catalog,...d.borderWaters];
   return {name:c.name,list:ids.map(id=>names.find(a=>a.id===id)?.name).filter(Boolean).sort((a,b)=>a.localeCompare(b)),note:'One self-rating covers the full list. Each country is one review card.'};
  }
  return {name:d.game==='flags'&&c.flagNames?c.flagNames.join(' / '):c.name,note:d.game==='flags'&&c.flagNames?'Shared national flag. Any matching place is a valid recall.':c.outlineNote||''};
 }
 function draw(d,c,rated){
  const svg=d3.select('#selfcheck-map');
  const recall=['flags','shapes','borders','capital-recall','country-recall'].includes(d.game),isolated=d.game==='shapes'&&!rated;
  const textPrompt=['borders','capital-recall','country-recall','placement'].includes(d.game);
  el('selfcheck-prompt-stage').classList.toggle('compact-city-prompt',d.game==='placement'||rated&&['capital-recall','country-recall'].includes(d.game));
  el('selfcheck-prompt-stage').hidden=!c||!(['flags','flags-map'].includes(d.game)||textPrompt);
  el('selfcheck-flag').hidden=!['flags','flags-map'].includes(d.game)||!c;if(window.GeominatorCountryCollections)window.GeominatorCountryCollections.renderFlag(el('selfcheck-flag'),['flags','flags-map'].includes(d.game)&&c?c.flag:'');else el('selfcheck-flag').textContent=['flags','flags-map'].includes(d.game)&&c?c.flag:'';
  el('selfcheck-country-prompt').hidden=!textPrompt||!c;el('selfcheck-country-prompt').textContent=textPrompt&&c?(d.game==='placement'?c.name+' — '+c.countryName:d.game==='country-recall'?c.promptName||c.name:c.name):'';
  GeominatorPronunciation.below(el('selfcheck-country-prompt'),c&&['placement','country-recall'].includes(d.game)?c.capitals[0].name:'');window.GeominatorCountryCollections?.affiliationBelow(el('selfcheck-country-prompt'),textPrompt&&d.game!=='country-recall'?c:null);
  const submitted=!!(c&&session(d).answers[c.id]);el('selfcheck-workspace').classList.toggle('flag-only',d.game==='flags'&&!submitted);
  const showMap=(d.game!=='flags'||submitted)&&!!c&&(!recall||rated||isolated);el('selfcheck-map').toggleAttribute('hidden',!showMap);el('selfcheck-map-controls').hidden=!showMap;
  if(!c||(d.game==='flags'&&!submitted)){svg.on('.zoom',null);svg.selectAll('*').remove();scene=null;mapController=null;return;}
  const key=sessionKey(d)+':'+c.id;
  if(scene?.key===key){scene.paint(rated,isolated);return;}
  svg.selectAll('*').remove();svg.on('.zoom',null);
  const selectedFeature=d.water?window.GeominatorWater.features.find(f=>f.properties.id===(c.countryId||c.id)):d.features.find(f=>f.properties.id===(c.countryId||c.id));
  const settings=GeominatorMap,projection=d3.geoEquirectangular().rotate([-c.point[0],0]).scale(1000/(2*Math.PI)).translate([500,300]),path=settings.cachedPath(d3,projection),group=svg.append('g'),layers=[];
  const answerIds=new Set(d.game==='borders'?[...c.borders,...(c.coastalWaters||[])]:[]);
  const silhouette=svg.append('g');
  if(d.game==='shapes'){const outline=d3.geoMercator().rotate([-c.point[0],0]).fitExtent([[85,55],[915,545]],selectedFeature);silhouette.append('path').datum(selectedFeature).attr('class','country-silhouette').attr('d',d3.geoPath(outline));}
  for(const copy of settings.copies){
   const world=group.append('g').attr('transform',`translate(${copy*1000},0)`);
   world.append('path').datum(d3.geoGraticule().step([20,20])()).attr('class','graticule').attr('d',path);
   if(window.GeominatorMaritime){const layer=window.GeominatorMaritime.mount(world,path);layers.push(layer);}
   world.append('g').selectAll('path').data(d.background).join('path').attr('class','territory').attr('d',path);
   world.append('g').selectAll('path').data(d.features).join('path').attr('class',f=>'mode-country'+(settings.isIsland(f)?' island-land':'')+(!d.water&&f.properties.id===(c.countryId||c.id)?' selected':'')+(answerIds.has(f.properties.id)?' neighbour':'')).attr('d',path);
   world.append('g').selectAll('circle').data(d.features.filter(f=>!settings.isIsland(f)&&f.properties.small)).join('circle').attr('cx',f=>projection(f.properties.point)[0]).attr('cy',f=>projection(f.properties.point)[1]).attr('r',3).attr('class',f=>'selfcheck-microstate'+(f.properties.id===(c.countryId||c.id)?' selected':''));
   if(d.water){
    if(selectedFeature.geometry.type==='MultiLineString'){
     const connectors=c.lakeConnectorIndexes||[];
     for(const lake of [false,true])world.append('path').datum(selectedFeature).attr('class','water-course selected'+(lake?' water-lake-connector':'')).attr('d',path({type:'MultiLineString',coordinates:selectedFeature.geometry.coordinates.filter((line,i)=>connectors.includes(i)===lake)}));
    }else world.append('path').datum(selectedFeature).attr('class','water-area selected').attr('d',path);
    const p=projection(c.point);world.append('circle').attr('cx',p[0]).attr('cy',p[1]).attr('r',4).attr('class','selfcheck-water-locator');
   }else if(d.game==='borders'){world.append('g').selectAll('path').data(d.waterFeatures.filter(f=>answerIds.has(f.properties.id))).join('path').attr('class','border-water selected').attr('d',path);}
   if(['capitals','capital-recall','country-recall','placement'].includes(d.game)){for(const cap of c.capitals){const p=projection(cap.point);world.append('circle').attr('cx',p[0]).attr('cy',p[1]).attr('r',4).attr('class','selfcheck-water-locator capital-answer');}}
  }
  const zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([1,20]).constrain(t=>settings.constrain(d3,t)).clickDistance(4).on('zoom',event=>{
   const t=settings.constrain(d3,event.transform);svg.property('__zoom',t);group.attr('transform',t);
   group.selectAll('.mode-country.island-land').attr('d',f=>settings.landPath(d3,f,projection,t.k));group.selectAll('circle').attr('r',3.5/t.k);
  });
  svg.call(zoom).on('dblclick.zoom',null);
  const initial=settings.focus(d3,selectedFeature,projection,path,d3.zoomIdentity,{point:c.point});
  let outlineVisible=null;
  const fit=()=>svg.call(zoom.transform,outlineVisible?d3.zoomIdentity:initial);
  scene={key,paint(revealed,outline){
   const ratings=session(d).answers,rating=ratings[c.id],countryId=c.countryId||c.id;
   let correct=new Set(),wrong=new Set();
   if(d.game==='borders'){
    if(rating)for(const id of answerIds)(rating==='yes'?correct:wrong).add(id);
   }else if(!d.water){
    if(d.game==='capitals'&&d.extended||['placement','country-recall'].includes(d.game)){if(rating)(rating==='yes'?correct:wrong).add(countryId);}
    else for(const [id,value] of Object.entries(ratings))(value==='yes'?correct:wrong).add(id);
   }
   const result=(selection,getId)=>selection.classed('selfcheck-correct',f=>correct.has(getId(f))).classed('selfcheck-incorrect',f=>wrong.has(getId(f)));
   result(group.selectAll('.mode-country,.selfcheck-microstate'),f=>f.properties.id);
   result(group.selectAll('.border-water'),f=>f.properties.id);
   group.selectAll('.water-area,.water-course,.selfcheck-water-locator').classed('selfcheck-correct',rating==='yes').classed('selfcheck-incorrect',rating==='no');
   group.attr('display',outline?'none':null);silhouette.attr('display',outline?null:'none');
   group.selectAll('.capital-answer').attr('display',revealed||d.extended&&d.game==='capitals'?null:'none');
   for(const layer of layers)layer.paint({selectedId:d.water||correct.has(countryId)||wrong.has(countryId)?null:countryId,correct,wrong,labels:new Set(revealed?[countryId,...answerIds,...correct,...wrong]:[...correct,...wrong])});
   if(outlineVisible!==outline){outlineVisible=outline;fit();}
  }};
  zoom.on('zoom.outline',event=>silhouette.attr('transform',event.transform));
  scene.paint(rated,isolated);mapController={zoomBy:factor=>svg.call(zoom.scaleBy,factor),fit};
 }
 function sync({filterChanged=false}={}){
  el('style-type').setAttribute('aria-pressed',String(!active));el('style-selfcheck').setAttribute('aria-pressed',String(active));el('selfcheck-workspace').hidden=!active;
  if(!active)return;
  for(const id of ['country-workspace','border-workspace','shape-workspace','capital-workspace','water-workspace','capital-recall-workspace','placement-workspace'])el(id).hidden=true;
  const d=data();
  if(!d.ready){el('selfcheck-empty').textContent='Loading…';el('selfcheck-empty').hidden=false;el('selfcheck-actions').hidden=true;el('selfcheck-revise').hidden=true;el('selfcheck-reveal').hidden=true;return;}
  el('mode-load-status').hidden=true;
  if(currentKey!==sessionKey(d)){pause();currentKey=sessionKey(d);}
  if(filterChanged)revealKey=null;const g=session(d);if(filterChanged||!d.candidates.some(c=>c.id===g.selected))g.selected=null;
  if(!g.selected)chooseNext(g,d);
  const c=g.country(g.selected),rated=!!g.answers[g.selected],shown=rated||revealKey===sessionKey(d)+':'+g.selected,remaining=g.remaining(d.candidates).length,score=g.score(d.candidates);
  if(!remaining)g.timer.stop();
  filters(d,g);el('selfcheck-visual-label').textContent=d.game==='capitals'&&c?c.name+(c.capitals.length>1?' · '+c.capitals.length+' capitals':''):gameName(d).toUpperCase();window.GeominatorCountryCollections?.affiliationBelow(el('selfcheck-visual-label'),d.game==='capitals'?c:null);
  el('selfcheck-actions').hidden=!c;el('selfcheck-revise').hidden=!rated;
  el('selfcheck-show').hidden=!c||shown;el('selfcheck-rating').hidden=!c||!shown||rated;el('selfcheck-reveal').hidden=!shown;el('selfcheck-next').hidden=!rated;el('selfcheck-next').disabled=!remaining;
  el('selfcheck-empty').hidden=!!c&&!(!remaining&&rated);el('selfcheck-empty').textContent=!d.candidates.length?'No items match these filters.':!remaining?'You’ve reviewed every item in this selection. Change filters or reset to continue.':'';
  el('selfcheck-answer').textContent='';el('selfcheck-answer-note').textContent='';GeominatorPronunciation.below(el('selfcheck-answer-note'),'');el('selfcheck-answer-list').replaceChildren();el('selfcheck-answer-note').hidden=true;el('selfcheck-answer-list').hidden=true;
  if(shown){const revealed=answer(d,c);window.GeominatorCountryCollections?.affiliationBelow(el('selfcheck-answer'),['capitals','capital-recall','placement'].includes(d.game)?null:d.game==='flags'&&c.flagNames?c.flagNames:c);if(['capitals','capital-recall','placement'].includes(d.game))GeominatorPronunciation.render(el('selfcheck-answer'),c.capitals.map(cap=>cap.name));else el('selfcheck-answer').textContent=revealed.name;el('selfcheck-answer-note').textContent=[revealed.note,['flags','flags-map'].includes(d.game)?c.flagNote:''].filter(Boolean).join(' ');if(d.game==='country-recall')GeominatorPronunciation.below(el('selfcheck-answer-note'),c.capitals[0].name);el('selfcheck-answer-note').hidden=!el('selfcheck-answer-note').textContent;el('selfcheck-answer-list').hidden=!revealed.list?.length;for(const name of revealed.list||[]){const li=document.createElement('li');li.textContent=name;el('selfcheck-answer-list').append(li);window.GeominatorCountryCollections?.affiliationBelow(li,name);}el('selfcheck-feedback').textContent=!rated?'Compare your answer, then choose Pass or Fail.':g.answers[c.id]==='yes'?'Pass.':'Fail.';el('selfcheck-revise').textContent=g.answers[c.id]==='yes'?'Change to Fail':'Change to Pass';}
  el('selfcheck-score').textContent=score.reviewed+' / '+score.total;el('selfcheck-known').textContent=score.known;el('selfcheck-unknown').textContent=score.unknown;
  el('selfcheck-scope').textContent=remaining+' left in this selection · '+d.candidates.length+' eligible. Tab skips to another unreviewed item.';
  el('selfcheck-visual-note').textContent=d.game==='flags'&&!g.answers[c?.id]?'Recall the country from its flag.':['flags','shapes','borders','capital-recall','country-recall'].includes(d.game)&&!shown?'Recall first, then reveal the answer.':d.game==='placement'&&!shown?'Think of the location, then reveal.':d.water&&c?.category==='rivers'?'Main river course · Dashed stretches connect through lakes/reservoirs.':'Scroll to zoom · Drag to explore';
  if(rated&&d.game!=='flags')el('selfcheck-visual-note').textContent+=' · Green: known · Red: to learn';
  draw(d,c,shown);clock();persist();
 }
 function setStyle(value,{restore=true}={}){if(active===value)return;pause();if(value){window.GeominatorModes.pausePractice();window.GeominatorCapitalRecall?.pause();window.GeominatorPlacement?.pause();}active=value;persist();if(!active){el('selfcheck-workspace').hidden=true;el('water-sidebar').append(waterCategoryCard);if(restore)window.GeominatorModes.restoreLayout();}else sync();el('style-type').setAttribute('aria-pressed',String(!active));el('style-selfcheck').setAttribute('aria-pressed',String(active));if(active)el('selfcheck-workspace').scrollIntoView({block:'start'});}
 function rate(known){
  if(!active)return;const d=data();if(!d.ready)return;const g=session(d);if(revealKey!==sessionKey(d)+':'+g.selected)return;const before=el('selfcheck-actions').getBoundingClientRect?.().top;
  if(!g.rate(known))return;sync();el('selfcheck-next').focus({preventScroll:true});
  // Revealed maps can grow above the actions on mobile; keep the next tap anchored.
  const after=el('selfcheck-actions').getBoundingClientRect?.().top;
  if(Number.isFinite(before)&&Number.isFinite(after)&&Math.abs(after-before)>1)window.scrollBy?.(0,after-before);
 }
 function next(){if(!active)return;revealKey=null;const d=data();if(!d.ready)return;chooseNext(session(d),d);sync();el('selfcheck-workspace').scrollIntoView({block:'start'});}
 function handleKeydown(event){
  if(!active)return false;
  if(el('info-dialog').open||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.target.closest?.('.game-navigation,.mode-switch,select,input,textarea'))return true;
  if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();if(!event.repeat)next();}
  else if(!event.repeat&&['y','n'].includes(event.key.toLowerCase())&&!event.target.closest?.('button,a')){event.preventDefault();rate(event.key.toLowerCase()==='y');}
  return true;
 }
 el('selfcheck-show').onclick=()=>{const d=data();if(!active||!d.ready)return;const g=session(d),before=el('selfcheck-actions').getBoundingClientRect?.().top;revealKey=sessionKey(d)+':'+g.selected;sync();el('selfcheck-yes').focus({preventScroll:true});const after=el('selfcheck-actions').getBoundingClientRect?.().top;if(Number.isFinite(before)&&Number.isFinite(after)&&Math.abs(after-before)>1)window.scrollBy?.(0,after-before);};
 el('style-type').onclick=()=>setStyle(false);el('style-selfcheck').onclick=()=>setStyle(true);el('selfcheck-yes').onclick=()=>rate(true);el('selfcheck-no').onclick=()=>rate(false);el('selfcheck-next').onclick=next;
 el('selfcheck-revise').onclick=()=>{const d=data();session(d).revise();sync();};
 el('selfcheck-zoom-in').onclick=()=>mapController?.zoomBy(GeominatorMap.zoomStep);el('selfcheck-zoom-out').onclick=()=>mapController?.zoomBy(1/GeominatorMap.zoomStep);el('selfcheck-fit').onclick=()=>mapController?.fit();
 el('selfcheck-reset').onclick=()=>{const d=data();if(!d.ready)return;showDialog('Reset '+gameName(d)+' self-check?','<p>This clears only Pass / Fail ratings and elapsed time for this game. Typed scores and other self-check games are kept.</p><div class="round-actions"><button id="selfcheck-confirm-reset" class="primary-button">Reset self-check</button><button id="selfcheck-cancel-reset" class="text-button">Keep progress</button></div>');el('selfcheck-cancel-reset').onclick=()=>el('info-dialog').close();el('selfcheck-confirm-reset').onclick=()=>{revealKey=null;games.set(sessionKey(d),new GeominatorGames.SelfCheckGame(d.all));el('info-dialog').close();sync();};};
 window.GeominatorFailures?.register('selfcheck-unknown',()=>{
  const d=data();if(!d.ready)return [];const g=session(d);
  return d.candidates.filter(c=>g.answers[c.id]==='no').map(c=>({id:c.id,name:d.water||['map','flags','flags-map','shapes','borders'].includes(d.game)?(c.flagNames?.join(' / ')||c.name):c.capitals.map(cap=>cap.name).join(' / ')+' — '+(c.countryName||d.catalog.find(x=>x.id===c.countryId)?.name||c.name)}));
 });
 window.GeominatorSelfCheck={changeCountryCollection(){KEY=window.GeominatorCountryCollections.storageKey('geominator-selfcheck-v1');try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{saved={};}games.clear();currentKey=null;scene=null;mapController=null;revealKey=null;},setActive:setStyle,pause,get active(){return active;},sync,handleKeydown,showInfo:()=>showDialog('Self-check','<p>Recall the answer in your head. Tap Reveal, compare your answer, then choose Pass or Fail. Green marks known answers and red marks answers to learn on the map. Check it, change your rating if needed, then tap Next.</p><p>Selected continent, country category and Water category filters control the collection. Rated items do not repeat in a pass. Borders asks for the full neighbouring-country and coastal-water list as one card.</p><p>Know and To learn are your own ratings. Progress and elapsed time are saved separately for each game, and do not change typed scores. Country → cities asks you to recall the full listed city set. City → country asks for the country of the named city. Place city asks you to picture the location before revealing its marker. Reset affects only the current game and collection. Switch back with Type answers or Place on map.</p>')};
 window.addEventListener('pagehide',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});setInterval(clock,1000);sync();
})();
