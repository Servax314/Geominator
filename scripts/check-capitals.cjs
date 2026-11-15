const assert=require('node:assert/strict'),{CapitalGame,makeCatalog}=require('../site/game-core.js');
const catalog=makeCatalog(require('../site/countries.json').countries,require('../site/mode-data.json'));
const multiple=catalog.filter(c=>c.capitals.length>1);
function permutations(items){return items.length?items.flatMap((item,i)=>permutations(items.filter((_,j)=>j!==i)).map(rest=>[item,...rest])):[[]];}
for(const c of multiple)for(const order of permutations(c.capitals)){
 let clock=1000,g=new CapitalGame(catalog,{},()=>clock);g.select(c.id);
 assert.equal(g.check(''),null);assert.equal(g.timer.startedAt,null);assert.equal(g.check('Not a capital'),false);assert.equal(g.found().length,0);
 for(const [i,cap]of order.entries()){
  assert.equal(g.check(cap.aliases.at(-1)),true,c.id+' '+cap.name);assert.equal(g.found().length,i+1);
  assert.equal(g.answers[c.id],i===order.length-1?'correct':undefined,'Completion requires the whole set');
  if(i<order.length-1){const saved=g.serialize();assert.equal(g.check(cap.name),null);assert.equal(g.lastCheck.duplicate,true);assert.deepEqual(g.serialize(),saved,'Aliases cannot advance progress');g.select('FRA');g.select(c.id);assert.equal(g.found().length,i+1);g=new CapitalGame(catalog,JSON.parse(JSON.stringify(g.serialize())),()=>clock);assert.equal(g.found().length,i+1);}
 }
 assert.equal(g.answers[c.id],'correct');assert.equal(g.check(order[0].name),null);assert.equal(g.unguess(),true);assert.deepEqual(g.found(),[]);assert.equal(g.answers[c.id],undefined);
 g.check(order[0].name);g.reveal();assert.equal(g.answers[c.id],'revealed','Partial uncover gives no country point');assert.equal(g.check(order[1].name),null);g.unguess();assert.equal(g.found().length,0);
}
const zaf=catalog.find(c=>c.id==='ZAF');let now=10;const last=new CapitalGame([zaf],{},()=>now);last.select('ZAF');last.check('Cape Town');now=30;assert.equal(last.timer.elapsed(),20);last.check('Pretoria');assert.equal(last.timer.startedAt,10);last.check('Bloemfontein');assert.equal(last.timer.startedAt,null);now=60;assert.equal(last.timer.elapsed(),20);
const legacy=new CapitalGame(catalog,{answers:{ZAF:'correct',BOL:'revealed'},selected:'ZAF',elapsedMs:42});assert.equal(legacy.answers.ZAF,'correct');assert.equal(legacy.answers.BOL,'revealed');assert.equal(legacy.timer.elapsed(),42);legacy.unguess();legacy.check('Pretoria');assert.equal(legacy.answers.ZAF,undefined,'Retried legacy completion uses the full-set rule');
const dirty=new CapitalGame(catalog,{guesses:{ZAF:['Pretoria','Pretoria','Unknown'],FRA:'Paris'}});assert.equal(dirty.found('ZAF').length,1);assert.equal(dirty.found('FRA').length,0);
console.log('Capitals checks passed: all permutations of all five multi-capital countries, aliases, duplicates, wrong/blank retries, partial persistence, country switching, completion, reveal, retry, legacy progress and timer completion.');
{
 const g=new CapitalGame(catalog);g.select('FRA');g.check('zzwrong');g.check('Paris');assert.deepEqual([...g.wrong],['FRA']);
 const saved=g.serialize();assert.doesNotMatch(JSON.stringify(saved),/zzwrong/);const restored=new CapitalGame(catalog,saved);assert.ok(restored.wrong.has('FRA'));restored.unguess();assert.ok(restored.wrong.has('FRA'));
 const legacy=new CapitalGame(catalog,{answers:{FRA:'revealed'}});assert.ok(legacy.wrong.has('FRA'));
 console.log('Capital failures passed: unique IDs persist after correction/reload/retry, uncovered legacy items recovered, submitted wrong text not stored.');
}
