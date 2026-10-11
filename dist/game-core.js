(function(root){
 'use strict';
 const normalize=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss').replace(/ø/g,'o').replace(/ł/g,'l').replace(/đ/g,'d').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/&/g,'and').replace(/[^a-z0-9]/g,'');
 function makeCatalog(features,metadata){
  return features.map(feature=>({...feature.properties,...metadata.countries[feature.properties.id]}));
 }
 function judgeBorders(country,entries,catalog){
  const used=new Set();
  return entries.map(text=>{
   const value=normalize(text),match=catalog.find(c=>[c.name,...c.aliases].some(a=>normalize(a)===value));
   const id=match?.id||null,duplicate=id?used.has(id):false;
   const correct=!!id&&country.borders.includes(id)&&!duplicate;
   if(id)used.add(id);
   return {text,id,correct,duplicate,name:match?.name||text};
  });
 }
 class BorderGame{
  constructor(catalog,snapshot={}){
   this.catalog=catalog;this.rounds=[];this.current=null;
   for(const round of Array.isArray(snapshot.rounds)?snapshot.rounds:[]){
    if(this.country(round.id)&&Array.isArray(round.entries))this.rounds.push({id:round.id,entries:round.entries.filter(x=>typeof x==='string'),done:true});
   }
   const current=snapshot.current;
   if(current&&this.country(current.id)&&Array.isArray(current.entries))this.current=this.country(current.id).borders.length?{id:current.id,entries:current.entries.filter(x=>typeof x==='string'),done:!!current.done}:null;
   if(this.current&&!this.current.done&&this.rounds.some(r=>r.id===this.current.id))this.current=null;
  }
  country(id){return this.catalog.find(c=>c.id===id);}
  remaining(candidates=this.catalog){const completed=new Set(this.rounds.map(r=>r.id));return candidates.filter(c=>c.borders.length&&!completed.has(c.id));}
  start(id){if(!this.country(id))throw new Error('Unknown country');if(!this.country(id).borders.length)throw new Error('Choose a country with land neighbours');if(this.rounds.some(r=>r.id===id))throw new Error('Country already completed');this.current={id,entries:[],done:false};return this.current;}
  add(text){
   text=String(text).trim();
   if(!this.current||this.current.done||!normalize(text))return false;
   if(this.current.entries.some(entry=>normalize(entry)===normalize(text)))return false;
   this.current.entries.push(text);return true;
  }
  remove(index){if(this.current&&!this.current.done)this.current.entries.splice(index,1);}
  results(round=this.current){return round?judgeBorders(this.country(round.id),round.entries,this.catalog):[];}
  finish(){
   if(!this.current||this.current.done)return false;
   this.current.done=true;this.rounds.push({...this.current,entries:[...this.current.entries]});return true;
  }
  score(){
   let points=0,maximum=0;
   for(const round of this.rounds){points+=this.results(round).filter(r=>r.correct).length;maximum+=this.country(round.id).borders.length;}
   return {points,maximum,rounds:this.rounds.length};
  }
  statistics(){const {points:correct,maximum:asked,rounds}=this.score();const incorrect=this.rounds.reduce((sum,round)=>sum+this.results(round).filter(r=>!r.correct&&!r.duplicate).length,0);return {rounds,asked,correct,missed:asked-correct,incorrect};}
  serialize(){return {rounds:this.rounds,current:this.current};}
 }
 class ShapeGame{
  constructor(catalog,snapshot={}){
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
  submit(answer){if(!this.current||this.current.done||!normalize(answer))return null;this.current={...this.judge(this.current.id,String(answer).trim()),done:true};this.rounds.push({...this.current});return this.current.correct;}
  score(){return {correct:this.rounds.filter(r=>r.correct).length,rounds:this.rounds.length};}
  serialize(){return {rounds:this.rounds,current:this.current};}
 }
 class WaterGame{
  constructor(catalog,snapshot={}){
   this.catalog=catalog;this.answers={};
   for(const [id,value] of Object.entries(snapshot.answers||{}))if(this.country(id)&&['correct','revealed'].includes(value))this.answers[id]=value;
   this.selected=this.country(snapshot.selected)?snapshot.selected:null;
  }
  country(id){return this.catalog.find(c=>c.id===id);}
  select(id){if(!this.country(id))throw new Error('Unknown water feature');this.selected=id;}
  check(text){const c=this.country(this.selected),value=normalize(text);if(!c||this.answers[c.id]||!value)return null;const correct=[c.name,...c.aliases].some(a=>normalize(a)===value);if(correct)this.answers[c.id]='correct';return correct;}
  reveal(){if(this.selected&&!this.answers[this.selected])this.answers[this.selected]='revealed';}
  remaining(candidates=this.catalog){return candidates.filter(c=>!this.answers[c.id]);}
  score(candidates=this.catalog){return {correct:candidates.filter(c=>this.answers[c.id]==='correct').length,completed:candidates.filter(c=>this.answers[c.id]).length,total:candidates.length};}
  serialize(){return {answers:this.answers,selected:this.selected};}
 }
 class CapitalGame{
  constructor(catalog,snapshot={}){
   this.catalog=catalog;this.answers={};
   for(const [id,answer] of Object.entries(snapshot.answers||{}))if(catalog.some(c=>c.id===id)&&['correct','revealed'].includes(answer))this.answers[id]=answer;
   this.selected=catalog.some(c=>c.id===snapshot.selected)?snapshot.selected:null;
  }
  select(id){if(!this.catalog.some(c=>c.id===id))throw new Error('Unknown country');this.selected=id;}
  check(text){
   const country=this.catalog.find(c=>c.id===this.selected);
   if(!country||this.answers[country.id]||!normalize(text))return null;
   const correct=country.capitals.some(capital=>capital.aliases.some(a=>normalize(a)===normalize(text)));
   if(correct)this.answers[country.id]='correct';return correct;
  }
  reveal(){if(this.selected&&!this.answers[this.selected])this.answers[this.selected]='revealed';}
  serialize(){return {answers:this.answers,selected:this.selected};}
 }
 const api={normalize,makeCatalog,judgeBorders,BorderGame,CapitalGame,ShapeGame,WaterGame};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeominatorGames=api;
})(typeof globalThis==='object'?globalThis:this);
