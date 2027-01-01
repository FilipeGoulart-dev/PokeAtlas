// Product app lifecycle wrapper. Per-worker PKCE/auth core stays one-use.
// Each explicit login starts a fresh dedicated Worker only when local state is known inactive.
// No auth tokens, refresh, local saves, hidden retry, or provider/global logout.
const fail=()=>Error('COMMUNITY_UNKNOWN');
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const authValue=x=>exact(x,['authenticated'])&&typeof x.authenticated==='boolean';
const logoutValue=x=>exact(x,['accepted'])&&typeof x.accepted==='boolean';
const codeOk=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{20,256}$/.test(x);
export function createProductSessionController({newClient}){
 if(typeof newClient!=='function')throw fail();
 let client=null,state='inactive',busy=false,callbackUsed=false,disposed=false;
 const reset=(next='inactive')=>{try{client?.close()}finally{client=null;state=next}};
 function admit(){if(disposed||busy)throw fail();busy=true}
 function choose(){
  if(client!==null)throw fail();
  const c=newClient();if(!c||typeof c.auth?.check!=='function'||typeof c.auth?.login!=='function'||typeof c.auth?.logout!=='function'||typeof c.privateTransport!=='function'||typeof c.complete!=='function'||typeof c.close!=='function')throw fail();
  client=c;return c;
 }
 async function complete(code){
  if(callbackUsed||state!=='inactive'||!codeOk(code))throw fail();admit();callbackUsed=true;
  try{const c=choose();state='checking';const value=await c.complete(code);if(!authValue(value)||value.authenticated!==true)throw fail();state='active';return value}
  catch{reset('unknown');throw fail()}finally{busy=false}
 }
 const auth=Object.freeze({
  async check(){
   admit();
   try{
    if(state==='inactive')return {authenticated:false};
    if(state!=='active')throw fail();
    const r=await client.auth.check();if(!authValue(r))throw fail();if(!r.authenticated)reset();return r;
   }finally{busy=false}
  },
  async login(){
   if(state!=='inactive')throw fail();admit();
   try{const c=choose();state='redirecting';await c.auth.login()}
   catch{reset('unknown');throw fail()}finally{busy=false}
  },
  async logout(){
   if(state!=='active')throw fail();admit();state='closing';
   try{const r=await client.auth.logout();if(!logoutValue(r))throw fail();reset(r.accepted?'inactive':'unknown');return r}
   catch{reset('unknown');throw fail()}finally{busy=false}
  }
 });
 async function privateTransport(action,args){
  if(state!=='active')throw fail();admit();
  try{return await client.privateTransport(action,args)}finally{busy=false}
 }
 return Object.freeze({auth,complete,privateTransport,close(){disposed=true;reset()}});
}
