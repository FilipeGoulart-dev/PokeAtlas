import {checkedConfig} from './beta-auth-core.mjs';
export const ORIGIN='https://filipegoulart-dev.github.io',ENTRY=ORIGIN+'/PokeAtlas/#community',CALLBACK=ORIGIN+'/PokeAtlas/community-callback.html';
const fail=()=>Error('COMMUNITY_UNAVAILABLE');
export async function getSpaConfig(fetchImpl=fetch,here=globalThis.location){
 if(here?.origin!==ORIGIN)throw fail();
 const r=await fetchImpl('https://pokeatlas-community.vercel.app/api/community/v1/config',{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
 if(r.status!==200||!/^application\/json(?:;.*)?$/i.test(r.headers.get('content-type')??'')||!r.body)throw fail();
 const n=r.headers.get('content-length');if(n!==null&&(!/^[0-9]{1,8}$/.test(n)||Number(n)>16384))throw fail();
 const reader=r.body.getReader(),chunks=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;if(!(value instanceof Uint8Array)||size+value.length>16384){await reader.cancel();throw fail()}chunks.push(value);size+=value.length}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(size);let i=0;for(const x of chunks){bytes.set(x,i);i+=x.length}
 return checkedConfig(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
