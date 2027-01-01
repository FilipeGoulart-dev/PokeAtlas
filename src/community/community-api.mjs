// Real-only product adapter. Public GET transport is separate from authenticated
// Worker capability. No bearer, credentials, token, local storage or demo rows.
export const PREFIX='/api/community/v1';
export const REV="theory-140-7743aa18b05e681f94c01a1156e3fe22d654b391b1dcf2411aa628255b8b51e6";
export const CATALOG_VERSIONS=Object.freeze({"theory-120c-1fad0a89082099df0c1f7be8267275e5c5d3c3122da724df69492c5b6e231912":"1.2.0c","theory-140-7743aa18b05e681f94c01a1156e3fe22d654b391b1dcf2411aa628255b8b51e6":"1.4.0"});
export const STATS=Object.freeze(['hp','atk','def','spa','spd','spe']);
export const BUILD_KEYS=Object.freeze(['title','description','speciesId','formKey','level','natureId','abilityId','itemId','moveIds','ivs','evs','catalogRevision']);
const METHODS=new Set(['level','conditional_relearner','conditional_evolution','catalog_tm_teaching_unconfirmed','catalog_tutor_access_unconfirmed']);
const exact=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
export const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s);
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const id=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,79}$/.test(s);
const text=(s,max,min=0)=>typeof s==='string'&&!s.includes('\0')&&[...s].length>=min&&[...s].length<=max;
const list=(a,check,max=4096)=>Array.isArray(a)&&a.length<=max&&a.every(check)&&new Set(a).size===a.length;
const timestamp=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z$/.test(s)&&Number.isFinite(Date.parse(s));
export const etag=s=>typeof s==='string'&&/^"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z"$/.test(s)&&timestamp(s.slice(1,-1));
const revision=s=>typeof s==='string'&&Object.hasOwn(CATALOG_VERSIONS,s);
const statBlock=(s,cap,total)=>exact(s,STATS)&&STATS.every(k=>int(s[k],0,cap))&&STATS.reduce((n,k)=>n+s[k],0)<=total;
export const policyLabel=(r=REV)=>revision(r)?({kind:'theoretical_build',gameVersion:CATALOG_VERSIONS[r],rulesRevision:r,acquisitionConfirmed:false,combinationConfirmed:false,legalityConfirmed:false}):null;
const share=(s,r)=>{const e=policyLabel(r);return !!e&&exact(s,Object.keys(e))&&Object.keys(e).every(k=>s[k]===e[k])};
const fieldKeys=[...BUILD_KEYS,'id','status','createdAt','updatedAt','author'];
const statuses=['draft','published','hidden'];
export function safeBuild(v,{publicOnly=false}={}){
 if(!v||!statuses.includes(v.status)||publicOnly&&v.status!=='published'||!exact(v,[...fieldKeys,...(v.status==='published'?['sharing']:[])])||
   !uuid(v.id)||!text(v.title,80,1)||!text(v.description,1000)||!int(v.speciesId,1,1025)||!id(v.formKey)||!int(v.level,1,100)||!id(v.natureId)||
   v.abilityId!==null&&!id(v.abilityId)||v.itemId!==null&&!id(v.itemId)||!list(v.moveIds,id,4)||v.moveIds.length<1||
   !statBlock(v.ivs,31,186)||!statBlock(v.evs,252,510)||!revision(v.catalogRevision)||!timestamp(v.createdAt)||!timestamp(v.updatedAt)||
   !exact(v.author,['nickname'])||!text(v.author.nickname,32,1)||v.status==='published'&&(!revision(v.catalogRevision)||!share(v.sharing,v.catalogRevision)))throw invalid();
 // History may use earlier revision/EV<=255, retain as read-only unsupported draft.
 return structuredClone(v);
}
const summaryKeys=['id','status','title','speciesId','level','natureId','abilityId','itemId','moveIds','author','sharing'];
export function safePublicSummary(v){
 if(!exact(v,summaryKeys)||v.status!=='published'||!uuid(v.id)||!text(v.title,80,1)||v.title!==v.title.trim()||
 !int(v.speciesId,1,1025)||!int(v.level,1,100)||!id(v.natureId)||!id(v.abilityId)||(v.itemId!==null&&!id(v.itemId))||
 !list(v.moveIds,id,4)||!v.moveIds.length||!exact(v.author,['nickname'])||!text(v.author.nickname,32,1)||
 !revision(v.sharing?.rulesRevision)||!share(v.sharing,v.sharing.rulesRevision))throw invalid();
 return structuredClone(v);
}
export function safeCatalog(v){
 if(!exact(v,['revision','sharing','speciesIds','formKeys','natureIds','heldItemIds'])||v.revision!==REV||!share(v.sharing,REV)||
  !list(v.speciesIds,n=>int(n,1,1025),1025)||!v.speciesIds.length||!Array.isArray(v.formKeys)||v.formKeys.length!==1||v.formKeys[0]!=='base'||
  !list(v.natureIds,id,40)||!v.natureIds.length||!list(v.heldItemIds,id,2048))throw invalid();
 return structuredClone(v);
}
export function safeRules(v,speciesId){
 if(!exact(v,['revision','sharing','speciesId','abilityIds','moveOptions'])||v.revision!==REV||!share(v.sharing,REV)||v.speciesId!==speciesId||!list(v.abilityIds,id,32)||
  !Array.isArray(v.moveOptions)||v.moveOptions.length>1025||new Set(v.moveOptions.map(x=>x?.moveId)).size!==v.moveOptions.length||!v.moveOptions.every(x=>exact(x,['moveId','methods','acquisitionConfirmed'])&&id(x.moveId)&&list(x.methods,m=>METHODS.has(m),5)&&x.methods.length>0&&x.acquisitionConfirmed===false))throw invalid();
 return structuredClone(v);
}
const cursor=s=>s===null||typeof s==='string'&&/^[A-Za-z0-9_-]{1,256}$/.test(s);
function safePage(v,publicOnly){
 if(!exact(v,['items','nextCursor'])||!Array.isArray(v.items)||v.items.length>(publicOnly?10:50)||!cursor(v.nextCursor))throw invalid();
 return {items:v.items.map(x=>publicOnly?safePublicSummary(x):safeBuild(x)),nextCursor:v.nextCursor};
}
export class CommunityError extends Error { constructor(code='service_unavailable',status=0,ambiguous=false){super(code);this.code=code;this.status=status;this.ambiguous=Boolean(ambiguous)} }
const invalid=(mutation=false)=>new CommunityError('invalid_response',0,mutation);
const allowedCodes=new Set(['unauthorized','session_denied','session_expired','csrf_denied','csrf_conflict','profile_required','invalid_profile','invalid_build','invalid_pagination','invalid_json','invalid_report','not_found','forbidden','build_locked','stale_build','if_match_required','rate_limited','catalog_unverified','publication_disabled','publication_not_supported_by_beta_evidence','duplicate_report','service_unavailable','draft_unavailable','session_unavailable','unsupported_theory','receipt_unknown','receipt_conflict','qa_stage_inert','request_failed','species_or_level_not_in_beta','publication_rejected','build_removed','create_conflict','capacity_reached']);
function accepted(r,expected,mutation=false){
 if(!r||!Number.isInteger(r.status)||r.status<100||r.status>599)throw invalid(mutation);
 if(!expected.includes(r.status)){
  const c=r.data?.error?.code??r.data?.code;
  throw new CommunityError(allowedCodes.has(c)?c:(r.status===401?'unauthorized':r.status===429?'rate_limited':r.status>=500?'service_unavailable':'request_failed'),r.status,mutation&&(r.status>=500||r.status<200));
 }
 return r;
}
function safeProfile(v){if(!exact(v,['nickname'])||!text(v.nickname,32,1))throw invalid();return {nickname:v.nickname}}
const sameKeys=(payload)=>exact(payload,BUILD_KEYS);
function requestPayload(v){
 // Structural shape is strict; contextual species/level/evidence checked by
 // the form and again by API/DB. No arbitrary fields.
 if(!sameKeys(v)||!text(v.title,80,1)||!v.title.trim()||!text(v.description,1000)||!int(v.speciesId,1,1025)||v.formKey!=='base'||!int(v.level,1,100)||!id(v.natureId)||
    !id(v.abilityId)||v.itemId!==null&&!id(v.itemId)||!list(v.moveIds,id,4)||!v.moveIds.length||
    v.speciesId===132&&(v.moveIds.length!==1||v.moveIds[0]!=='transform')||
    !statBlock(v.ivs,31,186)||!statBlock(v.evs,252,510)||v.catalogRevision!==REV)throw new CommunityError('invalid_build',422,false);
 return structuredClone(v);
}
export function selectPayload(build){return Object.fromEntries(BUILD_KEYS.map(k=>[k,structuredClone(build[k])]))}
export function assessBuild(v,catalog,rules){
 // Returns evidence gaps, not claims about availability or legal combinations.
 const errors=[];
 let clean;try{clean=requestPayload(v)}catch{errors.push('fields')}
 if(!catalog||catalog.revision!==REV||!catalog.speciesIds.includes(v.speciesId)||!catalog.formKeys.includes(v.formKey))errors.push('species');
 if(v.catalogRevision!==REV)errors.push('revision');
 if(catalog&&!catalog.natureIds.includes(v.natureId))errors.push('nature');
 if(catalog&&v.itemId!==null&&!catalog.heldItemIds.includes(v.itemId))errors.push('item');
 if(!rules||rules.speciesId!==v.speciesId||rules.revision!==REV)errors.push('rules');
 else {
  if(v.abilityId===null||!rules.abilityIds.includes(v.abilityId))errors.push('ability');
  const permitted=new Set(rules.moveOptions.map(x=>x.moveId));
  if((v.moveIds??[]).some(x=>!permitted.has(x)))errors.push('moves');
 }
 return {ok:!!clean&&errors.length===0,errors:[...new Set(errors)]};
}
function publicPath(path,params={}){
 const q=new URLSearchParams();
 for(const [k,v] of Object.entries(params))if(v!==null&&v!==undefined&&v!=='')q.set(k,String(v));
 return PREFIX+path+(q.size?'?'+q:'');
}
function listParams({speciesId=null,q='',cursor:next=null,limit=20}={}){
 if(speciesId!==null&&!int(speciesId,1,1025)||!text(q,80)||!cursor(next)||!int(limit,1,50))throw new CommunityError('invalid_pagination',400);
 return {speciesId,q:q.trim(),cursor:next,limit};
}
async function decodeResponse(response,{mutation=false}={}){
 const tag=response.headers.get('etag');let data=null;
 if(response.status!==204){
  if(!/^application\/json(?:;.*)?$/i.test(response.headers.get('content-type')??''))throw invalid(mutation);
  try{data=await response.json()}catch{throw invalid(mutation)}
 }
 return {status:response.status,data,etag:tag};
}
export function createCommunityApi({fetcher=fetch,privateTransport=null,auth=null}={}){
 // privateTransport receives a whitelisted *action*, not arbitrary routes,
 // and must return a normalized {status,data,etag} from a trusted Worker/BFF.
 // Actual mode never fabricates a successful auth, profile, feed or catalog.
 async function pub(path,{signal}={}){
  try{const r=await fetcher(path,{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal});return accepted(await decodeResponse(r),[200]).data}
  catch(e){if(e instanceof CommunityError)throw e;throw invalid()}
 }
 async function priv(action,args,expected,{mutation=false}={}){
  if(typeof privateTransport!=='function')throw new CommunityError('session_unavailable',503,false);
  try{return accepted(await privateTransport(action,args),expected,mutation)}
  catch(e){if(e instanceof CommunityError)throw e;throw new CommunityError('service_unavailable',0,mutation)}
 }
 function one(r,publicOnly=false,mutation=false){try{const build=safeBuild(r.data,{publicOnly});if(!etag(r.etag)||r.etag!=='"'+build.updatedAt+'"')throw invalid(mutation);return {build,etag:r.etag}}catch{throw invalid(mutation)}}
 const canon=v=>Array.isArray(v)?v.map(canon):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
 const samePayload=(a,b)=>JSON.stringify(canon(selectPayload(a)))===JSON.stringify(canon(b));
 function requireId(i){if(!uuid(i))throw new CommunityError('not_found',404);return i}
 function requireTag(t){if(!etag(t))throw new CommunityError('if_match_required',428);return t}
 return {
  async catalog(opts={}){return safeCatalog(await pub(publicPath('/catalog'),opts))},
  async rules(speciesId,level,opts={}){if(!int(speciesId,1,1025)||!int(level,1,100))throw new CommunityError('invalid_build',422);return safeRules(await pub(publicPath('/catalog',{speciesId,level}),opts),speciesId)},
  async listPublic(params={},opts={}){const q=listParams({limit:10,...params});if(q.limit>10)throw new CommunityError('invalid_pagination',400);const page=safePage(await pub(publicPath('/builds',q),opts),true);if(page.items.length>q.limit)throw invalid();return page},
  async getPublic(i,opts={}){return safeBuild(await pub(publicPath('/builds/'+requireId(i)),opts),{publicOnly:true})},
  async checkSession(){if(!auth||typeof auth.check!=='function')throw new CommunityError('session_unavailable',503);try{const r=await auth.check();if(!exact(r,['authenticated'])||typeof r.authenticated!=='boolean')throw invalid();return r}catch(e){if(e instanceof CommunityError)throw e;throw new CommunityError('session_unavailable',503)}},
  async login(){if(!auth||typeof auth.login!=='function')throw new CommunityError('session_unavailable',503);return auth.login()},
  async localLogout(){if(!auth||typeof auth.logout!=='function')throw new CommunityError('session_unavailable',503);try{const r=await auth.logout();if(!exact(r,['accepted'])||typeof r.accepted!=='boolean')throw invalid();return r}catch{throw new CommunityError('session_unavailable',0,true)}},
  async me(){return safeProfile((await priv('me',{},[200])).data)},
  async profile(nickname){if(!text(nickname?.trim(),32,1))throw new CommunityError('invalid_profile',422);try{return safeProfile((await priv('profile',{nickname:nickname.trim()},[200],{mutation:true})).data)}catch(e){if(e.code==='invalid_response')throw invalid(true);throw e}},
  async listOwn(params={}){return safePage((await priv('listOwn',listParams(params),[200])).data,false)},
  async getOwn(i){return one(await priv('getOwn',{id:requireId(i)},[200]))},
  async create(requestId,payload){const data=requestPayload(payload),out=one(await priv('create',{requestId:requireId(requestId),payload:data},[201],{mutation:true}),false,true);if(out.build.id===requestId||out.build.status!=='draft'||!samePayload(out.build,data))throw invalid(true);return out},
  async getCreateReceipt(requestId){const out=one(await priv('getCreateReceipt',{requestId:requireId(requestId)},[200]));if(out.build.id===requestId)throw invalid();return out},
  async update(i,tag,payload){const data=requestPayload(payload),out=one(await priv('update',{id:requireId(i),etag:requireTag(tag),payload:data},[200],{mutation:true}),false,true);if(out.build.id!==i||out.build.status!=='draft'||out.etag===tag||!samePayload(out.build,data))throw invalid(true);return out},
  async publish(i,tag){const x=one(await priv('publish',{id:requireId(i),etag:requireTag(tag)},[200],{mutation:true}),true,true);if(x.build.id!==i||x.etag===tag)throw invalid(true);return x},
  async remove(i,tag){const r=await priv('remove',{id:requireId(i),etag:requireTag(tag)},[204],{mutation:true});if(r.data!==null)throw invalid(true);return {removed:true}},
  async report(i,reason,detail=''){if(!['spam','abuse','illegal_build','other'].includes(reason)||!text(detail,1000))throw new CommunityError('invalid_report',422);const r=await priv('report',{id:requireId(i),reason,detail},[201],{mutation:true});if(!exact(r.data,['id'])||!uuid(r.data.id))throw invalid(true);return {id:r.data.id}},
 };
}
