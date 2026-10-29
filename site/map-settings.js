(function(root){
 'use strict';
 const settings={width:1000,height:600,minZoom:1,maxZoom:20,zoomStep:1.7,copies:[-1,0,1]};
 // Island geography also includes countries sharing an island; quiz categories stay unchanged.
 const sharedIslandIds=new Set(['GBR','IRL','HTI','DOM','IDN','PNG','TLS','BRN','CYP']);
 settings.isIsland=(feature,categories=root.CountryCategories||[])=>feature.properties.isIsland===true||sharedIslandIds.has(feature.properties.id)||categories.some(category=>category.id==='islands'&&category.countryIds.includes(feature.properties.id));
 // Give subpixel island polygons a small land footprint rather than a bright border.
 // The minimum is in screen pixels and falls away naturally as the map zooms in.
 // Each repeated world copy shares projected geometry. Invalidate when projection changes.
 const projectionKey=p=>[...p.rotate(),p.scale(),...p.translate(),p.precision(),p.clipAngle(),JSON.stringify(p.clipExtent())].join(',');
 settings.cachedPath=(d3,projection)=>{
  const path=d3.geoPath(projection);let key=null,cache=new WeakMap();
  const render=feature=>{const next=projectionKey(projection);if(next!==key){key=next;cache=new WeakMap();}if(!cache.has(feature))cache.set(feature,path(feature));return cache.get(feature);};
  for(const method of ['bounds','area','centroid','measure'])render[method]=feature=>path[method](feature);
  return render;
 };
 const landCache=new WeakMap();
 settings.landPath=(d3,feature,projection,scale=1,categories=root.CountryCategories||[])=>{
  const geo=d3.geoPath(projection);
  if(!settings.isIsland(feature,categories)||!feature.geometry)return geo(feature);
  let cache=landCache.get(projection);const orientation=projectionKey(projection);
  if(!cache||cache.orientation!==orientation){cache={orientation,features:new WeakMap()};landCache.set(projection,cache);}
  let parts=cache.features.get(feature);
  if(!parts){
   const polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;
   parts=polygons.map(coordinates=>{
    const polygon={type:'Polygon',coordinates},bounds=geo.bounds(polygon),original=geo(polygon)||'';
    const span=Math.max(bounds[1][0]-bounds[0][0],bounds[1][1]-bounds[0][1]),commands=[];
    if(Number.isFinite(span)&&span>0&&span<3)d3.geoPath(projection).context({moveTo(x,y){commands.push(['moveTo',x,y]);},lineTo(x,y){commands.push(['lineTo',x,y]);},closePath(){commands.push(['closePath']);}})(polygon);
    return {original,span,commands,cx:(bounds[0][0]+bounds[1][0])/2,cy:(bounds[0][1]+bounds[1][1])/2};
   });cache.features.set(feature,parts);
  }
  if(parts.renderedScale===scale)return parts.rendered;
  parts.renderedScale=scale;
  return parts.rendered=parts.map(({original,span,commands,cx,cy})=>{
   if(!commands.length||span*scale>=3)return original;
   const factor=3/(span*scale),out=d3.path();
   for(const [op,x,y] of commands)if(op==='closePath')out.closePath();else out[op](cx+(x-cx)*factor,cy+(y-cy)*factor);
   return out.toString();
  }).join('');
 };
 settings.clamp=scale=>Math.max(settings.minZoom,Math.min(settings.maxZoom,scale));
 settings.constrain=(d3,transform)=>{
  const center=((500-transform.x)/transform.k%settings.width+settings.width)%settings.width;
  return d3.zoomIdentity.translate(500-center*transform.k,Math.max(600-550*transform.k,Math.min(50*transform.k,transform.y))).scale(transform.k);
 };
 settings.focus=(d3,feature,projection,path,current,{preserveZoom=false,point=feature.properties.point}={})=>{
  const projected=projection(point),center=(500-current.x)/current.k;
  const x=projected[0]+Math.round((center-projected[0])/settings.width)*settings.width;
  let span=50;
  if(feature.geometry){const bounds=path.bounds(feature),geographicBounds=d3.geoBounds(feature);const crossesSeam=geographicBounds[1][0]<geographicBounds[0][0];const width=crossesSeam?(360+geographicBounds[1][0]-geographicBounds[0][0])*settings.width/360:bounds[1][0]-bounds[0][0];span=Math.max(width,(bounds[1][1]-bounds[0][1])*1.6);}
  const scale=settings.clamp(preserveZoom?current.k:feature.properties.small?12:Math.max(2.2,Math.min(10,650/Math.max(span,50))));
  return d3.zoomIdentity.translate(500-x*scale,300-projected[1]*scale).scale(scale);
 };
 if(typeof module==='object'&&module.exports)module.exports=settings;else root.GeominatorMap=settings;
})(typeof globalThis==='object'?globalThis:this);
