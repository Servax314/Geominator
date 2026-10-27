import {authenticated,body} from '../../../../lib/api';
import {correctReview} from '../../../../lib/reviews-server.mjs';
export const dynamic='force-dynamic';
export function POST(request:Request){return authenticated(request,async context=>correctReview({...context,body:await body(request)}));}
