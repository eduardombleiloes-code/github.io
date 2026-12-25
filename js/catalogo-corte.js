/* ================= CATÁLOGO CORTE (leitor de planilha) ================= */
(()=>{
/* --- fontes do site: Regular=PopR, Medium=PopM, Bold e mais pesadas=PopB --- */
const FF=(w,s)=>`${s}px ${(+w)>=600?'PopB':(+w)>=500?'PopM':'PopR'}, Arial, sans-serif`;
const fontsOk=()=>document.fonts?Promise.all(['PopR','PopM','PopB'].map(f=>document.fonts.load('40px '+f))).catch(()=>{}):Promise.resolve();
/* --- ler planilha com o leitor offline do site (lerPlanilha/cellText) --- */
function load(f){
  if(/\.(json|catalogo|zip)$/i.test(f.name))return importarProjeto(f);
  f.arrayBuffer().then(buf=>lerPlanilha(buf,f.name)).then(wb=>{
    const ws=wb.Sheets[wb.SheetNames[0]];
    if(!ws||!ws['!ref'])throw new Error('A planilha está vazia.');
    const rg=XLSX.utils.decode_range(ws['!ref']),rows=[];
    for(let r=0;r<=rg.e.r;r++){const row=[];for(let c=0;c<=rg.e.c;c++)row.push(cellText(ws[XLSX.utils.encode_cell({r,c})]));rows.push(row);}
    let h=rows.findIndex(r=>r.some(v=>norm(v)==='LOTE'));if(h<0)h=0;
    parse(f.name,rows.slice(h));
  }).catch(err=>{out.innerHTML=`<p class="msg">Não consegui ler "${esc(f.name)}". ${esc(err&&err.message||'')}</p>`;});
}
/* --- gravar .xlsx simples (JSZip do site) --- */
async function makeXlsx(sheets){
  const X=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const col=c=>{let n='';c++;while(c>0){const m=(c-1)%26;n=String.fromCharCode(65+m)+n;c=Math.floor((c-1)/26);}return n;};
  const z=new JSZip();
  z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>');
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  z.file('xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>`<sheet name="${X(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>');
  z.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+`<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  z.file('xl/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
  sheets.forEach((s,i)=>{
    const cols=s.widths?'<cols>'+s.widths.map((w,c)=>`<col min="${c+1}" max="${c+1}" width="${w}" customWidth="1"/>`).join('')+'</cols>':'';
    const data=s.rows.map((r,ri)=>`<row r="${ri+1}">`+r.map((v,ci)=>v===''?'':`<c r="${col(ci)}${ri+1}" t="inlineStr"${ri===0&&s.boldHead?' s="1"':''}><is><t xml:space="preserve">${X(v)}</t></is></c>`).join('')+'</row>').join('');
    z.file(`xl/worksheets/sheet${i+1}.xml`,`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cols}<sheetData>${data}</sheetData></worksheet>`);
  });
  return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
/* --- PDF offline: páginas com uma imagem JPEG cada + links clicáveis (mesmos métodos que o jsPDF usava) --- */
function miniPDF(fmt0,ori0){
  const MM=72/25.4,pages=[];
  const dims=(f,o)=>{const a=Math.min(f[0],f[1]),b=Math.max(f[0],f[1]);return o==='landscape'?[b,a]:[a,b];};
  const add=(f,o)=>{const[w,h]=dims(f,o);pages.push({w,h,imgs:[],links:[]});};
  add(fmt0,ori0);
  const jpgSize=u=>{let i=2;while(i<u.length){if(u[i]!==0xFF){i++;continue;}const m=u[i+1];if(m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC)return[(u[i+7]<<8)|u[i+8],(u[i+5]<<8)|u[i+6]];i+=2+((u[i+2]<<8)|u[i+3]);}return[1,1];};
  return{
    addPage(f,o){add(f,o);},
    addImage(data,_t,x,y,w,h){const b=atob(data.split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const[iw,ih]=jpgSize(u);pages[pages.length-1].imgs.push({u,iw,ih,x,y,w,h});},
    link(x,y,w,h,o){pages[pages.length-1].links.push({x,y,w,h,url:o.url});},
    output(){
      const enc=new TextEncoder(),parts=[],off=[];let len=0;
      const put=s=>{const b=typeof s==='string'?enc.encode(s):s;parts.push(b);len+=b.length;};
      // reserva números: 1 catálogo, 2 páginas, depois por página: página, conteúdo, imagens, links
      let n=2;const plan=pages.map(p=>{const o={page:++n,cont:++n,imgs:p.imgs.map(()=>++n),links:p.links.map(()=>++n)};return o;});
      const total=n;const body={};
      body[1]='<< /Type /Catalog /Pages 2 0 R >>';
      body[2]=`<< /Type /Pages /Count ${pages.length} /Kids [${plan.map(o=>o.page+' 0 R').join(' ')}] >>`;
      const ps=s=>'('+String(s).replace(/[\\()]/g,m=>'\\'+m).replace(/[^\x20-\x7e]/g,c=>encodeURI(c))+')';
      pages.forEach((p,k)=>{const o=plan[k],W=p.w*MM,H=p.h*MM;
        const xo=o.imgs.map((id,i)=>`/Im${i} ${id} 0 R`).join(' ');
        body[o.page]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W.toFixed(2)} ${H.toFixed(2)}] /Resources << /XObject << ${xo} >> >> /Contents ${o.cont} 0 R${o.links.length?` /Annots [${o.links.map(l=>l+' 0 R').join(' ')}]`:''} >>`;
        const cs=p.imgs.map((im,i)=>`q ${(im.w*MM).toFixed(2)} 0 0 ${(im.h*MM).toFixed(2)} ${(im.x*MM).toFixed(2)} ${(H-(im.y+im.h)*MM).toFixed(2)} cm /Im${i} Do Q`).join('\n');
        body[o.cont]=[`<< /Length ${enc.encode(cs).length} >>\nstream\n`,cs,'\nendstream'];
        p.imgs.forEach((im,i)=>{body[o.imgs[i]]=[`<< /Type /XObject /Subtype /Image /Width ${im.iw} /Height ${im.ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.u.length} >>\nstream\n`,im.u,'\nendstream'];});
        p.links.forEach((l,i)=>{const x1=l.x*MM,y2=H-l.y*MM,x2=(l.x+l.w)*MM,y1=H-(l.y+l.h)*MM;
          body[o.links[i]]=`<< /Type /Annot /Subtype /Link /Rect [${x1.toFixed(2)} ${y1.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}] /Border [0 0 0] /A << /S /URI /URI ${ps(l.url)} >> >>`;});
      });
      put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
      for(let i=1;i<=total;i++){off[i]=len;put(`${i} 0 obj\n`);[].concat(body[i]).forEach(put);put('\nendobj\n');}
      const xref=len;
      put(`xref\n0 ${total+1}\n0000000000 65535 f \n`+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join(''));
      put(`trailer\n<< /Size ${total+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
      const outb=new Uint8Array(len);let p0=0;parts.forEach(b=>{outb.set(b,p0);p0+=b.length;});return outb.buffer;
    }
  };
}

const root=document.getElementById('catalogo');
const $=id=>document.getElementById('cc'+id);
const drop=$('drop'),input=$('file'),out=$('out'),tools=$('tools');
const BASE=['ANIMAL','NOME','REGISTRO','NASC','PESO'];
const MAT=['iABCZ','DECA','PAI','AVÔ MAT.'];
const CRIA=['CRIA REG','CRIA SEXO','CRIA iABCZ','CRIA DECA','CRIA NASC','CRIA PAI'];
const PREN=['STATUS','COBERTURA','PREV. PARTO','PAI DA PRENHEZ','PRENHEZ iABCZ','PRENHEZ DECA'];
const TYPES={
 'CORTE':{text:true},
 'TROPA':{text:true},
 'TOURO':{cols:['ANIMAL','REGISTRO','NASC','PESO','CE','iABCZ','DECA','PAI','AVÔ MAT.']},
 'MATRIZ':{cols:['ANIMAL','NOME','REGISTRO','NASC','PESO','iABCZ','DECA','PAI','AVÔ MAT.']},
 'MATRIZ + CRIA':{cols:[...BASE,...MAT,...CRIA],c:CRIA},
 'MATRIZ PRENHA':{cols:[...BASE,...MAT,...PREN],p:PREN},
 'MATRIZ PRENHA + CRIA':{cols:[...BASE,...MAT,...CRIA,...PREN],c:CRIA,p:PREN}
};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim();
const gv=(r,k)=>{if(!r)return '';if(r[k]!=null&&r[k]!=='')return String(r[k]);const n=norm(k);for(const kk in r)if(norm(kk)===n&&r[kk]!=='')return String(r[kk]);return '';};
const TN=Object.fromEntries(Object.keys(TYPES).map(k=>[norm(k),k]));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SEAL=['','ÚNICO','DUPLO','TRIPLO','QUÁDRUPLO','QUÍNTUPLO'];

drop.onclick=()=>input.click();
drop.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.click();}};
input.onchange=()=>{if(input.files[0])load(input.files[0]);input.value='';};
['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('over');}));
['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove('over');}));
drop.addEventListener('drop',e=>{if(e.dataTransfer.files[0])load(e.dataTransfer.files[0]);});
$('clear').onclick=()=>{out.innerHTML='';tools.classList.add('hidden');LOTES=[];EXTRA={};FOTO_OK=[];PEND=null;$('merge').classList.add('hidden');onLotes();};

let PLAN_NOME='',PEND=null;
function parse(file,rows){
  const head=(rows[0]||[]).map(h=>String(h).trim());
  const idx={};head.forEach((h,i)=>{if(h)idx[norm(h)]=i;});
  const data=[];let last='';
  rows.slice(1).forEach(r=>{
    const o={};head.forEach((h,i)=>{if(h)o[h]=String(r[i]??'').trim();});
    const vals=Object.entries(o).filter(([k,v])=>k!=='LOTE'&&v!=='');
    if(!vals.length)return;
    if(o.LOTE)last=o.LOTE;else o.LOTE=last;
    data.push(o);
  });
  const groups=[];
  data.forEach(o=>{const g=groups[groups.length-1];
    if(g&&g.lote===o.LOTE)g.rows.push(o);else groups.push({lote:o.LOTE,rows:[o]});});
  if(LOTES.length&&groups.length){ // já existe um catálogo: compara com a planilha nova e pergunta se junta ou substitui
    const tem=new Set(LOTES.map(g=>loteKey(g.lote))),novos=groups.filter(g=>!tem.has(loteKey(g.lote)));
    const naPlan=new Set(groups.map(g=>loteKey(g.lote))),retirados=LOTES.filter(g=>!naPlan.has(loteKey(g.lote)));
    const pos=new Map(LOTES.map((g,i)=>[loteKey(g.lote),i])),alterados=[];
    groups.forEach(g=>{const i=pos.get(loteKey(g.lote));if(i==null)return;const d=difLote(LOTES[i],g);if(d.length)alterados.push({i,g,d});});
    PEND={file,groups,novos,retirados,alterados};
    const partes=[novos.length&&`${novos.length} lote(s) novo(s)`,alterados.length&&`${alterados.length} alterado(s)`,retirados.length&&`${retirados.length} fora da planilha`].filter(Boolean);
    $('mergeT').textContent=`${file}: `+(partes.length?partes.join(' · '):'nada mudou em relação ao catálogo');
    $('mergeS').textContent=`${groups.length-novos.length} lote(s) desta planilha já estão no catálogo. Fotos, links e ajustes deles continuam como estão.`;
    mostraComparacao(PEND);
    $('merge').querySelector('[data-m="novos"]').disabled=!(novos.length||alterados.length||retirados.length);
    $('merge').classList.remove('hidden');$('merge').scrollIntoView({block:'nearest'});
    return;
  }
  LOTES=groups;EXTRA={};PLAN_NOME=file;renderLotes();autoLiberar();
}
/* --- comparar planilhas: o que mudou entre o catálogo aberto e a planilha nova --- */
function difLote(a,b){ // a = lote do catálogo, b = mesmo lote na planilha nova
  const d=[],ra=a.rows||[],rb=b.rows||[],vz=v=>v===''?'vazio':v;
  if(ra.length!==rb.length)d.push(`animais: ${ra.length} → ${rb.length}`);
  for(let k=0;k<Math.min(ra.length,rb.length);k++){
    const x=ra[k],y=rb[k],keys=[...new Set([...Object.keys(x),...Object.keys(y)])].filter(c=>norm(c)!=='LOTE');
    keys.forEach(c=>{const v1=String(x[c]??'').trim(),v2=String(y[c]??'').trim();if(v1!==v2)d.push(`${ra.length>1?'animal '+(k+1)+' · ':''}${c}: ${vz(v1)} → ${vz(v2)}`);});
  }
  return d;
}
function mostraComparacao(P){
  let box=document.getElementById('ccmergeD');
  if(!box){box=document.createElement('div');box.id='ccmergeD';box.className='mergedif';$('mergeS').after(box);}
  const lis=(arr,f)=>arr.slice(0,40).map(x=>`<li>${f(x)}</li>`).join('')+(arr.length>40?`<li>… e mais ${arr.length-40}</li>`:'');
  let h='';
  if(P.novos.length)h+=`<details open><summary>🆕 Lotes novos (${P.novos.length})</summary><ul>${lis(P.novos,g=>'Lote '+esc(g.lote))}</ul></details>`;
  if(P.alterados.length)h+=`<details open><summary>✏️ Lotes com dados alterados (${P.alterados.length})</summary><ul>${lis(P.alterados,a=>`<b>Lote ${esc(a.g.lote)}</b>: ${a.d.slice(0,6).map(esc).join(' · ')}${a.d.length>6?' …':''}`)}</ul>
    <label class="mck"><input type="checkbox" id="ccmergeUp" checked> Atualizar os dados desses lotes (fotos e links continuam)</label></details>`;
  if(P.retirados.length)h+=`<details open><summary>➖ Lotes do catálogo que não estão na planilha nova (${P.retirados.length})</summary><ul>${lis(P.retirados,g=>'Lote '+esc(g.lote))}</ul>
    <label class="mck"><input type="checkbox" id="ccmergeRm"> Tirar esses lotes do catálogo</label></details>`;
  box.innerHTML=h;box.hidden=!h;
}
const cmpLote=(a,b)=>{const na=parseInt(a,10),nb=parseInt(b,10);if(isNaN(na)!==isNaN(nb))return isNaN(na)?1:-1;if(na!==nb&&!isNaN(na))return na-nb;return String(a).localeCompare(String(b),'pt',{numeric:true});};
function renderLotes(){
  out.innerHTML='';
  LOTES.forEach((g,n)=>{
    out.insertAdjacentHTML('beforeend',`<section class="lote" id="ccg${n}"></section>`);
    draw(n,g,GLOBAL&&!g.manual?GLOBAL:(g.own||GLOBAL||''));
  });
  applyPhotos();onLotes();
  $('count').textContent=`${PLAN_NOME||'Catálogo'} · ${LOTES.length} lote(s)`;
  tools.classList.toggle('hidden',!LOTES.length);
  if(!LOTES.length)out.innerHTML='<p class="msg">Nenhum lote preenchido encontrado.</p>';
}
$('merge').querySelectorAll('button').forEach(b=>b.onclick=()=>{
  const m=b.dataset.m,P=PEND;PEND=null;$('merge').classList.add('hidden');if(!P||m==='nao')return;
  if(m==='tudo'){LOTES=P.groups;EXTRA={};PLAN_NOME=P.file;renderLotes();vToast(`Catálogo substituído: ${LOTES.length} lote(s).`);return;}
  // junta: os lotes que já existem ficam como estão (ou recebem os dados novos); os novos entram na ordem dos números
  const up=!!(document.getElementById('ccmergeUp')||{}).checked,rm=!!(document.getElementById('ccmergeRm')||{}).checked;
  let base=LOTES.map((g,i)=>({g,ex:EXTRA[i]}));
  if(up)P.alterados.forEach(a=>{base[a.i].g=Object.assign({},base[a.i].g,{rows:a.g.rows});});
  if(rm){const fora=new Set(P.retirados.map(g=>loteKey(g.lote)));base=base.filter(x=>!fora.has(loteKey(x.g.lote)));}
  const all=[...base,...P.novos.map(g=>({g}))];
  all.sort((a,b)=>cmpLote(a.g.lote,b.g.lote));
  LOTES=all.map(x=>x.g);EXTRA={};all.forEach((x,i)=>{if(x.ex)EXTRA[i]=x.ex;});
  renderLotes();vToast([`${P.novos.length} lote(s) novo(s)`,up&&P.alterados.length&&`${P.alterados.length} atualizado(s)`,rm&&P.retirados.length&&`${P.retirados.length} retirado(s)`].filter(Boolean).join(' · ')+`. Total: ${LOTES.length}.`);
});

function plural(sx,q){
  const s=norm(sx);const n=parseFloat(q);
  const base=s.startsWith('FEM')?'FÊMEA':s.startsWith('MAC')?'MACHO':sx.toUpperCase();
  return (n===1||!base||base==='')?base:(base.endsWith('O')||base.endsWith('A')?base+'S':base);
}
function gcText(t,r){
  const kg=v=>/^[\d.,]+$/.test(v)?v+'KG':v;
  const lead=[r.QTD,plural(r.SEXO||'',r.QTD),(r.CATEGORIA||'').toUpperCase()].filter(Boolean).join(' ');
  const rest=t==='CORTE'?[(r['RAÇA']||'').toUpperCase(),kg(r.PESO||'')]:[(r.PELAGEM||'').toUpperCase(),(r.IDADE||'').toUpperCase()];
  return ['LOTE '+r.LOTE,lead,...rest].filter(Boolean).join(' - ');
}

function table(cols,rows,def){
  const used=cols.filter(c=>rows.some(r=>r[c]));
  if(!used.length)return '';
  const cls=c=>def&&def.c&&def.c.includes(c)?' class="c"':def&&def.p&&def.p.includes(c)?' class="p"':'';
  const th=used.map(c=>`<th${cls(c)}>${esc(c)}</th>`).join('');
  const tr=rows.map((r,i)=>'<tr>'+used.map(c=>{
    let v=r[c];if(c==='ANIMAL'&&!v)v=String(i+1).padStart(2,'0');return `<td>${esc(v||'')}</td>`;}).join('')+'</tr>').join('');
  return `<div class="wrap"><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
}

const MATFIELDS=['NOME',...CRIA,...PREN];
const isMatriz=r=>!String(r.CE||'').trim();
function drawMixed(el,g){
  const mat=g.rows.filter(isMatriz),tou=g.rows.filter(r=>!isMatriz(r));
  const has=l=>mat.some(r=>l.some(c=>r[c]));
  const cria=has(CRIA),pren=has(PREN);
  const name=cria&&pren?'MATRIZ PRENHA + CRIA':cria?'MATRIZ + CRIA':pren?'MATRIZ PRENHA':'MATRIZ';
  const def={c:cria?CRIA:[],p:pren?PREN:[]};
  const cols=[...BASE,...MAT,...(cria?CRIA:[]),...(pren?PREN:[])];
  el.innerHTML=`<div class="lh"><div><strong>LOTE ${esc(g.lote)}</strong><small>${tou.length} touro(s) + ${mat.length} matriz(es)</small><span class="mix">DIVIDIDO · 1 PÁGINA POR ANIMAL</span></div></div>`+
   `<div class="sub">TOURO(S) · ${tou.length} <span>Modelo: Touro · 1 página por animal</span></div>`+table(TYPES['TOURO'].cols,tou)+
   `<div class="sub">MATRIZ(ES) · ${mat.length} · detectado: ${name} <span>Modelo: automático por animal (Matriz, + Cria, Prenha)</span></div>`+table(cols,mat,def);
}
function draw(n,g,t){
  const el=$('g'+n),def=TYPES[t],rows=g.rows;
  const mixed=rows.some(isMatriz)&&rows.some(r=>!isMatriz(r));
  g.type=mixed?'MISTO':t;
  if(mixed){drawMixed(el,g);onLotes();return;}
  const opts=['<option value="">Selecione o modelo…</option>',...tiposTema().map(k=>`<option${k===t?' selected':''}>${k}</option>`)].join('');
  let sub=rows.length+' linha(s)',body;
  if(!t){
    const all=Object.keys(rows[0]).filter(k=>k!=='LOTE');
    body=`<div class="hint">Escolha o modelo deste lote no seletor ao lado para organizar os dados.</div>`+table(all,rows);
  }else if(def.text){
    body=rows.map(r=>`<div class="gc">${esc(gcText(t,r))}</div>`).join('');
  }else{
    sub=(SEAL[rows.length]||rows.length+' ANIMAIS')+' · '+rows.length+' animal(is)'+(DIV[t]?' · '+rows.length+' página(s) no catálogo':'');
    body=table(def.cols,rows,def);
  }
  const locked=GLOBAL&&!g.manual;
  const btn=GLOBAL?`<button type="button" class="lk">${locked?'Trocar':'Voltar ao geral'}</button>`:'';
  el.innerHTML=`<div class="lh"><div><strong>LOTE ${esc(g.lote)}</strong><small>${esc(sub)}</small></div><div class="ctl">${btn}<select class="${t?'':'empty'}"${locked?' disabled':''} aria-label="Tipo do lote ${esc(g.lote)}">${opts}</select></div></div>${body}`;
  el.querySelector('select').onchange=e=>{g.own=e.target.value;draw(n,g,e.target.value);};
  const lk=el.querySelector('.lk');
  if(lk)lk.onclick=()=>{if(locked){g.manual=true;draw(n,g,t);}else{g.manual=false;draw(n,g,GLOBAL);}};
  onLotes();
}
// ---- Abas ----
root.querySelectorAll('.cctabs button').forEach(b=>b.onclick=()=>{
  root.querySelectorAll('.cctabs button').forEach(x=>x.classList.toggle('on',x===b));
  ['planilha','layout','fotos','links','modelos','gerar'].forEach(t=>$('tab-'+t).classList.toggle('hidden',t!==b.dataset.t));
});
// ---- Layout: fundo, capa e contracapa ----
const layout={bg:null,capa:null,contra:null,logo:null,art:null};
root.querySelectorAll('.up').forEach(box=>{
  const k=box.dataset.k,fi=box.querySelector('input');if(k.startsWith('sm'))return; // logos da Sesmarias: tratadas junto do modelo
  const set=f=>{
    if(!f||!f.type.startsWith('image/'))return;
    if(layout[k])URL.revokeObjectURL(layout[k].url);
    const url=URL.createObjectURL(f),img=new Image();
    img.onload=()=>{
      layout[k]={file:f,url,w:img.naturalWidth,h:img.naturalHeight};
      const r=img.naturalHeight/img.naturalWidth,ok=k==='logo'||(k==='art'?Math.abs(r-.5625)<.03:Math.abs(r-1.4142)<0.03);
      box.classList.add('has');
      box.innerHTML=`<img src="${url}" alt=""><div class="info">${esc(f.name)} · ${img.naturalWidth}×${img.naturalHeight}${ok?'':` <span class="warn">· fora da proporção ${k==='art'?'16:9 (a arte será cortada nas bordas)':'A4'}</span>`}</div><button type="button">Remover</button><input type="file" accept="image/*" hidden>`;
      box.querySelector('button').onclick=e=>{e.preventDefault();e.stopPropagation();clear();};
      bind();fundoMudou();
    };
    img.src=url;
  };
  const clear=()=>{
    if(layout[k])URL.revokeObjectURL(layout[k].url);
    layout[k]=null;box.classList.remove('has');box.innerHTML=box.dataset.t+'<input type="file" accept="image/*" hidden>';bind();fundoMudou();
  };
  const bind=()=>{const i=box.querySelector('input');i.onchange=()=>{set(i.files[0]);i.value='';};};
  bind();box._set=set;box._clear=clear;
  ['dragenter','dragover'].forEach(t=>box.addEventListener(t,e=>{e.preventDefault();box.classList.add('over');}));
  ['dragleave','drop'].forEach(t=>box.addEventListener(t,e=>{e.preventDefault();box.classList.remove('over');}));
  box.addEventListener('drop',e=>set(e.dataTransfer.files[0]));
});
// ---- Modelos: motor de desenho copiado do gerador de catálogo (canvas 1131x1600, campos com ajuste automático) ----
let LOTES=[],EXTRA={},FOTO_OK=[],selL=0,selK=null;
const LW=1131,LHT=1600;
const FAMW={'Poppins-Regular':400,'Poppins-Medium':500,'Poppins-Bold':700,'Poppins-ExtraBold':800,'Poppins-Black':900};
const mkF=(id,tpl,x,y,size,family,w=452.4,upper=true)=>({id,tpl,x,y,w,size,family,color:'#3d1702',align:'center',lh:1.05,fit:true,upper});
const defLay=()=>({photo:{x:186.5,y:1098,w:758,h:441,r:20},fields:[
  mkF('lote','LOTE',339,687,40,'Poppins-Regular'),
  mkF('num','{LOTEINFO}',339,735,160,'Poppins-Black'),
  mkF('qtd','{QUANTIDADE INFO}',339,892,160,'Poppins-Bold'),
  mkF('pesoL','PESO',-68,1029,30,'Poppins-Medium'),
  mkF('locL','LOCALIZAÇÃO',642,1027,30,'Poppins-Medium'),
  mkF('racaL','RAÇA',201,1029,30,'Poppins-Medium'),
  mkF('peso','{PESOINFO}',33.2,1000,30,'Poppins-Black',250),
  mkF('raca','{RAÇAINFO}',277.2,1000,30,'Poppins-ExtraBold',300),
  mkF('loc','{LOCALIZAZAOINFO}',653.2,1000,30,'Poppins-ExtraBold',430)]});
const defTropa=()=>({photo:{x:227.5,y:1140,w:676,h:383,r:20},fields:[
  mkF('lote','LOTE',339,687,40,'Poppins-Regular'),
  mkF('num','{LOTEINFO}',339,735,160,'Poppins-Black'),
  mkF('qtd','{QUANTIDADE INFO}',339,892,160,'Poppins-Bold'),
  mkF('catL','CATEGORIA',42,1068,30,'Poppins-Medium',180),
  mkF('idaL','IDADE',229,1068,30,'Poppins-Medium',120),
  mkF('pelL','PELAGEM',384,1068,30,'Poppins-Medium',230),
  mkF('locL','LOCALIZAÇÃO',674,1068,30,'Poppins-Medium',400),
  mkF('cat','{CATEGORIAINFO}',42,1038,30,'Poppins-ExtraBold',180),
  mkF('ida','{IDADEINFO}',229,1038,30,'Poppins-ExtraBold',120),
  mkF('pel','{PELAGEMINFO}',384,1038,30,'Poppins-ExtraBold',230),
  mkF('loc','{LOCALIZAZAOINFO}',674,1038,30,'Poppins-ExtraBold',400,false)]});
// --- Touro e Matriz: uma página por animal ---
const mkL=(id,tpl,x,y,size,family,w)=>({...mkF(id,tpl,x,y,size,family,w),align:'left'});
const mkB=(x,y,w,h)=>({x,y,w,h,r:36,lw:5,color:'#4a1e05'});
const shd=f=>(f.shadow=true,f);
const USA_FUNDO=t=>t==='CORTE'||t==='TROPA';
// ---- tema do catálogo: MB (todos os modelos) ou Capão de Angico (Touro e Matrizes, cores e logo do Capão) ----
let CC_TEMA='mb';
const tiposTema=()=>Object.keys(TYPES).filter(k=>CC_TEMA==='mb'||!USA_FUNDO(k));
const MATS=['MATRIZ','MATRIZ + CRIA','MATRIZ PRENHA','MATRIZ PRENHA + CRIA'];
const READY={CORTE:1,TROPA:1,TOURO:1,MISTO:1},DIV={TOURO:1,MISTO:1},LAYS={};MATS.forEach(t=>{READY[t]=1;DIV[t]=1;});
const matrizVar=r=>{const c=CRIA.some(k=>gv(r,k)),p=PREN.some(k=>gv(r,k));return c&&p?'MATRIZ PRENHA + CRIA':c?'MATRIZ + CRIA':p?'MATRIZ PRENHA':'MATRIZ';};
const layFor=t=>{const sm=CC_TEMA==='sesmarias'&&(t==='TOURO'||MATS.includes(t)),k=(sm?'S:':'')+t;return LAYS[k]||(LAYS[k]=Object.assign(t==='TROPA'?defTropa():sm?smLayout(t):(t==='TOURO'||MATS.includes(t))?designLayout(t):defLay(),{tipo:t}));};
const pageH=()=>LAY.h||LHT;
let LAY=layFor('CORTE'),selA=0;
// páginas de um lote: Corte/Tropa = 1 página; Touro/Matriz/Misto = 1 por animal
function pagesOf(g,i){
  if(!g||!READY[g.type])return[];
  if(!DIV[g.type])return[{i,a:null,t:g.type}];
  return g.rows.map((r,a)=>({i,a,t:g.type==='MISTO'?(isMatriz(r)?matrizVar(r):'TOURO'):g.type}));
}
function curPage(){const ps=pagesOf(LOTES[selL],selL);if(!ps.length)return null;if(selA>=ps.length)selA=0;return ps[ps[0].a==null?0:selA];}
function animEx(i,a){const ex=EXTRA[i]||(EXTRA[i]={}),m=ex.an||(ex.an={});return m[a]||(m[a]={});}
function pageEx(i,a){const ex=EXTRA[i]||(EXTRA[i]={});if(a==null)return ex;const an=animEx(i,a);return{img:an.img||ex.img,zoom:an.zoom||ex.zoom||1};}
const FNAME={lote:'Texto “LOTE”',num:'Número do lote',qtd:'Quantidade e sexo',pesoL:'Rótulo PESO',locL:'Rótulo LOCALIZAÇÃO',racaL:'Rótulo RAÇA',peso:'Peso',raca:'Raça',loc:'Localização',cat:'Categoria',catL:'Rótulo CATEGORIA',ida:'Idade',idaL:'Rótulo IDADE',pel:'Pelagem',pelL:'Rótulo PELAGEM',
  an:'Animal (número)',reg:'Registro do animal',ce:'CE',ceL:'Rótulo CE',nasc:'Nascimento',nascL:'Rótulo NASC',iab:'iABCZ',iabL:'Rótulo IABCZ',dec:'DECA',decL:'Rótulo DECA',pai:'Pai',paiL:'Rótulo PAI',avo:'Avô materno',avoL:'Rótulo AVÔ MATERNO'};
// --- desenho de um campo (mesma lógica do gerador) ---
const tpl=(s,row)=>String(s||'').replace(/\{([^}]+)\}/g,(m,k)=>{k=k.trim();return row&&row[k]!=null?row[k]:'';});
function fieldLines(f,row){let t=tpl(f.tpl,row);if(f.upper)t=t.toUpperCase();return t.split(/\n/);}
function applyFont(ctx,f,lines){
  const fw=FAMW[f.family]||700,set=sz=>{ctx.font=FF(fw,sz);};
  let size=f.size;ctx.textBaseline='top';
  if(f.fit&&f.w>0){for(let g=0;g<60;g++){set(size);const wid=Math.max(...lines.map(l=>ctx.measureText(l).width));if(wid<=f.w||size<f.size*(f.minS||.4))break;size-=Math.max(1,f.size*.02);}}
  set(size);return size;
}
function drawField(ctx,f,row){
  const lines=fieldLines(f,row);if(!lines.join(''))return;
  const size=applyFont(ctx,f,lines);
  ctx.fillStyle=f.color;
  const ax=f.align==='left'?f.x:f.align==='right'?f.x+f.w:f.x+f.w/2;
  ctx.textAlign=f.align;
  const y0=lineY0(f,size,lines);if(f.vmid)ctx.textBaseline='alphabetic';
  if(f.shadow){const o=size*.04;ctx.fillStyle='rgba(120,70,20,.3)';lines.forEach((l,i)=>ctx.fillText(l,ax+o,y0+i*size*(f.lh||1.05)+o));ctx.fillStyle=f.color;}
  lines.forEach((l,i)=>ctx.fillText(l,ax,y0+i*size*(f.lh||1.05)));
}
// vmid: f.y é o centro do texto (altura das maiúsculas ≈ 0,7 do tamanho na Poppins)
function lineY0(f,size,lines){return f.vmid?f.y+size*.35-(lines.length-1)*size*(f.lh||1.05)/2:f.y;}
const _mc=document.createElement('canvas').getContext('2d');
function visualBox(f,row){
  const lines=fieldLines(f,row);
  if(!lines.join(''))return{x:f.x,y:f.vmid?f.y-f.size*.5:f.y,w:f.w,h:f.size*1.2};
  const size=applyFont(_mc,f,lines);_mc.textAlign='left';if(f.vmid)_mc.textBaseline='alphabetic';
  let wid=0;lines.forEach(l=>{wid=Math.max(wid,_mc.measureText(l).width);});
  const m0=_mc.measureText(lines[0]),mL=_mc.measureText(lines[lines.length-1]);
  const asc=m0.actualBoundingBoxAscent!=null?m0.actualBoundingBoxAscent:-size*.05;
  const dsc=mL.actualBoundingBoxDescent!=null?mL.actualBoundingBoxDescent:size*.95;
  const y0=lineY0(f,size,lines),lastY=y0+(lines.length-1)*size*(f.lh||1.05),top=y0-asc,bot=lastY+dsc;
  const left=f.align==='left'?f.x:f.align==='right'?f.x+f.w-wid:f.x+(f.w-wid)/2;
  return{x:left,y:top,w:wid,h:Math.max(1,bot-top)};
}
function roundRect(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
// fundo fixo (textura + faixa) e a arte do leilão no topo, em 16:9 na largura toda
let BASEI=null,ARTI={url:'',img:null};
function baseImg(){if(!BASEI){BASEI={img:null};const im=new Image();im.onload=()=>{BASEI.img=im;fundoMudou();};im.src=IMG_FUNDO_CORTE;}return BASEI.img;}
function artReady(){
  const u=layout.art&&layout.art.url;
  if(!u){ARTI={url:'',img:null};return null;}
  if(ARTI.url!==u){ARTI={url:u,img:null};const im=new Image();im.onload=()=>{if(ARTI.url===u){ARTI.img=im;fundoMudou();}};im.src=u;}
  return ARTI.img;
}
function drawFundo(ctx){
  const bg=bgReady();if(bg){ctx.drawImage(bg,0,0,LW,LHT);return;}
  const b=baseImg();if(b)ctx.drawImage(b,0,0,LW,LHT);else{ctx.fillStyle='#f3d79c';ctx.fillRect(0,0,LW,LHT);}
  const AH=LW*9/16,a=artReady();
  if(a){const s=Math.max(LW/a.naturalWidth,AH/a.naturalHeight),w=a.naturalWidth*s,h=a.naturalHeight*s;ctx.save();ctx.beginPath();ctx.rect(0,0,LW,AH);ctx.clip();ctx.drawImage(a,(LW-w)/2,(AH-h)/2,w,h);ctx.restore();}
  else{ctx.fillStyle='rgba(116,64,26,.12)';ctx.fillRect(0,0,LW,AH);ctx.strokeStyle='rgba(116,64,26,.55)';ctx.setLineDash([14,10]);ctx.lineWidth=4;ctx.strokeRect(14,14,LW-28,AH-28);ctx.setLineDash([]);
    ctx.fillStyle='#74401a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='60px PopB, Arial, sans-serif';ctx.fillText('ARTE DO LEILÃO',LW/2,AH/2-24);ctx.font='30px PopM, Arial, sans-serif';ctx.fillText('envie na aba Layout (16:9)',LW/2,AH/2+36);}
}
function fundoMudou(){if(typeof redraw==='function')redraw();artPreview();if(typeof renderGerar==='function')renderGerar();}
function artPreview(){const c=document.getElementById('ccartPrev')||document.getElementById('artPrev');if(!c)return;const x=c.getContext('2d');x.clearRect(0,0,LW,LHT);drawFundo(x);}
let BGI={url:'',img:null};
function bgReady(){
  const u=layout.bg&&layout.bg.url;
  if(!u){BGI={url:'',img:null};return null;}
  if(BGI.url!==u){BGI={url:u,img:null};const im=new Image();im.onload=()=>{if(BGI.url===u){BGI.img=im;fundoMudou();}};im.src=u;}
  return BGI.img;
}
function renderPage(ctx,row,ex){
  // Touro e Matriz (5 modelos): design próprio, o fundo A4 nunca entra
  if(LAY.design){ctx.clearRect(0,0,LW,LAY.h);drawDesign(ctx,LAY,row,ex);return;}
  ctx.clearRect(0,0,LW,LHT);
  if(USA_FUNDO(LAY.tipo))drawFundo(ctx);else{ctx.fillStyle='#14213d';ctx.fillRect(0,0,LW,LHT);}
  const p=LAY.photo;ctx.save();
  if(p.r>0)roundRect(ctx,p.x,p.y,p.w,p.h,p.r);else{ctx.beginPath();ctx.rect(p.x,p.y,p.w,p.h);}
  ctx.clip();
  if(ex.img){const im=ex.img,z=ex.zoom||1,s=Math.max(p.w/im.naturalWidth,p.h/im.naturalHeight)*z,dw=im.naturalWidth*s,dh=im.naturalHeight*s;
    ctx.drawImage(im,p.x+(p.w-dw)/2,p.y+(p.h-dh)/2,dw,dh);}
  else{ctx.fillStyle='rgba(116,64,26,.16)';ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle='#74401a';ctx.font=`${p.h*.09}px Arial`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('sem foto',p.x+p.w/2,p.y+p.h/2);}
  ctx.restore();
  if(LAY.boxes&&LAY.showBoxes!==false)LAY.boxes.forEach(b=>{ctx.save();ctx.strokeStyle=b.color;ctx.lineWidth=b.lw;roundRect(ctx,b.x,b.y,b.w,b.h,b.r);ctx.stroke();ctx.restore();});
  LAY.fields.forEach(f=>drawField(ctx,f,row));
}
// ---- Modelos Touro / Matriz (design próprio, desenhado no canvas) ----
const DS_MB={gold:'#d9b25f',goldT:'#ebc77f',goldL:'#f2d79c',cream:'#fdf3dc',rust:'#8a3d14',ink:'#2a160b',dk3:'#3a1d10',cell:'#fdf3df',
  acc:'#ebc77f',bg0:'#f8e6bf',bg1:'#f1d8a5',top0:'#5b331b',top1:'#26130a',curva:'rgba(217,178,95,.55)',selo0:'#c4974a',selo1:'#f2d9a0',
  fotoBg:'#e9cf98',ph0:'#f7e4bb',ph1:'#e2c48c',phIc:'#8a5a2b',phTx:'#6b4220',bt0:'#4d2815',bt1:'#2a150b',bd0:'#2a150b',bd1:'#4e2a16',
  ci0:'#fdf4dd',ci1:'#e7cf9c',tt0:'#c39545',tt1:'#ecd08f',sep:'rgba(201,165,105,.75)',sombra:'rgba(60,30,10,.28)',sombraF:'rgba(40,20,5,.45)',
  ft0:'#26130a',ft1:'#3d2011',ftB:'#7a3a12'};
const DS_CAPAO={gold:'#d9b45a',goldT:'#d9b45a',goldL:'#a9c71c',cream:'#ffffff',rust:'#4a5a85',ink:'#0f2257',dk3:'#0f2257',cell:'#f7f9fd',
  acc:'#a9c71c',bg0:'#f4f7fc',bg1:'#e2e9f4',top0:'#1d3a80',top1:'#081536',curva:'rgba(169,199,28,.7)',selo0:'#b6923f',selo1:'#f1dc9e',
  fotoBg:'#dfe6f2',ph0:'#f3f6fb',ph1:'#d3dcec',phIc:'#33405f',phTx:'#33405f',bt0:'#1d3a80',bt1:'#0a1840',bd0:'#0a1840',bd1:'#1d3a80',
  ci0:'#ffffff',ci1:'#e3e9f3',tt0:'#b6923f',tt1:'#f1dc9e',sep:'rgba(217,180,90,.75)',sombra:'rgba(8,21,54,.28)',sombraF:'rgba(8,21,54,.45)',
  ft0:'#081536',ft1:'#13285e',ftB:'#a9c71c'};
const DS_SESMARIAS={gold:'#d2ac6d',goldT:'#d2ac6d',goldL:'#ecd3a2',cream:'#ffffff',rust:'#5a6390',ink:'#1f2b66',dk3:'#1f2b66',cell:'#f7f8fc',
  acc:'#e3c48e',bg0:'#f5f6fa',bg1:'#e3e7f1',top0:'#2e3f8a',top1:'#111940',curva:'rgba(210,172,109,.6)',selo0:'#b48f52',selo1:'#f0dcae',
  fotoBg:'#e1e5f0',ph0:'#f4f5fa',ph1:'#d6dbea',phIc:'#3a4573',phTx:'#3a4573',bt0:'#2e3f8a',bt1:'#111940',bd0:'#111940',bd1:'#2e3f8a',
  ci0:'#ffffff',ci1:'#e6e9f2',tt0:'#b48f52',tt1:'#f0dcae',sep:'rgba(210,172,109,.75)',sombra:'rgba(17,25,64,.28)',sombraF:'rgba(17,25,64,.45)',
  ft0:'#111940',ft1:'#24316f',ftB:'#d2ac6d'};
const DS_AURORA={gold:'#e3c9b1',goldT:'#e3c9b1',goldL:'#f3e3d4',cream:'#ffffff',rust:'#7a4a42',ink:'#5a0702',dk3:'#5a0702',cell:'#fdf9f6',
  acc:'#f1ddd2',bg0:'#fbf5f1',bg1:'#f0e2d8',top0:'#7e1309',top1:'#2c0301',curva:'rgba(227,201,177,.6)',selo0:'#c4a284',selo1:'#f6e9dc',
  fotoBg:'#efe2d8',ph0:'#fbf4ef',ph1:'#ead7c9',phIc:'#7a4a42',phTx:'#7a4a42',bt0:'#7e1309',bt1:'#3a0502',bd0:'#3a0502',bd1:'#7e1309',
  ci0:'#ffffff',ci1:'#f1e3d8',tt0:'#c4a284',tt1:'#f6e9dc',sep:'rgba(196,162,132,.8)',sombra:'rgba(58,5,2,.25)',sombraF:'rgba(58,5,2,.45)',
  ft0:'#2c0301',ft1:'#5a0702',ftB:'#e3c9b1'};
const DS_TEMAS={mb:DS_MB,capao:DS_CAPAO,sesmarias:DS_SESMARIAS,aurora:DS_AURORA};
const TEMA_INFO={capao:{nome:'Capão de Angico',href:'#capao'},sesmarias:{nome:'Nelore Sesmarias',href:'#sesmarias'},aurora:{nome:'Nelore Aurora',href:'#aurora'}};
const DS=Object.assign({},DS_MB);
const DTXT={selo:'MB LEILÕES',l1:'WWW.MBLEILOES.COM.BR',l2:''};
let LOGOI={url:'',img:null};
function logoReady(){
  const u=layout.logo?layout.logo.url:IMG_MB;
  if(!u){LOGOI={url:'',img:null};return null;}
  if(LOGOI.url!==u){LOGOI={url:u,img:null};const im=new Image();im.onload=()=>{if(LOGOI.url===u){LOGOI.img=im;redraw();}};im.src=u;}
  return LOGOI.img;
}
// posições de cada bloco (largura 1131; altura conforme o modelo)
function designLayout(t){
  const B=t!=='TOURO'&&t!=='MATRIZ',cria=t.includes('CRIA'),pren=t.includes('PRENHA');
  const L={design:t,B,fields:[]};
  const py=B?588:512,ph=B?542:560;
  L.photo={x:65,y:py,w:1001,h:ph,r:28};
  let y=py+ph+34;L.btn={x:301,y,w:529,h:66};y+=66+44;
  L.lab=y;y+=31;L.band=y;y+=88+48;L.stats=y;y+=148;
  L.secs=[];
  if(cria||pren){y+=40;if(cria){L.secs.push({k:'cria',y});y+=172;}if(pren){if(cria)y+=32;L.secs.push({k:'pren',y});y+=172;}y+=14;}else y+=44;
  L.foot=y;L.h=y+106+11;
  return L;
}
const setLS=(ctx,v)=>{if('letterSpacing' in ctx)ctx.letterSpacing=v+'px';};
function dSize(ctx,t,o){ // tamanho final (encolhe até caber em o.max)
  let s=o.size;const m=()=>{ctx.font=FF(o.w||700,s);setLS(ctx,(o.ls||0)*s/o.size);const w=ctx.measureText(t).width-(o.ls?(o.ls*s/o.size):0);setLS(ctx,0);return w;};
  let w=m();if(o.max)while(w>o.max&&s>o.size*(o.min||.3)){s-=Math.max(.5,o.size*.02);w=m();}
  return{s,w};
}
// texto com centro vertical em cy; encolhe para caber em o.max
function dText(ctx,t,x,cy,o){
  t=String(t==null?'':t);if(!t)return 0;
  const{s,w}=dSize(ctx,t,o);
  ctx.font=FF(o.w||700,s);setLS(ctx,(o.ls||0)*s/o.size);
  ctx.textBaseline='alphabetic';ctx.textAlign='left';
  const al=o.align||'center',x0=al==='left'?x:al==='right'?x-w:x-w/2,by=cy+s*.35;
  if(o.shadow){ctx.fillStyle=o.shadow;ctx.fillText(t,x0+s*.03,by+s*.045);}
  ctx.fillStyle=o.color;ctx.fillText(t,x0,by);setLS(ctx,0);
  return w;
}
const kgS=v=>/^[\d.,]+$/.test(v)?v+' KG':v;
function dTable(ctx,x,y,w,cols,o){
  const tot=cols.reduce((a,c)=>a+c[1],0),th=o.title?63:0,H=th+o.hh+o.bh,r=14;
  ctx.save();ctx.shadowColor=DS.sombra;ctx.shadowBlur=18;ctx.shadowOffsetY=6;roundRect(ctx,x,y,w,H,r);ctx.fillStyle=DS.cell;ctx.fill();ctx.restore();
  ctx.save();roundRect(ctx,x,y,w,H,r);ctx.clip();
  if(th){const g=ctx.createLinearGradient(x,0,x+w,0);g.addColorStop(0,DS.tt0);g.addColorStop(.5,DS.tt1);g.addColorStop(1,DS.tt0);ctx.fillStyle=g;ctx.fillRect(x,y,w,th);}
  ctx.fillStyle=DS.dk3;ctx.fillRect(x,y+th,w,o.hh);
  let cx=x;
  cols.forEach((c,i)=>{const cw=c[1]/tot*w;
    if(i){ctx.fillStyle=DS.sep;ctx.fillRect(cx-.75,y+th,1.5,o.hh+o.bh);}
    dText(ctx,c[0],cx+cw/2,y+th+o.hh/2,{size:o.hs,w:800,color:DS.goldT,max:cw-14});
    dText(ctx,c[2]||'-',cx+cw/2,y+th+o.hh+o.bh/2,{size:o.bs,w:700,color:DS.ink,max:cw-18});
    cx+=cw;});
  ctx.restore();
  roundRect(ctx,x,y,w,H,r);ctx.strokeStyle=DS.gold;ctx.lineWidth=3;ctx.stroke();
  if(th)dText(ctx,o.title,x+w/2,y+th/2+1,{size:28,w:800,color:DS.dk3,ls:3,max:w-40});
}
function drawDesign(ctx,L,row,ex){if(L.sesm){drawSesm(ctx,L,row,ex);return;}
  const W=LW,r=row._r||{},cx=W/2;
  // fundo bege + topo escuro com curva
  let g=ctx.createLinearGradient(0,0,0,L.h);g.addColorStop(0,DS.bg0);g.addColorStop(1,DS.bg1);ctx.fillStyle=g;ctx.fillRect(0,0,W,L.h);
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,0);ctx.lineTo(W,797);ctx.quadraticCurveTo(cx,893,0,797);ctx.closePath();
  g=ctx.createRadialGradient(cx,170,40,cx,300,1050);g.addColorStop(0,DS.top0);g.addColorStop(1,DS.top1);ctx.fillStyle=g;ctx.fill();
  ctx.beginPath();ctx.moveTo(W,797);ctx.quadraticCurveTo(cx,893,0,797);ctx.strokeStyle=DS.curva;ctx.lineWidth=2;ctx.stroke();
  // selo do topo
  ctx.save();ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=14;ctx.shadowOffsetY=4;
  g=ctx.createLinearGradient(457,0,674,0);g.addColorStop(0,DS.selo0);g.addColorStop(.5,DS.selo1);g.addColorStop(1,DS.selo0);
  roundRect(ctx,457,-30,217,82,18);ctx.fillStyle=g;ctx.fill();ctx.restore();
  dText(ctx,DTXT.selo,cx,25,{size:21,w:800,color:DS.dk3,ls:3,max:190});
  // logo
  const lg=logoReady();
  if(CC_TEMA!=='mb'){ // logo da fazenda à esquerda, MB à direita
    const cp=typeof imgs!=='undefined'&&imgs[CC_TEMA];
    if(cp&&CC_TEMA==='sesmarias'){ // logo horizontal: emblema do M e o nome ao lado (igual aos GCs)
      const w=cp.naturalWidth,h=Math.round(cp.naturalHeight*252/282),k=124/h,ew=w*k;ctx.drawImage(cp,0,0,w,h,40,100,ew,124);
      const x0=40+ew+14;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle='#ffffff';
      ctx.font='26px PopM';ctx.fillText('Nelore',x0,152);ctx.font='42px PopB';ctx.fillText('Sesmarias',x0-2,194);
      ctx.fillStyle=DS.gold;ctx.fillRect(x0,205,Math.min(380-x0,ctx.measureText('Sesmarias').width),3);
    }else if(cp){const s=Math.min(330/cp.naturalWidth,190/cp.naturalHeight),w=cp.naturalWidth*s,h=cp.naturalHeight*s;ctx.drawImage(cp,30+(330-w)/2,162-h/2,w,h);}
    if(lg){const h=200,w=h*lg.naturalWidth/lg.naturalHeight;ctx.drawImage(lg,W-55-w,78,w,h);}
  }else if(lg){const bw=150,bh=210,s=Math.min(bw/lg.naturalWidth,bh/lg.naturalHeight),w=lg.naturalWidth*s,h=lg.naturalHeight*s;ctx.drawImage(lg,60+(bw-w)/2,78+(bh-h)/2,w,h);}
  // lote
  dText(ctx,'LOTE',cx,90,{size:27,w:500,color:DS.acc,ls:4,max:300});
  dText(ctx,row.LOTEINFO,cx,166,{size:145,w:800,color:DS.cream,shadow:'rgba(0,0,0,.5)',max:620});
  // pílula do animal
  const an='ANIMAL '+row.ANIMALINFO,tag=row.TAGINFO;
  const a1=dSize(ctx,an,{size:22,w:700}),a2=tag?dSize(ctx,tag,{size:22,w:400}):{w:0};
  const cw=a1.w+(tag?24+a2.w:0),pw=Math.max(196,cw+100);
  roundRect(ctx,cx-pw/2,302,pw,55,27.5);ctx.strokeStyle=DS.gold;ctx.lineWidth=2.5;ctx.stroke();
  dText(ctx,an,cx-cw/2,329.5,{size:22,w:700,color:DS.cream,align:'left'});
  if(tag)dText(ctx,tag,cx-cw/2+a1.w+24,329.5,{size:22,w:400,color:DS.goldT,align:'left'});
  // título e REG/NASC
  const reg=gv(r,'REGISTRO'),nome=gv(r,'NOME'),nasc=gv(r,'NASC');
  dText(ctx,(L.B?(nome||reg):(reg||nome)).toUpperCase(),cx,426,{size:90,w:700,color:DS.cream,shadow:'rgba(0,0,0,.45)',max:980});
  if(L.B){
    const pair=(px,lb,v)=>{v=String(v||'-').toUpperCase();const k0={size:34,w:400},k1={size:40,w:700};
      let w0=dSize(ctx,lb,k0).w,w1=dSize(ctx,v,k1).w,tot=w0+10+w1,k=Math.min(1,440/tot);
      const s0=34*k,s1=40*k;w0*=k;w1*=k;tot=w0+10*k+w1;
      dText(ctx,lb,px-tot/2,517,{size:s0,w:400,color:DS.acc,align:'left'});
      dText(ctx,v,px-tot/2+w0+10*k,517,{size:s1,w:700,color:DS.cream,align:'left'});};
    pair(309,'REG:',reg);pair(805,'NASC:',nasc);
  }
  // foto
  const p=L.photo;
  ctx.save();ctx.shadowColor=DS.sombraF;ctx.shadowBlur=26;ctx.shadowOffsetY=10;roundRect(ctx,p.x,p.y,p.w,p.h,p.r);ctx.fillStyle=DS.fotoBg;ctx.fill();ctx.restore();
  ctx.save();roundRect(ctx,p.x,p.y,p.w,p.h,p.r);ctx.clip();
  if(ex&&ex.img){const im=ex.img,z=ex.zoom||1,s=Math.max(p.w/im.naturalWidth,p.h/im.naturalHeight)*z,dw=im.naturalWidth*s,dh=im.naturalHeight*s;ctx.drawImage(im,p.x+(p.w-dw)/2,p.y+(p.h-dh)/2,dw,dh);}
  else{const qx=p.x+p.w/2,qy=p.y+p.h/2;g=ctx.createRadialGradient(qx,qy,20,qx,qy,p.w*.62);g.addColorStop(0,DS.ph0);g.addColorStop(1,DS.ph1);ctx.fillStyle=g;ctx.fillRect(p.x,p.y,p.w,p.h);
    ctx.strokeStyle=DS.phIc;ctx.lineWidth=4;ctx.lineJoin='round';roundRect(ctx,qx-32,qy-72,64,50,7);ctx.stroke();
    ctx.beginPath();ctx.arc(qx-15,qy-58,5.5,0,7);ctx.stroke();
    ctx.beginPath();ctx.moveTo(qx-30,qy-25);ctx.lineTo(qx-6,qy-48);ctx.lineTo(qx+30,qy-25);ctx.stroke();
    dText(ctx,'FOTO DO ANIMAL',qx,qy+14,{size:30,w:700,color:DS.phTx,ls:4});
    dText(ctx,'Selecione e troque pela imagem do lote',qx,qy+56,{size:17,w:400,color:DS.phTx});}
  ctx.restore();
  roundRect(ctx,p.x,p.y,p.w,p.h,p.r);ctx.strokeStyle=DS.gold;ctx.lineWidth=5;ctx.stroke();
  // botão assistir ao vídeo
  const b=L.btn,by=b.y+b.h/2,n=34;
  ctx.beginPath();ctx.moveTo(b.x,by);ctx.lineTo(b.x+n,b.y);ctx.lineTo(b.x+b.w-n,b.y);ctx.lineTo(b.x+b.w,by);ctx.lineTo(b.x+b.w-n,b.y+b.h);ctx.lineTo(b.x+n,b.y+b.h);ctx.closePath();
  g=ctx.createLinearGradient(0,b.y,0,b.y+b.h);g.addColorStop(0,DS.bt0);g.addColorStop(1,DS.bt1);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=DS.gold;ctx.lineWidth=3;ctx.stroke();
  const bt='ASSISTIR AO VÍDEO',bw=dSize(ctx,bt,{size:26,w:800,ls:2}).w,bx=cx+14-bw/2;
  ctx.beginPath();ctx.moveTo(bx-30,by-9);ctx.lineTo(bx-17,by);ctx.lineTo(bx-30,by+9);ctx.closePath();ctx.fillStyle=DS.goldL;ctx.fill();
  dText(ctx,bt,bx,by,{size:26,w:800,color:DS.goldL,ls:2,align:'left'});
  // PAI x AVÔ MATERNO
  dText(ctx,'PAI',465,L.lab,{size:23,w:400,color:DS.rust,ls:2});
  dText(ctx,'AVÔ MATERNO',732,L.lab,{size:23,w:400,color:DS.rust,ls:2});
  const y0=L.band,bh=88,mc=y0+bh/2;
  g=ctx.createLinearGradient(0,0,W,0);g.addColorStop(0,DS.bd0);g.addColorStop(.5,DS.bd1);g.addColorStop(1,DS.bd0);
  [[-120,660],[600,700]].forEach(([x,w])=>{roundRect(ctx,x,y0,w,bh,bh/2);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=DS.gold;ctx.lineWidth=3;ctx.stroke();});
  ctx.save();ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=14;ctx.shadowOffsetY=5;
  ctx.beginPath();ctx.arc(cx,mc,52,0,7);g=ctx.createRadialGradient(cx-10,mc-12,5,cx,mc,52);g.addColorStop(0,DS.ci0);g.addColorStop(1,DS.ci1);ctx.fillStyle=g;ctx.fill();ctx.restore();
  ctx.beginPath();ctx.arc(cx,mc,52,0,7);ctx.strokeStyle=DS.gold;ctx.lineWidth=5;ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx-9,mc-9);ctx.lineTo(cx+9,mc+9);ctx.moveTo(cx+9,mc-9);ctx.lineTo(cx-9,mc+9);ctx.strokeStyle=DS.dk3;ctx.lineWidth=6;ctx.lineCap='round';ctx.stroke();ctx.lineCap='butt';
  dText(ctx,(gv(r,'PAI')||'-').toUpperCase(),495,mc,{size:34,w:700,color:DS.cream,align:'right',max:450});
  dText(ctx,(gv(r,'AVÔ MAT.')||gv(r,'AVÔ MATERNO')||'-').toUpperCase(),635,mc,{size:34,w:700,color:DS.cream,align:'left',max:460});
  // tabela principal
  const peso=gv(r,'PESO');
  if(L.B)dTable(ctx,309,L.stats,511,[['PESO',1,peso],['iABCZ',1,gv(r,'iABCZ')],['DECA',1,gv(r,'DECA')]],{hh:71,bh:77,hs:29,bs:40});
  else if(L.design==='TOURO')dTable(ctx,84,L.stats,963,[['PESO',252,kgS(peso)],['CE',251,gv(r,'CE')],['NASC',329,nasc],['iABCZ',251,gv(r,'iABCZ')],['DECA',252,gv(r,'DECA')]],{hh:66,bh:82,hs:29,bs:40});
  else dTable(ctx,175,L.stats,781,[['PESO',252,kgS(peso)],['NASC',329,nasc],['iABCZ',251,gv(r,'iABCZ')],['DECA',252,gv(r,'DECA')]],{hh:66,bh:82,hs:29,bs:40});
  // dados da cria / prenhez
  const U=v=>String(v||'').toUpperCase();
  L.secs.forEach(sc=>{
    let cols;
    if(sc.k==='cria')cols=[['REG',203,U(gv(r,'CRIA REG'))],['SEXO',154,U(gv(r,'CRIA SEXO'))],['iABCZ',143,gv(r,'CRIA iABCZ')],['DECA',106,gv(r,'CRIA DECA')],['NASC',202,gv(r,'CRIA NASC')],['PAI DA CRIA',499,U(gv(r,'CRIA PAI'))]];
    else{const ab=gv(r,'PRENHEZ iABCZ')||gv(r,'PRENHEZ DECA');
      cols=ab?[['STATUS',194,U(gv(r,'STATUS'))],['COBERTURA',190,gv(r,'COBERTURA')],['PREV. PARTO',381,U(gv(r,'PREV. PARTO'))],['PAI DA PRENHEZ',319,U(gv(r,'PAI DA PRENHEZ'))],['iABCZ',127,gv(r,'PRENHEZ iABCZ')],['DECA',96,gv(r,'PRENHEZ DECA')]]
             :[['STATUS',208,U(gv(r,'STATUS'))],['COBERTURA',208,gv(r,'COBERTURA')],['PREV. PARTO',446,U(gv(r,'PREV. PARTO'))],['PAI DA PRENHEZ',357,U(gv(r,'PAI DA PRENHEZ'))]];}
    dTable(ctx,67,sc.y,998,cols,{title:sc.k==='cria'?'DADOS DA CRIA':'DADOS DA PRENHEZ',hh:51,bh:58,hs:19,bs:21});
  });
  // rodapé
  const f=L.foot;
  g=ctx.createLinearGradient(0,0,W,0);g.addColorStop(0,DS.ft0);g.addColorStop(.5,DS.ft1);g.addColorStop(1,DS.ft0);ctx.fillStyle=g;ctx.fillRect(0,f,W,106);
  ctx.fillStyle=DS.gold;ctx.fillRect(0,f,W,3);ctx.fillStyle=DS.ftB;ctx.fillRect(0,f+106,W,11);
  // rodapé: com uma linha só, ela fica centralizada na faixa
  const L1=String(DTXT.l1||'').trim(),L2=String(DTXT.l2||'').trim();
  if(L1&&L2){dText(ctx,L1,cx,f+40,{size:25,w:800,color:DS.goldT,ls:2.5,max:W-80});dText(ctx,L2,cx,f+76,{size:16,w:600,color:DS.cream,ls:4,max:W-80});}
  else if(L1||L2)dText(ctx,L1||L2,cx,f+53,{size:26,w:800,color:DS.goldT,ls:3,max:W-80});
}
// ---- Sesmarias: modelo azul (círculo do lote, textos dourados, rodapé com logos) ----
// desenhado numa base de 1080 de largura e ampliado para a página (1131); logos da fazenda e da assessoria são opcionais
const SM={W:1080,H:1530,k:LW/1080,GOLD:'#d9a75f',NAVY:'#03213c'};
const SM_H=Math.round(SM.H*SM.k);
const SMLG={faz:null,ass:null,par:null};
(()=>{try{const o=JSON.parse(localStorage.getItem('ccSesmLogos')||'{}');['faz','ass'].forEach(k=>{if(o[k]){const im=new Image();im.onload=()=>{SMLG[k]=im;redraw();smCaixa(k);};im.src=o[k];}});}catch(e){}
  const p=new Image();p.onload=()=>{SMLG.par=p;redraw();};p.src='assets/img/parceiros-sesmarias.png';})();
function smSalvaLogo(k,url){try{const o=JSON.parse(localStorage.getItem('ccSesmLogos')||'{}');if(url)o[k]=url;else delete o[k];localStorage.setItem('ccSesmLogos',JSON.stringify(o));}catch(e){alert('Não deu para guardar a logo neste navegador (imagem grande demais). Use uma imagem menor.');}}
// caixas de envio das logos (aba Layout, só no catálogo Sesmarias)
function smCaixa(k){
  const box=root.querySelector('.up[data-k="sm'+k+'"]');if(!box)return;
  const tit=k==='faz'?'Logo da fazenda':'Logo da assessoria',dica=k==='faz'?'canto de cima, à esquerda · PNG sem fundo fica melhor':'rodapé, com o título “ASSESSORIA” · PNG sem fundo fica melhor';
  const im=SMLG[k];
  box.classList.toggle('has',!!im);
  box.innerHTML=im?`<img src="${im.src}" alt=""><div class="info">${tit} no catálogo</div><button type="button">Remover</button><input type="file" accept="image/*" hidden>`:`<b>${tit}</b><span>${dica}</span><input type="file" accept="image/*" hidden>`;
  const fi=box.querySelector('input'),bt=box.querySelector('button');
  if(bt)bt.onclick=e=>{e.preventDefault();e.stopPropagation();SMLG[k]=null;smSalvaLogo(k,null);smCaixa(k);redraw();if(typeof renderGerar==='function')renderGerar();};
  fi.onchange=()=>{const f=fi.files[0];if(!f||!f.type.startsWith('image/'))return;
    const u=URL.createObjectURL(f),i0=new Image();
    i0.onload=()=>{ // reduz para no máx. 800 px (cabe no armazenamento do navegador e não perde qualidade no PDF)
      const s=Math.min(1,800/Math.max(i0.naturalWidth,i0.naturalHeight)),c=document.createElement('canvas');
      c.width=Math.round(i0.naturalWidth*s);c.height=Math.round(i0.naturalHeight*s);c.getContext('2d').drawImage(i0,0,0,c.width,c.height);URL.revokeObjectURL(u);
      const url=c.toDataURL('image/png'),im2=new Image();im2.onload=()=>{SMLG[k]=im2;smSalvaLogo(k,url);smCaixa(k);redraw();if(typeof renderGerar==='function')renderGerar();};im2.src=url;};
    i0.src=u;};
  box.ondragover=e=>{e.preventDefault();box.classList.add('over');};box.ondragleave=()=>box.classList.remove('over');
  box.ondrop=e=>{e.preventDefault();box.classList.remove('over');const f=e.dataTransfer.files[0];if(f){const dt=new DataTransfer();dt.items.add(f);fi.files=dt.files;fi.onchange();}};
}
function smPainel(t=CC_TEMA){const sm=t==='sesmarias';const a=$('SmLogos'),b=$('DsPanel');if(a)a.classList.toggle('hidden',!sm);if(b)b.classList.toggle('hidden',sm);smCaixa('faz');smCaixa('ass');}
let SMTX=null;
function smTextura(){ // fundo azul com textura suave (gerado uma vez)
  if(SMTX)return SMTX;const{W,H}=SM,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#05294a');g.addColorStop(.45,'#0b3556');g.addColorStop(.78,'#032644');g.addColorStop(.9,'rgb(1,28,54)');g.addColorStop(1,'rgb(1,28,54)');x.fillStyle=g;x.fillRect(0,0,W,H);
  [[150,520,380,.10],[900,420,420,.08],[300,1100,380,.06],[860,1150,320,.05],[540,180,300,.05]].forEach(([cx,cy,r,a])=>{const rg=x.createRadialGradient(cx,cy,0,cx,cy,r);rg.addColorStop(0,`rgba(120,160,190,${a})`);rg.addColorStop(1,'rgba(120,160,190,0)');x.fillStyle=rg;x.fillRect(0,0,W,H);});
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  const camada=(cw,ch,al)=>{const t=document.createElement('canvas');t.width=cw;t.height=ch;const tx=t.getContext('2d'),d=tx.createImageData(cw,ch);
    for(let i=0;i<d.data.length;i+=4){const v=rnd()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;}tx.putImageData(d,0,0);
    x.save();x.globalAlpha=al;x.globalCompositeOperation='soft-light';x.imageSmoothingQuality='high';x.filter='blur(2px)';x.drawImage(t,0,0,W,H);x.restore();};
  camada(9,13,.25);camada(18,26,.2);camada(40,57,.12);camada(90,128,.06);
  x.save();x.globalAlpha=.03;x.strokeStyle='#bcd3e6';x.lineWidth=1.2;for(let k=-H;k<W;k+=14){x.beginPath();x.moveTo(k,0);x.lineTo(k+H,H);x.stroke();}x.restore();
  const gr=document.createElement('canvas');gr.width=W;gr.height=H;const gx=gr.getContext('2d'),gd=gx.createImageData(W,H);
  for(let i=0;i<gd.data.length;i+=4){const v=rnd()*255;gd.data[i]=gd.data[i+1]=gd.data[i+2]=v;gd.data[i+3]=255;}gx.putImageData(gd,0,0);
  x.save();x.globalAlpha=.04;x.globalCompositeOperation='overlay';x.drawImage(gr,0,0);x.restore();
  return SMTX=c;}
function smLayout(t){const L={design:t,sesm:true,B:t!=='TOURO'&&t!=='MATRIZ',fields:[],h:SM_H,photo:{x:105*SM.k,y:560*SM.k,w:870*SM.k,h:450*SM.k,r:30}};return L;}
function drawSesm(ctx,L,row,ex){
  const{W,GOLD,NAVY}=SM,r=row._r||{},U=v=>String(v||'').toUpperCase().trim(),D=v=>U(v)||'-';
  ctx.save();ctx.scale(SM.k,SM.k);
  const txt=(t,X,Y,o={})=>{t=String(t==null?'':t);if(!t)return;const s0=o.s||30,f=o.f||'PopB';let s=s0;ctx.font=`${s}px ${f}`;
    if(o.max)while(s>12&&ctx.measureText(t).width>o.max){s-=1;ctx.font=`${s}px ${f}`;}
    ctx.fillStyle=o.c||'#fff';ctx.textAlign=o.a||'center';ctx.textBaseline='alphabetic';ctx.fillText(t,X,Y);};
  const rr=(X,Y,w,h,q)=>{ctx.beginPath();ctx.roundRect(X,Y,w,h,q);};
  ctx.drawImage(smTextura(),0,0);
  // topo: círculo branco com o lote e selo do tipo
  ctx.beginPath();ctx.arc(540,10,238,0,7);ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.arc(540,10,200,0,7);ctx.fillStyle='#fff';ctx.fill();
  const lote=/^\d+$/.test(row.LOTEINFO||'')?String(+row.LOTEINFO):(row.LOTEINFO||'');
  txt('LOTE',540,52,{s:34,c:NAVY,f:'PopM'});txt(lote,540,160,{s:120,c:GOLD,max:330});
  const n=row._n||1,tp=n<=1?'INDIVIDUAL':(SEAL[n]||n+' ANIMAIS'),st=`${tp}   ANIMAL ${row.ANIMALINFO||'01'}`;
  ctx.font='24px PopB';const sw=ctx.measureText(st).width+30;rr(1012-sw,102,sw,36,12);ctx.fillStyle=GOLD;ctx.fill();txt(st,1012-sw/2,129,{s:24,c:NAVY});
  if(SMLG.faz){const im=SMLG.faz,s=Math.min(230/im.naturalWidth,120/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;ctx.drawImage(im,30+(230-w)/2,150-h/2,w,h);}
  // blocos
  const nomeReg=(nome,reg,nasc,y,ns,rs)=>{txt(U(nome),540,y,{s:ns,max:960});txt(D(reg),320,y+rs*2,{s:rs,c:GOLD,max:400});txt('REGISTRO',320,y+rs*2+40*rs/52,{s:Math.round(24*Math.min(1,rs/46))});
    txt(D(nasc),740,y+rs*2,{s:rs,c:GOLD,max:400});txt('NASCIMENTO',740,y+rs*2+40*rs/52,{s:Math.round(24*Math.min(1,rs/46))});return y+rs*2+40*rs/52;};
  const foto=(y,h)=>{const X=105,w=870;L.photo={x:X*SM.k,y:y*SM.k,w:w*SM.k,h:h*SM.k,r:30};
    ctx.save();rr(X,y,w,h,30);ctx.clip();
    if(ex&&ex.img){const im=ex.img,z=ex.zoom||1,s=Math.max(w/im.naturalWidth,h/im.naturalHeight)*z,dw=im.naturalWidth*s,dh=im.naturalHeight*s;ctx.drawImage(im,X+(w-dw)/2,y+(h-dh)/2,dw,dh);}
    else{ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(X,y,w,h);txt('FOTO DO ANIMAL',540,y+h/2,{s:30,c:'rgba(255,255,255,.7)'});txt('Selecione e troque pela imagem do lote',540,y+h/2+40,{s:18,f:'PopM',c:'rgba(255,255,255,.6)'});}
    ctx.restore();rr(X,y,w,h,30);ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=3;ctx.stroke();return y+h;};
  const stats=(Lst,y,s=56,lab=24)=>{Lst=Lst.filter(v=>v[0]&&v[0]!=='-');const m=Lst.length;if(!m)return y-s;
    const xs=m>=4?[152,405,670,938]:m===3?[300,540,780]:m===2?[380,700]:[540];
    Lst.slice(0,4).forEach(([v,l],i)=>{txt(v,xs[i],y,{s,c:GOLD,max:m>=4?240:300});txt(l,xs[i],y+lab+14,{s:lab});});return y+lab+14;};
  const gene=(pai,avo,y,h=50,s=22)=>{rr(87,y,413,h,h/2);ctx.fillStyle='#fff';ctx.fill();txt(D(pai),488,y+h/2+s*.36,{s,c:NAVY,a:'right',max:385});
    txt('X',540,y+h/2+10,{s:26,f:'PopM'});rr(578,y,415,h,h/2);ctx.fillStyle=GOLD;ctx.fill();txt(D(avo),598,y+h/2+s*.36,{s,c:NAVY,a:'left',max:385});
    const g=Math.round(s*1.35)+4;txt('PAI',482,y+h+g,{s:s+2,a:'right'});txt('AVÔ MATERNO',598,y+h+g,{s:s+2,a:'left'});return y+h+g;};
  const titulo=(t,y)=>txt(t,540,y,{s:28,c:GOLD});
  const kg=v=>v&&/^[\d.,]+$/.test(v)?v+' KG':U(v);
  const A={nome:gv(r,'NOME')||gv(r,'REGISTRO'),reg:gv(r,'REGISTRO'),nasc:gv(r,'NASC'),peso:kg(gv(r,'PESO')),ce:gv(r,'CE'),iabcz:gv(r,'iABCZ'),deca:gv(r,'DECA'),pai:gv(r,'PAI'),avo:gv(r,'AVÔ MAT.')||gv(r,'AVÔ MATERNO')};
  const C={nome:gv(r,'CRIA NOME')||gv(r,'CRIA REG'),reg:gv(r,'CRIA REG'),nasc:gv(r,'CRIA NASC'),peso:kg(gv(r,'CRIA PESO')),iabcz:gv(r,'CRIA iABCZ'),deca:gv(r,'CRIA DECA'),sexo:U(gv(r,'CRIA SEXO')),pai:gv(r,'CRIA PAI'),avo:gv(r,'CRIA AVÔ MAT.')||gv(r,'PAI')};
  const st3=[[A.peso,'PESO'],[A.iabcz,'IABCZ'],[A.deca,'DECA']],stC=[[C.peso,'PESO'],[C.iabcz,'IABCZ'],[C.deca,'DECA'],[C.sexo,'SEXO']];
  const pren=(y,h)=>{rr(22,y,1036,h,40);ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=2;ctx.stroke();
    const a=y+h*.3,b=y+h*.74,cob=gv(r,'COBERTURA'),sts=U(gv(r,'STATUS')),ia=/IA|INSEM|FIV|TE\b|IATF/.test(sts);
    const l1=[[U(gv(r,'PAI DA PRENHEZ')),'PAI DA PRENHEZ',350,520],[gv(r,'PRENHEZ iABCZ'),'IABCZ',780,200],[gv(r,'PRENHEZ DECA'),'DECA',960,140]].filter(v=>v[0]);
    const l2=[[cob,ia||!sts?'DATA INSEMINAÇÃO':'COBERTURA'],[U(gv(r,'PREV. PARTO')),'PREV. PARTO'],[sts,'STATUS']].filter(v=>v[0]);
    if(l1.length===1)l1[0][2]=540;l1.forEach(([v,l,X,m])=>{txt(v,X,a,{s:24,c:GOLD,max:m});txt(l,X,a+26,{s:22});});
    const xs=l2.length===1?[540]:l2.length===2?[335,710]:[230,540,850];l2.forEach(([v,l],i)=>{txt(v,xs[i],b,{s:24,c:GOLD,max:l2.length===3?290:500});txt(l,xs[i],b+26,{s:22});});};
  const crias=(y,o)=>{titulo('DADOS DA CRIA',y+o.t);txt(U(C.nome)||'-',540,y+o.n,{s:o.ns,max:960});
    txt(D(C.reg),320,y+o.r,{s:o.rs,c:GOLD,max:400});txt('REGISTRO',320,y+o.r+o.rl,{s:o.ls});txt(D(C.nasc),740,y+o.r,{s:o.rs,c:GOLD,max:400});txt('NASCIMENTO',740,y+o.r+o.rl,{s:o.ls});
    const z=stats(stC,y+o.st,o.rs,o.ls);return gene(C.pai,C.avo,z+o.gp,o.gh,o.gs);};
  const t=L.design;let y;
  if(t==='TOURO'||t==='MATRIZ'){
    y=nomeReg(A.nome,A.reg,A.nasc,365,78,52);y=foto(y+42,458);
    stats(t==='TOURO'?[[A.peso,'PESO'],[A.ce?(/^[\d.,]+$/.test(A.ce)?A.ce+' CM':U(A.ce)):'','CE'],[A.iabcz,'IABCZ'],[A.deca,'DECA']]:st3,y+105);gene(A.pai,A.avo,y+205);
  }else if(t==='MATRIZ PRENHA'){
    y=nomeReg(A.nome,A.reg,A.nasc,330,72,46);y=foto(y+36,440);y=stats(st3,y+76,50);y=gene(A.pai,A.avo,y+22,42,20);
    titulo('DADOS DA PRENHEZ',y+56);pren(y+80,178);
  }else if(t==='MATRIZ + CRIA'){
    y=nomeReg(A.nome,A.reg,A.nasc,300,66,40);y=foto(y+24,320);y=stats(st3,y+62,44,21);y=gene(A.pai,A.avo,y+16,36,19);
    ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(60,y+28);ctx.lineTo(1020,y+28);ctx.stroke();
    crias(y,{t:68,n:130,ns:54,r:188,rs:38,rl:26,ls:21,st:278,gp:14,gh:36,gs:18});
  }else{ // MATRIZ PRENHA + CRIA
    y=nomeReg(A.nome,A.reg,A.nasc,288,58,36);y=foto(y+18,250);y=stats(st3,y+52,38,19);y=gene(A.pai,A.avo,y+12,32,17);
    y=crias(y,{t:40,n:90,ns:42,r:136,rs:30,rl:24,ls:18,st:208,gp:10,gh:30,gs:16});
    titulo('DADOS DA PRENHEZ',y+38);pren(y+52,140);
  }
  // rodapé: realização (Sesmarias), leiloeira (MB), transmissão (Canal do Boi), parceiros e, se tiver, assessoria
  const G=[];const im=typeof imgs!=='undefined'?imgs:{};
  if(im.sesmarias)G.push(['REALIZAÇÃO',(c,x0,y0,h)=>{const s=im.sesmarias,sh=s.naturalHeight*252/282,w=h*s.naturalWidth/sh;
    const t2=document.createElement('canvas');t2.width=Math.ceil(w);t2.height=h;const q=t2.getContext('2d');q.drawImage(s,0,0,s.naturalWidth,sh,0,0,w,h);q.globalCompositeOperation='source-in';q.fillStyle=GOLD;q.fillRect(0,0,w,h);c.drawImage(t2,x0,y0);return w;},h=>h*im.sesmarias.naturalWidth/(im.sesmarias.naturalHeight*252/282)]);
  if(im.mb)G.push(['LEILOEIRA',(c,x0,y0,h)=>{const w=h*im.mb.naturalWidth/im.mb.naturalHeight;c.drawImage(im.mb,x0,y0,w,h);return w;},h=>h*im.mb.naturalWidth/im.mb.naturalHeight]);
  if(im.canal)G.push(['TRANSMISSÃO',(c,x0,y0,h)=>{const sw=im.canal.naturalWidth*.45,w=h*sw/im.canal.naturalHeight;c.drawImage(im.canal,0,0,sw,im.canal.naturalHeight,x0,y0,w,h);return w;},h=>h*im.canal.naturalWidth*.45/im.canal.naturalHeight]);
  if(SMLG.par)G.push(['PARCEIROS',(c,x0,y0,h)=>{const hh=h*.82,w=hh*SMLG.par.naturalWidth/SMLG.par.naturalHeight;c.drawImage(SMLG.par,x0,y0+(h-hh)/2,w,hh);return w;},h=>h*.82*SMLG.par.naturalWidth/SMLG.par.naturalHeight]);
  if(SMLG.ass)G.push(['ASSESSORIA',(c,x0,y0,h)=>{const a=SMLG.ass,w=Math.min(h*a.naturalWidth/a.naturalHeight,200),hh=w*a.naturalHeight/a.naturalWidth;c.drawImage(a,x0,y0+(h-hh)/2,w,hh);return w;},h=>Math.min(h*SMLG.ass.naturalWidth/SMLG.ass.naturalHeight,200)]);
  const fy=1440,lh=66,gap=46,ws=G.map(g=>Math.max(g[2](lh),90));let tot=ws.reduce((a,b)=>a+b,0)+gap*(G.length-1),k2=Math.min(1,1000/tot);
  let fx=540-tot*k2/2;
  G.forEach((g,i)=>{const w=ws[i]*k2,h=lh*k2;txt(g[0],fx+w/2,fy-10,{s:13});const real=g[2](h);g[1](ctx,fx+(w-real)/2,fy,h);
    if(i<G.length-1){ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(fx+w+gap*k2/2,fy-24,1.5,h+30);}fx+=w+gap*k2;});
  ctx.restore();
}

[['dSelo','selo'],['dL1','l1'],['dL2','l2']].forEach(([id,k])=>{const i=$(id);if(!i)return;i.value=DTXT[k];i.oninput=()=>{DTXT[k]=i.value;redraw();};});
// --- dados do lote -> campos {...} do modelo ---
const GRP=['','','DUPLA','TRIO','QUARTETO','QUINTETO','SEXTETO'];
function rowOf(g,x,a){
  const r=g.rows[a||0]||g.rows[0],kg=v=>/^[\d.,]+$/.test(v)?v+'KG':v;
  const an=gv(r,'ANIMAL')||String((a||0)+1);
  return{LOTEINFO:/^\d+$/.test(g.lote)?g.lote.padStart(2,'0'):g.lote,'QUANTIDADE INFO':[/^\d+$/.test(r.QTD||'')?r.QTD.padStart(2,'0'):r.QTD,plural(r.SEXO||'',r.QTD)].filter(Boolean).join(' '),CATEGORIAINFO:(r.CATEGORIA||'').toUpperCase(),IDADEINFO:(r.IDADE||'').toUpperCase(),PELAGEMINFO:(r.PELAGEM||'').toUpperCase(),PESOINFO:kg(gv(r,'PESO')),'RAÇAINFO':(r['RAÇA']||'').toUpperCase(),LOCALIZAZAOINFO:x.loc!==undefined?x.loc:(r['LOCALIZAÇÃO']||''),
    ANIMALINFO:/^\d+$/.test(an)?an.padStart(2,'0'):an,REGISTROINFO:gv(r,'REGISTRO')||gv(r,'NOME'),NOMEINFO:gv(r,'NOME'),CEINFO:gv(r,'CE'),NASCINFO:gv(r,'NASC'),IABCZINFO:gv(r,'iABCZ'),DECAINFO:gv(r,'DECA'),PAIINFO:gv(r,'PAI'),AVOINFO:gv(r,'AVÔ MAT.')||gv(r,'AVÔ MATERNO'),TAGINFO:GRP[g.rows.length]||'',_n:g.rows.length,_r:r};
}
const rowNow=()=>rowOf(LOTES[selL],EXTRA[selL]||{},(curPage()||{}).a);
const TNAME={CORTE:'Corte',TROPA:'Tropa',TOURO:'Touro',MATRIZ:'Matriz','MATRIZ + CRIA':'Matriz + Cria','MATRIZ PRENHA':'Matriz Prenha','MATRIZ PRENHA + CRIA':'Matriz Prenha + Cria',MISTO:'Misto'};
function chipInfo(g){
  if(READY[g.type]){const n=pagesOf(g,0).length;return[TNAME[g.type]+' · '+(DIV[g.type]?n+' pág.':'pronto'),1];}
  return g.type?[g.type+' · a definir',0]:['Sem tipo',0];
}
function onLotes(){renderModelos();renderFotoLotes();renderLinks();if(typeof renderGerar==='function')renderGerar();}
function setFoto(f){
  if(!f||!f.type.startsWith('image/'))return;
  const p=curPage(),t=p&&p.a!=null?animEx(selL,p.a):(EXTRA[selL]||(EXTRA[selL]={}));
  if(t.foto)URL.revokeObjectURL(t.foto);
  t.foto=URL.createObjectURL(f);t.src=null;
  const im=new Image();im.onload=()=>{t.img=im;redraw();};im.src=t.foto;
}
// --- tela ---
function redraw(){
  repAgenda();
  const cv=$('cv'),p=curPage();if(!cv||!p)return;
  LAY=layFor(p.t);
  renderPage(cv.getContext('2d'),rowNow(),pageEx(selL,p.a));
  placeOverlay();
}
const objOf=k=>k==='p'?LAY.photo:typeof k==='string'?(LAY.showBoxes!==false&&LAY.boxes||[])[+k.slice(1)]:LAY.fields[k];
const keyOf=d=>d==='p'||d[0]==='b'?d:+d;
function buildOverlay(){
  if(LAY.design){$('ov').innerHTML='';return;}
  const bx=LAY.boxes&&LAY.showBoxes!==false?LAY.boxes.map((b,i)=>`<div class="ob" data-i="b${i}"><i class="rs"></i></div>`).join(''):'';
  $('ov').innerHTML=bx+LAY.fields.map((f,i)=>`<div class="ob" data-i="${i}"></div>`).join('')+'<div class="ob ph" data-i="p"><i class="rs"></i></div>';
}
function placeOverlay(){
  const ov=$('ov');if(!ov)return;const row=rowNow();
  ov.querySelectorAll('.ob').forEach(el=>{
    const k=keyOf(el.dataset.i),o=objOf(k);if(!o)return;
    const b=typeof k==='number'?visualBox(o,row):o;
    el.style.left=b.x/LW*100+'%';el.style.top=b.y/pageH()*100+'%';el.style.width=Math.max(b.w,24)/LW*100+'%';el.style.height=Math.max(b.h,24)/pageH()*100+'%';
    el.classList.toggle('sel',k===selK);
  });
}
function bindOv(){
  const ov=$('ov');
  ov.onpointerdown=e=>{
    const el=e.target.closest('.ob');
    if(!el){if(selK!==null){selK=null;placeOverlay();renderProps();}return;}
    const key=keyOf(el.dataset.i),rs=e.target.classList.contains('rs');
    if(selK!==key){selK=key;renderProps();}
    const o=objOf(key),R=ov.getBoundingClientRect(),k=LW/R.width,sx=e.clientX,sy=e.clientY,s0={...o};
    el.setPointerCapture(e.pointerId);
    const mv=ev=>{
      const dx=(ev.clientX-sx)*k,dy=(ev.clientY-sy)*k;
      if(rs){o.w=Math.max(60,s0.w+dx);o.h=Math.max(key==='p'?40:20,s0.h+dy);}else{o.x=s0.x+dx;o.y=s0.y+dy;}
      redraw();
    };
    const up=()=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);};
    el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);
    redraw();e.preventDefault();
  };
}
// sem lotes: mostra todos os modelos prontos, com a imagem padrão e sem nada preenchido
// abre a imagem do modelo em tela cheia (clique, Esc ou × fecham)
function verModelo(c,nome){
  const o=document.createElement('div');o.className='mzoom';
  o.innerHTML='<button type="button" class="mzx" aria-label="Fechar">×</button><img alt=""><div class="mzn"></div>';
  o.querySelector('img').src=c.toDataURL('image/png');o.querySelector('.mzn').textContent=nome;
  const fecha=()=>{o.remove();document.removeEventListener('keydown',k);if(document.fullscreenElement===o)document.exitFullscreen().catch(()=>{});};
  const k=e=>{if(e.key==='Escape')fecha();};
  o.onclick=fecha;document.addEventListener('keydown',k);document.body.appendChild(o);
  if(o.requestFullscreen)o.requestFullscreen().catch(()=>{});
  o.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&o.isConnected)fecha();});
}
let GAL_T=0;
function galeriaModelos(box){
  const tipos=(CC_TEMA==='mb'?['CORTE','TROPA']:[]).concat(['TOURO',...MATS]),salva=LAY,vazio={lote:'',rows:[{}]};
  box.innerHTML='<p class="msg">Nenhum lote carregado ainda. Estes são os modelos disponíveis; carregue a planilha na aba Planilha para preencher.</p><div class="mgal"></div>';
  const gal=box.querySelector('.mgal');
  tipos.forEach(t=>{
    LAY=layFor(t);const c=document.createElement('canvas');c.width=LW;c.height=pageH();
    try{renderPage(c.getContext('2d'),rowOf(vazio,{},DIV[t]?0:null),{});}catch(e){}
    const f=document.createElement('figure');f.className='mgalf';f.appendChild(c);
    const cap=document.createElement('figcaption');cap.textContent=TNAME[t]||t;f.appendChild(cap);gal.appendChild(f);
    c.title='Clique para ver em tela cheia';c.onclick=()=>verModelo(c,TNAME[t]||t);
  });
  LAY=salva;
  // fundo e logo carregam depois: redesenha quando estiverem prontos
  if((!baseImg()||!logoReady())&&GAL_T<20){GAL_T++;setTimeout(()=>{if(!LOTES.length)renderModelos();},300);}else GAL_T=0;
}
function renderModelos(){
  const bar=$('mBar'),box=$('mBody');if(!bar)return;
  const mg=bar.parentNode;
  if(!LOTES.length){bar.innerHTML='';bar.style.display='none';mg.style.gridTemplateColumns='1fr';galeriaModelos(box);return;}
  bar.style.display='';mg.style.gridTemplateColumns='';
  if(selL>=LOTES.length)selL=0;
  // lista de lotes ao lado; no lote escolhido, os animais (Touro/Matriz) aparecem embaixo dele
  const rol=bar.scrollTop;
  bar.innerHTML=`<div class="mlh">LOTES (${LOTES.length})</div>`+LOTES.map((g,i)=>{const[s,ok]=chipInfo(g);
    let h=`<button type="button" class="mli${i===selL?' on':''}${ok?' ok':''}" data-i="${i}"><b>Lote ${esc(g.lote)}</b><small>${esc(s)}</small></button>`;
    if(i===selL&&READY[g.type]){const pp=pagesOf(g,i);if(pp.length&&pp[0].a!=null){const ex0=EXTRA[i]||{};
      h+=pp.map((q,k)=>`<button type="button" class="mli mani${k===selA?' on':''}" data-a="${k}"><b>Animal ${esc(rowOf(g,ex0,q.a).ANIMALINFO)}</b><small>${esc(TNAME[q.t]||q.t)}</small></button>`).join('');}}
    return h;}).join('');
  bar.scrollTop=rol;
  bar.querySelectorAll('.mli:not(.mani)').forEach(b=>b.onclick=()=>{if(selL!==+b.dataset.i){selL=+b.dataset.i;selA=0;}renderModelos();});
  bar.querySelectorAll('.mani').forEach(b=>b.onclick=()=>{selA=+b.dataset.a;renderModelos();});
  const g=LOTES[selL];
  if(!READY[g.type]){
    box.innerHTML=`<p class="msg">${g.type?`O modelo para “${esc(g.type)}” ainda não foi criado. Prontos: Corte, Tropa, Touro e os modelos de Matriz.`:'Escolha o tipo deste lote na aba Planilha para ver o modelo.'}</p>`;return;
  }
  const ps=pagesOf(g,selL),p=curPage(),div=p.a!=null;
  LAY=layFor(p.t);if(selK!==null&&!objOf(selK))selK=null;
  const ex=EXTRA[selL]||(EXTRA[selL]={}),row=rowOf(g,ex,p.a);
  const aBar='';
  let side;
  if(div){
    const an=animEx(selL,p.a);
    side=`<h3>LOTE ${esc(g.lote)} · ANIMAL ${esc(row.ANIMALINFO)} · ${p.t}</h3><p class="lead" style="font-size:.8rem">Página ${selA+1} de ${ps.length}. A foto escolhida na aba Fotos vale para todos os animais do lote; aqui você troca só a deste animal.</p><label>Zoom da foto<input type="range" id="ccmZoom" min="1" max="3" step="0.05" value="${an.zoom||ex.zoom||1}"></label><button type="button" id="ccmFoto">Foto só deste animal…</button><button type="button" id="ccmFotoX"${an.foto?'':' disabled'}>Voltar à foto do lote</button><input type="file" id="ccmFotoIn" accept="image/*" hidden>`;
  }else{
    side=`<h3>DADOS DO LOTE ${esc(g.lote)}</h3><label>Localização<input type="text" id="ccmLoc" value="${esc(row.LOCALIZAZAOINFO)}" placeholder="ex.: 100KM de Cuiabá"></label><label>Zoom da foto<input type="range" id="ccmZoom" min="1" max="3" step="0.05" value="${ex.zoom||1}"></label><button type="button" id="ccmFoto">Escolher foto do gado…</button><button type="button" id="ccmFotoX">Remover foto</button><input type="file" id="ccmFotoIn" accept="image/*" hidden>`;
  }
  box.innerHTML=aBar+`<div class="mrow"><div class="stagewrap"><div class="cvbox" style="aspect-ratio:${LW}/${pageH()}"><canvas id="cccv" width="${LW}" height="${pageH()}"></canvas><div id="ccov"></div></div>${layout.bg||layout.art||LAY.design?'':'<p class="msg">Envie a arte do leilão na aba Layout para completar o topo da página.</p>'}</div>`+
   `<div class="mside"><div class="panel">${side}</div><div class="panel" id="ccmProps"></div></div></div>`;
  if(div){
    const an=animEx(selL,p.a);
    $('mZoom').oninput=e=>{an.zoom=+e.target.value;redraw();};
    $('mFotoX').onclick=()=>{if(an.foto)URL.revokeObjectURL(an.foto);an.foto=null;an.img=null;renderModelos();};
  }else{
    $('mLoc').oninput=e=>{ex.loc=e.target.value;redraw();};
    $('mZoom').oninput=e=>{ex.zoom=+e.target.value;redraw();};
    $('mFotoX').onclick=()=>{if(ex.foto)URL.revokeObjectURL(ex.foto);ex.foto=null;ex.img=null;redraw();};
  }
  $('mFoto').onclick=()=>$('mFotoIn').click();
  $('mFotoIn').onchange=e=>{setFoto(e.target.files[0]);e.target.value='';if(div)setTimeout(()=>{const x=$('mFotoX');if(x)x.disabled=false;},0);};
  buildOverlay();bindOv();
  const ovp=$('ov');
  ovp.addEventListener('dragover',e=>e.preventDefault());
  ovp.addEventListener('drop',e=>{e.preventDefault();setFoto(e.dataTransfer.files[0]);});
  renderProps();redraw();
}
function renderProps(){
  const box=$('mProps');if(!box)return;
  if(LAY.design){box.innerHTML='<h3>MODELO FIXO</h3><p class="lead">Neste modelo cada informação tem lugar fixo: textos longos só diminuem para caber. O logo e os textos do selo e do rodapé ficam na aba Layout. O botão “Assistir ao vídeo” e a foto abrem o link do lote no PDF.</p>';return;}
  const reset='<button type="button" id="ccmReset">Layout padrão</button>';
  if(selK===null){
    box.innerHTML='<h3>CAMPO</h3><p class="lead">Clique num campo do modelo para ajustar. Arraste para mover.</p>'+
      (LAY.boxes?`<label><input type="checkbox" id="ccmBx"${LAY.showBoxes!==false?' checked':''}> Desenhar as molduras (desmarque se o fundo já tiver)</label>`:'')+reset;
    const bx=$('mBx');if(bx)bx.onchange=()=>{LAY.showBoxes=bx.checked;buildOverlay();redraw();};
  }
  else if(selK==='p'){
    const p=LAY.photo;
    box.innerHTML=`<h3>CAMPO: ÁREA DA FOTO</h3><label>Arredondamento<input type="range" id="ccpR" min="0" max="80" value="${p.r}"></label><p class="lead">Arraste para mover e use o canto azul para mudar o tamanho.</p>`+reset;
    $('pR').oninput=e=>{p.r=+e.target.value;redraw();};
  }else if(typeof selK==='string'){
    const b=objOf(selK);
    box.innerHTML=`<h3>CAMPO: MOLDURA</h3><label>Arredondamento<input type="range" id="ccbR" min="0" max="80" value="${b.r}"></label><label>Espessura da linha<input type="range" id="ccbL" min="1" max="20" value="${b.lw}"></label><label>Cor<input type="color" id="ccbC" value="${b.color}"></label><p class="lead">Arraste para mover e use o canto azul para mudar o tamanho.</p>`+reset;
    $('bR').oninput=e=>{b.r=+e.target.value;redraw();};
    $('bL').oninput=e=>{b.lw=+e.target.value;redraw();};
    $('bC').oninput=e=>{b.color=e.target.value;redraw();};
  }else{
    const f=LAY.fields[selK];
    box.innerHTML=`<h3>CAMPO: ${esc(FNAME[f.id]||f.id).toUpperCase()}</h3><label>Tamanho<input type="range" id="ccfS" min="10" max="260" value="${Math.round(f.size)}"></label><label>Largura da caixa (o texto diminui para caber nela)<input type="range" id="ccfW" min="60" max="${LW}" value="${Math.round(f.w)}"></label><label>Fonte<select id="ccfF">${Object.keys(FAMW).map(k=>`<option${k===f.family?' selected':''}>${k}</option>`).join('')}</select></label><label>Cor<input type="color" id="ccfC" value="${f.color}"></label><button type="button" id="ccfCen">Centralizar na página</button>`+reset;
    $('fS').oninput=e=>{f.size=+e.target.value;redraw();};
    $('fW').oninput=e=>{f.w=+e.target.value;redraw();};
    $('fF').onchange=e=>{f.family=e.target.value;redraw();};
    $('fC').oninput=e=>{f.color=e.target.value;redraw();};
    $('fCen').onclick=()=>{f.x=(LW-f.w)/2;redraw();};
  }
  $('mReset').onclick=()=>{const t=curPage().t;LAYS[t]=null;LAYS['S:'+t]=null;LAY=layFor(t);selK=null;buildOverlay();renderProps();redraw();};
}
fontsOk().then(()=>redraw());
root.querySelector('.cctabs button[data-t="modelos"]').addEventListener('click',renderModelos);
renderModelos();
// ---- Baixar planilha modelo ----
const MODELO_COLS=["LOTE","ANIMAL","QTD","SEXO","CATEGORIA","RAÇA","PELAGEM","IDADE","NOME","REGISTRO","NASC","PESO","LOCALIZAÇÃO","OBSERVAÇÃO","CE","iABCZ","DECA","PAI","AVÔ MAT.","CRIA REG","CRIA SEXO","CRIA iABCZ","CRIA DECA","CRIA NASC","CRIA PAI","STATUS","COBERTURA","PREV. PARTO","PAI DA PRENHEZ","PRENHEZ iABCZ","PRENHEZ DECA"];
const MODELO_AJUDA=[["Como preencher"],[""],["Preencha a aba Lotes (uma linha por lote ou por animal). Não altere os títulos da linha 1."],["O modelo (tipo) de cada lote é escolhido no site, ao lado de cada lote."],["LOTE pode ficar em branco nas linhas seguintes: elas herdam o lote de cima."],["NASC no formato dd/mm/aaaa. Decimais com vírgula."],[""],["CORTE: LOTE, QTD, SEXO, CATEGORIA, RAÇA, PESO, LOCALIZAÇÃO"],["TROPA: LOTE, QTD, SEXO, CATEGORIA, PELAGEM, IDADE, LOCALIZAÇÃO"],["TOURO (com CE): LOTE, ANIMAL, REGISTRO, NASC, PESO, CE, iABCZ, DECA, PAI, AVÔ MAT."],["MATRIZ (sem CE): LOTE, ANIMAL, NOME, REGISTRO, NASC, PESO, iABCZ, DECA, PAI, AVÔ MAT."],["MATRIZ + CRIA: dados da matriz + colunas CRIA"],["MATRIZ PRENHA: dados da matriz + STATUS, COBERTURA, PREV. PARTO, PAI DA PRENHEZ (PRENHEZ iABCZ e PRENHEZ DECA opcionais)"],["MATRIZ PRENHA + CRIA: matriz + colunas CRIA + colunas da prenhez"],[""],["NOME aparece em destaque nos modelos com cria/prenhez; sem NOME, usa o REGISTRO."],["OBSERVAÇÃO (opcional) não aparece no catálogo: vai só no Texto dos lotes, junto da localização (ex.: sentido Jaciara)."]];
$('btModelo').onclick=async()=>{
  const blob=await makeXlsx([{name:'Lotes',rows:[MODELO_COLS],widths:MODELO_COLS.map(c=>Math.max(12,c.length+4)),boldHead:true},{name:'Instruções',rows:MODELO_AJUDA,widths:[110]}]);
  download(blob,'PLANILHA_GC_UNICA.xlsx');
};
// ---- Modelo geral ----
let GLOBAL='';
const gm=$('gModel');
const gmOpts=()=>{gm.innerHTML='<option value="">Escolher individualmente</option>'+tiposTema().map(k=>`<option${k===GLOBAL?' selected':''}>${k}</option>`).join('');};gmOpts();
gm.onchange=()=>{GLOBAL=gm.value;LOTES.forEach((g,n)=>{g.manual=false;draw(n,g,GLOBAL||g.own||'');});};
// ---- Fotos: vídeos -> frames -> lote ----
const PHOTOS={};
const loteKey=s=>{const m=String(s).match(/(\d+)([A-Za-z]?)(?![A-Za-z0-9])/);return m?String(parseInt(m[1],10))+m[2].toUpperCase():String(s).trim().toUpperCase();};
function parseLotes(text,raw){
  let t=String(text);
  if(!raw){t=t.replace(/\.[^.]+$/,'');const i=t.search(/lote/i);if(i>=0)t=t.slice(i+4);}
  const toks=[...t.matchAll(/(\d+)([A-Za-z]?)(?![A-Za-z0-9])/g)].map(m=>m[1]+m[2].toUpperCase());
  return[...new Map(toks.map(x=>[loteKey(x),x])).values()];
}
const vids=[];let vuid=0,vchain=Promise.resolve(),fxToastT;
const vfmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function vToast(m){const e=$('fxToast');e.textContent=m;e.classList.add('on');clearTimeout(fxToastT);fxToastT=setTimeout(()=>e.classList.remove('on'),3500);}
const ev1=(el,ev,ms=25000)=>new Promise((ok,no)=>{
  const d=()=>{clearTimeout(to);el.removeEventListener(ev,a);el.removeEventListener('error',b);};
  const a=()=>{d();ok();},b=()=>{d();no(new Error('decode'));};
  const to=setTimeout(()=>{d();no(new Error('timeout'));},ms);
  el.addEventListener(ev,a,{once:true});el.addEventListener('error',b,{once:true});
});
async function vEl(v){if(!v.vid){const e=document.createElement('video');e.preload='auto';e.muted=true;e.playsInline=true;e.src=v.url;await ev1(e,'loadedmetadata');v.vid=e;}return v.vid;}
const vLock=(v,fn)=>{const r=(v.q||Promise.resolve()).then(async()=>fn(await vEl(v)));v.q=r.catch(()=>{});return r;};
async function vSeek(e,t){if(Math.abs(e.currentTime-t)>.001){e.currentTime=t;await ev1(e,'seeked');}}
function vShot(e,w){const c=document.createElement('canvas'),W=w||e.videoWidth;c.width=W;c.height=Math.round(W*e.videoHeight/e.videoWidth);c.getContext('2d').drawImage(e,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',w?.8:.95));}
let vSel=null;
const vOrd=v=>{const t=parseLotes(v.file.name)[0];const n=t?parseInt(t,10):NaN;return isNaN(n)?1e9:n;};
function vEscolher(v){vSel=v;vSide();const w=$('vWrap');if(w&&w.getBoundingClientRect().top<0)w.scrollIntoView({block:'start'});}
function vVG(){
  const box=$('vVG'),gr=$('vVGgrid');if(!box)return;
  box.classList.toggle('hidden',!vids.length);if(!vids.length){gr.innerHTML='';return;}
  $('vVGn').textContent=`(${vids.filter(v=>v.picked!=null).length}/${vids.length} com foto)`;
  const cards=[];
  vids.forEach(v=>{
    const toks=parseLotes(v.sec.querySelector('.fxl').value,true),nome=toks.length?'Lote '+toks.join(', '):v.file.name.replace(/\.[^.]+$/,'');
    const idx=v.picked!=null?v.picked:(v.rank?v.rank[0]:null),f=idx!=null?v.frames[idx]:null,pos=v.rank&&idx!=null?v.rank.indexOf(idx)+1:0;
    const fig=document.createElement('figure');fig.className='vgc'+(v.picked!=null?' ok':'')+(v.vgBusy?' busy':'');
    let est;
    if(!v.rank)est=v.sec.querySelector('.fxst').textContent||'Na fila…';
    else if(v.picked==null)est=toks.length?'sem foto · clique para usar esta':'digite o lote do vídeo para escolher';
    else est=(pos===1?'★ mais nítida':`${pos}ª mais nítida`)+` · ${f?f.t.toFixed(1)+'s':''} · ${pos}/${v.rank.length}`;
    fig.innerHTML=`<button type="button" class="vgimg" title="Clique para trocar pela próxima foto">${f?'<img alt=""><i>trocar ›</i>':'<span></span>'}</button><figcaption><b></b><small></small><span class="vgb"><button type="button" class="prev" title="Voltar para a anterior">‹</button><button type="button" class="abre">ver frames</button></span></figcaption>`;
    if(f)fig.querySelector('img').src=f.url;else fig.querySelector('.vgimg span').textContent=est;
    fig.querySelector('b').textContent=nome;fig.querySelector('b').title=v.file.name;fig.querySelector('small').textContent=est;
    fig.querySelector('.prev').disabled=!(v.rank&&v.picked!=null);
    fig.querySelector('.vgimg').onclick=()=>vTroca(v,1);
    fig.querySelector('.prev').onclick=()=>vTroca(v,-1);
    fig.querySelector('.abre').onclick=()=>{vEscolher(v);$('vWrap').scrollIntoView({block:'start',behavior:'smooth'});};
    cards.push(fig);
  });
  gr.replaceChildren(...cards);
}
async function vTroca(v,dir){ // clique: próxima foto mais nítida; ‹: anterior
  if(!v.rank||v.vgBusy)return;
  if(!parseLotes(v.sec.querySelector('.fxl').value,true).length){vEscolher(v);vToast('Digite o lote deste vídeo antes de escolher a foto.');return;}
  const n=v.rank.length;let alvo;
  if(v.picked==null)alvo=v.rank[0];
  else{const k=v.rank.indexOf(v.picked);alvo=v.rank[((k<0?0:k)+dir+n)%n];}
  v.vgBusy=true;vVG();
  try{await vPick(v,alvo,false);}finally{v.vgBusy=false;vVG();}
}
function vSide(){
  const sd=$('vSide'),w=$('vWrap');if(!sd)return;
  w.hidden=!vids.length;$('vDrop').classList.toggle('small',vids.length>0);if(!vids.length){sd.innerHTML='';vVG();return;}
  if(!vSel||!vids.includes(vSel))vSel=vids[0];
  const rol=sd.scrollTop,feitos=vids.filter(v=>v.picked!=null).length;
  sd.innerHTML=`<div class="mlh">VÍDEOS (${feitos}/${vids.length} com foto)</div>`;
  vids.forEach(v=>{
    v.sec.classList.toggle('hidden',v!==vSel);
    const b=document.createElement('button');b.type='button';
    const st=v.sec.querySelector('.fxst').textContent,lt=v.sec.querySelector('.fxm').textContent,erro=!v.sec.querySelector('.msg').hidden;
    let t,c='';
    if(v.picked!=null){t=(v.auto?'✓ foto automática (mais nítida)':'✓ foto escolhida')+(lt.startsWith('vai para:')?' · '+lt.slice(10):'');c=' ok';}
    else if(erro)t='⚠ não consegui ler o vídeo';
    else if(/^Extraindo|Na fila/.test(st))t=st.replace(/…$/,'')+'…';
    else t=lt.startsWith('vai para:')?'escolha a foto · '+lt.slice(10):'⚠ '+lt;
    b.className='mli'+(v===vSel?' on':'')+c;b.innerHTML='<b></b><small></small>';
    b.querySelector('b').textContent=v.file.name.replace(/\.[^.]+$/,'');b.querySelector('small').textContent=t;b.title=v.file.name;
    b.onclick=()=>{if(v!==vSel)vEscolher(v);};
    sd.append(b);
  });
  sd.scrollTop=rol;
  vVG();
}
$('vAutoAll').onclick=async()=>{const sem=vids.filter(v=>v.picked==null&&v.frames.length);if(!sem.length){vToast('Todos os vídeos já têm foto (ou ainda estão extraindo frames).');return;}
  for(const v of sem)await vMaisNitida(v,true);vToast(`Foto mais nítida escolhida em ${sem.filter(v=>v.picked!=null).length} vídeo(s).`);};
function vAdd(files){
  const tinha=vids.length;
  const n=Math.min(60,Math.max(4,+$('vN').value||15));
  [...files].filter(f=>f.type.startsWith('video/')||/\.(mp4|m4v|mov|mkv|webm|avi)$/i.test(f.name)).forEach(f=>{
    const v={id:++vuid,file:f,url:URL.createObjectURL(f),frames:[],n,gone:false};
    vids.push(v);vBuild(v,parseLotes(f.name).join(' '));$('vList').append(v.sec);
    vchain=vchain.then(()=>vExtract(v));
  });
  vids.sort((a,b)=>vOrd(a)-vOrd(b)||a.file.name.localeCompare(b.file.name,'pt',{numeric:true}));
  if(!tinha)vSel=vids[0];vSide();
}
function vBuild(v,lotes){
  const s=document.createElement('section');s.className='panel fxvid';
  s.innerHTML=`<div class="fxvh"><b></b><span class="fxmeta"></span><span class="fxst">Na fila…</span><button type="button" class="nx">Próximo vídeo →</button><button type="button" class="rm">Remover</button></div><div class="fxlr"><label>Lote(s) deste vídeo <input type="text" class="fxl" value="${esc(lotes)}" placeholder="ex.: 01A ou 01 02 03"></label><span class="fxm"></span></div><div class="fxpg"><i></i></div><p class="msg err" hidden></p><div class="fxgrid"></div>`;
  s.querySelector('b').textContent=v.file.name;
  v.sec=s;v.grid=s.querySelector('.fxgrid');
  s.querySelector('.fxl').oninput=()=>vStatus(v);
  s.querySelector('.rm').onclick=()=>vRem(v);
  s.querySelector('.nx').onclick=()=>{const i=vids.indexOf(v),nx=vids.slice(i+1).find(x=>x.picked==null)||vids[i+1]||vids[0];if(nx&&nx!==v)vEscolher(nx);};
  vStatus(v);
}
function vStatus(v){
  const out=v.sec.querySelector('.fxm'),toks=parseLotes(v.sec.querySelector('.fxl').value,true);
  let t,c='fxm';
  if(!toks.length){t='lote não identificado — digite o número';c+=' bad';}
  else if(!LOTES.length){t='carregue a planilha para conferir';}
  else{const keys=new Set(LOTES.map(g=>loteKey(g.lote))),miss=toks.filter(x=>!keys.has(loteKey(x)));
    if(miss.length){t='não está na planilha: '+miss.join(', ');c+=' bad';}else{t='vai para: '+toks.map(x=>'Lote '+x).join(', ');c+=' ok';}}
  out.textContent=t;out.className=c;
  if(typeof vSide==='function')vSide();
}
async function vExtract(v){
  if(v.gone)return;
  const st=v.sec.querySelector('.fxst'),pg=v.sec.querySelector('.fxpg i');
  try{
    await vLock(v,async e=>{v.dur=e.duration;v.w=e.videoWidth;v.h=e.videoHeight;});
    v.sec.querySelector('.fxmeta').textContent=`${v.w}×${v.h} · ${vfmt(v.dur)}`;
    v.grid.style.setProperty('--ar',`${v.w}/${v.h}`);
    for(let i=0;i<v.n&&!v.gone;i++){
      st.textContent=`Extraindo ${i+1} de ${v.n}`;
      const t=v.dur*(i+.5)/v.n;
      const b=await vLock(v,async e=>{await vSeek(e,t);return vShot(e,480);});
      if(v.gone)return;
      const f={t,url:URL.createObjectURL(b)};v.frames.push(f);vThumb(v,f,v.frames.length-1);
      pg.style.width=((i+1)/v.n*100)+'%';vSide();
    }
    st.textContent=`${v.frames.length} frames · clique na melhor foto`;
  }catch(err){
    st.textContent='';
    const e=v.sec.querySelector('.msg');e.hidden=false;
    e.textContent=err.message==='timeout'?'O vídeo demorou demais para responder. Tente um arquivo menor.':'Não consegui ler este vídeo. O navegador só abre alguns formatos; MP4 H.264 é o mais seguro.';
  }
  v.sec.querySelector('.fxpg').hidden=true;
  if(v.frames.length&&!v.gone){try{await vMaisNitida(v,$('vAuto').checked);}catch(e){}}
  vSide();
}
function vThumb(v,f,i){
  const g=document.createElement('figure');g.className='fxfig';
  g.innerHTML=`<button type="button" class="fxpic" title="Escolher este frame"><img alt="Frame ${i+1}"></button><figcaption>${f.t.toFixed(1)}s</figcaption>`;
  g.querySelector('img').src=f.url;f.fig=g;
  g.querySelector('.fxpic').onclick=()=>vPick(v,i);
  v.grid.append(g);
}
function vRem(v){
  const ix=vids.indexOf(v);v.gone=true;vids.splice(ix,1);v.sec.remove();
  if(vSel===v)vSel=vids[ix]||vids[ix-1]||null;vSide();
  v.frames.forEach(f=>URL.revokeObjectURL(f.url));URL.revokeObjectURL(v.url);
}
// nitidez de um frame: variância do Laplaciano (quanto mais detalhe/menos borrão, maior); foto escura ou estourada perde pontos
function nitidez(url){return new Promise(res=>{const im=new Image();im.onload=()=>{
  const w=320,h=Math.max(1,Math.round(w*im.naturalHeight/im.naturalWidth)),c=document.createElement('canvas');c.width=w;c.height=h;
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,w,h);const d=x.getImageData(0,0,w,h).data,g=new Float32Array(w*h);let lum=0;
  for(let i=0,j=0;i<d.length;i+=4,j++){g[j]=d[i]*.299+d[i+1]*.587+d[i+2]*.114;lum+=g[j];}lum/=w*h;
  let s=0,s2=0,n=0;for(let y=1;y<h-1;y++)for(let k=1;k<w-1;k++){const j=y*w+k,l=4*g[j]-g[j-1]-g[j+1]-g[j-w]-g[j+w];s+=l;s2+=l*l;n++;}
  const v=s2/n-(s/n)*(s/n);res(v*(lum<45||lum>215?.5:1));};im.onerror=()=>res(0);im.src=url;});}
async function vMaisNitida(v,escolher){
  if(!v.frames.length||v.gone)return;
  const sc=[];for(const f of v.frames)sc.push(await nitidez(f.url));
  let b=0;sc.forEach((x,i)=>{if(x>sc[b])b=i;});v.best=b;v.rank=sc.map((x,i)=>i).sort((a,c)=>sc[c]-sc[a]);
  v.frames.forEach((f,i)=>{const cap=f.fig&&f.fig.querySelector('figcaption');if(cap)cap.innerHTML=`${f.t.toFixed(1)}s`+(i===b?'<span class="nit">★ mais nítida</span>':'');});
  if(escolher&&v.picked==null&&parseLotes(v.sec.querySelector('.fxl').value,true).length)await vPick(v,b,true);
}
async function vPick(v,i,auto){
  const toks=parseLotes(v.sec.querySelector('.fxl').value,true);
  if(!toks.length){vToast('Digite o lote deste vídeo antes de escolher a foto.');v.sec.querySelector('.fxl').focus();return;}
  const fig=v.frames[i].fig;fig.classList.add('busy');
  try{
    const blob=await vLock(v,async e=>{await vSeek(e,v.frames[i].t);return vShot(e);});
    toks.forEach(t=>{PHOTOS[loteKey(t)]=blob;});
    v.frames.forEach(f=>f.fig&&f.fig.classList.remove('done'));fig.classList.add('done');v.picked=i;v.auto=!!auto;vSide();
    const keys=new Set(LOTES.map(g=>loteKey(g.lote))),ok=toks.filter(t=>keys.has(loteKey(t)));
    applyPhotos();
    if(!auto)vToast(LOTES.length?(ok.length?'Foto enviada para: '+ok.map(x=>'Lote '+x).join(', '):'Nenhum desses lotes está na planilha.'):'Foto guardada. Carregue a planilha para ela entrar nos lotes.');
  }catch(e){vToast('Não consegui capturar este frame.');}
  fig.classList.remove('busy');
}
function applyPhotos(){
  LOTES.forEach((g,i)=>{
    const b=PHOTOS[loteKey(g.lote)];if(!b)return;
    const ex=EXTRA[i]||(EXTRA[i]={});if(ex.src===b)return;
    if(ex.foto)URL.revokeObjectURL(ex.foto);
    ex.src=b;ex.foto=URL.createObjectURL(b);
    const im=new Image();im.onload=()=>{ex.img=im;redraw();};im.src=ex.foto;
  });
  renderFotoLotes();
}
// ---- Foto repetida: avisa quando a mesma foto está em dois lotes (só avisa, não impede de gerar) ----
// a comparação é pela imagem reduzida a 32x32 em cinza, então acha a mesma foto mesmo salva de novo, com outro nome ou outro tamanho
const FASS=new Map();let REP=new Map(),REP_CH='',REP_T=0,REP_P=null; // FASS: url da foto -> assinatura; REP: lote (posição) -> [{a:página, com:[outros lotes]}]
function fotoAss(im){
  const N=32,K=4,S=N*K,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d',{willReadFrequently:true});
  x.imageSmoothingQuality='high';x.fillStyle='#fff';x.fillRect(0,0,S,S);x.drawImage(im,0,0,S,S);
  const d=x.getImageData(0,0,S,S).data,g=new Uint8Array(N*N+1);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){let t=0;for(let v=0;v<K;v++)for(let u=0;u<K;u++){const o=((j*K+v)*S+i*K+u)*4;t+=d[o]*.299+d[o+1]*.587+d[o+2]*.114;}g[j*N+i]=Math.round(t/(K*K));}
  g[N*N]=Math.max(1,Math.min(255,Math.round(im.naturalWidth/im.naturalHeight*60)));return g; // o último byte é a proporção da foto
}
function mesmaFoto(a,b){
  const n=a.length-1;if(b.length!==a.length||Math.abs(a[n]-b[n])>2)return false;
  let s=0,m=0;for(let i=0;i<n;i++){const d=Math.abs(a[i]-b[i]);s+=d;if(d>m)m=d;}
  return s/n<3&&m<32;
}
const assTxt=a=>btoa(String.fromCharCode(...a)),assDe=t=>{try{return Uint8Array.from(atob(t),c=>c.charCodeAt(0));}catch(e){return new Uint8Array(0);}};
function fotosUsadas(){ // as fotos que saem mesmo nas páginas de cada lote (a do lote e as próprias dos animais)
  const L=[];LOTES.forEach((g,i)=>{const ex=EXTRA[i]||{},ja=new Set();
    pagesOf(g,i).forEach((q,k)=>{const an=q.a!=null&&ex.an&&ex.an[q.a]||{},u=an.foto||ex.foto;if(!u||ja.has(u))return;ja.add(u);
      L.push({i,k:loteKey(g.lote),a:k,an:an.foto?q.a:null,u,src:an.foto?null:ex.src});});});
  return L;
}
const repAceita=(x,y,s)=>FOTO_OK.some(o=>o.l.includes(x.k)&&o.l.includes(y.k)&&mesmaFoto(assDe(o.s),s));
function repAgenda(){clearTimeout(REP_T);REP_T=setTimeout(repConfere,350);}
function repConfere(){return REP_P=(REP_P||Promise.resolve()).then(repFaz).catch(()=>{});}
async function repFaz(){
  for(const f of fotosUsadas())if(!FASS.has(f.u)){let a=null;try{a=fotoAss(await loadImgUrl(f.u));}catch(e){}FASS.set(f.u,a);await tick();}
  const F=fotosUsadas(),vivas=new Set(F.map(f=>f.u)),R=new Map(),novos=[],pares=new Set();
  for(const u of [...FASS.keys()])if(!vivas.has(u))FASS.delete(u);
  const marca=(x,y)=>{const l=R.get(x.i)||R.set(x.i,[]).get(x.i);let o=l.find(z=>z.a===x.a);if(!o)l.push(o={a:x.a,an:x.an,u:x.u,com:[]});if(!o.com.includes(y.i))o.com.push(y.i);};
  F.forEach((x,n)=>{const s=FASS.get(x.u);if(!s)return;
    for(let m=n+1;m<F.length;m++){const y=F[m],t=FASS.get(y.u);if(!t||x.k===y.k||!mesmaFoto(s,t))continue;
      if(x.src&&y.src&&idBlob(x.src)===idBlob(y.src))continue; // um vídeo só para vários lotes (“BAT 01 02 03.mp4”): é de propósito
      if(repAceita(x,y,s))continue;
      marca(x,y);marca(y,x);const p=x.k+'|'+y.k;if(!REP_CH.includes(`"${p}"`)&&!pares.has(p))novos.push([x.i,y.i]);pares.add(p);}});
  const ch=JSON.stringify([[...pares],[...R]]);REP=R;
  if(ch===REP_CH)return;REP_CH=ch;
  renderFotoLotes();renderGerar();
  if(novos.length)vToast(novos.length===1?`⚠ Lotes ${LOTES[novos[0][0]].lote} e ${LOTES[novos[0][1]].lote} estão com a mesma foto.`:`⚠ ${new Set(novos.flat()).size} lotes estão com foto repetida. Veja na aba Gerar.`);
}
const repTxt=o=>{const n=o.com.filter(i=>LOTES[i]).map(i=>LOTES[i].lote);return n.length?`mesma foto ${n.length>1?'dos Lotes':'do Lote'} ${n.join(', ')}`:'';};
function repOk(i,o){ // “É assim mesmo”: não avisa mais destes lotes com esta foto (fica salvo com o catálogo)
  const s=FASS.get(o.u);if(!s)return;
  FOTO_OK.push({l:[i,...o.com].filter(x=>LOTES[x]).map(x=>loteKey(LOTES[x].lote)),s:assTxt(s)});repConfere();
}
function renderFotoLotes(){
  const box=$('vLotes');if(!box)return;
  box.innerHTML=LOTES.length?LOTES.map((g,i)=>{const has=!!PHOTOS[loteKey(g.lote)],rp=(REP.get(i)||[]).map(repTxt).filter(Boolean)[0];return `<span class="tag${rp?' no':has?' ok':''}">Lote ${esc(g.lote)} · ${rp?'⚠ '+esc(rp):has?'com foto ✓':'sem foto'}</span>`;}).join(''):'<span class="msg" style="margin:0">Carregue a planilha na aba Planilha para ver os lotes aqui.</span>';
  vids.forEach(vStatus);
}
const vd=$('vDrop'),vf=$('vFile');
vd.onclick=()=>vf.click();
vd.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();vf.click();}};
vf.onchange=()=>{vAdd(vf.files);vf.value='';};
['dragenter','dragover'].forEach(t=>vd.addEventListener(t,e=>{e.preventDefault();vd.classList.add('over');}));
['dragleave','drop'].forEach(t=>vd.addEventListener(t,e=>{e.preventDefault();vd.classList.remove('over');}));
vd.addEventListener('drop',e=>vAdd(e.dataTransfer.files));
renderFotoLotes();
// ---- Links (YouTube) ----
const LINKS={},TITLES={};
const ytId=u=>{const s=String(u||'');return(s.match(/[?&]v=([A-Za-z0-9_-]{11})/)||s.match(/(?:youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/)||[])[1]||null;};
function titleLotes(t){
  const m=String(t||'').match(/\blotes?\b[\s:nº°.#-]*(\d+[A-Za-z]?(?:\s*(?:[,;&+\/]|\be\b)\s*\d+[A-Za-z]?)*)(?![A-Za-z0-9])/i);
  return m?(m[1].match(/\d+[A-Za-z]?/g)||[]):[];
}
function parseVideos(raw){
  const txt=String(raw||'').replace(/&amp;/g,'&'),map=new Map(),order=[];
  const put=(h,title)=>{
    const id=ytId(h);if(!id)return;
    let o=map.get(id);if(!o){o={id,list:null,idx:0,title:''};map.set(id,o);order.push(o);}
    const l=(h.match(/[?&]list=([A-Za-z0-9_-]+)/)||[])[1],x=parseInt((h.match(/[?&]index=(\d+)/)||[])[1]||'0',10);
    if(l&&!o.list)o.list=l;if(x&&!o.idx)o.idx=x;
    title=(title||'').replace(/\s+/g,' ').trim();
    if(title&&(!o.title||(/lote/i.test(title)&&!/lote/i.test(o.title))))o.title=title;
  };
  if(/<a[\s>]/i.test(raw||'')){
    new DOMParser().parseFromString(String(raw),'text/html').querySelectorAll('a[href]').forEach(a=>{
      put(a.getAttribute('href').replace(/&amp;/g,'&'),a.getAttribute('title')||a.getAttribute('aria-label')||a.textContent);
    });
  }
  if(!order.length){
    const re=/(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?|embed\/|shorts\/)|youtu\.be\/)[^\s"'<>)]*/i;
    txt.split(/\r?\n/).forEach(line=>{const m=line.match(re);if(m)put(m[0],line.replace(m[0],'').replace(/^[\s\-–|:]+|[\s\-–|:]+$/g,''));});
  }
  if(!order.length){txt.split(/[\s,;]+/).forEach(t=>{if(/^[A-Za-z0-9_-]{11}$/.test(t))put('?v='+t,''); });}
  let out=order.some(o=>o.list)?order.filter(o=>o.list):order;
  if(out.length&&out.every(o=>o.idx>0))out=out.slice().sort((a,b)=>a.idx-b.idx);
  return out;
}
function applyLinks(){
  const ta=$('lkPaste'),vids=parseVideos(ta._html||ta.value),keep=$('lkKeep').checked,info=$('lkInfo');
  if(!vids.length){info.innerHTML='<span class="tag no">nenhum link encontrado no que foi colado</span>';return;}
  const list=(vids.find(v=>v.list)||{}).list;
  const mk=(v,i)=>'https://www.youtube.com/watch?v='+v.id+(keep&&list?`&list=${list}&index=${v.idx||i+1}`:'');
  vids.forEach(v=>{if(v.title)TITLES[v.id]=v.title;});
  const titled=vids.some(v=>titleLotes(v.title).length),keys=new Set(LOTES.map(g=>loteKey(g.lote))),outros=[];let ign=0;
  if(titled){
    vids.forEach((v,i)=>{const t=titleLotes(v.title);if(!t.length){ign++;return;}
      t.forEach(x=>{LINKS[loteKey(x)]=mk(v,i);if(LOTES.length&&!keys.has(loteKey(x)))outros.push(x);});});
  }else{
    if(!LOTES.length){info.innerHTML='<span class="tag no">Carregue a planilha primeiro: sem títulos, os links são distribuídos pela ordem dos lotes.</span>';return;}
    vids.forEach((v,i)=>{if(i<LOTES.length)LINKS[loteKey(LOTES[i].lote)]=mk(v,i);});
  }
  const filled=LOTES.filter(g=>LINKS[loteKey(g.lote)]).length;
  info.innerHTML=`<span class="tag ok">${vids.length} vídeo(s) · ${titled?'lote lido pelo título':'distribuídos pela ordem'} · ${filled}/${LOTES.length} lotes com link</span>`+
    (ign?`<span class="tag">${ign} vídeo(s) sem “LOTE” no título foram ignorados</span>`:'')+
    (outros.length?`<span class="tag no">lote(s) fora da planilha: ${esc([...new Set(outros)].join(', '))}</span>`:'');
  renderLinks();
}
function descLote(g){const r=g.rows[0]||{};return[r.QTD&&(r.QTD+' '+(r.SEXO||'')).trim(),r['RAÇA']].filter(Boolean).join(' · ')||g.rows.length+' linha(s)';}
function updRow(row,k){
  const u=LINKS[k]||'',id=ytId(u),tag=row.querySelector('.tag'),pv=row.querySelector('.lkprev');
  tag.className='tag'+(u?(id?' ok':' no'):'');tag.textContent=u?(id?'link ok ✓':'link inválido'):'sem link';
  if(!u){pv.innerHTML='';return;}
  if(!id){pv.innerHTML='<p class="msg" style="margin:8px 0 0">Não reconheci este link. Use um endereço como youtube.com/watch?v=… ou youtu.be/…</p>';return;}
  pv.innerHTML=`<div class="lkcard"><a class="lkth" href="${esc(u)}" target="_blank" rel="noopener"><img alt="" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg"><span>▶</span></a><div><b>${esc(TITLES[id]||'Vídeo do YouTube')}</b><small>youtube.com/watch?v=${id}</small><a href="${esc(u)}" target="_blank" rel="noopener">Abrir no YouTube ↗</a><small>No catálogo, a foto do lote vai abrir este vídeo.</small></div></div>`;
  pv.querySelector('img').onerror=e=>e.target.remove();
}
function renderLinks(){
  const box=$('lkRows');if(!box)return;
  if(!LOTES.length){box.innerHTML='<p class="msg">Carregue a planilha na aba Planilha para ver os lotes aqui.</p>';return;}
  box.innerHTML=LOTES.map((g,i)=>`<section class="panel lkrow" data-i="${i}"><div class="lkh"><b>LOTE ${esc(g.lote)}</b><small>${esc(descLote(g))}</small><span class="tag"></span></div><div class="lkin"><input type="text" value="${esc(LINKS[loteKey(g.lote)]||'')}" placeholder="https://www.youtube.com/watch?v=…" aria-label="Link do lote ${esc(g.lote)}"><button type="button" class="lkx">Limpar</button></div><div class="lkprev"></div></section>`).join('');
  box.querySelectorAll('.lkrow').forEach(row=>{
    const k=loteKey(LOTES[+row.dataset.i].lote),inp=row.querySelector('input');
    inp.oninput=()=>{const v=inp.value.trim();if(v)LINKS[k]=v;else delete LINKS[k];updRow(row,k);};
    row.querySelector('.lkx').onclick=()=>{inp.value='';delete LINKS[k];updRow(row,k);};
    updRow(row,k);
  });
}
(()=>{
  const ta=$('lkPaste');
  ta.addEventListener('paste',e=>{
    const html=e.clipboardData&&e.clipboardData.getData('text/html'),plain=e.clipboardData&&e.clipboardData.getData('text/plain');
    if(html&&/watch\?|youtu\.be/i.test(html)){
      e.preventDefault();ta._html=html;const n=parseVideos(html).length;
      ta.value=plain&&/watch\?|youtu\.be/i.test(plain)?plain:`[página do YouTube colada — ${n} vídeo(s) reconhecidos]\n\n`+(plain||'').slice(0,400);
      $('lkInfo').innerHTML=`<span class="tag ${n?'ok':'no'}">${n} vídeo(s) reconhecidos — clique em “Distribuir pelos lotes”</span>`;
    }else ta._html=null;
  });
  ta.addEventListener('input',()=>{if(!ta.value.startsWith('[página do YouTube')&&!ta.value.startsWith('[arquivo'))ta._html=null;});
  $('lkApply').onclick=applyLinks;
})();
renderLinks();
// ---- Gerar PDF ----
const cleanName=n=>{n=String(n||'').replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim();return n?(/\.pdf$/i.test(n)?n:n+'.pdf'):'';};
const loadImgUrl=u=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error('imagem'));im.src=u;});
const tick=()=>new Promise(r=>setTimeout(r,0));
const CAMPOS={CORTE:['QTD','SEXO','RAÇA','PESO'],TROPA:['QTD','SEXO','CATEGORIA','PELAGEM','IDADE'],
  TOURO:['REGISTRO','NASC','PESO','CE','iABCZ','DECA','PAI','AVÔ MAT.'],MATRIZ:['REGISTRO','NASC','PESO','iABCZ','DECA','PAI','AVÔ MAT.'],
  CRIA:['CRIA REG','CRIA SEXO','CRIA NASC','CRIA PAI'],PREN:['STATUS','PREV. PARTO','PAI DA PRENHEZ']};
function pendencias(){
  const L=[];
  if(LOTES.some((g,i)=>pagesOf(g,i).some(q=>USA_FUNDO(q.t)))&&!layout.art&&!layout.bg)L.push({geral:1,itens:[{txt:'arte do leilão não enviada',ir:'layout'}]});
  LOTES.forEach((g,i)=>{
    const it=[],ex=EXTRA[i]||{},key=loteKey(g.lote);
    if(!READY[g.type]){it.push({txt:g.type?`modelo “${g.type}” ainda não existe`:'sem modelo escolhido',ir:'planilha'});L.push({i,lote:g.lote,itens:it});return;}
    const ps=pagesOf(g,i),temLote=!!(ex.foto||PHOTOS[key]);
    if(!temLote){const sem=ps.filter(q=>q.a==null||!animEx(i,q.a).foto);
      if(sem.length===ps.length)it.push({txt:'sem foto',ir:'fotos'});
      else sem.forEach(q=>it.push({txt:`animal ${rowOf(g,ex,q.a).ANIMALINFO}: sem foto`,ir:'modelos',a:ps.indexOf(q)}));}
    (REP.get(i)||[]).forEach(o=>{const t=repTxt(o);if(t&&ps[o.a])it.push({txt:(o.an!=null?`animal ${rowOf(g,ex,o.an).ANIMALINFO}: `:'')+t,ir:'modelos',a:o.a,rep:o});});
    if(!ytId(LINKS[key]))it.push({txt:'sem link do vídeo',ir:'links'});
    ps.forEach((q,k)=>{
      const r=g.rows[q.a||0]||{},base=q.t==='TOURO'?'TOURO':MATS.includes(q.t)?'MATRIZ':q.t;
      let req=[...(CAMPOS[base]||[])];if(q.t.includes('CRIA'))req.push(...CAMPOS.CRIA);if(q.t.includes('PRENHA'))req.push(...CAMPOS.PREN);
      const falta=req.filter(c=>!gv(r,c));
      if(base==='MATRIZ'&&!gv(r,'REGISTRO')&&gv(r,'NOME'))falta.splice(falta.indexOf('REGISTRO'),1);
      if(USA_FUNDO(q.t)&&!(ex.loc!==undefined?String(ex.loc).trim():gv(r,'LOCALIZAÇÃO')))falta.push('LOCALIZAÇÃO');
      if(falta.length)it.push({txt:(q.a!=null?`animal ${rowOf(g,ex,q.a).ANIMALINFO}: `:'')+'falta '+falta.join(', '),ir:'modelos',a:k});
    });
    if(it.length)L.push({i,lote:g.lote,itens:it});
  });
  return L;
}
function irPara(p,it){
  const aba=t=>root.querySelector(`.cctabs button[data-t="${t}"]`).click();
  if(it.ir==='layout'){aba('layout');return;}
  if(it.ir==='planilha'){aba('planilha');const el=$('g'+p.i);if(el){el.scrollIntoView({block:'center'});el.classList.add('pisca');setTimeout(()=>el.classList.remove('pisca'),1600);}return;}
  if(it.ir==='fotos'){aba('fotos');const k=loteKey(p.lote),v=vids.find(x=>parseLotes(x.sec.querySelector('.fxl').value,true).some(t=>loteKey(t)===k));if(v)vEscolher(v);else vToast(`Arraste o vídeo do Lote ${p.lote} aqui na aba Fotos.`);return;}
  if(it.ir==='links'){aba('links');const row=root.querySelector(`#cclkRows .lkrow[data-i="${p.i}"]`);if(row){row.scrollIntoView({block:'center'});row.querySelector('input').focus();}return;}
  if(it.ir==='modelos'){selL=p.i;selA=it.a||0;selK=null;aba('modelos');renderModelos();}
}
function renderPend(){
  const box=$('pend');if(!box)return 0;const L=pendencias(),n=L.reduce((a,x)=>a+x.itens.length,0);
  $('pendN').textContent=n?`(${n})`:'';
  if(!LOTES.length){box.innerHTML='<p class="msg" style="margin:0">Carregue a planilha para ver as pendências.</p>';return 0;}
  if(!n){box.innerHTML='<p class="pdok">✓ Nenhuma pendência: tudo pronto para gerar.</p>';$('pendBox').classList.remove('alerta');return 0;}
  box.innerHTML='';
  L.forEach(p=>{const d=document.createElement('div');d.className='pdl';d.innerHTML=`<b>${p.geral?'Geral':'Lote '+esc(p.lote)}</b>`;
    p.itens.forEach(it=>{const b=document.createElement('button');b.type='button';b.textContent=it.txt;b.title='Clique para resolver';b.onclick=()=>irPara(p,it);d.append(b);
      if(it.rep){const k=document.createElement('button');k.type='button';k.className='pdac';k.textContent='É assim mesmo';k.title='A foto é a mesma de propósito: não avisar mais';k.onclick=()=>repOk(p.i,it.rep);d.append(k);}});box.append(d);});
  return n;
}
// conferência: uma linha por lote com modelo, foto, vídeo e dados (e o número de pendências na aba Gerar)
function renderConf(){
  const box=$('conf');if(!box)return;
  const P=pendencias(),porI={};P.forEach(p=>{if(!p.geral)porI[p.i]=p;});
  const tab=root.querySelector('.cctabs button[data-t="gerar"]');
  if(tab){const n=P.reduce((a,x)=>a+x.itens.length,0);let b=tab.querySelector('.bdg');if(n&&LOTES.length){if(!b){b=document.createElement('span');b.className='bdg';tab.appendChild(b);}b.textContent=n;}else if(b)b.remove();}
  if(!LOTES.length){box.innerHTML='<p class="msg" style="margin:0">Carregue a planilha para conferir os lotes.</p>';return;}
  const cel=(p,its,okTxt)=>its.length?`<td class="no" data-i="${p.i}" data-k="${its[0].k}"><b>✗</b>${its.map(x=>esc(x.txt)).join('<br>')}</td>`:`<td class="ok">✓ ${okTxt}</td>`;
  let h='<div class="confwrap"><table class="conf"><thead><tr><th>Lote</th><th>Modelo</th><th>Foto</th><th>Vídeo</th><th>Dados</th></tr></thead><tbody>';
  LOTES.forEach((g,i)=>{
    const p=porI[i]||{i,lote:g.lote,itens:[]},its=p.itens.map((x,k)=>Object.assign({k},x));
    const mod=its.filter(x=>x.ir==='planilha'),foto=its.filter(x=>x.rep||/sem foto/.test(x.txt)),vid=its.filter(x=>x.ir==='links'),dad=its.filter(x=>/falta /.test(x.txt));
    const n=pagesOf(g,i).length;
    h+=`<tr class="${its.length?'':'tudo'}"><td><b>${esc(g.lote)}</b></td>`+
      (mod.length?cel(p,mod):`<td class="ok">✓ ${esc(TNAME[g.type]||g.type)}${n>1?' · '+n+' pág.':''}</td>`)+
      (mod.length?'<td></td><td></td><td></td>':cel(p,foto,'ok')+cel(p,vid,'ok')+cel(p,dad,'completos'))+'</tr>';
  });
  box.innerHTML=h+'</tbody></table></div>';
  box.querySelectorAll('td.no').forEach(td=>td.onclick=()=>{const p=porI[+td.dataset.i];if(p)irPara(p,p.itens[+td.dataset.k]);});
}
function renderGerar(){if(window.ccYtMostra)window.ccYtMostra();
  renderConf();
  const npend=renderPend();if(!npend)PEND_OK=false;
  const box=$('gStatus');if(!box)return;
  const fundo=LOTES.some((g,i)=>pagesOf(g,i).some(q=>USA_FUNDO(q.t))),ok=LOTES.filter(g=>READY[g.type]),skip=LOTES.length-ok.length,pages=LOTES.reduce((n,g,i)=>n+pagesOf(g,i).length,0);
  const fotos=ok.filter(g=>PHOTOS[loteKey(g.lote)]||(EXTRA[LOTES.indexOf(g)]||{}).foto).length;
  const links=ok.filter(g=>ytId(LINKS[loteKey(g.lote)])).length;
  const it=(good,t)=>`<div class="st"><span class="ic ${good?'g':'r'}">${good?'✓':'!'}</span><span>${t}</span></div>`;
  box.innerHTML=it(ok.length>0,`${pages} página(s) de ${ok.length} lote(s) (Touro e Matriz: 1 página por animal)`)+
    (fundo?it(!!(layout.bg||layout.art),layout.bg?'fundo A4 próprio carregado (Corte e Tropa)':layout.art?'arte do leilão carregada (topo das páginas de Corte e Tropa)':'arte do leilão não carregada (aba Layout) · vai no topo das páginas de Corte e Tropa'):it(true,'Touro e Matriz têm design próprio: o fundo A4 não é usado'))+
    it(!!layout.capa,layout.capa?'capa carregada (1ª página, inteira, no formato dela)':'capa não carregada (opcional)')+
    it(!!layout.contra,layout.contra?'contracapa carregada (última página)':'contracapa não carregada (opcional)')+
    it(ok.length>0&&fotos===ok.length,`${fotos} de ${ok.length} lotes com foto`)+
    it(links>0,`${links} lote(s) com link`)+
    (skip?it(false,`${skip} lote(s) sem modelo pronto serão ignorados (prontos: Corte, Tropa, Touro e Matriz)`):'');
}
// catálogo web: um .html só, com as páginas em imagem, índice dos lotes e os vídeos do YouTube na própria página
async function saveFile(name,buf,mime){download(new Blob([buf],{type:mime}),name);return true;}
function coverDraw(ctx,im,pw,ph){const s=Math.max(pw/im.naturalWidth,ph/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;ctx.fillStyle='#fff';ctx.fillRect(0,0,pw,ph);ctx.drawImage(im,(pw-w)/2,(ph-h)/2,w,h);}
var PEND_OK=false;
async function gerarPDF(modo){
  if(typeof modo!=='string')modo='pdf';
  const name=cleanName($('gName').value);
  if(!name){vToast('Preencha o nome do arquivo');$('gName').focus();return;}
  await repConfere(); // foto trocada agora há pouco também entra na conferência
  const npend=renderPend();
  if(npend&&!PEND_OK){PEND_OK=true;$('pendBox').classList.add('alerta');$('pendBox').scrollIntoView({block:'start',behavior:'smooth'});
    vToast(`Há ${npend} pendência(s). Clique de novo para gerar assim mesmo.`);return;}
  const plan=[];
  if(layout.capa)plan.push({k:'capa'});
  LOTES.forEach((g,i)=>pagesOf(g,i).forEach(q=>plan.push({k:'lote',g,i,a:q.a,t:q.t})));
  if(layout.contra)plan.push({k:'contra'});
  if(!plan.some(p=>p.k==='lote')&&plan.length<1){vToast('Nada para gerar: carregue a planilha e escolha um modelo pronto (Corte, Tropa, Touro ou Matriz).');return;}
  const W=Math.max(50,+$('gW').value||210),H=Math.max(50,+$('gH').value||297),dpi=+$('gDpi').value||300,q=+$('gQ').value||.92;
  const pw=Math.round(W/25.4*dpi),ph=Math.round(H/25.4*dpi);
  const go=$('gGo'),pg=$('gPg'),bar=$('gBar'),msg=$('gMsg');
  go.disabled=true;$('gPng').disabled=true;$('gPdfs').disabled=true;pg.hidden=false;bar.style.width='0';msg.textContent='Preparando…';
  try{
    await fontsOk();
    if(plan.some(p=>p.k==='lote'&&USA_FUNDO(p.t))){
      if(layout.bg&&!bgReady())BGI={url:layout.bg.url,img:await loadImgUrl(layout.bg.url)};
      if(!baseImg())BASEI={img:await loadImgUrl(IMG_FUNDO_CORTE)};
      if(layout.art&&!artReady())ARTI={url:layout.art.url,img:await loadImgUrl(layout.art.url)};
    }
    const imgs={};
    for(const k of['capa','contra'])if(layout[k])imgs[k]=await loadImgUrl(layout[k].url);
    {const u=layout.logo?layout.logo.url:IMG_MB;LOGOI={url:u,img:await loadImgUrl(u)};}
    plan.forEach(p=>{const L=p.k==='lote'?layFor(p.t):null;p.mw=W;p.mh=L?(L.h?Math.round(W*L.h/LW*100)/100:H):Math.round(W*imgs[p.k].naturalHeight/imgs[p.k].naturalWidth*100)/100;});
    const fmt=p=>[Math.min(p.mw,p.mh),Math.max(p.mw,p.mh)],ori=p=>p.mw>p.mh?'landscape':'portrait';
    const doc=modo==='pdf'?miniPDF(fmt(plan[0]),ori(plan[0])):null,zip=modo==='pdf'?null:new JSZip(),usados={};
    const nomePag=(p,n)=>{let b=p.k==='capa'?'CAPA':p.k==='contra'?'CONTRACAPA':'LOTE '+p.g.lote+(p.a!=null?' - ANIMAL '+rowOf(p.g,EXTRA[p.i]||{},p.a).ANIMALINFO:'');
      b=String(n+1).padStart(3,'0')+' - '+b.replace(/[\\/:*?"<>|]+/g,' ');if(usados[b])b+=' ('+(++usados[b])+')';else usados[b]=1;return b;};
    const PW=W,PH=H;
    const cv=document.createElement('canvas');cv.width=pw;cv.height=ph;const ctx=cv.getContext('2d');
    let links=0;
    for(let n=0;n<plan.length;n++){
      const p=plan[n];
      msg.textContent=`Gerando página ${n+1} de ${plan.length}…`;bar.style.width=(n/plan.length*100)+'%';
      await tick();
      let data,src=cv;
      if(p.k==='lote'){
        ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,pw,ph);
        LAY=layFor(p.t);
        const ex=EXTRA[p.i]||(EXTRA[p.i]={});
        if(ex.foto&&!ex.img)ex.img=await loadImgUrl(ex.foto);
        if(p.a!=null){const an=animEx(p.i,p.a);if(an.foto&&!an.img)an.img=await loadImgUrl(an.foto);}
        const hh=pageH(),pph=Math.round(pw*hh/LW);if(cv.height!==pph)cv.height=pph;
        ctx.setTransform(pw/LW,0,0,pph/hh,0,0);
        renderPage(ctx,rowOf(p.g,ex,p.a),pageEx(p.i,p.a));
        ctx.setTransform(1,0,0,1,0,0);
        data=cv.toDataURL('image/jpeg',q);
      }else{
        const im=imgs[p.k],c2=document.createElement('canvas');
        c2.width=pw;c2.height=Math.round(pw*im.naturalHeight/im.naturalWidth);
        c2.getContext('2d').drawImage(im,0,0,c2.width,c2.height);
        data=c2.toDataURL('image/jpeg',q);src=c2;
      }
      const lk=[];
      if(p.k==='lote'){
        const u=LINKS[loteKey(p.g.lote)];
        if(u&&ytId(u)){
          const hh=pageH(),url=/^https?:\/\//i.test(u)?u:'https://'+u;
          [LAY.photo,LAY.btn].filter(Boolean).forEach(q=>lk.push([q.x/LW*PW,q.y/hh*p.mh,q.w/LW*PW,q.h/hh*p.mh,url]));
          links++;
        }
      }
      if(modo==='pdf'){
        if(n>0)doc.addPage(fmt(p),ori(p));
        doc.addImage(data,'JPEG',0,0,p.mw,p.mh,undefined,'FAST');
        lk.forEach(l=>doc.link(l[0],l[1],l[2],l[3],{url:l[4]}));
      }else if(modo==='png'){
        zip.file(nomePag(p,n)+'.png',await new Promise(r=>src.toBlob(r,'image/png')));
      }else{
        const d1=miniPDF(fmt(p),ori(p));d1.addImage(data,'JPEG',0,0,p.mw,p.mh,undefined,'FAST');lk.forEach(l=>d1.link(l[0],l[1],l[2],l[3],{url:l[4]}));
        zip.file(nomePag(p,n)+'.pdf',d1.output('arraybuffer'));
      }
    }
    bar.style.width='100%';msg.textContent='Salvando…';
    if(modo==='pdf'){
      const saved=await saveFile(name,doc.output('arraybuffer'),'application/pdf');
      msg.textContent=saved?`PDF pronto: ${plan.length} página(s), ${links} com link clicável.`:'Download cancelado.';
      if(saved)vToast('PDF gerado');
    }else{
      const zb=await zip.generateAsync({type:'blob',compression:'STORE'}),zn=name.replace(/\.pdf$/i,'')+(modo==='png'?' - PAGINAS PNG.zip':' - PAGINAS PDF.zip');
      download(zb,zn);msg.textContent=`Pronto: ${plan.length} página(s) em ${modo==='png'?'PNG':'PDF'}, dentro de “${zn}”.`;vToast('Páginas geradas');
    }
  }catch(err){
    msg.textContent='Não consegui gerar o PDF: '+(err&&err.message?err.message:'erro inesperado')+'.';
  }
  go.disabled=false;$('gPng').disabled=false;$('gPdfs').disabled=false;
}
// limpa a chave do GitHub que possa ter ficado salva (função de catálogo online foi retirada)
try{localStorage.removeItem('mb_gh_token');localStorage.removeItem('mb_gh_token_em');}catch(e){}
$('gGo').onclick=()=>gerarPDF('pdf');$('gPng').onclick=()=>gerarPDF('png');$('gPdfs').onclick=()=>gerarPDF('pdfs');
$('gQ').oninput=e=>{$('gQv').textContent=Math.round(e.target.value*100)+'%';};
root.querySelector('.cctabs button[data-t="gerar"]').addEventListener('click',renderGerar);
renderGerar();
artPreview();
/* ===== Projeto do catálogo (.catalogo = pacote zip com projeto.json + imagens) ===== */
const extDe=t=>/png/.test(t)?'png':/webp/.test(t)?'webp':/gif/.test(t)?'gif':'jpg';
const mimeDe=n=>/\.png$/i.test(n)?'image/png':/\.webp$/i.test(n)?'image/webp':/\.gif$/i.test(n)?'image/gif':'image/jpeg';
const seguro=s=>String(s).replace(/[^A-Za-z0-9_-]+/g,'_');
const blobDe=async u=>{try{return u?await (await fetch(u)).blob():null;}catch(e){return null;}};
async function exportarProjeto(){ // só os dados, em JSON (fotos, vídeos e arte são adicionados depois)
  if(!LOTES.length){vToast('Nada para salvar ainda: carregue a planilha primeiro.');return;}
  const P={app:'gerador-gc-catalogo',versao:2,imagens:false,salvoEm:new Date().toISOString(),planilha:PLAN_NOME,global:GLOBAL,
    lotes:LOTES.map((g,i)=>{const ex=EXTRA[i]||{},L={lote:g.lote,rows:g.rows,own:g.own||'',manual:!!g.manual};
      if(ex.loc!==undefined)L.loc=ex.loc;if(ex.zoom)L.zoom=ex.zoom;
      if(ex.an){const an={};Object.keys(ex.an).forEach(a=>{if(ex.an[a]&&ex.an[a].zoom)an[a]={zoom:ex.an[a].zoom};});if(Object.keys(an).length)L.animais=an;}
      return L;}),
    fotosOk:FOTO_OK,links:{...LINKS},titulos:{...TITLES},textos:{...DTXT},layouts:{},
    pdf:{w:$('gW').value,h:$('gH').value,dpi:$('gDpi').value,q:$('gQ').value,nome:$('gName').value}};
  for(const t of ['CORTE','TROPA'])if(LAYS[t])P.layouts[t]=JSON.parse(JSON.stringify(LAYS[t]));
  const base=String($('gName').value||PLAN_NOME.replace(/\.[^.]+$/,'')||'CATALOGO').replace(/[\\/:*?"<>|]+/g,' ').trim()||'CATALOGO';
  download(new Blob([JSON.stringify(P,null,1)],{type:'application/json'}),base+'.json');
  vToast(`Projeto baixado: ${LOTES.length} lote(s). Fotos e arte não vão no arquivo.`);
}
async function importarProjeto(f){
  if(LOTES.length&&!confirm('Abrir este projeto substitui o catálogo que está aberto agora. Continuar?'))return;
  let z=null,P;
  try{
    if(/\.json$/i.test(f.name))P=JSON.parse(await f.text());
    else{z=await JSZip.loadAsync(f);const pj=z.file('projeto.json');if(!pj)throw 0;P=JSON.parse(await pj.async('string'));}
    if(!P||!Array.isArray(P.lotes))throw 0;
  }catch(e){vToast(`“${f.name}” não é um projeto do catálogo.`);return;}
  const comImg=!!z; // o .json não traz imagens: fotos e arte já carregadas continuam
  const pega=async p=>{const e=p&&z&&z.file(p);if(!e)return null;return new Blob([await e.async('arraybuffer')],{type:mimeDe(p)});};
  await aplicarProjeto(P,pega,comImg,f.name);
  autoLiberar();
  vToast(comImg?`Projeto aberto: ${LOTES.length} lote(s). Para acrescentar lotes, carregue a planilha nova.`:`Projeto aberto: ${LOTES.length} lote(s). Agora adicione a arte (aba Layout) e os vídeos (aba Fotos).`);
}
async function aplicarProjeto(P,pega,comImg,nomeArq){
  const carrega=(t,b)=>{t.foto=URL.createObjectURL(b);const im=new Image();im.onload=()=>{t.img=im;redraw();};im.src=t.foto;};
  // limpa o que estava aberto
  if(comImg)Object.keys(PHOTOS).forEach(k=>delete PHOTOS[k]);Object.keys(LINKS).forEach(k=>delete LINKS[k]);Object.keys(TITLES).forEach(k=>delete TITLES[k]);
  PEND=null;$('merge').classList.add('hidden');
  GLOBAL=P.global||'';gm.value=GLOBAL;PLAN_NOME=P.planilha||nomeArq||'';
  LOTES=P.lotes.map(L=>({lote:L.lote,rows:L.rows||[],own:L.own||'',manual:!!L.manual}));EXTRA={};
  FOTO_OK=(Array.isArray(P.fotosOk)?P.fotosOk:[]).filter(o=>o&&Array.isArray(o.l)&&typeof o.s==='string');
  for(const k of Object.keys(P.fotos||{})){const b=await pega(P.fotos[k]);if(b)PHOTOS[k]=b;}
  for(let i=0;i<P.lotes.length;i++){
    const L=P.lotes[i],ex=EXTRA[i]={};
    if(L.loc!==undefined)ex.loc=L.loc;if(L.zoom)ex.zoom=L.zoom;
    if(L.foto){const b=await pega(L.foto);if(b){carrega(ex,b);ex.src=null;}}
    if(L.animais){ex.an={};for(const a of Object.keys(L.animais)){const A=L.animais[a],an=ex.an[a]={};if(A.zoom)an.zoom=A.zoom;if(A.foto){const b=await pega(A.foto);if(b)carrega(an,b);}}}
  }
  Object.assign(LINKS,P.links||{});Object.assign(TITLES,P.titulos||{});
  if(comImg)for(const k of ['art','bg','capa','contra','logo']){
    const box=root.querySelector(`.up[data-k="${k}"]`),it=(P.layout||{})[k];if(!box)continue;
    const b=it&&await pega(it.arquivo);
    if(b)box._set(new File([b],it.nome||k,{type:b.type}));else if(layout[k])box._clear();
  }
  Object.assign(DTXT,P.textos||{});[['dSelo','selo'],['dL1','l1'],['dL2','l2']].forEach(([id,k])=>{const i=$(id);if(i)i.value=DTXT[k]||'';});
  ['CORTE','TROPA'].forEach(t=>{LAYS[t]=P.layouts&&P.layouts[t]?Object.assign(P.layouts[t],{tipo:t}):null;});
  const pdf=Object.assign({},P.pdf||{});if(+pdf.dpi===150)delete pdf.dpi;if(+pdf.q===.8)delete pdf.q; // os padrões antigos (150 DPI, 80%) deixavam o texto serrilhado
  [['gW','w'],['gH','h'],['gDpi','dpi'],['gQ','q'],['gName','nome']].forEach(([id,k])=>{if(pdf[k]!=null&&pdf[k]!==''){$(id).value=pdf[k];$(id).dispatchEvent(new Event('input'));}});
  selL=0;selA=0;selK=null;
  renderLotes();renderLinks();
}
$('pSave').onclick=exportarProjeto;
$('pOpen').onclick=()=>$('pFile').click();
$('pFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)importarProjeto(f);};
/* ===== Salvamento automático: guarda o catálogo (com fotos e arte) neste navegador a cada mudança ===== */
const IDB=(()=>{let dbp=null;const db=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('gerador-gc-catalogo',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}));
  const tx=async(m,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('kv',m),st=t.objectStore('kv');let out;const rq=f(st);if(rq)rq.onsuccess=()=>{out=rq.result;};t.oncomplete=()=>ok(out);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error);});};
  return{get:k=>tx('readonly',st=>st.get(k)),set:(k,v)=>tx('readwrite',st=>{st.put(v,k);}),del:k=>tx('readwrite',st=>{st.delete(k);}),keys:()=>tx('readonly',st=>st.getAllKeys())};})();
let AUTO_ON=false,AUTO_SIG='',AUTO_OCUP=false,AUTO_PEND=null;
const imgIds=new WeakMap(),urlIds={},GRAV=new Set();let imgSeq=0;
const idBlob=b=>{if(!imgIds.has(b))imgIds.set(b,'img-'+Date.now().toString(36)+'-'+(++imgSeq));return imgIds.get(b);};
function assinatura(){
  return JSON.stringify([PLAN_NOME,GLOBAL,LOTES.map((g,i)=>{const ex=EXTRA[i]||{};return[g.lote,g.own,g.manual,g.rows.length,ex.loc,ex.zoom,ex.foto||'',ex.an?Object.entries(ex.an).map(([a,x])=>[a,x.zoom,x.foto||'']):0];}),
    LINKS,DTXT,FOTO_OK.map(o=>o.l+o.s),Object.keys(PHOTOS).map(k=>k+':'+idBlob(PHOTOS[k])),Object.entries(layout).map(([k,v])=>v?k+v.url:''),LAYS.CORTE||0,LAYS.TROPA||0,
    [$('gW').value,$('gH').value,$('gDpi').value,$('gQ').value,$('gName').value]]);
}
async function montarEstado(){ // mesmo formato do projeto antigo (.catalogo), com as imagens guardadas à parte
  const usados=new Set();
  const guarda=async(b,url)=>{if(!b&&url){if(urlIds[url])b=null;else b=await blobDe(url);} 
    let id=url&&urlIds[url];if(!id&&b){id=idBlob(b);if(url)urlIds[url]=id;}
    if(!id)return null;usados.add(id);if(b&&!GRAV.has(id)){await IDB.set(id,b);GRAV.add(id);}return 'idb:'+id;};
  const P={app:'gerador-gc-catalogo',versao:1,imagens:true,planilha:PLAN_NOME,global:GLOBAL,lotes:[],fotos:{},fotosOk:FOTO_OK,links:{...LINKS},titulos:{...TITLES},layout:{},textos:{...DTXT},layouts:{},
    pdf:{w:$('gW').value,h:$('gH').value,dpi:$('gDpi').value,q:$('gQ').value,nome:$('gName').value}};
  for(const k of Object.keys(PHOTOS))P.fotos[k]=await guarda(PHOTOS[k]);
  for(let i=0;i<LOTES.length;i++){
    const g=LOTES[i],ex=EXTRA[i]||{},L={lote:g.lote,rows:g.rows,own:g.own||'',manual:!!g.manual};
    if(ex.loc!==undefined)L.loc=ex.loc;if(ex.zoom)L.zoom=ex.zoom;
    if(ex.foto&&ex.src!==PHOTOS[loteKey(g.lote)])L.foto=await guarda(null,ex.foto);
    if(ex.an){L.animais={};for(const a of Object.keys(ex.an)){const an=ex.an[a]||{},A={};if(an.zoom)A.zoom=an.zoom;if(an.foto)A.foto=await guarda(null,an.foto);if(Object.keys(A).length)L.animais[a]=A;}}
    P.lotes.push(L);
  }
  for(const k of ['art','bg','capa','contra','logo'])if(layout[k])P.layout[k]={arquivo:await guarda(layout[k].file),nome:layout[k].file.name||k};
  for(const t of ['CORTE','TROPA'])if(LAYS[t])P.layouts[t]=JSON.parse(JSON.stringify(LAYS[t]));
  return{P,usados};
}
// cada catálogo (MB, Capão, Sesmarias, Aurora) guarda o seu próprio trabalho
const chaveEstado=t=>t==='mb'?'estado':'estado-'+t;
async function limparImagens(){ // apaga as imagens que nenhum catálogo salvo usa mais
  const ks=await IDB.keys(),usadas=new Set();
  for(const k of ks)if(String(k).startsWith('estado')){const e=await IDB.get(k);(JSON.stringify(e&&e.P||{}).match(/idb:img-[^"]+/g)||[]).forEach(x=>usadas.add(x.slice(4)));}
  for(const k of ks)if(String(k).startsWith('img-')&&!usadas.has(k)){await IDB.del(k);GRAV.delete(k);}
}
async function salvarAuto(chave){
  chave=chave||chaveEstado(CC_TEMA);
  if(window.__restaurando)return; // restaurando um backup: não mexe no que acabou de ser gravado
  if(AUTO_OCUP)return;AUTO_OCUP=true;
  try{
    if(!LOTES.length&&!Object.values(layout).some(Boolean)){await IDB.del(chave);$('autoSt').textContent='';}
    else{
      const{P}=await montarEstado();
      await IDB.set(chave,{P,quando:Date.now(),lotes:LOTES.length});
      await limparImagens();
      const h=new Date();$('autoSt').textContent=`✓ Salvo automaticamente às ${String(h.getHours()).padStart(2,'0')}:${String(h.getMinutes()).padStart(2,'0')}`;
    }
  }catch(e){$('autoSt').textContent='';}
  AUTO_OCUP=false;
}
function autoLiberar(){ // começa a salvar (e esquece o salvamento anterior, se a pessoa já começou outro trabalho)
  if(AUTO_PEND){AUTO_PEND=null;$('auto').classList.add('hidden');}
  AUTO_ON=true;
}
setInterval(()=>{if(!AUTO_ON||AUTO_OCUP)return;let sg;try{sg=assinatura();}catch(e){return;}if(sg!==AUTO_SIG){AUTO_SIG=sg;salvarAuto();try{renderConf();repAgenda();}catch(e){}}},3000);
const temDados=e=>e&&e.P&&e.P.lotes&&(e.P.lotes.length||Object.keys(e.P.layout||{}).length);
async function verificarSalvo(){
  try{
    const e=await IDB.get(chaveEstado(CC_TEMA));
    if(temDados(e)){
      AUTO_PEND=e;const d=new Date(e.quando);
      $('autoT').textContent=`Você tem um catálogo salvo automaticamente em ${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})} · ${e.P.lotes.length} lote(s)`;
      $('auto').classList.remove('hidden');
    }else AUTO_ON=true;
  }catch(err){AUTO_ON=false;}
}
const VERIF=verificarSalvo();
const pegaIDB=async ref=>{if(!ref||!String(ref).startsWith('idb:'))return null;const id=String(ref).slice(4),b=await IDB.get(id);if(b){imgIds.set(b,id);GRAV.add(id);}return b||null;};
// troca de catálogo: guarda o que estava aberto no catálogo anterior e abre o salvo do novo
let TROCA=Promise.resolve();
function trocarEstado(antigo,novo){
  TROCA=TROCA.then(async()=>{
    await VERIF;const ativo=AUTO_ON;AUTO_ON=false;while(AUTO_OCUP)await new Promise(r=>setTimeout(r,100));
    try{
      if(AUTO_PEND){AUTO_PEND=null;$('auto').classList.add('hidden');} // nada aberto ainda: só troca o aviso
      else if(ativo)await salvarAuto(chaveEstado(antigo));
      const vazio={lotes:[],layout:{},textos:{selo:'MB LEILÕES',l1:'WWW.MBLEILOES.COM.BR',l2:''}};
      const e=await IDB.get(chaveEstado(novo));
      if(temDados(e)){await aplicarProjeto(e.P,pegaIDB,true,e.P.planilha);vToast(`Catálogo ${novo==='mb'?'da MB':(TEMA_INFO[novo]||{}).nome||''} aberto: ${LOTES.length} lote(s) salvos.`);}
      else{await aplicarProjeto(vazio,async()=>null,true,'');$('autoSt').textContent='';}
      if(window.ccAbrir)window.ccAbrir();
    }catch(err){}
    try{AUTO_SIG=assinatura();}catch(x){}AUTO_ON=true;
  });
  return TROCA;
}
$('autoSim').onclick=async()=>{
  const e=AUTO_PEND;if(!e)return;$('autoSim').disabled=true;
  const pega=async ref=>{if(!ref||!String(ref).startsWith('idb:'))return null;const id=String(ref).slice(4),b=await IDB.get(id);if(b){imgIds.set(b,id);GRAV.add(id);}return b||null;};
  try{await aplicarProjeto(e.P,pega,true,e.P.planilha);vToast(`Catálogo recuperado: ${LOTES.length} lote(s).`);}catch(err){vToast('Não consegui recuperar o catálogo salvo.');}
  AUTO_PEND=null;$('auto').classList.add('hidden');$('autoSim').disabled=false;
  try{AUTO_SIG=assinatura();}catch(x){}AUTO_ON=true;
};
$('autoNao').onclick=async()=>{AUTO_PEND=null;$('auto').classList.add('hidden');try{await IDB.del(chaveEstado(CC_TEMA));await limparImagens();}catch(e){}AUTO_ON=true;vToast('Começando um catálogo novo.');};
// miniatura do catálogo para o cartão da página MB: uma página de Corte, uma de Touro e uma de Matriz com cria e prenhez
window.ccPreview=async cv=>{
  await fontsOk();
  try{if(!baseImg())BASEI={img:await loadImgUrl(IMG_FUNDO_CORTE)};}catch(e){}
  try{LOGOI={url:IMG_MB,img:await loadImgUrl(IMG_MB)};}catch(e){}
  const x=cv.getContext('2d'),W=cv.width,H=cv.height;x.fillStyle='#3b2414';x.fillRect(0,0,W,H);
  const ex={},g1={lote:'26',rows:[{LOTE:'26',QTD:'34',SEXO:'Fêmea',CATEGORIA:'Novilha','RAÇA':'Nelore',PESO:'356','LOCALIZAÇÃO':'Cuiabá - MT'}]};
  const g2={lote:'03',rows:[{LOTE:'03',ANIMAL:'01',REGISTRO:'AURR 1670',NASC:'05/01/2023',PESO:'580',CE:'36',iABCZ:'14,2',DECA:'1',PAI:'BLEU',['AVÔ MAT.']:'BAO DMS'}]};
  const g3={lote:'76',rows:[{LOTE:'76',ANIMAL:'01',NOME:'FEROZ FIV',REGISTRO:'AUJR 91',NASC:'12/04/2016',PESO:'596',iABCZ:'7,24',DECA:'4',PAI:'BITELO',['AVÔ MAT.']:'JERU FIV DO BRUMADO',['CRIA REG']:'AURR 2956',['CRIA SEXO']:'MACHO',['CRIA iABCZ']:'14,39',['CRIA DECA']:'1',['CRIA NASC']:'15/03/2026',['CRIA PAI']:'GUEMPER FIV',STATUS:'INSEMINADA',COBERTURA:'07/03/2026',['PREV. PARTO']:'07/12/2026',['PAI DA PRENHEZ']:'OIAMPI TERRA BOA'},{},{}]};
  const pags=[[g1,'CORTE'],[g2,'TOURO'],[g3,'MATRIZ PRENHA + CRIA']];
  const salvaLAY=LAY,ph=H-40;let xx=0;const lar=[];
  const imgs=pags.map(([g,t])=>{LAY=layFor(t);const h=pageH(),c=document.createElement('canvas');c.width=LW;c.height=h;
    renderPage(c.getContext('2d'),rowOf(g,ex,MATS.includes(t)||t==='TOURO'?0:null),{});lar.push(ph*LW/h);return c;});
  LAY=salvaLAY;
  const gap=40,tot=lar.reduce((a,b)=>a+b,0)+gap*(lar.length-1);xx=(W-tot)/2;
  imgs.forEach((c,i)=>{x.save();x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=18;x.shadowOffsetY=6;x.drawImage(c,xx,20,lar[i],ph);x.restore();xx+=lar[i]+gap;});
};
window.ccAbrir=()=>{renderModelos();renderGerar();};
/* ---- capas (miniaturas) do YouTube de cada lote: vem desligado, a pessoa liga na aba Gerar ---- */
(()=>{
  const LG={mb:'logo-mb-leiloes.png',capao:'logo-capao-de-angico.png',sesmarias:'logo-nelore-sesmarias.png',aurora:'logo-nelore-aurora.png'};
  const lgImg={};const logo=()=>{const k=LG[CC_TEMA]?CC_TEMA:'mb';return lgImg[k]||(lgImg[k]=loadImgUrl('assets/img/'+LG[k]).catch(()=>null));};
  let yi=0;const on=()=>$('ytOn').checked;
  try{$('ytOn').checked=localStorage.getItem('cc_yt_on')==='1';$('ytTop').value=localStorage.getItem('cc_yt_top')||'';}catch(e){}
  const U=v=>String(v||'').trim().toUpperCase();
  function linhas(g){const r=g.rows[0]||{};
    if(gv(r,'QTD')&&!gv(r,'REGISTRO')){const q=gv(r,'QTD');return[[q,plural(gv(r,'SEXO'),q),U(gv(r,'CATEGORIA'))].filter(Boolean).join(' '),[U(gv(r,'RAÇA')||gv(r,'PELAGEM')),gv(r,'PESO')?(/^[\d.,]+$/.test(gv(r,'PESO'))?gv(r,'PESO')+' KG':U(gv(r,'PESO'))):U(gv(r,'IDADE'))].filter(Boolean).join(' · ')];}
    const n=g.rows.length,m=g.rows.filter(isMatriz).length,t=n-m,w=[t&&`${t} ${t===1?'TOURO':'TOUROS'}`,m&&`${m} ${m===1?'MATRIZ':'MATRIZES'}`].filter(Boolean).join(' E ');
    return[w,n===1?U(gv(r,'REGISTRO')||gv(r,'NOME')):''];}
  async function desenha(c,i){
    const g=LOTES[i];const x=c.getContext('2d'),W=1280,H=720;c.width=W;c.height=H;await fontsOk();
    x.fillStyle='#1c120b';x.fillRect(0,0,W,H);if(!g)return;
    const ex=EXTRA[i]||{},an=ex.an?Object.values(ex.an).find(a=>a.img):null,im=ex.img||(an&&an.img);
    if(im){const s=Math.max(W/im.naturalWidth,H/im.naturalHeight),dw=im.naturalWidth*s,dh=im.naturalHeight*s;x.drawImage(im,(W-dw)/2,(H-dh)/2,dw,dh);}
    const gr=x.createLinearGradient(0,0,W*.75,0);gr.addColorStop(0,'rgba(20,12,6,.92)');gr.addColorStop(.55,'rgba(20,12,6,.55)');gr.addColorStop(1,'rgba(20,12,6,0)');x.fillStyle=gr;x.fillRect(0,0,W,H);
    const gb=x.createLinearGradient(0,H*.55,0,H);gb.addColorStop(0,'rgba(0,0,0,0)');gb.addColorStop(1,'rgba(0,0,0,.6)');x.fillStyle=gb;x.fillRect(0,0,W,H);
    const top=$('ytTop').value.trim();x.textBaseline='alphabetic';x.textAlign='left';
    if(top){x.font=FF(700,40);x.fillStyle='#f2d79c';x.fillText(U(top).slice(0,60),60,90);}
    const L=/^\d+$/.test(g.lote)?g.lote.padStart(2,'0'):U(g.lote);
    x.font=FF(700,64);x.fillStyle='#d9b25f';x.fillText('LOTE',60,top?250:220);
    let fs=270;x.font=FF(700,fs);while(x.measureText(L).width>W*.6&&fs>80){fs-=10;x.font=FF(700,fs);}
    x.fillStyle='#ffffff';x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=18;x.fillText(L,50,(top?250:220)+fs*.86);x.shadowBlur=0;
    const [l1,l2]=linhas(g);let y=(top?250:220)+fs*.86+95;
    if(l1){let f1=56;x.font=FF(700,f1);while(x.measureText(l1).width>W*.62&&f1>24){f1-=2;x.font=FF(700,f1);}
      const tw=x.measureText(l1).width;x.fillStyle='#d9b25f';x.beginPath();x.roundRect(50,y-f1*.95,tw+40,f1*1.35,14);x.fill();x.fillStyle='#2a1a10';x.fillText(l1,70,y);y+=f1*.6+44;}
    if(l2){x.font=FF(600,38);x.fillStyle='#ffffff';x.fillText(l2.slice(0,50),56,y);}
    const lg=await logo();if(lg){const lh=150,lw=Math.min(300,lh*lg.naturalWidth/lg.naturalHeight),lh2=lw*lg.naturalHeight/lg.naturalWidth;x.drawImage(lg,W-lw-40,40,lw,lh2);}
  }
  const nome=i=>{const g=LOTES[i];return 'CAPA YOUTUBE - LOTE '+(/^\d+$/.test(g.lote)?g.lote.padStart(2,'0'):U(g.lote).replace(/[\\/:*?"<>|]+/g,'-'))+'.jpg';};
  const blob=c=>new Promise(r=>c.toBlob(r,'image/jpeg',.9));
  async function mostra(){$('ytBox').hidden=!on();if(!on())return;
    if(!LOTES.length){$('ytLb').textContent='';$('ytMsg').textContent='Carregue a planilha para ver as capas.';await desenha($('ytCv'),-1);return;}
    yi=Math.max(0,Math.min(yi,LOTES.length-1));$('ytLb').textContent=`Lote ${LOTES[yi].lote} · ${yi+1} de ${LOTES.length}`;
    const semFoto=LOTES.filter((g,i)=>{const ex=EXTRA[i]||{};return !(ex.img||(ex.an&&Object.values(ex.an).some(a=>a.img)));}).length;
    $('ytMsg').textContent=semFoto?`${semFoto} lote(s) ainda sem foto: a capa sai com fundo escuro. As fotos vêm da aba Fotos.`:'';
    await desenha($('ytCv'),yi);}
  $('ytOn').onchange=()=>{try{localStorage.setItem('cc_yt_on',on()?'1':'0');}catch(e){}mostra();};
  $('ytTop').oninput=()=>{try{localStorage.setItem('cc_yt_top',$('ytTop').value);}catch(e){}mostra();};
  $('ytAnt').onclick=()=>{yi=(yi-1+LOTES.length)%Math.max(1,LOTES.length);mostra();};
  $('ytProx').onclick=()=>{yi=(yi+1)%Math.max(1,LOTES.length);mostra();};
  $('ytUma').onclick=async()=>{if(!LOTES.length)return;const c=document.createElement('canvas');await desenha(c,yi);download(await blob(c),nome(yi));};
  $('ytZip').onclick=async()=>{if(!LOTES.length)return;const b=$('ytZip');b.disabled=true;const z=new JSZip(),c=document.createElement('canvas');
    for(let i=0;i<LOTES.length;i++){$('ytMsg').textContent=`Gerando ${i+1} de ${LOTES.length}…`;await desenha(c,i);z.file(nome(i),await blob(c));}
    download(await z.generateAsync({type:'blob'}),'CAPAS YOUTUBE.zip');$('ytMsg').textContent=`${LOTES.length} capa(s) baixada(s) num .zip.`;b.disabled=false;};
  window.ccYtMostra=mostra;
})();
/* textos dos lotes (aba Outros > Texto dos lotes): um texto por lote, a partir do catálogo aberto */
window.ccLotesN=()=>LOTES.length;
window.ccImportar=f=>importarProjeto(f);
window.ccNome=()=>PLAN_NOME||'Catálogo';
// dados crus dos lotes (o Texto dos lotes lê as colunas da planilha por conta própria, sem usar o modelo do catálogo)
window.ccLotesRaw=()=>LOTES.map((g,i)=>({lote:g.lote,rows:g.rows,loc:(EXTRA[i]||{}).loc}));
// foto de um lote (ou do animal a, contando do 0) e a marca do catálogo aberto, para a Foto do lote
window.ccFoto=(lote,a)=>{const i=LOTES.findIndex(g=>loteKey(g.lote)===loteKey(lote)),ex=EXTRA[i]||{},an=(ex.an||{})[a]||{};return an.img||ex.img||null;};
window.ccMarca=()=>CC_TEMA;

// troca o catálogo entre MB e Capão de Angico (mesmas funções; muda cores, logos e os modelos disponíveis)
window.ccTema=t=>{
  t=DS_TEMAS[t]?t:'mb';const fz=TEMA_INFO[t];
  const sec=document.getElementById('catalogo'),h1=sec.querySelector('header h1'),lg=sec.querySelector('header .hdlogo');
  if(!lg.dataset.mb)lg.dataset.mb=lg.src;
  sec.classList.toggle('fazenda',!!fz);
  if(fz){h1.innerHTML=`<a class="voltamb" href="#catalogos">← Voltar para Catálogos</a>Catálogo ${fz.nome}<small>Leia a planilha, confira os modelos (Touro P.O, Matriz, Matriz Prenha, Matriz + Cria e Matriz Prenha + Cria) e gere o PDF do catálogo. Tudo roda no seu navegador, nada é enviado.</small>`;
    if(typeof imgs!=='undefined'&&imgs[t])lg.src=imgs[t].src;}
  else{h1.innerHTML='<a class="voltamb" href="#catalogos">← Voltar para Catálogos</a>Catálogo Corte<small>Leia a planilha, confira os modelos (Corte, Tropa, Touro e Matriz) e gere o PDF do catálogo. Tudo roda no seu navegador, nada é enviado.</small>';
    lg.src=lg.dataset.mb;}
  if(CC_TEMA===t){smPainel();return;}
  smPainel(t);const antigo=CC_TEMA;CC_TEMA=t;Object.assign(DS,DS_TEMAS[t]);
  if(fz){delete READY.CORTE;delete READY.TROPA;if(USA_FUNDO(GLOBAL))GLOBAL='';}else{READY.CORTE=1;READY.TROPA=1;}
  gmOpts();
  LOTES.forEach((g,n)=>{if(g.type!=='MISTO')draw(n,g,GLOBAL||g.type||'');});
  trocarEstado(antigo,t);
};
// miniatura do catálogo do Capão: Touro, Matriz Prenha e Matriz Prenha + Cria
window.ccPreviewCapao=async(cv,tema='capao')=>{
  await fontsOk();try{if(!LOGOI.img)LOGOI={url:IMG_MB,img:await loadImgUrl(IMG_MB)};}catch(e){}
  // troca de tema só durante o desenho (sem await no meio, para não atrapalhar o catálogo aberto)
  const ant=CC_TEMA,antDS=Object.assign({},DS);CC_TEMA=tema;Object.assign(DS,DS_TEMAS[tema]);
  try{
    const x=cv.getContext('2d'),W=cv.width,H=cv.height;x.fillStyle=DS_TEMAS[tema].top1;x.fillRect(0,0,W,H);
    const g2={lote:'01',rows:[{LOTE:'01',ANIMAL:'01',REGISTRO:'ECAP 719',NASC:'14/04/2025',PESO:'460',CE:'34',iABCZ:'17,88',DECA:'1',PAI:'DIJU DAS CANGAS',['AVÔ MAT.']:'C8288 DA MN'}]};
    const g3={lote:'02',rows:[{LOTE:'02',ANIMAL:'01',NOME:'NOME DA MATRIZ',REGISTRO:'ECAP 0000',NASC:'00/00/0000',PESO:'000',iABCZ:'00,00',DECA:'0',PAI:'NOME DO PAI',['AVÔ MAT.']:'NOME DO AVÔ',STATUS:'PRENHA',COBERTURA:'IATF',['PREV. PARTO']:'00/00/0000',['PAI DA PRENHEZ']:'NOME DO TOURO'}]};
    const g4={lote:'03',rows:[Object.assign({},g3.rows[0],{LOTE:'03',['CRIA REG']:'ECAP 0000',['CRIA SEXO']:'MACHO',['CRIA iABCZ']:'00,00',['CRIA DECA']:'0',['CRIA NASC']:'00/00/0000',['CRIA PAI']:'NOME DO PAI'})]};
    const pags=[[g2,'TOURO'],[g3,'MATRIZ PRENHA'],[g4,'MATRIZ PRENHA + CRIA']];
    const salva=LAY,ph=H-40,lar=[];
    const cs=pags.map(([g,t])=>{LAY=layFor(t);const h=pageH(),c=document.createElement('canvas');c.width=LW;c.height=h;
      renderPage(c.getContext('2d'),rowOf(g,{},0),{});lar.push(ph*LW/h);return c;});
    LAY=salva;
    const gap=40,tot=lar.reduce((a,b)=>a+b,0)+gap*(lar.length-1);let xx=(W-tot)/2;
    cs.forEach((c,i)=>{x.save();x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=18;x.shadowOffsetY=6;x.drawImage(c,xx,20,lar[i],ph);x.restore();xx+=lar[i]+gap;});
  }finally{CC_TEMA=ant;Object.assign(DS,antDS);}
};

})();
