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
 function judge(item,payload,allNames=[]){
  if(payload.revealed)return {recalled:false,rating:'Again',typos:[]};
  if(payload.style==='selfcheck')return {recalled:payload.recalled===true,rating:payload.recalled===true&&!payload.hintUsed?'Good':'Again',typos:[]};
  if(item.challenge==='city-location'){
   const a=payload.point,b=item.point;if(!Array.isArray(a)||a.length!==2||!a.every(Number.isFinite)||Math.abs(a[0])>180||Math.abs(a[1])>90)return {recalled:false,rating:'Again',typos:[]};
   const rad=Math.PI/180,h=Math.sin((b[1]-a[1])*rad/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin((b[0]-a[0])*rad/2)**2,km=6371.0088*2*Math.asin(Math.sqrt(Math.min(1,h)));
   return {recalled:km<=100,rating:km<=100&&!payload.hintUsed?'Good':'Again',distanceKm:km,typos:[]};
  }
  const found=new Set(),typos=[];let wrong=false;
  for(const text of payload.answers||[]){const matches=item.answers.map((answer,i)=>({...match(text,answer,allNames),i})).filter(x=>x.correct);const result=matches.find(x=>!found.has(x.i));if(!result){wrong=true;continue;}found.add(result.i);if(result.typo)typos.push({typed:text,accepted:item.answers[result.i].name});}
  const recalled=!wrong&&found.size===item.answers.length;return {recalled,rating:recalled&&!payload.hintUsed?'Good':'Again',typos,found:found.size};
 }
 function filter(items,filters={}){
  const vals=x=>x==null?[]:Array.isArray(x)?x:[x];
  return items.filter(item=>(!vals(filters.continent).length||vals(filters.continent).includes(item.region))&&(!vals(filters.category).length||vals(filters.category).some(c=>item.categories.includes(c)))&&(!vals(filters.challenges).length||vals(filters.challenges).includes(item.challenge))&&(filters.collection!=='capitals'||!item.majorOnly));
 }
 const api={normalize,distance,match,judge,filter};if(typeof module==='object'&&module.exports)module.exports=api;else root.GeominatorReviewCore=api;
})(typeof globalThis==='object'?globalThis:this);
