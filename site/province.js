(function(){
 'use strict';
 const el=id=>document.getElementById(id),catalog=window.GeominatorProvinces;
 const active=()=>window.GeominatorModes?.activeGame?.startsWith('province');
 function read(key){try{return localStorage.getItem('geominator-province-'+key);}catch{return null;}}
 function write(key,value){try{localStorage.setItem('geominator-province-'+key,value);}catch{el('province-saved').textContent='Progress is available for this visit';}}
 let countryId=read('country')==='FRA'?'FRA':'USA',level=read('division')==='regions'?'regions':'departments';
 let region=read('region')||'',selfcheck=read('style')==='selfcheck';
 let info=catalog.division(countryId,level),game='province',sessions,selfGames;
 let features=[],selected=null,zoom,layer,request=0,drawn='';
 const cache=new Map(),assets=new Map();
 const self=()=>selfGames[game],session=()=>selfcheck?self().timer:sessions[game];
 const locate=()=>game==='province-locate';
 const prompted=()=>locate()||game==='province-from-number';
 const regional=()=>info===catalog.departments&&game!=='province-region';
 const label=f=>info===catalog.departments?f.properties.name+' ('+f.properties.code+')':f.properties.name;
 const gameName=()=>el('game-'+game).textContent;
 function restore(){
  let stored={};try{stored=JSON.parse(localStorage.getItem(info.key)||'{}')||{};}catch{}
  sessions={};selfGames={};
  for(const id of info.games){
   sessions[id]=new CountrySession(stored[id]);sessions[id].startedAt=null;
   const old=stored.selfcheck?.[id]||{};
   selfGames[id]={ratings:old.ratings||{},selected:old.selected||null,shown:false,timer:new CountrySession(old.timer)};
   selfGames[id].timer.startedAt=null;
  }
 }
 restore();
 function persist(){
  const snapshot=s=>({...s.serialize(),elapsedMs:s.elapsed(),startedAt:null});
  const saved={selfcheck:{}};
  for(const id of info.games){
   saved[id]=snapshot(sessions[id]);
   const m=selfGames[id];saved.selfcheck[id]={ratings:m.ratings,selected:m.selected,timer:snapshot(m.timer)};
  }
  try{localStorage.setItem(info.key,JSON.stringify(saved));}catch{el('province-saved').textContent='Progress is available for this visit';}
 }
 function pause(){for(const id of info.games){sessions[id].stop();selfGames[id].timer.stop();}persist();}
 function load(file){
  if(!cache.has(file)){
   const pending=fetch('provinces/'+file+'.json?v=53').then(r=>{
    if(!r.ok)throw Error('Map unavailable');return r.json();
   }).then(data=>assets.set(file,data)).catch(error=>{cache.delete(file);throw error;});
   cache.set(file,pending);
  }
  return cache.get(file);
 }
 function answer(f){
  const p=f.properties;
  switch(game){
   case 'province-capitals':return p.capitals.map(c=>c.name).join(' / ');
   case 'province-region':return p.region.name;
   case 'province-abbreviation':return p.abbreviation;
   default:return label(f);
  }
 }
 function question(f){
  const p=f.properties;
  switch(game){
   case 'province-locate':return 'Find '+p.name+' on the map.';
   case 'province-capitals':return info===catalog.departments?'What’s the préfecture of '+label(f)+'?':'What’s the capital of '+label(f)+'?';
   case 'province-number':return 'What’s the number of '+p.name+'?';
   case 'province-from-number':return 'Which department is '+p.code+'?';
   case 'province-region':return 'Which region contains '+p.name+'?';
   case 'province-abbreviation':return 'What’s the postal abbreviation for '+p.name+'?';
   default:return 'What’s this '+info.unit+'?';
  }
 }
 function accepted(p){
  const names=[p.name,...(p.aliases||[])];
  const codes=p.code&&/^\d+$/.test(p.code)?[p.code,String(Number(p.code))]:[p.code];
  switch(game){
   case 'province-capitals':return p.capitals.flatMap(c=>[c.name,...(c.aliases||[])]);
   case 'province-abbreviation':return [p.abbreviation];
   case 'province-region':return [p.region.name,...p.region.aliases];
   case 'province-number':return codes;
   case 'province-from-number':return names;
   default:return info===catalog.departments?[...names,...codes,...names.flatMap(name=>[name+' ('+p.code+')',p.code+' '+name])]:names;
  }
 }
 function answered(f){return selfcheck?!!self().ratings[f.id]:session().solved.has(f.id);}
 function select(f,focus=true){
  selected=f;
  const done=answered(f);
  el('province-input').value='';
  if(selfcheck){
   self().selected=f.id;self().shown=done;
   el('province-feedback').textContent=done?(self().ratings[f.id]==='yes'?'Pass.':'Fail.'):'Think of the answer, then reveal.';
  }else{
   el('province-feedback').textContent=done?(session().revealed.has(f.id)?'Answer uncovered.':'Already correct.'):'';
  }
  render();
  if(focus&&!done&&!selfcheck&&!locate())el('province-input').focus({preventScroll:true});
 }
 function random(focus=true){
  const pool=features.filter(f=>!answered(f));
  if(!pool.length){
   selected=null;
   if(selfcheck){self().selected=null;self().shown=false;}
   el('province-feedback').textContent=selfcheck?'You’ve reviewed every '+info.unit+' in this selection.':'Selection complete.';
   render();return;
  }
  const choices=pool.length>1?pool.filter(f=>f!==selected):pool;
  select(choices[randomIndex(choices.length)],focus);
 }
 function start(){
  selected=null;el('province-input').value='';
  if(selfcheck){
   const f=features.find(f=>f.id===self().selected&&!answered(f));
   if(f)select(f);else random(false);
  }else if(prompted())random(false);
  else{el('province-feedback').textContent='';render();}
 }
 function setStyle(value){
  if(selfcheck===value)return;
  pause();selfcheck=value;write('style',value?'selfcheck':'type');
  controls();if(features.length)start();else render();
 }
 function tick(){
  const seconds=Math.floor(session().elapsed()/1000);
  el('province-time').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 }
 function controls(){
  el('province-country').value=countryId;
  el('province-division-field').hidden=countryId!=='FRA';el('province-division').value=level;
  el('province-region-field').hidden=!regional();
  if(regional())catalog.regionOptions(el('province-region'),assets.get('FRA-regions'),region);
  el('game-province-capitals').textContent=info===catalog.departments?'Préfecture':'Capital';
  for(const b of document.querySelectorAll('[data-province-game]')){
   b.hidden=!info.games.includes(b.dataset.provinceGame);b.setAttribute('aria-pressed',String(b.dataset.provinceGame===game));
  }
  el('province-style-type').textContent=locate()?'Select on map':'Type answers';
  el('province-style-type').setAttribute('aria-pressed',String(!selfcheck));el('province-style-selfcheck').setAttribute('aria-pressed',String(selfcheck));
  el('province-workspace').classList.toggle('review-layout',selfcheck);
  el('province-workspace').classList.toggle('locate-game',locate());
  const count=features.length||info.count,summary=count+' '+(count===1?info.unit:info.plural);
  const area=regional()&&region&&features.length?features[0].properties.region.name:info.name;
  el('province-country-note').textContent=summary;
  el('province-map-heading').textContent=(area+' · '+summary).toUpperCase();
  el('province-map-note').textContent=regional()&&region?'Departments in '+area:info.note;
  el('province-map').setAttribute('aria-label',area+' · '+summary);
  el('province-scope').textContent=info.scope;
  el('coverage').querySelector('span').textContent=summary;
  el('province-attribution').innerHTML=countryId==='FRA'?'<a href="https://www.data.gouv.fr/datasets/contours-administratifs" target="_blank" rel="noopener">IGN / data.gouv.fr · ODbL</a><br><a href="https://www.insee.fr/fr/information/8740222" target="_blank" rel="noopener">INSEE COG 2026</a> · Lakes: Natural Earth':'Boundaries and lakes: Natural Earth · Public domain';
 }
 function render(){
  if(!active())return;
  const s=session(),m=self(),rated=selected&&m.ratings[selected.id],done=selected&&answered(selected);
  const reviewed=features.filter(answered).length,finished=features.length>0&&reviewed===features.length;
  const count=features.length||info.count;
  el('province-input').placeholder=game==='province-number'?'Department number':game==='province-from-number'?'Department name':game==='province-abbreviation'?'Two letters':game==='province'&&info===catalog.departments?'Name or department number':'Type your answer';
  el('province-self-actions').hidden=!selfcheck;el('province-reveal').hidden=!selfcheck||!selected||done;
  el('province-next').hidden=el('province-revise').hidden=!selfcheck||!rated;
  el('province-revise').textContent=rated==='yes'?'Mark as Fail':'Mark as Pass';el('province-revise').dataset.rating=rated||'';
  el('province-random').firstChild.textContent=(selfcheck||prompted()?'Next ':'Random ')+info.unit+' ';
  el('province-shortcut').textContent='Tab: '+(selfcheck||prompted()?'next ':'random ')+info.unit;
  el('province-random').disabled=!features.length||finished;
  el('province-reset').disabled=!features.length;
  el('province-question').textContent=selected?(done?answer(selected):question(selected)):!features.length?'Loading map…':finished?'Selection complete':'Choose a '+info.unit+' on the map.';
  el('province-form').hidden=selfcheck||locate()||!selected||done;
  el('province-uncover').hidden=selfcheck||!selected||done;
  el('province-unguess').hidden=selfcheck||!done;
  el('province-unguess').textContent='Try this '+info.unit+' again';
  el('province-continue').hidden=selfcheck||!prompted()||!done||finished;
  el('province-score').innerHTML=reviewed+' <span>/ '+count+'</span>';
  el('province-score-label').textContent=gameName()+' · '+(selfcheck?'Reviewed':'Completed');
  el('province-wrong-label').textContent=selfcheck?'To learn':'Incorrect';
  el('province-uncovered-count').parentElement.hidden=selfcheck;
  el('province-uncovered-count').textContent=features.filter(f=>s.revealed.has(f.id)).length;
  el('province-wrong').textContent=features.filter(f=>selfcheck?m.ratings[f.id]==='no':s.wrong.has(f.id)).length;
  if(layer){
   const interactive=!prompted()||(locate()&&!selfcheck&&selected&&!done);
   layer.selectAll('.province-state')
    .classed('selected',f=>f===selected&&(!prompted()||!!done))
    .classed('solved',f=>selfcheck?m.ratings[f.id]==='yes':s.solved.has(f.id))
    .classed('revealed',f=>selfcheck?m.ratings[f.id]==='no':s.revealed.has(f.id))
    .attr('tabindex',interactive?0:null).attr('role',interactive?'button':'img')
    .style('cursor',interactive?'pointer':'default')
    .attr('aria-label',f=>answered(f)||game==='province-capitals'?label(f):'Unanswered '+info.unit);
   layer.selectAll('.province-capital').attr('display',game==='province-capitals'?null:'none');
  }
  if(finished)s.stop();persist();tick();
 }
 function complete(reveal=false){
  if(!selected||selfcheck||answered(selected))return;
  session().complete(selected.id,{reveal});render();
  el('province-feedback').textContent=reveal?'Answer uncovered: '+answer(selected):'Correct! '+answer(selected);
 }
 function miss(){
  session().miss(selected.id);el('province-feedback').textContent='Not quite. Try again.';render();
 }
 function mapPick(f){
  if(!prompted()){select(f);return;}
  if(!locate()||selfcheck||!selected||answered(selected))return;
  if(f===selected)complete();else miss();
 }
 function draw(){
  const svg=d3.select('#province-map');svg.selectAll('*').remove();layer=svg.append('g');
  const views=catalog.views(countryId,features),lakes=assets.get('lakes');
  for(const [i,view] of views.entries()){
   const group=layer.append('g').attr('class','province-view'),path=d3.geoPath(view.projection);
   if(view.box)group.append('rect').attr('class','province-inset').attr('x',view.box[0][0]).attr('y',view.box[0][1]).attr('width',175).attr('height',100);
   group.selectAll('.province-state').data(view.items).join('path').attr('class','province-state').attr('d',path).attr('tabindex',0).attr('role','button').on('click',(e,f)=>mapPick(f)).on('keydown',(e,f)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();mapPick(f);}});
   // Cartographic context only: never participates in targets, scores or keyboard navigation.
   if(i===0)group.append('g').attr('class','province-lakes').attr('aria-hidden','true').attr('pointer-events','none').selectAll('path').data(lakes.features.filter(f=>f.properties.countryIds.includes(countryId))).join('path').attr('d',path);
   group.selectAll('.province-capital').data(view.items).join('circle').attr('class','province-capital').attr('r',3).attr('cx',f=>view.projection(f.properties.capitals[0].point)?.[0]).attr('cy',f=>view.projection(f.properties.capitals[0].point)?.[1]);
  }
  zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([1,20]).on('zoom',e=>layer.attr('transform',e.transform));svg.call(zoom).call(zoom.transform,d3.zoomIdentity);
 }
 async function open(next){
  if(!info.games.includes(next)){window.GeominatorModes.open('province');return;}
  const ticket=++request;
  game=next;selected=null;
  const signature=info.file+':'+(regional()?region:'');
  if(drawn===signature){controls();start();return;}
  drawn='';features=[];layer=zoom=null;
  d3.select('#province-map').selectAll('*').remove();
  controls();render();el('province-feedback').textContent='';
  try{
   const files=catalog.files(info);
   if(!files.every(file=>assets.has(file)))await Promise.all(files.map(load));
   if(ticket!==request||!active())return;
   const all=catalog.collection(info,file=>assets.get(file));
   if(regional()&&region&&!all.some(f=>f.properties.region.id===region)){region='';write('region','');}
   features=regional()&&region?all.filter(f=>f.properties.region.id===region):all;
   draw();drawn=signature;
  }catch(error){
   if(ticket===request){console.error(error);el('province-question').textContent='Map could not load.';el('province-feedback').textContent='Open Province again to retry.';}
   return;
  }
  controls();start();
 }
 function switchDivision(country,division){
  pause();countryId=country;level=division;
  write('country',countryId);write('division',level);
  info=catalog.division(countryId,level);restore();
  return open(game);
 }
 el('province-country').onchange=()=>switchDivision(el('province-country').value,level);
 el('province-division').onchange=()=>switchDivision(countryId,el('province-division').value);
 el('province-region').onchange=()=>{
  pause();region=el('province-region').value;write('region',region);return open(game);
 };
 el('province-form').onsubmit=e=>{
  e.preventDefault();if(selfcheck||locate()||!selected||answered(selected))return;
  const normalize=GeominatorGames.normalize,value=normalize(el('province-input').value);if(!value)return;
  if(accepted(selected.properties).some(a=>normalize(a)===value))complete();
  else{miss();el('province-input').select();}
 };
 el('province-uncover').onclick=()=>complete(true);
 el('province-unguess').onclick=()=>{if(selected&&!selfcheck){session().unguess(selected.id);select(selected);}};
 el('province-continue').onclick=el('province-random').onclick=()=>random();
 el('province-reset').onclick=()=>{
  const area=regional()&&region?features[0]?.properties.region.name:info.name;
  showDialog('Reset '+gameName()+'?', '<p>Clear '+info.plural+' progress for '+area+' in this game and play style in this browser? '+
   (regional()&&region?'These departments also count in the national total. The shared timer will be kept.':'Other games and divisions keep their scores.')+
   '</p><div class="round-actions"><button id="province-confirm-reset" class="primary-button">Reset this game</button><button id="province-cancel-reset" class="text-button">Keep playing</button></div>');
  el('province-cancel-reset').onclick=()=>el('info-dialog').close();
  el('province-confirm-reset').onclick=()=>{
   const s=session();s.stop();
   if(regional()&&region){
    for(const f of features){s.solved.delete(f.id);s.revealed.delete(f.id);s.wrong.delete(f.id);if(selfcheck)delete self().ratings[f.id];}
   }else{ s.reset();if(selfcheck)self().ratings={}; }
   if(selfcheck)self().selected=null;
   start();el('info-dialog').close();
  };
 };
 el('province-zoom-in').onclick=()=>zoom&&d3.select('#province-map').call(zoom.scaleBy,1.7);
 el('province-zoom-out').onclick=()=>zoom&&d3.select('#province-map').call(zoom.scaleBy,1/1.7);
 el('province-fit').onclick=()=>zoom&&d3.select('#province-map').call(zoom.transform,d3.zoomIdentity);
 el('province-style-type').onclick=()=>setStyle(false);el('province-style-selfcheck').onclick=()=>setStyle(true);
 function rate(known){
  if(!selfcheck||!selected||!self().shown)return;
  if(!self().ratings[selected.id])self().timer.complete(selected.id);
  self().ratings[selected.id]=known?'yes':'no';self().timer.wrong[known?'delete':'add'](selected.id);
  el('province-feedback').textContent=known?'Pass.':'Fail.';render();
 }
 el('province-reveal').onclick=()=>{
  if(!selfcheck||!selected||answered(selected))return;
  self().shown=true;rate(true);el('province-next').focus({preventScroll:true});
 };
 el('province-next').onclick=()=>{random();if(!el('province-reveal').hidden)el('province-reveal').focus({preventScroll:true});};
 el('province-revise').onclick=()=>{if(selfcheck&&selected&&answered(selected))rate(self().ratings[selected.id]!=='yes');};
 function handleKeydown(e){
  if(el('info-dialog').open||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.closest?.('.game-navigation,.mode-switch,select'))return true;
  if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();if(!e.repeat&&features.length)random();}
  return true;
 }
 function showInfo(){
  const local=countryId==='FRA'?'Choose Régions or Départements. For departments, Number asks for the code (including 2A or 2B), From number asks for the name and Région asks for the parent region. The region filter narrows practice and counts toward the national total. Région always uses all departments.':'Abbreviation asks for the two-letter US postal code.';
  showDialog('Province games','<p>'+info.scope+' '+local+'</p><p>Select an outline or use Tab for a random prompt. In Locate, choose the named area on the map. In Self-check, think of the answer before revealing it. Reveal records a pass which you can change to a fail.</p><p>Scores and time are separate for each country, division, game and play style. They stay in this browser on this device.</p>');
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 window.addEventListener('pagehide',pause);setInterval(()=>{if(active())tick();},1000);
 function entry(f){
  const value=answer(f);
  return {id:f.id,name:value===label(f)?value:value+' — '+label(f)};
 }
 window.GeominatorFailures?.register('province-wrong',()=>features.filter(f=>selfcheck?self().ratings[f.id]==='no':session().wrong.has(f.id)).map(entry));
 window.GeominatorFailures?.registerUncovered('province-uncovered-count',()=>selfcheck?[]:features.filter(f=>session().revealed.has(f.id)).map(entry));
 window.GeominatorProvince={open,pause,handleKeydown,showInfo};
 if(active())open(window.GeominatorModes.activeGame);
})();
