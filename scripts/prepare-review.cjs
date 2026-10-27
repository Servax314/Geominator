const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),load=name=>require(root+'/site/'+name);
const countries=load('game-core.js').makeCatalog(load('countries.json').countries,load('mode-data.json')).map(c=>({...c,...load('coastal-data.json').countries[c.id]}));
const cats=load('categories.js'),water=load('water-data.json').features.map(f=>f.properties),coast=load('coastal-data.json'),waters=[...water,...coast.oceans,...(coast.additionalWaters||[]).map(f=>f.properties)];
const identities=load('review-identities.json').capitalIds,normalize=load('review-core.js').normalize;
const cities=countries.flatMap(c=>c.capitals.map((t,index)=>({...t,id:identities[c.id+'|'+normalize(t.name)],countryId:c.id,isCapital:true}))).concat(load('city-data.json').cities.map(c=>({...c,isCapital:false})));
if(cities.some(c=>!c.id))throw new Error('Register a permanent capital ID before changing the review catalog.');
const items=[];
function add(challenge,entityId,c,answers,extra={}){
 const item={id:'r1:'+challenge+':'+entityId,entityId,challenge,countryId:c?.id||null,countryName:c?.name||'',region:c?.region||null,categories:c?cats.filter(cat=>cat.countryIds.includes(c.id)).map(cat=>cat.id):[],name:c?.name||'',note:c?.note||'',point:c?.point||null,answers:answers.map(a=>({name:a.name,aliases:a.aliases||[]})),...extra};
 item.definitionHash=crypto.createHash('sha256').update(JSON.stringify(item)).digest('hex');items.push(item);
}
for(const c of countries){
 const own=[{name:c.name,aliases:c.aliases}];
 add('country-map','country:'+c.id,c,own);add('country-shape','country:'+c.id,c,own);
 const neighbors=[...c.borders.map(id=>countries.find(c=>c.id===id)),...(c.coastalWaters||[]).map(id=>waters.find(w=>w.id===id))].filter(Boolean);
 if(neighbors.length)add('neighbors','country:'+c.id,c,neighbors,{prompt:c.name});
 for(const challenge of ['flag-map','flag-country'])add(challenge,'flag:'+c.id,c,own,{flag:c.flag});
 add('capital-map-set','country:'+c.id,c,c.capitals,{capitalPoints:c.capitals.map(x=>x.point)});add('capital-set','country:'+c.id,c,c.capitals,{prompt:c.name});
 const all=cities.filter(t=>t.countryId===c.id);add('city-set','country:'+c.id,c,all,{prompt:c.name,majorOnly:true});
}
for(const t of cities){const c=countries.find(c=>c.id===t.countryId);for(const challenge of ['city-map','city-country','city-location'])add(challenge,'city:'+t.id,c,challenge==='city-country'?[c]:[t],{name:t.name,cityId:t.id,point:t.point,majorOnly:!t.isCapital,prompt:challenge==='city-map'?'':t.name,isCapital:t.isCapital});}
for(const w of water)add('water-map','water:'+w.id,null,[w],{name:w.name,featureId:w.id,note:w.outlineNote||'',categories:w.categories||[w.category],point:w.point});
const groups=new Map();for(const item of items){if(!groups.has(item.challenge))groups.set(item.challenge,[]);groups.get(item.challenge).push(item);}
const mixed=[];for(let i=0;;i++){let count=0;for(const group of groups.values())if(group[i]){mixed.push(group[i]);count++;}if(!count)break;}
const output={version:1,items:mixed};fs.writeFileSync(root+'/lib/review-catalog.json',JSON.stringify(output));fs.writeFileSync(root+'/site/review-catalog.json',JSON.stringify(output));
fs.rmSync(root+'/public',{recursive:true,force:true});fs.cpSync(root+'/site',root+'/public',{recursive:true});
console.log('Prepared '+mixed.length+' review skills and all existing site assets.');
