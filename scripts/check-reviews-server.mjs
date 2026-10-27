import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {webcrypto} from 'node:crypto';
import {saveReview,loadReviews,history,savePreferences,catalog,ApiError} from '../lib/reviews-server.mjs';
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const sqlite=new DatabaseSync(':memory:');sqlite.exec(fs.readFileSync('drizzle/0000_stale_randall_flagg.sql','utf8').replaceAll('--> statement-breakpoint',''));
const db={prepare(sql){return {bind(...params){return {first:async()=>sqlite.prepare(sql).get(...params)||null,all:async()=>({results:sqlite.prepare(sql).all(...params)}),run:async()=>({meta:{changes:sqlite.prepare(sql).run(...params).changes}}),sql,params};}};},async batch(statements){sqlite.exec('BEGIN');try{const result=statements.map(s=>({meta:{changes:sqlite.prepare(s.sql).run(...s.params).changes}}));sqlite.exec('COMMIT');return result;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const a={userId:'alice'},b={userId:'bob'},now=new Date('2026-10-27T12:00:00Z'),france=catalog.items.find(i=>i.challenge==='country-map'&&i.countryId==='FRA');let serial=0;
const attempt=(item=france,extra={})=>({attemptId:'00000000-0000-4000-8000-'+String(++serial).padStart(12,'0'),itemId:item.id,expectedVersion:0,style:'typed',answers:[item.answers[0].name],...extra});
const mustFail=async(fn,status)=>{await assert.rejects(fn,error=>error instanceof ApiError&&error.status===status);};
await mustFail(()=>loadReviews({user:null,db}),401);await mustFail(()=>saveReview({user:null,db,body:{}}),401);await mustFail(()=>history({user:null,db}),401);await mustFail(()=>savePreferences({user:null,db,value:{}}),401);
const good=attempt(france,{answers:['Frnace']}),saved=await saveReview({user:a,db,body:good,now});assert.equal(saved.rating,'Good');assert.equal(saved.typos.length,1);assert.equal(saved.version,1);assert.ok(new Date(saved.due)>now);
const repeated=await saveReview({user:a,db,body:good,now});assert.equal(repeated.duplicate,true);assert.equal((await history({user:a,db})).attempts.length,1);await mustFail(()=>saveReview({user:a,db,body:{...good,answers:['Germany']},now}),409);
assert.equal((await history({user:b,db})).attempts.length,0);assert.equal((await loadReviews({user:b,db})).states.length,0);
const bobSaved=await saveReview({user:b,db,body:good,now});assert.equal(bobSaved.version,1,'Same attempt ID is separately scoped to each user');
const germany=catalog.items.find(i=>i.challenge==='country-map'&&i.countryId==='DEU'),raceA=attempt(germany),raceB=attempt(germany);
const race=await Promise.allSettled([saveReview({user:a,db,body:raceA,now}),saveReview({user:a,db,body:raceB,now})]);assert.equal(race.filter(r=>r.status==='fulfilled').length,1);assert.equal(race.find(r=>r.status==='rejected').reason.status,409);
const italy=catalog.items.find(i=>i.challenge==='country-map'&&i.countryId==='ITA'),same=attempt(italy),dupes=await Promise.all([saveReview({user:a,db,body:same,now}),saveReview({user:a,db,body:same,now})]);assert.equal(dupes[0].due,dupes[1].due);
const paris=catalog.items.find(i=>i.challenge==='city-country'&&i.cityId==='FRA:0');assert.equal((await saveReview({user:a,db,body:attempt(paris,{style:'selfcheck',recalled:true,hintUsed:true}),now})).rating,'Again');
const shape=catalog.items.find(i=>i.challenge==='country-shape'&&i.countryId==='FRA');assert.equal((await saveReview({user:a,db,body:attempt(shape,{revealed:true}),now})).rating,'Again');
const flags=catalog.items.filter(i=>i.countryId==='FRA'&&i.challenge.startsWith('flag-'));assert.equal(new Set(flags.map(i=>i.id)).size,2);
await mustFail(()=>saveReview({user:a,db,body:attempt(france,{userId:'bob'}),now}),400);
// Inject a failed second statement: history and schedule must both roll back.
const rollbackItem=catalog.items.find(i=>i.challenge==='country-map'&&i.countryId==='ESP'),rollbackDb={...db,async batch(statements){return db.batch([statements[0],{sql:'INSERT INTO missing_table VALUES (1)',params:[]}]);}};
await assert.rejects(()=>saveReview({user:a,db:rollbackDb,body:attempt(rollbackItem),now}));assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM review_attempts WHERE item_id=?').get(rollbackItem.id).n,0);
const allHistory=await history({user:a,db,limit:100}),page1=await history({user:a,db,limit:2}),page2=await history({user:a,db,limit:100,cursor:page1.nextCursor});assert.equal(page1.attempts.length+page2.attempts.length,allHistory.attempts.length,'Timestamp ties do not lose history records');
await savePreferences({user:a,db,value:{category:['islands','landlocked'],continent:['Africa','Europe'],collection:'extended'},now});const restored=await loadReviews({user:a,db,now});assert.deepEqual(restored.preferences.category,['islands','landlocked']);assert.equal(restored.states.length,5);assert.equal((await loadReviews({user:b,db,now})).states.length,1);
console.log('Review server passed: signed-in ownership, independent users, FSRS defaults, typo grading, hint/reveal Again, idempotent retries, payload conflicts, simultaneous submissions, atomic rollback, tied-timestamp history pagination and cross-device state/preferences.');
for(const [country,durationMs,rating] of [['USA',1000,'Easy'],['CAN',10000,'Good'],['MEX',60000,'Hard']]){
 const item=catalog.items.find(i=>i.challenge==='country-map'&&i.countryId===country),body=attempt(item,{durationMs,guesses:[{answer:item.answers[0].name,elapsedMs:durationMs}]}),result=await saveReview({user:a,db,body,now});assert.equal(result.rating,rating);const entry=(await history({user:a,db,limit:100})).attempts.find(x=>x.attempt_id===body.attemptId);assert.equal(entry.evidence.fsrsLog.rating,{Easy:4,Good:3,Hard:2}[rating]);assert.equal(entry.evidence.gradingPolicy,'recall-v2/time-and-guesses');
}
const retryItem=catalog.items.find(i=>i.challenge==='country-map'&&i.countryId==='NLD'),retried=attempt(retryItem,{durationMs:4000,guesses:[{answer:'Belgium',elapsedMs:1000},{answer:retryItem.answers[0].name,elapsedMs:4000}]}),retrySaved=await saveReview({user:a,db,body:retried,now});assert.equal(retrySaved.rating,'Again');assert.equal(retrySaved.recalled,true);assert.equal(retrySaved.incorrectGuesses,1);assert.equal((await saveReview({user:a,db,body:retried,now})).duplicate,true);
await mustFail(()=>saveReview({user:a,db,body:attempt(retryItem,{durationMs:1000,guesses:[{answer:'France',elapsedMs:2000}]}),now}),400);
await mustFail(()=>saveReview({user:a,db,body:attempt(retryItem,{style:'typed',selfRating:'Easy'}),now}),400);
await savePreferences({user:a,db,value:{collections:['capitals','extended'],challenges:['flag-map','flag-country']},now});const multi=await loadReviews({user:a,db,queue:'new',now});assert.deepEqual(multi.preferences.collections,['capitals','extended']);assert.deepEqual(multi.preferences.challenges,['flag-map','flag-country']);assert.ok(multi.queue.every(q=>q.itemId.includes('flag-')));
console.log('Four FSRS ratings and evidence passed: server-derived grades, raw guess timing, corrected failure as Again, unchanged retry identity, invalid timing rejection, multi-game/collection restoration.');
// Corrections are auditable replacements of a Self-check rating, not extra repetitions.
const {correctReview}=await import('../lib/reviews-server.mjs');
const selfItem=catalog.items.find(i=>i.challenge==='country-shape'&&i.countryId==='USA'),selfBody=attempt(selfItem,{style:'selfcheck',recalled:false,durationMs:2000}),self=await saveReview({user:a,db,body:selfBody,now});
const correction={attemptId:attempt().attemptId,reviewAttemptId:selfBody.attemptId,expectedVersion:self.version,recalled:true},changed=await correctReview({user:a,db,body:correction,now:new Date(now.getTime()+60000)});assert.equal(changed.rating,'Easy');assert.equal(changed.version,2);assert.equal(changed.correctionOf,selfBody.attemptId);
const correctedState=(await loadReviews({user:a,db,now})).states.find(s=>s.itemId===selfItem.id);assert.equal(correctedState.card.reps,1,'Changing classification does not count as another review');assert.equal(correctedState.card.last_review,now.toISOString());
const selfHistory=(await history({user:a,db,limit:100})).attempts.filter(h=>h.item_id===selfItem.id);assert.equal(selfHistory.length,2);assert.ok(selfHistory.some(h=>h.attempt_id===selfBody.attemptId&&h.rating==='Again'));assert.equal(selfHistory.find(h=>h.attempt_id===correction.attemptId).evidence.durationMs,0,'Correction cannot double elapsed time');
assert.equal((await correctReview({user:a,db,body:correction,now})).duplicate,true);await mustFail(()=>correctReview({user:b,db,body:correction,now}),404);
await mustFail(()=>correctReview({user:a,db,body:{...correction,attemptId:attempt().attemptId},now}),409);
const back=await correctReview({user:a,db,body:{...correction,attemptId:attempt().attemptId,expectedVersion:2,recalled:false},now:new Date(now.getTime()+120000)});assert.equal(back.rating,'Again');assert.equal(back.version,3);
const unowned=attempt().attemptId;await mustFail(()=>correctReview({user:a,db,body:{...correction,attemptId:unowned,reviewAttemptId:good.attemptId},now}),400);
console.log('Self-check corrections passed: immutable original history, no extra FSRS repetition or elapsed time, original recall timestamp, idempotency, multiple classification changes, stale-version rejection and owner isolation.');
