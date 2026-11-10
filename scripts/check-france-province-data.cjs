const assert=require('node:assert/strict');
const d3=require('../site/vendor/d3.min.js');
const data=require('../site/provinces/FRA.json'),lakes=require('../site/provinces/lakes.json'),index=require('../site/provinces/index.json');
assert.equal(data.features.length,18);
assert.equal(data.features.filter(f=>f.properties.overseas).length,5);
assert.equal(new Set(data.features.map(f=>f.id)).size,18);
assert.equal(index.countries.find(c=>c.id==='FRA').capitalCount,18);
const expected={'FR-01':'Basse-Terre','FR-02':'Fort-de-France','FR-03':'Cayenne','FR-04':'Saint-Denis','FR-06':'Mamoudzou','FR-11':'Paris','FR-24':'Orléans','FR-27':'Dijon','FR-28':'Rouen','FR-32':'Lille','FR-44':'Strasbourg','FR-52':'Nantes','FR-53':'Rennes','FR-75':'Bordeaux','FR-76':'Toulouse','FR-84':'Lyon','FR-93':'Marseille','FR-94':'Ajaccio'};
for(const f of data.features){
 assert.equal(f.properties.capitals.length,1);
 const cap=f.properties.capitals[0];assert.equal(cap.name,expected[f.id]);
 assert.ok(d3.geoContains(f,cap.point),'Capital in correct region: '+f.id);
 assert.ok(d3.geoArea(f)>0&&d3.geoArea(f)<2*Math.PI,'France winding '+f.id);
 const proj=d3.geoMercator().rotate([-cap.point[0],0]).fitExtent([[10,10],[990,590]],f);
 assert.ok(!/NaN|Infinity/.test(d3.geoPath(proj)(f)),f.id);
}
for(const f of lakes.features){assert.ok(d3.geoArea(f)>0&&d3.geoArea(f)<2*Math.PI,'Lake winding '+f.id);assert.ok(f.properties.countryIds.length>0);}
for(const name of ['Superior','Michigan','Huron','Erie','Ontario'])assert.ok(lakes.features.some(f=>f.properties.name.includes(name)),name+' present');
assert.ok(lakes.features.some(f=>/Geneva|Léman/.test(f.properties.name)),'Lake Geneva present');
assert.ok(data.features.find(f=>f.id==='FR-53').properties.aliases.includes('Brittany'));
assert.ok(data.features.find(f=>f.id==='FR-94').properties.aliases.includes('Corsica'));
console.log('France data passed: 18 regions/chef-lieux, 13 metropolitan + 5 overseas, capital containment, aliases, finite paths, D3 winding; all Great Lakes and Lake Geneva present.');
