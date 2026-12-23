/* ================= DADOS EMBUTIDOS ================= */
const DEFAULT_CAD='Cadastros e Lances: 65 3056-9050 | 65 99600-9644';
const NOMES={1:'UNICO',2:'DUPLO',3:'TRIPLO',4:'QUADRUPLO',5:'QUINTUPLO',6:'SEXTUPLO',7:'SEPTUPLO',8:'OCTUPLO',9:'NONUPLO',10:'DECUPLO'};
const NOMES_M={1:'ÚNICO',2:'DUPLO',3:'TRIPLO',4:'QUÁDRUPLO',5:'QUÍNTUPLO',6:'SÉXTUPLO',7:'SÉPTUPLO',8:'ÓCTUPLO',9:'NÔNUPLO',10:'DÉCUPLO'};
const $=id=>document.getElementById(id);
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function b64ToBytes(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),120000);}

/* ================= LEITOR DE PLANILHA (offline, sem bibliotecas externas) ================= */
function colName(c){let n='';c++;while(c>0){const m=(c-1)%26;n=String.fromCharCode(65+m)+n;c=Math.floor((c-1)/26);}return n;}
function decodeCell(ref){const m=/^([A-Z]+)(\d+)$/.exec(ref);let c=0;for(const ch of m[1])c=c*26+ch.charCodeAt(0)-64;return {c:c-1,r:parseInt(m[2],10)-1};}
const XLSX={
  utils:{
    encode_cell:({r,c})=>colName(c)+(r+1),
    decode_range:ref=>{const [a,b]=ref.split(':');return {s:decodeCell(a),e:decodeCell(b||a)};}
  },
  SSF:{
    is_date:z=>{const f=String(z).replace(/"[^"]*"/g,'').replace(/\[[^\]]*\]/g,'').replace(/\\./g,'');return /[ymdhs]/i.test(f)&&!/^\s*general\s*$/i.test(f);},
    parse_date_code:v=>{let n=Math.floor(v);if(n>=60)n-=1;const d=new Date(Date.UTC(1899,11,31+n));return {y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate()};}
  }
};
const FMT_DATA_PADRAO={14:'m/d/yy',15:'d-mmm-yy',16:'d-mmm',17:'mmm-yy',18:'h:mm AM/PM',19:'h:mm:ss AM/PM',20:'h:mm',21:'h:mm:ss',22:'m/d/yy h:mm',45:'mm:ss',46:'[h]:mm:ss',47:'mmss.0'};
async function lerXlsx(buf){
  const zip=await JSZip.loadAsync(buf);
  const txt=async p=>{const f=zip.file(p);return f?await f.async('string'):null;};
  const xml=t=>new DOMParser().parseFromString(t,'application/xml');
  const wbt=await txt('xl/workbook.xml');if(!wbt)throw new Error('Arquivo .xlsx inválido (não encontrei a planilha dentro dele).');
  const sh=xml(wbt).getElementsByTagName('sheet')[0];
  if(!sh)throw new Error('A planilha está vazia.');
  let rid=sh.getAttribute('r:id');if(!rid){for(const a of sh.attributes)if(a.localName==='id')rid=a.value;}
  let target=null;const relt=await txt('xl/_rels/workbook.xml.rels');
  if(relt)for(const r of xml(relt).getElementsByTagName('Relationship'))if(r.getAttribute('Id')===rid)target=r.getAttribute('Target');
  let path=target?(target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'')):'xl/worksheets/sheet1.xml';
  const sheetTxt=await txt(path);if(!sheetTxt)throw new Error('Não consegui ler a primeira aba da planilha.');
  const sst=[];const sx=await txt('xl/sharedStrings.xml');
  if(sx)for(const si of xml(sx).getElementsByTagName('si')){let t='';for(const e of si.getElementsByTagName('t')){const pn=e.parentNode.nodeName;if(pn==='si'||pn==='r')t+=e.textContent;}sst.push(t);}
  const fm={},xfs=[];const stt=await txt('xl/styles.xml');
  if(stt){const sd=xml(stt);for(const n of sd.getElementsByTagName('numFmt'))fm[n.getAttribute('numFmtId')]=n.getAttribute('formatCode');
    const cx=sd.getElementsByTagName('cellXfs')[0];if(cx)for(const x of cx.getElementsByTagName('xf'))xfs.push(x.getAttribute('numFmtId'));}
  const ws={};let r0=1e9,r1=-1,c0=1e9,c1=-1;
  for(const c of xml(sheetTxt).getElementsByTagName('c')){
    const ref=c.getAttribute('r');if(!ref)continue;
    const t=c.getAttribute('t'),vEl=c.getElementsByTagName('v')[0];let cell=null;
    if(t==='inlineStr'){const is=c.getElementsByTagName('is')[0];let sv='';if(is)for(const e of is.getElementsByTagName('t'))sv+=e.textContent;cell={v:sv,t:'s'};}
    else if(vEl){
      const raw=vEl.textContent;
      if(t==='s')cell={v:sst[parseInt(raw,10)]||'',t:'s'};
      else if(t==='str'||t==='e')cell={v:raw,t:'s'};
      else if(t==='b')cell={v:raw==='1'?'VERDADEIRO':'FALSO',t:'s'};
      else{const nv=parseFloat(raw);if(isNaN(nv))cell={v:raw,t:'s'};else{cell={v:nv,t:'n'};const id=xfs[parseInt(c.getAttribute('s')||'0',10)];const z=fm[id]||FMT_DATA_PADRAO[id];if(z)cell.z=z;}}
    }
    if(!cell||(cell.t==='s'&&cell.v===''))continue;
    ws[ref]=cell;const {r,c:cc}=decodeCell(ref);
    if(r<r0)r0=r;if(r>r1)r1=r;if(cc<c0)c0=cc;if(cc>c1)c1=cc;
  }
  if(r1>=0)ws['!ref']=colName(c0)+(r0+1)+':'+colName(c1)+(r1+1);
  return {SheetNames:['Planilha'],Sheets:{Planilha:ws}};
}
function lerCsv(buf){
  let txt=new TextDecoder('utf-8').decode(buf);
  if(txt.includes('\uFFFD'))txt=new TextDecoder('windows-1252').decode(buf);
  txt=txt.replace(/^\uFEFF/,'');
  const first=txt.split(/\r?\n/)[0]||'';const cnt=ch=>first.split(ch).length;
  const d=[';','\t',','].reduce((a,b)=>cnt(b)>cnt(a)?b:a,';');
  const rows=[];let row=[],cur='',q=false;
  for(let i=0;i<txt.length;i++){
    const ch=txt[i];
    if(q){if(ch==='"'){if(txt[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}
    else if(ch==='"')q=true;
    else if(ch===d){row.push(cur);cur='';}
    else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&txt[i+1]==='\n')i++;row.push(cur);cur='';rows.push(row);row=[];}
    else cur+=ch;
  }
  if(cur!==''||row.length){row.push(cur);rows.push(row);}
  const ws={};let r1=-1,c1=-1;
  rows.forEach((rw,r)=>rw.forEach((v,c)=>{v=v.trim();if(v==='')return;ws[colName(c)+(r+1)]={v,t:'s'};if(r>r1)r1=r;if(c>c1)c1=c;}));
  if(r1>=0)ws['!ref']='A1:'+colName(c1)+(r1+1);
  return {SheetNames:['Planilha'],Sheets:{Planilha:ws}};
}
async function lerPlanilha(buf,nome){
  const u=new Uint8Array(buf.slice(0,8));
  if(u[0]===0x50&&u[1]===0x4B)return lerXlsx(buf);
  if(u[0]===0xD0&&u[1]===0xCF)throw new Error('Este arquivo é um Excel antigo (.xls). Abra no Excel e salve como .xlsx ou .csv, depois importe de novo.');
  return lerCsv(buf);
}

/* ================= LEITURA DE PLANILHA ================= */
function fmtNum(v){const r=Math.round(v*10000)/10000;return String(r).replace('.',',');}
function cellText(cell,col){
  if(!cell||cell.v===undefined||cell.v===null)return '';
  const v=cell.v;
  if(cell.t==='n'){
    const isDate=(cell.z&&XLSX.SSF.is_date(cell.z))||(col&&col.date&&v>20000&&v<80000);
    if(isDate){const d=XLSX.SSF.parse_date_code(v);return String(d.d).padStart(2,'0')+'/'+String(d.m).padStart(2,'0')+'/'+d.y;}
    return fmtNum(v);
  }
  if(cell.t==='d'){return String(v.getUTCDate()).padStart(2,'0')+'/'+String(v.getUTCMonth()+1).padStart(2,'0')+'/'+v.getUTCFullYear();}
  return String(v).trim();
}
function parseWB(wb,cfg){
  const ws=wb.Sheets[wb.SheetNames[0]];
  if(!ws||!ws['!ref'])throw new Error('A planilha está vazia.');
  const amap={};cfg.columns.forEach(c=>c.alias.forEach(a=>amap[a]=c.key));
  const colOf={};cfg.columns.forEach(c=>colOf[c.key]=c);
  const rg=XLSX.utils.decode_range(ws['!ref']);
  let hr=-1,map={};
  for(let r=rg.s.r;r<=Math.min(rg.e.r,rg.s.r+15);r++){
    const m={};let n=0;
    for(let c=rg.s.c;c<=rg.e.c;c++){const cell=ws[XLSX.utils.encode_cell({r,c})];if(!cell)continue;const k=amap[norm(cell.v)];if(k&&!(k in m)){m[k]=c;n++;}}
    if(n>=Math.min(3,cfg.columns.length)&&cfg.required.every(k=>k in m)){hr=r;map=m;break;}
  }
  if(hr<0)throw new Error('Não encontrei a linha de títulos ('+cfg.columns.map(c=>c.label).join(', ')+'). Use o botão "Baixar planilha" para pegar o modelo.');
  const rows=[];let last='';
  for(let r=hr+1;r<=rg.e.r;r++){
    const o=cfg.empty();let any=false;
    for(const k in map){let v=cellText(ws[XLSX.utils.encode_cell({r,c:map[k]})],colOf[k]);if(cfg.normCell)v=cfg.normCell(k,v);o[k]=v;if(v&&!cfg.ignoreForEmpty.includes(k))any=true;}
    if(!any)continue;
    if(cfg.fillLote){if(o.lote)last=o.lote;else o.lote=last;}
    rows.push(o);
  }
  if(!rows.length)throw new Error('Nenhuma linha com dados encontrada abaixo dos títulos.');
  return rows;
}

/* ================= DESENHO (canvas 1920x1080) ================= */
const imgs={};
function loadImg(src){return new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.src=src;});}
const cal={};
function msr(ctx,txt,fam,size){ctx.font=size+'px '+fam;return ctx.measureText(txt).width;}
function calib(ctx,txt,fam,w){return w/msr(ctx,txt,fam,100)*100;}
function initCal(ctx){
  cal.reg=calib(ctx,'LNNB 1661','PopBI',199);
  cal.pai=calib(ctx,'PAI: GIBSON FIV GUADALUPE','PopBI',465);
  cal.an=calib(ctx,'ANIMAL 01','PopBI',114);
  cal.hdr=calib(ctx,'iABCZ DECA','PopBI',228);
  cal.val=calib(ctx,'14,1','PopBI',51);
  cal.pill=calib(ctx,DEFAULT_CAD,'PopB',859);
  cal.badge=calib(ctx,'SEXTUPLO','PopB',171);
  cal.lote=calib(ctx,'LOTE','PopB',68);
  cal.num=calib(ctx,'01','PopB',93);
  cal.corte=calib(ctx,'LOTE 03 - 35 MACHOS GARROTE - NELORE - 412KG','PopM',864);

  /* Matriz Prenha */
  const ci=(t,f,w)=>{ctx.font='100px '+f;const m=ctx.measureText(t);return w/(m.actualBoundingBoxRight+m.actualBoundingBoxLeft)*100;};
  cal.pn=ci('RINETA','PopBI',122);cal.pa=ci('ANIMAL 01','PopBI',86);
  cal.pr1=(()=>{const p=[['NASC: ','PopBI',1.03],['30/09/2023','PopLI']];return 231/p.reduce((t,x)=>t+msr(ctx,x[0],x[1],100)*(x[2]||1),0)*100;})();
  cal.pr2=ci('2315 FIV DA TERRA BRAVA','PopBI',311);
  cal.ph=ci('iABCZ','PopBI',64);cal.pv=ci('14,27','PopBI',50);
  cal.pp=ci(DEFAULT_CAD,'PopB',703);cal.plote=ci('LOTE','PopB',55);cal.pnum=ci('62','PopB',113);cal.pbadge=ci('TRIPLO','PopB',75);
  cal.pbt=ci('DADOS DA PRENHEZ','PopBI',227);cal.psl=ci('STATUS:','PopLI',71);cal.psv=ci('MONTA NAT.','PopBI',175);
  cal.ppl=ci('PREV. PARTO:','PopLI',119);cal.ppd=ci('11/12/2026 A 20/01/2027','PopBI',285);
  cal.pal=ci('PAI:','PopLI',30);cal.pav=ci('GUEMPER FIV','PopBI',182);
  cal.ct=ci('DADOS DA CRIA','PopBI',179);cal.cl=ci('SEXO:','PopLI',52);cal.cv=ci('MACHO','PopBI',102.5);
  cal.ppd2=ci('07/12/2026 A 16/01/2027','PopBI',292);cal.pav2=ci('OIAMPI TERRA BOA','PopBI',244);
}
function rr(ctx,x,y,w,h,r){const [a,b,c,d]=Array.isArray(r)?r:[r,r,r,r];ctx.beginPath();ctx.moveTo(x+a,y);ctx.lineTo(x+w-b,y);ctx.arcTo(x+w,y,x+w,y+b,b);ctx.lineTo(x+w,y+h-c);ctx.arcTo(x+w,y+h,x+w-c,y+h,c);ctx.lineTo(x+d,y+h);ctx.arcTo(x,y+h,x,y+h-d,d);ctx.lineTo(x,y+a);ctx.arcTo(x,y,x+a,y,a);ctx.closePath();}
function fitText(ctx,txt,fam,size,maxW){const w=msr(ctx,txt,fam,size);return w>maxW?size*maxW/w:size;}
function drawRow(ctx,items,x0,base,size,gap,maxRight){
  const width=(s,k)=>items.reduce((t,it)=>t+Math.max(it.parts.reduce((a,p)=>a+msr(ctx,p[0],p[1],s)*(p[2]||1),0),(it.minW||0)*k),0)+gap*k*(items.length-1);
  let k=1;const tot=width(size,1);
  if(x0+tot>maxRight)k=Math.max(.55,(maxRight-x0)/tot);
  const s=size*k;let x=x0;ctx.fillStyle='#fff';
  items.forEach(it=>{
    let w0=0;
    it.parts.forEach(p=>{const sx=p[2]||1;ctx.fillStyle=p[3]||'#fff';ctx.font=s+'px '+p[1];const w=ctx.measureText(p[0]).width*sx;ctx.save();ctx.translate(x+w0,base);ctx.scale(sx,1);ctx.fillText(p[0],0,0);ctx.restore();w0+=w;});
    x+=Math.max(w0,(it.minW||0)*k)+(it.gap!==undefined?it.gap:gap)*k;
  });
}
function drawPO(ctx,a,cad){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  if(imgs.canal)ctx.drawImage(imgs.canal,55,38,370,132);
  if(imgs.mb)ctx.drawImage(imgs.mb,83,827,129,200);
  if(cad){
    const sz=fitText(ctx,cad,'PopB',cal.pill,1120);
    const tw=msr(ctx,cad,'PopB',sz),pw=tw+40,cx=1135;
    ctx.fillStyle='#D8C575';rr(ctx,cx-pw/2,772,pw,110,46);ctx.fill();
    ctx.fillStyle='#5E4428';ctx.font=sz+'px PopB';ctx.textAlign='center';ctx.fillText(cad,cx,822);ctx.textAlign='left';
  }
  ctx.fillStyle='#714018';rr(ctx,344,841,1576,135,[26,0,0,26]);ctx.fill();
  const has1=a.nasc||a.peso||a.ce||a.reg,has2=a.pai||a.avo;
  const box=[];if(a.iabcz)box.push(['iABCZ',a.iabcz]);if(a.deca)box.push(['DECA',a.deca]);
  const maxRight=box.length?1618:1880;
  const dy=(!has2)?20:(!has1?-10:0);
  const it1=[];
  if(a.reg)it1.push({parts:[[a.reg.toUpperCase(),'PopBI']],minW:212});
  const lv=(l,v)=>({parts:[[l+': ','PopBI',1.05],[v,'PopLI']]});
  if(a.nasc)it1.push(lv('NASC',a.nasc));
  if(a.peso)it1.push(lv('PESO',a.peso));
  if(a.ce)it1.push(lv('CE',a.ce));
  if(it1.length)drawRow(ctx,it1,624,890+dy,cal.reg,44,maxRight);
  if(a.animal){ctx.fillStyle='#fff';ctx.font=cal.an+'px PopBI';ctx.fillText('ANIMAL '+a.animal,624,916+dy);}
  const it2=[];
  if(a.pai)it2.push({parts:[['PAI: '+a.pai.toUpperCase(),'PopBI']]});
  if(a.avo)it2.push({parts:[['AVÔ M.: '+a.avo.toUpperCase(),'PopBI']]});
  if(it2.length)drawRow(ctx,it2,624,958+dy,cal.pai,114,maxRight);
  if(box.length){
    const cw=box.map(b=>Math.max(msr(ctx,b[0],'PopBI',cal.hdr),msr(ctx,b[1],'PopBI',cal.val))+13);
    const W=cw.reduce((x,y)=>x+y,0),x0=1872-W;
    ctx.fillStyle='#4E362B';ctx.fillRect(x0,846,W,40);
    ctx.fillStyle='#E7E7E6';ctx.fillRect(x0,886,W,32);
    let x=x0;
    box.forEach((b,i)=>{
      ctx.textAlign='center';
      ctx.fillStyle='#fff';ctx.font=cal.hdr+'px PopBI';ctx.fillText(b[0],x+cw[i]/2,877);
      ctx.fillStyle='#000';ctx.font=cal.val+'px PopBI';ctx.fillText(b[1],x+cw[i]/2,913);
      x+=cw[i];
    });
    ctx.textAlign='left';
  }
  ctx.fillStyle='#4E362B';ctx.beginPath();ctx.arc(481,906.5,114.5,0,7);ctx.fill();
  const gr=ctx.createLinearGradient(0,792,0,880);gr.addColorStop(0,'rgba(167,115,35,1)');gr.addColorStop(1,'rgba(167,115,35,0)');
  ctx.strokeStyle=gr;ctx.lineWidth=4;ctx.beginPath();ctx.arc(481,906.5,112.5,0,7);ctx.stroke();
  ctx.textAlign='center';
  ctx.fillStyle='#DFDEDD';ctx.font=cal.lote+'px PopB';ctx.fillText('LOTE',481,834);
  const ns=fitText(ctx,a.loteNum,'PopB',cal.num,170);
  ctx.fillStyle='#EAEAEA';ctx.font=ns+'px PopB';ctx.fillText(a.loteNum,481,938);
  ctx.fillStyle='#FFB33C';rr(ctx,363,959,235,34,6);ctx.fill();
  const nm=NOMES[a.qty]||(a.qty+' ANIMAIS');
  const bs=fitText(ctx,nm,'PopB',cal.badge,215);
  ctx.fillStyle='#4E362B';ctx.font=bs+'px PopB';ctx.fillText(nm,480.5,987);
  ctx.textAlign='left';
}
/* ===== GC Capão de Angico (touro): mesma estrutura do P.O, identidade azul-marinho + verde-limão ===== */
const CAP={navy:'#13398a',dark:'#001136',lime:'#ACC500',limeL:'#c4dc1a',ice:'#eef3fa'};
function drawCapaoPO(ctx,a,cad){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  if(imgs.canal)ctx.drawImage(imgs.canal,55,38,370,132);
  if(imgs.capao){ // logo do Capão no canto, com sombra para ler bem sobre o vídeo
    const nw=imgs.capao.naturalWidth,nh=imgs.capao.naturalHeight,cy=0; // o logo já vem sem o selo
    const w=330,h=w*(nh-cy)/nw;
    ctx.save();ctx.shadowColor='rgba(0,8,30,.7)';ctx.shadowBlur=18;ctx.drawImage(imgs.capao,0,cy,nw,nh-cy,22,1048-h,w,h);ctx.restore();}
  if(cad){
    const sz=fitText(ctx,cad,'PopB',cal.pill,1120);
    const tw=msr(ctx,cad,'PopB',sz),pw=tw+40,cx=1135;
    ctx.fillStyle=CAP.lime;rr(ctx,cx-pw/2,772,pw,110,46);ctx.fill();
    ctx.fillStyle=CAP.dark;ctx.font=sz+'px PopB';ctx.textAlign='center';ctx.fillText(cad,cx,822);ctx.textAlign='left';
  }
  // faixa: degradê azul-marinho com filete verde-limão em cima
  const fg=ctx.createLinearGradient(344,0,1920,0);fg.addColorStop(0,CAP.navy);fg.addColorStop(1,CAP.dark);
  ctx.fillStyle=fg;rr(ctx,344,841,1576,135,[26,0,0,26]);ctx.fill();
  ctx.save();rr(ctx,344,841,1576,135,[26,0,0,26]);ctx.clip();ctx.fillStyle=CAP.lime;ctx.fillRect(344,841,1576,6);ctx.restore();
  const has1=a.nasc||a.peso||a.ce||a.reg,has2=a.pai||a.avo;
  const box=[];if(a.iabcz)box.push(['iABCZ',a.iabcz]);if(a.deca)box.push(['DECA',a.deca]);
  const maxRight=box.length?1618:1880;
  const dy=(!has2)?20:(!has1?-10:0);
  const it1=[];
  if(a.reg)it1.push({parts:[[a.reg.toUpperCase(),'PopBI']],minW:212});
  const lv=(l,v)=>({parts:[[l+': ','PopBI',1.05,CAP.limeL],[v,'PopLI']]});
  if(a.nasc)it1.push(lv('NASC',a.nasc));
  if(a.peso)it1.push(lv('PESO',a.peso));
  if(a.ce)it1.push(lv('CE',a.ce));
  if(it1.length)drawRow(ctx,it1,624,890+dy,cal.reg,44,maxRight);
  if(a.animal){ctx.fillStyle=CAP.lime;ctx.font=cal.an+'px PopBI';ctx.fillText('ANIMAL '+a.animal,624,916+dy);}
  const it2=[];
  if(a.pai)it2.push({parts:[['PAI: ','PopBI',1,CAP.limeL],[a.pai.toUpperCase(),'PopBI']]});
  if(a.avo)it2.push({parts:[['AVÔ M.: ','PopBI',1,CAP.limeL],[a.avo.toUpperCase(),'PopBI']]});
  if(it2.length)drawRow(ctx,it2,624,958+dy,cal.pai,114,maxRight);
  if(box.length){
    const cw=box.map(b=>Math.max(msr(ctx,b[0],'PopBI',cal.hdr),msr(ctx,b[1],'PopBI',cal.val))+13);
    const W=cw.reduce((x,y)=>x+y,0),x0=1872-W;
    ctx.fillStyle=CAP.lime;ctx.fillRect(x0,846,W,40);
    ctx.fillStyle=CAP.ice;ctx.fillRect(x0,886,W,32);
    let x=x0;
    box.forEach((b,i)=>{
      ctx.textAlign='center';
      ctx.fillStyle=CAP.dark;ctx.font=cal.hdr+'px PopBI';ctx.fillText(b[0],x+cw[i]/2,877);
      ctx.fillStyle=CAP.dark;ctx.font=cal.val+'px PopBI';ctx.fillText(b[1],x+cw[i]/2,913);
      x+=cw[i];
    });
    ctx.textAlign='left';
  }
  // círculo do lote: azul-escuro com aro verde-limão
  ctx.fillStyle=CAP.dark;ctx.beginPath();ctx.arc(481,906.5,114.5,0,7);ctx.fill();
  ctx.strokeStyle=CAP.lime;ctx.lineWidth=6;ctx.beginPath();ctx.arc(481,906.5,111.5,0,7);ctx.stroke();
  ctx.textAlign='center';
  ctx.fillStyle=CAP.limeL;ctx.font=cal.lote+'px PopB';ctx.fillText('LOTE',481,834);
  const ns=fitText(ctx,a.loteNum,'PopB',cal.num,170);
  ctx.fillStyle='#fff';ctx.font=ns+'px PopB';ctx.fillText(a.loteNum,481,938);
  ctx.fillStyle=CAP.lime;rr(ctx,363,959,235,34,6);ctx.fill();
  const nm=NOMES[a.qty]||(a.qty+' ANIMAIS');
  const bs=fitText(ctx,nm,'PopB',cal.badge,215);
  ctx.fillStyle=CAP.dark;ctx.font=bs+'px PopB';ctx.fillText(nm,480.5,987);
  ctx.textAlign='left';
}
/* ================= GC ITEM · APAE (lote + item + especificações livres) ================= */
const APAE={navy:'#0a2672',dark:'#061a52',yel:'#ffd821',gold:'#d99a1e'};
function apaeSpecs(list){ // "Marca: X" -> rótulo amarelo + valor branco
  return list.map(t=>String(t||'').trim()).filter(Boolean).map(t=>{const i=t.indexOf(':');
    return i>0&&i<40?{l:t.slice(0,i).trim().toUpperCase()+':',v:t.slice(i+1).trim().toUpperCase()}:{l:'',v:t.toUpperCase()};});
}
function drawApaeItem(ctx,a,cad){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  if(imgs.apae){const w=340,h=w*imgs.apae.naturalHeight/imgs.apae.naturalWidth;ctx.save();ctx.shadowColor='rgba(255,255,255,.85)';ctx.shadowBlur=26;ctx.drawImage(imgs.apae,40,26,w,h);ctx.restore();}
  if(imgs.mb)ctx.drawImage(imgs.mb,1745,34,129,200);
  const X=190,W=1540,Y=850,H=172,r=34;
  if(cad){
    const sz=fitText(ctx,cad,'PopB',cal.pill,1150),pw=msr(ctx,cad,'PopB',sz)+70;
    ctx.fillStyle=APAE.yel;rr(ctx,1030-pw/2,Y-82,pw,104,[44,44,0,0]);ctx.fill();
    ctx.fillStyle=APAE.dark;ctx.font=sz+'px PopB';ctx.textAlign='center';ctx.fillText(cad,1030,Y-24);ctx.textAlign='left';
  }
  // faixa
  ctx.save();ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=20;ctx.shadowOffsetY=6;
  let g=ctx.createLinearGradient(X,0,X+W,0);g.addColorStop(0,APAE.navy);g.addColorStop(1,APAE.dark);
  ctx.fillStyle=g;rr(ctx,X,Y,W,H,r);ctx.fill();ctx.restore();
  ctx.strokeStyle=APAE.yel;ctx.lineWidth=5;rr(ctx,X+2.5,Y+2.5,W-5,H-5,r-2);ctx.stroke();
  // círculo do lote (some se não houver lote)
  const cx=X+105,cy=Y+H/2,R0=118,temLote=!!a.loteTxt;
  if(temLote){
  ctx.save();ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(cx,cy,R0,0,7);ctx.fillStyle=APAE.dark;ctx.fill();ctx.restore();
  ctx.beginPath();ctx.arc(cx,cy,R0-4,0,7);ctx.strokeStyle=APAE.yel;ctx.lineWidth=8;ctx.stroke();
  ctx.textAlign='center';ctx.fillStyle=APAE.yel;ctx.font='34px PopB';ctx.fillText('LOTE',cx,cy-48);
  const ln=a.loteTxt||'',ls=fitText(ctx,ln,'PopB',110,190);ctx.fillStyle='#fff';ctx.font=ls+'px PopB';ctx.fillText(ln,cx,cy+50);
  ctx.textAlign='left';}
  // texto livre: exatamente o que foi digitado, em 1 ou 2 linhas
  const tx=temLote?cx+R0+34:X+50,maxW=X+W-(temLote?40:50)-tx;
  if(a.livre){
    const L1=a.t1||'',L2=a.t2||'';
    if(L1&&L2){const s1=fitText(ctx,L1,'PopBI',62,maxW),s2=fitText(ctx,L2,'PopB',42,maxW);
      ctx.fillStyle='#fff';ctx.font=s1+'px PopBI';ctx.fillText(L1,tx,Y+80);ctx.fillStyle=APAE.yel;ctx.font=s2+'px PopB';ctx.fillText(L2,tx,Y+140);}
    else{const t=L1||L2,s1=fitText(ctx,t,'PopBI',64,maxW);ctx.fillStyle='#fff';ctx.font=s1+'px PopBI';ctx.fillText(t,tx,Y+H/2+s1*.35);}
    return;
  }
  // item + especificações
  const sp=apaeSpecs(a.specs||[]);
  const item=(a.item||'').toUpperCase();
  const isz=fitText(ctx,item,'PopBI',66,maxW);
  ctx.fillStyle='#fff';ctx.font=isz+'px PopBI';ctx.fillText(item,tx,sp.length?Y+80:Y+H/2+isz*.35);
  if(sp.length){
    const sep='   •   ',base=40;
    const wOf=k=>{let w=0;sp.forEach((p,i)=>{if(i)w+=msr(ctx,sep,'PopB',base*k);if(p.l)w+=msr(ctx,p.l+' ','PopBI',base*k);w+=msr(ctx,p.v,'PopB',base*k);});return w;};
    let k=1;const w1=wOf(1);if(w1>maxW)k=maxW/w1;
    let x=tx;const y=Y+140,fs=base*k;
    sp.forEach((p,i)=>{
      if(i){ctx.fillStyle=APAE.gold;ctx.font=fs+'px PopB';ctx.fillText(sep,x,y);x+=msr(ctx,sep,'PopB',fs);}
      if(p.l){ctx.fillStyle=APAE.yel;ctx.font=fs+'px PopBI';ctx.fillText(p.l+' ',x,y);x+=msr(ctx,p.l+' ','PopBI',fs);}
      ctx.fillStyle='#fff';ctx.font=fs+'px PopB';ctx.fillText(p.v,x,y);x+=msr(ctx,p.v,'PopB',fs);});
  }
}

function drawCorte(ctx,a,cad){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  if(imgs.canal)ctx.drawImage(imgs.canal,12,9,370,132);
  if(imgs.mb){ctx.drawImage(imgs.mb,125,753,161,249);ctx.drawImage(imgs.mb,1636,753,161,249);}
  if(cad){
    const sz=fitText(ctx,cad,'PopB',cal.pill,1300);
    const pw=msr(ctx,cad,'PopB',sz)+40;
    ctx.fillStyle='#E0C671';rr(ctx,960-pw/2,813,pw,100,45);ctx.fill();
    ctx.fillStyle='#664221';ctx.font=sz+'px PopB';ctx.textAlign='center';ctx.fillText(cad,960,863);ctx.textAlign='left';
  }
  ctx.fillStyle='#664221';rr(ctx,339,883,1243,102,25);ctx.fill();
  const sz=fitText(ctx,a.text,'PopM',cal.corte,1160);
  ctx.fillStyle='#E0C671';ctx.font=sz+'px PopM';ctx.textAlign='center';ctx.fillText(a.text,960.5,940);ctx.textAlign='left';
}

function drawPrenha(ctx,a,cad){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  if(imgs.canal)ctx.drawImage(imgs.canal,55,38,370,132);
  if(imgs.mb)ctx.drawImage(imgs.mb,1731,38,129,200);
  if(cad){
    const sz=fitText(ctx,cad,'PopB',cal.pp,860);
    const pw=msr(ctx,cad,'PopB',sz)+80;
    ctx.fillStyle='#D8C575';rr(ctx,708.5-pw/2,770,pw,100,50);ctx.fill();
    ctx.fillStyle='#5B4126';ctx.font=sz+'px PopB';ctx.textAlign='center';ctx.fillText(cad,708.5,813);ctx.textAlign='left';
  }
  const hasBox=!!(a.status||a.parto||a.paiCria);
  ctx.fillStyle='#714018';
  if(hasBox)ctx.fillRect(0,833,1252,142);else{rr(ctx,0,833,1587,142,[0,28,28,0]);ctx.fill();}
  /* caixa DADOS DA PRENHEZ */
  if(hasBox){
    ctx.fillStyle='#4E362B';rr(ctx,1251,757,336,218,[28,28,28,0]);ctx.fill();
    ctx.fillStyle='#D8C575';ctx.font=cal.pbt+'px PopBI';ctx.fillText('DADOS DA PRENHEZ',1275,800);
    ctx.fillStyle='#fff';
    if(a.status){
      ctx.font=cal.psl+'px PopLI';ctx.fillText('STATUS:',1276,839);
      const v=a.status.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.psv,1572-1354);
      ctx.font=s2+'px PopBI';ctx.fillText(v,1354,842);
    }
    if(a.parto){
      ctx.font=cal.ppl+'px PopLI';ctx.fillText('PREV. PARTO:',1277,879);
      const v=a.parto.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.ppd,292);
      ctx.font=s2+'px PopBI';ctx.fillText(v,1277,915);
    }
    if(a.paiCria){
      ctx.font=cal.pal+'px PopLI';ctx.fillText('PAI:',1276,953);
      const v=a.paiCria.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.pav,1572-1315);
      ctx.font=s2+'px PopBI';ctx.fillText(v,1315,956);
    }
  }
  /* iABCZ / DECA */
  const box=[];if(a.iabcz)box.push(['iABCZ',a.iabcz]);if(a.deca)box.push(['DECA',a.deca]);
  let boxX0=null;
  if(box.length){
    const cw=box.map(b=>Math.max(msr(ctx,b[0],'PopBI',cal.ph)+22,msr(ctx,b[1],'PopBI',cal.pv)+31,70));
    const W=cw.reduce((x,y)=>x+y,0)+17,edge=hasBox?1242:1578;boxX0=edge-W;
    ctx.fillStyle='#4E362B';ctx.fillRect(boxX0,845,W,33);
    ctx.fillStyle='#E7E7E6';ctx.fillRect(boxX0,878,W,29);
    let x=boxX0;
    box.forEach((b,i)=>{
      ctx.textAlign='left';ctx.fillStyle='#fff';ctx.font=cal.ph+'px PopBI';ctx.fillText(b[0],x+11,868);
      ctx.textAlign='right';ctx.fillStyle='#000';ctx.font=cal.pv+'px PopBI';ctx.fillText(b[1],x+cw[i]-22,901);
      x+=cw[i];
    });
    ctx.textAlign='left';
  }
  /* textos da barra */
  const maxRight=boxX0!==null?boxX0-20:(hasBox?1230:1560);
  const has1=a.nome||a.reg||a.nasc||a.peso,has2=a.pai||a.mae;
  const dy=(!has2)?20:(!has1?-10:0);
  let x1=263;
  if(a.nome){
    const nm=a.nome.toUpperCase(),s2=fitText(ctx,nm,'PopBI',cal.pn,430);
    ctx.fillStyle='#fff';ctx.font=s2+'px PopBI';ctx.fillText(nm,262,878+dy);
    x1=262+msr(ctx,nm,'PopBI',s2)+34;
  }
  const lv=(l,v)=>({parts:[[l+': ','PopBI',1.03],[v,'PopLI']]});
  const it1=[];
  if(a.reg)it1.push(lv('REG',a.reg.toUpperCase()));
  if(a.nasc)it1.push(lv('NASC',a.nasc));
  if(a.peso)it1.push(lv('PESO',a.peso));
  if(it1.length)drawRow(ctx,it1,x1,875+dy,cal.pr1,22,maxRight);
  if(a.animal){ctx.fillStyle='#fff';ctx.font=cal.pa+'px PopBI';ctx.fillText('ANIMAL '+a.animal,262,904+dy);}
  const it2=[];
  if(a.pai)it2.push({parts:[[a.pai.toUpperCase(),'PopBI']],gap:23});
  if(a.pai&&a.mae)it2.push({parts:[['X','PopLI']],gap:22});
  if(a.mae)it2.push({parts:[[a.mae.toUpperCase(),'PopBI']]});
  if(it2.length)drawRow(ctx,it2,262,946+dy,cal.pr2,26,maxRight);
  /* círculo do lote */
  ctx.fillStyle='#4E362B';ctx.beginPath();ctx.arc(142.5,904,97,0,7);ctx.fill();
  const gr=ctx.createLinearGradient(0,807,0,885);gr.addColorStop(0,'rgba(167,115,35,1)');gr.addColorStop(1,'rgba(167,115,35,0)');
  ctx.strokeStyle=gr;ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(142.5,904,95,0,7);ctx.stroke();
  ctx.textAlign='center';
  ctx.fillStyle='#DFDEDD';ctx.font=cal.plote+'px PopB';ctx.fillText('LOTE',142.5,862);
  const ns=fitText(ctx,a.loteNum,'PopB',cal.pnum,150);
  ctx.fillStyle='#EAEAEA';ctx.font=ns+'px PopB';ctx.fillText(a.loteNum,143,941);
  ctx.fillStyle='#FFB33C';rr(ctx,45.5,948,196,26,6);ctx.fill();
  const nm2=NOMES_M[a.qty]||(a.qty+' ANIMAIS'),bs=fitText(ctx,nm2,'PopB',cal.pbadge,128);
  ctx.fillStyle='#4E362B';ctx.font=bs+'px PopB';ctx.fillText(nm2,142.5,969);
  ctx.textAlign='left';
}

function drawCria(ctx,a,cad){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  if(imgs.canal)ctx.drawImage(imgs.canal,55,38,370,132);
  if(imgs.mb)ctx.drawImage(imgs.mb,1731,38,129,200);
  if(cad){
    const sz=fitText(ctx,cad,'PopB',cal.pp,860);
    const pw=msr(ctx,cad,'PopB',sz)+80;
    ctx.fillStyle='#D8C575';rr(ctx,708.5-pw/2,770,pw,100,50);ctx.fill();
    ctx.fillStyle='#5B4126';ctx.font=sz+'px PopB';ctx.textAlign='center';ctx.fillText(cad,708.5,813);ctx.textAlign='left';
  }
  const cr=[['REG',a.cReg],['SEXO',a.cSexo],['iABCZ',a.cIabcz],['DECA',a.cDeca],['NASC',a.cNasc],['PAI',a.cPai]].filter(x=>x[1]);
  const hasBox=cr.length>0;
  ctx.fillStyle='#714018';
  if(hasBox)ctx.fillRect(0,833,1252,142);else{rr(ctx,0,833,1587,142,[0,28,28,0]);ctx.fill();}
  /* caixa DADOS DA CRIA */
  if(hasBox){
    const n=cr.length,top=975-(98+(n-1)*35.4);
    let mr=0;
    const items=cr.map(([l,v])=>{
      const V=String(v).toUpperCase();
      ctx.font=cal.cl+'px PopLI';const lw=ctx.measureText(l+':').width;
      ctx.font=cal.cv+'px PopBI';const vw=ctx.measureText(V).width;
      mr=Math.max(mr,25+lw+4+vw);return [l,V,lw];
    });
    const W=Math.min(Math.max(303,mr+42),440);
    ctx.fillStyle='#4E362B';rr(ctx,1251,top,W,975-top,[28,28,28,0]);ctx.fill();
    ctx.fillStyle='#D8C575';ctx.font=cal.ct+'px PopBI';ctx.fillText('DADOS DA CRIA',1276,top+42);
    ctx.fillStyle='#fff';
    items.forEach(([l,V,lw],i2)=>{
      const y=top+85+i2*35.4;
      ctx.font=cal.cl+'px PopLI';ctx.fillText(l+':',1276,y);
      const vs=fitText(ctx,V,'PopBI',cal.cv,W-25-lw-4-24);
      ctx.font=vs+'px PopBI';ctx.fillText(V,1276+lw+4,y);
    });
  }
  /* iABCZ / DECA */
  const box=[];if(a.iabcz)box.push(['iABCZ',a.iabcz]);if(a.deca)box.push(['DECA',a.deca]);
  let boxX0=null;
  if(box.length){
    const cw=box.map(b=>Math.max(msr(ctx,b[0],'PopBI',cal.ph)+22,msr(ctx,b[1],'PopBI',cal.pv)+31,70));
    const W=cw.reduce((x,y)=>x+y,0)+17,edge=hasBox?1242:1578;boxX0=edge-W;
    ctx.fillStyle='#4E362B';ctx.fillRect(boxX0,845,W,33);
    ctx.fillStyle='#E7E7E6';ctx.fillRect(boxX0,878,W,29);
    let x=boxX0;
    box.forEach((b,i)=>{
      ctx.textAlign='left';ctx.fillStyle='#fff';ctx.font=cal.ph+'px PopBI';ctx.fillText(b[0],x+11,868);
      ctx.textAlign='right';ctx.fillStyle='#000';ctx.font=cal.pv+'px PopBI';ctx.fillText(b[1],x+cw[i]-22,901);
      x+=cw[i];
    });
    ctx.textAlign='left';
  }
  /* textos da barra */
  const maxRight=boxX0!==null?boxX0-20:(hasBox?1230:1560);
  const has1=a.nome||a.reg||a.nasc||a.peso,has2=a.pai||a.avo;
  const dy=(!has2)?20:(!has1?-10:0);
  let x1=263;
  if(a.nome){
    const nm=a.nome.toUpperCase(),s2=fitText(ctx,nm,'PopBI',cal.pn,430);
    ctx.fillStyle='#fff';ctx.font=s2+'px PopBI';ctx.fillText(nm,262,878+dy);
    x1=262+msr(ctx,nm,'PopBI',s2)+34;
  }
  const lv=(l,v)=>({parts:[[l+': ','PopBI',1.03],[v,'PopLI']]});
  const it1=[];
  if(a.reg)it1.push(lv('REG',a.reg.toUpperCase()));
  if(a.nasc)it1.push(lv('NASC',a.nasc));
  if(a.peso)it1.push(lv('PESO',a.peso));
  if(it1.length)drawRow(ctx,it1,x1,875+dy,cal.pr1,22,maxRight);
  if(a.animal){ctx.fillStyle='#fff';ctx.font=cal.pa+'px PopBI';ctx.fillText('ANIMAL '+a.animal,262,904+dy);}
  const it2=[];
  if(a.pai)it2.push({parts:[[a.pai.toUpperCase(),'PopBI']],gap:23});
  if(a.pai&&a.avo)it2.push({parts:[['X','PopLI']],gap:22});
  if(a.avo)it2.push({parts:[[a.avo.toUpperCase(),'PopBI']]});
  if(it2.length)drawRow(ctx,it2,262,946+dy,cal.pr2,26,maxRight);
  /* círculo do lote */
  ctx.fillStyle='#4E362B';ctx.beginPath();ctx.arc(142.5,904,97,0,7);ctx.fill();
  const gr=ctx.createLinearGradient(0,807,0,885);gr.addColorStop(0,'rgba(167,115,35,1)');gr.addColorStop(1,'rgba(167,115,35,0)');
  ctx.strokeStyle=gr;ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(142.5,904,95,0,7);ctx.stroke();
  ctx.textAlign='center';
  ctx.fillStyle='#DFDEDD';ctx.font=cal.plote+'px PopB';ctx.fillText('LOTE',142.5,862);
  const ns=fitText(ctx,a.loteNum,'PopB',cal.pnum,150);
  ctx.fillStyle='#EAEAEA';ctx.font=ns+'px PopB';ctx.fillText(a.loteNum,143,941);
  ctx.fillStyle='#FFB33C';rr(ctx,45.5,948,196,26,6);ctx.fill();
  const nm2=NOMES_M[a.qty]||(a.qty+' ANIMAIS'),bs=fitText(ctx,nm2,'PopB',cal.pbadge,128);
  ctx.fillStyle='#4E362B';ctx.font=bs+'px PopB';ctx.fillText(nm2,142.5,969);
  ctx.textAlign='left';
}

function drawPreCria(ctx,a,cad){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  if(imgs.canal)ctx.drawImage(imgs.canal,55,38,370,132);
  if(imgs.mb)ctx.drawImage(imgs.mb,1731,38,129,200);
  if(cad){
    const sz=fitText(ctx,cad,'PopB',cal.pp,860);
    const pw=msr(ctx,cad,'PopB',sz)+80;
    ctx.fillStyle='#D8C575';rr(ctx,708.5-pw/2,770,pw,100,50);ctx.fill();
    ctx.fillStyle='#5B4126';ctx.font=sz+'px PopB';ctx.textAlign='center';ctx.fillText(cad,708.5,813);ctx.textAlign='left';
  }
  const cr=[['REG',a.cReg],['SEXO',a.cSexo],['iABCZ',a.cIabcz],['DECA',a.cDeca],['NASC',a.cNasc],['PAI',a.cPai]].filter(x=>x[1]);
  const hasCria=cr.length>0,hasPren=!!(a.status||a.parto||a.pPai),hasBox=hasCria||hasPren;
  ctx.fillStyle='#714018';
  if(hasBox)ctx.fillRect(0,833,1252,142);else{rr(ctx,0,833,1587,142,[0,28,28,0]);ctx.fill();}
  /* caixas DADOS DA CRIA (escura) + DADOS DA PRENHEZ (clara) */
  if(hasBox){
    const n=cr.length;let Hc=0,Wd=0,items=[];
    if(hasCria){
      Hc=98+(n-1)*35.4;let mr=0;
      items=cr.map(([l,v])=>{
        const V=String(v).toUpperCase();
        ctx.font=cal.cl+'px PopLI';const lw=ctx.measureText(l+':').width;
        ctx.font=cal.cv+'px PopBI';const vw=ctx.measureText(V).width;
        mr=Math.max(mr,25+lw+4+vw);return [l,V,lw];
      });
      Wd=Math.min(Math.max(302,mr+42),420);
    }
    let Hp=0;
    if(hasPren){let y=45;if(a.status)y+=52;if(a.parto)y+=86;if(a.pPai)y+=52;Hp=y+40;}
    const H=Math.max(Hc,Hp),top=975-H;
    if(hasCria){
      ctx.fillStyle='#4E362B';rr(ctx,1251,top,Wd,975-top,[28,28,28,0]);ctx.fill();
      ctx.fillStyle='#D8C575';ctx.font=cal.ct+'px PopBI';ctx.fillText('DADOS DA CRIA',1276,top+42);
      ctx.fillStyle='#fff';
      items.forEach(([l,V,lw],i2)=>{
        const y=top+85+i2*35.4;
        ctx.font=cal.cl+'px PopLI';ctx.fillText(l+':',1276,y);
        const vs=fitText(ctx,V,'PopBI',cal.cv,Wd-25-lw-4-24);
        ctx.font=vs+'px PopBI';ctx.fillText(V,1276+lw+4,y);
      });
    }
    if(hasPren){
      const cx=hasCria?1251+Wd-1.5:1251,tx=cx+26,Wc=350;
      ctx.save();ctx.shadowColor='rgba(0,0,0,0.12)';ctx.shadowBlur=3;ctx.shadowOffsetY=0;
      ctx.fillStyle='#FAF7F2';rr(ctx,cx,top,Wc,975-top,hasCria?[28,28,28,28]:[28,28,28,0]);ctx.fill();ctx.restore();
      let y=top+45;
      ctx.fillStyle='#683309';ctx.font=cal.pbt+'px PopBI';ctx.fillText('DADOS DA PRENHEZ',tx,y);
      const room=cx+Wc-24-tx;
      if(a.status){
        y+=52;ctx.fillStyle='#4A2A14';ctx.font=cal.psl+'px PopLI';ctx.fillText('STATUS:',tx,y-3);
        const v=a.status.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.psv,room-77);
        ctx.fillStyle='#2B1409';ctx.font=s2+'px PopBI';ctx.fillText(v,tx+77,y);
      }
      if(a.parto){
        y+=48;ctx.fillStyle='#4A2A14';ctx.font=cal.ppl+'px PopLI';ctx.fillText('PREV. PARTO:',tx,y);
        y+=38;const v=a.parto.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.ppd2,room);
        ctx.fillStyle='#2B1409';ctx.font=s2+'px PopBI';ctx.fillText(v,tx,y);
      }
      if(a.pPai){
        y+=52;ctx.fillStyle='#4A2A14';ctx.font=cal.pal+'px PopLI';ctx.fillText('PAI:',tx,y-3);
        const v=a.pPai.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.pav2,room-39);
        ctx.fillStyle='#2B1409';ctx.font=s2+'px PopBI';ctx.fillText(v,tx+39,y);
      }
    }
  }
  /* iABCZ / DECA */
  const box=[];if(a.iabcz)box.push(['iABCZ',a.iabcz]);if(a.deca)box.push(['DECA',a.deca]);
  let boxX0=null;
  if(box.length){
    const cw=box.map(b=>Math.max(msr(ctx,b[0],'PopBI',cal.ph)+22,msr(ctx,b[1],'PopBI',cal.pv)+31,70));
    const W=cw.reduce((x,y)=>x+y,0)+17,edge=hasBox?1242:1578;boxX0=edge-W;
    ctx.fillStyle='#4E362B';ctx.fillRect(boxX0,845,W,33);
    ctx.fillStyle='#E7E7E6';ctx.fillRect(boxX0,878,W,29);
    let x=boxX0;
    box.forEach((b,i)=>{
      ctx.textAlign='left';ctx.fillStyle='#fff';ctx.font=cal.ph+'px PopBI';ctx.fillText(b[0],x+11,868);
      ctx.textAlign='right';ctx.fillStyle='#000';ctx.font=cal.pv+'px PopBI';ctx.fillText(b[1],x+cw[i]-22,901);
      x+=cw[i];
    });
    ctx.textAlign='left';
  }
  /* textos da barra */
  const maxRight=boxX0!==null?boxX0-20:(hasBox?1230:1560);
  const has1=a.nome||a.reg||a.nasc||a.peso,has2=a.pai||a.avo;
  const dy=(!has2)?20:(!has1?-10:0);
  let x1=263;
  if(a.nome){
    const nm=a.nome.toUpperCase(),s2=fitText(ctx,nm,'PopBI',cal.pn,430);
    ctx.fillStyle='#fff';ctx.font=s2+'px PopBI';ctx.fillText(nm,262,878+dy);
    x1=262+msr(ctx,nm,'PopBI',s2)+34;
  }
  const lv=(l,v)=>({parts:[[l+': ','PopBI',1.03],[v,'PopLI']]});
  const it1=[];
  if(a.reg)it1.push(lv('REG',a.reg.toUpperCase()));
  if(a.nasc)it1.push(lv('NASC',a.nasc));
  if(a.peso)it1.push(lv('PESO',a.peso));
  if(it1.length)drawRow(ctx,it1,x1,875+dy,cal.pr1,22,maxRight);
  if(a.animal){ctx.fillStyle='#fff';ctx.font=cal.pa+'px PopBI';ctx.fillText('ANIMAL '+a.animal,262,904+dy);}
  const it2=[];
  if(a.pai)it2.push({parts:[[a.pai.toUpperCase(),'PopBI']],gap:23});
  if(a.pai&&a.avo)it2.push({parts:[['X','PopLI']],gap:22});
  if(a.avo)it2.push({parts:[[a.avo.toUpperCase(),'PopBI']]});
  if(it2.length)drawRow(ctx,it2,262,946+dy,cal.pr2,26,maxRight);
  /* círculo do lote */
  ctx.fillStyle='#4E362B';ctx.beginPath();ctx.arc(142.5,904,97,0,7);ctx.fill();
  const gr=ctx.createLinearGradient(0,807,0,885);gr.addColorStop(0,'rgba(167,115,35,1)');gr.addColorStop(1,'rgba(167,115,35,0)');
  ctx.strokeStyle=gr;ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(142.5,904,95,0,7);ctx.stroke();
  ctx.textAlign='center';
  ctx.fillStyle='#DFDEDD';ctx.font=cal.plote+'px PopB';ctx.fillText('LOTE',142.5,862);
  const ns=fitText(ctx,a.loteNum,'PopB',cal.pnum,150);
  ctx.fillStyle='#EAEAEA';ctx.font=ns+'px PopB';ctx.fillText(a.loteNum,143,941);
  ctx.fillStyle='#FFB33C';rr(ctx,45.5,948,196,26,6);ctx.fill();
  const nm2=NOMES_M[a.qty]||(a.qty+' ANIMAIS'),bs=fitText(ctx,nm2,'PopB',cal.pbadge,128);
  ctx.fillStyle='#4E362B';ctx.font=bs+'px PopB';ctx.fillText(nm2,142.5,969);
  ctx.textAlign='left';
}

/* ================= MODELO 2: etiqueta de localização do lote ================= */
function drawPin(ctx,x,y,r,cor,furo){
  ctx.fillStyle=cor;ctx.beginPath();ctx.arc(x,y-r*0.35,r,Math.PI*0.82,Math.PI*0.18,false);ctx.lineTo(x,y+r*1.55);ctx.closePath();ctx.fill();
  ctx.fillStyle=furo;ctx.beginPath();ctx.arc(x,y-r*0.35,r*0.42,0,7);ctx.fill();
}
function drawLocal(ctx,txt,right,top,maxW,cor){
  cor=cor||{fundo:'#4E362B',det:'#D8C575'};
  const H=64,padL=20,padR=30,icw=32,gap=12;
  const lab='LOCALIZAÇÃO:',val=String(txt).toUpperCase();
  let k=1;
  const w=(kk)=>{ctx.font=(24*kk)+'px PopLI';const a=ctx.measureText(lab).width;ctx.font=(32*kk)+'px PopBI';const b=ctx.measureText(val).width;return [a,b];};
  let [lw,vw]=w(1);const fixo=padL+icw+gap+10+padR;
  if(fixo+lw+vw>maxW){k=Math.max(0.45,(maxW-fixo)/(lw+vw));[lw,vw]=w(k);}
  const W=fixo+lw+vw,x=right-W;
  ctx.fillStyle=cor.fundo;rr(ctx,x,top,W,H,H/2);ctx.fill();
  ctx.strokeStyle=cor.det;ctx.lineWidth=2.5;rr(ctx,x+1.25,top+1.25,W-2.5,H-2.5,(H-2.5)/2);ctx.stroke();
  drawPin(ctx,x+padL+icw/2,top+H/2-1,12,cor.det,cor.fundo);
  const bl=top+H/2+11*k+(k<1?0:0),tx=x+padL+icw+gap;
  ctx.textAlign='left';
  ctx.fillStyle=cor.det;ctx.font=(24*k)+'px PopLI';ctx.fillText(lab,tx,bl);
  ctx.fillStyle='#fff';ctx.font=(32*k)+'px PopBI';ctx.fillText(val,tx+lw+10,bl);
}
function comLocal(items,rows){
  const last={};
  return items.map((it,i)=>{
    if(!it)return it;
    const k=norm(it.lote||''),v=((rows[i]&&rows[i].local)||'').trim();
    if(v)last[k]=v;
    it.local=v||last[k]||'';
    return it;
  });
}

/* ================= CONFIGURAÇÃO DAS ABAS ================= */
const pad2=n=>String(n).padStart(2,'0');
function loteLabelPO(l){const m=String(l).trim().match(/^0*(\d+)\s*[A-Za-z]*$/);return m?m[1].padStart(2,'0'):String(l).trim().toUpperCase();}
const normSexo=(k,v)=>{if(k!=='sexo')return v;const n=norm(v);if(!n)return '';if(n[0]==='m')return 'Macho';if(n[0]==='f')return 'Fêmea';return v;};

const CFG_PO={
  id:'gc-po',title:'Gerador de GC – Leilão P.O',sub:'Importe a planilha (ou digite na tabela) e baixe um GC por animal',
  columns:[
    {key:'lote',label:'Lote',alias:['lote','lt'],ph:'01T',w:60},
    {key:'animal',label:'Animal',alias:['animal','nanimal','numeroanimal','n'],ph:'auto',w:60},
    {key:'reg',label:'Registro',alias:['registro','reg','rg','serie'],ph:'LNNB 1000',w:100},
    {key:'nasc',label:'Nasc',alias:['nasc','nascimento','datanasc','datanascimento'],ph:'01/01/2026',w:95,date:true},
    {key:'peso',label:'Peso',alias:['peso'],ph:'100',w:55},
    {key:'ce',label:'CE',alias:['ce'],ph:'10',w:50},
    {key:'iabcz',label:'iABCZ',alias:['iabcz','iabczg','abcz'],ph:'10,00',w:65},
    {key:'deca',label:'DECA',alias:['deca'],ph:'1',w:50},
    {key:'pai',label:'Pai',alias:['pai'],ph:'NOME DO PAI',w:150},
    {key:'avo',label:'Avô M.',alias:['avom','avomaterno','avo'],ph:'NOME DO AVÔ',w:130}],
  required:['lote'],ignoreForEmpty:['lote','animal'],fillLote:true,
  tpl:XLSX_PO,tplName:'PLANILHA_GC_PO_EM_BRANCO.xlsx',draw:drawPO,
  groupKey:it=>norm(it.lote),
  derive(rows){
    let last='';const eff=rows.map(r=>{if((r.lote||'').trim())last=r.lote.trim();return last;});
    const data=['reg','nasc','peso','ce','iabcz','deca','pai','avo'];
    const valid=rows.map(r=>data.some(k=>(r[k]||'').trim()));
    const counts={};rows.forEach((r,i)=>{if(valid[i]){const k=norm(eff[i]);counts[k]=(counts[k]||0)+1;}});
    const seen={};
    return rows.map((r,i)=>{
      if(!valid[i])return null;
      const k=norm(eff[i]);seen[k]=(seen[k]||0)+1;
      const an=/^\d+$/.test((r.animal||'').trim())?pad2(parseInt(r.animal,10)):pad2(seen[k]);
      const o={lote:eff[i],loteNum:loteLabelPO(eff[i]),animal:an,qty:counts[k]};
      data.forEach(f=>o[f]=(r[f]||'').trim());return o;
    });
  },
  info:a=>`<b>Lote ${a.loteNum}</b> · animal ${a.animal} de ${a.qty} · ${NOMES_M[a.qty]||a.qty+' animais'}`,
  fname:a=>`LOTE_${a.loteNum}_ANIMAL_${a.animal}${a.reg?'_'+a.reg.replace(/[^A-Za-z0-9]+/g,''):''}.png`.replace(/[\\/:*?"<>|]/g,''),
  folder:a=>'LOTE_'+a.loteNum,zip:'GCs_LEILAO_PO.zip'
};
function sexoPalavra(sx,q){
  const n=norm(sx);if(!n)return '';const plural=parseInt(q,10)>1;
  if(n[0]==='m')return plural?'MACHOS':'MACHO';
  if(n[0]==='f')return plural?'FÊMEAS':'FÊMEA';
  return String(sx).trim().toUpperCase();
}
const CFG_CAPAO_PO=Object.assign({},CFG_PO,{id:'gc-capao-po',title:'Gerador de GC – P.O',edTitle:'P.O · Capão de Angico',sub:'Importe a planilha (ou digite na tabela) e baixe um GC por animal, na identidade do Capão de Angico',
  draw:drawCapaoPO,brand:'capao',zip:'GCs_CAPAO_DE_ANGICO.zip'});
const CFG_APAE_ITEM={
  id:'gc-apae-item',title:'Gerador de GC – Itens APAE',sub:'Digite o lote, o item e as especificações do seu jeito (ex.: “Marca: Selaria Pantanal”) e baixe um GC por lote',
  brand:'apae',
  columns:[
    {key:'lote',label:'Lote',alias:['lote','lt'],ph:'01',w:60},
    {key:'item',label:'Item',alias:['item','produto','descricao','nome'],ph:'Sela de couro',w:180},
    {key:'e1',label:'Especificação 1',alias:['especificacao1','espec1','info1','marca'],ph:'Marca: Selaria Pantanal',w:200},
    {key:'e2',label:'Especificação 2',alias:['especificacao2','espec2','info2','preco','valor'],ph:'Valor: R$ 2.500',w:200},
    {key:'e3',label:'Especificação 3',alias:['especificacao3','espec3','info3','doacao','doador'],ph:'Doação: Loja do Peão',w:200},
    {key:'e4',label:'Especificação 4',alias:['especificacao4','espec4','info4'],ph:'',w:180}],
  required:[],ignoreForEmpty:[],fillLote:false,
  tpl:XLSX_APAE,tplName:'PLANILHA_GC_ITENS_APAE_EM_BRANCO.xlsx',draw:drawApaeItem,
  derive(rows){
    return rows.map(r=>{
      const lote=(r.lote||'').trim(),item=(r.item||'').trim(),t1=(r.t1||'').trim(),t2=(r.t2||'').trim();
      if(!lote&&!item&&!t1&&!t2)return null;
      const livre=!!(t1||t2);
      return{lote,loteTxt:/^\d+$/.test(lote)?lote.padStart(2,'0'):lote.toUpperCase(),item:livre?(t1||t2):item,specs:livre?[]:[r.e1,r.e2,r.e3,r.e4],livre,t1,t2};
    });
  },
  info:a=>(a.loteTxt?`<b>Lote ${esc(a.loteTxt)}</b> – `:'')+esc(a.livre?[a.t1,a.t2].filter(Boolean).join(' / '):a.item),
  fname:a=>('GC-APAE'+(a.loteTxt?'-LOTE-'+a.loteTxt:'')+'-'+a.item).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'')+'.png',
  folder:null,zip:'GCs_ITENS_APAE.zip'
};
const CFG_APAE_TXT=Object.assign({},CFG_APAE_ITEM,{
  id:'gc-apae-texto',title:'Gerador de GC – Texto Livre APAE',sub:'Escreva o texto do GC do seu jeito, em 1 ou 2 linhas. O lote é opcional: sem lote, o texto ocupa a faixa inteira',
  columns:[
    {key:'lote',label:'Lote (opcional)',alias:['lote','lt'],ph:'02',w:70},
    {key:'t1',label:'Linha 1',alias:['linha1','textolivrelinha1','texto1','textolivre','texto'],ph:'Kit churrasco completo com faca artesanal',w:380},
    {key:'t2',label:'Linha 2 (opcional)',alias:['linha2','textolivrelinha2','texto2'],ph:'Doação da Casa do Fazendeiro – lance inicial R$ 300',w:380}],
  tpl:XLSX_APAE_TXT,tplName:'PLANILHA_GC_TEXTO_LIVRE_APAE_EM_BRANCO.xlsx',zip:'GCs_TEXTO_LIVRE_APAE.zip'
});

const CFG_CORTE={
  id:'gc-corte',title:'Gerador de GC – Corte',sub:'Importe a planilha (ou digite na tabela) e baixe um GC por lote',
  columns:[
    {key:'lote',label:'Lote',alias:['lote','lt'],ph:'03',w:60},
    {key:'qtd',label:'Qtd',alias:['qtd','qtde','quantidade','quant','qt'],ph:'35',w:60},
    {key:'sexo',label:'Sexo',alias:['sexo','machofemea','mf'],options:['','Macho','Fêmea'],w:90},
    {key:'categoria',label:'Categoria (opcional)',alias:['categoria','cat'],ph:'Garrote',w:120},
    {key:'raca',label:'Raça',alias:['raca'],ph:'Nelore',w:110},
    {key:'peso',label:'Peso (kg)',alias:['peso','pesokg','pesomedio'],ph:'412',w:80}],
  required:['lote'],ignoreForEmpty:[],fillLote:false,normCell:normSexo,
  tpl:XLSX_CORTE,tplName:'PLANILHA_GC_CORTE_EM_BRANCO.xlsx',draw:drawCorte,
  derive(rows){
    return rows.map(r=>{
      const q=(r.qtd||'').trim(),lote=(r.lote||'').trim();
      const head=lote?('LOTE '+(/^\d+$/.test(lote)?lote.padStart(2,'0'):lote.toUpperCase())):'';
      const grp=[q,sexoPalavra(r.sexo,q),(r.categoria||'').trim().toUpperCase()].filter(Boolean).join(' ');
      const raca=(r.raca||'').trim().toUpperCase();
      let peso=(r.peso||'').trim().toUpperCase();if(/^[\d.,]+$/.test(peso))peso+='KG';
      const text=[head,grp,raca,peso].filter(Boolean).join(' - ');
      return text?{text,lote}:null;
    });
  },
  info:a=>`<b>${esc(a.text)}</b>`,
  fname:a=>'GC-'+a.text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'')+'.png',
  folder:null,zip:'GCs_CORTE.zip'
};

const CFG_PRENHA={
  id:'gc-prenha',title:'Gerador de GC – Matriz Prenha',sub:'Importe a planilha (ou digite na tabela) e baixe um GC por matriz',
  columns:[
    {key:'lote',label:'Lote',alias:['lote','lt'],ph:'62',w:60},
    {key:'animal',label:'Animal',alias:['animal','nanimal','numeroanimal','n'],ph:'auto',w:60},
    {key:'nome',label:'Nome',alias:['nome','matriz','nomematriz'],ph:'RINETA',w:120},
    {key:'reg',label:'Registro',alias:['registro','reg','rg','serie'],ph:'AURR 2019',w:100},
    {key:'nasc',label:'Nasc',alias:['nasc','nascimento','datanasc','datanascimento'],ph:'30/09/2023',w:95,date:true},
    {key:'peso',label:'Peso',alias:['peso'],ph:'505',w:55},
    {key:'iabcz',label:'iABCZ',alias:['iabcz','iabczg','abcz'],ph:'14,27',w:65},
    {key:'deca',label:'DECA',alias:['deca'],ph:'1',w:50},
    {key:'pai',label:'Pai',alias:['pai','paimatriz'],ph:'NOME DO PAI',w:170},
    {key:'mae',label:'Avô mat.',alias:['avomat','avomaterno','avom','avo','mae','nomemae','maematriz'],ph:'NOME DO AVÔ MATERNO',w:170},
    {key:'status',label:'Status',alias:['status','situacao','tipoprenhez'],ph:'MONTA NAT.',w:100},
    {key:'parto',label:'Prev. parto',alias:['prevparto','previsaoparto','previsaodeparto','prevdeparto','parto'],ph:'11/12/2026 A 20/01/2027',w:190},
    {key:'paiCria',label:'Pai da cria',alias:['paidacria','paicria','paidocria','paiprenhez','paidaprenhez','touro'],ph:'GUEMPER FIV',w:140}],
  required:['lote'],ignoreForEmpty:['lote','animal'],fillLote:true,
  tpl:XLSX_PRENHA,tplName:'PLANILHA_GC_MATRIZ_PRENHA_EM_BRANCO.xlsx',draw:drawPrenha,
  groupKey:it=>norm(it.lote),
  derive(rows){
    let last='';const eff=rows.map(r=>{if((r.lote||'').trim())last=r.lote.trim();return last;});
    const data=['nome','reg','nasc','peso','iabcz','deca','pai','mae','status','parto','paiCria'];
    const valid=rows.map(r=>data.some(k=>(r[k]||'').trim()));
    const counts={};rows.forEach((r,i)=>{if(valid[i]){const k=norm(eff[i]);counts[k]=(counts[k]||0)+1;}});
    const seen={};
    return rows.map((r,i)=>{
      if(!valid[i])return null;
      const k=norm(eff[i]);seen[k]=(seen[k]||0)+1;
      const an=/^\d+$/.test((r.animal||'').trim())?pad2(parseInt(r.animal,10)):pad2(seen[k]);
      const o={lote:eff[i],loteNum:loteLabelPO(eff[i]),animal:an,qty:counts[k]};
      data.forEach(f=>o[f]=(r[f]||'').trim());return o;
    });
  },
  info:a=>`<b>Lote ${esc(a.loteNum)}</b>${a.nome?' · '+esc(a.nome):''} · animal ${a.animal} de ${a.qty} · ${NOMES_M[a.qty]||a.qty+' animais'}`,
  fname:a=>`LOTE_${a.loteNum}_ANIMAL_${a.animal}${(a.nome||a.reg)?'_'+(a.nome||a.reg).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,''):''}.png`.replace(/[\\/:*?"<>|]/g,''),
  folder:a=>'LOTE_'+a.loteNum,zip:'GCs_MATRIZ_PRENHA.zip'
};

const CFG_TROPA={
  id:'gc-tropa',title:'Gerador de GC – Tropa',sub:'Importe a planilha (ou digite na tabela) e baixe um GC por lote',
  columns:[
    {key:'lote',label:'Lote',alias:['lote','lt'],ph:'03',w:60},
    {key:'qtd',label:'Qtd',alias:['qtd','qtde','quantidade','quant','qt'],ph:'35',w:60},
    {key:'sexo',label:'Sexo',alias:['sexo','machofemea','mf'],options:['','Macho','Fêmea'],w:90},
    {key:'categoria',label:'Categoria (opcional)',alias:['categoria','cat'],ph:'Garrote',w:120},
    {key:'pelagem',label:'Pelagem',alias:['pelagem','pelo','cor'],ph:'Vermelha',w:110},
    {key:'idade',label:'Idade',alias:['idade','meses','idademeses'],ph:'24 meses',w:100}],
  required:['lote'],ignoreForEmpty:[],fillLote:false,normCell:normSexo,
  tpl:XLSX_TROPA,tplName:'PLANILHA_GC_TROPA_EM_BRANCO.xlsx',draw:drawCorte,
  derive(rows){
    return rows.map(r=>{
      const q=(r.qtd||'').trim(),lote=(r.lote||'').trim();
      const head=lote?('LOTE '+(/^\d+$/.test(lote)?lote.padStart(2,'0'):lote.toUpperCase())):'';
      const grp=[q,sexoPalavra(r.sexo,q),(r.categoria||'').trim().toUpperCase()].filter(Boolean).join(' ');
      const pel=(r.pelagem||'').trim().toUpperCase(),idade=(r.idade||'').trim().toUpperCase();
      const text=[head,grp,pel,idade].filter(Boolean).join(' - ');
      return text?{text,lote}:null;
    });
  },
  info:a=>`<b>${esc(a.text)}</b>`,
  fname:a=>'GC-'+a.text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'')+'.png',
  folder:null,zip:'GCs_TROPA.zip'
};

const normCria=(k,v)=>k==='cSexo'?normSexo('sexo',v):v;
const CFG_CRIA={
  id:'gc-cria',title:'Gerador de GC – Matriz com Cria',sub:'Importe a planilha (ou digite na tabela) e baixe um GC por matriz',
  columns:[
    {key:'lote',label:'Lote',alias:['lote','lt'],ph:'70',w:60},
    {key:'animal',label:'Animal',alias:['animal','nanimal','numeroanimal','n'],ph:'auto',w:60},
    {key:'nome',label:'Nome',alias:['nome','matriz','nomematriz'],ph:'FANZA',w:120},
    {key:'reg',label:'Registro',alias:['registro','reg','rg','serie'],ph:'AURR 644',w:100},
    {key:'nasc',label:'Nasc',alias:['nasc','nascimento','datanasc','datanascimento'],ph:'30/09/2019',w:95},
    {key:'peso',label:'Peso',alias:['peso'],ph:'565',w:55},
    {key:'iabcz',label:'iABCZ',alias:['iabcz','iabczg','abcz'],ph:'10,02',w:65},
    {key:'deca',label:'DECA',alias:['deca'],ph:'3',w:50},
    {key:'pai',label:'Pai',alias:['pai','paimatriz'],ph:'GENERAL DA MN',w:170},
    {key:'avo',label:'Avô mat.',alias:['avomat','avomaterno','avom','avo','mae','nomemae'],ph:'BRADO S.MARINA',w:170},
    {key:'cReg',label:'Cria · Reg',alias:['criareg','regcria','registrocria','criaregistro'],ph:'AURR 2987',w:100},
    {key:'cSexo',label:'Cria · Sexo',alias:['criasexo','sexocria'],options:['','Macho','Fêmea'],w:100},
    {key:'cIabcz',label:'Cria · iABCZ',alias:['criaiabcz','iabczcria'],ph:'12,49',w:90},
    {key:'cDeca',label:'Cria · DECA',alias:['criadeca','decacria'],ph:'2',w:80},
    {key:'cNasc',label:'Cria · Nasc',alias:['crianasc','nasccria','crianascimento'],ph:'04/08/2026',w:100},
    {key:'cPai',label:'Cria · Pai',alias:['criapai','paicria','paidacria'],ph:'VAGAO MAFRA',w:140}],
  required:['lote'],ignoreForEmpty:['lote','animal'],fillLote:true,normCell:normCria,
  tpl:XLSX_CRIA,tplName:'PLANILHA_GC_MATRIZ_CRIA_EM_BRANCO.xlsx',draw:drawCria,
  groupKey:it=>norm(it.lote),
  derive(rows){
    let last='';const eff=rows.map(r=>{if((r.lote||'').trim())last=r.lote.trim();return last;});
    const data=['nome','reg','nasc','peso','iabcz','deca','pai','avo','cReg','cSexo','cIabcz','cDeca','cNasc','cPai'];
    const valid=rows.map(r=>data.some(k=>(r[k]||'').trim()));
    const counts={};rows.forEach((r,i)=>{if(valid[i]){const k=norm(eff[i]);counts[k]=(counts[k]||0)+1;}});
    const seen={};
    return rows.map((r,i)=>{
      if(!valid[i])return null;
      const k=norm(eff[i]);seen[k]=(seen[k]||0)+1;
      const an=/^\d+$/.test((r.animal||'').trim())?pad2(parseInt(r.animal,10)):pad2(seen[k]);
      const o={lote:eff[i],loteNum:loteLabelPO(eff[i]),animal:an,qty:counts[k]};
      data.forEach(f=>o[f]=(r[f]||'').trim());return o;
    });
  },
  info:a=>`<b>Lote ${esc(a.loteNum)}</b>${a.nome?' · '+esc(a.nome):''} · animal ${a.animal} de ${a.qty} · ${NOMES_M[a.qty]||a.qty+' animais'}`,
  fname:a=>`LOTE_${a.loteNum}_ANIMAL_${a.animal}${(a.nome||a.reg)?'_'+(a.nome||a.reg).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,''):''}.png`.replace(/[\\/:*?"<>|]/g,''),
  folder:a=>'LOTE_'+a.loteNum,zip:'GCs_MATRIZ_CRIA.zip'
};

const CFG_PC={
  id:'gc-pc',title:'Gerador de GC – Matriz Prenha e Cria',sub:'Importe a planilha (ou digite na tabela) e baixe um GC por matriz',
  columns:[
    {key:'lote',label:'Lote',alias:['lote','lt'],ph:'76',w:60},
    {key:'animal',label:'Animal',alias:['animal','nanimal','numeroanimal','n'],ph:'auto',w:60},
    {key:'nome',label:'Nome',alias:['nome','matriz','nomematriz'],ph:'FEROZ FIV',w:120},
    {key:'reg',label:'Registro',alias:['registro','reg','rg','serie'],ph:'AUJR 91',w:100},
    {key:'nasc',label:'Nasc',alias:['nasc','nascimento','datanasc','datanascimento'],ph:'12/04/2016',w:95},
    {key:'peso',label:'Peso',alias:['peso'],ph:'596',w:55},
    {key:'iabcz',label:'iABCZ',alias:['iabcz','iabczg','abcz'],ph:'7,24',w:65},
    {key:'deca',label:'DECA',alias:['deca'],ph:'4',w:50},
    {key:'pai',label:'Pai',alias:['pai','paimatriz'],ph:'BITELO',w:170},
    {key:'avo',label:'Avô mat.',alias:['avomat','avomaterno','avom','avo','mae','nomemae'],ph:'JERU FIV DO BRUMADO',w:170},
    {key:'cReg',label:'Cria · Reg',alias:['criareg','regcria','registrocria','criaregistro'],ph:'AURR 2956',w:100},
    {key:'cSexo',label:'Cria · Sexo',alias:['criasexo','sexocria'],options:['','Macho','Fêmea'],w:100},
    {key:'cIabcz',label:'Cria · iABCZ',alias:['criaiabcz','iabczcria'],ph:'14,395',w:90},
    {key:'cDeca',label:'Cria · DECA',alias:['criadeca','decacria'],ph:'1',w:80},
    {key:'cNasc',label:'Cria · Nasc',alias:['crianasc','nasccria','crianascimento'],ph:'15/03/2026',w:100},
    {key:'cPai',label:'Cria · Pai',alias:['criapai','paicria','paidacria'],ph:'GUEMPER FIV',w:140},
    {key:'status',label:'Prenhez · Status',alias:['status','situacao','prenhezstatus','statusprenhez'],ph:'INSEMINADA',w:120},
    {key:'parto',label:'Prenhez · Prev. parto',alias:['prevparto','previsaoparto','previsaodeparto','prevdeparto','parto'],ph:'07/12/2026 A 16/01/2027',w:190},
    {key:'pPai',label:'Prenhez · Pai',alias:['paidaprenhez','paiprenhez','paiprenha','paidoprenhez','prenhezpai'],ph:'OIAMPI TERRA BOA',w:150}],
  required:['lote'],ignoreForEmpty:['lote','animal'],fillLote:true,normCell:normCria,
  tpl:XLSX_PC,tplName:'PLANILHA_GC_MATRIZ_PRENHA_E_CRIA_EM_BRANCO.xlsx',draw:drawPreCria,
  groupKey:it=>norm(it.lote),
  derive(rows){
    let last='';const eff=rows.map(r=>{if((r.lote||'').trim())last=r.lote.trim();return last;});
    const data=['nome','reg','nasc','peso','iabcz','deca','pai','avo','cReg','cSexo','cIabcz','cDeca','cNasc','cPai','status','parto','pPai'];
    const valid=rows.map(r=>data.some(k=>(r[k]||'').trim()));
    const counts={};rows.forEach((r,i)=>{if(valid[i]){const k=norm(eff[i]);counts[k]=(counts[k]||0)+1;}});
    const seen={};
    return rows.map((r,i)=>{
      if(!valid[i])return null;
      const k=norm(eff[i]);seen[k]=(seen[k]||0)+1;
      const an=/^\d+$/.test((r.animal||'').trim())?pad2(parseInt(r.animal,10)):pad2(seen[k]);
      const o={lote:eff[i],loteNum:loteLabelPO(eff[i]),animal:an,qty:counts[k]};
      data.forEach(f=>o[f]=(r[f]||'').trim());return o;
    });
  },
  info:a=>`<b>Lote ${esc(a.loteNum)}</b>${a.nome?' · '+esc(a.nome):''} · animal ${a.animal} de ${a.qty} · ${NOMES_M[a.qty]||a.qty+' animais'}`,
  fname:a=>`LOTE_${a.loteNum}_ANIMAL_${a.animal}${(a.nome||a.reg)?'_'+(a.nome||a.reg).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,''):''}.png`.replace(/[\\/:*?"<>|]/g,''),
  folder:a=>'LOTE_'+a.loteNum,zip:'GCs_MATRIZ_PRENHA_E_CRIA.zip'
};

/* Modelo 2: coluna Localização + posição da etiqueta em cada GC */
[CFG_CORTE,CFG_TROPA,CFG_PO,CFG_PRENHA,CFG_CRIA,CFG_PC].forEach(c=>{
  c.columns.push({key:'local',label:'Localização (Modelo 2)',alias:['localizacao','localizacaodolote','local','localdolote','cidade','municipio','cidadeuf'],ph:'Cuiabá - MT',w:180});
  if(Array.isArray(c.ignoreForEmpty))c.ignoreForEmpty.push('local');
});
CFG_CORTE.localAnchor=CFG_TROPA.localAnchor=()=>({right:1862,top:60,maxW:1100});
CFG_PO.localAnchor=CFG_CAPAO_PO.localAnchor=()=>({right:1865,top:60,maxW:1100});
CFG_CAPAO_PO.localCor={fundo:'#001136',det:'#ACC500'};
/* ===== GC Capão de Angico · modelo “IND.” (caixa do lote + logo em caixa branca + 3 faixas) ===== */
/* abreviação do tipo do lote (IND., DUP., TRIP., QUAD.…); aceita número ou palavra digitada */
const ABREV={1:'IND.',2:'DUP.',3:'TRIP.',4:'QUAD.',5:'QUINT.',6:'SEXT.',7:'SEPT.',8:'OCT.',9:'NON.',10:'DEC.'};
function tipoAbrev(t,q){
  const v=String(t||'').trim();
  if(!v)return ABREV[q]||(q+' ANIMAIS');
  if(/^\d+$/.test(v))return ABREV[+v]||v;
  const n=norm(v),pal={unico:1,individual:1,ind:1,duplo:2,dupla:2,dup:2,triplo:3,tripla:3,trip:3,quadruplo:4,quadrupla:4,quad:4,quintuplo:5,sextuplo:6};
  return pal[n]?ABREV[pal[n]]:v.toUpperCase();
}
const CAPI={navy:'#0f2257',navy2:'#0b1a45',ouro:'#d9b45a',branco:'#ffffff'};
function capaoEscuro(){ // versão do logo do Capão com as letras brancas em azul-marinho (para a caixa branca)
  if(imgs.capaoDark||!imgs.capao)return imgs.capaoDark;
  const im=imgs.capao,c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
  const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height),p=d.data;
  const W=c.width,H=c.height,cx=W*483/555,cy=H*118/227,rr2=Math.pow(W*84/555,2); // círculo do boi: mantém os brancos dele
  for(let i=0;i<p.length;i+=4){const r=p[i],g=p[i+1],b=p[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);
    const px=(i/4)%W,py=Math.floor(i/4/W);if((px-cx)*(px-cx)+(py-cy)*(py-cy)<rr2)continue;
    if(mn>150&&mx-mn<40){p[i]=15;p[i+1]=34;p[i+2]=87;}}
  x.putImageData(d,0,0);imgs.capaoDark=c;return c;
}
function drawFazInd(ctx,a,cad,T){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  // MB com martelo no canto de cima
  if(imgs.mb){ctx.save();ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=10;ctx.drawImage(imgs.mb,1782,18,103,159);ctx.restore();}
  const sh=()=>{ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=12;ctx.shadowOffsetY=3;};
  // faixas (atrás das caixas)
  const X=400;
  ctx.save();sh();
  ctx.fillStyle='#fff';rr(ctx,X,917,666,45,[0,10,0,0]);ctx.fill();
  ctx.fillStyle='#fff';rr(ctx,X,1006,1116,44,[0,10,10,0]);ctx.fill();
  ctx.fillStyle=T.cor;rr(ctx,X,961,1080,47,[0,10,10,0]);ctx.fill();
  ctx.restore();
  // caixa do lote
  ctx.save();sh();ctx.fillStyle=T.cor;rr(ctx,8,935,104,106,10);ctx.fill();ctx.restore();
  ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='19px PopM';ctx.fillText('LOTE',58,962);
  const ln=String(a.lote||'').trim().replace(/^0+(?=\d)/,'').toUpperCase(),ls=fitText(ctx,ln,'PopB',62,92);
  ctx.font=ls+'px PopB';ctx.fillText(ln,58,1022);
  // caixa branca com o logo do Capão
  // caixa branca com o logo do Capão: letras em azul, boi com os detalhes brancos originais
  ctx.save();sh();ctx.fillStyle='#fff';rr(ctx,104,913,304,150,12);ctx.fill();ctx.restore();
  ctx.strokeStyle=T.ouro;ctx.lineWidth=3;rr(ctx,105.5,914.5,301,147,11);ctx.stroke();
  if(T.desenhaLogo)T.desenhaLogo(ctx);
  else{const lg=T.logo();
  if(lg){const w=lg.width,h=lg.height,k=Math.min(272/w,122/h);ctx.drawImage(lg,256-w*k/2,988-h*k/2,w*k,h*k);}}
  ctx.textAlign='left';
  // faixa 1: tipo + animal
  ctx.fillStyle=T.cor;ctx.font='26px PopB';
  const tipo=(a.tipo||'').toUpperCase();ctx.fillText(tipo,418,950);
  const xa=tipo?418+Math.max(86,msr(ctx,tipo,'PopB',26)+28):418;ctx.fillText('ANIMAL '+a.animal,xa,950);
  if(T.regL1&&a.reg)ctx.fillText(a.reg.toUpperCase(),xa+msr(ctx,'ANIMAL '+a.animal,'PopB',26)+40,950);
  // faixa 2: dados
  const parts=[['REG:',a.reg],['NASC:',a.nasc],['iABCZ:',a.iabcz],['DECA:',a.deca],['PESO:',a.peso],['CE:',a.ce]].filter(p=>(p[1]||'').trim());
  let L=17,V=31,gap1=10,gap2=26;const W=()=>parts.reduce((t,p,i)=>t+msr(ctx,p[0],'PopM',L)+gap1+msr(ctx,p[1].toUpperCase(),'PopB',V)+(i?gap2:0),0);
  const maxW=1480-14-418;if(W()>maxW){const k=maxW/W();L*=k;V*=k;gap1*=k;gap2*=k;}
  let x=418;ctx.fillStyle='#fff';
  parts.forEach((p,i)=>{if(i)x+=gap2;ctx.font=L+'px PopM';ctx.fillText(p[0],x,995);x+=msr(ctx,p[0],'PopM',L)+gap1;
    ctx.font=V+'px PopB';ctx.fillText(p[1].toUpperCase(),x,996);x+=msr(ctx,p[1].toUpperCase(),'PopB',V);});
  // faixa 3: pai X mãe
  const pai=(a.pai||'').trim(),mae=(a.mae||'').trim();
  if(pai||mae){let fs=26;const cx=810,mw=360;
    const f=Math.min(1,mw/Math.max(1,msr(ctx,pai,'PopB',fs)),mw/Math.max(1,msr(ctx,mae,'PopB',fs)));fs*=f;
    ctx.fillStyle=T.cor;ctx.font=fs+'px PopB';
    if(pai&&mae){ctx.textAlign='right';ctx.fillText(pai,cx-34,1038);ctx.textAlign='center';ctx.font='24px PopR';ctx.fillText('X',cx,1037);ctx.textAlign='left';ctx.font=fs+'px PopB';ctx.fillText(mae,cx+40,1038);}
    else{ctx.textAlign='center';ctx.fillText(pai||mae,960,1038);ctx.textAlign='left';}
  }
}
const CFG_CAPAO_IND=Object.assign({},CFG_PO,{
  id:'gc-capao-ind',title:'Gerador de GC – GCs P.O',edTitle:'P.O · Capão de Angico',brand:'capao',
  sub:'Importe a planilha (ou digite na tabela) e baixe um GC por animal: registro, nascimento, iABCZ, DECA, peso, CE, pai e mãe',
  columns:[
    {key:'lote',label:'Lote',alias:['lote','lt'],ph:'3',w:55},
    {key:'animal',label:'Animal',alias:['animal','nanimal','numeroanimal','n'],ph:'auto',w:60},
    {key:'tipo',label:'Tipo',alias:['tipo','ind','categoria'],ph:'auto (IND., DUPLO…)',w:90},
    {key:'reg',label:'Registro',alias:['registro','reg','rg','serie'],ph:'ECA A6428',w:100},
    {key:'nasc',label:'Nasc',alias:['nasc','nascimento','datanasc','datanascimento'],ph:'10/11/2023',w:95,date:true},
    {key:'iabcz',label:'iABCZ',alias:['iabcz','iabczg','abcz'],ph:'11,19',w:60},
    {key:'deca',label:'DECA',alias:['deca'],ph:'2',w:50},
    {key:'peso',label:'Peso',alias:['peso'],ph:'768,9',w:60},
    {key:'ce',label:'CE',alias:['ce'],ph:'42',w:45},
    {key:'pai',label:'Pai',alias:['pai'],ph:'ECA A1214 (Rem Usp)',w:170},
    {key:'mae',label:'Mãe',alias:['mae','mae','matriz'],ph:'ECA 8587 (Brado S.)',w:170}],
  tpl:XLSX_CAPAO_IND,tplName:'PLANILHA_GC_PO_CAPAO_EM_BRANCO.xlsx',draw:drawCapaoInd,zip:'GCs_PO_CAPAO_DE_ANGICO.zip',
  derive(rows){
    let last='';const eff=rows.map(r=>{if((r.lote||'').trim())last=r.lote.trim();return last;});
    const data=['reg','nasc','peso','ce','iabcz','deca','pai','mae'];
    const valid=rows.map(r=>data.some(k=>(r[k]||'').trim()));
    const counts={};rows.forEach((r,i)=>{if(valid[i]){const k=norm(eff[i]);counts[k]=(counts[k]||0)+1;}});
    const seen={};
    return rows.map((r,i)=>{
      if(!valid[i])return null;
      const k=norm(eff[i]);seen[k]=(seen[k]||0)+1;
      const an=/^\d+$/.test((r.animal||'').trim())?pad2(parseInt(r.animal,10)):pad2(seen[k]);
      const q=counts[k],tipo=tipoAbrev(r.tipo,q);
      const o={lote:eff[i],loteNum:loteLabelPO(eff[i]),animal:an,qty:q,tipo};
      data.forEach(f=>o[f]=(r[f]||'').trim());return o;
    });
  },
  fname:a=>`CAPAO_LOTE_${a.loteNum}_ANIMAL_${a.animal}${a.reg?'_'+a.reg.replace(/[^A-Za-z0-9]+/g,''):''}.png`.replace(/[\\/:*?"<>|]/g,''),
  folder:a=>'LOTE_'+a.loteNum,
  localAnchor:()=>({right:1760,top:40,maxW:1000}),localCor:{fundo:'#0f2257',det:'#d9b45a'}
});
/* ===== GCs de matriz do Capão (Prenha, Com Cria, Prenha + Cria): mesmo padrão do GC P.O do Capão + caixas de dados à direita ===== */
function drawFazMatriz(ctx,a,cad,modo,T){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  if(imgs.mb){ctx.save();ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=10;ctx.drawImage(imgs.mb,1782,18,103,159);ctx.restore();}
  const sh=()=>{ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=12;ctx.shadowOffsetY=3;};
  const up=v=>String(v||'').trim().toUpperCase();
  // caixas de dados (cria escura, prenhez clara), coladas na direita e crescendo para cima a partir da base das faixas
  const caixas=[];
  if(modo!=='prenha'){const l=[['REG',a.cReg],['SEXO',a.cSexo],['iABCZ',a.cIabcz],['DECA',a.cDeca],['NASC',a.cNasc],['PAI',a.cPai]].filter(x=>(x[1]||'').trim());
    if(l.length)caixas.push({tit:'DADOS DA CRIA',l,esc:true});}
  if(modo!=='cria'){const l=[['STATUS',a.status],['PREV. PARTO',a.parto],['PAI',a.pPai||a.paiCria]].filter(x=>(x[1]||'').trim());
    if(l.length)caixas.push({tit:'DADOS DA PRENHEZ',l,esc:false});}
  const LB=18,VB=27,LH=37,BASE=1050;
  const quebra=l=>l==='PREV. PARTO'; // como na MB: rótulo numa linha e as datas na linha de baixo
  caixas.forEach(c=>{let mw=msr(ctx,c.tit,'PopBI',24);c.l.forEach(([l,v])=>{mw=Math.max(mw,quebra(l)?msr(ctx,up(v),'PopB',VB):msr(ctx,l+': ','PopM',LB)+msr(ctx,up(v),'PopB',VB));});
    c.w=Math.min(Math.max(300,mw+44),400);c.h=58+c.l.reduce((t,x)=>t+(quebra(x[0])?LH*1.75:LH),0);});
  let xr=1904;for(let i=caixas.length-1;i>=0;i--){caixas[i].x=xr-caixas[i].w;xr=caixas[i].x-8;}
  const barR=caixas.length?caixas[0].x-10:1516;
  // faixas
  const X=400,r1=Math.min(1066,barR-90),r2=barR-36,r3=barR;
  ctx.save();sh();
  ctx.fillStyle='#fff';rr(ctx,X,917,r1-X,45,[0,10,0,0]);ctx.fill();
  ctx.fillStyle='#fff';rr(ctx,X,1006,r3-X,44,[0,10,10,0]);ctx.fill();
  ctx.fillStyle=T.cor;rr(ctx,X,961,r2-X,47,[0,10,10,0]);ctx.fill();
  ctx.restore();
  // caixas de dados
  caixas.forEach(c=>{const top=BASE-c.h;
    ctx.save();sh();ctx.fillStyle=c.esc?T.cor:'#fff';rr(ctx,c.x,top,c.w,c.h,[14,14,14,14]);ctx.fill();ctx.restore();
    if(!c.esc){ctx.strokeStyle=T.ouro;ctx.lineWidth=3;rr(ctx,c.x+1.5,top+1.5,c.w-3,c.h-3,13);ctx.stroke();}
    ctx.fillStyle=c.esc?T.ouro:T.tit2;ctx.font='24px PopBI';ctx.fillText(c.tit,c.x+22,top+38);
    let y=top+38;
    c.l.forEach(([l,v])=>{const lab=l+':',V=up(v);
      if(quebra(l)){y+=LH;ctx.fillStyle=c.esc?T.lab1:T.lab2;ctx.font=LB+'px PopM';ctx.fillText(lab,c.x+22,y-4);
        y+=LH*.75;const vs=fitText(ctx,V,'PopB',VB,c.w-44);ctx.fillStyle=c.esc?'#fff':T.cor;ctx.font=vs+'px PopB';ctx.fillText(V,c.x+22,y+4);return;}
      y+=LH;ctx.fillStyle=c.esc?T.lab1:T.lab2;ctx.font=LB+'px PopM';ctx.fillText(lab+' ',c.x+22,y+2);
      const lw=msr(ctx,lab+' ','PopM',LB),vs=fitText(ctx,V,'PopB',VB,c.w-44-lw);
      ctx.fillStyle=c.esc?'#fff':T.cor;ctx.font=vs+'px PopB';ctx.fillText(V,c.x+22+lw,y+2);});
  });
  // caixa do lote
  ctx.save();sh();ctx.fillStyle=T.cor;rr(ctx,8,935,104,106,10);ctx.fill();ctx.restore();
  ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='19px PopM';ctx.fillText('LOTE',58,962);
  const ln=String(a.lote||'').trim().replace(/^0+(?=\d)/,'').toUpperCase(),ls=fitText(ctx,ln,'PopB',62,92);
  ctx.font=ls+'px PopB';ctx.fillText(ln,58,1022);
  // logo do Capão
  ctx.save();sh();ctx.fillStyle='#fff';rr(ctx,104,913,304,150,12);ctx.fill();ctx.restore();
  ctx.strokeStyle=T.ouro;ctx.lineWidth=3;rr(ctx,105.5,914.5,301,147,11);ctx.stroke();
  if(T.desenhaLogo)T.desenhaLogo(ctx);
  else{const lg=T.logo();
  if(lg){const w=lg.width,h=lg.height,k=Math.min(272/w,122/h);ctx.drawImage(lg,256-w*k/2,988-h*k/2,w*k,h*k);}}
  ctx.textAlign='left';
  // faixa 1: nome + tipo/animal
  const nome=up(a.nome),tipo=tipoAbrev(a.tipo,a.qty),info=tipo+'  ·  ANIMAL '+a.animal;
  let x=418;ctx.fillStyle=T.cor;
  const iw=msr(ctx,info,'PopM',20),room=r1-418-16-(nome?iw+26:0);
  if(nome){const ns=fitText(ctx,nome,'PopB',28,room);ctx.font=ns+'px PopB';ctx.fillText(nome,x,950);x+=msr(ctx,nome,'PopB',ns)+26;
    ctx.font='20px PopM';ctx.fillText(info,x,949);}
  else{ctx.font='26px PopB';ctx.fillText(tipo,x,950);ctx.fillText('ANIMAL '+a.animal,x+Math.max(86,msr(ctx,tipo,'PopB',26)+28),950);}
  // faixa 2: dados da matriz
  const parts=[['REG:',a.reg],['NASC:',a.nasc],['iABCZ:',a.iabcz],['DECA:',a.deca],['PESO:',a.peso]].filter(p=>(p[1]||'').trim());
  let L=17,V=31,g1=10,g2=26;const W=()=>parts.reduce((t,p,i)=>t+msr(ctx,p[0],'PopM',L)+g1+msr(ctx,up(p[1]),'PopB',V)+(i?g2:0),0);
  const maxW=r2-14-418;if(W()>maxW){const k=maxW/W();L*=k;V*=k;g1*=k;g2*=k;}
  x=418;ctx.fillStyle='#fff';
  parts.forEach((p,i)=>{if(i)x+=g2;ctx.font=L+'px PopM';ctx.fillText(p[0],x,995);x+=msr(ctx,p[0],'PopM',L)+g1;
    ctx.font=V+'px PopB';ctx.fillText(up(p[1]),x,996);x+=msr(ctx,up(p[1]),'PopB',V);});
  // faixa 3: pai X avô materno
  const pai=(a.pai||'').trim(),avo=(a.avo||a.mae||'').trim();
  if(pai||avo){const cx=(X+r3)/2,mw=(r3-X)/2-60;let fs=26;
    fs*=Math.min(1,mw/Math.max(1,msr(ctx,pai,'PopB',26)),mw/Math.max(1,msr(ctx,avo,'PopB',26)));
    ctx.fillStyle=T.cor;ctx.font=fs+'px PopB';
    if(pai&&avo){ctx.textAlign='right';ctx.fillText(pai,cx-34,1038);ctx.textAlign='center';ctx.font='24px PopR';ctx.fillText('X',cx,1037);ctx.textAlign='left';ctx.font=fs+'px PopB';ctx.fillText(avo,cx+40,1038);}
    else{ctx.textAlign='center';ctx.fillText(pai||avo,cx,1038);ctx.textAlign='left';}
  }
}
function logoEscuro(img,cor,poupa){ // letras claras do logo viram a cor da fazenda (para a caixa branca)
  if(!img)return null;const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
  const x=c.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,c.width,c.height),p=d.data,W=c.width;
  for(let i=0;i<p.length;i+=4){const r=p[i],g=p[i+1],b=p[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);
    if(poupa&&poupa((i/4)%W,Math.floor(i/4/W),W,c.height))continue;
    if(mn>110&&mx-mn<45){p[i]=cor[0];p[i+1]=cor[1];p[i+2]=cor[2];}}
  x.putImageData(d,0,0);return c;
}
const TEMA_CAPAO={cor:'#0f2257',ouro:'#d9b45a',tit2:'#b08a2e',lab1:'#dfe6f7',lab2:'#4a5a85',logo:capaoEscuro};
const TEMA_AURORA={cor:'#5a0702',ouro:'#e3c9b1',tit2:'#8a2a1e',lab1:'#f1ddd2',lab2:'#7a4a42',regL1:true,
  logo:()=>imgs.auroraDark||(imgs.auroraDark=logoLiso(imgs.aurora,[90,7,2]))};
function logoLiso(img,cor){ // letras (claras e listradas) numa cor só, sem a sombra escura do logo original
  if(!img)return null;const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
  const x=c.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,c.width,c.height),p=d.data;
  for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;const mx=Math.max(p[i],p[i+1],p[i+2]);
    if(mx>95){p[i]=cor[0];p[i+1]=cor[1];p[i+2]=cor[2];}else p[i+3]=0;}
  x.putImageData(d,0,0);return c;
}
const TEMA_SESMARIAS={cor:'#1f2b66',ouro:'#d2ac6d',tit2:'#a8803f',lab1:'#dfe3f5',lab2:'#4a5585',
  logo:()=>imgs.sesmariasDark||(imgs.sesmariasDark=logoEscuro(imgs.sesmarias,[31,43,102])),
  desenhaLogo(ctx){ // logo vertical vira horizontal: emblema do M à esquerda e o nome ao lado
    const im=imgs.sesmarias;
    if(im){const w=im.naturalWidth,h=Math.round(im.naturalHeight*252/282),k=120/h;
      ctx.save();ctx.shadowColor='rgba(31,43,102,.25)';ctx.shadowBlur=4;ctx.drawImage(im,0,0,w,h,124,928,w*k,h*k);ctx.restore();
      const x0=124+w*k+14;ctx.textAlign='left';ctx.fillStyle='#1f2b66';
      ctx.font='26px PopM';ctx.fillText('Nelore',x0,975);
      const ss=fitText(ctx,'Sesmarias','PopB',42,392-x0);ctx.font=ss+'px PopB';ctx.fillText('Sesmarias',x0-2,1018);
      ctx.fillStyle='#d2ac6d';ctx.fillRect(x0,1028,Math.min(392-x0,msr(ctx,'Sesmarias','PopB',ss)),3);}
  }};
function drawCapaoInd(ctx,a,cad){drawFazInd(ctx,a,cad,TEMA_CAPAO);}
function drawCapaoMatriz(ctx,a,cad,modo){drawFazMatriz(ctx,a,cad,modo,TEMA_CAPAO);}
const capaoMatriz=(base,modo,id,titulo,ed,zip)=>Object.assign({},base,{id,title:'Gerador de GC – '+titulo,edTitle:ed,brand:'capao',
  draw:(ctx,a,cad)=>drawCapaoMatriz(ctx,a,cad,modo),zip,
  fname:a=>'CAPAO_'+base.fname(a),
  localAnchor:()=>({right:1760,top:40,maxW:1000}),localCor:{fundo:'#0f2257',det:'#d9b45a'}});
const CFG_CAPAO_PRENHA=capaoMatriz(CFG_PRENHA,'prenha','gc-capao-prenha','Matriz Prenha','Matriz Prenha · Capão','GCs_MATRIZ_PRENHA_CAPAO.zip');
const CFG_CAPAO_CRIA=capaoMatriz(CFG_CRIA,'cria','gc-capao-cria','Matriz com Cria','Matriz com Cria · Capão','GCs_MATRIZ_CRIA_CAPAO.zip');
const CFG_CAPAO_PC=capaoMatriz(CFG_PC,'pc','gc-capao-pc','Matriz Prenha e Cria','Matriz Prenha e Cria · Capão','GCs_MATRIZ_PRENHA_E_CRIA_CAPAO.zip');
/* ===== Nelore Aurora: os mesmos 4 modelos do Capão, na identidade da Aurora (vinho + creme) ===== */
const CFG_AURORA_IND=Object.assign({},CFG_CAPAO_IND,{id:'gc-aurora-ind',edTitle:'P.O · Nelore Aurora',brand:'aurora',
  draw:(ctx,a,cad)=>drawFazInd(ctx,a,cad,TEMA_AURORA),zip:'GCs_PO_NELORE_AURORA.zip',
  fname:a=>CFG_CAPAO_IND.fname(a).replace(/^CAPAO_/,'AURORA_'),localCor:{fundo:'#5a0702',det:'#e3c9b1'}});
const auroraMatriz=(base,modo,id,titulo,ed,zip)=>Object.assign({},base,{id,title:'Gerador de GC – '+titulo,edTitle:ed,brand:'aurora',
  draw:(ctx,a,cad)=>drawFazMatriz(ctx,a,cad,modo,TEMA_AURORA),zip,
  fname:a=>'AURORA_'+base.fname(a),
  localAnchor:()=>({right:1760,top:40,maxW:1000}),localCor:{fundo:'#5a0702',det:'#e3c9b1'}});
const CFG_AURORA_PRENHA=auroraMatriz(CFG_PRENHA,'prenha','gc-aurora-prenha','Matriz Prenha','Matriz Prenha · Aurora','GCs_MATRIZ_PRENHA_AURORA.zip');
const CFG_AURORA_CRIA=auroraMatriz(CFG_CRIA,'cria','gc-aurora-cria','Matriz com Cria','Matriz com Cria · Aurora','GCs_MATRIZ_CRIA_AURORA.zip');
const CFG_AURORA_PC=auroraMatriz(CFG_PC,'pc','gc-aurora-pc','Matriz Prenha e Cria','Matriz Prenha e Cria · Aurora','GCs_MATRIZ_PRENHA_E_CRIA_AURORA.zip');
/* ===== Nelore Sesmarias: os mesmos 4 modelos, na identidade da Sesmarias (azul royal + dourado) ===== */
const CFG_SESMARIAS_IND=Object.assign({},CFG_CAPAO_IND,{id:'gc-sesmarias-ind',edTitle:'P.O · Nelore Sesmarias',brand:'sesmarias',
  draw:(ctx,a,cad)=>drawFazInd(ctx,a,cad,TEMA_SESMARIAS),zip:'GCs_PO_NELORE_SESMARIAS.zip',
  fname:a=>CFG_CAPAO_IND.fname(a).replace(/^CAPAO_/,'SESMARIAS_'),localCor:{fundo:'#1f2b66',det:'#d2ac6d'}});
const sesmariasMatriz=(base,modo,id,titulo,ed,zip)=>Object.assign({},base,{id,title:'Gerador de GC – '+titulo,edTitle:ed,brand:'sesmarias',
  draw:(ctx,a,cad)=>drawFazMatriz(ctx,a,cad,modo,TEMA_SESMARIAS),zip,
  fname:a=>'SESMARIAS_'+base.fname(a),
  localAnchor:()=>({right:1760,top:40,maxW:1000}),localCor:{fundo:'#1f2b66',det:'#d2ac6d'}});
const CFG_SESMARIAS_PRENHA=sesmariasMatriz(CFG_PRENHA,'prenha','gc-sesmarias-prenha','Matriz Prenha','Matriz Prenha · Sesmarias','GCs_MATRIZ_PRENHA_SESMARIAS.zip');
const CFG_SESMARIAS_CRIA=sesmariasMatriz(CFG_CRIA,'cria','gc-sesmarias-cria','Matriz com Cria','Matriz com Cria · Sesmarias','GCs_MATRIZ_CRIA_SESMARIAS.zip');
const CFG_SESMARIAS_PC=sesmariasMatriz(CFG_PC,'pc','gc-sesmarias-pc','Matriz Prenha e Cria','Matriz Prenha e Cria · Sesmarias','GCs_MATRIZ_PRENHA_E_CRIA_SESMARIAS.zip');
/* GCs P.O da aba APAE: mesmo visual do P.O do Capão, com o logo da MB no lugar do logo do Capão */
function drawApaePO(ctx,a,cad){
  const cap=imgs.capao;imgs.capao=null;
  try{drawCapaoPO(ctx,a,cad);}finally{imgs.capao=cap;}
  if(a&&imgs.mb)ctx.drawImage(imgs.mb,83,827,129,200);
}
/* GCs Tropa da aba APAE: faixa no estilo do Capão, logos da MB nas laterais, texto escrito por inteiro */
function drawApaeTropa(ctx,a,cad){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';
  if(!a)return;
  const N='#13398a',D='#001136',L='#ACC500',LL='#c4dc1a';
  if(imgs.canal)ctx.drawImage(imgs.canal,12,9,370,132);
  if(imgs.mb){ctx.drawImage(imgs.mb,125,753,161,249);ctx.drawImage(imgs.mb,1636,753,161,249);}
  const X=339,W=1243,Y=883,H=102,cx=960;
  if(cad){const sz=fitText(ctx,cad,'PopB',cal.pill,1150),pw=msr(ctx,cad,'PopB',sz)+40;
    ctx.fillStyle=L;rr(ctx,cx-pw/2,813,pw,100,45);ctx.fill();
    ctx.fillStyle=D;ctx.font=sz+'px PopB';ctx.textAlign='center';ctx.fillText(cad,cx,863);}
  ctx.save();ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=18;ctx.shadowOffsetY=5;
  const g=ctx.createLinearGradient(X,0,X+W,0);g.addColorStop(0,N);g.addColorStop(1,D);ctx.fillStyle=g;rr(ctx,X,Y,W,H,25);ctx.fill();ctx.restore();
  ctx.save();rr(ctx,X,Y,W,H,25);ctx.clip();ctx.fillStyle=L;ctx.fillRect(X,Y,W,6);ctx.restore();
  const t=String(a.texto||'').trim(),m=t.match(/^(LOTE\s*[^\s-–]+)(.*)$/i),p1=m?m[1]:'',p2=m?m[2]:t;
  let fs=cal.corte;const tw=()=>(p1?msr(ctx,p1,'PopB',fs):0)+msr(ctx,p2,'PopM',fs);if(tw()>1160)fs*=1160/tw();
  let x=cx-tw()/2;ctx.textAlign='left';
  if(p1){ctx.fillStyle=LL;ctx.font=fs+'px PopB';ctx.fillText(p1,x,940);x+=msr(ctx,p1,'PopB',fs);}
  ctx.fillStyle='#fff';ctx.font=fs+'px PopM';ctx.fillText(p2,x,940);
}
const CFG_APAE_GERAL=Object.assign({},CFG_APAE_TXT,{
  id:'gc-apae-geral',title:'Gerador de GC – GCs Geral',edTitle:'Geral · APAE',
  sub:'Escreva o texto inteiro de cada GC (ex.: “LOTE 02 - MACHO PIQUIRA - 8 ANOS”). Se começar com “LOTE”, essa parte sai em verde',
  columns:[{key:'texto',label:'Texto',alias:['texto','textolivre','descricao','gc','linha','linha1'],ph:'LOTE 02 - MACHO PIQUIRA - 8 ANOS',w:640}],
  required:[],draw:drawApaeTropa,
  derive(rows){return rows.map(r=>{const texto=(r.texto||'').trim();return texto?{texto,item:texto,loteTxt:''}:null;});},
  info:a=>esc(a.texto),
  fname:a=>('GC-'+a.texto).normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90)+'.png',
  tpl:XLSX_APAE_GERAL,tplName:'PLANILHA_GC_GERAL_APAE_EM_BRANCO.xlsx',zip:'GCs_GERAL_APAE.zip'
});
/* GC Geral da MB: texto inteiro escrito à mão, no visual do GC de Corte da MB */
const CFG_GERAL_MB=Object.assign({},CFG_APAE_GERAL,{id:'gc-geral',title:'Gerador de GC – Geral',edTitle:'Geral',brand:'',
  sub:'Escreva o texto inteiro de cada GC (ex.: “LOTE 02 - MACHO PIQUIRA - 8 ANOS”), no mesmo visual do GC de Corte',
  draw:(ctx,a,cad)=>drawCorte(ctx,a&&{text:a.texto},cad),tplName:'PLANILHA_GC_GERAL_EM_BRANCO.xlsx',zip:'GCs_GERAL.zip'});
/* GCs Tropa da aba APAE: funciona igual ao Tropa da MB (lote, qtd, sexo, categoria, pelagem, idade) */
const CFG_APAE_TROPA=Object.assign({},CFG_TROPA,{id:'gc-apae-tropa',title:'Gerador de GC – GCs Tropa',edTitle:'Tropa · APAE',brand:'apae',
  draw:(ctx,a,cad)=>drawApaeTropa(ctx,a&&{texto:a.text},cad),zip:'GCs_TROPA_APAE.zip',localCor:{fundo:'#001136',det:'#ACC500'}});
const CFG_APAE_PO=Object.assign({},CFG_CAPAO_PO,{id:'gc-apae-po',title:'Gerador de GC – GCs P.O',edTitle:'P.O · APAE',
  sub:'Importe a planilha (ou digite na tabela) e baixe um GC por animal: registro, nascimento, peso, CE, iABCZ, DECA, pai e avô materno',
  draw:drawApaePO,brand:'apae',zip:'GCs_PO_APAE.zip'});
CFG_PRENHA.localAnchor=CFG_CRIA.localAnchor=CFG_PC.localAnchor=()=>({right:1701,top:60,maxW:1100});
/* ===== Matrizes da APAE: mesmos modelos da MB, nas cores do GC P.O da APAE (azul-marinho + verde-limão) ===== */
function drawApaePrenha(ctx,a,cad){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  if(imgs.canal)ctx.drawImage(imgs.canal,55,38,370,132);
  if(imgs.mb)ctx.drawImage(imgs.mb,1731,38,129,200);
  if(cad){
    const sz=fitText(ctx,cad,'PopB',cal.pp,860);
    const pw=msr(ctx,cad,'PopB',sz)+80;
    ctx.fillStyle='#ACC500';rr(ctx,708.5-pw/2,770,pw,100,50);ctx.fill();
    ctx.fillStyle='#001136';ctx.font=sz+'px PopB';ctx.textAlign='center';ctx.fillText(cad,708.5,813);ctx.textAlign='left';
  }
  const hasBox=!!(a.status||a.parto||a.paiCria);
  { // faixa igual à do GC P.O da APAE: degradê azul → azul-escuro com filete verde-limão em cima
    const fw=hasBox?1252:1587,g=ctx.createLinearGradient(0,0,fw,0);g.addColorStop(0,'#13398a');g.addColorStop(1,'#001136');ctx.fillStyle=g;
    if(hasBox)ctx.fillRect(0,833,1252,142);else{rr(ctx,0,833,1587,142,[0,28,28,0]);ctx.fill();}
    ctx.save();if(hasBox){ctx.beginPath();ctx.rect(0,833,1252,142);}else rr(ctx,0,833,1587,142,[0,28,28,0]);ctx.clip();ctx.fillStyle='#ACC500';ctx.fillRect(0,833,fw,6);ctx.restore();}
  /* caixa DADOS DA PRENHEZ */
  if(hasBox){
    ctx.fillStyle='#001136';rr(ctx,1251,757,336,218,[28,28,28,0]);ctx.fill();
    ctx.fillStyle='#ACC500';ctx.font=cal.pbt+'px PopBI';ctx.fillText('DADOS DA PRENHEZ',1275,800);
    ctx.fillStyle='#fff';
    if(a.status){
      ctx.font=cal.psl+'px PopLI';ctx.fillText('STATUS:',1276,839);
      const v=a.status.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.psv,1572-1354);
      ctx.font=s2+'px PopBI';ctx.fillText(v,1354,842);
    }
    if(a.parto){
      ctx.font=cal.ppl+'px PopLI';ctx.fillText('PREV. PARTO:',1277,879);
      const v=a.parto.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.ppd,292);
      ctx.font=s2+'px PopBI';ctx.fillText(v,1277,915);
    }
    if(a.paiCria){
      ctx.font=cal.pal+'px PopLI';ctx.fillText('PAI:',1276,953);
      const v=a.paiCria.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.pav,1572-1315);
      ctx.font=s2+'px PopBI';ctx.fillText(v,1315,956);
    }
  }
  /* iABCZ / DECA */
  const box=[];if(a.iabcz)box.push(['iABCZ',a.iabcz]);if(a.deca)box.push(['DECA',a.deca]);
  let boxX0=null;
  if(box.length){
    const cw=box.map(b=>Math.max(msr(ctx,b[0],'PopBI',cal.ph)+22,msr(ctx,b[1],'PopBI',cal.pv)+31,70));
    const W=cw.reduce((x,y)=>x+y,0)+17,edge=hasBox?1242:1578;boxX0=edge-W;
    ctx.fillStyle='#001136';ctx.fillRect(boxX0,845,W,33);
    ctx.fillStyle='#eef3fa';ctx.fillRect(boxX0,878,W,29);
    let x=boxX0;
    box.forEach((b,i)=>{
      ctx.textAlign='left';ctx.fillStyle='#fff';ctx.font=cal.ph+'px PopBI';ctx.fillText(b[0],x+11,868);
      ctx.textAlign='right';ctx.fillStyle='#001136';ctx.font=cal.pv+'px PopBI';ctx.fillText(b[1],x+cw[i]-22,901);
      x+=cw[i];
    });
    ctx.textAlign='left';
  }
  /* textos da barra */
  const maxRight=boxX0!==null?boxX0-20:(hasBox?1230:1560);
  const has1=a.nome||a.reg||a.nasc||a.peso,has2=a.pai||a.mae;
  const dy=(!has2)?20:(!has1?-10:0);
  let x1=263;
  if(a.nome){
    const nm=a.nome.toUpperCase(),s2=fitText(ctx,nm,'PopBI',cal.pn,430);
    ctx.fillStyle='#fff';ctx.font=s2+'px PopBI';ctx.fillText(nm,262,878+dy);
    x1=262+msr(ctx,nm,'PopBI',s2)+34;
  }
  const lv=(l,v)=>({parts:[[l+': ','PopBI',1.03],[v,'PopLI']]});
  const it1=[];
  if(a.reg)it1.push(lv('REG',a.reg.toUpperCase()));
  if(a.nasc)it1.push(lv('NASC',a.nasc));
  if(a.peso)it1.push(lv('PESO',a.peso));
  if(it1.length)drawRow(ctx,it1,x1,875+dy,cal.pr1,22,maxRight);
  if(a.animal){ctx.fillStyle='#fff';ctx.font=cal.pa+'px PopBI';ctx.fillText('ANIMAL '+a.animal,262,904+dy);}
  const it2=[];
  if(a.pai)it2.push({parts:[[a.pai.toUpperCase(),'PopBI']],gap:23});
  if(a.pai&&a.mae)it2.push({parts:[['X','PopLI']],gap:22});
  if(a.mae)it2.push({parts:[[a.mae.toUpperCase(),'PopBI']]});
  if(it2.length)drawRow(ctx,it2,262,946+dy,cal.pr2,26,maxRight);
  /* círculo do lote */
  ctx.fillStyle='#001136';ctx.beginPath();ctx.arc(142.5,904,97,0,7);ctx.fill();
  const gr=ctx.createLinearGradient(0,807,0,885);gr.addColorStop(0,'#ACC500');gr.addColorStop(1,'#ACC500');
  ctx.strokeStyle=gr;ctx.lineWidth=6;ctx.beginPath();ctx.arc(142.5,904,95,0,7);ctx.stroke();
  ctx.textAlign='center';
  ctx.fillStyle='#d5e0f0';ctx.font=cal.plote+'px PopB';ctx.fillText('LOTE',142.5,862);
  const ns=fitText(ctx,a.loteNum,'PopB',cal.pnum,150);
  ctx.fillStyle='#eef3fa';ctx.font=ns+'px PopB';ctx.fillText(a.loteNum,143,941);
  ctx.fillStyle='#ACC500';rr(ctx,45.5,948,196,26,6);ctx.fill();
  const nm2=NOMES_M[a.qty]||(a.qty+' ANIMAIS'),bs=fitText(ctx,nm2,'PopB',cal.pbadge,128);
  ctx.fillStyle='#001136';ctx.font=bs+'px PopB';ctx.fillText(nm2,142.5,969);
  ctx.textAlign='left';
}
function drawApaeCria(ctx,a,cad){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  if(imgs.canal)ctx.drawImage(imgs.canal,55,38,370,132);
  if(imgs.mb)ctx.drawImage(imgs.mb,1731,38,129,200);
  if(cad){
    const sz=fitText(ctx,cad,'PopB',cal.pp,860);
    const pw=msr(ctx,cad,'PopB',sz)+80;
    ctx.fillStyle='#ACC500';rr(ctx,708.5-pw/2,770,pw,100,50);ctx.fill();
    ctx.fillStyle='#001136';ctx.font=sz+'px PopB';ctx.textAlign='center';ctx.fillText(cad,708.5,813);ctx.textAlign='left';
  }
  const cr=[['REG',a.cReg],['SEXO',a.cSexo],['iABCZ',a.cIabcz],['DECA',a.cDeca],['NASC',a.cNasc],['PAI',a.cPai]].filter(x=>x[1]);
  const hasBox=cr.length>0;
  { // faixa igual à do GC P.O da APAE: degradê azul → azul-escuro com filete verde-limão em cima
    const fw=hasBox?1252:1587,g=ctx.createLinearGradient(0,0,fw,0);g.addColorStop(0,'#13398a');g.addColorStop(1,'#001136');ctx.fillStyle=g;
    if(hasBox)ctx.fillRect(0,833,1252,142);else{rr(ctx,0,833,1587,142,[0,28,28,0]);ctx.fill();}
    ctx.save();if(hasBox){ctx.beginPath();ctx.rect(0,833,1252,142);}else rr(ctx,0,833,1587,142,[0,28,28,0]);ctx.clip();ctx.fillStyle='#ACC500';ctx.fillRect(0,833,fw,6);ctx.restore();}
  /* caixa DADOS DA CRIA */
  if(hasBox){
    const n=cr.length,top=975-(98+(n-1)*35.4);
    let mr=0;
    const items=cr.map(([l,v])=>{
      const V=String(v).toUpperCase();
      ctx.font=cal.cl+'px PopLI';const lw=ctx.measureText(l+':').width;
      ctx.font=cal.cv+'px PopBI';const vw=ctx.measureText(V).width;
      mr=Math.max(mr,25+lw+4+vw);return [l,V,lw];
    });
    const W=Math.min(Math.max(303,mr+42),440);
    ctx.fillStyle='#001136';rr(ctx,1251,top,W,975-top,[28,28,28,0]);ctx.fill();
    ctx.fillStyle='#ACC500';ctx.font=cal.ct+'px PopBI';ctx.fillText('DADOS DA CRIA',1276,top+42);
    ctx.fillStyle='#fff';
    items.forEach(([l,V,lw],i2)=>{
      const y=top+85+i2*35.4;
      ctx.font=cal.cl+'px PopLI';ctx.fillText(l+':',1276,y);
      const vs=fitText(ctx,V,'PopBI',cal.cv,W-25-lw-4-24);
      ctx.font=vs+'px PopBI';ctx.fillText(V,1276+lw+4,y);
    });
  }
  /* iABCZ / DECA */
  const box=[];if(a.iabcz)box.push(['iABCZ',a.iabcz]);if(a.deca)box.push(['DECA',a.deca]);
  let boxX0=null;
  if(box.length){
    const cw=box.map(b=>Math.max(msr(ctx,b[0],'PopBI',cal.ph)+22,msr(ctx,b[1],'PopBI',cal.pv)+31,70));
    const W=cw.reduce((x,y)=>x+y,0)+17,edge=hasBox?1242:1578;boxX0=edge-W;
    ctx.fillStyle='#001136';ctx.fillRect(boxX0,845,W,33);
    ctx.fillStyle='#eef3fa';ctx.fillRect(boxX0,878,W,29);
    let x=boxX0;
    box.forEach((b,i)=>{
      ctx.textAlign='left';ctx.fillStyle='#fff';ctx.font=cal.ph+'px PopBI';ctx.fillText(b[0],x+11,868);
      ctx.textAlign='right';ctx.fillStyle='#001136';ctx.font=cal.pv+'px PopBI';ctx.fillText(b[1],x+cw[i]-22,901);
      x+=cw[i];
    });
    ctx.textAlign='left';
  }
  /* textos da barra */
  const maxRight=boxX0!==null?boxX0-20:(hasBox?1230:1560);
  const has1=a.nome||a.reg||a.nasc||a.peso,has2=a.pai||a.avo;
  const dy=(!has2)?20:(!has1?-10:0);
  let x1=263;
  if(a.nome){
    const nm=a.nome.toUpperCase(),s2=fitText(ctx,nm,'PopBI',cal.pn,430);
    ctx.fillStyle='#fff';ctx.font=s2+'px PopBI';ctx.fillText(nm,262,878+dy);
    x1=262+msr(ctx,nm,'PopBI',s2)+34;
  }
  const lv=(l,v)=>({parts:[[l+': ','PopBI',1.03],[v,'PopLI']]});
  const it1=[];
  if(a.reg)it1.push(lv('REG',a.reg.toUpperCase()));
  if(a.nasc)it1.push(lv('NASC',a.nasc));
  if(a.peso)it1.push(lv('PESO',a.peso));
  if(it1.length)drawRow(ctx,it1,x1,875+dy,cal.pr1,22,maxRight);
  if(a.animal){ctx.fillStyle='#fff';ctx.font=cal.pa+'px PopBI';ctx.fillText('ANIMAL '+a.animal,262,904+dy);}
  const it2=[];
  if(a.pai)it2.push({parts:[[a.pai.toUpperCase(),'PopBI']],gap:23});
  if(a.pai&&a.avo)it2.push({parts:[['X','PopLI']],gap:22});
  if(a.avo)it2.push({parts:[[a.avo.toUpperCase(),'PopBI']]});
  if(it2.length)drawRow(ctx,it2,262,946+dy,cal.pr2,26,maxRight);
  /* círculo do lote */
  ctx.fillStyle='#001136';ctx.beginPath();ctx.arc(142.5,904,97,0,7);ctx.fill();
  const gr=ctx.createLinearGradient(0,807,0,885);gr.addColorStop(0,'#ACC500');gr.addColorStop(1,'#ACC500');
  ctx.strokeStyle=gr;ctx.lineWidth=6;ctx.beginPath();ctx.arc(142.5,904,95,0,7);ctx.stroke();
  ctx.textAlign='center';
  ctx.fillStyle='#d5e0f0';ctx.font=cal.plote+'px PopB';ctx.fillText('LOTE',142.5,862);
  const ns=fitText(ctx,a.loteNum,'PopB',cal.pnum,150);
  ctx.fillStyle='#eef3fa';ctx.font=ns+'px PopB';ctx.fillText(a.loteNum,143,941);
  ctx.fillStyle='#ACC500';rr(ctx,45.5,948,196,26,6);ctx.fill();
  const nm2=NOMES_M[a.qty]||(a.qty+' ANIMAIS'),bs=fitText(ctx,nm2,'PopB',cal.pbadge,128);
  ctx.fillStyle='#001136';ctx.font=bs+'px PopB';ctx.fillText(nm2,142.5,969);
  ctx.textAlign='left';
}
function drawApaePreCria(ctx,a,cad){
  ctx.clearRect(0,0,1920,1080);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  if(!a)return;
  if(imgs.canal)ctx.drawImage(imgs.canal,55,38,370,132);
  if(imgs.mb)ctx.drawImage(imgs.mb,1731,38,129,200);
  if(cad){
    const sz=fitText(ctx,cad,'PopB',cal.pp,860);
    const pw=msr(ctx,cad,'PopB',sz)+80;
    ctx.fillStyle='#ACC500';rr(ctx,708.5-pw/2,770,pw,100,50);ctx.fill();
    ctx.fillStyle='#001136';ctx.font=sz+'px PopB';ctx.textAlign='center';ctx.fillText(cad,708.5,813);ctx.textAlign='left';
  }
  const cr=[['REG',a.cReg],['SEXO',a.cSexo],['iABCZ',a.cIabcz],['DECA',a.cDeca],['NASC',a.cNasc],['PAI',a.cPai]].filter(x=>x[1]);
  const hasCria=cr.length>0,hasPren=!!(a.status||a.parto||a.pPai),hasBox=hasCria||hasPren;
  { // faixa igual à do GC P.O da APAE: degradê azul → azul-escuro com filete verde-limão em cima
    const fw=hasBox?1252:1587,g=ctx.createLinearGradient(0,0,fw,0);g.addColorStop(0,'#13398a');g.addColorStop(1,'#001136');ctx.fillStyle=g;
    if(hasBox)ctx.fillRect(0,833,1252,142);else{rr(ctx,0,833,1587,142,[0,28,28,0]);ctx.fill();}
    ctx.save();if(hasBox){ctx.beginPath();ctx.rect(0,833,1252,142);}else rr(ctx,0,833,1587,142,[0,28,28,0]);ctx.clip();ctx.fillStyle='#ACC500';ctx.fillRect(0,833,fw,6);ctx.restore();}
  /* caixas DADOS DA CRIA (escura) + DADOS DA PRENHEZ (clara) */
  if(hasBox){
    const n=cr.length;let Hc=0,Wd=0,items=[];
    if(hasCria){
      Hc=98+(n-1)*35.4;let mr=0;
      items=cr.map(([l,v])=>{
        const V=String(v).toUpperCase();
        ctx.font=cal.cl+'px PopLI';const lw=ctx.measureText(l+':').width;
        ctx.font=cal.cv+'px PopBI';const vw=ctx.measureText(V).width;
        mr=Math.max(mr,25+lw+4+vw);return [l,V,lw];
      });
      Wd=Math.min(Math.max(302,mr+42),420);
    }
    let Hp=0;
    if(hasPren){let y=45;if(a.status)y+=52;if(a.parto)y+=86;if(a.pPai)y+=52;Hp=y+40;}
    const H=Math.max(Hc,Hp),top=975-H;
    if(hasCria){
      ctx.fillStyle='#001136';rr(ctx,1251,top,Wd,975-top,[28,28,28,0]);ctx.fill();
      ctx.fillStyle='#ACC500';ctx.font=cal.ct+'px PopBI';ctx.fillText('DADOS DA CRIA',1276,top+42);
      ctx.fillStyle='#fff';
      items.forEach(([l,V,lw],i2)=>{
        const y=top+85+i2*35.4;
        ctx.font=cal.cl+'px PopLI';ctx.fillText(l+':',1276,y);
        const vs=fitText(ctx,V,'PopBI',cal.cv,Wd-25-lw-4-24);
        ctx.font=vs+'px PopBI';ctx.fillText(V,1276+lw+4,y);
      });
    }
    if(hasPren){
      const cx=hasCria?1251+Wd-1.5:1251,tx=cx+26,Wc=350;
      ctx.save();ctx.shadowColor='rgba(0,0,0,0.12)';ctx.shadowBlur=3;ctx.shadowOffsetY=0;
      ctx.fillStyle='#eef3fa';rr(ctx,cx,top,Wc,975-top,hasCria?[28,28,28,28]:[28,28,28,0]);ctx.fill();ctx.restore();
      let y=top+45;
      ctx.fillStyle='#13398a';ctx.font=cal.pbt+'px PopBI';ctx.fillText('DADOS DA PRENHEZ',tx,y);
      const room=cx+Wc-24-tx;
      if(a.status){
        y+=52;ctx.fillStyle='#13398a';ctx.font=cal.psl+'px PopLI';ctx.fillText('STATUS:',tx,y-3);
        const v=a.status.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.psv,room-77);
        ctx.fillStyle='#001136';ctx.font=s2+'px PopBI';ctx.fillText(v,tx+77,y);
      }
      if(a.parto){
        y+=48;ctx.fillStyle='#13398a';ctx.font=cal.ppl+'px PopLI';ctx.fillText('PREV. PARTO:',tx,y);
        y+=38;const v=a.parto.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.ppd2,room);
        ctx.fillStyle='#001136';ctx.font=s2+'px PopBI';ctx.fillText(v,tx,y);
      }
      if(a.pPai){
        y+=52;ctx.fillStyle='#13398a';ctx.font=cal.pal+'px PopLI';ctx.fillText('PAI:',tx,y-3);
        const v=a.pPai.toUpperCase(),s2=fitText(ctx,v,'PopBI',cal.pav2,room-39);
        ctx.fillStyle='#001136';ctx.font=s2+'px PopBI';ctx.fillText(v,tx+39,y);
      }
    }
  }
  /* iABCZ / DECA */
  const box=[];if(a.iabcz)box.push(['iABCZ',a.iabcz]);if(a.deca)box.push(['DECA',a.deca]);
  let boxX0=null;
  if(box.length){
    const cw=box.map(b=>Math.max(msr(ctx,b[0],'PopBI',cal.ph)+22,msr(ctx,b[1],'PopBI',cal.pv)+31,70));
    const W=cw.reduce((x,y)=>x+y,0)+17,edge=hasBox?1242:1578;boxX0=edge-W;
    ctx.fillStyle='#001136';ctx.fillRect(boxX0,845,W,33);
    ctx.fillStyle='#eef3fa';ctx.fillRect(boxX0,878,W,29);
    let x=boxX0;
    box.forEach((b,i)=>{
      ctx.textAlign='left';ctx.fillStyle='#fff';ctx.font=cal.ph+'px PopBI';ctx.fillText(b[0],x+11,868);
      ctx.textAlign='right';ctx.fillStyle='#001136';ctx.font=cal.pv+'px PopBI';ctx.fillText(b[1],x+cw[i]-22,901);
      x+=cw[i];
    });
    ctx.textAlign='left';
  }
  /* textos da barra */
  const maxRight=boxX0!==null?boxX0-20:(hasBox?1230:1560);
  const has1=a.nome||a.reg||a.nasc||a.peso,has2=a.pai||a.avo;
  const dy=(!has2)?20:(!has1?-10:0);
  let x1=263;
  if(a.nome){
    const nm=a.nome.toUpperCase(),s2=fitText(ctx,nm,'PopBI',cal.pn,430);
    ctx.fillStyle='#fff';ctx.font=s2+'px PopBI';ctx.fillText(nm,262,878+dy);
    x1=262+msr(ctx,nm,'PopBI',s2)+34;
  }
  const lv=(l,v)=>({parts:[[l+': ','PopBI',1.03],[v,'PopLI']]});
  const it1=[];
  if(a.reg)it1.push(lv('REG',a.reg.toUpperCase()));
  if(a.nasc)it1.push(lv('NASC',a.nasc));
  if(a.peso)it1.push(lv('PESO',a.peso));
  if(it1.length)drawRow(ctx,it1,x1,875+dy,cal.pr1,22,maxRight);
  if(a.animal){ctx.fillStyle='#fff';ctx.font=cal.pa+'px PopBI';ctx.fillText('ANIMAL '+a.animal,262,904+dy);}
  const it2=[];
  if(a.pai)it2.push({parts:[[a.pai.toUpperCase(),'PopBI']],gap:23});
  if(a.pai&&a.avo)it2.push({parts:[['X','PopLI']],gap:22});
  if(a.avo)it2.push({parts:[[a.avo.toUpperCase(),'PopBI']]});
  if(it2.length)drawRow(ctx,it2,262,946+dy,cal.pr2,26,maxRight);
  /* círculo do lote */
  ctx.fillStyle='#001136';ctx.beginPath();ctx.arc(142.5,904,97,0,7);ctx.fill();
  const gr=ctx.createLinearGradient(0,807,0,885);gr.addColorStop(0,'#ACC500');gr.addColorStop(1,'#ACC500');
  ctx.strokeStyle=gr;ctx.lineWidth=6;ctx.beginPath();ctx.arc(142.5,904,95,0,7);ctx.stroke();
  ctx.textAlign='center';
  ctx.fillStyle='#d5e0f0';ctx.font=cal.plote+'px PopB';ctx.fillText('LOTE',142.5,862);
  const ns=fitText(ctx,a.loteNum,'PopB',cal.pnum,150);
  ctx.fillStyle='#eef3fa';ctx.font=ns+'px PopB';ctx.fillText(a.loteNum,143,941);
  ctx.fillStyle='#ACC500';rr(ctx,45.5,948,196,26,6);ctx.fill();
  const nm2=NOMES_M[a.qty]||(a.qty+' ANIMAIS'),bs=fitText(ctx,nm2,'PopB',cal.pbadge,128);
  ctx.fillStyle='#001136';ctx.font=bs+'px PopB';ctx.fillText(nm2,142.5,969);
  ctx.textAlign='left';
}
const APAE_LOCAL={fundo:'#001136',det:'#ACC500'};
const apaeCopia=(base,id,titulo,ed,draw,zip)=>Object.assign({},base,{id,title:'Gerador de GC – '+titulo,edTitle:ed,brand:'apae',draw,zip,localCor:APAE_LOCAL});
const CFG_APAE_CORTE=apaeCopia(CFG_CORTE,'gc-apae-corte','GCs Corte','Corte · APAE',(ctx,a,cad)=>drawApaeTropa(ctx,a&&{texto:a.text},cad),'GCs_CORTE_APAE.zip');
const CFG_APAE_PRENHA=apaeCopia(CFG_PRENHA,'gc-apae-prenha','GCs Matriz Prenha','Matriz Prenha · APAE',drawApaePrenha,'GCs_MATRIZ_PRENHA_APAE.zip');
const CFG_APAE_CRIA=apaeCopia(CFG_CRIA,'gc-apae-cria','GCs Matriz com Cria','Matriz com Cria · APAE',drawApaeCria,'GCs_MATRIZ_CRIA_APAE.zip');
const CFG_APAE_PC=apaeCopia(CFG_PC,'gc-apae-pc','GCs Matriz Prenha e Cria','Matriz Prenha e Cria · APAE',drawApaePreCria,'GCs_MATRIZ_PRENHA_E_CRIA_APAE.zip');

/* ================= FÁBRICA DE ABAS ================= */
const TABS=[];let ACTIVE=null;
/* ================= MÁSCARA DE DATA (nascimento): digita 20012000 -> 20/01/2000 ================= */
const CAMPOS_DATA=['nasc','cNasc'];
function maskData(v,apagando){
  const iso=/^\s*(\d{4})-(\d{2})-(\d{2})/.exec(v);if(iso)return iso[3]+'/'+iso[2]+'/'+iso[1];
  const d=v.replace(/\D/g,'').slice(0,8);
  let o=d.slice(0,2);
  if(d.length>2)o+='/'+d.slice(2,4);
  if(d.length>4)o+='/'+d.slice(4);
  if(!apagando&&(d.length===2||d.length===4))o+='/';
  return o;
}

/* GC vertical 9:16 (Stories/Reels): pega o GC 16:9 já desenhado, separa as partes (logos e tarja)
   pelas colunas vazias e monta 1080x1920: a tarja embaixo (acima da área dos botões do Instagram) e os logos no alto da tela */
function gcVertical(src,faixa){
  const W=src.width,H=src.height,d=src.getContext('2d').getImageData(0,0,W,H).data,C=10,gw=Math.ceil(W/C),gh=Math.ceil(H/C);
  // grade de 10px: célula ocupada se tem algum pixel visível
  const g=new Uint8Array(gw*gh);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>8)g[((y/C)|0)*gw+((x/C)|0)]=1;
  // partes = grupos de células próximas (até 2 células de distância)
  const lab=new Int32Array(gw*gh).fill(-1),partes=[];
  for(let k=0;k<gw*gh;k++){if(!g[k]||lab[k]>=0)continue;const id=partes.length,b={x0:gw,y0:gh,x1:0,y1:0};const pilha=[k];lab[k]=id;
    while(pilha.length){const c=pilha.pop(),cx=c%gw,cy=(c/gw)|0;if(cx<b.x0)b.x0=cx;if(cy<b.y0)b.y0=cy;if(cx>b.x1)b.x1=cx;if(cy>b.y1)b.y1=cy;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=gw||ny>=gh)continue;const n=ny*gw+nx;if(g[n]&&lab[n]<0){lab[n]=id;pilha.push(n);}}}
    partes.push({x:b.x0*C,y:b.y0*C,w:Math.min(W,(b.x1+1)*C)-b.x0*C,h:Math.min(H,(b.y1+1)*C)-b.y0*C});}
  const out=document.createElement('canvas');out.width=1080;out.height=1920;const o=out.getContext('2d');
  if(partes.length){
    const main=partes.reduce((m,p)=>p.w*p.h>m.w*m.h&&p.w>=m.w*.6||p.w>m.w*1.6?p:m);
    // quadros colados na faixa (ex.: "dados da cria") são parte das informações; o resto são os logos
    const perto=p=>p.y+p.h>main.y-40&&p.y<main.y+main.h+40&&(p.x>=main.x+main.w?p.x-(main.x+main.w):main.x-(p.x+p.w))<=20;
    const logos=partes.filter(p=>p!==main&&!perto(p)).sort((a,b)=>a.x-b.x).filter((p,i,L)=>!L.slice(0,i).some(q=>Math.abs(q.w-p.w)<=C&&Math.abs(q.h-p.h)<=C)); // logo repetido nos dois cantos entra uma vez só
    // logos maiores, um em cada canto do alto da tela
    const M=36,BW=470,BH=270,poe=(p,esq)=>{const k=Math.min(BW/p.w,BH/p.h,2.2),w=p.w*k,h=p.h*k;o.drawImage(src,p.x,p.y,p.w,p.h,esq?M:1080-M-w,M,w,h);};
    if(logos.length===1)poe(logos[0],logos[0].x+logos[0].w/2<W/2);
    else if(logos.length>1){poe(logos[0],true);poe(logos[logos.length-1],false);}
  }
  if(faixa)faixa(o);
  return out;
}
/* ===== GC vertical 9:16: faixa clara de uma borda à outra, com as informações em colunas e várias linhas ===== */
function linhasTexto(ctx,txt,fam,size,maxW){const ps=String(txt).split(/\s+/).filter(Boolean),L=[];let cur='';
  ps.forEach(w=>{const t=cur?cur+' '+w:w;if(cur&&msr(ctx,t,fam,size)>maxW){L.push(cur);cur=w;}else cur=t;});if(cur)L.push(cur);return L;}
function temaFaixaV(brand){ // mesmas cores do GC horizontal de cada marca
  if(brand==='capao')return{bg:TEMA_CAPAO.cor,ac:TEMA_CAPAO.ouro,tx:'#ffffff',lb:TEMA_CAPAO.lab1,logo:()=>capaoEscuro()};
  if(brand==='aurora')return{bg:TEMA_AURORA.cor,ac:TEMA_AURORA.ouro,tx:'#ffffff',lb:TEMA_AURORA.lab1,logo:()=>TEMA_AURORA.logo()};
  if(brand==='sesmarias')return{bg:TEMA_SESMARIAS.cor,ac:TEMA_SESMARIAS.ouro,tx:'#ffffff',lb:TEMA_SESMARIAS.lab1,logo:()=>TEMA_SESMARIAS.logo()};
  if(brand==='apae')return{bg:'#13398a',ac:'#ACC500',tx:'#ffffff',lb:'#c9d6f2',logo:()=>imgs.apae};
  return{bg:'#664221',ac:'#E0C671',tx:'#E0C671',vl:'#FBF1DA',lb:'#d8c3a0',logo:null};
}
function faixaVertical(o,cfg,row,cad,local,parte){
  // tamanho das letras diminui só se as informações não couberem na tela
  const ALT=680;let r;for(let f=1;f>=.5;f-=.05){r=faixaMonta(cfg,row,cad,local,f,parte);if(r.total<=ALT)break;} // no máximo ~1/3 da tela: o animal ou o lote aparece por cima
  const h=Math.min(r.total,1920-320);o.drawImage(r.c,0,0,1080,h,0,1920-h,1080,h); // encostada na borda de baixo
}
function faixaMonta(cfg,row,cad,local,F,parte){
  row=row||{};const T=temaFaixaV(cfg.brand),P=40,FW=1080,c=document.createElement('canvas');c.width=FW;c.height=2000;const x=c.getContext('2d');x.textBaseline='alphabetic';
  const up=v=>String(v||'').trim().toUpperCase(),lim=l=>String(l).replace(/\s*\(.*?\)\s*/g,'').trim().toUpperCase();
  const tem=k=>String(row[k]||'').trim()!=='';
  // título: quantidade + sexo + categoria (lotes) ou o animal; o texto livre vira o título inteiro
  const usados=new Set(['lote','local']);let titulo='',sub='';
  if(tem('texto')){titulo=up(row.texto);usados.add('texto');}
  else if(tem('qtd')||tem('sexo')){titulo=[up(row.qtd),sexoPalavra(row.sexo,row.qtd),up(row.categoria)].filter(Boolean).join(' ');['qtd','sexo','categoria'].forEach(k=>usados.add(k));}
  else if(tem('animal')){titulo='ANIMAL '+up(row.animal);usados.add('animal');if(tem('nome')){sub=up(row.nome);usados.add('nome');}}
  else if(tem('nome')){titulo=up(row.nome);usados.add('nome');}
  // campos que sobram, em grupos (Cria · / Prenhez ·)
  const grupos=[];const gp=n=>{let g=grupos.find(q=>q.n===n);if(!g)grupos.push(g={n,c:[]});return g;};gp('');
  cfg.columns.forEach(col=>{if(usados.has(col.key)||!tem(col.key))return;let l=lim(col.label),n='';const m=l.match(/^(CRIA|PRENHEZ)\s*·\s*(.+)$/);if(m){n=m[1]==='CRIA'?'DADOS DA CRIA':'DADOS DA PRENHEZ';l=m[2];}
    let v=up(row[col.key]);if(col.key==='peso'&&/^[\d.,]+$/.test(v))v+='KG';gp(n).c.push({l,v});});
  if(local)gp('').c.push({l:'LOCALIZAÇÃO',v:up(local),w:4});
  // matriz com registro + cria + prenhez: pode virar um GC para cada parte (junção), sempre com o lote e o animal
  const ng=grupos.filter(g=>g.c.length);
  if(parte==='nomes')return ng.length>1?ng.map(g=>g.n==='DADOS DA CRIA'?'CRIA':g.n==='DADOS DA PRENHEZ'?'PRENHEZ':'REGISTRO'):[];
  if(parte!=null&&ng.length>1){const fica=ng[parte]||ng[0];grupos.forEach(g=>{if(g!==fica)g.c=[];});}
  // aba do lote
  let y=0;const lote=up(row.lote),loteN=lote?(/^\d+$/.test(lote)?lote.padStart(2,'0'):lote):'',loteTx=loteN?'LOTE '+loteN:'';const TH=loteTx?52:0;let tabX=P,tabW=0;
  if(loteTx){tabW=msr(x,'LOTE','PopM',30)+msr(x,loteN,'PopB',68)+76;}
  y=TH;const y0=y;const VL=T.vl||'#ffffff';
  // conteúdo (desenha e mede de uma vez; a faixa de fundo vai por baixo no fim)
  const cont=document.createElement('canvas');cont.width=FW;cont.height=2000;const k=cont.getContext('2d');k.textBaseline='alphabetic';let cy=loteTx?70:40;const cy0=cy;
  const logo=T.logo&&T.logo();let lw=0,lh=0;if(logo){const iw=logo.naturalWidth||logo.width,ih=logo.naturalHeight||logo.height;const f=Math.min(300/iw,130*F/ih);lw=iw*f;lh=ih*f;}
  if(titulo){const maxW=FW-2*P-(lw?lw+60:0);let sz=64*F,L;do{L=linhasTexto(k,titulo,'PopB',sz,maxW);if(L.length<=(tem('texto')?5:2))break;sz-=4;}while(sz>36);
    const lh2=sz*1.18,top=cy;k.fillStyle=T.tx;k.shadowColor='rgba(0,0,0,.35)';k.shadowBlur=8;k.shadowOffsetY=3;k.font=sz+'px PopB';L.forEach((ln,i)=>k.fillText(ln,P,cy+sz*.92+i*lh2));k.shadowColor='transparent';k.shadowBlur=0;k.shadowOffsetY=0;cy+=L.length*lh2;
    if(sub){const ss=fitText(k,sub,'PopM',40,maxW);k.font=ss+'px PopM';k.fillStyle=T.lb;k.fillText(sub,P,cy+ss);cy+=ss*1.3;}
    if(logo){const hb=cy-top,ly=top+Math.max(0,(hb-lh)/2);k.fillStyle='#fff';rr(k,FW-P-lw-14,ly-10,lw+28,lh+20,14);k.fill();k.drawImage(logo,FW-P-lw,ly,lw,lh);cy=Math.max(cy,ly+lh+10);}cy+=18;}
  else if(logo){k.fillStyle='#fff';rr(k,(FW-lw)/2-14,cy-10,lw+28,lh+20,14);k.fill();k.drawImage(logo,(FW-lw)/2,cy,lw,lh);cy+=lh+28;}
  const linha=(yy)=>{const g=k.createLinearGradient(P,0,FW-P,0);g.addColorStop(0,T.ac);g.addColorStop(.7,T.ac);g.addColorStop(1,'rgba(0,0,0,0)');k.fillStyle=g;k.globalAlpha=.6;k.fillRect(P,yy,FW-2*P,2);k.globalAlpha=1;};
  const nCampos=grupos.reduce((a,g)=>a+g.c.length,0),NC=nCampos>6?4:3,CW=(FW-2*P)/NC,LS=30*F,VS=50*F,RH=(nCampos>6?112:130)*F;
  grupos.forEach(g=>{if(!g.c.length)return;
    if(cy>cy0){linha(cy);cy+=14;}
    if(g.n){k.fillStyle=T.ac;rr(k,P,cy+4*F,8,28*F,4);k.fill();k.font=Math.round(30*F)+'px PopB';k.fillText(g.n,P+20,cy+28*F);cy+=42*F;}
    // monta as linhas: cada campo ocupa 1, 2 ou 3 colunas conforme o tamanho do texto
    const rows=[];let cur=[],uso=0;
    g.c.forEach(f=>{const need=Math.max(msr(k,f.l,'PopM',LS),msr(k,f.v,'PopB',VS))+34;let sp=Math.min(NC,f.w||Math.ceil(need/CW));if(uso+sp>NC){rows.push(cur);cur=[];uso=0;}cur.push({...f,sp});uso+=sp;});if(cur.length)rows.push(cur);
    rows.forEach((r,ri)=>{const tot=r.reduce((a,f)=>a+f.sp,0);if(tot<NC)r[r.length-1].sp+=NC-tot;let cx=P;
      r.forEach((f,i)=>{const w=f.sp*CW;if(i){k.fillStyle=T.ac;k.globalAlpha=.4;k.fillRect(cx,cy+12*F,2,RH-30*F);k.globalAlpha=1;}
        const tx=i?cx+22:cx;const mw=w-(i?34:14);
        k.fillStyle=T.ac;k.font=fitText(k,f.l,'PopB',LS*.9,mw)+'px PopB';k.fillText(f.l,tx,cy+40*F);
        k.fillStyle=VL;k.font=fitText(k,f.v,'PopB',VS,mw)+'px PopB';k.fillText(f.v,tx,cy+100*F);cx+=w;});
      cy+=RH;});});
  // cadastros e lances (como na arte: selo com contorno + telefones)
  let rod=0;if(cad&&(cfg.comCad||!['capao','aurora','sesmarias'].includes(cfg.brand))){cy+=14;rod=cy;cy+=22;const sel='CADASTROS E LANCES';k.font='26px PopB';const sw=k.measureText(sel).width+44;
    const nums=cad.replace(/^.*?:/,'').split(/[|\/]/).map(t=>t.trim()).filter(Boolean),tx2=(nums.length?nums:[cad]).join('   ');
    const mw=FW-2*P-sw-30,ns=fitText(k,tx2,'PopB',42,mw);
    k.fillStyle=T.ac;rr(k,P,cy+6,sw,54,27);k.fill();k.fillStyle=T.bg;k.font='26px PopB';k.textAlign='center';k.fillText(sel,P+sw/2,cy+43);k.textAlign='left';
    k.fillStyle=VL;k.font=ns+'px PopB';k.fillText(tx2,P+sw+30,cy+48);cy+=78;}
  cy+=rod?14:30;
  const BH=Math.ceil(cy),total=TH+BH;x.textBaseline='alphabetic';
  // fundo: aba + faixa de ponta a ponta, com o filete de cor por cima
  // fundo em degradê da cor da marca, com brilho diagonal e filete dourado no alto
  const escuro=(hex,f)=>{const n=parseInt(hex.slice(1),16);return`rgb(${(n>>16)*f|0},${(n>>8&255)*f|0},${(n&255)*f|0})`;};
  const gb=x.createLinearGradient(0,y0,0,y0+BH);gb.addColorStop(0,T.bg);gb.addColorStop(1,escuro(T.bg,.55));x.fillStyle=gb;x.fillRect(0,y0,FW,BH);
  x.save();x.beginPath();x.rect(0,y0,FW,BH);x.clip();x.globalAlpha=.07;x.fillStyle='#fff';
  for(let i=0;i<3;i++){x.beginPath();x.moveTo(FW*.55+i*150,y0);x.lineTo(FW*.55+i*150+70,y0);x.lineTo(FW*.55+i*150-260,y0+BH);x.lineTo(FW*.55+i*150-330,y0+BH);x.closePath();x.fill();}
  x.restore();
  if(rod){x.fillStyle='rgba(0,0,0,.28)';x.fillRect(0,y0+rod,FW,BH-rod);}
  const ga=x.createLinearGradient(0,0,FW,0);ga.addColorStop(0,T.ac);ga.addColorStop(.5,'#fff6d8');ga.addColorStop(1,T.ac);
  x.save();x.shadowColor=T.ac;x.shadowBlur=18;x.fillStyle=ga;x.fillRect(0,y0-3,FW,7);x.restore();
  x.drawImage(cont,0,0,FW,BH,0,y0,FW,BH);
  // selo do lote em dourado, metade para fora da faixa
  if(loteTx){const bh=100,by=y0-bh/2;x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=16;x.shadowOffsetY=5;
    const gs=x.createLinearGradient(0,by,0,by+bh);gs.addColorStop(0,'#fff1c4');gs.addColorStop(.45,T.ac);gs.addColorStop(1,escuro(T.ac.length===7?T.ac:'#E0C671',.78));x.fillStyle=gs;rr(x,tabX,by,tabW,bh,20);x.fill();x.restore();
    x.fillStyle=T.bg;x.font='30px PopM';const lw2=msr(x,'LOTE','PopM',30);x.font='30px PopM';x.fillText('LOTE',tabX+30,by+bh/2+11);x.font='68px PopB';x.fillText(loteN,tabX+30+lw2+16,by+bh/2+25);}
  return{c,total,aba:TH};
}
function makeTab(cfg){
  const root=document.createElement('section');root.className='tabpanel';root.id='tab-'+cfg.id;
  root.innerHTML=`
  <header>
    <h1><a class="voltamb" href="#${cfg.brand==='capao'?'capao':cfg.brand==='apae'?'apae':cfg.brand==='aurora'?'aurora':cfg.brand==='sesmarias'?'sesmarias':'home'}">← Voltar para ${cfg.brand==='capao'?'Capão de Angico':cfg.brand==='apae'?'APAE':cfg.brand==='aurora'?'Nelore Aurora':cfg.brand==='sesmarias'?'Nelore Sesmarias':'MB'}</a>${cfg.title}<small>${cfg.sub}</small></h1>
    <input type="file" class="file" accept=".xlsx,.xlsm,.csv" hidden>
    <button class="btnImport">📂 Importar planilha</button>
    <button class="sec btnTpl">⬇ Baixar planilha</button>
  </header>
  <div class="msgwrap"></div>
  <main class="work">
    <section class="data">
      <div class="dtool"><b>Dados</b><span class="hint">Digite direto na tabela, cole do Excel (Ctrl+V) ou importe a planilha. Clique numa linha para ver o GC.</span>
        <button class="sec add">＋ Linha</button><button class="sec clr">Limpar tudo</button></div>
      <div class="twrap"><table><thead><tr><th>#</th>${cfg.columns.map(c=>`<th style="min-width:${c.w}px">${c.label}</th>`).join('')}<th></th></tr></thead><tbody></tbody></table></div>
    </section>
    <section class="stage">
      <div class="checker"><canvas width="1920" height="1080"></canvas></div>
      <div class="bar">
        <div class="info"></div>
        <button class="sec prev">◀</button><button class="sec next">▶</button>
        <button class="dl">⬇ Baixar este GC (PNG)</button>
        <button class="dlAll">⬇ Baixar todos (ZIP)</button>
        <progress class="prog" value="0" max="1" hidden></progress>
      </div>
      <div class="confere"></div>
      <div class="modelos"><span>Modelo do GC:</span><div class="seg"><button type="button" class="mb on" data-m="1">Modelo 1</button><button type="button" class="mb" data-m="2">Modelo 2 · com localização</button></div><div class="mhint">O Modelo 2 é igual ao 1, com uma etiqueta de <b>localização do lote</b> (preencha a coluna “Localização” na tabela).</div></div>
      <div class="modelos formatos"><span>Formato:</span><div class="seg"><button type="button" class="fm on" data-f="h">Horizontal 16:9 (vídeo)</button><button type="button" class="fm" data-f="v">Vertical 9:16 (Stories/Reels)</button></div><div class="mhint">O vertical usa os mesmos dados: logos nos cantos do alto e a faixa com as informações embaixo.</div></div>
      <div class="modelos vparts" hidden><span>Parte:</span><div class="seg"></div><div class="mhint">No vertical, a matriz com cria/prenhez vira um GC para cada parte (registro, cria e prenhez). O ZIP e o Puxar GC do editor de vídeo levam todas as partes, separadas.</div></div>
      <label class="cad">Faixa superior: <input class="cadin" value="${esc(DEFAULT_CAD)}" placeholder="Deixe vazio para ocultar a faixa"></label>
    </section>
  </main>`;
  $('panels').appendChild(root);
  const q=s=>root.querySelector(s);
  const cv=q('canvas'),ctx=cv.getContext('2d'),tbody=q('tbody');
  const empty=()=>{const o={};cfg.columns.forEach(c=>o[c.key]='');return o;};
  cfg.empty=empty;
  const st={rows:[empty()],items:[],sel:0,modelo:1,formato:'h',parteV:0};
  const offH=document.createElement('canvas');offH.width=1920;offH.height=1080;const offHc=offH.getContext('2d');
  const calc=()=>comLocal(cfg.derive(st.rows),st.rows);
  const fxV=(i,pt)=>o=>{const it=st.items[i];if(!it)return;faixaVertical(o,cfg,st.rows[i],cad(),st.modelo===2?it.local:'',pt);};
  const partesV=i=>st.items[i]?faixaMonta(cfg,st.rows[i],'','',1,'nomes'):[]; // ex.: ['REGISTRO','CRIA','PRENHEZ']
  const nomeArq=(it,pt)=>{let n=cfg.fname(it);if(st.modelo===2)n=n.replace(/\.png$/,'_MODELO2.png');if(st.formato==='v'){const ps=partesV(st.items.indexOf(it));if(ps.length)n=n.replace(/\.png$/,'_'+((pt||0)+1)+'_'+ps[pt||0]+'.png');n=n.replace(/\.png$/,'_VERTICAL.png');}return n;};
  function drawGC(c2,it,cadv){cfg.draw(c2,it||null,cadv);if(st.modelo===2&&it&&it.local&&cfg.localAnchor){const an=cfg.localAnchor(cadv);drawLocal(c2,it.local,an.right,an.top,an.maxW,cfg.localCor);}}
  const cad=()=>q('.cadin').value.trim();

  function showMsg(t,cls){q('.msgwrap').innerHTML=t?`<div class="note ${cls}">${t}</div>`:'';}
  function render(){
    const v=st.formato==='v';setTimeout(mostraPartes);q('.checker').classList.toggle('vert',v);
    if(!v){if(cv.width!==1920){cv.width=1920;cv.height=1080;}drawGC(ctx,st.items[st.sel]||null,cad());return;}
    cfg.draw(offHc,st.items[st.sel]||null,cad());if(cv.width!==1080){cv.width=1080;cv.height=1920;}ctx.clearRect(0,0,1080,1920);
    const ps=partesV(st.sel);if(st.parteV>=ps.length)st.parteV=0;
    ctx.drawImage(gcVertical(offH,fxV(st.sel,ps.length?st.parteV:null)),0,0);}
  function mostraPartes(){const ps=st.formato==='v'?partesV(st.sel):[],b=q('.vparts');b.hidden=!ps.length;
    b.querySelector('.seg').innerHTML=ps.map((n,k)=>`<button type="button" class="${k===st.parteV?'on':''}" data-p="${k}">${k+1} · ${n[0]+n.slice(1).toLowerCase()}</button>`).join('');
    b.querySelectorAll('button').forEach(x=>x.onclick=()=>{st.parteV=+x.dataset.p;render();});}
  function updateInfo(){
    const it=st.items[st.sel];
    q('.info').innerHTML=it?cfg.info(it)+(st.modelo===2&&it.local?' · 📍 '+esc(it.local):''):'Preencha a linha para ver o GC.';
  }
  function cellHTML(c,v,i){
    if(c.options)return `<td><select data-f="${c.key}">${c.options.map(o=>`<option value="${esc(o)}"${o===v?' selected':''}>${o||'—'}</option>`).join('')}</select></td>`;
    return `<td><input data-f="${c.key}" value="${esc(v)}" placeholder="${esc(c.ph||'')}" autocomplete="off"${CAMPOS_DATA.includes(c.key)?' inputmode="numeric" maxlength="10"':''}></td>`;
  }
  function buildTable(){
    tbody.innerHTML=st.rows.map((r,i)=>`<tr data-r="${i}"><td class="n">${i+1}</td>${cfg.columns.map(c=>cellHTML(c,r[c.key],i)).join('')}<td class="d"><button class="x" title="Remover linha" tabindex="-1">×</button></td></tr>`).join('');
    markLotes();
  }
  function markLotes(){
    if(!cfg.groupKey)return;
    [...tbody.rows].forEach((tr,i)=>{
      const a=st.items[i],b=st.items[i-1];
      tr.classList.toggle('nl',i>0&&!!a&&!!b&&cfg.groupKey(a)!==cfg.groupKey(b));
    });
  }
  /* --- Conferência: avisa o que falta em cada GC (não impede o download) --- */
  const PULA=['lote','animal','local','e2','e3','e4'];
  const confCols=cfg.confere?cfg.columns.filter(c=>cfg.confere.includes(c.key)):cfg.columns.filter(c=>!PULA.includes(c.key)&&!/opcional/i.test(c.label));
  function conferir(){
    const prob=[],dup={},chaveDup=cfg.columns.some(c=>c.key==='reg')?'reg':cfg.columns.some(c=>c.key==='animal')?null:'lote';
    st.rows.forEach((r,i)=>{
      if(!st.items[i])return;
      const falta=confCols.filter(c=>!String(r[c.key]||'').trim());
      const it=st.items[i],nome=it.loteNum?`Lote ${it.loteNum}${it.qty>1?' · animal '+it.animal:''}`:(it.lote||r.lote)?'Lote '+String(it.lote||r.lote).trim():'Linha '+(i+1);
      if(falta.length)prob.push({i,k:falta[0].key,t:`<b>${esc(nome)}</b>: falta ${falta.map(c=>c.label.replace(/\s*\(.*\)/,'')).join(', ')}`});
      if(chaveDup){const v=norm(r[chaveDup]);if(v){if(dup[v]!=null)prob.push({i,k:chaveDup,t:`<b>${esc(nome)}</b>: ${chaveDup==='reg'?'registro':'lote'} repetido (igual à linha ${dup[v]+1})`});else dup[v]=i;}}
    });
    return prob;
  }
  function mostraConf(){
    const el=q('.confere'),n=st.items.filter(Boolean).length;
    if(!n||!confCols.length){el.innerHTML='';el.className='confere';return [];}
    const prob=conferir();
    el.className='confere '+(prob.length?'warn':'ok');
    el.innerHTML=prob.length?`<details><summary>⚠ Conferência: ${prob.length} aviso${prob.length===1?'':'s'} em ${new Set(prob.map(x=>x.i)).size} de ${n} GC${n===1?'':'s'} <small>(o download continua liberado)</small></summary><ul>${prob.map(x=>`<li data-i="${x.i}" data-k="${x.k}">${x.t}</li>`).join('')}</ul></details>`:`✓ Conferência: ${n} GC${n===1?'':'s'} com todos os dados preenchidos`;
    return prob;
  }
  q('.confere').addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(!li)return;setSel(+li.dataset.i);focusCell(+li.dataset.i,li.dataset.k);tbody.rows[+li.dataset.i]?.scrollIntoView({block:'nearest'});});
  let confT=0;const confLogo=()=>{clearTimeout(confT);confT=setTimeout(mostraConf,250);};
  function setSel(i,noRender){
    st.sel=Math.max(0,Math.min(st.rows.length-1,i));
    [...tbody.rows].forEach((tr,k)=>tr.classList.toggle('on',k===st.sel));
    updateInfo();if(!noRender)render();
  }
  function refresh(rebuild){
    st.items=calc();
    if(!st.rows.length){st.rows.push(empty());st.items=calc();}
    if(rebuild)buildTable();else markLotes();
    setSel(st.sel);mostraConf();
  }
  function focusCell(r,f){const tr=tbody.rows[r];if(!tr)return;const el=tr.querySelector(`[data-f="${f}"]`);if(el){el.focus();if(el.select)el.select();}}

  tbody.addEventListener('input',e=>{
    const f=e.target.dataset.f;if(!f)return;
    const r=+e.target.closest('tr').dataset.r;
    if(CAMPOS_DATA.includes(f)&&e.target.tagName==='INPUT'){
      const el=e.target,pos=el.selectionStart,fim=pos>=el.value.length;
      const antes=el.value.slice(0,pos).replace(/\D/g,'').length;
      const nv=maskData(el.value,/^delete/.test(e.inputType||''));
      if(nv!==el.value){
        el.value=nv;let p=nv.length;
        if(!fim){let n=0;p=0;if(antes>0)for(;p<nv.length&&n<antes;p++)if(/\d/.test(nv[p]))n++;}
        try{el.setSelectionRange(p,p);}catch(_){}
      }
    }
    st.rows[r][f]=e.target.value;
    st.items=calc();markLotes();confLogo();
    if(r===st.sel){updateInfo();render();}
  });
  tbody.addEventListener('focusin',e=>{const tr=e.target.closest('tr');if(tr&&+tr.dataset.r!==st.sel)setSel(+tr.dataset.r);});
  tbody.addEventListener('click',e=>{
    const tr=e.target.closest('tr');if(!tr)return;
    if(e.target.classList.contains('x')){
      st.rows.splice(+tr.dataset.r,1);refresh(true);return;
    }
    if(+tr.dataset.r!==st.sel)setSel(+tr.dataset.r);
  });
  tbody.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target.dataset.f){
      e.preventDefault();const r=+e.target.closest('tr').dataset.r;
      if(r===st.rows.length-1){st.rows.push(empty());refresh(true);}
      focusCell(r+1,e.target.dataset.f);
    }
  });
  tbody.addEventListener('paste',e=>{
    const t=e.clipboardData.getData('text');
    if(!t||!/[\t\n]/.test(t.replace(/\n$/,'')))return;
    e.preventDefault();
    const r0=+e.target.closest('tr').dataset.r,f0=cfg.columns.findIndex(c=>c.key===e.target.dataset.f);
    const lines=t.replace(/\r/g,'').split('\n');if(lines[lines.length-1]==='')lines.pop();
    lines.forEach((ln,k)=>{
      const r=r0+k;while(st.rows.length<=r)st.rows.push(empty());
      ln.split('\t').forEach((v,j)=>{const c=cfg.columns[f0+j];if(c){v=v.trim();if(CAMPOS_DATA.includes(c.key))v=maskData(v,true);st.rows[r][c.key]=cfg.normCell?cfg.normCell(c.key,v):v;}});
    });
    refresh(true);
  });

  q('.add').onclick=()=>{st.rows.push(empty());refresh(true);setSel(st.rows.length-1);focusCell(st.rows.length-1,cfg.columns[0].key);const w=q('.twrap');w.scrollTop=w.scrollHeight;};
  q('.clr').onclick=()=>{if(st.rows.some(r=>Object.values(r).some(v=>v))&&!confirm('Apagar todas as linhas da tabela?'))return;st.rows=[empty()];st.sel=0;refresh(true);showMsg('');};
  q('.prev').onclick=()=>{setSel(st.sel-1);q('tbody tr.on')?.scrollIntoView({block:'nearest'});};
  q('.next').onclick=()=>{setSel(st.sel+1);q('tbody tr.on')?.scrollIntoView({block:'nearest'});};
  q('.cadin').oninput=render;
  root.querySelectorAll('.fm').forEach(b=>b.onclick=()=>{st.formato=b.dataset.f;root.querySelectorAll('.fm').forEach(x=>x.classList.toggle('on',x===b));render();});
  root.querySelectorAll('.mb').forEach(b=>b.onclick=()=>{st.modelo=+b.dataset.m;root.querySelectorAll('.mb').forEach(x=>x.classList.toggle('on',x===b));updateInfo();render();});
  q('.btnImport').onclick=()=>q('.file').click();
  q('.file').onchange=e=>{if(e.target.files[0])importFile(e.target.files[0]);e.target.value='';};
  q('.btnTpl').onclick=()=>download(new Blob([b64ToBytes(cfg.tpl)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),cfg.tplName);
  q('.dl').onclick=()=>{const it=st.items[st.sel];if(!it){showMsg('Essa linha está vazia — preencha algum campo.','warn');return;}render();cv.toBlob(b=>download(b,nomeArq(it,st.formato==='v'&&partesV(st.sel).length?st.parteV:0)));const pb=conferir().filter(x=>x.i===st.sel);if(pb.length)showMsg('GC baixado. Atenção: '+pb.map(x=>x.t).join('; ')+'.','warn');};
  q('.dlAll').onclick=async()=>{
    const list=st.items.filter(Boolean);
    if(!list.length){showMsg('Não há linhas preenchidas para gerar.','warn');return;}
    const btn=q('.dlAll'),p=q('.prog');btn.disabled=true;p.hidden=false;p.max=list.length;p.value=0;
    const zip=new JSZip(),off=document.createElement('canvas');off.width=1920;off.height=1080;const oc=off.getContext('2d'),c=cad(),used={};
    for(let i=0;i<list.length;i++){
      const vt=st.formato==='v',ix=st.items.indexOf(list[i]);if(vt)cfg.draw(oc,list[i],c);else drawGC(oc,list[i],c);
      const np=vt?Math.max(1,partesV(ix).length):1;
      for(let pt=0;pt<np;pt++){ // no vertical, matriz com cria/prenhez sai um GC por parte
        const blob=await new Promise(r=>(vt?gcVertical(off,fxV(ix,np>1?pt:null)):off).toBlob(r));
        let nm=nomeArq(list[i],pt);if(used[nm]){used[nm]++;nm=nm.replace(/\.png$/,'-'+used[nm]+'.png');}else used[nm]=1;
        (cfg.folder?zip.folder(cfg.folder(list[i])):zip).file(nm,blob);}
      p.value=i+1;await new Promise(r=>setTimeout(r));
    }
    download(await zip.generateAsync({type:'blob'}),cfg.zip);btn.disabled=false;p.hidden=true;
    const pb=mostraConf();
    showMsg(`ZIP gerado com ${list.length} GCs.`+(pb.length?` Atenção: a Conferência tem ${pb.length} aviso${pb.length===1?'':'s'} (veja abaixo da prévia).`:''),pb.length?'warn':'ok');
  };
  async function importFile(f){
    try{
      const wb=await lerPlanilha(await f.arrayBuffer(),f.name);
      st.rows=parseWB(wb,cfg);st.sel=0;refresh(true);
      const n=st.items.filter(Boolean).length;
      showMsg(`“${esc(f.name)}”: ${n} GC${n===1?'':'s'} carregado${n===1?'':'s'}. Você pode editar na tabela.`,'ok');
    }catch(e){showMsg('⚠ '+esc(e.message),'err');}
  }
  const tab={id:cfg.id,cfg,root,render,importFile,brand:cfg.brand||'',rows:()=>st.rows,items:()=>st.items};
  tab.gc={title:cfg.edTitle||cfg.title.replace(/^Gerador de GC\s*[–-]\s*/,''),
    list:()=>st.items.map((it,i)=>{if(!it)return null;const d=document.createElement('div');d.innerHTML=cfg.info(it);return{i,label:d.textContent,lote:String(it.loteNum||it.lote||''),name:nomeArq(it),partes:partesV(i)};}).filter(Boolean),
    draw:(c2,i,vert,pt)=>{if(!vert){drawGC(c2,st.items[i]||null,cad());return;}cfg.draw(offHc,st.items[i]||null,cad());c2.drawImage(gcVertical(offH,fxV(i,pt)),0,0);}};
  buildTable();refresh(false);
  TABS.push(tab);return tab;
}

/* ================= ABAS / TEMA / ARRASTAR ================= */
// andamento da exportação do Editor de Vídeo, visível em qualquer parte do site
document.head.insertAdjacentHTML('beforeend','<style>#veProg[hidden]{display:none!important}</style>');
$('veCan').onclick=e=>{e.preventDefault();e.stopPropagation();try{$('veFrame').contentWindow.veCancelar();}catch(x){}};
addEventListener('message',e=>{const d=e.data;if(!d||!d.veExport)return;const el=$('veProg');
  $('veCan').hidden=d.p==null;
  if(d.p==null){$('vePt').textContent=/^Pronto/.test(d.t||'')?'✓ Vídeo exportado':/cancelada/.test(d.t||'')?'Exportação cancelada':'Exportação encerrada';$('vePb').style.width='100%';setTimeout(()=>{el.hidden=true;},5000);}
  else{$('vePt').textContent=`Exportando vídeo ${Math.round(d.p*100)}%${d.rest?' · falta '+d.rest:''}`;$('vePb').style.width=Math.round(d.p*100)+'%';}
  el.hidden=location.hash==='#veditor'&&d.p!=null;});
addEventListener('hashchange',()=>{const el=$('veProg');if(location.hash==='#veditor'&&!/✓|encerrada/.test($('vePt').textContent))el.hidden=true;});
// GCs dos geradores para o Editor de Vídeo (botão “Puxar GC”)
window.veBaixar=(blob,nome)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),120000);};
window.veGCs=()=>TABS.filter(t=>t.gc).map(t=>({id:t.id,titulo:t.gc.title,marca:t.brand||'mb',itens:t.gc.list()}));
window.veGCdraw=(id,i,ctx,vert,pt)=>{const t=TABS.find(x=>x.id===id);if(!t||!t.gc)return; // desenha aqui (onde estão as fontes do site) e copia para o editor
  const W=vert?1080:1920,H=vert?1920:1080,c=document.createElement('canvas');c.width=W;c.height=H;t.gc.draw(c.getContext('2d'),+i,!!vert,pt);ctx.drawImage(c,0,0,W,H);};
document.addEventListener('paste',e=>{const sec=document.getElementById('feditor');if(!sec||!sec.classList.contains('on'))return;if(e.target.matches&&e.target.matches('input,textarea'))return;
  const fs=[...(e.clipboardData&&e.clipboardData.items||[])].filter(i=>i.kind==='file').map(i=>i.getAsFile());try{const w=document.getElementById('feFrame').contentWindow;if(w&&w.colarFotos&&w.colarFotos(fs))e.preventDefault();}catch(x){}});
function abrirEditorFotos(){ // editor de fotos, também isolado num iframe
  const f=$('feFrame');if(!f.dataset.tm){f.dataset.tm=1;f.addEventListener('load',temaEditor);}temaEditor();if(!f.getAttribute('src'))f.src='editores/foto.html?v='+(window.MBV||'');
  const ajusta=()=>{const t=f.getBoundingClientRect().top+window.scrollY;f.style.height=Math.max(560,innerHeight-t)+'px';};
  requestAnimationFrame(ajusta);if(!f.dataset.rs){f.dataset.rs=1;addEventListener('resize',ajusta);}
}
function abrirEditorVideo(){ // editor de vídeo isolado num iframe (carrega uma vez e mantém o trabalho enquanto a página estiver aberta)
  const f=$('veFrame');if(!f.dataset.tm){f.dataset.tm=1;f.addEventListener('load',temaEditor);}temaEditor();if(!f.getAttribute('src'))f.src='editores/video.html?v='+(window.MBV||'');
  const ajusta=()=>{const t=f.getBoundingClientRect().top+window.scrollY;f.style.height=Math.max(560,innerHeight-t)+'px';};
  requestAnimationFrame(ajusta);if(!f.dataset.rs){f.dataset.rs=1;addEventListener('resize',ajusta);}
}
function abrirAba(id){
  const capCat=/^catalogo-(capao|sesmarias|aurora)$/.test(id)?id.slice(9):'';if(capCat)id='catalogo';if(id==='catalogo'&&window.ccTema)window.ccTema(capCat||'mb');
  const home=id==='home';
  const tg=TABS.find(t=>t.id===id),navId=id==='catalogo'?'catalogos':(id==='editor'||id==='frames'||id==='textos'||id==='fotolote'||id==='veditor'||id==='feditor'||id==='companheiros'||id==='tutorial')?'outros':tg?(tg.brand||'home'):id; // catálogo e geradores ficam dentro da área de cada marca
  document.querySelectorAll('nav.tabs .tab').forEach(b=>b.classList.toggle('on',b.dataset.tab===navId));
  {const tb=document.querySelector('nav.tabs .tab.on');if(tb&&innerWidth<760){const n=tb.parentElement;n.scrollTo({left:tb.offsetLeft-(n.clientWidth-tb.offsetWidth)/2,behavior:'smooth'});}} // no celular, a aba aberta fica visível na barra
  $('home').classList.toggle('on',home);
  $('capao').classList.toggle('on',id==='capao');
  $('sesmarias').classList.toggle('on',id==='sesmarias');
  $('aurora').classList.toggle('on',id==='aurora');
  $('apae').classList.toggle('on',id==='apae');
  $('catalogos').classList.toggle('on',id==='catalogos');$('outros').classList.toggle('on',id==='outros');$('veditor').classList.toggle('on',id==='veditor');if(id==='veditor')abrirEditorVideo();$('feditor').classList.toggle('on',id==='feditor');if(id==='feditor')abrirEditorFotos();$('frames').classList.toggle('on',id==='frames');$('textos').classList.toggle('on',id==='textos');if(id==='textos'&&window.txAbrir)window.txAbrir();$('fotolote').classList.toggle('on',id==='fotolote');if(id==='fotolote'&&window.flAbrir)window.flAbrir();$('companheiros').classList.toggle('on',id==='companheiros');$('tutorial').classList.toggle('on',id==='tutorial');if(id!=='frames'&&window.fxFechar)window.fxFechar();
  $('catalogo').classList.toggle('on',id==='catalogo');$('editor').classList.toggle('on',id==='editor');if(id==='editor'&&window.edAbrir)window.edAbrir();if(id==='catalogo'&&window.ccAbrir)window.ccAbrir();
  // catálogo de fazenda usa as cores da fazenda (Capão, Sesmarias, Aurora)
  const marca=id==='catalogo'?capCat:navId;
  if(marca==='capao'||marca==='sesmarias'||marca==='aurora'||marca==='apae')document.documentElement.dataset.brand=marca;else delete document.documentElement.dataset.brand;
  TABS.forEach(t=>t.root.classList.toggle('on',t.id===id));
  ACTIVE=(home||id==='companheiros'||id==='tutorial'||id==='veditor'||id==='feditor'||id==='catalogos'||id==='catalogo'||id==='editor'||id==='frames'||id==='textos'||id==='fotolote'||id==='outros'||id==='capao'||id==='sesmarias'||id==='aurora'||id==='apae')?null:TABS.find(t=>t.id===id);if(ACTIVE)ACTIVE.render();
  window.scrollTo(0,0);
}
document.querySelectorAll('nav.tabs .tab').forEach(b=>b.onclick=()=>{abrirAba(b.dataset.tab);history.replaceState(null,'','#'+b.dataset.tab);});
function temaEditor(){['veFrame','feFrame'].forEach(id=>{try{const f=$(id),d=f&&f.contentDocument;if(d&&d.documentElement)d.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'dark':'light';}catch(e){}});}
function setTema(d){document.documentElement.dataset.theme=d?'dark':'light';temaEditor();$('btnTema').textContent=d?'☀️ Modo claro':'🌙 Dark mode';try{localStorage.setItem('gc-tema',d?'dark':'light')}catch(e){}}
$('btnTema').onclick=()=>setTema(document.documentElement.dataset.theme!=='dark');
try{setTema(localStorage.getItem('gc-tema')==='dark')}catch(e){setTema(false)}
/* ===== Botão de tela cheia ===== */
(function(){
  const b=$('btnFull'),de=document.documentElement;
  const req=de.requestFullscreen||de.webkitRequestFullscreen,out=document.exitFullscreen||document.webkitExitFullscreen;
  if(!req||!out||!(document.fullscreenEnabled||document.webkitFullscreenEnabled)){b.hidden=true;return;}
  const em=()=>document.fullscreenElement||document.webkitFullscreenElement;
  const rot=()=>{b.textContent=em()?'🗗 Sair da tela cheia':'⛶ Tela cheia';b.title=em()?'Sair da tela cheia (Esc)':'Tela cheia (F11)';};
  b.onclick=()=>{
    try{
      const r=em()?out.call(document):req.call(de);
      if(r&&r.catch)r.catch(()=>alert('O navegador não permitiu a tela cheia aqui. Tente apertar F11.'));
    }catch(e){alert('O navegador não permitiu a tela cheia aqui. Tente apertar F11.');}
  };
  ['fullscreenchange','webkitfullscreenchange'].forEach(ev=>document.addEventListener(ev,rot));
  rot();
})();
let dc=0;
addEventListener('dragenter',e=>{e.preventDefault();if(!ACTIVE)return;dc++;$('drop').classList.add('on');});
addEventListener('dragleave',()=>{dc--;if(dc<=0){dc=0;$('drop').classList.remove('on');}});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();dc=0;$('drop').classList.remove('on');if(e.dataTransfer.files[0]&&ACTIVE)ACTIVE.importFile(e.dataTransfer.files[0]);});
document.addEventListener('keydown',e=>{
  if(!ACTIVE||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
  if(e.key==='ArrowDown'||e.key==='ArrowRight')ACTIVE.root.querySelector('.next').click();
  if(e.key==='ArrowUp'||e.key==='ArrowLeft')ACTIVE.root.querySelector('.prev').click();
});

/* ================= PÁGINA INICIAL ================= */
function montarHome(){
  const G=[
   {g:'Lotes e animais',it:[
    {cfg:CFG_CORTE,d:'Lote de gado de corte: quantidade, sexo, categoria, raça e peso (kg).',row:{lote:'3',qtd:'35',sexo:'Macho',categoria:'Garrote',raca:'Nelore',peso:'412'}},
    {cfg:CFG_TROPA,d:'Lote de tropa: quantidade, sexo, categoria, pelagem e idade.',row:{lote:'3',qtd:'35',sexo:'Macho',categoria:'Garrote',pelagem:'Vermelha',idade:'24 meses'}},
    {cfg:CFG_PO,d:'Um GC por animal P.O: registro, nascimento, peso, CE, iABCZ, DECA, pai e avô materno.',row:{lote:'9',animal:'4',reg:'LNNB 1445',nasc:'12/03/2023',peso:'512',ce:'34',iabcz:'14,1',deca:'1',pai:'NOME DO PAI',avo:'NOME DO AVÔ'}}]},
   {g:'Matrizes',it:[
    {cfg:CFG_PRENHA,d:'Matriz com a caixa “Dados da prenhez”: status, previsão de parto e pai.',row:{lote:'62',nome:'Rineta',reg:'AURR 2019',nasc:'30/09/2023',peso:'505',iabcz:'14,27',deca:'1',pai:'2315 FIV DA TERRA BRAVA',avo:'BELGRADO DA S. NICE',status:'Monta nat.',parto:'11/12/2026 A 20/01/2027',paiCria:'Guemper FIV'}},
    {cfg:CFG_CRIA,d:'Matriz com a caixa “Dados da cria”: registro, sexo, iABCZ, DECA, nascimento e pai.',row:{lote:'70',nome:'Fanza',reg:'AURR 644',nasc:'30/09/2019',peso:'565',iabcz:'10,02',deca:'3',pai:'GENERAL DA MN',avo:'BRADO S.MARINA',cReg:'AURR 2987',cSexo:'Macho',cIabcz:'12,49',cDeca:'2',cNasc:'04/08/2026',cPai:'Vagao Mafra'}},
    {cfg:CFG_PC,d:'Matriz com as duas caixas lado a lado: dados da cria e dados da prenhez.',row:{lote:'76',nome:'Feroz FIV',reg:'AUJR 91',nasc:'12/04/2016',peso:'596',iabcz:'7,24',deca:'4',pai:'BITELO',avo:'JERU FIV DO BRUMADO',cReg:'AURR 2956',cSexo:'Macho',cIabcz:'14,395',cDeca:'1',cNasc:'15/03/2026',cPai:'Guemper FIV',status:'Inseminada',parto:'07/12/2026 A 16/01/2027',pPai:'Oiampi Terra Boa'}}]},
   {g:'Outros',it:[
    {cfg:CFG_GERAL_MB,d:'Você escreve o texto inteiro de cada GC, numa linha só, no mesmo visual do GC de Corte.',row:{texto:'LOTE 02 - MACHO PIQUIRA - 8 ANOS'}}]}
  ];
  const wrap=$('homewrap');wrap.innerHTML='';
  const NAMES={'gc-geral':'GC GERAL','gc-corte':'GC CORTE','gc-tropa':'GC TROPA','gc-po':'GC P.O','gc-prenha':'GC MATRIZ PRENHA','gc-cria':'GC MATRIZ CRIA','gc-pc':'GC MATRIZ PRENHA E CRIA'};
  G.forEach(gr=>{
    const h=document.createElement('div');h.className='grp';h.textContent=gr.g;wrap.appendChild(h);
    const box=document.createElement('div');box.className='cards';wrap.appendChild(box);
    gr.it.forEach(x=>{
      const a=document.createElement('a');a.className='card';a.href='#'+x.cfg.id;
      a.innerHTML='<div class="pv"><canvas width="1920" height="335"></canvas></div><div class="cb"><h3>'+NAMES[x.cfg.id]+'</h3><p>'+esc(x.d)+'</p><span class="go">Abrir gerador →</span></div>';
      box.appendChild(a);
      try{
        const c=a.querySelector('canvas').getContext('2d');
        const rows=x.cfg.columns.length?[x.row]:[];
        const it=x.cfg.derive(rows).find(Boolean);
        c.translate(0,-680);x.cfg.draw(c,it,DEFAULT_CAD);
      }catch(e){}
    });
  });
}

function montarApae(){
  const box=$('apaecards');if(!box)return;const wrap=box.parentNode;wrap.innerHTML='';
  const mat={lote:'62',nome:'RINETA',reg:'AURR 2019',nasc:'30/09/2023',peso:'505',iabcz:'14,27',deca:'1',pai:'NOME DO PAI',mae:'NOME DO AVÔ',avo:'NOME DO AVÔ',
    status:'MONTA NAT.',parto:'11/12/2026 A 20/01/2027',paiCria:'GUEMPER FIV',pPai:'GUEMPER FIV',cReg:'AURR 2987',cSexo:'Macho',cIabcz:'12,49',cDeca:'2',cNasc:'04/08/2026',cPai:'VAGAO MAFRA'};
  const G=[
   {g:'Lotes e animais',it:[
    [CFG_APAE_CORTE,'GCs Corte','Igual ao GC de Corte da MB: lote, quantidade, sexo, categoria, raça e peso. Mesma planilha, com o logo da MB dos dois lados.',{lote:'3',qtd:'35',sexo:'Macho',categoria:'Garrote',raca:'Nelore',peso:'412'},-680],
    [CFG_APAE_TROPA,'GCs Tropa','Igual ao GC de Tropa da MB: lote, quantidade, sexo, categoria, pelagem e idade. Mesma planilha, com o logo da MB dos dois lados.',{lote:'3',qtd:'35',sexo:'Macho',categoria:'',pelagem:'Vermelha',idade:'24 meses'},-680],
    [CFG_APAE_PO,'GCs P.O','Um GC por animal: registro, nascimento, peso, CE, iABCZ, DECA, pai e avô materno, com o logo da MB.',{lote:'5',animal:'1',reg:'CDAH154',nasc:'25/02/2025',peso:'676',ce:'38',iabcz:'3,29',deca:'5',pai:'FIVE DA CASA DOMINGOS',avo:''},-680]]},
   {g:'Matrizes',it:[
    [CFG_APAE_PRENHA,'GCs Matriz Prenha','Matriz com a caixa “Dados da prenhez”: status, previsão de parto e pai. Mesma planilha do modelo da MB.',mat,-700],
    [CFG_APAE_CRIA,'GCs Matriz com Cria','Matriz com a caixa “Dados da cria”: registro, sexo, iABCZ, DECA, nascimento e pai. Mesma planilha do modelo da MB.',mat,-700],
    [CFG_APAE_PC,'GCs Matriz Prenha e Cria','Matriz com as duas caixas lado a lado: dados da cria e dados da prenhez. Mesma planilha do modelo da MB.',mat,-700]]},
   {g:'Outros',it:[
    [CFG_APAE_GERAL,'GCs Geral','Você escreve o texto inteiro de cada GC, numa linha só. O “LOTE” do começo sai em verde-limão, com o logo da MB dos dois lados.',{texto:'LOTE 02 - MACHO PIQUIRA - 8 ANOS'},-680]]}];
  G.forEach((gr,gi)=>{
    const h=document.createElement('div');h.className='grp';h.textContent=gr.g;wrap.appendChild(h);
    const b=document.createElement('div');b.className='cards';if(gi===0)b.id='apaecards';wrap.appendChild(b);
    gr.it.forEach(([cfg,t,d,row,dy])=>{
      const el=document.createElement('a');el.className='card';el.href='#'+cfg.id;
      el.innerHTML='<div class="pv"><canvas width="1920" height="335"></canvas></div><div class="cb"><h3>'+t+'</h3><p>'+d+'</p><span class="go">Abrir gerador →</span></div>';
      b.appendChild(el);
      try{const c=el.querySelector('canvas').getContext('2d'),it=cfg.derive([row]).find(Boolean);c.translate(0,dy);cfg.draw(c,it,DEFAULT_CAD);}catch(e){}
    });
  });
}

function montarCapao(){
  const box=$('capaocards');if(!box)return;box.innerHTML='';
  const a=document.createElement('a');a.className='card';a.href='#'+CFG_CAPAO_IND.id;
  a.innerHTML='<div class="pv"><canvas width="1920" height="335"></canvas></div><div class="cb"><h3>GCs P.O</h3><p>Um GC por animal: lote, IND., registro, nascimento, iABCZ, DECA, peso, CE, pai e mãe, com o logo do Capão e o da MB com martelo.</p><span class="go">Abrir gerador →</span></div>';
  box.appendChild(a);
  try{const c=a.querySelector('canvas').getContext('2d'),it=CFG_CAPAO_IND.derive([{lote:'3',reg:'ECA A6428',nasc:'10/11/2023',iabcz:'11,19',deca:'2',peso:'768,9',ce:'42',pai:'ECA A1214 (Rem Usp)',mae:'ECA 8587 (Brado S.)'}]).find(Boolean);
    c.translate(0,-745);CFG_CAPAO_IND.draw(c,it,DEFAULT_CAD);}catch(e){}
  const ex={lote:'62',nome:'RINETA',reg:'AURR 2019',nasc:'30/09/2023',peso:'505',iabcz:'14,27',deca:'1',pai:'NOME DO PAI',mae:'NOME DO AVÔ',avo:'NOME DO AVÔ',
    status:'MONTA NAT.',parto:'11/12/2026 A 20/01/2027',paiCria:'GUEMPER FIV',pPai:'GUEMPER FIV',cReg:'AURR 2987',cSexo:'Macho',cIabcz:'12,49',cDeca:'2',cNasc:'04/08/2026',cPai:'VAGAO MAFRA'};
  [[CFG_CAPAO_PRENHA,'GCs Matriz Prenha','Matriz prenha com a caixa “Dados da prenhez”: status, previsão de parto e pai da cria.'],
   [CFG_CAPAO_CRIA,'GCs Matriz com Cria','Matriz com a caixa “Dados da cria”: registro, sexo, iABCZ, DECA, nascimento e pai da cria.'],
   [CFG_CAPAO_PC,'GCs Matriz Prenha e Cria','Matriz com as duas caixas: “Dados da cria” e “Dados da prenhez”.']].forEach(([cfg,t,d])=>{
    const el=document.createElement('a');el.className='card';el.href='#'+cfg.id;
    el.innerHTML='<div class="pv"><canvas width="1920" height="335"></canvas></div><div class="cb"><h3>'+t+'</h3><p>'+d+' Mesma planilha do modelo da MB.</p><span class="go">Abrir gerador →</span></div>';
    box.appendChild(el);
    try{const c=el.querySelector('canvas').getContext('2d'),it=cfg.derive([ex]).find(Boolean);c.translate(0,-745);cfg.draw(c,it,DEFAULT_CAD);}catch(e){}
  });
}

function montarAurora(){montarFazenda('auroracards',[CFG_AURORA_IND,CFG_AURORA_PRENHA,CFG_AURORA_CRIA,CFG_AURORA_PC],'Aurora');}
function montarSesmarias(){montarFazenda('sesmariascards',[CFG_SESMARIAS_IND,CFG_SESMARIAS_PRENHA,CFG_SESMARIAS_CRIA,CFG_SESMARIAS_PC],'Sesmarias');}
function montarFazenda(boxId,cfgs,nome){
  const box=$(boxId);if(!box)return;box.innerHTML='';
  const po={lote:'8',reg:'AURR 2104',nasc:'03/10/2023',iabcz:'5,9',deca:'4',peso:'685',ce:'38',pai:'ESPELHO SINO',mae:'DONATO DE NAVIRAI'};
  const ex={lote:'62',nome:'RINETA',reg:'AURR 2019',nasc:'30/09/2023',peso:'505',iabcz:'14,27',deca:'1',pai:'NOME DO PAI',mae:'NOME DO AVÔ',avo:'NOME DO AVÔ',
    status:'MONTA NAT.',parto:'11/12/2026 A 20/01/2027',paiCria:'GUEMPER FIV',pPai:'GUEMPER FIV',cReg:'AURR 2987',cSexo:'Macho',cIabcz:'12,49',cDeca:'2',cNasc:'04/08/2026',cPai:'VAGAO MAFRA'};
  [[cfgs[0],'GCs P.O','Um GC por animal: lote, IND., registro, nascimento, iABCZ, DECA, peso, CE, pai e mãe, com o logo da '+nome+' e o da MB com martelo.',po],
   [cfgs[1],'GCs Matriz Prenha','Matriz prenha com a caixa “Dados da prenhez”: status, previsão de parto e pai da cria. Mesma planilha do modelo da MB.',ex],
   [cfgs[2],'GCs Matriz com Cria','Matriz com a caixa “Dados da cria”: registro, sexo, iABCZ, DECA, nascimento e pai da cria. Mesma planilha do modelo da MB.',ex],
   [cfgs[3],'GCs Matriz Prenha e Cria','Matriz com as duas caixas: “Dados da cria” e “Dados da prenhez”. Mesma planilha do modelo da MB.',ex]].forEach(([cfg,t,d,dados])=>{
    const el=document.createElement('a');el.className='card';el.href='#'+cfg.id;
    el.innerHTML='<div class="pv"><canvas width="1920" height="335"></canvas></div><div class="cb"><h3>'+t+'</h3><p>'+d+'</p><span class="go">Abrir gerador →</span></div>';
    box.appendChild(el);
    try{const c=el.querySelector('canvas').getContext('2d'),it=cfg.derive([dados]).find(Boolean);c.translate(0,-745);cfg.draw(c,it,DEFAULT_CAD);}catch(e){}
  });
}

function separarMatrizes(boxId){ // igual à aba MB: P.O em “Lotes e animais” e as matrizes num grupo próprio
  const box=$(boxId);if(!box)return;const wrap=box.parentNode,g1=wrap.querySelector('.grp');if(g1)g1.textContent='Lotes e animais';
  wrap.querySelectorAll('.grp-mat,.cards-mat').forEach(x=>x.remove());
  const mats=[...box.querySelectorAll('a.card')].filter(a=>/-(prenha|cria|pc)$/.test(a.getAttribute('href')));if(!mats.length)return;
  const h=document.createElement('div');h.className='grp grp-mat';h.textContent='Matrizes';
  const b2=document.createElement('div');b2.className='cards cards-mat';mats.forEach(a=>b2.appendChild(a));
  wrap.appendChild(h);wrap.appendChild(b2);
}

/* ================= INÍCIO ================= */
(async()=>{
  await Promise.all(['PopBI','PopLI','PopB','PopM','PopR'].map(f=>document.fonts.load('40px '+f)));
  imgs.canal=await loadImg(IMG_CANAL);imgs.mb=await loadImg(IMG_MB);
  try{imgs.capao=await loadImg(document.querySelector('#capao img.hlogo').src);}catch(e){}
  try{imgs.aurora=await loadImg(document.querySelector('#aurora img.hlogo').src);}catch(e){}
  try{imgs.sesmarias=await loadImg(document.querySelector('#sesmarias img.hlogo').src);}catch(e){}
  try{imgs.apae=await loadImg(document.querySelector('#apae img.hlogo').src);}catch(e){}
  initCal(document.createElement('canvas').getContext('2d'));
  makeTab(CFG_CORTE);makeTab(CFG_TROPA);makeTab(CFG_PO);makeTab(CFG_PRENHA);makeTab(CFG_CRIA);makeTab(CFG_PC);makeTab(CFG_GERAL_MB);makeTab(CFG_CAPAO_IND);makeTab(CFG_CAPAO_PRENHA);makeTab(CFG_CAPAO_CRIA);makeTab(CFG_CAPAO_PC);makeTab(CFG_AURORA_IND);makeTab(CFG_AURORA_PRENHA);makeTab(CFG_AURORA_CRIA);makeTab(CFG_AURORA_PC);makeTab(CFG_SESMARIAS_IND);makeTab(CFG_SESMARIAS_PRENHA);makeTab(CFG_SESMARIAS_CRIA);makeTab(CFG_SESMARIAS_PC);makeTab(CFG_APAE_CORTE);makeTab(CFG_APAE_TROPA);makeTab(CFG_APAE_PO);makeTab(CFG_APAE_PRENHA);makeTab(CFG_APAE_CRIA);makeTab(CFG_APAE_PC);makeTab(CFG_APAE_GERAL);
  montarHome();montarCapao();montarAurora();montarSesmarias();montarApae();
  ['capaocards','auroracards','sesmariascards'].forEach(separarMatrizes);
  { // aba Catálogos: os quatro catálogos juntos
    const box=$('catcards');
    [['catalogo','mb','CATÁLOGO MB (CORTE)','Catálogo da MB Leilões: páginas de Corte, Tropa, Touro e Matriz, com a arte do leilão, fotos tiradas dos vídeos e links do YouTube.'],
     ['catalogo-capao','capao','CATÁLOGO CAPÃO DE ANGICO','Touro P.O, Matriz, Matriz Prenha, Matriz + Cria e Matriz Prenha + Cria, com as cores e o logo do Capão.'],
     ['catalogo-sesmarias','sesmarias','CATÁLOGO NELORE SESMARIAS','Touro P.O, Matriz, Matriz Prenha, Matriz + Cria e Matriz Prenha + Cria, com as cores e o logo da Nelore Sesmarias.'],
     ['catalogo-aurora','aurora','CATÁLOGO NELORE AURORA','Touro P.O, Matriz, Matriz Prenha, Matriz + Cria e Matriz Prenha + Cria, com as cores e o logo da Nelore Aurora.']].forEach(([h,tema,t,d])=>{
      const a=document.createElement('a');a.className='card cat';a.href='#'+h;
      a.innerHTML='<div class="pv"><canvas width="1920" height="335"></canvas></div><div class="cb"><h3>'+t+'</h3><p>'+d+' Cada catálogo guarda o seu próprio trabalho.</p><span class="go">Abrir catálogo →</span></div>';
      box.appendChild(a);const cv=a.querySelector('canvas');
      if(tema==='mb'){if(window.ccPreview)window.ccPreview(cv).catch(()=>{});}else if(window.ccPreviewCapao)window.ccPreviewCapao(cv,tema).catch(()=>{});
    });
  }
  try{history.scrollRestoration='manual'}catch(e){}
  const ir=()=>{const h=location.hash.slice(1);abrirAba(h==='gc-capao-po'?'gc-capao-ind':(h==='catalogo'||h==='catalogo-capao'||h==='catalogo-sesmarias'||h==='catalogo-aurora'||h==='catalogos'||h==='veditor'||h==='feditor'||h==='editor'||h==='frames'||h==='textos'||h==='fotolote'||h==='companheiros'||h==='tutorial'||h==='outros'||h==='capao'||h==='sesmarias'||h==='aurora'||h==='apae'||TABS.some(t=>t.id===h))?h:'home');};
  addEventListener('hashchange',ir);ir();
})();

/* ================= TEXTO DOS LOTES (Outros): texto de cada lote para YouTube e WhatsApp =================
   Lê as colunas da planilha por conta própria (não depende do modelo escolhido no catálogo).
   Cada coluna vira um campo que pode ser ligado/desligado na tabela "Informações no texto". */
(()=>{
  const el=id=>document.getElementById(id);if(!el('textos'))return;
  let FONTE=null; // {tipo:'dados'|'velho', nome, cols:[{id,label}], lotes:[{lote,rows:[{id:valor}],loc}]}  ou modelos antigos (geral/livre/objeto)
  const LS='mb-txt-leilao';
  try{el('txLeilao').value=localStorage.getItem(LS)||'';}catch(e){}
  let OFF=new Set(); // colunas desligadas: começa com as vazias desligadas e as preenchidas ligadas
  const pad=l=>/^\d+$/.test(String(l).trim())?String(l).trim().padStart(2,'0'):String(l).trim().toUpperCase();
  const kg=v=>/^[\d.,]+$/.test(v)?v+'KG':v;
  const U=v=>String(v||'').trim().toUpperCase();
  // nome da coluna (normalizado) -> campo conhecido
  const SEM={lote:'lote',lotes:'lote',nlote:'lote',numerolote:'lote',numerodolote:'lote',lotenumero:'lote',nolote:'lote',
    animal:'animal',nanimal:'animal',qtd:'qtd',qtde:'qtd',quant:'qtd',quantidade:'qtd',cabecas:'qtd',sexo:'sexo',categoria:'categoria',cat:'categoria',
    raca:'raca',pelagem:'pelagem',pelo:'pelagem',cor:'pelagem',idade:'idade',meses:'idade',idademeses:'idade',nome:'nome',nomeanimal:'nome',
    registro:'reg',reg:'reg',rgd:'reg',rgn:'reg',rg:'reg',nasc:'nasc',nascimento:'nasc',datanasc:'nasc',datadenascimento:'nasc',dn:'nasc',
    peso:'peso',pesokg:'peso',pesomedio:'peso',pesomediokg:'peso',ce:'ce',circunferenciaescrotal:'ce',iabcz:'iabcz',deca:'deca',pai:'pai',
    avomat:'avo',avomaterno:'avo',avo:'avo',avom:'avo',mae:'mae',
    criareg:'cReg',criaregistro:'cReg',regcria:'cReg',criasexo:'cSexo',sexocria:'cSexo',criaiabcz:'cIabcz',criadeca:'cDeca',crianasc:'cNasc',nasccria:'cNasc',
    criapai:'cPai',paicria:'cPai',paidacria:'cPai',status:'status',prenhezstatus:'status',statusprenhez:'status',cobertura:'cob',
    prevparto:'parto',previsaoparto:'parto',previsaodeparto:'parto',prenhezprevparto:'parto',paidaprenhez:'pPai',paiprenhez:'pPai',prenhezpai:'pPai',
    prenheziabcz:'pIabcz',prenhezdeca:'pDeca',localizacao:'loc',local:'loc',localizacaodolote:'loc',localdolote:'loc',cidade:'loc',municipio:'loc',cidadeuf:'loc',
    observacao:'obs',observacoes:'obs',obs:'obs'};
  const NOMES={lote:'Número do lote',animal:'Número do animal',qtd:'Quantidade',sexo:'Sexo',categoria:'Categoria',raca:'Raça',pelagem:'Pelagem',idade:'Idade',
    nome:'Nome',reg:'Registro',nasc:'Nascimento',peso:'Peso',ce:'CE',iabcz:'iABCZ',deca:'DECA',pai:'Pai',avo:'Avô materno',mae:'Mãe',
    cReg:'Cria · registro',cSexo:'Cria · sexo',cIabcz:'Cria · iABCZ',cDeca:'Cria · DECA',cNasc:'Cria · nascimento',cPai:'Cria · pai',
    status:'Prenhez · status',cob:'Prenhez · cobertura',parto:'Prenhez · prev. parto',pPai:'Pai da prenhez',pIabcz:'Prenhez · iABCZ',pDeca:'Prenhez · DECA',
    loc:'Localização (📍)',obs:'Observação (junto da 📍)'};
  const semDe=h=>{const n=norm(String(h).replace(/\(.*?\)/g,''));return SEM[n]||SEM[norm(h)]||null;};
  // monta a fonte a partir de linhas {cabeçalho: valor}
  function montaDados(nome,heads,linhas,locs){
    const cols=[],idOf={};
    heads.forEach(h=>{if(!String(h).trim())return;let id=semDe(h);if(!id)id='x:'+String(h).trim();
      if(cols.some(c=>c.id===id)){idOf[h]=null;return;}idOf[h]=id;cols.push({id,label:id.startsWith('x:')?String(h).trim():NOMES[id]});});
    const lotes=[];let last='';
    linhas.forEach((r,k)=>{const o={};let any=false;
      for(const h in r){const id=idOf[h];if(!id)continue;const v=String(r[h]??'').trim();if(v){o[id]=v;if(id!=='lote')any=true;}}
      if(!any)return;
      if(o.lote)last=o.lote;else o.lote=last;
      const L=lotes[lotes.length-1];
      if(L&&norm(L.lote)===norm(o.lote)&&o.lote)L.rows.push(o);else lotes.push({lote:o.lote,rows:[o],loc:locs?locs[k]:undefined});
    });
    // colunas preenchidas começam marcadas; as vazias aparecem desmarcadas
    const usados=new Set();lotes.forEach(L=>L.rows.forEach(r=>Object.keys(r).forEach(k=>{if(k!=='lote'||r.lote)usados.add(k);})));
    cols.forEach(c=>c.vazia=!usados.has(c.id));
    return {tipo:'dados',nome,cols,lotes};
  }
  // planilha: acha a linha de títulos (a que tem LOTE, ou a primeira com 3+ colunas) e lê todas as colunas
  function lerTudo(wb){
    const ws=wb.Sheets[wb.SheetNames[0]];if(!ws||!ws['!ref'])throw new Error('A planilha está vazia.');
    const rg=XLSX.utils.decode_range(ws['!ref']);const cel=(r,c)=>ws[XLSX.utils.encode_cell({r,c})];
    let hr=-1,alt=-1;
    for(let r=rg.s.r;r<=Math.min(rg.e.r,rg.s.r+15);r++){let n=0,temLote=false,conh=0;
      for(let c=rg.s.c;c<=rg.e.c;c++){const x=cel(r,c);if(!x||String(x.v).trim()==='')continue;n++;const id=semDe(x.v);if(id){conh++;if(id==='lote')temLote=true;}}
      if(temLote&&conh>=2){hr=r;break;}if(alt<0&&conh>=2)alt=r;}
    if(hr<0)hr=alt;if(hr<0)throw new Error('Não encontrei a linha de títulos (LOTE, QTD, SEXO, PESO…).');
    const heads=[];for(let c=rg.s.c;c<=rg.e.c;c++){const x=cel(hr,c);heads.push(x?String(x.v).trim():'');}
    const dataCol=h=>/nasc|parto|data|cobertura|^dn$/.test(norm(h));
    const linhas=[];for(let r=hr+1;r<=rg.e.r;r++){const o={};heads.forEach((h,i)=>{if(h)o[h]=cellText(cel(r,rg.s.c+i),dataCol(h)?{date:true}:null);});linhas.push(o);}
    return {heads,linhas};
  }
  const tipoVelho=cfg=>{const k=cfg.columns.map(c=>c.key);
    if(k.includes('texto'))return 'geral';if(k.includes('t1'))return 'livre';if(k.includes('item'))return 'objeto';return null;};
  // ---- texto de cada lote ----
  const on=id=>!OFF.has(id);
  const val=(r,id)=>on(id)?String(r[id]||'').trim():'';
  const ORD_LOTE=['categoria','raca','pelagem','idade','peso'];
  const ORD_AN=[['nome',v=>U(v)],['reg',v=>U(v)],['nasc','NASC'],['ce','CE'],['iabcz','IABCZ'],['deca','DECA'],['peso',v=>kg(v)],['pai','PAI'],['avo','AVÔ MATERNO'],['mae','MÃE']];
  const CRIA=['cReg','cSexo','cNasc','cIabcz','cDeca','cPai'],PREN=['status','cob','parto','pPai','pIabcz','pDeca'];
  const FIXOS=new Set(['lote','animal','qtd','sexo','loc','obs',...ORD_LOTE,...ORD_AN.map(x=>x[0]),...CRIA,...PREN]);
  const extras=(r,cols)=>cols.filter(c=>!FIXOS.has(c.id)).map(c=>{const v=val(r,c.id);return v?U(c.label)+': '+v:'';}).filter(Boolean);
  const ehAnimal=L=>!L.rows.some(r=>r.qtd&&!r.reg)&&L.rows.some(r=>r.reg||r.ce||r.iabcz||r.deca||r.nome||r.pai||r.nasc);
  const PALAVRA={TOURO:['TOURO','TOUROS'],MATRIZ:['MATRIZ','MATRIZES'],MC:['MATRIZ COM CRIA','MATRIZES COM CRIA'],MP:['MATRIZ PRENHA','MATRIZES PRENHAS'],MPC:['MATRIZ PRENHA E COM CRIA','MATRIZES PRENHAS E COM CRIA']};
  const bichoDe=(r,b=el('txBicho').value)=>{if(b&&b!=='auto')return b;if(r.ce)return 'TOURO';
    const c=CRIA.some(k=>r[k]),p=PREN.some(k=>r[k]);return c&&p?'MPC':c?'MC':p?'MP':'MATRIZ';};
  const palavra=(b,n)=>{const w=PALAVRA[b];if(w)return n===1?w[0]:w[1];return n===1?b:(/[AEIOU]$/.test(b)?b+'S':b+'ES');};
  function dadosAnimal(r,cols){
    const p=[];ORD_AN.forEach(([k,f])=>{const v=val(r,k);if(!v)return;p.push(typeof f==='function'?f(v):f+': '+(k==='pai'||k==='avo'||k==='mae'?U(v):v));});
    ['sexo','categoria','raca','pelagem','idade'].forEach(k=>{const v=val(r,k);if(v)p.push(U(v));});
    const c=[U(val(r,'cReg')),U(val(r,'cSexo')),val(r,'cNasc')&&'NASC: '+val(r,'cNasc'),val(r,'cIabcz')&&'IABCZ: '+val(r,'cIabcz'),val(r,'cDeca')&&'DECA: '+val(r,'cDeca'),val(r,'cPai')&&'PAI: '+U(val(r,'cPai'))].filter(Boolean);
    if(c.length)p.push('CRIA: '+c.join(' - '));
    const pr=[U(val(r,'status')),val(r,'cob')&&'COBERTURA: '+U(val(r,'cob')),val(r,'parto')&&'PREV. PARTO: '+U(val(r,'parto')),val(r,'pPai')&&'PAI DA PRENHEZ: '+U(val(r,'pPai')),val(r,'pIabcz')&&'IABCZ: '+val(r,'pIabcz'),val(r,'pDeca')&&'DECA: '+val(r,'pDeca')].filter(Boolean);
    if(pr.length)p.push('PRENHEZ: '+pr.join(' - '));
    return p.concat(extras(r,cols)).join(' - ');
  }
  function locDe(L){
    const r=L.rows.find(x=>x.loc)||{},o=L.rows.find(x=>x.obs)||{};
    const loc=on('loc')?String(L.loc!==undefined?L.loc:(r.loc||'')).trim():'';
    return [loc,val(o,'obs')].filter(Boolean).join(' ');
  }
  function textosDados(){
    const out=[],cols=FONTE.cols;
    FONTE.lotes.forEach(L=>{
      const cab=on('lote')&&L.lote?'LOTE '+pad(L.lote):'',loc=locDe(L);
      if(!ehAnimal(L)){
        L.rows.forEach(r=>{const q=val(r,'qtd'),sx=on('sexo')?r.sexo||'':'';
          const t=[cab,[q,sx?sexoPalavra(sx,q||'1'):''].filter(Boolean).join(' '),...ORD_LOTE.map(k=>k==='peso'?kg(U(val(r,k))):U(val(r,k))),...extras(r,cols)].filter(Boolean).join(' - ');
          if(t)out.push({t,loc});});
        return;}
      const n=L.rows.length,cont={};L.rows.forEach(r=>{const b=bichoDe(r);cont[b]=(cont[b]||0)+1;});
      const quem=Object.entries(cont).map(([b,k])=>k+' '+palavra(b,k)).join(' E ');
      const an=L.rows.map(r=>dadosAnimal(r,cols));
      const t=n===1?[cab,quem,an[0]].filter(Boolean).join(' - ')
        :[cab,quem].filter(Boolean).join(' - ')+an.map((d,k)=>{const a=on('animal')&&L.rows[k].animal?L.rows[k].animal:String(k+1);return ` - ANIMAL ${/^\d+$/.test(a)?a.padStart(2,'0'):U(a)}: ${d}`;}).join('');
      out.push({t,loc});
    });
    return out;
  }
  function textosVelho(){ // GC Geral, GC livre e objetos (APAE): o texto é o próprio GC
    const out=[],tipo=FONTE.velho;
    FONTE.rows.forEach((r,i)=>{const it=FONTE.items[i];if(!it)return;
      const t=tipo==='geral'?it.texto:tipo==='livre'?[it.loteTxt&&'LOTE '+it.loteTxt,it.t1,it.t2].filter(Boolean).join(' - ')
        :[it.loteTxt&&'LOTE '+it.loteTxt,it.item,...[r.e1,r.e2,r.e3,r.e4].map(v=>String(v||'').trim().replace(/\s*:\s*/,' '))].filter(Boolean).join(' - ');
      out.push({t,loc:it.local||''});});
    return out;
  }
  const textos=()=>!FONTE?[]:FONTE.tipo==='velho'?textosVelho():textosDados();
  function lista(){
    const pre=el('txLeilao').value.trim(),mai=el('txMai').checked,sep=el('txLinha').checked?':\n\n':': ';
    return textos().filter(x=>x&&x.t).map(({t,loc})=>{if(mai)t=t.toLocaleUpperCase('pt-BR');if(pre)t=pre+sep+t;return loc?t+'\n\n📍'+String(loc).trim():t;});
  }
  // ---- tabela de informações (liga/desliga cada coluna) ----
  function tabela(){
    const box=el('txCampos');
    if(!FONTE||FONTE.tipo!=='dados'||!FONTE.cols.length){box.hidden=true;box.innerHTML='';return;}
    const ex=id=>{for(const L of FONTE.lotes){if(id==='lote'&&L.lote)return L.lote;for(const r of L.rows)if(r[id])return r[id];}return '';};
    box.hidden=false;
    box.innerHTML=`<details open><summary>Informações no texto <small>(desmarque o que não quer que apareça)</small></summary><table><thead><tr><th></th><th>Informação</th><th>Exemplo da planilha</th></tr></thead><tbody>`+
      FONTE.cols.map(c=>`<tr class="${on(c.id)?'':'off'}"><td><input type="checkbox" data-id="${esc(c.id)}"${on(c.id)?' checked':''}></td><td>${esc(c.label)}</td><td>${c.vazia?'<i>vazia na planilha</i>':esc(ex(c.id))}</td></tr>`).join('')+
      `</tbody></table><div class="txcb"><button type="button" class="sec" data-t="1">Marcar todas</button><button type="button" class="sec" data-t="0">Desmarcar todas</button></div></details>`;
  }
  const salvaOff=()=>{};
  el('txCampos').addEventListener('change',e=>{const c=e.target.closest('input[data-id]');if(!c)return;
    if(c.checked)OFF.delete(c.dataset.id);else OFF.add(c.dataset.id);c.closest('tr').classList.toggle('off',!c.checked);salvaOff();mostra();});
  el('txCampos').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b||!FONTE||!FONTE.cols)return;
    FONTE.cols.forEach(c=>{if(b.dataset.t==='1')OFF.delete(c.id);else OFF.add(c.id);});salvaOff();tabela();mostra();});
  function copiar(t,b){
    const ok=()=>{if(!b)return;const o=b.textContent;b.textContent='✓ Copiado';setTimeout(()=>b.textContent=o,1400);};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,()=>velho(t,ok));else velho(t,ok);
  }
  function velho(t,ok){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');ok();}catch(e){}a.remove();}
  function mostra(){
    const L=lista(),box=el('txList');
    el('txBar').hidden=!L.length;el('txCount').textContent=`${L.length} texto${L.length===1?'':'s'}`;
    box.innerHTML=L.map((t,i)=>`<div class="txit"><textarea rows="3" data-i="${i}">${esc(t)}</textarea><button type="button" class="sec" data-c="${i}">📋 Copiar</button></div>`).join('');
    box.querySelectorAll('textarea').forEach(a=>{a.style.height='auto';a.style.height=a.scrollHeight+2+'px';});
  }
  el('txList').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;copiar(el('txList').querySelector(`textarea[data-i="${b.dataset.c}"]`).value,b);});
  const todos=()=>[...el('txList').querySelectorAll('textarea')].map(a=>a.value.trim()).filter(Boolean);
  el('txCopyAll').onclick=e=>copiar(todos().join('\n\n'),e.currentTarget);
  el('txBaixa').onclick=()=>download(new Blob([todos().join('\r\n\r\n')],{type:'text/plain;charset=utf-8'}),'TEXTOS_DOS_LOTES.txt');
  el('txLeilao').oninput=()=>{try{localStorage.setItem(LS,el('txLeilao').value);}catch(e){}mostra();};
  el('txMai').onchange=mostra;el('txLinha').onchange=mostra;el('txBicho').onchange=mostra;
  const mostraBicho=()=>{el('txBichoL').hidden=!(FONTE&&FONTE.tipo==='dados'&&FONTE.lotes.some(ehAnimal));};
  const msg=(t,err)=>{el('txMsg').innerHTML=t;el('txMsg').className='txmsg'+(err?' err':'');};
  let fonteVista=null;
  const atualiza=()=>{if(FONTE!==fonteVista){fonteVista=FONTE;if(FONTE&&FONTE.cols)OFF=new Set(FONTE.cols.filter(c=>c.vazia).map(c=>c.id));}tabela();mostraBicho();mostra();};
  // ---- fontes ----
  const doCatalogo=()=>{const raw=window.ccLotesRaw?window.ccLotesRaw():[];const heads=[],linhas=[],locs=[];
    raw.forEach(g=>g.rows.forEach((r,k)=>{Object.keys(r).forEach(h=>{if(!heads.includes(h))heads.push(h);});linhas.push(Object.assign({LOTE:g.lote},r));locs.push(k===0?g.loc:undefined);}));
    if(!heads.some(h=>semDe(h)==='lote'))heads.unshift('LOTE');
    return montaDados(window.ccNome(),heads,linhas,locs);};
  const doGerador=t=>{const cfg=t.cfg,v=tipoVelho(cfg);
    if(v)return {tipo:'velho',velho:v,nome:t.gc.title,cfg,rows:t.rows(),items:t.items()};
    const heads=cfg.columns.map(c=>semDe(c.label)?c.label:(SEM[c.key]?c.key:(c.key==='local'?'localizacao':c.key==='paiCria'?'paidacria':c.label)));
    const linhas=t.rows().map(r=>{const o={};cfg.columns.forEach((c,i)=>{o[heads[i]]=r[c.key];});return o;});
    return montaDados(t.gc.title,heads,linhas);};
  function opcoes(quer){
    const sel=el('txFonte'),atual=quer||sel.value;
    const tabs=TABS.filter(t=>t.items&&t.items().some(Boolean));
    const nCat=window.ccLotesN?window.ccLotesN():0;
    sel.innerHTML='<option value="">— escolha —</option>'+(nCat?`<option value="cat">Catálogo interativo: ${esc(window.ccNome())} (${nCat} lote${nCat===1?'':'s'})</option>`:'')+(FONTE&&FONTE.arquivo?`<option value="arq">Planilha: ${esc(FONTE.nome)}</option>`:'')+
      tabs.map(t=>{const n=t.items().filter(Boolean).length;return `<option value="${t.id}">Gerador ${esc(t.gc.title)} (${n} GC${n===1?'':'s'})</option>`;}).join('');
    if([...sel.options].some(o=>o.value===atual))sel.value=atual;
    if(!sel.value&&nCat){sel.value='cat';msg('');}
    if(sel.value==='cat')FONTE=doCatalogo();
    else if(sel.value&&sel.value!=='arq'){const t=TABS.find(x=>x.id===sel.value);if(t)FONTE=doGerador(t);}
    else if(!sel.value)FONTE=null;
    if(!tabs.length&&!nCat&&!(FONTE&&FONTE.arquivo))msg('Nada carregado ainda. Abra o catálogo interativo (aba Catálogos), importe a planilha do leilão ou preencha um gerador de GC.');
  }
  el('txFonte').onchange=()=>{const v=el('txFonte').value;msg('');
    if(!v)FONTE=null;else if(v==='cat')FONTE=doCatalogo();else if(v!=='arq'){const t=TABS.find(x=>x.id===v);if(t)FONTE=doGerador(t);}
    atualiza();};
  el('txCat').onclick=()=>el('txCatF').click();
  el('txCatF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!window.ccImportar)return;
    await window.ccImportar(f);if(!window.ccLotesN())return;
    opcoes('cat');msg(`Catálogo “${esc(window.ccNome())}” aberto: os textos saem dos lotes dele.`);atualiza();};
  el('txImp').onclick=()=>el('txFile').click();
  el('txFile').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{
      const {heads,linhas}=lerTudo(await lerPlanilha(await f.arrayBuffer(),f.name));
      const F=montaDados(f.name,heads,linhas);
      if(!F.lotes.length)throw new Error('Nenhuma linha com dados encontrada abaixo dos títulos.');
      FONTE=Object.assign(F,{arquivo:true});opcoes('arq');
      const nP=F.cols.filter(c=>!c.vazia).length;msg(`“${esc(f.name)}”: ${F.lotes.length} lote${F.lotes.length===1?'':'s'} e ${nP} coluna${nP===1?'':'s'} preenchida${nP===1?'':'s'}.`);atualiza();
    }catch(x){msg('⚠ '+esc(x.message||'Não consegui ler a planilha.'),true);}
  };
  // leitura dos lotes usada também pela Foto do lote (js/foto-do-lote.js)
  window.txDados={doCatalogo,doGerador,ehAnimal,bicho:r=>palavra(bichoDe(r,'auto'),1),
    doArquivo:async f=>{const {heads,linhas}=lerTudo(await lerPlanilha(await f.arrayBuffer(),f.name));return montaDados(f.name,heads,linhas);}};
  window.txAbrir=()=>{const antes=FONTE&&FONTE.cols?FONTE.cols.map(c=>c.id).join():null;opcoes();
    if(FONTE&&FONTE.cols&&FONTE.cols.map(c=>c.id).join()===antes)fonteVista=FONTE;atualiza();};
})();
