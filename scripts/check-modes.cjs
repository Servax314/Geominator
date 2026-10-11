const assert=require('node:assert/strict');
const fs=require('node:fs');
const {normalize,makeCatalog,BorderGame,CapitalGame}=require('../dist/game-core.js');
const world=require('../dist/countries.json'),data=require('../dist/mode-data.json'),categories=require('../dist/categories.js');
const catalog=makeCatalog(world.countries,data),byId=new Map(catalog.map(c=>[c.id,c]));
assert.equal(catalog.length,200);
for(const c of catalog){
 assert.ok(Array.isArray(c.borders));assert.equal(new Set(c.borders).size,c.borders.length);
 for(const id of c.borders){assert.ok(byId.has(id),id);assert.notEqual(id,c.id);assert.ok(byId.get(id).borders.includes(c.id),`${c.id}/${id} must be symmetric`);}
 assert.ok(c.capitals.length,`${c.id} must have a capital`);
 for(const capital of c.capitals){assert.ok(capital.point.every(Number.isFinite));assert.ok(Math.abs(capital.point[0])<=180&&Math.abs(capital.point[1])<=90);assert.ok(capital.aliases.includes(capital.name));}
}
assert.deepEqual(catalog.filter(c=>!c.borders.length).map(c=>c.id).sort(),categories.find(c=>c.id==='islands').countryIds.slice().sort(),'Border policy must agree with the existing Islands category');
for(const [a,b] of [['CAN','DNK'],['GBR','CYP'],['GBR','ESP'],['FRA','BRA'],['FRA','SUR'],['FRA','NLD']])assert.ok(byId.get(a).borders.includes(b));
const borders=new BorderGame(catalog);
borders.start('FRA');borders.add('Spain');borders.start('DEU');assert.equal(borders.current.entries.length,0,'Random replacement clears drafts');assert.equal(borders.score().rounds,0,'Replacement does not score drafts');
for(const name of ['France','Germany','Narnia','France','French Republic','Poland'])borders.add(name);
assert.equal(borders.current.entries.length,5,'Identical entries are rejected');
assert.equal(borders.results().filter(r=>r.correct).length,2,'Aliases never add duplicate points');
assert.equal(borders.results().filter(r=>r.duplicate).length,1);
assert.deepEqual(borders.score(),{points:0,maximum:0,rounds:0},'Open rounds do not enter completed totals');
borders.finish();assert.equal(borders.score().points,2);assert.equal(borders.score().maximum,9);
assert.equal(borders.finish(),false);assert.equal(borders.add('Austria'),false);assert.equal(borders.score().maximum,9,'Double submission cannot inflate the score');
assert.throws(()=>borders.start('JPN'),/land neighbours/,'Islands cannot become border questions');
borders.start('PRT');borders.add('Spain');borders.finish();assert.deepEqual(borders.score(),{points:3,maximum:10,rounds:2});
borders.start('ITA');borders.add('Austria');borders.add('Brazil');borders.remove(1);assert.equal(borders.current.entries.length,1);
const restored=new BorderGame(catalog,JSON.parse(JSON.stringify(borders.serialize())));assert.deepEqual(restored.serialize(),borders.serialize());assert.deepEqual(restored.score(),borders.score());
restored.add('San Marino');restored.add('Vatican');restored.finish();assert.equal(restored.score().points,6,'Microstate aliases must count');
const every=new BorderGame(catalog);
for(const c of catalog.filter(c=>c.borders.length)){every.start(c.id);for(const id of c.borders)every.add(byId.get(id).name);every.finish();}
assert.equal(every.score().points,every.score().maximum,'All canonical neighbour names accepted');
assert.equal(every.score().rounds,159);
const capitals=new CapitalGame(catalog);
capitals.select('FRA');assert.equal(capitals.check('Lyon'),false);assert.equal(capitals.check('Paris'),true);assert.equal(capitals.check('Paris'),null,'No duplicate capital points');
capitals.select('BRA');assert.equal(capitals.check('Brasilia'),true,'English alphabet input accepts accents omitted');
capitals.select('USA');assert.equal(capitals.check('Washington'),true);
capitals.select('ZAF');assert.equal(capitals.check('Cape Town'),true);
capitals.select('LKA');assert.equal(capitals.check('Sri Jayewardenepura Kotte'),true);
capitals.select('GNQ');assert.equal(capitals.check('Malabo'),false);assert.equal(capitals.check('Ciudad de la Paz'),true);
capitals.select('GBR');capitals.reveal();assert.equal(capitals.check('London'),null);assert.equal(capitals.answers.GBR,'revealed');
assert.deepEqual(new CapitalGame(catalog,JSON.parse(JSON.stringify(capitals.serialize()))).serialize(),capitals.serialize());
for(const c of catalog)for(const cap of c.capitals)for(const alias of cap.aliases){const game=new CapitalGame(catalog);game.select(c.id);assert.equal(game.check(normalize(alias)),true,`${c.id}: ${alias}`);}
const html=fs.readFileSync(require.resolve('../dist/index.html'),'utf8');assert.match(html,/id="border-map-card"[^>]*hidden/);assert.match(html,/id="border-correction"[^>]*hidden/);
console.log('Modes checks passed: all 200 catalogs, symmetric borders, category consistency, duplicate-safe scoring, dynamic totals, islands, idempotent submission, save/restore, all capital aliases and separate completion.');

assert.deepEqual(byId.get('LKA').borders,[],'Sri Lanka has no land neighbours');
assert.equal(byId.get('IND').borders.includes('LKA'),false,'India–Sri Lanka is a maritime boundary');
assert.ok(categories.find(c=>c.id==='islands').countryIds.includes('LKA'));
assert.throws(()=>new BorderGame(catalog).start('LKA'),/land neighbours/);
const migratedSriLanka=new BorderGame(catalog,{current:{id:'LKA',entries:['India'],done:false}});
assert.equal(migratedSriLanka.current,null,'An old Sri Lankan question is cleared on restore');
const indianRound=new BorderGame(catalog);indianRound.start('IND');indianRound.add('Sri Lanka');assert.equal(indianRound.results()[0].correct,false);indianRound.finish();assert.equal(indianRound.score().maximum,6);
console.log('Sri Lanka regression passed: maritime-only boundary, reciprocal removal, island classification, border-game exclusion and saved-question migration.');

const ledger=new BorderGame(catalog);
ledger.start('DEU');for(const name of ['France','French Republic','Poland','Brazil','Atlantis'])ledger.add(name);
assert.deepEqual(ledger.statistics(),{rounds:0,asked:0,correct:0,missed:0,incorrect:0},'Draft totals remain hidden');
ledger.finish();assert.deepEqual(ledger.statistics(),{rounds:1,asked:9,correct:2,missed:7,incorrect:2});
assert.throws(()=>ledger.start('DEU'),/already completed/);
assert.equal(ledger.remaining().some(c=>c.id==='DEU'),false);
assert.deepEqual(ledger.remaining([byId.get('DEU')]),[],'Completed filtered scope stays empty');
const restoredLedger=new BorderGame(catalog,JSON.parse(JSON.stringify(ledger.serialize())));
assert.deepEqual(restoredLedger.statistics(),ledger.statistics());assert.equal(restoredLedger.remaining().some(c=>c.id==='DEU'),false,'Completion survives reload');
ledger.start('PRT');ledger.add('Spain');ledger.finish();assert.deepEqual(ledger.statistics(),{rounds:2,asked:10,correct:3,missed:7,incorrect:2});
const loop=new BorderGame(catalog),seen=new Set();while(loop.remaining().length){const c=loop.remaining()[0];assert.equal(seen.has(c.id),false);seen.add(c.id);loop.start(c.id);loop.finish();}assert.equal(seen.size,159);assert.deepEqual(loop.remaining(),[]);
const legacyDraft=new BorderGame(catalog,{rounds:[{id:'DEU',entries:['France']}],current:{id:'DEU',entries:[],done:false}});assert.equal(legacyDraft.current,null,'A legacy repeated draft cannot replay a completed country');
console.log('Border completion and statistics passed: no repeats through all 159 questions, filter exhaustion, reload, migration, and distinct correct/missed/incorrect totals.');

// Country shapes count one submitted answer per round, preserve aliases and exhaust the pool.
{
 const {ShapeGame}=require('../dist/game-core.js');
 const shapes=new ShapeGame(catalog);shapes.start('FRA');shapes.start('DEU');assert.deepEqual(shapes.score(),{correct:0,rounds:0});
 assert.equal(shapes.submit('Germany'),true);assert.equal(shapes.submit('Germany'),null);assert.deepEqual(shapes.score(),{correct:1,rounds:1});
 shapes.start('FRA');assert.equal(shapes.submit('Brazil'),false);assert.deepEqual(shapes.score(),{correct:1,rounds:2});
 const restored=new ShapeGame(catalog,JSON.parse(JSON.stringify(shapes.serialize())));assert.deepEqual(restored.score(),shapes.score());assert.throws(()=>restored.start('FRA'));
 for(const c of restored.remaining()){restored.start(c.id);assert.equal(restored.submit(c.aliases.find(a=>normalize(a))||c.name),true);}
 assert.equal(restored.remaining().length,0);assert.equal(restored.score().rounds,200);assert.equal(restored.score().correct,199);
 console.log('Shape lifecycle passed: draft skips, aliases, single submission, correct/rounds, restoration and full 200-country no-repeat pool.');
}
