const assert=require('node:assert/strict');
const d3=require('../site/vendor/d3.min.js');
const manifest=require('../data/french-department-rivers.json');
const collection=require('../site/french-department-rivers.json');
const original=require('../site/water-data.json');
assert.equal(manifest.rivers.length,50);assert.equal(collection.features.length,50);
assert.equal(new Set(collection.features.map(f=>f.properties.id)).size,50);
assert.equal(manifest.rivers.filter(r=>!r.retainExistingGeometry).length,46);
const departments=new Set(require('../site/provinces/FRA.json').features.map(f=>f.properties.code));
const path=d3.geoPath(d3.geoEquirectangular());
for(const r of manifest.rivers){
 const f=collection.features.find(f=>f.properties.id===r.id);assert.ok(f,r.id);
 assert.equal(f.properties.category,'rivers');assert.deepEqual(f.properties.departmentCodes,r.departmentCodes);
 for(const code of r.departmentCodes)assert.ok(departments.has(code),'Valid namesake department '+code);
 for(const s of r.sources){assert.match(s.featureSha256,/^[a-f0-9]{64}$/);assert.ok(s.url.startsWith('https://services.sandre.eaufrance.fr/'));}
 assert.ok(path(f)&&!(/NaN|Infinity/).test(path(f)),r.name+' finite rendered course');
 if(r.retainExistingGeometry){assert.deepEqual(f.geometry,original.features.find(e=>e.properties.id===r.id).geometry,r.name+' global route preserved');continue;}
 assert.equal(f.geometry.type,'MultiLineString');const points=f.geometry.coordinates.flat();assert.ok(points.length>2);
 for(const line of f.geometry.coordinates){assert.ok(line.length>=2);for(const p of line)assert.ok(p.length===2&&p.every(Number.isFinite));}
 const bounds=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
 bounds.forEach((n,i)=>assert.ok(Math.abs(n-r.sourceBounds[i])<.002,r.name+' source geographic extent preserved'));
 assert.ok(bounds[0]>-6&&bounds[2]<9&&bounds[1]>42&&bounds[3]<52,r.name+' metropolitan coverage');
}
const byId=Object.fromEntries(collection.features.map(f=>[f.properties.id,f]));
function bounds(id){const p=byId[id].geometry.coordinates.flat();return [Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];}
assert.ok(bounds('rivers-somme')[1]>49.7&&bounds('rivers-somme')[0]<1.6&&bounds('rivers-somme')[2]>3.4,'Somme is complete Picardy course, not Saône tributary');
assert.ok(bounds('rivers-maine')[1]>47.4&&bounds('rivers-maine')[2]<-.5,'Maine is short Angers river');
assert.ok(bounds('rivers-nievre')[0]>3&&bounds('rivers-nievre')[3]<47.4,'Nièvre is Nevers tributary');
assert.ok(bounds('rivers-drome')[1]<45&&bounds('rivers-drome')[0]>4,'Drôme is Rhône tributary');
assert.ok(bounds('rivers-orne')[3]>49&&bounds('rivers-orne')[2]<1,'Orne is Normandy river');
for(const id of ['rivers-ille','rivers-loiret','rivers-vendee'])assert.ok(byId[id],id+' included');
assert.deepEqual(byId['rivers-sevre-nantaise'].properties.departmentCodes,['79']);assert.deepEqual(byId['rivers-sevre-niortaise'].properties.departmentCodes,['79']);
assert.match(byId['rivers-var'].properties.outlineNote,/1860/);
assert.ok(!byId['rivers-gironde']);
console.log('French department rivers passed:50 unique routes,46 additions, all namesake codes, complete source extents, known homonyms disambiguated, short rivers included, four global routes unchanged.');
