const assert=require('node:assert/strict'),core=require('../dist/game-core.js'),data=require('../dist/city-data.json');
const countries=core.makeCatalog(require('../dist/countries.json').countries,require('../dist/mode-data.json'));
assert.equal(countries.length,200);assert.equal(data.source.minimumPopulation,1e6);assert.equal(data.cities.length,392);
const ids=new Set();for(const city of data.cities){assert.ok(!ids.has(city.id));ids.add(city.id);assert.ok(countries.some(c=>c.id===city.countryId));assert.ok(city.populationEstimate>=1e6);assert.ok(city.point.length===2&&city.point.every(Number.isFinite));assert.ok(Math.abs(city.point[0])<=180&&Math.abs(city.point[1])<=90);}
for(const name of ['Istanbul','Abidjan','New York City','San Francisco','Los Angeles','Hong Kong','San Juan'])assert.ok(data.cities.some(c=>c.name===name),name+' included');
assert.ok(!data.cities.some(c=>c.id==='ne:1159148899'));
const expanded=countries.map(c=>({...c,capitals:[...c.capitals.map((cap,i)=>({...cap,id:c.id+':'+i})),...data.cities.filter(t=>t.countryId===c.id).map(t=>({...t}))]}));
const reverse=new core.CountryFromCapitalGame(expanded);assert.equal(reverse.catalog.length,598);assert.equal(new Set(reverse.catalog.map(c=>c.id)).size,598);
for(const prompt of reverse.catalog){reverse.select(prompt.id);assert.equal(reverse.check(prompt.name),true,prompt.id+' accepts its country');}assert.equal(reverse.remaining().length,0);
const forward=new core.CapitalGame(expanded);for(const c of expanded){forward.select(c.id);for(const cap of c.capitals)forward.check(cap.name);assert.equal(forward.answers[c.id],'correct',c.id+' accepts all city names');}
const locations=expanded.flatMap(c=>c.capitals.map(t=>({...t,countryId:c.id}))),placement=new core.PlacementGame(locations);for(const city of locations){placement.current={id:city.id,guess:null,done:false};assert.equal(placement.place(city.point),true);assert.equal(placement.submit(),0);}assert.equal(placement.remaining().length,0);
console.log('City data/core passed: 392 additions, all 206 original capitals, threshold/source corrections, named examples, unique stable IDs, country matching, complete unordered name sets, and zero-distance placement for all 598 locations.');
