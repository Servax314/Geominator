const assert=require('node:assert/strict');
const Voice=require('../dist/flag-voice.js');
function setup({unsupported=false,language='en-US',speech=false}={}){
 let now=10000,serial=0,active=true,blocked=false,id='FRA',done=false,revealed=false,remaining=3,guesses=[],nextCalls=0,uncoverCalls=0;
 const instances=[],timers=new Map(),updates=[],transcripts=[],prompts=[];let finishSpeech=null,voice;
 class Recognition{
  constructor(){instances.push(this);this.aborted=false;}
  start(){this.started=true;this.onstart?.();}
  abort(){this.aborted=true;}
  stop(){this.stopped=true;}
 }
 const options={Recognition:unsupported?null:Recognition,language:()=>language,now:()=>now,
  schedule:(fn,delay)=>{timers.set(++serial,{fn,delay});return serial;},unschedule:key=>timers.delete(key),
  state:()=>({available:active,blocked,id,done,revealed,remaining}),
  guess:text=>{guesses.push(text);if(text.toLowerCase()==='france'||text.toLowerCase()==='japan'){done=true;remaining--;voice.sync();return {correct:true};}return {correct:false};},
  next:()=>{nextCalls++;id='JPN';done=false;revealed=false;voice.sync();},uncover:()=>{uncoverCalls++;done=true;revealed=true;remaining--;voice.sync();},
  transcript:text=>transcripts.push(text),update:state=>updates.push(state),cancelSpeech:()=>{finishSpeech=null;}
 };
 if(speech)options.speak=(text,finish)=>{prompts.push(text);finishSpeech=finish;};
 voice=new Voice(options);
 const result=(text,{final=true}={})=>{const recognition=voice.recognition;assert.ok(recognition,'Microphone should be running');const entry=[{transcript:text}];entry.isFinal=final;recognition.onresult?.({resultIndex:0,results:[entry]});};
 return {voice,instances,timers,updates,transcripts,prompts,guesses,result,flush(maxDelay=1000){const callbacks=[...timers].filter(([,value])=>value.delay<=maxDelay);for(const [key] of callbacks)timers.delete(key);callbacks.forEach(([,value])=>value.fn());},speakDone(){const f=finishSpeech;finishSpeech=null;f?.();},advance(ms){now+=ms;},set(values){if('active'in values)active=values.active;if('blocked'in values)blocked=values.blocked;if('id'in values)id=values.id;if('done'in values)done=values.done;if('remaining'in values)remaining=values.remaining;},get state(){return {id,done,revealed,remaining,nextCalls,uncoverCalls};}};
}
const t=setup();assert.equal(t.voice.active,false);assert.equal(t.instances.length,0,'Microphone never starts automatically');t.voice.start();assert.equal(t.instances.length,1);assert.equal(t.voice.recognition.lang,'en-US');assert.equal(t.voice.recognition.continuous,false);
t.result('France',{final:false});assert.deepEqual(t.guesses,[],'Interim text cannot submit before the utterance finishes');
let old=t.voice.recognition,oldResult=old.onresult;t.result('Germany');assert.deepEqual(t.guesses,['Germany']);assert.equal(t.state.done,false);assert.equal(t.voice.active,true);assert.equal(old.aborted,true);t.flush();
oldResult({resultIndex:0,results:[Object.assign([{transcript:'France'}],{isFinal:true})]});assert.equal(t.guesses.length,1,'Late results from an old utterance are discarded');
t.result('Germany');t.flush();assert.equal(t.guesses.length,2,'A deliberate repeated wrong guess remains possible');assert.equal(t.state.id,'FRA');
t.result('France');assert.equal(t.state.done,true);t.flush();assert.match(t.updates.at(-1).status,/next/);
t.result('France');assert.equal(t.guesses.length,3,'Completed flags never submit more country guesses');t.flush();
t.result('Next.');assert.equal(t.state.nextCalls,1);assert.equal(t.state.id,'JPN');assert.equal(t.state.done,false);t.flush();
t.result('next');assert.equal(t.state.nextCalls,1,'Next command cannot silently skip an unfinished flag');t.flush();
t.result('uncover');assert.equal(t.state.uncoverCalls,1);assert.equal(t.state.revealed,true);t.flush();
t.result('stop listening');assert.equal(t.voice.active,false);assert.equal(t.voice.recognition,null);assert.equal(t.timers.size,0);
const audio=setup({speech:true});audio.voice.start();audio.result('France');assert.match(audio.prompts.at(-1),/Correct/);assert.equal(audio.voice.recognition,null,'Microphone pauses for its own spoken feedback');assert.equal(audio.timers.size,0);audio.speakDone();audio.flush();assert.ok(audio.voice.recognition);audio.voice.stop();
const duringSpeech=setup({speech:true});duringSpeech.voice.start();duringSpeech.result('France');duringSpeech.voice.stop();duringSpeech.speakDone();duringSpeech.flush();assert.equal(duringSpeech.voice.recognition,null,'Stop cannot be undone by a late speech callback');
const denied=setup();denied.voice.start();denied.voice.recognition.onerror({error:'not-allowed'});assert.equal(denied.voice.active,false);assert.match(denied.updates.at(-1).status,/denied/);denied.flush();assert.equal(denied.instances.length,1);
const network=setup();network.voice.start();network.voice.recognition.onerror({error:'network'});assert.equal(network.voice.active,false);assert.match(network.updates.at(-1).status,/connection/);
const silence=setup();silence.voice.start();silence.advance(10000);const ended=silence.voice.recognition;ended.onerror({error:'no-speech'});ended.onend();silence.flush();assert.equal(silence.voice.active,true);assert.equal(silence.instances.length,2,'A silence timeout restarts recognition');
const rapid=setup();rapid.voice.start();for(let i=0;i<5;i++){rapid.voice.recognition.onend();rapid.flush();}assert.equal(rapid.voice.active,false,'Rapid browser disconnects cannot cause an endless restart loop');
const navigation=setup();navigation.voice.start();old=navigation.voice.recognition;oldResult=old.onresult;navigation.set({id:'JPN'});navigation.voice.sync();navigation.flush();oldResult({resultIndex:0,results:[Object.assign([{transcript:'France'}],{isFinal:true})]});assert.deepEqual(navigation.guesses,[],'A response to a previous flag cannot guess the new flag');
navigation.set({active:false});navigation.voice.sync();assert.equal(navigation.voice.active,false);navigation.flush();assert.equal(navigation.voice.recognition,null);
const dialog=setup();dialog.voice.start();dialog.set({blocked:true});dialog.voice.sync();assert.equal(dialog.voice.active,false);
const unsupported=setup({unsupported:true});unsupported.voice.start();assert.equal(unsupported.voice.active,false);assert.match(unsupported.updates.at(-1).status,/unavailable/);
const french=setup({language:'fr-FR',speech:true});french.voice.start();assert.equal(french.voice.recognition.lang,'fr-FR');french.result('France');assert.match(french.prompts.at(-1),/suivant/);french.speakDone();french.flush();french.result('suivant');assert.equal(french.state.nextCalls,1);
const last=setup({speech:true});last.set({remaining:1});last.voice.start();last.result('France');assert.match(last.prompts.at(-1),/complete/i);assert.equal(last.voice.recognition,null);last.speakDone();assert.equal(last.voice.active,false);last.flush();assert.equal(last.voice.recognition,null);
const interim=setup();interim.voice.start();assert.equal(interim.voice.recognition.interimResults,true);interim.result('United',{final:false});assert.deepEqual(interim.guesses,[]);assert.equal(interim.transcripts.at(-1),'United');interim.result('United States',{final:false});assert.equal(interim.voice.draft,'United States');interim.flush(2000);assert.equal(interim.voice.recognition.stopped,true);assert.deepEqual(interim.guesses,[]);interim.flush(1500);assert.deepEqual(interim.guesses,['United States'],'A settled complete utterance is accepted when the engine never sends a final event');interim.voice.stop();
const endOnly=setup();endOnly.voice.start();endOnly.result('France',{final:false});endOnly.voice.recognition.onend();assert.deepEqual(endOnly.guesses,['France'],'Session end can finish an interim-only utterance');endOnly.voice.stop();
const speechEnd=setup();speechEnd.voice.start();speechEnd.result('France',{final:false});speechEnd.voice.recognition.onspeechend();assert.equal(speechEnd.voice.recognition.stopped,true);speechEnd.result('France');assert.deepEqual(speechEnd.guesses,['France']);speechEnd.flush(1500);assert.equal(speechEnd.guesses.length,1,'Final result wins over pending interim fallback');speechEnd.voice.stop();
const manualFinish=setup();manualFinish.voice.start();manualFinish.result('France',{final:false});manualFinish.voice.finishInput();manualFinish.voice.recognition.onend();assert.equal(manualFinish.state.done,true);manualFinish.voice.stop();
const lostPartial=setup();lostPartial.voice.start();lostPartial.result('France',{final:false});lostPartial.set({id:'JPN'});lostPartial.voice.sync();lostPartial.flush(2000);assert.deepEqual(lostPartial.guesses,[],'Old partial results cannot submit on a new flag');lostPartial.voice.stop();
const silentEngine=setup();silentEngine.voice.start();silentEngine.flush(16000);assert.match(silentEngine.updates.at(-1).status,/No transcript/);silentEngine.voice.restart();assert.equal(silentEngine.instances.length,2);assert.equal(silentEngine.voice.active,true);silentEngine.voice.stop();
const commands=setup();commands.voice.start();commands.result('France');commands.flush();commands.result('Next please');assert.equal(commands.state.nextCalls,1);commands.voice.stop();
console.log('Flag voice checks passed: opt-in microphone, final or settled-utterance auto-submit, wrong retries, success then Next, uncover/stop, English/French, speech echo protection, silence restarts, stale/duplicate results, filter/mode/dialog lifecycle, permission/network failures, completion and unsupported fallback.');
