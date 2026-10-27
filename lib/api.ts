import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../app/chatgpt-auth';
import { ApiError } from './reviews-server.mjs';
export const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'}});
export async function authenticated(request:Request,operation:(context:any)=>Promise<unknown>){
 try{
  const user=await getChatGPTUser();if(!user)throw new ApiError(401,'Sign in with ChatGPT to save and load your reviews.');
  if(!['GET','HEAD'].includes(request.method)){
   if(request.headers.get('origin')!==new URL(request.url).origin||request.headers.get('sec-fetch-site')==='cross-site')throw new ApiError(403,'Use this site to save reviews.');
   if(!request.headers.get('content-type')?.startsWith('application/json'))throw new ApiError(415,'JSON is required.');
  }
  return json(await operation({user,db:env.DB}));
 }catch(error:any){if(error instanceof ApiError)return json({error:error.message},error.status);console.error('Review operation failed',error?.message);return json({error:'The server could not save or load your review. Retry when connected.'},503);}
}
export async function body(request:Request){
 if(Number(request.headers.get('content-length')||0)>65536)throw new ApiError(413,'Review data is too large.');
 const reader=request.body?.getReader();if(!reader)throw new ApiError(400,'JSON is required.');let size=0;const chunks:Uint8Array[]=[];
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>65536){await reader.cancel();throw new ApiError(413,'Review data is too large.');}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 try{return JSON.parse(new TextDecoder().decode(bytes));}catch{throw new ApiError(400,'Invalid JSON.');}
}
