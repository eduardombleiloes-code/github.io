/* ===== Foto do lote (Outros): foto de cada lote com a faixa de informações, para WhatsApp e Instagram =====
   Os lotes vêm do catálogo aberto, da planilha ou de um gerador de GC (window.txDados, em geradores.js);
   a faixa é a mesma do GC vertical (faixaMonta). As fotos ficam só na memória do navegador. */
(()=>{
const $=id=>document.getElementById(id);if(!$('fotolote'))return;
const FMT={feed:{w:1080,h:1350,alt:600,n:'FEED'},quadrada:{w:1080,h:1080,alt:500,n:'QUADRADA'},stories:{w:1080,h:1920,alt:680,n:'STORIES'}};
const le=(k,d)=>{try{return localStorage.getItem(k)??d;}catch(e){return d;}},grava=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const S={fonte:'',arq:null,nome:'',cfg:null,itens:[],sel:0,off:new Set(),fmt:FMT[le('mb_fl_fmt')]?le('mb_fl_fmt'):'feed',modo:'cobrir',marca:'mb'};
const FOT={},SOLTAS=[],POS={}; // fotos por lote ("5") ou por animal ("5|2"), fotos sem lote no nome, e zoom/posição de cada item
const lk=s=>{const m=String(s).match(/(\d+)\s*([A-Za-z]?)(?![A-Za-z0-9])/);return m?String(+m[1])+m[2].toUpperCase():String(s).trim().toUpperCase();};
const pad=l=>/^\d+$/.test(l)?l.padStart(2,'0'):l.toUpperCase();
const msg=(t,err)=>{$('flMsg').textContent=t||'';$('flMsg').classList.toggle('err',!!err);};

/* ---- lotes ---- */
function usaFonte(F){
  if(F.tipo==='velho'){ // GC Geral e objetos: usa as linhas do gerador como estão
    S.cfg={columns:F.cfg.columns};
    S.itens=F.rows.map((r,i)=>{const it=F.items[i];if(!it)return null;
      const l=String(r.lote||'').trim()||(String(r.texto||'').match(/\blote\s*(\d+\s*[a-z]?)\b/i)||[])[1]||'';return{lote:l.trim(),a:0,n:1,row:{...r},local:it.local||''};}).filter(Boolean);
  }else{
    S.cfg={columns:F.cols.filter(c=>!c.vazia&&c.id!=='loc').map(c=>({key:c.id,label:c.id==='pPai'?'Prenhez · pai':c.label}))};
    S.itens=F.lotes.flatMap(L=>{const animal=txDados.ehAnimal(L),n=L.rows.length,loc=String(L.loc!==undefined?L.loc:((L.rows.find(r=>r.loc)||{}).loc||'')).trim();
      return L.rows.map((r,a)=>{const row={...r,lote:L.lote||''};if(row.sexo)row.sexo=normSexo('sexo',row.sexo);
        // animal com registro: o título é TOURO, MATRIZ PRENHA… (com o número quando o lote tem mais de um)
        if(animal){row.texto=txDados.bicho(r)+(n>1?' · ANIMAL '+pad(String(r.animal||a+1).trim()):'');delete row.animal;}
        return{lote:String(L.lote||'').trim(),a,n,an:String(r.animal||a+1).trim(),row,local:loc};});});
  }
  S.itens.forEach((it,i)=>{it.k=it.lote?lk(it.lote):'#'+i;it.ka=it.k+'|'+(it.a+1);});
  S.off=new Set(['obs']);S.sel=0;casaSoltas();
}
function fonteAtual(){
  const v=S.fonte;if(v==='cat')return txDados.doCatalogo();if(v==='arq')return S.arq;
  const t=TABS.find(x=>x.id===v);return t?txDados.doGerador(t):null;
}
function opcoes(){
  const tabs=TABS.filter(t=>t.items().some(Boolean)),nc=window.ccLotesN?ccLotesN():0;
  $('flFonte').innerHTML='<option value="">— escolha —</option>'+(nc?`<option value="cat">Catálogo aberto: ${esc(ccNome())} (${nc} lote${nc===1?'':'s'})</option>`:'')+(S.arq?`<option value="arq">Planilha: ${esc(S.arq.nome)}</option>`:'')+
    tabs.map(t=>`<option value="${t.id}">Gerador ${esc(t.gc.title)} (${t.items().filter(Boolean).length})</option>`).join('');
  if(![...$('flFonte').options].some(o=>o.value===S.fonte))S.fonte='';
  if(!S.fonte&&nc){S.fonte='cat';mudaMarca(ccMarca());}
  $('flFonte').value=S.fonte;
}
function carrega(){
  const antes=(S.itens[S.sel]||{}).ka,off=S.off,nome=S.nome;
  const F=fonteAtual();if(F){usaFonte(F);S.nome=S.fonte+F.nome;if(S.nome===nome)S.off=off;}else{S.itens=[];S.cfg=null;S.nome='';}
  S.sel=Math.max(0,S.itens.findIndex(i=>i.ka===antes));tudo();
}
function mudaMarca(m){S.marca=m;$('flMarca').value=m;$('flCadOn').checked=m==='mb'||m==='apae';$('flCadL').hidden=!$('flCadOn').checked;}

/* ---- fotos ---- */
const abre=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;});
const fotoDe=it=>it&&(FOT[it.ka]||FOT[it.k]||(S.fonte==='cat'&&window.ccFoto&&fotoCat(ccFoto(it.lote,it.a))))||null;
const CAT=new WeakMap(),fotoCat=img=>{if(!img)return null;if(!CAT.has(img))CAT.set(img,{img,url:img.src,th:mini(img)});return CAT.get(img);};
function mini(img){const c=document.createElement('canvas'),k=160/Math.max(img.naturalWidth,img.naturalHeight);c.width=Math.max(1,img.naturalWidth*k);c.height=Math.max(1,img.naturalHeight*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.7);}
const abertas=[]; // só as últimas fotos ficam abertas, para não encher a memória com um leilão inteiro
async function imagem(f){if(f.img)return f.img;const i=abertas.findIndex(x=>x.f===f);if(i>=0)return abertas[i].img;
  const img=await abre(f.url);abertas.push({f,img});if(abertas.length>4)abertas.shift();return img;}
function chaveDoNome(nome){ // "LOTE 05 ANIMAL 02.jpg" ou "05.jpg"; nomes de câmera (IMG_0012) não contam
  const n=nome.replace(/\.[^.]+$/,''),m=n.match(/lote\D{0,6}?(\d+\s?[a-z]?)(?![a-z0-9])/i)||n.match(/^\s*(\d{1,4}[a-z]?)(?![a-z0-9])/i);if(!m)return null;
  const an=n.match(/animal\D{0,3}(\d+)/i);return{k:lk(m[1]),a:an?+an[1]:0};}
function casa(f){const c=chaveDoNome(f.nome);if(!c)return false;const L=S.itens.filter(i=>i.k===c.k);if(!L.length)return false;
  if(c.a){const it=L.find(i=>+i.an===c.a);if(!it)return false;poe(it.ka,f);}else poe(c.k,f);return true;}
function poe(chave,f){const v=FOT[chave];if(v&&v!==f&&!Object.entries(FOT).some(([k,x])=>k!==chave&&x===v))URL.revokeObjectURL(v.url);FOT[chave]=f;
  S.itens.forEach(i=>{if(i.ka===chave||i.k===chave)delete POS[i.ka];});}
function casaSoltas(){for(let i=SOLTAS.length-1;i>=0;i--)if(casa(SOLTAS[i]))SOLTAS.splice(i,1);}
async function addFotos(files,it){
  const L=[...files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic)$/i.test(f.name)),ruins=[];let ok=0;if(!L.length)return;
  for(let i=0;i<L.length;i++){const file=L[i];if(L.length>3)msg(`Abrindo as fotos… ${i+1} de ${L.length}`);
    const f={nome:file.name,url:URL.createObjectURL(file)};
    try{f.th=mini(await abre(f.url));}catch(e){URL.revokeObjectURL(f.url);ruins.push(file.name);continue;}
    if(it&&L.length===1)poe(it.ka,f);else if(!casa(f)){SOLTAS.push(f);continue;}ok++;}
  const falta=S.itens.filter(i=>!fotoDe(i)).length;
  msg([ok&&`${ok} foto${ok===1?' colocada no lote':'s colocadas nos lotes'}.`,!S.itens.length&&'Agora escolha de onde vêm os lotes.',ok&&(falta?`Falta foto em ${falta}.`:'Todos os lotes têm foto.'),ruins.length&&`Não consegui abrir: ${ruins.join(', ')} (use JPG, PNG ou WEBP).`].filter(Boolean).join(' '),!!ruins.length);
  if(ok&&!fotoDe(S.itens[S.sel]))S.sel=Math.max(0,S.itens.findIndex(fotoDe));
  tudo();
}

/* ---- desenho ---- */
const limita=(v,m)=>Math.max(-m,Math.min(m,v));
function poeFoto(x,img,w,h,ps){ // ps: z = zoom, x/y = deslocamento em relação ao tamanho da área
  const iw=img.naturalWidth,ih=img.naturalHeight,cob=Math.max(w/iw,h/ih),s=(S.modo==='inteira'?Math.min(w/iw,h/ih):cob)*ps.z,dw=iw*s,dh=ih*s;
  x.save();x.beginPath();x.rect(0,0,w,h);x.clip();
  if(dw<w-1||dh<h-1){ // foto inteira: o que sobra é a própria foto desfocada e escurecida
    const b=document.createElement('canvas');b.width=36;b.height=Math.round(36*h/w);const k=36/w;b.getContext('2d').drawImage(img,(36-iw*cob*k)/2,(b.height-ih*cob*k)/2,iw*cob*k,ih*cob*k);
    x.imageSmoothingQuality='high';x.drawImage(b,0,0,w,h);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,0,w,h);}
  ps.x=limita(ps.x*w,Math.max(0,(dw-w)/2))/w;ps.y=limita(ps.y*h,Math.max(0,(dh-h)/2))/h;
  x.imageSmoothingQuality='high';x.drawImage(img,(w-dw)/2+ps.x*w,(h-dh)/2+ps.y*h,dw,dh);x.restore();
}
const areaFoto={h:1350,cheia:false};
function desenha(c,it,img){
  const F=FMT[S.fmt],W=F.w,H=F.h;c.width=W;c.height=H;const x=c.getContext('2d');
  const row={...it.row};S.off.forEach(k=>delete row[k]);
  const cfg={brand:S.marca==='mb'?'':S.marca,columns:S.cfg.columns,comCad:true},cad=$('flCadOn').checked?$('flCad').value.trim():'',loc=S.off.has('local')?'':it.local;
  let r;for(let f=1;f>=.6;f-=.05){r=faixaMonta(cfg,row,cad,loc,f);if(r.total<=F.alt)break;}
  const y=H-r.total,ha=y+r.aba+2;areaFoto.h=ha;areaFoto.cheia=r.total>H*.56;
  x.fillStyle='#2a1f17';x.fillRect(0,0,W,H);
  if(img)poeFoto(x,img,W,ha,POS[it.ka]||(POS[it.ka]={z:1,x:0,y:0}));
  else{x.fillStyle='#cbb99f';x.font='44px PopM';x.textAlign='center';x.fillText('Coloque a foto deste lote',W/2,ha/2);x.textAlign='left';}
  x.drawImage(r.c,0,0,W,r.total,0,y,W,r.total);
  // alto: logo da MB à esquerda e o texto do leilão à direita
  const M=S.fmt==='stories'?150:36;let xl=36;
  if($('flLogo').checked&&imgs.mb){const lh=Math.max(90,Math.min(170,ha-M-70)),lw=lh*imgs.mb.naturalWidth/imgs.mb.naturalHeight;x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=14;x.shadowOffsetY=3;x.drawImage(imgs.mb,36,M,lw,lh);x.restore();xl=36+lw+30;}
  const top=$('flTopo').value.trim().toUpperCase();
  if(top){const T=temaFaixaV(cfg.brand),sz=fitText(x,top,'PopB',38,W-xl-36-56);x.font=sz+'px PopB';const tw=x.measureText(top).width+56;
    x.save();x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=14;x.fillStyle=T.bg;rr(x,W-36-tw,M,tw,72,36);x.fill();x.restore();
    x.strokeStyle=T.ac;x.lineWidth=3;rr(x,W-36-tw,M,tw,72,36);x.stroke();x.fillStyle='#fff';x.fillText(top,W-36-tw+28,M+36+sz*.35);}
}
let vez=0;
async function render(){
  const it=S.itens[S.sel];if(!it)return;const n=++vez,f=fotoDe(it),img=f?await imagem(f).catch(()=>null):null;if(n!==vez)return;
  desenha($('flCv'),it,img);$('flZoom').value=(POS[it.ka]||{z:1}).z;$('flZoom').disabled=!img;
  $('flDica').textContent=areaFoto.cheia?'A faixa está ocupando boa parte da foto. Desmarque algumas informações ou use um formato mais alto (Feed ou Stories).':img?'Arraste a foto para posicionar. Use o Zoom ou a roda do mouse para aproximar.':'Solte a foto aqui ou clique em “Trocar a foto deste lote”.';
}

/* ---- tela ---- */
const titulo=it=>it.lote?'Lote '+pad(it.lote)+(it.n>1?' · '+pad(it.an):''):'Item '+(S.itens.indexOf(it)+1);
const resumo=it=>{const r=it.row;return r.qtd||r.sexo?[r.qtd,r.sexo&&sexoPalavra(r.sexo,r.qtd||'1'),r.categoria].filter(Boolean).join(' '):r.nome||r.reg||r.texto||r.item||r.t1||'';};
function lista(){
  $('flList').innerHTML=S.itens.map((it,i)=>{const f=fotoDe(it);return`<button type="button" class="flit${i===S.sel?' on':''}" data-i="${i}"><i${f?` style="background-image:url(${f.th})"`:''}>${f?'':'—'}</i><span>${esc(titulo(it))}<small>${esc(String(resumo(it)).slice(0,34))}${f?'':' · sem foto'}</small></span></button>`;}).join('');
}
function campos(){
  if(!S.cfg)return;const tem=k=>S.itens.some(i=>String(i.row[k]||'').trim());
  const C=S.cfg.columns.filter(c=>c.key!=='local'&&c.key!=='animal'&&tem(c.key)).map(c=>[c.key,c.label.replace(/\s*\(.*\)/,'')]);if(S.itens.some(i=>i.local))C.push(['local','Localização']);
  $('flCampos').innerHTML=C.map(([k,l])=>`<label><input type="checkbox" data-k="${esc(k)}"${S.off.has(k)?'':' checked'}>${esc(l)}</label>`).join('');
}
function soltas(){
  const b=$('flSoltas');b.hidden=!SOLTAS.length;if(!SOLTAS.length)return;
  b.innerHTML=(S.itens.length?`<b>${SOLTAS.length} foto${SOLTAS.length===1?'':'s'} sem lote.</b> Escolha o lote na lista e clique na foto dele. Dica: com o nome “LOTE 05.jpg” ela entra sozinha.`:`<b>${SOLTAS.length} foto${SOLTAS.length===1?'':'s'} esperando os lotes.</b> Importe a planilha ou escolha de onde vêm os lotes.`)+
    '<div>'+SOLTAS.map((f,i)=>`<button type="button" data-i="${i}" title="${esc(f.nome)}"><img src="${f.th}" alt="${esc(f.nome)}"></button>`).join('')+'</div>';
}
function tudo(){
  $('flTira').hidden=!Object.keys(FOT).length&&!SOLTAS.length;
  $('flGrid').hidden=!S.itens.length;lista();campos();soltas();
  $('flFmt').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.f===S.fmt));$('flModo').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.m===S.modo));
  render();
}
const escolhe=i=>{S.sel=i;$('flList').querySelectorAll('.flit').forEach((b,k)=>b.classList.toggle('on',k===i));render();};

$('flFonte').onchange=()=>{S.fonte=$('flFonte').value;const t=TABS.find(x=>x.id===S.fonte);if(S.fonte==='cat')mudaMarca(ccMarca());else if(t)mudaMarca(t.brand||'mb');msg('');carrega();};
$('flImp').onclick=()=>$('flPlan').click();
$('flTira').onclick=()=>{if(!confirm('Tirar todas as fotos colocadas aqui?'))return;new Set([...Object.values(FOT),...SOLTAS]).forEach(f=>URL.revokeObjectURL(f.url));Object.keys(FOT).forEach(k=>delete FOT[k]);SOLTAS.length=0;abertas.length=0;msg('Fotos retiradas.');tudo();};
async function planilha(f){const tinha=Object.keys(FOT).length>0;try{const F=await txDados.doArquivo(f);if(!F.lotes.length)throw new Error('Nenhuma linha com dados encontrada abaixo dos títulos.');
    S.arq=F;S.fonte='arq';opcoes();carrega();const falta=S.itens.filter(i=>!fotoDe(i)).length;msg(`“${f.name}”: ${F.lotes.length} lote${F.lotes.length===1?'':'s'}. ${falta?'Agora coloque as fotos: com o número do lote no nome (LOTE 05.jpg) elas entram sozinhas.':''}${tinha?' As fotos que já estavam continuam nos lotes; se for outro leilão, clique em “Tirar todas as fotos”.':''}`);
  }catch(e){msg('⚠ '+(e.message||'Não consegui ler a planilha.'),true);}}
$('flPlan').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)planilha(f);};
$('flAdd').onclick=()=>$('flFotos').click();$('flTroca').onclick=()=>$('flUma').click();
$('flFotos').onchange=e=>{const L=[...e.target.files];e.target.value='';addFotos(L);};
$('flUma').onchange=e=>{const L=[...e.target.files];e.target.value='';addFotos(L,S.itens[S.sel]);};
$('flMarca').onchange=()=>{mudaMarca($('flMarca').value);render();};
$('flList').onclick=e=>{const b=e.target.closest('[data-i]');if(b)escolhe(+b.dataset.i);};
$('flSoltas').onclick=e=>{const b=e.target.closest('[data-i]'),it=S.itens[S.sel];if(!b||!it)return;poe(it.ka,SOLTAS.splice(+b.dataset.i,1)[0]);tudo();};
$('flFmt').onclick=e=>{const b=e.target.closest('[data-f]');if(b){S.fmt=b.dataset.f;grava('mb_fl_fmt',S.fmt);tudo();}};
$('flModo').onclick=e=>{const b=e.target.closest('[data-m]');if(b){S.modo=b.dataset.m;tudo();}};
$('flCampos').onchange=e=>{const k=e.target.dataset.k;if(!k)return;if(e.target.checked)S.off.delete(k);else S.off.add(k);render();};
$('flTopo').value=le('mb_fl_topo','');$('flCad').value=le('mb_fl_cad',DEFAULT_CAD);
$('flTopo').oninput=()=>{grava('mb_fl_topo',$('flTopo').value);render();};$('flCad').oninput=()=>{grava('mb_fl_cad',$('flCad').value);render();};
$('flLogo').onchange=render;$('flCadOn').onchange=()=>{$('flCadL').hidden=!$('flCadOn').checked;render();};
// posição e zoom
const pos=()=>{const it=S.itens[S.sel];return it&&fotoDe(it)?POS[it.ka]:null;};
const zoom=z=>{const p=pos();if(!p)return;p.z=Math.max(1,Math.min(4,z));render();};
$('flZoom').oninput=()=>zoom(+$('flZoom').value);
$('flCentro').onclick=()=>{const p=pos();if(p){p.z=1;p.x=p.y=0;render();}};
const cv=$('flCv');let arr=null;
cv.addEventListener('wheel',e=>{const p=pos();if(!p)return;e.preventDefault();zoom(p.z*(e.deltaY<0?1.08:1/1.08));},{passive:false});
cv.addEventListener('pointerdown',e=>{const p=pos();if(!p)return;arr={x:e.clientX,y:e.clientY,px:p.x,py:p.y,p};cv.setPointerCapture(e.pointerId);});
cv.addEventListener('pointermove',e=>{if(!arr)return;const k=cv.width/cv.getBoundingClientRect().width;arr.p.x=arr.px+(e.clientX-arr.x)*k/cv.width;arr.p.y=arr.py+(e.clientY-arr.y)*k/areaFoto.h;render();});
['pointerup','pointercancel'].forEach(t=>cv.addEventListener(t,()=>{arr=null;}));
// soltar arquivos: planilha, fotos, ou uma foto em cima da prévia
const wrap=document.querySelector('#fotolote .flwrap');
wrap.addEventListener('dragover',()=>wrap.classList.add('over'));wrap.addEventListener('dragleave',e=>{if(!wrap.contains(e.relatedTarget))wrap.classList.remove('over');});
wrap.addEventListener('drop',async e=>{wrap.classList.remove('over');const L=[...e.dataTransfer.files],p=L.find(f=>/\.(xlsx|xlsm|csv)$/i.test(f.name)),naPrevia=$('flCvBox').contains(e.target)?S.itens[S.sel]:null;
  if(p)await planilha(p);const fs=L.filter(f=>f!==p);if(fs.length)addFotos(fs,naPrevia);});

/* ---- baixar, copiar, enviar ---- */
const nomeDe=it=>((it.lote?'LOTE '+pad(it.lote):'ITEM '+(S.itens.indexOf(it)+1))+(it.n>1?' - ANIMAL '+pad(it.an):'')+' - '+FMT[S.fmt].n).replace(/[\\/:*?"<>|]+/g,'-')+'.jpg';
const blob=(c,t='image/jpeg')=>new Promise(r=>c.toBlob(r,t,.92));
async function pronta(it,c=document.createElement('canvas')){desenha(c,it,await imagem(fotoDe(it)));return c;}
const comFoto=()=>{const it=S.itens[S.sel];if(!it||!fotoDe(it)){msg('Coloque a foto deste lote primeiro.',true);return null;}return it;};
$('flUmaB').onclick=async()=>{const it=comFoto();if(it){download(await blob(await pronta(it)),nomeDe(it));msg('Foto baixada.');}};
$('flCopia').onclick=async()=>{const it=comFoto();if(!it)return;
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':pronta(it).then(c=>blob(c,'image/png'))})]);msg('Foto copiada. Agora é só colar (Ctrl+V) no WhatsApp.');}catch(e){msg('O navegador não deixou copiar. Use “Baixar esta foto”.',true);}};
try{$('flEnvia').hidden=!(navigator.canShare&&navigator.canShare({files:[new File([''],'a.jpg',{type:'image/jpeg'})]}));}catch(e){}
$('flEnvia').onclick=async()=>{const it=comFoto();if(!it)return;try{await navigator.share({files:[new File([await blob(await pronta(it))],nomeDe(it),{type:'image/jpeg'})]});}catch(e){if(e.name!=='AbortError')msg('Não consegui enviar por aqui. Use “Baixar esta foto”.',true);}};
$('flZip').onclick=async()=>{
  const L=S.itens.filter(fotoDe),sem=S.itens.length-L.length,b=$('flZip');if(!L.length){msg('Nenhum lote tem foto ainda.',true);return;}
  b.disabled=true;const z=new JSZip(),usados={},c=document.createElement('canvas'),erros=[];
  try{for(let i=0;i<L.length;i++){msg(`Gerando ${i+1} de ${L.length}…`);let n=nomeDe(L[i]);if(usados[n])n=n.replace(/\.jpg$/,` (${++usados[n]}).jpg`);else usados[n]=1;
      try{z.file(n,await blob(await pronta(L[i],c)));}catch(e){erros.push(titulo(L[i]));}}
    download(await z.generateAsync({type:'blob'}),`FOTOS DOS LOTES - ${FMT[S.fmt].n}.zip`);
    const n=L.length-erros.length;msg(`${n} foto${n===1?' baixada':'s baixadas'} num .zip.`+(sem?` ${sem} sem foto ${sem===1?'ficou':'ficaram'} de fora.`:'')+(erros.length?' Deu erro em: '+erros.join(', ')+'.':''),!!erros.length);
  }catch(e){msg('Não consegui gerar o .zip.',true);}
  b.disabled=false;render();
};
window.flAbrir=()=>{opcoes();carrega();if(!S.itens.length&&!$('flMsg').textContent)msg('Comece importando a planilha do leilão. Se o catálogo ou um gerador de GC estiver preenchido, dá para escolher na lista.');};
})();
