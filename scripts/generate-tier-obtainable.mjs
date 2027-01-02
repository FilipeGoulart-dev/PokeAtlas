/** Run after synchronizing PUE data and reviewing evidence:
 * node scripts/generate-tier-obtainable.mjs <PUE data directory> <league.json path> <output.json>
 * No network, no publishing. Review diffs before applying output. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {pairCompatibility,gendersFor,offspringIdsFor,canBreed,isDitto} from '../src/puePair.js';
const [sourceDir,leaguePath,out]=process.argv.slice(2);
if(!sourceDir||!leaguePath||!out)throw Error('Expected PUE data directory, league.json and output path');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const data=n=>read(new URL('../src/data/'+n+'.json',import.meta.url));
const source=n=>read(path.join(sourceDir,n+'.json'));
const original=data('tier-ranking'), release=data('pue-release');
const gatesPath=new URL('./tier-obtainability-gates.json',import.meta.url),gates=read(gatesPath);
// Gate aliases are independently audited against this version; never reuse stale gate evidence.
assert.equal(gates.version,release.version,'Review gate evidence for the new PUE version before regenerating');
const raw=source('species'),moves=source('moves').moves,chart=source('types').chart,league=read(leaguePath),tutors=source('move_tutors');
const names=new Map(Object.entries(raw).filter(([n,s])=>s&&Number.isInteger(s.dex_no)&&!s.pue_forma_de));
const S=new Map([...names].map(([name,s])=>[s.dex_no,{...s,name}]));
const M=new Map(moves.map(x=>[x.id,x])),T=Object.keys(chart);
assert.equal(S.size,names.size);
const clamp=x=>Math.min(1,Math.max(0,x)),eff=(at,types)=>types.reduce((m,t)=>m*(chart[at]?.[t]??1),1);
const norm=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const rawStats=s=>[Object.values(s.base).reduce((a,b)=>a+b,0),Math.max(s.base.atk,s.base.spa),s.base.spe,s.base.hp*(s.base.def+s.base.spd)/2];
const dist=[0,1,2,3].map(i=>[...S.values()].map(s=>rawStats(s)[i]).sort((a,b)=>a-b));
const pct=(d,v)=>(d.filter(n=>n<v).length+.5*d.filter(n=>n===v).length)/d.length;
const tutorList=Object.values(tutors).filter(x=>x?.move&&Array.isArray(x.eligible));
const E=data('pue-event-encounters').species,L=data('game-locations').species,F=data('pue-fishing').registros,SW=data('pue-swimmers').registros,SPECIAL=data('pue-guide-reference').specialEncounters,FIX=data('pue-static-encounters');
const SHOP=data('pue-shops'),mining=data('pue-guide-mining'),pedidos=data('pue-progress').pedidos,items=new Map(data('pba-game-catalogues').items.map(x=>[x.id,x]));
const egg=data('pue-daycare').eggSpecies,breed=data('pue-breeding').species,ditto=data('pue-ditto');
const gyms=data('pue-gym-teams'),order=['brock','misty','surge','erika','koga','blaine','sabrina','giovanni_gym'];
const gymsTeams=order.map(k=>gyms[k].storyParty.map(({id,level})=>({id,level})));
const leagueRounds=league.levels.map((level,i)=>{
 const parties=i<3?league.tiers[['weak','mid','strong'][i]].map(k=>league.aces[k].party):[league.champion_ace.party];
 return parties.map(party=>party.map(name=>names.get(name)).filter(Boolean).sort((a,b)=>rawStats(b)[0]-rawStats(a)[0]).slice(0,league.team_size[i]).map(s=>({id:s.dex_no,level})));
});
const firstFinal=Object.values(league.blue.parties).map(party=>party.map(([name,level])=>({id:names.get(name)?.dex_no,level})));
assert.ok([...leagueRounds.flat(),...firstFinal].every(team=>team.length&&team.every(m=>S.has(m.id)&&m.level)));
function stageAt(place){
 const s=norm(place).replaceAll('_',' ');
 if(s.includes(gates.diveFossa.match))return gates.diveFossa.stage;
 if(/clareira secreta|\bsecreta\b|hidden cove|\bcovil\b|\bhordas\b|profundezas|pond swimmers/.test(s))return null;
 if(/cerulean cave|caverna de cerulean|new bark|galeford|rota 26\b|route 26\b|ilha de mare|island/.test(s))return 10;
 if(/estrada da vitoria|victory road|rota 23\b|route 23\b|indigo/.test(s))return 9;
 if(/saffron|silph/.test(s))return 7;
 if(/cinnabar|seafoam|rota 2[01]\b|route 2[01]\b/.test(s))return 6;
 if(/fuchsia|safari/.test(s))return 5;
 if(/celadon|lavender|torre pokemon|tunel de pedra|rock tunnel|usina de energia|power plant/.test(s))return 4;
 if(/vermilion|caverna de diglett|diglett/.test(s))return 3;
 if(/monte lua|mt moon|cerulean/.test(s))return 2;
 if(/pallet|viridian|pewter|pousada da floresta/.test(s))return 1;
 const r=Number(s.match(/(?:rota|route) (\d+)\b/)?.[1]);
 if([1,2,22].includes(r))return 1;if([3,4,5,24,25].includes(r))return 2;if([6,11].includes(r))return 3;if([7,8,9,10].includes(r))return 4;if(r>=12&&r<=19)return 5;
 return null;
}
const proofs=new Map(),access=new Map();
const ease=(weight,n=1)=>.75*(14*clamp(Math.sqrt(weight/100))+6*clamp(Math.log(1+n)/Math.log(6)));
function add(id,e){
 if(!S.has(id))return false;
 const p=proofs.get(id)??[],key=JSON.stringify(e);if(!p.some(x=>JSON.stringify(x)===key))p.push(e);proofs.set(id,p);
 if(e.stage!==null&&Number.isInteger(e.stage)){const prev=access.get(id);if(!prev||e.stage<prev.stage||(e.stage===prev.stage&&e.ease>prev.ease)){access.set(id,e);return true;}}
 return p.length===1&&!p[0]._seen;
}
function direct(id,kind,place,stage,easiness,source,extra={}){add(id,{kind,place,stage,ease:easiness,source,...extra})}
for(const [k,v] of Object.entries(L))for(const r of v.encounters??[]){
 if(!(r.weight>0)||r.disguised)continue;
 const water=/\(nado\)/i.test(r.location),st=stageAt(r.location),stage=st===null?null:water?Math.max(6,st):st;
 const dive=norm(r.location).includes(gates.diveFossa.match);
 direct(+k,water?'swimmer':'wild',r.location,stage,Number.isFinite(r.chance)&&r.chance>0?ease(r.chance):6,dive?'game-locations.json; arena_advanced/mergulho.json/.gd; data/encounters/pue_dive_fossa.json':'game-locations.json',{level:r.min??null,condition:r.period??null,tableWeight:Number.isFinite(r.chance)?r.chance:null,...(dive?{placePt:gates.diveFossa.pt,placeEn:gates.diveFossa.en,conditions:gates.diveFossa.requires}: {})});
}
for(const r of SW)if(r.peso>0){const st=stageAt(r.local),stage=st===null?null:Math.max(6,st);direct(r.dex_id,'swimmer',r.local,stage,ease(r.chance_tabela_pct??1),'pue-swimmers.json',{level:r.nivel_min??null,tableWeight:r.chance_tabela_pct??null});}
for(const r of F)if(r.peso>0||r.chance_na_faixa_pct>0){
 const st=stageAt(r.zona),rod={'Old Rod':3,'Good Rod':5,'Super Rod':5}[r.vara_minima],stage=st===null||rod===undefined?null:Math.max(st,rod,/route_(19|20|21)_|seafoam|cinnabar_water/.test(r.zona_id)?6:0);
 direct(r.dex_id,'fishing',r.zona,stage,ease(r.chance_na_faixa_pct??1),'pue-fishing.json',{rod:r.vara_minima,level:r.nivel_min??null,tableWeight:r.chance_na_faixa_pct??null});
}
for(const [k,text] of Object.entries(SPECIAL))if(text.startsWith('Pokémon inicial'))direct(+k,'starter','Oak Laboratory',0,15,'pue-guide-reference.json');
const fixedStage={144:7,145:7,146:7,150:10,280:1,447:2};
for(const [k,r] of Object.entries(FIX))if(r.note&&r.method)direct(+k,'fixed_reward',r.place,fixedStage[k]??null,6,'pue-static-encounters.json',{method:r.method,condition:r.flag??null});
if(SPECIAL[143])direct(143,'fixed_reward','Rota 16 · Poké Flute',5,6,'pue-guide-reference.json');
if(SPECIAL[369])direct(369,'fixed_reward','Cerulean Depths · Dive',8,6,'pue-guide-reference.json');
for(const [k,rows] of Object.entries(E))for(const r of rows){
 const stage=r.type==='reward'?({game_corner:4,rocket_hideout_b3f:4,cinnabar_lab:6}[r.area]??null):r.type==='wounded_jackpot'?stageAt(r.area):10;
 if(['reward','island_daily_traveler','island_boss','wounded_jackpot'].includes(r.type)&&r.source)direct(+k,r.type,r.area,stage,6,'pue-event-encounters.json: '+r.source,{level:r.level??null});
}
// Ditto masquerades, not its disguises. Positive evidence comes from dedicated mechanics+locations.
if(ditto.zonasFurtivas?.length||ditto.zonasDiretas?.length)direct(132,'disguised_ditto','Zonas de Ditto disfarçado',null,4,'pue-ditto.json (only Ditto, never disguises)');
// Preserve the approved acquisition-ease formula: highest table weight and
// count of distinct locations for each documented method and estimated stage.
access.clear();
for(const [id,entries] of proofs){
 const groups=new Map();
 for(const e of entries){if(e.stage===null)continue;const key=e.kind+'|'+e.source+'|'+e.stage;const a=groups.get(key)??[];a.push(e);groups.set(key,a);}
 for(const a of groups.values()){
  const best=a.slice().sort((x,y)=>(y.tableWeight??0)-(x.tableWeight??0))[0];
  const e={...best,ease:Number.isFinite(best.tableWeight)&&best.tableWeight>0?ease(best.tableWeight,new Set(a.map(r=>r.place)).size):best.ease};
  const prev=access.get(id);if(!prev||e.stage<prev.stage||(e.stage===prev.stage&&e.ease>prev.ease))access.set(id,e);
 }
}
// For evolution items, record concrete positive shop/mining/mission source, not an item ID alone.
function itemProof(id){
 if(!items.has(id))return null;const list=[];
 for(const shop of SHOP[id]??[]){const st=stageAt(shop);if(st!==null)list.push({stage:st,source:'pue-shops.json',place:shop});else list.push({stage:null,source:'pue-shops.json',place:shop});}
 for(const [place,rows] of Object.entries(mining))if(Array.isArray(rows)){const row=rows.find(r=>r.id===id&&r.weight>0);if(!row)continue;const cave=place==='caverna'&&gates.caveMining.items.includes(id)&&Number.isInteger(row.minLevel);list.push(cave?{stage:gates.caveMining.stage,source:'pue-guide-mining.json; veio.gd; data/maps/route_3.json',place:gates.caveMining.pt,placeEn:gates.caveMining.en,miningLevel:row.minLevel}:{stage:null,source:'pue-guide-mining.json',place});}
 for(const p of pedidos)if(new RegExp('(?:^|[^a-z0-9_])'+id+'(?:$|[^a-z0-9_])','i').test(p.recompensa??'')){const alias=gates.missionAliases[p.id];const verified=alias?.item===id&&p.requisito?.includes(alias.requires);list.push({stage:verified?alias.stage:stageAt(p.local),source:verified?'pue-progress.pedidos; arena_advanced/pedidos.json':'pue-progress.pedidos',place:p.titulo+' · '+(verified?alias.pt:p.local),placeEn:verified?alias.en:undefined,condition:p.requisito});}
 for(const g of items.get(id).guideObtain??[])if(/^Recompensa da missão/.test(g)||/^Mineração/.test(g))list.push({stage:/Recompensa/.test(g)?stageAt(g):null,source:'pba-game-catalogues.items.guideObtain',place:g});
 return list.sort((a,b)=>(a.stage??99)-(b.stage??99))[0]??null;
}
const evs=s=>s.evolutions??(s.evolution?[s.evolution]:[]);
const levelStage=level=>{if(!Number.isFinite(level))return null;const i=gymsTeams.findIndex(t=>Math.max(...t.map(x=>x.level))>=level);return i>=0?i+1:level<=Math.max(...league.levels)?9:10;};
const teaching=new Map();
for(const z of items.values())if(z.effect?.teach){const a=teaching.get(z.effect.teach)??[];a.push(z.id);teaching.set(z.effect.teach,a);}
function moveProof(s,id){
 const direct=(s.learnset??[]).filter(([,m])=>m===id).map(([level])=>level);
 if(direct.length)return {stage:levelStage(Math.min(...direct)),source:'PUE level-up'};
 if((s.evo_moves??[]).includes(id))return {stage:null,source:'PUE evolution move'};
 if((s.tm??[]).includes(id)&&!(s.tm_todo??[]).includes(id)){for(const item of teaching.get(id)??[]){const proof=itemProof(item);if(proof)return proof;}}
 if(tutorList.some(t=>t.move===id&&t.eligible.includes(s.name)))return {stage:null,source:'PUE tutor compatibility; tutor route unestimated'};
 return null;
}
function evolutionProof(s,e){
 const method=e.method??(Number.isInteger(e.level)?'level':null);if(!['level','moonlight','trade','item','shed'].includes(method))return null;
 const cond=e.pue??{},allowed=new Set(['nivel','amizade','hora','genero','golpe','golpe_tipo','time_especie','time_tipo','chuva','atq_def','usos','sorteio','segura']);
 if(Object.keys(cond).some(k=>!allowed.has(k)))return null;
 const item=e.item??cond.segura;let ip=null;if(item&&! (ip=itemProof(item)))return null;
 if(method==='item'&&!item)return null;
 if(method==='trade'&&!item){ip=itemProof('linking_cord');} // explicit trade is possible, but no assumed stage
 let mp=null;if(cond.golpe&&!(mp=moveProof(s,cond.golpe)))return null;
 if(cond.usos){for(const id of Object.keys(cond.usos)){const m=moveProof(s,id);if(!m)return null;mp=m;}}
 if(cond.golpe_tipo){const moves=[...(s.learnset??[]).map(x=>x[1]),...(s.evo_moves??[])];const found=moves.filter(id=>M.get(id)?.type===cond.golpe_tipo).map(id=>moveProof(s,id)).filter(Boolean);if(!found.length)return null;mp=found.sort((a,b)=>(a.stage??99)-(b.stage??99))[0];}
 if(cond.time_especie&&!proofs.has(names.get(cond.time_especie)?.dex_no))return null;
 if(cond.time_tipo&&![...proofs.keys()].some(id=>S.get(id).types.includes(cond.time_tipo)))return null;
 if(cond.genero==='female'&&s.gender_ratio===0||cond.genero==='male'&&s.gender_ratio===1)return null;
 const parent=access.get(s.dex_no),target=S.get(names.get(e.into)?.dex_no);
 if(!target)return null;
 const lv=e.level??cond.nivel;const ls=Number.isInteger(lv)?levelStage(lv):null;
 const stage=!parent||item&&ip.stage===null||mp&&mp.stage===null||method==='trade'&&!item?null:Math.max(parent.stage,ip?.stage??0,mp?.stage??0,ls??0);
 return {kind:'evolution',place:s.name+' → '+target.name,stage,ease:Math.min(parent?.ease??6,6),source:'PUE species.json; '+(ip?.source??mp?.source??'documented evolution method'),fromId:s.dex_no,method,level:lv??null,item:item??null,itemSource:ip?.place??null,itemSourceEn:ip?.placeEn??null,itemCondition:ip?.condition??null,miningLevel:ip?.miningLevel??null,conditions:cond};
}
// First exhaust direct/evolution phase evidence. Then infer phases only where
// breeding is needed to fill a remaining gap; it must not replace a direct
// or evolved acquisition route with a speculative timing advantage.
for(const rankBreeding of [false,true]){
let changed=true,passes=0;
while(changed&&passes++<S.size){
 changed=false;
 for(const id of [...proofs.keys()]){
  const s=S.get(id);for(const e of evs(s)){const target=names.get(e.into)?.dex_no;if(!target||target===id)continue;const ep=evolutionProof(s,e);if(ep){const had=proofs.has(target),old=access.get(target);add(target,ep);if(!had||access.get(target)!==old)changed=true;}}
  if(canBreed(id)&&!isDitto(id)&&proofs.has(132)&&gendersFor(id).some(g=>pairCompatibility(id,132,g,gendersFor(132)[0]).compatible===true)){
   for(const child of offspringIdsFor(id))if(child!==id&&S.has(child)){
    const had=proofs.has(child),old=access.get(child),parent=access.get(id),d=access.get(132);
    const stage=rankBreeding&&!old&&parent&&d?Math.max(parent.stage,d.stage,gates.daycare.stage):null;
    add(child,{kind:'breeding',place:s.name+' + Ditto',placePt:s.name+' + Ditto · '+gates.daycare.pt+(parent?.kind==='island_daily_traveler'?' · '+s.name+' capturável como viajante diário na Ilha de Maré, pós-jogo':''),placeEn:s.name+' + Ditto · '+gates.daycare.en+(parent?.kind==='island_daily_traveler'?' · '+s.name+' capturable as a daily island traveler, postgame':''),stage,ease:6,source:'puePair + pue-daycare.eggSpecies + pue-breeding + creche.gd; data/maps/route_5.json (compatible Ditto)',fromId:id});if(!had||access.get(child)!==old)changed=true;
   }
  }
 }
}
assert.ok(passes<=S.size);
}
const ids=[...proofs.keys()].sort((a,b)=>a-b),eligible=new Set(ids);
console.log('OBTAINABLE',ids.length,'STAGE KNOWN',access.size,'named',JSON.stringify([149,468,176,177,212].map(id=>({id,proof:proofs.get(id)[0],stage:access.get(id)?.stage??null}))));

const levels=(s,l,min=0)=>(s.learnset||[]).filter(([lv])=>lv<=l&&lv>=min).map(x=>x[1]);
function stageForms(s,cap,min=0,carry=[],seen=new Set()){
 if(seen.has(s.dex_no))return [];
 const nextSeen=new Set(seen).add(s.dex_no);
 const ev=(s.evolutions||[]).filter(e=>e.method==='level'&&Number.isInteger(e.level)&&e.level<=cap&&Object.keys(e.pue||{}).every(k=>k==='nivel')&&names.has(e.into));
 const out=[{s,moves:[...new Set([...carry,...levels(s,cap,min)])]}];
 for(const e of ev){const to=names.get(e.into),trigger=Math.max(min,e.level);if(trigger<=cap)out.push(...stageForms(to,cap,trigger,[...new Set([...carry,...levels(s,trigger,min),...(to.evo_moves||[])])],nextSeen));}
 return out;
}
let missingIds=new Set(),noDamage=0;
function against(start,boss){
 const enemy=S.get(boss.id), variants=stageForms(start,boss.level);
 assert.ok(enemy&&boss.level);
 const candidates=variants.map(({s,moves})=>{
   let best=0;
   for(const id of moves){const m=M.get(id);if(!m){missingIds.add(id);continue;}if(!(m.power>0)||m.self_destruct||m.category==='status')continue;
     const physical=m.category==='physical',special=m.category==='special';if(!physical&&!special)continue;
     const atk=physical?s.base.atk:s.base.spa,def=physical?enemy.base.def:enemy.base.spd,ratio=Math.min(1.5,Math.max(0,atk/Math.max(1,def)));
     const q=Math.min(100,m.power)*((Number.isFinite(m.accuracy)?m.accuracy:100)/100)*(s.types.includes(m.type)?1.5:1)*eff(m.type,enemy.types)*ratio;
     best=Math.max(best,q);
   }
   const incoming=Math.max(...enemy.types.map(t=>eff(t,s.types))),bulk=clamp((s.base.hp*(s.base.def+s.base.spd)/2)/(Math.max(1,enemy.base.hp*(enemy.base.def+enemy.base.spd)/2)*1.25));
   const resistance=incoming===0?1:incoming<1?.85:incoming===1?.55:incoming===2?.2:0;
   return {off:clamp(best/180),def:.7*resistance+.3*bulk,damaging:best>0};
 });
 const best=candidates.sort((a,b)=>(30*b.off+15*b.def)-(30*a.off+15*a.def))[0];if(!best.damaging)noDamage++;return best;
}

const ts=[['SSS',.99],['SS',.97],['S',.9],['A',.75],['B',.55],['C',.35],['D',.2],['E',.08],['F',0]];
function tierize(rows){
 const complete=rows.filter(x=>x.status!=='partial').sort((a,b)=>b.score-a.score||a.id-b.id);
 assert.ok(complete.length);
 const thresholds=ts.map(([tier,p])=>({tier,cut:complete[Math.min(complete.length-1,Math.floor(complete.length*(1-p)+1e-9))].score}));
 for(const n of complete)n.tier=thresholds.find(c=>n.score>=c.cut).tier;
 const cuts=thresholds.map(({tier,cut})=>{let a=complete.filter(x=>x.tier===tier);return {tier,cut:a.length?Math.min(...a.map(x=>x.score)):null,n:a.length}});
 return {rows:[...complete,...rows.filter(x=>x.status==='partial').sort((a,b)=>b.score-a.score||a.id-b.id)],cuts};
}
function evidenceText(e){
 const labels={wild:['Encontro selvagem','Wild encounter'],swimmer:['Encontro aquático','Water encounter'],fishing:['Pesca','Fishing'],starter:['Inicial escolhível','Selectable starter'],fixed_reward:['Evento fixo com obtenção','Fixed acquisition event'],reward:['Recompensa','Reward'],island_daily_traveler:['Viajante capturável','Capturable traveler'],island_boss:['Chefe capturável','Capturable boss'],wounded_jackpot:['Prêmio raro do ferido','Rare wounded event prize'],disguised_ditto:['Ditto disfarçado','Disguised Ditto'],evolution:['Evolução documentada','Documented evolution'],breeding:['Criação documentada','Documented breeding']};
 const [pt,en]=labels[e.kind]??['Método documentado','Documented method'];
 const extras=[e.item,e.rod,e.level!=null?'Lv. '+e.level:null].filter(Boolean).join(' · ');
 const detail=e.placePt??e.place,detailEn=e.placeEn??e.place;
 const tail=(locale)=>(extras?' · '+extras:'')+(e.itemSource?' · '+(locale==='en'?e.itemSourceEn??e.itemSource:e.itemSource):'')+(Number.isInteger(e.miningLevel)?' · '+(locale==='en'?'Mining level ':'Nível de Mineração ')+e.miningLevel:'');
 const c=e.conditions??{};const condPt=[c.amizade!=null?'amizade ≥ '+c.amizade:null,c.hora?'horário '+c.hora:null,c.segura?'segurar '+c.segura:null,c.golpe?'conhecer '+c.golpe:null,c.golpe_tipo?'golpe tipo '+c.golpe_tipo:null,c.genero?'sexo '+c.genero:null].filter(Boolean).join(' · ');
 const condEn=[c.amizade!=null?'friendship ≥ '+c.amizade:null,c.hora?'time '+c.hora:null,c.segura?'hold '+c.segura:null,c.golpe?'know '+c.golpe:null,c.golpe_tipo?'move type '+c.golpe_tipo:null,c.genero?'gender '+c.genero:null].filter(Boolean).join(' · ');
 return {pt:pt+': '+detail+tail('pt')+(condPt?' · '+condPt:''),en:en+': '+detailEn+tail('en')+(condEn?' · '+condEn:''),source:e.source,kind:e.kind,stage:e.stage,fromId:e.fromId??null,conditions:e.conditions??e.condition??null,...(e.itemCondition?{itemCondition:e.itemCondition}:{}),...(Number.isInteger(e.miningLevel)?{miningLevel:e.miningLevel}: {})};
}
const obtainableEvidence=Object.fromEntries(ids.map(id=>{const e=access.get(id)??proofs.get(id)[0];return [id,evidenceText(e)]}));
const strengthTable={...original.strength.abilityTable};
for(const id of ids){const s=S.get(id);for(const a of [...(s.abilities??[]),s.hidden_ability].filter(Boolean))if(!strengthTable[a])strengthTable[a]={impact:null,reliability:null,points:null,reason:'Sem evidência específica suficiente; não pontuar',reasonEn:'Insufficient specific evidence; not scored',source:'Efeito não confirmado no PUE',advancedLines:[]};}
function strengthRow(id){
 const s=S.get(id),v=rawStats(s),stats=40*(.7*pct(dist[0],v[0])+.1*pct(dist[1],v[1])+.1*pct(dist[2],v[2])+.1*pct(dist[3],v[3]));
 const methods=[...(s.learnset??[]).map(x=>x[1]),...(s.evo_moves??[]),...(s.tm??[]).filter(m=>!(s.tm_todo??[]).includes(m)),...tutorList.filter(t=>t.eligible.includes(s.name)).map(t=>t.move)];
 const actual=[...new Set(methods)].map(m=>M.get(m)).filter(Boolean).filter(m=>m.power>0&&T.includes(m.type)&&!m.self_destruct&&m.category!=='status');
 const quality=m=>Math.min(100,m.power)*((Number.isFinite(m.accuracy)?m.accuracy:100)/100)*(s.types.includes(m.type)?1.5:1);
 const coverage=25*T.reduce((a,t)=>a+clamp(Math.max(0,...actual.map(m=>quality(m)*eff(m.type,[t])))/180),0)/T.length;
 const attack=10*T.reduce((a,t)=>a+(Math.max(...s.types.map(x=>eff(x,[t])))>=2?1:Math.max(...s.types.map(x=>eff(x,[t])))===1?.5:0),0)/T.length;
 const defense=10*T.reduce((a,t)=>{const e=eff(t,s.types);return a+(e===0?1:e<1?.8:e===1?.5:e===2?.2:0)},0)/T.length;
 const components={stats,coverage,typing:attack+defense},abilityOptions=[...new Set([...(s.abilities??[]),s.hidden_ability].filter(Boolean))];
 const unconfirmedOptions=abilityOptions.filter(x=>strengthTable[x].points===null),best=abilityOptions.filter(x=>strengthTable[x].points!==null).sort((a,b)=>strengthTable[b].points-strengthTable[a].points||a.localeCompare(b))[0]??null;
 if(best!==null)components.abilities=strengthTable[best].points;
 return {id,name:s.name,score:Object.values(components).reduce((a,b)=>a+b,0),tier:null,scoreMax:best===null?85:100,status:best===null?'partial':'scored',components,bestAbility:best,bestIsHidden:best!==null&&!s.abilities.includes(best)&&s.hidden_ability===best,abilityOptions,unconfirmedOptions,accessEvidence:obtainableEvidence[id]};
}
function journeyRow(id){
 const a=access.get(id),s=S.get(id),stage=a.stage,ev=evs(s);
 const evolution=ev.length?Math.max(...ev.map(e=>e.method==='level'&&e.level&&Object.keys(e.pue||{}).every(k=>k==='nivel')?15*clamp(1-(e.level-1)/60):7.5)):15;
 // Preserve the approved eight-gym formula for stages 0–8; late stage 9 uses the
 // actual tournament teams and Blue's three starter variants; stage 10 compares
 // repeat tournament teams with Leroy, not an invented postgame boss.
 const opponents=stage<=8?gymsTeams.slice(Math.max(0,stage-1)):stage===9?[...leagueRounds.slice(0,3).flat(),...firstFinal]:leagueRounds.flat();
 const teams=opponents.map(team=>team.map(b=>against(s,b)));
 const mean=k=>teams.reduce((sum,team)=>sum+team.reduce((a,x)=>a+x[k],0)/team.length,0)/teams.length;
 const components={availability:25*clamp(1-Math.max(0,stage-1)/8),easiness:a.ease,evolution,offense:30*mean('off'),defense:15*mean('def')};
 return {id,name:s.name,score:Object.values(components).reduce((a,b)=>a+b,0),tier:null,estimatedStage:stage,components,accessEvidence:obtainableEvidence[id],assessment:stage<=8?'gyms':stage===9?'league-first':'league-repeat'};
}
const st=tierize(ids.map(strengthRow)),jo=tierize(ids.filter(id=>access.has(id)).map(journeyRow));
const strength={...original.strength,...st,cohortIds:ids,expectedCount:ids.length,completeCount:st.rows.filter(x=>x.status==='scored').length,partialCount:st.rows.filter(x=>x.status==='partial').length,abilityTable:strengthTable,abilityCount:Object.keys(strengthTable).length,unscoredReasons:{}};
const journey={...original.journey,...jo,expectedCount:jo.rows.length,cohortIds:ids,unscoredReasons:Object.fromEntries(ids.filter(id=>!access.has(id)).map(id=>[id,'stage-unknown']))};
const digest=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const evidenceHashes=Object.fromEntries(['species','moves','types','move_tutors'].map(n=>[n+'.json',digest(path.join(sourceDir,n+'.json'))]));evidenceHashes['league.json']=digest(leaguePath);evidenceHashes['tier-obtainability-gates.json']=digest(gatesPath);
const result={...original,gameVersion:release.version,sourceVersion:release.version,obtainabilitySourceHashes:evidenceHashes,coverageMode:'obtainable',obtainableIds:ids,obtainabilityEvidence:obtainableEvidence,strength,journey,obtainabilityMethod:'direct capture/reward and evidenced evolution/breeding closure; unknown excluded; stats percentiles fixed on all PUE base catalogue, tier cuts recalculated on obtainable scored cohort'};
assert.equal(missingIds.size,0);
for(const r of [...st.rows,...jo.rows])assert.ok(eligible.has(r.id)&&Number.isFinite(r.score)&&r.score>=0&&r.score<=(r.scoreMax??100)+1e-9);
assert.equal(st.rows.length,ids.length);assert.equal(jo.rows.length+Object.keys(journey.unscoredReasons).length,ids.length);
fs.writeFileSync(out,JSON.stringify(result)+'\n');
console.log(JSON.stringify({obtainable:ids.length,strength:strength.completeCount,partial:strength.partialCount,journey:journey.expectedCount,unknownStage:Object.keys(journey.unscoredReasons).length,byStage:Object.fromEntries([...new Set(jo.rows.map(x=>x.estimatedStage))].map(stage=>[stage,jo.rows.filter(r=>r.estimatedStage===stage).length])),examples:[149,468,176,177,212].map(id=>({id,stage:access.get(id)?.stage??null,proof:obtainableEvidence[id],journey:jo.rows.find(r=>r.id===id)?.score??null})),excluded:[888,792].map(id=>!eligible.has(id))}));
