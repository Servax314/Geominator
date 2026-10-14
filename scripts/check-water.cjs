const assert=require('node:assert/strict'),fs=require('node:fs');
const d3=require('../dist/vendor/d3.min.js'),core=require('../dist/game-core.js'),data=require('../dist/water-data.json');
const features=data.features,catalog=features.map(f=>f.properties),ids=new Set();
assert.equal(catalog.length,224);assert.deepEqual(Object.fromEntries(['seas','rivers','straits','lakes','gulfs'].map(type=>[type,catalog.filter(c=>(c.categories||[c.category]).includes(type)).length])),{seas:71,rivers:48,straits:42,lakes:42,gulfs:22});
for(const f of features){
 const c=f.properties;assert.ok(!ids.has(c.id));ids.add(c.id);assert.ok(c.name&&c.aliases.includes(c.name));assert.ok(c.point?.length===2&&c.point.every(Number.isFinite),c.name+' locator');assert.ok(['seas','rivers','straits','lakes','gulfs'].includes(c.category));
 if(['Polygon','MultiPolygon'].includes(f.geometry.type)){const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;for(const coordinates of polys)if(d3.geoArea({type:'Polygon',coordinates})>2*Math.PI)coordinates.forEach(r=>r.reverse());}
 const projection=d3.geoEquirectangular().scale(1000/(2*Math.PI)).translate([500,300]),path=d3.geoPath(projection)(f);assert.ok(path&&!/NaN|Infinity/.test(path),c.name);
 if(c.category==='rivers'){assert.equal(f.geometry.type,'MultiLineString');assert.ok(f.geometry.coordinates.flat().every(p=>p.length===2&&p.every(Number.isFinite)));}
 const game=new core.WaterGame(catalog);game.select(c.id);for(const alias of c.aliases.filter(a=>core.normalize(a))){delete game.answers[c.id];assert.equal(game.check(alias),true,c.name+' / '+alias);}
 assert.equal(game.check(c.name),null,'No double score');assert.equal(game.score().correct,1);
}
assert.deepEqual(features.find(f=>f.properties.id==='straits-luzon-strait').geometry,{type:'Point',coordinates:[122,21]});
for(const id of ['rivers-missouri','rivers-ohio','rivers-darling','rivers-blue-nile'])assert.ok(!ids.has(id),'Tributary excluded: '+id);
for(const id of ['rivers-nile','rivers-seine','rivers-volga','straits-bering-strait','straits-strait-of-hormuz','straits-strait-of-dover','seas-mediterranean-sea'])assert.ok(ids.has(id));
const game=new core.WaterGame(catalog);game.select('rivers-seine');assert.equal(game.check('Nile'),false);assert.equal(game.score().completed,0);assert.equal(game.check('SEINE river'),true);assert.equal(game.remaining().length,223);
game.select('seas-black-sea');game.reveal();assert.deepEqual(game.score(),{correct:1,completed:2,total:224});assert.equal(game.check('Black Sea'),null);
const restored=new core.WaterGame(catalog,JSON.parse(JSON.stringify(game.serialize())));assert.deepEqual(restored.score(),game.score());assert.equal(restored.selected,game.selected);
for(const c of restored.remaining()){restored.select(c.id);assert.equal(restored.check(c.name),true);}
assert.equal(restored.remaining().length,0);assert.deepEqual(restored.score(),{correct:223,completed:224,total:224});assert.throws(()=>game.select('made-up'));
const migrated=new core.WaterGame(catalog,{answers:{bogus:'correct','rivers-seine':'arbitrary'},selected:'bogus'});assert.deepEqual(migrated.score(),{correct:0,completed:0,total:224});assert.equal(migrated.selected,null);
console.log('Water checks passed: 224 sourced features, finite sea/strait/river geometry, reviewed main-river selection, all aliases, retry/correct/uncover, one point per feature, restoration, filtering and full pool exhaustion.');
