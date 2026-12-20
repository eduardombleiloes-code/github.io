/* ================= EXTRATOR DE FRAMES ================= */
(()=>{
const root=document.getElementById('frames');
const $=s=>root.querySelector(s), vids=[];
let uid=0, chain=Promise.resolve(), cur=null, tt;
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const ts=t=>t.toFixed(1)+'s';
const base=v=>v.file.name.replace(/\.[^.]+$/,'');
const nm=(v,i)=>`${base(v)} - frame ${String(i+1).padStart(2,'0')} (${ts(v.frames[i].t)}).jpg`;
function toast(m){const e=$('#fxtoast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3800)}

/* ---- vídeo ---- */
function once(el,ev,ms=25000){return new Promise((ok,no)=>{
  const d=()=>{clearTimeout(to);el.removeEventListener(ev,a);el.removeEventListener('error',b)};
  const a=()=>{d();ok()}, b=()=>{d();no(new Error('decode'))};
  const to=setTimeout(()=>{d();no(new Error('timeout'))},ms);
  el.addEventListener(ev,a,{once:true});el.addEventListener('error',b,{once:true});
})}
async function video(v){
  if(!v.v){const e=document.createElement('video');e.preload='auto';e.muted=true;e.playsInline=true;e.src=v.url;await once(e,'loadedmetadata');v.v=e}
  return v.v;
}
function lock(v,fn){const r=(v.q||Promise.resolve()).then(async()=>fn(await video(v)));v.q=r.catch(()=>{});return r}
async function seek(e,t){if(Math.abs(e.currentTime-t)>.001){e.currentTime=t;await once(e,'seeked')}}
function shot(e,w){
  const c=document.createElement('canvas'),W=w||e.videoWidth;
  c.width=W;c.height=Math.round(W*e.videoHeight/e.videoWidth);
  c.getContext('2d').drawImage(e,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(r,'image/jpeg',w?.8:.95));
}
const full=(v,i)=>lock(v,async e=>{await seek(e,v.frames[i].t);return shot(e)});

/* ---- lista de vídeos ---- */
function add(files){
  const n=Math.min(60,Math.max(4,+$('#fxnf').value||15));
  [...files].filter(f=>f.type.startsWith('video/')||/\.(mp4|m4v|mov|mkv|webm|avi|mpe?g|ts)$/i.test(f.name)).forEach(f=>{
    const v={id:++uid,file:f,url:URL.createObjectURL(f),frames:[],sel:new Set(),n};
    vids.push(v);build(v);$('#fxlist').append(v.el);root.classList.add('has');
    chain=chain.then(()=>extract(v));
  });
}
function build(v){
  const s=document.createElement('section');s.className='fxvid';
  s.innerHTML='<div class="fxvh"><b></b><span class="fxmeta"></span><span class="fxst">Na fila…</span><button class="sec rm">Remover</button></div><div class="fxpg"><i></i></div><div class="note err" hidden></div><div class="fxgrid"></div>';
  s.querySelector('b').textContent=v.file.name;
  v.el=s;v.grid=s.querySelector('.fxgrid');
}
async function extract(v){
  if(v.gone)return;
  const st=v.el.querySelector('.fxst'),pg=v.el.querySelector('.fxpg i');
  try{
    await lock(v,async e=>{v.dur=e.duration;v.w=e.videoWidth;v.h=e.videoHeight});
    v.el.querySelector('.fxmeta').textContent=`${v.w}×${v.h} · ${fmt(v.dur)}`;
    v.grid.style.setProperty('--ar',`${v.w}/${v.h}`);
    for(let i=0;i<v.n&&!v.gone;i++){
      st.textContent=`Extraindo ${i+1} de ${v.n}`;
      const t=v.dur*(i+.5)/v.n;
      const b=await lock(v,async e=>{await seek(e,t);return shot(e,480)});
      if(v.gone)return;
      const f={t,url:URL.createObjectURL(b)};v.frames.push(f);thumb(v,f,v.frames.length-1);
      pg.style.width=((i+1)/v.n*100)+'%';
    }
    st.textContent=`${v.frames.length} frames`;
  }catch(err){
    st.textContent='';
    const e=v.el.querySelector('.note');e.hidden=false;
    e.textContent=err.message==='timeout'?'O vídeo demorou demais para responder. Tente um arquivo menor.':'Não consegui ler este vídeo. O navegador só abre alguns formatos, e MP4 H.264 é o mais seguro.';
  }
  v.el.querySelector('.fxpg').hidden=true;
}
function thumb(v,f,i){
  const g=document.createElement('figure');g.dataset.i=i;
  g.innerHTML=`<button class="pic" aria-pressed="false" title="Escolher este frame"><img alt="Frame ${i+1}"><span class="ck" aria-hidden="true">✓</span></button><figcaption><span>${ts(f.t)}</span><span><button class="lk" data-a="zoom">Ampliar</button><button class="lk" data-a="dl">Baixar</button></span></figcaption>`;
  g.querySelector('img').src=f.url;f.fig=g;v.grid.append(g);
}
function rem(v){
  v.gone=true;vids.splice(vids.indexOf(v),1);v.el.remove();
  v.frames.forEach(f=>{URL.revokeObjectURL(f.url);f.full&&URL.revokeObjectURL(f.full)});URL.revokeObjectURL(v.url);
  if(cur&&cur.v===v)close();
  if(!vids.length)root.classList.remove('has');
  bar();
}

/* ---- seleção e download ---- */
function toggle(v,i){
  const on=!v.sel.has(i);on?v.sel.add(i):v.sel.delete(i);
  const g=v.frames[i].fig;g.classList.toggle('on',on);g.querySelector('.pic').setAttribute('aria-pressed',on);
  bar();if(cur&&cur.v===v&&cur.i===i)upd();
}
function bar(){
  const l=[];vids.forEach(v=>[...v.sel].sort((a,b)=>a-b).forEach(i=>l.push([v,i])));
  $('#fxcnt').textContent=l.length===1?'1 frame escolhido':l.length+' frames escolhidos';
  $('#fxget').textContent=l.length===1?'Baixar frame':'Baixar tudo (.zip)';
  $('#fxbar').classList.toggle('on',l.length>0);return l;
}
function save(b,n){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
async function baixar(l,b){
  const t=b.textContent;b.disabled=true;b.textContent='Preparando…';
  try{
    const fs=[];for(const [v,i] of l)fs.push({name:nm(v,i),blob:await full(v,i)});
    fs.length===1?save(fs[0].blob,fs[0].name):save(await zip(fs),'frames escolhidos.zip');
  }catch(e){toast('Não deu para gerar o arquivo. Tente de novo.')}
  b.disabled=false;b.textContent=t;
}

/* zip sem compressão (JPEG já é comprimido) */
const CT=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc=u=>{let c=-1;for(let i=0;i<u.length;i++)c=CT[(c^u[i])&255]^(c>>>8);return(c^-1)>>>0};
async function zip(fs){
  const enc=new TextEncoder(),parts=[],cd=[],seen=new Set();let off=0;
  for(const f of fs){
    let name=f.name;while(seen.has(name))name='_'+name;seen.add(name);
    const n=enc.encode(name),d=new Uint8Array(await f.blob.arrayBuffer()),c=crc(d);
    const h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(12,0x21,true);
    h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,n.length,true);
    parts.push(h.buffer,n,d);
    const r=new DataView(new ArrayBuffer(46));
    r.setUint32(0,0x02014b50,true);r.setUint16(4,20,true);r.setUint16(6,20,true);r.setUint16(8,0x800,true);r.setUint16(14,0x21,true);
    r.setUint32(16,c,true);r.setUint32(20,d.length,true);r.setUint32(24,d.length,true);r.setUint16(28,n.length,true);r.setUint32(42,off,true);
    cd.push(r.buffer,n);off+=30+n.length+d.length;
  }
  const e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,fs.length,true);e.setUint16(10,fs.length,true);
  e.setUint32(12,cd.reduce((a,p)=>a+p.byteLength,0),true);e.setUint32(16,off,true);
  return new Blob([...parts,...cd,e.buffer],{type:'application/zip'});
}

/* ---- ampliar ---- */
const lb=$('#fxlb'),lbi=$('#fxlbi');
async function show(v,i){
  cur={v,i};const f=v.frames[i];lb.hidden=false;lbi.src=f.full||f.url;upd();$('#fxlbs').focus();
  if(!f.full){
    try{const b=await full(v,i);f.full=URL.createObjectURL(b);if(cur&&cur.v===v&&cur.i===i)lbi.src=f.full}catch(e){}
  }
}
function upd(){
  const {v,i}=cur;
  $('#fxlbt').textContent=`${v.file.name} · frame ${i+1} de ${v.frames.length} · ${ts(v.frames[i].t)}`;
  $('#fxlbs').textContent=v.sel.has(i)?'Tirar da escolha':'Escolher este frame';
}
function step(d){const j=cur.i+d;if(j>=0&&j<cur.v.frames.length)show(cur.v,j)}
function close(){lb.hidden=true;cur=null}

/* ---- eventos ---- */
$('#fxlist').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const v=vids.find(x=>x.el===b.closest('.fxvid'));if(!v)return;
  if(b.classList.contains('rm'))return rem(v);
  const g=b.closest('figure');if(!g)return;const i=+g.dataset.i;
  if(b.classList.contains('pic'))toggle(v,i);
  else if(b.dataset.a==='zoom')show(v,i);
  else if(b.dataset.a==='dl')baixar([[v,i]],b);
});
$('#fxget').onclick=e=>baixar(bar(),e.currentTarget);
$('#fxclr').onclick=()=>{vids.forEach(v=>{v.sel.forEach(i=>{const g=v.frames[i].fig;g.classList.remove('on');g.querySelector('.pic').setAttribute('aria-pressed','false')});v.sel.clear()});bar();if(cur)upd()};
$('#fxlbs').onclick=()=>toggle(cur.v,cur.i);
$('#fxlbd').onclick=e=>baixar([[cur.v,cur.i]],e.currentTarget);
$('#fxlbx').onclick=close;$('#fxlbp').onclick=()=>step(-1);$('#fxlbn').onclick=()=>step(1);
lb.onclick=e=>{if(e.target===lb)close()};
addEventListener('keydown',e=>{if(!cur)return;if(e.key==='Escape')close();else if(e.key==='ArrowLeft')step(-1);else if(e.key==='ArrowRight')step(1)});

const dz=$('#fxdz'),fi=$('#fxfi');
dz.onclick=()=>fi.click();
dz.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fi.click()}};
fi.onchange=()=>{add(fi.files);fi.value=''};
root.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('over')});
root.addEventListener('dragleave',e=>{if(!e.relatedTarget||!root.contains(e.relatedTarget))dz.classList.remove('over')});
root.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');add(e.dataTransfer.files)});
window.fxFechar=()=>{if(cur)close()};
bar();
})();
