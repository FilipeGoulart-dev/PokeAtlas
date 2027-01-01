import {makeWorkerClient} from './beta-worker-protocol.mjs';
import {createProductSessionController} from './beta-session-controller.mjs';
import {getSpaConfig,ORIGIN} from './spa-config.mjs';
import {STORAGE,validPkceMessage} from './beta-auth-core.mjs';
const fail=()=>Error('COMMUNITY_UNAVAILABLE'),nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
const capability='pokeatlas-community-callback-safe-v1';
export async function verifyCallbackSafeController(nav=navigator){
 const sw=nav.serviceWorker,ctr=sw?.controller;if(!ctr){if(sw&&typeof sw.getRegistration==='function'){const existing=await sw.getRegistration('/PokeAtlas/');if(existing?.active||existing?.waiting||existing?.installing||sw.controller)throw fail();}return null;}
 if(new URL(ctr.scriptURL).origin!==ORIGIN||new URL(ctr.scriptURL).pathname!=='/PokeAtlas/sw.js'||typeof MessageChannel!=='function')throw fail();
 const n=nonce(),ch=new MessageChannel();
 try{return await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(fail()),2000);ch.port1.onmessage=e=>{clearTimeout(timer);const x=e.data;if(!x||Object.keys(x).length!==3||x.kind!=='community-callback-capability'||x.nonce!==n||x.version!==capability||sw.controller!==ctr)reject(fail());else resolve(ctr)};try{ctr.postMessage({kind:'community-callback-capability-query',nonce:n},[ch.port2])}catch{clearTimeout(timer);reject(fail())}})}finally{ch.port1.close();ch.port2.close()}
}
// A readiness check never configures the API, touches PKCE or starts OAuth.
const preflightError=code=>Object.assign(fail(),{code});
async function requireLoginReady(){
 try{
  const sw=navigator.serviceWorker;
  if(sw&&!sw.controller)throw fail();
  return await verifyCallbackSafeController();
 }catch{throw preflightError('login_update_required')}
}
export async function loginReadiness(){
 if(standaloneLoginBlocked()||!exactProduction()||!/^#community(?:\?|$)/.test(location.hash))return 'unavailable';
 try{await requireLoginReady();return 'ready'}catch{return 'update_required'}
}
function beforeExplicitLogin(storage,now=Date.now()){
 const start=STORAGE+'-flow-start',index=STORAGE+'-flows-code-verifier',stamp=storage.getItem(start),flows=storage.getItem(index);
 if(stamp!==null){if(!validPkceMessage('set',start,stamp)||now<JSON.parse(stamp)||now-JSON.parse(stamp)<=120000)throw fail();}
 if(flows!==null){if(!validPkceMessage('set',index,flows))throw fail();for(const id of JSON.parse(flows))storage.removeItem(STORAGE+'-flow-'+id+'-code-verifier')}
 storage.removeItem(index);storage.removeItem(start);storage.removeItem(STORAGE+'-code-verifier');
}
let singleton=null,startedCallback=false;
export function standaloneLoginBlocked(){return globalThis.navigator?.standalone===true||globalThis.matchMedia?.('(display-mode: standalone)').matches===true||globalThis.matchMedia?.('(display-mode: window-controls-overlay)').matches===true}
function exactProduction(){return import.meta.env?.BASE_URL==='/PokeAtlas/'&&location.origin===ORIGIN&&location.pathname==='/PokeAtlas/'}
function makeBridge(){
 let config=null,controller=null,inFlight=null,callbackPromise=null,callbackFailed=false,navApproved=false,navController=null;
 async function ensure(){if(!config){inFlight??=getSpaConfig().then(x=>{config=x;return x}).finally(()=>{inFlight=null});await inFlight}
  controller??=createProductSessionController({newClient:()=>makeWorkerClient({worker:new Worker('/PokeAtlas/community/worker-spa-455d63759f8b50f2.mjs',{type:'module'}),storage:sessionStorage,config,navigate:url=>{if(!navApproved||standaloneLoginBlocked()||!exactProduction()||!/^#community(?:\?|$)/.test(location.hash)||(navigator.serviceWorker?.controller??null)!==navController)throw fail();navApproved=false;location.assign(url)}})});return controller;}
 const auth=Object.freeze({
  async check(){if(callbackPromise)await callbackPromise;if(callbackFailed)throw fail();return controller?controller.auth.check():{authenticated:false}},
  async login(){if(callbackPromise||callbackFailed||standaloneLoginBlocked()||!exactProduction()||!/^#community(?:\?|$)/.test(location.hash))throw fail();
   await requireLoginReady();
   try{beforeExplicitLogin(sessionStorage)}catch{throw preflightError('login_attempt_pending')}
   let c;try{c=await ensure()}catch{throw preflightError('login_preflight_unavailable')}
   navController=await requireLoginReady();navApproved=true;
   try{return await c.auth.login()}finally{navApproved=false}
  },
  async logout(){if(!controller||callbackPromise||callbackFailed)throw fail();return controller.auth.logout()}
 });
 return Object.freeze({auth,privateTransport:(action,args)=>{if(!controller||callbackPromise||callbackFailed)throw fail();return controller.privateTransport(action,args)},
  complete(code){if(callbackPromise||callbackFailed||standaloneLoginBlocked()||!exactProduction()||location.hash!=='#community'||typeof code!=='string'||!/^[A-Za-z0-9_-]{20,256}$/.test(code))throw fail();
   callbackPromise=(async()=>{await verifyCallbackSafeController();const c=await ensure();await c.complete(code)})().catch(()=>{callbackFailed=true;throw fail()}).finally(()=>{callbackPromise=null});return callbackPromise;},
  denyCallback(){callbackFailed=true}
 });
}
export function getSpaBridge(){if(!exactProduction())return null;return singleton??=makeBridge()}
export function prepareSpaCallback(code){if(startedCallback)throw fail();startedCallback=true;const b=getSpaBridge();if(!b)throw fail();if(code===null){b.denyCallback();return Promise.resolve()}return b.complete(code)}
