const assert=require('node:assert/strict');
const d3=require('../dist/vendor/d3.min.js');
const world=require('../dist/countries.json'),data=require('../dist/mode-data.json');
const projection=d3.geoEquirectangular().scale(1000/(2*Math.PI)).translate([500,300]);
const path=d3.geoPath(projection);
for(const f of [...world.countries,...world.background]){
 if(!f.geometry)continue;
 const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
 for(const polygon of polygons)if(d3.geoArea({type:'Polygon',coordinates:polygon})>2*Math.PI)polygon.forEach(r=>r.reverse());
 const rendered=path(f);assert.ok(rendered&&!/NaN|Infinity/.test(rendered),f.properties.name);
}
for(const [id,c] of Object.entries(data.countries))for(const capital of c.capitals){const point=projection(capital.point);assert.ok(point.every(Number.isFinite),id);}
// Catch accidental joins to same-named cities in a different country.
for(const [id,point] of Object.entries({FRA:[2.35,48.86],AUS:[149.13,-35.28],USA:[-77.04,38.9],GNQ:[10.82,1.58],PLW:[134.62,7.5],MNG:[106.91,47.92],CRI:[-84.08,9.93],ATG:[-61.85,17.12],VAT:[12.45,41.9]}))assert.ok(d3.geoDistance(data.countries[id].capitals[0].point,point)<.04,id+' capital pin');
console.log('Map checks passed: every country/background path renders finite geometry and every capital has valid map coordinates.');

const settings=require('../dist/map-settings.js');
assert.equal(settings.minZoom,1);assert.equal(settings.maxZoom,20);assert.equal(settings.zoomStep,1.7);
for(const f of world.countries){
 const current=d3.zoomIdentity.translate(-1500,-700).scale(4.2);
 const focused=settings.focus(d3,f,projection,path,current,{preserveZoom:true});
 assert.equal(focused.k,4.2);assert.ok(Number.isFinite(focused.x)&&Number.isFinite(focused.y));
 const automatic=settings.focus(d3,f,projection,path,current);
 assert.ok(automatic.k>=1&&automatic.k<=20);
}
for(const x of [-100000,0,100000]){const constrained=settings.constrain(d3,d3.zoomIdentity.translate(x,99999).scale(3));const center=(500-constrained.x)/constrained.k;assert.ok(center>=0&&center<1000);assert.equal(constrained.y,150);}
console.log('Shared map settings passed: all 200 focus transforms, preserved random scale, common zoom bounds and continuous horizontal panning.');

for(const f of world.countries){
 const projection=d3.geoMercator().rotate([-f.properties.point[0],0]).fitExtent([[85,55],[915,545]],f);
 const outline=d3.geoPath(projection)(f);assert.ok(outline&&!/NaN|Infinity/.test(outline),f.properties.name+' silhouette');
 const bounds=d3.geoPath(projection).bounds(f);assert.ok(bounds.flat().every(Number.isFinite));
 assert.ok(Math.max(bounds[1][0]-bounds[0][0],bounds[1][1]-bounds[0][1])>480,'Useful visible outline '+f.properties.name);
}
console.log('All 200 isolated country outlines fit with finite, visible geometry.');

const categories=require('../dist/categories.js');
for(const id of ['MDV','KIR','NRU','TUV','GBR','IRL','SGP'])assert.equal(settings.isIsland(world.countries.find(f=>f.properties.id===id),categories),true,id);
for(const id of ['VAT','MCO','AND','LIE','SMR'])assert.equal(settings.isIsland(world.countries.find(f=>f.properties.id===id),categories),false,id);
console.log('Island rendering classification preserves mainland microstate dots and includes island groups and shared islands.');

for(const id of ['MDV','KIR','NRU','TUV']){
 const f=world.countries.find(f=>f.properties.id===id),natural=path(f);
 for(const scale of [1,2,8,20]){const rendered=settings.landPath(d3,f,projection,scale,categories);assert.ok(rendered&&!/NaN|Infinity/.test(rendered),id+' visible island geometry');}
 assert.notEqual(settings.landPath(d3,f,projection,1,categories),natural,id+' gains visible land at world scale');
}
const nauru=world.countries.find(f=>f.properties.id==='NRU');assert.equal(settings.landPath(d3,nauru,projection,3/Math.max(path.bounds(nauru)[1][0]-path.bounds(nauru)[0][0],path.bounds(nauru)[1][1]-path.bounds(nauru)[0][1])+1,categories),path(nauru),'Zoom restores the natural polygon');
const monaco=world.countries.find(f=>f.properties.id==='MCO');assert.equal(settings.landPath(d3,monaco,projection,1,categories),path(monaco),'Mainland geometry is unchanged');
console.log('Minimum island land footprints render at every zoom and restore natural geometry as it becomes visible.');

const detail=require('../dist/country-detail-sources.json');assert.equal(Object.keys(detail.countries).length,27);
for(const [id,min] of Object.entries({VAT:150,MCO:800,SMR:900,LIE:2500,LCA:50,SGP:8000})){
 const f=world.countries.find(f=>f.properties.id===id),ps=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
 assert.ok(ps.reduce((n,p)=>n+p.reduce((n,r)=>n+r.length,0),0)>=min,id+' detailed silhouette');
 assert.ok(d3.geoArea(f)<.01,id+' remains land-sized, not a maritime outline');
}
assert.ok(d3.geoContains(world.countries.find(f=>f.properties.id==='MCO'),world.countries.find(f=>f.properties.id==='MCO').properties.point),'Monaco locator lies on land');
console.log('Detailed microstates retain land-sized extents, recognisable vertex detail and the Monaco locator.');

const cached=settings.cachedPath(d3,projection),sample=world.countries[0];assert.equal(cached(sample),d3.geoPath(projection)(sample));assert.equal(cached(sample),cached(sample));
for(const update of [()=>projection.rotate([35,0]),()=>projection.scale(200),()=>projection.translate([400,250]),()=>projection.precision(.2),()=>projection.clipAngle(80),()=>projection.clipExtent([[0,0],[800,500]])]){update();assert.equal(cached(sample),d3.geoPath(projection)(sample),'Cached paths follow projection changes');}
