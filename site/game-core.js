(function(root){
 'use strict';
 const normalize=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss').replace(/ø/g,'o').replace(/ł/g,'l').replace(/đ/g,'d').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/&/g,'and').replace(/[^a-z0-9]/g,'');
 class GameTimer{
  constructor(snapshot={},now=()=>Date.now()){this.now=now;this.elapsedMs=Number.isFinite(snapshot?.elapsedMs)?Math.max(0,snapshot.elapsedMs):0;this.startedAt=Number.isFinite(snapshot?.startedAt)&&snapshot.startedAt>=0?snapshot.startedAt:null;}
  start(){if(this.startedAt===null)this.startedAt=this.now();}
  elapsed(){return this.elapsedMs+(this.startedAt===null?0:Math.max(0,this.now()-this.startedAt));}
  stop(){this.elapsedMs=this.elapsed();this.startedAt=null;}
  serialize(){return {elapsedMs:this.elapsedMs,startedAt:this.startedAt};}
 }
 function makeCatalog(features,metadata){
  return features.map(feature=>({...feature.properties,...metadata.countries[feature.properties.id]}));
 }
 const isNeighbourWater=water=>['seas','oceans'].includes(water.category)&&!(/\b(gulf|bay|channel|strait)\b/i).test(water.name);
 const answerIndexes=new WeakMap(),emptyWaters=[];
 function answerIndex(catalog,waters){
  let variants=answerIndexes.get(catalog);if(!variants){variants=new WeakMap();answerIndexes.set(catalog,variants);}
  if(!variants.has(waters)){const aliases=new Map();for(const answer of [...catalog,...waters])for(const alias of [answer.name,...answer.aliases]){const key=normalize(alias);if(!aliases.has(key))aliases.set(key,answer);}variants.set(waters,aliases);}
  return variants.get(waters);
 }
 function judgeBorders(country,entries,catalog,waters=emptyWaters,targets=country.borders){
  const used=new Set(),answers=answerIndex(catalog,waters);
  return entries.map(text=>{
   const value=normalize(text),match=answers.get(value);
   // Only alternate names of the same feature are aliases. Geographic containment
   // (Aegean within Mediterranean, for example) must never merge answers.
   const id=match?.id||null,mapId=id,duplicate=id?used.has(id):false;
   const correct=!!id&&targets.includes(id)&&!duplicate;
   if(id)used.add(id);
   return {text,id,mapId,correct,duplicate,name:match?.name||text};
  });
 }
 class BorderGame{
  constructor(catalog,snapshot={},now=()=>Date.now(),waters=[]){
   this.timer=new GameTimer(snapshot,now);
   this.catalog=catalog;this.waters=waters;this.rounds=[];this.current=null;
   for(const round of Array.isArray(snapshot.rounds)?snapshot.rounds:[]){
    if(this.country(round.id)&&Array.isArray(round.entries))this.rounds.push({id:round.id,entries:round.entries.filter(x=>typeof x==='string'),targets:this.cleanTargets(round.targets,this.country(round.id).borders),coastal:round.coastal??(Array.isArray(round.targets)&&waters.length>0),waterPolicy:round.waterPolicy,retiredTargets:Array.isArray(round.retiredTargets)?round.retiredTargets:[],done:true});
   }
   const current=snapshot.current;
   if(current&&this.country(current.id)&&Array.isArray(current.entries))this.current=this.targetsFor(current.id).length?{id:current.id,entries:current.entries.filter(x=>typeof x==='string'),targets:this.cleanTargets(current.targets,current.done?this.country(current.id).borders:this.targetsFor(current.id)),coastal:current.coastal??((!current.done||Array.isArray(current.targets))&&waters.length>0),waterPolicy:current.waterPolicy,retiredTargets:Array.isArray(current.retiredTargets)?current.retiredTargets:[],done:!!current.done}:null;
   if(this.current&&!this.current.done&&this.rounds.some(r=>r.id===this.current.id))this.current=null;
   // Rejudge pre-fix coastal rounds from the original entries, never from their
   // former grouped outcomes. Keep land-only historical rounds unchanged.
   for(const round of [...this.rounds,...(this.current?[this.current]:[])])if(round.coastal&&round.waterPolicy!==3){const targets=this.targetsFor(round.id);round.retiredTargets=[...new Set([...round.retiredTargets,...round.targets.filter(id=>!targets.includes(id)&&this.waters.some(w=>w.id===id&&!isNeighbourWater(w)))])];round.targets=targets;round.waterPolicy=3;}
  }
  country(id){return this.catalog.find(c=>c.id===id);}
  cleanTargets(ids,fallback){return [...new Set((Array.isArray(ids)?ids:fallback).filter(id=>this.catalog.some(c=>c.id===id)||this.waters.some(w=>w.id===id)))];}
  targetsFor(id){const c=this.country(id);return c?[...c.borders,...(c.coastalWaters||[]).filter(id=>this.waters.some(w=>w.id===id&&isNeighbourWater(w)))]:[];}
  targets(round=this.current){return round?.targets||this.country(round?.id)?.borders||[];}
  answer(id){return this.country(id)||this.waters.find(w=>w.id===id);}
  remaining(candidates=this.catalog){const completed=new Set(this.rounds.map(r=>r.id));return candidates.filter(c=>this.targetsFor(c.id).length&&!completed.has(c.id));}
  start(id){if(!this.country(id))throw new Error('Unknown country');if(!this.targetsFor(id).length)throw new Error('Choose a country with neighbours');if(this.rounds.some(r=>r.id===id))throw new Error('Country already completed');this.current={id,entries:[],targets:this.targetsFor(id),coastal:this.waters.length>0,waterPolicy:3,retiredTargets:[],done:false};return this.current;}
  add(text){
   text=String(text).trim();
   if(!this.current||this.current.done||!normalize(text))return false;
   if(this.current.entries.some(entry=>normalize(entry)===normalize(text)))return false;
   this.timer.start();this.current.entries.push(text);return true;
  }
  remove(index){if(this.current&&!this.current.done)this.current.entries.splice(index,1);}
  results(round=this.current){return round?judgeBorders(this.country(round.id),round.entries,this.catalog,round.coastal===false?emptyWaters:this.waters,this.targets(round)).map(result=>({...result,retired:(round.retiredTargets||[]).includes(result.id)})):[];}
  finish(){
   if(!this.current||this.current.done)return false;
   this.timer.start();this.current.done=true;this.rounds.push({...this.current,entries:[...this.current.entries]});if(!this.remaining().length)this.timer.stop();return true;
  }
  score(candidates=this.catalog){
   const ids=new Set(candidates.map(c=>c.id)),rounds=this.rounds.filter(r=>ids.has(r.id));let points=0,maximum=0;
   for(const round of rounds){points+=this.results(round).filter(r=>r.correct).length;maximum+=this.targets(round).length;}
   return {points,maximum,rounds:rounds.length};
  }
  statistics(candidates=this.catalog){const ids=new Set(candidates.map(c=>c.id)),{points:correct,maximum:asked,rounds}=this.score(candidates);const incorrect=this.rounds.filter(r=>ids.has(r.id)).reduce((sum,round)=>sum+this.results(round).filter(r=>!r.correct&&!r.duplicate&&!r.retired).length,0);return {rounds,asked,correct,missed:asked-correct,incorrect};}
  serialize(){return {rounds:this.rounds,current:this.current,...this.timer.serialize()};}
 }
 class ShapeGame{
  constructor(catalog,snapshot={},now=()=>Date.now()){
   this.timer=new GameTimer(snapshot,now);
   this.catalog=catalog;this.rounds=[];this.current=null;
   const used=new Set();
   for(const r of Array.isArray(snapshot.rounds)?snapshot.rounds:[])if(this.country(r.id)&&typeof r.answer==='string'&&!used.has(r.id)){used.add(r.id);this.rounds.push({...this.judge(r.id,r.answer),done:true});}
   const r=snapshot.current;
   if(r&&this.country(r.id)&&(!used.has(r.id)||r.done))this.current=r.done?{...this.judge(r.id,String(r.answer||'')),done:true}:{id:r.id,done:false};
  }
  country(id){return this.catalog.find(c=>c.id===id);}
  judge(id,answer){const c=this.country(id);return {id,answer,correct:[c.name,...c.aliases].some(a=>normalize(a)===normalize(answer))};}
  remaining(candidates=this.catalog){const used=new Set(this.rounds.map(r=>r.id));return candidates.filter(c=>!used.has(c.id));}
  start(id){if(!this.country(id)||!this.remaining().some(c=>c.id===id))throw new Error('Country unavailable');this.current={id,done:false};}
  submit(answer){if(!this.current||this.current.done||!normalize(answer))return null;this.timer.start();this.current={...this.judge(this.current.id,String(answer).trim()),done:true};this.rounds.push({...this.current});if(!this.remaining().length)this.timer.stop();return this.current.correct;}
  score(candidates=this.catalog){const ids=new Set(candidates.map(c=>c.id)),rounds=this.rounds.filter(r=>ids.has(r.id));return {correct:rounds.filter(r=>r.correct).length,rounds:rounds.length};}
  serialize(){return {rounds:this.rounds,current:this.current,...this.timer.serialize()};}
 }
 class WaterGame{
  constructor(catalog,snapshot={},now=()=>Date.now()){
   this.timer=new GameTimer(snapshot,now);
   this.catalog=catalog;this.answers={};
   for(const [id,value] of Object.entries(snapshot.answers||{}))if(this.country(id)&&['correct','revealed'].includes(value))this.answers[id]=value;
   this.selected=this.country(snapshot.selected)?snapshot.selected:null;
   this.wrong=new Set((Array.isArray(snapshot.wrong)?snapshot.wrong:[]).filter(id=>this.country(id)));for(const [id,value] of Object.entries(this.answers))if(value==='revealed')this.wrong.add(id);
  }
  country(id){return this.catalog.find(c=>c.id===id);}
  select(id){if(!this.country(id))throw new Error('Unknown water feature');this.selected=id;}
  check(text){const c=this.country(this.selected),value=normalize(text);if(!c||this.answers[c.id]||!value)return null;this.timer.start();const correct=[c.name,...c.aliases].some(a=>normalize(a)===value);if(correct)this.answers[c.id]='correct';else this.wrong.add(c.id);if(!this.remaining().length)this.timer.stop();return correct;}
  reveal(){if(this.selected&&!this.answers[this.selected]){this.timer.start();this.answers[this.selected]='revealed';this.wrong.add(this.selected);if(!this.remaining().length)this.timer.stop();}}
  unguess(){if(!this.answers[this.selected])return false;delete this.answers[this.selected];this.timer.start();return true;}
  remaining(candidates=this.catalog){return candidates.filter(c=>!this.answers[c.id]);}
  score(candidates=this.catalog){return {correct:candidates.filter(c=>this.answers[c.id]==='correct').length,completed:candidates.filter(c=>this.answers[c.id]).length,total:candidates.length};}
  serialize(){return {answers:this.answers,selected:this.selected,wrong:[...this.wrong],...this.timer.serialize()};}
 }
 class CountryFromCapitalGame extends WaterGame{
  constructor(countries,snapshot={},now=()=>Date.now()){
   const prompts=countries.flatMap(c=>c.capitals.map((cap,index)=>({id:cap.id||c.id+':'+index,countryId:c.id,capitalName:cap.promptName||cap.name,name:c.name,aliases:c.aliases,note:c.note||''})));
   super(prompts,snapshot,now);
  }
 }
 class CapitalGame{
  constructor(catalog,snapshot={},now=()=>Date.now()){
   this.timer=new GameTimer(snapshot,now);
   this.catalog=catalog;this.answers={};this.guesses={};this.lastCheck=null;this.wrong=new Set((Array.isArray(snapshot.wrong)?snapshot.wrong:[]).filter(id=>catalog.some(c=>c.id===id)));
   // Keep existing completions; partial sets contain canonical capital names, not aliases.
   for(const [id,answer] of Object.entries(snapshot.answers||{}))if(catalog.some(c=>c.id===id)&&['correct','revealed'].includes(answer))this.answers[id]=answer;
   for(const country of catalog){
    const saved=snapshot.guesses?.[country.id];
    if(Array.isArray(saved)){const names=[...new Set(saved.filter(name=>country.capitals.some(cap=>cap.name===name)))];if(names.length)this.guesses[country.id]=names;if(names.length===country.capitals.length&&!this.answers[country.id])this.answers[country.id]='correct';}
   }
   for(const [id,value] of Object.entries(this.answers))if(value==='revealed')this.wrong.add(id);
   this.selected=catalog.some(c=>c.id===snapshot.selected)?snapshot.selected:null;
  }
  select(id){if(!this.catalog.some(c=>c.id===id))throw new Error('Unknown country');this.selected=id;this.lastCheck=null;}
  found(id=this.selected){return this.catalog.find(c=>c.id===id)?.capitals.filter(cap=>(this.guesses[id]||[]).includes(cap.name))||[];}
  check(text){
   this.lastCheck=null;const country=this.catalog.find(c=>c.id===this.selected);
   if(!country||this.answers[country.id]||!normalize(text))return null;
   const capital=country.capitals.find(cap=>[cap.name,...cap.aliases].some(a=>normalize(a)===normalize(text)));
   if(capital&&(this.guesses[country.id]||[]).includes(capital.name)){this.lastCheck={duplicate:true,name:capital.name};return null;}
   this.timer.start();
   if(!capital){this.wrong.add(country.id);return false;}
   (this.guesses[country.id]||= []).push(capital.name);this.lastCheck={name:capital.name};
   if(this.found().length===country.capitals.length)this.answers[country.id]='correct';
   if(Object.keys(this.answers).length===this.catalog.length)this.timer.stop();return true;
  }
  reveal(){if(this.selected&&!this.answers[this.selected]){this.timer.start();this.answers[this.selected]='revealed';this.wrong.add(this.selected);if(Object.keys(this.answers).length===this.catalog.length)this.timer.stop();}}
  unguess(){if(!this.answers[this.selected])return false;delete this.answers[this.selected];delete this.guesses[this.selected];this.lastCheck=null;this.timer.start();return true;}
  serialize(){return {answers:this.answers,guesses:this.guesses,wrong:[...this.wrong],selected:this.selected,...this.timer.serialize()};}
 }
 const validPoint=point=>Array.isArray(point)&&point.length===2&&point.every(Number.isFinite)&&Math.abs(point[0])<=180&&Math.abs(point[1])<=90;
 function distanceKm(a,b){const radians=Math.PI/180,lat=(b[1]-a[1])*radians,lon=(b[0]-a[0])*radians,h=Math.sin(lat/2)**2+Math.cos(a[1]*radians)*Math.cos(b[1]*radians)*Math.sin(lon/2)**2;return 6371.0088*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));}
 class PlacementGame{
  constructor(catalog,snapshot={},now=()=>Date.now()){
   this.catalog=catalog;this.timer=new GameTimer(snapshot,now);this.rounds=[];this.current=null;
   for(const r of Array.isArray(snapshot.rounds)?snapshot.rounds:[])if(this.target(r.id)&&validPoint(r.guess)&&!this.rounds.some(done=>done.id===r.id))this.rounds.push({id:r.id,guess:[...r.guess],distance:distanceKm(r.guess,this.target(r.id).point)});
   const current=snapshot.current;if(current&&this.target(current.id)){const done=this.rounds.find(r=>r.id===current.id);this.current=done?{...done,done:true}:{id:current.id,guess:validPoint(current.guess)?[...current.guess]:null,done:false};}
   if(!this.remaining().length)this.timer.stop();
  }
  target(id){return this.catalog.find(c=>c.id===id);}
  remaining(candidates=this.catalog){const ids=new Set(this.rounds.map(r=>r.id));return candidates.filter(c=>!ids.has(c.id));}
  next(candidates=this.catalog,pick=length=>Math.floor(Math.random()*length)){
   let left=this.remaining(candidates);if(left.length>1)left=left.filter(c=>c.id!==this.current?.id);
   this.current=left.length?{id:left[pick(left.length)%left.length].id,guess:null,done:false}:null;return this.current;
  }
  place(point){if(!this.current||this.current.done||!validPoint(point))return false;this.current.guess=[...point];return true;}
  submit(){if(!this.current||this.current.done||!validPoint(this.current.guess))return null;this.timer.start();const round={id:this.current.id,guess:[...this.current.guess],distance:distanceKm(this.current.guess,this.target(this.current.id).point)};this.rounds.push(round);this.current={...round,done:true};if(!this.remaining().length)this.timer.stop();return round.distance;}
  score(candidates=this.catalog){const ids=new Set(candidates.map(c=>c.id)),rounds=this.rounds.filter(r=>ids.has(r.id)),total=rounds.reduce((sum,r)=>sum+r.distance,0);return {total,average:rounds.length?total/rounds.length:0,rounds:rounds.length};}
  serialize(){return {rounds:this.rounds,current:this.current,...this.timer.serialize()};}
 }
 class SelfCheckGame{
  constructor(catalog,snapshot={},now=()=>Date.now()){
   this.catalog=catalog;this.answers={};this.timer=new GameTimer(snapshot,now);
   for(const [id,value] of Object.entries(snapshot.answers||{}))if(this.country(id)&&['yes','no'].includes(value))this.answers[id]=value;
   this.selected=this.country(snapshot.selected)?snapshot.selected:null;
  }
  country(id){return this.catalog.find(c=>c.id===id);}
  remaining(candidates=this.catalog){return candidates.filter(c=>!this.answers[c.id]);}
  next(candidates=this.catalog,pickIndex=length=>Math.floor(Math.random()*length)){
   let remaining=this.remaining(candidates);if(remaining.length>1)remaining=remaining.filter(c=>c.id!==this.selected);
   this.selected=remaining.length?remaining[pickIndex(remaining.length)%remaining.length].id:null;return this.country(this.selected);
  }
  rate(known){if(typeof known!=='boolean'||!this.country(this.selected)||this.answers[this.selected])return false;this.timer.start();this.answers[this.selected]=known?'yes':'no';if(!this.remaining().length)this.timer.stop();return true;}
  revise(){if(!this.answers[this.selected])return false;this.answers[this.selected]=this.answers[this.selected]==='yes'?'no':'yes';return true;}
  score(candidates=this.catalog){const known=candidates.filter(c=>this.answers[c.id]==='yes').length,unknown=candidates.filter(c=>this.answers[c.id]==='no').length;return {known,unknown,reviewed:known+unknown,total:candidates.length};}
  serialize(){return {answers:this.answers,selected:this.selected,...this.timer.serialize()};}
 }
 const api={normalize,makeCatalog,judgeBorders,BorderGame,CapitalGame,ShapeGame,WaterGame,GameTimer,SelfCheckGame,PlacementGame,distanceKm,CountryFromCapitalGame};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeominatorGames=api;
})(typeof globalThis==='object'?globalThis:this);
