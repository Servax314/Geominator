// Membership is authored explicitly. Never infer additions from population.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const curated=read('data/curated-cities.json'),base=read('site/mode-data.json').countries,iso=read('site/country-collections.json');
const ids=new Set(),counts=new Map();
for(const city of curated.cities){
 assert.ok(!ids.has(city.id),'Duplicate city '+city.id);ids.add(city.id);
 assert.ok(base[city.countryId],'Unknown Base country '+city.countryId);
 assert.ok(iso.ids.includes(city.isoCountryId),'Unknown ISO country '+city.isoCountryId);
 assert.ok(city.reason?.length&&city.name&&Array.isArray(city.aliases));
 assert.ok(city.point.length===2&&city.point.every(Number.isFinite)&&Math.abs(city.point[0])<=180&&Math.abs(city.point[1])<=90);
 counts.set(city.countryId,(counts.get(city.countryId)||0)+1);
}
for(const [id,budget] of Object.entries(curated.source.budgets)){
 const count=counts.get(id)||0;
 if(budget.minimum!==undefined)assert.ok(count>=budget.minimum,id+' below learning budget');
 if(budget.maximum!==undefined)assert.ok(count<=budget.maximum,id+' above learning budget');
}
const distance=require('../site/game-core.js').distanceKm;
for(const city of curated.cities)assert.ok(!base[city.countryId].capitals.some(cap=>distance(city.point,cap.point)<25),'Capital duplicate: '+city.name);
const cities=[...curated.cities].sort((a,b)=>a.countryId.localeCompare(b.countryId)||a.name.localeCompare(b.name));
const isoCities=cities.map(city=>({...city,countryId:city.isoCountryId})).filter(city=>!iso.metadata.countries[city.countryId].capitals.some(cap=>distance(city.point,cap.point)<25));
fs.writeFileSync(path.join(root,'site/city-data.json'),JSON.stringify({source:curated.source,cities})+'\n');
iso.cities=isoCities;iso.source.citySelection=curated.source.selection;iso.source.cityPolicy=curated.source.policy;
fs.writeFileSync(path.join(root,'site/country-collections.json'),JSON.stringify(iso)+'\n');
console.log(`Built curated cities: ${cities.length} Base additions, ${isoCities.length} ISO additions; ${counts.size} Base countries.`);
