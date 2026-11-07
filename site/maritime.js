(function(root){
 'use strict';
 const KEY='geominator-maritime-visible',mounts=new Set();
 let visible=true,ready=false,failed=false,promise=null,features=[],byCountry=new Map(),sourceData=null;
 try{visible=localStorage.getItem(KEY)!=='false';}catch{}
 function orient(feature){
  const geometry=feature.geometry,polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
  for(const polygon of polygons)if(d3.geoArea({type:'Polygon',coordinates:polygon})>2*Math.PI)polygon.forEach(ring=>ring.reverse());
  return feature;
 }
 function setVisible(value){
  visible=!!value;try{localStorage.setItem(KEY,String(visible));}catch{}
  for(const mount of mounts){mount.layer.style('display',visible?null:'none');mount.paint(mount.state);}
  for(const input of document.querySelectorAll('[data-maritime-toggle]'))input.checked=visible;
 }
 function showInfo(){
  if(typeof showDialog!=='function')return;
  showDialog('Maritime outlines around islands',`<p>Dashed outlines show <strong>exclusive economic zone (EEZ) guides</strong> around island countries and territories. Keep the coastlines visible to distinguish land from water. Use Maritime zones on any map to show or hide the layer; the setting is shared across maps and saved on this device.</p><p>In Name countries and Capitals, a playable island’s sea area can be selected as well as its land. It uses the same country answer and progress. Distant island groups with the same country ID are linked, including Kiribati’s Gilbert, Phoenix and Line groups. The Country shapes prompt remains a land outline; maritime context appears only on its revealed map. Flags still keeps its map hidden until a correct answer or uncover.</p><p>Grey dotted outlines mark territories and island regions that are geographical context, not extra quiz answers. Hover a context outline to identify it. Pink dotted outlines denote source areas with overlapping claims or joint regimes; they do not change which land neighbours or coastal-water names count in the borders game.</p><p>An EEZ concerns maritime resource rights. It is <strong>not a land border or the same as territorial sovereignty</strong>. The source’s EEZ layer includes internal, archipelagic and territorial waters in its delineation. These simplified source areas are educational guides; claims and delimitations can differ or change.</p><p>Maritime data: <a href="https://www.marineregions.org/" target="_blank" rel="noopener">Flanders Marine Institute — Marine Regions</a>, EEZ WFS snapshot accessed 19 October 2026, based on the Maritime Boundaries dataset. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Geominator selects island areas, repairs geometry where needed and simplifies it for the map. See the <a href="https://www.marineregions.org/eezmethodology.php" target="_blank" rel="noopener">source methodology</a> and <a href="https://www.noaa.gov/jurisdiction-over-vessels" target="_blank" rel="noopener">NOAA’s explanation of maritime jurisdiction</a>.</p>`);
 }
 function controls(){
  for(const id of ['mobile-map-layers','world-map','capital-map','border-map','shape-map','water-map','study-map','selfcheck-map','review-map']){
   const svg=document.getElementById(id),mobile=id==='mobile-map-layers',card=mobile?svg:svg?.closest('section'),heading=mobile?svg:card?.querySelector('.map-heading');if(!heading||heading.querySelector('[data-maritime-toggle]'))continue;
   const label=document.createElement('label');label.className='maritime-toggle';label.title='Show island EEZ guides. These are not land or sovereignty borders.';
   const input=document.createElement('input');input.type='checkbox';input.dataset.maritimeToggle='';input.checked=visible;input.disabled=!ready;input.onchange=()=>setVisible(input.checked);
   label.append(input,document.createTextNode('Maritime zones'));heading.append(label);
   const info=document.createElement('button');info.type='button';info.className='text-button maritime-info';info.textContent='EEZ guides';info.setAttribute('aria-label','About the island maritime outlines');info.onclick=showInfo;
   card.querySelector('.map-footer')?.append(info);
  }
  for(const input of document.querySelectorAll('[data-maritime-toggle]')){input.disabled=!ready;input.title=failed?'Maritime data could not load. Refresh to retry.':'Island EEZ guides';}
 }
 async function initialize(){
  if(promise)return promise;
  promise=(async()=>{
   try{
    const response=sourceData?{ok:true,json:async()=>sourceData}:await fetch('island-maritime.json?v=38');if(!response.ok)throw new Error('Maritime data unavailable');
    const data=sourceData||await response.json();if(!sourceData)sourceData=JSON.parse(JSON.stringify(data));await root.GeominatorCountryCollections?.initialize();features=JSON.parse(JSON.stringify(data.features)).map(orient);
    if(root.GeominatorCountryCollections?.active==='iso'){const iso=root.GeominatorCountryCollections.data,aliases={'Bonaire':'BES','Saba':'BES','Sint-Eustatius':'BES','Cocos Islands':'CCK','Faeroe':'FRO','Falkland / Malvinas Islands':'FLK','Pitcairn':'PCN','Heard and McDonald Islands':'HMD','Saint-Pierre and Miquelon':'SPM','South Georgia and the South Sandwich Islands':'SGS','Collectivity of Saint Martin':'MAF','Wake Island / Enenkio':'UMI','Jarvis Island':'UMI','Palmyra Atoll':'UMI','Howland and Baker Islands':'UMI','Johnston Atoll':'UMI','Jan Mayen':'SJM','Svalbard':'SJM','Ascension':'SHN','Tristan da Cunha':'SHN','Crozet Islands':'ATF','Amsterdam and Saint Paul Islands':'ATF','Kerguélen':'ATF','Juan de Nova Island':'ATF','Bassas da India':'ATF','Europa Island':'ATF'};for(const f of features){const id=aliases[f.properties.territory]||iso.maritimeNames[f.properties.territory];if(id){f.properties.countryId=id;f.properties.countryName=iso.world.countries.find(c=>c.properties.id===id).properties.name;}}}
    const groups=new Map();for(const f of features){const id=f.properties.countryId;if(!id)continue;if(!groups.has(id))groups.set(id,[]);groups.get(id).push(f);}
    for(const [id,parts] of groups){const geometry={type:'MultiPolygon',coordinates:parts.flatMap(f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)};const point=d3.geoCentroid({type:'Feature',geometry});byCountry.set(id,{type:'Feature',properties:{id,point,small:false,maritime:true},geometry});}
    ready=true;
   }catch(error){failed=true;console.error('Island maritime guides could not load.',error);}
   controls();return ready;
  })();return promise;
 }
 function focusFeature(country){return visible&&byCountry.get(country.properties.id)||country;}
 function mount(world,path,{select=null,canSelect=()=>true}={}){
  for(const old of mounts)if(!old.layer.node()?.isConnected)mounts.delete(old);
  const layer=world.append('g').attr('class','maritime-layer').style('display',visible?null:'none');
  const paths=layer.selectAll('path').data(features).join('path').attr('class','maritime-zone').attr('data-maritime-id',f=>f.properties.id).attr('data-country-id',f=>f.properties.countryId||'').attr('d',path);
  paths.append('title');
  paths.on('click',(event,f)=>{if(select&&visible&&canSelect()&&f.properties.countryId){event.stopPropagation();select(f.properties.countryId);}});
  const result={layer,state:{},paint(state={}){
   result.state=state;
   const has=(set,id)=>!!id&&!!set?.has(id);
   paths.attr('class',f=>{
    const id=f.properties.countryId,classes=['maritime-zone'];
    if(!id)classes.push('maritime-context');
    if(f.properties.kind!=='200NM')classes.push('maritime-shared');
    if(id&&select&&canSelect())classes.push('maritime-interactive');
    if(id&&id===state.selectedId)classes.push('maritime-selected');
    else if(has(state.wrong,id))classes.push('maritime-wrong');
    else if(has(state.correct,id)||has(state.solved,id)&&!has(state.revealed,id))classes.push('maritime-correct');
    else if(has(state.missed,id))classes.push('maritime-missed');
    else if(has(state.revealed,id))classes.push('maritime-revealed');
    return classes.join(' ');
   }).attr('role',f=>f.properties.countryId&&select&&canSelect()?'button':'img').attr('tabindex',-1).attr('aria-label',f=>label(f,state));
   paths.select('title').text(f=>label(f,state));
  }};
  mounts.add(result);result.paint();return result;
 }
 function label(f,state){
  const p=f.properties,id=p.countryId,shared=p.kind!=='200NM'?' · overlapping claim or joint regime':'';
  if(!id)return `${p.territory} · ${p.kind!=='200NM'?'shared maritime area, no separate point':'maritime context, not a separate quiz answer'}${shared}`;
  const known=state.solved?.has(id)||state.revealed?.has(id)||state.labels?.has(id);
  return (known?(p.countryName===p.territory?p.countryName:p.countryName+' / '+p.territory):'Island country')+' · EEZ guide'+shared;
 }
 root.GeominatorMaritime={async changeCountryCollection(){mounts.clear();byCountry.clear();promise=null;ready=false;await initialize();},initialize,mount,focusFeature,setVisible,showInfo,get visible(){return visible;},get ready(){return ready;},get features(){return features;}};
})(window);
