(function(){
 'use strict';
 const el=id=>document.getElementById(id),core=GeominatorReviewCore,F=GeominatorFilters;
 const labels={'country-map':'Countries · Map','country-shape':'Country shapes',neighbors:'Neighbours & waters','flag-map':'Flags on map','flag-country':'Flag → country','capital-map-set':'Name capitals · Map','capital-set':'Country → capitals','city-set':'Country → cities','city-map':'Name city · Map','city-country':'City → country','city-location':'Place city','water-map':'Water · Map'};
 let user=null,loaded=false,loading=null,catalog=null,byId=new Map(),allNames=[],filters={continent:null,category:null,challenges:null,collection:'capitals',style:'typed'},snapshot=null,queue=[],index=0,current=null,answers=[],point=null,attemptId=null,pending=null,result=null,started=0,busy=false,scene=null,historyCursor=null,generation=0,elapsedMs=0,hintUsed=false;
 const active=()=>window.GeominatorModes?.activeGame==='review',source=()=>window.GeominatorModes.selfCheckData();
 function clock(){if(!active())return;const extra=current&&!result?(pending?pending.durationMs:Math.max(0,performance.now()-started)):0;el('review-elapsed').textContent=formatTime(elapsedMs+extra);}
 const date=value=>new Date(value).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
 function accountUi(){el('account-name').textContent=user?'Reviews signed in as '+user.displayName:'Practice locally. Sign in to sync reviews.';el('account-signin').hidden=!!user;el('account-signout').hidden=!user;}
 function clearPrivate(){queue=[];current=null;pending=null;result=null;snapshot=null;elapsedMs=0;answers=[];point=null;historyCursor=null;scene=null;el('review-input').value='';el('review-found').replaceChildren();el('review-correct-answer').replaceChildren();el('review-status').textContent='';d3.select('#review-map').selectAll('*').remove();clock();el('review-session').hidden=true;el('review-answer-card').hidden=true;el('review-dashboard').hidden=false;el('review-history').replaceChildren();for(const id of ['due','new','learning'])el('review-'+id+'-count').textContent='—';el('review-start-due').disabled=el('review-start-new').disabled=true;}
 async function api(path,options={}){
  if(navigator.onLine===false)throw new Error('You’re offline. Connect to the internet, then retry.');
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);let response;try{response=await fetch(path,{credentials:'same-origin',cache:'no-store',...options,signal:controller.signal,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...(options.headers||{})}});}catch(error){if(error.name==='AbortError')throw new Error('The server did not confirm the save. Connect, then retry this same attempt.');throw error;}finally{clearTimeout(timeout);}let data;try{data=await response.json();}catch{throw new Error('The server returned an invalid response. Retry when connected.');}
  if(!response.ok){if(response.status===401){generation++;user=null;clearPrivate();accountUi();}const error=new Error(data.error||'The review could not be saved.');error.status=response.status;throw error;}return data;
 }
 async function account(){const data=await api('/api/account');const next=data.authenticated?data.user:null;if(user?.id!==next?.id){generation++;clearPrivate();}user=next;loaded=true;el('account-signin').href=data.signIn;el('account-signout').href=data.signOut;accountUi();return user;}
 async function loadCatalog(){if(catalog)return;const response=await fetch('review-catalog.json?v=59');if(!response.ok)throw new Error('The review collection could not load.');catalog=await response.json();byId=new Map(catalog.items.map(i=>[i.id,i]));allNames=[...new Set(catalog.items.flatMap(i=>i.answers.map(a=>a.name)))];}
 async function loadDashboard({keepFilters=false}={}){
  if(!user){el('review-account-message').textContent='Sign in with ChatGPT above to save reviews and continue on another device.';return;}
  const query=keepFilters?'&filters='+encodeURIComponent(JSON.stringify(filters)):'';snapshot=await api('/api/reviews?queue=due&limit=20'+query);filters=snapshot.preferences;elapsedMs=snapshot.elapsedMs||0;clock();
  el('review-account-message').textContent='Your reviews and schedules are saved to your account.';for(const [key,value] of Object.entries(snapshot.counts))if(el('review-'+key+'-count'))el('review-'+key+'-count').textContent=value;
  el('review-start-due').disabled=!snapshot.counts.due;el('review-start-new').disabled=!snapshot.counts.new;
  el('review-next-due').textContent=snapshot.nextDue?'Next scheduled review: '+date(snapshot.nextDue):snapshot.counts.learning?'No upcoming reviews in these filters.':'Choose due reviews or start with 20 new items.';
  el('review-collection').value=filters.collection;el('review-style').value=filters.style;el('review-challenge').value=F.values(filters.challenges).length===1?F.values(filters.challenges)[0]:'';el('review-sync-status').textContent='Synced · '+date(snapshot.serverTime);syncFilters();
 }
 function syncFilters(){
  if(!active())return;for(const id of ['shared-continent-card','shared-category-card'])if(el(id).parentNode!==el('review-sidebar'))el('review-sidebar').append(el(id));
  el('all-continents').setAttribute('aria-pressed',String(!F.values(filters.continent).length));el('all-categories').setAttribute('aria-pressed',String(!F.values(filters.category).length));
  const states=new Set(snapshot?.states.map(s=>s.itemId)||[]);for(const row of document.querySelectorAll('[data-continent],[data-category]')){const type=row.dataset.continent?'continent':'category',value=row.dataset.continent||row.dataset.category;row.setAttribute('aria-pressed',String(F.has(filters[type],value)));const entries=catalog?core.filter(catalog.items,{...filters,continent:type==='continent'?[value]:null,category:type==='category'?[value]:null}):[];const n=entries.filter(i=>states.has(i.id)).length;row.querySelector('.continent-count').textContent=n+' / '+entries.length;row.querySelector('.continent-fill').style.width=(entries.length?n/entries.length*100:0)+'%';}
  el('continent-scope').textContent=el('category-scope').textContent='Any selected row within each group. Groups combine. Counts show items started. Country filters exclude water.';
 }
 async function changeFilters(next){
  if(pending||busy){el('review-collection').value=filters.collection;el('review-style').value=filters.style;el('review-challenge').value=F.values(filters.challenges).length===1?F.values(filters.challenges)[0]:'';el('review-status').textContent='Finish or retry this save before changing review settings.';return;}
  const previous=filters;filters={...filters,...next};syncFilters();
  if(!user)return;
  try{filters=await api('/api/review-preferences',{method:'PUT',body:JSON.stringify(filters)});current=null;el('review-session').hidden=el('review-answer-card').hidden=true;el('review-dashboard').hidden=false;await loadDashboard({keepFilters:true});}catch(error){filters=previous;el('review-account-message').textContent=error.message;syncFilters();}
 }
 function setFilter(type,value){return changeFilters({[type]:value});}
 function toggleFilter(type,value){return setFilter(type,F.toggle(filters[type],value));}
 async function open(){
  el('review-workspace').hidden=false;if(loading)return loading;
  loading=(async()=>{try{await account();await loadCatalog();if(user){if(current&&pending){el('review-session').hidden=false;el('review-dashboard').hidden=true;render();}else await loadDashboard();}else await loadDashboard();syncFilters();}catch(error){el('review-account-message').textContent=error.message;}finally{loading=null;}})();return loading;
 }
 async function start(kind){
  try{await loadCatalog();const data=await api('/api/reviews?queue='+kind+'&limit=20&filters='+encodeURIComponent(JSON.stringify(filters)));queue=data.queue;index=0;if(!queue.length){await loadDashboard({keepFilters:true});return;}el('review-dashboard').hidden=true;el('review-session').hidden=el('review-answer-card').hidden=false;await nextItem();}catch(error){el('review-account-message').textContent=error.message;}
 }
 async function nextItem(){
  if(index>=queue.length){current=null;pending=null;el('review-session').hidden=el('review-answer-card').hidden=true;el('review-dashboard').hidden=false;await loadDashboard({keepFilters:true});el('review-account-message').textContent='Session finished. Saved reviews stay in your history.';return;}
  current=byId.get(queue[index].itemId);answers=[];point=null;result=null;pending=null;hintUsed=false;attemptId=crypto.randomUUID();started=performance.now();el('review-input').value='';el('review-status').textContent='';render();
  if(!source().ready){el('review-status').textContent='Loading the map…';for(let n=0;n<100&&!source().ready;n++)await new Promise(resolve=>setTimeout(resolve,100));if(!source().ready){el('review-status').textContent='The map could not load. Refresh to retry.';return;}}
  draw();render();if(filters.style==='typed'&&current.challenge!=='city-location')el('review-input').focus({preventScroll:true});
 }
 function render(){
  if(!current)return;prompt();const self=filters.style==='selfcheck',location=current.challenge==='city-location';
  el('review-game-label').textContent=labels[current.challenge];el('review-session-count').textContent=(index+1)+' / '+queue.length;
  el('review-form').hidden=self||!!result||!!pending;el('review-selfcheck').hidden=!self||!!result||!!pending;el('review-input').hidden=el('review-input-label').hidden=location;el('review-input').required=!location;el('review-submit').textContent=location?'Submit location':'Check answer ↵';el('review-input').disabled=!source().ready;el('review-know').disabled=el('review-unknown').disabled=!source().ready;el('review-submit').disabled=busy||!source().ready||location&&!point;
  el('review-uncover').hidden=!!result||!!pending;el('review-skip').hidden=!!result||!!pending;el('review-next').hidden=!result;el('review-result').hidden=!result;el('review-retry').hidden=!pending||busy;
  el('review-end').disabled=busy||!!pending;
  el('review-found').replaceChildren();if(!result)for(const text of answers){const li=document.createElement('li');li.textContent='✓ '+text;el('review-found').append(li);}
  el('review-answer-instruction').textContent=location&&!self?'Click a location. Within 100 km counts as Good; otherwise Again.':self?'':['neighbors','capital-map-set','capital-set','city-set'].includes(current.challenge)?'Enter answers one at a time. Order does not matter.':'Use the English name. Small typos are accepted; alternative names are not.';
  if(result){el('review-rating').textContent=result.rating;el('review-rating').className='review-rating '+(result.rating==='Good'?'good':'again');GeominatorPronunciation.render(el('review-correct-answer'),current.answers.map(a=>a.name));el('review-answer-note').textContent=current.note||'';el('review-answer-note').hidden=!current.note;el('review-typos').textContent=result.distanceKm!==null?result.distanceKm.toFixed(1)+' km from the actual location.':result.typos.map(t=>'Accepted typo: '+t.typed+' → '+t.accepted).join(' · ');el('review-scheduled').textContent='Saved · Next review '+date(result.due);}
 }
 function prompt(){
  const key=current.challenge;let question='';if(['country-map','country-shape'].includes(key))question='Name this country';else if(key.startsWith('flag-'))question='Name the country';else if(key==='neighbors')question=current.countryName;else if(key==='city-country')question=current.name;else if(key==='city-location')question=current.name;else if(key==='city-map')question='Name this city';else if(key==='water-map')question='Name this water feature';else question=current.countryName;
  el('review-question').textContent=question;GeominatorPronunciation.below(el('review-question'),['city-location','city-country'].includes(key)?current.name:'');
  el('review-flag').hidden=!key.startsWith('flag-');el('review-flag').textContent=current.flag||'';el('review-country-context').textContent=['city-location','city-map'].includes(key)?current.countryName:'';
 }
 function draw(){
  if(!current||!source().ready)return;prompt();const d=source(),key=current.challenge,revealed=!!result,hidden=['flag-country','neighbors','capital-set','city-set','city-country'].includes(key)&&!revealed;
  const svg=d3.select('#review-map');svg.selectAll('*').remove();svg.on('.zoom',null);svg.on('.review',null);svg.node().toggleAttribute('hidden',hidden);el('review-map-controls').hidden=hidden;
  el('review-map-note').textContent=hidden?'Location appears after submission.':key==='city-location'&&!revealed?'Capital and city positions stay hidden until submission.':'Drag to pan · Scroll to zoom';
  if(hidden){scene=null;return;}
  const settings=GeominatorMap,projection=d3.geoEquirectangular().scale(1000/(2*Math.PI)).translate([500,300]),path=settings.cachedPath(d3,projection),group=svg.append('g'),country=d.features.find(f=>f.properties.id===current.countryId),water=key==='water-map'?window.GeominatorWater.features.find(f=>f.properties.id===current.featureId):null;
  if(key==='country-shape'&&!revealed){const p=d3.geoMercator().fitExtent([[80,45],[920,555]],country);group.append('path').attr('class','country-silhouette').attr('d',d3.geoPath(p)(country));scene={zoomBy:()=>{},fit:()=>{}};return;}
  const answerNames=new Set(current.answers.map(a=>a.name)),correctNames=new Set();if(revealed){if(filters.style==='selfcheck'&&result.rating==='Good')for(const name of answerNames)correctNames.add(name);else for(const answer of current.answers)if(answers.some(text=>core.match(text,answer,allNames).correct))correctNames.add(answer.name);}
  const correct=new Set(),wrong=new Set(),missed=new Set();if(key==='neighbors'&&revealed){for(const c of d.catalog){if(answerNames.has(c.name))(correctNames.has(c.name)?correct:filters.style==='selfcheck'?wrong:missed).add(c.id);else if(filters.style==='typed'&&answers.some(text=>core.normalize(text)===core.normalize(c.name)))wrong.add(c.id);}}else if(current.countryId&&revealed)(result.rating==='Good'?correct:wrong).add(current.countryId);
  const pointData=[],marks=[];
  for(const copy of settings.copies){const world=group.append('g').attr('transform',`translate(${copy*1000},0)`);world.append('path').datum(d3.geoGraticule().step([20,20])()).attr('class','graticule').attr('d',path);
   if(window.GeominatorMaritime){const layer=window.GeominatorMaritime.mount(world,path);layer.paint({selectedId:!revealed||key==='neighbors'?current.countryId:null,correct,wrong,missed,labels:new Set(revealed?[current.countryId,...correct,...wrong]:[])});}
   world.append('g').selectAll('path').data(d.background).join('path').attr('class','territory').attr('d',path);
   world.append('g').selectAll('path').data(d.features).join('path').attr('class',f=>'mode-country'+(settings.isIsland(f)?' island-land':'')+(f.properties.id===current.countryId?' selected':'')+(correct.has(f.properties.id)?' review-correct':'')+(wrong.has(f.properties.id)?' review-incorrect':'')+(missed.has(f.properties.id)?' guess-missed':'')).attr('d',path);
   world.append('g').selectAll('circle').data(d.features.filter(f=>f.properties.small&&!settings.isIsland(f))).join('circle').attr('class',f=>'placement-country-dot'+(correct.has(f.properties.id)?' review-correct':'')+(wrong.has(f.properties.id)?' review-incorrect':'')).attr('cx',f=>projection(f.properties.point)[0]).attr('cy',f=>projection(f.properties.point)[1]).attr('r',3);
   if(water){const color=revealed?(result.rating==='Good'?' review-correct':' review-incorrect'):'';
    if(water.geometry.type==='Point')world.append('circle').attr('class','review-city-marker'+color).attr('cx',projection(current.point)[0]).attr('cy',projection(current.point)[1]).attr('r',4);
    else if(water.geometry.type==='MultiLineString'){const connectors=water.properties.lakeConnectorIndexes||[];for(const lake of [false,true])world.append('path').datum({type:'MultiLineString',coordinates:water.geometry.coordinates.filter((line,i)=>connectors.includes(i)===lake)}).attr('class','water-course selected'+(lake?' water-lake-connector':'')+color).attr('d',path);}
    else world.append('path').datum(water).attr('class','water-area selected'+color).attr('d',path);
   }
   if(key==='city-location'&&revealed&&point){world.append('path').datum({type:'LineString',coordinates:[point,current.point]}).attr('class','placement-arc').attr('d',path);}
   if(key==='neighbors'&&revealed)world.append('g').selectAll('path').data(d.waterFeatures.filter(f=>answerNames.has(f.properties.name))).join('path').attr('class',f=>'border-water '+(filters.style==='selfcheck'?(result.rating==='Good'?'review-correct':'review-incorrect'):correctNames.has(f.properties.name)?'guess-correct':'guess-missed')).attr('d',path);
   let points=[];if(key==='city-map'||key==='city-country'&&revealed||key==='city-location'&&revealed)points=[current.point];if(key==='capital-map-set'||['capital-set','city-set'].includes(key)&&revealed)points=(current.capitalPoints||current.answers.map(a=>d.cityTargets.find(t=>t.countryId===current.countryId&&t.name===a.name)?.point)).filter(Boolean);
   for(const p of points){const marker=world.append('circle').datum(p).attr('cx',projection(p)[0]).attr('cy',projection(p)[1]).attr('class','review-city-marker'+(revealed?(key==='city-location'&&filters.style==='typed'||result.rating==='Good'?' review-correct':' review-incorrect'):''));pointData.push(marker);}
   const guess=world.append('circle').attr('class','review-guess'+(revealed?(result.rating==='Good'?' review-correct':' review-incorrect'):'')).attr('display',point?null:'none');marks.push(guess);
  }
  let scale=null;const zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([1,20]).constrain(t=>settings.constrain(d3,t)).clickDistance(4).on('zoom',event=>{const t=settings.constrain(d3,event.transform);svg.property('__zoom',t);group.attr('transform',t);if(scale!==t.k){scale=t.k;group.selectAll('.island-land').attr('d',f=>settings.landPath(d3,f,projection,t.k));group.selectAll('circle').attr('r',4/t.k);}});svg.call(zoom).on('dblclick.zoom',null);
  if(key==='city-location'&&revealed&&filters.style==='typed')el('review-map-note').textContent='Actual location: green · Your guess: '+(result.rating==='Good'?'green ring':'red ring');
  const target=water||country,center=key==='city-map'?current.point:country?.properties.point||current.point;const fit=()=>{if(target)svg.call(zoom.transform,settings.focus(d3,target,projection,path,d3.zoomIdentity,{point:center}));};fit();
  const paintGuess=()=>{for(const mark of marks)mark.attr('display',point?null:'none').attr('cx',point?projection(point)[0]:0).attr('cy',point?projection(point)[1]:0);};paintGuess();
  svg.on('click.review',event=>{if(event.defaultPrevented||key!=='city-location'||filters.style!=='typed'||revealed||pending||busy)return;const p=d3.zoomTransform(svg.node()).invert(d3.pointer(event,svg.node()));const guess=projection.invert([((p[0]%1000)+1000)%1000,p[1]]);if(guess&&Math.abs(guess[1])<=90){point=guess;paintGuess();render();el('review-status').textContent='Location selected. Submit when ready.';}});
  scene={fit,zoomBy:factor=>svg.call(zoom.scaleBy,factor),place:guess=>{point=guess;paintGuess();render();}};
 }
 async function save(extra={}){
  if(!current||busy||result)return;const identity=generation;
  if(!pending)pending={attemptId,itemId:current.id,expectedVersion:queue[index].version,style:filters.style,answers:[...answers],...(point?{point}:{}),hintUsed,revealed:false,durationMs:Math.min(86400000,performance.now()-started),...extra};
  busy=true;el('review-status').textContent='Saving…';render();
  try{const saved=await api('/api/reviews',{method:'POST',body:JSON.stringify(pending)});if(identity!==generation)return;elapsedMs+=pending.durationMs;result=saved;pending=null;clock();el('review-status').textContent=saved.hintUsed?'Hint used · Again.':saved.revealed?'Answer revealed · Again.':'';render();draw();el('review-next').focus({preventScroll:true});}
  catch(error){if(identity!==generation)return;el('review-status').textContent=error.message+(error.status===409?' Return to reviews and refresh.':' Nothing will advance until the save is confirmed.');if([400,403,409,413,415].includes(error.status)){pending=null;el('review-end').disabled=false;el('review-form').hidden=true;el('review-selfcheck').hidden=true;el('review-skip').hidden=true;el('review-uncover').hidden=true;}}
  finally{busy=false;if(pending)render();}
 }
 el('review-prompt-stage').addEventListener('click',event=>{if(current&&!result&&!pending&&event.target.closest?.('.capital-pronunciation a')){hintUsed=true;el('review-status').textContent='Pronunciation source opened. This review will count as Again.';}});
 el('review-form').onsubmit=event=>{event.preventDefault();if(!current||busy||pending)return;if(current.challenge==='city-location'){if(point)save();return;}const text=el('review-input').value.trim();if(!text)return;const already=new Set(answers.map(core.normalize));if(already.has(core.normalize(text))){el('review-status').textContent='You already entered that answer.';return;}answers.push(text);const grade=core.judge(current,{style:'typed',answers},allNames);if(current.answers.length>1&&grade.found===answers.length&&grade.found<current.answers.length){el('review-input').value='';el('review-status').textContent='Correct. Keep going.';render();return;}save();};
 el('review-know').onclick=()=>save({recalled:true});el('review-unknown').onclick=()=>save({recalled:false});el('review-uncover').onclick=()=>save({revealed:true});el('review-retry').onclick=()=>save();
 async function next(){if(busy||pending)return;if(!result&&(answers.length||hintUsed)){await save();return;}index++;await nextItem();}
 el('review-next').onclick=el('review-skip').onclick=next;
 el('review-end').onclick=async()=>{if(busy||pending)return;current=null;el('review-session').hidden=el('review-answer-card').hidden=true;el('review-dashboard').hidden=false;await loadDashboard({keepFilters:true});};
 el('review-start-due').onclick=()=>start('due');el('review-start-new').onclick=()=>start('new');el('review-refresh').onclick=()=>open();
 el('review-collection').onchange=()=>changeFilters({collection:el('review-collection').value});el('review-challenge').onchange=()=>changeFilters({challenges:el('review-challenge').value?[el('review-challenge').value]:null});el('review-style').onchange=()=>changeFilters({style:el('review-style').value});
 el('review-zoom-in').onclick=()=>scene?.zoomBy(GeominatorMap.zoomStep);el('review-zoom-out').onclick=()=>scene?.zoomBy(1/GeominatorMap.zoomStep);el('review-map-fit').onclick=()=>scene?.fit();
 async function showHistory(more=false){if(!user)return;try{const data=await api('/api/reviews/history?limit=50'+(more&&historyCursor?'&cursor='+encodeURIComponent(historyCursor):''));if(!more)el('review-history').replaceChildren();for(const attempt of data.attempts){const item=byId.get(attempt.item_id),row=document.createElement('div');row.className='review-history-row';row.textContent=attempt.rating+' · '+(labels[item?.challenge]||'Review')+' · '+(item?.name||item?.countryName||attempt.item_id);const detail=document.createElement('small');detail.textContent=(attempt.evidence.answers.length?'Answers: '+attempt.evidence.answers.join(' · ')+' · ':'')+date(attempt.reviewed_at)+(attempt.result?.distanceKm!=null?' · '+attempt.result.distanceKm.toFixed(1)+' km':'')+(attempt.hint_used?' · Hint used':'')+(attempt.revealed?' · Answer revealed':'')+' · Next '+date(attempt.schedule.due);row.append(detail);el('review-history').append(row);}if(!data.attempts.length&&!more)el('review-history').textContent='No saved reviews yet.';historyCursor=data.nextCursor;el('review-history-more').hidden=!historyCursor;el('review-history').hidden=false;}catch(error){el('review-account-message').textContent=error.message;}}
 el('review-history-button').onclick=()=>showHistory();el('review-history-more').onclick=()=>showHistory(true);
 function handleKeydown(event){if(event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.target.closest?.('select,.mode-switch,.game-navigation'))return true;if(event.key==='Tab'&&!event.shiftKey&&current){event.preventDefault();if(!event.repeat)next();}return true;}
 window.GeominatorReviews={open,close(){},syncFilters,setFilter,toggleFilter,handleKeydown,get filters(){return filters;},get current(){return current;},get pending(){return pending;},get snapshot(){return snapshot;},start,place:guess=>scene?.place?.(guess)};
 window.addEventListener('online',()=>{el('review-sync-status').textContent=pending?'Connected. Retry the pending save.':'Connected.';});window.addEventListener('offline',()=>{el('review-sync-status').textContent='Offline. Reviews require a connection to save.';});
 setInterval(clock,1000);
 account().catch(()=>{el('account-name').textContent='Practice locally · Connect to sign in and sync reviews.';});if(active())open();
})();
