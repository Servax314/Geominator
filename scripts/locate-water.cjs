// Derive deterministic click locators from the catalog geometry and the existing land mask.
const fs=require('node:fs'),d3=require('../dist/vendor/d3.min.js'),data=require('../dist/water-data.json'),world=require('../dist/countries.json');
function orient(f){if(['Polygon','MultiPolygon'].includes(f.geometry?.type)){const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;for(const coordinates of polys)if(d3.geoArea({type:'Polygon',coordinates})>2*Math.PI)coordinates.forEach(r=>r.reverse());}return f;}
const land=[...world.countries,...world.background].map(orient).map(f=>({f,b:d3.geoBounds(f)}));
function isLand(point){return land.some(({f,b})=>point[1]>=b[0][1]&&point[1]<=b[1][1]&&(b[0][0]<=b[1][0]?point[0]>=b[0][0]&&point[0]<=b[1][0]:point[0]>=b[0][0]||point[0]<=b[1][0])&&d3.geoContains(f,point));}
let adjusted=[];
for(const f of data.features){
 orient(f);const p=f.properties;
 if(p.point&&f.geometry.type==='Point')continue;
 let point;
 if(p.category==='rivers'){
  const line=f.geometry.coordinates.slice().sort((a,b)=>d3.geoLength({type:'LineString',coordinates:b})-d3.geoLength({type:'LineString',coordinates:a}))[0];
  const half=d3.geoLength({type:'LineString',coordinates:line})/2;let distance=0;point=line[0];
  for(let i=1;i<line.length;i++){const length=d3.geoDistance(line[i-1],line[i]);if(distance+length>=half){point=d3.geoInterpolate(line[i-1],line[i])((half-distance)/length);break;}distance+=length;}
 }else{
  point=d3.geoCentroid(f);
  if(p.category==='lakes'?!d3.geoContains(f,point):isLand(point)){
   const center=point;let found=false;
   for(const radius of [.01,.02,.04,.08,.16,.32,.64,1.28,2.56,5.12,10.24]){
    for(let angle=0;angle<360;angle+=15){const a=angle*Math.PI/180,candidate=[((center[0]+radius*Math.cos(a)/Math.max(.15,Math.cos(center[1]*Math.PI/180))+540)%360)-180,center[1]+radius*Math.sin(a)];if(candidate[1]>=-90&&candidate[1]<=90&&d3.geoContains(f,candidate)&&(p.category==='lakes'||!isLand(candidate))){point=candidate;found=true;break;}}
    if(found)break;
   }
   if(!found)throw Error('No water locator for '+p.name);adjusted.push(p.name);
  }
 }
 p.point=point.map(x=>Number(x.toFixed(5)));
}
data.source.locatorPolicy='River locators are half-way along the longest represented course. Marine locators use geographic centroids; centroids falling on the existing land mask are moved to a nearby water point inside the source region. Five Point features retain their individually referenced coordinates.';
fs.writeFileSync(require('node:path').resolve(__dirname,'../dist/water-data.json'),JSON.stringify(data)+'\n');console.log('Water locators derived; coastal adjustments:',adjusted.join(', '));
