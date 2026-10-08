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
