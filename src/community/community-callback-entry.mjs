(async()=>{
const ORIGIN='https://filipegoulart-dev.github.io',PATH='/PokeAtlas/community-callback.html',TARGET='/PokeAtlas/#community';
let code=null;
try{
 const u=new URL(location.href);
 if(u.origin===ORIGIN&&u.pathname===PATH&&!u.hash&&!u.username&&!u.password&&u.searchParams.size===1&&u.searchParams.getAll('code').length===1&&/^[A-Za-z0-9_-]{20,256}$/.test(u.searchParams.get('code')??''))code=u.searchParams.get('code');
 // Never exchange if scrub fails; no code in logs, history, global storage, or referrer.
 if(u.origin!==ORIGIN||u.pathname!==PATH)throw Error('COMMUNITY_UNAVAILABLE');
 history.replaceState(null,'',TARGET);
 const bridge=await import('./spa-bridge.mjs');const completion=bridge.prepareSpaCallback(code);code=null;completion.catch(()=>{});
 await import('../main.jsx');
}catch{code=null;document.getElementById('root')?.replaceChildren(document.createTextNode('Login da comunidade indisponível. Volte ao PokéAtlas. / Community sign-in unavailable. Return to PokéAtlas.'))}
})();
