(function(){
 'use strict';
 const common=['province','province-locate','province-capitals'];
 const states={
  name:'United States',unit:'state',plural:'states',count:50,file:'USA',
  key:'geominator-province-USA-v1',games:[...common,'province-abbreviation'],
  note:'Alaska and Hawaii shown as insets',scope:'The 50 US states, excluding Washington, DC and territories.'
 };
 const departments={
  name:'France',unit:'department',plural:'departments',count:101,file:'FRA',
  key:'geominator-province-FRA-departments-v1',games:[...common,'province-number','province-from-number','province-region'],
  note:'Metropolitan France and five overseas departments',
  scope:'101 départements. Name accepts a name or number. Number and From number test each direction separately.'
 };
 const regions={
  name:'France',unit:'region',plural:'regions',count:18,file:'FRA-regions',
  key:'geominator-province-FRA-regions-v1',games:common,
  note:'Metropolitan France and five overseas regions',
  scope:'18 régions and their administrative capitals (chefs-lieux).'
 };
 function division(country,level){return country==='USA'?states:level==='regions'?regions:departments;}
 function files(info){return info===departments?['FRA','FRA-regions','lakes']:[info.file,'lakes'];}
 function collection(info,read){
  const features=read(info.file)?.features||[];
  if(info===states)return features.map(f=>({...f,properties:{...f.properties,abbreviation:f.id.slice(3)}}));
  if(info===regions)return features;
  const parents=new Map();
  for(const f of read(regions.file)?.features||[]){
   for(const code of f.properties.departmentCodes)parents.set(code,f.properties);
  }
  return features.map(f=>({...f,properties:{...f.properties,region:parents.get(f.properties.code)}}));
 }
 function regionOptions(select,data,selected){
  if(data&&!select.options.length){
   const add=(id,name)=>{const o=document.createElement('option');o.value=id;o.textContent=name;select.append(o);};
   add('','All regions');
   for(const f of data.features.slice().sort((a,b)=>a.properties.name.localeCompare(b.properties.name)))add(f.id,f.properties.name);
  }
  select.value=selected;
 }
 // Both Province and Study use the same national insets and regional projections.
 function views(country,features){
  const all=items=>({type:'FeatureCollection',features:items});
  const extent=[[25,25],[975,575]];
  if(country==='USA')return [{items:features,projection:d3.geoAlbersUsa().fitExtent(extent,all(features))}];
  const metro=features.filter(f=>!f.properties.overseas),overseas=features.filter(f=>f.properties.overseas);
  if(!metro.length)return [{items:features,projection:d3.geoMercator().fitExtent(extent,all(features)).clipExtent([[0,0],[1000,600]])}];
  const right=overseas.length?755:975;
  const parts=[{items:metro,projection:d3.geoConicConformal().parallels([44,49]).rotate([-3,0])
   .fitExtent([[25,20],[right,580]],all(metro)).clipExtent([[15,10],[right+20,590]])}];
  overseas.forEach((f,i)=>{
   const box=[[805,15+i*116],[980,115+i*116]];
   const projection=d3.geoMercator().fitExtent([[817,box[0][1]+12],[968,box[1][1]-12]],f).clipExtent(box);
   parts.push({items:[f],box,projection});
  });
  return parts;
 }
 window.GeominatorProvinces={division,files,collection,regionOptions,views,departments,regions,states};
})();
