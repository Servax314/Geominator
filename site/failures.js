(function(){
 'use strict';
 const providers=new Map();
 function show(id){
  const entry=providers.get(id);if(!entry)return;const {provider,kind}=entry;
  const values=provider()||[],unique=new Map();
  for(const item of values){if(item&&typeof item.name==='string'&&item.name)unique.set(item.id||item.name,item.name);}
  const names=[...unique.values()].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  showDialog(kind==='uncovered'?'Uncovered features':'Failed features','');
  const body=document.getElementById('dialog-content'),summary=document.createElement('p');summary.textContent=names.length?names.length+' '+kind+' feature'+(names.length===1?'':'s')+'.':'No '+kind+' features in this game.';body.append(summary);
  if(names.length){const list=document.createElement('ul');list.className='failure-list';for(const name of names){const li=document.createElement('li');li.textContent=name;list.append(li);}body.append(list);}
 }
 function register(id,provider,kind='failed'){
  const count=document.getElementById(id);if(!count)return;providers.set(id,{provider,kind});
  const control=count.parentElement;control.classList.add('failure-stat');control.setAttribute('role','button');control.setAttribute('tabindex','0');control.dataset.failureList=id;control.setAttribute('aria-label','View '+kind+' features');control.title='View '+kind+' features';
  control.onclick=()=>show(id);control.onkeydown=event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();event.stopPropagation();show(id);}else if(event.key==='Tab')event.stopPropagation();};
 }
 window.GeominatorFailures={register,registerUncovered:(id,provider)=>register(id,provider,'uncovered'),show};
})();
