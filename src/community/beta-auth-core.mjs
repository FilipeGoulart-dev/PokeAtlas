// Product beta candidate; native V4 Worker heritage. Inert unless separately approved configuration enables it.
import {privateRpcNames,validUuid,makePrivateTransport} from './beta-rpc-transport.mjs';
export const STORAGE='pokeatlas-community-spa-v1';
const FLOW_START=STORAGE+'-flow-start';
const hex32=/^[a-f0-9]{32}$/;
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const fail=()=>Error('COMMUNITY_UNKNOWN');
const keyType=k=>k===FLOW_START?'flowStart':k===STORAGE||k===STORAGE+'-user'?'memory':k===STORAGE+'-code-verifier'||new RegExp('^'+STORAGE+'-flow-[a-f0-9]{32}-code-verifier$').test(k)?'verifier':k===STORAGE+'-flows-code-verifier'?'index':null;
export function validPkceMessage(method,key,value){
 const kind=keyType(key);if(!['verifier','index','flowStart'].includes(kind)||!['get','set','remove'].includes(method))return false;
 if(method!=='set')return value===undefined;
 try{const v=JSON.parse(value);return kind==='flowStart'?Number.isSafeInteger(v)&&v>0:kind==='verifier'?typeof v==='string'&&/^[a-f0-9]{112}$/.test(v):Array.isArray(v)&&v.length<=1&&v.every(x=>hex32.test(x));}catch{return false}
}
export function splitStorage(pkce){
 const memory=new Map();
 return {
  storage:{
   async getItem(k){const t=keyType(k);if(t==='memory')return memory.get(k)??null;if(!t)throw fail();const v=await pkce('get',k);if(v!==null&&!validPkceMessage('set',k,v))throw fail();return v},
   async setItem(k,v){const t=keyType(k);if(t==='memory'){memory.set(k,v);return}if(!validPkceMessage('set',k,v))throw fail();await pkce('set',k,v)},
   async removeItem(k){const t=keyType(k);if(t==='memory'){memory.delete(k);return}if(!validPkceMessage('remove',k))throw fail();await pkce('remove',k)}
  },
  emptyMemory(){memory.clear()},
 };
}
export function checkedConfig(c){
 if(!exact(c,['enabled','logoutApproved','origin','entry','callback','supabase','key','schema'])||c.enabled!==true||c.logoutApproved!==true||c.origin!=='https://filipegoulart-dev.github.io'||c.entry!=='https://filipegoulart-dev.github.io/PokeAtlas/#community'||c.callback!=='https://filipegoulart-dev.github.io/PokeAtlas/community-callback.html'||c.supabase!=='https://xxqdgdfiefbehdkacpqj.supabase.co'||typeof c.key!=='string'||!/^sb_publishable_[A-Za-z0-9_-]{20,128}$/.test(c.key)||c.schema!=='community_beta_api')throw fail();
 return Object.freeze({...c});
}
const names=new Set(privateRpcNames);
export function makeSdkAdapter({createClient,config,pkce,fetchImpl=fetch,now=Date.now,cryptoImpl=globalThis.crypto}){
 // Auth MUST run in dedicated worker, not Window: SDK persistSession true broadcasts
 // session on browser window; in worker isBrowser() false. Enforce environment here.
 if(typeof window!=='undefined'||typeof document!=='undefined'||typeof cryptoImpl?.subtle?.digest!=='function'||typeof cryptoImpl?.getRandomValues!=='function')throw fail();
 const c=checkedConfig(config),s=splitStorage(pkce);
 let token=null,exp=0,authClient=null,rpcClient=null,exchanged=false,started=false,logoutStarted=false,dead=false,transportUsed=false;
 const scope={kind:null,name:null,called:false,status:null};
 function admit(kind,name=null){if(scope.kind!==null)throw fail();scope.kind=kind;scope.name=name;scope.called=false;scope.status=null}
 function reset(){scope.kind=null;scope.name=null;scope.called=false;scope.status=null}
 async function transport(input,init={}){
  const u=new URL(typeof input==='string'?input:input.url??input.href),h=new Headers(init.headers??input?.headers??{});
  const method=String(init.method??input?.method??'GET').toUpperCase();
  if(dead||scope.called||u.origin!==c.supabase||u.hash||u.username||u.password||method!=='POST'||h.get('apikey')!==c.key)throw fail();
  if(scope.kind==='exchange'){if(u.pathname!=='/auth/v1/token'||u.search!=='?grant_type=pkce'||transportUsed)throw fail();transportUsed=true}
  else if(scope.kind==='rpc'){if(u.pathname!=='/rest/v1/rpc/'+scope.name||u.search||!names.has(scope.name)||h.get('authorization')!=='Bearer '+token||h.get('content-profile')!==c.schema)throw fail()}
  else if(scope.kind==='logout'){if(u.pathname!=='/auth/v1/logout'||u.search!=='?scope=local'||h.get('authorization')!=='Bearer '+token)throw fail()}
  else throw fail();
  scope.called=true;
  const limit=AbortSignal.timeout(15000),signal=init.signal?AbortSignal.any([limit,init.signal]):limit;
  const response=await fetchImpl(input,{...init,headers:h,method,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal});scope.status=response.status;return response;
 }
 const auth=()=>authClient??=createClient(c.supabase,c.key,{auth:{flowType:'pkce',persistSession:true,storage:s.storage,storageKey:STORAGE,autoRefreshToken:false,detectSessionInUrl:false,debug:false,experimental:{appendPkceFlowIdToRedirects:false}},global:{fetch:transport},db:{retry:false}});
 function destroy(){dead=true;token=null;exp=0;s.emptyMemory();rpcClient=null;authClient=null}
 function validToken(){return !dead&&typeof token==='string'&&now()<exp}
 const out={
  async begin(){
   if(started||exchanged||dead)throw fail();started=true;
   try{
    if(await pkce('get',FLOW_START)!==null)throw fail();
    const r=await auth().auth.signInWithOAuth({provider:'discord',options:{redirectTo:c.callback,skipBrowserRedirect:true}});
    if(r.error||!hex32.test(r.data?.flowId??''))throw fail();
    const url=new URL(r.data.url),q=url.searchParams;
    if(url.origin!==c.supabase||url.pathname!=='/auth/v1/authorize'||url.hash||url.username||url.password||q.size!==4||q.get('provider')!=='discord'||q.get('redirect_to')!==c.callback||q.get('code_challenge_method')!=='s256'||!/^[A-Za-z0-9_-]{43}$/.test(q.get('code_challenge')??''))throw fail();
    const flow=await pkce('get',STORAGE+'-flows-code-verifier');
    if(flow===null||JSON.parse(flow).length!==1||JSON.parse(flow)[0]!==r.data.flowId||!validPkceMessage('set',STORAGE+'-flow-'+r.data.flowId+'-code-verifier',await pkce('get',STORAGE+'-flow-'+r.data.flowId+'-code-verifier')))throw fail();
    const stamp=JSON.stringify(now());if(!validPkceMessage('set',FLOW_START,stamp))throw fail();await pkce('set',FLOW_START,stamp);
    return {redirect:url.href};
   }catch{destroy();throw fail()}
  },
  async exchange(code){
   if(started||exchanged||dead||typeof code!=='string'||!/^[A-Za-z0-9_-]{20,256}$/.test(code))throw fail();exchanged=true;
   try{
    const rawStart=await pkce('get',FLOW_START);
    if(rawStart===null||!validPkceMessage('set',FLOW_START,rawStart))throw fail();const startedAt=JSON.parse(rawStart);
    if(now()<startedAt||now()-startedAt>120000)throw fail();await pkce('remove',FLOW_START);
    const index=JSON.parse(await pkce('get',STORAGE+'-flows-code-verifier'));
    if(!Array.isArray(index)||index.length!==1||!hex32.test(index[0]))throw fail();
    admit('exchange');const r=await auth().auth.exchangeCodeForSession(code,{flowId:index[0]});
    const ss=r.data?.session;
    if(r.error||!scope.called||!ss||typeof ss.access_token!=='string'||ss.access_token.length>8192||!ss.access_token.includes('.')||!Number.isSafeInteger(ss.expires_at)||ss.expires_at*1000<=now()||ss.user?.is_anonymous!==false)throw fail();
    token=ss.access_token;exp=Math.min(ss.expires_at*1000,now()+3600000);s.emptyMemory();
    // RPC client uses an explicit in-memory accessToken, never getSession()/refresh.
    // No channels, storage, or functions calls are exposed by adapter.
    rpcClient=createClient(c.supabase,c.key,{accessToken:async()=>validToken()?token:null,
      db:{schema:c.schema,retry:false},global:{fetch:transport},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    return {authenticated:true};
   }catch{destroy();throw fail()}finally{reset()}
  },
  async rpc(name,args){
   if(!validToken()||!rpcClient||!names.has(name)||!args||typeof args!=='object'||Array.isArray(args))throw fail();
   admit('rpc',name);
   try{const r=await rpcClient.rpc(name,args).retry(false);
    if(r.error&&scope.called&&scope.status===401){destroy();return {status:401,body:{error:{code:'unauthorized'}}}}
    if(r.error||!scope.called||!r.data||typeof r.data!=='object')throw fail();
    return r.data;
   }catch{throw fail()}finally{reset()}
  },
  async logoutLocal(){
   if(!c.logoutApproved||logoutStarted)throw fail();if(!validToken()||!authClient){destroy();return {accepted:false}}logoutStarted=true;admit('logout');
   let accepted=false;
   try{const r=await authClient.auth.admin.signOut(token,'local');accepted=scope.called&&scope.status===204&&!r.error;return {accepted};}
   catch{return {accepted:false}}finally{reset();destroy()}
  },
  sessionActive:validToken,
  destroy
 };
 return out;
}

// Factory result only for dedicated Worker; window must not receive the raw sdk adapter.
export function makeProductAdapter(options){
 const sdk=makeSdkAdapter(options),transport=makePrivateTransport(sdk);
 return Object.freeze({
   begin:()=>sdk.begin(),exchange:code=>sdk.exchange(code),
   check:()=>transport.check(),privateTransport:(action,args)=>transport.privateTransport(action,args),
   logout:()=>sdk.logoutLocal(),destroy:()=>sdk.destroy()
 });
}
