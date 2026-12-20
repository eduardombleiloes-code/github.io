/* ================= EDITOR DE VÍDEO (GC sobre o vídeo do início ao fim) ================= */
(()=>{
const root=document.getElementById('editor'),$=id=>document.getElementById(id);
const vid=$('edVid'),view=$('edGC'),vx=view.getContext('2d'),sel=$('edSel');
const gcv=document.createElement('canvas');gcv.width=1920;gcv.height=1080;const gx=gcv.getContext('2d');
/* camada do GC: posição (x,y) e escala s no quadro 1920x1080, opacidade o */
const T={x:0,y:0,s:1,o:1};let BB={x:0,y:0,w:1920,h:1080};
function bbox(){BB={x:0,y:0,w:1920,h:1080};} // o GC ocupa a tela inteira, no tamanho normal
function drawLayerWith(c,W,H,src,t){const k=W/1920;c.save();c.globalAlpha=t.o;c.drawImage(src,t.x*k,t.y*k,1920*t.s*k,1080*t.s*k);c.restore();}
const drawLayer=(c,W,H)=>drawLayerWith(c,W,H,gcv,T);
function showLayer(){
  vx.clearRect(0,0,1920,1080);drawLayer(vx,1920,1080);
  const L=T.x+BB.x*T.s,Tp=T.y+BB.y*T.s;
  Object.assign(sel.style,{left:L/19.2+'%',top:Tp/10.8+'%',width:BB.w*T.s/19.2+'%',height:BB.h*T.s/10.8+'%'});
  $('edS').value=Math.round(T.s*100);$('edSv').textContent=Math.round(T.s*100)+'%';
  $('edO').value=Math.round(T.o*100);$('edOv').textContent=Math.round(T.o*100)+'%';
}
function scaleAt(ns,cx,cy){ // muda o tamanho mantendo o ponto (cx,cy) do quadro no lugar
  ns=Math.max(.2,Math.min(2,ns));const k=ns/T.s;T.x=cx-(cx-T.x)*k;T.y=cy-(cy-T.y)*k;T.s=ns;showLayer();
}
let file=null,url='',pngImg=null;
const MIMES=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=avc1,opus','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
const MIME=window.MediaRecorder?MIMES.find(m=>{try{return MediaRecorder.isTypeSupported(m)}catch(e){return false}})||'':'';
const EXT=/mp4/.test(MIME)?'.mp4':'.webm';
$('edFmt').textContent=MIME?(EXT==='.mp4'?'MP4':'WebM (este navegador não grava MP4; use o Chrome ou o Edge atualizados para MP4)'):'este navegador não consegue gravar vídeo';
const loteKey=s=>{const m=String(s).match(/(\d+)\s*([A-Za-z]?)(?![A-Za-z0-9])/);return m?String(parseInt(m[1],10))+m[2].toUpperCase():String(s).trim().toUpperCase();};
const loteDoNome=n=>{n=n.replace(/\.[^.]+$/,'');const i=n.search(/lote/i);const t=i>=0?n.slice(i+4):n;const m=t.match(/\d+\s*[A-Za-z]?(?![A-Za-z0-9])/);return m?loteKey(m[0]):'';};
const fmtT=t=>isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'--:--';
const gens=()=>TABS.filter(t=>t.gc);
const msg=(t,err)=>{const e=$('edMsg');e.textContent=t||'';e.classList.toggle('err',!!err);};

/* ---- escolher o GC ---- */
function fillSrc(keep){
  const sel=$('edSrc'),cur=keep?sel.value:'';
  sel.innerHTML=gens().map(t=>`<option value="${t.id}">${esc(t.gc.title)} · ${t.gc.list().length} GC(s)</option>`).join('')+'<option value="png">Imagem PNG do computador</option>';
  if(cur&&[...sel.options].some(o=>o.value===cur))sel.value=cur;
}
function matchFor(v){ // [gerador, índice] do GC cujo lote bate com o nome do vídeo
  const k=loteDoNome(v.file.name);if(!k)return null;
  for(const t of gens()){const m=t.gc.list().find(x=>loteKey(x.lote)===k);if(m)return[t.id,String(m.i)];}
  return null;
}
function autoPick(){ // gerador/lote que bate com o nome do vídeo
  const k=file?loteDoNome(file.name):'';
  let best=null;
  for(const t of gens()){const l=t.gc.list();if(!l.length)continue;const m=k?l.find(x=>loteKey(x.lote)===k):null;if(m){best=[t.id,m.i];break;}if(!best)best=[t.id,l[0].i,1];}
  if(best){$('edSrc').value=best[0];fillItems();$('edItem').value=best[1];}else if(pngImg){$('edSrc').value='png';fillItems();}else fillItems();
  drawGC();
}
function fillItems(){
  const src=$('edSrc').value,t=gens().find(x=>x.id===src),it=$('edItem');
  $('edItemL').hidden=src==='png';
  if(src==='png'){it.innerHTML='';return;}
  const l=t?t.gc.list():[];
  it.innerHTML=l.length?l.map(x=>`<option value="${x.i}">${esc(x.label)}</option>`).join(''):'<option value="">Nenhum GC preenchido</option>';
}
function drawGC(){
  gx.setTransform(1,0,0,1,0,0);gx.clearRect(0,0,1920,1080);
  const src=$('edSrc').value,hint=$('edHint');let ok=false;
  if(src==='png'){
    if(pngImg){gx.drawImage(pngImg,0,0,1920,1080);ok=true;hint.textContent='O PNG é esticado para 1920×1080. Use um GC com fundo transparente desse tamanho.';}
    else hint.textContent='Clique em “Usar um PNG do computador…” e escolha o GC.';
  }else{
    const t=gens().find(x=>x.id===src),l=t?t.gc.list():[],i=$('edItem').value;
    if(t&&l.length&&i!==''){t.gc.draw(gx,+i);ok=true;
      const k=file?loteDoNome(file.name):'',it=l.find(x=>String(x.i)===i);
      hint.textContent=k&&it&&loteKey(it.lote)!==k?`Atenção: o vídeo parece ser do lote ${k}, e o GC escolhido é de outro lote.`:'O GC fica no vídeo do início ao fim. Para mudar textos ou o modelo do GC, edite na aba do gerador.';}
    else hint.textContent=`Nenhum GC preenchido em “${t?t.gc.title:''}”. Abra a aba desse gerador e importe a planilha ou digite os dados.`;
  }
  bbox();showLayer();sel.hidden=!ok;
  $('edGo').disabled=!ok||!file||!(MIME||VCFG);
  return ok;
}
$('edSrc').onchange=()=>{fillItems();if($('edSrc').value==='png'&&!pngImg)$('edPngIn').click();drawGC();if(cur){cur.manual=true;guardar();renderList();}};
$('edItem').onchange=()=>{drawGC();if(cur){cur.manual=true;guardar();renderList();}};
$('edPng').onclick=()=>$('edPngIn').click();
$('edPngIn').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const im=new Image();im.onload=()=>{pngImg=im;$('edSrc').value='png';fillItems();drawGC();if(cur){cur.manual=true;guardar();renderList();}};im.src=URL.createObjectURL(f);};

/* ---- vídeo ---- */
/* ---- lista de vídeos: cada um guarda o próprio GC, posição e nome ---- */
const VIDS=[];let cur=null,vuid=0;
const EXP={fila:'⏳ na fila',gravando:'● exportando',pronto:'✓ exportado',erro:'⚠ erro ao exportar'};
const isVid=f=>f&&(f.type.startsWith('video/')||/\.(mp4|m4v|mov|mkv|webm|avi)$/i.test(f.name));
function addVideos(files){
  const ord=f=>{const k=loteDoNome(f.name),n=parseInt(k,10);return isNaN(n)?1e9:n;}; // pela numeração do lote; sem número vai para o fim
  const novos=[...files].filter(isVid).sort((a,b)=>ord(a)-ord(b)||a.name.localeCompare(b.name,'pt',{numeric:true})).map(f=>({id:++vuid,file:f,nome:f.name.replace(/\.[^.]+$/,''),T:{x:0,y:0,s:1,o:1},src:null,item:null,manual:false,w:0,h:0,exp:''}));
  if(!novos.length)return;
  VIDS.push(...novos);VIDS.sort((a,b)=>ord(a.file)-ord(b.file)||a.file.name.localeCompare(b.file.name,'pt',{numeric:true}));novos.forEach(probe);
  root.classList.add('has');$('edMain').hidden=false;
  if(!cur)select(novos[0]);else renderList();
  if(novos.length>1){const ok=novos.filter(v=>matchFor(v)).length;msg(`${novos.length} vídeos adicionados · ${ok} com o GC do lote encontrado. Clique em cada um na lista à esquerda para conferir.`);}
}
function probe(v){ // tamanho do vídeo (para exportar sem abrir cada um)
  const e=document.createElement('video'),u=URL.createObjectURL(v.file);e.preload='metadata';e.muted=true;
  e.onloadedmetadata=()=>{v.w=e.videoWidth;v.h=e.videoHeight;URL.revokeObjectURL(u);e.removeAttribute('src');e.load();};
  e.onerror=()=>{v.erro=true;URL.revokeObjectURL(u);renderList();};e.src=u;
}
function guardar(){if(!cur)return;cur.T={...T};cur.nome=$('edName').value;cur.src=$('edSrc').value;cur.item=$('edItem').value;}
function select(v){
  guardar();cur=v;file=v.file;
  if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(v.file);vid.src=url;
  Object.assign(T,v.T);$('edName').value=v.nome;
  $('edMeta').textContent=v.file.name;
  vid.onloadedmetadata=()=>{v.w=vid.videoWidth;v.h=vid.videoHeight;$('edMeta').textContent=`${v.file.name} · ${vid.videoWidth}×${vid.videoHeight} · ${fmtT(vid.duration)}`;};
  vid.onerror=()=>msg('Não consegui abrir este vídeo. O navegador só abre alguns formatos; MP4 H.264 é o mais seguro.',true);
  fillSrc(true);
  if(v.src==null){const m=matchFor(v);if(m){v.src=m[0];v.item=m[1];}}
  if(v.src==null)autoPick();
  else{$('edSrc').value=v.src;fillItems();if([...$('edItem').options].some(o=>o.value===String(v.item)))$('edItem').value=String(v.item);drawGC();}
  guardar();renderList();
}
function infoVid(v){
  if(v.erro)return['⚠ não consegui abrir','bad'];
  const k=loteDoNome(v.file.name);
  if(v.src==='png')return['PNG próprio',v.manual?'ok':'warn'];
  if(v.src){const t=gens().find(x=>x.id===v.src),it=t&&t.gc.list().find(x=>String(x.i)===String(v.item));
    if(it){const bate=k&&loteKey(it.lote)===k;return[(bate?'✓ ':v.manual?'':'⚠ ')+'GC: '+it.label,bate||v.manual?'ok':'warn'];}}
  if(!k)return['⚠ sem número de lote no nome','warn'];
  return['⚠ nenhum GC do lote '+(/^\d/.test(k)?k.padStart(k.replace(/\D/g,'').length<2?2+k.replace(/\d/g,'').length:k.length,'0'):k),'warn'];
}
function renderList(){
  const L=$('edVids');if(!L)return;$('edCount').textContent=VIDS.length?'('+VIDS.length+')':'';L.innerHTML='';
  VIDS.forEach(v=>{
    if(v.src==null){const m=matchFor(v);if(m){v.src=m[0];v.item=m[1];}}
    const[t,c]=infoVid(v),b=document.createElement('div');b.className='edv'+(v===cur?' on':'');
    b.innerHTML='<button class="edvb"><b></b><small></small></button><button class="edvx" title="Tirar da lista" aria-label="Tirar da lista">×</button>';
    b.querySelector('.edvb').title=v.file.name;b.querySelector('b').textContent=v.file.name.replace(/\.[^.]+$/,'');
    const sm=b.querySelector('small');sm.textContent=(v.exp?EXP[v.exp]+' · ':'')+t;sm.className=v.exp==='pronto'?'ok':v.exp==='erro'?'bad':c;
    b.querySelector('.edvb').onclick=()=>{if(v!==cur)select(v);};
    b.querySelector('.edvx').onclick=()=>remover(v);
    L.append(b);
  });
}
function remover(v){
  const i=VIDS.indexOf(v);if(i<0)return;VIDS.splice(i,1);
  if(v===cur){cur=null;const nx=VIDS[i]||VIDS[i-1];
    if(nx)select(nx);
    else{file=null;vid.pause();vid.removeAttribute('src');vid.load();if(url)URL.revokeObjectURL(url);url='';root.classList.remove('has');$('edMain').hidden=!FILA.length;msg('');drawGC();}}
  renderList();
}
function setVideo(f){addVideos([f]);}
const dz=$('edDrop'),fi=$('edFile');
dz.onclick=()=>fi.click();
dz.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fi.click();}};
fi.onchange=()=>{addVideos(fi.files);fi.value='';};
$('edTroca').onclick=()=>{if(cur)remover(cur);};
$('edMais').onclick=()=>fi.click();
$('edName').oninput=()=>{if(cur)cur.nome=$('edName').value;};
root.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('over');});
root.addEventListener('dragleave',e=>{if(!e.relatedTarget||!root.contains(e.relatedTarget))dz.classList.remove('over');});
root.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');const f=[...e.dataTransfer.files];const img=f.find(x=>x.type.startsWith('image/'));
  addVideos(f);
  if(img){const im=new Image();im.onload=()=>{pngImg=im;fillSrc(true);$('edSrc').value='png';fillItems();drawGC();if(cur){cur.manual=true;guardar();renderList();}};im.src=URL.createObjectURL(img);}});

/* ---- mover / redimensionar o GC ---- */
sel.tabIndex=0;
sel.addEventListener('pointerdown',e=>{
  e.preventDefault();e.stopPropagation();sel.focus({preventScroll:true});
  const box=sel.parentElement.getBoundingClientRect(),k=1920/box.width,rs=e.target.classList.contains('edrs');
  const sx=e.clientX,sy=e.clientY,t0={...T};sel.setPointerCapture(e.pointerId);sel.classList.add('drag');
  const ax=t0.x+BB.x*t0.s,ay=t0.y+BB.y*t0.s; // canto de cima/esquerda do conteúdo fica fixo ao redimensionar
  const mv=ev=>{const dx=(ev.clientX-sx)*k,dy=(ev.clientY-sy)*k;
    if(rs){const ns=Math.max(.2,Math.min(2,t0.s*Math.max((BB.w*t0.s+dx)/(BB.w*t0.s),(BB.h*t0.s+dy)/(BB.h*t0.s))));T.s=ns;T.x=ax-BB.x*ns;T.y=ay-BB.y*ns;}
    else{T.x=t0.x+dx;T.y=t0.y+dy;}
    showLayer();};
  const up=()=>{sel.removeEventListener('pointermove',mv);sel.removeEventListener('pointerup',up);sel.removeEventListener('pointercancel',up);sel.classList.remove('drag');};
  sel.addEventListener('pointermove',mv);sel.addEventListener('pointerup',up);sel.addEventListener('pointercancel',up);
});
sel.addEventListener('click',e=>e.stopPropagation());
sel.addEventListener('keydown',e=>{const st=e.shiftKey?20:2,m={ArrowLeft:[-st,0],ArrowRight:[st,0],ArrowUp:[0,-st],ArrowDown:[0,st]}[e.key];if(!m)return;e.preventDefault();T.x+=m[0];T.y+=m[1];showLayer();});
const ctr=()=>[T.x+(BB.x+BB.w/2)*T.s,T.y+(BB.y+BB.h/2)*T.s];
$('edS').oninput=e=>{const[cx,cy]=ctr();scaleAt(e.target.value/100,cx,cy);};
$('edO').oninput=e=>{T.o=e.target.value/100;showLayer();};
$('edCx').onclick=()=>{T.x=(1920-1920*T.s)/2;T.y=(1080-1080*T.s)/2;showLayer();};
$('edBottom').onclick=()=>{T.y=1080-1080*T.s;showLayer();};
$('edTop').onclick=()=>{T.y=0;showLayer();};
$('edReset').onclick=()=>{Object.assign(T,{x:0,y:0,s:1,o:1});showLayer();};
/* ---- controles da prévia ---- */
const sk=$('edSeek'),pl=$('edPlay'),mu=$('edMute');
const upd=()=>{const D=vid.duration||0;sk.value=D?Math.round(vid.currentTime/D*1000):0;$('edTime').textContent=fmtT(vid.currentTime)+' / '+fmtT(D);pl.textContent=vid.paused?'▶':'❚❚';mu.textContent=vid.muted?'🔇':'🔊';};
pl.onclick=()=>{vid.paused?vid.play().catch(()=>{}):vid.pause();};
mu.onclick=()=>{vid.muted=!vid.muted;upd();};
sk.oninput=()=>{if(vid.duration)vid.currentTime=sk.value/1000*vid.duration;};
['timeupdate','play','pause','loadedmetadata','volumechange','ended'].forEach(ev=>vid.addEventListener(ev,upd));
$('edVid').onclick=()=>pl.click();
/* ---- gravar ---- */
/* ---- montador de MP4 (H.264 + AAC/Opus), arquivo com índice completo ---- */
function mp4Mux(V,A){ // V:{w,h,desc,samples:[{data,ts,key}]}, A:{codec,rate,ch,desc?,samples:[{data,dur}]}|null
  const enc=new TextEncoder();
  const u8=n=>[n&255],u16=n=>[(n>>8)&255,n&255],u24=n=>[(n>>16)&255,(n>>8)&255,n&255],u32=n=>[(n>>>24)&255,(n>>16)&255,(n>>8)&255,n&255];
  const u64=n=>{const hi=Math.floor(n/4294967296),lo=n>>>0;return[...u32(hi),...u32(lo)];};
  const cat=a=>{let L=0;a.forEach(x=>L+=x.length);const o=new Uint8Array(L);let p=0;a.forEach(x=>{o.set(x,p);p+=x.length;});return o;};
  const B=(type,...parts)=>{const body=cat(parts.map(x=>x instanceof Uint8Array?x:new Uint8Array(x)));return cat([new Uint8Array(u32(body.length+8)),enc.encode(type),body]);};
  const FB=(type,v,f,...parts)=>B(type,[v,...u24(f)],...parts);
  const MAT=[...u32(0x10000),...u32(0),...u32(0),...u32(0),...u32(0x10000),...u32(0),...u32(0),...u32(0),...u32(0x40000000)];
  const VTS=90000;
  // tempos do vídeo (90 kHz) a partir dos timestamps em µs
  const vt=V.samples.map(s=>Math.round(s.ts*VTS/1e6));
  const vd=vt.map((t,i)=>i<vt.length-1?Math.max(1,vt[i+1]-t):Math.max(1,Math.round((V.endTs||0)*VTS/1e6)-t||Math.round(VTS/30)));
  const vDur=vd.reduce((a,b)=>a+b,0);
  const aDur=A?A.samples.reduce((a,s)=>a+s.dur,0):0;
  const movDur=Math.max(vDur/VTS,A?aDur/A.rate:0)*1000;
  // intercala amostras por tempo
  const items=[];let t=0;
  V.samples.forEach((s,i)=>{items.push({tr:0,i,t:vt[i]/VTS,data:s.data});});
  if(A){t=0;A.samples.forEach((s,i)=>{items.push({tr:1,i,t:t/A.rate,data:s.data});t+=s.dur;});}
  items.sort((a,b)=>a.t-b.t||a.tr-b.tr);
  const ftyp=B('ftyp',enc.encode('isom'),u32(512),enc.encode('isomiso2avc1mp41'));
  let total=0;items.forEach(x=>total+=x.data.length);
  const mdatHead=cat([new Uint8Array(u32(1)),enc.encode('mdat'),new Uint8Array(u64(total+16))]);
  let off=ftyp.length+16;const vOff=[],aOff=[];
  items.forEach(x=>{(x.tr?aOff:vOff)[x.i]=off;off+=x.data.length;});
  const runs=d=>{const r=[];d.forEach(x=>{const l=r[r.length-1];if(l&&l[1]===x)l[0]++;else r.push([1,x]);});return r;};
  const stbl=(stsd,durs,sizes,offs,keys)=>B('stbl',stsd,
    FB('stts',0,0,u32(runs(durs).length),...runs(durs).map(([c,d])=>[...u32(c),...u32(d)])),
    ...(keys?[FB('stss',0,0,u32(keys.length),...keys.map(k=>u32(k)))]:[]),
    FB('stsc',0,0,u32(1),u32(1),u32(1),u32(1)),
    FB('stsz',0,0,u32(0),u32(sizes.length),...sizes.map(s=>u32(s))),
    FB('co64',0,0,u32(offs.length),...offs.map(o=>u64(o))));
  const dinf=B('dinf',FB('dref',0,0,u32(1),FB('url ',0,1)));
  const tkhd=(id,dur,vol,w,h)=>FB('tkhd',0,3,u32(0),u32(0),u32(id),u32(0),u32(Math.round(dur)),u32(0),u32(0),u16(0),u16(0),u16(vol),u16(0),MAT,u32(w*65536),u32(h*65536));
  const mdhd=(ts,dur)=>FB('mdhd',0,0,u32(0),u32(0),u32(ts),u32(dur),u16(0x55c4),u16(0));
  const hdlr=(t,n)=>FB('hdlr',0,0,u32(0),enc.encode(t),u32(0),u32(0),u32(0),enc.encode(n+'\0'));
  // trilha de vídeo
  const avc1=B('avc1',[0,0,0,0,0,0],u16(1),u16(0),u16(0),u32(0),u32(0),u32(0),u16(V.w),u16(V.h),u32(0x480000),u32(0x480000),u32(0),u16(1),new Uint8Array(32),u16(0x18),u16(0xffff),B('avcC',V.desc));
  const keys=[];V.samples.forEach((s,i)=>{if(s.key)keys.push(i+1);});
  const vtrak=B('trak',tkhd(1,vDur/VTS*1000,0,V.w,V.h),B('mdia',mdhd(VTS,vDur),hdlr('vide','VideoHandler'),
    B('minf',FB('vmhd',0,1,u16(0),u16(0),u16(0),u16(0)),dinf,stbl(FB('stsd',0,0,u32(1),avc1),vd,V.samples.map(s=>s.data.length),vOff,keys))));
  let atrak=new Uint8Array(0);
  if(A){
    let entry;
    if(A.raw){entry=A.raw;}
    else if(A.codec==='aac'){
      const FR=[96000,88200,64000,48000,44100,32000,24000,22050,16000,12000,11025,8000,7350],fi=Math.max(0,FR.indexOf(A.rate));
      const asc=A.desc&&A.desc.length?Array.from(A.desc):[(2<<3)|(fi>>1),((fi&1)<<7)|(A.ch<<3)];
      const dsi=[5,asc.length,...asc],dcd=[4,13+dsi.length,0x40,0x15,0,0,0,...u32(256000),...u32(192000),...dsi],esd=[3,3+dcd.length+3,0,0,0,...dcd,6,1,2];
      entry=B('mp4a',[0,0,0,0,0,0],u16(1),u32(0),u32(0),u16(A.ch),u16(16),u16(0),u16(0),u32(A.rate*65536),FB('esds',0,0,esd));
    }else{
      entry=B('Opus',[0,0,0,0,0,0],u16(1),u32(0),u32(0),u16(A.ch),u16(16),u16(0),u16(0),u32(48000*65536),B('dOps',[0,A.ch],u16(312),u32(A.rate),u16(0),[0]));
    }
    atrak=B('trak',tkhd(2,aDur/A.rate*1000,0x100,0,0),B('mdia',mdhd(A.rate,aDur),hdlr('soun','SoundHandler'),
      B('minf',FB('smhd',0,0,u16(0),u16(0)),dinf,stbl(FB('stsd',0,0,u32(1),entry),A.samples.map(s=>s.dur),A.samples.map(s=>s.data.length),aOff,null))));
  }
  const mvhd=FB('mvhd',0,0,u32(0),u32(0),u32(1000),u32(Math.round(movDur)),u32(0x10000),u16(0x100),new Uint8Array(10),MAT,new Uint8Array(24),u32(A?3:2));
  const moov=B('moov',mvhd,vtrak,atrak);
  return new Blob([ftyp,mdatHead,...items.map(x=>x.data),moov],{type:'video/mp4'});
}
/* ---- leitor de MP4/MOV: devolve as amostras de vídeo e de áudio do arquivo ---- */
function mp4Demux(file,readSync){
  const rd=(o,n)=>readSync(file.slice(o,o+n));
  const u16=(b,i)=>(b[i]<<8)|b[i+1],u32=(b,i)=>((b[i]<<24)>>>0)+(b[i+1]<<16)+(b[i+2]<<8)+b[i+3],s32=(b,i)=>(b[i]<<24)|(b[i+1]<<16)|(b[i+2]<<8)|b[i+3];
  const u64=(b,i)=>u32(b,i)*4294967296+u32(b,i+4),str=(b,i)=>String.fromCharCode(b[i],b[i+1],b[i+2],b[i+3]);
  let off=0,moov=null;const size=file.size;
  while(off+8<=size){const h=rd(off,16);let sz=u32(h,0),hl=8;const ty=str(h,4);
    if(sz===1){sz=u64(h,8);hl=16;}else if(sz===0)sz=size-off;
    if(sz<8)break;if(ty==='moov'){moov=rd(off+hl,sz-hl);break;}off+=sz;}
  if(!moov)throw new Error('sem moov');
  const kids=(b,s,e)=>{const o={};while(s+8<=e){let sz=u32(b,s),hl=8;const t=str(b,s+4);if(sz===1){sz=u64(b,s+8);hl=16;}else if(sz===0)sz=e-s;if(sz<8)break;(o[t]=o[t]||[]).push({s:s+hl,e:s+sz,box:s});s+=sz;}return o;};
  const one=(b,o,t)=>o[t]&&o[t][0];
  const top=kids(moov,0,moov.length),out={};
  for(const tr of top.trak||[]){
    const tk=kids(moov,tr.s,tr.e),md=one(moov,tk,'mdia');if(!md)continue;
    const mk=kids(moov,md.s,md.e),hd=one(moov,mk,'hdlr'),mh=one(moov,mk,'mdhd');if(!hd||!mh)continue;
    const htype=str(moov,hd.s+8);
    const mv=moov[mh.s],ts=mv===1?u32(moov,mh.s+20):u32(moov,mh.s+12);
    let rot=0;const th=one(moov,tk,'tkhd');
    if(th){const v=moov[th.s],m=th.s+(v===1?52:40);const a=s32(moov,m)/65536,b2=s32(moov,m+4)/65536;rot=((Math.round(Math.atan2(b2,a)*180/Math.PI)%360)+360)%360;}
    let mt=0;const ed=one(moov,tk,'edts');
    if(ed){const ek=kids(moov,ed.s,ed.e),el=one(moov,ek,'elst');if(el){const v=moov[el.s],n=u32(moov,el.s+4);let p=el.s+8;
      for(let i=0;i<n;i++){const mtime=v===1?s32(moov,p+8)*4294967296+u32(moov,p+12):s32(moov,p+4);p+=v===1?20:12;if(mtime>=0){mt=mtime;break;}}}}
    const mi=one(moov,mk,'minf');if(!mi)continue;const st=one(moov,kids(moov,mi.s,mi.e),'stbl');if(!st)continue;
    const sk=kids(moov,st.s,st.e),sd=one(moov,sk,'stsd');if(!sd)continue;
    const es=sd.s+8,eType=str(moov,es+4),eSize=u32(moov,es),entry=moov.slice(es,es+eSize);
    // tabelas
    const sz=one(moov,sk,'stsz'),sizes=[];if(sz){const fix=u32(moov,sz.s+4),n=u32(moov,sz.s+8);for(let i=0;i<n;i++)sizes.push(fix||u32(moov,sz.s+12+i*4));}
    const sc=one(moov,sk,'stsc'),stsc=[];if(sc){const n=u32(moov,sc.s+4);for(let i=0;i<n;i++)stsc.push([u32(moov,sc.s+8+i*12),u32(moov,sc.s+12+i*12)]);}
    const co=one(moov,sk,'stco'),c6=one(moov,sk,'co64'),chunks=[];
    if(co){const n=u32(moov,co.s+4);for(let i=0;i<n;i++)chunks.push(u32(moov,co.s+8+i*4));}
    if(c6){const n=u32(moov,c6.s+4);for(let i=0;i<n;i++)chunks.push(u64(moov,c6.s+8+i*8));}
    const tt=one(moov,sk,'stts'),dts=[];let t=0;if(tt){const n=u32(moov,tt.s+4);for(let i=0;i<n;i++){const c=u32(moov,tt.s+8+i*8),d=u32(moov,tt.s+12+i*8);for(let k=0;k<c;k++){dts.push(t);t+=d;}}}
    const ct=one(moov,sk,'ctts'),cto=[];if(ct){const n=u32(moov,ct.s+4);for(let i=0;i<n;i++){const c=u32(moov,ct.s+8+i*8),o=s32(moov,ct.s+12+i*8);for(let k=0;k<c;k++)cto.push(o);}}
    const ss=one(moov,sk,'stss');let sync=null;if(ss){sync=new Set();const n=u32(moov,ss.s+4);for(let i=0;i<n;i++)sync.add(u32(moov,ss.s+8+i*4));}
    const samples=[];let si=0;
    for(let c=0;c<chunks.length;c++){
      let per=0;for(let k=stsc.length-1;k>=0;k--)if(c+1>=stsc[k][0]){per=stsc[k][1];break;}
      let o=chunks[c];
      for(let k=0;k<per&&si<sizes.length;k++,si++){samples.push({off:o,size:sizes[si],dts:dts[si]||0,cts:(dts[si]||0)+(cto[si]||0)-mt,key:!sync||sync.has(si+1)});o+=sizes[si];}
    }
    const durs=samples.map((s,i)=>i+1<samples.length?samples[i+1].dts-s.dts:(samples.length>1?samples[i].dts-samples[i-1].dts:ts));
    if(htype==='vide'&&!out.video){
      const w=u16(moov,es+32),h=u16(moov,es+34),ek=kids(moov,es+86,es+eSize);
      let codec=null,desc=null;
      if((eType==='avc1'||eType==='avc3')&&ek.avcC){const c=ek.avcC[0];desc=moov.slice(c.s,c.e);codec=eType+'.'+[desc[1],desc[2],desc[3]].map(x=>x.toString(16).padStart(2,'0')).join('');}
      if((eType==='hvc1'||eType==='hev1')&&ek.hvcC){const c=ek.hvcC[0];desc=moov.slice(c.s,c.e);
        const b1=desc[1],sp=['','A','B','C'][b1>>6],tier=(b1>>5)&1?'H':'L',idc=b1&31;let cf=u32(desc,2),rev=0;for(let i=0;i<32;i++){rev=(rev<<1)|(cf&1);cf>>>=1;}
        const cons=[...desc.slice(6,12)];while(cons.length&&!cons[cons.length-1])cons.pop();
        codec=`${eType}.${sp}${idc}.${(rev>>>0).toString(16)}.${tier}${desc[12]}`+cons.map(x=>'.'+x.toString(16)).join('');}
      out.video={type:eType,codec,desc,width:w,height:h,ts,rot,samples,durs};
    }
    if(htype==='soun'&&!out.audio)out.audio={type:eType,entry,ts,ch:u16(moov,es+24),samples,durs};
  }
  return out;
}
/* ---- exportação em segundo plano (Web Worker): lê, desenha o GC e codifica, sem depender da aba estar na tela ---- */
function edWorkerMain(){
  let stop=false;
  const readSync=b=>new Uint8Array(new FileReaderSync().readAsArrayBuffer(b));
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  self.onmessage=async e=>{
    const m=e.data;if(m.cancel){stop=true;return;}
    try{
      const{file,W,H,bps,T,gc}=m;
      const d=mp4Demux(file,readSync),V=d.video;
      if(!V||!V.codec||!V.samples.length)throw new Error('unsupported');
      const dcfg={codec:V.codec,description:V.desc,codedWidth:V.width,codedHeight:V.height};
      if(!(await VideoDecoder.isConfigSupported(dcfg)).supported)throw new Error('unsupported');
      // codificador
      let ecfg=null;
      for(const lv of (W*H>1920*1088?['33','34']:['2a','28']))for(const pf of ['6400','4d00','42e0']){
        const t={codec:'avc1.'+pf+lv,width:W,height:H,bitrate:bps,bitrateMode:'variable',framerate:30,avc:{format:'avc'},latencyMode:'quality'};
        try{if((await VideoEncoder.isConfigSupported(t)).supported){ecfg=t;break;}}catch(x){}
        if(ecfg)break;}
      if(!ecfg)throw new Error('unsupported');
      const c=new OffscreenCanvas(W,H),x=c.getContext('2d');x.imageSmoothingQuality='high';
      const k=W/1920,tsc=1e6/V.ts;
      const out=[];let desc=null,err=null,lastKey=-1e12,n=0;
      const enc=new VideoEncoder({output:(ch,meta)=>{const b=new Uint8Array(ch.byteLength);ch.copyTo(b);out.push({data:b,ts:ch.timestamp,key:ch.type==='key'});if(!desc&&meta&&meta.decoderConfig&&meta.decoderConfig.description){const dd=meta.decoderConfig.description;desc=dd instanceof ArrayBuffer?new Uint8Array(dd.slice(0)):new Uint8Array(dd.buffer.slice(dd.byteOffset,dd.byteOffset+dd.byteLength));}},error:x2=>{err=x2;}});
      enc.configure(ecfg);
      const total=V.samples.reduce((a,s)=>Math.max(a,s.cts),0)*tsc;
      const dec=new VideoDecoder({output:f=>{
        try{
          const ts=f.timestamp;
          if(ts>=0&&!stop){
            const rot=V.rot,fw=f.displayWidth,fh=f.displayHeight,rw=rot%180?fh:fw,rh=rot%180?fw:fh,s=Math.min(W/rw,H/rh);
            x.setTransform(1,0,0,1,0,0);x.fillStyle='#000';x.fillRect(0,0,W,H);
            x.translate(W/2,H/2);x.rotate(rot*Math.PI/180);x.drawImage(f,-fw*s/2,-fh*s/2,fw*s,fh*s);x.setTransform(1,0,0,1,0,0);
            x.globalAlpha=T.o;x.drawImage(gc,T.x*k,T.y*k,1920*T.s*k,1080*T.s*k);x.globalAlpha=1;
            const nf=new VideoFrame(c,{timestamp:ts}),key=ts-lastKey>=2e6;if(key)lastKey=ts;
            enc.encode(nf,{keyFrame:key});nf.close();n++;
            if(n%10===0)postMessage({type:'prog',t:ts/1e6,D:total/1e6});
          }
        }finally{f.close();}
      },error:x2=>{err=x2;}});
      dec.configure(dcfg);
      for(let i=0;i<V.samples.length&&!stop;i++){
        const s=V.samples[i];
        while((dec.decodeQueueSize>6||enc.encodeQueueSize>6)&&!stop&&!err)await sleep(2);
        if(err)throw err;
        dec.decode(new EncodedVideoChunk({type:s.key?'key':'delta',timestamp:Math.round(s.cts*tsc),duration:Math.round(V.durs[i]*tsc),data:readSync(file.slice(s.off,s.off+s.size))}));
      }
      if(stop){postMessage({type:'cancel'});return;}
      await dec.flush();dec.close();await enc.flush();enc.close();
      if(err)throw err;
      // áudio: copia o som original (sem recomprimir) quando ele é AAC ou Opus
      let A=null;const Au=d.audio;
      if(Au&&(Au.type==='mp4a'||Au.type==='Opus')&&Au.samples.length){
        A={raw:Au.entry,rate:Au.ts,ch:Au.ch,samples:Au.samples.map((s,i)=>({data:readSync(file.slice(s.off,s.off+s.size)),dur:Au.durs[i]}))};
      }
      out.sort((a,b)=>a.ts-b.ts);
      postMessage({type:'done',V:{w:W,h:H,desc,samples:out,endTs:total+(V.durs[V.durs.length-1]||0)*tsc},A,temAudio:!!Au},[]);
    }catch(x2){postMessage({type:'error',msg:String(x2&&x2.message||x2)});}
  };
}
/* ---- gravação com WebCodecs: cada quadro com o tempo exato do original, som lido do arquivo, MP4 com índice ---- */
let VCFG=null,AOK='';
const toU8=d=>d instanceof ArrayBuffer?new Uint8Array(d.slice(0)):new Uint8Array(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength));
const wcPronto=(async()=>{
  try{
    if(window.VideoEncoder&&window.VideoFrame)for(const c of ['avc1.640028','avc1.4d0028','avc1.42e028']){
      try{if((await VideoEncoder.isConfigSupported({codec:c,width:1920,height:1080,bitrate:10e6,framerate:30,avc:{format:'avc'}})).supported){VCFG=c;break;}}catch(e){}}
    if(VCFG&&window.AudioEncoder)for(const [k,c] of [['AAC','mp4a.40.2'],['Opus','opus']]){
      try{if((await AudioEncoder.isConfigSupported({codec:c,sampleRate:48000,numberOfChannels:2,bitrate:192000})).supported){AOK=k;break;}}catch(e){}}
  }catch(e){}
  if(VCFG)$('edFmt').textContent='MP4 (vídeo H.264'+(AOK?', som '+AOK:'')+')';
})();
async function lerAudio(J){
  try{
    const buf=await J.file.arrayBuffer();
    const ac=new (window.AudioContext||window.webkitAudioContext)({sampleRate:48000});
    let ab;try{ab=await ac.decodeAudioData(buf);}finally{ac.close().catch(()=>{});}
    const ch=Math.min(2,ab.numberOfChannels),rate=ab.sampleRate;
    let codec=null,cfg=null;
    for(const [k,c] of [['aac','mp4a.40.2'],['opus','opus']]){cfg={codec:c,sampleRate:rate,numberOfChannels:ch,bitrate:256000};try{if((await AudioEncoder.isConfigSupported(cfg)).supported){codec=k;break;}}catch(e){}}
    if(!codec)return null;
    const out=[];let desc=null,err=null;
    const ae=new AudioEncoder({output:(k,meta)=>{const d=new Uint8Array(k.byteLength);k.copyTo(d);out.push({data:d,us:k.duration});if(!desc&&meta&&meta.decoderConfig&&meta.decoderConfig.description)desc=toU8(meta.decoderConfig.description);},error:e=>{err=e;}});
    ae.configure(cfg);
    const N=ab.length,F=4096,planes=[...Array(ch)].map((_,k)=>ab.getChannelData(k));
    for(let s=0;s<N&&!J.stop&&!err;s+=F){
      const n=Math.min(F,N-s),data=new Float32Array(n*ch);
      for(let k=0;k<ch;k++)data.set(planes[k].subarray(s,s+n),k*n);
      const ad=new AudioData({format:'f32-planar',sampleRate:rate,numberOfFrames:n,numberOfChannels:ch,timestamp:Math.round(s/rate*1e6),data});
      ae.encode(ad);ad.close();
      if(ae.encodeQueueSize>16)await new Promise(r=>setTimeout(r,0));
    }
    await ae.flush();ae.close();if(err)throw err;
    const fs=codec==='aac'?1024:960;
    return{codec,rate,ch,desc:codec==='aac'?desc:null,samples:out.map(s=>({data:s.data,dur:s.us?Math.round(s.us*rate/1e6):fs}))};
  }catch(e){return null;} // vídeo sem som ou formato de som não suportado: segue sem áudio
}
async function salvarWC(J){
  const{nome,W,H}=J;J.ui(0,'Preparando…');
  const v=document.createElement('video');v.src=J.url;v.muted=true;v.playsInline=true;v.preload='auto';
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.imageSmoothingQuality='high';
  const draw=()=>{x.fillStyle='#000';x.fillRect(0,0,W,H);
    if(v.videoWidth){const s=Math.min(W/v.videoWidth,H/v.videoHeight),dw=v.videoWidth*s,dh=v.videoHeight*s;x.drawImage(v,(W-dw)/2,(H-dh)/2,dw,dh);}
    drawLayerWith(x,W,H,J.gc,J.T);};
  let ve=null;const vs=[];let vdesc=null,verr=null;
  const vis=()=>{if(document.hidden&&!v.paused){v.pause();J.hid=true;}else if(!document.hidden&&J.hid){J.hid=false;if(!J.wait&&!J.stop)v.play().catch(()=>{});}};
  document.addEventListener('visibilitychange',vis);
  try{
    const audioP=lerAudio(J);
    await once(v,'loadedmetadata');
    ve=new VideoEncoder({output:(k,meta)=>{const d=new Uint8Array(k.byteLength);k.copyTo(d);vs.push({data:d,ts:k.timestamp,key:k.type==='key'});if(!vdesc&&meta&&meta.decoderConfig&&meta.decoderConfig.description)vdesc=toU8(meta.decoderConfig.description);},error:e=>{verr=e;}});
    // perfil/nível do H.264 conforme o tamanho (até 4K); taxa de bits variável alta
    let cfg=null;
    for(const lv of (W*H>1920*1088?['33','34']:['2a','28']))for(const pf of ['6400','4d00','42e0']){
      const t={codec:'avc1.'+pf+lv,width:W,height:H,bitrate:J.bps,bitrateMode:'variable',framerate:30,avc:{format:'avc'},latencyMode:'quality'};
      try{if((await VideoEncoder.isConfigSupported(t)).supported){cfg=t;break;}}catch(e){}
      if(cfg)break;}
    if(!cfg)cfg={codec:VCFG,width:W,height:H,bitrate:J.bps,framerate:30,avc:{format:'avc'}};
    ve.configure(cfg);
    v.currentTime=0;await once(v,'seeked').catch(()=>{});
    const D=v.duration||0;
    let last=-1,lastKey=-1e12,fd=1/30,lastT=0,okRun=0;
    const push=t=>{const us=Math.round(t*1e6);if(us<=last)return;last=us;draw();
      const f=new VideoFrame(c,{timestamp:us}),key=us-lastKey>=2e6;if(key)lastKey=us;ve.encode(f,{keyFrame:key});f.close();};
    push(0);
    await new Promise((ok,no)=>{
      const onf=async(now,md)=>{
        if(J.stop)return ok();
        const t=md.mediaTime,gap=t-lastT;let volta=false;
        if(gap>0&&gap<fd*0.9)fd=gap;
        if(gap>fd*1.5){
          // pulou quadro(s): lê mais devagar daqui pra frente e volta para pegar os que faltaram
          okRun=0;v.playbackRate=Math.max(.1,v.playbackRate*.7);v.pause();volta=true;
          for(let k=1;lastT+k*fd<t-fd*0.5&&k<60&&!J.stop;k++){const tk=lastT+k*fd;v.currentTime=tk+fd*0.3;await once(v,'seeked').catch(()=>{});push(tk);}
          v.currentTime=t+fd*0.3;await once(v,'seeked').catch(()=>{});
        }
        else if(++okRun>30&&v.playbackRate<1){okRun=0;v.playbackRate=Math.min(1,v.playbackRate*1.15);}
        lastT=t;push(t);
        J.ui(D?t/D:0,`Gravando ${fmtT(t)} de ${fmtT(D)}${v.playbackRate<.99?' · leitura mais lenta para não perder quadros':''}`);
        if(verr)return no(verr);
        if(ve.encodeQueueSize>6&&!J.wait){J.wait=true;v.pause();
          (async()=>{while(ve.encodeQueueSize>2&&!J.stop)await new Promise(r=>setTimeout(r,10));J.wait=false;if(!J.stop&&!J.hid)v.play().catch(()=>{});})();}
        else if(volta&&!J.wait&&!J.hid&&!J.stop)v.play().catch(()=>{});
        if(v.ended||(D&&t>=D-fd*0.6))return ok();
        v.requestVideoFrameCallback(onf);
      };
      v.requestVideoFrameCallback(onf);
      v.onended=()=>ok();J.cancel=ok;v.onerror=()=>no(new Error('decode'));
      v.playbackRate=.5; // começa devagar e acelera enquanto o computador acompanhar
      v.play().catch(no);
    });
    if(J.stop){J.fim('cancelado','Cancelado.');}
    else{
      J.ui(1,'Finalizando o arquivo…');
      await ve.flush();if(verr)throw verr;
      const A=await audioP;
      if(!vs.length||!vdesc)throw new Error('enc');
      vs.sort((a,b)=>a.ts-b.ts);
      const blob=mp4Mux({w:W,h:H,desc:vdesc,samples:vs,endTs:D*1e6},A);
      J.fim('pronto',`Pronto${A?'':' (sem som: o vídeo original não tem áudio ou o formato do som não é suportado)'}.`,blob,nome+'.mp4');
    }
  }catch(err){
    J.fim('erro','Não consegui gravar este vídeo. '+(err&&err.message==='decode'?'O navegador não abriu o arquivo; MP4 H.264 é o mais seguro.':'Tente de novo.'));
  }
  document.removeEventListener('visibilitychange',vis);
  try{ve&&ve.state!=='closed'&&ve.close();}catch(e){}
  v.pause();v.removeAttribute('src');v.load();
}

const once=(el,ev)=>new Promise((ok,no)=>{const a=()=>{d();ok();},b=()=>{d();no(new Error('decode'));},d=()=>{el.removeEventListener(ev,a);el.removeEventListener('error',b);};el.addEventListener(ev,a);el.addEventListener('error',b);});
async function salvarMR(J){ // reserva: navegadores sem WebCodecs
  const{nome,W,H}=J;J.ui(0,'Preparando…');
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.imageSmoothingQuality='high';
  const v=document.createElement('video');v.src=J.url;v.playsInline=true;v.preload='auto';
  let ac=null,rec=null,raf=0,tracks=[];
  try{
    await once(v,'loadedmetadata');
    const draw=()=>{x.fillStyle='#000';x.fillRect(0,0,W,H);
      if(v.videoWidth){const s=Math.min(W/v.videoWidth,H/v.videoHeight),dw=v.videoWidth*s,dh=v.videoHeight*s;x.drawImage(v,(W-dw)/2,(H-dh)/2,dw,dh);}
      drawLayerWith(x,W,H,J.gc,J.T);};
    let aud=[];
    try{ac=new AudioContext();const src=ac.createMediaElementSource(v),dst=ac.createMediaStreamDestination();src.connect(dst);aud=dst.stream.getAudioTracks();await ac.resume();}catch(e){aud=[];}
    const vs=c.captureStream(30);tracks=[...vs.getVideoTracks(),...aud];
    rec=new MediaRecorder(new MediaStream(tracks),{mimeType:MIME,videoBitsPerSecond:J.bps,audioBitsPerSecond:256000});
    const parts=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)parts.push(e.data);};
    const fim=new Promise(r=>rec.onstop=r);
    v.currentTime=0;await once(v,'seeked').catch(()=>{});
    draw();
    const loop=()=>{draw();raf=requestAnimationFrame(loop);};loop();
    v.ontimeupdate=()=>{const D=isFinite(v.duration)?v.duration:0;J.ui(D?v.currentTime/D:0,`Gravando ${fmtT(v.currentTime)} de ${fmtT(D)}…`);};
    rec.start(1000);
    await v.play();
    await new Promise(r=>{v.onended=r;J.cancel=r;});
    draw();await new Promise(r=>setTimeout(r,150));
    rec.stop();await fim;
    if(J.stop)J.fim('cancelado','Cancelado.');
    else J.fim('pronto','Pronto.',new Blob(parts,{type:MIME.split(';')[0]}),nome+EXT);
  }catch(err){
    J.fim('erro','Não consegui gravar este vídeo. '+(err&&err.message==='decode'?'O navegador não abriu o arquivo; MP4 H.264 é o mais seguro.':'Tente de novo.'));
    try{rec&&rec.state!=='inactive'&&rec.stop();}catch(e){}
  }
  cancelAnimationFrame(raf);v.pause();v.removeAttribute('src');v.load();
  tracks.forEach(t=>t.stop());if(ac)ac.close().catch(()=>{});
}
/* ---- exportação em segundo plano (continua mesmo saindo da página) ---- */
let WURL=null;
function salvarBG(J){return new Promise(async res=>{
  let w;
  try{if(!window.Worker||!window.VideoDecoder)return res(false);
    WURL=WURL||URL.createObjectURL(new Blob([mp4Demux.toString()+'\n('+edWorkerMain.toString()+')();'],{type:'text/javascript'}));
    w=new Worker(WURL);}catch(e){return res(false);}
  const gc=await createImageBitmap(J.gc);
  J.ui(0,'Preparando…');
  J.cancel=()=>{w.terminate();J.fim('cancelado','Cancelado.');res(true);};
  w.onerror=()=>{w.terminate();res(J.stop);};
  w.onmessage=async e=>{const m=e.data;
    if(m.type==='prog')J.ui(m.D?m.t/m.D:0,`Gravando ${fmtT(m.t)} de ${fmtT(m.D)} · continua mesmo se você sair da página`);
    else if(m.type==='error'){w.terminate();res(J.stop);}
    else if(m.type==='done'){
      w.terminate();
      try{
        J.ui(1,'Finalizando o arquivo…');
        let A=m.A;if(!A&&m.temAudio)A=await lerAudio(J);
        if(!m.V.samples.length||!m.V.desc)return res(false);
        const blob=mp4Mux(m.V,A);
        J.fim('pronto',`Pronto${A||!m.temAudio?'':' (sem som: o formato do som não é suportado)'}.`,blob,J.nome+'.mp4');
      }catch(x){J.fim('erro','Não consegui gravar este vídeo.');}
      res(true);
    }};
  w.postMessage({file:J.file,W:J.W,H:J.H,bps:J.bps,T:J.T,gc},[gc]);
});}
/* ---- entrega do vídeo pronto: na pasta escolhida ou pelo botão de baixar ---- */
let PASTA=null;
if(window.showDirectoryPicker){
  $('edPastaBox').hidden=false;
  $('edPasta').onclick=async()=>{
    try{PASTA=await showDirectoryPicker({id:'gc-videos',mode:'readwrite'});
      $('edPastaN').textContent='Salvando em: '+PASTA.name+' (os vídeos prontos vão direto para esta pasta)';$('edPastaN').className='ok';$('edPasta').textContent='📁 Trocar pasta';}
    catch(e){}
  };
}
async function naPasta(blob,nome){
  if(!PASTA)return null;
  try{
    if(PASTA.queryPermission&&(await PASTA.queryPermission({mode:'readwrite'}))!=='granted')return null;
    const base=nome.replace(/\.[^.]+$/,''),ext=(nome.match(/\.[^.]+$/)||[''])[0];let n=nome,k=1;
    for(;;){try{await PASTA.getFileHandle(n);n=`${base} (${++k})${ext}`;}catch(e){break;}}
    const fh=await PASTA.getFileHandle(n,{create:true}),w=await fh.createWritable();await w.write(blob);await w.close();
    return n;
  }catch(e){return null;}
}
async function entregar(J,t){
  const bt=J.el.querySelector('.bt'),extra=String(t||'').replace(/^Pronto\.?/,'').trim();
  const salvo=await naPasta(J.blob,J.fname);
  const bb=document.createElement('button');bb.className='sec baixa';bb.textContent=salvo?'⬇ Baixar também':'⬇ Baixar vídeo';bb.onclick=()=>download(J.blob,J.fname);
  bt.prepend(bb);
  if(salvo){J.el.querySelector('small').textContent=`✓ Salvo na pasta ${PASTA.name} como “${salvo}”. ${extra}`.trim();return;}
  download(J.blob,J.fname); // tenta baixar sozinho; se o navegador bloquear, o botão resolve
  J.el.querySelector('small').textContent=`Pronto. Se o download não começou, clique em “⬇ Baixar vídeo”. ${extra}`.trim();
}
/* ---- fila de exportações: cada pedido guarda uma cópia do vídeo, do GC, da posição e do nome ---- */
const FILA=[];let rodando=false,jid=0;
function salvar(quieto){
  guardar();
  const nome=String($('edName').value||'').replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().replace(/\.(mp4|webm|mov)$/i,'');
  if(!nome){if(!quieto){msg('Digite o nome do vídeo.',true);$('edName').focus();}return false;}
  if(!file||!drawGC())return false;
  const q=$('edQ').value,sw=(cur&&cur.w)||vid.videoWidth||1920,sh=(cur&&cur.h)||vid.videoHeight||1080;
  // original: vídeo deitado mantém a altura dele; vídeo em pé (celular) sai em 1920×1080 com faixas laterais
  let H=q==='orig'?(sw>=sh?Math.min(2160,Math.max(720,sh)):1080):+q;H=Math.round(H/2)*2;const W0=Math.round(H*16/9/2)*2;
  const mbps=+$('edQual').value*(W0*H)/(1920*1080);
  const gc=document.createElement('canvas');gc.width=1920;gc.height=1080;gc.getContext('2d').drawImage(gcv,0,0);
  const J={id:++jid,nome,W:W0,H,bps:Math.round(mbps*1e6),file,url:URL.createObjectURL(file),gc,T:{...T},stop:false,status:'fila',v:cur};
  if(cur){cur.exp='fila';}
  const el=document.createElement('div');el.className='edjob';
  el.innerHTML='<b></b><span class="bt"><button class="sec x">Cancelar</button></span><small>Na fila…</small><div class="edpg"><i></i></div>';
  el.querySelector('b').textContent=nome;J.el=el;
  J.ui=(p,t)=>{el.querySelector('.edpg i').style.width=Math.max(0,Math.min(1,p))*100+'%';el.querySelector('small').textContent=t;};
  J.fim=(st,t,blob,fname)=>{J.status=st;if(J.v){J.v.exp=st==='pronto'?'pronto':st==='erro'?'erro':'';renderList();}el.className='edjob '+st;J.ui(st==='pronto'?1:0,t);
    const bt=el.querySelector('.bt');bt.innerHTML='';
    if(blob){J.blob=blob;J.fname=fname;entregar(J,t);}
    const r=document.createElement('button');r.className='sec';r.textContent='Remover';r.onclick=()=>{el.remove();FILA.splice(FILA.indexOf(J),1);lista();};bt.append(r);};
  el.querySelector('.x').onclick=()=>{J.stop=true;if(J.status==='fila')J.fim('cancelado','Cancelado.');else J.cancel&&J.cancel();};
  FILA.push(J);$('edJobList').append(el);lista();
  if(!quieto)msg(`“${nome}” foi para a lista de exportações. Você já pode ir para o próximo vídeo.`);
  renderList();rodar();return true;
}
async function salvarTodos(){
  guardar();const volta=cur,feitos=[],pulados=[];
  for(const v of [...VIDS]){
    if(v.exp==='fila'||v.exp==='gravando'||v.exp==='pronto'||v.erro)continue;
    const k=loteDoNome(v.file.name),m=v.src&&v.src!=='png'?gens().find(x=>x.id===v.src):null,it=m&&m.gc.list().find(x=>String(x.i)===String(v.item));
    const confirmado=v.manual||(it&&k&&loteKey(it.lote)===k);
    if(!confirmado){pulados.push(v.nome);continue;}
    select(v);if(salvar(true))feitos.push(v.nome);else pulados.push(v.nome);
  }
  if(volta&&VIDS.includes(volta))select(volta);
  msg((feitos.length?`${feitos.length} vídeo(s) foram para a lista de exportações.`:'Nenhum vídeo novo para exportar.')+(pulados.length?` Ficaram de fora (sem GC do lote): ${pulados.join(', ')}. Escolha o GC deles e salve um por um.`:''),!feitos.length&&pulados.length>0);
}
$('edTodos').onclick=salvarTodos;
function lista(){$('edJobs').hidden=!FILA.length;}
$('edLimpa').onclick=()=>{FILA.filter(J=>J.status!=='fila'&&J.status!=='gravando').forEach(J=>{J.el.remove();FILA.splice(FILA.indexOf(J),1);});lista();};
async function rodar(){
  if(rodando)return;rodando=true;
  await wcPronto;
  for(let J;(J=FILA.find(j=>j.status==='fila'));){
    J.status='gravando';if(J.v){J.v.exp='gravando';renderList();}
    try{
      if(VCFG){
        const ok=await salvarBG(J);
        if(!ok&&!J.stop){J.ui(0,'Este formato de vídeo não exporta em segundo plano: deixe a página aberta.');await salvarWC(J);}
      }else await salvarMR(J);
    }catch(e){J.fim('erro','Não consegui gravar este vídeo.');}
    if(J.status==='gravando')J.fim('erro','Não consegui gravar este vídeo.');
    URL.revokeObjectURL(J.url);J.gc=null;
  }
  rodando=false;
}
$('edGo').onclick=salvar;
addEventListener('beforeunload',e=>{
  // avisa antes de fechar/recarregar se tem GC gravando ou trabalho aberto no editor de fotos ou de vídeo (senão perde tudo)
  const editorComTrabalho=['feFrame','veFrame'].some(id=>{try{const w=document.getElementById(id).contentWindow;return !!(w&&w.temTrabalho&&w.temTrabalho());}catch(x){return false;}});
  if(editorComTrabalho||FILA.some(J=>J.status==='fila'||J.status==='gravando')){e.preventDefault();e.returnValue='';}});
window.edAbrir=()=>{const i=$('edItem').value;fillSrc(true);fillItems();if([...$('edItem').options].some(o=>o.value===i))$('edItem').value=i;drawGC();renderList();};
fillSrc();fillItems();drawGC();
// logo MB (a mesma dos GCs) nos cabeçalhos do Editor de Vídeo e do Catálogo Corte
document.querySelectorAll('img.hdlogo').forEach(i=>{i.src=IMG_MB;});
})();
