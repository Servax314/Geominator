(function(){
 'use strict';
 const el=id=>document.getElementById(id),KEY='geominator-study-v1';
 const modes={countries:'Countries',flags:'Flags',cities:'Cities',water:'Water',province:'Province',landmarks:'Landmarks'};
 const types=['seas','rivers','straits','lakes','gulfs'],kinds={seas:'Sea',rivers:'River',straits:'Strait',lakes:'Lake',gulfs:'Gulf'};
 const regions=['Africa','Asia','Europe','North America','South America','Oceania','Antarctica'],supported=['USA','FRA'];
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
 let mode=modes[saved.mode]?saved.mode:'countries',countryId=saved.countryId||'',continent=regions.includes(saved.continent)?saved.continent:'',cityCollection=saved.cityCollection==='extended'?'extended':'capitals';
 const provinces=window.GeominatorProvinces;
 let division=saved.division==='regions'?'regions':'departments',region=saved.region||'';
 const hiddenFields=new Set(Array.isArray(saved.hiddenFields)?saved.hiddenFields:[]);
 const provinceInfo=()=>provinces.division(countryId,division);
 const filterDepartments=()=>mode==='province'&&countryId==='FRA'&&division==='departments';
 let selection=saved.selection||saved.selected?.map||null,enabled=new Set(Array.isArray(saved.enabledCategories)?saved.enabledCategories.filter(t=>types.includes(t)):types);
 let scene=null,sceneKey='',pickerKey='',countryKey='',scopeKey='',provinceWorld=false;const assets=new Map();
 const active=()=>window.GeominatorModes.activeGame==='study';
 const allowBlankCity=()=>mode==='cities'&&cityCollection==='extended'&&countryId!=='';
 const value=key=>assets.get(key)?.value;
 function load(key,url){
  if(assets.has(key))return;const record={state:'loading'};assets.set(key,record);
  fetch(url).then(r=>{if(!r.ok)throw Error('Study collection unavailable');return r.json();}).then(data=>{record.state='ready';record.value=data;if(active())sync();}).catch(()=>{record.state='failed';if(active())sync();});
 }
 function required(){
  if(mode==='water'){load('water','study-water-countries.json?v=64');return ['water'];}
  if(mode==='landmarks'){load('landmarks','landmark-data.json?v=61');return ['landmarks'];}
  if(mode==='province'){
   const files=provinces.files(provinceInfo());
   for(const file of files)load(file,'provinces/'+file+'.json?v=53');
   return files;
  }
  return [];
 }
 function countries(){return window.GeominatorModes.selfCheckData().catalog;}
 function allowed(c){return (!countryId||c.id===countryId)&&(!continent||c.region===continent);}
 function provinceAvailable(){return countries().some(c=>supported.includes(c.id)&&allowed(c));}
 function data(){
  const d=window.GeominatorModes.selfCheckData(),countryMap=new Map(d.catalog.map(c=>[c.id,c]));let all=[];
  if(['countries','flags'].includes(mode))all=d.catalog.map(c=>({...c,studyType:mode,countryIds:[c.id]}));
  if(mode==='cities')all=d.cityTargets.filter(c=>cityCollection==='extended'||c.isCapital).map(c=>({...c,studyType:mode,countryIds:[c.countryId]}));
  if(mode==='water')all=window.GeominatorWater.catalog.map(c=>({...c,studyType:mode,countryIds:value('water')?.countriesByWater[c.id]||[]}));
  if(mode==='landmarks')all=(value('landmarks')?.landmarks||[]).map(c=>({...c,studyType:mode}));
  if(mode==='province'){
   const features=provinces.collection(provinceInfo(),value);
   all=features.filter(f=>!filterDepartments()||!region||f.properties.region?.id===region).map(f=>{
    const p=f.properties,name=p.name+(p.code&&!hiddenFields.has('number')?' ('+p.code+')':'');
    return {...p,name,studyType:mode,countryId,countryIds:[countryId],feature:f};
   });
  }
  const items=all.filter(c=>(!countryId||c.countryIds.includes(countryId))&&(!continent||(mode==='landmarks'?c.region===continent:c.countryIds.some(id=>countryMap.get(id)?.region===continent)))&&(mode!=='water'||(c.categories||[c.category]).some(t=>enabled.has(t)))).sort((a,b)=>a.name.localeCompare(b.name));
  return {...d,countryMap,allItems:all,items,waterFeatures:window.GeominatorWater.features};
 }
 function persist(){try{localStorage.setItem(KEY,JSON.stringify({mode,countryId,continent,cityCollection,division,region,hiddenFields:[...hiddenFields],selection,enabledCategories:[...enabled]}));}catch{}}
 function options(select,items,blank){select.replaceChildren();if(blank){const o=document.createElement('option');o.value='';o.textContent=blank;select.append(o);}for(const item of items){const o=document.createElement('option');o.value=item.id;o.textContent=item.name;select.append(o);}}
 function controls(){
  const list=countries();if(countryId&&!list.some(c=>c.id===countryId&&(!continent||c.region===continent)))countryId='';
  if(mode==='province'){const supportedCountry=list.find(c=>supported.includes(c.id)&&allowed(c));if(!supportedCountry)mode='countries';else if(!countryId)countryId=supportedCountry.id;}
  const key=list.map(c=>c.id).join(',')+':'+continent;if(countryKey!==key){options(el('study-country'),list.filter(c=>!continent||c.region===continent).slice().sort((a,b)=>a.name.localeCompare(b.name)),'All countries');countryKey=key;}
  el('study-country').value=countryId;el('study-continent').value=continent;el('study-city-collection').value=cityCollection;
  el('study-workspace').dataset.studyKind=mode;el('mobile-map-layers').hidden=true;el('study-city-options').hidden=mode!=='cities';el('study-water-card').hidden=mode!=='water';
  el('study-division-field').hidden=mode!=='province'||countryId!=='FRA';
  el('study-division').value=division;
  el('study-region-field').hidden=!filterDepartments();
  if(filterDepartments()){
   const regions=value('FRA-regions');
   if(regions&&region&&!regions.features.some(f=>f.id===region))region='';
   provinces.regionOptions(el('study-region'),regions,region);
  }
  const available=provinceAvailable();for(const b of document.querySelectorAll('[data-study-mode]')){b.setAttribute('aria-pressed',String(b.dataset.studyMode===mode));b.disabled=b.dataset.studyMode==='province'&&!available;}
  el('study-province-note').hidden=available;el('study-province-note').textContent='Province is available for France and the United States.';
  for(const b of document.querySelectorAll('[data-study-category]')){const t=b.dataset.studyCategory;b.setAttribute('aria-pressed',String(enabled.has(t)));b.querySelector('.continent-count').textContent=window.GeominatorWater.catalog.filter(c=>(c.categories||[c.category]).includes(t)).length;}
 }
 function provinceDetails(c){
  const fields=[];
  if(c.code)fields.push(['number','Number',c.code],['region','Région',c.region.name]);
  if(c.abbreviation)fields.push(['abbreviation','Abbreviation',c.abbreviation]);
  fields.push(['capital',c.code?'Préfecture':'Capital',c.capitals[0].name]);
  for(const [id,title,text] of fields){
   const hidden=hiddenFields.has(id),row=document.createElement('div'),label=document.createElement('span');
   const button=document.createElement('button'),value=document.createElement('strong');
   row.className='study-attribute';label.textContent=title;
   button.type='button';button.textContent=hidden?'Show':'Hide';button.dataset.attribute=id;
   button.setAttribute('aria-label',button.textContent+' '+title);
   button.onclick=()=>{
    if(hidden)hiddenFields.delete(id);else hiddenFields.add(id);
    sync();el('study-information').querySelector('[data-attribute="'+id+'"]').focus({preventScroll:true});
   };
   if(!hidden)value.textContent=text;
   row.append(label,button,value);el('study-information').append(row);
  }
 }
 function information(c,d){
  el('study-information').replaceChildren();el('study-details').hidden=!c;el('study-empty').hidden=!!c;el('study-name').textContent=c?.name||'';el('study-note').textContent='';el('study-kind').textContent='';
  const country=c&&d.countryMap.get(c.countryId||c.countryIds[0]),flag=el('study-flag');flag.hidden=!c||!['countries','flags'].includes(mode);
  const photo=el('study-photo'),img=el('study-picture');photo.hidden=!c||mode!=='landmarks';
  if(photo.hidden){img.removeAttribute('src');img.alt='';}else{const src=c.image.src+'?v='+c.image.version;if(img.getAttribute('src')!==src)img.src=src;img.alt=c.name;const author=el('study-photo-author'),license=el('study-photo-license');author.href=c.image.sourceUrl;author.textContent='Photo: '+c.image.author;license.href=c.image.licenseUrl||c.image.sourceUrl;license.textContent=c.image.license;}
  if(!c)return;
  const capitals=(caps,label)=>{const heading=document.createElement('p');heading.className='eyebrow';heading.textContent=label;const list=document.createElement('ul');list.className='correction-list';for(const cap of caps){const li=document.createElement('li');GeominatorPronunciation.render(li,[cap.name]);list.append(li);}if(!caps.length){const li=document.createElement('li');li.textContent='No capital / centre is included for this area.';list.append(li);}el('study-information').append(heading,list);};
  if(['countries','flags'].includes(mode)){
   if(window.GeominatorCountryCollections)window.GeominatorCountryCollections.renderFlag(flag,c.flag);else flag.textContent=c.flag;flag.setAttribute('aria-label',c.name+' flag');
   window.GeominatorCountryCollections?.affiliationBelow(el('study-name'),c);el('study-kind').textContent=c.region;capitals(c.capitals,c.capitals.length>1?'CAPITALS / CENTRES':'CAPITAL / CENTRE');el('study-note').textContent=[c.flagNote,c.note].filter(Boolean).join(' ');
  }else if(mode==='cities'){
   GeominatorPronunciation.render(el('study-name'),[c.name]);el('study-kind').textContent=(c.isCapital?'Capital / centre':'Major city')+' · '+country.name;el('study-note').textContent=c.isCapital?country.note||'':'';
  }else if(mode==='province'){
   el('study-kind').textContent=c.type+' · '+country.name;provinceDetails(c);
  }else if(mode==='water'){
   el('study-kind').textContent=(c.categories||[c.category]).map(t=>kinds[t]).join(' · ');el('study-note').textContent=c.outlineNote||'';
  }else{
   el('study-kind').textContent=[c.locality?(c.locality.relation==='near'?'Near ':'')+c.locality.name:null,c.countryIds.map(id=>d.countryMap.get(id)?.name||id).join(' / ')].filter(Boolean).join(' · ');el('study-note').textContent=c.note||'';
  }
 }
 function interactive(nodes,id=f=>f.properties.id,name=f=>f.properties.name){
  return nodes.attr('role','button').attr('tabindex',0).attr('aria-label',name).attr('data-study-id',id).on('click',(e,f)=>{e.stopPropagation();select(id(f),{focus:false});}).on('keydown',(e,f)=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();select(id(f),{focus:false});}});
 }
 function countryInteractive(nodes){
  return nodes.attr('role','button').attr('tabindex',0).attr('aria-label',f=>'Select '+f.properties.name+' as the Study country').attr('data-study-country',f=>f.properties.id).on('click',(e,f)=>{e.stopPropagation();selectCountry(f.properties.id);}).on('keydown',(e,f)=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();selectCountry(f.properties.id);}});
 }
 function mainGeometry(feature,point){if(feature?.geometry?.type!=='MultiPolygon')return feature;const parts=feature.geometry.coordinates.map(coordinates=>({type:'Feature',properties:feature.properties,geometry:{type:'Polygon',coordinates}}));return parts.find(f=>d3.geoContains(f,point))||feature;}
 function createWorld(d){
  const settings=GeominatorMap,svg=d3.select('#study-map');svg.selectAll('*').remove();svg.on('.zoom',null);
  const projection=d3.geoEquirectangular().scale(1000/(2*Math.PI)).translate([500,300]),path=settings.cachedPath(d3,projection),group=svg.append('g'),maritime=[],countryMode=['countries','flags'].includes(mode);
  const all=d.allItems,points=['cities','landmarks'].includes(mode)?all:mode==='province'&&!hiddenFields.has('capital')?all.map(c=>({...c,point:c.capitals[0].point})):[],waters=mode==='water'?d.waterFeatures:[],areas=waters.filter(f=>!['LineString','MultiLineString'].includes(f.geometry.type)).slice().sort((a,b)=>d3.geoArea(b)-d3.geoArea(a)),rivers=waters.filter(f=>['LineString','MultiLineString'].includes(f.geometry.type));
  const riverPath=(f,lake)=>path({type:'MultiLineString',coordinates:(f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates).filter((line,i)=>(f.properties.lakeConnectorIndexes||[]).includes(i)===lake)});
  for(const copy of settings.copies){
   const world=group.append('g').attr('transform',`translate(${copy*1000},0)`);world.append('path').datum(d3.geoGraticule().step([20,20])()).attr('class','graticule').attr('d',path);
   if(window.GeominatorMaritime)maritime.push(window.GeominatorMaritime.mount(world,path,{select:id=>selectCountry(id),canSelect:()=>active()}));
   interactive(world.append('g').selectAll('path').data(areas.filter(f=>f.properties.category!=='lakes')).join('path').attr('class','water-area study-water study-item').attr('d',path));
   world.append('g').selectAll('path').data(d.background).join('path').attr('class','territory').attr('d',path);
   const land=world.append('g').selectAll('path').data(d.features).join('path').attr('class',f=>'mode-country study-country study-item'+(settings.isIsland(f)?' island-land':'')).attr('d',path);
   countryInteractive(land);
   if(mode!=='province')settings.borderLayer(world);
   countryInteractive(world.append('g').selectAll('circle').data(d.features.filter(f=>f.properties.small&&!settings.isIsland(f))).join('circle').attr('class','selfcheck-microstate study-country study-item study-dot').attr('cx',f=>projection(f.properties.point)[0]).attr('cy',f=>projection(f.properties.point)[1]).attr('r',4));
   if(mode==='province'){
    interactive(world.append('g').selectAll('path').data(all.map(c=>c.feature)).join('path').attr('class','province-state study-province study-item').attr('d',path),f=>f.properties.id,f=>all.find(c=>c.id===f.properties.id).name);
    world.append('g').attr('class','province-lakes').attr('aria-hidden','true').attr('pointer-events','none').selectAll('path').data(value('lakes').features.filter(f=>f.properties.countryIds.includes(countryId))).join('path').attr('d',path);
   }
   interactive(world.append('g').selectAll('path').data(areas.filter(f=>f.properties.category==='lakes')).join('path').attr('class','water-area water-lake study-water study-item').attr('d',path));
   for(const lake of [false,true])world.append('g').selectAll('path').data(rivers).join('path').attr('class','water-course study-water'+(lake?' water-lake-connector':'')).attr('d',f=>riverPath(f,lake));
   interactive(world.append('g').selectAll('path').data(rivers).join('path').attr('class','water-hit study-water study-item').attr('d',path));
   const markers=world.append('g').selectAll('g').data(waters).join('g').attr('class','water-marker study-water study-item study-water-marker');interactive(markers);markers.append('circle').attr('class','water-ring').attr('r',10);markers.append('circle').attr('class','water-dot').attr('r',4);markers.append('text').attr('class','water-label').attr('dy','-1em').attr('text-anchor','middle');
   const pins=world.append('g').selectAll('g').data(points).join('g').attr('class','study-pin study-item');interactive(pins,c=>c.id,c=>c.name+' — '+c.countryIds.map(id=>d.countryMap.get(id)?.name||id).join(' / '));pins.append('circle').attr('class',c=>c.isCapital?'study-capital-pin':'study-place-pin').attr('r',5);pins.append('text').attr('class','study-pin-label').attr('dy','-0.8em').attr('text-anchor','middle');
   world.append('text').attr('class','mode-map-label study-selected-label').attr('text-anchor','middle').style('pointer-events','none');
  }
  const zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([1,20]).constrain(t=>settings.constrain(d3,t)).clickDistance(4).on('zoom',e=>{
   const t=settings.constrain(d3,e.transform);svg.property('__zoom',t);group.attr('transform',t);group.selectAll('.island-land').attr('d',f=>settings.landPath(d3,f,projection,t.k));group.selectAll('.study-dot').attr('r',(countryMode?4:9)/t.k);
   group.selectAll('.study-water-marker').attr('transform',f=>`translate(${projection(f.point||f.properties.point)}) scale(${1/t.k})`);group.selectAll('.study-pin').attr('transform',c=>`translate(${projection(c.point)}) scale(${1/t.k})`);
   group.selectAll('.study-selected-label').attr('dy',-12/t.k).style('font-size',12/t.k+'px').style('stroke-width',3/t.k+'px');
  });
  if(mode!=='province')settings.zoomBorders(zoom,group,path);
  svg.call(zoom).on('dblclick.zoom',null).call(zoom.transform,d3.zoomIdentity);
  return {
   paint(current,c){
    const ids=new Set(current.items.map(x=>x.id)),countryIds=new Set(current.catalog.filter(allowed).map(x=>x.id));
    group.selectAll('.study-country').classed('selected',f=>countryMode?f.properties.id===c?.id:countryId===f.properties.id).classed('study-outside',f=>(countryId||continent)&&!countryIds.has(f.properties.id));
    group.selectAll('.study-province').classed('selected',f=>f.properties.id===c?.id);
    group.selectAll('.study-water').style('display',f=>ids.has(f.properties.id)?null:'none').classed('selected',f=>f.properties.id===c?.id);group.selectAll('.study-water-marker text').text(f=>f.properties.id===c?.id?f.properties.name:'');
    group.selectAll('.study-pin').attr('display',x=>ids.has(x.id)?null:'none').classed('selected',x=>x.id===c?.id);group.selectAll('.study-pin-label').text(x=>x.id===c?.id?x.name:'');group.selectAll('.study-pin').filter(x=>x.id===c?.id).raise();
    for(const layer of maritime)layer.paint({selectedId:countryMode?c?.id:countryId||null,labels:new Set(countryMode?current.items.map(x=>x.id):current.catalog.filter(allowed).map(x=>x.id))});
    const label=group.selectAll('.study-selected-label');if(countryMode&&c){const pt=projection(c.point);label.attr('x',pt[0]).attr('y',pt[1]).text(c.name);}else label.text('');
   },
   focus(c){if(!c)return;const f=countryMode?d.features.find(f=>f.properties.id===c.id):mode==='water'?waters.find(f=>f.properties.id===c.id):{type:'Feature',properties:{point:c.point,small:true},geometry:{type:'Point',coordinates:c.point}};if(f)svg.call(zoom.transform,settings.focus(d3,f,projection,path,d3.zoomTransform(svg.node()),{point:c.point}));},
   ensureVisible(c){if(!c)return;const t=d3.zoomTransform(svg.node()),p=projection(c.point),x=t.applyX(p[0]),wrapped=x+Math.round((500-x)/(1000*t.k))*1000*t.k,y=t.applyY(p[1]);if(wrapped<30||wrapped>970||y<30||y>570)this.focus(c);},
   scope(current){const c=current.countryMap.get(countryId),f=current.features.find(f=>f.properties.id===countryId);if(c&&f){svg.call(zoom.transform,settings.focus(d3,mainGeometry(f,c.point),projection,path,d3.zoomIdentity,{point:c.point}));return;}
    const views={Africa:[[18,1],2.7],Asia:[[85,30],2.2],Europe:[[15,52],4.2],'North America':[[-100,40],2.6],'South America':[[-60,-20],3],Oceania:[[150,-20],2.4],Antarctica:[[0,-78],2]};if(views[continent]){const [point,k]=views[continent],p=projection(point);svg.call(zoom.transform,d3.zoomIdentity.translate(500-k*p[0],300-k*p[1]).scale(k));}else svg.call(zoom.transform,d3.zoomIdentity);},
   zoomBy:factor=>svg.call(zoom.scaleBy,factor),reset:()=>svg.call(zoom.transform,d3.zoomIdentity)
  };
 }
 function createProvince(d){
  const svg=d3.select('#study-map');svg.selectAll('*').remove();svg.on('.zoom',null);const layer=svg.append('g'),features=d.allItems.map(c=>c.feature),views=provinces.views(countryId,features);
  const paths=new Map();for(const [i,view] of views.entries()){
   const g=layer.append('g'),path=d3.geoPath(view.projection);if(view.box)g.append('rect').attr('class','province-inset').attr('x',view.box[0][0]).attr('y',view.box[0][1]).attr('width',175).attr('height',100);
   if(i===0)countryInteractive(g.append('g').selectAll('path').data(d.features).join('path').attr('class','mode-country study-country study-item study-country-context').attr('d',path));
   interactive(g.selectAll('.study-province').data(view.items).join('path').attr('class','province-state study-province study-item').attr('d',path),f=>f.properties.id,f=>d.allItems.find(c=>c.id===f.properties.id).name);
   if(i===0)g.append('g').attr('class','province-lakes').attr('aria-hidden','true').attr('pointer-events','none').selectAll('path').data(value('lakes').features.filter(f=>f.properties.countryIds.includes(countryId))).join('path').attr('d',path);
   if(!hiddenFields.has('capital'))interactive(g.selectAll('.study-province-capital').data(view.items).join('circle').attr('class','study-province-capital study-item').attr('r',3.5).attr('cx',f=>view.projection(f.properties.capitals[0].point)?.[0]).attr('cy',f=>view.projection(f.properties.capitals[0].point)?.[1]),f=>f.properties.id,f=>f.properties.capitals[0].name+' — '+d.allItems.find(c=>c.id===f.properties.id).name);
   for(const f of view.items)paths.set(f.properties.id,{path,feature:f});
  }
  const zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([1,20]).on('zoom',e=>layer.attr('transform',e.transform));svg.call(zoom).on('dblclick.zoom',null).call(zoom.transform,d3.zoomIdentity);
  return {ensureVisible(c){const entry=paths.get(c?.id);if(!entry)return;const b=entry.path.bounds(entry.feature),p=d3.zoomTransform(svg.node()).apply([(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2]);if(p[0]<30||p[0]>970||p[1]<30||p[1]>570)this.focus(c);},paint(current,c){layer.selectAll('.study-province,.study-province-capital').classed('selected',f=>f.properties.id===c?.id);},focus(c){const entry=paths.get(c?.id);if(!entry)return;const b=entry.path.bounds(entry.feature),k=Math.min(8,700/Math.max(b[1][0]-b[0][0],(b[1][1]-b[0][1])*1.6,30));svg.call(zoom.transform,d3.zoomIdentity.translate(500-k*(b[0][0]+b[1][0])/2,300-k*(b[0][1]+b[1][1])/2).scale(k));},scope:()=>svg.call(zoom.transform,d3.zoomIdentity),zoomBy:factor=>svg.call(zoom.scaleBy,factor),reset:()=>svg.call(zoom.transform,d3.zoomIdentity)};
 }
 function sync(){
  el('study-workspace').hidden=!active();if(!active())return;
  if(!window.GeominatorModes.selfCheckData().ready){el('study-empty').textContent='Loading the map…';return;}
  controls();const keys=required(),failed=keys.some(k=>assets.get(k)?.state==='failed'),loading=keys.some(k=>assets.get(k)?.state==='loading'),d=data();
  el('mode-load-status').hidden=true;el('study-retry').hidden=!failed;el('study-eyebrow').textContent='STUDY / '+modes[mode].toUpperCase();el('study-map-title').textContent=(filterDepartments()&&region&&d.items[0]?.region.name||d.countryMap.get(countryId)?.name||continent||'World').toUpperCase()+' · '+(mode==='province'?provinceInfo().plural:modes[mode]).toUpperCase();
  const c=d.items.find(item=>item.id===selection)??(allowBlankCity()?null:d.items[0]);
  if(!loading&&!failed)selection=c?.id??null;
  const itemsKey=mode+':'+d.items.map(c=>c.name+'|'+c.id).join(',');if(pickerKey!==itemsKey){options(el('study-picker'),d.items,'Choose an item…');pickerKey=itemsKey;}el('study-picker').value=selection||'';
  el('study-empty').textContent=failed?'This Study collection could not load. Try again.':loading?'Loading this collection…':d.items.length?'Choose a city from the list or select a pin to reveal its name.':'No items match these filters. Try another country, continent or collection.';
  const count=d.items.length;
  const unit=mode==='province'?(count===1?provinceInfo().unit:provinceInfo().plural):mode==='cities'&&count===1?'city':modes[mode].toLowerCase();
  // Department codes often match their alphabetical position.
  const showPosition=c&&!(filterDepartments()&&hiddenFields.has('number'));
  el('study-count').textContent=showPosition?(d.items.indexOf(c)+1)+' / '+count:count?count+' '+unit:'0 items';
  for(const id of ['study-previous','study-next','study-random'])el(id).disabled=loading||count===0||(count===1&&!!c);
  el('study-fit').disabled=!c;el('study-map-status').textContent=loading?'Loading this collection…':failed?'Collection unavailable':count+' '+unit+' in this selection'+(c?' · '+c.name:'');
  el('study-water-note').hidden=mode!=='water'||!countryId;
  el('coverage').querySelector('span').textContent='Study · '+modes[mode];
  const signature=mode+':'+d.countryCollection+(mode==='province'?':'+[countryId,division,region,provinceWorld,hiddenFields.has('capital'),hiddenFields.has('number')].join(':'):mode==='cities'?':'+cityCollection:'')+':'+(loading||failed?'pending':'ready');
  if(signature!==sceneKey){scene=null;sceneKey=signature;scopeKey='';d3.select('#study-map').selectAll('*').remove();if(!loading&&!failed)scene=mode==='province'&&!provinceWorld?createProvince(d):createWorld(d);}
  if(scene){scene.paint(d,c);const scope=mode+':'+countryId+':'+continent;if(scopeKey!==scope){scene.scope(d);scopeKey=scope;}}
  information(loading||failed?null:c,d);persist();
 }
 function selectCountry(id){
  if(!active())return;const c=countries().find(c=>c.id===id);if(id&&!c)return;
  if(c&&continent&&c.region!==continent)continent='';countryId=id;selection=null;provinceWorld=false;sync();
 }
 function select(id,{focus=true}={}){if(!active())return;const c=data().items.find(c=>c.id===id);if(!c)return;selection=id;sync();if(focus)scene?.focus(c);}
 function browse(step){
  const items=data().items;if(!items.length)return;
  const index=items.findIndex(c=>c.id===selection);
  const next=index<0?(step>0?0:items.length-1):(index+step+items.length)%items.length;
  const item=items[next];select(item.id,{focus:false});scene?.ensureVisible(item);
 }
 function random(){const items=data().items.filter(c=>c.id!==selection);if(items.length)select(items[randomIndex(items.length)].id);}
 function handleKeydown(e){if(!active())return false;if(el('info-dialog').open||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.closest?.('.game-navigation,.mode-switch,select,input,textarea'))return true;if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();if(!e.repeat)random();}else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();if(!e.repeat)browse(e.key==='ArrowRight'?1:-1);}return true;}
 for(const b of document.querySelectorAll('[data-study-mode]'))b.onclick=()=>{const next=b.dataset.studyMode;if(next==='province'&&!provinceAvailable())return;mode=next;provinceWorld=false;if(mode==='province'&&!countryId)countryId=countries().find(c=>supported.includes(c.id)&&allowed(c)).id;selection=null;sync();};
 el('study-division').onchange=()=>{division=el('study-division').value;selection=null;provinceWorld=false;sync();};
 el('study-region').onchange=()=>{region=el('study-region').value;selection=null;provinceWorld=false;sync();};
 el('study-country').onchange=()=>selectCountry(el('study-country').value);el('study-continent').onchange=()=>{continent=el('study-continent').value;selection=null;sync();};el('study-city-collection').onchange=()=>{cityCollection=el('study-city-collection').value;selection=null;sync();};
 for(const b of document.querySelectorAll('[data-study-category]'))b.onclick=()=>{const t=b.dataset.studyCategory;if(enabled.has(t))enabled.delete(t);else enabled.add(t);sync();};
 el('study-water-all').onclick=()=>{enabled=new Set(types);sync();};el('study-water-none').onclick=()=>{enabled.clear();sync();};
 el('study-picker').onchange=()=>{const id=el('study-picker').value;if(id)select(id);else if(allowBlankCity()){selection=null;sync();}};
 el('study-random').onclick=random;el('study-previous').onclick=()=>browse(-1);el('study-next').onclick=()=>browse(1);
 el('study-zoom-in').onclick=()=>scene?.zoomBy(GeominatorMap.zoomStep);el('study-zoom-out').onclick=()=>scene?.zoomBy(1/GeominatorMap.zoomStep);el('study-world').onclick=()=>{if(mode==='province'&&!provinceWorld){provinceWorld=true;sync();}scene?.reset();};el('study-scope-view').onclick=()=>{if(mode==='province'&&provinceWorld){provinceWorld=false;sync();}scene?.scope(data());};el('study-fit').onclick=()=>scene?.focus(data().items.find(c=>c.id===selection));
 el('study-retry').onclick=()=>{for(const [key,record] of assets)if(record.state==='failed')assets.delete(key);sync();};
 window.GeominatorStudy={changeCountryCollection(){scene=null;sceneKey=countryKey=pickerKey=scopeKey='';provinceWorld=false;d3.select('#study-map').selectAll('*').remove();},get active(){return active();},sync,select,handleKeydown,showInfo:()=>showDialog('Study by collection','<p>Choose Countries, Flags, Cities, Water, Province or Landmarks. Filter by continent or choose one country. Cities offers capitals alone or capitals plus the curated major cities. Province covers US states and French régions and départements. Filter departments by region. Use Hide or Show beside a detail to control which facts appear as you browse.</p><p>Click a country outline to apply the Country filter in any collection. City pins, water features, provinces and landmarks still open their own details. A country outside the current continent clears that continent filter. In Province, World view lets you choose another country, and Collection view returns to the detailed division map. You can also select an item by name. Previous and Next browse every item in the filtered collection; Tab chooses a random item. Collection view fits the selected country or continent. Selected item zooms to one feature, and World view resets the world map. Water categories are independent from quiz filters. Shared waters can appear for more than one country.</p><p>Study remembers its own mode, filters and current item. Quiz clocks pause here and studying does not change any game scores. Landmark photos load only for the selected place, with source and license links.</p>')};
 if(active())sync();
})();
