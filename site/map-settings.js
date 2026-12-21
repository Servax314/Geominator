(function(root){
 'use strict';
 const settings={width:1000,height:600,minZoom:1,maxZoom:20,zoomStep:1.7,copies:[-1,0,1]};
 // Insert after land and before targets, once for each wrapped copy of the map.
 settings.borderLayer=world=>world.append('g').attr('class','province-context')
  .attr('pointer-events','none').attr('aria-hidden','true').attr('fill','none').attr('stroke-linejoin','round');
 const divisions=[
  {key:'states',country:'USA',zoom:2.8,width:1.1},
  {key:'regions',country:'FRA',zoom:4.8,width:1.35},
  {key:'departments',country:'FRA',zoom:9.5,width:0.75}
 ];
 let borders,loading;
 settings.zoomBorders=(zoom,group,path,outlineId)=>{
  const layers=group.selectAll('.province-context');
  const levels=divisions.filter(d=>!outlineId||d.country===outlineId).map(d=>({
   ...d,zoom:outlineId?(d.key==='departments'?2.8:1.6):d.zoom
  }));
  if(!levels.length||layers.empty())return;
  let scale=1,waiting=false;
  function paint(){
   for(const level of levels){
    const visible=scale>=level.zoom;
    if(level.visible===visible)continue;
    level.visible=visible;
    if(!level.lines&&!visible)continue;
    if(!level.lines){
     const geometry=borders[level.key];
     level.lines=layers.append('g').attr('class','province-'+level.key);
     // Contrasting casing keeps borders readable on both dark land and highlighted countries.
     for(const [color,width] of [['#c6dedb',level.width+1],['#182f39',level.width]]){
      level.lines.append('path').datum(geometry).attr('d',path).attr('vector-effect','non-scaling-stroke')
       .attr('stroke',color).attr('stroke-width',width).attr('stroke-opacity',color==='#182f39'?0.78:0.32);
     }
    }
    level.lines.attr('display',visible?null:'none');
   }
  }
  zoom.on(outlineId?'zoom.outlineBorders':'zoom.provinceBorders',event=>{
   scale=event.transform.k;
   if(borders){paint();return;}
   if(waiting||scale<levels[0].zoom)return;
   waiting=true;
   loading??=fetch('province-borders.json?v=1').then(response=>{
    if(!response.ok)throw Error('Province borders unavailable');
    return response.json();
   }).then(data=>{borders=data;});
   loading.then(paint,()=>{loading=null;waiting=false;});
  });
 };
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
