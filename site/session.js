'use strict';
class CountrySession {
 static MAX_AGE_MS=12*60*60*1000;
 static RESUME_OFFER_MS=15*1000;
 constructor(stored={},now=()=>Date.now()){
  this.now=now;
  if(Array.isArray(stored))stored={solved:stored};
  const ids=value=>new Set(Array.isArray(value)?value.filter(id=>typeof id==='string'):[]);
  this.solved=ids(stored?.solved);this.wrong=ids(stored?.wrong);this.revealed=ids(stored?.revealed);
  this.elapsedMs=Number.isFinite(stored?.elapsedMs)?Math.max(0,stored.elapsedMs):0;
  this.startedAt=Number.isFinite(stored?.startedAt)&&stored.startedAt>0?stored.startedAt:null;
  this.expiresAt=Number.isFinite(stored?.expiresAt)&&stored.expiresAt>0?stored.expiresAt:this.startedAt!==null?this.startedAt+CountrySession.MAX_AGE_MS:this.solved.size?this.now()+CountrySession.MAX_AGE_MS:null;
 }
 static forVisit(stored,pending,now=()=>Date.now()){
  const session=new CountrySession(stored,now);let offer=null;
  if(session.expiresAt!==null&&now()>session.expiresAt){offer={snapshot:session.serialize(),until:now()+CountrySession.RESUME_OFFER_MS};session.reset();}
  else if(session.expiresAt===null&&pending?.snapshot&&Number.isFinite(pending.until)&&pending.until>now()&&pending.until<=now()+CountrySession.RESUME_OFFER_MS){offer=pending;}
  return {session,offer};
 }
 start(){if(this.startedAt===null)this.startedAt=this.now();if(this.expiresAt===null)this.expiresAt=this.now()+CountrySession.MAX_AGE_MS;}
 elapsed(){return this.elapsedMs+(this.startedAt===null?0:Math.max(0,this.now()-this.startedAt));}
 stop(){this.elapsedMs=this.elapsed();this.startedAt=null;}
 miss(id){this.start();this.wrong.add(id);}
 complete(id,{reveal=false}={}){this.start();this.solved.add(id);if(reveal){this.revealed.add(id);this.wrong.add(id);}}
 unguess(id){if(!this.solved.delete(id))return false;this.revealed.delete(id);this.start();return true;}
 restore(stored){
  const previous=new CountrySession(stored,this.now);
  for(const key of ['solved','wrong','revealed']){this[key].clear();for(const id of previous[key])this[key].add(id);}
  this.elapsedMs=previous.elapsedMs;this.startedAt=previous.startedAt;this.expiresAt=this.now()+CountrySession.MAX_AGE_MS;
 }
 reset(){this.solved.clear();this.wrong.clear();this.revealed.clear();this.elapsedMs=0;this.startedAt=null;this.expiresAt=null;}
 serialize(){return {solved:[...this.solved],wrong:[...this.wrong],revealed:[...this.revealed],elapsedMs:this.elapsedMs,startedAt:this.startedAt,expiresAt:this.expiresAt};}
}
if(typeof module!=='undefined'&&module.exports)module.exports=CountrySession;
else window.CountrySession=CountrySession;
