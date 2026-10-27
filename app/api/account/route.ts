import {getChatGPTUser,chatGPTSignInPath,chatGPTSignOutPath} from '../../chatgpt-auth';
import {json} from '../../../lib/api';
export const dynamic='force-dynamic';
export async function GET(){const user=await getChatGPTUser();return json({authenticated:!!user,user:user?{id:user.userId,displayName:user.displayName}:null,signIn:chatGPTSignInPath('/'),signOut:chatGPTSignOutPath('/')});}
