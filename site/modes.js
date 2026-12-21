(function(){
 'use strict';
 const el=id=>document.getElementById(id),core=GeominatorGames;let KEY=(window.GeominatorCountryCollections?.storageKey('geominator-games-v1')||'geominator-games-v1');
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
 saved={...saved,...(window.GeominatorCountryCollections?.navigation()||{})};
 const provinceButtons=[...document.querySelectorAll('[data-province-game]')];
 const provinceGames=provinceButtons.map(b=>b.dataset.provinceGame);
 let game=['map','borders','shapes','capitals','placement','capital-recall','country-recall','study','water','flags','flags-map',...provinceGames,'landmarks'].includes(saved.game)?saved.game:'map',countryGame=['borders','shapes'].includes(saved.countryGame)?saved.countryGame:'map';
 let flagGame=['flags','flags-map'].includes(saved.flagGame)?saved.flagGame:'flags';
 let difficulty=saved.difficulty==='hard'?'hard':'easy',catalog=[],features=[],background=[],metadata=null,citySource=null,ready=false;
 let waterFeatures=[],borderWaters=[];
 let borderGames,capitalGame,capitalMap,borderMap,shapeGame,shapeMap,outlineMap,capitalOnlyGame,cityGame;
 let extended=saved.cityCollection==='extended',cityTargets=[],cityCatalog=[];
 const focused=items=>window.GeominatorCountryCollections?.filter(items)||items;
 const cityCountries=()=>catalog.filter(c=>extended?cityTargets.some(t=>t.countryId===c.id):c.capitals.length);
 const capitalCatalog=()=>extended?cityCatalog:cityCountries();
 const capitalFilters={continent:GeominatorFilters.clean(saved.capitalFilters?.continent,continents),category:GeominatorFilters.clean(saved.capitalFilters?.category,CountryCategories.map(c=>c.id))};
 if(saved.countryFilters){randomContinent=GeominatorFilters.clean(saved.countryFilters.continent,continents);randomCategory=GeominatorFilters.clean(saved.countryFilters.category,[...categoryIds.keys()]);}
 const country=id=>catalog.find(c=>c.id===id)||cityCatalog.find(c=>c.id===id),feature=id=>features.find(c=>c.properties.id===(cityCatalog.find(c=>c.id===id)?.countryId||id));
 const isRecall=value=>['capital-recall','country-recall'].includes(value);
 const scope=()=>['capitals','placement','capital-recall','country-recall'].includes(game)?capitalFilters:{continent:randomContinent,category:randomCategory};
 const pool=()=>{const filters=scope();return (game==='capitals'?capitalCatalog():['placement','capital-recall','country-recall'].includes(game)?cityCountries():catalog).filter(c=>(game!=='borders'||(c.borders.length>0||c.coastalWaters?.length>0))&&GeominatorFilters.matches(c,filters));};
 const scopeLabel=()=>[window.GeominatorCountryCollections?.extrasOnly?'Extras only':null,GeominatorFilters.values(scope().continent).join(' + '),GeominatorFilters.values(scope().category).map(id=>CountryCategories.find(c=>c.id===id)?.name).join(' + ')].filter(Boolean).join(' · ')||'All countries';
 const pick=(items,current)=>{const choices=items.length>1?items.filter(c=>c.id!==current):items;return choices.length?choices[randomIndex(choices.length)]:null;};
 const border=()=>borderGames[difficulty];
 const pinData=()=>capitalCatalog().flatMap(c=>c.capitals.map(cap=>({id:c.id,point:cap.point,name:cap.name})));
 function persist(){
  if(!ready)return;
  try{localStorage.setItem(KEY,JSON.stringify({game,countryGame,flagGame,difficulty,countryFilters:{continent:randomContinent,category:randomCategory},capitalFilters,borders:{easy:borderGames.easy.serialize(),hard:borderGames.hard.serialize()},cityCollection:extended?'extended':'capitals',capitals:capitalOnlyGame.serialize(),cities:cityGame.serialize(),shapes:shapeGame.serialize()}));}
  catch{el('shape-saved').textContent=el('border-saved').textContent=el('capital-saved').textContent='Progress is available for this visit';}
 }
 function syncFilters(){
  if(game==='landmarks'){window.GeominatorLandmarks?.sync();persist();return;}
  if(game.startsWith('province')){persist();return;}
  if(game==='study'){window.GeominatorStudy?.sync();persist();return;}
  if(window.GeominatorSelfCheck?.active){window.GeominatorSelfCheck.sync();persist();return;}
  if(game==='placement'){window.GeominatorPlacement?.sync();persist();return;}
  if(isRecall(game)){window.GeominatorCapitalRecall?.sync();persist();return;}
  if(game==='water'){persist();return;}
  const sidebar=el(['map','flags','flags-map'].includes(game)?'country-sidebar':game==='borders'?'border-sidebar':game==='shapes'?'shape-sidebar':'capital-sidebar');
  for(const id of ['shared-continent-card','shared-category-card'])if(el(id).parentNode!==sidebar)sidebar.append(el(id));
  const filters=scope();
  el('all-continents').setAttribute('aria-pressed',String(!filters.continent));el('all-categories').setAttribute('aria-pressed',String(!filters.category));
  const completed=['map','flags','flags-map'].includes(game)?solved:game==='capitals'?new Set(Object.keys(capitalGame?.answers||{})):new Set(ready?(game==='shapes'?shapeGame:border()).rounds.map(r=>r.id):[]);
  const eligible=game==='borders'?catalog.filter(c=>c.borders.length||c.coastalWaters?.length):game==='capitals'?capitalCatalog():catalog;
  for(const row of document.querySelectorAll('[data-continent],[data-category]')){
   const type=row.dataset.continent?'continent':'category',value=row.dataset.continent||row.dataset.category;
   row.setAttribute('aria-pressed',String(GeominatorFilters.has(filters[type],value)));
   if(ready){const entries=eligible.filter(c=>focused([c]).length&&(type==='continent'?c.region===value:categoryIds.get(value).has(c.countryId||c.id)));const count=entries.filter(c=>completed.has(c.id)).length;row.querySelector('.continent-count').textContent=count+' / '+entries.length;row.querySelector('.continent-fill').style.width=(entries.length?count/entries.length*100:0)+'%';}
  }
  if(ready&&!['map','flags','flags-map'].includes(game)){
   const count=pool().length;const roundGame=game==='borders'||game==='shapes';const remaining=roundGame?(game==='shapes'?shapeGame:border()).remaining(pool()).length:null;const status=roundGame&&count&&!remaining?'All countries in this selection are complete. Change filters or reset.':!count?'No eligible countries match. Change a filter.':`Random picks: ${scopeLabel()}. ${roundGame?`${remaining} countries left. Counts show countries submitted.`:(game==='capitals'&&extended?'Counts show cities completed.':'Counts show capitals completed.')}`;
   el('continent-scope').textContent=el('category-scope').textContent=status;
  }
  persist();
 }
 function setFilter(type,value){
  if(game==='water')return;
  if(game==='study')return;
  if(window.GeominatorSelfCheck?.active){if(['capitals','placement','capital-recall','country-recall'].includes(game))capitalFilters[type]=value;else if(type==='continent')randomContinent=value;else randomCategory=value;persist();window.GeominatorSelfCheck.sync({filterChanged:true});return;}
  if(isRecall(game)){capitalFilters[type]=value;persist();window.GeominatorCapitalRecall?.sync({filterChanged:true});return;}
  if(game==='placement'){capitalFilters[type]=value;persist();window.GeominatorPlacement?.sync({filterChanged:true});return;}
  if(['map','flags','flags-map'].includes(game))return type==='continent'?setRandomContinent(value):setRandomCategory(value);
  if(game==='capitals')capitalFilters[type]=value;
  else if(type==='continent')randomContinent=value;else randomCategory=value;
  syncFilters();if(!ready)return;
  if(game==='borders')newBorderRound();else if(game==='shapes')newShapeRound();else {randomCapital();renderCapital();}
 }
 function toggleFilter(type,value){setFilter(type,GeominatorFilters.toggle(scope()[type],value));}
 function handleKeydown(event){
  if(game==='landmarks')return window.GeominatorLandmarks?.handleKeydown(event)||true;
  if(game.startsWith('province'))return window.GeominatorProvince?.handleKeydown(event)||true;
  if(game==='study')return window.GeominatorStudy?.handleKeydown(event)||true;
  if(window.GeominatorSelfCheck?.active)return window.GeominatorSelfCheck.handleKeydown(event);
  if(game==='placement')return window.GeominatorPlacement?.handleKeydown(event)||true;
  if(isRecall(game))return window.GeominatorCapitalRecall?.handleKeydown(event)||true;
  if(game==='water')return window.GeominatorWater.handleKeydown(event);
  if(['map','flags','flags-map'].includes(game))return false;
  if(!ready||el('info-dialog').open||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.target.closest?.('.game-navigation,.mode-switch,select'))return true;
  if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();if(!event.repeat){if(game==='borders')newBorderRound();else if(game==='shapes')newShapeRound();else randomCapital();}return true;}
  const input=el(game==='borders'?'border-input':game==='shapes'?'shape-input':'capital-input');
  if(event.key.length===1&&!(event.key===' '&&event.target.closest('button,a'))&&event.target!==input&&!event.target.closest('input,textarea,[contenteditable="true"]')){
   if(game==='borders'){if(!border().current)newBorderRound();if(!border().current||border().current.done)return true;}
   else if(game==='shapes'){if(!shapeGame.current)newShapeRound();if(!shapeGame.current||shapeGame.current.done)return true;}
   else {if(!capitalGame.selected)randomCapital();if(!capitalGame.selected||capitalGame.answers[capitalGame.selected])return true;}
   event.preventDefault();input.focus({preventScroll:true});input.setRangeText(event.key,input.selectionStart,input.selectionEnd,'end');input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  return true;
 }
 const failureNames=items=>items.map(c=>({id:c.id,name:c.name}));
 window.GeominatorFailures?.register('shape-failed-count',()=>failureNames(focused(catalog).filter(c=>shapeGame?.rounds.some(r=>r.id===c.id&&!r.correct))));
 window.GeominatorFailures?.register('capital-failed-count',()=>focused(capitalCatalog()).filter(c=>capitalGame?.wrong.has(c.id)).map(c=>({id:c.id,name:c.capitals.map(cap=>cap.name).join(' / ')+' — '+(c.countryName||c.name)})));
 window.GeominatorFailures?.register('border-missed-count',()=>failureNames(focused(catalog).filter(c=>borderGames&&border().rounds.some(r=>r.id===c.id&&border().results(r).filter(x=>x.correct).length<border().targets(r).length))));
 window.GeominatorFailures?.register('border-incorrect-count',()=>failureNames(focused(catalog).filter(c=>borderGames&&border().rounds.some(r=>r.id===c.id&&border().results(r).some(x=>!x.correct&&!x.duplicate&&!x.retired)))));
 window.GeominatorFailures?.registerUncovered('capital-uncovered-count',()=>focused(capitalCatalog()).filter(c=>capitalGame?.answers[c.id]==='revealed').map(c=>({id:c.id,name:c.capitals.map(cap=>cap.name).join(' / ')+' — '+(c.countryName||c.name)})));
 window.GeominatorModes={get activeGame(){return game;},syncFilters,setFilter,toggleFilter,handleKeydown,restoreLayout:()=>setGame(game),pausePractice,open:setGame,refreshCountryFocus(){for(const model of [borderGames?.easy,borderGames?.hard,shapeGame])if(model?.current&&!focused([country(model.current.id)]).length)model.current=null;for(const model of [capitalOnlyGame,cityGame])if(model?.selected&&!focused([country(model.selected)]).length)model.selected=null;setGame(game);},changeCountryCollection,get extended(){return extended;},setCollection,selectCapital:id=>selectCapital(id),selfCheckData:()=>({ready,game,extended,countryCollection:window.GeominatorCountryCollections?.active||'base',cityTargets,cityCatalog,citySelection:citySource?.selection,changedCityCountries:citySource?.changedCountryIds||[],catalog:['capitals','placement','capital-recall','country-recall'].includes(game)?cityCountries():catalog,features,background,pool:ready?pool():[],eligible:ready?(game==='capitals'?capitalCatalog():catalog).filter(c=>game!=='borders'||c.borders.length||c.coastalWaters?.length):[],filters:scope(),waterFeatures,borderWaters})};
 function setCollection(value){
  const next=value==='extended';if(next===extended)return;
  pausePractice();window.GeominatorPlacement?.pause();window.GeominatorCapitalRecall?.pause();
  extended=next;if(ready)capitalGame=extended?cityGame:capitalOnlyGame;
  if(capitalMap){d3.select('#capital-map').selectAll('*').remove();capitalMap=null;}
  persist();setGame(game);
 }
 el('collection-info').onclick=()=>{
  const iso=window.GeominatorCountryCollections?.active==='iso',capitals=catalog.flatMap(c=>c.capitals).length,major=cityTargets.filter(c=>!c.isCapital);
  showDialog('Capitals + major cities',`<p>The ${iso?'ISO':'Base'} collection offers ${capitals} capital or administrative-centre locations, plus <strong>${major.length} curated major cities</strong>: ${cityTargets.length} locations altogether.</p><p>Cities are selected for recognition, geographic orientation and geopolitical usefulness. There is no population minimum. Each country has a deliberately limited learning budget; smaller historic or culturally familiar cities can qualify.</p><p>China has ${major.filter(c=>c.countryId==='CHN').length} additions, India ${major.filter(c=>c.countryId==='IND').length}, the US ${major.filter(c=>c.countryId==='USA').length}, Brazil ${major.filter(c=>c.countryId==='BRA').length}, and Russia ${major.filter(c=>c.countryId==='RUS').length}. Capitals are additional. Algeria currently keeps Algiers only.</p><p>Hong Kong uses ${iso?'its own ISO answer':'China as its Base answer'}. San Juan ${iso?'is already Puerto Rico’s capital, so is not added twice':'uses United States as its Base answer'}. The same curated selection applies to every Cities game and Self-check.</p><details><summary>Browse the curated cities and why they were included</summary><div id="curated-city-list"></div></details><p>Coordinates and stable city identities: <a href="https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/" target="_blank" rel="noopener">Natural Earth</a> (public domain). <a href="https://whc.unesco.org/en/list/" target="_blank" rel="noopener">UNESCO heritage references</a> inform cultural selections. Membership is an editorial learning list, not a population ranking.</p><p>Progress for retained city questions is kept. Country → cities asks the revised set; changed country prompts are reopened, keeping recognised typed answers. Country collection applies across Countries, Flags and Cities. Capitals only has its own saved scores and time.</p>`);
  const list=el('curated-city-list');
  for(const c of catalog.filter(c=>major.some(t=>t.countryId===c.id)).sort((a,b)=>a.name.localeCompare(b.name))){
   const cities=major.filter(t=>t.countryId===c.id).sort((a,b)=>a.name.localeCompare(b.name)),section=document.createElement('details'),summary=document.createElement('summary'),items=document.createElement('ul');
   section.dataset.cityCountry=c.id;summary.textContent=c.name+' · '+cities.length;section.append(summary,items);
   for(const city of cities){const item=document.createElement('li'),name=document.createElement('strong');name.textContent=city.name;item.append(name,document.createTextNode(' — '+city.reason));items.append(item);}
   list.append(section);
  }
 };
 el('collection-capitals').onclick=()=>setCollection('capitals');el('collection-extended').onclick=()=>setCollection('extended');
 function pausePractice(){pauseCountryClocks();window.GeominatorWater.pauseClock();if(ready){for(const g of [borderGames.easy,borderGames.hard,capitalGame,shapeGame])g.timer.stop();persist();}}
 function setGame(next){
  window.GeominatorLandmarks?.pause();
  window.GeominatorProvince?.pause();
  window.GeominatorCountryCollections?.sync(next);
  if(next==='landmarks'||next==='study'||next.startsWith('province'))window.GeominatorSelfCheck?.setActive(false,{restore:false});
  if(isRecall(game)&&next!==game)window.GeominatorCapitalRecall?.pause();
  if(game==='placement'&&next!=='placement')window.GeominatorPlacement?.pause();
  game=next;if(!['landmarks',...provinceGames,'study','placement','capital-recall','country-recall'].includes(next))setFlagMode(['flags','flags-map'].includes(next),next==='flags-map');if(['flags','flags-map'].includes(next))flagGame=next;if(['map','borders','shapes'].includes(next))countryGame=next;
  el('coverage').querySelector('span').textContent=next==='water'?(window.GeominatorWater.total||224)+' water features':(window.GeominatorCountryCollections?.active==='iso'?'249 ISO areas':'200 countries & states');
  for(const id of ['country','border','shape','capital','water','study','placement'])el(id+'-workspace').hidden=(id==='country'?!['map','flags','flags-map'].includes(next):!ready||id==='border'?next!=='borders':id==='shape'?next!=='shapes':id==='capital'?next!=='capitals':id!==next);
  el('capital-recall-workspace').hidden=!ready||!isRecall(next);
  window.GeominatorWater.setActive(next==='water'&&ready);
  for(const id of ['map','borders','shapes','capitals','placement','capital-recall','country-recall','water','flags','flags-map'])el('game-'+id).setAttribute('aria-pressed',String(next===id));
  const countryMode=['map','borders','shapes'].includes(next),capitalMode=['capitals','placement','capital-recall','country-recall'].includes(next);
  el('city-collection').hidden=!capitalMode;el('collection-capitals').setAttribute('aria-pressed',String(!extended));el('collection-extended').setAttribute('aria-pressed',String(extended));
  for(const [id,label] of [['capitals',extended?'Name city':'Name capitals'],['capital-recall',extended?'Country → cities':'Country → capital'],['country-recall',extended?'City → country':'Capital → country'],['placement',extended?'Place city':'Place capitals']]){const button=el('game-'+id);button.firstChild.textContent=label+' ';}
  el('mode-countries').setAttribute('aria-pressed',String(countryMode));el('mode-capitals').setAttribute('aria-pressed',String(capitalMode));el('mode-flags').setAttribute('aria-pressed',String(['flags','flags-map'].includes(next)));el('mode-water').setAttribute('aria-pressed',String(next==='water'));el('mode-study').setAttribute('aria-pressed',String(next==='study'));
  for(const id of ['map','borders','shapes'])el('game-'+id).hidden=!countryMode;
  for(const id of ['capitals','placement','capital-recall','country-recall'])el('game-'+id).hidden=!capitalMode;
  el('game-flags').hidden=el('game-flags-map').hidden=!['flags','flags-map'].includes(next);el('game-water').hidden=next!=='water';
  el('game-tabs').hidden=['study','landmarks'].includes(next);el('practice-style').hidden=['study','landmarks'].includes(next);el('style-type').textContent=next==='placement'?'Place on map':'Type answers';
  el('mode-load-status').hidden=ready||['map','flags','flags-map'].includes(next);if(!ready)el('mode-load-status').textContent='Loading the games…';
  el('mode-landmarks').setAttribute('aria-pressed',String(next==='landmarks'));
  for(const id of ['landmark-workspace','landmark-cues','landmark-style','landmark-collection'])el(id).hidden=next!=='landmarks';
  el('mode-province').setAttribute('aria-pressed',String(next.startsWith('province')));
  el('province-country-row').hidden=el('province-workspace').hidden=!next.startsWith('province');
  for(const b of provinceButtons)b.hidden=true;
  el('mobile-map-layers').hidden=next==='landmarks'||next.startsWith('province');el('province-style').hidden=!next.startsWith('province');
  if(next==='landmarks'){pausePractice();el('mode-load-status').hidden=true;window.GeominatorLandmarks?.open();persist();return;}
  if(next.startsWith('province')){pausePractice();el('practice-style').hidden=true;el('mode-load-status').hidden=true;window.GeominatorProvince?.open(next);persist();return;}
  syncFilters();
  if(['study','placement','capital-recall','country-recall'].includes(next)){pausePractice();persist();return;}
  if(window.GeominatorSelfCheck?.active)return;
  if(ready&&next==='borders'){if(!border().current)newBorderRound();else renderBorder();}
  if(ready&&next==='shapes'){if(!shapeGame.current)newShapeRound();else renderShape();}
  if(ready&&next==='capitals'){if(!capitalMap)capitalMap=createMap('capital-map',true);if(!capitalGame.selected)randomCapital(false);else renderCapital();}
  if(['map','flags','flags-map'].includes(next))updateRandomControls();persist();
 }
 el('mode-landmarks').onclick=()=>setGame('landmarks');
 el('mode-province').onclick=()=>setGame('province');for(const b of provinceButtons)b.onclick=()=>setGame(b.dataset.provinceGame);
 el('mode-flags').onclick=()=>setGame(flagGame);el('game-flags').onclick=()=>setGame('flags');el('game-flags-map').onclick=()=>setGame('flags-map');
 el('game-capital-recall').onclick=()=>setGame('capital-recall');el('game-country-recall').onclick=()=>setGame('country-recall');
 el('mode-study').onclick=()=>setGame('study');el('game-placement').onclick=()=>setGame('placement');
 el('mode-water').onclick=()=>setGame('water');el('game-water').onclick=()=>setGame('water');
 el('mode-countries').onclick=()=>setGame(countryGame);el('mode-capitals').onclick=()=>setGame('capitals');
 el('game-shapes').onclick=()=>setGame('shapes');el('game-map').onclick=()=>setGame('map');el('game-borders').onclick=()=>setGame('borders');el('game-capitals').onclick=()=>setGame('capitals');
 el('category-info').onclick=()=>showDialog('Categories across your games',`<p>The sidebar’s continent and category cards work in every game. Countries shares its selections between Name countries, Bordering countries and Country shapes. Flags uses the same continent and category selections. Cities remembers its own selections.</p><p><strong>Islands</strong> means no international land border, including borders with another country’s sovereign overseas territory. <strong>Landlocked</strong> means no open-sea coastline. Continent and category filters combine.</p><p>Countries & waters includes coastal answers, so Islands is now playable. Counts show eligible countries submitted in the current difficulty. A filter change picks another country and clears unsubmitted answers.</p><p>For the map games, counts include guessed and uncovered countries. Empty filters never select a country outside the chosen scope. Manual map selection can still choose any country.</p>`);
 const borderPolicy=`<p>Name the countries sharing an <strong>international land border</strong>, plus the country’s <strong>coastal seas and ocean basins</strong>. Countries across a sea, bridges, causeways and leased bases are not land neighbours.</p><p>Only seas and oceans count as water neighbours. Gulfs, bays, channels and straits are excluded. Every distinct listed sea or ocean earns its own point. For example, Turkey has separate Aegean Sea, Sea of Marmara, Mediterranean Sea and Black Sea answers. Naming a containing sea or ocean never answers its subdivisions. Only alternative spellings or names of the same body count as duplicates.</p><p>Oceans are broad coastal basins: Panama’s Caribbean coast belongs to the Atlantic basin; Grenada has Caribbean and Atlantic sides. Coastal waters cover the principal country and its main archipelago. Distant overseas dependencies do not add coastal answers. Existing land-border rules still count sovereign overseas boundaries: France–Brazil/Suriname and France–Netherlands on Saint Martin, UK–Spain in Gibraltar and UK–Cyprus at the base areas, and Denmark–Canada on Hans Island.</p><p>Islands are now playable because they have water neighbours. Lakes are not coastal-border answers; the historically named Caspian Sea is included. Easy checks entries immediately. Hard keeps them neutral until submission. Every distinct correct country or water body earns one point.</p><p>The scoreboard shows submitted rounds, neighbours asked (correct and missed), and incorrect guesses. It updates only on submission, keeping this question’s answer count hidden. Duplicate aliases do not inflate the totals and are shown neutrally. Saved coastal rounds use the current sea-and-ocean lists. Previously accepted gulfs, bays and channels are marked “No longer asked” without adding incorrect guesses; totals may change. Completed countries do not repeat, even across filters or reloads. Older submitted rounds retain their original country-only question lists and totals. Reset this game to revisit completed countries with the new water questions.</p><p>The map appears after submission: correct countries and waters green, missed ones orange, resolvable incorrect guesses red. Use zoom and Area to inspect the geography. Each difficulty has its own saved elapsed timer and reset. Random country or Tab discards unfinished answers without submitting them.</p>`;
 el('border-rules').onclick=()=>showDialog('Which borders count?',borderPolicy);
 const originalCoverage=el('coverage').onclick;el('coverage').onclick=()=>game.startsWith('province')?window.GeominatorProvince?.showInfo():game==='landmarks'?window.GeominatorLandmarks?.showInfo():game==='water'?window.GeominatorWater.showInfo():originalCoverage();
 const originalAbout=el('about').onclick;
 el('about').onclick=()=>game.startsWith('province')?window.GeominatorProvince?.showInfo():game==='landmarks'?window.GeominatorLandmarks?.showInfo():window.GeominatorSelfCheck?.active?window.GeominatorSelfCheck.showInfo():isRecall(game)?window.GeominatorCapitalRecall.showInfo():game==='placement'?window.GeominatorPlacement.showInfo():window.GeominatorStudy?.active?window.GeominatorStudy.showInfo():game==='water'?window.GeominatorWater.showInfo():game==='flags-map'?showDialog('Flags on the map','<p>Select a country on the map, or use Random flag or Tab. Name the country from its flag and location. Retry wrong answers or uncover the answer. This game keeps its own saved progress and time, separate from Flag → country.</p>'):game==='flags'?showDialog('Name the flags','<p>Press Random flag or Tab for a random unfinished flag, then type the country’s name. The map, country location and continent stay hidden until you guess correctly or choose Uncover country. Continent and category filters combine, just like Countries. Enter checks your answer. Wrong guesses keep the same flag active with unlimited retries and no map or name revealed. A correct answer or Uncover country reveals the country and its map location. Next flag or Tab starts a fresh prompt and hides the map again.</p><p>Guessed and uncovered flags count toward completion. Each country missed or uncovered counts once as wrong. Uncover reveals the name; Unguess lets you try again. Flags has its own saved progress and elapsed timer, starting on the first answer or uncover and stopping when the selected collection is complete. Reset clears only your flag journey. Flags are bundled SVG images from flag-icons (MIT), so territory flags also work on devices without flag emoji support.</p>'):game==='map'?originalAbout():game==='borders'?showDialog('Bordering countries',borderPolicy):game==='shapes'?showDialog('Country shapes','<p>Identify the isolated country outline. North is up; each outline is scaled to fit. Country aliases and unaccented names are accepted. Submission ends the round and reveals the answer and its land neighbours.</p><p>Your score is correct answers / submitted rounds. The elapsed timer starts on your first submitted answer, runs across reloads and stops when all countries are submitted. Reset clears it. Skipped drafts do not count. Submitted countries do not repeat until reset. The continent and category cards share your Countries selection. Tab selects another random country.</p>'):game==='capitals'&&extended?showDialog('Name the city','<p>Select a city marker or use Random city. Type its name; accents, common aliases and NY/NYC, SF and LA are accepted. A correct answer earns one point. Wrong answers allow retries; Uncover reveals the city without a point.</p><p>Next city and Tab skip completed items. Continent and category filters use the city’s country. Each city has its own score, separate from Capitals only. Switch collections above the game tabs.</p>'):showDialog('Name the capitals',`<p>Choose a country on the map, click a capital marker, or ask for a random country. Enter each capital separately using English letters.</p><p>Accents, spaces, hyphens and punctuation are optional. Common English spellings are accepted. For countries with more than one listed capital, name every capital in any order. Each correct entry stays visible; alternate spellings of an already found capital do not count twice. Capital locations use small ring-and-dot markers. Special cases are explained after an answer is revealed.</p><p>Finding all listed capitals earns one point per country. Partial answers are saved when you change countries or reload. Previously completed countries keep their completion. Wrong answers can be retried. Uncover shows all capitals and marks the country completed without a point, including when some capitals were already found. Try this country again clears that country’s completion and found capitals. Random picks use your capital filters and skip completed countries. Progress and elapsed time are separate from the country games and saved on this device. The timer starts on your first answer or uncover, continues across reloads, and stops when all countries are complete. Trying a completed country again resumes it. Reset clears it.</p><p>Tab selects another random country in every game. Shift+Tab navigates controls. Dialogs and selection menus retain normal keyboard navigation. All maps use the same zoom limits, zoom buttons and repeating east/west navigation; random selections keep your zoom level.</p>`);
 function newBorderRound(){
  const next=pick(border().remaining(pool()),border().current?.id);
  if(!next){if(!border().current?.done||!pool().some(c=>c.id===border().current.id))border().current=null;el('border-input').value='';el('border-feedback').textContent=pool().length?'All countries in this selection are complete. Change filters or reset to play again.':'No countries with land or coastal-water neighbours match these filters.';renderBorder();persist();syncFilters();return;}
  border().start(next.id);el('border-input').value='';el('border-feedback').textContent='';renderBorder();persist();syncFilters();el('border-input').focus({preventScroll:true});
 }
 function addBorderEntry(){
  const text=el('border-input').value.trim();if(!text)return false;
  if(!border().add(text)){el('border-feedback').textContent='Enter a neighbour you haven’t already added.';return false;}
  el('border-input').value='';el('border-feedback').textContent='';
  if(difficulty==='easy'){
   const result=border().results().at(-1);
   el('border-feedback').className='feedback '+(result.correct?'success':result.duplicate?'':'error');
   el('border-feedback').textContent=result.correct?`${result.name} is correct. +1 point.`:result.duplicate?`${result.name} has already been counted.`:`${text} is not a neighbouring country or coastal water.`;
  }else{el('border-feedback').className='feedback';el('border-feedback').textContent='Added. Your list will be checked when you submit.';}
  renderBorder();persist();return true;
 }
 el('border-form').onsubmit=event=>{event.preventDefault();if(ready){addBorderEntry();el('border-input').focus({preventScroll:true});}};
 el('border-input').oninput=()=>{el('border-feedback').textContent='';};
 el('border-submit').onclick=()=>{
  if(!ready||!border().current||border().current.done)return;
  if(el('border-input').value.trim())addBorderEntry();
  border().finish();el('border-feedback').textContent='List submitted. Review your answers and the correction map.';renderBorder();persist();syncFilters();el('border-next').focus({preventScroll:true});
 };
 el('border-next').onclick=el('border-random').onclick=()=>{if(ready)newBorderRound();};
 el('border-difficulty').value=difficulty;
 el('border-difficulty').onchange=()=>{difficulty=el('border-difficulty').value;el('border-input').value='';el('border-feedback').textContent='';if(!border().current)newBorderRound();else renderBorder();syncFilters();persist();};
 function renderBorder(){
  updateGameTimers();
  const current=border().current,selectedCountry=current?country(current.id):null,done=!!current?.done,stats=border().statistics(focused(catalog));
  el('border-country').textContent=selectedCountry?.name||'No matching countries';window.GeominatorCountryCollections?.affiliationBelow(el('border-country'),selectedCountry);
  el('border-instructions').textContent=selectedCountry?(difficulty==='easy'?'Add countries or waters one at a time for instant feedback. Submit when your list is complete.':'Build your list without hints. Every entry stays neutral until you submit the whole list.'):'Choose another continent or category to start a round.';
  el('border-form').hidden=!current||done;el('border-submit').hidden=!current||done;el('border-next').hidden=!!current&&!done;
  el('border-next').disabled=el('border-random').disabled=!border().remaining(pool()).length;el('border-submit-note').hidden=!current||done;
  el('border-correction').hidden=!done;el('border-map-card').hidden=!done;document.querySelector('.border-content').classList.toggle('show-correction-map',done);
  const results=current?border().results():[];const visibleResults=difficulty==='easy'||done;
  const entries=el('border-entries');entries.replaceChildren();
  for(const [index,result] of results.entries()){
   const li=document.createElement('li');li.className='answer-entry'+(visibleResults?(result.correct?' correct':result.retired||result.duplicate?' duplicate':' wrong'):'');
   const icon=document.createElement('span');icon.className='entry-symbol';icon.textContent=visibleResults?(result.correct?'✓':result.retired||result.duplicate?'＝':'×'):'•';icon.setAttribute('aria-hidden','true');li.append(icon);
   const text=document.createElement('span');text.textContent=result.text;li.append(text);
   if(visibleResults){const label=document.createElement('small');label.textContent=result.correct?'Correct':result.retired?'No longer asked':result.duplicate?'Already counted':'Incorrect';li.append(label);}
   if(difficulty==='hard'&&!done){const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remove '+result.text);remove.onclick=()=>{border().remove(index);renderBorder();persist();};li.append(remove);}
   entries.append(li);
  }
  el('border-score-label').textContent=difficulty.toUpperCase()+' SESSION';
  el('border-round-count').textContent=stats.rounds;el('border-asked-count').textContent=stats.asked;
  el('border-correct-count').textContent=stats.correct;el('border-missed-count').textContent=stats.missed;el('border-incorrect-count').textContent=stats.incorrect;
  el('border-score-note').textContent='Submitted rounds only. Totals update when you submit your list.';
  if(done){
   const correctIds=new Set(results.filter(r=>r.correct).map(r=>r.id));
   el('border-round-result').textContent=`${correctIds.size} / ${border().targets().length} this round`;
   el('border-correct-list').replaceChildren();
   for(const id of [...border().targets()].sort((a,b)=>border().answer(a).name.localeCompare(border().answer(b).name))){const li=document.createElement('li');li.className=correctIds.has(id)?'':'missed';li.textContent=(correctIds.has(id)?'✓ ':'○ ')+border().answer(id).name;const small=document.createElement('small');small.textContent=correctIds.has(id)?'You got it':'Missed';li.append(small);el('border-correct-list').append(li);window.GeominatorCountryCollections?.affiliationBelow(li,border().answer(id));}

   el('border-policy-note').textContent='Green: correct. Orange: missed. Red: incorrect country or water guesses. Each named water body is scored separately; a containing sea or ocean never fills in another answer.';
   const mapSignature=JSON.stringify([difficulty,current.id,current.coastal,current.targets,current.entries]);if(!borderMap||borderMap.signature!==mapSignature){const previousScale=borderMap?.scale();borderMap=createMap('border-map',false);borderMap.countryId=current.id;borderMap.signature=mapSignature;buildBorderAreas(selectedCountry,previousScale);}
   borderMap.paint();
  }
 }
 function resetDialog(title,action){showDialog(title,'<p>This clears this game’s progress for the country collection on this device, including items outside the current filters.</p><div class="round-actions"><button class="primary-button" id="mode-confirm-reset">Reset this game</button><button class="text-button" id="mode-cancel-reset">Keep playing</button></div>');el('mode-cancel-reset').onclick=()=>el('info-dialog').close();el('mode-confirm-reset').onclick=()=>{action();persist();el('info-dialog').close();};}
 el('border-reset').onclick=()=>resetDialog('Reset '+difficulty+' borders?',()=>{borderGames[difficulty]=new core.BorderGame(catalog,{},undefined,borderWaters);newBorderRound();});
 function newShapeRound(){
  const next=pick(shapeGame.remaining(pool()),shapeGame.current?.id);
  if(next){shapeGame.start(next.id);el('shape-input').value='';el('shape-feedback').textContent='';}
  else if(!shapeGame.current?.done||!pool().some(c=>c.id===shapeGame.current.id))shapeGame.current=null;
  renderShape();persist();syncFilters();if(next)el('shape-input').focus({preventScroll:true});
 }
 function createOutline(c){
  const settings=GeominatorMap,s=d3.select('#shape-outline'),previous=outlineMap?.scale()||1;
  const projection=d3.geoMercator().rotate([-c.point[0],0]).fitExtent([[85,55],[915,545]],feature(c.id));
  const path=settings.cachedPath(d3,projection),outline=s.append('g');
  outline.append('path').attr('class','country-silhouette').attr('d',path(feature(c.id)));
  settings.borderLayer(outline);
  const zoom=d3.zoom().extent([[0,0],[settings.width,settings.height]]).scaleExtent([settings.minZoom,settings.maxZoom]).constrain(t=>settings.constrain(d3,t)).on('zoom',event=>{const t=settings.constrain(d3,event.transform);s.property('__zoom',t);outline.attr('transform',t);});
  settings.zoomBorders(zoom,outline,path,c.id);
  s.call(zoom).on('dblclick.zoom',null);s.call(zoom.transform,d3.zoomIdentity.translate(500*(1-previous),300*(1-previous)).scale(previous));
  return {scale:()=>d3.zoomTransform(s.node()).k,reset:()=>s.call(zoom.transform,d3.zoomIdentity),zoomBy:factor=>s.call(zoom.scaleBy,factor)};
 }
 for(const direction of ['in','out'])el('shape-outline-zoom-'+direction).onclick=()=>outlineMap?.zoomBy(direction==='in'?GeominatorMap.zoomStep:1/GeominatorMap.zoomStep);
 el('shape-outline-reset').onclick=()=>outlineMap?.reset();
 function renderShape(){
  updateGameTimers();
  const current=shapeGame.current,c=country(current?.id),done=!!current?.done,score=shapeGame.score(focused(catalog)),remaining=shapeGame.remaining(pool()).length;
  el('shape-form').hidden=!c||done;el('shape-revealed').hidden=!done;el('shape-outline-card').hidden=done;el('shape-map-card').hidden=!done;el('shape-next').hidden=!done;
  el('shape-next').disabled=el('shape-random').disabled=!remaining;
  el('shape-score').replaceChildren(document.createTextNode(score.correct+' '));const denominator=document.createElement('span');denominator.textContent='/ '+score.rounds;el('shape-score').append(denominator);
  el('shape-failed-count').textContent=shapeGame.rounds.filter(r=>!r.correct&&focused([country(r.id)]).length).length;
  el('shape-scope').textContent=remaining?`${scopeLabel()}: ${remaining} left to discover.`:pool().length?'Selection complete. Change filters or reset to play again.':'No countries match these filters.';
  const svg=d3.select('#shape-outline');svg.selectAll('*').remove();
  if(c&&!done)outlineMap=createOutline(c);if(!c)el('shape-feedback').textContent='Choose another continent or category to start a round.';
  if(done){
   el('shape-answer').textContent=c.name;window.GeominatorCountryCollections?.affiliationBelow(el('shape-answer'),c);el('shape-feedback').className='feedback '+(current.correct?'success':'error');el('shape-feedback').textContent=current.correct?'Correct! +1 point.':`Your answer: ${current.answer}. The country is ${c.name}.`;
   el('shape-neighbours').replaceChildren();for(const id of c.borders){const li=document.createElement('li');li.textContent=country(id).name;el('shape-neighbours').append(li);window.GeominatorCountryCollections?.affiliationBelow(li,id);}if(!c.borders.length){const li=document.createElement('li');li.textContent='No international land neighbours.';el('shape-neighbours').append(li);}
   if(!shapeMap||shapeMap.countryId!==c.id){const scale=shapeMap?.scale();shapeMap=createMap('shape-map',false);shapeMap.countryId=c.id;buildBorderAreas(c,scale,shapeMap,'shape');}shapeMap.paint();
  }
 }
 el('shape-form').onsubmit=event=>{event.preventDefault();if(!ready)return;const result=shapeGame.submit(el('shape-input').value);if(result===null)return;renderShape();persist();syncFilters();el('shape-next').focus({preventScroll:true});};
 el('shape-random').onclick=el('shape-next').onclick=()=>{if(ready)newShapeRound();};
 el('shape-reset').onclick=()=>resetDialog('Reset Country shapes?',()=>{shapeGame=new core.ShapeGame(catalog);newShapeRound();});
 function selectCapital(id,{bringIntoView=true,preserveZoom=false}={}){
  if(!focused([country(id)]).filter(Boolean).length){el('capital-feedback').textContent='This place is outside Extras only. Turn it off to practise the full collection.';return;}
  if(extended&&!cityCatalog.some(c=>c.id===id)){const choices=pool().filter(c=>c.countryId===id),unfinished=choices.filter(c=>!capitalGame.answers[c.id]);const chosen=pick(unfinished.length?unfinished:choices,capitalGame.selected);if(!chosen)return;id=chosen.id;}
  if(!capitalGame.catalog.some(c=>c.id===id)){el('capital-feedback').textContent='No capital or administrative-centre question is included for this area.';return;}
  capitalGame.select(id);el('capital-input').value='';el('capital-input').removeAttribute('aria-invalid');el('capital-feedback').textContent='';renderCapital();persist();
  if(bringIntoView)capitalMap.focus(country(id),{preserveZoom});if(!capitalGame.answers[id])el('capital-input').focus({preventScroll:true});
 }
 function randomCapital(focusMap=true){
  const next=pick(pool().filter(c=>!capitalGame.answers[c.id]),capitalGame.selected);
  if(next)selectCapital(next.id,{bringIntoView:focusMap,preserveZoom:true});else {if(!pool().some(c=>c.id===capitalGame.selected))capitalGame.selected=null;renderCapital();}
 }
 el('capital-random').onclick=()=>randomCapital();el('capital-next').onclick=()=>randomCapital();
 el('capital-form').onsubmit=event=>{
  event.preventDefault();const text=el('capital-input').value.trim();if(!text)return;
  if(!/^[\p{Script=Latin}\p{M}\s.'’ʻʼ,()\-]+$/u.test(text)){el('capital-feedback').className='feedback error';el('capital-feedback').textContent='Use the English spelling in Latin letters.';return;}
  const correct=capitalGame.check(text);
  if(correct===null){if(capitalGame.lastCheck?.duplicate){el('capital-feedback').className='feedback';el('capital-feedback').textContent=capitalGame.lastCheck.name+' is already counted. Enter another capital.';el('capital-input').removeAttribute('aria-invalid');el('capital-input').select();}return;}
  const complete=!!capitalGame.answers[capitalGame.selected];
  el('capital-feedback').className='feedback '+(correct?'success':'error');el('capital-feedback').textContent=correct?(complete?(extended?'Correct! +1 point.':'Correct! All capitals found. +1 point.'):capitalGame.lastCheck.name+' is correct. Keep going: enter another capital.'):(extended?'Not quite. Try again, or uncover the city.':'Not quite. Try again, or uncover the capitals.');
  el('capital-input').setAttribute('aria-invalid',String(!correct));renderCapital();persist();
  if(complete)el('capital-next').focus({preventScroll:true});else if(correct){el('capital-input').value='';el('capital-input').focus({preventScroll:true});}else el('capital-input').select();
 };
 el('capital-input').oninput=()=>{el('capital-input').removeAttribute('aria-invalid');el('capital-feedback').textContent='';};
 el('capital-uncover').onclick=()=>{capitalGame.reveal();el('capital-feedback').className='feedback';el('capital-feedback').textContent=extended?'City uncovered. No point awarded.':'All capitals uncovered. No point awarded.';renderCapital();persist();};
 el('capital-unguess').onclick=()=>{capitalGame.unguess();el('capital-feedback').textContent='';el('capital-input').value='';renderCapital();persist();el('capital-input').focus();};
 el('capital-reset').onclick=()=>resetDialog(extended?'Reset the city game?':'Reset the capital game?',()=>{if(extended)cityGame=new core.CapitalGame(cityCatalog);else capitalOnlyGame=new core.CapitalGame(catalog.filter(c=>c.capitals.length));capitalGame=extended?cityGame:capitalOnlyGame;randomCapital(false);});
 function renderCapital(){
  updateGameTimers();el('capital-failed-count').textContent=focused(capitalCatalog()).filter(c=>capitalGame.wrong.has(c.id)).length;el('capital-uncovered-count').textContent=focused(capitalCatalog()).filter(c=>capitalGame.answers[c.id]==='revealed').length;
  const selectedCountry=country(capitalGame.selected),answer=capitalGame.answers[capitalGame.selected],completed=focused(capitalCatalog()).filter(c=>capitalGame.answers[c.id]).length;
  el('capital-journey-label').textContent=extended?'YOUR CITY JOURNEY':'YOUR CAPITAL JOURNEY';el('capital-map-title').textContent=extended?'CITIES OF THE WORLD':'CAPITALS OF THE WORLD';el('capital-map').setAttribute('aria-label','World map with country borders and '+(extended?'city':'capital')+' markers. Select a country or marker.');el('capital-sidebar').querySelector('.answer-shortcut').textContent='Tab: random '+(extended?'city':'country')+' · English spellings · accents optional';
  el('capital-sidebar').querySelector('.eyebrow').textContent=extended?'CITIES / NAME THE CITY':'CITIES / NAME THE CAPITAL';
  el('capital-unguess').textContent=extended?'Try this city again':'Try this country again';
  el('capital-country').textContent=selectedCountry?.name||'Select a marker';window.GeominatorCountryCollections?.affiliationBelow(el('capital-country'),selectedCountry);el('capital-form').hidden=!selectedCountry||!!answer;el('capital-input').disabled=!selectedCountry||!!answer;
  const multiple=selectedCountry?.capitals.length>1,found=capitalGame.found();
  el('capital-question').textContent=extended?'Name this city in':multiple?'What are the capitals of':'What is the capital of';
  el('capital-random').firstChild.textContent=extended?'Random city ':'Random country ';el('capital-next').textContent=extended?'Next city →':'Next country →';
  if(!extended&&window.GeominatorCountryCollections?.active==='iso')el('capital-question').textContent='Name the capital / administrative centre of';
  el('capital-input').placeholder=extended?'Type the city name':multiple?'Type a capital in English':'Type the capital in English';
  el('capital-uncover').textContent=extended?'Uncover city':multiple?'Uncover capitals':'Uncover capital';
  el('capital-partial').hidden=!selectedCountry||!!answer||!multiple;
  el('capital-found-count').textContent=selectedCountry?found.length+' / '+selectedCountry.capitals.length+' capitals found · Any order':'';
  el('capital-found-list').replaceChildren();for(const cap of found){const li=document.createElement('li');GeominatorPronunciation.render(li,[cap.name],{prefix:'✓ '});el('capital-found-list').append(li);}
  el('capital-uncover').hidden=!selectedCountry||!!answer;el('capital-unguess').hidden=!answer;el('capital-revealed').hidden=!answer;
  GeominatorPronunciation.render(el('capital-answer'),answer?selectedCountry.capitals.map(c=>c.name):[]);if(answer)el('capital-note').textContent=selectedCountry.note||'';
  const points=focused(capitalCatalog()).filter(c=>capitalGame.answers[c.id]==='correct').length;
  el('capital-score').replaceChildren(document.createTextNode(points+' '));const total=document.createElement('span');total.textContent='/ '+focused(capitalCatalog()).length;el('capital-score').append(total);
  el('capital-progress-note').textContent=`${completed} ${extended?'cities':'countries'} completed · ${completed-points} uncovered`;
  const remaining=pool().filter(c=>!capitalGame.answers[c.id]).length;
  el('capital-random').disabled=el('capital-next').disabled=!remaining;
  el('capital-scope').textContent=remaining?`${scopeLabel()}: ${remaining} left to discover.`:pool().length?`${scopeLabel()} completed. Change filters or try a country again.`:`No countries match ${scopeLabel()}. Change a filter.`;
  capitalMap?.paint();syncFilters();
 }
 function createMap(id,interactive){
  const shape=id==='shape-map',borderMapIds=()=>{return [...new Set([...border().targets(),...border().results().filter(r=>r.id&&!r.correct&&!r.duplicate&&!r.retired).map(r=>r.mapId||r.id)])];},current=()=>shape?shapeGame.current:border().current;
  const settings=GeominatorMap,{width,height}=settings,s=d3.select('#'+id),citiesByCountry=new Map(catalog.map(c=>[c.id,cityCatalog.filter(city=>city.countryId===c.id)]));s.selectAll('*').remove();
  const projection=d3.geoEquirectangular().scale(width/(2*Math.PI)).translate([width/2,height/2]),geo=GeominatorMap.cachedPath(d3,projection),group=s.append('g'),maritime=[],waterIds=new Set(!interactive&&!shape?borderMapIds():[]),capitalPins=interactive?pinData():[],renderInitial=interactive?geo:()=>null;
  for(const copy of settings.copies){
   const world=group.append('g').attr('class','mode-world-copy').attr('transform',`translate(${copy*width},0)`);
   world.append('path').datum(d3.geoGraticule().step([20,20])()).attr('d',renderInitial).attr('class','graticule');
   if(window.GeominatorMaritime)maritime.push(window.GeominatorMaritime.mount(world,renderInitial,{select:interactive?id=>selectCapital(id,{bringIntoView:false}):null}));
   if(!interactive&&!shape)world.append('g').selectAll('path').data(waterFeatures.filter(f=>waterIds.has(f.properties.id)).slice().sort((a,b)=>d3.geoArea(b)-d3.geoArea(a))).join('path').attr('class','border-water').attr('data-water-id',f=>f.properties.id).attr('d',renderInitial);
   world.append('g').selectAll('path').data(background).join('path').attr('d',renderInitial).attr('class','territory');
   const shapes=world.append('g').selectAll('path').data(features.filter(f=>f.geometry)).join('path').attr('d',renderInitial).attr('class','mode-country').classed('island-land',f=>settings.isIsland(f));
   settings.borderLayer(world);
   if(interactive){
    shapes.classed('interactive',f=>focused([f]).length>0).classed('outside-scope',f=>!focused([f]).length).on('click',(event,f)=>{event.stopPropagation();selectCapital(f.properties.id,{bringIntoView:false});});
    const dots=world.append('g').selectAll('g').data(capitalPins).join('g').attr('class',p=>'mode-capital-marker'+(focused([country(p.id)]).length?'':' outside-scope')).on('click',(event,p)=>{event.stopPropagation();selectCapital(p.id,{bringIntoView:false});});
    dots.append('title').text(p=>(extended?'City in ':'Capital of ')+country(p.id).name);
    dots.append('circle').attr('class','capital-marker-hit').attr('r',12).attr('fill','transparent');
    dots.append('circle').attr('class','capital-marker-ring').attr('r',5);dots.append('circle').attr('class','capital-marker-dot').attr('r',2);
   }
   world.append('g').attr('class','mode-labels');
  }
  const land=group.selectAll('.mode-country'),context=group.selectAll('.territory'),pins=group.selectAll('.mode-capital-marker'),labelGroups=group.selectAll('.mode-labels');
  const zoom=d3.zoom().extent([[0,0],[width,height]]).scaleExtent([settings.minZoom,settings.maxZoom]).constrain(t=>settings.constrain(d3,t)).clickDistance(4).on('zoom',event=>{
   const t=settings.constrain(d3,event.transform);s.property('__zoom',t);group.attr('transform',t);const k=t.k;
   group.selectAll('.mode-country.island-land').attr('d',f=>settings.landPath(d3,f,projection,k));
   pins.attr('transform',p=>`translate(${projection(p.point)}) scale(${1/k})`);
   labelGroups.selectAll('text').style('font-size',12/k+'px').style('stroke-width',3/k+'px');labelGroups.selectAll('circle').attr('r',4/k);
  });
  settings.zoomBorders(zoom,group,geo);
  s.call(zoom).on('dblclick.zoom',null);
  function paint(){
   const selectedId=interactive?(country(capitalGame.selected)?.countryId||capitalGame.selected):current()?.id,neighbours=interactive?[]:country(selectedId)?.borders||[];
   land.classed('selected',f=>f.properties.id===selectedId).classed('neighbour',f=>neighbours.includes(f.properties.id)).classed('completed',f=>interactive&&(extended?citiesByCountry.get(f.properties.id).length>0&&citiesByCountry.get(f.properties.id).every(c=>capitalGame.answers[c.id]==='correct'):capitalGame.answers[f.properties.id]==='correct')).classed('uncovered',f=>interactive&&(extended?cityCatalog.some(c=>c.countryId===f.properties.id&&capitalGame.answers[c.id]==='revealed'):capitalGame.answers[f.properties.id]==='revealed'));
   const results=!interactive&&!shape?border().results():[],correct=new Set(results.filter(r=>r.correct).map(r=>r.id)),wrong=new Set(results.filter(r=>r.id&&!r.correct&&!r.duplicate&&!r.retired&&!neighbours.includes(r.id)).map(r=>r.id));
   const solvedIds=interactive?new Set(Object.entries(capitalGame.answers).filter(([,answer])=>answer==='correct').map(([id])=>id)):correct;
   const revealedIds=interactive?new Set(Object.entries(capitalGame.answers).filter(([,answer])=>answer==='revealed').map(([id])=>id)):new Set();
   for(const layer of maritime)layer.paint({selectedId,solved:solvedIds,revealed:revealedIds,correct,wrong,missed:new Set(!interactive&&!shape?neighbours.filter(id=>!correct.has(id)):[]),labels:interactive?new Set(Object.keys(capitalGame.answers)):new Set([selectedId,...neighbours,...wrong])});
   land.classed('guess-correct',f=>!interactive&&!shape&&correct.has(f.properties.id)).classed('guess-missed',f=>!interactive&&!shape&&neighbours.includes(f.properties.id)&&!correct.has(f.properties.id)).classed('guess-incorrect',f=>!interactive&&!shape&&wrong.has(f.properties.id));
   if(!interactive&&!shape)group.selectAll('.border-water').attr('class',f=>{const id=f.properties.id;return 'border-water '+(correct.has(id)?'guess-correct':neighbours.includes(id)||border().targets().includes(id)?'guess-missed':wrong.has(id)?'guess-incorrect':'');});
   context.style('fill',f=>{const owner=metadata.source.territoryOwners[f.properties.name];return !interactive&&!shape&&wrong.has(owner)?'#db655e':!interactive&&!shape&&correct.has(owner)?'#579375':!interactive&&!shape&&neighbours.includes(owner)?'#ed9c48':owner===selectedId?'#e8c78a':neighbours.includes(owner)?'#579375':null;});
   pins.classed('selected',p=>p.id===capitalGame.selected).classed('completed',p=>capitalGame.answers[p.id]==='correct').classed('uncovered',p=>capitalGame.answers[p.id]==='revealed');pins.filter(p=>p.id===capitalGame.selected).raise();
  }
  function focus(c,{preserveZoom=false}={}){
   s.interrupt().call(zoom.transform,settings.focus(d3,window.GeominatorMaritime?.focusFeature(feature(c.id))||feature(c.id),projection,geo,d3.zoomTransform(s.node()),{preserveZoom,point:c.capitals[0].point}));
  }
  function fitArea(center,scale){
   scale=settings.clamp(scale);projection.rotate([-center[0],0]);group.selectAll('path').filter(function(){return !this.closest('.mode-capital-marker');}).attr('d',geo);
   labelGroups.selectAll('*').remove();const c=country(current().id),ids=[...new Set([c.id,...c.borders,...(!shape?border().results().filter(r=>r.id&&!r.correct&&!r.duplicate&&!r.retired).map(r=>r.id):[])])];
   labelGroups.each(function(){const labels=d3.select(this);
    for(const countryId of ids){
     const f=feature(countryId);if(!f?.geometry)continue;
     const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
     const points=polygons.map(coordinates=>d3.geoCentroid({type:'Polygon',coordinates}));
     const point=points.sort((a,b)=>d3.geoDistance(a,center)-d3.geoDistance(b,center))[0],p=projection(point);
     if(countryId===c.id&&!settings.isIsland(f))labels.append('circle').attr('class','border-location').attr('cx',p[0]).attr('cy',p[1]);
     labels.append('text').attr('dy','-0.65em').attr('class','mode-map-label').attr('text-anchor','middle').attr('x',p[0]).attr('y',p[1]).text(country(countryId).name);
    }
    if(!shape)for(const f of waterFeatures.filter(f=>waterIds.has(f.properties.id))){const p=projection(f.properties.point);labels.append('text').attr('class','mode-map-label water-correction-label').attr('text-anchor','middle').attr('x',p[0]).attr('y',p[1]).text(f.properties.name);}
    for(const f of background){const owner=metadata.source.territoryOwners[f.properties.name];if(!ids.includes(owner)||d3.geoDistance(d3.geoCentroid(f),center)>.45)continue;const p=projection(d3.geoCentroid(f));labels.append('text').attr('class','mode-map-label').attr('text-anchor','middle').attr('x',p[0]).attr('y',p[1]).text(country(owner).name+' · '+f.properties.name);}
   });
   const p=projection(center);s.call(zoom.transform,d3.zoomIdentity.translate(500-p[0]*scale,300-p[1]*scale).scale(scale));paint();
  }
  if(interactive){s.call(zoom.transform,d3.zoomIdentity);paint();}
  return {paint,focus,fitArea,scale(){return d3.zoomTransform(s.node()).k;},reset(){s.call(zoom.transform,d3.zoomIdentity);},zoomBy(factor){s.call(zoom.scaleBy,factor);}};
 }
 function buildBorderAreas(c,previousScale,map=borderMap,type='border'){
  // Separate close-ups keep distant sovereign territories from shrinking the useful map.
  const special={FRA:[['Europe',[3,47],5],['French Guiana',[-54,4],7],['Saint Martin',[-63.05,18.06],45]],GBR:[['Britain & Ireland',[-4,54],7],['Gibraltar',[-5.35,36.12],35],['Cyprus',[33.2,35],30]],DNK:[['Denmark',[9,56],9],['Hans Island · Greenland',[-66.45,80.82],35]],NLD:[['Europe',[5.5,52],9],['Saint Martin',[-63.05,18.06],45]],CAN:[['North America',[-106,56],1.9],['Hans Island · Greenland',[-66.45,80.82],35]]};
  let areas=special[c.id];
  if(!areas){
   const f=window.GeominatorMaritime?.focusFeature(feature(c.id))||feature(c.id),polygons=f?.geometry?(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates):[];
   const largest=f?.properties.maritime?f:polygons.map(coordinates=>({type:'Polygon',coordinates})).sort((a,b)=>d3.geoArea(b)-d3.geoArea(a))[0];
   const center=largest?d3.geoCentroid(largest):c.point;
   const bounds=largest?d3.geoBounds(largest):[[center[0]-1,center[1]-1],[center[0]+1,center[1]+1]];
   let width=(bounds[1][0]-bounds[0][0]+360)%360;const span=Math.max(width,(bounds[1][1]-bounds[0][1])*1.9,10);
   areas=[['Main region',center,Math.max(1.35,Math.min(25,220/span))]];
  }
  const select=el(type+'-area');select.replaceChildren();areas.forEach((area,index)=>{const option=document.createElement('option');option.value=index;option.textContent=area[0];select.append(option);});
  select.onchange=()=>{const area=areas[Number(select.value)];map.fitArea(area[1],area[2]);};if(previousScale)map.fitArea(areas[0][1],previousScale);else select.onchange();
 }
 el('border-fit').onclick=()=>el('border-area').onchange?.();
 el('shape-fit').onclick=()=>el('shape-area').onchange?.();
 for(const type of ['border','capital','shape']){const map=()=>type==='border'?borderMap:type==='shape'?shapeMap:capitalMap;el(type+'-map-reset').onclick=()=>map()?.reset();el(type+'-zoom-in').onclick=()=>map()?.zoomBy(GeominatorMap.zoomStep);el(type+'-zoom-out').onclick=()=>map()?.zoomBy(1/GeominatorMap.zoomStep);}
 function updateGameTimers(){
  if(!ready)return;
  const entries=[['border',border().timer,!border().remaining(focused(catalog)).length],['shape',shapeGame.timer,!shapeGame.remaining(focused(catalog)).length],['capital',capitalGame.timer,focused(capitalCatalog()).every(c=>capitalGame.answers[c.id])]];
  for(const [prefix,timer,completed] of entries){if(completed&&timer.startedAt!==null){timer.stop();persist();}el(prefix+'-elapsed-time').textContent=formatTime(timer.elapsed());el(prefix+'-timer-status').textContent=completed?'Completed':timer.startedAt!==null?'Running · no time limit':timer.elapsedMs?'Ready to continue':'Starts on your first answer';}
 }
 setInterval(updateGameTimers,1000);
 async function changeCountryCollection(){
  ready=false;KEY=window.GeominatorCountryCollections.storageKey('geominator-games-v1');try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{saved={};}
  borderMap=capitalMap=shapeMap=outlineMap=null;for(const id of ['border-map','capital-map','shape-map','shape-outline'])if(el(id))d3.select('#'+id).selectAll('*').remove();
  await initialize();
 }
 async function initialize(){
  setGame(game);
  try{
   const responses=await Promise.all(['countries.json?v=43','mode-data.json?v=23','coastal-data.json?v=47','city-data.json?v=59'].map(url=>window.GeominatorCountryCollections?.json(url).then(data=>({ok:true,json:async()=>data}))||fetch(url)));if(responses.some(r=>!r.ok))throw new Error('Data unavailable');
   await window.GeominatorCountryCollections?.initialize();
   const raw=await Promise.all(responses.map(r=>r.json())),world=window.GeominatorCountryCollections?.world(raw[0])||raw[0],modeData=window.GeominatorCountryCollections?.metadata(raw[1])||raw[1],coast=raw[2],cityData=window.GeominatorCountryCollections?.cities(raw[3])||raw[3];metadata=modeData;citySource=cityData.source;features=world.countries.map(orientGeometry);background=world.background.map(orientGeometry);catalog=core.makeCatalog(features,metadata).map(c=>({...c,coastalWaters:[],...coast.countries[c.id],...(c.coastalWaters?{coastalWaters:c.coastalWaters}:{})}));
   cityTargets=catalog.flatMap(c=>c.capitals.map((cap,index)=>({...cap,id:c.id+':'+index,countryId:c.id,countryName:c.name,region:c.region,isCapital:true}))).concat(cityData.cities.map(city=>({...city,countryName:country(city.countryId).name,region:country(city.countryId).region,isCapital:false})));
   const cityNameCounts=new Map();for(const city of cityTargets){const name=core.normalize(city.name);cityNameCounts.set(name,(cityNameCounts.get(name)||0)+1);}
   cityTargets=cityTargets.map(city=>({...city,promptName:city.name+(cityNameCounts.get(core.normalize(city.name))>1?' ('+(city.isCapital?'capital':city.adminRegion||'city')+')':'')}));
   cityCatalog=cityTargets.map(city=>({...country(city.countryId),id:city.id,countryId:city.countryId,name:city.countryName,point:city.point,capitals:[{id:city.id,name:city.name,aliases:city.aliases,point:city.point}],note:city.isCapital?country(city.countryId).note||'':''}));
   await window.GeominatorMaritime?.initialize();await window.GeominatorWater.initialize(world);waterFeatures=[...window.GeominatorWater.features.filter(f=>(f.properties.categories||[f.properties.category]).some(c=>['seas','gulfs'].includes(c))),...[...coast.oceans,...(coast.additionalWaters||[])].map(orientGeometry)];borderWaters=waterFeatures.map(f=>f.properties);if(catalog.some(c=>c.coastalWaters.some(id=>!borderWaters.some(w=>w.id===id))))throw new Error('Coastal data unavailable');borderGames={easy:new core.BorderGame(catalog,saved.borders?.easy,undefined,borderWaters),hard:new core.BorderGame(catalog,saved.borders?.hard,undefined,borderWaters)};capitalOnlyGame=new core.CapitalGame(catalog.filter(c=>c.capitals.length),saved.capitals);cityGame=new core.CapitalGame(cityCatalog,saved.cities);capitalGame=extended?cityGame:capitalOnlyGame;shapeGame=new core.ShapeGame(catalog,saved.shapes);for(const model of [borderGames.easy,borderGames.hard,shapeGame])if(model.current&&!focused([country(model.current.id)]).length)model.current=null;for(const model of [capitalOnlyGame,cityGame])if(model.selected&&!focused([country(model.selected)]).length)model.selected=null;ready=true;setGame(game);window.requestIdleCallback?.(()=>window.GeominatorCountryCollections?.warmISO());
  }catch(error){console.error(error);el('mode-load-status').hidden=false;el('mode-load-status').textContent='The new games couldn’t load. Refresh to try again. The original country map is still available.';}
 }
 initialize();
})();
