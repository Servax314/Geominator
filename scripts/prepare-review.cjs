const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),load=name=>require(root+'/site/'+name),core=load('game-core.js'),review=load('review-core.js');
const territoryFlags=require('../data/territory-flags.json').areas,legacyFlags=[...require('../data/review-flags-v45.json'),...require('../data/review-flags-v46.json'),...require('../data/review-flags-v47.json')];
const iso=load('country-collections.json'),coast=load('coastal-data.json'),cats=load('categories.js');
const base=core.makeCatalog(load('countries.json').countries,load('mode-data.json')).map(c=>({...c,...coast.countries[c.id]}));
const extended=core.makeCatalog(iso.world.countries,iso.metadata).map(c=>({...c,coastalWaters:[],...coast.countries[c.id],...(c.coastalWaters?{coastalWaters:c.coastalWaters}:{})}));
const water=load('water-data.json').features.map(f=>f.properties),waters=[...water,...coast.oceans,...(coast.additionalWaters||[]).map(f=>f.properties)];
const identities=load('review-identities.json').capitalIds,items=[],byId=new Map();
function generate(countries,major,collection){
 const cities=countries.flatMap(c=>c.capitals.map((t,index)=>({...t,id:identities[c.id+'|'+review.normalize(t.name)],countryId:c.id,isCapital:true}))).concat(major.map(c=>({...c,isCapital:false})));
 if(cities.some(c=>!c.id))throw new Error('Register a permanent capital ID before changing the review catalog.');
 function add(challenge,entityId,c,answers,extra={}){
  if(!answers.length)return;
  const categories=c?(collection==='iso'?Object.entries(iso.categories).filter(([,ids])=>ids.includes(c.id)).map(([id])=>id):cats.filter(cat=>cat.countryIds.includes(c.id)).map(cat=>cat.id)):[];
  let item={id:'r1:'+challenge+':'+entityId,entityId,challenge,countryId:c?.id||null,countryName:c?.name||'',region:c?.region||null,categories,name:c?.name||'',note:c?.note||'',point:c?.point||null,answers:answers.map(a=>({name:a.name,aliases:a.aliases||[]})),...extra};
  // Collection tags never change the definition hash of an existing review.
  // Reuse unchanged questions; version genuinely different cues or expected answers.
  const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const changedCue=collection==='iso'&&iso.geometryChanged.includes(c?.id)&&['country-map','country-shape','flag-map','capital-map-set'].includes(challenge);
  const original=byId.get(item.id);
  if(changedCue||original&&original.definitionHash!==hash(item)){item.id+=':iso';item.entityId=entityId+':iso';}
  if(collection==='iso'&&challenge.startsWith('flag-')&&(territoryFlags[c.id]||c.id==='FRA'||c.id==='NLD')){const revision=territoryFlags[c.id]?.revision||(c.id==='NLD'?'constituents-v3':'local-v2');item.id+=':'+revision;item.entityId+=':'+revision;item.flagCueRevision=revision;}
  item.definitionHash=hash(item);
  if(byId.has(item.id)){byId.get(item.id).countryCollections.push(collection);return;}
  item.countryCollections=[collection];byId.set(item.id,item);items.push(item);
 }
 for(const c of countries){
  const own=[{name:c.name,aliases:c.aliases}];
  add('country-map','country:'+c.id,c,own);add('country-shape','country:'+c.id,c,own);
  const neighbors=[...c.borders.map(id=>countries.find(c=>c.id===id)),...(c.coastalWaters||[]).map(id=>waters.find(w=>w.id===id))].filter(Boolean);
  if(neighbors.length)add('neighbors','country:'+c.id,c,neighbors,{prompt:c.name});
  add('flag-map','flag:'+c.id,c,own,{flag:c.flag});
  if(!c.flagRepresentative)add('flag-country','flag:'+c.id,c,own,{flag:c.flag,...(c.flagNames?{acceptedNames:c.flagNames,note:'Shared national flag: '+c.flagNames.join(' / ')+'. Any of these names is accepted.'}:{})});
  add('capital-map-set','country:'+c.id,c,c.capitals,{capitalPoints:c.capitals.map(x=>x.point)});add('capital-set','country:'+c.id,c,c.capitals,{prompt:c.name});
  const all=cities.filter(t=>t.countryId===c.id);add('city-set','country:'+c.id,c,all,{prompt:c.name,majorOnly:true});
 }
 for(const t of cities){const c=countries.find(c=>c.id===t.countryId);for(const challenge of ['city-map','city-country','city-location'])add(challenge,'city:'+t.id,c,challenge==='city-country'?[c]:[t],{name:t.name,cityId:t.id,point:t.point,majorOnly:!t.isCapital,prompt:challenge==='city-map'?'':t.name,isCapital:t.isCapital});}
}
generate(base,load('city-data.json').cities,'base');generate(extended,iso.cities,'iso');
for(const w of water){const item={id:'r1:water-map:water:'+w.id,entityId:'water:'+w.id,challenge:'water-map',countryId:null,countryName:'',region:null,categories:w.categories||[w.category],name:w.name,note:w.outlineNote||'',point:w.point,answers:[{name:w.name,aliases:w.aliases||[]}],featureId:w.id};item.definitionHash=crypto.createHash('sha256').update(JSON.stringify(item)).digest('hex');item.countryCollections=['base','iso'];items.push(item);}
// Keep former flag cues intact for history, but exclude them from current queues.
for(const legacy of legacyFlags)if(!byId.has(legacy.id)){const retired={...legacy,countryCollections:[],retired:true};items.push(retired);byId.set(retired.id,retired);}
// A focus filter is membership, never a new review definition or schedule.
const extraIds=new Set(iso.extraIds),extraByName=new Map(iso.world.countries.filter(f=>extraIds.has(f.properties.id)).map(f=>[f.properties.name,f.properties.id]));
for(const item of items){if(item.challenge.startsWith('flag-')&&territoryFlags[item.countryId]&&!item.retired)item.flagNote=territoryFlags[item.countryId].note;item.extraCountryIds=[...new Set([...(extraIds.has(item.countryId)?[item.countryId]:[]),...(item.acceptedNames||[]).map(name=>extraByName.get(name)).filter(Boolean)])];if(item.acceptedNames)item.countryScopes=item.acceptedNames.map(name=>iso.world.countries.find(f=>f.properties.name===name)).filter(Boolean).map(f=>({id:f.properties.id,name:f.properties.name,region:f.properties.region,categories:Object.entries(iso.categories).filter(([,ids])=>ids.includes(f.properties.id)).map(([key])=>key),extra:extraIds.has(f.properties.id)}));}
const groups=new Map();for(const item of items){if(!groups.has(item.challenge))groups.set(item.challenge,[]);groups.get(item.challenge).push(item);}
const mixed=[];for(let i=0;;i++){let count=0;for(const group of groups.values())if(group[i]){mixed.push(group[i]);count++;}if(!count)break;}
const output={version:2,items:mixed};fs.writeFileSync(root+'/lib/review-catalog.json',JSON.stringify(output));fs.writeFileSync(root+'/site/review-catalog.json',JSON.stringify(output));
fs.rmSync(root+'/public',{recursive:true,force:true});fs.cpSync(root+'/site',root+'/public',{recursive:true});
console.log('Prepared '+mixed.length+' stable review skills for Base and ISO collections.');
