(function(){
 'use strict';
 const el=id=>document.getElementById(id);
 let countryId='USA';try{if(localStorage.getItem('geominator-province-country')==='FRA')countryId='FRA';}catch{}
 const config={USA:{name:'United States',unit:'state',plural:'states',count:50,note:'Alaska and Hawaii shown as insets',scope:'The 50 US states. Washington, DC and territories are not states.'},FRA:{name:'France',unit:'department',plural:'departments',count:101,note:'Metropolitan France · overseas departments in separate insets',scope:'101 départements: 96 metropolitan and 5 overseas. Answer with the name or department number. Reveals show both. Capitals are the departmental prefectures.'}};
 const info=()=>config[countryId],key=()=>countryId==='FRA'?'geominator-province-FRA-departments-v1':'geominator-province-USA-v1';
 let sessions,selfGames,selfcheck=false;try{selfcheck=localStorage.getItem('geominator-province-style')==='selfcheck';}catch{}
 function restore(){
  let stored={};try{stored=JSON.parse(localStorage.getItem(key())||'{}')||{};}catch{}
  sessions={province:new CountrySession(stored.province),'province-capitals':new CountrySession(stored['province-capitals'])};
  selfGames={};for(const id of ['province','province-capitals']){const old=stored.selfcheck?.[id]||{};selfGames[id]={ratings:old.ratings||{},selected:old.selected||null,shown:false,timer:new CountrySession(old.timer)};selfGames[id].timer.startedAt=null;}
  for(const s of Object.values(sessions))s.startedAt=null;
 }
 restore();
 let features=[],selected=null,game='province',zoom,layer,loadedCountry=null,request=0;
 const cache=new Map();
 function json(file){if(!cache.has(file))cache.set(file,fetch('provinces/'+file+'.json?v=53').then(r=>{if(!r.ok)throw Error('Map could not load');return r.json();}).catch(e=>{cache.delete(file);throw e;}));return cache.get(file);}
 const active=()=>window.GeominatorModes?.activeGame?.startsWith('province'),session=()=>selfcheck?selfGames[game].timer:sessions[game],capital=()=>game==='province-capitals';
 const normalize=GeominatorGames.normalize;
 const self=()=>selfGames[game];
 const label=f=>countryId==='FRA'?`${f.properties.name} (${f.properties.code})`:f.properties.name;
 function persist(){try{const saved=Object.fromEntries(Object.entries(sessions).map(([k,v])=>[k,{...v.serialize(),elapsedMs:v.elapsed(),startedAt:null}]));saved.selfcheck=Object.fromEntries(Object.entries(selfGames).map(([k,m])=>[k,{ratings:m.ratings,selected:m.selected,timer:{...m.timer.serialize(),elapsedMs:m.timer.elapsed(),startedAt:null}}]));localStorage.setItem(key(),JSON.stringify(saved));}catch{el('province-saved').textContent='Progress is available for this visit';}}
 function pause(){for(const s of [...Object.values(sessions),...Object.values(selfGames).map(m=>m.timer)])s.stop();persist();}
 function answer(f){return capital()?f.properties.capitals.map(c=>c.name).join(' / '):label(f);}
 function nextSelf(){
  if(!features.length)return;
  let remaining=features.filter(f=>!self().ratings[f.properties.id]);
  if(remaining.length>1)remaining=remaining.filter(f=>f!==selected);
  const f=remaining.length?remaining[randomIndex(remaining.length)]:null;selected=f||null;self().selected=f?.properties.id||null;self().shown=false;el('province-feedback').textContent=f?'Think of the answer, then reveal.':'You’ve reviewed every '+info().unit+'. Reset to start another pass.';render();
 }
 function restoreSelfSelection(){selected=features.find(f=>f.properties.id===self().selected&&!self().ratings[f.properties.id])||null;self().shown=false;if(!selected)nextSelf();else render();}
 function setStyle(value){if(selfcheck===value)return;pause();selfcheck=value;try{localStorage.setItem('geominator-province-style',value?'selfcheck':'type');}catch{}selected=null;if(selfcheck)restoreSelfSelection();else{el('province-feedback').textContent='Select a '+info().unit+', or choose Random '+info().unit+'.';render();}}
 function render(){
  el('province-workspace').classList.toggle('review-layout',selfcheck);
  el('province-input').placeholder=countryId==='FRA'&&!capital()?'Name or department number':'Type your answer';
  el('province-attribution').innerHTML=countryId==='FRA'?'<a href="https://www.data.gouv.fr/datasets/contours-administratifs" target="_blank" rel="noopener">France boundaries: IGN / data.gouv.fr · ODbL</a><br>Capitals: INSEE COG 2026 · Lakes: Natural Earth':'Boundaries and lakes: Natural Earth · Public domain';
  el('province-country').value=countryId;el('province-map-heading').textContent=info().name.toUpperCase()+' · '+info().count+' '+info().plural.toUpperCase();el('province-map-note').textContent=info().note;el('province-scope').textContent=info().scope;el('province-country-note').textContent=info().count+' '+info().plural;el('province-random').firstChild.textContent='Random '+info().unit+' ';el('province-shortcut').textContent='Tab: '+(selfcheck?'next ':'random ')+info().unit;el('province-map').setAttribute('aria-label','Select a '+info().unit+' in '+info().name);el('game-province').querySelector('span').textContent=info().plural;el('game-province-capitals').querySelector('span').textContent=info().unit+' capitals';if(active())el('coverage').querySelector('span').textContent=info().count+' '+info().name+' '+info().plural;
  const s=session(),m=self(),rated=selected&&m.ratings[selected.properties.id],shown=selfcheck&&m.shown,done=selected&&(selfcheck?shown:s.solved.has(selected.properties.id));
  el('province-style').hidden=!active();el('province-style-type').setAttribute('aria-pressed',String(!selfcheck));el('province-style-selfcheck').setAttribute('aria-pressed',String(selfcheck));
  el('province-self-actions').hidden=!selfcheck;el('province-reveal').hidden=!selfcheck||!selected||shown;el('province-next').hidden=!selfcheck||!rated;el('province-revise').hidden=!selfcheck||!rated;el('province-revise').textContent=rated==='yes'?'Mark as Fail':'Mark as Pass';el('province-revise').dataset.rating=rated||'';
  el('province-random').firstChild.textContent=(selfcheck?'Next ':'Random ')+info().unit+' ';
  el('province-wrong-label').textContent=selfcheck?'To learn':'Incorrect';el('province-uncovered-count').parentElement.hidden=selfcheck;el('province-uncovered-count').textContent=s.revealed.size;
  el('province-question').textContent=selected?(done?answer(selected):capital()?`What’s the capital of ${label(selected)}?`:`What’s this ${info().unit}?`):`Choose a ${info().unit} on the map.`;
  el('province-form').hidden=el('province-uncover').hidden=selfcheck||!selected||done;el('province-unguess').hidden=selfcheck||!done;
  el('province-unguess').textContent=capital()?'Unguess this capital':'Unguess this '+info().unit;
  const reviewed=selfcheck?Object.keys(m.ratings).length:s.solved.size;el('province-score').innerHTML=reviewed+' <span>/ '+info().count+'</span>';el('province-score-label').textContent=capital()?'Capitals named':info().plural[0].toUpperCase()+info().plural.slice(1)+' named';el('province-wrong').textContent=selfcheck?Object.values(m.ratings).filter(r=>r==='no').length:s.wrong.size;if(selfcheck)el('province-score-label').textContent=info().plural[0].toUpperCase()+info().plural.slice(1)+' reviewed';
  el('province-random').disabled=!features.length||reviewed===features.length;
  if(layer){layer.selectAll('.province-state').classed('selected',f=>f===selected).classed('solved',f=>selfcheck?m.ratings[f.properties.id]==='yes':s.solved.has(f.properties.id)).classed('revealed',f=>selfcheck?m.ratings[f.properties.id]==='no':s.revealed.has(f.properties.id)).attr('aria-label',f=>((selfcheck?(!!m.ratings[f.properties.id]||(f===selected&&shown)):s.solved.has(f.properties.id))||capital())?label(f):'Unanswered '+info().unit);layer.selectAll('.province-capital').attr('display',capital()?null:'none');}
  if(reviewed===info().count)s.stop();persist();tick();
 }
 function select(f,focus=true){if(selfcheck){selected=f;self().selected=f.properties.id;self().shown=!!self().ratings[f.properties.id];el('province-feedback').textContent=self().shown?(self().ratings[f.properties.id]==='yes'?'Pass.':'Fail.'):'Think of the answer, then reveal.';render();return;}selected=f;el('province-feedback').textContent=session().solved.has(f.properties.id)?(session().revealed.has(f.properties.id)?'Answer uncovered.':'Already correct.') :'';el('province-input').value='';render();if(focus&&!session().solved.has(f.properties.id))el('province-input').focus({preventScroll:true});}
 function random(){if(selfcheck){nextSelf();return;}const pool=features.filter(f=>!session().solved.has(f.properties.id)&&f!==selected);const choices=pool.length?pool:features.filter(f=>!session().solved.has(f.properties.id));if(choices.length)select(choices[randomIndex(choices.length)]);}
 function complete(reveal=false){session().complete(selected.properties.id,{reveal});render();el('province-feedback').textContent=reveal?'Answer uncovered: '+answer(selected):'Correct! '+answer(selected);}
 function tick(){const seconds=Math.floor(session().elapsed()/1000);el('province-time').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
 function draw(lakes){
  const svg=d3.select('#province-map');svg.selectAll('*').remove();layer=svg.append('g');
  const collection=items=>({type:'FeatureCollection',features:items});
  let views;
  if(countryId==='USA')views=[{items:features,projection:d3.geoAlbersUsa().fitExtent([[25,25],[975,575]],collection(features))}];
  else{
   const metro=features.filter(f=>{const p=f.properties.capitals[0].point;return p[0]>-6&&p[0]<11&&p[1]>40&&p[1]<52;});
   views=[{items:metro,projection:d3.geoConicConformal().parallels([44,49]).rotate([-3,0]).fitExtent([[25,20],[755,580]],collection(metro)).clipExtent([[15,10],[775,590]])}];
   features.filter(f=>!metro.includes(f)).forEach((f,i)=>{const box=[[805,15+i*116],[980,115+i*116]];views.push({items:[f],box,projection:d3.geoMercator().fitExtent([[box[0][0]+12,box[0][1]+10],[box[1][0]-12,box[1][1]-10]],f).clipExtent(box)});});
  }
  for(const [i,view] of views.entries()){
   const group=layer.append('g').attr('class','province-view'),path=d3.geoPath(view.projection);
   if(view.box)group.append('rect').attr('class','province-inset').attr('x',view.box[0][0]).attr('y',view.box[0][1]).attr('width',175).attr('height',100);
   group.selectAll('.province-state').data(view.items).join('path').attr('class','province-state').attr('d',path).attr('tabindex',0).attr('role','button').on('click',(e,f)=>select(f)).on('keydown',(e,f)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();select(f);}});
   // Cartographic context only: never participates in targets, scores or keyboard navigation.
   if(i===0)group.append('g').attr('class','province-lakes').attr('aria-hidden','true').attr('pointer-events','none').selectAll('path').data(lakes.features.filter(f=>f.properties.countryIds.includes(countryId))).join('path').attr('d',path);
   group.selectAll('.province-capital').data(view.items).join('circle').attr('class','province-capital').attr('r',3).attr('cx',f=>view.projection(f.properties.capitals[0].point)?.[0]).attr('cy',f=>view.projection(f.properties.capitals[0].point)?.[1]);
  }
  zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([1,20]).on('zoom',e=>layer.attr('transform',e.transform));svg.call(zoom).call(zoom.transform,d3.zoomIdentity);
 }
 async function open(next){
  game=next;selected=null;render();if(loadedCountry===countryId){if(selfcheck){restoreSelfSelection();return;}el('province-feedback').textContent='Select a '+info().unit+', or choose Random '+info().unit+'.';return;}
  const ticket=++request,id=countryId;el('province-feedback').textContent='Loading map…';
  try{const [data,lakes]=await Promise.all([json(id),json('lakes')]);if(ticket!==request||id!==countryId)return;features=data.features;draw(lakes);loadedCountry=id;if(selfcheck){restoreSelfSelection();return;}el('province-feedback').textContent='Select a '+info().unit+', or choose Random '+info().unit+'.';render();}
  catch{if(ticket===request)el('province-feedback').textContent='Map could not load. Reopen Province to retry.';}
 }
 el('province-country').onchange=async()=>{const next=el('province-country').value;if(!config[next]||next===countryId)return;pause();countryId=next;restore();selected=null;features=[];loadedCountry=null;layer=null;zoom=null;d3.select('#province-map').selectAll('*').remove();try{localStorage.setItem('geominator-province-country',countryId);}catch{}await open(game);};
 el('province-form').onsubmit=e=>{e.preventDefault();if(selfcheck||!selected||session().solved.has(selected.properties.id))return;const value=normalize(el('province-input').value);if(!value)return;const p=selected.properties,aliases=capital()?p.capitals.flatMap(c=>[c.name,...(c.aliases||[])]):[p.name,...(p.aliases||[])];if(!capital()&&countryId==='FRA'&&p.code)aliases.push(p.code,...(/^\d+$/.test(p.code)?[String(Number(p.code))]:[]),...[p.name,...(p.aliases||[])].flatMap(name=>[name+' ('+p.code+')',p.code+' '+name]));if(aliases.some(a=>normalize(a)===value))complete();else{session().miss(p.id);el('province-feedback').textContent='Not quite. Try again.';render();el('province-input').select();}};
 el('province-uncover').onclick=()=>{if(selected)complete(true);};el('province-unguess').onclick=()=>{if(selected){session().unguess(selected.properties.id);select(selected);}};
 el('province-random').onclick=random;
 el('province-reset').onclick=()=>{showDialog('Reset '+(capital()?info().name+' capitals':info().name+' '+info().plural)+'?','<p>This clears only this Province game’s progress for the selected country and play style on this device.</p><div class="round-actions"><button id="province-confirm-reset" class="primary-button">Reset this game</button><button id="province-cancel-reset" class="text-button">Keep playing</button></div>');el('province-cancel-reset').onclick=()=>el('info-dialog').close();el('province-confirm-reset').onclick=()=>{if(selfcheck){self().ratings={};self().selected=null;self().shown=false;self().timer.reset();selected=null;nextSelf();}else{session().reset();selected=null;}el('province-feedback').textContent='Choose a '+info().unit+' to begin again.';render();el('info-dialog').close();};};
 el('province-zoom-in').onclick=()=>zoom&&d3.select('#province-map').call(zoom.scaleBy,1.7);el('province-zoom-out').onclick=()=>zoom&&d3.select('#province-map').call(zoom.scaleBy,1/1.7);el('province-fit').onclick=()=>zoom&&d3.select('#province-map').call(zoom.transform,d3.zoomIdentity);
 el('province-style-type').onclick=()=>setStyle(false);el('province-style-selfcheck').onclick=()=>setStyle(true);
 el('province-reveal').onclick=()=>{if(!selfcheck||!selected||self().ratings[selected.properties.id])return;self().shown=true;rate(true);el('province-next').focus({preventScroll:true});};
 function rate(known){if(!selfcheck||!selected||!self().shown)return;if(!self().ratings[selected.properties.id])self().timer.complete(selected.properties.id);self().ratings[selected.properties.id]=known?'yes':'no';self().timer.wrong[known?'delete':'add'](selected.properties.id);el('province-feedback').textContent=known?'Pass.':'Fail.';render();}
 el('province-next').onclick=()=>{nextSelf();if(!el('province-reveal').hidden)el('province-reveal').focus({preventScroll:true});};el('province-revise').onclick=()=>{if(selfcheck&&selected&&self().ratings[selected.properties.id])rate(self().ratings[selected.properties.id]!=='yes');};
 function handleKeydown(e){if(el('info-dialog').open||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.closest?.('.game-navigation,.mode-switch,select'))return true;if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();if(!e.repeat)random();}return true;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});window.addEventListener('pagehide',pause);setInterval(()=>{if(active())tick();},1000);
 window.GeominatorFailures?.register('province-wrong',()=>features.filter(f=>selfcheck?self().ratings[f.properties.id]==='no':session().wrong.has(f.properties.id)).map(f=>({id:f.properties.id,name:capital()?answer(f)+' — '+label(f):label(f)})));
 window.GeominatorFailures?.registerUncovered('province-uncovered-count',()=>selfcheck?[]:features.filter(f=>session().revealed.has(f.properties.id)).map(f=>({id:f.properties.id,name:capital()?answer(f)+' — '+label(f):label(f)})));
 window.GeominatorProvince={open,pause,handleKeydown};if(active())open(window.GeominatorModes.activeGame);
})();
