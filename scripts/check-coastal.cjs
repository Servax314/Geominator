const assert=require('node:assert/strict'),d3=require('../site/vendor/d3.min.js'),core=require('../site/game-core.js'),world=require('../site/countries.json'),meta=require('../site/mode-data.json'),coast=require('../site/coastal-data.json'),water=require('../site/water-data.json');
const catalog=core.makeCatalog(world.countries,meta).map(c=>({...c,...coast.countries[c.id]}));const waterFeatures=[...water.features.filter(f=>(f.properties.categories||[f.properties.category]).some(c=>['seas','gulfs'].includes(c))),...coast.oceans,...coast.additionalWaters],waters=waterFeatures.map(f=>f.properties);
assert.equal(Object.keys(coast.countries).length,200);assert.equal(waters.length,101); // 71 seas + 22 gulfs + 5 oceans + 3 coastal-only bodies
for(const c of catalog){assert.equal(new Set(c.coastalWaters).size,c.coastalWaters.length);for(const id of c.coastalWaters)assert.ok(waters.some(w=>w.id===id),c.name);assert.equal(c.coastalAlternatives,undefined,'Containment is not an alias');}
assert.ok(coast.countries.ISL.coastalWaters.includes('oceans-arctic-ocean'));assert.ok(coast.countries.ISL.coastalWaters.includes('seas-greenland-sea'));
const landlocked=new Set(require('../site/categories.js').find(c=>c.id==='landlocked').countryIds);for(const c of catalog)if(!landlocked.has(c.id))assert.ok(c.coastalWaters.length,c.name+' must have a coastal answer');assert.ok(coast.countries.ESH.coastalWaters.includes('oceans-atlantic-ocean'));
const g=new core.BorderGame(catalog,{},undefined,waters);assert.equal(g.remaining().length,200,'Coastal islands now join the playable pool');g.start('ITA');assert.equal(g.targets().length,11);assert.ok(g.targets().includes('seas-mediterranean-sea'));assert.equal(g.add('Adriatic Sea'),true);g.add('Mediterranean Sea');g.add('Tyrrhenian Sea');g.add('Atlantic Ocean');g.add('France');assert.equal(g.score().maximum,0,'Draft denominator does not leak');assert.equal(g.results().filter(r=>r.correct).length,4);assert.equal(g.results().filter(r=>r.duplicate).length,0);g.finish();assert.deepEqual(g.statistics(),{rounds:1,asked:11,correct:4,missed:7,incorrect:1});
const oldText=new core.BorderGame(catalog,{rounds:[{id:'IND',entries:['Bay of Bengal','golfe du Bengale'],done:true}]},undefined,waters);assert.equal(oldText.statistics().incorrect,2,'Legacy text alias errors remain distinct');
g.start('LKA');g.add('Indian Ocean');g.add('India');g.finish();assert.deepEqual(g.statistics(),{rounds:2,asked:13,correct:5,missed:8,incorrect:2});
const restored=new core.BorderGame(catalog,JSON.parse(JSON.stringify(g.serialize())),undefined,waters);assert.deepEqual(restored.statistics(),g.statistics());assert.throws(()=>restored.start('ITA'));
const old=new core.BorderGame(catalog,{rounds:[{id:'ITA',entries:['France'],done:true}],current:{id:'ITA',entries:['France'],done:true}},undefined,waters);assert.equal(old.score().maximum,6,'Previously asked land-only maximum is retained');assert.equal(old.score().points,1);assert.equal(old.targets().length,6);const oldWrong=new core.BorderGame(catalog,{rounds:[{id:'ITA',entries:['Adriatic Sea','Mediterranean Sea'],done:true}]},undefined,waters);assert.equal(oldWrong.statistics().incorrect,2,'Unknown water guesses retain the legacy wrong total');
const draft=new core.BorderGame(catalog,{current:{id:'ITA',entries:['France'],done:false}},undefined,waters);assert.equal(draft.targets().length,11,'Legacy unfinished draft receives the new question');
assert.equal(new core.BorderGame(catalog,{},undefined,waters).targetsFor('CHE').some(id=>id.startsWith('seas-')||id.startsWith('oceans-')),false,'Landlocked Switzerland has no coastal waters');
for(const c of restored.remaining()){restored.start(c.id);restored.finish();}assert.equal(restored.remaining().length,0);assert.equal(restored.rounds.length,200);
for(const f of waterFeatures){if(['Polygon','MultiPolygon'].includes(f.geometry.type)){for(const coordinates of f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)if(d3.geoArea({type:'Polygon',coordinates})>2*Math.PI)coordinates.forEach(r=>r.reverse());}const path=d3.geoPath(d3.geoEquirectangular())(f);assert.ok(path&&!/NaN|Infinity/.test(path),f.properties.name);}
// Turkey regression: both input orders accept independent seas, while aliases deduplicate.
for(const entries of [['Aegean Sea','Mediterranean Sea'],['Mediterranean Sea','Aegean Sea']]){
 const t=new core.BorderGame(catalog,{},undefined,waters);t.start('TUR');entries.forEach(x=>t.add(x));
 assert.deepEqual(t.results().map(r=>r.correct),[true,true]);assert.deepEqual(t.results().map(r=>r.duplicate),[false,false]);
 t.add('Sea of Marmara');t.add('Black Sea');t.add('Mer Égée');t.add('Atlantic Ocean');t.finish();
 assert.equal(t.targets().length,12);assert.deepEqual(t.statistics(),{rounds:1,asked:12,correct:4,missed:8,incorrect:1});assert.equal(t.results()[4].duplicate,true);
 const reloaded=new core.BorderGame(catalog,t.serialize(),undefined,waters);assert.deepEqual(reloaded.statistics(),t.statistics());
}
const grouped={id:'TUR',entries:['Aegean Sea','Mediterranean Sea'],targets:[...meta.countries.TUR.borders,'seas-mediterranean-sea','seas-black-sea'],coastal:true,done:true};
const migrated=new core.BorderGame(catalog,{rounds:[grouped],current:grouped,elapsedMs:1234},undefined,waters);
assert.equal(migrated.results().filter(r=>r.correct).length,2);assert.ok(!migrated.results().some(r=>r.id==='seas-sea-of-marmara'));assert.equal(migrated.statistics().asked,12);assert.equal(migrated.timer.elapsed(),1234);assert.equal(migrated.remaining().some(c=>c.id==='TUR'),false);
assert.deepEqual(new core.BorderGame(catalog,migrated.serialize(),undefined,waters).statistics(),migrated.statistics(),'Migration is idempotent');
console.log('Coastal checks passed: distinct feature scoring, Turkey input orders, true alias deduplication, saved coastal regrading, legacy land-only preservation, all 200 questions and finite geometry.');

// Neighbours exclude gulfs even if a source classifies them as seas.
for(const c of catalog)for(const id of g.targetsFor(c.id).filter(id=>!catalog.some(c=>c.id===id))){const w=waters.find(w=>w.id===id);assert.ok(['seas','oceans'].includes(w.category));assert.doesNotMatch(w.name,/gulf|bay|channel|strait/i);}
assert.ok(water.features.some(f=>f.properties.category==='gulfs'),'Water keeps its gulf collection');
const gulf=waters.find(w=>w.name==='Gulf of Mannar').id;
const previous={id:'LKA',entries:['Indian Ocean','Gulf of Mannar'],targets:['oceans-indian-ocean',gulf,'seas-laccadive-sea'],coastal:true,waterPolicy:2,done:true};
const revised=new core.BorderGame(catalog,{rounds:[previous],current:previous,elapsedMs:9876},undefined,waters);
assert.equal(revised.results()[1].retired,true);assert.equal(revised.statistics().incorrect,0);assert.equal(revised.score().maximum,2);assert.equal(revised.timer.elapsed(),9876);assert.equal(revised.remaining().some(c=>c.id==='LKA'),false);
assert.deepEqual(new core.BorderGame(catalog,JSON.parse(JSON.stringify(revised.serialize())),undefined,waters).statistics(),revised.statistics());
const newRound=new core.BorderGame(catalog,{},undefined,waters);newRound.start('LKA');newRound.add('Gulf of Mannar');assert.equal(newRound.results()[0].correct,false);assert.equal(newRound.results()[0].retired,false);
