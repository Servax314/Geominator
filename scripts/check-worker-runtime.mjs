// Runs the built Worker in workerd/Miniflare without opening a browser or preview UI.
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {unstable_getMiniflareWorkerOptions} from 'wrangler';
const require=createRequire(import.meta.url),fromWrangler=createRequire(require.resolve('wrangler')),{Miniflare}=fromWrangler('miniflare');
const config=unstable_getMiniflareWorkerOptions('dist/server/wrangler.json');
const moduleRoot=dirname(config.main),modules=[config.main,...fs.readdirSync(moduleRoot,{recursive:true}).filter(file=>file.endsWith('.js')&&file!=='index.js').map(file=>resolve(moduleRoot,file))].map(file=>({type:'ESModule',path:file}));
const mf=new Miniflare({...config.workerOptions,modules,modulesRoot:moduleRoot,cf:false});
try{
 const db=await mf.getD1Database('DB');for(const sql of fs.readFileSync('drizzle/0000_stale_randall_flagg.sql','utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean))await db.prepare(sql).run();
 const headers={'oai-authenticated-user-id':'test_alice','oai-authenticated-user-email':'alice@example.test'},origin='https://geominator.test';
 let response=await mf.dispatchFetch(origin+'/api/account');assert.equal(response.status,200);assert.equal((await response.json()).authenticated,false);
 response=await mf.dispatchFetch(origin+'/api/reviews');assert.equal(response.status,401);
 response=await mf.dispatchFetch(origin+'/api/account',{headers});assert.equal((await response.json()).user.id,'test_alice');
 const item=JSON.parse(fs.readFileSync('site/review-catalog.json','utf8')).items.find(i=>i.challenge==='flag-country'&&i.countryId==='FRA'),body={attemptId:'11111111-1111-4111-8111-111111111111',itemId:item.id,expectedVersion:0,style:'typed',answers:['France']};
 response=await mf.dispatchFetch(origin+'/api/reviews',{method:'POST',headers:{...headers,'Content-Type':'application/json','Origin':'https://other.test'},body:JSON.stringify(body)});assert.equal(response.status,403);
 const post=()=>mf.dispatchFetch(origin+'/api/reviews',{method:'POST',headers:{...headers,'Content-Type':'application/json','Origin':origin},body:JSON.stringify(body)});
 response=await post();assert.equal(response.status,200,await response.clone().text());const result=await response.json();assert.equal(result.rating,'Good');
 response=await post();assert.equal(response.status,200);assert.equal((await response.json()).duplicate,true);
 response=await mf.dispatchFetch(origin+'/api/reviews',{headers});const state=await response.json();assert.equal(state.states.length,1);assert.equal(state.states[0].version,1);
 response=await mf.dispatchFetch(origin+'/api/reviews/history',{headers:{'oai-authenticated-user-id':'test_bob','oai-authenticated-user-email':'bob@example.test'}});assert.equal((await response.json()).attempts.length,0);
 const selfItem=JSON.parse(fs.readFileSync('site/review-catalog.json','utf8')).items.find(i=>i.challenge==='flag-map'&&i.countryId==='FRA'),selfBody={attemptId:'22222222-2222-4222-8222-222222222222',itemId:selfItem.id,expectedVersion:0,style:'selfcheck',recalled:false,durationMs:1000};
 response=await mf.dispatchFetch(origin+'/api/reviews',{method:'POST',headers:{...headers,'Content-Type':'application/json',Origin:origin},body:JSON.stringify(selfBody)});assert.equal(response.status,200);assert.equal((await response.json()).rating,'Again');
 const correction={attemptId:'33333333-3333-4333-8333-333333333333',reviewAttemptId:selfBody.attemptId,expectedVersion:1,recalled:true};
 const correct=()=>mf.dispatchFetch(origin+'/api/reviews/correction',{method:'POST',headers:{...headers,'Content-Type':'application/json',Origin:origin},body:JSON.stringify(correction)});
 response=await correct();assert.equal(response.status,200,await response.clone().text());assert.equal((await response.json()).rating,'Easy');response=await correct();assert.equal((await response.json()).duplicate,true);
 response=await mf.dispatchFetch(origin+'/api/reviews',{headers});const corrected=(await response.json()).states.find(s=>s.itemId===selfItem.id);assert.equal(corrected.version,2);assert.equal(corrected.card.reps,1);
 response=await mf.dispatchFetch(origin+'/api/reviews?countryCollection=iso&filters='+encodeURIComponent(JSON.stringify({challenges:['country-map']})),{headers});const iso=await response.json();assert.equal(iso.preferences.countryCollection,'iso');assert.equal(iso.counts.total,249);assert.ok(iso.queue.every(q=>JSON.parse(fs.readFileSync('site/review-catalog.json','utf8')).items.find(i=>i.id===q.itemId).countryCollections.includes('iso')));
 response=await mf.dispatchFetch(origin+'/api/reviews?countryCollection=iso&extrasOnly=true&filters='+encodeURIComponent(JSON.stringify({challenges:['country-map']})),{headers});const extras=await response.json();assert.equal(extras.preferences.extrasOnly,true);assert.equal(extras.counts.total,50);response=await mf.dispatchFetch(origin+'/vendor/flags/gf.svg');assert.equal(response.status,200);assert.match(await response.text(),/<svg/);
 response=await mf.dispatchFetch(origin+'/vendor/flags/bl.webp');assert.equal(response.status,200);assert.match(response.headers.get('Content-Type'),/image\/webp/);assert.equal(Buffer.from(await response.arrayBuffer()).toString('ascii',0,4),'RIFF');
 response=await mf.dispatchFetch(origin+'/');assert.equal(response.status,200);assert.match(await response.text(),/mode-review/);for(const asset of ['/filters.js','/reviews.js','/review-core.js','/review-catalog.json','/country-collections.js','/country-collections.json']){const assetResponse=await mf.dispatchFetch(origin+asset);assert.equal(assetResponse.status,200,asset);}
 console.log('Built Worker runtime passed: public page, optional sign-in identity, anonymous API rejection, origin/CSRF enforcement, real D1 migrations, atomic FSRS save, replay deduplication, persisted state and separate user history.');
}finally{await mf.dispose();}
