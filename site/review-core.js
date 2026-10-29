(function(root){
 'use strict';
 const normalize=s=>String(s||'').replace(/[øØ]/g,'o').replace(/[łŁ]/g,'l').replace(/[æÆ]/g,'ae').replace(/[œŒ]/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]/g,'');
 function distance(a,b){const x=normalize(a),y=normalize(b),rows=Array.from({length:x.length+1},()=>Array(y.length+1).fill(0));for(let i=0;i<=x.length;i++)rows[i][0]=i;for(let j=0;j<=y.length;j++)rows[0][j]=j;for(let i=1;i<=x.length;i++)for(let j=1;j<=y.length;j++){rows[i][j]=Math.min(rows[i-1][j]+1,rows[i][j-1]+1,rows[i-1][j-1]+(x[i-1]===y[j-1]?0:1));if(i>1&&j>1&&x[i-1]===y[j-2]&&x[i-2]===y[j-1])rows[i][j]=Math.min(rows[i][j],rows[i-2][j-2]+1);}return rows[x.length][y.length];}
 const cachedNames=new WeakMap();
 function nameSet(names){if(names instanceof Set)return names;if(!cachedNames.has(names))cachedNames.set(names,new Set(names.map(normalize)));return cachedNames.get(names);}
 function match(text,answer,allNames=[]){
  const value=normalize(text),canonical=normalize(answer.name);if(!value)return {correct:false};if(value===canonical)return {correct:true,typo:false,name:answer.name};
  if((answer.aliases||[]).some(alias=>normalize(alias)===value))return {correct:false,alternate:true};
  if(nameSet(allNames).has(value))return {correct:false};
  const differences=[...canonical].map((ch,i)=>ch===value[i]?-1:i).filter(i=>i>=0),shortSwap=canonical.length===4&&value.length===4&&differences.length===2&&differences[1]===differences[0]+1&&canonical[differences[0]]===value[differences[1]]&&canonical[differences[1]]===value[differences[0]];
  const limit=canonical.length<5?(shortSwap?1:0):canonical.length<9?1:2;
  const close=limit>0&&Math.abs(value.length-canonical.length)<=limit&&distance(value,canonical)<=limit;return {correct:close,typo:close,name:answer.name};
 }
 // These are product grading heuristics, not FSRS equations. FSRS receives only the rating.
 function timing(item,style){
  const easyMs=style==='selfcheck'?5000:item.challenge==='city-location'?10000:item.answers.reduce((sum,a)=>sum+6000+100*normalize(a.name).length,0);
  return {easyMs,hardMs:easyMs*3};
 }
 function judge(item,payload,allNames=[]){
  const found=new Set(),typos=[];let wrong=false,distanceKm=null,recalled=false;
  const location=point=>{if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))return Infinity;const b=item.point,rad=Math.PI/180,h=Math.sin((b[1]-point[1])*rad/2)**2+Math.cos(point[1]*rad)*Math.cos(b[1]*rad)*Math.sin((b[0]-point[0])*rad/2)**2;return 6371.0088*2*Math.asin(Math.sqrt(Math.min(1,h)));};
  function accept(text,target){if(item.acceptedNames?.some(name=>normalize(name)===normalize(text))&&!target.has(0))return {correct:true,typo:false,i:0,name:item.answers[0].name};const matches=item.answers.map((answer,i)=>({...match(text,answer,allNames),i})).filter(x=>x.correct);return matches.find(x=>!target.has(x.i));}
  if(payload.style==='selfcheck')recalled=payload.recalled===true;
  else if(item.challenge==='city-location'){distanceKm=location(payload.point);recalled=distanceKm<=100;}
  else {for(const text of payload.answers||[]){const result=accept(text,found);if(!result){wrong=true;continue;}found.add(result.i);if(result.typo)typos.push({typed:text,accepted:item.answers[result.i].name});}recalled=!wrong&&found.size===item.answers.length;}
  let incorrectGuesses=0;const seen=new Set();
  for(const guess of payload.guesses||[]){if(item.challenge==='city-location'){if(location(guess.point)>100)incorrectGuesses++;}else{const matched=accept(guess.answer,seen);if(matched)seen.add(matched.i);else incorrectGuesses++;}}
  const limits=timing(item,payload.style),duration=payload.durationMs||0;let rating='Good',reason='Recalled without help';
  if(payload.revealed||payload.hintUsed||!recalled||incorrectGuesses){rating='Again';reason=payload.revealed?'Answer uncovered':payload.hintUsed?'Hint used':incorrectGuesses?'An earlier guess was incorrect':'Not recalled';}
  else if(payload.style==='selfcheck'&&payload.selfRating){rating=payload.selfRating;reason='Self-assessed recall';}
  else if(duration>limits.hardMs){rating='Hard';reason='Recalled with hesitation';}
  else if(duration>0&&duration<=limits.easyMs){rating='Easy';reason='Fast, unaided recall';}
  if(payload.revealed)recalled=false;
  return {recalled,rating,reason,typos,found:found.size,distanceKm:Number.isFinite(distanceKm)?distanceKm:null,guesses:(payload.guesses||[]).length,incorrectGuesses};
 }
 function filter(items,filters={}){
  const vals=x=>x==null?[]:Array.isArray(x)?x:[x];
  return items.filter(item=>(!item.countryCollections||item.countryCollections.includes(filters.countryCollection||'base'))&&(!vals(filters.challenges).length||vals(filters.challenges).includes(item.challenge))&&(!vals(filters.collections??filters.collection).length||vals(filters.collections??filters.collection).includes('extended')||!item.majorOnly)&&
   (item.countryScopes||[{region:item.region,categories:item.categories,extra:item.extraCountryIds?.length>0}]).some(scope=>(!filters.extrasOnly||filters.countryCollection==='iso'&&scope.extra)&&(!vals(filters.continent).length||vals(filters.continent).includes(scope.region))&&(!vals(filters.category).length||vals(filters.category).some(c=>scope.categories.includes(c)))));
 }
 const api={normalize,distance,match,judge,timing,filter};if(typeof module==='object'&&module.exports)module.exports=api;else root.GeominatorReviewCore=api;
})(typeof globalThis==='object'?globalThis:this);
