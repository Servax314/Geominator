(function(root){
 'use strict';
 const values=value=>value==null?[]:Array.isArray(value)?value:[value];
 const pack=list=>list.length===0?null:list.length===1?list[0]:list;
 const clean=(value,allowed)=>pack([...new Set(values(value).filter(x=>allowed.includes(x)))]);
 const has=(value,item)=>values(value).includes(item);
 const toggle=(value,item)=>pack(has(value,item)?values(value).filter(x=>x!==item):[...values(value),item]);
 function matches(country,filters,categories=root.CountryCategories||[]){
  const c=country.properties||country,id=c.countryId||c.id;
  return (!(root.GeominatorCountryCollections||root.window?.GeominatorCountryCollections)|| (root.GeominatorCountryCollections||root.window.GeominatorCountryCollections).includesCountry(country))&&(!values(filters.continent).length||has(filters.continent,c.region))&&(!values(filters.category).length||values(filters.category).some(key=>categories.some(category=>category.id===key&&category.countryIds.includes(id))));
 }
 const api={values,pack,clean,has,toggle,matches};if(typeof module==='object'&&module.exports)module.exports=api;else root.GeominatorFilters=api;
})(typeof globalThis==='object'?globalThis:this);
