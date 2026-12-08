// Join reviewed location labels into the lazy-loaded collection; no extra runtime request.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),file=path.join(root,'site/landmark-data.json'),data=JSON.parse(fs.readFileSync(file,'utf8')),locations=JSON.parse(fs.readFileSync(path.join(root,'data/landmark-localities.json'),'utf8'));
const ids=new Set(data.landmarks.map(c=>c.id));assert.equal(ids.size,data.landmarks.length,'Unique landmark IDs');
assert.deepEqual(Object.keys(locations.localities).sort(),[...ids].sort(),'Every landmark needs a reviewed city or nearby locality');
for(const item of data.landmarks){const value=locations.localities[item.id];assert.ok(value.name?.trim(),item.id+' locality');assert.ok(['in','near'].includes(value.relation),item.id+' relation');assert.match(value.source,/^https:\/\//);item.locality=value;}
data.source.localities=locations.source;
fs.writeFileSync(file,JSON.stringify(data)+'\n');
console.log(`Merged city/locality labels for ${ids.size} landmarks.`);
