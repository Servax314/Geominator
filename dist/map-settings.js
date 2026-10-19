(function(root){
 'use strict';
 const settings={width:1000,height:600,minZoom:1,maxZoom:20,zoomStep:1.7,copies:[-1,0,1]};
 // Island geography also includes countries sharing an island; quiz categories stay unchanged.
 const sharedIslandIds=new Set(['GBR','IRL','HTI','DOM','IDN','PNG','TLS','BRN','CYP']);
 settings.isIsland=(feature,categories=root.CountryCategories||[])=>sharedIslandIds.has(feature.properties.id)||categories.some(category=>category.id==='islands'&&category.countryIds.includes(feature.properties.id));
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
