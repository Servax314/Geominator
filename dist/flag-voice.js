(function(root){
 'use strict';
 const clean=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z\s]/g,' ').replace(/\s+/g,' ').trim();
 class FlagVoiceController {
  constructor(options){
   this.options=options;this.enabled=false;this.recognition=null;this.timer=null;this.generation=0;this.processing=false;this.shortEnds=0;this.signature='';this.lastTranscriptAt=0;this.draft='';this.settleTimer=null;this.finishTimer=null;this.healthTimer=null;this.finishCurrent=null;
   this.schedule=options.schedule||setTimeout;this.unschedule=options.unschedule||clearTimeout;this.now=options.now||Date.now;
  }
  get active(){return this.enabled;}
  state(){return this.options.state();}
  key(state){return [state.id,state.done,state.revealed].join(':');}
  text(english,french){return this.options.language().startsWith('fr')?french:english;}
  message(status,phase='ready'){this.options.update({active:this.enabled,status,phase});}
  release(){
   for(const key of ['settleTimer','finishTimer','healthTimer']){if(this[key]!==null)this.unschedule(this[key]);this[key]=null;}
   this.draft='';this.finishCurrent=null;
   const recognition=this.recognition;this.recognition=null;
   if(recognition){recognition.onstart=recognition.onaudiostart=recognition.onspeechstart=recognition.onspeechend=recognition.onresult=recognition.onerror=recognition.onend=null;try{recognition.abort();}catch{}}
  }
  cancel(){
   this.generation++;if(this.timer!==null)this.unschedule(this.timer);this.timer=null;this.release();this.options.cancelSpeech?.();
  }
  stop(status='Voice off. Tap Start voice to listen.'){
   this.enabled=false;this.cancel();this.message(status,'off');
  }
  restart(){this.stop();this.start();}
  finishInput(){this.finishCurrent?.();}
  start(){
   if(this.enabled)return;
   if(!this.options.Recognition){this.message('Voice recognition is unavailable in this browser. You can still type your answers.','unavailable');return;}
   let state=this.state();if(!state.available||state.blocked){this.message('Open Flags and close any dialog before starting voice.','off');return;}
   if(!state.id&&state.remaining){this.options.next();state=this.state();}
   if(!state.id||(!state.remaining&&state.done)){this.message('No unfinished flags in this selection. Change filters or reset.','off');return;}
   this.enabled=true;this.shortEnds=0;this.lastTranscriptAt=this.now();this.signature=this.key(state);
   // Start directly from the button gesture, so the browser can ask for microphone access.
   this.listen();
  }
  sync(){
   if(!this.enabled)return;
   const state=this.state();
   if(!state.available||state.blocked){this.stop('Voice stopped. Return to Flags and tap Start voice to continue.');return;}
   if(this.processing){this.signature=this.key(state);return;}
   if(!state.id||(!state.remaining&&state.done)){this.stop('Selection complete. Change filters or reset to play more flags.');return;}
   const signature=this.key(state);if(signature===this.signature)return;
   this.signature=signature;
   this.cancel();
   this.prompt(state.done?this.text(state.revealed?'Country uncovered. Say next.':'Correct. Say next.',state.revealed?'Pays dévoilé. Dites suivant.':'Correct. Dites suivant.'):this.text('Name this country.','Nommez ce pays.'));
  }
  later(delay=250){
   if(!this.enabled)return;
   if(this.timer!==null)this.unschedule(this.timer);
   const generation=this.generation;
   this.timer=this.schedule(()=>{this.timer=null;if(this.enabled&&generation===this.generation)this.listen();},delay);
  }
  listen(){
   if(!this.enabled||this.recognition)return;
   const state=this.state();
   if(!state.available||state.blocked){this.stop();return;}
   if(!state.id||(!state.remaining&&state.done)){this.stop('Selection complete. Change filters or reset to play more flags.');return;}
   const signature=this.key(state),generation=this.generation;
   let recognition;try{recognition=new this.options.Recognition();}catch{this.stop('Voice could not start. Try your phone’s browser, or type your answer.');return;}
   this.recognition=recognition;recognition.lang=this.options.language();recognition.continuous=false;recognition.interimResults=true;recognition.maxAlternatives=1;
   let processed=false,started=this.now(),startedEvent=false,finishing=false;
   const current=()=>this.enabled&&this.recognition===recognition&&generation===this.generation;
   const commit=text=>{
    if(!current()||processed||!text)return;
    if(this.key(this.state())!==signature){this.cancel();this.later();return;}
    processed=true;this.shortEnds=0;this.lastTranscriptAt=this.now();this.release();this.handle(text);
   };
   const finish=()=>{
    if(!current()||finishing)return;finishing=true;
    if(this.settleTimer!==null)this.unschedule(this.settleTimer);this.settleTimer=null;
    this.message('Finishing speech…','finishing');
    this.finishTimer=this.schedule(()=>{
     this.finishTimer=null;if(!current())return;
     if(this.draft)commit(this.draft);else{this.release();this.later();}
    },1200);
    try{recognition.stop();}catch{if(this.draft)commit(this.draft);}
   };
   this.finishCurrent=finish;
   this.message('Starting microphone…','starting');
   this.healthTimer=this.schedule(()=>{
    this.healthTimer=null;if(!current())return;
    this.message(startedEvent?'No transcript received yet. Check microphone access and voice language, or tap Restart mic. If using an in-app browser, open the site directly in Safari or Chrome.':'The microphone has not started. Allow microphone and speech access, or open the site directly in your browser, then tap Restart mic.','no-transcript');
   },15000);
   recognition.onstart=()=>{if(!current())return;startedEvent=true;started=this.now();if(this.now()-this.lastTranscriptAt>=15000)this.message('No transcript received yet. Check microphone access and voice language, or tap Restart mic.','no-transcript');else this.message(state.done?'Ready — say “next” or “suivant”.':'Ready — say the country’s name.','listening');};
   recognition.onaudiostart=()=>{if(current()&&this.now()-this.lastTranscriptAt<15000)this.message(state.done?'Microphone on — say “next” or “suivant”.':'Microphone on — say the country’s name.','listening');};
   recognition.onspeechstart=()=>{if(current())this.message('Speech detected…','hearing');};
   recognition.onspeechend=finish;
   recognition.onresult=event=>{
    if(!current()||processed)return;
    if(this.key(this.state())!==signature){this.cancel();this.later();return;}
    const finals=[],partials=[];
    for(let index=event.resultIndex||0;index<event.results.length;index++){
     const result=event.results[index],text=String(result[0]?.transcript||'').trim();if(!text)continue;
     (result.isFinal?finals:partials).push(text);
    }
    if(finals.length){commit(finals.join(' '));return;}
    if(!partials.length)return;
    this.draft=partials.join(' ');this.lastTranscriptAt=this.now();this.options.transcript(this.draft,{interim:true});
    this.message('Hearing speech… pause briefly to submit, or tap Finish speaking.','hearing');
    if(this.settleTimer!==null)this.unschedule(this.settleTimer);
    if(!finishing)this.settleTimer=this.schedule(()=>{this.settleTimer=null;finish();},1800);
   };
   recognition.onerror=event=>{
    if(!current())return;
    if(['no-speech','aborted'].includes(event.error))return;
    const messages={
     'not-allowed':'Microphone or speech access was denied. Allow it in your browser settings, then tap Start voice.',
     'service-not-allowed':'Your browser’s speech service is unavailable. Try opening this site directly in Safari or Chrome, or type your answer.',
     'audio-capture':'No microphone is available. Check your microphone, then tap Start voice.',
     'network':'Speech recognition lost its connection. Check your connection, then tap Start voice.',
     'language-not-supported':'This speech language is unavailable. Choose another language, then tap Start voice.'
    };
    this.stop(messages[event.error]||'Voice recognition stopped. Tap Start voice to try again, or type your answer.');
   };
   recognition.onend=()=>{
    if(!current())return;if(this.draft){commit(this.draft);return;}this.release();
    this.shortEnds=!processed&&this.now()-started<1000?this.shortEnds+1:0;
    if(this.shortEnds>=5){this.stop('The browser keeps stopping the microphone. Tap Start voice to retry, or type your answer.');return;}
    this.message('Reconnecting microphone…','starting');this.later(350);
   };
   try{recognition.start();}catch{this.stop('The microphone could not start. Tap Start voice again, or check browser microphone access.');}
  }
  handle(transcript){
   if(!this.enabled)return;
   this.options.transcript(transcript);
   const command=clean(transcript),state=this.state();
   if(!state.available||state.blocked){this.stop();return;}
   if(['stop','stop listening','stop voice','microphone off','arrete','arreter','arrete le micro','coupe le micro'].includes(command)){this.stop();return;}
   const next=['next','next please','next one','next flag','next country','next command','next flag please','next country please','go next','continue','nexte','suivant','suivante','suivants','suivantes','au suivant','le suivant','pays suivant','drapeau suivant','prochain','prochaine'].includes(command);
   const uncover=['uncover','uncover country','uncover the country','reveal','reveal country','show answer','show the answer','devoile','devoiler','devoile le pays','reveler','revele le pays'].includes(command);
   this.processing=true;
   let message;
   try{
    if(state.done){
     if(next){this.options.next();message=this.text('Name this country.','Nommez ce pays.');}
     else message=this.text('Say next for another flag.','Dites suivant pour un autre drapeau.');
    }else if(next){message=this.text('Guess the country, or say uncover.','Nommez le pays, ou dites dévoile.');}
    else if(uncover){this.options.uncover();message=this.text('Country uncovered. Say next.','Pays dévoilé. Dites suivant.');}
    else{
     const result=this.options.guess(transcript);
     message=result.correct?this.text('Correct! Say next.','Correct ! Dites suivant.'):this.text('Not quite. Try again.','Pas tout à fait. Réessayez.');
    }
   }finally{this.processing=false;}
   const after=this.state();this.signature=this.key(after);
   if(!after.id){this.stop('Selection complete. Change filters or reset to play more flags.');return;}
   if(!after.remaining&&after.done){this.prompt(this.text('Well done. Selection complete.','Bravo. Sélection terminée.'),()=>this.stop('Selection complete. Change filters or reset to play more flags.'));return;}
   this.prompt(message);
  }
  prompt(message,complete){
   if(!this.enabled)return;
   const generation=this.generation;this.message(message,'feedback');if(/^Correct/.test(message))this.options.success?.();
   const finish=()=>{if(this.enabled&&generation===this.generation){if(complete)complete();else this.later(350);}};
   if(this.options.speak)this.options.speak(message,finish);else finish();
  }
 }
 if(typeof module!=='undefined'&&module.exports){module.exports=FlagVoiceController;return;}
 root.FlagVoiceController=FlagVoiceController;
 const button=document.getElementById('flag-voice-toggle'),panel=document.getElementById('flag-voice');if(!button||!panel)return;
 const status=document.getElementById('flag-voice-status'),heard=document.getElementById('flag-voice-heard'),language=document.getElementById('flag-voice-language'),spoken=document.getElementById('flag-voice-spoken');
 const restart=document.getElementById('flag-voice-restart'),finishButton=document.getElementById('flag-voice-finish');
 const Recognition=root.SpeechRecognition||root.webkitSpeechRecognition;
 language.value=(navigator.language||'en').startsWith('fr')?'fr-FR':'en-US';
 let speech=null,speechTimer=null,toneContext=null;
 const primeTone=()=>{try{const Audio=root.AudioContext||root.webkitAudioContext;if(!toneContext&&Audio)toneContext=new Audio();toneContext?.resume()?.catch(()=>{});}catch{}};
 const successTone=()=>{if(spoken.checked||!toneContext||toneContext.state!=='running')return;try{const now=toneContext.currentTime,osc=toneContext.createOscillator(),gain=toneContext.createGain();osc.frequency.setValueAtTime(880,now);osc.frequency.setValueAtTime(1174,now+.06);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.09,now+.01);gain.gain.exponentialRampToValueAtTime(.0001,now+.14);osc.connect(gain);gain.connect(toneContext.destination);osc.start(now);osc.stop(now+.15);osc.onended=()=>{osc.disconnect();gain.disconnect();};}catch{}};
 const cancelSpeech=()=>{if(speechTimer!==null)clearTimeout(speechTimer);speechTimer=null;if(speech){speech.onend=speech.onerror=null;speech=null;root.speechSynthesis?.cancel();}};
 const voice=new FlagVoiceController({
  Recognition,language:()=>language.value,
  state:()=>({available:flagMode&&countries.length>0,blocked:document.hidden||document.getElementById('info-dialog').open,id:selected?.properties.id||null,done:!!selected&&solved.has(selected.properties.id),revealed:!!selected&&revealed.has(selected.properties.id),remaining:flagMode?randomPool().length:0}),
  guess:text=>{document.getElementById('quiz-input').value=text;return submitGuess(text);},
  next:()=>randomCountry(),uncover:()=>uncoverCountry(),
  transcript:(text,{interim=false}={})=>{heard.textContent=(interim?'Hearing: “':'Heard: “')+text+'”';if(interim&&!document.getElementById('quiz-input').disabled)document.getElementById('quiz-input').value=text;},
  success:successTone,
  update:state=>{
   button.setAttribute('aria-pressed',String(state.active));button.querySelector('span').textContent=state.active?'Stop voice':'Start voice';
   panel.dataset.voiceState=state.phase;status.textContent=state.status;language.disabled=spoken.disabled=state.active;restart.hidden=!state.active;finishButton.hidden=!state.active;finishButton.disabled=!state.active||!voice.draft;
   if(!state.active&&toneContext?.state==='running')toneContext.suspend().catch(()=>{});
  },
  cancelSpeech,
  speak:(text,finish)=>{
   if(!spoken.checked||!root.speechSynthesis||!root.SpeechSynthesisUtterance){finish();return;}
   cancelSpeech();const utterance=new root.SpeechSynthesisUtterance(text);speech=utterance;utterance.lang=language.value;
   let finished=false;const done=()=>{if(finished||speech!==utterance)return;finished=true;cancelSpeech();finish();};
   utterance.onend=utterance.onerror=done;speechTimer=setTimeout(done,6000);
   try{root.speechSynthesis.speak(utterance);}catch{done();}
  }
 });
 root.GeominatorFlagVoice=voice;
 button.onclick=()=>{
  if(voice.active){voice.stop();return;}
  document.getElementById('quiz-input').blur();primeTone();voice.start();
 };
 restart.onclick=()=>{voice.stop();primeTone();voice.start();};finishButton.onclick=()=>voice.finishInput();
 if(!Recognition){button.disabled=true;status.textContent='Voice recognition is unavailable in this browser. You can still type your answers.';}
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&voice.active)voice.stop('Voice stopped while the page was hidden. Tap Start voice to continue.');});
 root.addEventListener('pagehide',()=>voice.stop());
})(typeof window==='undefined'?globalThis:window);
