import React,{useEffect,useMemo,useRef,useState} from 'react';
import {REV,CATALOG_VERSIONS,STATS,BUILD_KEYS,CommunityError,assessBuild,selectPayload,uuid,etag} from './community-api.mjs';
import './community.css';

const EMPTY_PAGE={items:[],nextCursor:null};
const typePt={Normal:'Normal',Fire:'Fogo',Water:'Água',Grass:'Planta',Electric:'Elétrico',Ice:'Gelo',Fighting:'Lutador',Poison:'Veneno',Ground:'Terra',Flying:'Voador',Psychic:'Psíquico',Bug:'Inseto',Rock:'Pedra',Ghost:'Fantasma',Dragon:'Dragão',Dark:'Sombrio',Steel:'Aço',Fairy:'Fada'};
const statPt={hp:'HP',atk:'Ataque',def:'Defesa',spa:'Atq. Esp.',spd:'Def. Esp.',spe:'Velocidade'},statEn={hp:'HP',atk:'Attack',def:'Defense',spa:'Sp. Atk',spd:'Sp. Def',spe:'Speed'};
const pretty=x=>typeof x==='string'?x.split(/[-_]/).map(s=>s?s[0].toUpperCase()+s.slice(1):'').join(' '):'';
const canon=v=>Array.isArray(v)?v.map(canon):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
const same=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
const zeros=n=>Object.fromEntries(STATS.map(k=>[k,n]));
const blank=catalog=>({title:'',description:'',speciesId:catalog.speciesIds[0],formKey:'base',level:50,natureId:catalog.natureIds[0],abilityId:null,itemId:null,moveIds:[],ivs:zeros(31),evs:zeros(0),catalogRevision:catalog.revision});
const tFor=l=>(pt,en)=>l==='en'?en:pt;
const labelMethods=(methods,t)=>methods.map(m=>({
 level:t('Tabela de nível','Level-up table'),conditional_relearner:t('Reaprendizado (condicional)','Relearner (conditional)'),conditional_evolution:t('Evolução (condicional)','Evolution (conditional)'),catalog_tm_teaching_unconfirmed:t('TM no catálogo; obtenção não confirmada','Catalog TM; acquisition unconfirmed'),catalog_tutor_access_unconfirmed:t('Tutor de referência; acesso não confirmado','Reference tutor; access unconfirmed')
})[m]).filter(Boolean).join(' · ');
function labels(meta){
 const species=id=>meta.species?.[id]?.name??('#'+id);
 const types=id=>meta.species?.[id]?.types??[];
 const item=id=>id===null?'—':meta.items?.[id]??pretty(id);
 const move=id=>meta.moves?.[id]??pretty(id);
 return {species,types,item,move,ability:pretty,nature:pretty};
}
function Sprite({id,meta,alt=''}){
 const [failed,setFailed]=useState(null);
 const available=meta.spriteIds?.includes(id)&&failed!==id;
 return available?<img className="community-sprite" src={import.meta.env.BASE_URL+'community/sprites/'+id+'.png'} alt={alt} width="58" height="58" loading="lazy" onError={()=>setFailed(id)}/>:<span className="community-sprite placeholder" aria-hidden="true">#{id}</span>;
}
const theory=(t,version=CATALOG_VERSIONS[REV])=>t('Build teórica · PUE '+version+'. Obtenção, combinação e legalidade não confirmadas.','Theoretical build · PUE '+version+'. Acquisition, combination and legality not confirmed.');
function BuildCard({build,meta,lang,own=false,detail=false,signed=false,onEdit,onPublish,onRemove,onRead,onReport,busy=false}){
 const t=tFor(lang),n=labels(meta);
 const published=build.status==='published',draft=build.status==='draft';
 return <article className="community-card">
  <div className="community-card-head"><Sprite id={build.speciesId} meta={meta}/><div className="community-card-copy">
   <p className="community-meta">#{build.speciesId} · {n.species(build.speciesId)} · {t('Nível','Level')} {build.level}</p>
   <h2>{build.title}</h2>
   <div className="community-tags">{n.types(build.speciesId).map(x=><span key={x} className="community-type">{lang==='en'?x:typePt[x]??x}</span>)}</div>
  </div></div>
  <p className="community-seal">{published?t('Build teórica','Theoretical build'):draft?t('Rascunho privado','Private draft'):t('Oculta · não publicada','Hidden · not published')}</p>
  {published&&<p className="community-small">{theory(t,build.sharing.gameVersion)}{build.sharing.rulesRevision!==REV&&' · '+t('catálogo histórico','historical catalog')}</p>}
  {!published&&build.catalogRevision!==REV&&<p className="community-small">{t('Catálogo histórico: ','Historical catalog: ')}{CATALOG_VERSIONS[build.catalogRevision]}</p>}
  {draft&&<p className="community-small">{t('Rascunho não publicado. Evidência será conferida antes do compartilhamento.','Unpublished draft. Evidence is checked before sharing.')}</p>}
  <p className="community-meta">{t('Treinador','Trainer')}: {build.author.nickname}</p>
  <p>{n.nature(build.natureId)} · {n.ability(build.abilityId)} · {n.item(build.itemId)}</p>
  <ul className="community-moves" aria-label={t('Golpes','Moves')}>{build.moveIds.map(m=><li key={m}>{n.move(m)}</li>)}</ul>
  {(own||detail)&&<details open={detail?true:undefined}><summary>{t('Atributos e detalhes','Stats and details')} · {n.species(build.speciesId)}</summary>
   {build.description&&<p className="community-description">{build.description}</p>}
   <p>{t('Forma','Form')}: {build.formKey==='base'?t('Base','Base'):build.formKey}</p>
   <dl className="community-stat-list">{STATS.map(k=><div key={k}><dt>{lang==='en'?statEn[k]:statPt[k]}</dt><dd><meter className="community-ev-bar" min="0" max="252" value={Math.min(252,build.evs[k])} aria-hidden="true"/><span>EV {build.evs[k]} · IV {build.ivs[k]}</span></dd></div>)}</dl>
   <p className="community-small">{t('Revisão do catálogo','Catalog revision')}: <code>{build.catalogRevision}</code></p>
  </details>}
  <div className="community-actions">
   {own&&draft&&<><button disabled={busy} type="button" onClick={()=>onEdit(build)}>{t('Editar rascunho','Edit draft')}</button><button disabled={busy||build.catalogRevision!==REV} type="button" className="primary" onClick={()=>onPublish(build)}>{t('Preparar compartilhamento','Prepare sharing')}</button></>}
   {own&&published&&<p className="community-small">{t('Build compartilhada: não pode ser editada. Retire do ar e crie uma nova versão se necessário.','Shared build: editing is locked. Take it down and create a new version if needed.')}</p>}
   {own&&<button type="button" className="danger" disabled={busy} onClick={()=>onRemove(build)}>{published?t('Retirar do ar / excluir','Take down / delete'):t('Excluir build','Delete build')}</button>}
   {!own&&<>{!detail&&<button disabled={busy} type="button" onClick={e=>onRead(build.id,e.currentTarget)}>{t('Ver detalhes','View details')}</button>}{signed&&<button disabled={busy} type="button" onClick={()=>onReport(build)}>{t('Denunciar','Report')}</button>}</>}
  </div>
 </article>;
}
function Field({label,children}){return <label><span>{label}</span>{children}</label>}
function FixedSelect({value,values,onChange,label,emptyLabel=null,namer=x=>x,disabled=false,required=false}){
 const safe=values.includes(value);
 return <Field label={label}><select disabled={disabled} required={required} value={value??''} onChange={e=>onChange(e.target.value||null)}>
  {emptyLabel!==null&&<option value="">{emptyLabel}</option>}
  {value!==null&&value!==''&&!safe&&<option value={value}>{namer(value)} · !</option>}
  {values.map(x=><option key={x} value={x}>{namer(x)}</option>)}
 </select></Field>;
}
function Editor({form,setForm,catalog,ruleState,lang,meta,busy,onSubmit,edit,error,blocked=false}){
 const t=tFor(lang),n=labels(meta),f=form.payload,rules=ruleState.data,enabled=!!catalog&&!!rules&&!ruleState.loading&&!ruleState.error&&!busy&&!blocked;
 const assessment=assessBuild(f,catalog,rules);
 const patch=obj=>setForm(prev=>({...prev,payload:{...prev.payload,...obj},dirty:true}));
 const moveOptions=rules?.moveOptions.map(o=>o.moveId)??[];
 const byMove=Object.fromEntries((rules?.moveOptions??[]).map(o=>[o.moveId,o]));
 const count=f.speciesId===132?1:4;
 const slots=Array.from({length:Math.max(count,f.moveIds.length)},(_,j)=>f.moveIds[j]??'');
 return <form className="community-form" onSubmit={e=>{e.preventDefault();if(enabled&&assessment.ok)onSubmit()}}>
  <h2>{edit?t('Editar rascunho','Edit draft'):t('Nova build','New build')}</h2>
  <p className="community-theory">{theory(t)} {t('A comunidade trabalha somente com formas base presentes neste catálogo. Ausência não comprova indisponibilidade no jogo.','The community uses only base forms present in this catalog. Absence does not establish in-game unavailability.')}</p>
  {f.catalogRevision!==REV&&<section className="community-warning"><p>{t('Este rascunho é de um catálogo anterior. Confira os campos com as regras atuais antes de salvar; nada será alterado sem você confirmar.','This draft uses an older catalog. Check the fields against current rules before saving; nothing changes unless you confirm.')}</p><button type="button" disabled={!catalog||busy||blocked} onClick={()=>patch({catalogRevision:REV})}>{t('Revalidar para PUE 1.4.0','Revalidate for PUE 1.4.0')}</button></section>}
  {blocked&&<p role="alert">{t('Há uma operação pendente ou uma edição conflitante. Confira o estado antes de salvar novamente.','An operation is pending or an edit conflicts. Check the state before saving again.')}</p>}
  <fieldset disabled={busy||blocked}><legend>{t('Identificação','Identification')}</legend>
   <Field label={t('Título da build','Build title')}><input required maxLength={80} value={f.title} onChange={e=>patch({title:e.target.value})}/></Field>
   <Field label={t('Descrição / estratégia (opcional)','Description / strategy (optional)')}><textarea maxLength={1000} rows="3" value={f.description} onChange={e=>patch({description:e.target.value})}/></Field>
   <div className="community-fields">
    <Field label={t('Pokémon (catálogo)','Pokémon (catalog)')}><select required value={String(f.speciesId)} onChange={e=>patch({speciesId:Number(e.target.value)})}>
     {!catalog.speciesIds.includes(f.speciesId)&&<option value={f.speciesId}>{n.species(f.speciesId)} · !</option>}
     {catalog.speciesIds.map(x=><option key={x} value={x}>#{x} {n.species(x)}</option>)}
    </select></Field>
    <Field label={t('Forma','Form')}><input readOnly value={f.formKey==='base'?t('Base','Base'):f.formKey}/></Field>
    {f.formKey!=='base'&&<button type="button" onClick={()=>patch({formKey:'base'})}>{t('Selecionar forma base explicitamente','Explicitly select base form')}</button>}
    <Field label={t('Nível','Level')}><input required type="number" min="1" max="100" value={f.level} onChange={e=>patch({level:Number(e.target.value)})}/></Field>
    <FixedSelect label={t('Natureza','Nature')} value={f.natureId} values={catalog.natureIds} namer={n.nature} required onChange={v=>patch({natureId:v})}/>
    <FixedSelect label={t('Habilidade (catálogo)','Ability (catalog)')} value={f.abilityId} values={rules?.abilityIds??[]} namer={n.ability} emptyLabel={t('Selecione a habilidade','Select ability')} required disabled={!rules} onChange={v=>patch({abilityId:v})}/>
    <FixedSelect label={t('Item equipado','Held item')} value={f.itemId} values={catalog.heldItemIds} namer={n.item} emptyLabel={t('Sem item','No item')} onChange={v=>patch({itemId:v})}/>
   </div>
  </fieldset>
  <fieldset disabled={busy||blocked||!rules}><legend>{t('Golpes de referência','Reference moves')}</legend>
   <div className="community-fields">{slots.map((m,i)=><div key={i}>
    <FixedSelect label={t('Golpe','Move')+' '+(i+1)} value={m||null} values={moveOptions.filter(x=>x===m||!f.moveIds.includes(x))} namer={n.move} emptyLabel={t('Selecionar / remover','Select / remove')} disabled={!rules||i>=count&&m===''} onChange={v=>{const arr=[...f.moveIds];if(v===null)arr.splice(i,1);else if(i<arr.length)arr[i]=v;else arr.push(v);patch({moveIds:arr})}}/>
    {m&&<p className="community-small">{byMove[m]?labelMethods(byMove[m].methods,t):t('Evidência insuficiente para espécie/nível selecionado','Insufficient evidence for selected species/level')}</p>}
   </div>)}</div>
   {f.speciesId===132&&<p>{t('Ditto: somente Transform.','Ditto: Transform only.')}</p>}
  </fieldset>
  <fieldset disabled={busy||blocked}><legend>EVs / IVs</legend>
   <p role="status">EVs {STATS.reduce((a,k)=>a+f.evs[k],0)}/510 · {t('Máximo por atributo','Maximum per stat')} 252</p>
   <div className="community-fields">{STATS.map(k=><div key={k} className="community-stat-field">
    <Field label={(lang==='en'?statEn[k]:statPt[k])+' EV'}><input type="number" required min="0" max="252" value={f.evs[k]} onChange={e=>patch({evs:{...f.evs,[k]:Number(e.target.value)}})}/></Field>
    <Field label={(lang==='en'?statEn[k]:statPt[k])+' IV'}><input type="number" required min="0" max="31" value={f.ivs[k]} onChange={e=>patch({ivs:{...f.ivs,[k]:Number(e.target.value)}})}/></Field>
   </div>)}</div>
  </fieldset>
  {ruleState.loading&&<p role="status">{t('Consultando evidência da espécie e nível…','Checking species and level evidence…')}</p>}
  {ruleState.error&&<p role="alert">{ruleState.error==='rate_limited'?t('Limite compartilhado de consultas atingido. Tente mais tarde; nenhuma escolha foi substituída.','Shared read limit reached. Try later; no selection was substituted.'):t('Não foi possível consultar as regras. Nenhuma escolha foi substituída.','Rules could not be checked. No selection was substituted.')}</p>}
  {f.catalogRevision!==REV&&<p className="community-warning">{t('Rascunho de uma revisão anterior. As escolhas foram preservadas; confirme a revisão atual antes de salvar.','Draft from an older revision. Choices were preserved; confirm the current revision before saving.')} <button type="button" disabled={busy||blocked||!rules} onClick={()=>patch({catalogRevision:catalog.revision})}>{t('Usar revisão atual','Use current revision')}</button></p>}
  {!assessment.ok&&<p className="community-warning" role="status">{t('Campos incompletos ou evidência insuficiente. Revise os valores; não serão substituídos automaticamente.','Incomplete fields or insufficient evidence. Review values; they will not be replaced automatically.')}</p>}
  {error&&<p role="alert">{error}</p>}
  <button className="primary" type="submit" disabled={!enabled||!assessment.ok}>{busy?t('Salvando…','Saving…'):t('Salvar rascunho privado','Save private draft')}</button>
 </form>;
}
function errorText(code,t){
 return ({
  unauthorized:t('Sessão expirada ou indisponível. Verifique a sessão; seus rascunhos do servidor permanecem.','Session expired or unavailable. Check the session; server drafts remain.'),
  session_denied:t('Sessão indisponível. Verifique antes de continuar.','Session unavailable. Check before continuing.'),
  login_update_required:t('A atualização segura da Wiki ainda não foi confirmada. Nenhum login foi iniciado. Verifique a atualização; não limpe seus dados.','The safe Wiki update has not been confirmed. No sign-in was started. Check the update; do not clear your data.'),
  login_attempt_pending:t('Há uma tentativa recente ou armazenamento indisponível. Aguarde dois minutos e verifique antes de entrar novamente.','A recent attempt or unavailable storage was detected. Wait two minutes and check before signing in again.'),
  login_preflight_unavailable:t('Não foi possível preparar o login. Nenhum login foi iniciado; verifique a conexão e tente explicitamente mais tarde.','Unable to prepare sign-in. No sign-in was started; check your connection and explicitly try again later.'),
  rate_limited:t('Limite temporário de consultas ou operações. Aguarde e tente explicitamente mais tarde.','Temporary read or action limit. Wait and try explicitly later.'),
  stale_build:t('Outra edição mudou esta build. Seu texto local foi preservado. Consulte o estado atual.','Another edit changed this build. Your local text was preserved. Check current state.'),
  profile_required:t('Prepare seu apelido público antes de criar ou denunciar.','Set your public nickname before creating or reporting.'),
  invalid_build:t('Campos inválidos ou evidência insuficiente no catálogo.','Invalid fields or insufficient catalog evidence.'),
  publication_not_supported_by_beta_evidence:t('Evidência insuficiente para compartilhar esta build.','Insufficient evidence to share this build.'),species_or_level_not_in_beta:t('Evidência insuficiente para esta espécie ou nível no catálogo atual.','Insufficient evidence for this species or level in the current catalog.'),
  build_locked:t('Esta build não pode mais ser editada.','This build can no longer be edited.'),
  create_conflict:t('Já existe um recibo para esta tentativa. Consulte o estado sem repetir.','A receipt already exists for this attempt. Check state without repeating.'),
  capacity_reached:t('A comunidade atingiu o limite temporário de capacidade.','The community reached its temporary capacity limit.'),
  publication_disabled:t('Compartilhamento não disponível neste ambiente.','Sharing unavailable in this environment.'),
  not_found:t('Build não encontrada ou não disponível.','Build not found or unavailable.'),
  duplicate_report:t('Já existe uma denúncia sua para esta build.','You already reported this build.'),
  forbidden:t('Esta ação não está permitida.','This action is not permitted.'),
 })[code]??t('Não foi possível concluir a operação. Nenhum dado fictício será exibido.','Unable to complete the operation. No sample data will be shown.');
}
export function CommunityApp({api,meta={species:{},items:{},moves:{},spriteIds:[]},initialDetail=null,language='pt',loginBlocked=false,loginReadiness='ready',onCheckLoginReadiness=()=>{}}){
 const [locale,setLocale]=useState(()=>({wiki:language,local:language==='en'?'en':'pt'}));
 const lang=locale.wiki===language?locale.local:language==='en'?'en':'pt',t=tFor(lang),n=labels(meta);
 useEffect(()=>{setLocale(prev=>prev.wiki===language?prev:{wiki:language,local:language==='en'?'en':'pt'})},[language]);
 const setLang=local=>setLocale({wiki:language,local});
 const [tab,setTab]=useState('explore'),[session,setSession]=useState('checking'),[profile,setProfile]=useState(null),[nickname,setNickname]=useState(''),[nicknameConsent,setNicknameConsent]=useState(false);
 const [catalog,setCatalog]=useState(null),[catalogState,setCatalogState]=useState('loading'),[catalogTick,setCatalogTick]=useState(0);
 const [filters,setFilters]=useState({speciesId:null,q:''}),[q,setQ]=useState(''),[speciesFilter,setSpeciesFilter]=useState(''),[speciesNeedle,setSpeciesNeedle]=useState('');
 const [feed,setFeed]=useState({status:'loading',items:[],nextCursor:null}),[feedTick,setFeedTick]=useState(0),[own,setOwn]=useState({status:'idle',items:[],nextCursor:null}),[ownTick,setOwnTick]=useState(0);
 const [form,setForm]=useState(null),[ruleState,setRuleState]=useState({loading:false,data:null,error:false,key:''}),[ruleTick,setRuleTick]=useState(0);
 const [publicDetail,setPublicDetail]=useState(null),[detailStatus,setDetailStatus]=useState('idle'),[confirmation,setConfirmation]=useState(null),[reportTarget,setReportTarget]=useState(null),[reportReason,setReportReason]=useState('spam'),[reportDetail,setReportDetail]=useState('');
 const [logoutUnconfirmed,setLogoutUnconfirmed]=useState(false);
 const [busy,setBusy]=useState(''),[notice,setNotice]=useState(''),[error,setError]=useState(''),[uncertain,setUncertain]=useState(null),[navTarget,setNavTarget]=useState(null);
 const actionLock=useRef(false),feedGen=useRef(0),ownGen=useRef(0),sessionGen=useRef(0),detailGen=useRef(0),detailAbort=useRef(null),detailTrigger=useRef(null),detailCloseButton=useRef(null),mounted=useRef(true),heading=useRef(null);
 const signed=session==='active',dirty=!!form?.dirty;const actBlocked=!!busy||!!uncertain;
 const setErr=e=>{setError(e?.code??'service_unavailable');if(e?.status===401||['session_denied','session_expired','unauthorized'].includes(e?.code))setSession('unknown')};
 useEffect(()=>()=>{mounted.current=false;detailGen.current++;detailAbort.current?.abort()},[]);
 useEffect(()=>{if(detailStatus==='loading')detailCloseButton.current?.focus()},[detailStatus]);
 useEffect(()=>{const target=navTarget?'community-nav-confirm':uncertain?'community-uncertain':confirmation?'community-action-confirm':reportTarget?'community-report-confirm':null;if(target)document.getElementById(target)?.focus()},[navTarget,!!uncertain,confirmation?.kind,!!reportTarget]);
 useEffect(()=>{if(!dirty)return;const handler=e=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',handler);return ()=>window.removeEventListener('beforeunload',handler)},[dirty]);
 useEffect(()=>{const ac=new AbortController();setCatalogState('loading');api.catalog({signal:ac.signal}).then(v=>{if(!ac.signal.aborted){setCatalog(v);setCatalogState('ready')}}).catch(e=>{if(!ac.signal.aborted){setCatalog(null);setCatalogState(e?.code==='rate_limited'?'limited':'unavailable')}});return ()=>ac.abort()},[api,catalogTick]);
 function clearPrivate({preserveLocal=false}={}){ownGen.current++;setProfile(null);setNickname('');setNicknameConsent(false);setOwn({status:'idle',...EMPTY_PAGE});if(!preserveLocal)setForm(null);setRuleState({loading:false,data:null,error:false,key:''});setConfirmation(null);setReportTarget(null);if(!preserveLocal)setUncertain(null);setNavTarget(null)}
 async function checkSession(){
  const g=++sessionGen.current;setSession('checking');
  try{const r=await api.checkSession();if(g!==sessionGen.current)return;
   if(!r.authenticated){clearPrivate({preserveLocal:!!form?.dirty||!!uncertain});setSession('inactive');return}
   setSession('active');
   try{const p=await api.me();if(g===sessionGen.current){setProfile(p);setNickname(p.nickname)}}catch(e){if(g!==sessionGen.current)return;if(e.code==='profile_required'){setProfile(null)}else{setErr(e);if(e.status===401){clearPrivate({preserveLocal:!!form?.dirty||!!uncertain});setSession('inactive')}else setSession('unknown')}}
  }catch(e){if(g===sessionGen.current){setSession('unknown');setErr(e)}}
 }
 useEffect(()=>{void checkSession();return ()=>{sessionGen.current++}},[api]);
 useEffect(()=>{const g=++feedGen.current,ac=new AbortController();setFeed({status:'loading',...EMPTY_PAGE});
  api.listPublic({...filters,limit:10},{signal:ac.signal}).then(v=>{if(g===feedGen.current&&!ac.signal.aborted)setFeed({status:'ready',...v})}).catch(e=>{if(g===feedGen.current&&!ac.signal.aborted)setFeed({status:e?.code==='rate_limited'?'limited':'unavailable',...EMPTY_PAGE})});
  return ()=>{ac.abort();feedGen.current++};
 },[api,filters,feedTick]);
 useEffect(()=>{if(!signed||tab!=='mine')return;const g=++ownGen.current;setOwn({status:'loading',...EMPTY_PAGE});api.listOwn({limit:20}).then(v=>{if(g===ownGen.current)setOwn({status:'ready',...v})}).catch(e=>{if(g===ownGen.current){setOwn({status:'unavailable',...EMPTY_PAGE});setErr(e)}});return ()=>{ownGen.current++}},[api,signed,tab,ownTick]);
 useEffect(()=>{const f=form?.payload;if(tab!=='new'||!f||!catalog||!Number.isInteger(f.level)||f.level<1||f.level>100||!catalog.speciesIds.includes(f.speciesId)){setRuleState({loading:false,data:null,error:false,key:''});return}
  const key=f.speciesId+':'+f.level,ac=new AbortController();setRuleState({loading:true,data:null,error:false,key});
  api.rules(f.speciesId,f.level,{signal:ac.signal}).then(data=>{if(!ac.signal.aborted)setRuleState({loading:false,data,error:false,key})}).catch(e=>{if(!ac.signal.aborted)setRuleState({loading:false,data:null,error:e?.code==='rate_limited'?'rate_limited':true,key})});return ()=>ac.abort();
 },[api,tab,form?.payload.speciesId,form?.payload.level,catalog,ruleTick]);
 function moveTab(next){closeDetail();setNavTarget(null);setConfirmation(null);setReportTarget(null);setError('');setNotice('');setTab(next);if(next==='new'&&catalog)setForm({payload:blank(catalog),id:null,etag:null,dirty:false});else if(next!=='new')setForm(null);queueMicrotask(()=>heading.current?.focus())}
 function navigate(next){if(actBlocked||next===tab)return;if(dirty&&next!==tab){setNavTarget(next);return}moveTab(next)}
 async function more(publicOnly){
  const state=publicOnly?feed:own,g=publicOnly?feedGen.current:ownGen.current,set=publicOnly?setFeed:setOwn;
  if(state.status!=='ready'||!state.nextCursor||actionLock.current)return;actionLock.current=true;setBusy('read');setError('');
  try{const data=await(publicOnly?api.listPublic({...filters,cursor:state.nextCursor,limit:10}):api.listOwn({cursor:state.nextCursor,limit:20}));if(g===(publicOnly?feedGen.current:ownGen.current)){const seen=new Set(state.items.map(x=>x.id));set({status:'ready',items:[...state.items,...data.items.filter(x=>!seen.has(x.id))],nextCursor:data.nextCursor})}}
  catch(e){if(g===(publicOnly?feedGen.current:ownGen.current))setErr(e)}finally{actionLock.current=false;setBusy('')}
 }
 async function openDetail(id,trigger=null){
  if(!uuid(id))return;detailTrigger.current=trigger;detailAbort.current?.abort();const ac=new AbortController();detailAbort.current=ac;const g=++detailGen.current;setPublicDetail(null);setDetailStatus('loading');setError('');
  try{const build=await api.getPublic(id,{signal:ac.signal});if(g===detailGen.current&&!ac.signal.aborted){setPublicDetail(build);setDetailStatus('ready')}}catch(e){if(g===detailGen.current&&!ac.signal.aborted){setDetailStatus('unavailable');setErr(e)}}
 }
 useEffect(()=>{if(uuid(initialDetail))void openDetail(initialDetail);return ()=>{detailGen.current++;detailAbort.current?.abort()}},[api,initialDetail]);
 function closeDetail(restoreFocus=false){detailGen.current++;detailAbort.current?.abort();detailAbort.current=null;const trigger=detailTrigger.current;detailTrigger.current=null;setPublicDetail(null);setDetailStatus('idle');if(restoreFocus&&trigger?.isConnected)trigger.focus()}
 async function login(){if(actionLock.current||session!=='inactive'||loginReadiness!=='ready'||loginBlocked)return;actionLock.current=true;setBusy('login');setError('');try{clearPrivate();await api.login()}catch(e){setErr(e);if(['login_update_required','login_attempt_pending','login_preflight_unavailable'].includes(e?.code)){setSession('inactive');if(e.code==='login_update_required')onCheckLoginReadiness()}else setSession('unknown')}finally{actionLock.current=false;setBusy('')}}
 async function logout(){if(actionLock.current||!signed)return;actionLock.current=true;setBusy('logout');setError('');setSession('closing');sessionGen.current++;clearPrivate();setTab('explore');
  try{const r=await api.localLogout();if(r.accepted){setSession('inactive');setNotice('logoutAccepted')}else{setLogoutUnconfirmed(true);setSession('unknown');setNotice('')}}catch(e){setLogoutUnconfirmed(true);setSession('unknown');setNotice('')}finally{actionLock.current=false;setBusy('')}
 }
 async function runRead(work){if(actionLock.current||actBlocked)return;actionLock.current=true;setBusy('read');setError('');try{await work()}catch(e){setErr(e)}finally{actionLock.current=false;setBusy('')}}
 async function openEdit(card){if(!signed||!profile||card.status!=='draft')return;await runRead(async()=>{const r=await api.getOwn(card.id);if(r.build.status!=='draft')throw new CommunityError('build_locked',409);setTab('new');setForm({id:r.build.id,etag:r.etag,payload:selectPayload(r.build),dirty:false});setConfirmation(null);setNotice('')})}
 async function preparePublish(card){if(!signed||!profile||card.status!=='draft'||!catalog)return;await runRead(async()=>{const r=await api.getOwn(card.id);if(r.build.status!=='draft')throw new CommunityError('build_locked',409);const payload=selectPayload(r.build),rules=await api.rules(payload.speciesId,payload.level);if(!assessBuild(payload,catalog,rules).ok){setError('publication_not_supported_by_beta_evidence');return}setConfirmation({kind:'publish',id:card.id,etag:r.etag,payload,title:r.build.title,author:r.build.author.nickname})})}
 async function prepareRemove(card){if(!signed)return;await runRead(async()=>{const r=await api.getOwn(card.id);setConfirmation({kind:'remove',id:card.id,etag:r.etag,title:r.build.title,status:r.build.status})})}
 function openReport(card){if(!signed||!profile||actBlocked){setError('profile_required');return}if(card.status!=='published')return;setReportTarget(card);setReportReason('spam');setReportDetail('');setConfirmation(null)}
 function done(kind){
  setUncertain(null);setConfirmation(null);setReportTarget(null);setError('');setNotice(kind);
  if(kind==='created'||kind==='updated'){setForm(null);setTab('mine')}
  setOwnTick(x=>x+1);if(['published','removed'].includes(kind))setFeedTick(x=>x+1)
 }
 async function mutation(p,work,onSuccess){
  if(actionLock.current||actBlocked||!signed)return;actionLock.current=true;setBusy('write');setError('');setNotice('');
  try{const result=await work();onSuccess(result)}catch(e){
   if(e.ambiguous||e.code==='stale_build'||e.code==='build_locked'||e.code==='receipt_conflict'||e.code==='create_conflict'){setUncertain({...p,reason:e.code,server:null});setNotice('uncertain');if(e.code==='create_conflict')setErr(e)}
   else setErr(e);
  }finally{actionLock.current=false;setBusy('')}
 }
 function submitProfile(){if(!nicknameConsent||!nickname.trim())return;const nick=nickname.trim();void mutation({kind:'profile',nickname:nick},()=>api.profile(nick),p=>{setProfile(p);done('profileSaved')})}
 function submitForm(){if(!form||!catalog||ruleState.key!==form.payload.speciesId+':'+form.payload.level||!assessBuild(form.payload,catalog,ruleState.data).ok)return;
  const payload={...form.payload,title:form.payload.title.trim()},existing=form.id,requestId=existing?null:crypto.randomUUID(),p={kind:existing?'update':'create',id:existing??null,requestId,etag:form.etag,payload};
  void mutation(p,()=>existing?api.update(existing,form.etag,payload):api.create(requestId,payload),()=>done(existing?'updated':'created'))
 }
 function confirmAction(){const p=confirmation;if(!p)return;if(p.kind==='publish')void mutation(p,async()=>{const r=await api.publish(p.id,p.etag);if(!same(selectPayload(r.build),p.payload))throw new CommunityError('invalid_response',0,true);return r},()=>done('published'));else if(p.kind==='remove')void mutation(p,()=>api.remove(p.id,p.etag),()=>done('removed'))}
 function submitReport(){if(!reportTarget)return;const id=reportTarget.id;void mutation({kind:'report',id,reason:reportReason},()=>api.report(id,reportReason,reportDetail),()=>done('reported'))}
 async function reconcile(){
  const p=uncertain;if(!p||actionLock.current)return;actionLock.current=true;setBusy('read');setError('');
  try{
   if(p.kind==='report'){setNotice('reportUnconfirmed');setReportTarget(null);setUncertain({...p,server:{unconfirmed:true}});return}
   if(p.kind==='profile'){const current=await api.me();if(current.nickname===p.nickname){setProfile(current);done('profileSaved')}else setUncertain({...p,server:{profile:current}});return}
   let r;try{r=p.kind==='create'?await api.getCreateReceipt(p.requestId):await api.getOwn(p.id)}catch(e){if(e.code==='not_found'||e.code==='build_removed'){if(p.kind==='remove'){done('removedRead');return}setUncertain({...p,server:{missing:true}});setNotice('stateMissing');return}throw e}
   const payload=selectPayload(r.build);
   if((p.kind==='create'||p.kind==='update')&&r.build.status==='draft'&&same(payload,p.payload)&&(p.kind==='create'||r.etag!==p.etag)){done(p.kind==='create'?'created':'updated');return}
   if(p.kind==='publish'&&r.build.status==='published'&&same(payload,p.payload)&&r.etag!==p.etag){done('published');return}
   setUncertain({...p,server:r});setNotice('serverDifferent');
  }catch(e){setErr(e);setNotice('uncertain')}finally{actionLock.current=false;setBusy('')}
 }
 function discardAndOpenServer(){if(!uncertain?.server?.build)return;const r=uncertain.server;setUncertain(null);setConfirmation(null);setError('');setNotice('');if(r.build.status==='draft'){setTab('new');setForm({id:r.build.id,etag:r.etag,payload:selectPayload(r.build),dirty:false})}else{setForm(null);setTab('mine');setOwnTick(x=>x+1)}}
 // Explicit acknowledgement, not replay. For absent create, retain local text,
 // allow a NEW action only after user accepts verified absence; no auto submit.
 function acknowledgeNoReplay(){if(!uncertain?.server)return;const p=uncertain;setUncertain(null);setConfirmation(null);setReportTarget(null);setError('');setNotice('noneRepeated');if(['create','update','publish','remove'].includes(p.kind)){setForm(null);setTab('mine');setOwnTick(x=>x+1)}}
 const noticeText=()=>({
  profileSaved:t('Apelido público salvo.','Public nickname saved.'),created:t('Rascunho criado.','Draft created.'),updated:t('Rascunho atualizado.','Draft updated.'),published:t('Build teórica compartilhada.','Theoretical build shared.'),removed:t('Build excluída.','Build deleted.'),removedRead:t('A build não está disponível nas suas builds.','The build is not available among your builds.'),reported:t('Denúncia registrada.','Report submitted.'),reportUnconfirmed:t('Não foi possível confirmar a denúncia. Não repita automaticamente.','Report could not be confirmed. Do not repeat automatically.'),uncertain:t('A operação pode ter sido gravada. Consulte o estado sem repetir.','The operation may have been committed. Check the state without repeating.'),serverDifferent:t('O estado do servidor é diferente. Seu texto local foi preservado.','Server state differs. Your local text was preserved.'),stateMissing:t('O recibo ou registro não está disponível. Isso não significa que seja seguro reenviar; nenhuma operação foi repetida.','The receipt or record is unavailable. That does not mean it is safe to resend; no action was repeated.'),noneRepeated:t('Verificação encerrada; nenhuma operação foi repetida.','Check ended; no action was repeated.'),logoutAccepted:t('Pedido de encerramento desta sessão aceito. Não encerra sua conta Discord nem outras sessões.','Request to end this session accepted. Does not sign you out of Discord or other sessions.'),linkCopied:t('Link copiado.','Link copied.')
 })[notice]??'';
 const filteredSpecies=(catalog?.speciesIds??[]).filter(i=>!speciesNeedle||(n.species(i)+' #'+i).toLocaleLowerCase().includes(speciesNeedle.toLocaleLowerCase().trim()));
 return <section className="community-page" aria-label={t('Comunidade de Builds','Build Community')}>
  <header className="community-hero"><div className="community-top"><span className="brand">PokéAtlas</span><div className="community-actions" role="group" aria-label={t('Idioma da comunidade (sem recarregar)','Community language (without reloading)')}><span className="community-small">{t('Idioma da comunidade','Community language')}</span><button type="button" lang="pt-BR" aria-pressed={lang==='pt'} onClick={()=>setLang('pt')}>PT</button><button type="button" lang="en" aria-pressed={lang==='en'} onClick={()=>setLang('en')}>EN</button></div></div><h1>{t('Comunidade de Builds','Build Community')}</h1><p>{t('Explore e compartilhe estratégias de treinadores. A consulta é gratuita; entre com Discord para criar.','Explore and share trainer strategies. Browsing is free; sign in with Discord to create.')}</p><p className="community-theory">{theory(t)}</p><p className="community-small">{t('Base de referência: somente formas base presentes no catálogo. Isso não comprova obtenção no jogo.','Reference catalog: base forms only. This does not establish in-game acquisition.')}</p></header>
  <nav className="community-controls" aria-label={t('Seções','Sections')}>{[['explore',t('Explorar','Explore')],['mine',t('Minhas builds','My builds')],['new',t('Nova build','New build')]].map(([key,label])=><button type="button" key={key} aria-current={tab===key?'page':undefined} disabled={actBlocked||key==='new'&&(!signed||!profile||!catalog)} onClick={()=>navigate(key)}>{label}</button>)}</nav>
  <section className="community-panel" aria-label={t('Sessão','Session')}><div className="community-controls">
   {session==='checking'&&<p role="status">{t('Verificando sessão…','Checking session…')}</p>}
   {session==='active'&&<><p>{profile?t('Treinador','Trainer')+': '+profile.nickname:t('Conectado. Prepare seu apelido.','Signed in. Set your nickname.')}</p><button type="button" disabled={!!busy} onClick={()=>{if(dirty||uncertain){setNavTarget('logout');return}void logout()}}>{t('Encerrar esta sessão','End this session')}</button></>}
   {session==='inactive'&&(loginBlocked?<p role="status">{t('Abra o PokéAtlas no navegador para entrar com Discord','Open PokéAtlas in your browser to sign in with Discord')}</p>:loginReadiness==='ready'?<button className="primary" type="button" disabled={!!busy} onClick={()=>{if(dirty||uncertain){setNavTarget('reauth');return}void login()}}>{t('Entrar com Discord','Sign in with Discord')}</button>:<><p role="status">{loginReadiness==='checking'?t('Verificando atualização segura da Wiki…','Checking the safe Wiki update…'):t('A atualização segura da Wiki ainda não foi confirmada. Aguarde ou recarregue normalmente, sem limpar seus dados.','The safe Wiki update has not been confirmed. Wait or normally reload, without clearing your data.')}</p><button type="button" disabled={loginReadiness==='checking'||!!busy} onClick={onCheckLoginReadiness}>{t('Verificar atualização','Check update')}</button></>)}
   {session==='unknown'&&(logoutUnconfirmed?<p role="alert">{t('Não foi possível confirmar o encerramento desta sessão. Não repita o login nem o encerramento nesta aba. Seus rascunhos não foram excluídos.','This session termination could not be confirmed. Do not sign in or end the session again in this tab. Drafts were not deleted.')}</p>:<><p role="alert">{t('Sessão não confirmada.','Session not confirmed.')}</p><button type="button" disabled={!!busy} onClick={()=>void checkSession()}>{t('Verificar sessão','Check session')}</button></>)}
   {session==='closing'&&<p role="status">{t('Encerrando esta sessão… não feche a aba.','Ending this session… do not close the tab.')}</p>}
  </div><p className="community-small">{t('Apelido e builds compartilhadas ficam públicos. E-mail, Discord, denúncias e progresso pessoal não aparecem na comunidade.','Nickname and shared builds are public. Email, Discord identity, reports and personal game progress are not shown.')}</p></section>
  {signed&&!profile&&<form className="community-panel" onSubmit={e=>{e.preventDefault();submitProfile()}}><h2>{t('Seu apelido público','Your public nickname')}</h2><Field label={t('Apelido','Nickname')}><input required maxLength={32} value={nickname} onChange={e=>setNickname(e.target.value)} disabled={actBlocked}/></Field><label className="community-check"><input type="checkbox" checked={nicknameConsent} disabled={actBlocked} onChange={e=>setNicknameConsent(e.target.checked)}/>{t('Entendo que meu apelido e builds compartilhadas ficarão públicos.','I understand that my nickname and shared builds will be public.')}</label><button className="primary" disabled={actBlocked||!nicknameConsent||!nickname.trim()}>{t('Salvar apelido','Save nickname')}</button></form>}
  {!signed&&(dirty||uncertain)&&<section className="community-panel retained"><h2>{t('Alterações locais retidas','Retained local changes')}</h2><p>{t('A sessão não foi confirmada. Sua edição fica nesta aba; copie o texto antes de fazer novo login. Nenhuma gravação foi repetida.','Session not confirmed. Your edit remains in this tab; copy the text before signing in again. No write has been repeated.')}</p>{form?.dirty&&<><Field label={t('Título local','Local title')}><input readOnly value={form.payload.title}/></Field><Field label={t('Descrição local','Local description')}><textarea readOnly value={form.payload.description}/></Field></>}</section>}
  {navTarget&&<section id="community-nav-confirm" tabIndex="-1" className="community-confirm" role="group" aria-label={t('Descartar edição','Discard edit')}><p>{t('Descartar somente as alterações locais ainda não salvas?','Discard only local unsaved changes?')}</p><button type="button" disabled={!!busy} onClick={()=>setNavTarget(null)}>{t('Manter edição','Keep editing')}</button> <button type="button" disabled={!!busy} onClick={()=>navTarget==='logout'?void logout():navTarget==='reauth'?void login():moveTab(navTarget)}>{t('Confirmar descarte','Confirm discard')}</button></section>}
  {notice&&<p className="community-notice" role="status">{noticeText()}</p>}{error&&<p className="community-error" role="alert">{errorText(error,t)}</p>}
  {uncertain&&<section id="community-uncertain" tabIndex="-1" className="community-confirm" aria-label={t('Verificar operação','Check operation')}><h2>{t('Operação não confirmada','Unconfirmed action')}</h2><p>{t('Nenhuma gravação será repetida automaticamente.','No write will be repeated automatically.')}</p><button type="button" disabled={!!busy||!signed||uncertain.kind==='report'&&!!uncertain.server} onClick={()=>void reconcile()}>{t('Consultar estado sem repetir','Check state without repeating')}</button>
   {uncertain.server?.build&&<><p>{t('Versão do servidor','Server version')}: {uncertain.server.build.title}</p><button type="button" disabled={!!busy} onClick={discardAndOpenServer}>{t('Descartar alterações locais e abrir esta versão','Discard local changes and open this version')}</button></>}
   {uncertain.server&&!uncertain.server.build&&<button type="button" disabled={!!busy} onClick={acknowledgeNoReplay}>{['create','update','publish','remove'].includes(uncertain.kind)?t('Descartar edição local e voltar às minhas builds (sem reenviar)','Discard local edit and return to my builds (without resending)'):t('Encerrar verificação sem repetir','End check without repeating')}</button>}
  </section>}
  <h2 ref={heading} tabIndex="-1">{tab==='explore'?t('Explorar builds','Explore builds'):tab==='mine'?t('Minhas builds','My builds'):t('Editor de build','Build editor')}</h2>
  {['unavailable','limited'].includes(catalogState)&&<section className="community-panel"><p role="alert">{catalogState==='limited'?t('Limite compartilhado do catálogo atingido. Tente mais tarde; edição desativada.','Shared catalog limit reached. Try later; editing disabled.'):t('Catálogo indisponível. Nenhuma build fictícia será exibida; edição desativada.','Catalog unavailable. No sample builds will be shown; editing disabled.')}</p><button type="button" onClick={()=>setCatalogTick(x=>x+1)} disabled={!!busy}>{t('Consultar catálogo novamente','Check catalog again')}</button></section>}
  {tab==='explore'&&<>
   <form className="community-panel community-filters" onSubmit={e=>{e.preventDefault();setFilters({speciesId:speciesFilter?Number(speciesFilter):null,q:q.trim()});closeDetail()}}>
    <Field label={t('Buscar no título (todas as builds)','Search titles (all builds)')}><input type="search" maxLength={80} value={q} onChange={e=>setQ(e.target.value)}/></Field>
    {catalog&&<><Field label={t('Buscar espécie na lista','Find species in the list')}><input type="search" maxLength={80} value={speciesNeedle} onChange={e=>setSpeciesNeedle(e.target.value)}/></Field><Field label={t('Pokémon','Pokémon')}><select value={speciesFilter} onChange={e=>setSpeciesFilter(e.target.value)}><option value="">{t('Todos do catálogo','All catalog species')}</option>{speciesFilter&&!filteredSpecies.includes(Number(speciesFilter))&&<option value={speciesFilter}>{n.species(Number(speciesFilter))}</option>}{filteredSpecies.map(i=><option key={i} value={i}>#{i} {n.species(i)}</option>)}</select></Field></>}
    <button className="primary" disabled={!!busy}>{t('Aplicar filtros','Apply filters')}</button>
   </form>
   {detailStatus!=='idle'&&<section className="community-panel" aria-label={t('Build aberta','Opened build')}><button type="button" ref={detailCloseButton} onClick={()=>closeDetail(true)}>{t('Fechar detalhes','Close details')}</button>{detailStatus==='loading'&&<p role="status">{t('Consultando build…','Checking build…')}</p>}{detailStatus==='unavailable'&&<p>{t('Build indisponível.','Build unavailable.')}</p>}{publicDetail&&<><BuildCard build={publicDetail} detail meta={meta} lang={lang} signed={signed} busy={actBlocked} onReport={openReport}/><button type="button" onClick={()=>{const url=new URL(import.meta.env.BASE_URL+'#community?build='+publicDetail.id,location.origin);void navigator.clipboard?.writeText(url.href).then(()=>setNotice('linkCopied')).catch(()=>setError('request_failed'))}}>{t('Copiar link público','Copy public link')}</button><p className="community-small"><code>{import.meta.env.BASE_URL+'#community?build='+publicDetail.id}</code></p></>}</section>}
   {feed.status==='loading'&&<p role="status">{t('Carregando builds…','Loading builds…')}</p>}{['unavailable','limited'].includes(feed.status)&&<section className="community-panel"><p role="alert">{feed.status==='limited'?t('Limite compartilhado de consultas atingido. Tente mais tarde; o limite diário pode durar até o próximo dia.','Shared read limit reached. Try later; the daily limit may last until the next day.'):t('Listagem indisponível. Não há exemplos simulados.','Listing unavailable. No simulated examples.')}</p><button type="button" onClick={()=>{closeDetail();setFeedTick(x=>x+1)}} disabled={!!busy}>{t('Consultar novamente','Check again')}</button></section>}
   {feed.status==='ready'&&!feed.items.length&&<p className="community-panel" role="status">{t('Nenhuma build encontrada com esses filtros.','No builds found for these filters.')}</p>}
   <div className="community-grid">{feed.items.map(b=><BuildCard key={b.id} build={b} meta={meta} lang={lang} signed={signed} busy={actBlocked} onRead={openDetail} onReport={openReport}/>)}</div>
   {feed.nextCursor&&<button type="button" disabled={!!busy} onClick={()=>void more(true)}>{t('Carregar mais builds','Load more builds')}</button>}
   {feed.status==='ready'&&<p className="community-small">{feed.items.length} {t('builds carregadas','builds loaded')}</p>}
  </>}
  {tab==='mine'&&(!signed?<p>{t('Entre com Discord para acessar suas builds privadas.','Sign in with Discord to access your private builds.')}</p>:<>
   {own.status==='loading'&&<p role="status">{t('Carregando suas builds…','Loading your builds…')}</p>}{own.status==='unavailable'&&<><p role="alert">{t('Suas builds estão indisponíveis.','Your builds are unavailable.')}</p><button type="button" disabled={!!busy} onClick={()=>setOwnTick(x=>x+1)}>{t('Consultar novamente','Check again')}</button></>}
   {own.status==='ready'&&!own.items.length&&<p>{t('Você ainda não tem builds.','You have no builds yet.')}</p>}
   <div className="community-grid">{own.items.map(b=><BuildCard key={b.id} build={b} meta={meta} lang={lang} own busy={actBlocked} onEdit={openEdit} onPublish={preparePublish} onRemove={prepareRemove}/>)}</div>
   {own.nextCursor&&<button type="button" disabled={!!busy} onClick={()=>void more(false)}>{t('Carregar mais','Load more')}</button>}
  </>)}
  {tab==='new'&&signed&&profile&&catalog&&form&&<><Editor form={form} setForm={setForm} catalog={catalog} ruleState={ruleState} lang={lang} meta={meta} busy={!!busy} onSubmit={submitForm} edit={!!form.id} blocked={!!uncertain} error={null}/>{ruleState.error&&<button type="button" onClick={()=>setRuleTick(x=>x+1)} disabled={!!busy}>{t('Consultar regras novamente','Check rules again')}</button>}</>}
  {confirmation&&<section id="community-action-confirm" tabIndex="-1" className="community-confirm" role="group" aria-label={t('Confirmar ação','Confirm action')}><h2>{confirmation.kind==='publish'?t('Compartilhar build teórica','Share theoretical build'):t('Excluir build','Delete build')}</h2><p><strong>{confirmation.title}</strong></p><p>{confirmation.kind==='publish'?t('O título, os atributos e seu apelido público ficarão disponíveis. A build publicada não poderá ser editada.','Title, stats and public nickname will be available. Shared builds cannot be edited.'):t('A build será removida da sua lista e, se compartilhada, deixará de aparecer publicamente.','The build will be removed from your list and, if shared, no longer appears publicly.')}</p>{confirmation.kind==='publish'&&<p className="community-theory">{theory(t)}</p>}<button type="button" disabled={actBlocked} onClick={()=>setConfirmation(null)}>{t('Cancelar','Cancel')}</button> <button className="primary" type="button" disabled={actBlocked} onClick={confirmAction}>{confirmation.kind==='publish'?t('Confirmar compartilhamento','Confirm sharing'):t('Confirmar exclusão','Confirm deletion')}</button></section>}
  {reportTarget&&<form id="community-report-confirm" tabIndex="-1" className="community-confirm" onSubmit={e=>{e.preventDefault();submitReport()}}><h2>{t('Denunciar build','Report build')}</h2><p>{reportTarget.title}</p><Field label={t('Motivo','Reason')}><select value={reportReason} disabled={actBlocked} onChange={e=>setReportReason(e.target.value)}>{[['spam',t('Spam','Spam')],['abuse',t('Abuso','Abuse')],['illegal_build',t('Suspeita de informação incorreta','Suspected misleading build')],['other',t('Outro','Other')]].map(([x,y])=><option key={x} value={x}>{y}</option>)}</select></Field><Field label={t('Detalhe opcional (privado)','Optional detail (private)')}><textarea maxLength={1000} disabled={actBlocked} value={reportDetail} onChange={e=>setReportDetail(e.target.value)}/></Field><p className="community-small">{t('A denúncia não prova ilegalidade; fica para revisão da moderação.','A report is not proof of illegality; moderators review it.')}</p><button type="button" disabled={actBlocked} onClick={()=>setReportTarget(null)}>{t('Cancelar','Cancel')}</button> <button type="submit" disabled={actBlocked}>{t('Enviar denúncia','Submit report')}</button></form>}
  <footer className="community-small">{t('PokéAtlas · Comunidade teórica. Não contém comentários, curtidas ou uploads de imagens.','PokéAtlas · Theoretical community. No comments, likes or image uploads.')}</footer>
 </section>;
}
