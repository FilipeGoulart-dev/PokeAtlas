self.addEventListener('message',e=>{
 const m=e.data,client=e.source;
 if(!m||Object.keys(m).length!==2||m.kind!=='community-callback-capability-query'||typeof m.nonce!=='string'||!/^[a-f0-9]{32}$/.test(m.nonce)||e.ports.length!==1||!client||typeof client.url!=='string')return;
 const u=new URL(client.url);if(u.origin!=='https://filipegoulart-dev.github.io'||!['/PokeAtlas/','/PokeAtlas/community-callback.html'].includes(u.pathname))return;
 e.ports[0].postMessage({kind:'community-callback-capability',nonce:m.nonce,version:'pokeatlas-community-callback-safe-v1'});
});
