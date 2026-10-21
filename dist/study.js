(function(){
 'use strict';
 const el=id=>document.getElementById(id),KEY='geominator-study-v1',titles={map:'Countries',flags:'Flags',shapes:'Country shapes',borders:'Borders & waters',capitals:'Capitals',water:'Water'},kinds={seas:'Sea',rivers:'River',straits:'Strait',lakes:'Lake',gulfs:'Gulf'};
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
 let active=false,scene=null,selected={...(saved.selected||{})};
 const waterCard=document.querySelector('.water-categories');
 function data(){const d=window.GeominatorModes.selfCheckData(),water=d.game==='water';return {...d,water,all:water?window.GeominatorWater.catalog:d.catalog,items:water?window.GeominatorWater.candidates:d.pool,waterFeatures:water?window.GeominatorWater.features:d.waterFeatures};}
 function persist(){try{localStorage.setItem(KEY,JSON.stringify({active,selected}));}catch{}}
 function move(node,parent){if(node.parentNode!==parent)parent.append(node);}
 function filters(d){
  for(const id of ['shared-continent-card','shared-category-card'])move(el(id),el(d.water?'country-sidebar':'study-sidebar'));
  move(waterCard,el(d.water?'study-sidebar':'water-sidebar'));
  if(d.water){
   for(const row of waterCard.querySelectorAll('[data-water-category]')){const type=row.dataset.waterCategory,count=d.all.filter(c=>(c.categories||[c.category]).includes(type)).length;row.setAttribute('aria-pressed',String(window.GeominatorWater.enabledCategories.includes(type)));row.querySelector('.continent-count').textContent=count+' items';row.querySelector('.continent-fill').style.width=window.GeominatorWater.enabledCategories.includes(type)?'100%':'0%';}
   el('water-scope').textContent=d.items.length+' items available to study. Toggle categories to explore.';return;
  }
  el('all-continents').setAttribute('aria-pressed',String(!d.filters.continent));el('all-categories').setAttribute('aria-pressed',String(!d.filters.category));
  for(const row of document.querySelectorAll('[data-continent],[data-category]')){const type=row.dataset.continent?'continent':'category',value=row.dataset.continent||row.dataset.category,count=d.all.filter(c=>type==='continent'?c.region===value:categoryIds.get(value).has(c.id)).length;row.setAttribute('aria-pressed',String(d.filters[type]===value));row.querySelector('.continent-count').textContent=count+' items';row.querySelector('.continent-fill').style.width=d.filters[type]===value?'100%':'0%';}
  el('continent-scope').textContent=el('category-scope').textContent='Study: '+d.items.length+' countries available. Filters combine.';
 }
 function section(label,names){
  const heading=document.createElement('p');heading.className='eyebrow';heading.textContent=label;el('study-information').append(heading);
  const list=document.createElement('ul');list.className='correction-list';for(const name of names){const li=document.createElement('li');li.textContent=name;list.append(li);}el('study-information').append(list);
 }
 function information(d,c){
  el('study-information').replaceChildren();el('study-details').hidden=!c;el('study-empty').hidden=!!c;
  el('study-empty').textContent=d.items.length?'Tap an item on the map or choose it above.':'No items match these filters. Change a filter to continue.';
  el('study-name').textContent=c?.name||'';el('study-flag').hidden=d.water||!c;el('study-outline').toggleAttribute('hidden',d.game!=='shapes'||!c);
  if(!c)return;
  if(d.water){
   el('study-kind').textContent=(c.categories||[c.category]).map(type=>kinds[type]||type).join(' · ');
   el('study-note').textContent=c.outlineNote||'';
   if(c.category==='rivers')section('READING THE MAP',['Solid line: main river course. Dashed stretches: lake or reservoir connectors.']);
   return;
  }
  el('study-flag').textContent=c.flag;el('study-flag').setAttribute('aria-label',c.name+' flag');el('study-kind').textContent=c.region;
  const capitalNames=c.capitals.map(cap=>cap.name),neighbours=c.borders.map(id=>d.catalog.find(item=>item.id===id)?.name).filter(Boolean).sort((a,b)=>a.localeCompare(b)),waters=(c.coastalWaters||[]).map(id=>d.borderWaters.find(item=>item.id===id)?.name).filter(Boolean).sort((a,b)=>a.localeCompare(b));
  if(d.game==='borders'){section('LAND NEIGHBOURS',neighbours.length?neighbours:['No international land neighbours']);section('COASTAL WATERS IN THIS COLLECTION',waters.length?waters:['None listed']);section(capitalNames.length>1?'CAPITALS':'CAPITAL',capitalNames);}
  else{section(capitalNames.length>1?'CAPITALS':'CAPITAL',capitalNames);section('LAND NEIGHBOURS',neighbours.length?neighbours:['No international land neighbours']);if(waters.length)section('COASTAL WATERS IN THIS COLLECTION',waters);}
  el('study-note').textContent=[c.note,c.outlineNote].filter(Boolean).join(' ');
  if(d.game==='shapes'){
   const f=d.features.find(f=>f.properties.id===c.id),svg=d3.select('#study-outline'),projection=d3.geoMercator().rotate([-c.point[0],0]).fitExtent([[10,10],[250,140]],f);svg.selectAll('*').remove();svg.append('path').datum(f).attr('class','country-silhouette').attr('d',d3.geoPath(projection));el('study-outline').setAttribute('aria-label',c.name+' outline');
  }
 }
 function createMap(d){
  const settings=GeominatorMap,svg=d3.select('#study-map');svg.selectAll('*').remove();svg.on('.zoom',null);
  const projection=d3.geoEquirectangular().scale(1000/(2*Math.PI)).translate([500,300]),path=settings.cachedPath(d3,projection),group=svg.append('g'),maritime=[];
  const activate=(event,f)=>{event.stopPropagation();select(f.properties?.id||f.id,{focus:false});};
  const key=(event,f)=>{if(['Enter',' '].includes(event.key)){event.preventDefault();activate(event,f);}};
  function interactive(selection){return selection.attr('role','button').attr('tabindex',-1).attr('aria-label',f=>f.properties?.name||f.name).on('click',activate).on('keydown',key).append('title').text(f=>f.properties?.name||f.name);}
  const waters=d.water?d.waterFeatures:[],areas=waters.filter(f=>f.geometry.type!=='MultiLineString'&&f.geometry.type!=='LineString').slice().sort((a,b)=>d3.geoArea(b)-d3.geoArea(a)),rivers=waters.filter(f=>['MultiLineString','LineString'].includes(f.geometry.type));
  const riverPath=(f,lake)=>{const lines=f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates;return path({type:'MultiLineString',coordinates:lines.filter((line,i)=>(f.properties.lakeConnectorIndexes||[]).includes(i)===lake)});};
  for(const copy of settings.copies){
   const world=group.append('g').attr('transform',`translate(${copy*1000},0)`);
   world.append('path').datum(d3.geoGraticule().step([20,20])()).attr('class','graticule').attr('d',path);
   if(window.GeominatorMaritime)maritime.push(window.GeominatorMaritime.mount(world,path,{select:d.water?null:id=>select(id,{focus:false}),canSelect:()=>{const current=data();return active&&!current.water;}}));
   if(d.water)interactive(world.append('g').selectAll('path').data(areas.filter(f=>f.properties.category!=='lakes')).join('path').attr('class','water-area study-water study-item').attr('d',path));
   if(!d.water)world.append('g').selectAll('path').data(d.waterFeatures).join('path').attr('class','border-water guess-correct study-coast').attr('d',path).style('pointer-events','none');
   world.append('g').selectAll('path').data(d.background).join('path').attr('class','territory').attr('d',path);
   const land=world.append('g').selectAll('path').data(d.features).join('path').attr('class',f=>(d.water?'water-land':'mode-country study-country study-item')+(settings.isIsland(f)?' island-land':'')).attr('d',path);
   if(!d.water){
    interactive(land);
    interactive(world.append('g').selectAll('circle').data(d.features.filter(f=>f.properties.small&&!settings.isIsland(f))).join('circle').attr('class','selfcheck-microstate study-country study-item study-dot').attr('cx',f=>projection(f.properties.point)[0]).attr('cy',f=>projection(f.properties.point)[1]).attr('r',4));
    const capitals=d.catalog.flatMap(c=>c.capitals.map(cap=>({...cap,id:c.id})));
    const pins=world.append('g').selectAll('g').data(capitals).join('g').attr('class','study-capital study-item').attr('transform',cap=>`translate(${projection(cap.point)})`);interactive(pins);pins.append('circle').attr('r',4);pins.append('text').attr('class','mode-map-label').attr('dy','-0.7em').attr('text-anchor','middle').text(cap=>cap.name);
   }else{
    interactive(world.append('g').selectAll('path').data(areas.filter(f=>f.properties.category==='lakes')).join('path').attr('class','water-area water-lake study-water study-item').attr('d',path));
    for(const lake of [false,true])world.append('g').selectAll('path').data(rivers).join('path').attr('class','water-course study-water'+(lake?' water-lake-connector':'')).attr('d',f=>riverPath(f,lake));
    interactive(world.append('g').selectAll('path').data(rivers).join('path').attr('class','water-hit study-water study-item').attr('d',path));
    const markers=world.append('g').selectAll('g').data(waters).join('g').attr('class','water-marker study-water study-item study-water-marker');interactive(markers);markers.append('circle').attr('class','water-ring').attr('r',10);markers.append('circle').attr('class','water-dot').attr('r',4);markers.append('text').attr('class','water-label').attr('dy','-1em').attr('text-anchor','middle');
   }
   world.append('text').attr('class','mode-map-label study-selected-label').attr('text-anchor','middle').style('pointer-events','none');
  }
  const zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([1,20]).constrain(t=>settings.constrain(d3,t)).clickDistance(4).on('zoom',event=>{
   const t=settings.constrain(d3,event.transform);svg.property('__zoom',t);group.attr('transform',t);
   group.selectAll('.island-land').attr('d',f=>settings.landPath(d3,f,projection,t.k));group.selectAll('.study-dot').attr('r',4/t.k);
   group.selectAll('.study-capital,.study-water-marker').attr('transform',f=>`translate(${projection(f.point||f.properties.point)}) scale(${1/t.k})`);
   group.selectAll('.study-selected-label').attr('dy',-12/t.k).style('font-size',12/t.k+'px').style('stroke-width',3/t.k+'px');
  });svg.call(zoom).on('dblclick.zoom',null);svg.call(zoom.transform,d3.zoomIdentity);
  return {water:d.water,paint(current,c){
   const ids=new Set(current.items.map(c=>c.id)),neighbours=new Set(c&&!current.water&&['borders','shapes'].includes(current.game)?c.borders:[]),coasts=new Set(c&&current.game==='borders'?c.coastalWaters:[]);
   group.selectAll('.study-country').classed('study-disabled',f=>!ids.has(f.properties.id)).classed('selected',f=>f.properties.id===c?.id).classed('neighbour',f=>neighbours.has(f.properties.id));
   group.selectAll('.study-water').style('display',f=>ids.has(f.properties.id)?null:'none').classed('selected',f=>f.properties.id===c?.id);
   group.selectAll('.study-water-marker text').text(f=>f.properties.id===c?.id?f.properties.name:'');
   group.selectAll('.study-capital').style('display',cap=>current.game==='capitals'&&ids.has(cap.id)?null:'none').classed('selected',cap=>cap.id===c?.id);group.selectAll('.study-capital text').style('display',cap=>cap.id===c?.id?null:'none');
   group.selectAll('.study-coast').style('display',f=>coasts.has(f.properties.id)?null:'none');
   for(const layer of maritime)layer.paint({selectedId:current.water?null:c?.id,labels:new Set(current.items.map(c=>c.id))});
   const label=group.selectAll('.study-selected-label');if(c&&!current.water){const p=projection(c.point);label.attr('x',p[0]).attr('y',p[1]).text(c.name);}else label.text('');
  },focus(c){if(!c)return;const f=d.water?waters.find(f=>f.properties.id===c.id):d.features.find(f=>f.properties.id===c.id);svg.call(zoom.transform,settings.focus(d3,f,projection,path,d3.zoomTransform(svg.node()),{point:c.point}));},zoomBy:factor=>svg.call(zoom.scaleBy,factor),reset:()=>svg.call(zoom.transform,d3.zoomIdentity)};
 }
 function sync(){
  el('style-study').setAttribute('aria-pressed',String(active));el('study-workspace').hidden=!active;if(!active)return;
  el('style-type').setAttribute('aria-pressed','false');el('style-selfcheck').setAttribute('aria-pressed','false');
  for(const id of ['country-workspace','border-workspace','shape-workspace','capital-workspace','water-workspace','selfcheck-workspace'])el(id).hidden=true;
  const d=data();el('study-eyebrow').textContent=titles[d.game].toUpperCase()+' / STUDY';el('study-map-title').textContent=titles[d.game].toUpperCase()+' TO EXPLORE';
  if(!d.ready){el('study-empty').textContent='Loading your collection…';return;}
  el('mode-load-status').hidden=true;filters(d);
  if(!d.items.some(c=>c.id===selected[d.game]))selected[d.game]=null;
  const c=d.items.find(c=>c.id===selected[d.game]);
  const picker=el('study-picker');picker.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent=d.items.length?'Choose an item…':'No items match';picker.append(empty);
  for(const item of d.items.slice().sort((a,b)=>a.name.localeCompare(b.name))){const option=document.createElement('option');option.value=item.id;option.textContent=item.name;picker.append(option);}picker.value=c?.id||'';
  picker.disabled=!d.items.length;el('study-random').disabled=!d.items.length;el('study-fit').disabled=!c;el('study-map-status').textContent=d.items.length+' items to explore'+(c?' · '+c.name:'');
  if(!scene||scene.water!==d.water)scene=createMap(d);scene.paint(d,c);information(d,c);persist();
 }
 function select(id,{focus=true}={}){if(!active)return;const d=data();const c=d.items.find(c=>c.id===id);if(!c)return;selected[d.game]=id;sync();if(focus)scene.focus(c);}
 function random(){if(!active)return;const d=data();let items=d.items;if(items.length>1)items=items.filter(c=>c.id!==selected[d.game]);if(items.length)select(items[randomIndex(items.length)].id);}
 function setActive(value){
  if(active===value)return;
  if(value)window.GeominatorSelfCheck.setActive(false);
  active=value;if(active)window.GeominatorModes.pausePractice();persist();
  if(!active){el('style-type').setAttribute('aria-pressed',String(!window.GeominatorSelfCheck.active));el('style-selfcheck').setAttribute('aria-pressed',String(window.GeominatorSelfCheck.active));move(waterCard,el('water-sidebar'));el('study-workspace').hidden=true;el('style-study').setAttribute('aria-pressed','false');}
  window.GeominatorModes.restoreLayout();
 }
 function handleKeydown(event){
  if(!active)return false;if(el('info-dialog').open||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.target.closest?.('.game-navigation,.mode-switch,select,input,textarea,.practice-style'))return true;
  if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();if(!event.repeat)random();}return true;
 }
 const typeClick=el('style-type').onclick,selfClick=el('style-selfcheck').onclick;
 el('style-type').onclick=()=>{setActive(false);typeClick();};el('style-selfcheck').onclick=()=>{setActive(false);selfClick();};el('style-study').onclick=()=>setActive(true);
 el('study-picker').onchange=()=>{if(el('study-picker').value)select(el('study-picker').value);};el('study-random').onclick=random;
 el('study-zoom-in').onclick=()=>scene?.zoomBy(GeominatorMap.zoomStep);el('study-zoom-out').onclick=()=>scene?.zoomBy(1/GeominatorMap.zoomStep);el('study-world').onclick=()=>scene?.reset();el('study-fit').onclick=()=>{const d=data();scene?.focus(d.items.find(c=>c.id===selected[d.game]));};
 window.GeominatorStudy={get active(){return active;},sync,select,handleKeydown,showInfo:()=>showDialog('Study the map','<p>Select any available map item or use the item picker to see its name and information. Countries show their flag, capitals and neighbours; Country shapes also shows an isolated silhouette. Capitals shows selectable capital locations. Water shows seas, rivers, straits, lakes and gulfs with their available outline notes.</p><p>Your existing filters control the items available to explore. Tab or Random item selects another item, including items already visited. Study remembers your selections separately, pauses quiz clocks and never submits answers, reveals quiz items, awards points or changes Self-check ratings. Switch play style whenever you are ready to practise.</p>')};
 if(saved.active)setActive(true);
})();
