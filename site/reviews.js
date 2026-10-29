(function(){
 'use strict';
 const el=id=>document.getElementById(id),core=GeominatorReviewCore,F=GeominatorFilters;
 const labels={'country-map':'Countries · Map','country-shape':'Country shapes',neighbors:'Neighbours & waters','flag-map':'Flags on map','flag-country':'Flag → country','capital-map-set':'Name capitals · Map','capital-set':'Country → capitals','city-set':'Country → cities','city-map':'Name city · Map','city-country':'City → country','city-location':'Place city','water-map':'Water · Map'};
 let user=null,loading=null,catalog=null,byId=new Map(),allNames=[],filters={extrasOnly:window.GeominatorCountryCollections?.extrasOnly||false,countryCollection:window.GeominatorCountryCollections?.active||'base',continent:null,category:null,challenges:null,collections:['capitals'],style:'typed'},snapshot=null,queue=[],index=0,current=null,answers=[],point=null,attemptId=null,result=null,started=0,scene=null,historyCursor=null,generation=0,elapsedMs=0,hintUsed=false,guesses=[],jobs=[],sending=false,pausedAt=null,pausedMs=0,filterSaving=false,preferenceWrite=Promise.resolve(),filterRevision=0,selfRevealed=false,recallDuration=null,correctionCount=0;
 const active=()=>window.GeominatorModes?.activeGame==='review',source=()=>window.GeominatorModes.selfCheckData();
 function clock(){if(!active())return;const extra=current&&!result?(recallDuration??duration()):0;el('review-elapsed').textContent=formatTime(elapsedMs+extra);}
 const date=value=>new Date(value).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
 function accountUi(){el('account-name').textContent=user?'Reviews signed in as '+user.displayName:'Practice locally. Sign in to sync reviews.';el('account-signin').hidden=!!user;el('account-signout').hidden=!user;}
 function clearPrivate(){queue=[];jobs=[];sending=false;guesses=[];hintUsed=false;filters={extrasOnly:window.GeominatorCountryCollections?.extrasOnly||false,countryCollection:window.GeominatorCountryCollections?.active||'base',continent:null,category:null,challenges:null,collections:['capitals'],style:'typed'};current=null;result=null;snapshot=null;elapsedMs=0;answers=[];point=null;historyCursor=null;scene=null;el('review-input').value='';el('review-found').replaceChildren();el('review-correct-answer').replaceChildren();el('review-status').textContent='';d3.select('#review-map').selectAll('*').remove();clock();el('review-session').hidden=true;el('review-answer-card').hidden=true;el('review-dashboard').hidden=false;el('review-history').replaceChildren();for(const id of ['due','new','learning'])el('review-'+id+'-count').textContent='—';el('review-start-due').disabled=el('review-start-new').disabled=true;el('review-sync-status').textContent='Sign in to sync reviews.';el('review-retry').hidden=el('review-resolve').hidden=true;optionStates();}
 async function api(path,options={}){
  if(navigator.onLine===false)throw new Error('You’re offline. Connect to the internet, then retry.');
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);let response;try{response=await fetch(path,{credentials:'same-origin',cache:'no-store',...options,signal:controller.signal,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...(options.headers||{})}});}catch(error){if(error.name==='AbortError')throw new Error('The server did not confirm the save. Connect, then retry this same attempt.');throw error;}finally{clearTimeout(timeout);}let data;try{data=await response.json();}catch{throw new Error('The server returned an invalid response. Retry when connected.');}
  if(!response.ok){if(response.status===401){const unsaved=jobs.length;generation++;user=null;clearPrivate();accountUi();el('review-account-message').textContent=unsaved?'Sign-in expired. Unconfirmed reviews could not be retained. Sign in and reload your saved history.':'Sign in to continue reviewing.';}const error=new Error(data.error||'The review could not be saved.');error.status=response.status;throw error;}return data;
 }
 async function account(){const data=await api('/api/account');const next=data.authenticated?data.user:null;if(user?.id!==next?.id){generation++;clearPrivate();}user=next;el('account-signin').href=data.signIn;el('account-signout').href=data.signOut;accountUi();return user;}
 async function loadCatalog(){if(catalog)return;const response=await fetch('review-catalog.json?v=64');if(!response.ok)throw new Error('The review collection could not load.');catalog=await response.json();byId=new Map(catalog.items.map(i=>[i.id,i]));allNames=[...new Set(catalog.items.flatMap(i=>i.answers.map(a=>a.name)))];}
 async function loadDashboard({keepFilters=false}={}){
  if(jobs.length){syncStatus();return;}
  if(!user){el('review-account-message').textContent='Sign in with ChatGPT above to save reviews and continue on another device.';return;}
  const revision=filterRevision,identity=generation,query=keepFilters?'&filters='+encodeURIComponent(JSON.stringify(filters)):'';const data=await api('/api/reviews?queue=due&limit=20&countryCollection='+(window.GeominatorCountryCollections?.active||'base')+'&extrasOnly='+!!window.GeominatorCountryCollections?.extrasOnly+query);if(identity!==generation||revision!==filterRevision)return;snapshot=data;filters=snapshot.preferences;elapsedMs=snapshot.elapsedMs||0;clock();
  el('review-account-message').textContent='Your reviews and schedules are saved to your account.';for(const [key,value] of Object.entries(snapshot.counts))if(el('review-'+key+'-count'))el('review-'+key+'-count').textContent=value;
  el('review-start-due').disabled=!snapshot.counts.due;el('review-start-new').disabled=!snapshot.counts.new;
  el('review-next-due').textContent=snapshot.nextDue?'Next scheduled review: '+date(snapshot.nextDue):snapshot.counts.learning?'No upcoming reviews in these filters.':'Choose due reviews or start with 20 new items.';
  optionStates();el('review-sync-status').textContent='Synced · '+date(snapshot.serverTime);syncFilters();
 }
 function syncFilters(){
  if(!active())return;for(const id of ['shared-continent-card','shared-category-card'])if(el(id).parentNode!==el('review-sidebar'))el('review-sidebar').append(el(id));
  el('all-continents').setAttribute('aria-pressed',String(!F.values(filters.continent).length));el('all-categories').setAttribute('aria-pressed',String(!F.values(filters.category).length));
  const states=new Set(snapshot?.states.map(s=>s.itemId)||[]);for(const row of document.querySelectorAll('[data-continent],[data-category]')){const type=row.dataset.continent?'continent':'category',value=row.dataset.continent||row.dataset.category;row.setAttribute('aria-pressed',String(F.has(filters[type],value)));const entries=catalog?core.filter(catalog.items,{...filters,continent:type==='continent'?[value]:null,category:type==='category'?[value]:null}):[];const n=entries.filter(i=>states.has(i.id)).length;row.querySelector('.continent-count').textContent=n+' / '+entries.length;row.querySelector('.continent-fill').style.width=(entries.length?n/entries.length*100:0)+'%';}
  el('continent-scope').textContent=el('category-scope').textContent='Any selected row within each group. Groups combine. Counts show items started. Country filters exclude water.';
 }
 async function changeFilters(next){
  if(jobs.length){optionStates();el('review-sync-status').textContent='Wait for pending reviews to save before changing settings.';return;}
  if(current&&!result&&(guesses.length||hintUsed||selfRevealed)){el('review-status').textContent='Finish this question or uncover before changing settings.';return;}
  filters={...filters,...next};if(filters.collections!=null)filters.collections=F.values(filters.collections);syncFilters();optionStates();
  if(!user)return;filterSaving=true;const desired=JSON.parse(JSON.stringify(filters)),revision=++filterRevision,identity=generation;
  preferenceWrite=preferenceWrite.catch(()=>{}).then(()=>{if(identity!==generation)return;return api('/api/review-preferences',{method:'PUT',body:JSON.stringify(desired)});});
  try{await preferenceWrite;if(identity!==generation||revision!==filterRevision)return;current=null;result=null;el('review-session').hidden=el('review-answer-card').hidden=true;el('review-dashboard').hidden=false;await loadDashboard({keepFilters:true});}
  catch(error){if(identity===generation&&revision===filterRevision)el('review-account-message').textContent='Settings are not synced. '+error.message;}
  finally{if(revision===filterRevision){filterSaving=false;optionStates();}}
 }
 function setFilter(type,value){return changeFilters(type==='collection'?{collections:[value]}:{[type]:value});}
 function toggleFilter(type,value){return setFilter(type,F.toggle(filters[type],value));}
 async function open(){
  el('review-workspace').hidden=false;if(current&&!result&&pausedAt!==null&&!document.hidden){pausedMs+=performance.now()-pausedAt;pausedAt=null;}if(loading)return loading;
  loading=(async()=>{try{await account();await loadCatalog();if(user){if(current){el('review-session').hidden=false;el('review-dashboard').hidden=true;render();}else await loadDashboard();}else await loadDashboard();syncFilters();}catch(error){el('review-account-message').textContent=error.message;}finally{loading=null;}})();return loading;
 }
 async function start(kind){
  try{if(jobs.length){syncStatus();return;}if(filterSaving)await preferenceWrite;await loadCatalog();const data=await api('/api/reviews?queue='+kind+'&limit=20&filters='+encodeURIComponent(JSON.stringify(filters)));queue=data.queue;index=0;if(!queue.length){await loadDashboard({keepFilters:true});return;}el('review-dashboard').hidden=true;el('review-session').hidden=el('review-answer-card').hidden=false;await nextItem();}catch(error){el('review-account-message').textContent=error.message;}
 }
 async function nextItem(){
  if(index>=queue.length){current=null;result=null;el('review-session').hidden=el('review-answer-card').hidden=true;el('review-dashboard').hidden=false;await loadDashboard({keepFilters:true});el('review-account-message').textContent=jobs.length?'Session finished. Keep this page open while reviews save.':'Session finished. Saved reviews stay in your history.';syncStatus();return;}
  current=byId.get(queue[index].itemId);answers=[];point=null;result=null;hintUsed=false;guesses=[];selfRevealed=false;recallDuration=null;correctionCount=0;pausedAt=null;pausedMs=0;attemptId=crypto.randomUUID();started=performance.now();el('review-input').value='';el('review-status').textContent='';render();
  if(!source().ready){el('review-status').textContent='Loading the map…';for(let n=0;n<100&&!source().ready;n++)await new Promise(resolve=>setTimeout(resolve,100));if(!source().ready){el('review-status').textContent='The map could not load. Refresh to retry.';return;}}
  draw();render();started=performance.now();pausedAt=document.hidden?started:null;if(filters.style==='typed'&&current.challenge!=='city-location')el('review-input').focus({preventScroll:true});
 }
 function displayScopes(){return current?.countryScopes?.filter(c=>(!filters.extrasOnly||c.extra)&&(!F.values(filters.continent).length||F.has(filters.continent,c.region))&&(!F.values(filters.category).length||F.values(filters.category).some(key=>c.categories.includes(key))))||[];}
 function displayAnswers(){return current?.acceptedNames?displayScopes().map(c=>c.name):current.answers.map(a=>a.name);}
 function render(){
  if(!current)return;prompt();const self=filters.style==='selfcheck',location=current.challenge==='city-location';
  el('review-game-label').textContent=labels[current.challenge];el('review-session-count').textContent=(index+1)+' / '+queue.length;
  el('review-form').hidden=self||!!result;el('review-selfcheck').hidden=!self||!selfRevealed||!!result;el('review-reveal').hidden=!self||selfRevealed||!!result;el('review-reveal').disabled=!source().ready;el('review-input').hidden=el('review-input-label').hidden=location;el('review-input').required=!location;el('review-submit').textContent=location?'Submit location':'Check answer ↵';el('review-input').disabled=!source().ready;for(const id of ['review-know','review-unknown'])el(id).disabled=!source().ready;el('review-submit').disabled=!source().ready||location&&!point;
  el('review-uncover').hidden=self||!!result;el('review-skip').hidden=!!result||selfRevealed;el('review-next').hidden=!result;el('review-result').hidden=!result&&!selfRevealed;for(const id of ['review-rating','review-typos','review-scheduled'])el(id).hidden=!result;el('review-revise').hidden=!self||!result;el('review-revise').disabled=jobs.length>=20;el('review-revise').textContent=result?.recalled?'Change to Fail':'Change to Pass';
  el('review-end').disabled=false;el('review-next').disabled=blocked();
  el('review-found').replaceChildren();if(!result)for(const text of answers){const li=document.createElement('li');li.textContent='✓ '+text;el('review-found').append(li);}
  el('review-answer-instruction').textContent=location&&!self?'Click a location, then check it. You can retry; within 100 km is correct.':self?'':['neighbors','capital-map-set','capital-set','city-set'].includes(current.challenge)?'Enter answers one at a time. Order does not matter.':'Use the English name. Small typos are accepted; alternative names are not.';
  if(selfRevealed&&!result){GeominatorPronunciation.render(el('review-correct-answer'),displayAnswers());el('review-answer-note').textContent=[current.note,current.flagNote].filter(Boolean).join(' ');el('review-answer-note').hidden=!el('review-answer-note').textContent;}
  if(result){el('review-rating').textContent=result.rating;el('review-rating').className='review-rating '+(result.rating==='Again'?'again':result.rating==='Hard'?'hard':'good');GeominatorPronunciation.render(el('review-correct-answer'),displayAnswers());el('review-answer-note').textContent=[current.note,current.flagNote].filter(Boolean).join(' ');el('review-answer-note').hidden=!el('review-answer-note').textContent;el('review-typos').textContent=result.distanceKm!==null?result.distanceKm.toFixed(1)+' km from the actual location.':result.typos.map(t=>'Accepted typo: '+t.typed+' → '+t.accepted).join(' · ');el('review-scheduled').textContent=(result.due?'Saved · Next review '+date(result.due):'Saving in the background…')+' · '+(result.reason||'');}
  for(const pair of el('review-correct-answer').querySelectorAll('.capital-name-pair'))window.GeominatorCountryCollections?.affiliationBelow(pair.querySelector('.capital-name-label'),pair.querySelector('.capital-name-label').textContent);
 }
 function prompt(){
  window.GeominatorCountryCollections?.preloadFlags(queue.slice(index+1,index+4).map(q=>byId.get(q.itemId)?.flag).filter(Boolean));
  const key=current.challenge;let question='';if(['country-map','country-shape'].includes(key))question='Name this country';else if(key.startsWith('flag-'))question='Name the country';else if(key==='neighbors')question=current.countryName;else if(key==='city-country')question=current.name;else if(key==='city-location')question=current.name;else if(key==='city-map')question='Name this city';else if(key==='water-map')question='Name this water feature';else question=current.countryName;
  el('review-question').textContent=question;GeominatorPronunciation.below(el('review-question'),['city-location','city-country'].includes(key)?current.name:'');window.GeominatorCountryCollections?.affiliationBelow(el('review-question'),['neighbors','capital-map-set','capital-set','city-set'].includes(key)?current.countryId:null);
  el('review-flag').hidden=!key.startsWith('flag-');if(window.GeominatorCountryCollections)window.GeominatorCountryCollections.renderFlag(el('review-flag'),current.flag||'');else el('review-flag').textContent=current.flag||'';el('review-country-context').textContent=['city-location','city-map'].includes(key)?current.countryName:'';window.GeominatorCountryCollections?.affiliationBelow(el('review-country-context'),['city-location','city-map'].includes(key)?current.countryId:null);
 }
 function draw(){
  if(!current||!source().ready)return;prompt();const d=source(),key=current.challenge,displayCountryId=key==='flag-country'&&current.countryScopes?.length?(displayScopes()[0]?.id||current.countryId):current.countryId,revealed=!!result||selfRevealed,hidden=['flag-country','neighbors','capital-set','city-set','city-country'].includes(key)&&!revealed;
  const svg=d3.select('#review-map');svg.selectAll('*').remove();svg.on('.zoom',null);svg.on('.review',null);svg.node().toggleAttribute('hidden',hidden);el('review-map-controls').hidden=hidden;
  el('review-map-note').textContent=hidden?'Location appears after submission.':key==='city-location'&&!revealed?'Capital and city positions stay hidden until submission.':'Drag to pan · Scroll to zoom';
  if(hidden){scene=null;return;}
  const settings=GeominatorMap,projection=d3.geoEquirectangular().scale(1000/(2*Math.PI)).translate([500,300]),path=settings.cachedPath(d3,projection),group=svg.append('g'),country=d.features.find(f=>f.properties.id===displayCountryId),water=key==='water-map'?window.GeominatorWater.features.find(f=>f.properties.id===current.featureId):null;
  if(key==='country-shape'&&!revealed){const p=d3.geoMercator().fitExtent([[80,45],[920,555]],country);group.append('path').attr('class','country-silhouette').attr('d',d3.geoPath(p)(country));scene={zoomBy:()=>{},fit:()=>{}};return;}
  const answerNames=new Set(displayAnswers()),correctNames=new Set();if(result){if(filters.style==='selfcheck'&&result.rating!=='Again')for(const name of answerNames)correctNames.add(name);else for(const answer of current.answers)if(answers.some(text=>core.match(text,answer,allNames).correct))correctNames.add(answer.name);}
  const correct=new Set(),wrong=new Set(),missed=new Set();if(key==='neighbors'&&result){for(const c of d.catalog){if(answerNames.has(c.name))(correctNames.has(c.name)?correct:filters.style==='selfcheck'?wrong:missed).add(c.id);else if(filters.style==='typed'&&answers.some(text=>core.normalize(text)===core.normalize(c.name)))wrong.add(c.id);}}else if(displayCountryId&&result)(result.rating!=='Again'?correct:wrong).add(displayCountryId);
  const pointData=[],marks=[];
  for(const copy of settings.copies){const world=group.append('g').attr('transform',`translate(${copy*1000},0)`);world.append('path').datum(d3.geoGraticule().step([20,20])()).attr('class','graticule').attr('d',path);
   if(window.GeominatorMaritime){const layer=window.GeominatorMaritime.mount(world,path);layer.paint({selectedId:!revealed||key==='neighbors'?displayCountryId:null,correct,wrong,missed,labels:new Set(revealed?[displayCountryId,...correct,...wrong]:[])});}
   world.append('g').selectAll('path').data(d.background).join('path').attr('class','territory').attr('d',path);
   world.append('g').selectAll('path').data(d.features).join('path').attr('class',f=>'mode-country'+(settings.isIsland(f)?' island-land':'')+(f.properties.id===displayCountryId?' selected':'')+(correct.has(f.properties.id)?' review-correct':'')+(wrong.has(f.properties.id)?' review-incorrect':'')+(missed.has(f.properties.id)?' guess-missed':'')).attr('d',path);
   world.append('g').selectAll('circle').data(d.features.filter(f=>f.properties.small&&!settings.isIsland(f))).join('circle').attr('class',f=>'placement-country-dot'+(correct.has(f.properties.id)?' review-correct':'')+(wrong.has(f.properties.id)?' review-incorrect':'')).attr('cx',f=>projection(f.properties.point)[0]).attr('cy',f=>projection(f.properties.point)[1]).attr('r',3);
   if(water){const color=result?(result.rating!=='Again'?' review-correct':' review-incorrect'):'';
    if(water.geometry.type==='Point')world.append('circle').attr('class','review-city-marker'+color).attr('cx',projection(current.point)[0]).attr('cy',projection(current.point)[1]).attr('r',4);
    else if(water.geometry.type==='MultiLineString'){const connectors=water.properties.lakeConnectorIndexes||[];for(const lake of [false,true])world.append('path').datum({type:'MultiLineString',coordinates:water.geometry.coordinates.filter((line,i)=>connectors.includes(i)===lake)}).attr('class','water-course selected'+(lake?' water-lake-connector':'')+color).attr('d',path);}
    else world.append('path').datum(water).attr('class','water-area selected'+color).attr('d',path);
   }
   if(key==='city-location'&&revealed&&point){world.append('path').datum({type:'LineString',coordinates:[point,current.point]}).attr('class','placement-arc').attr('d',path);}
   if(key==='neighbors'&&revealed)world.append('g').selectAll('path').data(d.waterFeatures.filter(f=>answerNames.has(f.properties.name))).join('path').attr('class',f=>'border-water '+(!result?'selected':filters.style==='selfcheck'?(result.rating!=='Again'?'review-correct':'review-incorrect'):correctNames.has(f.properties.name)?'guess-correct':'guess-missed')).attr('d',path);
   let points=[];if(key==='city-map'||key==='city-country'&&revealed||key==='city-location'&&revealed)points=[current.point];if(key==='capital-map-set'||['capital-set','city-set'].includes(key)&&revealed)points=(current.capitalPoints||current.answers.map(a=>d.cityTargets.find(t=>t.countryId===displayCountryId&&t.name===a.name)?.point)).filter(Boolean);
   for(const p of points){const marker=world.append('circle').datum(p).attr('cx',projection(p)[0]).attr('cy',projection(p)[1]).attr('class','review-city-marker'+(result?(key==='city-location'&&filters.style==='typed'||result.rating!=='Again'?' review-correct':' review-incorrect'):''));pointData.push(marker);}
   const guess=world.append('circle').attr('class','review-guess'+(result?(result.rating!=='Again'?' review-correct':' review-incorrect'):'')).attr('display',point?null:'none');marks.push(guess);
  }
  let scale=null;const zoom=d3.zoom().extent([[0,0],[1000,600]]).scaleExtent([1,20]).constrain(t=>settings.constrain(d3,t)).clickDistance(4).on('zoom',event=>{const t=settings.constrain(d3,event.transform);svg.property('__zoom',t);group.attr('transform',t);if(scale!==t.k){scale=t.k;group.selectAll('.island-land').attr('d',f=>settings.landPath(d3,f,projection,t.k));group.selectAll('circle').attr('r',4/t.k);}});svg.call(zoom).on('dblclick.zoom',null);
  if(key==='city-location'&&revealed&&filters.style==='typed')el('review-map-note').textContent='Actual location: green · Your guess: '+(result?.rating!=='Again'?'green ring':'red ring');
  const target=water||country,center=key==='city-map'?current.point:country?.properties.point||current.point;const fit=()=>{if(target)svg.call(zoom.transform,settings.focus(d3,target,projection,path,d3.zoomIdentity,{point:center}));};fit();
  const paintGuess=()=>{for(const mark of marks)mark.attr('display',point?null:'none').attr('cx',point?projection(point)[0]:0).attr('cy',point?projection(point)[1]:0);};paintGuess();
  svg.on('click.review',event=>{if(event.defaultPrevented||key!=='city-location'||filters.style!=='typed'||revealed||!!result)return;const p=d3.zoomTransform(svg.node()).invert(d3.pointer(event,svg.node()));const guess=projection.invert([((p[0]%1000)+1000)%1000,p[1]]);if(guess&&Math.abs(guess[1])<=90){point=guess;paintGuess();render();el('review-status').textContent='Location selected. Submit when ready.';}});
  scene={fit,zoomBy:factor=>svg.call(zoom.scaleBy,factor),place:guess=>{if(result)return;point=guess;paintGuess();render();}};
 }
 function duration(){return Math.round(Math.min(86400000,Math.max(1,(pausedAt??performance.now())-started-pausedMs)));}
 document.addEventListener('visibilitychange',()=>{if(!current||result||selfRevealed)return;if(document.hidden){if(pausedAt===null)pausedAt=performance.now();}else if(pausedAt!==null){pausedMs+=performance.now()-pausedAt;pausedAt=null;}});
 function blocked(){return navigator.onLine===false||jobs.some(j=>j.error)||jobs.length>=20;}
 function optionStates(){
  for(const button of el('review-games').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.reviewGame==='all'?!F.values(filters.challenges).length:F.has(filters.challenges,button.dataset.reviewGame)));
  for(const button of el('review-collections').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.collection==='all'?!F.values(filters.collections).length:F.has(filters.collections,button.dataset.collection)));
  for(const button of el('review-styles').querySelectorAll('button'))button.setAttribute('aria-pressed',String(filters.style===button.dataset.reviewStyle));
 }
 function syncStatus(){
  const failed=jobs.find(j=>j.error),fatal=failed&&[400,403,404,409,413,415].includes(failed.error.status);
  el('review-sync-status').textContent=failed?jobs.length+' unsaved review(s). '+failed.error.message:navigator.onLine===false?'Offline. Connect to save and continue.':jobs.length?'Saving '+jobs.length+' review(s) in the background. Keep this page open.':'All reviews saved.';
  el('review-retry').hidden=!failed||fatal;el('review-retry').disabled=sending;el('review-resolve').hidden=!fatal;
  el('review-start-due').disabled=!!jobs.length||!snapshot?.counts.due;el('review-start-new').disabled=!!jobs.length||!snapshot?.counts.new;
  if(current&&result){el('review-next').disabled=blocked();if(failed&&result.requestId===failed.payload.attemptId)el('review-scheduled').textContent='Not saved yet. '+failed.error.message;}
 }
 async function drain(){
  if(sending||!jobs.length||jobs[0].error)return;const identity=generation,job=jobs[0];sending=true;syncStatus();
  try{const saved=await api(job.correction?'/api/reviews/correction':'/api/reviews',{method:'POST',body:JSON.stringify(job.payload)});if(identity!==generation)return;
   jobs.shift();if(current?.id===job.itemId&&result?.requestId===job.payload.attemptId){result={...saved,requestId:job.payload.attemptId};render();}
  }catch(error){if(identity!==generation)return;job.error=error;}finally{if(identity===generation){sending=false;syncStatus();if(jobs.length&&!jobs[0].error)void drain();else if(!jobs.length&&!current)loadDashboard({keepFilters:true}).catch(error=>{el('review-account-message').textContent=error.message;});}}
 }
 function save(extra={}){
  if(!current||result)return;
  const payload={attemptId,itemId:current.id,expectedVersion:queue[index].version,style:filters.style,answers:[...answers],...(point?{point:[...point]}:{}),hintUsed,revealed:false,durationMs:recallDuration??duration(),guesses:guesses.map(g=>({...g})),...extra};
  result={...core.judge(current,payload,allNames),due:null,requestId:payload.attemptId};elapsedMs+=payload.durationMs;jobs.push({payload,itemId:current.id,error:null});
  el('review-status').textContent=result.reason;clock();render();draw();syncStatus();el('review-next').focus({preventScroll:true});void drain();
 }
 function recordGuess(guess){if(guesses.length>=200){el('review-status').textContent='Guess limit reached. Uncover to finish this review.';return false;}guesses.push({...guess,elapsedMs:duration()});return true;}
 el('review-prompt-stage').addEventListener('click',event=>{if(current&&!result&&!selfRevealed&&event.target.closest?.('.capital-pronunciation a')){hintUsed=true;el('review-status').textContent='Pronunciation source opened. Hint recorded; this review will count as Again.';}});
 el('review-form').onsubmit=event=>{
  event.preventDefault();if(!current||result||!source().ready)return;
  if(current.challenge==='city-location'){
   if(!point||!recordGuess({point:[...point]}))return;const grade=core.judge(current,{style:'typed',point},allNames);
   if(!grade.recalled){el('review-status').textContent='Not close enough. Try another location or uncover.';return;}save();return;
  }
  const text=el('review-input').value.trim();if(!text)return;const matched=current.answers.find(answer=>core.match(text,answer,allNames).correct&&!answers.some(a=>core.match(a,answer,allNames).correct));
  if(answers.some(a=>core.normalize(a)===core.normalize(text))){el('review-status').textContent='You already entered that answer.';return;}
  if(!recordGuess({answer:text}))return;
  if(!matched&&!current.acceptedNames?.some(name=>core.normalize(name)===core.normalize(text))){el('review-status').textContent='Not quite. Try again or uncover.';el('review-input').select();return;}
  answers.push(text);el('review-input').value='';
  if(answers.length<current.answers.length){el('review-status').textContent='Correct. Keep going.';render();return;}save();
 };
 el('review-reveal').onclick=()=>{if(!current||result||selfRevealed||!source().ready)return;const before=el('review-reveal').getBoundingClientRect?.().top;recallDuration=duration();selfRevealed=true;render();draw();el('review-know').focus({preventScroll:true});const after=el('review-selfcheck').getBoundingClientRect?.().top;if(Number.isFinite(before)&&Number.isFinite(after)&&Math.abs(after-before)>1)window.scrollBy?.(0,after-before);};
 el('review-know').onclick=()=>{if(selfRevealed)save({recalled:true});};el('review-unknown').onclick=()=>{if(selfRevealed)save({recalled:false});};el('review-uncover').onclick=()=>save({revealed:true});
 el('review-revise').onclick=()=>{
  if(!current||!result||filters.style!=='selfcheck'||jobs.length>=20)return;const recalled=!result.recalled,payload={attemptId:crypto.randomUUID(),reviewAttemptId:attemptId,expectedVersion:queue[index].version+1+correctionCount++,recalled};
  result={...core.judge(current,{style:'selfcheck',recalled,hintUsed,durationMs:recallDuration||0},allNames),requestId:payload.attemptId,due:null};jobs.push({payload,itemId:current.id,correction:true,error:null});render();draw();syncStatus();void drain();
 };
 el('review-retry').onclick=async()=>{for(const job of jobs)if(![400,403,404,409,413,415].includes(job.error?.status))job.error=null;await drain();};
 el('review-resolve').onclick=async()=>{if(sending)return;const rejected=jobs.findIndex(j=>[400,403,404,409,413,415].includes(j.error?.status));if(rejected<0)return;jobs.splice(rejected,1);el('review-account-message').textContent='Rejected review discarded. Its schedule was not changed by this submission.';current=null;result=null;el('review-session').hidden=el('review-answer-card').hidden=true;el('review-dashboard').hidden=false;syncStatus();if(jobs.length)void drain();else await loadDashboard({keepFilters:true});};
 async function next(){if(blocked()){syncStatus();return;}if(result){if(blocked()){syncStatus();return;}index++;await nextItem();return;}if(selfRevealed&&!result)return;if(guesses.length||answers.length||hintUsed){save({revealed:true});return;}index++;await nextItem();}
 el('review-next').onclick=el('review-skip').onclick=next;
 el('review-end').onclick=async()=>{if(current&&!result&&(guesses.length||answers.length||hintUsed))save({revealed:true});current=null;result=null;el('review-session').hidden=el('review-answer-card').hidden=true;el('review-dashboard').hidden=false;await loadDashboard({keepFilters:true});syncStatus();};
 el('review-start-due').onclick=()=>start('due');el('review-start-new').onclick=()=>start('new');el('review-refresh').onclick=()=>open();
 for(const [value,label] of [['all','All games'],...Object.entries(labels)]){const button=document.createElement('button');button.type='button';button.dataset.reviewGame=value;button.textContent=label;button.onclick=()=>changeFilters({challenges:value==='all'?null:F.toggle(filters.challenges,value)});el('review-games').append(button);}
 for(const button of el('review-collections').querySelectorAll('button'))button.onclick=()=>changeFilters({collections:button.dataset.collection==='all'?null:F.toggle(filters.collections,button.dataset.collection)});
 for(const button of el('review-styles').querySelectorAll('button'))button.onclick=()=>changeFilters({style:button.dataset.reviewStyle});
 optionStates();
 el('review-zoom-in').onclick=()=>scene?.zoomBy(GeominatorMap.zoomStep);el('review-zoom-out').onclick=()=>scene?.zoomBy(1/GeominatorMap.zoomStep);el('review-map-fit').onclick=()=>scene?.fit();
 async function showHistory(more=false){if(!user)return;try{const data=await api('/api/reviews/history?limit=50'+(more&&historyCursor?'&cursor='+encodeURIComponent(historyCursor):''));if(!more)el('review-history').replaceChildren();for(const attempt of data.attempts){const item=byId.get(attempt.item_id),row=document.createElement('div');row.className='review-history-row';row.textContent=(attempt.evidence.correctionOf?'Correction · ':'')+attempt.rating+' · '+(labels[item?.challenge]||'Review')+' · '+(item?.name||item?.countryName||attempt.item_id);const detail=document.createElement('small');detail.textContent=(attempt.evidence.answers.length?'Answers: '+attempt.evidence.answers.join(' · ')+' · ':'')+date(attempt.reviewed_at)+(attempt.result?.distanceKm!=null?' · '+attempt.result.distanceKm.toFixed(1)+' km':'')+' · '+((attempt.evidence.originalDurationMs??attempt.evidence.durationMs??0)/1000).toFixed(1)+' s'+(attempt.evidence.guesses?.length?' · '+attempt.evidence.guesses.length+' guesses':'')+(attempt.hint_used?' · Hint used':'')+(attempt.revealed?' · Answer revealed':'')+' · Next '+date(attempt.schedule.due);row.append(detail);el('review-history').append(row);}if(!data.attempts.length&&!more)el('review-history').textContent='No saved reviews yet.';historyCursor=data.nextCursor;el('review-history-more').hidden=!historyCursor;el('review-history').hidden=false;}catch(error){el('review-account-message').textContent=error.message;}}
 el('review-history-button').onclick=()=>showHistory();el('review-history-more').onclick=()=>showHistory(true);
 function handleKeydown(event){if(event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.target.closest?.('select,.mode-switch,.game-navigation'))return true;if(event.key==='Tab'&&!event.shiftKey&&current){event.preventDefault();if(!event.repeat)next();}return true;}
 window.GeominatorReviews={changeCountryCollection(){filterRevision++;queue=[];current=null;result=null;snapshot=null;scene=null;filters={...filters,countryCollection:window.GeominatorCountryCollections.active,extrasOnly:window.GeominatorCountryCollections.extrasOnly};el('review-session').hidden=el('review-answer-card').hidden=true;el('review-dashboard').hidden=false;d3.select('#review-map').selectAll('*').remove();},open,close(){if(current&&!result&&!selfRevealed&&pausedAt===null)pausedAt=performance.now();},syncFilters,setFilter,toggleFilter,handleKeydown,get filters(){return filters;},get current(){return current;},get pending(){return jobs[0]?.payload||null;},get unsavedCount(){return jobs.length;},get snapshot(){return snapshot;},start,place:guess=>scene?.place?.(guess)};
 window.addEventListener('online',()=>{syncStatus();for(const job of jobs)if(![400,403,404,409,413,415].includes(job.error?.status))job.error=null;void drain();});window.addEventListener('offline',syncStatus);
 window.addEventListener('beforeunload',event=>{if(jobs.length||current&&!result&&guesses.length){event.preventDefault();event.returnValue='';}});
 el('account-signout').addEventListener('click',event=>{if(jobs.length){event.preventDefault();syncStatus();el('review-sync-status').textContent+=' Finish saving before signing out.';}});
 setInterval(clock,1000);
 account().catch(()=>{el('account-name').textContent='Practice locally · Connect to sign in and sync reviews.';});if(active())open();
})();
