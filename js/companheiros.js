/* ===== Companheiro: vaquinha pixel art que anda pela parte de baixo do site ===== */
(()=>{
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a);
const GW=34,GH=32,OY=4,ESC=3; // OY: folga em cima para orelhas/cabeça não cortarem; // grade do desenho (pixels) e quanto aumenta na tela
const COR={w:'#fffaf2',W:'#efe4d6',s:'#3b2a20',p:'#f6aabb',P:'#d9738c',h:'#ecdcab',H:'#c9b37a',e:'#1b1410',E:'#ffffff',b:'#ff9db4',g:'#4b3a2e',y:'#f4c542',Y:'#c99a1f',r:'#c94a3a',t:'#3b2a20',u:'#f6b3c2',n:'#f1eee9',N:'#cfc9c1',D:'#a8a198',m:'#4a4340',M:'#1f1b19',k:'#4a3f36',c:'#2f6fb8',a:'#b8733c',A:'#93572c',q:'#3a2416',z:'#e9cda8',Z:'#b98f6a'};
let MOD='malhada'; // modelo atual: malhada | nelore
// ---------- desenho ----------
// desenha a vaca numa grade pequena (cada célula vira um "pixel"), depois contorna tudo de marrom escuro
// ---------- bichos novos (granja, pets, pantanal) ----------
Object.assign(COR,{K:'#2b2522',K2:'#463d38',J:'#d99a5c',j:'#b67a40',ml:'#8a6a52',mL:'#6c503c',bu:'#a19c96',bU:'#7d7873',
  pk:'#f7a9b9',pK:'#e3869c',lw:'#fbf8f1',lW:'#e2dbcf',az:'#2f7fd6',aZ:'#1f5ea8',am:'#f6c631',gv:'#53b84a',
  jc:'#5f8c3b',jC:'#cfd68c',jd:'#3d5e25',cp:'#a06f47',cP:'#7d5636',dc:'#dc954b',dC:'#b77431',dl:'#f3c690',
  gt:'#a2a8b0',gT:'#7c828b',gs:'#555a62',cr:'#e9483a',ol:'#f0b43a'});
function grade(){const g=[...Array(GH)].map(()=>Array(GW).fill(''));
  const px=(x,y,c)=>{x=Math.round(x);y=Math.round(y)+OY;if(x>=0&&y>=0&&x<GW&&y<GH)g[y][x]=c;};
  const ret=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)px(x+i,y+j,c);};
  const red=(x,y,w,h,c,r=1)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){const cx=i<r?r-i:i>=w-r?i-(w-1-r):0,cy=j<r?r-j:j>=h-r?j-(h-1-r):0;if(cx*cx+cy*cy<=r*r+.5)px(x+i,y+j,c);}};
  const linha=(ax,ay,bx,by,rr,c)=>{for(let t=0;t<=1.001;t+=.07)red(Math.round(ax+(bx-ax)*t-rr),Math.round(ay+(by-ay)*t-rr),rr*2+1,rr*2+1,c,rr);};
  return{g,px,ret,red,linha};}
// olho no estilo dos outros; claro=true para bicho de cara escura
function olho(px,ret,x,y,o,i,claro){const t=o.olho||'aberto',e=claro?'E':'e',h=claro?'e':'E';
  if(t==='confusa'){if(i===0){ret(x,y-1,2,3,e);px(x,y-1,h);}else{px(x,y+1,e);px(x+1,y+1,e);}return;}
  if(t==='fechado')ret(x,y+1,2,1,e);
  else if(t==='feliz'){px(x,y+1,e);px(x+1,y,e);px(x+2,y+1,e);}
  else if(t==='x'){ret(x,y,2,2,e);}
  else if(t==='tonta'){ret(x,y,2,2,e);px(x+(o.fr%2),y+(o.fr>>1&1),h);}
  else if(t==='grande'){ret(x,y-1,2,3,e);px(x,y-1,h);}
  else{ret(x,y,2,2,e);px(x,y,h);}}
function pernas(ret,o,xs,topo,alt,cor,casco,by){if(o.deitada)return;const L=o.legs||[0,0,0,0];
  xs.forEach(([x,k,w])=>{const d=L[k]||0,dx=typeof d==='object'?d[0]:0,dy=typeof d==='object'?d[1]:d;w=w||2;
    ret(x+dx,topo+by-dy,w,alt,typeof cor==='function'?cor(k):cor);if(casco)ret(x+dx,topo+alt+by-dy,w,1,casco);});}
const bx=o=>(o.by||0)+(o.deitada?3:0);
const BICHO={
porco(o){const{g,px,ret,red}=grade(),by=bx(o),hy=(o.hy||0)+by,hx=o.hx||0,ta=o.tail||0;
  px(5,12+by,'pK');px(4,11+by+Math.round(ta*.5),'pK');px(3,12+by,'pK');px(4,13+by,'pK');
  pernas(ret,o,[[8,0],[11,1],[19,2],[22,3]],19,4,k=>k%2?'pK':'pk','P',by);
  red(6,10+by,19,10,'pk',4);ret(10,18+by,10,1,'pK');
  const X=20+hx,Y=7+hy;red(X,Y,10,9,'pk',3);ret(X+1,Y-1,3,2,'pK');px(X+1,Y-2,'pK');ret(X+6,Y-1,3,2,'pK');px(X+8,Y-2,'pK');
  red(X+7,Y+4,5,4,'pK',1);px(X+9,Y+5,'P');px(X+10,Y+5,'P');
  olho(px,ret,X+2,Y+3,o,0);olho(px,ret,X+5,Y+3,o,1);px(X+2,Y+6,'b');
  if(o.boca||o.torta)ret(X+7,Y+8,3,1,'P');return g;},
ovelha(o){const{g,px,ret,red}=grade(),by=bx(o),hy=(o.hy||0)+by,hx=o.hx||0;
  red(4,12+by,4,4,'lw',2);
  pernas(ret,o,[[8,0],[11,1],[18,2],[21,3]],18,5,'m','M',by);
  [8,12,16,20].forEach((c,i)=>{red(c-4,8+by+(i%2),8,7,'lw',3);red(c-4,12+by,8,7,'lw',3);});
  [[7,10],[12,9],[17,10],[10,15],[16,16],[21,13]].forEach(([x,y])=>px(x,y+by,'lW'));
  const X=20+hx,Y=4+hy;ret(X-1,Y+5,2,2,'m');ret(X+8,Y+5,2,2,'m');
  red(X+1,Y+2,7,9,'m',2);red(X+1,Y,7,4,'lw',2);px(X+3,Y+1,'lW');
  olho(px,ret,X+2,Y+5,o,0,true);olho(px,ret,X+5,Y+5,o,1,true);px(X+4,Y+9,'M');if(o.boca||o.torta)ret(X+3,Y+9,3,1,'M');return g;},
galinha(o){const{g,px,ret,red,linha}=grade(),by=bx(o),hy0=o.hy||0,hy=(hy0>=4?hy0*2:hy0)+by,hx=hy0>=4?2:(o.hx||0),ta=o.tail||0;
  ret(5,5+by+Math.round(ta*.4),3,6,'W');ret(7,4+by,2,6,'w');px(5,4+by,'W');
  if(!o.deitada){const L=o.legs||[0,0,0,0];[[13,0],[17,2]].forEach(([x,k])=>{const d=L[k]||0,dx=typeof d==='object'?d[0]:0,dy=typeof d==='object'?Math.max(0,d[1]):d;ret(x+dx,18+by-dy,1,5,'ol');ret(x+dx-1,23+by-dy,3,1,'ol');});}
  red(7,9+by,15,10,'w',4);red(10,11+by,8,5,'W',2);
  const X=19+hx,Y=2+hy;linha(19,11+by,X+2,Y+5,2,'w');
  red(X,Y+2,6,7,'w',2);px(X+1,Y+1,'cr');ret(X+2,Y,1,2,'cr');px(X+3,Y+1,'cr');ret(X+4,Y,1,2,'cr');
  ret(X+6,Y+4,2,2,'y');px(X+8,Y+5,'Y');ret(X+5,Y+6,1,2,'cr');olho(px,ret,X+3,Y+3,o,0);if(o.boca)px(X+8,Y+4,'Y');return g;},
cachorro(o){const{g,px,ret,red}=grade(),by=bx(o),hy=(o.hy||0)+by,hx=o.hx||0,ta=o.tail||0;
  [[7,11],[6,10],[5,9],[5,8],[6,7]].forEach(([x,y],i)=>{px(x+Math.round(ta*i*.4),y+by,'dc');px(x+1+Math.round(ta*i*.4),y+by,'dc');});
  pernas(ret,o,[[8,0],[11,1],[18,2],[21,3]],18,5,k=>k%2?'dC':'dc','dl',by);
  red(6,11+by,17,8,'dc',3);red(18,12+by,5,6,'dl',2);
  const X=18+hx,Y=3+hy;ret(X+1,Y+7,6,4,'dc');red(X,Y+1,9,8,'dc',3);red(X+6,Y+4,6,4,'dl',1);ret(X+10,Y+4,2,2,'K');
  ret(X+1,Y+1,3,7,'dC');px(X+2,Y+8,'dC');
  olho(px,ret,X+3,Y+3,o,0);olho(px,ret,X+6,Y+3,o,1);px(X+5,Y+6,'b');
  if(o.boca||o.torta){ret(X+7,Y+7,4,1,'dC');ret(X+8,Y+8,2,2,'p');}return g;},
gato(o){const{g,px,ret,red}=grade(),by=bx(o),hy=(o.hy||0)+by,hx=o.hx||0,ta=o.tail||0;
  [[7,13],[6,12],[5,11],[5,10],[5,9],[5,8],[6,7],[7,6]].forEach(([x,y],i)=>{const s=Math.round(Math.sin(i*.6)*ta*.8);px(x+s,y+by,i>5?'gs':'gt');px(x+1+s,y+by,'gt');});
  pernas(ret,o,[[9,0],[12,1],[18,2],[21,3]],18,5,k=>k%2?'gT':'gt','w',by);
  red(7,12+by,16,7,'gt',3);[12,15,18].forEach(x=>{px(x,12+by,'gs');px(x,13+by,'gs');px(x-1,14+by,'gs');});
  const X=18+hx,Y=4+hy;
  ret(X+1,Y,1,3,'gt');ret(X+2,Y+1,1,2,'gt');px(X+2,Y+2,'p');ret(X+7,Y,1,3,'gt');ret(X+6,Y+1,1,2,'gt');px(X+6,Y+2,'p');
  red(X,Y+2,9,8,'gt',3);px(X+4,Y+3,'gs');px(X+4,Y+4,'gs');px(X+3,Y+3,'gs');px(X+5,Y+3,'gs');
  red(X+3,Y+7,4,3,'w',1);px(X+4,Y+7,'p');px(X+5,Y+7,'p');
  olho(px,ret,X+1,Y+5,o,0);olho(px,ret,X+6,Y+5,o,1);if(o.boca||o.torta)ret(X+4,Y+9,2,1,'P');return g;},
coelho(o){const{g,px,ret,red}=grade(),by=bx(o)-(o.deitada?1:0),hy=Math.min(3,o.hy||0)+by,hx=o.hx||0,L=o.legs||[0,0,0,0];
  const pulo=typeof L[2]==='object'&&L[2][1]>0?1:0;
  red(3,13+by-pulo,5,5,'w',2);
  red(6,11+by-pulo,14,11,'w',5);red(7,15+by-pulo,9,7,'W',3);
  ret(7,22+by,9,1,'W');ret(7,23+by,8,1,'W');
  if(!o.deitada){const d=L[2],dx=typeof d==='object'?d[0]:0;ret(17+dx,19+by-pulo,2,5-(pulo?0:1),'w');ret(19+dx,20+by-pulo,2,4-(pulo?0:1),'w');}
  const X=15+hx,Y=4+hy-pulo;
  ret(X+3,Y-6,3,9,'w');ret(X+4,Y-5,1,7,'p');px(X+3,Y-6,'');px(X+5,Y-6,'');
  ret(X+6,Y-5,3,8,'W');px(X+6,Y-5,'');px(X+8,Y-5,'');
  red(X,Y+1,11,9,'w',4);
  olho(px,ret,X+6,Y+4,o,0);px(X+10,Y+6,'p');px(X+9,Y+6,'p');px(X+6,Y+7,'b');px(X+7,Y+7,'b');
  if(o.boca||o.torta)ret(X+8,Y+8,2,1,'P');return g;},
capivara(o){const{g,px,ret,red}=grade(),by=bx(o),hy=(o.hy||0)+by,hx=o.hx||0;
  pernas(ret,o,[[8,0],[11,1],[19,2],[22,3]],19,4,k=>k%2?'cP':'cp','q',by);
  red(5,10+by,20,10,'cp',4);[[9,12],[13,11],[17,13],[11,16],[20,15]].forEach(([x,y])=>px(x,y+by,'cP'));
  const X=19+hx,Y=6+hy;red(X,Y,11,10,'cp',3);ret(X+8,Y+3,4,6,'cP');px(X+11,Y+4,'q');px(X+10,Y+4,'q');
  ret(X+1,Y-1,2,2,'cP');ret(X+4,Y-1,2,2,'cP');
  olho(px,ret,X+5,Y+2,o,0);px(X+6,Y+6,'b');if(o.boca||o.torta)ret(X+8,Y+9,4,1,'q');return g;},
tuiuiu(o){const{g,px,ret,red,linha}=grade(),by=bx(o),hy0=o.hy||0,hy=(hy0>=4?hy0*2.6:hy0)+by,hx=hy0>=4?2:(o.hx||0);
  if(!o.deitada){const L=o.legs||[0,0,0,0];[[12,0],[16,2]].forEach(([x,k])=>{const d=L[k]||0,dx=typeof d==='object'?d[0]:0,dy=typeof d==='object'?Math.max(0,d[1]):d;ret(x+dx,15+by-dy,1,8,'K');ret(x+dx-1,23+by-dy,3,1,'K');});}
  red(5,7+by,15,9,'w',4);ret(5,12+by,5,3,'K');px(4,13+by,'K');red(8,9+by,8,4,'W',2);
  const X=20+hx,Y=Math.round(1+hy);linha(18,9+by,X+1,Y+3,1,'K');ret(16,8+by,4,2,'cr');
  red(X-1,Y,5,5,'K',2);ret(X+3,Y+2,8,2,'K');ret(X+3,Y+4,6,1,'K');px(X+11,Y+1,'K');
  const t=o.olho||'aberto';if(t!=='fechado')px(X+1,Y+1,'E');if(t==='grande'||t==='confusa')px(X+1,Y+2,'E');
  if(o.boca)ret(X+3,Y+4,6,1,'cr');return g;},
jacare(o){const{g,px,ret,red}=grade(),by=Math.max(0,bx(o)-2),hy0=o.hy||0,hy=(hy0<0?-1:0)+by,hx=o.hx||0,ta=o.tail||0,L=o.legs||[0,0,0,0];
  for(let i=0;i<10;i++){const y=17+by+Math.round(Math.sin(i*.45)*ta*.5*(i/9)),h=i<3?4:i<6?3:i<8?2:1,y0=y-Math.floor(h/2);ret(8-i,y0,1,h,'jc');if(i%2==0)px(8-i,y0,'jd');}
  if(!o.deitada)[[10,0],[13,1],[18,2],[21,3]].forEach(([x,k])=>{const d=L[k]||0,dx=typeof d==='object'?d[0]:0,up=typeof d==='object'&&d[1]>0?1:0;ret(x+dx,21+by-up,2,2,'jc');ret(x+dx-(k<2?1:0),23+by-up,3,1,'jd');});
  red(7,15+by,17,7,'jc',3);ret(9,20+by,13,1,'jC');ret(10,19+by,11,1,'jC');
  for(let x=9;x<22;x+=2){px(x,14+by,'jd');px(x,16+by,'jd');}
  const X=22+hx,Y=14+hy;red(X,Y+1,6,6,'jc',2);red(X+1,Y-1,4,3,'jc',1);ret(X+5,Y+2,8,4,'jc');
  const t=o.olho||'aberto';if(t==='fechado')ret(X+2,Y,2,1,'jd');else{px(X+2,Y-1,'ol');px(X+3,Y-1,'ol');px(X+3,Y,'e');px(X+2,Y,'ol');}
  px(X+11,Y+2,'jd');
  if(o.boca||o.torta){ret(X+5,Y+5,8,1,'P');ret(X+5,Y+6,7,1,'jc');[6,8,10].forEach(i=>{px(X+i,Y+4,'E');px(X+i+1,Y+5,'E');});}
  else{ret(X+4,Y+5,9,1,'jd');[6,8,10,12].forEach(i=>px(X+i,Y+4,'E'));}
  return g;},
arara(o){const{g,px,ret,red}=grade(),by=bx(o),hy0=o.hy||0,hy=(hy0>=4?7:hy0)+by,hx=hy0>=4?2:(o.hx||0),ta=o.tail||0;
  for(let i=0;i<11;i++){const x=12-i,y=17+by+Math.round(i*.45+Math.sin(i*.7)*ta*.4*(i/10));px(x,y,'az');px(x,y+1,i<6?'am':'cr');if(i<5)px(x,y-1,'az');}
  if(!o.deitada){const L=o.legs||[0,0,0,0];[[14,0],[17,2]].forEach(([x,k])=>{const d=L[k]||0,dx=typeof d==='object'?d[0]:0,dy=typeof d==='object'?Math.max(0,d[1]):0;ret(x+dx,21+by-dy,1,2,'D');ret(x+dx-1,23+by-dy,3,1,'D');});}
  red(11,8+by,10,14,'az',4);red(16,10+by,5,11,'am',2);red(10,10+by,7,10,'aZ',3);px(12,11+by,'gv');px(13,11+by,'gv');px(12,12+by,'gv');
  const X=15+hx,Y=Math.round(hy);red(X+1,Y+5,6,6,'az',2);
  red(X,Y,9,8,'az',3);ret(X+2,Y,4,2,'gv');px(X+1,Y+1,'gv');
  red(X+4,Y+2,4,5,'E',1);px(X+5,Y+5,'K2');px(X+6,Y+6,'K2');
  ret(X+8,Y+2,2,4,'K');ret(X+10,Y+3,1,4,'K');px(X+9,Y+6,'K');px(X+9,Y+7,'K2');px(X+8,Y+6,'K2');
  olho(px,ret,X+5,Y+3,o,0);if(o.boca){px(X+9,Y+5,'cr');}return g;},
};

// cavalinho alazão: pescoço liga o corpo à cabeça (acompanha quando a cabeça abaixa pra comer)
function cavalo(o){
  const g=[...Array(GH)].map(()=>Array(GW).fill(''));
  const px=(x,y,c)=>{x=Math.round(x);y=Math.round(y)+OY;if(x>=0&&y>=0&&x<GW&&y<GH)g[y][x]=c;};
  const ret=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)px(x+i,y+j,c);};
  const red=(x,y,w,h,c,r=1)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){const cx=i<r?r-i:i>=w-r?i-(w-1-r):0,cy=j<r?r-j:j>=h-r?j-(h-1-r):0;if(cx*cx+cy*cy<=r*r+.5)px(x+i,y+j,c);}};
  const v=o.mod,mu=v==='mula',bu=v==='burro',dt=o.deitada,by=(o.by||0)+(dt?2:0),hy=((o.hy||0)>=4?Math.round(o.hy*2.1):(o.hy||0))+by+(dt?1:0),hx=(o.hy||0)>=4?2:(o.hx||0);
  // rabo comprido de crina
  const ta=o.tail||0;if(bu){for(let i=0;i<7;i++)px(5-i*.3,11+by+i,'a');ret(2+Math.round(ta*.6),18+by,2,3,'q');}else for(let i=0;i<9;i++){const x=5-i*.35+Math.sin(i*.5)*ta*.8*(i/8),y=11+by+i;px(x,y,'q');px(x-1,y,i>1?'q':'');if(i>3)px(x+1,y,'q');}
  // pernas compridas com meias brancas nas da frente
  if(!dt){const L=o.legs||[0,0,0,0];[[7,0],[10,1],[19,2],[22,3]].forEach(([x,k])=>{const d=L[k]||0,dx=typeof d==='object'?d[0]:0,dy=typeof d==='object'?d[1]:d;
      ret(x+dx,16+by-dy,2,6,k%2?'A':'a');if(k>=2)ret(x+dx,20+by-dy,2,2,'E');ret(x+dx,22+by-dy,2,1,'q');});}
  else{ret(8,18+by,5,2,'A');ret(18,18+by,5,2,'A');ret(12,19+by,2,1,'q');ret(22,19+by,2,1,'q');}
  // corpo
  red(5,9+by,20,dt?8:9,'a',3);
  // pescoço: do peito até a cabeça
  const X=22+hx,Y=3+hy,ax=21,ay=10+by,bx=X+1,byy=Y+4;
  for(let t=0;t<=1.001;t+=.08){const x=ax+(bx-ax)*t,y=ay+(byy-ay)*t;red(Math.round(x-2),Math.round(y-2),5,5,'a',2);}
  // crina no alto do pescoço
  for(let t=0;t<=1.001;t+=.08){const x=ax+(bx-ax)*t-2.2,y=ay+(byy-ay)*t-1.6;px(x,y,'q');px(x-1,y+1,'q');}
  // cabeça comprida
  ret(X+1,Y-1,1,2,'a');px(X+1,Y-2,'A');ret(X+3,Y-1,1,2,'A');px(X+3,Y-2,'q'); // orelhas
  if(mu||bu){ret(X+1,Y-(bu?6:4),1,bu?6:4,'a');ret(X+3,Y-(bu?5:4),1,bu?5:4,'A');if(bu){px(X+1,Y-6,'q');px(X+3,Y-5,'q');}}
  red(X,Y,6,6,'a',2);red(X+3,Y+3,7,5,'a',2);
  ret(X+1,Y,3,1,'q');px(X+2,Y+1,'q'); // topete
  if(!mu&&!bu){ret(X+4,Y+1,1,3,'E');ret(X+5,Y+3,1,2,'E');} // estrela/lista branca
  red(X+6,Y+4,4,4,'z',1);px(X+8,Y+5,'Z'); // focinho clarinho + narina
  if(o.boca||o.torta)ret(X+6,Y+7,3,1,'Z');
  ret(X+3,Y+3,1,5,'r');ret(X+3,Y+5,6,1,'r');px(X+3,Y+5,'y'); // cabresto
  // olho (de perfil)
  const x=X+2,y=Y+2,t=o.olho||'aberto';
  if(t==='fechado')ret(x,y+1,2,1,'e');
  else if(t==='feliz'){px(x,y+1,'e');px(x+1,y,'e');}
  else if(t==='x'){px(x,y,'e');px(x+1,y+1,'e');}
  else if(t==='tonta'){ret(x,y,2,2,'e');px(x+(o.fr%2),y+(o.fr>>1&1),'E');}
  else if(t==='grande'||t==='confusa'){ret(x,y-1,2,3,'e');px(x,y-1,'E');}
  else{ret(x,y,2,2,'e');px(x,y,'E');}
  px(X+1,Y+4,'b');
  if(mu||bu){const m=mu?{a:'ml',A:'mL'}:{a:'bu',A:'bU',z:'E',Z:'D'};for(const l of g)for(let i=0;i<GW;i++)if(m[l[i]])l[i]=m[l[i]];
    if(bu){for(let i=8;i<22;i++)if(g[15+by+OY]&&g[15+by+OY][i]==='bu')g[15+by+OY][i]='n';}}
  if(o.mod==='pampa'){ // pelagem pampa: branco com manchas grandes marrons
    const B=[[10,12+by,4.6],[6,10+by,3],[19,14+by,3.2],[16,10+by,2.2],[X+1,Y+1,3.6],[X+5,Y+2,1.8]];
    const mancha=(x,y)=>B.some(([cx,cy,r])=>(x-cx)**2+((y-cy)*1.2)**2<=r*r);
    for(let y=0;y<GH;y++)for(let i=0;i<GW;i++){const c=g[y][i];
      if((c==='a'||c==='A')&&!mancha(i,y-OY))g[y][i]=c==='a'?'n':'N';
      else if(c==='E'&&y-OY<16+by)g[y][i]='n';}
    for(let y=0;y<GH;y++)for(let i=0;i<GW;i++)if(g[y][i]==='q'&&(i+y)%3===0)g[y][i]='N'; // crina mesclada
  }
  return g;
}
function quadro(o){if(['cavalo','pampa','mula','burro'].includes(o.mod))return cavalo(o);if(BICHO[o.mod])return BICHO[o.mod](o);
  const g=[...Array(GH)].map(()=>Array(GW).fill(''));
  const px=(x,y,c)=>{x=Math.round(x);y=Math.round(y)+OY;if(x>=0&&y>=0&&x<GW&&y<GH)g[y][x]=c;};
  const ret=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)px(x+i,y+j,c);};
  const red=(x,y,w,h,c,r=1)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){const cx=i<r?r-i:i>=w-r?i-(w-1-r):0,cy=j<r?r-j:j>=h-r?j-(h-1-r):0;if(cx*cx+cy*cy<=r*r+.5)px(x+i,y+j,c);}};
  const by=o.by||0,hy=(o.hy||0)+by,hx=o.hx||0,v=o.mod,nel=v==='nelore',ang=v==='angus',gir=v==='girolando',bez=v==='bezerro',cab=v==='cabra',mal=!v||v==='malhada';
  // rabo (atrás do corpo)
  const ta=o.tail||0;for(let i=0;i<(cab?2:5);i++)px(6-i*.6,12+by+i*(.7+ta*.3)+ (i>2?ta*.6:0),'t');if(!cab)ret(Math.round(3.2-ta*.4),15+by+Math.round(ta),2,2,'s');else{px(5,10+by-Math.round(ta*.5),'w');px(5,11+by,'w');}
  // pernas
  if(!o.deitada){const L=o.legs||[0,0,0,0];[[8,0],[11,1],[19,2],[22,3]].forEach(([x,k])=>{const d=L[k]||0,dx=typeof d==='object'?d[0]:0,dy=typeof d==='object'?d[1]:d;
      ret(x+dx,19+by-dy,2,4,k%2?'W':'w');ret(x+dx,23+by-dy,2,1,'g');});}
  // corpo
  red(6,10+by,20,(o.deitada?8:10),'w',3);
  // úbere
  if(!o.deitada&&(mal||gir))ret(12,19+by,3,1,'u');
  if(nel){red(13,5+by,7,7,'W',3);ret(15,6+by,3,3,'D');px(14,7+by,'D');px(18,7+by,'D');ret(13,10+by,8,1,'W');} // cupim (corcova do nelore)
  // manchas
  [[9,11],[10,11],[11,11],[9,12],[10,12],[11,12],[10,13],[16,15],[17,15],[18,15],[17,16],[16,16],[21,11],[22,11],[21,12],[7,16],[8,16],[7,15]].forEach(([x,y])=>{if(!(mal||bez||cab))return;if(!o.deitada||y<17)px(x,y+by,'s');});
  // cabeça
  const X=19+hx,Y=3+hy;
  if(nel||gir){ret(X,Y+4,2,5,'W');px(X+1,Y+9,'W');px(X+1,Y+5,'D');px(X+1,Y+6,'D'); // orelhas compridas e caídas
    ret(X+11,Y+4,2,5,'W');px(X+11,Y+9,'W');px(X+12,Y+5,'D');
    if(nel){ret(X+3,Y+1,1,2,'k');px(X+2,Y,'k');ret(X+8,Y+1,1,2,'k');px(X+9,Y,'k'); // chifrinhos curtos escuros
    ret(X+1,Y+11,3,3,'W');ret(X+2,Y+14,2,2,'W');px(X+2,Y+16,'W');}else{ret(X+3,Y,1,2,'h');ret(X+8,Y,1,2,'h');}} // barbela
  else{ret(X+1,Y+3,2,3,'s');ret(X,Y+4,2,2,'w');px(X,Y+5,'p'); // orelha
  ret(X+11,Y+3,2,2,'w');px(X+12,Y+4,'p'); // orelha de trás
  if(cab){ret(X+3,Y,1,2,'k');px(X+2,Y-1,'k');px(X+1,Y-1,'k');ret(X+8,Y,1,2,'k');px(X+7,Y-1,'k');px(X+6,Y-1,'k');}
  else if(!(ang||bez)){ret(X+3,Y,1,3,'h');px(X+3,Y-1,'H');ret(X+8,Y,1,3,'h');px(X+8,Y-1,'H');}} // chifres
  red(X+2,Y+2,9,9,'w',3);
  if(mal){ret(X+7,Y+2,3,2,'s');px(X+9,Y+4,'s');}else if(nel){ret(X+4,Y+2,5,1,'W');}else if(gir){ret(X+2,Y+2,4,4,'s');} // mancha na cabeça (longe dos olhos)
  // focinho
  const esc_=nel||ang;red(X+3,Y+8,8,4,esc_?'m':'p',1);px(X+5,Y+9,esc_?'M':'P');px(X+8,Y+9,esc_?'M':'P');
  const bc=esc_?'M':'P';if(o.boca)ret(X+5,Y+11,4,1,bc);
  if(o.torta){px(X+5,Y+11,bc);px(X+6,Y+10,bc);px(X+7,Y+11,bc);px(X+8,Y+10,bc);}
  // olhos
  const ol=[[X+4,Y+5],[X+7,Y+5]];
  if(ang){ol.forEach(([x,y],i)=>olho(px,ret,x,y,o,i,true));}else ol.forEach(([x,y],i)=>{const t=o.olho||'aberto';
    if(t==='confusa'){if(i===0){ret(x,y-1,2,3,'e');px(x,y-1,'E');}else{px(x,y+1,'e');px(x+1,y+1,'e');}return;}
    if(t==='fechado'){ret(x,y+1,2,1,'e');}
    else if(t==='feliz'){px(x,y+1,'e');px(x+1,y,'e');px(x+2,y+1,'e');}
    else if(t==='x'){px(x,y,'e');px(x+1,y+1,'e');px(x+1,y,'e');px(x,y+1,'e');}
    else if(t==='tonta'){ret(x,y,2,2,'e');px(x+(o.fr%2),y+(o.fr>>1&1),'E');}
    else if(t==='grande'){ret(x,y-1,2,3,'e');px(x,y-1,'E');}
    else{ret(x,y,2,2,'e');px(x,y,'E');}});
  ret(X+3,Y+7,1,1,'b');ret(X+10,Y+7,1,1,'b'); // bochechas
  // coleira com sininho
  if(cab){ret(X+6,Y+12,2,3,'W');px(X+6,Y+15,'W');}
  else if(!o.semSino){ret(X+2,Y+11,7,1,nel?'c':'r');ret(X+4,Y+12,2,2,'y');px(X+5,Y+13,'Y');}
  if(nel)for(const l of g)for(let i=0;i<GW;i++){if(l[i]==='w')l[i]='n';else if(l[i]==='W')l[i]='N';}
  const troca=(m)=>{for(const l of g)for(let i=0;i<GW;i++)if(m[l[i]])l[i]=m[l[i]];};
  if(ang)troca({w:'K',W:'K2',s:'K',t:'K2'});
  if(bez)troca({w:'J',W:'j',s:'w'});
  if(cab)troca({s:'J'});
  if(gir){const B=[[9,12+by,4],[17,15+by,3.5],[22,11+by,2.5],[6,16+by,2]];for(let y=0;y<GH;y++)for(let i=0;i<GW;i++){const c=g[y][i];if((c==='w'||c==='W')&&B.some(([cx,cy,r])=>(i-cx)**2+((y-OY-cy)*1.2)**2<=r*r))g[y][i]='K';}}
  return g;
}
function pinta(cv,g){
  const x=cv.getContext('2d');x.clearRect(0,0,GW,GH);
  // contorno: toda célula vazia encostada numa pintada vira contorno
  for(let y=0;y<GH;y++)for(let i=0;i<GW;i++){if(g[y][i])continue;const n=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>g[y+b]&&g[y+b][i+a]);if(n){x.fillStyle='#2a1a12';x.fillRect(i,y,1,1);}}
  for(let y=0;y<GH;y++)for(let i=0;i<GW;i++){const c=g[y][i];if(c){x.fillStyle=COR[c];x.fillRect(i,y,1,1);}}
}
// ---------- estilo ----------
const css=document.createElement('style');css.textContent=`
#vaca{position:fixed;left:0;top:0;width:${GW*ESC}px;height:${GH*ESC}px;z-index:9990;cursor:grab;touch-action:none;user-select:none;-webkit-user-drag:none;will-change:transform}
#vaca canvas{width:100%;height:100%;image-rendering:pixelated;display:block;transform-origin:50% 100%}
#vaca.pega{cursor:grabbing}
.vfx{position:fixed;z-index:9991;pointer-events:none;font:700 13px/1 system-ui,sans-serif;will-change:transform,opacity}
.vbal{background:#fff;color:#3b2a20;border:2px solid #3b2a20;border-radius:10px;padding:5px 9px;box-shadow:2px 2px 0 #3b2a20;white-space:nowrap;animation:vbal 1.4s ease forwards}
.vbal:after{content:"";position:absolute;left:14px;bottom:-8px;border:6px solid transparent;border-top-color:#3b2a20}
@keyframes vbal{0%{opacity:0;transform:translateY(6px) scale(.7)}15%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0;transform:translateY(-8px)}}
.vcor{color:#ff5c8a;font-size:16px;animation:vcor 1.1s ease-out forwards;text-shadow:0 1px 0 #7a2040}
@keyframes vcor{0%{opacity:0;transform:translate(0,0) scale(.5)}20%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-46px) scale(1.1)}}
.vpo{width:6px;height:6px;background:#d8c7b0;border-radius:1px;animation:vpo .6s ease-out forwards}
@keyframes vpo{to{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.4)}}
.vz{color:#7a8bbf;font-size:14px;animation:vz 2.2s ease-out forwards}
@keyframes vz{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(14px,-40px) scale(1.4)}}
.vest{color:#f4c542;font-size:13px;text-shadow:0 0 2px #7a5a00}
.vgr{width:3px;height:6px;background:#5aa84a;border-radius:1px 1px 0 0;animation:vgr 1s ease-out forwards}
@keyframes vgr{to{opacity:0;transform:translate(var(--dx),-14px) rotate(40deg)}}
.vq{color:#7b5cff;font:900 18px/1 system-ui,sans-serif;text-shadow:1px 1px 0 #2a1a12;animation:vq 1s ease-out forwards}
@keyframes vq{0%{opacity:0;transform:translate(0,0) scale(.4) rotate(-20deg)}25%{opacity:1;transform:translate(calc(var(--dx)*.4),-14px) scale(1.15) rotate(10deg)}100%{opacity:0;transform:translate(var(--dx),-40px) scale(.9) rotate(-10deg)}}
.vgo{width:5px;height:7px;background:#8fd3ff;border:1px solid #2a6a9a;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;animation:vgo .8s ease-in forwards}
@keyframes vgo{to{opacity:0;transform:translate(var(--dx),18px)}}
`;document.head.appendChild(css);
// ---------- estado ----------
let el=null,cv=null,vivo=false,raf=0,ult=0;
const V={x:200,y:0,vx:0,vy:0,dir:1,est:'parada',t:0,dur:2,fr:0,ang:0,va:0,sq:1,arr:null,tonta:0,ultClique:0,passo:0,cool:0,mov:false};
const W=()=>GW*ESC,H=()=>GH*ESC,chao=()=>innerHeight; // y = distância do chão (0 = no chão)
const SOM={cavalo:'Hiin',pampa:'Hiin',mula:'Hiin',burro:'Ió-óó',porco:'Oinc',galinha:'Có-có',ovelha:'Béé',cabra:'Méé',cachorro:'Au au',gato:'Miau',coelho:'Nhac',capivara:'Ííc',tuiuiu:'Clac-clac',jacare:'Grrr',arara:'Ráá'};
function fala(t){const so=SOM[MOD];if(so)t=t.replace(/mu+/gi,m=>{const s=m.length>3?so.replace(/(.)$/,'$1$1'):so;return m===m.toUpperCase()?s.toUpperCase():s;});const b=document.createElement('div');b.className='vfx vbal';b.textContent=t;document.body.appendChild(b);
  const r=el.getBoundingClientRect();b.style.left=(r.left+r.width*(V.dir>0?.55:.05))+'px';b.style.top=(r.top-34)+'px';setTimeout(()=>b.remove(),1500);}
function solta(cls,txt,x,y,extra){const d=document.createElement('div');d.className='vfx '+cls;if(txt)d.textContent=txt;d.style.left=x+'px';d.style.top=y+'px';if(extra)for(const k in extra)d.style.setProperty(k,extra[k]);document.body.appendChild(d);setTimeout(()=>d.remove(),2400);return d;}
function cabeca(){const r=el.getBoundingClientRect();return[r.left+r.width*(V.dir>0?.78:.22),r.top+r.height*.22];}
function coracoes(n){const[x,y]=cabeca();for(let i=0;i<n;i++)setTimeout(()=>solta('vcor','♥',x+rnd(-14,10),y,{'--dx':rnd(-18,18)+'px'}),i*120);}
function poeira(n,forca){const r=el.getBoundingClientRect();for(let i=0;i<n;i++)solta('vpo','',r.left+r.width*rnd(.2,.8),r.bottom-6,{'--dx':rnd(-30,30)*forca+'px','--dy':rnd(-22,-4)*forca+'px'});}
// ---------- cursor: seguir e ficar confusa ----------
const M={x:-1,y:-1,t:-1e9,lx:null,ly:null,sx:0,sy:0,ax:0,ay:0,viradas:[]};
const ativo=()=>performance.now()-M.t<2500&&M.x>=0;
document.addEventListener('pointermove',e=>{if(!vivo||V.est==='pega'||e.pointerType==='touch')return;
  const agora=performance.now();M.x=e.clientX;M.y=e.clientY;M.t=agora;
  if(M.lx!==null){const dx=e.clientX-M.lx,dy=e.clientY-M.ly;
    // conta as "viradas" bruscas de direção (vai-e-volta) do mouse
    const sx=Math.sign(dx),sy=Math.sign(dy);
    if(sx){if(sx!==M.sx&&M.ax>40){M.viradas.push(agora);M.ax=0;}if(sx!==M.sx)M.ax=0;M.sx=sx;M.ax+=Math.abs(dx);}
    if(sy){if(sy!==M.sy&&M.ay>40){M.viradas.push(agora);M.ay=0;}if(sy!==M.sy)M.ay=0;M.sy=sy;M.ay+=Math.abs(dy);}
    M.viradas=M.viradas.filter(t=>agora-t<1600);
    if(M.viradas.length>=8&&V.cool<=0&&['segue','parada','anda','olha','rabo','come','muu','corre'].includes(V.est)&&V.y<=0){
      M.viradas=[];muda('confusa',3.2);fala(['Mu??','Mu? Mu?','Muuu?!','Mu…?'][Math.random()*4|0]);}}
  M.lx=e.clientX;M.ly=e.clientY;
  // se estiver dormindo e o cursor passar perto, acorda
  if(V.est==='dorme'&&el){const r=el.getBoundingClientRect();if(Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2))<170){muda('pulo',.5);fala('Mu?! 💤');V.cool=.6;}}
});
document.addEventListener('pointerleave',()=>{M.t=-1e9;});
document.documentElement.addEventListener('mouseleave',()=>{M.t=-1e9;});
// ---------- comportamento ----------
function muda(est,dur){V.est=est;V.t=0;V.dur=dur;}
function decide(){
  const r=Math.random();
  if(r<.45){muda('anda',rnd(2.5,6));if(Math.random()<.4)V.dir*=-1;}
  else if(r<.62)muda('come',rnd(3,6));
  else if(r<.75){muda('olha',rnd(1.5,3));}
  else if(r<.85){muda('muu',1.2);fala(['Muuu!','Mu!','Muuuu~','Mu mu!'][Math.random()*4|0]);}
  else if(r<.93)muda('rabo',rnd(1.5,2.5));
  else muda('dorme',rnd(6,12));
}
function passo(dt){
  V.t+=dt;V.fr+=dt;const w=W(),max=innerWidth-w;
  if(V.est==='pega'){V.ang+=(clamp(V.vx*.02,-25,25)-V.ang)*Math.min(1,dt*10);return;}
  if(V.est==='voa'||V.y>0||V.vy){ // física: gravidade, quica nas laterais e no chão
    V.vy-=2400*dt;V.x+=V.vx*dt;V.y+=V.vy*dt;V.ang+=V.va*dt;
    if(V.x<0){V.x=0;V.vx=Math.abs(V.vx)*.6;V.va*=-.7;}if(V.x>max){V.x=max;V.vx=-Math.abs(V.vx)*.6;V.va*=-.7;}
    const teto=innerHeight-H();if(V.y>teto){V.y=teto;V.vy=-Math.abs(V.vy)*.5;}
    if(V.y<=0){const imp=-V.vy;V.y=0;
      if(imp>380){V.vy=imp*.38;V.vx*=.7;V.va*=.6;V.sq=.62;poeira(8,Math.min(1.6,imp/900));}
      else{V.vy=0;V.vx=0;V.va=0;V.ang=0;V.sq=.7;poeira(5,1);
        if(V.est==='voa'){if(V.forca>900){muda('tonta',2.6);fala('Muu… @_@');}else{muda('caiu',.7);}}}}
    return;}
  V.ang+=(0-V.ang)*Math.min(1,dt*12);V.cool-=dt;
  const podeSeguir=['parada','anda','olha','rabo','come','muu','corre','segue'].includes(V.est);
  if(podeSeguir&&V.cool<=0&&ativo()&&V.est!=='segue'){muda('segue',99);if(Math.random()<.25)fala(['Mu? ♥','Mu!','Muu~'][Math.random()*3|0]);}
  if(V.est==='segue'){
    if(!ativo()){V.mov=false;muda('olha',rnd(.8,1.6));}
    else{const alvo=clamp(M.x-w/2,0,max),dx=alvo-V.x,ad=Math.abs(dx);
      if(ad>(V.mov?6:22)){const sp=60;V.dir=Math.sign(dx);V.x+=V.dir*Math.min(ad,sp*dt);V.passo+=dt*(sp>100?16:8);V.mov=true;V.rapido=sp>100;
        if(V.rapido&&Math.random()<dt*6)poeira(1,.6);}
      else{V.mov=false;const c=V.x+w/2;if(Math.abs(M.x-c)>4)V.dir=M.x>c?1:-1;}}
  }
  if(V.est==='confusa'){
    // gira pra um lado e pro outro sem saber pra onde ir, cabeça balançando
    const k=Math.floor(V.t/.2);if(k!==V.vira){V.vira=k;if(V.t<2.4||Math.random()<.5)V.dir*=-1;}
    V.ang=Math.sin(V.t*11)*9*(1-V.t/V.dur*.6);
    if(Math.random()<dt*5){const[x,y]=cabeca();solta('vq','?',x+rnd(-18,10),y-10,{'--dx':rnd(-22,22)+'px'});}
    if(Math.random()<dt*2){const[x,y]=cabeca();solta('vgo','',x+(V.dir>0?10:-14),y+4,{'--dx':(V.dir>0?8:-8)+'px'});}
    if(V.t>1.6&&V.t-dt<=1.6)fala(['Mu… mu?? 😵','Muuu?! ?','Mu? Mu? Mu?','Muuu… ?'][Math.random()*4|0]);
  }
  if(V.est==='anda'){const sp=55;V.x+=V.dir*sp*dt;V.passo+=dt*8;if(V.x<0){V.x=0;V.dir=1;}if(V.x>max){V.x=max;V.dir=-1;}if(Math.random()<dt*.15)V.dir*=-1;}
  if(V.est==='corre'){V.x+=V.dir*150*dt;V.passo+=dt*16;if(V.x<0){V.x=0;V.dir=1;}if(V.x>max){V.x=max;V.dir=-1;}}
  if(V.est==='come'&&Math.random()<dt*2.5){const r=el.getBoundingClientRect();solta('vgr','',r.left+r.width*(V.dir>0?.82:.18),r.bottom-8,{'--dx':rnd(-8,8)+'px'});}
  if(V.est==='dorme'&&Math.random()<dt*.9){const[x,y]=cabeca();solta('vz','z',x,y-6);}
  if(V.est==='tonta'&&Math.random()<dt*6){const[x,y]=cabeca();const a=V.t*7+Math.random();solta('vest','✦',x+Math.cos(a)*16-6,y-8+Math.sin(a)*5);}
  if(V.t>V.dur){if(V.est==='confusa'){muda('parada',rnd(.8,1.4));V.cool=1.8;M.viradas=[];V.ang=0;}else if(V.est==='pulo'||V.est==='caiu'||V.est==='tonta'||V.est==='muu'||V.est==='feliz'){muda('parada',rnd(.6,1.5));}else if(V.est==='parada'||V.est==='olha'||V.est==='rabo'||V.est==='come'||V.est==='anda'||V.est==='dorme'||V.est==='corre'){decide();}}
}
function aparencia(){
  const o={fr:Math.floor(V.fr*8)%4,tail:Math.sin(V.fr*(V.est==='rabo'?14:3))*(V.est==='rabo'?1.6:.7)};let bob=0;
  const s=V.est;
  if(s==='anda'||s==='corre'){const k=Math.sin(V.passo*Math.PI/2),q=Math.cos(V.passo*Math.PI/2);o.legs=[[Math.round(k),k>0?1:0],[Math.round(-k),k<0?1:0],[Math.round(-k),k<0?1:0],[Math.round(k),k>0?1:0]];bob=Math.abs(q)>.7?0:-1;o.olho=V.fr%3.5<.12?'fechado':'aberto';}
  else if(s==='segue'){if(V.mov){const k=Math.sin(V.passo*Math.PI/2),q=Math.cos(V.passo*Math.PI/2);o.legs=[[Math.round(k),k>0?1:0],[Math.round(-k),k<0?1:0],[Math.round(-k),k<0?1:0],[Math.round(k),k>0?1:0]];bob=Math.abs(q)>.7?0:-1;o.olho=V.rapido?'grande':(V.fr%3.5<.12?'fechado':'aberto');o.hy=V.rapido?1:0;}
    else{const r=el.getBoundingClientRect();o.hy=M.y<r.top-40?-2:0;o.olho=V.fr%3<.12?'fechado':'feliz';o.tail=Math.sin(V.fr*12)*1.4;}}
  else if(s==='confusa'){o.olho='confusa';o.torta=true;o.hy=Math.round(Math.sin(V.t*11));o.tail=Math.sin(V.fr*9)*1.2;const k=Math.floor(V.fr*10)%2;o.legs=[[0,k],[0,1-k],[0,1-k],[0,k]];}
  else if(s==='come'){o.hy=5;o.hx=1;o.boca=Math.floor(V.fr*6)%2;o.olho=V.fr%2.5<.15?'fechado':'feliz';}
  else if(s==='olha'){o.hy=-1;o.olho='aberto';}
  else if(s==='muu'){o.hy=-2;o.boca=true;o.olho='feliz';}
  else if(s==='dorme'){o.deitada=true;o.by=3;o.hy=1;o.olho='fechado';o.tail=Math.sin(V.fr*1.2)*.3;bob=Math.sin(V.fr*2)>0?0:1;}
  else if(s==='pega'){const k=Math.sin(V.fr*18);o.legs=[[0,-1-Math.round(k)],[0,-1+Math.round(k)],[0,-1+Math.round(k)],[0,-1-Math.round(k)]];o.olho='grande';o.boca=true;o.tail=Math.sin(V.fr*20)*1.6;}
  else if(s==='voa'){o.legs=[[-1,-1],[1,-1],[-1,-1],[1,-1]];o.olho=Math.abs(V.va)>300?'x':'grande';o.boca=true;o.tail=Math.sin(V.fr*24)*1.8;}
  else if(s==='tonta'){o.olho='tonta';o.hy=1;o.tail=0;}
  else if(s==='caiu'){o.olho='fechado';o.hy=1;}
  else if(s==='pulo'||s==='feliz'){o.olho='feliz';o.boca=true;o.hy=-1;}
  else{o.olho=V.fr%3<.12?'fechado':'aberto';}
  o.by=(o.by||0)+bob;o.mod=MOD;return o;
}
let ultChave='';
function desenha(){
  const o=aparencia(),k=JSON.stringify(o);if(k!==ultChave){pinta(cv,quadro(o));ultChave=k;}
  V.sq+=(1-V.sq)*.18;const sx=(2-V.sq)*V.dir,sy=V.sq;
  const pul=V.est==='pulo'?Math.sin(Math.min(1,V.t/V.dur)*Math.PI)*28:0;
  el.style.transform=`translate(${V.x}px,${chao()-H()-V.y-pul}px)`;
  cv.style.transform=`rotate(${V.ang*V.dir}deg) scale(${sx},${sy})`;
}
function loop(t){if(!vivo)return;const dt=Math.min(.05,(t-(ult||t))/1000);ult=t;passo(dt);desenha();raf=requestAnimationFrame(loop);}
// ---------- pegar, jogar, clicar ----------
function liga(){
  el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);
    const r=el.getBoundingClientRect(),ox=e.clientX-r.left,oy=e.clientY-r.top,hist=[[e.clientX,e.clientY,performance.now()]];let moveu=false;
    const mv=ev=>{const dx=ev.clientX-e.clientX,dy=ev.clientY-e.clientY;if(!moveu&&Math.hypot(dx,dy)<5)return;
      if(!moveu){moveu=true;muda('pega',99);el.classList.add('pega');fala(['Mu?!','MUU!','Muuu!!','Mu! Mu!'][Math.random()*4|0]);}
      hist.push([ev.clientX,ev.clientY,performance.now()]);if(hist.length>6)hist.shift();
      const nx=ev.clientX-ox,ny=ev.clientY-oy;V.vx=(nx-V.x)*30;V.x=clamp(nx,0,innerWidth-W());V.y=clamp(chao()-H()-ny,0,innerHeight-H());};
    const up=ev=>{el.releasePointerCapture(e.pointerId);el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.classList.remove('pega');
      if(!moveu){clique();return;}
      const a=hist[0],b=hist[hist.length-1],dt=Math.max(.016,(b[2]-a[2])/1000);V.vx=clamp((b[0]-a[0])/dt,-2600,2600);V.vy=clamp(-(b[1]-a[1])/dt,-2600,2600);
      V.forca=Math.hypot(V.vx,V.vy);V.va=clamp(V.vx*.9,-900,900);
      if(V.forca<120&&V.y<4){V.vx=V.vy=V.va=0;V.y=0;muda('parada',1);return;}
      muda('voa',99);if(V.forca>900)fala(['Muuuuu!!','MUUUU!','Muuu~!!'][Math.random()*3|0]);};
    el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);});
}
function clique(){const agora=performance.now();
  if(V.est==='dorme'){muda('pulo',.5);fala('Mu?! 💤');return;}
  if(agora-V.ultClique<350){muda('feliz',1.4);coracoes(5);fala('♥ Muuu ♥');}
  else{muda('pulo',.45);coracoes(2);if(Math.random()<.6)fala(['Mu!','Muuu!','Mu ♥','Mu? ♥'][Math.random()*4|0]);}
  V.ultClique=agora;}
// ---------- ligar / desligar ----------
function liga1(){if(vivo)return;vivo=true;
  if(!el){el=document.createElement('div');el.id='vaca';el.title='Companheiro: clique para fazer carinho, arraste para pegar e jogar';cv=document.createElement('canvas');cv.width=GW;cv.height=GH;el.appendChild(cv);liga();}
  document.body.appendChild(el);V.x=rnd(40,Math.max(60,innerWidth-W()-40));V.y=innerHeight*.5;V.vy=0;V.vx=0;V.va=0;V.forca=500;muda('voa',99);ultChave='';ult=0;raf=requestAnimationFrame(loop);}
function desliga(){vivo=false;cancelAnimationFrame(raf);if(el)el.remove();document.querySelectorAll('.vfx').forEach(d=>d.remove());}
// ---------- escolha do companheiro (página Outros → Companheiros) ----------
const GRUPOS=[
 {id:'bov',nome:'Bovinos',dex:'BOVI·DEX',cen:'pasto',bichos:[
  {m:'malhada',n:'Vaquinha malhada',t:[['Bovino','#c9772f'],['Leiteira','#e07ba0']],d:'Branquinha com manchas pretas, focinho rosa e sininho na coleira. Adora capim fresquinho, tira cochilos no meio do dia e muge para todo mundo.',al:'1,40 m',pe:'550 kg',st:[95,45,60,90]},
  {m:'nelore',n:'Boizinho Nelore',t:[['Bovino','#c9772f'],['Zebuíno','#7d8aa6']],d:'Cinza-claro, com cupim nas costas, orelhas compridas e caídas, barbela e focinho preto. Forte e resistente ao calor, é a estrela dos leilões.',al:'1,55 m',pe:'800 kg',st:[85,50,80,85]},
  {m:'angus',n:'Touro Angus',t:[['Bovino','#c9772f'],['Corte','#7a3b2e']],d:'Pretinho por inteiro e sem chifres. Calmo, robusto e famoso pela carne marmorizada.',al:'1,45 m',pe:'900 kg',st:[75,45,70,95]},
  {m:'girolando',n:'Vaca Girolando',t:[['Bovino','#c9772f'],['Leiteira','#e07ba0']],d:'Mistura de Gir com Holandesa: manchas pretas grandes, orelhas caídas e muito leite. Aguenta bem o calor do Brasil.',al:'1,42 m',pe:'580 kg',st:[88,45,55,92]},
  {m:'bezerro',n:'Bezerrinho',t:[['Bovino','#c9772f'],['Filhote','#f09a3e']],d:'Caramelo com pintinhas brancas e ainda sem chifres. Curioso, corre atrás de tudo e vive pedindo leite.',al:'0,80 m',pe:'90 kg',st:[100,70,40,80]}]},
 {id:'equ',nome:'Equinos',dex:'EQUI·DEX',cen:'haras',bichos:[
  {m:'cavalo',n:'Cavalinho alazão',t:[['Equino','#8a5a3c'],['Corredor','#e2b23a']],d:'Marrom-avermelhado, crina escura, lista branca na cara e meias brancas. Pasta de cabeça baixa e relincha quando fica feliz.',al:'1,60 m',pe:'480 kg',st:[80,90,55,70]},
  {m:'pampa',n:'Cavalo pampa',t:[['Equino','#8a5a3c'],['Malhado','#5aa1c9']],d:'Branco com manchas grandes caramelo e crina mesclada. Cada pampa tem um desenho único no pelo.',al:'1,58 m',pe:'470 kg',st:[90,85,65,70]},
  {m:'mula',n:'Mula',t:[['Equino','#8a5a3c'],['Trabalho','#6b7b45']],d:'Filha de jumento com égua: orelhas compridas, muita força e pé firme nas trilhas. Esperta e bem teimosa.',al:'1,50 m',pe:'420 kg',st:[70,65,95,75]},
  {m:'burro',n:'Jumentinho',t:[['Equino','#8a5a3c'],['Teimoso','#9a8f86']],d:'Cinza, focinho branquinho e orelhas enormes. Zurra alto e só anda quando quer.',al:'1,20 m',pe:'250 kg',st:[85,40,100,70]}]},
 {id:'gra',nome:'Granja',dex:'GRANJA·DEX',cen:'granja',bichos:[
  {m:'porco',n:'Porquinho',t:[['Suíno','#e3869c'],['Guloso','#d99a3c']],d:'Rosinha, rabo enroladinho e focinho que fareja comida de longe. Adora um banho de lama.',al:'0,70 m',pe:'110 kg',st:[95,40,60,100]},
  {m:'galinha',n:'Galinha',t:[['Ave','#e9483a'],['Poedeira','#f0b43a']],d:'Branquinha de crista vermelha. Cisca o chão o dia inteiro e cacareja a cada ovo.',al:'0,45 m',pe:'2,5 kg',st:[80,60,55,85]},
  {m:'ovelha',n:'Ovelhinha',t:[['Ovino','#b8ad9c'],['Lã','#7aa6c9']],d:'Lã fofinha de nuvem, cara e patinhas pretas. Anda sempre em grupo e bale baixinho.',al:'0,75 m',pe:'70 kg',st:[100,45,50,75]},
  {m:'cabra',n:'Cabritinha',t:[['Caprino','#a87b4f'],['Escaladora','#6b7b45']],d:'Branca com manchas caramelo, chifrinhos para trás e barbichinha. Sobe em qualquer lugar e come de tudo.',al:'0,70 m',pe:'55 kg',st:[85,70,90,95]}]},
 {id:'pet',nome:'Pets',dex:'PET·DEX',cen:'casa',bichos:[
  {m:'cachorro',n:'Caramelo',t:[['Canino','#dc954b'],['Leal','#5aa1c9']],d:'O vira-lata caramelo mais famoso do Brasil. Orelha caída, rabo que não para e muito amor para dar.',al:'0,55 m',pe:'18 kg',st:[100,80,45,90]},
  {m:'gato',n:'Gatinho rajado',t:[['Felino','#7c828b'],['Ágil','#9b6ad6']],d:'Cinza com listrinhas, rabo para cima e bigodes atentos. Dorme 16 horas por dia e manda na casa.',al:'0,25 m',pe:'4 kg',st:[95,85,90,70]},
  {m:'coelho',n:'Coelhinho',t:[['Leporídeo','#e07ba0'],['Saltador','#53b84a']],d:'Branquinho de orelhas compridas e rabinho de algodão. Vive mastigando e dá pulinhos de alegria.',al:'0,30 m',pe:'2 kg',st:[100,80,40,90]}]},
 {id:'pan',nome:'Pantanal',dex:'PANTA·DEX',cen:'pantanal',bichos:[
  {m:'capivara',n:'Capivara',t:[['Roedor','#a06f47'],['Aquático','#3f8fe0']],d:'O maior roedor do mundo. Tranquila, amiga de todos os bichos e ótima nadadora.',al:'0,60 m',pe:'55 kg',st:[95,45,30,85]},
  {m:'tuiuiu',n:'Tuiuiú',t:[['Ave','#e9483a'],['Símbolo','#2b2522']],d:'A ave símbolo do Pantanal: corpo branco, pescoço preto com colar vermelho e bico enorme. Bate o bico para se comunicar.',al:'1,40 m',pe:'8 kg',st:[75,70,60,80]},
  {m:'jacare',n:'Jacaré',t:[['Réptil','#5f8c3b'],['Aquático','#3f8fe0']],d:'Jacaré-do-pantanal: fica horas parado tomando sol na beira da água. Sorriso cheio de dentinhos.',al:'0,40 m',pe:'60 kg',st:[55,40,85,90]},
  {m:'arara',n:'Arara-canindé',t:[['Ave','#e9483a'],['Tagarela','#f6c631']],d:'Azul e amarela, de cauda comprida e bico forte. Voa em casal e faz barulho a manhã toda.',al:'0,85 m',pe:'1,2 kg',st:[90,85,70,75]}]}];
const TODOS=GRUPOS.flatMap(g=>g.bichos.map(b=>Object.assign({g:g.id},b)));
const LISTA=TODOS.map(b=>[b.m]);
const NENHUM={m:'0',n:'Nenhum',t:[['Vazio','#9a9a9a']],d:'Nenhum bichinho passeando pela tela. O cenário fica quietinho até você escolher um companheiro.',al:'—',pe:'—',st:[0,0,0,0]};
const ST=['Fofura','Velocidade','Teimosia','Apetite'];
let esc='0';try{const v=localStorage.getItem('mb-companheiro');esc=LISTA.some(l=>l[0]===v)?v:'0';}catch(e){} // primeira visita: nenhum
let ver=esc,dexAt=(TODOS.find(b=>b.m===esc)||{g:'bov'}).g;
try{const d=localStorage.getItem('mb-dex');if(GRUPOS.some(g=>g.id===d)&&esc==='0')dexAt=d;}catch(e){}
function escolhe(m){const antes=esc;esc=m;try{localStorage.setItem('mb-companheiro',m);}catch(e){}marcaCards();
  if(m==='0'){desliga();return;}
  if(vivo&&antes!=='0'){MOD=m;ultChave='';V.y=Math.max(V.y,1);V.vy=520;V.vx=0;V.va=V.dir*360;V.forca=500;muda('voa',99);poeira(8,1);setTimeout(()=>fala('Muuu! ♥'),400);return;}
  MOD=m;liga1();setTimeout(()=>fala('Muuu! ♥'),700);}
const cssM=document.createElement('style');cssM.textContent=`
#companheiros .compwrap{max-width:1060px;margin:0 auto;padding:22px 18px 150px}
.dexsel{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin:0 0 22px}
.dexsel button{display:flex;align-items:center;gap:9px;border:3px solid var(--bd);background:var(--b);color:#fff;border-radius:14px;padding:6px 14px 6px 8px;font:800 13px 'PopB',system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 0 var(--bd);transition:transform .1s;opacity:.72}
.dexsel button:hover{transform:translateY(-2px);opacity:1}
.dexsel button.on{opacity:1;transform:translateY(-3px);box-shadow:0 7px 0 var(--bd),0 0 0 3px #fff,0 0 0 6px var(--bd)}
.dexsel button i{width:22px;height:22px;border-radius:50%;background:var(--ln);border:2px solid #fff;flex:0 0 auto}
.dexsel button small{display:block;font:600 10px system-ui,sans-serif;opacity:.85}
.dexsel button span{text-align:left;line-height:1.15;text-shadow:1px 1px 0 #0004}
/* temas: cada dex inspirada num modelo clássico (em ordem) */
.tbov{--b:#d42a2a;--bl:#e8433a;--bd:#5a0d0d;--bs:#8f1818;--ln:radial-gradient(circle at 35% 30%,#bff0ff 0 12%,#3fb6f0 13% 45%,#1572b8 70%);--ls:#11181c;--li:#1f2b31;--lh:#2b3c44;--lt:#d9f2e6;--sel:#52b35a;--selt:#0f2e12;--selb:#a6f0ad;--fr:#ececec;--tt:#fff;--bt:#3f8fe0;--btd:#123a66;--rad:10px 26px 10px 10px;--rt:8px 8px 8px 34px}
.tequ{--b:#d6364d;--bl:#e8566a;--bd:#5e0f1c;--bs:#8e1f30;--ln:#222;--ls:#c3cf62;--li:#b2bf52;--lh:#cfda78;--lt:#26300c;--sel:#3e4a12;--selt:#e9f2a6;--selb:#26300c;--fr:#4a4048;--tt:#fff;--bt:#3a7fd6;--btd:#123a66;--rad:22px 22px 30px 30px;--rt:10px}
.tgra{--b:#d93a2b;--bl:#ea5541;--bd:#560f08;--bs:#8f2014;--ln:#4bbf5a;--ls:#a7bf9e;--li:#b8cfb0;--lh:#c8dcc0;--lt:#1b2a18;--sel:#3d5838;--selt:#e3f1dd;--selb:#1b2a18;--fr:#2e2e30;--tt:#fff;--bt:#2f8f4a;--btd:#123d1d;--rad:70px 18px 18px 46px;--rt:10px 10px 30px 30px}
.tpet{--b:#e0352f;--bl:#f05447;--bd:#5a0e0c;--bs:#97211b;--ln:#3f8fe0;--ls:#ece7dd;--li:#f8f4ec;--lh:#fff;--lt:#3a2a20;--sel:#e0352f;--selt:#fff;--selb:#5a0e0c;--fr:#3b3b3e;--tt:#fff;--bt:#3f8fe0;--btd:#123a66;--rad:24px;--rt:16px}
.tpan{--b:#d93d3d;--bl:#ea5a56;--bd:#4a0e0e;--bs:#8a2222;--ln:#4bbf5a;--ls:#f4f3ee;--li:#fff;--lh:#ffeceb;--lt:#2f2f33;--sel:#d93d3d;--selt:#fff;--selb:#4a0e0e;--fr:#d8d8dc;--tt:#fff;--bt:#4bbf5a;--btd:#1d5a26;--rad:60px 20px 20px 60px;--rt:12px}
/* enfeites que cada modelo usa */
.dex .bola,.dex .gema,.dex .emb,.dex .dial,.dex .teclas,.dex .pts,.dex .dobra{display:none}
.dex{position:relative}
/* 1 · clássica: lente azul, teclado azul na direita */
.tbov .teclas{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:14px;padding:6px;background:#1a1a1a;border:3px solid var(--bd);border-radius:6px}
.tbov .teclas i{height:16px;background:#58a8ff;border:2px solid #1d4f8f;border-radius:2px}
.tbov .lado.d .topo:after{content:"";width:46px;height:10px;margin-left:12px;background:linear-gradient(90deg,#fff 0 18px,transparent 18px 26px,#fff 26px)}
/* 2 · bolinha preta em cima, tela LCD amarelo-esverdeada, botões redondos */
.tequ .lente,.tequ .luz{display:none}
.tequ .bola{display:block;width:52px;height:52px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#888 0 8%,#333 30%,#0a0a0a 70%);margin:0 auto;box-shadow:0 6px 0 #0006}
.tequ .lado.e .topo{justify-content:center}
.tequ .tela{border-color:#1a1a1a}
.tequ .pts{display:flex;gap:8px}.tequ .pts i{width:16px;height:16px;border-radius:50%;background:#2a2a2a;border:2px solid var(--bd)}
.tequ .pes .pl{display:none}
.tequ .info .bar u{background:#26300c55}.tequ .info .bar u i{background:#3e4a12}
.tequ .lista button canvas,.tequ .lista button .sem{background:#e3eba0}
.tequ .lista,.tequ .info{font-family:ui-monospace,monospace}
/* 3 · tampa com joia verde, dobradiça e emblema redondo */
.tgra .lente,.tgra .luz{display:none}
.tgra .gema{display:block;width:40px;height:40px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#d8ffd8 0 12%,#4bbf5a 25%,#1d6a2a 80%);border:4px solid var(--bd);margin-left:auto}
.tgra .emb{display:block;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle,#3f8fe0 0 30%,#fff 31% 45%,#111 46% 60%,#fff 61%);border:3px solid #111;box-shadow:0 3px 0 #0005}
.tgra .pes .sl,.tgra .pes .pl.b{display:none}
.tgra .dobra{display:block;position:absolute;left:50%;top:60px;width:26px;margin-left:-13px;height:120px;border-radius:13px;background:linear-gradient(90deg,#777,#ddd 45%,#888);border:3px solid #333;z-index:2}
.tgra .tela{border-color:#111;border-width:5px;border-radius:14px}
/* 4 · tampa com emblema grande de anel e centro verde, botão azul */
.tpet .lente,.tpet .luz{display:none}
.tpet .emb{display:block;width:84px;height:84px;border-radius:50%;margin:0 auto 4px;background:radial-gradient(circle,#4bbf5a 0 16%,#8f1a0e 17% 26%,transparent 27%),linear-gradient(transparent 44%,#8f1a0e 44% 56%,transparent 56%),radial-gradient(circle,transparent 58%,#8f1a0e 59% 72%,transparent 73%);background-color:#d63a2a;box-shadow:inset 0 0 0 4px #ff9a8a}.tpet .pes .emb,.tgra .topo .emb{display:none}
.tpet .lado.e .topo{justify-content:center}
.dex.tpet .lado.e{background:linear-gradient(#f05447,#e0352f 30%)}
.tpet .tela{border-color:#3b3b3e;border-width:6px;border-radius:12px}
.tpet .pes .pl{display:none}.tpet .pes .bt{width:46px;height:46px;margin-left:0}.tpet .pes{justify-content:space-between}
.tpet .info .bar u{background:#0000001a}
/* 5 · asa cinza com controle, disco verde na lateral, tela clara */
.dex.tpan .lado.e{background:linear-gradient(90deg,#3a3d43,#4a4e55);border-right-color:#1d1f22}
.tpan .lente{display:none}.tpan .luz{border-color:#111}
.tpan .dpad button,.tpan .dpad i{background:#1d1f22}
.tpan .dial{display:block;width:54px;height:54px;border-radius:50%;background:radial-gradient(circle,#4bbf5a 0 22%,#2a2c30 23% 30%,#8a8d93 31% 52%,#2a2c30 53% 60%,#b8bbc0 61%);border:3px solid #1d1f22}
.tpan .lado.d .topo{flex-direction:row-reverse}
.tpan .marca{margin-left:0;margin-right:auto}
.tpan .moldura{border-color:#1d1f22}
.tpan .pes .pl.a{background:#d93d3d}.tpan .pes .pl.b{background:#d93d3d}
.tpan .info .bar u{background:#0000001a}
.tpan .dica,.tpet .dica,.tgra .dica,.tequ .dica{color:#fff}
.dex{display:grid;grid-template-columns:1fr 1fr;background:var(--b);border:4px solid var(--bd);border-radius:var(--rad);box-shadow:0 14px 0 var(--bs),0 22px 40px #0005;overflow:hidden;font-family:'PopM',system-ui,sans-serif;transition:background .3s}
.dex .lado{padding:22px 24px 26px;position:relative}
.dex .lado.e{border-right:6px solid var(--bd);background:linear-gradient(var(--bl),var(--b) 40%)}
.dex .topo{display:flex;align-items:center;gap:12px;margin:-4px 0 18px}
.dex .lente{width:58px;height:58px;border-radius:50%;background:var(--ln);border:5px solid #fff;box-shadow:0 0 0 3px var(--bd);animation:dexl 2.6s ease-in-out infinite}
@keyframes dexl{50%{filter:brightness(1.25)}}
.dex .luz{width:14px;height:14px;border-radius:50%;border:2px solid var(--bd);align-self:flex-start;margin-top:4px}
.dex .luz.r{background:#ff5252}.dex .luz.y{background:#ffd23f}.dex .luz.g{background:#5bd36a}
.dex .marca{margin-left:auto;color:var(--tt);font-family:'PopB',sans-serif;font-size:20px;letter-spacing:.06em;text-shadow:2px 2px 0 var(--bd)}
.dex .moldura{background:var(--fr);border:3px solid var(--bd);border-radius:var(--rt);padding:14px 18px 26px;position:relative}
.dex .moldura:before{content:"";position:absolute;top:6px;left:50%;width:26px;margin-left:-13px;height:6px;background:radial-gradient(circle,var(--b) 3px,transparent 3.5px) 0 0/13px 6px repeat-x}
.dex .tela{position:relative;height:230px;border:3px solid #333;border-radius:6px;overflow:hidden;display:flex;align-items:flex-end;justify-content:center;padding-bottom:16px;box-sizing:border-box}
.dex .tela canvas{width:204px;height:192px;image-rendering:pixelated;position:relative;z-index:2}
.dex .cen{position:absolute;inset:0;z-index:0;overflow:hidden}
.dex .cen *{position:absolute}
.dex .tela .vazio{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;flex-direction:column;color:#fff;font:700 15px 'PopB',sans-serif;gap:6px;text-shadow:0 2px 4px #0008}
.dex .tela .vazio b{font-size:44px;opacity:.7}
.dex .tela .scan{position:absolute;inset:0;background:repeating-linear-gradient(#0000 0 3px,#0000000d 3px 4px);pointer-events:none;z-index:4}
.dex .ativo{position:absolute;top:8px;right:8px;z-index:5;background:#5bd36a;color:#103a14;border:2px solid #103a14;font:800 11px system-ui,sans-serif;padding:3px 8px;border-radius:999px;display:none}
.dex .ativo.on{display:block}
.dex .bot{display:flex;align-items:center;justify-content:space-between;margin-top:10px}
.dex .bot .bol{width:22px;height:22px;border-radius:50%;background:var(--b);border:2px solid var(--bd)}
.dex .bot .gr{display:flex;flex-direction:column;gap:3px}.dex .bot .gr i{display:block;width:30px;height:3px;background:#555;border-radius:2px}
.dex .ctrl{display:flex;align-items:center;gap:18px;margin-top:18px}
.dex .nome{flex:1;background:#52b35a;border:3px solid #1f4d22;border-radius:8px;padding:9px 12px;color:#0f2e12;font:700 15px 'PopB',sans-serif;box-shadow:inset 0 0 0 2px #7fd487}
.dex .nome small{display:block;font:600 11px system-ui,sans-serif;opacity:.75;margin-bottom:2px;letter-spacing:.06em}
.dex .dpad{position:relative;width:72px;height:72px;flex:0 0 auto}
.dex .dpad button{position:absolute;background:#2a2a2a;border:0;cursor:pointer;color:#777;font-size:10px;padding:0}
.dex .dpad button:hover{background:#3a3a3a;color:#ddd}
.dex .dpad .u,.dex .dpad .dd{left:24px;width:24px;height:25px}.dex .dpad .u{top:0;border-radius:5px 5px 0 0}.dex .dpad .dd{bottom:0;border-radius:0 0 5px 5px}
.dex .dpad .l,.dex .dpad .r{top:24px;width:25px;height:24px}.dex .dpad .l{left:0;border-radius:5px 0 0 5px}.dex .dpad .r{right:0;border-radius:0 5px 5px 0}
.dex .dpad i{position:absolute;left:24px;top:24px;width:24px;height:24px;background:#2a2a2a}
.dex .pes{display:flex;align-items:center;gap:12px;margin-top:22px}
.dex .pes .pl{width:64px;height:12px;border-radius:8px;border:2px solid var(--bd)}.dex .pes .pl.a{background:#5bd36a}.dex .pes .pl.b{background:#ffd23f}
.dex .pes .bt{width:38px;height:38px;border-radius:50%;background:var(--bt);border:3px solid var(--btd);margin-left:auto;box-shadow:0 3px 0 var(--btd)}
.dex .pes .sl{display:flex;flex-direction:column;gap:4px}.dex .pes .sl i{display:block;width:44px;height:4px;background:var(--bd);border-radius:2px;opacity:.6}
.dex .lista{background:var(--ls);border:3px solid var(--bd);border-radius:10px;padding:8px;max-height:300px;overflow:auto;display:flex;flex-direction:column;gap:4px}
.dex .lista button{display:flex;align-items:center;gap:10px;background:var(--li);border:2px solid transparent;border-radius:7px;padding:3px 10px 3px 4px;color:var(--lt);font:600 13px 'PopM',system-ui,sans-serif;cursor:pointer;text-align:left;flex:0 0 auto}
.dex .lista button:hover{background:var(--lh)}
.dex .lista button.ver{background:var(--sel);color:var(--selt);border-color:var(--selb)}
.dex .lista button .nn{font:700 12px ui-monospace,monospace;opacity:.7;width:34px}
.dex .lista button canvas{width:39px;height:36px;image-rendering:pixelated;background:#ffffff1c;border-radius:5px}
.dex .lista button .sem{width:44px;height:36px;display:flex;align-items:center;justify-content:center;background:#ffffff1c;border-radius:5px;font-size:16px}
.dex .lista button .ck{margin-left:auto;font-size:12px;font-weight:800}
.dex .info{margin-top:16px;background:var(--ls);border:3px solid var(--bd);border-radius:10px;padding:14px 16px;color:var(--lt)}
.dex .info .tp{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.dex .info .tp span{font:800 11px system-ui,sans-serif;color:#fff;padding:3px 10px;border-radius:999px;text-transform:uppercase;letter-spacing:.05em;text-shadow:0 1px 0 #0005;border:1px solid #0003}
.dex .info p{margin:0 0 10px;font-size:13px;line-height:1.5;opacity:.88}
.dex .info .ap{display:flex;gap:16px;font-size:12px;opacity:.85;margin-bottom:10px}.dex .info .ap b{font-weight:800}
.dex .info .bar{display:grid;grid-template-columns:78px 1fr 30px;align-items:center;gap:8px;font-size:11px;margin:4px 0}
.dex .info .bar u{display:block;height:8px;background:#0005;border-radius:4px;overflow:hidden;text-decoration:none}
.dex .info .bar u i{display:block;height:100%;background:linear-gradient(90deg,#5bd36a,#ffd23f);border-radius:4px;transition:width .5s}
.dex .info .bar em{font-style:normal;text-align:right;font-weight:800}
.dex .escolher{margin-top:16px;width:100%;text-align:center;background:var(--bt);color:#fff;border:3px solid var(--btd);border-radius:12px;padding:12px;font:800 15px 'PopB',system-ui,sans-serif;cursor:pointer;box-shadow:0 5px 0 var(--btd);letter-spacing:.03em;transition:transform .08s,box-shadow .08s}
.dex .escolher:hover{filter:brightness(1.1)}.dex .escolher:active{transform:translateY(4px);box-shadow:0 1px 0 var(--btd)}
.dex .escolher:disabled{opacity:1!important;filter:none!important;background:#5bd36a!important;border-color:#1f4d22;box-shadow:0 5px 0 #1f4d22;color:#0f2e12;cursor:default}
.dex .dica{color:var(--tt);font-size:11.5px;margin-top:12px;text-align:center;opacity:.85}
/* cenários */
.cen.pasto{background:linear-gradient(#bfe6fa,#e2f4fc 58%,#9bd17a 58% 66%,#7cb85b 66%)}
.cen .sol{width:38px;height:38px;border-radius:50%;background:#ffe066;box-shadow:0 0 18px #ffe066;top:18px;left:22px}
.cen .nuv{top:22px;width:54px;height:16px;background:#fff;border-radius:16px;opacity:.95;animation:dexn 18s linear infinite}
.cen .nuv:before{content:"";position:absolute;left:12px;top:-9px;width:24px;height:20px;background:#fff;border-radius:50%}
@keyframes dexn{from{transform:translateX(-80px)}to{transform:translateX(480px)}}
.cen .cerca{left:0;right:0;top:46%;height:34px;background:linear-gradient(#a8743f 0 4px,transparent 4px 13px,#a8743f 13px 17px,transparent 17px),repeating-linear-gradient(90deg,transparent 0 30px,#8c5b2e 30px 36px)}
.cen .flor{width:6px;height:6px;border-radius:50%}
.cen.haras{background:linear-gradient(#ff9a6a,#ffd08a 45%,#f3e6b0 58%,#c9b46a 58% 64%,#b09a52 64%)}
.cen.haras .sol{top:52px;left:auto;right:40px;width:54px;height:54px;background:#fff1b8;box-shadow:0 0 30px #ffb36a}
.cen .morro{bottom:34%;width:220px;height:90px;border-radius:50%;background:#d98f5a;opacity:.55}
.cen .grade{left:0;right:0;top:50%;height:30px;background:linear-gradient(#fff 0 4px,transparent 4px 12px,#fff 12px 16px,transparent 16px),repeating-linear-gradient(90deg,transparent 0 44px,#fff 44px 50px)}
.cen .feno{width:40px;height:24px;background:repeating-linear-gradient(90deg,#e2b23a 0 4px,#c9952a 4px 6px);border-radius:6px;bottom:22%}
.cen.granja{background:linear-gradient(#cdeefc,#eef9ff 55%,#b98a5a 55% 62%,#9c7045 62%)}
.cen .celeiro{left:18px;top:34px;width:92px;height:72px;background:repeating-linear-gradient(90deg,#c8352c 0 10px,#b02a22 10px 12px)}
.cen .celeiro:before{content:"";position:absolute;left:-8px;top:-34px;border-left:54px solid transparent;border-right:54px solid transparent;border-bottom:36px solid #8c1f19}
.cen .celeiro:after{content:"";position:absolute;left:30px;bottom:0;width:32px;height:44px;background:linear-gradient(45deg,transparent 45%,#fff 45% 55%,transparent 55%),linear-gradient(-45deg,transparent 45%,#fff 45% 55%,transparent 55%),#7a1813;border:3px solid #fff;box-sizing:border-box}
.cen .lama{width:110px;height:20px;border-radius:50%;background:#6e4a2c;bottom:10%;right:20px}
.cen .milho{width:4px;height:4px;background:#f6c631;border-radius:1px}
.cen.casa{background:repeating-linear-gradient(90deg,#f6e3d2 0 18px,#f0d6c0 18px 36px)}
.cen .chao{left:0;right:0;bottom:0;height:34%;background:repeating-linear-gradient(90deg,#b67a48 0 46px,#a56c3d 46px 48px);border-top:5px solid #8a5530}
.cen .janela{left:30px;top:24px;width:80px;height:66px;background:linear-gradient(#9fdcff,#d8f2ff);border:6px solid #fff;box-shadow:0 0 0 2px #c9a98c;box-sizing:border-box}
.cen .janela:before{content:"";position:absolute;left:28px;top:0;width:6px;height:100%;background:#fff}
.cen .janela:after{content:"";position:absolute;left:0;top:24px;width:100%;height:6px;background:#fff}
.cen .quadro{right:40px;top:30px;width:46px;height:36px;background:linear-gradient(#ffd08a,#ff9a6a 60%,#7cb85b 60%);border:5px solid #8a5530;box-sizing:border-box}
.cen .tapete{width:170px;height:22px;border-radius:50%;background:repeating-linear-gradient(90deg,#e07ba0 0 12px,#f3a3c2 12px 24px);bottom:8%;left:50%;margin-left:-85px;opacity:.9}
.cen .pote{width:28px;height:12px;background:#3f8fe0;border-radius:0 0 10px 10px;bottom:22%;right:24px}
.cen.pantanal{background:linear-gradient(#ff8c5a,#ffc27a 35%,#ffe2a8 52%,#4a8fb0 52% 70%,#7a9a4a 70%)}
.cen.pantanal .sol{top:60px;left:50%;margin-left:-26px;width:52px;height:52px;background:#fff3c4;box-shadow:0 0 30px #ffb36a}
.cen .arv{bottom:48%;width:12px;height:40px;background:#2d3b22}
.cen .arv:before{content:"";position:absolute;left:-22px;top:-26px;width:56px;height:34px;border-radius:50%;background:#2d3b22}
.cen .agua{left:0;right:0;top:52%;height:18%;background:repeating-linear-gradient(90deg,#ffffff00 0 20px,#ffffff55 20px 34px,#ffffff00 34px 60px);background-size:120px 4px;background-repeat:repeat-x;background-position:0 50%;animation:dexa 3s linear infinite}
@keyframes dexa{to{background-position:120px 50%}}
.cen .junco{width:3px;background:#4f6b2a;bottom:26%;border-radius:2px}
.cen .ave{width:12px;height:4px;border-top:2px solid #3a2a1a;border-radius:50% 50% 0 0;animation:dexv 9s linear infinite}
@keyframes dexv{from{transform:translateX(-40px)}to{transform:translateX(460px)}}
@media(max-width:780px){.dex{grid-template-columns:1fr}.dex .lado.e{border-right:0;border-bottom:6px solid var(--bd)}}`;document.head.appendChild(cssM);
const CEN={
 pasto:'<i class="sol"></i><i class="nuv" style="animation-delay:-4s"></i><i class="nuv" style="top:48px;animation-delay:-12s;transform:scale(.7)"></i><i class="cerca"></i>'+[[30,80],[70,86],[250,82],[330,88],[300,78]].map(([x,y],i)=>'<i class="flor" style="left:'+x+'px;top:'+y+'%;background:'+['#fff','#ffd23f','#ff7eb6'][i%3]+'"></i>').join(''),
 haras:'<i class="sol"></i><i class="morro" style="left:-40px"></i><i class="morro" style="left:180px;bottom:36%;opacity:.4"></i><i class="grade"></i><i class="feno" style="left:24px"></i><i class="feno" style="left:58px;bottom:24%;transform:scale(.8)"></i>',
 granja:'<i class="nuv" style="animation-delay:-8s"></i><i class="celeiro"></i><i class="lama"></i>'+[[150,82],[190,88],[230,84],[90,90]].map(([x,y])=>'<i class="milho" style="left:'+x+'px;top:'+y+'%"></i>').join(''),
 casa:'<i class="janela"></i><i class="quadro"></i><i class="chao"></i><i class="tapete"></i><i class="pote"></i>',
 pantanal:'<i class="sol"></i><i class="arv" style="left:40px"></i><i class="arv" style="left:300px;height:30px"></i><i class="ave" style="top:30px"></i><i class="ave" style="top:44px;animation-delay:-3s"></i><i class="agua"></i>'+[20,26,32,350,356,362].map(x=>'<i class="junco" style="left:'+x+'px;height:'+(18+x%9*2)+'px"></i>').join('')};
const grid=$('compGrid');let telaCv=null,pinta2=null;
const num=i=>'#'+String(i).padStart(3,'0');
const grupo=()=>GRUPOS.find(g=>g.id===dexAt);
const itens=()=>[NENHUM,...grupo().bichos];
function marcaCards(){if(!grid)return;grid.querySelectorAll('.lista button').forEach(b=>{b.classList.toggle('ver',b.dataset.m===ver);b.querySelector('.ck').textContent=b.dataset.m===esc?'✓ com você':'';});
  grid.querySelectorAll('.dexsel button').forEach(b=>{const g=GRUPOS.find(x=>x.id===b.dataset.g);b.querySelector('small').textContent=g.bichos.some(x=>x.m===esc)?'✓ seu companheiro':g.bichos.length+' bichinhos';});mostra();}
function mostra(){if(!grid)return;const L=itens(),i=L.findIndex(d=>d.m===ver),d=L[i]||NENHUM;
  grid.querySelector('.nome').innerHTML='<small>'+num(Math.max(0,i))+'</small>'+d.n;
  grid.querySelector('.tp').innerHTML=d.t.map(([t,c])=>'<span style="background:'+c+'">'+t+'</span>').join('');
  grid.querySelector('.info p').textContent=d.d;
  grid.querySelector('.ap').innerHTML='<span>Altura: <b>'+d.al+'</b></span><span>Peso: <b>'+d.pe+'</b></span>';
  grid.querySelector('.bars').innerHTML=ST.map((n,k)=>'<div class="bar">'+n+'<u><i style="width:'+d.st[k]+'%"></i></u><em>'+d.st[k]+'</em></div>').join('');
  grid.querySelector('.vazio').style.display=ver==='0'?'flex':'none';telaCv.style.display=ver==='0'?'none':'block';
  grid.querySelector('.ativo').classList.toggle('on',ver===esc&&ver!=='0');
  const bt=grid.querySelector('.escolher');bt.disabled=ver===esc;bt.textContent=ver===esc?(ver==='0'?'✓ Sem companheiro':'✓ Esse é o seu companheiro'):(ver==='0'?'Ficar sem companheiro':'★ Escolher '+d.n);
  pinta2='';}
function montaDex(){const g=grupo(),dx=grid.querySelector('.dex');dx.className='dex t'+g.id;
  grid.querySelector('.marca').textContent=g.dex;grid.querySelector('.cen').className='cen '+g.cen;grid.querySelector('.cen').innerHTML=CEN[g.cen];
  const L=grid.querySelector('.lista');L.innerHTML='';
  itens().forEach((d,i)=>{const b=document.createElement('button');b.type='button';b.dataset.m=d.m;b.innerHTML='<span class="nn">'+num(i)+'</span>';
    if(d.m==='0')b.insertAdjacentHTML('beforeend','<span class="sem">✖</span>');else{const c=document.createElement('canvas');c.width=GW;c.height=GH;pinta(c,quadro({mod:d.m,olho:'aberto',fr:0,tail:.4}));b.appendChild(c);}
    b.insertAdjacentHTML('beforeend','<span>'+d.n+'</span><span class="ck"></span>');
    b.onclick=()=>{ver=d.m;marcaCards();};b.ondblclick=()=>{ver=d.m;if(ver!==esc)escolhe(ver);};L.appendChild(b);});
  if(!itens().some(d=>d.m===ver))ver=itens().some(d=>d.m===esc)?esc:g.bichos[0].m;marcaCards();}
function trocaDex(id){dexAt=id;try{localStorage.setItem('mb-dex',id);}catch(e){}montaDex();}
function anda(k){const L=itens(),i=L.findIndex(d=>d.m===ver);ver=L[(i+k+L.length)%L.length].m;marcaCards();const b=grid.querySelector('.lista .ver');if(b)b.scrollIntoView({block:'nearest'});}
if(grid){
  grid.innerHTML=`<div class="dexsel">${GRUPOS.map(g=>`<button type="button" class="t${g.id}" data-g="${g.id}"><i></i><span>${g.nome}<small></small></span></button>`).join('')}</div>
    <div class="dex"><span class="dobra"></span><div class="lado e"><div class="topo"><span class="bola"></span><span class="emb"></span><div class="lente"></div><div class="luz r"></div><div class="luz y"></div><div class="luz g"></div><span class="gema"></span></div>
    <div class="moldura"><div class="tela"><div class="cen"></div><div class="vazio"><b>✖</b>Nenhum companheiro</div><span class="ativo">✓ COM VOCÊ</span><div class="scan"></div></div>
    <div class="bot"><span class="bol"></span><span class="gr"><i></i><i></i><i></i></span></div></div>
    <div class="ctrl"><div class="nome"></div><div class="dpad"><button class="u" title="Anterior">▲</button><button class="l" title="Anterior">◀</button><i></i><button class="r" title="Próximo">▶</button><button class="dd" title="Próximo">▼</button></div></div>
    <div class="pes"><span class="emb"></span><span class="pl a"></span><span class="pl b"></span><span class="pts"><i></i><i></i><i></i><i></i></span><span class="sl"><i></i><i></i><i></i></span><span class="bt"></span></div></div>
    <div class="lado d"><div class="topo"><span class="dial"></span><span class="marca"></span></div><div class="lista"></div>
    <div class="info"><div class="tp"></div><div class="ap"></div><p></p><div class="bars"></div></div>
    <div class="teclas"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><button type="button" class="escolher"></button><div class="dica">Use ◀ ▶ ou as setas do teclado para navegar e Enter para escolher</div></div></div>`;
  telaCv=document.createElement('canvas');telaCv.width=GW;telaCv.height=GH;grid.querySelector('.tela').appendChild(telaCv);
  grid.querySelectorAll('.dexsel button').forEach(b=>b.onclick=()=>trocaDex(b.dataset.g));
  const ds=()=>grid.querySelectorAll('.dexsel button').forEach(b=>b.classList.toggle('on',b.dataset.g===dexAt));
  const _m=montaDex;montaDex=function(){_m();ds();};
  grid.querySelector('.dpad .u').onclick=grid.querySelector('.dpad .l').onclick=()=>anda(-1);
  grid.querySelector('.dpad .dd').onclick=grid.querySelector('.dpad .r').onclick=()=>anda(1);
  grid.querySelector('.escolher').onclick=()=>{if(ver!==esc)escolhe(ver);};
  addEventListener('keydown',e=>{const sec=$('companheiros');if(!sec||!sec.classList.contains('on')||e.target.matches&&e.target.matches('input,textarea,select'))return;
    if(e.key==='ArrowDown'||e.key==='ArrowRight'){e.preventDefault();anda(1);}else if(e.key==='ArrowUp'||e.key==='ArrowLeft'){e.preventDefault();anda(-1);}else if(e.key==='Enter'&&ver!==esc){e.preventDefault();escolhe(ver);}});
  montaDex();
  const anima=t=>{requestAnimationFrame(anima);const sec=$('companheiros');if(!sec||!sec.classList.contains('on')||ver==='0')return;
    const sg=t/1000,ciclo=sg%8,p=sg*7,k=Math.sin(p*Math.PI/2),fr=Math.floor(sg*8)%4;let o;
    if(ciclo>5&&ciclo<6.6)o={fr,hy:5,hx:1,boca:Math.floor(sg*6)%2,olho:'feliz',tail:Math.sin(sg*3)*.7};
    else if(ciclo>=6.6&&ciclo<7.4)o={fr,hy:-2,boca:true,olho:'feliz',tail:Math.sin(sg*14)*1.6};
    else o={fr,tail:Math.sin(sg*3)*.7,olho:sg%3<.12?'fechado':'aberto',legs:[[Math.round(k),k>0?1:0],[Math.round(-k),k<0?1:0],[Math.round(-k),k<0?1:0],[Math.round(k),k>0?1:0]],by:Math.abs(Math.cos(p*Math.PI/2))>.7?0:-1};
    o.mod=ver;const key=JSON.stringify(o);if(key===pinta2)return;pinta2=key;pinta(telaCv,quadro(o));};
  requestAnimationFrame(anima);}
if(esc!=='0'){MOD=esc;liga1();}
addEventListener('resize',()=>{if(vivo)V.x=clamp(V.x,0,innerWidth-W());});
document.addEventListener('visibilitychange',()=>{ult=0;});
})();
