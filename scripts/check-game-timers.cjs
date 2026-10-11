const assert=require('node:assert/strict'),{GameTimer,BorderGame,ShapeGame,CapitalGame,WaterGame}=require('../dist/game-core.js');
let time=10000;const now=()=>time;
const catalog=[{id:'A',name:'Alpha',aliases:['Alfa'],borders:['B'],capitals:[{name:'A City',aliases:['A City']}]},{id:'B',name:'Beta',aliases:[],borders:['A'],capitals:[{name:'B City',aliases:['B City']}]}];
const timer=new GameTimer({},now);assert.equal(timer.elapsed(),0);assert.equal(timer.startedAt,null);timer.start();time+=2500;assert.equal(timer.elapsed(),2500);timer.start();assert.equal(timer.elapsed(),2500);
const clock=new GameTimer(JSON.parse(JSON.stringify(timer.serialize())),now);time+=1000;assert.equal(clock.elapsed(),3500);clock.stop();time+=5000;assert.equal(clock.elapsed(),3500);clock.start();time+=1000;assert.equal(clock.elapsed(),4500);assert.equal(new GameTimer({elapsedMs:-10,startedAt:'bad'},now).elapsed(),0);
for(const Model of [BorderGame,ShapeGame,CapitalGame,WaterGame]){
 const g=new Model(catalog,{},now);if(Model===BorderGame||Model===ShapeGame)g.start('A');else g.select('A');
 time+=1000;assert.equal(g.timer.elapsed(),0,Model.name+' selection does not start clock');
 if(Model===BorderGame){g.add('Beta');g.finish();}else if(Model===ShapeGame)g.submit('Alpha');else g.check(Model===CapitalGame?'A City':'Alpha');
 assert.notEqual(g.timer.startedAt,null);time+=2000;assert.equal(g.timer.elapsed(),2000);
 const restored=new Model(catalog,JSON.parse(JSON.stringify(g.serialize())),now);time+=1000;assert.equal(restored.timer.elapsed(),3000,Model.name+' reload carries running time');
 if(Model===BorderGame){restored.start('B');restored.finish();}else if(Model===ShapeGame){restored.start('B');restored.submit('not Beta');}else{restored.select('B');restored.reveal();}
 assert.equal(restored.timer.startedAt,null,Model.name+' full completion stops clock');const end=restored.timer.elapsed();time+=5000;assert.equal(restored.timer.elapsed(),end);
 if(Model===CapitalGame||Model===WaterGame){assert.equal(restored.unguess(),true);time+=1000;assert.equal(restored.timer.elapsed(),end+1000,Model.name+' retry resumes');}
 const reset=new Model(catalog,{},now);assert.equal(reset.timer.elapsed(),0);assert.equal(reset.timer.startedAt,null);
}
const water=new WaterGame(catalog,{},now);water.select('A');assert.equal(water.check(''),null);assert.equal(water.timer.startedAt,null);water.check('wrong');water.check('wrong again');assert.equal(water.wrong.size,1);water.check('Alfa');assert.equal(water.wrong.size,1,'Correct retry keeps wrong history');water.unguess();water.reveal();assert.equal(water.wrong.size,1,'Reveal same feature counts once');water.select('B');water.reveal();assert.equal(water.wrong.size,2);assert.equal(water.timer.startedAt,null);
const saved=JSON.parse(JSON.stringify(water.serialize())),restored=new WaterGame(catalog,saved,now);assert.deepEqual([...restored.wrong],[...water.wrong]);assert.equal(restored.timer.elapsed(),water.timer.elapsed());
const old=new WaterGame(catalog,{answers:{A:'revealed',B:'correct'},wrong:['bogus']},now);assert.deepEqual([...old.wrong],['A'],'Legacy revealed answers migrate to wrong history');assert.equal(old.timer.elapsed(),0);
console.log('Game timer checks passed: independent clocks, first answer/proposal/uncover, no selection/blank start, reload continuity, full completion stop, retry resume, reset, and distinct persistent water wrong/uncover history with migration.');
