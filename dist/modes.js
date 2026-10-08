(function(){
 'use strict';
 const el=id=>document.getElementById(id),core=GeominatorGames,KEY='geominator-games-v1';
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
 let game=['map','borders','capitals'].includes(saved.game)?saved.game:'map',countryGame=saved.countryGame==='borders'?'borders':'map';
 let difficulty=saved.difficulty==='hard'?'hard':'easy',catalog=[],features=[],background=[],metadata=null,ready=false;
 let borderGames,capitalGame,capitalMap,borderMap;
 const capitalFilters={continent:['Africa','Asia','Europe','North America','South America','Oceania'].includes(saved.capitalFilters?.continent)?saved.capitalFilters.continent:null,category:CountryCategories.some(c=>c.id===saved.capitalFilters?.category)?saved.capitalFilters.category:null};
 if(saved.countryFilters){randomContinent=continents.includes(saved.countryFilters.continent)?saved.countryFilters.continent:null;randomCategory=categoryIds.has(saved.countryFilters.category)?saved.countryFilters.category:null;}
 const country=id=>catalog.find(c=>c.id===id),feature=id=>features.find(c=>c.properties.id===id);
 const scope=()=>game==='capitals'?capitalFilters:{continent:randomContinent,category:randomCategory};
 const pool=()=>{const filters=scope();return catalog.filter(c=>(!filters.continent||c.region===filters.continent)&&(!filters.category||categoryIds.get(filters.category).has(c.id)));};
 const scopeLabel=()=>[scope().continent,CountryCategories.find(c=>c.id===scope().category)?.name].filter(Boolean).join(' · ')||'All countries';
 const pick=(items,current)=>{const choices=items.length>1?items.filter(c=>c.id!==current):items;return choices.length?choices[randomIndex(choices.length)]:null;};
 const border=()=>borderGames[difficulty];
 const pinData=()=>catalog.flatMap(c=>c.capitals.map(cap=>({id:c.id,point:cap.point,name:cap.name})));
 function persist(){
  if(!ready)return;
  try{localStorage.setItem(KEY,JSON.stringify({game,countryGame,difficulty,countryFilters:{continent:randomContinent,category:randomCategory},capitalFilters,borders:{easy:borderGames.easy.serialize(),hard:borderGames.hard.serialize()},capitals:capitalGame.serialize()}));}
  catch{el('border-saved').textContent=el('capital-saved').textContent='Progress is available for this visit';}
 }
 function syncFilters(){
  const filters=scope();el('mode-continent').value=filters.continent||'';el('mode-category').value=filters.category||'';
  el('filter-mode-label').textContent=game==='capitals'?'CAPITAL CATEGORIES':'COUNTRY CATEGORIES';
  persist();
 }
 window.GeominatorModes={get activeGame(){return game;},syncFilters};
 function setGame(next){
  game=next;if(next!=='capitals')countryGame=next;
  el('country-workspace').hidden=next!=='map';el('border-workspace').hidden=next!=='borders'||!ready;el('capital-workspace').hidden=next!=='capitals'||!ready;
  for(const id of ['map','borders','capitals'])el('game-'+id).setAttribute('aria-pressed',String(next===id));
  el('mode-countries').setAttribute('aria-pressed',String(next!=='capitals'));el('mode-capitals').setAttribute('aria-pressed',String(next==='capitals'));
  el('game-map').hidden=el('game-borders').hidden=next==='capitals';el('game-capitals').hidden=next!=='capitals';
  document.querySelector('.subtitle').textContent=next==='borders'?'One country. Every neighbour. How many can you recall?':next==='capitals'?'Find the country. Name its capital. Make the connection.':'Pick a country. Give it a name. Keep exploring.';
  el('mode-load-status').hidden=ready||next==='map';
  if(!ready)el('mode-load-status').textContent='Loading the new games…';
  syncFilters();
  if(ready&&next==='borders'){if(!border().current)newBorderRound();else renderBorder();}
  if(ready&&next==='capitals'){renderCapitalPicker();if(!capitalMap)capitalMap=createMap('capital-map',true);if(!capitalGame.selected)randomCapital(false);else renderCapital();}
  if(next==='map')updateRandomControls();
  persist();
 }
 el('mode-countries').onclick=()=>setGame(countryGame);el('mode-capitals').onclick=()=>setGame('capitals');
 el('game-map').onclick=()=>setGame('map');el('game-borders').onclick=()=>setGame('borders');el('game-capitals').onclick=()=>setGame('capitals');
 function filterChanged(){
  if(game==='capitals'){capitalFilters.continent=el('mode-continent').value||null;capitalFilters.category=el('mode-category').value||null;}
  else{randomContinent=el('mode-continent').value||null;randomCategory=el('mode-category').value||null;updateRandomControls();}
  syncFilters();if(!ready)return;
  if(game==='map'){if(!randomPool().length)clearSelection();else randomCountry();}
  if(game==='borders'){if(!border().current)newBorderRound();else renderBorder();}
  if(game==='capitals'){renderCapitalPicker();renderCapital();}
 }
 el('mode-continent').onchange=filterChanged;el('mode-category').onchange=filterChanged;
 el('mode-filter-info').onclick=()=>showDialog('Categories across your games',`<p>Each mode has its own continent and category filters. Countries shares its filters between Name countries and Bordering countries. Capitals remembers its own filters.</p><p><strong>Islands</strong> means no international land borders, including borders with another country’s sovereign overseas territory. <strong>Landlocked</strong> means no open-sea coastline.</p><p>Continent and category filters combine. They limit the countries selected for questions, not the neighbours you must name. Manual map selection can still choose any country. In Bordering countries, a filter change applies to the next round; your current answers stay in place.</p>`);
 const borderPolicy=`<p>Name the countries and states that share an <strong>international land border</strong> with the selected country. There are 200 possible country/state answers, matching the original game. Sea borders, bridges, causeways and leased military bases do not count.</p><p>Overseas land boundaries count under their sovereign country: France borders Brazil and Suriname in French Guiana, and the Netherlands on Saint Martin; the UK borders Spain in Gibraltar and Cyprus at the sovereign base areas; Denmark borders Canada on Hans Island. Each neighbour counts once, wherever the border is.</p><p>Disputed borders follow the game’s country catalog. The map is geographic context; very small borders may be too small to see. Use the Area selector to inspect overseas regions.</p><p>Easy checks every added country immediately. Hard keeps entries neutral until Submit my list. Repeated names or aliases earn no extra points. The score maximum grows by the full number of neighbours in each submitted round. It remains hidden during an open round so it cannot reveal the number of answers. Countries with no land neighbours add zero to the maximum.</p>`;
 el('border-rules').onclick=()=>showDialog('Which borders count?',borderPolicy);
 const originalAbout=el('about').onclick;
 el('about').onclick=()=>game==='map'?originalAbout():game==='borders'?showDialog('Bordering countries',borderPolicy):showDialog('Name the capitals',`<p>Choose a country on the map, click a capital pin, use the country picker, or ask for a random country. Type a capital using English letters and check your answer.</p><p>Accents, spaces, hyphens and punctuation are optional. Common English spellings are accepted. For countries with more than one capital, any listed capital is accepted; all capital pins are shown. Special cases are explained after an answer is revealed.</p><p>Correct answers earn one point per country. Wrong answers can be retried. Uncover shows the capital and marks it completed without a point. Try this country again removes that completion. Random picks use your capital filters and skip completed countries. Progress is separate from the country games and saved on this device.</p><p>Use Tab and Shift+Tab to navigate controls in the new games. The original map challenge keeps its Tab shortcut.</p>`);
 function newBorderRound(){
  const next=pick(pool(),border().current?.id);
  if(!next){border().current=null;renderBorder();persist();return;}
  border().start(next.id);el('border-input').value='';el('border-feedback').textContent='';renderBorder();persist();el('border-input').focus({preventScroll:true});
 }
 function addBorderEntry(){
  const text=el('border-input').value.trim();if(!text)return false;
  if(!border().add(text)){el('border-feedback').textContent='Enter a country you haven’t already added.';return false;}
  el('border-input').value='';el('border-feedback').textContent='';
  if(difficulty==='easy'){
   const result=border().results().at(-1);
   el('border-feedback').className='feedback '+(result.correct?'success':'error');
   el('border-feedback').textContent=result.correct?`${result.name} is correct. +1 point.`:result.duplicate?`${result.name} has already been counted.`:`${text} is not a land neighbour.`;
  }else{el('border-feedback').className='feedback';el('border-feedback').textContent='Added. Your list will be checked when you submit.';}
  renderBorder();persist();return true;
 }
 el('border-form').onsubmit=event=>{event.preventDefault();if(ready){addBorderEntry();el('border-input').focus({preventScroll:true});}};
 el('border-input').oninput=()=>{el('border-feedback').textContent='';};
 el('border-submit').onclick=()=>{
  if(!ready||!border().current||border().current.done)return;
  if(el('border-input').value.trim())addBorderEntry();
  border().finish();el('border-feedback').textContent='List submitted. Review your answers and the map below.';renderBorder();persist();el('border-next').focus({preventScroll:true});
 };
 el('border-next').onclick=()=>{if(ready&&(!border().current||border().current.done))newBorderRound();};
 el('border-difficulty').value=difficulty;
 el('border-difficulty').onchange=()=>{difficulty=el('border-difficulty').value;el('border-input').value='';el('border-feedback').textContent='';if(!border().current)newBorderRound();else renderBorder();persist();};
 function renderBorder(){
  const current=border().current,selectedCountry=current?country(current.id):null,done=!!current?.done,score=border().score();
  el('border-country').textContent=selectedCountry?.name||'No matching countries';
  el('border-instructions').textContent=selectedCountry?(difficulty==='easy'?'Add countries one at a time for instant feedback. Submit when your list is complete.':'Build your list without hints. Every entry stays neutral until you submit the whole list.'):'Choose another continent or category to start a round.';
  el('border-form').hidden=!current||done;el('border-submit').hidden=!current||done;el('border-next').hidden=!!current&&!done;
  el('border-next').disabled=!pool().length;el('border-submit-note').hidden=!current||done;
  el('border-correction').hidden=!done;el('border-map-card').hidden=!done;
  const results=current?border().results():[];const visibleResults=difficulty==='easy'||done;
  const entries=el('border-entries');entries.replaceChildren();
  for(const [index,result] of results.entries()){
   const li=document.createElement('li');li.className='answer-entry'+(visibleResults?(result.correct?' correct':' wrong'):'');
   const icon=document.createElement('span');icon.className='entry-symbol';icon.textContent=visibleResults?(result.correct?'✓':'×'):'•';icon.setAttribute('aria-hidden','true');li.append(icon);
   const text=document.createElement('span');text.textContent=result.text;li.append(text);
   if(visibleResults){const label=document.createElement('small');label.textContent=result.correct?'Correct':result.duplicate?'Already counted':'Incorrect';li.append(label);}
   if(difficulty==='hard'&&!done){const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remove '+result.text);remove.onclick=()=>{border().remove(index);renderBorder();persist();};li.append(remove);}
   entries.append(li);
  }
  const livePoints=current&&!done&&difficulty==='easy'?results.filter(r=>r.correct).length:0;
  el('border-score').replaceChildren(document.createTextNode(String(score.points+livePoints)+' '));const denominator=document.createElement('span');denominator.textContent=current&&!done?'/ …':'/ '+score.maximum;el('border-score').append(denominator);
  el('border-score-label').textContent=difficulty.toUpperCase()+' SESSION';el('border-round-count').textContent=score.rounds;
  el('border-score-note').textContent=current&&!done?'The maximum stays hidden until this round is submitted. Each correct neighbour earns 1 point.':`The maximum is the total number of neighbours across your ${score.rounds} submitted round${score.rounds===1?'':'s'}.`;
  if(done){
   const correctIds=new Set(results.filter(r=>r.correct).map(r=>r.id));
   el('border-round-result').textContent=`${correctIds.size} / ${selectedCountry.borders.length} this round`;
   el('border-correct-list').replaceChildren();
   for(const id of [...selectedCountry.borders].sort((a,b)=>country(a).name.localeCompare(country(b).name))){const li=document.createElement('li');li.className=correctIds.has(id)?'':'missed';li.textContent=(correctIds.has(id)?'✓ ':'○ ')+country(id).name;const small=document.createElement('small');small.textContent=correctIds.has(id)?'You got it':'Missed';li.append(small);el('border-correct-list').append(li);}
   if(!selectedCountry.borders.length){const li=document.createElement('li');li.textContent='No international land neighbours.';el('border-correct-list').append(li);}
   el('border-policy-note').textContent='Green: correctly named. Gold: missed. Overseas land borders count under the sovereign country.';
   if(!borderMap||borderMap.countryId!==current.id){borderMap=createMap('border-map',false);borderMap.countryId=current.id;buildBorderAreas(selectedCountry);}
   borderMap.paint();
  }
 }
 function resetDialog(title,action){showDialog(title,'<p>This clears only this game’s progress on this device.</p><div class="round-actions"><button class="primary-button" id="mode-confirm-reset">Reset this game</button><button class="text-button" id="mode-cancel-reset">Keep playing</button></div>');el('mode-cancel-reset').onclick=()=>el('info-dialog').close();el('mode-confirm-reset').onclick=()=>{action();persist();el('info-dialog').close();};}
 el('border-reset').onclick=()=>resetDialog('Reset '+difficulty+' borders?',()=>{borderGames[difficulty]=new core.BorderGame(catalog);newBorderRound();});
 function renderCapitalPicker(){
  const options=pool().slice().sort((a,b)=>a.name.localeCompare(b.name));const picker=el('capital-picker');picker.replaceChildren();
  const empty=document.createElement('option');empty.value='';empty.textContent=options.length?'Pick a country…':'No countries match these filters';picker.append(empty);
  if(capitalGame.selected&&!options.some(c=>c.id===capitalGame.selected)){const current=country(capitalGame.selected),option=document.createElement('option');option.value=current.id;option.textContent=current.name+' · outside filters';picker.append(option);}
  for(const c of options){const option=document.createElement('option');option.value=c.id;option.textContent=c.name+(capitalGame.answers[c.id]?' · completed':'');picker.append(option);}
  picker.value=capitalGame.selected||'';
 }
 function selectCapital(id,focusMap=true){
  capitalGame.select(id);el('capital-input').value='';el('capital-input').removeAttribute('aria-invalid');el('capital-feedback').textContent='';renderCapitalPicker();renderCapital();persist();
  if(focusMap)capitalMap.focus(country(id));if(!capitalGame.answers[id])el('capital-input').focus({preventScroll:true});
 }
 function randomCapital(focusMap=true){
  const next=pick(pool().filter(c=>!capitalGame.answers[c.id]),capitalGame.selected);
  if(next)selectCapital(next.id,focusMap);else renderCapital();
 }
 el('capital-picker').onchange=()=>{if(el('capital-picker').value)selectCapital(el('capital-picker').value);};
 el('capital-random').onclick=()=>randomCapital();el('capital-next').onclick=()=>randomCapital();
 el('capital-form').onsubmit=event=>{
  event.preventDefault();const text=el('capital-input').value.trim();if(!text)return;
  if(!/^[\p{Script=Latin}\p{M}\s.'’ʻʼ,()\-]+$/u.test(text)){el('capital-feedback').className='feedback error';el('capital-feedback').textContent='Use the English spelling in Latin letters.';return;}
  const correct=capitalGame.check(text);if(correct===null)return;
  el('capital-feedback').className='feedback '+(correct?'success':'error');el('capital-feedback').textContent=correct?'Correct! +1 point.':'Not quite. Try again, or uncover the capital.';el('capital-input').setAttribute('aria-invalid',String(!correct));renderCapital();renderCapitalPicker();persist();if(correct)el('capital-next').focus({preventScroll:true});else el('capital-input').select();
 };
 el('capital-input').oninput=()=>{el('capital-input').removeAttribute('aria-invalid');el('capital-feedback').textContent='';};
 el('capital-uncover').onclick=()=>{capitalGame.reveal();el('capital-feedback').className='feedback';el('capital-feedback').textContent='Capital uncovered. No point awarded.';renderCapital();renderCapitalPicker();persist();};
 el('capital-unguess').onclick=()=>{delete capitalGame.answers[capitalGame.selected];el('capital-feedback').textContent='';el('capital-input').value='';renderCapital();renderCapitalPicker();persist();el('capital-input').focus();};
 el('capital-reset').onclick=()=>resetDialog('Reset the capital game?',()=>{capitalGame=new core.CapitalGame(catalog);renderCapitalPicker();randomCapital(false);});
 function renderCapital(){
  const selectedCountry=country(capitalGame.selected),answer=capitalGame.answers[capitalGame.selected],completed=Object.keys(capitalGame.answers).length;
  el('capital-country').textContent=selectedCountry?.name||'a country you know?';el('capital-form').hidden=!selectedCountry||!!answer;el('capital-input').disabled=!selectedCountry||!!answer;
  el('capital-uncover').hidden=!selectedCountry||!!answer;el('capital-unguess').hidden=!answer;el('capital-revealed').hidden=!answer;
  if(answer){el('capital-answer').textContent=selectedCountry.capitals.map(c=>c.name).join(' · ');el('capital-note').textContent=selectedCountry.note||'';}
  const points=Object.values(capitalGame.answers).filter(x=>x==='correct').length;
  el('capital-score').replaceChildren(document.createTextNode(points+' '));const total=document.createElement('span');total.textContent='/ '+catalog.length;el('capital-score').append(total);
  el('capital-progress-note').textContent=`${completed} countries completed · ${completed-points} uncovered`;
  const remaining=pool().filter(c=>!capitalGame.answers[c.id]).length;
  el('capital-random').disabled=el('capital-next').disabled=!remaining;
  el('capital-scope').textContent=remaining?`${scopeLabel()}: ${remaining} left to discover.`:pool().length?`${scopeLabel()} completed. Change filters or try a country again.`:`No countries match ${scopeLabel()}. Change a filter.`;
  capitalMap?.paint();
 }
 function createMap(id,interactive){
  const height=interactive?600:540,s=d3.select('#'+id);s.selectAll('*').remove();
  const projection=d3.geoEquirectangular().scale(1000/(2*Math.PI)).translate([500,height/2]);const geo=d3.geoPath(projection);const group=s.append('g');
  group.append('path').datum(d3.geoGraticule().step([20,20])()).attr('d',geo).attr('class','graticule');
  const context=group.append('g').selectAll('path').data(background).join('path').attr('d',geo).attr('class','territory');
  const land=group.append('g').selectAll('path').data(features.filter(f=>f.geometry)).join('path').attr('d',geo).attr('class','mode-country');
  let pins;
  if(interactive){
   land.classed('interactive',true).on('click',(event,f)=>{event.stopPropagation();selectCapital(f.properties.id);});
   pins=group.append('g').selectAll('g').data(pinData()).join('g').attr('class','mode-capital-pin').on('click',(event,p)=>{event.stopPropagation();selectCapital(p.id);});
   // Country names are safe selection labels; unrevealed capital names never enter the SVG.
   pins.append('title').text(p=>'Capital of '+country(p.id).name);
   pins.append('circle').attr('r',13).attr('cy',-8).attr('fill','transparent').attr('opacity',0);
   pins.append('path').attr('d','M0,0 C-2,-4 -7,-8 -7,-12 A7,7 0 1,1 7,-12 C7,-8 2,-4 0,0Z');pins.append('circle').attr('r',2.3).attr('cy',-12);
  }
  const labels=group.append('g');let borderCenter=null;
  const zoom=d3.zoom().extent([[0,0],[1000,height]]).scaleExtent([1,45]).clickDistance(4).on('zoom',event=>{
   group.attr('transform',event.transform);const k=event.transform.k;
   if(pins)pins.attr('transform',p=>`translate(${projection(p.point)}) scale(${1/k})`);
   labels.selectAll('text').style('font-size',12/k+'px').style('stroke-width',3/k+'px');
   labels.selectAll('circle').attr('r',4/k);
  });
  s.call(zoom).on('dblclick.zoom',null);
  function paint(){
   const selectedId=interactive?capitalGame.selected:border().current?.id,neighbours=interactive?[]:country(selectedId)?.borders||[];
   land.classed('selected',f=>f.properties.id===selectedId).classed('neighbour',f=>neighbours.includes(f.properties.id)).classed('completed',f=>interactive&&capitalGame.answers[f.properties.id]==='correct').classed('uncovered',f=>interactive&&capitalGame.answers[f.properties.id]==='revealed');
   context.attr('fill',null).style('fill',f=>{const owner=metadata.source.territoryOwners[f.properties.name];return owner===selectedId?'#e8c78a':neighbours.includes(owner)?'#579375':null;});
   if(pins){pins.classed('selected',p=>p.id===selectedId).classed('completed',p=>capitalGame.answers[p.id]==='correct').classed('uncovered',p=>capitalGame.answers[p.id]==='revealed');pins.filter(p=>p.id===selectedId).raise();}
  }
  function focus(c){
   const point=projection(c.capitals[0].point);const f=feature(c.id);let span=200;
   if(f?.geometry){const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;const nearest=polygons.map(coordinates=>({type:'Polygon',coordinates})).sort((a,b)=>d3.geoDistance(d3.geoCentroid(a),c.capitals[0].point)-d3.geoDistance(d3.geoCentroid(b),c.capitals[0].point))[0];const bounds=geo.bounds(nearest);span=Math.max(bounds[1][0]-bounds[0][0],(bounds[1][1]-bounds[0][1])*1.5);}
   const k=Math.max(1.8,Math.min(18,550/Math.max(35,span)));s.call(zoom.transform,d3.zoomIdentity.translate(500-point[0]*k,height/2-point[1]*k).scale(k));
  }
  function fitArea(center,scale){
   borderCenter={center,scale};projection.rotate([-center[0],0]);group.selectAll('path').filter(function(){return !this.closest('.mode-capital-pin');}).attr('d',geo);
   labels.selectAll('*').remove();const c=country(border().current.id),ids=[c.id,...c.borders];
   for(const countryId of ids){
    const f=feature(countryId);if(!f?.geometry)continue;
    const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
    const points=polygons.map(coordinates=>d3.geoCentroid({type:'Polygon',coordinates}));
    const point=points.sort((a,b)=>d3.geoDistance(a,center)-d3.geoDistance(b,center))[0];
    const p=projection(point);if(countryId===c.id)labels.append('circle').attr('class','border-location').attr('cx',p[0]).attr('cy',p[1]);labels.append('text').attr('dy','-0.65em').attr('class','mode-map-label').attr('text-anchor','middle').attr('x',p[0]).attr('y',p[1]).text(country(countryId).name);
   }
   // Label overseas territories where the sovereign country's main geometry is elsewhere.
   for(const f of background){const owner=metadata.source.territoryOwners[f.properties.name];if(!ids.includes(owner)||d3.geoDistance(d3.geoCentroid(f),center)>.45)continue;const p=projection(d3.geoCentroid(f));labels.append('text').attr('class','mode-map-label').attr('text-anchor','middle').attr('x',p[0]).attr('y',p[1]).text(country(owner).name+' · '+f.properties.name);}
   const p=projection(center);s.call(zoom.transform,d3.zoomIdentity.translate(500-p[0]*scale,height/2-p[1]*scale).scale(scale));paint();
  }
  s.call(zoom.transform,d3.zoomIdentity);paint();
  return {paint,focus,fitArea,reset(){if(borderCenter)fitArea(borderCenter.center,borderCenter.scale);else s.call(zoom.transform,d3.zoomIdentity);},zoomBy(factor){s.call(zoom.scaleBy,factor);}};
 }
 function buildBorderAreas(c){
  // Separate close-ups keep distant sovereign territories from shrinking the useful map.
  const special={FRA:[['Europe',[3,47],5],['French Guiana',[-54,4],7],['Saint Martin',[-63.05,18.06],45]],GBR:[['Britain & Ireland',[-4,54],7],['Gibraltar',[-5.35,36.12],35],['Cyprus',[33.2,35],30]],DNK:[['Denmark',[9,56],9],['Hans Island · Greenland',[-66.45,80.82],35]],NLD:[['Europe',[5.5,52],9],['Saint Martin',[-63.05,18.06],45]],CAN:[['North America',[-106,56],1.9],['Hans Island · Greenland',[-66.45,80.82],35]]};
  let areas=special[c.id];
  if(!areas){
   const f=feature(c.id),polygons=f?.geometry?(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates):[];
   const largest=polygons.map(coordinates=>({type:'Polygon',coordinates})).sort((a,b)=>d3.geoArea(b)-d3.geoArea(a))[0];
   const center=largest?d3.geoCentroid(largest):c.point;
   const bounds=largest?d3.geoBounds(largest):[[center[0]-1,center[1]-1],[center[0]+1,center[1]+1]];
   let width=(bounds[1][0]-bounds[0][0]+360)%360;const span=Math.max(width,(bounds[1][1]-bounds[0][1])*1.9,10);
   areas=[['Main region',center,Math.max(1.35,Math.min(25,220/span))]];
  }
  const select=el('border-area');select.replaceChildren();areas.forEach((area,index)=>{const option=document.createElement('option');option.value=index;option.textContent=area[0];select.append(option);});
  select.onchange=()=>{const area=areas[Number(select.value)];borderMap.fitArea(area[1],area[2]);};select.onchange();
 }
 el('border-map-reset').onclick=()=>borderMap?.reset();el('capital-map-reset').onclick=()=>capitalMap?.reset();el('capital-zoom-in').onclick=()=>capitalMap?.zoomBy(1.6);el('capital-zoom-out').onclick=()=>capitalMap?.zoomBy(1/1.6);
 async function initialize(){
  setGame(game);
  try{
   const responses=await Promise.all([fetch('countries.json?v=16'),fetch('mode-data.json?v=21')]);if(responses.some(r=>!r.ok))throw new Error('Data unavailable');
   const [world,modeData]=await Promise.all(responses.map(r=>r.json()));metadata=modeData;features=world.countries.map(orientGeometry);background=world.background.map(orientGeometry);catalog=core.makeCatalog(features,metadata);
   borderGames={easy:new core.BorderGame(catalog,saved.borders?.easy),hard:new core.BorderGame(catalog,saved.borders?.hard)};capitalGame=new core.CapitalGame(catalog,saved.capitals);ready=true;setGame(game);
  }catch(error){console.error(error);el('mode-load-status').hidden=false;el('mode-load-status').textContent='The new games couldn’t load. Refresh to try again. The original country map is still available.';}
 }
 initialize();
})();
