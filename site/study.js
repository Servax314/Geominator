(function(){
 'use strict';
 const el=id=>document.getElementById(id),KEY='geominator-study-v1',types=['seas','rivers','straits','lakes','gulfs'],kinds={seas:'Sea',rivers:'River',straits:'Strait',lakes:'Lake',gulfs:'Gulf'};
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
 let scene=null,selection=saved.selection||saved.selected?.map||saved.selected?.water||null;
 let enabled=new Set(Array.isArray(saved.enabledCategories)?saved.enabledCategories.filter(t=>types.includes(t)):types);
 const active=()=>window.GeominatorModes.activeGame==='study';
 function data(){const d=window.GeominatorModes.selfCheckData(),waters=window.GeominatorWater.catalog.filter(c=>(c.categories||[c.category]).some(t=>enabled.has(t)));return {...d,waters,items:[...d.catalog,...waters],waterFeatures:window.GeominatorWater.features};}
 function persist(){try{localStorage.setItem(KEY,JSON.stringify({selection,enabledCategories:[...enabled]}));}catch{}}
 function information(c){
  el('study-information').replaceChildren();el('study-details').hidden=!c;el('study-empty').hidden=!!c;el('study-name').textContent=c?.name||'';window.GeominatorCountryCollections?.affiliationBelow(el('study-name'),c);el('study-flag').hidden=!c?.capitals;el('study-note').textContent='';if(!c)return;
  if(c.capitals){if(window.GeominatorCountryCollections)window.GeominatorCountryCollections.renderFlag(el('study-flag'),c.flag);else el('study-flag').textContent=c.flag;el('study-flag').setAttribute('aria-label',c.name+' flag');el('study-kind').textContent=c.region;const heading=document.createElement('p');heading.className='eyebrow';heading.textContent=c.capitals.length>1?'CAPITALS / CENTRES':'CAPITAL / CENTRE';const list=document.createElement('ul');list.className='correction-list';for(const cap of c.capitals){const li=document.createElement('li');GeominatorPronunciation.render(li,[cap.name]);list.append(li);}if(!c.capitals.length){const li=document.createElement('li');li.textContent='No capital / centre question is included for this area.';list.append(li);}el('study-information').append(heading,list);el('study-note').textContent=[c.flagNote,c.note].filter(Boolean).join(' ');}
  else{el('study-kind').textContent=(c.categories||[c.category]).map(t=>kinds[t]).join(' · ');el('study-note').textContent=c.outlineNote||'';}
 }
 function createMap(d){
  const settings=GeominatorMap,svg=d3.select('#study-map');svg.selectAll('*').remove();svg.on('.zoom',null);
  const projection=d3.geoEquirectangular().scale(1000/(2*Math.PI)).translate([500,300]),path=settings.cachedPath(d3,projection),group=svg.append('g'),maritime=[];
  const activate=(event,f)=>{event.stopPropagation();select(f.properties.id,{focus:false});};
  const key=(event,f)=>{if(['Enter',' '].includes(event.key)){event.preventDefault();activate(event,f);}};
  function interactive(selection){return selection.attr('role','button').attr('tabindex',-1).attr('aria-label',f=>f.properties?.name||f.name).on('click',activate).on('keydown',key).append('title').text(f=>f.properties?.name||f.name);}
  const waters=d.waterFeatures,areas=waters.filter(f=>f.geometry.type!=='MultiLineString'&&f.geometry.type!=='LineString').slice().sort((a,b)=>d3.geoArea(b)-d3.geoArea(a)),rivers=waters.filter(f=>['MultiLineString','LineString'].includes(f.geometry.type));
  const riverPath=(f,lake)=>{const lines=f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates;return path({type:'MultiLineString',coordinates:lines.filter((line,i)=>(f.properties.lakeConnectorIndexes||[]).includes(i)===lake)});};
  for(const copy of settings.copies){
   const world=group.append('g').attr('transform',`translate(${copy*1000},0)`);
   world.append('path').datum(d3.geoGraticule().step([20,20])()).attr('class','graticule').attr('d',path);
   if(window.GeominatorMaritime)maritime.push(window.GeominatorMaritime.mount(world,path,{select:id=>select(id,{focus:false}),canSelect:()=>active()}));
   interactive(world.append('g').selectAll('path').data(areas.filter(f=>f.properties.category!=='lakes')).join('path').attr('class','water-area study-water study-item').attr('d',path));
   world.append('g').selectAll('path').data(d.background).join('path').attr('class','territory').attr('d',path);
   const land=world.append('g').selectAll('path').data(d.features).join('path').attr('class',f=>'mode-country study-country study-item'+(settings.isIsland(f)?' island-land':'')).attr('d',path);
   interactive(land);
   interactive(world.append('g').selectAll('circle').data(d.features.filter(f=>f.properties.small&&!settings.isIsland(f))).join('circle').attr('class','selfcheck-microstate study-country study-item study-dot').attr('cx',f=>projection(f.properties.point)[0]).attr('cy',f=>projection(f.properties.point)[1]).attr('r',4));
    interactive(world.append('g').selectAll('path').data(areas.filter(f=>f.properties.category==='lakes')).join('path').attr('class','water-area water-lake study-water study-item').attr('d',path));
    for(const lake of [false,true])world.append('g').selectAll('path').data(rivers).join('path').attr('class','water-course study-water'+(lake?' water-lake-connector':'')).attr('d',f=>riverPath(f,lake));
    interactive(world.append('g').selectAll('path').data(rivers).join('path').attr('class','water-hit study-water study-item').attr('d',path));
    const markers=world.append('g').selectAll('g').data(waters).join('g').attr('class','water-marker study-water study-item study-water-marker');interactive(markers);markers.append('circle').attr('class','water-ring').attr('r',10);markers.append('circle').attr('class','water-dot').attr('r',4);markers.append('text').attr('class','water-label').attr('dy','-1em').attr('text-anchor','middle');
   world.append('text').attr('class','mode-map-label study-selected-label').attr('text-anchor','middle').style('pointer-events','none');
  }
  const zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([1,20]).constrain(t=>settings.constrain(d3,t)).clickDistance(4).on('zoom',event=>{
   const t=settings.constrain(d3,event.transform);svg.property('__zoom',t);group.attr('transform',t);
   group.selectAll('.island-land').attr('d',f=>settings.landPath(d3,f,projection,t.k));group.selectAll('.study-dot').attr('r',4/t.k);
   group.selectAll('.study-water-marker').attr('transform',f=>`translate(${projection(f.point||f.properties.point)}) scale(${1/t.k})`);
   group.selectAll('.study-selected-label').attr('dy',-12/t.k).style('font-size',12/t.k+'px').style('stroke-width',3/t.k+'px');
  });svg.call(zoom).on('dblclick.zoom',null);svg.call(zoom.transform,d3.zoomIdentity);
  return {paint(current,c){
   const waterIds=new Set(current.waters.map(c=>c.id));
   group.selectAll('.study-country').classed('selected',f=>f.properties.id===c?.id);
   group.selectAll('.study-water').style('display',f=>waterIds.has(f.properties.id)?null:'none').classed('selected',f=>f.properties.id===c?.id);
   group.selectAll('.study-water-marker text').text(f=>f.properties.id===c?.id?f.properties.name:'');
   for(const layer of maritime)layer.paint({selectedId:c?.capitals?c.id:null,labels:new Set(current.catalog.map(c=>c.id))});
   const label=group.selectAll('.study-selected-label');if(c?.capitals){const pt=projection(c.point);label.attr('x',pt[0]).attr('y',pt[1]).text(c.name);}else label.text('');
  },focus(c){if(!c)return;const f=c.capitals?d.features.find(f=>f.properties.id===c.id):waters.find(f=>f.properties.id===c.id);svg.call(zoom.transform,settings.focus(d3,f,projection,path,d3.zoomTransform(svg.node()),{point:c.point}));},zoomBy:factor=>svg.call(zoom.scaleBy,factor),reset:()=>svg.call(zoom.transform,d3.zoomIdentity)};
 }
 function sync(){
  el('study-workspace').hidden=!active();if(!active())return;
  const d=data();el('study-eyebrow').textContent='STUDY / EXPLORE';el('study-map-title').textContent='COUNTRIES & WATER';if(!d.ready){el('study-empty').textContent='Loading the map…';return;}
  el('mode-load-status').hidden=true;
  for(const button of document.querySelectorAll('[data-study-category]')){const type=button.dataset.studyCategory;button.setAttribute('aria-pressed',String(enabled.has(type)));button.querySelector('.continent-count').textContent=window.GeominatorWater.catalog.filter(c=>(c.categories||[c.category]).includes(type)).length;}
  if(!d.items.some(c=>c.id===selection))selection=null;
  const c=d.items.find(c=>c.id===selection),picker=el('study-picker');picker.replaceChildren();const blank=document.createElement('option');blank.value='';blank.textContent='Choose a country or water feature…';picker.append(blank);
  for(const item of d.items.slice().sort((a,b)=>a.name.localeCompare(b.name))){const option=document.createElement('option');option.value=item.id;option.textContent=item.name;picker.append(option);}picker.value=selection||'';
  el('study-empty').textContent='Click a country or enabled water feature to see its information.';el('study-random').disabled=!d.items.length;el('study-fit').disabled=!c;el('study-map-status').textContent=d.catalog.length+' countries / areas · '+d.waters.length+' water features'+(c?' · '+c.name:'');
  if(!scene)scene=createMap(d);scene.paint(d,c);information(c);persist();
 }
 function select(id,{focus=true}={}){if(!active())return;const d=data(),c=d.items.find(c=>c.id===id);if(!c)return;selection=id;sync();if(focus)scene.focus(c);}
 function random(){const d=data(),items=d.items.filter(c=>c.id!==selection);if(items.length)select(items[randomIndex(items.length)].id);}
 function handleKeydown(event){if(!active())return false;if(el('info-dialog').open||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.target.closest?.('.game-navigation,.mode-switch,select,input,textarea'))return true;if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();if(!event.repeat)random();}return true;}
 for(const button of document.querySelectorAll('[data-study-category]'))button.onclick=()=>{const t=button.dataset.studyCategory;if(enabled.has(t))enabled.delete(t);else enabled.add(t);sync();};
 el('study-water-all').onclick=()=>{enabled=new Set(types);sync();};el('study-water-none').onclick=()=>{enabled.clear();sync();};
 el('study-picker').onchange=()=>{if(el('study-picker').value)select(el('study-picker').value);else{selection=null;sync();}};el('study-random').onclick=random;
 el('study-zoom-in').onclick=()=>scene?.zoomBy(GeominatorMap.zoomStep);el('study-zoom-out').onclick=()=>scene?.zoomBy(1/GeominatorMap.zoomStep);el('study-world').onclick=()=>scene?.reset();el('study-fit').onclick=()=>scene?.focus(data().items.find(c=>c.id===selection));
 window.GeominatorStudy={changeCountryCollection(){scene=null;d3.select('#study-map').selectAll('*').remove();},get active(){return active();},sync,select,handleKeydown,showInfo:()=>showDialog('Study the world','<p>Click any country to see its flag, name and all listed capitals. Toggle seas, rivers, straits, lakes and gulfs independently. Maritime zones above the map toggles EEZ guides, using the same saved setting as the other maps. Water features show their name, type and available outline notes. Countries stay selectable when all Water layers are off.</p><p>Use the picker for tiny or overlapping items. Your Study layers and selection are saved separately from quiz settings and scores. Quiz clocks pause while studying.</p>')};
 if(active())sync();
})();
