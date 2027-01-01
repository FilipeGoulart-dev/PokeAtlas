// Product community private transport and DTO contract. No fetch, no tokens, no provider fallback.
// UI action names are exact; direct backend REST names never become arbitrary RPC paths.
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(x)&&x!=='00000000-0000-0000-0000-000000000000';
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const text=(x,a,b)=>typeof x==='string'&&[...x].length>=a&&[...x].length<=b&&!x.includes('\0');
const id=x=>typeof x==='string'&&/^[a-z0-9_]{1,80}$/.test(x);
const CURRENT="theory-140-7743aa18b05e681f94c01a1156e3fe22d654b391b1dcf2411aa628255b8b51e6",VERSIONS=Object.freeze({"theory-120c-1fad0a89082099df0c1f7be8267275e5c5d3c3122da724df69492c5b6e231912":"1.2.0c","theory-140-7743aa18b05e681f94c01a1156e3fe22d654b391b1dcf2411aa628255b8b51e6":"1.4.0"});
const rev=x=>typeof x==='string'&&Object.hasOwn(VERSIONS,x);
const stats=['hp','atk','def','spa','spd','spe'];
const buildKeys=['title','description','speciesId','formKey','level','natureId','abilityId','itemId','moveIds','ivs','evs','catalogRevision'];
const fail=()=>Error('COMMUNITY_UNKNOWN');
export const validUuid=uuid;
export function validStamp(x){
 const m=typeof x==='string'&&/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)\.(\d{6})Z$/.exec(x);
 if(!m||m[1].startsWith('0000-'))return false;
 const v=m[1]+'.'+m[2].slice(0,3)+'Z',d=new Date(v);return Number.isFinite(d.getTime())&&d.toISOString()===v;
}
export const validEtag=x=>typeof x==='string'&&x.startsWith('"')&&x.endsWith('"')&&validStamp(x.slice(1,-1));
export function decodeCursor(x){
 if(x===null)return [null,null];if(typeof x!=='string'||!/^[A-Za-z0-9_-]{1,256}$/.test(x))throw fail();
 try{const raw=atob(x.replace(/-/g,'+').replace(/_/g,'/'));if(btoa(raw).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')!==x)throw fail();
 const a=JSON.parse(raw);if(!Array.isArray(a)||a.length!==2||!validStamp(a[0])||!uuid(a[1]))throw fail();return a}catch{throw fail()}
}
const statValid=(x,cap,total)=>exact(x,stats)&&stats.every(k=>int(x[k],0,cap))&&stats.reduce((s,k)=>s+x[k],0)<=total;
function buildShape(v){
 const x=v;return exact(x,buildKeys)&&text(x.title,1,80)&&x.title===x.title.trim()&&text(x.description,0,1000)&&int(x.speciesId,1,1025)&&x.formKey==='base'&&int(x.level,1,100)&&id(x.natureId)&&id(x.abilityId)&&(x.itemId===null||id(x.itemId))&&Array.isArray(x.moveIds)&&int(x.moveIds.length,1,4)&&x.moveIds.every(id)&&new Set(x.moveIds).size===x.moveIds.length&&statValid(x.ivs,31,186)&&statValid(x.evs,252,510)&&rev(x.catalogRevision);
}
const rowKeys=['id','status','createdAt','updatedAt','author',...buildKeys];
const sharingKeys=['kind','gameVersion','rulesRevision','acquisitionConfirmed','combinationConfirmed','legalityConfirmed'];
export function validBuildRow(v,{publicOnly=false}={}){
 if(!v||!['draft','published','hidden'].includes(v.status)||publicOnly&&v.status!=='published'||!exact(v,[...rowKeys,...(v.status==='published'?['sharing']:[])]))return false;
 if(!uuid(v.id)||!validStamp(v.createdAt)||!validStamp(v.updatedAt)||v.updatedAt<v.createdAt||!exact(v.author,['nickname'])||!text(v.author.nickname,1,32))return false;
 if(!buildShape(Object.fromEntries(buildKeys.map(k=>[k,v[k]]))))return false;
 const h=v.sharing;return v.status!=='published'||exact(h,sharingKeys)&&h.kind==='theoretical_build'&&h.gameVersion===VERSIONS[v.catalogRevision]&&h.rulesRevision===v.catalogRevision&&h.acquisitionConfirmed===false&&h.combinationConfirmed===false&&h.legalityConfirmed===false;
}
// Public list intentionally omits full details and all private/ordering metadata.
const summaryKeys=['id','status','title','speciesId','level','natureId','abilityId','itemId','moveIds','author','sharing'];
export function validPublicSummary(v){
 if(!exact(v,summaryKeys)||v.status!=='published'||!uuid(v.id)||!text(v.title,1,80)||v.title!==v.title.trim()||
 !int(v.speciesId,1,1025)||!int(v.level,1,100)||!id(v.natureId)||!id(v.abilityId)||(v.itemId!==null&&!id(v.itemId))||
 !Array.isArray(v.moveIds)||!int(v.moveIds.length,1,4)||!v.moveIds.every(id)||new Set(v.moveIds).size!==v.moveIds.length||
 !exact(v.author,['nickname'])||!text(v.author.nickname,1,32))return false;
 const h=v.sharing;return exact(h,sharingKeys)&&h.kind==='theoretical_build'&&rev(h.rulesRevision)&&h.gameVersion===VERSIONS[h.rulesRevision]&&h.acquisitionConfirmed===false&&h.combinationConfirmed===false&&h.legalityConfirmed===false;
}
const reasons=['spam','abuse','illegal_build','other'];
const errorCodeStatus={invalid_pagination:[400],unauthorized:[401],forbidden:[403],not_found:[404],build_removed:[410],profile_required:[404,409],build_locked:[409],create_conflict:[409],duplicate_report:[409],stale_build:[412],invalid_build:[422],invalid_profile:[422],invalid_report:[422],publication_not_supported_by_beta_evidence:[422],if_match_required:[428],capacity_reached:[429],rate_limited:[429],publication_disabled:[503],service_unavailable:[503]};
export const actionNames=Object.freeze({me:'community_beta_me',profile:'community_beta_profile',listOwn:'community_beta_own',getOwn:'community_beta_own_get',getCreateReceipt:'community_beta_create_receipt',create:'community_beta_create',update:'community_beta_edit',publish:'community_beta_publish',remove:'community_beta_delete',report:'community_beta_report',modReports:'community_beta_mod_reports',hide:'community_beta_hide'});
export const privateRpcNames=Object.freeze(Object.values(actionNames));
export function privateRpcArgs(action,a){
 if(!Object.hasOwn(actionNames,action))throw fail();
 const req=(keys)=>{if(!exact(a,keys))throw fail()};
 const key=id=>{if(!uuid(id))throw fail();return id};
 const tag=t=>{if(!validEtag(t))throw fail();return t.slice(1,-1)};
 const build=x=>{if(!buildShape(x)||x.catalogRevision!==CURRENT)throw fail();return x};
 let args;
 switch(action){
 case 'me':req([]);args={};break;
 case 'profile':req(['nickname']);if(!text(a.nickname,1,32)||a.nickname!==a.nickname.trim())throw fail();args={p_nickname:a.nickname};break;
 case 'listOwn':{req(['speciesId','q','cursor','limit']);if(a.speciesId!==null&&!int(a.speciesId,1,1025)||!text(a.q,0,80)||!int(a.limit,1,50))throw fail();const [ts,cid]=decodeCursor(a.cursor);args={p_limit:a.limit,p_species:a.speciesId,p_q:a.q,p_cursor_time:ts,p_cursor_id:cid};break}
 case 'getOwn':req(['id']);args={p_id:key(a.id)};break;
 case 'getCreateReceipt':req(['requestId']);args={p_request_id:key(a.requestId)};break;
 case 'create':req(['requestId','payload']);args={p_request_id:key(a.requestId),p_build:build(a.payload)};break;
 case 'update':req(['id','etag','payload']);args={p_id:key(a.id),p_expected:tag(a.etag),p_build:build(a.payload)};break;
 case 'publish':case 'remove':case 'hide':req(['id','etag']);args={p_id:key(a.id),p_expected:tag(a.etag)};break;
 case 'report':req(['id','reason','detail']);if(!reasons.includes(a.reason)||!text(a.detail,0,1000))throw fail();args={p_id:key(a.id),p_reason:a.reason,p_detail:a.detail};break;
 case 'modReports':req(['limit']);if(!int(a.limit,1,50))throw fail();args={p_limit:a.limit};break;
 default:throw fail()
 }
 return {name:actionNames[action],args};
}
const statuses={me:200,profile:200,listOwn:200,getOwn:200,getCreateReceipt:200,create:201,update:200,publish:200,remove:204,report:201,modReports:200,hide:204,publicList:200,publicGet:200,catalogGate:200};
export function normalizeReply(action,v){
 if(!Object.hasOwn(statuses,action)||!v||!Number.isInteger(v.status)||!exact(v,Object.hasOwn(v,'etag')?['status','body','etag']:['status','body']))throw fail();
 const b=v.body;
 if(v.status!==statuses[action]){
  if(Object.hasOwn(v,'etag')||!exact(b,['error'])||!exact(b.error,['code'])||!Object.hasOwn(errorCodeStatus,b.error.code)||!errorCodeStatus[b.error.code].includes(v.status))throw fail();
  return {status:v.status,data:{error:{code:b.error.code}},etag:null}
 }
 const tagActions=['getOwn','getCreateReceipt','create','update','publish','publicGet'];
 if(tagActions.includes(action)){if(!validEtag(v.etag)||!validBuildRow(b,{publicOnly:action==='publicGet'})||v.etag!=='"'+b.updatedAt+'"')throw fail()}
 else if(Object.hasOwn(v,'etag'))throw fail();
 switch(action){
 case 'me':case 'profile':if(!exact(b,['nickname'])||!text(b.nickname,1,32))throw fail();break;
 case 'listOwn':
  if(!exact(b,['items','nextCursor'])||!Array.isArray(b.items)||b.items.length>50||!b.items.every(x=>validBuildRow(x)))throw fail();decodeCursor(b.nextCursor);break;
 case 'publicList':
  if(!exact(b,['items','nextCursor'])||!Array.isArray(b.items)||b.items.length>10||!b.items.every(validPublicSummary))throw fail();decodeCursor(b.nextCursor);break;
 case 'create':case 'update':if(b.status!=='draft'||b.catalogRevision!==CURRENT)throw fail();break;
 case 'publish':if(b.status!=='published'||b.catalogRevision!==CURRENT)throw fail();break;
 case 'report':if(!exact(b,['id'])||!uuid(b.id))throw fail();break;
 case 'modReports':if(!exact(b,['items'])||!Array.isArray(b.items)||b.items.length>50||!b.items.every(x=>exact(x,['id','buildId','reason','detail','createdAt'])&&uuid(x.id)&&uuid(x.buildId)&&reasons.includes(x.reason)&&text(x.detail,0,1000)&&validStamp(x.createdAt)))throw fail();break;
 case 'remove':case 'hide':case 'catalogGate':if(b!==null)throw fail();break;
 }
 return {status:v.status,data:b,etag:v.etag??null};
}
export function makePrivateTransport(sdk){
 if(!sdk||typeof sdk.rpc!=='function')throw fail();
 let busy=false;
 const execute=async(action,args)=>{
  if(busy)throw fail();busy=true;
  try{const q=privateRpcArgs(action,args),r=normalizeReply(action,await sdk.rpc(q.name,q.args));
   if(action==='create'&&r.status===201&&r.data.id===args.requestId)throw fail();
   if(['create','update'].includes(action)&&r.status===statuses[action]){
    const equal=(a,b)=>a===b||Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>equal(v,b[i]))||exact(a,stats)&&exact(b,stats)&&stats.every(k=>a[k]===b[k]);
    if(!buildKeys.every(k=>equal(r.data[k],args.payload[k])))throw fail();
   }
   if(['getOwn','update','publish'].includes(action)&&r.status===statuses[action]&&r.data.id!==args.id)throw fail();
   if(action==='listOwn'&&r.status===200&&r.data.items.length>args.limit)throw fail();
   if(r.status===401&&typeof sdk.destroy==='function')sdk.destroy();
   return r;
  }finally{busy=false}
 };
 return {privateTransport:execute,async check(){if(typeof sdk.sessionActive==='function'&&!sdk.sessionActive())return {authenticated:false};const r=await execute('me',{});if(r.status===200||r.status===404&&r.data.error.code==='profile_required')return {authenticated:true};if(r.status===401)return {authenticated:false};throw fail()}};
}
