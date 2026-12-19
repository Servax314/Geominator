const assert=require('node:assert/strict');
const d3=require('../site/vendor/d3.min.js');
const data=require('../site/provinces/FRA.json'),index=require('../site/provinces/index.json');
const codes=[...Array.from({length:95},(_,i)=>String(i+1).padStart(2,'0')).filter(x=>x!=='20'),'2A','2B','971','972','973','974','976'];
assert.equal(data.features.length,101);
assert.equal(data.features.filter(f=>f.properties.overseas).length,5);
assert.equal(data.features.filter(f=>!f.properties.overseas).length,96);
assert.equal(new Set(data.features.map(f=>f.id)).size,101);
assert.deepEqual(data.features.map(f=>f.properties.code).sort(),codes.sort());
assert.equal(index.countries.find(c=>c.id==='FRA').count,101);
assert.equal(index.countries.find(c=>c.id==='FRA').capitalCount,101);
const expected={'01':'Bourg-en-Bresse','13':'Marseille','2A':'Ajaccio','2B':'Bastia','69':'Lyon','75':'Paris','91':'Évry-Courcouronnes','95':'Pontoise','971':'Basse-Terre','972':'Fort-de-France','973':'Cayenne','974':'Saint-Denis','976':'Mamoudzou'};
for(const f of data.features){
 assert.equal(f.id,'FR-DEP-'+f.properties.code);assert.equal(f.properties.id,f.id);
 assert.equal(f.properties.type,'Department');assert.ok(!/\(\d+\)/.test(f.properties.name),'Number remains separate from name');
 assert.equal(f.properties.capitals.length,1);
 const cap=f.properties.capitals[0];if(expected[f.properties.code])assert.equal(cap.name,expected[f.properties.code]);
 assert.ok(cap.sourceId.startsWith('insee:'));
 assert.ok(d3.geoContains(f,cap.point),'Chef-lieu in correct department: '+f.id);
 assert.ok(d3.geoArea(f)>0&&d3.geoArea(f)<2*Math.PI,'France winding '+f.id);
 const proj=d3.geoMercator().rotate([-cap.point[0],0]).fitExtent([[10,10],[990,590]],f);
 assert.ok(!/NaN|Infinity/.test(d3.geoPath(proj)(f)),f.id);
}
assert.ok(data.features.find(f=>f.id==='FR-DEP-973').properties.aliases.includes('French Guiana'));
assert.ok(data.features.find(f=>f.id==='FR-DEP-2A').properties.aliases.includes('South Corsica'));
console.log('France data passed: exactly101 departments/chef-lieux, 96 metropolitan +5 overseas, complete codes including2A/2B, distinct stable IDs, capital containment and finite D3 geometry.');

const regions=require('../site/provinces/FRA-regions.json').features;
const members=new Set();
assert.equal(regions.length,18);
assert.equal(new Set(regions.map(f=>f.id)).size,18);
assert.equal(regions.filter(f=>f.properties.overseas).length,5);
for(const f of regions){
 const p=f.properties;
 assert.match(f.id,/^FR-REG-\d\d$/);
 assert.equal(p.id,f.id);
 assert.equal(p.type,'Region');
 assert.ok(d3.geoContains(f,p.capitals[0].point),p.name+' capital');
 assert.ok(d3.geoArea(f)>0&&d3.geoArea(f)<2*Math.PI);
 assert.ok(p.departmentCodes.length);
 for(const code of p.departmentCodes){
  assert.ok(!members.has(code),'Multiple regions for '+code);members.add(code);
  const dep=data.features.find(d=>d.properties.code===code);
  assert.ok(dep&&d3.geoContains(f,dep.properties.capitals[0].point),p.name+' department '+code);
  assert.equal(p.overseas,dep.properties.overseas);
 }
}
assert.deepEqual([...members].sort(),codes.sort());
assert.deepEqual(regions.find(f=>f.properties.name==='Bretagne').properties.departmentCodes,['22','29','35','56']);
assert.equal(regions.find(f=>f.id==='FR-REG-94').properties.capitals[0].name,'Ajaccio');
console.log('18 regions validated with their capitals, 5 overseas regions and unique coverage of all 101 departments.');
