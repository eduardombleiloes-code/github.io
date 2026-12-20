/* ===== Backup do site: tudo o que fica guardado neste navegador (catálogos com fotos + preferências) ===== */
(()=>{const $=id=>document.getElementById(id),DBN='gerador-gc-catalogo',msg=(t,erro)=>{const m=$('bkMsg');m.textContent=t;m.style.color=erro?'#b3261e':'';};
const abre=()=>new Promise((ok,no)=>{const r=indexedDB.open(DBN,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('kv'))r.result.createObjectStore('kv');};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
async function lerTudo(){const db=await abre();return new Promise((ok,no)=>{const t=db.transaction('kv','readonly'),out=[],c=t.objectStore('kv').openCursor();c.onsuccess=()=>{const k=c.result;if(k){out.push([k.key,k.value]);k.continue();}};t.oncomplete=()=>ok(out);t.onerror=()=>no(t.error);});}
async function gravarTudo(L){const db=await abre();return new Promise((ok,no)=>{const t=db.transaction('kv','readwrite'),st=t.objectStore('kv');st.clear();L.forEach(([k,v])=>st.put(v,k));t.oncomplete=ok;t.onerror=()=>no(t.error);});}
// fotos e arquivos (Blob) vão como arquivos separados dentro do .zip
function tira(v,B){if(v instanceof Blob){B.push(v);return{__b:B.length-1,__t:v.type||'',__n:v.name||null};}
  if(v instanceof ArrayBuffer){B.push(new Blob([v]));return{__ab:B.length-1};}
  if(ArrayBuffer.isView(v)){B.push(new Blob([v]));return{__ta:B.length-1,__k:v.constructor.name};}
  if(Array.isArray(v))return v.map(x=>tira(x,B));if(v instanceof Date)return{__d:v.toISOString()};
  if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v))o[k]=tira(v[k],B);return o;}return v;}
async function poe(v,B){if(Array.isArray(v))return Promise.all(v.map(x=>poe(x,B)));
  if(v&&typeof v==='object'){if('__b' in v){const b=B[v.__b];return v.__n?new File([b],v.__n,{type:v.__t}):new Blob([b],{type:v.__t});}
    if('__ab' in v)return await B[v.__ab].arrayBuffer();if('__ta' in v){const C=self[v.__k]||Uint8Array;return new C(await B[v.__ta].arrayBuffer());}if('__d' in v)return new Date(v.__d);
    const o={};for(const k of Object.keys(v))o[k]=await poe(v[k],B);return o;}return v;}
$('bkSalva').onclick=async()=>{const bt=$('bkSalva');bt.disabled=true;msg('Juntando tudo…');
  try{const L=await lerTudo(),B=[],idb=L.map(([k,v])=>[k,tira(v,B)]),ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);ls[k]=localStorage.getItem(k);}
    const z=new JSZip();z.file('backup.json',JSON.stringify({programa:'Site MB Leilões',tipo:'backup',versao:1,data:new Date().toISOString(),idb,ls}));
    B.forEach((b,i)=>z.file('arquivos/'+i,b));
    const blob=await z.generateAsync({type:'blob',compression:'STORE'}),d=new Date(),nome=`BACKUP SITE MB ${String(d.getDate()).padStart(2,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${d.getFullYear()}.mbbackup`;
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nome;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);
    msg(`Backup baixado: “${nome}” (${(blob.size/1048576).toFixed(1)} MB, ${L.length} item(ns) salvos).`);}
  catch(e){msg('Não consegui fazer o backup: '+(e&&e.message||e),true);}bt.disabled=false;};
$('bkAbre').onclick=()=>$('bkFile').click();
$('bkFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const z=await JSZip.loadAsync(f),j=z.file('backup.json');if(!j)throw new Error('esse arquivo não é um backup do site');
    const P=JSON.parse(await j.async('string'));if(P.tipo!=='backup')throw new Error('esse arquivo não é um backup do site');
    if(!confirm(`Restaurar o backup de ${new Date(P.data).toLocaleString('pt-BR')}?\n\nO que está salvo agora neste navegador (catálogos em andamento e preferências) vai ser trocado pelo que está no backup.`))return;
    msg('Restaurando…');window.__restaurando=true;const B=[];let i=0;while(z.file('arquivos/'+i)){B.push(await z.file('arquivos/'+i).async('blob'));i++;}
    const L=[];for(const[k,v]of P.idb)L.push([k,await poe(v,B)]);await gravarTudo(L);
    Object.entries(P.ls||{}).forEach(([k,v])=>{try{localStorage.setItem(k,v);}catch(x){}});
    msg('Backup restaurado! Recarregando o site…');setTimeout(()=>location.reload(),600);}
  catch(er){window.__restaurando=false;msg('Não consegui restaurar: '+(er&&er.message||er),true);}};
})();
