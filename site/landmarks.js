(function(){
 'use strict';
 const el=id=>document.getElementById(id),core=GeominatorGames,KEY='geominator-landmarks-v1';
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
 let cues={map:saved.cues?.map!==false,picture:saved.cues?.picture!==false};if(!cues.map&&!cues.picture)cues.map=true;
 let style=saved.style==='selfcheck'?'selfcheck':'type',filters={regions:GeominatorFilters.clean(saved.filters?.regions,['Africa','Asia','Europe','North America','South America','Oceania']),kinds:GeominatorFilters.clean(saved.filters?.kinds,['built','natural']),tiers:GeominatorFilters.clean(saved.filters?.tiers,['essential','discovery'])};
 let items=[],source=null,loading=null,worldPromise=null,world=null,scene=null,ready=false,shown=false,queue=[],feedback='',imageToken=0;
 const photoURL=item=>item.image.src+'?v='+item.image.version;
 const models=new Map(),preloaded=new Map(),countryNames=new Map();
 const active=()=>window.GeominatorModes?.activeGame==='landmarks',cueKey=()=>cues.map?(cues.picture?'map-picture':'map'):'picture',sessionKey=()=>cueKey()+':'+style;
 const currentModel=()=>models.get(sessionKey()),selected=()=>currentModel()?.country(currentModel().selected);
 const matches=(item,f=filters)=>(!f.regions||GeominatorFilters.has(f.regions,item.region))&&(!f.kinds||GeominatorFilters.has(f.kinds,item.kind));
 const collectionItems=()=>items.filter(item=>!filters.tiers||GeominatorFilters.has(filters.tiers,item.tier));
 const collectionLabel=()=>filters.tiers==='essential'?'Essential':filters.tiers==='discovery'?'Further discoveries':'All landmarks';
 const pool=()=>collectionItems().filter(item=>matches(item));
 function model(){
  if(!models.has(sessionKey())){const snapshot=saved.sessions?.[sessionKey()]||{},Type=style==='selfcheck'?core.SelfCheckGame:core.WaterGame;const next=new Type(items,snapshot);next.timer.stop();models.set(sessionKey(),next);}
  return currentModel();
 }
 function persist(){
  try{const sessions={...(saved.sessions||{})};for(const [key,g] of models)sessions[key]={...g.serialize(),elapsedMs:g.timer.elapsed(),startedAt:null};saved={cues:{...cues},style,filters,sessions};localStorage.setItem(KEY,JSON.stringify(saved));}
  catch{el('landmark-saved').textContent='Progress is available for this visit';}
 }
 function pause(){for(const g of models.values())g.timer.stop();persist();}
 function fillQueue(){
  if(!ready)return;const g=model(),remaining=g.remaining(pool());
  const eligible=remaining.length>1?remaining.filter(c=>c.id!==g.selected):remaining;
  queue=queue.filter(id=>eligible.some(c=>c.id===id));
  const choices=eligible.filter(c=>!queue.includes(c.id));
  while(queue.length<2&&choices.length)queue.push(choices.splice(randomIndex(choices.length),1)[0].id);
 }
 function preloadNext(){
  // Start only after the current photograph has loaded. Map-only questions fetch no photos.
  if(!active()||!cues.picture||document.hidden)return;fillQueue();
  for(const id of queue){const item=items.find(c=>c.id===id),src=item?.image?photoURL(item):null;if(!src||preloaded.has(src))continue;const img=document.createElement('img');img.decoding='async';img.fetchPriority='low';img.src=src;preloaded.set(src,img);}
  while(preloaded.size>4)preloaded.delete(preloaded.keys().next().value);
 }
 function next(){
  if(!ready)return;fillQueue();const g=model();g.selected=queue.shift()||null;shown=false;feedback='';el('landmark-input').value='';fillQueue();render();if(g.selected)scene?.focus(selected());
 }
 function select(id,focus=true){
  if(!ready||!pool().some(c=>c.id===id))return;model().selected=id;shown=false;feedback='';queue=queue.filter(x=>x!==id);el('landmark-input').value='';fillQueue();render();
  if(focus&&style==='type'&&!model().answers[id])el('landmark-input').focus({preventScroll:true});
 }
 function setCues(which){
  if(!['map','picture'].includes(which)||cues[which]&&!cues[which==='map'?'picture':'map'])return;
  pause();cues[which]=!cues[which];shown=false;queue=[];feedback='';el('landmark-input').value='';
  if(ready){const g=model();if(!pool().some(c=>c.id===g.selected))next();else render();}else render();persist();
 }
 function setStyle(value){
  if(!['type','selfcheck'].includes(value)||style===value)return;pause();style=value;shown=false;queue=[];feedback='';el('landmark-input').value='';
  if(ready){const g=model();if(!pool().some(c=>c.id===g.selected))next();else render();}else render();persist();
 }
 function setFilter(type,value){if(!['regions','kinds','tiers'].includes(type))return;pause();filters[type]=value;shown=false;queue=[];feedback='';if(ready)next();else render();}
 function toggleFilter(type,value){setFilter(type,GeominatorFilters.toggle(filters[type],value));}
 function photo(item,revealed){
  const card=el('landmark-picture-card'),img=el('landmark-picture'),status=el('landmark-picture-status'),credit=el('landmark-photo-credit');
  const visible=!!item&&(cues.picture||revealed);card.hidden=!cues.picture&&!revealed;credit.replaceChildren();credit.hidden=!revealed;
  if(!visible){imageToken++;img.hidden=true;img.removeAttribute('src');img.alt='Landmark to identify';status.hidden=false;status.textContent=ready?'Choose another landmark to begin.':'Loading landmarks…';return;}
  el('landmark-picture-heading').textContent=revealed?'LANDMARK REVEALED':'PICTURE CUE';
  img.alt=revealed?item.name:'Landmark to identify';img.width=item.image.width||960;img.height=item.image.height||640;
  if(img.getAttribute('src')!==photoURL(item)){
   const ticket=++imageToken;img.hidden=true;status.hidden=false;status.textContent='Loading picture…';
   img.onload=()=>{if(ticket!==imageToken)return;img.hidden=false;status.hidden=true;const schedule=window.requestIdleCallback||((fn)=>setTimeout(fn,100));schedule(preloadNext);};
   img.onerror=()=>{if(ticket!==imageToken)return;img.hidden=true;status.hidden=false;status.textContent='Picture could not load. Use Map or Uncover to continue.';};
   img.fetchPriority='high';img.src=photoURL(item);
  }
  if(revealed){
   const original=document.createElement('a'),license=document.createElement('a');original.href=item.image.sourceUrl;original.textContent='Photo: '+item.image.author;license.href=item.image.licenseUrl||item.image.sourceUrl;license.textContent=item.image.license;
   for(const a of [original,license]){a.target='_blank';a.rel='noopener';}
   credit.append(original,document.createTextNode(' · '),license,document.createTextNode(' · Resized to WebP.'));
  }
 }
 function counts(g,entries){if(style==='selfcheck'){const s=g.score(entries);return {correct:s.known,completed:s.reviewed,fail:s.unknown,total:s.total};}const s=g.score(entries);return {...s,fail:entries.filter(c=>g.wrong.has(c.id)).length};}
 function buildFilters(){
  const root=el('landmark-regions');root.replaceChildren();
  for(const region of [...new Set(items.map(c=>c.region))].sort()){
   const row=document.createElement('button'),label=document.createElement('span'),count=document.createElement('span');row.type='button';row.className='continent-row';row.dataset.landmarkRegion=region;row.setAttribute('aria-pressed','false');label.textContent=region;count.className='continent-count';row.append(label,count);row.onclick=()=>toggleFilter('regions',region);root.append(row);
  }
 }
 function render(){
  if(!active())return;
  el('landmark-workspace').classList.toggle('review-layout',style==='selfcheck');
  const next=el('landmark-next'),nextParent=el(style==='selfcheck'?'landmark-self-actions':'landmark-typed-actions');
  if(next.parentNode!==nextParent){if(style==='selfcheck')nextParent.append(next);else nextParent.prepend(next);}
  next.textContent=style==='selfcheck'?'Next':'Next landmark';
  for(const which of ['map','picture']){const button=el('landmark-cue-'+which);button.setAttribute('aria-pressed',String(cues[which]));button.disabled=cues[which]&&!cues[which==='map'?'picture':'map'];}
  for(const value of ['type','selfcheck'])el('landmark-style-'+value).setAttribute('aria-pressed',String(style===value));
  el('landmark-map-card').hidden=!cues.map;
  el('landmark-workspace').querySelector('.landmark-visual').classList.toggle('photo-only',!cues.map);
  const g=ready?model():null,item=selected(),rated=!!(item&&g.answers[item.id]),revealed=!!item&&(rated||style==='selfcheck'&&shown),available=!!item&&(cues.picture||!!scene);
  el('coverage').querySelector('span').textContent=ready?items.length+' landmarks':'Landmarks';
  el('landmark-question').textContent=!ready?'Loading landmarks…':item?(revealed?item.name:'What’s this landmark?'):pool().length?'Selection complete':'No matching landmarks';
  const place=el('landmark-place');place.hidden=!revealed;place.textContent=revealed?[...new Set([(item.locality?(item.locality.relation==='near'?'Near ':'')+item.locality.name:null),item.countryIds.map(id=>countryNames.get(id)||id).join(' / ')].filter(Boolean))].join(' · '):'';
  el('landmark-note').textContent=revealed?item.note||'':'';el('landmark-note').hidden=!revealed||!item.note;
  el('landmark-form').hidden=el('landmark-uncover').hidden=style!=='type'||!available||rated;
  el('landmark-input').disabled=!available||rated||style!=='type';
  el('landmark-self-actions').hidden=style!=='selfcheck'||!available;
  el('landmark-reveal').hidden=style!=='selfcheck'||!available||revealed;
  el('landmark-rating').hidden=style!=='selfcheck'||!revealed||rated;
  el('landmark-revise').hidden=style!=='selfcheck'||!rated;el('landmark-revise').textContent=item&&g?.answers[item.id]==='yes'?'Change to Fail':'Change to Pass';
  el('landmark-next').hidden=!rated;el('landmark-retry').hidden=style!=='type'||!rated;
  const left=g?g.remaining(pool()).length:0;
  for(const id of ['landmark-random','landmark-map-random','landmark-next'])el(id).disabled=!ready||!left;
  el('landmark-random').hidden=!!rated;
  el('landmark-workspace').querySelector('.landmark-visual').classList.toggle('both-cues',cues.map&&(cues.picture||revealed));
  photo(item,revealed);
  el('landmark-feedback').textContent=feedback||(!ready?'Loading the collection…':!pool().length?'Change the continent or type filters.':!item?'Every landmark in this selection is complete. Change filters or reset.':style==='selfcheck'?(rated?(g.answers[item.id]==='yes'?'Pass.':'Fail.'):shown?'Compare your answer, then choose Pass or Fail.':'Think of the name, then reveal.'):rated?(g.answers[item.id]==='correct'?'Correct!':'Landmark uncovered. No point awarded.'):'');
  el('landmark-uncovered-count').parentElement.hidden=style==='selfcheck';
  const entriesInCollection=collectionItems(),score=g?counts(g,entriesInCollection):{correct:0,total:0,completed:0,fail:0};
  el('landmark-score').innerHTML=score.correct+' <span>/ '+score.total+'</span>';
  el('landmark-failed-count').textContent=score.fail;el('landmark-uncovered-count').textContent=g&&style==='type'?entriesInCollection.filter(c=>g.answers[c.id]==='revealed').length:0;
  el('landmark-completed').textContent=score.completed+' landmarks '+(style==='selfcheck'?'reviewed':'completed');
  el('landmark-scope').textContent=collectionLabel()+' · '+(cues.map?(cues.picture?'Map + picture':'Map only'):'Picture only')+' · '+left+' left in this selection.';
  for(const [tier,label] of [['all','All landmarks'],['essential','Essential'],['discovery','Further discoveries']]){const button=el('landmark-collection-'+tier);button.textContent=label+(ready?' · '+items.filter(c=>tier==='all'||c.tier===tier).length:'');button.setAttribute('aria-pressed',String(tier==='all'?!filters.tiers:filters.tiers===tier));}
  el('landmark-all-regions').setAttribute('aria-pressed',String(!filters.regions));el('landmark-all-kinds').setAttribute('aria-pressed',String(!filters.kinds));
  for(const row of document.querySelectorAll('[data-landmark-region],[data-landmark-kind]')){const region=row.dataset.landmarkRegion,type=region?'regions':'kinds',value=region||row.dataset.landmarkKind;row.setAttribute('aria-pressed',String(GeominatorFilters.has(filters[type],value)));const entries=entriesInCollection.filter(c=>region?c.region===region:c.kind===value);row.querySelector('.continent-count').textContent=(g?counts(g,entries).completed:0)+' / '+entries.length;}
  if(g&&!left)g.timer.stop();tick();scene?.paint();persist();
  if(cues.map&&ready&&!scene)ensureMap();
 }
 async function ensureMap(){
  try{
   if(!worldPromise){const d=window.GeominatorModes?.selfCheckData();if(d?.ready){world={countries:d.features,background:d.background};for(const c of d.catalog)countryNames.set(c.id,c.name);worldPromise=Promise.resolve(world);}else worldPromise=(window.GeominatorCountryCollections?.json('countries.json?v=43')||fetch('countries.json?v=43').then(r=>{if(!r.ok)throw Error('Map unavailable');return r.json();})).then(data=>{world={countries:data.countries.map(orientGeometry),background:data.background.map(orientGeometry)};for(const f of data.countries)countryNames.set(f.properties.id,f.properties.name);return world;}).catch(error=>{worldPromise=null;throw error;});}
   await worldPromise;if(!active()||!cues.map||scene)return;scene=createMap();render();if(selected())scene.focus(selected());
  }catch{el('landmark-map-status').textContent='Map could not load. Reopen Landmarks to retry, or use Picture.';}
 }
 function createMap(){
  const svg=d3.select('#landmark-map'),settings=GeominatorMap,projection=d3.geoEquirectangular().scale(1000/(2*Math.PI)).translate([500,300]),path=settings.cachedPath(d3,projection),group=svg.append('g');
  for(const copy of settings.copies){
   const layer=group.append('g').attr('transform','translate('+(copy*1000)+',0)');
   layer.append('path').datum(d3.geoGraticule().step([20,20])()).attr('class','graticule').attr('d',path);
   layer.append('g').selectAll('path').data([...world.background,...world.countries]).join('path').attr('class','landmark-map-land').attr('d',path);
   const pins=layer.append('g').selectAll('g').data(items).join('g').attr('class','landmark-pin').attr('data-landmark-id',d=>d.id).attr('role','button').on('click',(event,item)=>{if(!event.defaultPrevented)select(item.id);}).on('keydown',(event,item)=>{if(['Enter',' '].includes(event.key)){event.preventDefault();event.stopPropagation();select(item.id);}});
   pins.append('line').attr('class','landmark-spoke').attr('pointer-events','none');
   pins.append('circle').attr('class','landmark-hit').attr('r',18);pins.append('circle').attr('class','landmark-ring').attr('r',9);pins.append('circle').attr('class','landmark-dot').attr('r',4);pins.append('text').attr('text-anchor','middle').attr('dy','-1.1em');
  }
  const pins=group.selectAll('.landmark-pin');
  // Spread only the selected neighbourhood; leader lines retain true coordinates.
  // This keeps different landmarks in the same city individually selectable.
  let spreadCount=0,arrangementKey=null;const points=new Map(items.map(item=>[item.id,projection(item.point)]));
  function arrange(scale){
   const key=sessionKey()+':'+model().selected+':'+scale+':'+JSON.stringify(filters);if(key===arrangementKey)return;arrangementKey=key;
   const current=selected(),anchor=current?points.get(current.id):null;
   const nearby=anchor?pool().filter(item=>{const p=points.get(item.id);return Math.hypot(p[0]-anchor[0],p[1]-anchor[1])*scale<22;}):[];
   const offsets=new Map();spreadCount=nearby.length>1?nearby.length:0;
   if(spreadCount){const radius=Math.max(24,spreadCount*4);nearby.forEach((item,i)=>{const a=-Math.PI/2+2*Math.PI*i/spreadCount;offsets.set(item.id,[Math.cos(a)*radius,Math.sin(a)*radius]);});}
   pins.attr('transform',item=>{const p=points.get(item.id),o=offsets.get(item.id)||[0,0];return 'translate('+(p[0]+o[0]/scale)+','+(p[1]+o[1]/scale)+') scale('+(1/scale)+')';});
   pins.select('.landmark-spoke').attr('display',item=>offsets.has(item.id)?null:'none').attr('x2',item=>-(offsets.get(item.id)?.[0]||0)).attr('y2',item=>-(offsets.get(item.id)?.[1]||0));
  }
  const zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([settings.minZoom,settings.maxZoom]).constrain(t=>settings.constrain(d3,t)).clickDistance(4).on('zoom',event=>{const t=settings.constrain(d3,event.transform);svg.property('__zoom',t);group.attr('transform',t);arrange(t.k);});
  svg.call(zoom).on('dblclick.zoom',null).call(zoom.transform,d3.zoomIdentity);
  return {paint(){const g=model(),visible=new Set(pool().map(c=>c.id)),current=selected();pins.attr('display',item=>visible.has(item.id)?null:'none').attr('tabindex',item=>visible.has(item.id)?0:-1).attr('aria-label',item=>g.answers[item.id]||item.id===current?.id&&style==='selfcheck'&&shown?item.name:'Unanswered landmark').classed('selected',item=>item.id===g.selected).classed('correct',item=>['correct','yes'].includes(g.answers[item.id])).classed('incorrect',item=>['revealed','no'].includes(g.answers[item.id]));pins.select('text').text(item=>item.id===current?.id&&(g.answers[item.id]||style==='selfcheck'&&shown)?item.name:'');pins.filter(item=>item.id===g.selected).raise();arrange(d3.zoomTransform(svg.node()).k);el('landmark-map-status').textContent=pool().length?(spreadCount?'Nearby pins spread apart · Lines show exact locations':'Select a marker · Drag to pan · Scroll to zoom'):'No landmarks match these filters.';},focus(item){if(!item)return;const scale=Math.max(3,d3.zoomTransform(svg.node()).k),p=projection(item.point);svg.call(zoom.transform,d3.zoomIdentity.translate(500-scale*p[0],300-scale*p[1]).scale(scale));},zoomBy:factor=>svg.call(zoom.scaleBy,factor),reset:()=>svg.call(zoom.transform,d3.zoomIdentity)};
 }
 async function open(){
  feedback='';render();
  if(!loading)loading=fetch('landmark-data.json?v=61').then(r=>{if(!r.ok)throw Error('Landmarks unavailable');return r.json();}).then(data=>{source=data.source;items=data.landmarks;ready=true;buildFilters();const d=window.GeominatorModes?.selfCheckData();for(const c of d?.catalog||[])countryNames.set(c.id,c.name);}).catch(error=>{loading=null;throw error;});
  try{await loading;if(!active())return;queue=[];shown=false;const g=model();if(!pool().some(c=>c.id===g.selected))next();else render();}
  catch{if(active()){feedback='Landmarks could not load. Reopen this mode to retry.';render();}}
 }
 function submit(event){
  event.preventDefault();if(!ready||style!=='type'||!selected())return;const result=model().check(el('landmark-input').value);if(result===null)return;feedback=result?'Correct!':'Not quite. Try again, or uncover the landmark.';render();if(result)el('landmark-next').focus({preventScroll:true});else el('landmark-input').select();
 }
 function rate(known){if(style!=='selfcheck'||!shown||!selected())return;if(model().rate(known)){feedback=known?'Pass.':'Fail.';render();el('landmark-next').focus({preventScroll:true});}}
 function tick(){if(!active())return;el('landmark-time').textContent=formatTime(currentModel()?.timer.elapsed()||0);}
 function showInfo(){
  showDialog('Landmarks',`<p>Identify monuments, buildings and natural places. Turn <strong>Map</strong> and <strong>Picture</strong> on together, or keep either as your only question cue. At least one stays on.</p><p>On the map, select a marker or use Random landmark. Type the name; accents and common English and French names are accepted. Wrong guesses allow retries. A correct answer or Uncover shows the name, photo, city or nearby locality, country and photo credit. Uncover completes the item without a point.</p><p>Self-check uses Reveal, then Pass or Fail. You can change your rating. Reveal alone does not count as a review. Tab picks another unfinished landmark. Reviewed items stay out of random picks until reset.</p><p>Progress and elapsed time are separate for Map only, Picture only and Map + picture, and for each play style. Choose All landmarks, Essential or Further discoveries. Collection, continent and type filters combine; progress is shared between these collection views. Fail and Uncovered counts open their item lists. Reset clears only the current cue combination and play style.</p><p>${ready?items.length+' curated landmarks: '+items.filter(c=>c.tier==='essential').length+' Essential and '+items.filter(c=>c.tier==='discovery').length+' Further discoveries.':'The collection loads when you open this mode.'} Photos are compressed, bundled WebP files; map-only prompts load their picture after revealing the answer. Picture prompts preload at most two upcoming photos after the current one loads.</p><details><summary>Collection and photo credits (contains answers)</summary><div id="landmark-credit-list"></div></details>`);
  const list=el('landmark-credit-list');
  for(const item of collectionItems()){const p=document.createElement('p'),name=document.createElement('strong'),original=document.createElement('a'),license=document.createElement('a');name.textContent=item.name;original.href=item.image.sourceUrl;original.textContent=item.image.author;license.href=item.image.licenseUrl||item.image.sourceUrl;license.textContent=item.image.license;for(const a of [original,license]){a.target='_blank';a.rel='noopener';}p.append(name,document.createTextNode(item.locality?' — '+(item.locality.relation==='near'?'Near ':'')+item.locality.name:''),document.createElement('br'),original,document.createTextNode(' · '),license,document.createTextNode(' · Resized to WebP.'));list.append(p);}
 }
 function handleKeydown(event){
  if(el('info-dialog').open||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.target.closest?.('.game-navigation,.mode-switch,select,button,a,summary'))return true;
  if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();if(!event.repeat)next();return true;}
  if(style==='type'&&ready&&selected()&&!model().answers[model().selected]&&event.key.length===1&&event.target!==el('landmark-input')&&!event.target.closest?.('input,textarea,[contenteditable="true"]')){event.preventDefault();const input=el('landmark-input');input.focus({preventScroll:true});input.setRangeText(event.key,input.selectionStart,input.selectionEnd,'end');}
  return true;
 }
 el('landmark-form').onsubmit=submit;
 el('landmark-cue-map').onclick=()=>setCues('map');el('landmark-cue-picture').onclick=()=>setCues('picture');
 el('landmark-style-type').onclick=()=>setStyle('type');el('landmark-style-selfcheck').onclick=()=>setStyle('selfcheck');
 for(const id of ['landmark-random','landmark-map-random','landmark-next'])el(id).onclick=next;
 el('landmark-uncover').onclick=()=>{if(!selected()||style!=='type')return;model().reveal();feedback='Landmark uncovered. No point awarded.';render();};
 el('landmark-retry').onclick=()=>{if(!selected()||style!=='type')return;model().unguess();shown=false;feedback='';el('landmark-input').value='';render();el('landmark-input').focus({preventScroll:true});};
 el('landmark-reveal').onclick=()=>{if(!selected()||style!=='selfcheck')return;shown=true;render();};
 el('landmark-pass').onclick=()=>rate(true);el('landmark-fail').onclick=()=>rate(false);el('landmark-revise').onclick=()=>{if(style==='selfcheck'&&model().revise()){feedback=model().answers[model().selected]==='yes'?'Pass.':'Fail.';render();}};
 el('landmark-reset').onclick=()=>{showDialog('Reset this landmark journey?','<p>This clears the full landmark journey for the current question cues and play style, including both Essential and Further discoveries.</p><div class="round-actions"><button id="landmark-confirm-reset" class="primary-button">Reset this journey</button><button id="landmark-cancel-reset" class="text-button">Keep playing</button></div>');el('landmark-cancel-reset').onclick=()=>el('info-dialog').close();el('landmark-confirm-reset').onclick=()=>{if(!ready)return;const Type=style==='selfcheck'?core.SelfCheckGame:core.WaterGame;models.set(sessionKey(),new Type(items));queue=[];shown=false;feedback='';next();el('info-dialog').close();};};
 for(const tier of ['all','essential','discovery'])el('landmark-collection-'+tier).onclick=()=>setFilter('tiers',tier==='all'?null:tier);
 el('landmark-all-regions').onclick=()=>setFilter('regions',null);el('landmark-all-kinds').onclick=()=>setFilter('kinds',null);
 for(const row of document.querySelectorAll('[data-landmark-kind]'))row.onclick=()=>toggleFilter('kinds',row.dataset.landmarkKind);
 el('landmark-zoom-in').onclick=()=>scene?.zoomBy(GeominatorMap.zoomStep);el('landmark-zoom-out').onclick=()=>scene?.zoomBy(1/GeominatorMap.zoomStep);el('landmark-map-fit').onclick=()=>scene?.focus(selected());el('landmark-map-world').onclick=()=>scene?.reset();el('landmark-collection-info').onclick=showInfo;el('landmark-photo-sources').onclick=showInfo;
 window.GeominatorFailures?.register('landmark-failed-count',()=>!ready?[]:collectionItems().filter(c=>style==='selfcheck'?model().answers[c.id]==='no':model().wrong.has(c.id)).map(c=>({id:c.id,name:c.name})));
 window.GeominatorFailures?.registerUncovered('landmark-uncovered-count',()=>!ready||style==='selfcheck'?[]:collectionItems().filter(c=>model().answers[c.id]==='revealed').map(c=>({id:c.id,name:c.name})));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});window.addEventListener('pagehide',pause);setInterval(tick,1000);
 window.GeominatorLandmarks={open,pause,sync:render,handleKeydown,showInfo,get ready(){return ready;},get cueKey(){return cueKey();},get style(){return style;}};
 if(active())open();
})();
