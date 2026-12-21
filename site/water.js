(function(){
 'use strict';
 const el=id=>document.getElementById(id),KEY='geominator-water-v1',types=['seas','rivers','straits','lakes','gulfs'],labels={seas:'Seas',rivers:'Rivers',straits:'Straits',lakes:'Major lakes',gulfs:'Major gulfs'},singular={seas:'sea',rivers:'river',straits:'strait',lakes:'lake',gulfs:'gulf'};
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
 let enabled=new Set(Array.isArray(saved.categories)?saved.categories.filter(c=>types.includes(c)):types),game=null,features=[],catalog=[],map=null,active=false,ready=false,worldContext=null,frenchOnly=saved.frenchDepartmentRivers===true;
 if(!saved.categoryVersion&&Array.isArray(saved.categories)&&['seas','rivers','straits'].every(c=>enabled.has(c)))enabled=new Set(types);
 const categories=c=>c.categories||[c.category],visible=c=>categories(c).some(type=>enabled.has(type))&&(!frenchOnly||c.frenchDepartmentRiver),currentCategory=c=>enabled.has(c.category)?c.category:categories(c).find(type=>enabled.has(type))||c.category;
 const pool=()=>catalog.filter(visible);
 const feature=id=>features.find(f=>f.properties.id===id);
 function persist(){if(!ready)return;try{localStorage.setItem(KEY,JSON.stringify({...game.serialize(),categories:[...enabled],categoryVersion:2,frenchDepartmentRivers:frenchOnly}));}catch{el('water-saved').textContent='Progress is available for this visit';}}
 function select(id,{focusMap=false,preserveZoom=false}={}){
  if(!ready||!game.country(id)||!visible(game.country(id)))return;
  game.select(id);el('water-input').value='';el('water-input').removeAttribute('aria-invalid');el('water-feedback').textContent='';render();persist();
  if(focusMap)map.focus(feature(id),preserveZoom);if(!game.answers[id])el('water-input').focus({preventScroll:true});
 }
 function random(){
  if(!ready)return;let candidates=game.remaining(pool());if(candidates.length>1)candidates=candidates.filter(c=>c.id!==game.selected);
  if(candidates.length)select(candidates[randomIndex(candidates.length)].id,{focusMap:true,preserveZoom:true});else render();
 }
 function changeCategories(){
  if(!ready)return;
  if(game.selected&&!visible(game.country(game.selected))){game.selected=null;el('water-input').value='';el('water-feedback').textContent='';}
  render();persist();window.GeominatorSelfCheck?.sync({filterChanged:true});
 }
 for(const button of document.querySelectorAll('[data-water-category]'))button.onclick=()=>{const type=button.dataset.waterCategory;if(enabled.has(type))enabled.delete(type);else enabled.add(type);changeCategories();};
 el('water-all').onclick=()=>{enabled=new Set(types);frenchOnly=false;changeCategories();};
 el('water-french-rivers').onclick=()=>{frenchOnly=!frenchOnly;if(frenchOnly)enabled=new Set(['rivers']);changeCategories();if(frenchOnly&&map){const coordinates=features.filter(f=>f.properties.frenchDepartmentRiver).flatMap(f=>f.geometry.coordinates);map.focus({type:'Feature',properties:{point:[2.5,46.7]},geometry:{type:'MultiLineString',coordinates}});}};
 function updateTimer(){
  if(!ready)return;
  const timer=game.timer;el('water-elapsed-time').textContent=formatTime(timer.elapsed());el('water-timer-status').textContent=!game.remaining().length?'Completed':timer.startedAt!==null?'Running · no time limit':timer.elapsedMs?'Ready to continue':'Starts on your first answer';
 }
 setInterval(updateTimer,1000);
 function render(){
  if(!ready)return;
  const selected=game.country(game.selected),answer=game.answers[game.selected],currentPool=pool(),remaining=game.remaining(currentPool).length,score=game.score();
  el('water-eyebrow').textContent=selected?'WATER / '+labels[currentCategory(selected)].toUpperCase():'WATER / NAME THE FEATURE';
  el('water-question').textContent=selected?'What’s this '+singular[currentCategory(selected)]+'?':'A world of water.';
  el('water-prompt').textContent=selected?'Name the highlighted '+singular[currentCategory(selected)]+(selected.category==='rivers'?'. Main course only; dashed stretches are lake/reservoir connectors.':'.'):enabled.size?'Select a water feature or ask for a random one.':'Enable a category below to start reviewing.';
  el('water-form').hidden=!selected||!!answer;el('water-input').disabled=!selected||!!answer;
  el('water-uncover').hidden=!selected||!!answer;el('water-unguess').hidden=!answer;el('water-revealed').hidden=!answer;
  if(answer)el('water-answer').textContent=selected.name;
  el('water-outline-note').hidden=!answer||!selected?.outlineNote;el('water-outline-note').textContent=answer?selected.outlineNote||'':'';
  el('water-score').replaceChildren(document.createTextNode(score.correct+' '));const total=document.createElement('span');total.textContent='/ '+score.total;el('water-score').append(total);
  updateTimer();el('water-wrong-count').textContent=game.wrong.size;el('water-uncovered-count').textContent=catalog.filter(c=>game.answers[c.id]==='revealed').length;
  el('water-progress-note').textContent=`${score.completed} features completed · ${score.completed-score.correct} uncovered`;
  el('water-random').disabled=el('water-next').disabled=!remaining;
  for(const button of document.querySelectorAll('[data-water-category]')){
   const type=button.dataset.waterCategory,stats=game.score(catalog.filter(c=>categories(c).includes(type)));button.setAttribute('aria-pressed',String(enabled.has(type)));button.querySelector('.continent-count').textContent=stats.completed+' / '+stats.total;button.querySelector('.continent-fill').style.width=(stats.total?stats.completed/stats.total*100:0)+'%';
  }
  el('water-all').setAttribute('aria-pressed',String(enabled.size===types.length&&!frenchOnly));el('water-french-rivers').setAttribute('aria-pressed',String(frenchOnly));
  el('water-scope').textContent=!enabled.size?'No categories selected. Enable a water category to begin.':remaining?`${frenchOnly?'French department rivers':[...enabled].map(t=>labels[t]).join(' + ')} · ${remaining} left to discover.`:'This selection is complete. Enable another category or reset to play again.';
  map?.paint();
 }
 el('water-form').onsubmit=event=>{
  event.preventDefault();if(!ready)return;const result=game.check(el('water-input').value);if(result===null)return;
  el('water-feedback').className='feedback '+(result?'success':'error');el('water-feedback').textContent=result?'Correct! +1 point.':'Not quite. Try again, or uncover the name.';el('water-input').setAttribute('aria-invalid',String(!result));render();persist();if(result)el('water-next').focus({preventScroll:true});else el('water-input').select();
 };
 el('water-input').oninput=()=>{el('water-input').removeAttribute('aria-invalid');el('water-feedback').textContent='';};
 el('water-random').onclick=el('water-next').onclick=random;
 el('water-uncover').onclick=()=>{if(!ready)return;game.reveal();el('water-feedback').className='feedback';el('water-feedback').textContent='Name uncovered. No point awarded.';render();persist();};
 el('water-unguess').onclick=()=>{if(!ready)return;game.unguess();el('water-feedback').textContent='';render();persist();el('water-input').focus({preventScroll:true});};
 el('water-reset').onclick=()=>{
  showDialog('Reset the water game?','<p>This clears only your Water progress on this device. Your category selection is kept.</p><div class="round-actions"><button class="primary-button" id="water-confirm-reset">Reset Water</button><button class="text-button" id="water-cancel-reset">Keep playing</button></div>');el('water-cancel-reset').onclick=()=>el('info-dialog').close();el('water-confirm-reset').onclick=()=>{game=new GeominatorGames.WaterGame(catalog);el('water-feedback').textContent='';render();persist();el('info-dialog').close();random();};
 };
 function showInfo(){
  showDialog('Water around the world',`<p>Select an area, river course or locator marker on the map, type its name and press Enter. Correct answers earn one point per feature; wrong guesses can be retried. Uncover reveals the name and completes the feature without a point. Each feature answered incorrectly or uncovered counts once as wrong, even after you later answer correctly or try it again. The elapsed timer starts with your first answer or uncover, runs across reloads, and stops when all features are complete. Trying a completed feature again resumes it. Reset clears the wrong count and timer. Tab picks another unfinished feature and keeps your zoom level.</p><p>Toggle <strong>Seas</strong>, <strong>Rivers</strong>, <strong>Straits</strong>, <strong>Major lakes</strong> and <strong>Major gulfs</strong> independently to review any combination. Disabled categories disappear from the map and random picks. You can turn all categories off, then enable whichever you want. Progress is retained when categories change.</p><p>The collection contains <strong>${types.map(type=>catalog.filter(c=>categories(c).includes(type)).length+' '+labels[type].toLowerCase()).join(', ')}</strong>. Rivers include the existing selection of major sea-reaching rivers (<em>fleuves</em>) plus all ${catalog.filter(c=>c.frenchDepartmentRiver).length} French department namesake rivers, including tributaries (<em>rivières</em>). Use <strong>French department rivers</strong> to practise just that set; it applies to typed answers and Self-check. Both Sèvres are separate questions. The Gironde is an estuary, so it is not included as a river. Department associations appear after reveal. The collection is not an exhaustive list of every water feature. The Caspian appears in both Seas and Major lakes, with one shared answer and one point. The Aral Sea’s remaining basins share one question. Lake shapes are generalized source snapshots, and seasonal or shrinking lakes can change.</p><p>English names, available French names and common alternatives are accepted; accents and punctuation are optional. Names appear only after guessing or uncovering. Water progress is saved separately from Countries and Capitals.</p><p>World areas and river courses come from <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>. French river courses use the official <a href="https://www.sandre.eaufrance.fr/" target="_blank" rel="noopener">Sandre / IGN / OFB BD TOPAGE</a> hydrographic reference (Licence Ouverte 2.0). <a href="french-department-rivers.json" target="_blank" rel="noopener">French river sources and department coverage</a>. Sea regions are generalized geographic guides, not maritime boundaries. River outlines show the named main course, including local-name continuations, rather than the whole basin or all tributaries. Dashed stretches are schematic lake/reservoir connectors, not lake shorelines. After answering, an outline note explains special cases and known source gaps; the Saint Lawrence lower river/estuary is not represented by this source. <a href="river-outline-review.json" target="_blank" rel="noopener">River-by-river review</a>. Circular markers make small features selectable; they indicate a location, not an extent. Bering, Hormuz, Dover, Sunda and Luzon use referenced locator points from <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a>, <a href="https://www.geonames.org/287878/strait-of-hormuz.html" target="_blank" rel="noopener">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>) and <a href="https://marineregions.org/gazetteer.php?id=4323&p=details" target="_blank" rel="noopener">VLIZ Marine Regions</a>. Countries remain as context.</p>`);
 }
 el('water-info').onclick=showInfo;
 function createMap(world){
  const settings=GeominatorMap,{width,height}=settings,s=d3.select('#water-map');s.selectAll('*').remove();
  const projection=d3.geoEquirectangular().scale(width/(2*Math.PI)).translate([width/2,height/2]),path=GeominatorMap.cachedPath(d3,projection),group=s.append('g');
  const activate=(event,f)=>{event.stopPropagation();select(f.properties.id);};
  const key=(event,f)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();activate(event,f);}};
  const riverPath=(f,lake)=>path({type:'MultiLineString',coordinates:f.geometry.coordinates.filter((line,i)=>(f.properties.lakeConnectorIndexes||[]).includes(i)===lake)});
  const areas=features.filter(f=>!['rivers','lakes'].includes(f.properties.category)&&f.geometry.type!=='Point').slice().sort((a,b)=>d3.geoArea(b)-d3.geoArea(a));
  for(const copy of settings.copies){
   const layer=group.append('g').attr('transform',`translate(${copy*width},0)`);
   layer.append('path').datum(d3.geoGraticule().step([20,20])()).attr('class','graticule').attr('d',path);
   window.GeominatorMaritime?.mount(layer,path);
   layer.append('g').selectAll('path').data(areas).join('path').attr('class','water-feature water-area').attr('data-water-type',f=>f.properties.category).attr('data-water-id',f=>f.properties.id).attr('d',path).on('click',activate);
   layer.append('g').selectAll('path').data([...world.background,...world.countries]).join('path').attr('class','water-land').classed('island-land',f=>settings.isIsland(f)).attr('d',path);
   settings.borderLayer(layer);
   layer.append('g').selectAll('path').data(features.filter(f=>f.properties.category==='lakes')).join('path').attr('class','water-feature water-area water-lake').attr('data-water-id',f=>f.properties.id).attr('d',path).on('click',activate);
   const rivers=features.filter(f=>f.properties.category==='rivers');
   layer.append('g').selectAll('path').data(rivers).join('path').attr('class','water-feature water-course').attr('data-water-id',f=>f.properties.id).attr('d',f=>riverPath(f,false));
   layer.append('g').selectAll('path').data(rivers.filter(f=>f.properties.lakeConnectorIndexes?.length)).join('path').attr('class','water-feature water-course water-lake-connector').attr('data-water-id',f=>f.properties.id).attr('d',f=>riverPath(f,true));
   layer.append('g').selectAll('path').data(rivers).join('path').attr('class','water-feature water-hit').attr('d',path).on('click',activate);
   const markers=layer.append('g').selectAll('g').data(features).join('g').attr('class','water-feature water-marker').attr('data-water-id',f=>f.properties.id).attr('tabindex',-1).attr('role','button').attr('aria-label',f=>'Select a '+singular[currentCategory(f.properties)]).on('click',activate).on('keydown',key);
   markers.append('circle').attr('class','water-ring').attr('r',11);markers.append('circle').attr('class','water-dot').attr('r',4.5);markers.append('text').attr('class','water-label').attr('dy','-1em').attr('text-anchor','middle');
  }
  const shapes=group.selectAll('.water-feature'),markers=group.selectAll('.water-marker');
  const zoom=d3.zoom().extent([[0,0],[width,height]]).scaleExtent([settings.minZoom,settings.maxZoom]).constrain(t=>settings.constrain(d3,t)).clickDistance(4).on('zoom',event=>{
   const t=settings.constrain(d3,event.transform);s.property('__zoom',t);group.attr('transform',t);group.selectAll('.water-land.island-land').attr('d',f=>settings.landPath(d3,f,projection,t.k));markers.attr('transform',f=>`translate(${projection(f.properties.point)}) scale(${1/t.k})`);
  });settings.zoomBorders(zoom,group,path);s.call(zoom).on('dblclick.zoom',null);s.call(zoom.transform,d3.zoomIdentity);
  function paint(){
   shapes.style('display',f=>visible(f.properties)?null:'none').classed('selected',f=>f.properties.id===game.selected).classed('completed',f=>game.answers[f.properties.id]==='correct').classed('uncovered',f=>game.answers[f.properties.id]==='revealed');
   markers.attr('aria-label',f=>game.answers[f.properties.id]?f.properties.name:'Select a '+singular[currentCategory(f.properties)]);markers.select('text').text(f=>game.answers[f.properties.id]?f.properties.name:'');markers.filter(f=>f.properties.id===game.selected).raise();
  }
  return {paint,focus(f,preserveZoom){s.call(zoom.transform,settings.focus(d3,f,projection,path,d3.zoomTransform(s.node()),{preserveZoom}));},zoomBy(factor){s.call(zoom.scaleBy,factor);},reset(){s.call(zoom.transform,d3.zoomIdentity);}};
 }
 el('water-zoom-in').onclick=()=>map?.zoomBy(GeominatorMap.zoomStep);el('water-zoom-out').onclick=()=>map?.zoomBy(1/GeominatorMap.zoomStep);el('water-map-reset').onclick=()=>map?.reset();
 function orient(f){if(['Polygon','MultiPolygon'].includes(f.geometry?.type))return orientGeometry(f);return f;}
 function locator(f){
  if(f.properties.point)return f.properties.point;
  if(f.properties.category!=='rivers')return d3.geoCentroid(f);
  // A point on the longest course, not a centroid that could fall away from the river.
  const lines=f.geometry.type==='MultiLineString'?f.geometry.coordinates:[f.geometry.coordinates];const line=lines.slice().sort((a,b)=>d3.geoLength({type:'LineString',coordinates:b})-d3.geoLength({type:'LineString',coordinates:a}))[0];
  const halfway=d3.geoLength({type:'LineString',coordinates:line})/2;let distance=0;
  for(let i=1;i<line.length;i++){const length=d3.geoDistance(line[i-1],line[i]);if(distance+length>=halfway)return d3.geoInterpolate(line[i-1],line[i])((halfway-distance)/length);distance+=length;}return line[0];
 }
 async function initialize(world){
  if(ready){worldContext=world;map=null;d3.select('#water-map').selectAll('*').remove();return;}
  try{const response=await fetch('water-data.json?v=55');if(!response.ok)throw new Error('Water data unavailable');const data=await response.json();features=data.features.map(orient);for(const f of features)f.properties.point=locator(f);catalog=features.map(f=>f.properties);game=new GeominatorGames.WaterGame(catalog,saved);if(game.selected&&!visible(game.country(game.selected)))game.selected=null;worldContext=world;ready=true;el('water-load-status').textContent='';render();persist();}
  catch(error){console.error(error);el('water-load-status').textContent='Water couldn’t load. Refresh to try again.';}
 }
 function handleKeydown(event){
  if(!active)return false;
  if(!ready||el('info-dialog').open||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.target.closest?.('.game-navigation,.mode-switch,select'))return true;
  if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();if(!event.repeat)random();return true;}
  const input=el('water-input');if(event.key.length===1&&!(event.key===' '&&event.target.closest('button,a'))&&event.target!==input&&!event.target.closest('input,textarea,[contenteditable="true"]')){if(!game.selected)random();if(!game.selected||game.answers[game.selected])return true;event.preventDefault();input.focus({preventScroll:true});input.setRangeText(event.key,input.selectionStart,input.selectionEnd,'end');input.dispatchEvent(new Event('input',{bubbles:true}));}return true;
 }
 window.GeominatorFailures?.register('water-wrong-count',()=>catalog.filter(c=>game?.wrong.has(c.id)).map(c=>({id:c.id,name:c.name})));
 window.GeominatorFailures?.registerUncovered('water-uncovered-count',()=>catalog.filter(c=>game?.answers[c.id]==='revealed').map(c=>({id:c.id,name:c.name})));
 window.GeominatorWater={pauseClock(){if(ready){game.timer.stop();persist();}},initialize,showInfo,handleKeydown,get features(){return features;},get candidates(){return pool();},get catalog(){return catalog;},get enabledCategories(){return [...enabled];},get total(){return catalog.length;},setActive(value){active=value;if(active&&ready){if(!map)map=createMap(worldContext);render();}}};
})();
