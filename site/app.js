'use strict';
const $=id=>document.getElementById(id);
let STORAGE_KEY=(window.GeominatorCountryCollections?.storageKey('geominator-countries-v1')||'geominator-countries-v1'),RESUME_KEY=(window.GeominatorCountryCollections?.storageKey('geominator-previous-quiz')||'geominator-previous-quiz');const WORLD_WIDTH=1000;
let stored={},pending=null,storageAvailable=true;
try{stored=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');pending=JSON.parse(localStorage.getItem(RESUME_KEY)||'null');}catch{storageAvailable=false;}
const visit=CountrySession.forVisit(stored,pending);let countrySession=visit.session;
let flagStored={};try{flagStored=JSON.parse(localStorage.getItem((window.GeominatorCountryCollections?.storageKey('geominator-flags-v1')||'geominator-flags-v1'))||'{}')||{};}catch{}
let flagSession=new CountrySession(flagStored);
let flagMapStored={};try{flagMapStored=JSON.parse(localStorage.getItem((window.GeominatorCountryCollections?.storageKey('geominator-flags-map-v1')||'geominator-flags-map-v1'))||'{}')||{};}catch{}
let flagMapSession=new CountrySession(flagMapStored);
let session=countrySession,flagMode=false,flagMapMode=false;
let pastSession=visit.offer,resumeInterval=null;
// Save the blank quiz and the offer together before the map loads. Reloading never extends the countdown.
try{if(pastSession)localStorage.setItem(RESUME_KEY,JSON.stringify(pastSession));else localStorage.removeItem(RESUME_KEY);localStorage.setItem(STORAGE_KEY,JSON.stringify(session.serialize()));}catch{storageAvailable=false;}
let solved=session.solved,wrong=session.wrong,revealed=session.revealed;
let countries=[],byId=new Map(),selected=null,randomContinent=null,randomCategory=null,projection,path,zoom,mapGroup,markers,svg;
let answerAnimation=null,answerAnimationTimer=null;const maritimeLayers=[];
const continents=['Africa','Asia','Europe','North America','South America','Oceania'];if(window.GeominatorCountryCollections?.active==='iso')continents.push('Antarctica');
const categories=CountryCategories,categoryIds=new Map(categories.map(category=>[category.id,new Set(category.countryIds)]));
const UPDATES_KEY='geominator-updates-read';
let lastReadUpdate=0;
try{const value=Number(localStorage.getItem(UPDATES_KEY));if(Number.isInteger(value)&&value>=0)lastReadUpdate=value;}catch{}
function updateReleaseBadge(){const count=GeominatorUpdates.unreadSince(lastReadUpdate).length;$('updates-badge').hidden=count===0;$('updates-badge').textContent=`${count} new`;}
updateReleaseBadge();
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]/g,'');
function persist(){try{localStorage.setItem(flagMode?(flagMapMode?(window.GeominatorCountryCollections?.storageKey('geominator-flags-map-v1')||'geominator-flags-map-v1'):(window.GeominatorCountryCollections?.storageKey('geominator-flags-v1')||'geominator-flags-v1')):STORAGE_KEY,JSON.stringify(session.serialize()));}catch{storageAvailable=false;$('saved-note').textContent='Progress is available for this session';}}
function dismissPastSession(){
 if(flagMode)return;
 pastSession=null;$('resume-notice').hidden=true;clearInterval(resumeInterval);resumeInterval=null;
 try{localStorage.removeItem(RESUME_KEY);}catch{storageAvailable=false;}
}
function showResumeOffer(){
 if(flagMode||!pastSession)return;
 const previous=new CountrySession(pastSession.snapshot);
 $('resume-summary').textContent=`${previous.solved.size} / ${countries.length||200} completed · ${previous.wrong.size} wrong`;
 const tick=()=>{const seconds=Math.ceil((pastSession.until-Date.now())/1000);if(seconds<=0){dismissPastSession();return;}$('resume-countdown').textContent=seconds;};
 tick();if(!pastSession)return;$('resume-notice').hidden=false;resumeInterval=setInterval(tick,250);
}
$('resume-quiz').onclick=()=>{
 if(flagMode||!pastSession)return;if(Date.now()>=pastSession.until){dismissPastSession();focusAnswer();return;}
 session.restore(pastSession.snapshot);dismissPastSession();persist();clearSelection();
 $('feedback').className='feedback success';$('feedback').textContent='Previous quiz restored. Pick a country to continue.';
};
$('dismiss-resume').onclick=()=>{dismissPastSession();focusAnswer();};
function formatTime(ms){const s=Math.floor(ms/1000);const h=Math.floor(s/3600);return (h?String(h).padStart(2,'0')+':':'')+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function journeyCountries(){return window.GeominatorCountryCollections?.filter(countries)||countries;}
function journeyStats(){const items=journeyCountries(),ids=new Set(items.map(c=>c.properties.id));return {items,ids,total:items.length,completed:items.filter(c=>solved.has(c.properties.id)).length,wrong:items.filter(c=>wrong.has(c.properties.id)).length,uncovered:items.filter(c=>revealed.has(c.properties.id)).length};}
function updateTimer(){const stats=journeyStats(); $('elapsed-time').textContent=formatTime(session.elapsed());$('timer-status').textContent=stats.completed===stats.total&&stats.total?'Completed':session.startedAt!==null?'Running · no time limit':session.elapsedMs?'Ready to continue':'Starts on your first guess';}
setInterval(updateTimer,1000);
function updateProgress(){
 const stats=journeyStats(),n=stats.completed,total=stats.total;
 if(total&&n===total&&session.startedAt!==null){session.stop();persist();}
 $('solved-count').textContent=n;$('wrong-count').textContent=stats.wrong;$('uncovered-count').textContent=stats.uncovered;if($('journey-total'))$('journey-total').textContent=total;$('percent').textContent=total?Math.round(n/total*100)+'%':'0%';$('progress-fill').style.width=(total?n/total*100:0)+'%';
 document.querySelector('.progress-track').setAttribute('aria-valuenow',n);document.querySelector('.progress-track').setAttribute('aria-valuemax',total);
 $('progress-message').textContent=n===total&&total?(window.GeominatorCountryCollections?.extrasOnly?'Extras completed. Turn off Extras only to continue.':'The whole world, completed. Beautifully done.'):n===0?'Every country starts with a little curiosity.':`${total-n} more discoveries waiting for you.`;
 if(!flagMode||flagMapMode||selected&&solved.has(selected.properties.id)){d3.selectAll('.country,.marker').classed('solved',d=>solved.has(d.properties.id)).classed('revealed',d=>revealed.has(d.properties.id)).classed('active',d=>d.properties.id===selected?.properties.id).classed('outside-scope',d=>!stats.ids.has(d.properties.id));
 d3.selectAll('.country,.marker-hit').attr('aria-disabled',d=>String(!stats.ids.has(d.properties.id))).attr('aria-pressed',d=>String(d.properties.id===selected?.properties.id)).attr('aria-label',d=>solved.has(d.properties.id)?d.properties.name+(revealed.has(d.properties.id)?' — uncovered':' — guessed'):'Unsolved country in '+d.properties.region);
 }
 for(const continent of continents){const entries=journeyCountries().filter(c=>c.properties.region===continent);const count=entries.filter(c=>solved.has(c.properties.id)).length;const row=document.querySelector(`[data-continent="${continent}"]`);if(row){row.querySelector('.continent-count').textContent=`${count} / ${entries.length}`;row.querySelector('.continent-fill').style.width=(entries.length?count/entries.length*100:0)+'%';}}
 for(const category of categories){const entries=journeyCountries().filter(c=>categoryIds.get(category.id).has(c.properties.id));const count=entries.filter(c=>solved.has(c.properties.id)).length;const row=document.querySelector(`[data-category="${category.id}"]`);if(row){row.querySelector('.continent-count').textContent=`${count} / ${entries.length}`;row.querySelector('.continent-fill').style.width=(entries.length?count/entries.length*100:0)+'%';}}
 if(!flagMode||flagMapMode||selected&&solved.has(selected.properties.id))for(const layer of maritimeLayers)layer.paint({selectedId:selected?.properties.id,solved,revealed});
 updateRandomControls();
 if(n===total&&total)$('map-hint').textContent='The whole world, completed';
 updateTimer();
}
function focusAnswer(){if(window.GeominatorStudy?.active||window.GeominatorSelfCheck?.active)return;if(flagMode&&window.innerWidth<601)return;if(window.GeominatorModes?.activeGame&&!['map','flags','flags-map'].includes(window.GeominatorModes.activeGame))return;if(document.activeElement?.closest?.('.game-navigation,.mode-switch'))return;if(!$('info-dialog').open)(!$('quiz-input').disabled?$('quiz-input'):$('answer-card')).focus({preventScroll:true});}
function stopAnswerAnimation(){
 answerAnimation?.cancel();answerAnimation=null;clearTimeout(answerAnimationTimer);answerAnimationTimer=null;
 $('answer-card').removeAttribute('data-success');
}
function animateAnswer(correct){
 stopAnswerAnimation();
 // CSS choreographs the celebration and supplies a still version for reduced motion.
 if(correct){const card=$('answer-card');card.setAttribute('data-success','true');answerAnimationTimer=setTimeout(()=>{card.removeAttribute('data-success');answerAnimationTimer=null;},1300);return;}
 const target=$('quiz-input');
 if(!target.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const frames=[
  {transform:'translateX(0)'},{transform:'translateX(-11px)'},{transform:'translateX(10px)'},
  {transform:'translateX(-8px)'},{transform:'translateX(6px)'},{transform:'translateX(-4px)'},
  {transform:'translateX(2px)'},{transform:'translateX(0)'}
 ];
 answerAnimation=target.animate(frames,{duration:500,easing:'linear'});
}
function updateAnswerInput(){
 const available=!!selected&&!solved.has(selected.properties.id);
 $('guess-form').hidden=!available;
 $('quiz-input').disabled=!available;
 $('quiz-input').placeholder='Type your answer';
 $('check-button').disabled=!available;
 $('check-button').innerHTML='Check answer <span>↵</span>';
 $('answer-shortcut').textContent=available?'Tab: random country · Enter: check answer':'Tab: random country';
}
function clearSelection(){window.GeominatorCountryCollections?.affiliationBelow($('question'),null);stopAnswerAnimation();selected=null;$('selected-state').hidden=true;$('empty-state').hidden=false;$('answer-eyebrow').textContent='YOUR NEXT DISCOVERY';$('map-hint').textContent=journeyStats().completed===journeyStats().total&&journeyStats().total?'Selection completed':'Click any country to begin';$('quiz-input').value='';$('quiz-input').removeAttribute('aria-invalid');$('feedback').textContent='';for(const id of ['uncover-country','unguess-country'])$(id).hidden=true;updateProgress();updateAnswerInput();renderFlagRound();focusAnswer();}
function focusCountry(country,{preserveZoom=false}={}){
 if(!svg||!zoom)return;
 const area=window.GeominatorMaritime?.focusFeature(country)||country;
 svg.interrupt().call(zoom.transform,GeominatorMap.focus(d3,area,projection,path,d3.zoomTransform(svg.node()),{preserveZoom}));
}
function chooseCountry(country,{focus=true,bringIntoView=false,preserveZoom=false}={}){
 if(!country||!byId.has(country.properties.id)||window.GeominatorCountryCollections&&!window.GeominatorCountryCollections.includesCountry(country))return;
 stopAnswerAnimation();
 selected=country;
 $('empty-state').hidden=true;$('selected-state').hidden=false;$('answer-eyebrow').textContent=solved.has(country.properties.id)?(revealed.has(country.properties.id)?'AN UNCOVERED COUNTRY':'A PLACE YOU KNOW'):'YOUR NEXT DISCOVERY';
 $('region-label').textContent=country.properties.region;$('map-hint').textContent='Selected · '+country.properties.region;
 $('feedback').textContent='';$('feedback').className='feedback';$('quiz-input').value='';$('quiz-input').removeAttribute('aria-invalid');
 const done=solved.has(country.properties.id);
 $('uncover-country').hidden=done;$('unguess-country').hidden=!done;$('question').textContent=done?country.properties.name:flagMode?'Whose flag is this?':'What’s this country?';window.GeominatorCountryCollections?.affiliationBelow($('question'),done?country:null);updateAnswerInput();
 let flagNote=$('flag-design-note');if(!flagNote){flagNote=document.createElement('small');flagNote.id='flag-design-note';flagNote.className='game-description';$('flag-preview').after(flagNote);}flagNote.hidden=!flagMode||!done||!country.properties.flagNote;flagNote.textContent=done?country.properties.flagNote||'':'';$('flag-preview').hidden=!flagMode;if(window.GeominatorCountryCollections)window.GeominatorCountryCollections.renderFlag($('flag-preview'),flagMode?country.properties.flag:'');else $('flag-preview').textContent=flagMode?country.properties.flag:'';
 $('country-preview').hidden=flagMode;
 const preview=d3.select('#country-preview').classed('solved',done).classed('revealed',revealed.has(country.properties.id));preview.selectAll('*').remove();
 if(!flagMode&&country.geometry){const p=d3.geoMercator().fitExtent([[14,8],[246,122]],country);preview.append('path').attr('d',d3.geoPath(p)(country));}
 else if(!flagMode)preview.append('circle').attr('cx',130).attr('cy',65).attr('r',8).attr('fill','#e8c78a');
 updateProgress();renderFlagRound();if(bringIntoView&&(!flagMode||flagMapMode||done))focusCountry(country,{preserveZoom});
 if(focus){focusAnswer();if(window.innerWidth<481&&!done)(flagMode?$('flag-preview'):$('guess-form')).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:flagMode?'start':'nearest'});}
}
function completeSelected({reveal=false}={}){
 if(!selected||solved.has(selected.properties.id))return;
 dismissPastSession();
 const completed=selected;
 for(const id of flagMode&&!flagMapMode?(completed.properties.flagGroup||[completed.properties.id]):[completed.properties.id])if(!window.GeominatorCountryCollections||window.GeominatorCountryCollections.includesCountry(byId.get(id)))session.complete(id,{reveal});persist();chooseCountry(completed,{focus:false});
 $('feedback').className='feedback success';$('feedback').textContent=journeyStats().completed===journeyStats().total?'All '+journeyStats().total+' completed!':'';
 focusAnswer();
}
function submitGuess(value){
 if(!selected)return {correct:false,error:'Select a country first.'};
 if(solved.has(selected.properties.id))return {correct:true,alreadyCompleted:true,name:selected.properties.name};
 if(typeof value!=='string'||!normalize(value))return {correct:false,error:'Enter an answer.'};
 dismissPastSession();
 session.start();
 const correct=[...selected.properties.aliases,...(flagMode&&!flagMapMode?selected.properties.flagNames||[]:[])].some(a=>normalize(a)===normalize(value));
 if(correct){const name=selected.properties.name;completeSelected();animateAnswer(true);if(flagMode){$('feedback').textContent=selected.properties.flagNames?'Correct. Shared flag: '+selected.properties.flagNames.join(' / '):'Correct!';focusCountry(selected,{preserveZoom:false});$('flag-next').focus({preventScroll:true});}return {correct:true,name,...readProgress()};}
 session.miss(selected.properties.id);persist();updateProgress();$('feedback').className='feedback error';$('feedback').textContent='Not quite. This country counts as wrong; keep trying.';
 $('quiz-input').setAttribute('aria-invalid','true');$('quiz-input').select();animateAnswer(false);
 return {correct:false,message:'Try again. You have unlimited attempts.',wrong:wrong.size};
}
function uncoverCountry(){if(!selected)throw new Error('Select a country first');if(solved.has(selected.properties.id))return {alreadyCompleted:true,name:selected.properties.name};const name=selected.properties.name;completeSelected({reveal:true});if(flagMode){focusCountry(selected,{preserveZoom:false});$('flag-next').focus({preventScroll:true});}return {name,...readProgress()};}
function unguessCountry(){if(!selected||!session.unguess(selected.properties.id))return {changed:false};if(flagMode&&!flagMapMode)for(const id of selected.properties.flagGroup||[])session.unguess(id);persist();chooseCountry(selected);return {changed:true,...readProgress()};}
function randomIndex(length){
 // Rejection sampling gives every remaining country equal odds without a fixed sequence.
 const range=2**32,limit=range-range%length,value=new Uint32Array(1);
 do{crypto.getRandomValues(value);}while(value[0]>=limit);
 return value[0]%length;
}
function scopeName(){return [window.GeominatorCountryCollections?.extrasOnly?'Extras only':null,GeominatorFilters.values(randomCategory).map(id=>categories.find(c=>c.id===id)?.name).join(' + '),GeominatorFilters.values(randomContinent).join(' + ')].filter(Boolean).join(' · ');}
function scopeCountries(){return journeyCountries().filter(c=>GeominatorFilters.matches(c,{continent:randomContinent,category:randomCategory}));}
function randomPool(){return scopeCountries().filter(c=>!solved.has(c.properties.id)&&(!flagMode||!revealed.has(c.properties.id)));}
function emptyScopeMessage(){const name=scopeName();return !name?'Every country is completed. Unguess one to play again.':scopeCountries().length?`${name} completed. Change a filter or unguess a country.`:`No countries match ${name}. Change a filter.`;}
function updateRandomControls(){
 window.GeominatorModes?.syncFilters();
 if(window.GeominatorModes?.activeGame&&!['map','flags','flags-map'].includes(window.GeominatorModes.activeGame))return;
 const remaining=randomPool().length;
 $('random-country').disabled=remaining===0;$('flag-random').disabled=$('flag-next').disabled=remaining===0;
 $('random-country').setAttribute('aria-label',scopeName()?`Random unexplored country: ${scopeName()}`:'Random unexplored country from all continents');
 $('all-continents').setAttribute('aria-pressed',String(randomContinent===null));
 $('all-categories').setAttribute('aria-pressed',String(randomCategory===null));
 const status=flagMode?(remaining?`Random flags: ${scopeName()||'All countries'} (${remaining} left). Guessed and uncovered countries are excluded.`:emptyScopeMessage()):remaining===0&&scopeName()?emptyScopeMessage():scopeName()?`Random picks: ${scopeName()} (${remaining} left)`:null;
 $('continent-scope').textContent=status||'Click a continent to limit random picks.';
 $('category-scope').textContent=status||'Click a category to limit random picks.';
 for(const continent of continents)document.querySelector(`[data-continent="${continent}"]`)?.setAttribute('aria-pressed',String(GeominatorFilters.has(randomContinent,continent)));
 for(const category of categories)document.querySelector(`[data-category="${category.id}"]`)?.setAttribute('aria-pressed',String(GeominatorFilters.has(randomCategory,category.id)));
}
function setRandomContinent(continent){
 if(window.GeominatorStudy?.active||window.GeominatorSelfCheck?.active)return window.GeominatorModes.setFilter('continent',continent);
 if(window.GeominatorModes?.activeGame&&!['map','flags','flags-map'].includes(window.GeominatorModes.activeGame))return window.GeominatorModes.setFilter('continent',continent);
 if(GeominatorFilters.values(continent).some(value=>!continents.includes(value)))throw new Error('Unknown continent');
 randomContinent=continent;updateRandomControls();
 if(!randomPool().length)clearSelection();
 return randomCountry();
}
function setRandomCategory(category){
 if(window.GeominatorStudy?.active||window.GeominatorSelfCheck?.active)return window.GeominatorModes.setFilter('category',category);
 if(window.GeominatorModes?.activeGame&&!['map','flags','flags-map'].includes(window.GeominatorModes.activeGame))return window.GeominatorModes.setFilter('category',category);
 if(GeominatorFilters.values(category).some(value=>!categoryIds.has(value)))throw new Error('Unknown category');
 randomCategory=category;updateRandomControls();
 if(!randomPool().length)clearSelection();
 return randomCountry();
}
function randomCountry(){
 let pool=randomPool();if(pool.length>1)pool=pool.filter(c=>c.properties.id!==selected?.properties.id);
 if(!pool.length){if(flagMode)clearSelection();return {selected:false,message:emptyScopeMessage()};}
 const country=flagMode&&window.GeominatorCountryCollections?window.GeominatorCountryCollections.nextFlag(pool,selected?.properties.id):pool[randomIndex(pool.length)];chooseCountry(country,{bringIntoView:true,preserveZoom:true});return {selected:true,region:country.properties.region,countryId:country.properties.id};
}
$('guess-form').addEventListener('submit',e=>{e.preventDefault();submitGuess($('quiz-input').value);});
$('quiz-input').addEventListener('input',()=>{
 const value=$('quiz-input').value;
 if(!selected&&value){randomCountry();$('quiz-input').value=value;}
 $('quiz-input').removeAttribute('aria-invalid');
});
$('flag-random').onclick=$('flag-next').onclick=randomCountry;
$('clear-selection').onclick=clearSelection;$('uncover-country').onclick=uncoverCountry;$('unguess-country').onclick=unguessCountry;$('random-country').onclick=randomCountry;
$('all-continents').onclick=()=>setRandomContinent(null);
$('all-categories').onclick=()=>setRandomCategory(null);
document.addEventListener('keydown',event=>{
 if(window.GeominatorModes?.handleKeydown(event))return;
 if(event.target.closest?.('.game-navigation,.mode-switch,select'))return;
 // Keep dialog navigation and browser shortcuts intact. Shift+Tab navigates controls.
 if($('info-dialog').open||event.ctrlKey||event.metaKey||event.altKey||event.isComposing)return;
 if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();if(!event.repeat)randomCountry();focusAnswer();return;}
 // Typing works immediately even after keyboard navigation moves focus off the answer.
 if(event.key.length===1&&!(event.key===' '&&event.target.closest('button,a'))&&event.target!==$('quiz-input')&&!event.target.closest('input,textarea,[contenteditable="true"]')){
  if(!selected&&!randomCountry().selected)return;
  if(solved.has(selected.properties.id))return;
  event.preventDefault();focusAnswer();const input=$('quiz-input');input.setRangeText(event.key,input.selectionStart,input.selectionEnd,'end');input.dispatchEvent(new Event('input',{bubbles:true}));
 }
},true);
document.addEventListener('pointerup',event=>{if(event.pointerType==='mouse')setTimeout(focusAnswer,0);});
window.addEventListener('focus',focusAnswer);
function showDialog(title,html){$('dialog-title').textContent=title;$('dialog-content').innerHTML=html;$('info-dialog').showModal();}
function showUpdates(){
 const newReleases=GeominatorUpdates.unreadSince(lastReadUpdate);
 const introduction=lastReadUpdate?newReleases.length?`${newReleases.length} new ${newReleases.length===1?'release':'releases'} since you last checked updates on this device.`:'You’re up to date. Here’s what has changed.':'Welcome to the workspace update history. New labels mark releases you have not checked on this device.';
 showDialog('What’s new',`<p>${introduction}</p><div class="release-list">${GeominatorUpdates.releases.map(release=>`<article class="release-entry"><div class="release-meta"><time datetime="${release.date}">${new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(release.date+'T12:00:00Z'))}</time><span>v${release.label}</span>${release.version>lastReadUpdate?'<span class="updates-badge">New</span>':''}</div><h3>${release.title}</h3><ul>${release.changes.map(change=>`<li>${change}</li>`).join('')}</ul></article>`).join('')}</div><p class="updates-note">Read history is saved on this device, separately from your quiz. Each collaborator has their own update history.</p>`);
 lastReadUpdate=GeominatorUpdates.latest;
 try{localStorage.setItem(UPDATES_KEY,String(lastReadUpdate));}catch{}
 updateReleaseBadge();
}
$('show-updates').onclick=showUpdates;
$('category-info').onclick=()=>showDialog('How categories work',`<p><strong>Islands:</strong> countries and states with no land border with another country. This includes Australia, Fiji, São Tomé and Príncipe, Cook Islands, and Niue. Bridges and causeways do not count as land borders.</p><p>Countries that share an island with another country are excluded, including Ireland, the United Kingdom, Haiti, the Dominican Republic, Indonesia, Papua New Guinea, and Timor-Leste. Cyprus is also excluded because it borders the UK’s sovereign base areas.</p><p><strong>Landlocked:</strong> countries and states without a coastline on the open sea. A coast on an inland lake, such as the Caspian Sea, does not count.</p><p>Counts include guessed and uncovered countries, just like By continent. Counts cover the whole category; random picks use the intersection of your selected category and continent. Click an active row again or its All button to clear just that filter. Empty or completed selections never fall back to another country.</p><p>Classification uses the <a href="https://github.com/mledoze/countries" target="_blank" rel="noopener">country metadata dataset</a>, with a correction for <a href="https://commonslibrary.parliament.uk/research-briefings/cbp-10540/" target="_blank" rel="noopener">Cyprus’s sovereign base boundaries</a>.</p>`);
$('close-dialog').onclick=()=>$('info-dialog').close();
$('info-dialog').addEventListener('close',focusAnswer);
$('info-dialog').addEventListener('click',e=>{if(e.target===$('info-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
$('about').onclick=()=>showDialog('Name the world, at your pace.',`<ol><li>Click a country, use Random country, or press Tab anywhere during play for a fresh random unexplored country. The zoom level stays the same. Select a row in By continent or By category to limit random picks. The filters combine: Islands and Oceania picks only islands in Oceania. Click an active row again or its All button to clear that filter.</li><li>Just start typing, then press Enter. The answer box appears for unexplored countries and is ready for typing. A correct guess turns the country green and keeps it selected. Press Tab when you’re ready for another country. Incorrect guesses stay on the same country for another attempt.</li><li>Uncover country reveals the answer, completes it, and keeps it selected. Each country with an incorrect guess or an uncovered answer counts once as wrong.</li><li>Use View completed countries to select a completed country and unguess it. Its previous wrong count stays recorded.</li></ol><p>Shift+Tab navigates the page controls. Dialogs use standard Tab navigation.</p><p>The elapsed timer starts with your first guess or uncover, keeps running across reloads, and stops when all ${countries.length} are completed. Unguessing after completion resumes it. There’s no time limit or limit on guesses.</p><p>Scroll to zoom and drag to explore. The map repeats east and west, so you can pan straight across the Pacific. Clicking a blank map area clears the selection.</p><p>English and French names and common alternatives are accepted. Progress, wrong countries, and the timer are saved on this device. Returning after 12 hours starts a blank quiz; a small notice offers 15 seconds to continue the previous one. Continuing gives it another 12 hours. An open quiz is never interrupted.</p>`);
$('coverage').onclick=()=>showDialog('Country collections',`<p><strong>Base · 200</strong> keeps the original countries and states: 193 UN members, Palestine, Vatican City, Kosovo, Taiwan, Cook Islands, Niue and Western Sahara.</p><p><strong>ISO 3166-1 · 249</strong> uses the officially assigned ISO entries, including territories such as French Guiana, Greenland and Puerto Rico. Kosovo remains Base-only. Wales belongs to ISO 3166-2 and is outside this collection.</p><p>Use the country collection buttons across Countries, Flags and Cities. Cities also has an independent Capitals / Extended choice. Capitals games ask only about available capitals or administrative centres; areas with no verified centre are skipped.</p><p>Shared national flags accept matching place names in Flag → country. Territories sharing the flag are completed together. Flags with a map still ask for the selected place. Inclusion is geographical, not a sovereignty claim.</p><p>Each country collection keeps its own progress and time in this browser on this device. Clearing site data removes those saved scores.</p><p>Boundaries: Natural Earth and the existing detailed-country sources. Metadata: mledoze/countries (ODbL). <a href="country-collections.json" target="_blank" rel="noopener">ISO data and provenance</a> · <a href="country-detail-sources.json" target="_blank" rel="noopener">Detailed country sources</a>.</p>`);
$('view-named').onclick=()=>{
 showDialog('Your completed countries',journeyStats().completed?`<p>${journeyStats().completed} of ${journeyStats().total} completed. Select one to view it or unguess it.</p><div class="named-list"></div>`:'<p>Your discoveries will appear here. Choose a country on the map to begin.</p>');
 if(journeyStats().completed){const list=document.querySelector('.named-list');journeyCountries().filter(c=>solved.has(c.properties.id)).sort((a,b)=>a.properties.name.localeCompare(b.properties.name)).forEach(c=>{const b=document.createElement('button');b.textContent=c.properties.name+(revealed.has(c.properties.id)?' · uncovered':'');b.onclick=()=>{$('info-dialog').close();chooseCountry(c,{bringIntoView:true});};list.append(b);window.GeominatorCountryCollections?.affiliationBelow(b,c);});}
};
$('restart').onclick=()=>{
 showDialog(flagMode?'Reset your flag journey?':'Start a new journey?',`<p>This clears all ${solved.size} completed countries, wrong count, and elapsed time for this game’s country collection, including items outside the current filters.</p><div class="reset-actions"><button class="text-button" id="cancel-reset">Keep exploring</button><button class="primary-button" id="confirm-reset">Reset session</button></div>`);
 $('cancel-reset').onclick=()=>$('info-dialog').close();$('confirm-reset').onclick=()=>{dismissPastSession();session.reset();persist();clearSelection();$('info-dialog').close();};
};
function renderFlagRound(){
 const done=!!selected&&solved.has(selected.properties.id);
 $('country-map-card').hidden=flagMode&&!flagMapMode&&!done;
 $('flag-random').hidden=!flagMode;$('flag-next').hidden=!flagMode||!done;
 $('region-label').hidden=flagMode&&!flagMapMode&&!done;$('clear-selection').hidden=flagMode;
 $('empty-state').querySelector('.tiny-note').hidden=flagMode;
 if(flagMode){
  $('flag-preview').hidden=!selected;
  $('flag-prompt-empty').hidden=!!selected;
  $('answer-eyebrow').textContent=done?'FLAG / ANSWER REVEALED':flagMapMode?'FLAGS / MAP CHALLENGE':'FLAGS / RECALL CHALLENGE';
  const remaining=randomPool().length;
  $('progress-message').textContent=done?(remaining?`${remaining} flags left. Press Next flag or Tab.`:emptyScopeMessage()):selected?(flagMapMode?'Name the country from its flag and map location.':'Keep trying, or uncover the country to see it on the map.'):emptyScopeMessage();
  if(!selected){$('empty-state').querySelector('h2').textContent=remaining?'A world of flags to name.':'Selection complete';$('empty-state').querySelector('p').textContent=remaining?'Press Random flag or Tab, then type the country’s name.':emptyScopeMessage();}
 }
}
function setFlagMode(active,map=false){
 if(flagMode===active&&flagMapMode===(active&&map))return;
 if(flagMapMode||map)session.stop();persist();flagMode=active;flagMapMode=active&&map;session=active?(map?flagMapSession:flagSession):countrySession;
 solved=session.solved;wrong=session.wrong;revealed=session.revealed;
 $('resume-notice').hidden=active||!pastSession;
 $('flag-preview').hidden=true;$('country-preview').hidden=active;
 $('empty-state').querySelector('h2').textContent=active?'A world of flags to name.':'A whole world to name.';
 $('empty-state').querySelector('p').textContent=active?'Press Random flag or Tab, then type the country’s name.':'Choose a country on the map and tell us what it’s called.';
 $('world-map').setAttribute('aria-label',active?(map?'Flags map: select a country and name its flag':'Revealed country location after a correct answer or uncover'):'Countries map; press Tab for a random unexplored country, type its name, and press Enter');
 const mapCard=$('country-map-card'),workspace=$('country-workspace');
 if(active&&!map){$('flag-content').append(mapCard);}else{workspace.prepend(mapCard);}
 mapCard.classList.toggle('flag-map-card',active&&map);
 if(active&&map)mapCard.prepend($('flag-preview'));else $('flag-prompt-card').querySelector('.flag-stage').prepend($('flag-preview'));
 $('flag-content').hidden=!active||map;
 clearSelection();if(active&&countries.length)randomCountry();else if(!active)showResumeOffer();
}
const orientedGeometries=new WeakSet();
function orientGeometry(f){if(orientedGeometries.has(f))return f;orientedGeometries.add(f);if(f.geometry){const g=f.geometry;const polygons=g.type==='Polygon'?[g.coordinates]:g.coordinates;for(const polygon of polygons){if(d3.geoArea({type:'Polygon',coordinates:polygon})>2*Math.PI)polygon.forEach(r=>r.reverse());}}return f;}
function renderWorld(group,copy,background,small){
 group.append('path').datum(d3.geoGraticule().step([20,20])()).attr('d',path).attr('class','graticule');
 if(window.GeominatorMaritime)maritimeLayers.push(window.GeominatorMaritime.mount(group,path,{select:id=>chooseCountry(byId.get(id)),canSelect:()=>!flagMode||flagMapMode}));
 group.append('g').selectAll('path').data(background).join('path').attr('class','territory').attr('d',path);
 const activate=(event,d)=>{event.stopPropagation();if(!flagMode||flagMapMode)chooseCountry(d);};
 const key=(event,d)=>{if(flagMode&&!flagMapMode)return;if(event.key==='Enter'||event.key===' '){event.preventDefault();chooseCountry(d);}};
 // Tab draws a random unexplored country; map shapes are activated only by an explicit click or Enter.
 group.append('g').selectAll('path').data(countries.filter(c=>c.geometry)).join('path').attr('d',path).attr('class','country').classed('island-land',d=>GeominatorMap.isIsland(d)).attr('tabindex',-1).attr('role','button').attr('data-id',d=>d.properties.id).on('click',activate).on('keydown',key);
 GeominatorMap.borderLayer(group);
 const labels=[['NORTH ATLANTIC',-35,35],['PACIFIC OCEAN',-132,0],['INDIAN OCEAN',75,-28],['SOUTH ATLANTIC',-20,-38]];
 group.append('g').selectAll('text').data(labels).join('text').attr('class','ocean-label').attr('text-anchor','middle').attr('x',d=>projection([d[1],d[2]])[0]).attr('y',d=>projection([d[1],d[2]])[1]).text(d=>d[0]);
 const dots=group.append('g').selectAll('g').data(small).join('g').attr('transform',d=>`translate(${projection(d.properties.point)})`);
 dots.append('circle').attr('class','marker-hit').attr('r',9).attr('tabindex',-1).attr('role','button').attr('data-id',d=>d.properties.id).on('click',activate).on('keydown',key);
 dots.append('circle').attr('class','marker').attr('r',4).attr('pointer-events','none');
}
function constrainMap(transform){return GeominatorMap.constrain(d3,transform);}

async function initialize(){
 try{
  const [response]=await Promise.all([window.GeominatorCountryCollections?.json('countries.json?v=43').then(data=>({ok:true,json:async()=>data}))||fetch('countries.json?v=43'),window.GeominatorMaritime?.initialize(),window.GeominatorCountryCollections?.initialize()]);if(!response.ok)throw new Error('Map unavailable');
  const raw=await response.json(),data=window.GeominatorCountryCollections?.world(raw)||raw;countries=data.countries.map(orientGeometry);data.background.forEach(orientGeometry);byId=new Map(countries.map(c=>[c.properties.id,c]));
  for(const set of [solved,wrong,revealed])for(const id of set)if(!byId.has(id))set.delete(id);
  projection=d3.geoEquirectangular().scale(WORLD_WIDTH/(2*Math.PI)).translate([500,300]);path=GeominatorMap.cachedPath(d3,projection);
  maritimeLayers.length=0;svg=d3.select('#world-map').attr('tabindex','-1');svg.selectAll('*').remove();mapGroup=svg.append('g').attr('class','map-worlds');
  for(const category of categories)categoryIds.set(category.id,new Set(category.countryIds));
  const small=countries.filter(c=>!GeominatorMap.isIsland(c)&&(c.properties.small||!c.geometry||path.area(c)<9));
  for(const copy of GeominatorMap.copies){const g=mapGroup.append('g').attr('class','world-copy').attr('data-copy',copy).attr('transform',`translate(${copy*WORLD_WIDTH},0)`);renderWorld(g,copy,data.background,small);}
  markers=mapGroup.selectAll('.marker');
  zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([GeominatorMap.minZoom,GeominatorMap.maxZoom]).constrain(constrainMap).clickDistance(4).on('zoom',event=>{
   const t=constrainMap(event.transform);svg.property('__zoom',t);mapGroup.attr('transform',t);mapGroup.selectAll('.country.island-land').attr('d',f=>GeominatorMap.landPath(d3,f,projection,t.k));markers.attr('r',4/t.k);mapGroup.selectAll('.marker-hit').attr('r',9/t.k);
  });
  GeominatorMap.zoomBorders(zoom,mapGroup,path);
  svg.call(zoom).on('dblclick.zoom',null);svg.call(zoom.transform,d3.zoomIdentity);
  d3.select('#map-stage').on('click.clear-selection',()=>{if(!flagMode||flagMapMode)clearSelection();});
  $('zoom-in').onclick=()=>svg.transition().duration(220).call(zoom.scaleBy,GeominatorMap.zoomStep);$('zoom-out').onclick=()=>svg.transition().duration(220).call(zoom.scaleBy,1/GeominatorMap.zoomStep);$('zoom-reset').onclick=()=>svg.transition().duration(220).call(zoom.transform,d3.zoomIdentity);
  const tracker=$('continent-progress');tracker.replaceChildren();for(const continent of continents){const row=document.createElement('button');row.type='button';row.className='continent-row';row.dataset.continent=continent;row.setAttribute('aria-pressed','false');row.innerHTML=`<div><span>${continent}</span><span class="continent-count"></span></div><div class="continent-track"><div class="continent-fill"></div></div>`;row.onclick=()=>window.GeominatorModes?window.GeominatorModes.toggleFilter('continent',continent):setRandomContinent(randomContinent===continent?null:continent);tracker.append(row);}
  const categoryTracker=$('category-progress');categoryTracker.replaceChildren();for(const category of categories){const row=document.createElement('button');row.type='button';row.className='continent-row';row.dataset.category=category.id;row.title=category.description;row.setAttribute('aria-pressed','false');row.innerHTML=`<div><span>${category.name}</span><span class="continent-count"></span></div><div class="continent-track"><div class="continent-fill"></div></div>`;row.onclick=()=>window.GeominatorModes?window.GeominatorModes.toggleFilter('category',category.id):setRandomCategory(randomCategory===category.id?null:category.id);categoryTracker.append(row);}
  updateProgress();updateAnswerInput();focusAnswer();showResumeOffer();persist();if(!storageAvailable)$('saved-note').textContent='Progress is available for this session';registerTools();if(flagMode&&!selected)randomCountry();
 }catch(error){console.error(error);$('world-map').innerHTML='<text x="500" y="285" text-anchor="middle" fill="#f2b1a0">The map couldn’t load.</text><text x="500" y="318" text-anchor="middle" fill="#a5b5bd">Please refresh to try again.</text>';$('map-hint').textContent='Map unavailable';$('random-country').disabled=true;}
}
function readProgress(){const s=journeyStats();return {completed:s.completed,guessed:s.completed-s.uncovered,uncovered:s.uncovered,wrong:s.wrong,total:s.total,elapsedMs:session.elapsed(),timerRunning:session.startedAt!==null,selectedId:selected?.properties.id??null,selectedRegion:selected?.properties.region??null,randomContinent,randomCategory,continents:continents.map(region=>({region,completed:s.items.filter(c=>c.properties.region===region&&solved.has(c.properties.id)).length,total:s.items.filter(c=>c.properties.region===region).length})),categories:categories.map(category=>({id:category.id,name:category.name,completed:s.items.filter(c=>categoryIds.get(category.id).has(c.properties.id)&&solved.has(c.properties.id)).length,total:s.items.filter(c=>categoryIds.get(category.id).has(c.properties.id)).length}))};}
let toolsRegistered=false;
function registerTools(){
 if(toolsRegistered)return;toolsRegistered=true;
 if(!document.modelContext?.registerTool)return;
 const lifecycle=new AbortController();window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});
 const empty={type:'object',properties:{},additionalProperties:false};
 const tools=[{name:'read_country_challenge_progress',title:'Read challenge progress',description:'Read completion, unique wrong countries, elapsed time, continent/category totals, filters, and current selection without revealing unsolved names.',inputSchema:empty,annotations:{readOnlyHint:true,untrustedContentHint:false},execute:readProgress},{name:'select_country_on_map',title:'Select a country',description:'Select a map feature by its three-letter ID and bring it into view. Does not guess it.',inputSchema:{type:'object',properties:{countryId:{type:'string'}},required:['countryId'],additionalProperties:false},execute(input){if(!input||typeof input.countryId!=='string'||!byId.has(input.countryId)||window.GeominatorCountryCollections&&!window.GeominatorCountryCollections.includesCountry(byId.get(input.countryId)))throw new Error('Unknown country ID');chooseCountry(byId.get(input.countryId),{bringIntoView:true});return {selected:true,region:selected.properties.region};}},{name:'submit_country_guess',title:'Submit a country guess',description:'Check the selected country name, start the timer, and record completion or a unique wrong country. Correct and incorrect guesses keep the current country selected. Guesses are unlimited.',inputSchema:{type:'object',properties:{name:{type:'string'}},required:['name'],additionalProperties:false},execute(input){if(!input||typeof input.name!=='string'||!normalize(input.name))throw new Error('A nonempty country name is required');if(!selected)throw new Error('Select a map country first');return submitGuess(input.name);}},{name:'uncover_selected_country',title:'Uncover the country',description:'Reveal and complete the selected country, recording it as wrong and starting the timer if needed, keeping the current country selected.',inputSchema:empty,execute:uncoverCountry},{name:'unguess_selected_country',title:'Unguess the country',description:'Remove the selected completed country from completion so it can be retried in the same session. Retains wrong history and resumes a finished timer.',inputSchema:empty,execute:unguessCountry},{name:'select_random_country',title:'Select a random country',description:'Choose an unfinished country matching the selected continent and category, or worldwide when no filters are set. Highlight it and bring it into view without submitting a guess.',inputSchema:empty,execute:randomCountry}];
 for(const tool of tools){tool.annotations??={readOnlyHint:false,untrustedContentHint:false};try{Promise.resolve(document.modelContext.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}}
}
window.GeominatorCountryRuntime={async changeCollection(){
 clearInterval(resumeInterval);resumeInterval=null;STORAGE_KEY=window.GeominatorCountryCollections.storageKey('geominator-countries-v1');RESUME_KEY=window.GeominatorCountryCollections.storageKey('geominator-previous-quiz');
 const read=key=>{try{return JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{return {};}};
 const visit=CountrySession.forVisit(read(STORAGE_KEY),read(RESUME_KEY));countrySession=visit.session;pastSession=visit.offer;
 flagSession=new CountrySession(read(window.GeominatorCountryCollections.storageKey('geominator-flags-v1')));flagMapSession=new CountrySession(read(window.GeominatorCountryCollections.storageKey('geominator-flags-map-v1')));
 session=flagMode?(flagMapMode?flagMapSession:flagSession):countrySession;solved=session.solved;wrong=session.wrong;revealed=session.revealed;selected=null;stopAnswerAnimation();
 continents.splice(0,continents.length,'Africa','Asia','Europe','North America','South America','Oceania',...(window.GeominatorCountryCollections.active==='iso'?['Antarctica']:[]));
 await initialize();clearSelection();
 },refreshFocus(){if(selected&&!window.GeominatorCountryCollections.includesCountry(selected))clearSelection();updateProgress();if(flagMode&&(!selected||solved.has(selected.properties.id)))randomCountry();}};
initialize();

// Study is untimed practice: pause quiz clocks without modifying any answers.
function pauseCountryClocks(){
 for(const [key,value] of [[STORAGE_KEY,countrySession],[(window.GeominatorCountryCollections?.storageKey('geominator-flags-v1')||'geominator-flags-v1'),flagSession],[(window.GeominatorCountryCollections?.storageKey('geominator-flags-map-v1')||'geominator-flags-map-v1'),flagMapSession]])if(value.startedAt!==null){value.stop();try{localStorage.setItem(key,JSON.stringify(value.serialize()));}catch{}}
}

window.GeominatorFailures?.register('wrong-count',()=>journeyCountries().filter(f=>wrong.has(f.properties.id)).map(f=>({id:f.properties.id,name:f.properties.name})));

window.GeominatorFailures?.registerUncovered('uncovered-count',()=>journeyCountries().filter(f=>revealed.has(f.properties.id)).map(f=>({id:f.properties.id,name:f.properties.name})));
