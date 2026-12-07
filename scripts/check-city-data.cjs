const assert=require('node:assert/strict'),core=require('../site/game-core.js'),data=require('../site/city-data.json'),curated=require('../data/curated-cities.json'),iso=require('../site/country-collections.json');
const countries=core.makeCatalog(require('../site/countries.json').countries,require('../site/mode-data.json'));
assert.equal(countries.length,200);assert.equal(data.source.selection,'curated-v1');assert.equal(data.source.minimumPopulation,undefined);assert.equal(data.cities.length,248);
assert.equal(data.cities.length,curated.cities.length);assert.equal(data.source.sha256,'9b8e3de09048ef00dfc70357dbb9fa324493f214b5e0ae4daf1aa79a8d10116b');
const ids=new Set(),counts=id=>data.cities.filter(c=>c.countryId===id).length;
for(const city of data.cities){assert.ok(!ids.has(city.id));ids.add(city.id);const c=countries.find(c=>c.id===city.countryId);assert.ok(c);assert.ok(city.reason?.length);assert.ok(city.point.length===2&&city.point.every(Number.isFinite));assert.ok(Math.abs(city.point[0])<=180&&Math.abs(city.point[1])<=90);assert.ok(!c.capitals.some(cap=>core.distanceKm(city.point,cap.point)<25),'No duplicated capital '+city.name);assert.deepEqual(city,curated.cities.find(c=>c.id===city.id));}
assert.equal(counts('CHN'),11);assert.equal(counts('IND'),10);assert.equal(counts('USA'),35);assert.equal(counts('BRA'),8);assert.equal(counts('RUS'),7);assert.equal(counts('DZA'),0);
for(const name of ['Istanbul','Abidjan','New York City','San Francisco','Los Angeles','Hong Kong','San Juan','Venice','Timbuktu','Samarkand','Lhasa','Agra','Fes','Marrakesh','Mosul','Basra','Erbil'])assert.ok(data.cities.some(c=>c.name===name),name+' included');
assert.ok(data.cities.some(c=>c.populationEstimate<1e6),'Recognisable smaller cities qualify');
assert.ok(!data.cities.some(c=>c.id==='ne:1159148899'));
assert.equal(iso.cities.length,247);assert.equal(iso.cities.filter(c=>c.countryId==='CHN').length,10);assert.equal(iso.cities.filter(c=>c.countryId==='USA').length,34);assert.ok(iso.cities.some(c=>c.countryId==='HKG'&&c.name==='Hong Kong'));assert.ok(!iso.cities.some(c=>c.name==='San Juan'));
const isoIds=new Set(iso.cities.map(c=>c.id));for(const c of iso.cities)assert.ok(ids.has(c.id),'ISO never adds an uncurated city');
assert.deepEqual([...ids].filter(id=>!isoIds.has(id)),[data.cities.find(c=>c.name==='San Juan').id]);
const expanded=countries.map(c=>({...c,capitals:[...c.capitals.map((cap,i)=>({...cap,id:c.id+':'+i})),...data.cities.filter(t=>t.countryId===c.id).map(t=>({...t}))]}));
const total=expanded.flatMap(c=>c.capitals).length;assert.equal(total,454);
const reverse=new core.CountryFromCapitalGame(expanded);assert.equal(reverse.catalog.length,total);assert.equal(new Set(reverse.catalog.map(c=>c.id)).size,total);
for(const prompt of reverse.catalog){reverse.select(prompt.id);assert.equal(reverse.check(prompt.name),true,prompt.id+' accepts its country');}assert.equal(reverse.remaining().length,0);
const forward=new core.CapitalGame(expanded);for(const c of expanded){forward.select(c.id);for(const cap of c.capitals)forward.check(cap.name);assert.equal(forward.answers[c.id],'correct',c.id+' accepts all city names');}
const locations=expanded.flatMap(c=>c.capitals.map(t=>({...t,countryId:c.id}))),placement=new core.PlacementGame(locations);for(const city of locations){placement.current={id:city.id,guess:null,done:false};assert.equal(placement.place(city.point),true);assert.equal(placement.submit(),0);}assert.equal(placement.remaining().length,0);
for(const [name,alias] of [['Fes','Fez'],['Marrakesh','Marrakech'],['Bengaluru','Bangalore'],['Mumbai','Bombay'],['Kolkata','Calcutta'],['Xi’an','Xian'],['Ürümqi','Urumqi']]){const city=data.cities.find(c=>c.name===name),game=new core.WaterGame([city]);game.select(city.id);assert.equal(game.check(alias),true,alias+' accepted');}
const kept=data.cities.find(c=>c.name==='San Francisco'),removed='ne:1159151131';
const cityGame=new core.WaterGame(locations,{selected:removed,answers:{[kept.id]:'correct',[removed]:'revealed'},wrong:[removed]});assert.equal(cityGame.answers[kept.id],'correct');assert.equal(cityGame.answers[removed],undefined);assert.equal(cityGame.selected,null);assert.equal(cityGame.wrong.size,0);
console.log('Curated city data/core passed: 248 Base / 247 ISO additions; budgets, capital deduplication, stable IDs, aliases, retired-question cleanup and all 454 locations in typing, country recall and placement.');
