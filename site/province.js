(function(){
 'use strict';
 const el=id=>document.getElementById(id),key='geominator-province-USA-v1';
 let stored={};try{stored=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}
 const sessions={province:new CountrySession(stored.province),'province-capitals':new CountrySession(stored['province-capitals'])};
 for(const session of Object.values(sessions))session.startedAt=null;
 let features=[],selected=null,game='province',loading=null,zoom,layer,projection;
 const active=()=>window.GeominatorModes?.activeGame?.startsWith('province'),session=()=>sessions[game],capital=()=>game==='province-capitals';
 const normalize=GeominatorGames.normalize;
 function persist(){try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(Object.entries(sessions).map(([k,v])=>[k,{...v.serialize(),elapsedMs:v.elapsed(),startedAt:null}]))));}catch{el('province-saved').textContent='Progress is available for this visit';}}
 function pause(){for(const s of Object.values(sessions))s.stop();persist();}
 function answer(f){return capital()?f.properties.capitals.map(c=>c.name).join(' / '):f.properties.name;}
 function render(){
  const s=session(),done=selected&&s.solved.has(selected.properties.id);
  el('province-question').textContent=selected?(done?answer(selected):capital()?`What’s the capital of ${selected.properties.name}?`:'What’s this state?'):'Choose a state on the map.';
  el('province-form').hidden=el('province-uncover').hidden=!selected||done;el('province-unguess').hidden=!done;
  el('province-unguess').textContent=capital()?'Unguess this capital':'Unguess this state';
  el('province-score').innerHTML=s.solved.size+' <span>/ 50</span>';el('province-score-label').textContent=capital()?'State capitals named':'States named';el('province-wrong').textContent=s.wrong.size;
  el('province-random').disabled=!features.length||s.solved.size===features.length;
  if(layer){layer.selectAll('.province-state').classed('selected',f=>f===selected).classed('solved',f=>s.solved.has(f.properties.id)).classed('revealed',f=>s.revealed.has(f.properties.id)).attr('aria-label',f=>s.solved.has(f.properties.id)||capital()?f.properties.name:'Unanswered state');layer.selectAll('.province-capital').attr('display',capital()?null:'none');}
  if(s.solved.size===50)s.stop();persist();tick();
 }
 function select(f,focus=true){selected=f;el('province-feedback').textContent=session().solved.has(f.properties.id)?(session().revealed.has(f.properties.id)?'Answer uncovered.':'Already correct.') :'';el('province-input').value='';render();if(focus&&!session().solved.has(f.properties.id))el('province-input').focus({preventScroll:true});}
 function random(){const pool=features.filter(f=>!session().solved.has(f.properties.id)&&f!==selected);const choices=pool.length?pool:features.filter(f=>!session().solved.has(f.properties.id));if(choices.length)select(choices[randomIndex(choices.length)]);}
 function complete(reveal=false){session().complete(selected.properties.id,{reveal});render();el('province-feedback').textContent=reveal?'Answer uncovered: '+answer(selected):'Correct! '+answer(selected);}
 function tick(){const seconds=Math.floor(session().elapsed()/1000);el('province-time').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
 async function load(){
  if(features.length)return;
  if(!loading)loading=fetch('provinces/USA.json').then(r=>{if(!r.ok)throw Error('States could not load');return r.json();}).then(data=>{
   features=data.features;projection=d3.geoAlbersUsa().fitExtent([[25,25],[975,575]],{type:'FeatureCollection',features});
   const svg=d3.select('#province-map');layer=svg.append('g');const path=d3.geoPath(projection);
   layer.selectAll('path').data(features).join('path').attr('class','province-state').attr('d',path).attr('tabindex',0).attr('role','button').on('click',(e,f)=>select(f)).on('keydown',(e,f)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();select(f);}});
   layer.selectAll('circle').data(features).join('circle').attr('class','province-capital').attr('r',3).attr('cx',f=>projection(f.properties.capitals[0].point)?.[0]).attr('cy',f=>projection(f.properties.capitals[0].point)?.[1]);
   zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([1,20]).on('zoom',e=>layer.attr('transform',e.transform));svg.call(zoom);el('province-feedback').textContent='Select a state, or choose Random state.';
  }).catch(error=>{loading=null;el('province-feedback').textContent='States could not load. Reopen Province to retry.';throw error;});
  return loading;
 }
 async function open(next){game=next;selected=null;render();try{await load();if(active())render();}catch{}}
 el('province-form').onsubmit=e=>{e.preventDefault();if(!selected||session().solved.has(selected.properties.id))return;const value=normalize(el('province-input').value);if(!value)return;const p=selected.properties,aliases=capital()?p.capitals.flatMap(c=>[c.name,...(c.aliases||[])]):[p.name,...(p.aliases||[])];if(aliases.some(a=>normalize(a)===value))complete();else{session().miss(p.id);el('province-feedback').textContent='Not quite. Try again.';render();el('province-input').select();}};
 el('province-uncover').onclick=()=>{if(selected)complete(true);};el('province-unguess').onclick=()=>{if(selected){session().unguess(selected.properties.id);select(selected);}};
 el('province-random').onclick=random;
 el('province-reset').onclick=()=>{showDialog('Reset '+(capital()?'state capitals':'US states')+'?','<p>This clears only this Province game’s progress on this device.</p><div class="round-actions"><button id="province-confirm-reset" class="primary-button">Reset this game</button><button id="province-cancel-reset" class="text-button">Keep playing</button></div>');el('province-cancel-reset').onclick=()=>el('info-dialog').close();el('province-confirm-reset').onclick=()=>{session().reset();selected=null;el('province-feedback').textContent='Choose a state to begin again.';render();el('info-dialog').close();};};
 el('province-zoom-in').onclick=()=>zoom&&d3.select('#province-map').call(zoom.scaleBy,1.7);el('province-zoom-out').onclick=()=>zoom&&d3.select('#province-map').call(zoom.scaleBy,1/1.7);el('province-fit').onclick=()=>zoom&&d3.select('#province-map').call(zoom.transform,d3.zoomIdentity);
 function handleKeydown(e){if(el('info-dialog').open||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.closest?.('.game-navigation,.mode-switch,select'))return true;if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();if(!e.repeat)random();}return true;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});window.addEventListener('pagehide',pause);setInterval(()=>{if(active())tick();},1000);
 window.GeominatorProvince={open,pause,handleKeydown};if(active())open(window.GeominatorModes.activeGame);
})();
