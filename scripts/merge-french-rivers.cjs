// Add the department-river collection without replacing existing global routes or IDs.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),file=root+'/site/water-data.json';
const data=JSON.parse(fs.readFileSync(file)),extra=JSON.parse(fs.readFileSync(root+'/site/french-department-rivers.json'));
const departments=JSON.parse(fs.readFileSync(root+'/site/provinces/FRA.json')).features;
const globalRiverIds=new Set(require('./river-outline-review.json').rivers.map(r=>r.id));
const byId=new Map(data.features.map(f=>[f.properties.id,f]));let added=0;
for(const f of extra.features){
 const p=f.properties,old=byId.get(p.id);
 if(old&&globalRiverIds.has(p.id)){old.properties.departmentCodes=p.departmentCodes;old.properties.aliases=[...new Set([...old.properties.aliases,...p.aliases])];}
 else{if(old)data.features[data.features.indexOf(old)]=f;else{data.features.push(f);added++;}byId.set(p.id,f);}
 const entry=byId.get(p.id),c=entry.properties;
 c.frenchDepartmentRiver=true;
 const aliases=new Set(c.aliases);for(const name of [p.name,...p.aliases]){aliases.add('la '+name);aliases.add('le '+name);aliases.add("l'"+name);}c.aliases=[...aliases];
 const names=(c.departmentCodes||[]).map(code=>{const d=departments.find(f=>f.properties.code===code);if(!d)throw Error('Unknown department '+code);return d.properties.name+' ('+code+')';});
 const base=(c.outlineNote||'Named river course.').split(' Department names:')[0];c.outlineNote=base+' Department names: '+names.join(', ')+'.';
}
data.source.frenchDepartmentRivers=extra.source;
data.source.policy=data.source.policy.replace('Tributaries are excluded.','French department namesake tributaries are included.').replace('Separate tributaries are excluded;','French department namesake tributaries are included;');
fs.writeFileSync(file,JSON.stringify(data)+'\n');console.log('Merged '+extra.features.length+' department rivers ('+added+' new targets); '+data.features.length+' water features.');
