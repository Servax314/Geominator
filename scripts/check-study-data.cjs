const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../site'),read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8')),index=read('study-water-countries.json');
for(const [file,hash] of Object.entries(index.source.inputs))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex'),hash,'Rebuild Study water associations after changing '+file);
const countries=new Set([...read('countries.json').countries,...read('country-collections.json').world.countries].map(f=>f.properties.id));
assert.deepEqual(Object.keys(index.countriesByWater).sort(),read('water-data.json').features.map(f=>f.properties.id).sort());
for(const ids of Object.values(index.countriesByWater)){assert.equal(new Set(ids).size,ids.length);assert.ok(ids.every(id=>countries.has(id)));}
assert.deepEqual(index.countriesByWater['rivers-seine'],['FRA']);assert.ok(index.countriesByWater['rivers-orne'].includes('FRA'));assert.deepEqual(index.countriesByWater['seas-sea-of-marmara'],['TUR']);assert.ok(index.countriesByWater['seas-aegean-sea'].includes('GRC'));assert.ok(index.countriesByWater['seas-aegean-sea'].includes('TUR'));
console.log('Study water associations match all bundled maps and cover every water feature, shared seas and French department rivers.');
