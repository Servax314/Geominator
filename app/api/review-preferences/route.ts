import {authenticated,body} from '../../../lib/api';
import {loadPreferences,savePreferences} from '../../../lib/reviews-server.mjs';
export const dynamic='force-dynamic';
export function GET(request:Request){return authenticated(request,loadPreferences);}
export function PUT(request:Request){return authenticated(request,async context=>savePreferences({...context,value:await body(request)}));}
