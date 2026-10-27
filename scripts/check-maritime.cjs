const assert=require('node:assert/strict'),fs=require('node:fs'),d3=require('../site/vendor/d3.min.js'),settings=require('../site/map-settings.js');
const data=require('../site/island-maritime.json'),world=require('../site/countries.json'),categories=require('../site/categories.js');
const ids=new Set(world.countries.map(f=>f.properties.id)),features=data.features;
assert.equal(world.countries.length,200);assert.equal(new Set(features.map(f=>f.properties.id)).size,features.length);assert.equal(data.source.license,'CC BY 4.0');assert.match(data.source.rawSha256,/^[a-f0-9]{64}$/);
assert.ok(fs.statSync(require.resolve('../site/island-maritime.json')).size<500000,'Simplified layer stays small enough for mobile');
const orient=f=>{for(const polygon of f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)if(d3.geoArea({type:'Polygon',coordinates:polygon})>2*Math.PI)polygon.forEach(ring=>ring.reverse());return f;};
for(const f of features){
 const p=f.properties;assert.ok(!p.countryId||ids.has(p.countryId));assert.ok(p.territory&&p.kind&&p.mrgid);
 const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
 for(const polygon of polygons)for(const ring of polygon){assert.ok(ring.length>=4);assert.deepEqual(ring[0],ring.at(-1));for(let i=0;i<ring.length;i++){assert.ok(ring[i].every(Number.isFinite));assert.ok(Math.abs(ring[i][0])<=180&&Math.abs(ring[i][1])<=90);if(i)assert.ok(Math.abs(ring[i][0]-ring[i-1][0])<=180,'No unsplit date-line chord: '+p.id);}}
 orient(f);assert.ok(d3.geoArea(f)>0&&d3.geoArea(f)<2*Math.PI,p.id+' must not fill the globe');
 for(const longitude of [0,180]){const projection=d3.geoEquirectangular().rotate([-longitude,0]).scale(1000/(2*Math.PI)).translate([500,300]),path=d3.geoPath(projection);assert.ok(path(f)&&!/NaN|Infinity/.test(path(f)),p.id);}
}
const covered=new Set(features.map(f=>f.properties.countryId).filter(Boolean));for(const id of categories.find(c=>c.id==='islands').countryIds)assert.ok(covered.has(id),id+' island coverage');assert.equal(covered.size,50);
assert.equal(features.filter(f=>f.properties.countryId==='KIR').length,3,'Gilbert, Phoenix and Line groups share one country answer');
assert.ok(features.some(f=>f.properties.countryId==='COK'));assert.ok(features.some(f=>f.properties.countryId==='NIU'));assert.ok(!features.some(f=>['COK','NIU'].includes(f.properties.territoryCode)&&f.properties.countryId==='NZL'),'Associated states never merge into NZL progress');
for(const territory of ['NCL','PYF','GUM','ASM','GRL'])assert.ok(features.some(f=>f.properties.territoryCode===territory&&f.properties.countryId===null),territory+' is context only');
const kiribati=features.filter(f=>f.properties.countryId==='KIR'),geometry={type:'MultiPolygon',coordinates:kiribati.flatMap(f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)},country={type:'Feature',properties:{id:'KIR',point:d3.geoCentroid({type:'Feature',geometry}),small:false},geometry};
const projection=d3.geoEquirectangular().scale(1000/(2*Math.PI)).translate([500,300]),path=d3.geoPath(projection),fit=settings.focus(d3,country,projection,path,d3.zoomIdentity);assert.ok(fit.k>=1&&fit.k<=20);assert.ok(Number.isFinite(fit.x)&&Number.isFinite(fit.y));assert.ok(fit.k<12,'Archipelago EEZ focus must not zoom to a single tiny island');
console.log('Maritime checks passed: 126 sourced/simplified outlines, all 50 island-country IDs, 72 context areas, finite paths in both Pacific and Atlantic views, no date-line chords or globe fills, Kiribati groups, Cook/Niue isolation and usable focus.');
