import {authenticated} from '../../../../lib/api';
import {history} from '../../../../lib/reviews-server.mjs';
export const dynamic='force-dynamic';
export function GET(request:Request){return authenticated(request,context=>{const q=new URL(request.url).searchParams;return history({...context,cursor:q.get('cursor')||'',limit:q.get('limit')||50});});}
