import {authenticated,body} from '../../../lib/api';
import {loadReviews,saveReview} from '../../../lib/reviews-server.mjs';
export const dynamic='force-dynamic';
export function GET(request:Request){return authenticated(request,context=>{const q=new URL(request.url).searchParams;let filters;try{filters=q.has('filters')?JSON.parse(q.get('filters')!):undefined;}catch{filters={category:['invalid']};}return loadReviews({...context,filters,countryCollection:q.get('countryCollection')||undefined,extrasOnly:q.has('extrasOnly')?(q.get('extrasOnly')==='true'?true:q.get('extrasOnly')==='false'?false:q.get('extrasOnly')):undefined,queue:q.get('queue')||'due',limit:q.get('limit')||20});});}
export function POST(request:Request){return authenticated(request,async context=>saveReview({...context,body:await body(request)}));}
