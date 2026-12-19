const assert=require('node:assert/strict');
const d3=require('../site/vendor/d3.min.js');
const index=require('../site/provinces/index.json');
const data=require('../site/provinces/USA.json');
assert.ok(index.countries.some(c=>c.id==='USA')); 
assert.equal(data.features.length,50);
assert.equal(new Set(data.features.map(f=>f.id)).size,50);
assert.equal(index.countries[0].capitalCount,50);
assert.ok(!data.features.some(f=>f.id==='US-DC'));
for(const f of data.features){
 assert.match(f.id,/^US-[A-Z]{2}$/);
 assert.equal(f.properties.id,f.id);
 assert.equal(f.properties.capitals.length,1);
 assert.equal(f.properties.type,'State');
 assert.ok(d3.geoArea(f)>0&&d3.geoArea(f)<2*Math.PI,'Correct spherical winding: '+f.id);
 const cap=f.properties.capitals[0];
 assert.ok(cap.point.every(Number.isFinite));
 assert.ok(cap.aliases.includes(cap.name));
 assert.ok(d3.geoContains(f,cap.point),'Capital is inside correct state: '+f.id+' '+cap.name);
 const projection=d3.geoMercator().rotate([-f.properties.point[0],0]).fitExtent([[10,10],[990,590]],f);
 assert.ok(!/NaN|Infinity/.test(d3.geoPath(projection)(f)),f.id);
}
assert.equal(data.features.find(f=>f.id==='US-MN').properties.capitals[0].name,'Saint Paul');
assert.equal(data.features.find(f=>f.id==='US-AK').geometry.type,'MultiPolygon');
assert.equal(data.features.find(f=>f.id==='US-HI').geometry.type,'MultiPolygon');
assert.ok(data.features.find(f=>f.id==='US-AK').geometry.coordinates.length>10,'Alaskan islands retained');
assert.ok(data.features.find(f=>f.id==='US-HI').geometry.coordinates.length>=8,'Hawaiian islands retained');
console.log('Province data passed: exactly 50 states and 50 capitals, unique stable IDs, capital containment, finite map paths, correct D3 winding and island preservation.');
for(const f of data.features)assert.ok(f.properties.aliases.includes(f.id.slice(3)),f.id+' postal abbreviation');
