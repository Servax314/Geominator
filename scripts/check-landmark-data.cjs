const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),core=require('../site/game-core.js');
const data=require('../site/landmark-data.json'),audit=require('../data/landmark-image-provenance.json'),countries=require('../site/countries.json').countries,ids=new Set(),photos=new Set(),validCountries=new Set(countries.map(c=>c.properties.id));
assert.equal(data.landmarks.length,200);assert.equal(data.landmarks.filter(c=>c.tier==='essential').length,100);assert.equal(data.landmarks.filter(c=>c.tier==='discovery').length,100);assert.ok(data.landmarks.filter(c=>c.kind==='built').length>=60);assert.ok(data.landmarks.filter(c=>c.kind==='natural').length>=60);assert.equal(new Set(data.landmarks.map(c=>c.region)).size,6);
const withinRegion={
 'Europe':([lon,lat])=>lon>=-35&&lon<=65&&lat>=30&&lat<=75,
 'Africa':([lon,lat])=>lon>=-30&&lon<=65&&lat>=-40&&lat<=40,
 'North America':([lon,lat])=>lon>=-175&&lon<=-45&&lat>=0&&lat<=80,
 'South America':([lon,lat])=>lon>=-90&&lon<=-30&&lat>=-60&&lat<=15,
 'Asia':([lon,lat])=>lon>=25&&lon<=180&&lat>=-15&&lat<=80,
 'Oceania':([lon,lat])=>(lon>=105||lon<=-100)&&lat>=-60&&lat<=30
};
let total=0,max=0;
for(const c of data.landmarks){
 assert.ok(!ids.has(c.id));ids.add(c.id);assert.match(c.id,/^lm:\d{4}$/);assert.ok(c.name&&c.aliases.length);assert.equal(c.point.length,2);assert.ok(c.point.every(Number.isFinite));assert.ok(Math.abs(c.point[0])<=180&&Math.abs(c.point[1])<=90);assert.ok(withinRegion[c.region]?.(c.point),c.name+' coordinate/region outlier');assert.ok(c.countryIds.length&&c.countryIds.every(id=>validCountries.has(id)));assert.ok(['built','natural'].includes(c.kind));assert.ok(['essential','discovery'].includes(c.tier));assert.ok(c.locality?.name);assert.ok(['in','near'].includes(c.locality.relation));assert.match(c.locality.source,/^https:\/\//);assert.match(c.locationSource,/^https:\/\//);
 assert.match(c.image.src,/^landmarks\/photos\/\d{4}\.webp$/);assert.ok(!photos.has(c.image.src));photos.add(c.image.src);assert.ok(c.image.author&&c.image.license);for(const field of ['sourceUrl','licenseUrl'])assert.match(c.image[field],/^https:\/\//);assert.ok(Math.max(c.image.width,c.image.height)<=900);
 const bytes=fs.readFileSync(path.join(__dirname,'../site',c.image.src));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert.ok(bytes.length<=100000,c.name+' photo budget');total+=bytes.length;max=Math.max(max,bytes.length);
 const provenance=audit.images.find(x=>x.id===c.id);assert.ok(provenance);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),provenance.webpSha256);assert.equal(c.image.version,provenance.webpSha256.slice(0,12));
 for(const name of [c.name,...c.aliases]){const g=new core.WaterGame([c]);g.select(c.id);assert.equal(g.check(name),true,name+' accepted');}
}
assert.ok(total<20e6,'Entire photo collection stays under 20MB');assert.ok(fs.statSync(path.join(__dirname,'../site/landmark-data.json')).size<300000);
const find=name=>data.landmarks.find(c=>c.name===name);assert.deepEqual(find('Niagara Falls').countryIds,['CAN','USA']);assert.deepEqual(new Set(find('Victoria Falls').countryIds),new Set(['ZMB','ZWE']));assert.deepEqual(new Set(find('Iguazu Falls').countryIds),new Set(['ARG','BRA']));assert.deepEqual(new Set(find('Mount Everest').countryIds),new Set(['NPL','CHN']));assert.equal(find('Moai of Easter Island').region,'Oceania');
console.log(`Landmark data passed: 200 sourced landmarks, 100 Essential / 100 Further discoveries, aliases, all local photos and hashes, transboundary locations; ${(total/1e6).toFixed(2)} MB total, max ${max} bytes/photo.`);

const original=require('../data/landmark-original-identities.json').landmarks;assert.equal(original.length,40);
for(const c of original){const current=data.landmarks.find(x=>x.id===c.id);assert.ok(current);for(const field of ['name','aliases','point','countryIds'])assert.deepEqual(current[field],c[field],c.id+' retains '+field);assert.equal(current.image.src,c.photo);assert.equal(current.image.version,c.photoVersion);}
assert.equal(find('Eiffel Tower').locality.name,'Paris');assert.equal(find('Eiffel Tower').locality.relation,'in');assert.equal(find('Mount Everest').locality.relation,'near');
console.log('All 40 original identities/photos preserved; city/locality labels are sourced and complete.');
