// Exact product Worker/window boundary; no bearer, refresh token, raw user, or arbitrary RPC path.
// Entry loads and independently validates its own config before calling this installer.
import {checkedConfig,validPkceMessage,makeProductAdapter} from './beta-auth-core.mjs';
import {privateRpcArgs} from './beta-rpc-transport.mjs';
const fail=()=>Error('COMMUNITY_UNKNOWN');
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const msgId=x=>Number.isSafeInteger(x)&&x>0;
const codeOk=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{20,256}$/.test(x);
function commandValid(m){
 if(!exact(m,['kind','id','action','args'])||m.kind!=='command'||!msgId(m.id))return false;
 if(['begin','check','logout'].includes(m.action))return exact(m.args,[]);
 if(m.action==='exchange')return exact(m.args,['code'])&&codeOk(m.args.code);
 if(m.action==='private'){
  if(!exact(m.args,['action','args']))return false;
  try{privateRpcArgs(m.args.action,m.args.args);return true}catch{return false}
 }
 return false;
}
function resultValid(m){
 return exact(m,['kind','id','ok','value'])&&m.kind==='result'&&msgId(m.id)&&typeof m.ok==='boolean'&&(m.ok?m.value&&typeof m.value==='object':m.value===null);
}
export function installWorkerProtocol({target=globalThis,config,createClient,fetchImpl,now,cryptoImpl,adapterFactory=makeProductAdapter}){
 if(typeof target.addEventListener!=='function'||typeof target.postMessage!=='function'||typeof target.start==='function')throw fail();
 const c=checkedConfig(config);
 let pending=null,sequence=0,lastCommand=0,busy=false,closed=false;
 const send=m=>target.postMessage(m);
 const pkce=(method,key,value)=>{
  if(closed||pending||!validPkceMessage(method,key,value))throw fail();
  return new Promise((resolve,reject)=>{
   const id=++sequence,timer=setTimeout(()=>{pending=null;reject(fail())},2000);
   pending={id,method,key,resolve,reject,timer};
   send({kind:'storage',id,method,key,...(method==='set'?{value}:{})});
  });
 };
 const adapter=adapterFactory({createClient,config:c,pkce,fetchImpl,now,cryptoImpl});
 const close=()=>{closed=true;adapter.destroy();if(pending){clearTimeout(pending.timer);pending.reject(fail());pending=null}};
 const handle=async e=>{
  const m=e.data;if(closed)return;
  if(m?.kind==='storageAck'){
   if(!pending||!exact(m,['kind','id','ok','value'])||m.id!==pending.id||typeof m.ok!=='boolean'){close();return}
   const p=pending;pending=null;clearTimeout(p.timer);
   const valid=!m.ok?m.value===null:p.method==='get'?(m.value===null||validPkceMessage('set',p.key,m.value)):m.value===null;
   if(!valid||!m.ok){p.reject(fail());close();return}p.resolve(m.value);return;
  }
  if(!commandValid(m)||busy||m.id<=lastCommand){close();return}
  busy=true;lastCommand=m.id;
  let value=null,ok=false;
  try{
   switch(m.action){
   case 'begin':value=await adapter.begin();break;
   case 'exchange':value=await adapter.exchange(m.args.code);break;
   case 'check':value=await adapter.check();break;
   case 'private':value=await adapter.privateTransport(m.args.action,m.args.args);break;
   case 'logout':value=await adapter.logout();break;
   }
   ok=true;
  }catch{value=null}
  finally{busy=false}
  if(!closed)send({kind:'result',id:m.id,ok,value});
 };
 target.addEventListener('message',handle);
 return close;
}
// Window bridge only. Dedicated worker URL/factory supplied by trusted application entry, not users.
// Storage is sessionStorage and only exact transient PKCE keys. No writes to trainer/local saves.
export function makeWorkerClient({worker,storage,config,navigate,timeoutMs=25000}){
 const c=checkedConfig(config);
 if(!worker||typeof worker.postMessage!=='function'||typeof worker.terminate!=='function'||typeof storage?.getItem!=='function'||typeof navigate!=='function'||!Number.isSafeInteger(timeoutMs)||timeoutMs<1000||timeoutMs>30000)throw fail();
 let pending=null,sequence=0,lastStorage=0,closed=false,loginAttempted=false,exchangeAttempted=false,logoutAttempted=false;
 const close=()=>{if(closed)return;closed=true;worker.terminate();if(pending){clearTimeout(pending.timer);pending.reject(fail());pending=null}};
 const request=(action,args)=>{
  if(closed||pending)throw fail();const id=++sequence,m={kind:'command',id,action,args};if(!commandValid(m))throw fail();
  return new Promise((resolve,reject)=>{const timer=setTimeout(close,timeoutMs);pending={id,action,resolve,reject,timer};worker.postMessage(m)});
 };
 function handle(e){
  if(closed)return;const m=e.data;
  if(m?.kind==='storage'){
   if(!pending||!msgId(m.id)||m.id<=lastStorage||!exact(m,m.method==='set'?['kind','id','method','key','value']:['kind','id','method','key'])||!validPkceMessage(m.method,m.key,m.value)){close();return}
   lastStorage=m.id;let value=null,ok=false;
   try{
    if(m.method==='get'){value=storage.getItem(m.key);if(value!==null&&!validPkceMessage('set',m.key,value))throw fail()}
    else if(m.method==='set')storage.setItem(m.key,m.value);
    else storage.removeItem(m.key);
    ok=true;
   }catch{value=null}
   worker.postMessage({kind:'storageAck',id:m.id,ok,value});return;
  }
  if(!pending||!resultValid(m)||m.id!==pending.id){close();return}
  const p=pending;pending=null;clearTimeout(p.timer);
  if(m.ok)p.resolve(m.value);else p.reject(fail());
 }
 worker.addEventListener('message',handle);worker.addEventListener('error',close);worker.addEventListener('messageerror',close);
 function validAuth(x){if(!exact(x,['authenticated'])||typeof x.authenticated!=='boolean')throw fail();return x}
 function verifyRedirect(r){
  if(!exact(r,['redirect']))throw fail();const u=new URL(r.redirect),q=u.searchParams;
  if(u.origin!==c.supabase||u.pathname!=='/auth/v1/authorize'||u.hash||u.username||u.password||q.size!==4||q.get('provider')!=='discord'||q.get('redirect_to')!==c.callback||q.get('code_challenge_method')!=='s256'||!/^[A-Za-z0-9_-]{43}$/.test(q.get('code_challenge')??''))throw fail();
  return u.href;
 }
 return Object.freeze({
  auth:Object.freeze({
   check:async()=>validAuth(await request('check',{})),
   async login(){if(loginAttempted||exchangeAttempted||logoutAttempted)throw fail();loginAttempted=true;const url=verifyRedirect(await request('begin',{}));navigate(url);return undefined},
   async logout(){if(logoutAttempted)throw fail();logoutAttempted=true;const x=await request('logout',{});if(!exact(x,['accepted'])||typeof x.accepted!=='boolean')throw fail();close();return x}
  }),
  async complete(code){if(exchangeAttempted||loginAttempted||logoutAttempted)throw fail();exchangeAttempted=true;return validAuth(await request('exchange',{code}))},
  privateTransport:(action,args)=>request('private',{action,args}),close
 });
}
