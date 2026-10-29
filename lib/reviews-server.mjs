import {fsrs,createEmptyCard,Rating} from 'ts-fsrs';
import catalog from './review-catalog.json' with {type:'json'};
import core from '../site/review-core.js';
const scheduler=fsrs(),items=new Map(catalog.items.map(item=>[item.id,item])),allNames=[...new Set(catalog.items.flatMap(item=>item.answers.map(a=>a.name)))];
export class ApiError extends Error{constructor(status,message){super(message);this.status=status;}}
const owner=user=>{if(!user?.userId)throw new ApiError(401,'Sign in with ChatGPT to save and load your reviews.');return user.userId;};
const ensureDb=db=>{if(!db)throw new ApiError(503,'Review storage is unavailable. Nothing was saved.');return db;};
export const defaults={countryCollection:'base',extrasOnly:false,continent:null,category:null,challenges:null,collections:['capitals'],style:'typed'};
export function validatePreferences(value={}){
 if(!value||typeof value!=='object'||Array.isArray(value))throw new ApiError(400,'Invalid review preferences.');
 if(value.countryCollection!==undefined&&!['base','iso'].includes(value.countryCollection))throw new ApiError(400,'Invalid country collection.');
 if(value.extrasOnly!==undefined&&typeof value.extrasOnly!=='boolean')throw new ApiError(400,'Invalid country focus.');
 const out={...defaults,countryCollection:value.countryCollection||'base'},allowed={continent:['Africa','Asia','Europe','North America','South America','Oceania','Antarctica'],category:['islands','landlocked'],challenges:[...new Set(catalog.items.map(i=>i.challenge))]};
 for(const key of Object.keys(allowed)){const list=value[key]==null?[]:Array.isArray(value[key])?value[key]:[value[key]];if(list.length>20||list.some(x=>!allowed[key].includes(x)))throw new ApiError(400,'Invalid review filters.');out[key]=list.length?[...new Set(list)]:null;}
 const collections=value.collections===undefined?(value.collection===undefined?['capitals']:[value.collection]):value.collections;
 if(collections!==null&&(!Array.isArray(collections)||collections.length>2||collections.some(x=>!['capitals','extended'].includes(x))))throw new ApiError(400,'Invalid collection.');if(value.style!==undefined&&!['typed','selfcheck'].includes(value.style))throw new ApiError(400,'Invalid play style.');
 out.extrasOnly=out.countryCollection==='iso'&&value.extrasOnly===true;out.collections=collections?.length?[...new Set(collections)]:null;out.style=value.style||'typed';return out;
}
export async function loadPreferences({user,db}){const id=owner(user);ensureDb(db);const row=await db.prepare('SELECT preferences_json FROM review_preferences WHERE user_id = ?').bind(id).first();return row?validatePreferences(JSON.parse(row.preferences_json)):defaults;}
export async function savePreferences({user,db,value,now=new Date()}){const id=owner(user),preferences=validatePreferences(value);ensureDb(db);await db.prepare('INSERT INTO review_preferences (user_id,preferences_json,updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET preferences_json=excluded.preferences_json,updated_at=excluded.updated_at').bind(id,JSON.stringify(preferences),now.toISOString()).run();return preferences;}
function shuffledNew(items,userId,now){
 const seed=userId+'|'+now.toISOString().slice(0,10),hash=text=>{let n=2166136261;for(const ch of seed+text)n=Math.imul(n^ch.charCodeAt(0),16777619);return n>>>0;};
 const groups=new Map();for(const item of items){if(!groups.has(item.challenge))groups.set(item.challenge,[]);groups.get(item.challenge).push(item);}for(const group of groups.values())group.sort((a,b)=>hash(a.id)-hash(b.id));
 const mixed=[];for(let index=0;;index++){let added=0;for(const group of groups.values())if(group[index]){mixed.push(group[index]);added++;}if(!added)break;}
 const seen=new Set(),first=[],siblings=[];for(const item of mixed){const key=item.countryId||item.entityId;if(seen.has(key))siblings.push(item);else{seen.add(key);first.push(item);}}return [...first,...siblings];
}
export async function loadReviews({user,db,filters,countryCollection,extrasOnly,queue='due',limit=20,now=new Date()}){
 const id=owner(user);ensureDb(db);const preferences=await loadPreferences({user,db}),scope=validatePreferences({...filters||preferences,...(countryCollection?{countryCollection}:{}),...(extrasOnly!==undefined?{extrasOnly}:{})}),eligible=core.filter(catalog.items,scope);
 const result=await db.prepare('SELECT item_id,card_json,due,version,updated_at FROM review_states WHERE user_id = ?').bind(id).all();const states=new Map(result.results.map(row=>[row.item_id,row]));
 const due=eligible.filter(i=>states.has(i.id)&&states.get(i.id).due<=now.toISOString()).sort((a,b)=>states.get(a.id).due.localeCompare(states.get(b.id).due));const unseen=eligible.filter(i=>!states.has(i.id));
 const totals=await db.prepare("SELECT COUNT(CASE WHEN json_extract(answer_json,'$.correctionOf') IS NULL THEN 1 END) AS attempts, COALESCE(SUM(json_extract(answer_json,'$.durationMs')),0) AS elapsed FROM review_attempts WHERE user_id = ?").bind(id).first();
 const selected=(queue==='new'?shuffledNew(unseen,id,now):due).slice(0,Math.min(100,Math.max(1,Number(limit)||20))).map(i=>({itemId:i.id,version:states.get(i.id)?.version||0,due:states.get(i.id)?.due||null}));
 const upcoming=eligible.filter(i=>states.has(i.id)&&states.get(i.id).due>now.toISOString()).map(i=>states.get(i.id).due).sort();
 return {preferences:scope,serverTime:now.toISOString(),elapsedMs:totals.elapsed,attemptCount:totals.attempts,counts:{due:due.length,new:unseen.length,learning:eligible.filter(i=>states.has(i.id)).length,total:eligible.length},nextDue:upcoming[0]||null,queue:selected,states:result.results.map(s=>({itemId:s.item_id,version:s.version,due:s.due,card:JSON.parse(s.card_json)}))};
}
function validatePayload(body){
 if(!body||typeof body!=='object'||Array.isArray(body))throw new ApiError(400,'Invalid review.');
 const allowed=['attemptId','itemId','expectedVersion','style','answers','point','recalled','hintUsed','revealed','durationMs','guesses','selfRating'];if(Object.keys(body).some(key=>!allowed.includes(key)))throw new ApiError(400,'Unexpected review field.');
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.attemptId||''))throw new ApiError(400,'Invalid attempt identifier.');
 if(!items.has(body.itemId))throw new ApiError(400,'Unknown review item.');if(!Number.isSafeInteger(body.expectedVersion)||body.expectedVersion<0||body.expectedVersion>1e7)throw new ApiError(400,'Invalid review version.');
 if(!['typed','selfcheck'].includes(body.style))throw new ApiError(400,'Invalid play style.');for(const key of ['recalled','hintUsed','revealed'])if(body[key]!==undefined&&typeof body[key]!=='boolean')throw new ApiError(400,'Invalid review flags.');
 const answers=body.answers??[];if(!Array.isArray(answers)||answers.length>300||answers.some(a=>typeof a!=='string'||a.length>200))throw new ApiError(400,'Invalid answers.');
 if(body.point!==undefined&&(!Array.isArray(body.point)||body.point.length!==2||!body.point.every(Number.isFinite)||Math.abs(body.point[0])>180||Math.abs(body.point[1])>90))throw new ApiError(400,'Invalid location.');
 if(body.durationMs!==undefined&&(!Number.isFinite(body.durationMs)||body.durationMs<0||body.durationMs>86400000))throw new ApiError(400,'Invalid review duration.');
 if(body.selfRating!==undefined&&(body.style!=='selfcheck'||!['Hard','Good','Easy'].includes(body.selfRating)))throw new ApiError(400,'Invalid self-assessment.');
 if(body.guesses!==undefined){
  if(!Array.isArray(body.guesses)||body.guesses.length>300)throw new ApiError(400,'Invalid guess history.');
  let previous=0;for(const guess of body.guesses){if(!guess||Object.keys(guess).some(k=>!['answer','point','elapsedMs'].includes(k))||!Number.isFinite(guess.elapsedMs)||guess.elapsedMs<previous||guess.elapsedMs>(body.durationMs||0))throw new ApiError(400,'Invalid guess timing.');previous=guess.elapsedMs;
   if(items.get(body.itemId).challenge==='city-location'){if(!Array.isArray(guess.point)||guess.point.length!==2||!guess.point.every(Number.isFinite)||Math.abs(guess.point[0])>180||Math.abs(guess.point[1])>90||guess.answer!==undefined)throw new ApiError(400,'Invalid guess location.');}
   else if(typeof guess.answer!=='string'||!guess.answer.trim()||guess.answer.length>200||guess.point!==undefined)throw new ApiError(400,'Invalid guess answer.');
  }
 }
 return {attemptId:body.attemptId,itemId:body.itemId,expectedVersion:body.expectedVersion,style:body.style,answers,point:body.point??null,recalled:body.recalled===true,hintUsed:body.hintUsed===true,revealed:body.revealed===true,durationMs:Math.round(body.durationMs||0),...(body.guesses!==undefined?{guesses:body.guesses}:{}),...(body.selfRating?{selfRating:body.selfRating}:{})};
}
async function digest(value){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function restoreCard(json){const card=JSON.parse(json);card.due=new Date(card.due);if(card.last_review)card.last_review=new Date(card.last_review);return card;}
export async function saveReview({user,db,body,now=new Date()}){
 const id=owner(user),payload=validatePayload(body);ensureDb(db);const hash=await digest(payload);
 const previousAttempt=await db.prepare('SELECT payload_hash,response_json FROM review_attempts WHERE user_id = ? AND attempt_id = ?').bind(id,payload.attemptId).first();
 if(previousAttempt){if(previousAttempt.payload_hash!==hash)throw new ApiError(409,'This attempt identifier was already used for another submission.');return {...JSON.parse(previousAttempt.response_json),duplicate:true};}
 const state=await db.prepare('SELECT card_json,version,due FROM review_states WHERE user_id = ? AND item_id = ?').bind(id,payload.itemId).first();
 if((state?.version||0)!==payload.expectedVersion)throw new ApiError(409,'This item changed on another device. Refresh the review queue.');
 if(state&&state.due>now.toISOString())throw new ApiError(409,'This item is not due yet. Refresh the review queue.');
 const item=items.get(payload.itemId),grade=core.judge(item,payload,allNames),before=state?restoreCard(state.card_json):createEmptyCard(now),scheduled=scheduler.next(before,now,Rating[grade.rating]),after=scheduled.card;
 const response={attemptId:payload.attemptId,itemId:item.id,rating:grade.rating,reason:grade.reason,guesses:grade.guesses,incorrectGuesses:grade.incorrectGuesses,recalled:grade.recalled,hintUsed:payload.hintUsed,revealed:payload.revealed,typos:grade.typos,distanceKm:grade.distanceKm??null,due:after.due.toISOString(),version:payload.expectedVersion+1,reviewedAt:now.toISOString()};
 const evidence={...payload,definitionHash:item.definitionHash,answersExpected:item.answers.map(a=>a.name),gradingPolicy:'recall-v2/time-and-guesses',expectedPoint:item.challenge==='city-location'?item.point:null,fsrsLog:scheduled.log};
 return writeReview({id,db,item,payload,hash,grade,before,after,response,evidence,now});
}
async function writeReview({id,db,item,payload,hash,grade,before,after,response,evidence,now}){
 const beforeJson=JSON.stringify(before),afterJson=JSON.stringify(after),responseJson=JSON.stringify(response);evidence=JSON.stringify(evidence);
 // D1 executes the batch as one transaction. The conditional insert is also the
 // optimistic lock: a stale request cannot create history or advance the card.
 const insert=db.prepare(`INSERT INTO review_attempts (user_id,attempt_id,item_id,reviewed_at,recalled,hint_used,revealed,rating,play_style,answer_json,before_json,after_json,response_json,payload_hash,previous_version,algorithm)
 SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE COALESCE((SELECT version FROM review_states WHERE user_id = ? AND item_id = ?),0)=? ON CONFLICT(user_id,attempt_id) DO NOTHING`).bind(id,payload.attemptId,item.id,now.toISOString(),grade.recalled?1:0,payload.hintUsed?1:0,payload.revealed?1:0,grade.rating,payload.style,evidence,beforeJson,afterJson,responseJson,hash,payload.expectedVersion,'ts-fsrs@5.4.2/defaults',id,item.id,payload.expectedVersion);
 const update=db.prepare(`INSERT INTO review_states (user_id,item_id,entity_id,challenge,card_json,due,version,updated_at)
 SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM review_attempts WHERE user_id = ? AND attempt_id = ? AND payload_hash = ? AND previous_version = ?)
 ON CONFLICT(user_id,item_id) DO UPDATE SET card_json=excluded.card_json,due=excluded.due,version=excluded.version,updated_at=excluded.updated_at WHERE review_states.version = ?`).bind(id,item.id,item.entityId,item.challenge,afterJson,after.due.toISOString(),payload.expectedVersion+1,now.toISOString(),id,payload.attemptId,hash,payload.expectedVersion,payload.expectedVersion);
 await db.batch([insert,update]);
 const saved=await db.prepare('SELECT payload_hash,response_json FROM review_attempts WHERE user_id = ? AND attempt_id = ?').bind(id,payload.attemptId).first();
 if(!saved)throw new ApiError(409,'This item changed on another device. Refresh the review queue.');if(saved.payload_hash!==hash)throw new ApiError(409,'Duplicate identifier with different review data.');return JSON.parse(saved.response_json);
}
// A correction regrades the same recall event from its original pre-review card.
// It appends audit evidence, but does not add a second FSRS repetition or elapsed time.
export async function correctReview({user,db,body,now=new Date()}){
 const id=owner(user);ensureDb(db);const keys=['attemptId','reviewAttemptId','expectedVersion','recalled'];
 if(!body||typeof body!=='object'||Object.keys(body).some(k=>!keys.includes(k))||![body.attemptId,body.reviewAttemptId].every(v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v||''))||body.attemptId===body.reviewAttemptId||!Number.isSafeInteger(body.expectedVersion)||body.expectedVersion<1||body.expectedVersion>1e7||typeof body.recalled!=='boolean')throw new ApiError(400,'Invalid review correction.');
 const request={attemptId:body.attemptId,reviewAttemptId:body.reviewAttemptId,expectedVersion:body.expectedVersion,recalled:body.recalled},hash=await digest(request);
 const previous=await db.prepare('SELECT payload_hash,response_json FROM review_attempts WHERE user_id = ? AND attempt_id = ?').bind(id,request.attemptId).first();
 if(previous){if(previous.payload_hash!==hash)throw new ApiError(409,'This correction identifier was used for another submission.');return {...JSON.parse(previous.response_json),duplicate:true};}
 const original=await db.prepare('SELECT item_id,play_style,answer_json,before_json,response_json,reviewed_at FROM review_attempts WHERE user_id = ? AND attempt_id = ?').bind(id,request.reviewAttemptId).first();
 if(!original)throw new ApiError(404,'The original review was not found.');
 const source=JSON.parse(original.answer_json);if(original.play_style!=='selfcheck'||source.correctionOf)throw new ApiError(400,'Only an original Self-check review can be corrected.');
 const state=await db.prepare('SELECT version FROM review_states WHERE user_id = ? AND item_id = ?').bind(id,original.item_id).first();
 if(state?.version!==request.expectedVersion)throw new ApiError(409,'This item changed on another device. Refresh the review queue.');
 const latest=await db.prepare('SELECT attempt_id,answer_json FROM review_attempts WHERE user_id = ? AND item_id = ? AND previous_version = ?').bind(id,original.item_id,request.expectedVersion-1).first();
 if(!latest||(latest.attempt_id!==request.reviewAttemptId&&JSON.parse(latest.answer_json).correctionOf!==request.reviewAttemptId))throw new ApiError(409,'A later review exists. This earlier decision cannot be changed.');
 const item=items.get(original.item_id);if(!item||source.definitionHash!==item.definitionHash)throw new ApiError(409,'This question changed. Reload your reviews.');const gradedPayload={...source,recalled:request.recalled},grade=core.judge(item,gradedPayload,allNames),before=restoreCard(original.before_json),scheduled=scheduler.next(before,new Date(original.reviewed_at),Rating[grade.rating]),after=scheduled.card;
 const payload={...gradedPayload,attemptId:request.attemptId,expectedVersion:request.expectedVersion},response={attemptId:request.attemptId,itemId:item.id,rating:grade.rating,reason:grade.reason,guesses:grade.guesses,incorrectGuesses:grade.incorrectGuesses,recalled:grade.recalled,hintUsed:payload.hintUsed,revealed:payload.revealed,typos:grade.typos,distanceKm:grade.distanceKm,due:after.due.toISOString(),version:request.expectedVersion+1,reviewedAt:now.toISOString(),correctionOf:request.reviewAttemptId};
 const evidence={...source,recalled:request.recalled,attemptId:request.attemptId,correctionOf:request.reviewAttemptId,originalDurationMs:source.durationMs,durationMs:0,previousVersion:request.expectedVersion,fsrsLog:scheduled.log};
 return writeReview({id,db,item,payload,hash,grade,before,after,response,evidence,now});
}
export async function history({user,db,cursor='',limit=50}){
 const id=owner(user);ensureDb(db);if(typeof cursor!=='string'||cursor.length>110)throw new ApiError(400,'Invalid history cursor.');const [time,attempt]=cursor?cursor.split('|'):['9999','~'];if(!time||!attempt)throw new ApiError(400,'Invalid history cursor.');
 const n=Math.min(100,Math.max(1,Number(limit)||50));const result=await db.prepare('SELECT attempt_id,item_id,reviewed_at,recalled,hint_used,revealed,rating,play_style,answer_json,after_json,response_json FROM review_attempts WHERE user_id = ? AND (reviewed_at < ? OR (reviewed_at = ? AND attempt_id < ?)) ORDER BY reviewed_at DESC,attempt_id DESC LIMIT ?').bind(id,time,time,attempt,n).all();
 return {attempts:result.results.map(r=>({...r,evidence:JSON.parse(r.answer_json),schedule:JSON.parse(r.after_json),result:JSON.parse(r.response_json),answer_json:undefined,after_json:undefined,response_json:undefined})),nextCursor:result.results.length===n?result.results.at(-1).reviewed_at+'|'+result.results.at(-1).attempt_id:null};
}
export {catalog};
