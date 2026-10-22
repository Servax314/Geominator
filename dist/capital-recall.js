(function(){
 'use strict';
 const el=id=>document.getElementById(id),KEY='geominator-capital-recall-v1',core=GeominatorGames;
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
 let models=null,viewKey=null;
 const active=()=>['capital-recall','country-recall'].includes(window.GeominatorModes.activeGame),direction=()=>window.GeominatorModes.activeGame==='country-recall'?'reverse':'forward',source=()=>window.GeominatorModes.selfCheckData();
 function prepare(d){if(!models)models={forward:new core.CapitalGame(d.catalog,saved.forward),reverse:new core.CountryFromCapitalGame(d.catalog,saved.reverse)};}
 const game=()=>models?.[direction()];
 function pool(d,g=game()){if(direction()==='forward')return d.pool;const ids=new Set(d.pool.map(c=>c.id));return g.catalog.filter(c=>ids.has(c.countryId));}
 function persist(){if(models)try{localStorage.setItem(KEY,JSON.stringify({forward:models.forward.serialize(),reverse:models.reverse.serialize()}));}catch{}}
 function choose(g,d){let left=pool(d,g).filter(c=>!g.answers[c.id]);if(left.length>1)left=left.filter(c=>c.id!==g.selected);if(left.length)g.select(left[randomIndex(left.length)].id);else g.selected=null;}
 function clock(){if(!active()||!models)return;const g=game();el('capital-recall-time').textContent=formatTime(g.timer.elapsed());el('capital-recall-timer-status').textContent=Object.keys(g.answers).length===g.catalog.length?'Completed':g.timer.startedAt!==null?'Running · no time limit':g.timer.elapsedMs?'Paused until your next answer':'Starts on your first answer';}
 function filters(d,g){
  for(const id of ['shared-continent-card','shared-category-card'])if(el(id).parentNode!==el('capital-recall-sidebar'))el('capital-recall-sidebar').append(el(id));
  el('all-continents').setAttribute('aria-pressed',String(!d.filters.continent));el('all-categories').setAttribute('aria-pressed',String(!d.filters.category));
  for(const row of document.querySelectorAll('[data-continent],[data-category]')){const type=row.dataset.continent?'continent':'category',value=row.dataset.continent||row.dataset.category,ids=new Set(d.catalog.filter(c=>type==='continent'?c.region===value:categoryIds.get(value).has(c.id)).map(c=>c.id)),entries=g.catalog.filter(c=>ids.has(c.countryId||c.id)),done=entries.filter(c=>g.answers[c.id]).length;row.setAttribute('aria-pressed',String(d.filters[type]===value));row.querySelector('.continent-count').textContent=done+' / '+entries.length;row.querySelector('.continent-fill').style.width=(entries.length?done/entries.length*100:0)+'%';}
  el('continent-scope').textContent=el('category-scope').textContent='Counts show completed prompts. Filters combine.';
 }
 function sync({filterChanged=false}={}){
  if(!active())return;const d=source();el('capital-recall-workspace').hidden=!d.ready;if(!d.ready)return;prepare(d);
  const g=game(),reverse=direction()==='reverse',items=pool(d,g);
  if(filterChanged||!items.some(c=>c.id===g.selected))choose(g,d);
  const c=g.catalog.find(c=>c.id===g.selected),status=g.answers[g.selected],done=!!status,left=items.filter(c=>!g.answers[c.id]).length,key=direction()+':'+g.selected;
  if(viewKey!==key){viewKey=key;el('capital-recall-input').value='';el('capital-recall-input').removeAttribute('aria-invalid');el('capital-recall-feedback').textContent='';}
  el('capital-recall-direction').textContent=reverse?'CAPITAL → COUNTRY':'COUNTRY → CAPITAL';
  el('capital-recall-prompt').textContent=c?(reverse?c.capitalName:c.name):items.length?'Selection complete':'No prompts selected';
  el('capital-recall-label').textContent=reverse?'Country':c?.capitals.length>1?'Next capital':'Capital';el('capital-recall-input').placeholder=reverse?'Type the country':'Type a capital';
  el('capital-recall-form').hidden=!c||done;el('capital-recall-input').disabled=!c||done;el('capital-recall-uncover').hidden=!c||done;el('capital-recall-next').hidden=!done;el('capital-recall-next').disabled=!left;el('capital-recall-retry').hidden=!done;el('capital-recall-random').disabled=!left;
  el('capital-recall-partial').hidden=reverse||!c||done||c.capitals.length<2;el('capital-recall-found-list').replaceChildren();
  if(!reverse&&c){const found=g.found();el('capital-recall-found-count').textContent=found.length+' / '+c.capitals.length+' capitals · Any order';for(const cap of found){const li=document.createElement('li');li.textContent='✓ '+cap.name;el('capital-recall-found-list').append(li);}}
  el('capital-recall-reveal').hidden=!done;el('capital-recall-answer').textContent=done?(reverse?c.name:c.capitals.map(cap=>cap.name).join(' · ')):'';el('capital-recall-note').textContent=done?c.note||'':'';el('capital-recall-note').hidden=!done||!c.note;
  const completed=Object.keys(g.answers).length,correct=Object.values(g.answers).filter(a=>a==='correct').length;
  el('capital-recall-score').replaceChildren(document.createTextNode(correct+' '));const total=document.createElement('span');total.textContent='/ '+g.catalog.length;el('capital-recall-score').append(total);el('capital-recall-score-label').textContent=reverse?'CAPITAL → COUNTRY':'COUNTRY → CAPITAL';el('capital-recall-completed').textContent=completed+' completed · '+(completed-correct)+' uncovered';el('capital-recall-scope').textContent=left+' prompts left in these filters.';
  filters(d,g);clock();persist();
 }
 function focusInput(){if(game()?.selected&&!game().answers[game().selected])el('capital-recall-input').focus({preventScroll:true});}
 function next(){if(!active()||!models)return;choose(game(),source());sync();focusInput();}
 el('capital-recall-form').onsubmit=event=>{
  event.preventDefault();if(!active()||!models)return;const input=el('capital-recall-input'),text=input.value.trim();if(!text)return;
  if(!/^[\p{Script=Latin}\p{M}\s.'’ʻʼ,()&\-]+$/u.test(text)){el('capital-recall-feedback').textContent='Use an English spelling in Latin letters.';return;}
  const g=game(),result=g.check(text);if(result===null){if(g.lastCheck?.duplicate){el('capital-recall-feedback').className='feedback';el('capital-recall-feedback').textContent=g.lastCheck.name+' is already counted.';input.removeAttribute('aria-invalid');input.select();}return;}
  const done=!!g.answers[g.selected];el('capital-recall-feedback').className='feedback '+(result?'success':'error');el('capital-recall-feedback').textContent=result?(done?'Correct! +1 point.':g.lastCheck.name+' is correct. Keep going.'):'Not quite. Try again.';input.setAttribute('aria-invalid',String(!result));sync();if(done)el('capital-recall-next').focus({preventScroll:true});else if(result){input.value='';focusInput();}else input.select();
 };
 el('capital-recall-input').oninput=()=>{el('capital-recall-input').removeAttribute('aria-invalid');el('capital-recall-feedback').textContent='';};
 el('capital-recall-next').onclick=next;el('capital-recall-random').onclick=next;
 el('capital-recall-uncover').onclick=()=>{if(!active()||!models)return;game().reveal();el('capital-recall-feedback').className='feedback';el('capital-recall-feedback').textContent='Uncovered. No point awarded.';sync();el('capital-recall-next').focus({preventScroll:true});};
 el('capital-recall-retry').onclick=()=>{if(!active()||!models)return;game().unguess();el('capital-recall-input').value='';el('capital-recall-feedback').textContent='';sync();focusInput();};
 el('capital-recall-reset').onclick=()=>{if(!active()||!models)return;const dir=direction();showDialog('Reset this recall game?','<p>This clears only this direction’s answers, partial guesses and time.</p><div class="round-actions"><button id="capital-recall-confirm-reset" class="primary-button">Reset this game</button><button id="capital-recall-cancel-reset" class="text-button">Keep progress</button></div>');el('capital-recall-cancel-reset').onclick=()=>el('info-dialog').close();el('capital-recall-confirm-reset').onclick=()=>{models[dir]=dir==='forward'?new core.CapitalGame(source().catalog):new core.CountryFromCapitalGame(source().catalog);viewKey=null;el('info-dialog').close();sync();focusInput();};};
 function pause(){if(models){for(const g of Object.values(models))g.timer.stop();persist();}}
 function handleKeydown(event){if(!active())return false;if(el('info-dialog').open||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.target.closest?.('.game-navigation,.mode-switch,select'))return true;if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();if(!event.repeat)next();return true;}const input=el('capital-recall-input');if(event.key.length===1&&!(event.key===' '&&event.target.closest?.('button,a'))&&event.target!==input&&!event.target.closest?.('input,textarea,[contenteditable="true"]')){if(!game()?.selected||game().answers[game().selected])return true;event.preventDefault();focusInput();input.setRangeText(event.key,input.selectionStart,input.selectionEnd,'end');input.dispatchEvent(new Event('input',{bubbles:true}));}return true;}
 window.GeominatorCapitalRecall={sync,pause,handleKeydown,showInfo:()=>showDialog('Country and capital recall','<p>Country → capital shows a country name. Type each listed capital separately, in any order. Capital → country shows a capital name. Type the country it belongs to. Accents and common alternative spellings are accepted.</p><p>Each completed country earns one point in Country → capital. Each capital prompt earns one point in Capital → country. Wrong guesses allow unlimited retries. Uncover completes the prompt without a point; Try again clears its completion. Completed prompts do not repeat until you reset or retry them.</p><p>Continent and category filters use your Capitals settings. Tab skips to another unfinished prompt. The two directions have independent saved answers, elapsed time and reset controls, separate from map-based Capitals and placement scores.</p>')};
 setInterval(clock,1000);window.addEventListener('pagehide',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});if(active())sync();
})();
