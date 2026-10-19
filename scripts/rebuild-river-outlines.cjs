// Apply the reviewed main-course selections without rebuilding other Water features.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),d3=require('../dist/vendor/d3.min.js');
const review=require('./river-outline-review.json'),data=require('../dist/water-data.json'),raw=fs.readFileSync(process.argv[2]),source=JSON.parse(raw).features;
const round=point=>point.map(x=>Number(x.toFixed(5)));
for(const entry of review.rivers){
 const f=data.features.find(f=>f.properties.id===entry.id);if(!f)throw Error(entry.id);
 const records=source.filter(s=>entry.sourceRiverIds.includes(s.properties.rivernum));
 const coordinates=[],lakeConnectorIndexes=[],selectedRecords=[];
 for(const record of records){
  const g=record.geometry;if(!g)continue;
  const lines=(g.type==='MultiLineString'?g.coordinates:[g.coordinates]).filter(l=>l.length>=2);
  if(!lines.length)continue;
  selectedRecords.push({riverId:record.properties.rivernum,kind:record.properties.featurecla,name:record.properties.name});
  for(const line of lines){if(record.properties.featurecla==='Lake Centerline')lakeConnectorIndexes.push(coordinates.length);coordinates.push(line.map(round));}
 }
 if(!coordinates.length)throw Error('No river lines: '+entry.id);
 f.geometry={type:'MultiLineString',coordinates};Object.assign(f.properties,{segments:selectedRecords.length,sourceRiverIds:entry.sourceRiverIds,lakeConnectorIndexes,outlineNote:entry.note});
 const line=coordinates.slice().sort((a,b)=>d3.geoLength({type:'LineString',coordinates:b})-d3.geoLength({type:'LineString',coordinates:a}))[0];
 const half=d3.geoLength({type:'LineString',coordinates:line})/2;let distance=0,point=line[0];
 for(let i=1;i<line.length;i++){const length=d3.geoDistance(line[i-1],line[i]);if(distance+length>=half){point=d3.geoInterpolate(line[i-1],line[i])((half-distance)/length);break;}distance+=length;}
 f.properties.point=round(point);entry.selectedRecords=selectedRecords;
}
data.source.riverOutlineReview={date:review.reviewed,policy:review.policy,sourceURL:data.source.rivers.url,sha256:crypto.createHash('sha256').update(raw).digest('hex'),references:review.references};
data.source.policy=data.source.policy.replace('Tributaries are excluded.','Separate tributaries are excluded; named upper-course continuations are retained. Lake/reservoir connectors are schematic and drawn dashed.');
fs.writeFileSync(path.resolve(__dirname,'../dist/water-data.json'),JSON.stringify(data)+'\n');
fs.writeFileSync(path.resolve(__dirname,'../dist/river-outline-review.json'),JSON.stringify(review,null,2)+'\n');
console.log('Reviewed and rebuilt all '+review.rivers.length+' river outlines.');
