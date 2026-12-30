/* ================= Düzenleyici, döngü, deneyler ================= */
let DRAG=null,PLACE=null,WIRE0=null,WIRECOL='#e63946',TOOL=null,ICSEL=null,DS_HOVER_PIN=null;
function bpt(e){const pt=board.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(board.getScreenCTM().inverse());}
function holeAt(x,y,tol=9){
  if(Y16.show){
    for(const s of YSOCKS)if(Math.hypot(s.x-x,s.y-y)<=tol+3)return ['Y',s.id];
  }
  const c=Math.round((x-X0)/P),r=Math.round((y-Y0)/P);
  if(!validHole(c,r))return null;
  if(Math.hypot(hx(c)-x,hy(r)-y)>tol)return null;
  return [c,r];
}
const elById=id=>ELS.find(e=>e.id===+id);
function select(el){
  SEL=el;
  if(el&&TYPES[el.type].dip)ICSEL=el.id;
  VER++;renderProps();renderICCard();
  if(el)info(TYPES[el.type].name+valueText(el),TYPES[el.type].info);
}
function valueText(el){const p=el.props;switch(el.type){case 'res':return ' · '+fmtSI(p.R,'Ω');case 'led':return ' · '+LEDCOL[p.color][1];case 'zener':return ' · '+p.Vz+' V';case 'ccap':case 'ecap':return ' · '+fmtSI(p.C,'F');case 'ind':return ' · '+fmtSI(p.L,'H');case 'pot':return ' · '+fmtSI(p.R,'Ω');case 'dcs':return ' · '+p.V.toFixed(1)+' V';case 'r7805':return ' · sabit 5 V';case 'lm317':return ' · ayarlı';default:return '';}}
function hlNet(h,extra){
  const g=$('#hl');if(!g)return;
  if(!h&&!extra){g.innerHTML='';return;}
  let s='';
  if(h){
    const n=netOf(h);
    for(let c=0;c<NC;c++)ROWS.forEach(r=>{if(netOf([c,r])===n)s+=`<circle cx="${hx(c)}" cy="${hy(r)}" r="5" fill="#2bdc4a" opacity=".48"/>`;});
    if(Y16.show)YSOCKS.forEach(sk=>{if(sk.net===n)s+=`<circle cx="${sk.x}" cy="${sk.y}" r="10.5" fill="none" stroke="#2bdc4a" stroke-width="2.5" opacity=".85"/>`;});
  }
  if(extra)extra.forEach(eh=>{
    const [px,py]=holeXY(eh);
    s+=`<circle cx="${px}" cy="${py}" r="6.5" fill="none" stroke="#f59e0b" stroke-width="2.4"/>`;
  });
  g.innerHTML=s;
}
function dipPinAt(h){
  if(!h||h[0]==='Y')return null;
  for(const el of ELS){
    if(!TYPES[el.type].dip)continue;
    const hs=pinHoles(el),sp=IC_LIB.SPECS[el.type];
    const i=hs.findIndex(q=>q[0]===h[0]&&q[1]===h[1]);
    if(i>=0)return {el,sp,pin:sp.pins[i],idx:i};
  }
  return null;
}
function ghost(svg){const g=$('#ghost');if(g)g.innerHTML=svg||'';}
let _lastRClick=0;
function toggleWireRight(e){
  e.preventDefault();
  const now=performance.now();
  if(now-_lastRClick<180)return;
  _lastRClick=now;
  if(WIRE0){WIRE0=null;ghost('');SFX.click();return;}
  if(PLACE){PLACE=null;ghost('');renderTools();renderICCard();SFX.click();return;}
  TOOL=TOOL==='wire'?null:'wire';
  WIRE0=null;ghost('');renderTools();SFX.click();
}
board.addEventListener('pointerdown',e=>{
  if(e.button===2){toggleWireRight(e);return;}
  const p=bpt(e),t=e.target;
  const yact=t.closest('[data-yact]');
  if(yact){
    const ya=yact.dataset.yact;
    if(ya==='pwr'){Y16.on=!Y16.on;needBuild=true;VER++;SFX.sw(Y16.on);say('Y-0016 Mini güç '+(Y16.on?'açıldı (+5 V).':'kapatıldı.'),'info');return;}
    if(ya.startsWith('sw:')){const k=+ya.slice(3);Y16.sw[k]=Y16.sw[k]?0:1;VER++;SFX.sw(Y16.sw[k]);return;}
    if(ya==='freq'){const FS=[1,10,100,1000];Y16.freq=FS[(FS.indexOf(Y16.freq)+1)%FS.length];needBuild=true;VER++;SFX.click();say('Osilatör frekansı: '+(Y16.freq>=1000?(Y16.freq/1000)+' kHz':Y16.freq+' Hz'),'info');return;}
    if(ya==='pulse'){if(Y16._ptmr){clearTimeout(Y16._ptmr);Y16._ptmr=null;}Y16.pulse=1;Y16.pulseAt=performance.now();VER++;SFX.press();DRAG={kind:'ypulse'};board.setPointerCapture(e.pointerId);return;}
  }
  const act=t.closest('[data-act]');
  if(act){const [eid,sub]=act.dataset.id.split(':'),el=elById(eid),a=act.dataset.act;
    if(a==='dipsw'){el.props.bits[+sub]^=1;needBuild=true;VER++;SFX.sw(el.props.bits[+sub]);renderProps();updateICLive();return;}
    if(a==='btn'){el.pressed=true;needBuild=true;VER++;SFX.press();DRAG={kind:'btn',el};board.setPointerCapture(e.pointerId);return;}
    if(a==='pot'){DRAG={kind:'pot',el,y0:p.y,x0:p.x,pos0:el.props.pos};board.setPointerCapture(e.pointerId);select(el);return;}
    if(a==='btnlock'){el.props.latch=!el.props.latch;el.pressed=el.props.latch;needBuild=true;VER++;SFX.sw(el.props.latch);renderProps();say(el.props.latch?'Buton basılı kilitlendi: devre kapalı kalır, bu sırada cihazlarda rahatça ayar yapabilirsin. Kilidi açmak için kilit simgesine tekrar tıkla.':'Buton kilidi açıldı: artık sadece basılı tutarken kapanır.',el.props.latch?'ok':'info');return;}
    if(a==='sw'){el.props.on=!el.props.on;needBuild=true;VER++;SFX.sw(el.props.on);return;}
    if(a==='dcs+'||a==='dcs-'){const d=e.shiftKey?0.1:0.5;el.props.V=Math.max(0,Math.min(30,+(el.props.V+(a==='dcs+'?d:-d)).toFixed(2)));needBuild=true;VER++;SFX.click();renderProps();return;}
  }
  const cl=t.closest('[data-clip]');
  if(cl){DRAG={kind:'clip',k:cl.dataset.clip};board.setPointerCapture(e.pointerId);info(...CLIPINFO[cl.dataset.clip]);return;}
  const pn=t.closest('[data-pin]');
  if(pn){const [id,i]=pn.dataset.pin.split(':');DRAG={kind:'pin',el:elById(id),i:+i};board.setPointerCapture(e.pointerId);return;}
  const eg=t.closest('[data-el]');
  if(eg&&!PLACE&&TOOL!=='wire'){const el=elById(eg.dataset.el);select(el);
    if(TYPES[el.type].rigid){const c=Math.round((p.x-X0)/P),r=Math.round((p.y-Y0)/P);DRAG={kind:'move',el,off:[c-el.at[0],r-el.at[1]],moved:false,orig:el.at.slice(),sx:e.clientX,sy:e.clientY};}
    else if(!el.body){DRAG={kind:'tap',el,sx:e.clientX,sy:e.clientY};}
    else if(el.body){DRAG={kind:'body',el,dx:p.x-el.body[0],dy:p.y-el.body[1],body0:el.body.slice(),sx:e.clientX,sy:e.clientY};}
    board.setPointerCapture(e.pointerId);return;}
  const h=holeAt(p.x,p.y,10);
  if(PLACE){
    if(TYPES[PLACE.type].dip){
      if(p.x>=hx(0)-16&&p.x<=hx(NC-1)+16&&p.y>=hy(2)&&p.y<=hy(15)){
        const dh=snapDipHole(PLACE.type,p.x);
        const el=addEl(PLACE.type,{at:dh,rot:PLACE.rot});needBuild=true;SFX.snap();select(el);
        say(`${TYPES[PLACE.type].name} orta kanala yerleştirildi. Sağdaki Datasheet kartından bacaklarını izleyebilirsin.`,'ok');
      }
      return;
    }
    if(h&&h[0]!=='Y'){const el=addEl(PLACE.type,{at:h,rot:PLACE.rot});needBuild=true;SFX.snap();select(el);say(`${TYPES[PLACE.type].name} yerleştirildi. Yeni bir tane için tekrar tıkla; bitirmek için Esc.`,'ok');}
    return;
  }
  if(TOOL==='wire'){if(!h)return;if(!WIRE0){WIRE0=h;SFX.click();say('Kablonun ikinci ucu için bir deliğe ya da Y-0016 soketine tıkla (Esc: iptal).');}else{if(h[0]!==WIRE0[0]||h[1]!==WIRE0[1]){addEl('wire',{pins:[WIRE0,h],props:{color:WIRECOL}});needBuild=true;SFX.snap();say(`Kablo eklendi: ${holeName(WIRE0)} → ${holeName(h)}`,'ok');}WIRE0=null;ghost('');}return;}
  select(null);
});
board.addEventListener('pointermove',e=>{
  const p=bpt(e);
  if(DRAG){
    const d=DRAG;
    if(d.kind==='clip'){CLIPS[d.k].h=null;CLIPS[d.k].px=p.x;CLIPS[d.k].py=p.y;d.moved=true;VER++;hlNet(holeAt(p.x,p.y,12));return;}
    if(d.kind==='pin'){const pp=d.el.pins[d.i];pp.h=null;pp.x=p.x;pp.y=p.y;VER++;hlNet(holeAt(p.x,p.y,12));return;}
    if(d.kind==='move'){
      const c=Math.round((p.x-X0)/P),r=Math.round((p.y-Y0)/P);
      let na;
      if(TYPES[d.el.type].dip){const K=TYPES[d.el.type].np/2;na=[Math.max(0,Math.min(NC-K,c-d.off[0])),10];}
      else na=[c-d.off[0],r-d.off[1]];
      if(na[0]!==d.el.at[0]||na[1]!==d.el.at[1]){d.el.at=na;d.moved=true;VER++;}
      return;
    }
    if(d.kind==='body'){if(Math.hypot(p.x-d.dx-d.el.body[0],p.y-d.dy-d.el.body[1])>2)d.moved=true;else return;d.el.body=[Math.max(0,Math.min(780,p.x-d.dx)),Math.max(100,Math.min(380,p.y-d.dy))];VER++;return;}
    if(d.kind==='pot'){const np=Math.max(0,Math.min(1,d.pos0+((p.x-d.x0)-(p.y-d.y0))/160));if(Math.abs(np-d.el.props.pos)>0.002){d.el.props.pos=np;needBuild=true;VER++;}return;}
    return;
  }
  const h=holeAt(p.x,p.y,8);hlNet(h);
  if(PLACE){
    if(TYPES[PLACE.type].dip&&p.x>=hx(0)-16&&p.x<=hx(NC-1)+16&&p.y>=hy(2)&&p.y<=hy(15)){
      const dh=snapDipHole(PLACE.type,p.x);
      const tmp={id:0,type:PLACE.type,props:Object.assign({},TYPES[PLACE.type].props),rot:PLACE.rot,at:dh,st:{}};
      if(tmp.props.bits)tmp.props.bits=tmp.props.bits.slice();
      ghost(`<g opacity=".55" pointer-events="none">${drawEl(tmp)}</g>`);
      hlNet(null,pinHoles(tmp));
    }else if(!TYPES[PLACE.type].dip&&h&&h[0]!=='Y'){
      const tmp={id:0,type:PLACE.type,props:Object.assign({},TYPES[PLACE.type].props),rot:PLACE.rot,at:h,st:{}};
      ghost(`<g opacity=".55" pointer-events="none">${drawEl(tmp)}</g>`);
    }else ghost('');
  }
  else if(TOOL==='wire'&&WIRE0){const [wx,wy]=holeXY(WIRE0);ghost(`<line x1="${wx}" y1="${wy}" x2="${p.x}" y2="${p.y}" stroke="${WIRECOL}" stroke-width="4" stroke-linecap="round" opacity=".7" pointer-events="none"/>`);}
  const t=e.target;
  const eg=t.closest&&t.closest('[data-el]'),cl=t.closest&&t.closest('[data-clip]');
  const dp=dipPinAt(h);
  if(cl){if(hoverKey!==cl.dataset.clip){hoverKey=cl.dataset.clip;info(...CLIPINFO[hoverKey]);}}
  else if(dp){
    const k='dp'+dp.el.id+':'+dp.pin.n;
    const nd=MODEL.node&&netOf(h)?MODEL.node(netOf(h)):null;
    const v=(nd!==null&&nd<sim.x.length)?sim.x[nd]:null;
    const vt=v!==null?` · <b>${v.toFixed(2)} V</b> (${v>=1.4?'HIGH [1]':'LOW [0]'})`:'';
    if(hoverKey!==k){hoverKey=k;info(`${dp.sp.code} · Pin ${dp.pin.n}: ${dp.pin.name}`,`${dp.pin.desc} · delik ${holeName(h)}${vt}`);}
  }
  else if(eg){const el=elById(eg.dataset.el);if(el&&hoverKey!=='e'+el.id){hoverKey='e'+el.id;info(TYPES[el.type].name+valueText(el),TYPES[el.type].info+(el.burnt?' <b style="color:#c0392b">Bu eleman yanmış: seçip "Yenile" de.</b>':''));}}
  else if(h){const k='h'+h;if(hoverKey!==k){hoverKey=k;
    if(h[0]==='Y'){const sk=YSOCK_MAP[h[1]];info('Y-0016 · '+sk.label,'Y-0016 Mini eğitim paneli soketi. Kablo ya da prob bağlayabilirsin.');}
    else{const n=netOf(h);info('Delik '+holeName(h),n.startsWith('R')?'Güç rayı: bu satırdaki tüm delikler birbirine bağlıdır (yeşil).':(n[0]==='T'?`${h[0]+1}. sütunun a–e delikleri birbirine bağlıdır (yeşil). Orta kanal üst ve alt yarıyı ayırır.`:`${h[0]+1}. sütunun f–j delikleri birbirine bağlıdır (yeşil).`));}}}
});
let hoverKey=null;
board.addEventListener('pointerup',e=>{
  const d=DRAG;DRAG=null;if(!d)return;const p=bpt(e);
  if(d.kind==='ypulse'){const rem=Math.max(0,80-(performance.now()-(Y16.pulseAt||0)));const end=()=>{Y16._ptmr=null;Y16.pulse=0;VER++;SFX.rel();};if(rem>0)Y16._ptmr=setTimeout(end,rem);else end();return;}
  if(d.kind==='btn'){if(!d.el.props.latch){d.el.pressed=false;needBuild=true;VER++;SFX.rel();}return;}
  if(d.kind==='clip'){const h=holeAt(p.x,p.y,12);if(h)CLIPS[d.k].h=h;else parkClip(d.k);VER++;needBuild=true;SFX.snap();if(h){say(`${CLIPINFO[d.k][0]} → ${holeName(h)}`,'ok');probeHint(d.k);}hlNet(null);return;}
  if(d.kind==='pin'){const h=holeAt(p.x,p.y,12);const pp=d.el.pins[d.i];if(h){pp.h=h;SFX.snap();}VER++;needBuild=true;hlNet(null);return;}
  if((d.kind==='move'||d.kind==='body'||d.kind==='tap')&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<6){
    if(d.moved){if(d.orig)d.el.at=d.orig;if(d.body0)d.el.body=d.body0;VER++;}
    openPop(d.el,e.clientX,e.clientY);return;}
  if(d.kind==='move'){if(d.moved){const ok=pinHoles(d.el).every(h=>netOf(h));if(!ok)say('Bazı bacaklar deliğe oturmadı (kırmızı nokta): elemanı biraz kaydır.','warn');needBuild=true;VER++;}return;}
  if(d.kind==='body'||d.kind==='pot'){needBuild=true;VER++;return;}
});
board.addEventListener('dblclick',e=>{const a=e.target.closest('[data-act="btn"]');if(a){const el=elById(a.dataset.id);el.props.latch=!el.props.latch;el.pressed=el.props.latch;needBuild=true;VER++;say(el.props.latch?'Buton basılı kilitlendi (tekrar çift tıkla: bırak).':'Buton serbest bırakıldı.');}});
board.addEventListener('pointerleave',()=>{hlNet(null);});
board.addEventListener('mousedown',e=>{if(e.button===2)toggleWireRight(e);});
board.addEventListener('contextmenu',e=>{toggleWireRight(e);});
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.target.tagName==='TEXTAREA')return;
  const mod=e.metaKey||e.ctrlKey,k=(e.key||'').toLowerCase(),cd=e.code||'';
  if(mod&&k==='z'){e.preventDefault();if(e.shiftKey)redo();else undo();return;}
  if(mod&&k==='y'){e.preventDefault();redo();return;}
  if(mod||e.altKey)return;
  if(e.key==='Escape'){PLACE=null;WIRE0=null;TOOL=null;ghost('');renderTools();renderICCard();return;}
  if((e.key==='Delete'||e.key==='Backspace')&&SEL&&GEN.G.entry===null){delEl(SEL);needBuild=true;SFX.del();e.preventDefault();return;}
  if(k==='k'||k==='w'||cd==='KeyK'||cd==='KeyW'){
    e.preventDefault();
    TOOL=TOOL==='wire'?null:'wire';
    PLACE=null;WIRE0=null;ghost('');renderTools();renderICCard();SFX.click();
    return;
  }
  if(k==='r'||cd==='KeyR'){
    if(PLACE){PLACE.rot=(PLACE.rot+(TYPES[PLACE.type].dip?2:1))&3;SFX.rot();}
    else if(SEL&&TYPES[SEL.type].rigid){SEL.rot=(SEL.rot+(TYPES[SEL.type].dip?2:1))&3;needBuild=true;VER++;SFX.rot();renderICCard();}
    return;
  }
  if(k==='g'||cd==='KeyG'){
    WIREMODE=WIREMODE==='tidy'?'curve':'tidy';
    try{localStorage.setItem('simWireMode',WIREMODE);}catch(err){}
    RT.key='';VER++;renderTools();SFX.click();
    return;
  }
  if(e.code==='Space'&&Y16.show&&Y16.on){
    e.preventDefault();
    if(Y16._ptmr){clearTimeout(Y16._ptmr);Y16._ptmr=null;}
    Y16.pulse=1;Y16.pulseAt=performance.now();needBuild=true;VER++;SFX.click();
    Y16._ptmr=setTimeout(()=>{Y16.pulse=0;Y16._ptmr=null;needBuild=true;VER++;},90);
    return;
  }
  if(Y16.show&&Y16.on&&e.key>='1'&&e.key<='8'){
    const idx=+e.key-1;
    Y16.sw[idx]=Y16.sw[idx]?0:1;needBuild=true;VER++;SFX.sw(Y16.sw[idx]);
    return;
  }
});

/* ---------- Geri al / ileri al ---------- */
const HIST={undo:[],redo:[],cur:null,lastVer:-1,max:150};
function snapState(){return JSON.stringify({els:ELS.map(e=>({id:e.id,type:e.type,props:e.props,rot:e.rot,at:e.at,pins:e.pins?e.pins.map(p=>p.h?{h:p.h}:{h:null,x:p.x,y:p.y}):null,body:e.body,burnt:!!e.burnt,tag:e.tag||null})),clips:CLIP_ORDER.map(k=>CLIPS[k].h),next:NEXT});}
function histTrack(){
  if(DRAG||HIST.lastVer===VER)return;HIST.lastVer=VER;
  const cur=snapState();if(cur===HIST.cur)return;
  if(HIST.cur!==null){HIST.undo.push(HIST.cur);if(HIST.undo.length>HIST.max)HIST.undo.shift();HIST.redo=[];}
  HIST.cur=cur;renderHistBtns();
}
function histReset(){HIST.undo=[];HIST.redo=[];HIST.cur=snapState();HIST.lastVer=VER;renderHistBtns();}
function applySnap(str){
  const d=JSON.parse(str),old=new Map(ELS.map(e=>[e.id,e]));
  ELS=d.els.map(o=>{const e=old.get(o.id)||GRAVE.get(o.id)||{st:{}};
    Object.assign(e,{id:o.id,type:o.type,props:JSON.parse(JSON.stringify(o.props)),rot:o.rot,at:o.at?o.at.slice():o.at,body:o.body?o.body.slice():o.body,burnt:o.burnt,tag:o.tag||undefined,pins:o.pins?o.pins.map(p=>Object.assign({},p,p.h?{h:p.h.slice()}:{})):undefined});
    e.pressed=!!(e.props&&e.props.latch);if(!e.burnt){e._f=0;}return e;});
  CLIP_ORDER.forEach((k,i)=>{const h=d.clips[i];if(h)CLIPS[k].h=h.slice();else parkClip(k);});
  NEXT=Math.max(NEXT,d.next);
  if(SEL&&!ELS.includes(SEL))SEL=null;
  PLACE=null;WIRE0=null;ghost('');
  HIST.cur=str;VER++;HIST.lastVer=VER;needBuild=true;renderProps();renderHistBtns();
}
function undo(){histTrack();if(!HIST.undo.length){say('Geri alınacak işlem yok.');return;}HIST.redo.push(HIST.cur);applySnap(HIST.undo.pop());say(`Geri alındı (${HIST.undo.length} adım daha geri alınabilir).`);}
function redo(){histTrack();if(!HIST.redo.length){say('İleri alınacak işlem yok.');return;}HIST.undo.push(HIST.cur);applySnap(HIST.redo.pop());say('İleri alındı.');}
document.addEventListener('pointerdown',()=>{if(!DRAG)histTrack();},true);
document.addEventListener('keydown',()=>{if(!DRAG)histTrack();},true);
function renderHistBtns(){const u=$('#tUndo'),r=$('#tRedo');if(u)u.disabled=!HIST.undo.length;if(r)r.disabled=!HIST.redo.length;}

/* ---------- Bileşen paneli (Tinkercad tarzı) ---------- */
const PCATS=[
  ['Sayısal kapılar (14 pin)',['ic7408','ic7432','ic7400','ic7402','ic7404','ic7486']],
  ['Mandal, FF & Sayıcılar',['ic74279','ic7475','ic7474','ic7476','ic7493','ic7448','ic555']],
  ['Sayısal G/Ç',['dip4','seg7']],
  ['Genel',['res','ccap','ecap','diode','zener','ind']],
  ['Giriş',['btn','pot','sw']],
  ['Çıkış',['led']],
  ['Yarı iletken',['schottky','mos']],
  ['Regülatörler',['r7805','lm317']],
  ['Güç kaynakları',['bat','dcs','trafo']]
];
const PNAME={
  ic7408:'74LS08 · 4× AND',ic7432:'74LS32 · 4× OR',ic7400:'74LS00 · 4× NAND',ic7402:'74LS02 · 4× NOR',
  ic7404:'74LS04 · 6× NOT',ic7486:'74LS86 · 4× XOR',ic74279:'74LS279 · 4× SR Mandal',ic7475:'74LS75 · 4× D Mandal',ic7474:'74LS74 · 2× D FF',ic7476:'74LS76 · 2× JK FF',
  ic7493:'74LS93 · 4-Bit Sayıcı',ic7448:'74LS48 · BCD→7Seg',ic555:'NE555 · Zamanlayıcı',
  dip4:'4\'lü DIP Anahtar',seg7:'7-Segment Gösterge',
  res:'Direnç',ccap:'Kondansatör',ecap:'Polarize Kondansatör',diode:'Diyot',zener:'Zener Diyot',ind:'İndüktör',
  btn:'Basmalı Buton',pot:'Potansiyometre',sw:'Sürgülü Anahtar',led:'LED',schottky:'Schottky Diyot',mos:'MOSFET (N)',
  r7805:'7805 · 5 V Regülatör',lm317:'LM317 · Ayarlı Regülatör',bat:'9 V Pil',dcs:'Ayarlı DC Kaynak',trafo:'Trafo 12-0-12 V'
};
function partIcon(t){
  const leg=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#9a9fa6" stroke-width="2.4" stroke-linecap="round"/>`;
  if(t==='dip4'){
    let s='';for(let i=0;i<4;i++){const x=16+i*9;s+=`<rect x="${x-1.5}" y="11" width="3" height="6" fill="#9a9fa6"/><rect x="${x-1.5}" y="43" width="3" height="6" fill="#9a9fa6"/>`;}
    s+=`<rect x="10" y="17" width="40" height="26" rx="2.5" fill="#b91c1c"/>`;
    for(let i=0;i<4;i++){const x=16+i*9;s+=`<rect x="${x-2.5}" y="21" width="5" height="18" rx="1" fill="#1e293b"/><rect x="${x-2}" y="${i%2?22:31}" width="4" height="7" fill="#f8fafc"/>`;}
    return s;
  }
  if(t==='seg7'){
    let s='';for(let i=0;i<5;i++){const x=14+i*8;s+=`<rect x="${x-1.5}" y="10" width="3" height="5" fill="#9a9fa6"/><rect x="${x-1.5}" y="45" width="3" height="5" fill="#9a9fa6"/>`;}
    return s+`<rect x="10" y="14" width="40" height="32" rx="3" fill="#18181b"/><g fill="none" stroke="#ef4444" stroke-width="2.8" stroke-linecap="round"><path d="M24 20h12M37 21v8M37 31v8M24 40h12M23 31v8M23 21v8M24 30h12"/></g><circle cx="43" cy="40" r="1.8" fill="#ef4444"/>`;
  }
  if(t.startsWith('ic')){
    const code=IC_LIB.SPECS[t].code.replace('74LS','74');
    const k=Math.min(7,IC_LIB.SPECS[t].np/2);
    let pins='';for(let i=0;i<k;i++){const x=12+i*(36/(k-1||1));pins+=`<rect x="${x-1.5}" y="12" width="3" height="7" fill="#9a9fa6"/><rect x="${x-1.5}" y="41" width="3" height="7" fill="#9a9fa6"/>`;}
    return `${pins}<rect x="7" y="18" width="46" height="24" rx="2.5" fill="#1e2229"/><path d="M7 25a5 5 0 0 1 0 10" fill="#475569"/><text x="31" y="33.5" font-size="9" font-family="Menlo,monospace" font-weight="800" fill="#f8fafc" text-anchor="middle">${code}</text>`;
  }
  switch(t){
    case 'res':return `${leg(30,4,30,56)}<rect x="24" y="16" width="12" height="28" rx="5" fill="#dcc48e" stroke="#a88f5a"/><rect x="24" y="21" width="12" height="3" fill="#7b3f00"/><rect x="24" y="26" width="12" height="3" fill="#111"/><rect x="24" y="31" width="12" height="3" fill="#d62828"/><rect x="24" y="38" width="12" height="3" fill="#c9a227"/>`;
    case 'ccap':return `${leg(24,36,24,56)}${leg(36,36,36,56)}<path d="M30 6 C14 6 12 24 16 34 Q30 42 44 34 C48 24 46 6 30 6Z" fill="#2363b8"/><path d="M22 14 Q26 9 32 9" fill="none" stroke="#6fa3e8" stroke-width="2.5" stroke-linecap="round"/>`;
    case 'ecap':return `${leg(25,44,25,57)}${leg(35,44,35,57)}<rect x="15" y="6" width="30" height="40" rx="5" fill="#252628"/><rect x="36" y="6" width="9" height="40" rx="3" fill="#7b8088"/><ellipse cx="30" cy="8" rx="15" ry="4" fill="#4a4c50"/><text x="40.5" y="30" font-size="9" font-weight="800" fill="#252628" text-anchor="middle">−</text>`;
    case 'diode':case 'schottky':return `${leg(30,2,30,58)}<rect x="24" y="15" width="12" height="30" rx="2" fill="#2b2b2b"/><rect x="24" y="37" width="12" height="4" fill="#9ca3af"/>`;
    case 'zener':return `${leg(30,2,30,58)}<rect x="24" y="15" width="12" height="30" rx="2" fill="#e9873a"/><rect x="24" y="37" width="12" height="4" fill="#222"/>`;
    case 'ind':{let s=`${leg(2,30,58,30)}`;for(let k=0;k<11;k++)s+=`<ellipse cx="${13+k*3.4}" cy="30" rx="2" ry="7" fill="none" stroke="#c98a3d" stroke-width="2"/>`;return s;}
    case 'led':return `${leg(25,40,25,57)}${leg(35,40,35,52)}<path d="M18 40 V22 A12 12 0 0 1 42 22 V40 Z" fill="#ff3b3b" fill-opacity=".85"/><rect x="16" y="38" width="28" height="4" rx="1" fill="#e02020"/><circle cx="30" cy="22" r="5" fill="#fff" opacity=".5"/>`;
    case 'btn':return `${leg(14,46,14,56)}${leg(46,46,46,56)}<rect x="8" y="10" width="44" height="38" rx="3" fill="#c7c9cc" stroke="#8d9096"/><circle cx="14" cy="16" r="2.4" fill="#555"/><circle cx="46" cy="16" r="2.4" fill="#555"/><circle cx="14" cy="42" r="2.4" fill="#555"/><circle cx="46" cy="42" r="2.4" fill="#555"/><circle cx="30" cy="29" r="11" fill="#2b2b2b"/>`;
    case 'pot':{let s=`${leg(22,46,22,57)}${leg(30,46,30,57)}${leg(38,46,38,57)}<circle cx="30" cy="26" r="21" fill="#1f3550"/>`;for(let k=0;k<24;k++){const a=k*15*Math.PI/180;s+=`<line x1="${30+17*Math.sin(a)}" y1="${26-17*Math.cos(a)}" x2="${30+20*Math.sin(a)}" y2="${26-20*Math.cos(a)}" stroke="#6a8bb2" stroke-width="1.2"/>`;}return s+`<circle cx="30" cy="26" r="15" fill="#3f86d6"/><line x1="30" y1="26" x2="21" y2="35" stroke="#1f3550" stroke-width="3" stroke-linecap="round"/>`;}
    case 'sw':return `${leg(18,40,18,54)}${leg(30,40,30,54)}${leg(42,40,42,54)}<rect x="6" y="20" width="48" height="20" rx="3" fill="#2d2f33"/><rect x="11" y="24" width="18" height="12" rx="1" fill="#dcdcdc"/>${[0,1,2,3].map(k=>`<line x1="${14+k*4}" y1="26" x2="${14+k*4}" y2="34" stroke="#999" stroke-width="1.2"/>`).join('')}<rect x="32" y="25" width="18" height="10" fill="#111"/>`;
    case 'mos':return `${leg(22,44,22,58)}${leg(30,44,30,58)}${leg(38,44,38,58)}<rect x="16" y="4" width="28" height="16" rx="2" fill="#b8bcc2"/><circle cx="30" cy="12" r="4" fill="#eef1f5"/><rect x="16" y="20" width="28" height="25" rx="2" fill="#1d1d1d"/>`;
    case 'r7805':case 'lm317':{const lm=t==='lm317',lab=lm?'LM317':'7805',pins=lm?['A','O','I']:['I','G','O'];return `${[18,30,42].map(x=>leg(x,44,x,58)).join('')}<rect x="7" y="8" width="46" height="37" rx="3" fill="#20252b" stroke="#080a0c"/><rect x="7" y="8" width="46" height="7" rx="3" fill="#77818b"/><circle cx="30" cy="11.5" r="2.5" fill="#dfe5ec"/><text x="30" y="31" font-size="9" font-weight="800" fill="#f2f4f6" text-anchor="middle">${lab}</text>${pins.map((p,i)=>`<text x="${18+i*12}" y="53" font-size="5" font-weight="700" fill="#334e68" text-anchor="middle">${p}</text>`).join('')}`;}
    case 'bat':return `<rect x="16" y="10" width="28" height="44" rx="4" fill="#222"/><rect x="16" y="34" width="28" height="20" rx="4" fill="#c9a227"/><circle cx="24" cy="8" r="3.5" fill="#c9a227"/><circle cx="36" cy="8" r="3.5" fill="#d7dce2"/><text x="30" y="28" font-size="11" font-weight="800" fill="#fff" text-anchor="middle">9V</text>`;
    case 'dcs':return `<rect x="4" y="12" width="52" height="36" rx="4" fill="#e9e6dd" stroke="#9c9a90"/><rect x="9" y="17" width="30" height="16" rx="2" fill="#0b1a12"/><text x="36" y="29" font-size="9" font-family="Menlo,monospace" font-weight="700" fill="#5dff7a" text-anchor="end">12.0</text><circle cx="44" cy="22" r="4" fill="#cfcdc5" stroke="#888"/><circle cx="16" cy="41" r="3.5" fill="#d62828"/><circle cx="28" cy="41" r="3.5" fill="#222"/>`;
    case 'trafo':return `<rect x="6" y="12" width="48" height="34" rx="4" fill="#5b6470"/><rect x="10" y="16" width="20" height="26" rx="2" fill="#3a414a"/>${[0,1,2,3].map(k=>`<line x1="12" y1="${20+k*6}" x2="28" y2="${20+k*6}" stroke="#c98a3d" stroke-width="2.2"/>`).join('')}<text x="43" y="28" font-size="7" font-weight="700" fill="#fff" text-anchor="middle">12V</text><text x="43" y="37" font-size="6" fill="#ddd" text-anchor="middle">~</text>${[0,1,2].map(k=>`<circle cx="${34+k*7}" cy="50" r="2.4" fill="${k===1?'#222':'#e0b000'}"/>`).join('')}`;
  }
  return '';
}
let PCAT='all',PQ='',PCOL=false,WIDEB=false;
try{PCOL=localStorage.getItem('simPartsCol')==='1';}catch(e){}
const norm=s=>s.toLocaleLowerCase('tr').replace(/[ıi̇]/g,'i');
function renderParts(){
  const el=$('#parts');if(!el)return;
  $('.row2').classList.toggle('pcol',PCOL);
  $('.row2').classList.toggle('wideb',WIDEB);
  if(!el.dataset.built){
    el.dataset.built='1';
    el.innerHTML=`<div class="phead"><div class="psel"><span>Bileşenler</span><select id="pCat"><option value="all">Tümü</option>${PCATS.map(c=>`<option value="${c[0]}">${c[0]}</option>`).join('')}</select></div><button class="ptog" id="pTog" title="Paneli daralt/genişlet"></button></div>
     <div class="pvert" id="pVert">Bileşenler</div>
     <div class="psearch"><input id="pSearch" placeholder="Ara (ör. 7408, direnç)" autocomplete="off"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg></div>
     <div class="plist" id="pList"></div>`;
    $('#pCat').onchange=()=>{PCAT=$('#pCat').value;renderParts();};
    $('#pSearch').oninput=()=>{PQ=$('#pSearch').value;renderParts();};
    const tog=()=>{PCOL=!PCOL;try{localStorage.setItem('simPartsCol',PCOL?'1':'0');}catch(e){}renderParts();};
    $('#pTog').onclick=tog;$('#pVert').onclick=tog;
  }
  $('#pTog').textContent=PCOL?'❮':'❯';
  const q=norm(PQ.trim());let h='';
  PCATS.forEach(([cat,list])=>{
    if(PCAT!=='all'&&PCAT!==cat)return;
    const items=list.filter(t=>!q||norm(PNAME[t]).includes(q)||norm(TYPES[t].name).includes(q));
    if(!items.length)return;
    h+=`<h4>${cat}</h4><div class="pgrid">${items.map(t=>`<div class="pc${PLACE&&PLACE.type===t?' on':''}" data-pt="${t}" title="${TYPES[t].info.replace(/"/g,'&quot;')}"><svg viewBox="0 0 60 60">${partIcon(t)}</svg><span>${PNAME[t]}</span></div>`).join('')}</div>`;
  });
  h+=h?`<p class="phint">Kartı breadboard'a sürükleyip bırak ya da karta tıklayıp sonra bir deliğe tıkla. Entegreler orta kanala oturur. R: döndür, Esc: bitir.</p>`:`<div class="pempty">"${PQ}" ile eşleşen bileşen yok.</div>`;
  $('#pList').innerHTML=h;
  $('#pList').querySelectorAll('[data-pt]').forEach(c=>c.addEventListener('pointerdown',e=>{e.preventDefault();c.setPointerCapture(e.pointerId);NEWDRAG={t:c.dataset.pt,x0:e.clientX,y0:e.clientY,moved:false};}));
}
function addFlex(t,at){
  const k=ELS.filter(e=>e.body).length,b=at||[10,130+(k%3)*104];
  const el=addEl(t,{body:[Math.max(0,Math.min(780,b[0])),Math.max(100,Math.min(380,b[1]))]});
  el.pins.forEach((p,i)=>{p.x=el.body[0]+20+i*40;p.y=el.body[1]-14;});
  needBuild=true;select(el);say(`${PNAME[t]} eklendi. Uçlarındaki gri tutamakları sürükleyip deliklere tak.`,'ok');
}
function clickPart(t){
  TOOL=null;WIRE0=null;
  if(!TYPES[t].rigid){PLACE=null;addFlex(t);}
  else{
    PLACE=PLACE&&PLACE.type===t?null:{type:t,rot:0};
    say(PLACE?(TYPES[t].dip?`${PNAME[t]}: breadboard'un orta kanalına tıklayarak yerleştir (sağda bacak şeması açık).`:`${PNAME[t]}: breadboard'da bir deliğe tıklayarak yerleştir (R: döndür, Esc: bitir).`):'');
  }
  renderTools();renderICCard();
}
let NEWDRAG=null;
const dragImg=$('#dragImg');
function overBoard(e){const r=board.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}
document.addEventListener('pointermove',e=>{
  if(!NEWDRAG)return;const d=NEWDRAG;
  if(!d.moved&&Math.hypot(e.clientX-d.x0,e.clientY-d.y0)>6){d.moved=true;dragImg.innerHTML=`<svg viewBox="0 0 60 60">${partIcon(d.t)}</svg>`;dragImg.style.display='block';}
  if(!d.moved)return;
  const ob=overBoard(e);dragImg.style.transform=`translate(${e.clientX-26}px,${e.clientY-26}px)`;dragImg.style.opacity=ob&&TYPES[d.t].rigid?'0':'.85';
  if(ob&&TYPES[d.t].rigid){
    const p=bpt(e);
    if(TYPES[d.t].dip){
      if(p.x>=hx(0)-16&&p.x<=hx(NC-1)+16&&p.y>=hy(2)&&p.y<=hy(15)){
        const dh=snapDipHole(d.t,p.x);
        const tmp={id:0,type:d.t,props:Object.assign({},TYPES[d.t].props),rot:0,at:dh,st:{}};
        if(tmp.props.bits)tmp.props.bits=tmp.props.bits.slice();
        ghost(`<g opacity=".6" pointer-events="none">${drawEl(tmp)}</g>`);
        hlNet(null,pinHoles(tmp));
      }else{ghost('');hlNet(null);}
    }else{
      const h=holeAt(p.x,p.y,10);
      if(h&&h[0]!=='Y'){const tmp={id:0,type:d.t,props:Object.assign({},TYPES[d.t].props),rot:PLACE&&PLACE.type===d.t?PLACE.rot:0,at:h,st:{}};ghost(`<g opacity=".6" pointer-events="none">${drawEl(tmp)}</g>`);hlNet(h);}
      else{ghost('');hlNet(null);}
    }
  }
  else ghost('');
});
document.addEventListener('pointerup',e=>{
  if(!NEWDRAG)return;const d=NEWDRAG;NEWDRAG=null;dragImg.style.display='none';ghost('');hlNet(null);
  if(!d.moved){clickPart(d.t);return;}
  if(!overBoard(e)){say('Bileşeni breadboard\'ın üzerine bırakmalısın.','warn');return;}
  const p=bpt(e);
  if(TYPES[d.t].dip){
    if(p.x>=hx(0)-16&&p.x<=hx(NC-1)+16&&p.y>=hy(2)&&p.y<=hy(15)){
      const dh=snapDipHole(d.t,p.x);
      const el=addEl(d.t,{at:dh,rot:0});needBuild=true;SFX.snap();select(el);PLACE=null;TOOL=null;renderTools();
      say(`${PNAME[d.t]} orta kanala (${dh[0]+1}. sütundan) yerleştirildi. Datasheet kartından bacaklarını izleyebilirsin.`,'ok');
    }else say('Entegreyi breadboard orta kanalının üzerine bırak.','warn');
    return;
  }
  if(TYPES[d.t].rigid){const h=holeAt(p.x,p.y,10);if(!h||h[0]==='Y'){say('Bir breadboard deliğinin üzerine bırak (delikler bırakınca yeşil yanar).','warn');return;}const el=addEl(d.t,{at:h,rot:0});needBuild=true;SFX.snap();select(el);PLACE=null;TOOL=null;renderTools();say(`${PNAME[d.t]} ${holeName(h)} deliğine yerleştirildi. R ile döndürebilir, sürükleyerek taşıyabilirsin.`,'ok');}
  else{PLACE=null;SFX.snap();addFlex(d.t,[p.x-20,p.y-20]);renderTools();}
});

/* ---------- Araç çubuğu ve özellikler ---------- */
function renderTools(){
  renderParts();
  $('#tools').innerHTML=`<button class="tb${TOOL==='wire'?' on':''}" id="tWire" title="Kısayol: K tuşu veya breadboard üzerinde Sağ Tık">✎ Kablo (K)</button><select id="tCol">${WIRECOLS.map(c=>`<option value="${c}" ${c===WIRECOL?'selected':''} style="background:${c}">${{'#e63946':'kırmızı','#1d4ed8':'mavi','#111':'siyah','#2a9d3a':'yeşil','#f4a300':'turuncu','#ffffff':'beyaz','#8338ec':'mor'}[c]}</option>`).join('')}</select>
   <button class="tb" id="tUndo" title="Geri al (Cmd/Ctrl+Z)">↶ Geri al</button><button class="tb" id="tRedo" title="İleri al (Cmd/Ctrl+Shift+Z veya Ctrl+Y)">↷ İleri al</button>
   <button class="tb" id="tRot">⟳ Döndür (R)</button><button class="tb" id="tDel">🗑 Sil (Del)</button><button class="tb" id="tClr">Tahtayı temizle</button>
   <span class="tb" style="cursor:help;background:#f8fafc;color:var(--sub);font-weight:600" title="K veya Sağ Tık: Kablo aç/kapa&#10;R: Döndür · Del: Sil · Esc: İptal&#10;Ctrl+Z / Ctrl+Y: Geri/İleri al&#10;1–8: A–H anahtarları · Boşluk: PULSE · G: Düzenli/Kavisli">⌨ Kısayollar</span>
   <span class="sep"></span><button class="tb${Y16.show?' on':''}" id="tY16" title="Y-0016 Mini sayısal eğitim panelini (güç, anahtar, saat, LED, hex) göster/gizle">▦ Y-0016 Mini</button>
   <button class="tb${WIDEB?' on':''}" id="tWide" title="Breadboard alanını büyüt/küçült">⤢ Geniş</button>
   <button class="tb${SFX.muted?'':' on'}" id="tSfx" title="Tuş ve devre ses efektlerini aç/kapat">${SFX.muted?'🔇 Sessiz':'🔊 Ses'}</button>
   <span class="sep"></span><span class="cablab">Breadboard kabloları:</span><span class="seg">${[['tidy','▦ Düzenli','Kablolar dik açılı, şerit şerit ve birbirinin üstüne binmeden otomatik döşenir'],['curve','〰 Kavisli','Kablolar iki uç arasında serbest kavis çizer']].map(([k,t,ti])=>`<button class="tb${WIREMODE===k?' on':''}" data-wm="${k}" title="${ti}">${t}</button>`).join('')}</span>
   <span class="sep"></span><span class="cablab">Cihaz kabloları:</span><span class="seg">${[['normal','Normal'],['trans','Şeffaf'],['hide','Gizli']].map(([k,t])=>`<button class="tb${CABLEMODE===k?' on':''}" data-cab="${k}" title="${k==='hide'?'Kablolar görünmez ama bağlantı ve ölçüm sürer':k==='trans'?'Kablolar soluk görünür':'Kablolar normal görünür'}">${t}</button>`).join('')}</span>
   <div style="flex:1 0 100%;font-size:.73rem;color:var(--sub);background:#f8fafc;border:1px solid var(--line);border-radius:7px;padding:4px 8px;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin-top:2px">
     <b style="color:var(--accent)">⌨ Kısayollar:</b>
     <span><b>K</b> / <b>Sağ Tık</b>: Kablo aç-kapa</span>
     <span><b>R</b>: Döndür</span>
     <span><b>Del</b>: Sil</span>
     <span><b>Esc</b>: İptal</span>
     <span><b>Ctrl+Z / Y</b>: Geri / İleri</span>
     <span><b>1–8</b>: A–H anahtarları</span>
     <span><b>Boşluk</b>: PULSE</span>
     <span><b>G</b>: Düzenli / Kavisli</span>
   </div>`;
  $('#tools').querySelectorAll('[data-cab]').forEach(b=>b.onclick=()=>{CABLEMODE=b.dataset.cab;try{localStorage.setItem('simCableMode',CABLEMODE);}catch(e){}VER++;renderTools();say({normal:'Cihaz kabloları normal görünümde.',trans:'Cihaz kabloları şeffaf: altlarındaki elemanlar görünür. Bağlantılar ve ölçümler aynen sürüyor.',hide:'Cihaz kabloları gizlendi: bağlantılar ve ölçümler aynen sürüyor. Prob ve klips uçları breadboard\'da görünmeye devam eder; değerleri sağdaki "Ölçüm izleme" panelinden takip edebilirsin.'}[CABLEMODE]);});
  $('#tools').querySelectorAll('[data-wm]').forEach(b=>b.onclick=()=>{WIREMODE=b.dataset.wm;try{localStorage.setItem('simWireMode',WIREMODE);}catch(e){}RT.key='';VER++;renderTools();say(WIREMODE==='tidy'?'Düzenli kablo modu: kablolar dik açılı, ayrı şeritlerde ve entegrelerin üstünden geçmeden döşenir. Serbest kurmada çizdiğin kablolar da böyle görünür.':'Kavisli kablo modu: kablolar iki uç arasında serbest kavisle çizilir.','info');});
  $('#tUndo').onclick=undo;$('#tRedo').onclick=redo;renderHistBtns();
  $('#tWire').onclick=()=>{TOOL=TOOL==='wire'?null:'wire';PLACE=null;WIRE0=null;ghost('');renderTools();if(TOOL)say('Kablo: önce bir deliğe veya Y-0016 soketine, sonra diğerine tıkla. Renk listeden seçilir. Esc: çık.');};
  $('#tCol').onchange=()=>{WIRECOL=$('#tCol').value;};
  $('#tRot').onclick=()=>{if(SEL&&TYPES[SEL.type].rigid){SEL.rot=(SEL.rot+(TYPES[SEL.type].dip?2:1))&3;needBuild=true;VER++;SFX.rot();renderICCard();}else if(PLACE){PLACE.rot=(PLACE.rot+(TYPES[PLACE.type].dip?2:1))&3;SFX.rot();}};
  $('#tDel').onclick=()=>{if(SEL){delEl(SEL);needBuild=true;SFX.del();renderICCard();}};
  $('#tClr').onclick=()=>{if(confirm('Breadboard\'daki tüm elemanlar ve kablolar silinsin mi?')){clearBoard();needBuild=true;SFX.del();renderICCard();}};
  $('#tY16').onclick=()=>{Y16.show=!Y16.show;needBuild=true;VER++;renderTools();say(Y16.show?'Y-0016 Mini sayısal paneli açıldı (+5V, GND, A–H anahtarlar, OSC/PULSE, L0–L7, Hex).':'Y-0016 Mini paneli gizlendi.','info');};
  $('#tWide').onclick=()=>{WIDEB=!WIDEB;renderTools();drawOverlay();};
  $('#tSfx').onclick=()=>{const m=SFX.toggle();renderTools();say(m?'Tuş ses efektleri kapatıldı.':'Tuş ses efektleri açıldı.','info');};
}
function opt(list,val,fmt){return list.map(v=>`<option value="${v}" ${Math.abs(v-val)<1e-15||v===val?'selected':''}>${fmt(v)}</option>`).join('');}
const fmtV=(v,u)=>v!==0&&Math.abs(v)<1e-9?(+(v/1e-12).toPrecision(3))+' p'+u:fmtSI(v,u);
/* Elle girilebilen değerler: tür → {anahtar, birim, sınırlar, hızlı seçim listesi} */
const VSPEC={res:{k:'R',u:'Ω',lo:0.1,hi:100e6,list:RVALS,lab:'Direnç'},zener:{k:'Vz',u:'V',lo:1,hi:200,list:[3.3,5.1,6.2,9.1,12],lab:'Vz'},
  ccap:{k:'C',u:'F',lo:1e-12,hi:1,list:CVALS_C,lab:'Kapasite'},ecap:{k:'C',u:'F',lo:1e-12,hi:1,list:CVALS_E,lab:'Kapasite'},
  ind:{k:'L',u:'H',lo:1e-9,hi:10,list:LVALS,lab:'Endüktans'},pot:{k:'R',u:'Ω',lo:10,hi:10e6,list:[1000,10000,100000],lab:'Değer'},
  dcs:{k:'V',u:'V',lo:0,hi:30,list:[3.3,5,9,12,15,24],lab:'Gerilim'}};
/* Metni ayrıştırıp uygular; hata metni ya da null döner */
function setVal(el,txt){
  const S=VSPEC[el.type],v=Solver.parseSI(txt,S.u);
  if(!isFinite(v))return '"'+String(txt).trim()+'" anlaşılamadı. Örnek: 4.7k, 2.2µ (ya da 2.2u), 470n, 1M, 10m';
  if(v<S.lo||v>S.hi)return 'Değer '+fmtV(S.lo,S.u)+' ile '+fmtV(S.hi,S.u)+' arasında olmalı (girilen: '+fmtV(v,S.u)+').';
  if(Math.abs(v-el.props[S.k])>1e-12*Math.abs(v)){el.props[S.k]=v;needBuild=true;VER++;}
  return null;
}
/* Serbest değer kutusu (SI önekli: 4.7k, 2.2µ/2.2u, 470n, 1M, 10m) + isteğe bağlı hızlı seçim listesi */
function vin(el,k,u,lo,hi,list,fmt){
  const v=el.props[k],inList=list&&list.some(x=>Math.abs(x-v)<=1e-9*Math.abs(x));
  return `<span class="vin"><input type="text" class="vtxt" data-v="${k}" data-u="${u}" data-lo="${lo}" data-hi="${hi}" value="${fmtV(v,u)}" spellcheck="false" autocomplete="off" title="Değeri yazıp Enter'a bas (ör. 4.7k, 2.2µ ya da 2.2u, 470n, 1M, 10m)">`+
    (list?`<select data-p="${k}" title="Hızlı seçim"><option value="" disabled ${inList?'':'selected'}>hızlı seçim</option>${opt(list,v,fmt||(x=>fmtV(x,u)))}</select>`:'')+`</span>`;
}
function renderProps(){
  const el=SEL,c=$('#propCard');
  if(!el){c.innerHTML=`<div class="stepno">Seçili eleman</div><p style="margin:4px 0;color:var(--sub);font-size:.88rem">Bir elemana tıkla: değerini değiştir, döndür, sil. Sürükleyerek taşı.</p>`;return;}
  const T=TYPES[el.type],p=el.props;let f='';
  const V=VSPEC[el.type];
  if(el.type==='res')f=`<label>Direnç ${vin(el,'R','Ω',V.lo,V.hi,V.list)}</label>`;
  if(el.type==='led')f=`<label>Renk <select data-p="color" data-s="1">${Object.keys(LEDCOL).map(k=>`<option value="${k}" ${k===p.color?'selected':''}>${LEDCOL[k][1]}</option>`).join('')}</select></label>`;
  if(el.type==='zener')f=`<label>Vz ${vin(el,'Vz','V',V.lo,V.hi,V.list,v=>v+' V')}</label>`;
  if(el.type==='ccap')f=`<label>Kapasite ${vin(el,'C','F',V.lo,V.hi,V.list)}</label>`;
  if(el.type==='ecap')f=`<label>Kapasite ${vin(el,'C','F',V.lo,V.hi,V.list)}</label><label>Gerilim sınırı <select data-p="Vmax">${opt([16,25,50],p.Vmax,v=>v+' V')}</select></label>`;
  if(el.type==='ind')f=`<label>Endüktans ${vin(el,'L','H',V.lo,V.hi,V.list)}</label>`;
  if(el.type==='pot')f=`<label>Değer ${vin(el,'R','Ω',V.lo,V.hi,V.list)}</label><label>Konum <input type="range" min="0" max="1" step="0.01" value="${p.pos}" data-p="pos"></label>`;
  if(el.type==='sw')f=`<label><input type="checkbox" data-p="on" ${p.on?'checked':''}> Açık (kapalı devre)</label>`;
  if(el.type==='btn')f=`<label><input type="checkbox" data-p="latch" ${p.latch?'checked':''}> Basılı kilitle</label>`;
  if(el.type==='dip4')f=`<div class="dip-bits">${p.bits.map((b,i)=>`<button class="b sm${b?' pri':''}" data-dipbit="${i}">SW${i+1}: ${b?'ON':'OFF'}</button>`).join('')}</div>`;
  if(el.type==='dcs')f=`<label>Gerilim ${vin(el,'V','V',V.lo,V.hi)}</label><label>Ayar <input type="range" min="0" max="30" step="0.1" value="${p.V}" data-p="V"> <b>${p.V.toFixed(1)} V</b></label><label>Akım sınırı <select data-p="I">${opt([0.1,0.5,1,3],p.I,v=>v+' A')}</select></label>`;
  if(el.type==='trafo')f=`<label>Sekonder <select data-p="Vrms">${opt([6,9,12,24],p.Vrms,v=>v+'-0-'+v+' V')}</select></label>`;
  if(el.type==='wire')f=`<label>Renk <select data-p="color" data-s="1">${WIRECOLS.map(c=>`<option value="${c}" ${c===p.color?'selected':''}>${c}</option>`).join('')}</select></label>`;
  if(T.dip&&el.type!=='dip4')f=`<p style="margin:2px 0;font-size:.82rem;color:var(--sub)">${IC_LIB.SPECS[el.type].supply}. Canlı bacak durumunu yukarıdaki <b>Datasheet</b> kartından izleyebilirsin.</p>`;
  c.innerHTML=`<div class="stepno">Seçili eleman</div><h2>${T.name}${el.burnt?' <span style="color:#c0392b">(yanmış)</span>':''}</h2><div class="props">${f}<div class="verr" id="pErr" hidden></div></div>
   <div class="row">${T.rigid?`<button class="b sm" id="pRot">${T.dip?'⟳ 180° Döndür':'⟳ Döndür'}</button>`:''}<button class="b sm" id="pDel">🗑 Sil</button>${el.burnt?'<button class="b sm pri" id="pFix">Yenile</button>':''}</div>`;
  c.querySelectorAll('[data-dipbit]').forEach(b=>b.onclick=()=>{p.bits[+b.dataset.dipbit]^=1;needBuild=true;VER++;SFX.sw(p.bits[+b.dataset.dipbit]);renderProps();updateICLive();});
  c.querySelectorAll('[data-p]').forEach(inp=>{inp.oninput=inp.onchange=()=>{const k=inp.dataset.p;let v=inp.type==='checkbox'?inp.checked:(inp.dataset.s?inp.value:+inp.value);el.props[k]=v;if(k==='latch')el.pressed=v;needBuild=true;VER++;if(inp.type!=='range')renderProps();else{const b=inp.parentNode.querySelector('b');if(b)b.textContent=(+v).toFixed(1)+' V';const t=c.querySelector('.vtxt[data-v="'+k+'"]');if(t)t.value=fmtV(+v,'V');}};});
  c.querySelectorAll('.vtxt').forEach(inp=>{
    const k=inp.dataset.v,u=inp.dataset.u,err=$('#pErr');
    const apply=()=>{const m=setVal(el,inp.value);if(m){inp.classList.add('bad');err.hidden=false;err.textContent=m;return;}renderProps();};
    inp.onchange=apply;
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply();}else if(e.key==='Escape'){inp.value=fmtV(el.props[k],u);inp.classList.remove('bad');err.hidden=true;inp.blur();}};
    inp.oninput=()=>{if(inp.classList.contains('bad')){inp.classList.remove('bad');err.hidden=true;}};
  });
  if($('#pRot'))$('#pRot').onclick=()=>{el.rot=(el.rot+(T.dip?2:1))&3;needBuild=true;VER++;SFX.rot();renderICCard();};
  $('#pDel').onclick=()=>{delEl(el);needBuild=true;SFX.del();renderICCard();};
  if($('#pFix'))$('#pFix').onclick=()=>{el.burnt=false;el._f=0;el._fault=null;el.st={};needBuild=true;VER++;renderProps();renderICCard();say('Eleman yenilendi.','ok');};
}

/* ---------- Datasheet / Canlı Bacak Yapısı İzleyici ---------- */
function activeICTarget(){
  if(PLACE&&TYPES[PLACE.type].dip)return {type:PLACE.type,el:null};
  if(SEL&&TYPES[SEL.type].dip)return {type:SEL.type,el:SEL};
  if(ICSEL){const e=elById(ICSEL);if(e&&TYPES[e.type].dip)return {type:e.type,el:e};}
  const first=ELS.find(e=>TYPES[e.type].dip);
  return first?{type:first.type,el:first}:null;
}
function dsSupplyText(sp,icEntry){
  if(!icEntry)return {txt:'Önizleme (henüz yerleştirilmedi)',cls:'wait'};
  if(icEntry.el.burnt)return {txt:'Yanmış! Seçip "Yenile" ile değiştir',cls:'bad'};
  if(sp.vcc===0&&sp.gnd===0)return {txt:'Pasif DIP anahtar',cls:'ok'};
  if(icEntry.el.type==='seg7'){
    const gN=icEntry.pinNets[3];const v=gN!==undefined&&gN<sim.x.length?sim.x[gN]:null;
    return v!==null?{txt:`Ortak Katot: ${v.toFixed(2)} V`,cls:'ok'}:{txt:'Pin 3 veya 8\'i GND\'ye bağla',cls:'warn'};
  }
  const st=icEntry.st;
  if(st.powered)return {txt:`Besleme OK (${st.vsup.toFixed(2)} V)`,cls:'ok'};
  return {txt:`Besleme yok! VCC (Pin ${sp.vcc}) ve GND (Pin ${sp.gnd}) bağla`,cls:'warn'};
}
function dsPinHoverText(sp,pinNo,icEntry,holes){
  const p=sp.pins[pinNo-1];if(!p)return '';
  let info=`<b>Pin ${p.n} · ${p.name}</b> — ${p.desc}`;
  if(icEntry&&holes){
    const h=holes[pinNo-1];
    const nd=icEntry.pinNets[p.n],gN=sp.gnd?icEntry.pinNets[sp.gnd]:null;
    if(h)info+=` · delik <b>${holeName(h)}</b>`;
    if(nd!==undefined&&nd!==null&&nd<sim.x.length){
      const va=sim.x[nd],vg=(gN!==undefined&&gN!==null&&gN<sim.x.length)?sim.x[gN]:0;
      const v=p.dir==='gnd'?va:(va-vg);
      info+=` · <b>${v.toFixed(2)} V</b>${p.dir==='in'||p.dir==='out'?(v>=1.4?' [HIGH 1]':' [LOW 0]'):''}`;
    }
  }
  return info;
}
function renderICCard(){
  if(typeof G2!=='undefined'&&G2.mode==='free'&&typeof renderSchemBar==='function')renderSchemBar();
  const c=$('#icCard');if(!c)return;
  const det=c.querySelector('details');const wasOpen=det?det.open:false;
  const dips=ELS.filter(e=>TYPES[e.type].dip);
  const tgt=activeICTarget();
  c.hidden=(!tgt&&typeof G2!=='undefined'&&G2.mode==='exp'&&EXPS[G2.exp]&&EXPS[G2.exp].cat!=='dig');
  if(!tgt){
    c.innerHTML=`<div class="stepno">Datasheet · Bacak yapısı</div><h2>Entegre seçilmedi</h2>
     <p style="margin:4px 0;color:var(--sub);font-size:.86rem">Soldaki <b>Bileşenler</b> panelinden 14 veya 16 bacaklı bir entegre (ör. <code>74LS08</code>, <code>74LS00</code>, <code>74LS93</code>) seçtiğinde ya da breadboard'a koyduğunda bacak şeması, doğruluk tablosu ve her bacağın canlı gerilimi burada izlenir.</p>`;
    return;
  }
  const sp=IC_LIB.SPECS[tgt.type];
  const icEntry=tgt.el?MODEL.ics.find(m=>m.el===tgt.el):null;
  const holes=tgt.el?pinHoles(tgt.el):null;
  const sup=dsSupplyText(sp,icEntry);
  const tabs=dips.length>1?`<div class="ds-tabs">${dips.map((d,idx)=>`<button class="ds-tab${tgt.el===d?' on':''}" data-icsel="${d.id}">${IC_LIB.SPECS[d.type].code} <small>(#${d.at[0]+1})</small></button>`).join('')}</div>`:'';
  const tt=`<details${wasOpen?' open':''}><summary>Doğruluk / Fonksiyon Tablosu</summary>
    <table class="ds-tt"><tr>${sp.truth.h.map(x=>`<th>${x}</th>`).join('')}</tr>${sp.truth.r.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</table>
    ${sp.truth.note?`<div class="ds-note">${sp.truth.note}</div>`:''}</details>`;
  c.innerHTML=`<div class="ds-head"><span class="stepno">Datasheet · ${sp.pkg}</span><span class="ds-badge ${sup.cls}" id="dsSup">${sup.txt}</span></div>
   <h2>${sp.name}</h2>${tabs}
   <div class="ds-wrap" id="dsWrap">${IC_LIB.datasheetSVG(sp,tgt.el,icEntry?icEntry.pinNets:null,sim.x,holes,DS_HOVER_PIN)}</div>
   <div class="ds-pininfo" id="dsPinInfo">${DS_HOVER_PIN?dsPinHoverText(sp,DS_HOVER_PIN,icEntry,holes):'İmleci bacakların üzerine getir: pin görevi, breadboard deliği ve canlı voltajı gör.'}</div>
   ${tt}`;
  c.querySelectorAll('[data-icsel]').forEach(b=>b.onclick=()=>{ICSEL=+b.dataset.icsel;const el=elById(ICSEL);if(el)SEL=el;DS_HOVER_PIN=null;VER++;renderProps();renderICCard();});
  const wrap=$('#dsWrap');
  if(wrap){
    wrap.addEventListener('pointermove',e=>{
      const g=e.target.closest('[data-dpin]');
      const pn=g?+g.dataset.dpin:null;
      if(pn!==DS_HOVER_PIN){
        DS_HOVER_PIN=pn;
        const t2=activeICTarget(),ic2=t2&&t2.el?MODEL.ics.find(m=>m.el===t2.el):null,h2=t2&&t2.el?pinHoles(t2.el):null;
        const pi=$('#dsPinInfo');if(pi&&t2)pi.innerHTML=pn?dsPinHoverText(IC_LIB.SPECS[t2.type],pn,ic2,h2):'İmleci bacakların üzerine getir: pin görevi, breadboard deliği ve canlı voltajı gör.';
        if(pn&&h2){const hole=h2[pn-1];hlNet(hole,[hole]);}else hlNet(null);
      }
    });
    wrap.addEventListener('pointerleave',()=>{if(DS_HOVER_PIN!==null){DS_HOVER_PIN=null;hlNet(null);const t2=activeICTarget(),pi=$('#dsPinInfo');if(pi&&t2)pi.textContent='İmleci bacakların üzerine getir: pin görevi, breadboard deliği ve canlı voltajı gör.';}});
  }
}
function updateICLive(){
  const wrap=$('#dsWrap');if(!wrap)return;
  const tgt=activeICTarget();if(!tgt||!tgt.el)return;
  const sp=IC_LIB.SPECS[tgt.type],icEntry=MODEL.ics.find(m=>m.el===tgt.el),holes=pinHoles(tgt.el);
  wrap.innerHTML=IC_LIB.datasheetSVG(sp,tgt.el,icEntry?icEntry.pinNets:null,sim.x,holes,DS_HOVER_PIN);
  const sup=dsSupplyText(sp,icEntry),sb=$('#dsSup');
  if(sb){sb.className='ds-badge '+sup.cls;sb.textContent=sup.txt;}
  if(DS_HOVER_PIN){const pi=$('#dsPinInfo');if(pi)pi.innerHTML=dsPinHoverText(sp,DS_HOVER_PIN,icEntry,holes);}
}

/* ---------- Değer balonu: elemana tıklayınca (sürüklemeden) yanında açılır ---------- */
const E12=[1,1.2,1.5,1.8,2.2,2.7,3.3,3.9,4.7,5.6,6.8,8.2];
function e12Step(v,dir){ // bir sonraki/önceki E12 değeri
  const d=Math.floor(Math.log10(v)+1e-9),m=v/Math.pow(10,d);let i=E12.findIndex(x=>x>=m-1e-9);if(i<0)i=12;
  if(dir>0)i=Math.abs(E12[i%12]*(i>=12?10:1)-m)<1e-9?i+1:i;else i=i-1;
  const dd=d+Math.floor(i/12),ii=((i%12)+12)%12;return +(E12[ii]*Math.pow(10,dd)).toPrecision(3);
}
let POP=null;
function closePop(now){
  const P=POP;if(!P)return;POP=null;clearInterval(P.tick);document.removeEventListener('pointerdown',P.outside,true);window.removeEventListener('scroll',P.onScroll,true);
  if(now){P.box.remove();return;}
  P.box.classList.add('out');P.box.addEventListener('animationend',()=>P.box.remove(),{once:true});setTimeout(()=>P.box.remove(),400);
}
/* Her tür için balondaki alanlar: num (SI değer), chips (seçenek), range (kaydırıcı), toggle, info (salt okunur) */
const COLNAME={'#e63946':'Kırmızı','#1d4ed8':'Mavi','#111':'Siyah','#2a9d3a':'Yeşil','#f4a300':'Turuncu','#ffffff':'Beyaz','#8338ec':'Mor'};
function popFields(el){
  const p=el.props,F=[];
  if(VSPEC[el.type])F.push({t:'num',S:VSPEC[el.type]});
  switch(el.type){
    case 'led':F.push({t:'chips',k:'color',lab:'Renk',sw:true,opts:Object.keys(LEDCOL).map(k=>[k,LEDCOL[k][1],LEDCOL[k][0]])},{t:'info',lines:['İleri gerilim ≈ '+Solver.LEDV[p.color].toFixed(1)+' V · en çok ≈ 20 mA (60 mA\'de yanar)']});break;
    case 'ecap':F.push({t:'chips',k:'Vmax',lab:'Gerilim sınırı',opts:[16,25,50].map(v=>[v,v+' V'])});break;
    case 'pot':F.push({t:'range',k:'pos',lab:'Sürgü',min:0,max:1,step:0.01,fmt:v=>Math.round(v*100)+' %'});break;
    case 'dcs':F.push({t:'range',k:'V',lab:'Ayar',min:0,max:30,step:0.1,fmt:v=>(+v).toFixed(1)+' V'},{t:'chips',k:'I',lab:'Akım sınırı',opts:[0.1,0.5,1,3].map(v=>[v,v+' A'])});break;
    case 'trafo':F.push({t:'chips',k:'Vrms',lab:'Sekonder',opts:[6,9,12,24].map(v=>[v,v+'-0-'+v+' V'])});break;
    case 'sw':F.push({t:'toggle',k:'on',lab:'Konum',on:'Kapalı devre (iletir)',off:'Açık devre'});break;
    case 'btn':F.push({t:'toggle',k:'latch',lab:'Basılı kilit',on:'Kilitli (iletir)',off:'Serbest (anlık)'});break;
    case 'wire':F.push({t:'chips',k:'color',lab:'Renk',sw:true,opts:WIRECOLS.map(c=>[c,COLNAME[c]||c,c])});break;
    case 'dip4':F.push({t:'info',lines:['4\'lü DIP Anahtar · Bacaklara tıklayarak ya da sağ panelden anahtarları aç/kapa.']});break;
    case 'seg7':F.push({t:'info',lines:['5161AS Ortak Katot 7-Segment Gösterge','Pin 3 ve 8: Ortak Katot (GND) · a–g uçları aktif-HIGH']});break;
    case 'diode':F.push({t:'info',lines:['1N4007 · 1 A, 1000 V','İleri düşüm ≈ 0.7 V · gümüş halka katot']});break;
    case 'schottky':F.push({t:'info',lines:['1N5819 · 1 A, 40 V','İleri düşüm ≈ 0.3–0.4 V · çok hızlı']});break;
    case 'mos':F.push({t:'info',lines:['IRFZ44N · N kanal, Vth ≈ 3 V','Bacaklar: G (kapı) · D (savak) · S (kaynak)']});break;
    case 'r7805':F.push({t:'info',lines:['Sabit 5 V · dropout ≈ 2 V · akım sınırı ≈ 1 A','Ön yüz: IN · GND · OUT']});break;
    case 'lm317':F.push({t:'info',lines:['Ayarlı · dropout ≈ 2.2 V · akım sınırı ≈ 1.5 A','Ön yüz: ADJ · OUT · IN']});break;
    case 'bat':F.push({t:'info',lines:['9 V · iç direnç ≈ 1.5 Ω']});break;
  }
  if(el.type.startsWith('ic')){
    const sp=IC_LIB.SPECS[el.type];
    F.push({t:'info',lines:[sp.supply,`VCC: Pin ${sp.vcc} · GND: Pin ${sp.gnd}`,'Bacak şeması ve canlı voltajlar sağdaki Datasheet kartında.']});
  }
  return F;
}
/* Canlı ölçüm: uçlar arası gerilim ve (biliniyorsa) akım */
function liveText(el){
  if(el.burnt)return 'Eleman yanmış: devrede değil.';
  if(!MODEL.node||el.type==='wire')return '';
  if(TYPES[el.type].dip){
    const ic=MODEL.ics.find(m=>m.el===el);
    return ic?dsSupplyText(IC_LIB.SPECS[el.type],ic).txt:'';
  }
  const nv=h=>{if(!h)return null;const n=netOf(h);if(!n)return null;const i=MODEL.node(n);return i<sim.x.length?sim.x[i]:null;};
  const V=pinHoles(el).map(nv),x=sim.x;
  // 3 anlamlı haneye yuvarla, gürültü düzeyindeki değerleri 0 göster
  const f3=(v,u,eps)=>Math.abs(v)<eps?'0 '+u:fmtSI(+v.toPrecision(3),u),fv=v=>f3(v,'V',1e-5),fi=i=>f3(i,'A',1e-9);
  if(el.type==='trafo'){const pr=[];if(V[0]!==null&&V[1]!==null)pr.push('A–CT '+fv(V[0]-V[1]));if(V[1]!==null&&V[2]!==null)pr.push('CT–B '+fv(V[1]-V[2]));if(V[0]!==null&&V[2]!==null)pr.push('A–B '+fv(V[0]-V[2]));return pr.length?pr.join(' · ')+' (anlık)':'Uçları devreye takılı değil.';}
  if(V.some(v=>v===null))return 'Bacakları devreye takılı değil.';
  if(el.type==='mos')return `V<sub>GS</sub> = ${fv(V[0]-V[2])} · V<sub>DS</sub> = ${fv(V[1]-V[2])}`;
  if(el.type==='r7805'||el.type==='lm317'){
    const R=MODEL.regs.find(m=>m.el===el),st=R&&R.r.st;
    if(el.type==='r7805')return `V<sub>in</sub> = ${fv(V[0]-V[1])} · V<sub>out</sub> = ${fv(V[2]-V[1])}`+(st?` · akım ${fi(st.i||0)} · <b>${st.mode==='cc'?'CC':'CV'}</b>`:'');
    return `V<sub>in</sub> = ${fv(V[2]-V[0])} · V<sub>out</sub> = ${fv(V[1]-V[0])} · V<sub>adj</sub> = ${fv(V[0])}`+(st?` · akım ${fi(st.i||0)} · <b>${st.mode==='cc'?'CC':'CV'}</b>`:'');
  }
  if(el.type==='pot')return `Uçlar ${fv(V[0]-V[2])} · sürgü ${fv(V[1]-V[2])}`;
  const v=V[0]-V[1];let i=null;
  if(el.type==='res')i=v/el.props.R;
  else if(el.type==='led'){const L=MODEL.leds.find(m=>m.el===el);if(L)i=L.d.i;}
  else if(el.type==='diode'||el.type==='schottky'||el.type==='zener'){const D=MODEL.diodes.find(m=>m.el===el);if(D)i=D.d.i;}
  else if(el.type==='ccap'||el.type==='ecap'||el.type==='ind')i=el.st.i;
  else if(el.type==='dcs')i=el.st.dc&&el.st.dc.i;
  else if(el.type==='bat'){const B=MODEL.srcs.find(m=>m.el===el);if(B)i=B.v.cur(x);}
  return `Gerilim ${fv(v)}`+(i!=null&&isFinite(i)?` · akım ${fi(i)}`:'')+(el.type==='dcs'&&el.st.dc?` · <b>${el.st.dc.mode==='cc'?'CC (akım sınırında)':'CV'}</b>`:'');
}
function openPop(el,cx,cy){
  const F=popFields(el);if(!F.length&&!el.burnt)return;closePop(true);
  const p=el.props,box=document.createElement('div');box.className='vpop';
  const num=F.find(f=>f.t==='num'),S=num&&num.S;
  let h=`<div class="vph"><span>${TYPES[el.type].name}</span><button class="vpx" title="Kapat (Esc)">✕</button></div>`;
  if(el.burnt)h+=`<div class="vpburn">Bu eleman yanmış. <button class="vpfix">Yenile</button></div>`;
  F.forEach((f,fi)=>{
    if(f.t==='num'){
      // hızlı seçim: mevcut değere en yakın en fazla 8 değer
      const cur=p[S.k];let ci=0;S.list.forEach((v,i)=>{if(Math.abs(Math.log(v/cur))<Math.abs(Math.log(S.list[ci]/cur)))ci=i;});
      const c0=Math.max(0,Math.min(S.list.length-8,ci-3)),chips=S.list.slice(c0,c0+8);
      h+=`<div class="vpr">${S.lab===TYPES[el.type].name?'':`<span class="vpl">${S.lab}</span>`}<input class="vpi" type="text" spellcheck="false" autocomplete="off" value="${fmtV(p[S.k],S.u)}"><button class="vpok" title="Uygula (Enter)">✓</button></div>
       <div class="vpc" data-num="1">${chips.map(v=>`<button data-v="${v}" class="${Math.abs(v-p[S.k])<=1e-9*v?'on':''}">${fmtV(v,S.u)}</button>`).join('')}</div><div class="vpe"></div>`;
    }else if(f.t==='chips'){
      h+=`<div class="vps"><span class="vpl">${f.lab}</span><div class="vpc" data-f="${fi}">${f.opts.map(([v,lab,col])=>`<button data-v="${v}" class="${String(v)===String(p[f.k])?'on':''}" title="${lab}">${f.sw?`<i class="vsw" style="background:${col}"></i>`:''}${f.sw&&el.type==='wire'?'':lab}</button>`).join('')}</div></div>`;
    }else if(f.t==='range'){
      h+=`<div class="vps vprg"><span class="vpl">${f.lab}</span><input type="range" data-f="${fi}" min="${f.min}" max="${f.max}" step="${f.step}" value="${p[f.k]}"><b>${f.fmt(p[f.k])}</b></div>`;
    }else if(f.t==='toggle'){
      h+=`<div class="vps"><span class="vpl">${f.lab}</span><button class="vtg${p[f.k]?' on':''}" data-f="${fi}" role="switch" aria-checked="${!!p[f.k]}"><i></i><span>${p[f.k]?f.on:f.off}</span></button></div>`;
    }else if(f.t==='info'){
      h+=`<div class="vpinfo">${f.lines.map(l=>`<div>${l}</div>`).join('')}</div>`;
    }
  });
  h+=`<div class="vplive"></div>`;
  if(S)h+=`<div class="vpt">Enter: uygula · ${S.k==='V'||S.k==='Vz'?'':'↑↓: E12 serisi · '}Esc: kapat</div>`;
  h+=`<i class="vparr"></i>`;
  box.innerHTML=h;document.body.appendChild(box);
  // konum: tıklanan noktanın üstünde; yer yoksa altında, ekran kenarına kıstır
  const W=box.offsetWidth,H=box.offsetHeight,vw=innerWidth,vh=innerHeight;
  let x=Math.max(8,Math.min(vw-W-8,cx-W/2)),y=cy-H-16,below=false;if(y<8){y=cy+16;below=true;}y=Math.min(y,vh-H-8);
  box.style.left=x+'px';box.style.top=y+'px';box.classList.toggle('below',below);
  box.style.setProperty('--ax',Math.max(14,Math.min(W-14,cx-x))+'px');box.style.transformOrigin=`${cx-x}px ${below?0:H}px`;
  const changed=()=>{needBuild=true;VER++;renderProps();if(SEL===el)info(TYPES[el.type].name+valueText(el),TYPES[el.type].info);};
  const pulse=n=>{n.classList.remove('pulse');void n.offsetWidth;n.classList.add('pulse');};
  // SI değer alanı
  if(S){
    const inp=box.querySelector('.vpi'),err=box.querySelector('.vpe');
    const ok=()=>{box.classList.remove('shake');void box.offsetWidth;box.classList.add('done');changed();
      if(F.length===1)setTimeout(()=>{if(POP&&POP.box===box)closePop();},260);
      else{inp.value=fmtV(p[S.k],S.u);box.querySelectorAll('[data-num] button').forEach(b=>b.classList.toggle('on',Math.abs(+b.dataset.v-p[S.k])<=1e-9*b.dataset.v));setTimeout(()=>box.classList.remove('done'),450);}};
    const apply=()=>{const m=setVal(el,inp.value);if(m){err.textContent=m;box.classList.remove('shake');void box.offsetWidth;box.classList.add('shake','bad');inp.focus();inp.select();return;}ok();};
    inp.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();apply();}
      else if(e.key==='Escape'){e.preventDefault();closePop();}
      else if((e.key==='ArrowUp'||e.key==='ArrowDown')&&S.k!=='V'&&S.k!=='Vz'){e.preventDefault();const cur=Solver.parseSI(inp.value,S.u);const b=isFinite(cur)&&cur>0?cur:p[S.k];
        const n=e12Step(b,e.key==='ArrowUp'?1:-1);if(n>=S.lo&&n<=S.hi){inp.value=fmtV(n,S.u);box.classList.remove('bad');err.textContent='';inp.classList.remove('tick');void inp.offsetWidth;inp.classList.add('tick');}}
    };
    inp.oninput=()=>{box.classList.remove('bad');err.textContent='';};
    box.querySelector('.vpok').onclick=apply;
    box.querySelectorAll('[data-num] button').forEach(b=>b.onclick=()=>{inp.value=fmtV(+b.dataset.v,S.u);apply();});
  }
  // seçenek, kaydırıcı, anahtar alanları: anında uygulanır, balon açık kalır
  box.querySelectorAll('.vpc[data-f]').forEach(c=>{const f=F[+c.dataset.f];c.querySelectorAll('button').forEach(b=>b.onclick=()=>{
    const v=typeof f.opts[0][0]==='number'?+b.dataset.v:b.dataset.v;p[f.k]=v;c.querySelectorAll('button').forEach(o=>o.classList.toggle('on',o===b));pulse(b);
    if(el.type==='led'){const inf=box.querySelector('.vpinfo div');if(inf)inf.textContent='İleri gerilim ≈ '+Solver.LEDV[v].toFixed(1)+' V · en çok ≈ 20 mA (60 mA\'de yanar)';}
    changed();});});
  box.querySelectorAll('input[type=range][data-f]').forEach(r=>{const f=F[+r.dataset.f],lab=r.nextElementSibling;r.oninput=()=>{p[f.k]=+r.value;lab.textContent=f.fmt(+r.value);if(S&&f.k===S.k)box.querySelector('.vpi').value=fmtV(+r.value,S.u);changed();};});
  box.querySelectorAll('.vtg[data-f]').forEach(t=>{const f=F[+t.dataset.f];t.onclick=()=>{
    const v=!p[f.k];p[f.k]=v;if(f.k==='latch')el.pressed=v;t.classList.toggle('on',v);t.setAttribute('aria-checked',v);t.querySelector('span').textContent=v?f.on:f.off;changed();};});
  const fx=box.querySelector('.vpfix');if(fx)fx.onclick=()=>{el.burnt=false;el._f=0;el.st={};changed();say('Eleman yenilendi.','ok');closePop();};
  box.querySelector('.vpx').onclick=()=>closePop();
  box.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closePop();}});
  // canlı ölçüm satırı
  const live=box.querySelector('.vplive');const upd=()=>{const t=liveText(el);live.innerHTML=t;live.hidden=!t;};upd();
  const outside=e=>{if(!box.contains(e.target))closePop();};
  const onScroll=e=>{if(!box.contains(e.target))closePop();};
  POP={box,el,outside,onScroll,tick:setInterval(upd,300)};
  setTimeout(()=>{if(POP&&POP.box===box){document.addEventListener('pointerdown',outside,true);window.addEventListener('scroll',onScroll,true);}},0);
  const fi=box.querySelector('.vpi')||box.querySelector('button.vtg,.vpc button.on,.vpc button,input[type=range],.vpfix');
  if(fi){fi.focus({preventScroll:true});if(fi.select)fi.select();}
}

/* ---------- Simülasyon kartı ---------- */
let paused=false,lastWall=performance.now(),speedRatio=1,sigKey='',lastMeterT=0;
function resetSim(){ELS.forEach(e=>{const keep=e.st&&e.st.body?{}:{};e.st=keep;});Y16.st={};RING.n=0;RING.head=0;MRING.n=0;MRING.head=0;sim.t=0;needBuild=true;Scope.S.frame=null;}
function updateSimCard(){
  const fuse=!MM.S.fuseMA||!MM.S.fuseA,c=$('#simCard');
  if(!c.querySelector('#sPause')||c.dataset.fuse!==String(fuse)){
    c.dataset.fuse=String(fuse);
    c.innerHTML=`<div class="stepno">Simülasyon</div><div class="simline" id="sLine"></div>
     <div class="row"><button class="b sm" id="sPause"></button><button class="b sm" id="sReset">↺ Sıfırla (kondansatörleri boşalt)</button>${fuse?'<button class="b sm pri" id="sFuse">Sigortayı değiştir</button>':''}</div>`;
    $('#sPause').onclick=()=>{paused=!paused;lastWall=performance.now();updateSimCard();};
    $('#sReset').onclick=()=>{resetSim();say('Simülasyon sıfırlandı.');};
    if(fuse)$('#sFuse').onclick=()=>{MM.S.fuseMA=true;MM.S.fuseA=true;needBuild=true;say('Multimetre sigortaları yenilendi.','ok');updateSimCard();};
  }
  const line=`<b>${paused?'⏸ Duraklatıldı':'▶ Çalışıyor'}</b> · t = ${sim.t.toFixed(3)} s · hız ×${Math.min(1,speedRatio).toFixed(2)}${speedRatio<0.95?' (ağır çekim)':' (gerçek zaman)'} · adım ${fmtSI(sim.dt,'s',2)} · ${NNODES} düğüm`;
  const L=$('#sLine');if(L.innerHTML!==line)L.innerHTML=line;
  const pb=$('#sPause'),pt=paused?'▶ Devam':'⏸ Duraklat';if(pb.textContent!==pt)pb.textContent=pt;
}

/* ---------- Ana döngü ---------- */
function loop(now){
  const key=JSON.stringify([VER,MM.S.dial,MM.S.sel,MM.S.jack,MM.S.fuseMA,MM.S.fuseA,Scope.S.phys,GEN.CH.map(c=>[c.on,c.mod,c.wave==='dc'||c.wave==='noise'?0:Math.round(Math.log10(genFmax(c))*4)]),GEN.G.load]);
  if(key!==sigKey){sigKey=key;needBuild=true;}
  if(needBuild)build();
  if(drawnVer!==VER)renderBoard();
  histTrack();
  const wall=Math.min(0.05,(now-lastWall)/1000);lastWall=now;
  if(!paused&&wall>0){const target=sim.t+wall,c0=performance.now(),t0=sim.t;
    while(sim.t<target-1e-12&&performance.now()-c0<12){for(let k=0;k<64&&sim.t<target-1e-12;k++){sim.step();record();}}
    RING.ver++;speedRatio=speedRatio*0.9+0.1*((sim.t-t0)/wall);}
  handleEvents();liveUpdate();drawOverlay();
  if(now-lastMeterT>300){lastMeterT=now;lastMeter=meterReading();MM.render(lastMeter);updateSimCard();updateICLive();checkStep();renderMonitor();}
  if(shortWarn&&shortWarn!==loop.lastShort){say('⚠ '+shortWarn,'bad');}loop.lastShort=shortWarn;
  requestAnimationFrame(loop);
}

/* ---------- Deney yardımcıları ---------- */
const mval=()=>lastMeter&&lastMeter.val!=null&&lastMeter.num!=='OL'?lastMeter.val:null;
const mnum=()=>lastMeter&&lastMeter.num!=='OL'&&lastMeter.num!==undefined?parseFloat(lastMeter.num):null;
const inR=(v,a,b)=>v!==null&&v!==undefined&&v>=a&&v<=b;
function cfgGen(i,o){Object.assign(GEN.CH[i],o);GEN.mark();}
function freshAll(){closePop(true);clearBoard();GEN.reset();Scope.reset();MM.S.dial=2;MM.S.sel=0;MM.S.jack='vo';MM.S.hold=false;MM.S.fuseMA=true;MM.S.fuseA=true;PLACE=null;TOOL=null;WIRE0=null;ICSEL=null;DS_HOVER_PIN=null;Y16.on=true;Y16.sw.fill(0);Y16.freq=1;Y16.pulse=0;ghost('');resetSim();renderTools();renderICCard();}
const sM=(ch,k)=>{const M=Scope.measure(ch);return M?M[k]:null;};
function sAuto(t0){ /* AUTO: yeni devre kurulduktan sonra jeneratör sinyalinden en az 12 periyot biriksin, sonra bas */
  if(t0===undefined)t0=sim.t;
  const f=GEN.CH[0].on?Math.max(GEN.CH[0].freq,1):1000,need=Math.max(0.01,12/f);
  if(RING.n<4000||sim.t<0.06||sim.t-t0<need)setTimeout(()=>sAuto(t0),250);else Scope.press('auto');}
const X={};
/* ---------- Devre şeması çizimi (deney teorisinde gösterilir) ---------- */
const SCH={
  w:(...p)=>{let d='';for(let i=0;i<p.length;i+=2)d+=(i?'L':'M')+p[i]+' '+p[i+1];return `<path d="${d}" class="sw"/>`;},
  dot:(x,y)=>`<circle cx="${x}" cy="${y}" r="3" class="sd"/>`,
  t:(x,y,s,a='start',c='st')=>`<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${s}</text>`,
  // dikey direnç (zikzak), yc merkez, ±20
  rV:(x,yc)=>{let d=`M${x} ${yc-20}L${x} ${yc-14}`;for(let i=0;i<6;i++)d+=`L${x+(i%2?-7:7)} ${yc-12+i*4.8}`;return `<path d="${d}L${x} ${yc+14}L${x} ${yc+20}" class="sw"/>`;},
  // yatay direnç, xc merkez
  rH:(xc,y)=>{let d=`M${xc-20} ${y}L${xc-14} ${y}`;for(let i=0;i<6;i++)d+=`L${xc-12+i*4.8} ${y+(i%2?7:-7)}`;return `<path d="${d}L${xc+14} ${y}L${xc+20} ${y}" class="sw"/>`;},
  // dikey zener: katot üstte (ters kutuplu)
  zV:(x,yc)=>`<path d="M${x} ${yc-20}L${x} ${yc-8}M${x} ${yc+8}L${x} ${yc+20}" class="sw"/><path d="M${x-9} ${yc+8}L${x+9} ${yc+8}L${x} ${yc-8}Z" class="sf"/><path d="M${x-13} ${yc-12}L${x-9} ${yc-8}L${x+9} ${yc-8}L${x+13} ${yc-4}" class="sw"/>`,
  // dikey LED: anot üstte, ışık okları sağa
  ledV:(x,yc,col)=>`<path d="M${x} ${yc-20}L${x} ${yc-8}M${x} ${yc+8}L${x} ${yc+20}M${x-9} ${yc+8}L${x+9} ${yc+8}" class="sw"/><path d="M${x-9} ${yc-8}L${x+9} ${yc-8}L${x} ${yc+8}Z" class="sf" style="fill:${col||'#e63946'}"/><path d="M${x+12} ${yc-3}l8 -6m-4 0l4 0l0 4M${x+12} ${yc+5}l8 -6m-4 0l4 0l0 4" class="sw sa"/>`,
  // ayarlı DC kaynak (daire, + üstte)
  src:(x,yc)=>`<path d="M${x} ${yc-20}L${x} ${yc-14}M${x} ${yc+14}L${x} ${yc+20}" class="sw"/><circle cx="${x}" cy="${yc}" r="14" class="sc"/><text x="${x}" y="${yc-3}" text-anchor="middle" class="sp">+</text><text x="${x}" y="${yc+10}" text-anchor="middle" class="sp">−</text><path d="M${x-14} ${yc+14}L${x+15} ${yc-15}l-6 1m6 -1l-1 6" class="sw sa"/>`,
  // voltmetre
  vm:(x,yc)=>`<path d="M${x} ${yc-20}L${x} ${yc-11}M${x} ${yc+11}L${x} ${yc+20}" class="sw"/><circle cx="${x}" cy="${yc}" r="11" class="sc"/><text x="${x}" y="${yc+4.5}" text-anchor="middle" class="sp">V</text>`,
  // üç uçlu lineer regülatör bloğu (sol: giriş, sağ: çıkış, alt: ortak/ayar)
  reg:(x,y,n,bot)=>`<path d="M${x-30} ${y}H${x-18}M${x+18} ${y}H${x+30}M${x} ${y+14}V${y+28}" class="sw"/><rect x="${x-18}" y="${y-14}" width="36" height="28" rx="3" class="sc"/><text x="${x}" y="${y-2}" text-anchor="middle" class="sp">${n}</text><text x="${x-11}" y="${y+10}" class="sv">IN</text><text x="${x+11}" y="${y+10}" text-anchor="end" class="sv">OUT</text><text x="${x}" y="${y+25}" text-anchor="middle" class="sv">${bot}</text>`,
  // diyot (x1,y1)=anot → (x2,y2)=katot, herhangi bir açıda
  dA:(x1,y1,x2,y2)=>{const L=Math.hypot(x2-x1,y2-y1),a=Math.atan2(y2-y1,x2-x1)*180/Math.PI;return `<g transform="translate(${(x1+x2)/2} ${(y1+y2)/2}) rotate(${a.toFixed(2)})"><path d="M${(-L/2).toFixed(1)} 0H-8M8 0H${(L/2).toFixed(1)}M8 -9V9" class="sw"/><path d="M-8 -9L-8 9L8 0Z" class="sf"/></g>`;},
  // trafo: primer x'te, sekonder x+34'te, y1–y2 arası
  tr:(x,y1,y2)=>{const r=(y2-y1)/8;let p=`M${x} ${y1}`,q=`M${x+34} ${y1}`;for(let i=0;i<4;i++){p+=`a${r} ${r} 0 0 1 0 ${2*r}`;q+=`a${r} ${r} 0 0 0 0 ${2*r}`;}return `<path d="${p}" class="sw"/><path d="${q}" class="sw"/><path d="M${x+14} ${y1-4}V${y2+4}M${x+20} ${y1-4}V${y2+4}" class="sw"/>`;},
  // toprak sembolü
  gnd:(x,y)=>`<path d="M${x} ${y}V${y+8}M${x-9} ${y+8}H${x+9}M${x-6} ${y+12}H${x+6}M${x-3} ${y+16}H${x+3}" class="sw"/>`,
  svg:(w,h,body)=>`<svg class="schem" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img">${body}</svg>`
};
const SCHEM_REG=SCH.svg(400,175,
  SCH.src(62,90)+SCH.w(62,70,62,30,95,30)+SCH.rH(115,30)+SCH.w(135,30,330,30)+SCH.w(62,110,62,150,330,150)+
  SCH.w(190,30,190,70)+SCH.zV(190,90)+SCH.w(190,110,190,150)+
  SCH.w(260,30,260,70)+SCH.rV(260,90)+SCH.w(260,110,260,150)+
  SCH.w(330,30,330,70)+SCH.vm(330,90)+SCH.w(330,110,330,150)+
  SCH.dot(190,30)+SCH.dot(260,30)+SCH.dot(190,150)+SCH.dot(260,150)+
  SCH.t(36,84,'V<tspan class="ss">g</tspan>','end')+SCH.t(36,104,'5–15 V','end','sv')+
  SCH.t(115,16,'R<tspan class="ss">s</tspan> 220 Ω','middle')+
  SCH.t(204,82,'D<tspan class="ss">Z</tspan>')+SCH.t(204,102,'5.1 V','start','sv')+
  SCH.t(272,82,'R<tspan class="ss">L</tspan>')+SCH.t(272,102,'1 kΩ','start','sv')+
  SCH.t(346,82,'V<tspan class="ss">çıkış</tspan>')+SCH.t(346,102,'≈ 5.1 V','start','sv')+
  SCH.t(150,170,'I<tspan class="ss">s</tspan> = I<tspan class="ss">Z</tspan> + I<tspan class="ss">L</tspan>','middle','sv'));
const SCHEM_IND=SCH.svg(400,190,
  SCH.src(62,100)+SCH.w(62,80,62,30,95,30)+SCH.rH(115,30)+SCH.w(135,30,230,30,230,52)+
  SCH.zV(230,72)+SCH.w(230,92,230,108)+SCH.ledV(230,128)+SCH.w(230,148,230,170,62,170,62,120)+
  SCH.t(36,94,'V<tspan class="ss">g</tspan>','end')+SCH.t(36,114,'0–15 V','end','sv')+
  SCH.t(115,16,'R 470 Ω','middle')+
  SCH.t(244,66,'D<tspan class="ss">Z</tspan> 5.1 V')+SCH.t(244,86,'ters yönde','start','sv')+
  SCH.t(262,122,'LED')+SCH.t(262,140,'≈ 1.9 V','start','sv')+
  SCH.t(322,40,'Eşik:','start','sv')+SCH.t(322,58,'V<tspan class="ss">Z</tspan> + V<tspan class="ss">LED</tspan>','start')+SCH.t(322,80,'≈ 7 V','start'));
const SCHEM_7805=SCH.svg(420,180,
  SCH.src(46,100)+SCH.w(46,80,46,34,130,34)+SCH.reg(150,34,'7805','GND')+SCH.w(180,34,330,34)+SCH.w(150,62,150,150,46,150,46,120)+
  SCH.w(250,34,250,70)+SCH.rV(250,90)+SCH.w(250,110,250,150)+SCH.w(330,34,330,70)+SCH.vm(330,90)+SCH.w(330,110,330,150)+
  SCH.dot(250,34)+SCH.dot(250,150)+
  SCH.t(28,96,'V<tspan class="ss">in</tspan>','end')+SCH.t(28,112,'7–20 V','end','sv')+SCH.t(208,28,'V<tspan class="ss">out</tspan> ≈ 5 V','start')+
  SCH.t(262,86,'R<tspan class="ss">L</tspan> 220 Ω')+SCH.t(262,102,'yük','start','sv')+SCH.t(345,86,'ölçüm')+SCH.t(150,173,'Dropout: V<tspan class="ss">in</tspan> < 7 V ise V<tspan class="ss">out</tspan> düşer','middle','sv'));
const SCHEM_LM317=SCH.svg(440,205,
  SCH.src(46,108)+SCH.w(46,88,46,35,150,35)+SCH.reg(170,35,'LM317','ADJ')+SCH.w(200,35,350,35)+SCH.w(170,63,170,105)+
  SCH.rH(210,105)+SCH.w(230,105,260,105)+SCH.rV(260,125)+SCH.w(260,145,260,170,46,170,46,128)+
  SCH.w(350,35,350,75)+SCH.rV(350,95)+SCH.w(350,115,350,170)+
  SCH.dot(170,105)+SCH.dot(260,105)+SCH.dot(350,35)+
  SCH.t(28,104,'V<tspan class="ss">in</tspan>','end')+SCH.t(28,120,'8–20 V','end','sv')+SCH.t(206,94,'R1 240 Ω','middle')+
  SCH.t(273,122,'R2 720 Ω')+SCH.t(273,138,'ayar','start','sv')+SCH.t(362,91,'R<tspan class="ss">L</tspan> 1 kΩ')+
  SCH.t(292,27,'V<tspan class="ss">out</tspan> ≈ 1.25 · (1 + R2/R1)','middle','sv')+SCH.t(292,195,'R2 arttıkça V<tspan class="ss">out</tspan> artar','middle','sv'));
const SCHEM_MOS=SCH.svg(440,250,
  SCH.src(50,130)+SCH.w(50,110,50,30,280,30)+SCH.w(50,150,50,220,280,220)+
  SCH.rV(280,50)+SCH.ledV(280,90)+SCH.w(280,110,280,130)+SCH.w(280,190,280,220)+
  // N kanallı MOSFET (kanal x=260, kapı y=160) + gövde diyodu
  '<path d="M252 145V175M252 160H230M260 145V154M260 156V164M260 166V175M260 150H280V130M260 170H280V190M269 160H280V170M280 140H296V153M296 167V180H280M290 153H302" class="sw"/><path d="M261 160L269 156V164ZM290 167H302L296 153Z" class="sf"/>'+
  SCH.dot(280,140)+SCH.dot(280,180)+
  // kapı devresi: + rayı → 10 kΩ → S1 → kapı; buton kapıdan – rayına
  SCH.w(150,30,150,40)+SCH.rV(150,60)+SCH.w(150,80,150,160,166,160)+
  '<circle cx="166" cy="160" r="2.6" class="sd"/><circle cx="194" cy="160" r="2.6" class="sc"/><path d="M166 160L192 147" class="sw"/>'+SCH.w(194,160,230,160)+
  SCH.w(212,160,212,178)+'<circle cx="212" cy="180" r="2.6" class="sd"/><circle cx="212" cy="200" r="2.6" class="sd"/><path d="M203 178V202M203 190H194" class="sw"/>'+SCH.w(212,202,212,220)+
  SCH.dot(150,30)+SCH.dot(212,160)+SCH.dot(212,220)+
  SCH.t(30,126,'12 V','end')+SCH.t(294,46,'1 kΩ')+SCH.t(306,94,'LED')+
  SCH.t(272,134,'D','end','sv')+SCH.t(286,206,'S','start','sv')+SCH.t(244,152,'G','end','sv')+
  SCH.t(312,160,'IRFZ44N')+SCH.t(312,177,'V<tspan class="ss">th</tspan> ≈ 3 V','start','sv')+
  SCH.t(136,56,'10 kΩ','end')+SCH.t(180,140,'S1','middle')+SCH.t(220,196,'buton','start','sv')+
  SCH.t(220,244,'Kapı boşta kalınca C<tspan class="ss">GS</tspan> yükünü tutar','middle','sv'));
const SCHEM_BRIDGE=SCH.svg(440,250,
  SCH.tr(40,60,150)+SCH.w(40,60,40,50,24,50)+SCH.w(40,150,40,160,24,160)+SCH.dot(24,50)+SCH.dot(24,160)+
  SCH.w(74,60,74,40,230,40,230,50)+SCH.w(74,150,74,170,230,170,230,160)+
  SCH.dA(175,105,230,50)+SCH.dA(230,50,285,105)+SCH.dA(175,105,230,160)+SCH.dA(230,160,285,105)+
  SCH.w(175,105,162,105,162,195,380,195,380,165)+SCH.w(285,105,380,105,380,125)+SCH.rV(380,145)+
  SCH.dot(230,50)+SCH.dot(230,160)+SCH.dot(175,105)+SCH.dot(285,105)+SCH.gnd(300,195)+
  SCH.t(30,36,'230 V~','middle','sv')+SCH.t(84,56,'A')+SCH.t(84,166,'CT')+SCH.t(84,186,'B boşta','start','sv')+
  SCH.t(84,100,'12 V rms')+SCH.t(84,116,'tepe ≈ 17 V','start','sv')+
  SCH.t(196,70,'D3','end')+SCH.t(266,70,'D1')+SCH.t(196,148,'D4','end')+SCH.t(266,148,'D2')+
  SCH.t(168,98,'−','end','sp')+SCH.t(292,98,'+','start','sp')+SCH.t(334,98,'+ çıkış','middle','sv')+
  SCH.t(392,141,'R<tspan class="ss">L</tspan>')+SCH.t(392,157,'1 kΩ','start','sv')+
  SCH.t(312,222,'– rayı = osiloskop toprağı','start','sv')+
  SCH.t(220,244,'A artı: D1 ve D4 iletir · CT artı: D2 ve D3 iletir','middle','sv'));
const SCHEM_555=SCH.svg(450,255,
  SCH.w(36,26,416,26)+SCH.w(36,216,416,216)+SCH.gnd(220,216)+
  '<rect x="162" y="76" width="116" height="106" rx="6" class="sc" style="fill:#eef6fc"/>'+
  SCH.t(220,134,'NE555','middle','sp')+
  SCH.w(192,26,192,76)+SCH.w(248,26,248,76)+SCH.w(220,182,220,216)+
  SCH.dot(192,26)+SCH.dot(248,26)+SCH.dot(220,216)+
  SCH.t(192,90,'4 RST','middle','sv')+SCH.t(248,90,'8 VCC','middle','sv')+SCH.t(220,176,'1 GND','middle','sv')+
  SCH.w(88,26,88,42)+SCH.rV(88,62)+SCH.w(88,82,88,104)+SCH.rV(88,124)+SCH.w(88,144,88,176)+
  '<path d="M77 176H99M77 183H99" class="sw"/>'+SCH.w(88,183,88,216)+
  SCH.w(88,93,162,93)+SCH.w(88,154,142,154)+SCH.w(162,140,142,140,142,166,162,166)+
  SCH.dot(88,26)+SCH.dot(88,93)+SCH.dot(88,154)+SCH.dot(142,154)+SCH.dot(88,216)+
  SCH.t(99,60,'R1 10k')+SCH.t(99,122,'R2 68k')+SCH.t(73,173,'+','end')+SCH.t(103,184,'C1 10µF')+
  SCH.t(168,97,'7 DIS','start','sv')+SCH.t(168,144,'2 TRG','start','sv')+SCH.t(168,170,'6 THR','start','sv')+
  SCH.w(278,166,302,166,302,188)+'<path d="M292 188H312M292 194H312" class="sw"/>'+SCH.w(302,194,302,216)+SCH.dot(302,216)+
  SCH.t(272,170,'5','end','sv')+SCH.t(306,208,'10nF','start','sv')+
  SCH.w(278,108,354,108,354,114)+SCH.rV(354,134)+SCH.w(354,154,354,160)+SCH.ledV(354,180)+SCH.w(354,200,354,216)+SCH.dot(354,216)+
  SCH.t(272,112,'3 OUT','end','sv')+SCH.t(342,136,'470Ω','end')+SCH.t(376,184,'LED')+
  SCH.w(406,26,406,112)+'<path d="M396 112H416M396 118H416" class="sw"/>'+SCH.w(406,118,406,216)+SCH.dot(406,26)+SCH.dot(406,216)+
  SCH.t(393,118,'100nF','end','sv')+
  SCH.t(36,18,'+5 V','start','sp')+SCH.t(36,232,'GND','start','sp')+
  SCH.t(225,248,'T ≈ 0.693 · (R1 + 2·R2) · C1 ≈ 1.01 s (≈ 0.99 Hz)','middle','sv'));
/* ---- Mandal / flip-flop / sayıcı şemaları (Deney 21–26) ---- */
const SCHX={
  /* J-K FF kutusu: sol J(y+14) CLK(y+38) K(y+62), sağ Q(y+14) Q̄(y+62), alt CLR̄ */
  ff:(x,y,l)=>`<rect x="${x}" y="${y}" width="56" height="76" rx="4" class="sc" style="fill:#f5f3ff"/>`+
    SCH.t(x+5,y+18,'J','start','sv')+SCH.t(x+5,y+66,'K','start','sv')+SCH.t(x+51,y+18,'Q','end','sv')+SCH.t(x+51,y+66,'Q̄','end','sv')+
    `<path d="M${x} ${y+32}l9 6-9 6" class="sw sa"/><circle cx="${x-3.5}" cy="${y+38}" r="3.4" class="sc"/>`+
    SCH.t(x+28,y+44,l,'middle','sp')+`<circle cx="${x+28}" cy="${y+79.5}" r="3.4" class="sc"/>`,
  /* 2 girişli kapı: çıkış (x,y), girişler (x-44,y∓8) */
  g:(x,y,nand)=>`<path d="M${x-44} ${y-8}H${x-32}M${x-44} ${y+8}H${x-32}${nand?'':`M${x-6} ${y}H${x}`}" class="sw"/><path d="M${x-32} ${y-13}H${x-19}A13 13 0 0 1 ${x-19} ${y+13}H${x-32}Z" class="sc"/>`+(nand?`<circle cx="${x-3}" cy="${y}" r="3" class="sc"/>`:''),
  /* 2 girişli OR / NOR kapısı: çıkış (x,y), girişler (x-44,y∓8) */
  or:(x,y,nor)=>`<path d="M${x-44} ${y-8}H${x-30}M${x-44} ${y+8}H${x-30}${nor?'':`M${x-6} ${y}H${x}`}" class="sw"/><path d="M${x-34} ${y-13}Q${x-20} ${y-13} ${x-6} ${y}Q${x-20} ${y+13} ${x-34} ${y+13}Q${x-26} ${y} ${x-34} ${y-13}Z" class="sc"/>`+(nor?`<circle cx="${x-3}" cy="${y}" r="3" class="sc"/>`:''),
  /* NOT kapısı: giriş (x-34,y), çıkış (x,y) */
  not:(x,y)=>`<path d="M${x-34} ${y}H${x-24}" class="sw"/><path d="M${x-24} ${y-10}L${x-6} ${y}L${x-24} ${y+10}Z" class="sc"/><circle cx="${x-3}" cy="${y}" r="3" class="sc"/>`,
  /* PRE ve CLR uçlu J-K FF kutusu */
  ffpc:(x,y,l)=>`<rect x="${x}" y="${y}" width="66" height="84" rx="5" class="sc" style="fill:#f5f3ff"/>`+
    SCH.t(x+6,y+20,'J','start','sv')+SCH.t(x+6,y+70,'K','start','sv')+SCH.t(x+60,y+20,'Q','end','sv')+SCH.t(x+60,y+70,'Q̄','end','sv')+
    `<path d="M${x} ${y+36}l9 6-9 6" class="sw sa"/><circle cx="${x-3.5}" cy="${y+42}" r="3.4" class="sc"/>`+
    SCH.t(x+33,y+46,l,'middle','sp')+
    `<circle cx="${x+33}" cy="${y-3.5}" r="3.4" class="sc"/><circle cx="${x+33}" cy="${y+87.5}" r="3.4" class="sc"/>`+
    SCH.t(x+33,y+12,'PRE','middle','sv')+SCH.t(x+33,y+78,'CLR','middle','sv')
};
const SCHEM_GATES=SCH.svg(440,156,
  SCHX.g(240,46,0)+SCHX.g(240,108,1)+
  SCH.w(66,38,196,38)+SCH.w(66,54,196,54)+
  SCH.w(116,38,116,100,196,100)+SCH.w(136,54,136,116,196,116)+
  SCH.dot(116,38)+SCH.dot(136,54)+
  SCH.w(240,46,340,46)+SCH.w(240,108,340,108)+
  SCH.t(58,42,'A','end','sp')+SCH.t(58,58,'B','end','sp')+
  SCH.t(348,50,'L0 (A·B)','start','sp')+SCH.t(348,112,'L1 (A·B)′','start','sp')+
  SCH.t(214,24,'74LS08 (AND)','middle','sv')+SCH.t(214,86,'74LS00 (NAND)','middle','sv')+
  SCH.t(220,146,'Pin 14 = +5 V · Pin 7 = GND','middle','sv'));
const SCHEM_SR_NOR=SCH.svg(440,210,
  SCHX.or(240,60,1)+SCHX.or(240,150,1)+
  SCH.w(196,52,66,52)+SCH.w(196,158,66,158)+
  SCH.w(240,60,334,60)+SCH.w(240,150,334,150)+
  SCH.w(282,60,282,96,170,114,170,142,196,142)+SCH.w(282,150,282,124,170,96,170,68,196,68)+
  SCH.dot(282,60)+SCH.dot(282,150)+
  SCH.t(60,56,'R (B)','end','sp')+SCH.t(60,162,'S (A)','end','sp')+SCH.t(340,64,'Q → L0')+SCH.t(340,154,'Q̄ → L1')+
  SCH.t(214,36,'74LS02 kapı 1','middle','sv')+SCH.t(214,186,'74LS02 kapı 2','middle','sv')+
  SCH.t(220,204,'S=1 → Q=1 · R=1 → Q=0 · S=R=0 → sakla · S=R=1 → yasak','middle','sv'));
const SCHEM_SR_EN=SCH.svg(460,210,
  SCHX.g(168,60,1)+SCHX.g(168,150,1)+SCHX.g(304,60,1)+SCHX.g(304,150,1)+
  SCH.w(54,52,124,52)+SCH.w(54,158,124,158)+
  SCH.w(54,105,102,105)+SCH.w(102,68,102,142)+SCH.w(102,68,124,68)+SCH.w(102,142,124,142)+SCH.dot(102,105)+
  SCH.w(168,60,260,52)+SCH.w(168,150,260,158)+
  SCH.w(304,60,390,60)+SCH.w(304,150,390,150)+
  SCH.w(340,60,340,94,234,116,234,142,260,142)+SCH.w(340,150,340,126,234,94,234,68,260,68)+
  SCH.dot(340,60)+SCH.dot(340,150)+
  SCH.t(48,56,'S (A)','end','sp')+SCH.t(48,109,'EN (C)','end','sp')+SCH.t(48,162,'R (B)','end','sp')+
  SCH.t(396,64,'Q → L0')+SCH.t(396,154,'Q̄ → L1')+
  SCH.t(230,202,'Tek 74LS00 (4× NAND): EN=0 → kilitli · EN=1 → S/R aktif','middle','sv'));
const SCHEM_JK=SCH.svg(420,196,
  SCHX.ffpc(176,50,'74LS76')+
  SCH.w(84,70,176,70)+SCH.w(84,92,169,92)+SCH.w(84,120,176,120)+
  SCH.w(242,70,326,70)+SCH.w(242,120,326,120)+
  SCH.w(209,43,209,22)+SCH.w(209,141,209,162)+
  SCH.t(76,74,'J (A)','end','sp')+SCH.t(76,96,'PULSE (↓)','end','sp')+SCH.t(76,124,'K (B)','end','sp')+
  SCH.t(332,74,'Q → L0')+SCH.t(332,124,'Q̄ → L1')+
  SCH.t(209,16,'~PRE → +5 V','middle','sv')+SCH.t(209,176,'~CLR → +5 V','middle','sv')+
  SCH.t(210,192,'J=K=0 Tut · 0,1 Reset · 1,0 Set · 1,1 Toggle (↓ kenar)','middle','sv'));
const SCHEM_JK_PC=SCH.svg(420,196,
  SCHX.ffpc(176,50,'74LS76')+
  SCH.w(84,70,176,70)+SCH.w(84,92,169,92)+SCH.w(84,120,176,120)+
  SCH.w(242,70,326,70)+SCH.w(242,120,326,120)+
  SCH.w(209,43,209,22)+SCH.w(209,141,209,162)+
  SCH.t(76,74,'J (A)','end','sp')+SCH.t(76,96,'PULSE (↓)','end','sp')+SCH.t(76,124,'K (B)','end','sp')+
  SCH.t(332,74,'Q → L0')+SCH.t(332,124,'Q̄ → L1')+
  SCH.t(209,16,'~PRE (C) · aktif 0','middle','sp')+SCH.t(209,176,'~CLR (D) · aktif 0','middle','sp')+
  SCH.t(210,192,'~PRE=0 → Q=1 · ~CLR=0 → Q=0 (saatten bağımsız öncelikli)','middle','sv'));
const SCHEM_SR=SCH.svg(440,210,
  SCHX.g(240,60,1)+SCHX.g(240,150,1)+
  SCH.w(196,52,60,52)+SCH.w(196,158,60,158)+
  SCH.w(240,60,330,60)+SCH.w(240,150,330,150)+
  SCH.w(280,60,280,96,170,114,170,142,196,142)+SCH.w(280,150,280,124,170,96,170,68,196,68)+
  SCH.dot(280,60)+SCH.dot(280,150)+
  SCH.t(54,56,'S̄ (C)','end','sp')+SCH.t(54,162,'R̄ (D)','end','sp')+SCH.t(336,64,'Q → L1')+SCH.t(336,154,'Q̄ → L2')+
  SCH.t(214,36,'74LS00 kapı 1','middle','sv')+SCH.t(214,186,'74LS00 kapı 2','middle','sv')+
  SCH.t(220,204,'S̄=0 → Q=1 · R̄=0 → Q=0 · S̄=R̄=1 → sakla · S̄=R̄=0 → yasak','middle','sv'));
const SCHEM_DL=SCH.svg(440,222,
  '<rect x="150" y="20" width="110" height="70" rx="4" class="sc" style="fill:#ecfeff"/>'+SCH.t(205,50,'74LS75','middle','sp')+SCH.t(205,66,'D mandal 1','middle','sv')+
  SCH.w(60,36,150,36)+SCH.w(60,74,150,74)+SCH.w(260,36,340,36)+
  SCH.t(156,40,'D','start','sv')+SCH.t(156,78,'C','start','sv')+SCH.t(254,40,'Q','end','sv')+
  SCH.t(54,40,'A','end','sp')+SCH.t(54,78,'C (EN)','end','sp')+SCH.t(346,40,'L0')+
  '<rect x="150" y="104" width="110" height="70" rx="4" class="sc" style="fill:#eef6ff"/>'+SCH.t(205,134,'74LS74','middle','sp')+SCH.t(205,150,'D FF (↑)','middle','sv')+
  SCH.w(100,36,100,120,150,120)+SCH.dot(100,36)+SCH.w(60,158,150,158)+`<path d="M150 152l9 6-9 6" class="sw sa"/>`+SCH.w(260,120,340,120)+
  SCH.t(156,124,'D','start','sv')+SCH.t(54,162,'PULSE','end','sp')+SCH.t(254,124,'Q','end','sv')+SCH.t(346,124,'L2')+
  SCH.t(220,198,'Mandal: C=1 olduğu sürece Q=D (geçirgen), C=0 → sakla','middle','sv')+SCH.t(220,214,'Flip-flop: yalnızca PULSE\'ın ↑ kenarında Q=D','middle','sv'));
function schemAsync(n,down){
  const W=60+n*104;let s=SCH.w(30,20,W,20)+SCH.t(30,14,'+5 V (J = K = 1)','start','sv')+SCH.w(10,88,52,88)+SCH.t(12,82,'CLK','start','sp');
  for(let i=0;i<n;i++){const x=56+i*104,y=50;
    s+=SCHX.ff(x,y,'FF'+i)+SCH.w(x,64,x-12,64,x-12,112,x,112)+SCH.w(x-12,64,x-12,20)+SCH.dot(x-12,20);
    s+=SCH.t(x+60,y+8,'Q'+i,'start','sv');
    if(i<n-1){const py=down?112:64;s+=SCH.w(x+56,py,x+76,py,x+76,88,x+96,88);}
    s+=SCH.w(x+28,133,x+28,146)+(i?'':'')}
  s+=SCH.w(84,146,56+(n-1)*104+28,146)+SCH.t(60,160,'CLR̄ (A) — 0: sayıcı 0 olur','start','sv');
  s+=SCH.t(W/2,178,'Q0…Q'+(n-1)+' → L0…L'+(n-1)+(n===4?' ve Hex A1…D1':''),'middle','sv')+SCH.t(W/2,194,down?'Aşağı sayıcı: sonraki FF\'nin saati Q̄\'dan alınır':'Yukarı sayıcı: sonraki FF\'nin saati Q\'dan (↓ kenarda) alınır','middle','sv');
  return SCH.svg(W+40,204,s);
}
function schemSync(n){
  const W=60+n*120;let s=SCH.w(12,170,W,170)+SCH.t(12,164,'CLK','start','sp');
  for(let i=0;i<n;i++){const x=62+i*120,y=60;
    s+=SCHX.ff(x,y,'FF'+i)+SCH.w(x,74,x-12,74,x-12,122,x,122)+SCH.w(x-7,98,x-22,98,x-22,170)+SCH.dot(x-22,170);
    s+=SCH.t(x+62,y+16,'Q'+i,'start','sv');
    const jy=74;
    if(i===0)s+=SCH.w(x-12,74,x-12,40)+SCH.t(x-12,34,'+5 V','middle','sv');
    else if(i===1)s+=SCH.w(x-12,74,x-12,40)+SCH.t(x-12,34,'Q0','middle','sv');
    else{s+=SCH.w(x-12,74,x-12,30)+SCHX.g(x-12,30,0)+SCH.t(x-60,25,i===2?'Q0':'Q0·Q1','end','sv')+SCH.t(x-60,42,'Q'+(i-1),'end','sv');}
  }
  s+=SCH.t(W/2,194,'Tüm FF\'ler aynı saatle tetiklenir; FFi, kendinden önceki tüm Q\'lar 1 iken terslenir','middle','sv');
  return SCH.svg(W+40,202,s);
}
const SCHEM_A3=schemAsync(3,false),SCHEM_A4=schemAsync(4,false),SCHEM_S3=schemSync(3),SCHEM_S4=schemSync(4);
/* ---- Eksik 12 deneyin devre şemaları (Deney 1-4, 6-8, 15-19) ---- */
const SCHEM_BTN_LED=SCH.svg(420,165,
  SCH.src(54,84)+SCH.w(54,64,54,28,118,28)+
  '<circle cx="118" cy="28" r="2.6" class="sd"/><circle cx="152" cy="28" r="2.6" class="sc"/><path d="M118 28L150 15" class="sw"/>'+
  SCH.w(152,28,196,28)+SCH.rH(216,28)+SCH.w(236,28,318,28,318,64)+
  SCH.ledV(318,84)+SCH.w(318,104,318,140,54,140,54,104)+
  SCH.t(34,80,'9 V','end')+SCH.t(34,96,'Pil','end','sv')+
  SCH.t(135,12,'Buton','middle')+SCH.t(216,14,'R 680 Ω','middle')+
  SCH.t(346,80,'LED')+SCH.t(346,96,'≈ 1.95 V','start','sv')+
  SCH.t(210,158,'I = (9 − V_LED) / 680 Ω ≈ 10 mA','middle','sv'));
const SCHEM_POT_LED=SCH.svg(430,170,
  SCH.src(54,86)+SCH.w(54,66,54,30,104,30)+SCH.rH(124,30)+
  '<path d="M124 12V22M120 18L124 23L128 18" class="sw sa"/><path d="M124 12H154V30" class="sw"/>'+SCH.dot(154,30)+
  SCH.w(144,30,196,30)+SCH.rH(216,30)+SCH.w(236,30,322,30,322,66)+
  SCH.ledV(322,86)+SCH.w(322,106,322,142,54,142,54,106)+
  SCH.t(34,82,'9 V','end')+SCH.t(124,52,'Pot 10 kΩ','middle')+SCH.t(124,66,'(reosta)','middle','sv')+
  SCH.t(216,15,'330 Ω','middle')+SCH.t(350,82,'LED')+SCH.t(350,98,'0.7–21 mA','start','sv')+
  SCH.t(215,162,'330 Ω koruma direnci pot=0 iken LED\'i korur','middle','sv'));
const SCHEM_HALF=SCH.svg(440,180,
  SCH.tr(42,42,132)+SCH.w(42,42,42,32,24,32)+SCH.w(42,132,42,142,24,142)+SCH.dot(24,32)+SCH.dot(24,142)+
  SCH.w(76,42,138,42)+SCH.dA(138,42,194,42)+SCH.w(194,42,340,42)+
  SCH.w(76,132,340,132)+SCH.gnd(130,132)+
  SCH.w(248,42,248,74)+'<path d="M236 74H260M236 82H260" class="sw"/>'+SCH.w(248,82,248,132)+
  SCH.w(340,42,340,68)+SCH.rV(340,88)+SCH.w(340,108,340,132)+
  SCH.dot(248,42)+SCH.dot(248,132)+
  SCH.t(24,22,'230 V~','middle','sv')+SCH.t(86,86,'12 V rms')+SCH.t(166,26,'D1 1N4007','middle')+
  SCH.t(264,74,'C (opsiyonel)')+SCH.t(264,90,'100 µF','start','sv')+SCH.t(354,84,'R_L 1 kΩ')+
  SCH.t(220,170,'Yarım dalga (50 Hz) · V_dc ≈ V_p / π ≈ 5.1 V (filtresiz)','middle','sv'));
const SCHEM_CT=SCH.svg(440,205,
  SCH.tr(42,42,158)+SCH.w(42,42,42,32,24,32)+SCH.w(42,158,42,168,24,168)+SCH.dot(24,32)+SCH.dot(24,168)+
  SCH.w(76,42,146,42)+SCH.dA(146,42,202,42)+SCH.w(202,42,246,42,246,100)+
  SCH.w(76,158,146,158)+SCH.dA(146,158,202,158)+SCH.w(202,158,246,158,246,100)+
  SCH.w(76,100,210,100)+SCH.w(210,100,210,180,360,180)+SCH.gnd(210,180)+
  SCH.w(246,100,360,100,360,120)+SCH.rV(360,140)+SCH.w(360,160,360,180)+
  SCH.dot(76,100)+SCH.dot(246,100)+
  SCH.t(86,36,'A')+SCH.t(86,94,'CT (0 V)')+SCH.t(86,152,'B')+
  SCH.t(174,26,'D1','middle')+SCH.t(174,144,'D2','middle')+SCH.t(374,138,'R_L 1 kΩ')+
  SCH.t(220,198,'Orta uçlu tam dalga (100 Hz) · V_dc ≈ 2·V_p / π ≈ 10.3 V','middle','sv'));
const SCHEM_CLIP=SCH.svg(430,176,
  '<circle cx="52" cy="88" r="14" class="sc"/><path d="M44 88q4-7 8 0t8 0" class="sw"/>'+
  SCH.w(52,74,52,32,118,32)+SCH.rH(138,32)+SCH.w(158,32,330,32)+
  SCH.w(52,102,52,142,330,142)+SCH.gnd(138,142)+
  SCH.w(232,32,232,58)+SCH.dA(232,58,232,112)+SCH.w(232,112,232,142)+
  SCH.w(330,32,330,68)+SCH.vm(330,88)+SCH.w(330,108,330,142)+
  SCH.dot(232,32)+SCH.dot(232,142)+
  SCH.t(52,120,'1 kHz ~','middle','sv')+SCH.t(138,17,'R 1 kΩ','middle')+
  SCH.t(248,80,'D / Zener')+SCH.t(248,96,'(+3 V pol.)','start','sv')+SCH.t(346,88,'V_çıkış')+
  SCH.t(215,168,'Paralel / Polarmalı / Çift Zenerli / Seri kırpıcı varyantları','middle','sv'));
const SCHEM_CHOP=SCH.svg(460,248,
  SCH.src(56,120)+SCH.w(56,100,56,26,320,26)+SCH.w(56,140,56,216,320,216)+SCH.gnd(130,216)+
  // Sol yük kolu: 1 kΩ + LED (sıfır çakışma)
  SCH.w(244,26,244,36)+SCH.rV(244,56)+SCH.w(244,76,244,86)+SCH.ledV(244,106)+SCH.w(244,126,244,136,320,136)+
  // Sağ paralel 1 kΩ direnç
  SCH.w(320,26,320,56)+SCH.rV(320,76)+SCH.w(320,96,320,148)+
  // N-kanal MOSFET (kanal x=300, Drain/Source x=320, Gate y=168)
  '<path d="M292 152V184M292 168H264M300 152V160M300 164V172M300 176V184M300 156H320V148M300 180H320V216M309 168H320V180" class="sw"/><path d="M301 168L309 164V172Z" class="sf"/>'+
  // Kapı PWM + 10 kΩ pull-down (y=168..216 arası 48 px, rV 40 px)
  SCH.w(156,168,264,168)+SCH.w(204,168,204,172)+SCH.rV(204,192)+SCH.w(204,212,204,216)+
  SCH.dot(244,26)+SCH.dot(320,26)+SCH.dot(320,136)+SCH.dot(204,168)+SCH.dot(204,216)+
  SCH.t(36,116,'12 V','end')+SCH.t(36,132,'DC','end','sv')+
  SCH.t(230,58,'1 kΩ','end')+SCH.t(230,110,'LED','end')+
  SCH.t(334,78,'1 kΩ')+SCH.t(190,196,'10 kΩ','end')+
  SCH.t(150,172,'PWM (0–10 V)','end','sp')+
  SCH.t(312,146,'D','end','sv')+SCH.t(286,160,'G','end','sv')+SCH.t(328,204,'S','start','sv')+
  SCH.t(338,168,'MOSFET')+SCH.t(338,184,'IRFZ44N','start','sv')+
  SCH.t(230,242,'V_ort = D · V_s (Görev oranı D = t_on / T)','middle','sv'));
const SCHEM_BUCK=SCH.svg(450,205,
  SCH.src(48,104)+SCH.w(48,84,48,28,360,28)+SCH.w(48,124,48,176,360,176)+SCH.gnd(110,176)+
  SCH.w(150,28,150,52)+SCH.rV(150,72)+SCH.w(150,92,150,114)+
  SCH.w(208,28,208,68)+'<path d="M196 68H220M196 76H220" class="sw"/>'+SCH.w(208,76,208,114)+
  SCH.w(150,114,234,114)+
  '<path d="M234 114q6-12 12 0t12 0t12 0t12 0" class="sw"/>'+SCH.w(282,114,324,114)+
  SCH.dA(324,114,324,28)+
  '<path d="M300 134V160M300 147H264M308 134V142M308 144V152M308 154V160M308 138H324V114M308 156H324V176" class="sw"/><path d="M309 147L317 143V151Z" class="sf"/>'+
  SCH.dot(150,28)+SCH.dot(208,28)+SCH.dot(208,114)+SCH.dot(324,28)+SCH.dot(324,114)+SCH.dot(324,176)+
  SCH.t(30,100,'12 V','end')+SCH.t(136,72,'R_L 220Ω','end')+SCH.t(224,74,'47 µF')+
  SCH.t(258,98,'L 10 mH','middle')+SCH.t(338,72,'1N5819')+SCH.t(260,151,'PWM 20 kHz','end','sp')+
  SCH.t(225,198,'Buck LC filtre: V_çıkış ≈ D · V_giriş (düz DC)','middle','sv'));
const SCHEM_UNAND=SCH.svg(450,175,
  SCHX.g(168,48,1)+SCHX.g(168,116,1)+SCHX.g(328,82,1)+
  SCH.w(56,48,108,48)+SCH.w(108,40,108,56)+SCH.w(108,40,124,40)+SCH.w(108,56,124,56)+SCH.dot(108,48)+
  SCH.w(56,116,108,116)+SCH.w(108,108,108,124)+SCH.w(108,108,124,108)+SCH.w(108,124,124,124)+SCH.dot(108,116)+
  SCH.w(168,48,236,48,236,74,284,74)+SCH.w(168,116,236,116,236,90,284,90)+
  SCH.w(328,82,390,82)+
  SCH.t(50,52,'A','end','sp')+SCH.t(50,120,'B','end','sp')+
  SCH.t(202,38,'A′ (L0)','middle','sv')+SCH.t(202,136,'B′ (L1)','middle','sv')+
  SCH.t(396,86,'L2 = A+B','start','sp')+
  SCH.t(225,166,'Tek 74LS00 (3× NAND): A + B = (A′ · B′)′ (De Morgan)','middle','sv'));
const SCHEM_HADD=SCH.svg(440,164,
  '<path d="M196 38H208M196 54H208M236 46H244" class="sw"/><path d="M204 33Q212 46 204 59" class="sw"/><path d="M209 33Q223 33 236 46Q223 59 209 59Q217 46 209 33Z" class="sc"/>'+
  SCHX.g(244,108,0)+
  SCH.w(66,38,196,38)+SCH.w(66,54,196,54)+
  SCH.w(116,38,116,100,200,100)+SCH.w(136,54,136,116,200,116)+
  SCH.dot(116,38)+SCH.dot(136,54)+
  SCH.w(244,46,336,46)+SCH.w(244,108,336,108)+
  SCH.t(58,42,'A','end','sp')+SCH.t(58,58,'B','end','sp')+
  SCH.t(344,50,'SUM = A⊕B (L0)','start','sp')+SCH.t(344,112,'CARRY = A·B (L1)','start','sp')+
  SCH.t(220,24,'74LS86 (XOR)','middle','sv')+SCH.t(220,86,'74LS08 (AND)','middle','sv')+
  SCH.t(220,154,'Yarım toplayıcı: 1 + 1 = 10₂ (SUM=0, CARRY=1)','middle','sv'));
const SCHEM_DFF=SCH.svg(460,185,
  '<rect x="116" y="44" width="76" height="84" rx="5" class="sc" style="fill:#eef6fc"/>'+
  SCH.t(122,64,'1D','start','sv')+SCH.t(186,64,'1Q','end','sv')+SCH.t(186,114,'1Q̄','end','sv')+
  '<path d="M116 80l9 6-9 6" class="sw sa"/>'+SCH.t(154,90,'FF-1','middle','sp')+
  '<circle cx="154" cy="40.5" r="3.4" class="sc"/><circle cx="154" cy="131.5" r="3.4" class="sc"/>'+
  SCH.t(154,55,'PRE','middle','sv')+SCH.t(154,122,'CLR','middle','sv')+
  '<rect x="272" y="44" width="76" height="84" rx="5" class="sc" style="fill:#f5f3ff"/>'+
  SCH.t(278,64,'2D','start','sv')+SCH.t(342,64,'2Q','end','sv')+SCH.t(342,114,'2Q̄','end','sv')+
  '<path d="M272 80l9 6-9 6" class="sw sa"/>'+SCH.t(310,90,'FF-2 ÷2','middle','sp')+
  SCH.w(56,60,116,60)+SCH.w(56,86,116,86)+SCH.w(154,22,154,37)+SCH.w(154,135,154,152)+
  SCH.w(192,60,236,60,236,86,272,86)+SCH.w(236,60,236,30,390,30)+SCH.dot(236,60)+
  SCH.w(192,110,224,110)+
  SCH.w(348,60,396,60)+SCH.w(348,110,368,110,368,146,256,146,256,60,272,60)+
  SCH.t(50,64,'A (1D)','end','sp')+SCH.t(50,90,'PLS+ ↑','end','sp')+
  SCH.t(154,16,'B (~PRE)','middle','sv')+SCH.t(154,166,'C (~CLR)','middle','sv')+
  SCH.t(396,34,'L0 (1Q)','start','sp')+SCH.t(228,114,'L1','start','sv')+SCH.t(400,64,'L2 (2Q)','start','sp')+
  SCH.t(230,178,'74LS74 yükselen kenar (↑) tetiklemeli · FF-2: 2Q̄ → 2D ile ÷2 böler','middle','sv'));
const SCHEM_C7493=SCH.svg(450,180,
  '<rect x="136" y="42" width="168" height="92" rx="6" class="sc" style="fill:#eef6fc"/>'+
  SCH.t(220,84,'74LS93','middle','sp')+SCH.t(220,102,'÷2 ve ÷8 Sayıcı','middle','sv')+
  SCH.t(142,64,'CKA (14)','start','sv')+SCH.t(142,96,'CKB (1)','start','sv')+SCH.t(142,124,'R0(1,2)','start','sv')+
  SCH.t(298,58,'QA (12)','end','sv')+SCH.t(298,80,'QB (9)','end','sv')+SCH.t(298,102,'QC (8)','end','sv')+SCH.t(298,124,'QD (11)','end','sv')+
  SCH.w(60,60,136,60)+SCH.w(304,54,344,54)+SCH.w(324,54,324,24,104,24,104,92,136,92)+SCH.dot(324,54)+
  SCH.w(304,76,344,76)+SCH.w(304,98,344,98)+SCH.w(304,120,344,120)+
  SCH.w(86,120,136,120)+SCH.gnd(86,120)+
  SCH.t(54,64,'OSC','end','sp')+SCH.t(350,58,'L0 / H1A')+SCH.t(350,80,'L1 / H1B')+SCH.t(350,102,'L2 / H1C')+SCH.t(350,124,'L3 / H1D')+
  SCH.t(225,172,'Pin 5 = +5 V · Pin 10 = GND · Mod-10 için QB & QD → R0(1), R0(2)','middle','sv'));
const SCHEM_SEG7=SCH.svg(470,175,
  '<rect x="34" y="46" width="102" height="82" rx="6" class="sc" style="fill:#eef6fc"/>'+
  SCH.t(85,82,'74LS93','middle','sp')+SCH.t(85,100,'BCD (0–9)','middle','sv')+
  '<rect x="184" y="46" width="108" height="82" rx="6" class="sc" style="fill:#f5f3ff"/>'+
  SCH.t(238,82,'74LS48','middle','sp')+SCH.t(238,100,'BCD → 7-Seg','middle','sv')+
  '<rect x="344" y="46" width="96" height="82" rx="6" class="sc" style="fill:#fef2f2"/>'+
  SCH.t(392,82,'5161AS','middle','sp')+SCH.t(392,100,'7-Segment','middle','sv')+
  SCH.w(8,86,34,86)+SCH.t(6,74,'OSC','start','sv')+
  SCH.w(136,64,184,64)+SCH.w(136,80,184,80)+SCH.w(136,96,184,96)+SCH.w(136,112,184,112)+
  SCH.t(160,56,'QA–QD','middle','sv')+
  SCH.w(292,66,344,66)+SCH.w(292,86,344,86)+SCH.w(292,106,344,106)+
  SCH.t(318,56,'a–g (7 hat)','middle','sv')+
  SCH.w(392,128,392,146)+SCH.gnd(392,146)+SCH.t(406,154,'COM','start','sv')+
  SCH.t(235,170,'74LS93 (Mod-10) → 74LS48 kod çözücü (~LT test) → 5161AS gösterge','middle','sv'));
const EXPS=[
 {tab:'1 Buton + LED',title:'Butonla LED yakma',schem:SCHEM_BTN_LED,intro:'9 V pil, buton, 680 Ω akım sınırlama direnci ve kırmızı LED seri bağlı. Ohm kanunu: I = (9 − V_LED) / R ≈ (9 − 1.95) / 680 ≈ 10 mA.',
  setup(){X.bat=addEl('bat',{body:[20,150],pins:[H('TP3'),H('TN3')]});wire('TP6','a7');X.btn=part('btn','c7');X.r=part('res','d9',{props:{R:680}});X.led=part('led','b13');X.w=wire('a14','TN14','#111');},
  steps:[
   {t:'Devreyi incele: pil (+) → kırmızı kablo → buton (7–9) → direnç (9–13) → LED (13–14) → siyah kablo → pil (−). Bir deliğin üzerine gelince o deliğe bağlı tüm delikler yeşil yanar.'},
   {t:'Butona bas ve basılı tut: devre kapanır, LED yanar. Ölçüm yaparken butonu basılı tutmak için butonun sağ üstündeki kilit simgesine tıkla (kalıcı bas); kilit kırmızı olur ve buton bırakılana kadar basılı kalır.',act(){X.btn.props.latch=true;X.btn.pressed=true;needBuild=true;VER++;},check:()=>(X.led.st.ia||0)>0.005},
   {t:'LED gerilimi: multimetreyi V⎓ konumuna al. Kırmızı probu LED anoduna (13. sütun), siyah probu katoda (14. sütun) değdir. Buton basılıyken ≈ 1.9–2.0 V okunur.',act(){X.btn.props.latch=true;X.btn.pressed=true;MM.setDial(2);MM.S.jack='vo';clip('mmR','e13');clip('mmB','e14');},check:()=>MM.mtype()==='VDC'&&inR(mval(),1.7,2.3)},
   {t:'Direnç gerilimi: probları direncin uçlarına (9. ve 13. sütun) taşı. ≈ 7 V okunur. Kirchhoff: V_pil ≈ V_R + V_LED.',act(){X.btn.props.latch=true;X.btn.pressed=true;MM.setDial(2);clip('mmR','e9');clip('mmB','e13');},check:()=>MM.mtype()==='VDC'&&inR(mval(),6.5,7.6)},
   {t:'Akım ölçümü (seri): LED katodundaki siyah kabloyu (14 → – rayı) sök. Multimetreyi mA⎓ konumuna al; kırmızı probu 14. sütuna, siyah probu – rayına bağla. Multimetre devreyi tamamlar: ≈ 10 mA.',act(){X.btn.props.latch=true;X.btn.pressed=true;if(X.w){delEl(X.w);X.w=null;}MM.setDial(9);MM.S.jack='vo';clip('mmR','e14');clip('mmB','TN16');needBuild=true;},check:()=>MM.mtype()==='I_MA'&&inR(mval(),0.008,0.0125)},
   {t:'Kendin dene: direnci seçip 330 Ω yap: akım ≈ 21 mA\'e çıkar, LED parlar. Direnci silip LED\'i doğrudan pile bağlarsan LED yanar (gerçekte de!). Yanan elemanı seçip "Yenile" diyebilirsin.'}
  ]},
 {tab:'2 Pot + LED',title:'Potansiyometre ile LED parlaklığı',schem:SCHEM_POT_LED,intro:'10 kΩ potansiyometre ayarlı direnç (reosta) olarak kullanılıyor: uç (7) ile orta uç (8) arası direnç düğmeyle 0–10 kΩ değişir. 330 Ω koruma direnci, pot sıfıra gelince LED\'i korur.',
  setup(){X.bat=addEl('bat',{body:[20,150],pins:[H('TP3'),H('TN3')]});X.w1=wire('TP6','a7');X.pot=part('pot','c7',{props:{R:10000,pos:0.5}});part('res','e8',{props:{R:330}});X.led=part('led','b12');X.w=wire('a13','TN13','#111');X.mn=1;X.mx=0;},
  steps:[
   {t:'Devre: pil (+) → pot ucu (7) → pot sürgüsü (8) → 330 Ω → LED → pil (−). Potun 3. ucu (9) boşta: pot reosta olarak çalışıyor.'},
   {t:'Pot düğmesini fareyle sürükleyerek çevir (sağa/yukarı: artır). LED parlaklığı değişir. Hem çok parlak hem çok sönük konuma getir.',act(){X.pot.props.pos=0.02;needBuild=true;VER++;},check:()=>{const i=X.led.st.ia||0;X.mn=Math.min(X.mn,i);X.mx=Math.max(X.mx,i);return X.mx>0.012&&X.mn<0.004;}},
   {t:'Akımı ölç: LED katodundaki siyah kabloyu (13 → – rayı) sök, multimetreyi mA⎓ konumunda seri bağla (kırmızı: 13. sütun, siyah: – rayı). Potu çevirdikçe akım 0.7 mA ile 21 mA arasında değişir.',act(){if(X.w){delEl(X.w);X.w=null;}MM.setDial(9);MM.S.jack='vo';clip('mmR','e13');clip('mmB','TN15');needBuild=true;},check:()=>MM.mtype()==='I_MA'&&inR(mval(),0.0003,0.03)},
   {t:'Potu sıfır konumuna getir: I ≈ (9 − 1.95) / 330 ≈ 21 mA. Koruma direnci olmasaydı akım sadece LED\'in iç direnciyle sınırlanırdı ve LED yanardı.',act(){X.pot.props.pos=0;needBuild=true;VER++;},check:()=>inR(mval(),0.018,0.024)},
   {t:'Pot direncini ölç: pilin bağlantı kablosunu (+ ray → 7) sök, multimetreyi Ω konumuna al, probları potun 7. ve 8. sütununa değdir. Düğmeyi çevirince değer değişir. Direnç her zaman ENERJİSİZ devrede ölçülür.',act(){if(X.w1){delEl(X.w1);X.w1=null;}MM.setDial(4);MM.S.sel=0;clip('mmR','e7');clip('mmB','d8');X.pot.props.pos=0.5;needBuild=true;VER++;},check:()=>MM.mtype()==='R'&&lastMeter&&lastMeter.num!=='OL'}
  ]},
 {tab:'3 Yarım dalga',title:'Yarım dalga doğrultmaç',schem:SCHEM_HALF,intro:'Trafonun 12 V rms çıkışı (tepe ≈ 17 V) bir 1N4007 diyot ve 1 kΩ yükle doğrultuluyor. Diyot sadece pozitif yarım periyotta iletir. Ortalama: V_dc ≈ V_p / π. Filtre kondansatörü dalgalanmayı azaltır: ΔV ≈ I / (f·C).',
  setup(){addEl('trafo',{body:[10,150],pins:[H('a7'),H('BN4'),null]});part('diode','c7');part('res','d11',{props:{R:1000}});wire('e15','BN15','#111');clip('s1T','e7');clip('s1G','BN6');clip('s2T','e11');clip('s2G','BN8');Scope.S.ch[1].on=true;},
  steps:[
   {t:'Trafonun A ucu 7. sütunda, orta ucu (CT) – rayında. Diyot 7→11, yük direnci 11→15. Osiloskop CH1 trafo çıkışını, CH2 yük gerilimini ölçüyor; toprak klipsleri – rayında.'},
   {t:'Osiloskopta AUTO\'ya bas. CH1\'de sinüs, CH2\'de sadece pozitif yarım dalgalar görünür.',act(){sAuto();},check:()=>Scope.S.status==="T'D"},
   {t:'CH2 tepe değeri: Measure ile Vmax\'ı ölç. ≈ 17 − 0.8 ≈ 16.2 V (diyot düşümü). Negatif yarım periyotta çıkış 0 V.',act(){Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vavg','freq','period'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(1,'vmax'),15,17)},
   {t:'Multimetreyi V⎓ konumunda çıkışa bağla (kırmızı: 11. sütun = diyot katodu, siyah: – rayı). Ortalama gerilim ≈ V_p/π ≈ 5.1 V okunur.',act(){MM.setDial(2);MM.S.jack='vo';clip('mmR','b11');clip('mmB','BN12');},check:()=>MM.mtype()==='VDC'&&inR(mval(),4.5,5.8)},
   {t:'Filtre: 100 μF elektrolitik kondansatörü çıkışa bağla (+ ucu 11. sütun, – ucu kabloyla – rayına). Çıkış düzleşir; ortalama ≈ 15 V, dalgalanma ≈ 3 V (osiloskopta gör).',act(){if(!X.cap){X.cap=part('ecap','a11',{props:{C:100e-6,Vmax:25}});X.cw=wire('b12','BN13','#111');}needBuild=true;},check:()=>inR(mval(),12,16.5)},
   {t:'Kondansatörü seçip 1000 μF yap: dalgalanma ≈ 0.3 V\'a düşer. Osiloskopta CH2\'yi AC kuplaja alırsan dalgalanmayı büyütüp görebilirsin.',act(){if(X.cap){X.cap.props.C=1000e-6;needBuild=true;VER++;}},check:()=>X.cap&&X.cap.props.C>=470e-6&&inR(mval(),15,16.8)}
  ]},
 {tab:'4 Orta uçlu tam dalga',title:'Orta uçlu tam dalga doğrultmaç',schem:SCHEM_CT,intro:'Orta uçlu trafonun iki yarısı ters fazlıdır. D1 pozitif, D2 negatif yarım periyotta iletir; yük her iki yarım periyotta da aynı yönde akım alır. Çıkış frekansı 100 Hz, V_dc ≈ 2·V_p/π.',
  setup(){addEl('trafo',{body:[10,150],pins:[H('a7'),H('BN4'),H('f7')]});part('diode','c7');part('diode','h7');wire('e11','f11','#1d4ed8');part('res','b11',{props:{R:1000}});wire('a15','BN15','#111');clip('s1T','e7');clip('s1G','BN6');clip('s2T','d11');clip('s2G','BN9');Scope.S.ch[1].on=true;},
  steps:[
   {t:'A ucu üst yarıda (7), B ucu alt yarıda (7), orta uç – rayında. D1 (üst) ve D2 (alt) katotları 11. sütunda birleşiyor (mavi kablo). Yük 11→15.'},
   {t:'Osiloskopta AUTO: CH2\'de her iki yarım periyot da pozitif. Tepe ≈ 16.2 V.',act(){sAuto();},check:()=>Scope.S.status==="T'D"},
   {t:'Çıkış frekansını ölç: Measure → Freq (CH2). Giriş 50 Hz, çıkış 100 Hz.',act(){Scope.S.sel=1;Scope.S.meas=['freq','period','vmax','vavg'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(1,'freq'),90,110)},
   {t:'Multimetre V⎓ ile ortalama (kırmızı: 11. sütun, siyah: – rayı): ≈ 2·V_p/π ≈ 10.3 V (yarım dalganın iki katı).',act(){MM.setDial(2);MM.S.jack='vo';clip('mmR','a11');clip('mmB','BN13');},check:()=>MM.mtype()==='VDC'&&inR(mval(),9.3,11.3)},
   {t:'100 μF filtre ekle: dalgalanma frekansı 100 Hz olduğu için yarım dalgaya göre yarı yarıya azalır (≈1.5 V).',act(){if(!X.cap){X.cap=part('ecap','i11',{props:{C:100e-6,Vmax:25}});wire('j12','BN17','#111');}needBuild=true;},check:()=>inR(mval(),13,16.8)}
  ]},
 {tab:'5 Köprü doğrultmaç',title:'Köprü (tam dalga) doğrultmaç',schem:SCHEM_BRIDGE,intro:'Dört diyotlu köprü orta uç gerektirmez. Her yarım periyotta iki diyot iletir, bu yüzden düşüm ≈ 2 × 0.8 V. DİKKAT: osiloskop toprağı şebeke toprağıdır; köprüde yanlış noktaya takılan toprak klipsi bir diyotu kısa devre eder!',
  setup(){addEl('trafo',{body:[10,150],pins:[H('a7'),H('f7'),null]});part('diode','c7');part('diode','h7');wire('e11','f11','#1d4ed8');part('diode','b3');part('diode','i3');wire('e3','f3','#111');wire('j3','BN3','#111');part('res','a11',{props:{R:1000}});wire('c15','BN15','#111');clip('s1T','d11');clip('s1G','BN6');},
  steps:[
   {t:'Devre (şemaya bak): trafonun A ucu üst yarıda (7), orta ucu (CT) alt yarıda (7): 12 V rms. D1 (A→+) ve D2 (CT→+) katotları 11. sütunda (+ çıkış). D3 (–→A) ve D4 (–→CT) anotları 3. sütunda (– çıkış, – rayına bağlı). Trafonun B ucu boşta.'},
   {t:'Osiloskopta AUTO: tam dalga doğrultulmuş çıkış. Tepe ≈ 17 − 1.6 ≈ 15.4 V.',act(){sAuto();Scope.S.meas=['vmax','vavg','freq'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(0,'vmax'),14.3,16.3)},
   {t:'Multimetre V⎓ (kırmızı: 11. sütun = + çıkış, siyah: – rayı): ortalama ≈ 9.6 V (iki diyot düşümü yüzünden orta uçludan biraz düşük).',act(){MM.setDial(2);MM.S.jack='vo';clip('mmR','b11');clip('mmB','BN13');},check:()=>MM.mtype()==='VDC'&&inR(mval(),8.6,10.6)},
   {t:'HATALI ÖLÇÜM DENEMESİ: CH2\'yi açıp ucunu A\'ya (7 üst), toprak klipsini trafonun diğer ucuna (7 alt) takıyoruz. Toprak klipsi – rayıyla aynı şebeke toprağına bağlı olduğu için bu uç toprağa kısa devre olur: D4 kısa devre edilir, her yarım periyotta trafo çok büyük akım verir ve bir diyot yanar!',act(){Scope.S.ch[1].on=true;clip('s2T','d7');clip('s2G','g7');},check:()=>true},
   {t:'Doğrusu: CH2 toprak klipsini çıkar (park yerine geri sürükle) ve yanan diyotu seçip "Yenile" de. Köprüde trafo uçlarını ölçmek için iki kanalla fark ölçümü (CH1 − CH2) ya da yalıtımlı (diferansiyel) prob kullanılır.',act(){clip('s2G',null);clip('s2T',null);Scope.S.ch[1].on=false;ELS.forEach(e=>{if(e.burnt){e.burnt=false;e._f=0;e.st={};}});needBuild=true;VER++;},check:()=>!CLIPS.s2G.h}
  ]},
 {tab:'6 Kırpıcılar',title:'Diyotlu kırpıcı devreler',schem:SCHEM_CLIP,intro:'Jeneratörden 1 kHz sinüs; 1 kΩ seri direnç ve diyot(lar). Diyot iletime geçtiğinde çıkış o seviyede "kırpılır". Paralel kırpıcıda kırpma seviyesi ≈ 0.7 V (+ polarma), zenerli çift kırpıcıda ±(Vz + 0.7).',
  setup(){cfgGen(0,{on:true,wave:'sine',freq:1000,amp:10,off:0});clip('g1R','c5');clip('g1B','BN3');clip('s1T','e5');clip('s1G','BN6');clip('s2T','e9');clip('s2G','BN8');Scope.S.ch[1].on=true;setVariant('A');},
  steps:[
   {t:'Paralel pozitif kırpıcı: 1 kΩ (5→9) ve diyot (anot 9, katot 13 → – rayı). Pozitif yarım periyotta diyot iletir: çıkış +0.7 V\'ta kırpılır. AUTO\'ya bas.',act(){setVariant('A');sAuto();Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vpp'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(1,'vmax'),0.5,0.95)},
   {t:'Paralel negatif kırpıcı: diyot ters çevrildi (anot – rayında). Bu kez negatif tepeler −0.7 V\'ta kırpılır.',act(){setVariant('B');Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vpp'];},check:()=>inR(sM(1,'vmin'),-0.95,-0.5)},
   {t:'Polarmalı kırpıcı: diyot katodu – rayı yerine 3 V DC kaynağa bağlandı. Kırpma seviyesi = 3 + 0.7 ≈ 3.7 V. DC kaynağın gerilimini değiştir (V+/V−) ve kırpma seviyesinin değiştiğini gör.',act(){setVariant('C');Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vpp'];},check:()=>inR(sM(1,'vmax'),3.3,4.1)},
   {t:'Zenerli çift kırpıcı: sırt sırta iki 5.1 V zener. Jeneratör genliği 16 Vpp. Çıkış ±(5.1 + 0.7) ≈ ±5.8 V\'ta iki yönden kırpılır.',act(){setVariant('D');sAuto();Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vpp'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(1,'vmax'),5.3,6.3)&&inR(sM(1,'vmin'),-6.3,-5.3)},
   {t:'Seri kırpıcı: diyot jeneratör ile çıkış arasında seri, 1 kΩ yük – rayına. Sadece pozitif yarım periyotlar geçer (≈ yarım dalga doğrultmaç); tepe ≈ 5 − 0.7 V.',act(){setVariant('E');sAuto();Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vpp'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(1,'vmin'),-0.3,0.1)&&inR(sM(1,'vmax'),3.8,4.8)}
  ]},
 {tab:'7 DC kıyıcı',title:'DC kıyıcı (R yüklü)',schem:SCHEM_CHOP,intro:'MOSFET bir anahtar gibi açılıp kapanarak 12 V\'u yüke parça parça uygular. Görev oranı D = t_on / T ise yükteki ortalama gerilim V_ort = D · V_s. MOSFET\'in kapısını jeneratör sürer (0–10 V PWM).',
  setup(){addEl('dcs',{body:[10,140],pins:[H('TP3'),H('TN3')],props:{V:12,I:1}});wire('TN40','BN40','#111');wire('TP8','a8');part('res','b8',{props:{R:1000}});X.led=part('led','c12');wire('e13','f16','#1d4ed8');part('res','TP16',{rot:1,props:{R:1000}});wire('e16','h16','#1d4ed8');part('mos','g15');wire('j17','BN17','#111');part('res','j15',{props:{R:10000}});wire('h19','BN19','#111');
    cfgGen(0,{on:true,wave:'square',freq:1000,amp:10,off:5,duty:50});clip('g1R','i15');clip('g1B','BN12');clip('s1T','h15');clip('s1G','BN10');clip('s2T','i16');clip('s2G','BN14');Scope.S.ch[1].on=true;},
  steps:[
   {t:'Yük: 1 kΩ + LED kolu ve ona paralel 1 kΩ direnç (16. sütun), +12 V ile MOSFET\'in savağı (D, 16. sütun alt) arasında. Paralel direnç, MOSFET kesimdeyken yük gerilimini sıfıra çeker. Kaynak (S) – rayında. Jeneratör CH1: 1 kHz, 0–10 V kare dalga, kapıya (15. sütun alt) bağlı; 10 kΩ kapıyı aşağı çeker.'},
   {t:'Osiloskopta AUTO: CH1 kapı sinyali (PWM), CH2 savak gerilimi. MOSFET iletimdeyken savak ≈ 0 V, kesimdeyken ≈ 12 V (ters fazlı).',act(){sAuto();},check:()=>Scope.S.status==="T'D"},
   {t:'Multimetre V⎓ ile yük gerilimini ölç (kırmızı: 8. sütun = +12 V, siyah: savak). D = %50 → V_ort ≈ 6 V.',act(){MM.setDial(2);MM.S.jack='vo';clip('mmR','c8');clip('mmB','j16');},check:()=>MM.mtype()==='VDC'&&inR(mval(),5.2,6.6)},
   {t:'Jeneratörde Duty\'yi %20 yap (Wave → Square → Duty soft tuşu → 2 0 → %): V_ort ≈ 2.4 V, LED sönükleşir.',act(){cfgGen(0,{duty:20});},check:()=>inR(mval(),1.9,3.0)},
   {t:'Duty %80: V_ort ≈ 9.6 V, LED parlar. Kıyıcı, DC gerilimi kayıpsız denebilecek şekilde ayarlar (direnç ile düşürmekten çok verimli).',act(){cfgGen(0,{duty:80});},check:()=>inR(mval(),9,10.3)},
   {t:'Frekansı 50 Hz\'e indir: LED gözle görülür şekilde titrer. Bu yüzden PWM frekansı yüksek seçilir (LED/motor için genelde kHz mertebesi).',act(){cfgGen(0,{freq:50,duty:50});},check:()=>GEN.CH[0].freq<=100}
  ]},
 {tab:'8 Buck kıyıcı',title:'LC filtreli kıyıcı (buck)',schem:SCHEM_BUCK,intro:'Kıyıcının çıkışına bobin ve kondansatör eklenince darbeli gerilim düz DC\'ye dönüşür (buck dönüştürücü). Anahtar kapalıyken bobin enerji depolar; açıkken Schottky diyot üzerinden akım devam eder (serbest geçiş). İdeal: V_çıkış = D · V_giriş.',
  setup(){addEl('dcs',{body:[10,140],pins:[H('TP3'),H('TN3')],props:{V:12,I:1}});wire('TN40','BN40','#111');part('res','TP13',{rot:1,props:{R:220}});part('ecap','b14',{rot:2,props:{C:47e-6,Vmax:25}});wire('TP14','a14');part('ind','e13',{props:{L:10e-3}});part('schottky','c17');wire('a21','TP21');part('mos','g16');wire('d17','f17','#1d4ed8');wire('j18','BN18','#111');part('res','j16',{props:{R:10000}});wire('h20','BN20','#111');
    cfgGen(0,{on:true,wave:'square',freq:20000,amp:10,off:5,duty:50});clip('g1R','i16');clip('g1B','BN14');clip('s1T','h16');clip('s1G','BN10');clip('s2T','i17');clip('s2G','BN12');Scope.S.ch[1].on=true;},
  steps:[
   {t:'Çıkış, + rayı (V_giriş) ile 13. sütun (X) arasındadır: 220 Ω yük ve 47 μF kondansatör buraya bağlı. Bobin (10 mH) X\'ten savağa (17), Schottky savaktan + rayına (serbest geçiş). Kapı 20 kHz PWM.'},
   {t:'Osiloskopta AUTO: CH1 kapı PWM, CH2 savak gerilimi (0 ↔ ≈12.4 V; kesimde diyot üzerinden + rayının biraz üstüne çıkar).',act(){sAuto();},check:()=>Scope.S.status==="T'D"},
   {t:'Multimetre V⎓ ile çıkışı ölç (kırmızı: 14. sütun = + ray, siyah: 13. sütun = X). D = %50 → ≈ 5.6 V (ideal 6 V; diyot ve bobin direnci kayıpları). Çıkış artık darbeli değil, düz DC!',act(){MM.setDial(2);MM.S.jack='vo';clip('mmR','d14');clip('mmB','a13');},check:()=>MM.mtype()==='VDC'&&inR(mval(),4.8,6.4)},
   {t:'Duty %25 → ≈ 2.7 V. Çıkış yeni değere birkaç milisaniyede (LC geçici rejimi) oturur.',act(){cfgGen(0,{duty:25});},check:()=>inR(mval(),2,3.4)},
   {t:'Duty %75 → ≈ 8.6 V. Buck dönüştürücü, giriş geriliminden daha düşük ve ayarlanabilir DC üretir.',act(){cfgGen(0,{duty:75});},check:()=>inR(mval(),8,9.4)},
   {t:'Bobini 1 mH yap: bobin akımı her periyotta sıfıra iner (süreksiz iletim, DCM). Çıkış artık D·V_giriş\'ten YÜKSEK olur. Tasarımda bobin, yük akımına göre seçilir.',act(){const L=ELS.find(e=>e.type==='ind');if(L){L.props.L=1e-3;needBuild=true;VER++;}cfgGen(0,{duty:50});},check:()=>inR(mval(),7,11)}
  ]},
 {tab:'9 Zener regülatör',title:'Zener diyotlu gerilim regülatörü',schem:SCHEM_REG,
  intro:'Kondansatör dalgalanmayı azaltır ama çıkışı sabit tutmaz: giriş ya da yük değişince çıkış da değişir. Ters bağlı zener, kırılma geriliminde (Vz) iletime geçip fazla akımı üstüne alarak çıkışı Vz\'de tutar. Seri direnç R<sub>s</sub> fazla gerilimi düşürür: I<sub>s</sub> = (V<sub>g</sub> − V<sub>Z</sub>) / R<sub>s</sub> = I<sub>Z</sub> + I<sub>L</sub>. Regülasyon için I<sub>Z</sub> > 0 olmalı, yani I<sub>s</sub> yük akımından büyük kalmalı.',
  setup(){X.dc=addEl('dcs',{body:[10,140],pins:[H('TP3'),H('TN3')],props:{V:12,I:0.5}});wire('TN40','BN40','#111');wire('TP6','a7');
    X.rs=part('res','c7',{props:{R:220}});X.z=part('zener','b15',{rot:2,props:{Vz:5.1}});X.wz=wire('a15','TN15','#111');
    wire('e11','f11','#1d4ed8');X.rl=part('res','g11',{props:{R:1000}});wire('h15','BN15','#111');},
  steps:[
   {t:'Devre (şemaya bak): ayarlı DC kaynak (12 V) → + rayı → R<sub>s</sub> = 220 Ω (7–11) → çıkış düğümü (11. sütun). Zener ters yönde bağlı: katodu (çizgili uç) 11\'de, anodu 15\'te ve oradan – rayına. Yük R<sub>L</sub> = 1 kΩ alt yarıda (11–15), mavi kabloyla çıkışa bağlı. Bir elemana tıklarsan değerini popup\'tan değiştirebilirsin.'},
   {t:'Çıkışı ölç: multimetre V⎓, kırmızı prob 11. sütun (alt yarı), siyah prob – rayı. ≈ 5.1 V okunur. Kaynak 12 V olduğu hâlde çıkış V<sub>Z</sub>\'de.',act(){MM.setDial(2);MM.S.jack='vo';clip('mmR','i11');clip('mmB','BN13');},check:()=>MM.mtype()==='VDC'&&inR(mval(),4.9,5.4)},
   {t:'Giriş değişimi: DC kaynağa tıklayıp gerilimi 15 V yap. Çıkış hâlâ ≈ 5.1 V: fazla gerilim R<sub>s</sub> üzerinde düşer, fazla akımı zener çeker.',act(){X.dc.props.V=15;needBuild=true;VER++;MM.setDial(2);clip('mmR','i11');clip('mmB','BN13');},check:()=>X.dc.props.V>=14&&inR(mval(),4.9,5.45)},
   {t:'Girişi 5 V\'a indir: artık V<sub>g</sub> < V<sub>Z</sub>, zener iletmez. Devre sıradan bir gerilim bölücü olur: V<sub>çıkış</sub> = 5 · 1000 / 1220 ≈ 4.1 V. Regülasyon kayboldu!',act(){X.dc.props.V=5;needBuild=true;VER++;},check:()=>X.dc.props.V<=5.6&&inR(mval(),3.6,4.7)},
   {t:'Zener akımını ölç (giriş 12 V): zener anodundaki siyah kabloyu (15 → – rayı) sök, multimetreyi mA⎓ konumunda seri bağla (kırmızı: 15. sütun, siyah: – rayı). I<sub>s</sub> = (12 − 5.1)/220 ≈ 31 mA, I<sub>L</sub> = 5.1/1000 ≈ 5 mA → I<sub>Z</sub> ≈ 26 mA. Zener gücü P = 5.1 × 0.026 ≈ 0.13 W.',act(){X.dc.props.V=12;if(X.wz){delEl(X.wz);X.wz=null;}MM.setDial(9);MM.S.jack='vo';clip('mmR','a15');clip('mmB','TN17');needBuild=true;VER++;},check:()=>MM.mtype()==='I_MA'&&inR(mval(),0.02,0.032)},
   {t:'Yük değişimi: kabloyu geri tak, multimetreyi tekrar V⎓ ile çıkışa bağla ve yükü 220 Ω yap. I<sub>L</sub> ≈ 23 mA olur ama I<sub>s</sub> (31 mA) hâlâ büyük: zener kalan ≈ 8 mA\'i çeker, çıkış ≈ 5.1 V\'ta kalır.',act(){X.dc.props.V=12;if(!X.wz)X.wz=wire('a15','TN15','#111');X.rl.props.R=220;MM.setDial(2);MM.S.jack='vo';clip('mmR','i11');clip('mmB','BN13');needBuild=true;VER++;},check:()=>X.rl.props.R<=230&&MM.mtype()==='VDC'&&inR(mval(),4.85,5.4)},
   {t:'Yükü 100 Ω yap: yük 51 mA isterdi ama R<sub>s</sub> en fazla 31 mA verebilir. Zener akımı sıfıra iner, çıkış ≈ 12 · 100 / 320 ≈ 3.75 V\'a düşer. En küçük yük: R<sub>L,min</sub> = V<sub>Z</sub> · R<sub>s</sub> / (V<sub>g</sub> − V<sub>Z</sub>) ≈ 163 Ω. Tasarımda R<sub>s</sub> en kötü duruma (en düşük giriş, en büyük yük) göre seçilir.',act(){X.rl.props.R=100;needBuild=true;VER++;},check:()=>X.rl.props.R<=120&&inR(mval(),3.2,4.4)}
  ]},
 {tab:'10 Zener eşik göstergesi',title:'Zener + LED ile gerilim eşik göstergesi',schem:SCHEM_IND,
  intro:'Zener ve LED seri bağlanınca, giriş V<sub>Z</sub> + V<sub>LED</sub> eşiğini (5.1 + 1.9 ≈ 7 V) aşmadan hiç akım akmaz ve LED sönük kalır. Eşik aşılınca LED yanar: I = (V<sub>g</sub> − V<sub>Z</sub> − V<sub>LED</sub>) / R. Akü dolu / aşırı gerilim göstergeleri bu mantıkla çalışır. Eşik, zener seçilerek ayarlanır.',
  setup(){X.dc=addEl('dcs',{body:[10,140],pins:[H('TP3'),H('TN3')],props:{V:5,I:0.5}});wire('TP6','a7');
    X.r=part('res','c7',{props:{R:470}});X.z=part('zener','b15',{rot:2,props:{Vz:5.1}});X.led=part('led','d15');wire('a16','TN16','#111');},
  steps:[
   {t:'Devre (şemaya bak): DC kaynak → + rayı → 470 Ω (7–11) → zener (katot 11\'de, ters yönde) → LED (anot 15, katot 16) → – rayı. Kaynak şu an 5 V: eşiğin altında, LED sönük.',check:()=>X.dc.props.V<=6&&(X.led.st.ia||0)<1e-4},
   {t:'DC kaynağa tıklayıp gerilimi yavaşça artır (ya da kaynağın V+ tuşuna bas). LED ≈ 7 V civarında yanmaya başlar. 8 V\'ta akım ≈ (8 − 7)/470 ≈ 2 mA.',act(){X.dc.props.V=8;needBuild=true;VER++;},check:()=>inR(X.dc.props.V,6.5,9.5)&&(X.led.st.ia||0)>5e-4},
   {t:'Kaynağı 12 V yap ve zener gerilimini ölç: multimetre V⎓, kırmızı prob 11. sütun (zener katodu), siyah prob 15. sütun (anot). ≈ 5.1 V: zener kırılmada.',act(){X.dc.props.V=12;needBuild=true;VER++;MM.setDial(2);MM.S.jack='vo';clip('mmR','e11');clip('mmB','e15');},check:()=>MM.mtype()==='VDC'&&inR(mval(),4.9,5.4)},
   {t:'LED gerilimini ölç: kırmızı prob 15. sütun, siyah prob 16. sütun. ≈ 1.9 V. Direnç üzerinde kalan: 12 − 5.1 − 1.9 ≈ 5 V → I ≈ 10.6 mA.',act(){MM.setDial(2);clip('mmR','c15');clip('mmB','c16');},check:()=>MM.mtype()==='VDC'&&inR(mval(),1.7,2.2)},
   {t:'Eşiği değiştir: zenere tıklayıp V<sub>Z</sub>\'yi 9.1 V yap ve kaynağı 10 V\'a indir. Yeni eşik 9.1 + 1.9 = 11 V olduğu için LED söner.',act(){X.z.props.Vz=9.1;X.dc.props.V=10;needBuild=true;VER++;},check:()=>X.z.props.Vz>=9&&X.dc.props.V<11&&(X.led.st.ia||0)<1e-4},
   {t:'Kendin dene: kaynağı 12 V yap, LED tekrar yanar. LED\'i maviye çevir (V<sub>LED</sub> ≈ 3 V): eşik 12.1 V olur. Hangi eşik için hangi zeneri seçerdin?'}
  ]},
 {tab:'11 7805 regülatör',title:'7805 ile sabit 5 V lineer regülatör',schem:SCHEM_7805,
  intro:'7805, uygun giriş aralığında sabit 5 V üreten üç uçlu lineer regülatördür. Ön yüzü sana bakarken pin sırası IN–GND–OUT\'tur. Girişin çıkıştan yaklaşık 2 V yüksek olması gerekir: V<sub>in</sub> ≥ 7 V. Giriş yükselse de çıkış 5 V\'ta kalır; fark gerilim regülatörde ısıya dönüşür: P<sub>reg</sub> ≈ (V<sub>in</sub> − 5) · I<sub>yük</sub>.',
  setup(){X.dc=addEl('dcs',{body:[10,140],pins:[H('TP3'),H('TN3')],props:{V:12,I:1}});wire('TN40','BN40','#111');X.reg=part('r7805','c7');wire('TP6','a7','#e63946');wire('e9','TN9','#111');X.rl=part('res','e11',{props:{R:220}});wire('i11','TN11','#111');},
  steps:[
   {t:'Devre (şemaya bak): 7805\'in ön yüzündeki pin sırası IN–GND–OUT. IN (7. sütun) +12 V\'a, GND (9. sütun) – raya, OUT (11. sütun) ise 220 Ω yüke bağlı. Entregreye tıklayınca popup\'ta pin sırası ile anlık giriş/çıkış görülebilir.'},
   {t:'Çıkışı ölç: multimetreyi V⎓ konumuna al; kırmızı probu OUT\'a (11. sütun), siyah probu – raya değdir. ≈5.0 V okunur.',act(){MM.setDial(2);MM.S.jack='vo';clip('mmR','e11');clip('mmB','TN13');},check:()=>MM.mtype()==='VDC'&&inR(mval(),4.8,5.2)},
   {t:'Girişi 15 V yap: 7805\'in çıkışı yine ≈5 V. Yük akımı ≈5/220 = 23 mA; regülatör gücü yaklaşık (15−5)·0.023 = 0.23 W olur. Giriş yükseldikçe soğutucu ihtiyacı artar.',act(){X.dc.props.V=15;needBuild=true;VER++;},check:()=>X.dc.props.V>=14&&inR(mval(),4.8,5.2)},
   {t:'Girişi 6 V\'a indir: dropout bölgesine girilir. 7805 artık 5 V\'u tutamaz; çıkış ≈4 V\'a düşer. Bu yüzden 7805 için güvenli giriş genelde 7 V\'un üstüdür.',act(){X.dc.props.V=6;needBuild=true;VER++;},check:()=>X.dc.props.V<6.5&&inR(mval(),3.7,4.3)},
   {t:'Yük değişimi: girişi yeniden 12 V yap ve yük direncini 100 Ω seç. Akım ≈50 mA\'e çıkar ama 7805 çıkışı yine ≈5 V\'ta tutar. Regülasyon, yük değişimine karşı çıkışı korur.',act(){X.dc.props.V=12;X.rl.props.R=100;needBuild=true;VER++;},check:()=>X.rl.props.R<=110&&inR(mval(),4.8,5.2)},
   {t:'Tasarım notu: gerçek 7805 uygulamasında IN–GND\'ye yaklaşık 0.33 µF, OUT–GND\'ye yaklaşık 0.1 µF kondansatör konur. Bunlar kablo/ani yük değişimlerinde kararlılığı artırır. Bu devrede 12 V\'tan 5 V\'a lineer düşümün kaybını gördün; yüksek akımda buck dönüştürücü daha verimlidir.'}
  ]},
 {tab:'12 LM317 regülatör',title:'LM317 ile ayarlı lineer regülatör',schem:SCHEM_LM317,
  intro:'LM317, çıkışını iki dirençle ayarlayan üç uçlu lineer regülatördür. Ön yüzü sana bakarken pin sırası ADJ–OUT–IN\'dir. Regülatör OUT ile ADJ arasında ≈1.25 V tutar. R1 OUT–ADJ, R2 ADJ–GND ise: V<sub>out</sub> ≈ 1.25 · (1 + R2/R1). Giriş çıkıştan yaklaşık 2.2 V yüksek olmalıdır.',
  setup(){X.dc=addEl('dcs',{body:[10,140],pins:[H('TP3'),H('TN3')],props:{V:12,I:1}});wire('TN40','BN40','#111');X.reg=part('lm317','c7');wire('TP10','a11','#e63946');
    X.r1=part('res','c13',{props:{R:240}});wire('e9','e13','#1d4ed8');wire('e7','e17','#1d4ed8');X.r2=part('res','g17',{props:{R:720}});wire('e17','g17','#1d4ed8');wire('i21','BN21','#111');
    X.rl=part('res','g9',{props:{R:1000}});wire('e9','g9','#e63946');wire('i13','BN13','#111');},
  steps:[
   {t:'Devre (şemaya bak): LM317\'nin gerçek pin sırası ADJ (7), OUT (9), IN (11). IN +12 V\'a bağlı. R1 = 240 Ω OUT–ADJ arasında; R2 = 720 Ω ADJ–GND arasında. 1 kΩ yük OUT–GND arasındadır. Formül: 1.25·(1 + 720/240) = 5 V.'},
   {t:'Çıkışı ölç: V⎓ modunda kırmızı probu OUT\'a (9. sütun alt yarı), siyah probu – raya değdir. ≈5 V okunur.',act(){MM.setDial(2);MM.S.jack='vo';clip('mmR','g9');clip('mmB','BN13');},check:()=>MM.mtype()==='VDC'&&inR(mval(),4.8,5.2)},
   {t:'Referans gerilimini ölç: kırmızı prob OUT (9 üst), siyah prob ADJ (7 üst). LM317 bu iki uç arasında ≈1.25 V tutar; R1 üzerinde de aynı gerilim vardır.',act(){MM.setDial(2);clip('mmR','e9');clip('mmB','e7');},check:()=>MM.mtype()==='VDC'&&inR(mval(),1.15,1.35)},
   {t:'Ayarlama: R2\'yi 1.2 kΩ yap. Yeni çıkış: 1.25·(1 + 1200/240) = 7.5 V. Direnç değerini popup\'taki serbest girişten `1.2k` yazarak da değiştirebilirsin.',act(){X.r2.props.R=1200;MM.setDial(2);clip('mmR','g9');clip('mmB','BN13');needBuild=true;VER++;},check:()=>X.r2.props.R>=1100&&inR(mval(),7.2,7.8)},
   {t:'Dropout: giriş kaynağını 8 V\'a indir. LM317 artık 7.5 V\'u tutamaz; çıkış yaklaşık 8 − 2.2 = 5.8 V olur. Ayarlı çıkış için de girişte pay bırakmak gerekir.',act(){X.dc.props.V=8;needBuild=true;VER++;},check:()=>X.dc.props.V<8.5&&inR(mval(),5.4,6.1)},
   {t:'Yük değişimi: girişi yeniden 12 V yap, yükü 220 Ω seç. Çıkış ≈7.5 V\'ta kalır; yük akımı ≈34 mA\'dir. LM317\'nin gerilim kaybı 12−7.5 = 4.5 V olduğundan, yüksek akımda yine ısınma hesabı gerekir.' ,act(){X.dc.props.V=12;X.rl.props.R=220;needBuild=true;VER++;},check:()=>X.rl.props.R<=230&&inR(mval(),7.2,7.8)}
  ]},
 {tab:'13 MOSFET',title:'MOSFET: kapı, eşik gerilimi ve bobin yükü (IRFZ44N)',schem:SCHEM_MOS,
  intro:'MOSFET gerilimle sürülen bir anahtardır: kapı (G) ile kaynak (S) arasındaki gerilim eşiği (V<sub>th</sub>, IRFZ44N\'de 2–4 V) aşınca savak (D) ile kaynak arası iletir. Kapı, ince bir oksitle kanaldan yalıtılmıştır; bu yüzden kapı akım çekmez, bir kondansatör gibi yük tutar (C<sub>iss</sub> ≈ 1470 pF). SMPS\'teki MOSFET (TNY266\'nın içinde) aynı şekilde çalışır. Bobinli yükte MOSFET kapanınca bobin akımını sürdürmek ister ve savakta yüksek bir gerilim sıçraması oluşur; IRFZ44N bunu ≈60 V\'ta çığ kırılmasıyla sınırlar (V<sub>(BR)DSS</sub> ≥ 55 V). Bu sıçramayı diyot ya da diyot+zener ile kenetlemek, SMPS\'teki D3+D1 devresinin küçük ölçekli halidir. Bu deney <b>MOSFET_Deney_Foyu.html</b> föyünün Deney 1–5 bölümleriyle birebir eşleşir: adımların başındaki “Föy Deney N” etiketi föydeki aynı numaralı deneyi gösterir. <b>Alternatif parça:</b> simülatör yalnızca IRFZ44N modelini içerir. Gerçekte IRFP250N (TO-247) kullanırsan R<sub>DS(on)</sub> ≤ 75 mΩ, C<sub>iss</sub> = 2159 pF olur ve korumasız bobin sıçraması (Deney 5a) ≈60 V yerine 200 V üzerine çıkar; ayrıntılar föydeki «Alternatif parça» kutusunda.',
  setup(){addEl('dcs',{body:[10,140],pins:[H('TP3'),H('TN3')],props:{V:12,I:3}});wire('TN40','BN40','#111');part('mos','g15');setMosVar('A');},
  steps:[
   {t:`<b>Föy Deney 1 · Sağlamlık testi.</b> Devre: +12 V → 1 kΩ (8–12) → LED (12–13) → savak (D, 16. sütun alt). Kaynak (S, 17) – rayında. Kapı (G, 15) devresi: + rayı → 10 kΩ (9–13) → S1 anahtarı (13–15) → kapı. Buton (22–24) kapıyı – rayına bağlar. S1 kapalıyken LED sönük.`,act(){setMosVar('A');}},
   {t:`<b>Föy Deney 1.</b> S1 anahtarına tıkla (aç): kapıya 10 kΩ üzerinden 12 V gelir, V<sub>GS</sub> ≫ V<sub>th</sub> → MOSFET iletir, LED yanar.`,act(){if(X.sw){X.sw.props.on=true;needBuild=true;VER++;}},check:()=>X.led&&(X.led.st.ia||0)>0.005},
   {t:`<b>Föy Deney 1.</b> S1'i tekrar kapat: kapı artık hiçbir yere bağlı değil (boşta). LED <b>yanık kalır</b>! Kapı–kaynak kapasitesi (≈1.4 nF) yükünü tutuyor; kapı sızıntısı çok küçük (I<sub>GSS</sub> ≤ 100 nA). Gerçek MOSFET'te bu durum dakikalarca sürebilir. Dikkat: kapıya multimetre bağlarsan 10 MΩ giriş direnci kapıyı birkaç on milisaniyede boşaltır.`,act(){if(X.sw){X.sw.props.on=false;needBuild=true;VER++;}},check:()=>X.sw&&!X.sw.props.on&&X.led&&(X.led.st.ia||0)>0.005},
   {t:`<b>Föy Deney 1.</b> Butona bas: kapı – rayına bağlanır, kapasite boşalır, LED söner. Bırakınca da sönük kalır. Bu yüzden gerçek devrelerde kapıdan – rayına bir “aşağı çekme” direnci (ör. 10 kΩ) konur: kapı boşta kalıp MOSFET istemeden iletmesin.`,act(){if(X.btn){X.btn.pressed=true;needBuild=true;VER++;setTimeout(()=>{X.btn.pressed=false;needBuild=true;VER++;},400);}},check:()=>X.btn&&!X.btn.pressed&&X.sw&&!X.sw.props.on&&X.led&&(X.led.st.ia||0)<0.0005},
   {t:`<b>Föy Deney 1 · Gövde diyodu.</b> MOSFET devreden çıkarıldı (tüm bağlantılar söküldü) ve kapı, G ile S köprülenerek boşaltıldı (föyde «Kapıyı boşaltma» kutusu). Multimetre <b>diyot</b> konumunda: kırmızı prob Source'ta (17), siyah prob Drain'de (16). Gövde diyodu ileri yönde iletir: ≈0.5 V okunur.`,act(){setMosVar('G');},check:()=>MM.mtype()==='DIODE'&&inR(mnum(),0.4,0.7)},
   {t:`<b>Föy Deney 1.</b> Probları ters çevir (kırmızı Drain'de, siyah Source'ta): gövde diyodu ters yönde, kanal da kapalı → multimetre <b>OL</b> gösterir. İki yönde de ≈0 V okunsaydı D–S kısa devre, MOSFET bozuk demekti.`,act(){clip('mmR','i16');clip('mmB','i17');needBuild=true;VER++;},check:()=>MM.mtype()==='DIODE'&&lastMeter&&lastMeter.num==='OL'},
   {t:`<b>Föy Deney 2a · Eşik gerilimi.</b> Kapı devresi 10 kΩ potansiyometreyle değiştirildi (9–11, sürgü 10 → kapı). Multimetre V⎓ kapıyı ölçüyor. Potu yavaşça çevir: V<sub>GS</sub> ≈ 3 V'u geçince LED yanar. Bulduğun değer V<sub>th</sub>'dir (datasheet: 2–4 V; her MOSFET'te biraz farklıdır). Föydeki tabloyu bu değerlerle doldurabilirsin.`,act(){setMosVar('B');},check:()=>X.led&&(X.led.st.ia||0)>0.005&&MM.mtype()==='VDC'&&inR(mval(),2.8,3.8)},
   {t:`<b>Föy Deney 2b · İletim direnci.</b> Yük, föydeki gibi 6 Ω'luk güç direncine (≈2 A) değiştirildi; kapı 12 V'a bağlı (S1 açık), kaynak akım sınırı 3 A. Multimetre <b>mV</b> kademesinde, savak (16) ile kaynak (17) arasında: V<sub>DS</sub> ≈ 27 mV. R<sub>DS(on)</sub> = V<sub>DS</sub> / I<sub>D</sub> ≈ 27 mV / 2 A ≈ 13.6 mΩ (datasheet: en çok 17.5 mΩ, V<sub>GS</sub> = 10 V). Gerçek ölçümde probları doğrudan MOSFET bacaklarına değdir.`,act(){setMosVar('H');},check:()=>MM.mtype()==='MV'&&inR(mnum(),15,45)},
   {t:`<b>Föy Deney 3 · PWM.</b> Yük yine 1 kΩ + LED; ona paralel bir 1 kΩ direnç (TP16–h16) kapalıyken savakı tam 12 V'a çeker. Jeneratör kapıyı 100 Ω üzerinden 1 kHz, 0–10 V kare dalga (%50) ile sürüyor; kapı–kaynak arası 10 kΩ. Osiloskopta AUTO: CH1 kapı, CH2 savak. Savak gerilimi kapı yüksekken ≈0 V, düşükken ≈12 V (sinyal ters çevrilir). CH2'nin ortalaması (V<sub>ort</sub>) ≈ (1 − D)·12 = 6 V.`,act(){setMosVar('I');sAuto();},check:()=>{const v=sM(1,'vavg');return v!==null&&v>5.2&&v<7.3;}},
   {t:`<b>Föy Deney 3.</b> Jeneratörde görev oranını %10 yap (Wave → Square → Duty → 1 0): savak çoğu zaman 12 V'ta, V<sub>ort</sub> ≈ 10.8 V; LED sönükleşir.`,act(){cfgGen(0,{duty:10});sAuto();},check:()=>{const v=sM(1,'vavg');return v!==null&&v>10&&v<11.8;}},
   {t:`<b>Föy Deney 3.</b> Görev oranı %90: savak çoğu zaman ≈0 V'ta, V<sub>ort</sub> ≈ 1.2 V; LED parlar. Bu, kıyıcının gücü direnç koymadan ayarlamasıdır.`,act(){cfgGen(0,{duty:90});sAuto();},check:()=>{const v=sM(1,'vavg');return v!==null&&v>0.5&&v<2.4;}},
   {t:`<b>Föy Deney 4 · Kapı direnci.</b> Aynı devre; jeneratör 50 kHz, kapı direnci R<sub>G</sub> = 100 Ω. Osiloskopta AUTO: CH1 kapı gerilimi (R<sub>G</sub>'den sonra, MOSFET tarafında). CH1'in 10 %→90 % yükselme süresini oku (Rise ölçümü ya da imleç): gerçek değer ≈ 0.5 µs; osiloskop çözünürlüğü sınırlı olduğu için ≈ 0.5–1.2 µs görebilirsin. Hesap: 2.2·(R<sub>G</sub> + 50 Ω)·C<sub>iss</sub> (50 Ω jeneratörün iç direnci; C<sub>iss</sub> ≈ 1.47 nF).`,act(){setMosVar('F');if(X.rg)X.rg.props.R=100;cfgGen(0,{freq:50000});needBuild=true;VER++;sAuto();},check:()=>X.rg&&X.rg.props.R===100&&GEN.CH[0].freq===50000},
   {t:`<b>Föy Deney 4.</b> R<sub>G</sub>'yi 1 kΩ yap: kapı kapasitesi daha yavaş dolup boşalır; CH1'in yükselme süresi ≈ 3.2 µs, yani R<sub>G</sub> ile orantılı büyür. CH2'de savak geçişlerinde artık bir gecikme ve eğrilik (Miller etkisi) görülür.`,act(){if(!X.rg)setMosVar('F');X.rg.props.R=1000;cfgGen(0,{freq:50000});needBuild=true;VER++;sAuto();},check:()=>X.rg&&X.rg.props.R===1000&&inR(sM(0,'rise'),2.4e-6,4.4e-6)},
   {t:`<b>Föy Deney 4.</b> R<sub>G</sub> = 4.7 kΩ: 50 kHz'te yarım periyot (10 µs) kapıyı tam doldurmaya yetmez; bu yüzden jeneratör frekansı 20 kHz'e indirildi. CH1'in yükselme süresi ≈ 11 µs ve kapı gerilimi eğik (bu eğri için Rise ölçümü sayı vermeyebilir; imleçle ölç); MOSFET geçişlerinde hem akım taşır hem üzerinde gerilim vardır: anahtarlama kaybı. SMPS'te 132 kHz'te çalışmak bu yüzden hızlı bir kapı sürücüsü ister.`,act(){if(!X.rg)setMosVar('F');X.rg.props.R=4700;cfgGen(0,{freq:20000});needBuild=true;VER++;sAuto();},check:()=>X.rg&&X.rg.props.R===4700&&GEN.CH[0].freq===20000},
   {t:`<b>Föy Deney 5a · Bobin yükü, korumasız.</b> Yük 100 Ω + 10 mH bobinle değiştirildi (8–16); jeneratör kapıyı 100 Ω üzerinden 1 kHz, 0–10 V kare dalgayla sürüyor. Osiloskopta AUTO: CH1 kapı, CH2 savak. MOSFET kapandığı an savakta ≈60 V'luk dar bir tepe görülür: bobin akımını sürdürmek isteyip gerilimi yükseltir, MOSFET çığ kırılmasıyla bunu sınırlar. Gerçekte bu sürekli tekrarlanırsa MOSFET ısınır ve bozulabilir.`,act(){setMosVar('C');sAuto();},check:()=>(sM(1,'vmax')||0)>50},
   {t:`<b>Föy Deney 5b · Serbest geçiş diyodu.</b> Bobinin uçlarına ters yönde 1N5819 (anot savakta, 16 → 12) eklendi. Bobin akımı artık diyot üzerinden döner; savak gerilimi en fazla ≈12.4 V olur. Ama bobin akımı yavaş söner (enerji bobinin direncinde harcanır).`,act(){setMosVar('D');sAuto();},check:()=>{const v=sM(1,'vmax');return v!==null&&v>11&&v<15;}},
   {t:`<b>Föy Deney 5c · Diyot + zener kenetlemesi.</b> 1N5819 (16 → 20) ile seri 24 V zener (katot 20, anot 24 → 12). Savak, 12 + 0.4 + 24 ≈ 36 V'ta tutulur ve bobin akımı hızla söner. SMPS'te aynı iş D3 (FR106) + D1 (P6KE200A, 200 V) ile yapılır: drain 700 V sınırının altında tutulur.`,act(){setMosVar('E');sAuto();},check:()=>{const v=sM(1,'vmax');return v!==null&&v>32&&v<40;}}
  ]},
 {tab:'14 Temel kapılar (7408/7400)',cat:'dig',schem:SCHEM_GATES,title:'74LS08 (AND) ve 74LS00 (NAND) entegrelerini breadboardda kurma',
  intro:'14 bacaklı (DIP-14) TTL entegreler breadboardun orta kanalının üzerine oturtulur: alt sıra 1–7, üst sıra sağdan sola 8–14 nolu bacaklardır. Standart besleme: Pin 14 = +5 V, Pin 7 = GND. Alt şeritteki Y-0016 Mini panelinden +5 V, GND, A–H giriş anahtarları ve L0–L7 lojik LEDleri kabloyla bağlanır.',
  setup(){
    Y16.show=true;Y16.on=true;Y16.sw[0]=0;Y16.sw[1]=0;
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.ic1=part('ic7408','f10');wire('a10','TP10','#e63946');wire('j16','BN16','#111');
    X.ic2=part('ic7400','f25');wire('a25','TP25','#e63946');wire('j31','BN31','#111');
    wire('Y:A','h10','#1d4ed8');wire('Y:B','h11','#2a9d3a');wire('g10','g25','#1d4ed8');wire('g11','g26','#2a9d3a');
    wire('i12','Y:L0','#f4a300');wire('i27','Y:L1','#8338ec');
  },
  steps:[
   {t:'Solda 74LS08 (AND), sağda 74LS00 (NAND) entegresi var. Y-0016dan +5 V ve GND raylara taşındı; her iki entegrenin Pin 14 (+5V) ve Pin 7 (GND) uçları beslendi. A=0, B=0 iken L0 (AND)=0, L1 (NAND)=1 yanar.'},
   {t:'A anahtarını 1 yap (alttaki Y-0016da A butonuna tıkla, B=0 kalsın): 1 ve 0 için AND çıkışı 0 (L0 sönük), NAND çıkışı 1 (L1 yanık) kalır.',act(){Y16.sw[0]=1;Y16.sw[1]=0;VER++;},check:()=>Y16.sw[0]===1&&Y16.sw[1]===0&&!yLedOn(0)&&yLedOn(1)},
   {t:'Şimdi B anahtarını da 1 yap (A=1, B=1): tüm girişler 1 olunca AND çıkışı 1 (L0 yanar), NAND çıkışı 0 (L1 söner).',act(){Y16.sw[0]=1;Y16.sw[1]=1;VER++;},check:()=>Y16.sw[0]===1&&Y16.sw[1]===1&&yLedOn(0)&&!yLedOn(1)},
   {t:'Sağdaki Datasheet kartında hem 74LS08 hem 74LS00 arasında geçiş yapabilir, bacakların üzerine gelip breadboardda hangi deliğin ne işe yaradığını canlı gerilimle görebilirsin.'}
  ]},
 {tab:'15 Evrensel NAND (7400)',cat:'dig',schem:SCHEM_UNAND,title:'Yalnızca 74LS00 (NAND) kullanarak NOT ve OR kapısı kurma',
  intro:'NAND kapısı evrensel kapıdır: bütün temel kapılar yalnızca 74LS00 ile kurulabilir. İki girişi birleştirilen bir NAND kapısı NOT (değil) olur. De Morgan kuralına göre A + B = (A′ · B′)′ olduğundan, üç NAND kapısıyla OR kapısı elde edilir.',
  setup(){
    Y16.show=true;Y16.on=true;Y16.sw[0]=0;Y16.sw[1]=0;
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.ic=part('ic7400','f18');wire('a18','TP18','#e63946');wire('j24','BN24','#111');
    wire('Y:A','i18','#1d4ed8');wire('g18','g19','#1d4ed8');wire('j20','Y:L0','#f4a300');
    wire('Y:B','i21','#2a9d3a');wire('g21','g22','#2a9d3a');wire('j23','Y:L1','#2a9d3a');
    wire('h20','e23','#8338ec');wire('f23','c22','#f4a300');wire('b24','Y:L2','#e63946');
  },
  steps:[
   {t:'Tek 74LS00 içinde 3 kapı kablolandı: 1. kapı (Pin 1+2 → 3) A′ çıkışını L0a, 2. kapı (Pin 4+5 → 6) B′ çıkışını L1e verir. Üstteki 3. kapı (Pin 9,10 → 8) A′ ile B′yi NANDlayarak L2de A + B (OR) çıkışını üretir.'},
   {t:'Başlangıçta A=0, B=0: L0 (A′)=1 ve L1 (B′)=1 yanar; OR çıkışı L2=0 sönüktür. Sağdaki Datasheet iç şemasından üç kapının akışını izle.',check:()=>Y16.sw[0]===0&&Y16.sw[1]===0&&yLedOn(0)&&yLedOn(1)&&!yLedOn(2)},
   {t:'A anahtarını 1 yap (B=0): L0 (A′) söner ve OR çıkışı L2 yanar.',act(){Y16.sw[0]=1;Y16.sw[1]=0;VER++;},check:()=>Y16.sw[0]===1&&Y16.sw[1]===0&&!yLedOn(0)&&yLedOn(1)&&yLedOn(2)},
   {t:'A=1, B=1 yap: her iki tersleyici (L0, L1) söner, OR çıkışı L2 yanmaya devam eder.',act(){Y16.sw[0]=1;Y16.sw[1]=1;VER++;},check:()=>Y16.sw[0]===1&&Y16.sw[1]===1&&!yLedOn(0)&&!yLedOn(1)&&yLedOn(2)}
  ]},
 {tab:'16 Yarım toplayıcı',cat:'dig',schem:SCHEM_HADD,title:'74LS86 (XOR) ve 74LS08 (AND) ile Yarım Toplayıcı',
  intro:'İki 1-bit sayıyı (A ve B) toplayan yarım toplayıcı iki çıkış üretir: Toplam SUM = A ⊕ B (74LS86 XOR) ve Elde CARRY = A · B (74LS08 AND). Çıkışlar hem L0–L1 LEDlerine hem de Y-0016 Hex göstergesine (0, 1, 2) bağlanmıştır.',
  setup(){
    Y16.show=true;Y16.on=true;Y16.sw[0]=0;Y16.sw[1]=0;
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.xor=part('ic7486','f14');wire('a14','TP14','#e63946');wire('j20','BN20','#111');
    X.and=part('ic7408','f30');wire('a30','TP30','#e63946');wire('j36','BN36','#111');
    wire('Y:A','h14','#1d4ed8');wire('g14','g30','#1d4ed8');
    wire('Y:B','h15','#2a9d3a');wire('i15','i31','#2a9d3a');
    wire('j16','Y:L0','#f4a300');wire('f16','Y:H1A','#f4a300');
    wire('j32','Y:L1','#e63946');wire('f32','Y:H1B','#e63946');
  },
  steps:[
   {t:'74LS86 (14–20) SUM çıkışını Pin 3ten L0a ve Hex A1e; 74LS08 (30–36) CARRY çıkışını Pin 3ten L1e ve Hex B1e verir. A=0, B=0 iken toplam 0dır.'},
   {t:'A=1, B=0 yap (1 + 0 = 01): L0 (SUM) yanar, L1 (CARRY) sönük kalır; Hex göstergede 1 okunur.',act(){Y16.sw[0]=1;Y16.sw[1]=0;VER++;},check:()=>Y16.sw[0]===1&&Y16.sw[1]===0&&yLedOn(0)&&!yLedOn(1)},
   {t:'A=1, B=1 yap (1 + 1 = 10₂ = 2): L0 (SUM) söner, L1 (CARRY) yanar; Hex 2 gösterir.',act(){Y16.sw[0]=1;Y16.sw[1]=1;VER++;},check:()=>Y16.sw[0]===1&&Y16.sw[1]===1&&!yLedOn(0)&&yLedOn(1)},
   {t:'Breadboarddaki iki entegrenin arasına dokunup sağdaki Datasheet kartından iç kapıların ve bacak gerilimlerinin değişimini incele.'}
  ]},
 {tab:'17 D Flip-Flop (7474)',cat:'dig',schem:SCHEM_DFF,title:'74LS74 İkili D Flip-Flop · Kenar Tetikleme ve ÷2 Bölme',
  intro:'74LS74 yükselen saat kenarında (↑) D girişini Q çıkışına aktaran iki D Flip-Flop içerir. ~PRE ve ~CLR aktif-düşük (0 iken anında etkili) asenkron uçlardır. Devrede FF-1 Y-0016 PULSE+ düğmesiyle sürülürken, FF-2 (~2Q → 2D) 1Q yükseldikçe terslenerek 2ye bölme yapar.',
  setup(){
    Y16.show=true;Y16.on=true;Y16.sw[0]=0;Y16.sw[1]=1;Y16.sw[2]=1;
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.ic=part('ic7474','f20');wire('a20','TP20','#e63946');wire('j26','BN26','#111');
    wire('Y:A','j21','#1d4ed8');wire('Y:B','j23','#2a9d3a');wire('Y:C','j20','#8338ec');
    wire('Y:PLSP','j22','#f4a300');wire('j24','Y:L0','#e63946');wire('j25','Y:L1','#64748b');
    wire('a24','TP24','#e63946');wire('a21','TP21','#e63946');wire('d22','d26','#1d4ed8');wire('e23','f24','#e63946');wire('c25','Y:L2','#2a9d3a');
  },
  steps:[
   {t:'FF-1de B (~PRE)=1, C (~CLR)=1 (normal çalışma). Şimdi A (1D) anahtarını 1 yap: kenar tetiklemeli olduğu için saat palsi gelmeden L0 (1Q) değişmez!',act(){Y16.sw[0]=1;VER++;},check:()=>Y16.sw[0]===1&&!yLedOn(0)},
   {t:'Y-0016daki kırmızı PULSE düğmesine bas (↑ kenar): D=1 içeri alınır, L0 (1Q) yanar, L1 (~1Q) söner. Aynı anda 1Q yükseldiği için FF-2 de tetiklenip L2yi (2Q) yakar.',act(){Y16.sw[0]=1;Y16.pulse=1;setTimeout(()=>{Y16.pulse=0;VER++;},220);},check:()=>Y16.sw[0]===1&&icOut(X.ic,5)===1&&yLedOn(0)},
   {t:'Şimdi A (1D)=0 yap ve PULSE düğmesine tekrar bas: L0 sıfırlanır (1Q=0), ancak FF-2 (L2) yalnızca yükselen kenarda değiştiği için önceki değerini saklar.',act(){Y16.sw[0]=0;Y16.pulse=1;setTimeout(()=>{Y16.pulse=0;VER++;},220);},check:()=>Y16.sw[0]===0&&icOut(X.ic,5)===0&&!yLedOn(0)},
   {t:'Asenkron girişler: saat palsi vermeden B (~1PRE) anahtarını 0 yap; 1Q (L0) anında 1 olur. B=1 yapıp C (~1CLR)=0 yaparsan 1Q anında 0lanır.',act(){Y16.sw[1]=0;Y16.sw[2]=1;VER++;},check:()=>Y16.sw[1]===0&&icOut(X.ic,5)===1}
  ]},
 {tab:'18 4-Bit sayıcı (7493)',cat:'dig',schem:SCHEM_C7493,title:'74LS93 ile 4-Bit İkili (0–15) ve BCD (0–9) Sayıcı',
  intro:'74LS93 ÷2 (CKA→QA) ve ÷8 (CKB→QB,QC,QD) bölümlerinden oluşur. DİKKAT: Besleme uçları köşede değil ortadadır — Pin 5 = VCC (+5V), Pin 10 = GND! Normal sayma için R0(1) ve R0(2) sıfırlanır (GND); R0(1)·R0(2)=1 olduğunda sayıcı anında 0000a döner.',
  setup(){
    Y16.show=true;Y16.on=true;Y16.freq=2;
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.ic=part('ic7493','f22');wire('j26','BP26','#e63946');wire('a26','TN26','#111');
    wire('e24','f22','#f4a300');wire('Y:CLK','c22','#1d4ed8');
    X.wr1=wire('j23','BN23','#111');X.wr2=wire('j24','BN24','#111');
    wire('d24','Y:L0','#e63946');wire('c24','Y:H1A','#e63946');
    wire('d27','Y:L1','#2a9d3a');wire('c27','Y:H1B','#2a9d3a');
    wire('d28','Y:L2','#1d4ed8');wire('c28','Y:H1C','#1d4ed8');
    wire('d25','Y:L3','#8338ec');wire('c25','Y:H1D','#8338ec');
  },
  steps:[
   {t:'74LS93ün ortadaki besleme bacaklarını (Pin 5=+5V, Pin 10=GND) sağdaki Datasheetten kontrol et. QA (Pin 12) → CKB (Pin 1) bağlanarak 4-bit (0–15) sayıcı kuruldu; OSC (2 Hz) saatiyle L0–L3 ve Hex 0–F arası sayıyor.'},
   {t:'Y-0016daki frekans kutusuna tıklayarak OSC hızını 5 Hz veya 10 Hze çıkarıp daha hızlı sayımı gözle.',act(){Y16.freq=10;needBuild=true;VER++;},check:()=>Y16.freq>=5},
   {t:'Mod-10 (BCD) sayıcı yap: 10 = 1010₂ (QD=1 ve QB=1) olunca sıfırlamak için R0(1) ve R0(2) toprak kablolarını sök; QB (Pin 9) → R0(1) ve QD (Pin 11) → R0(2) bağla. Hex 9dan sonra 0a döner!',act(){if(X.wr1)delEl(X.wr1);if(X.wr2)delEl(X.wr2);X.wr1=wire('b27','i23','#f4a300');X.wr2=wire('b25','i24','#8338ec');needBuild=true;VER++;},check:()=>{const qbn=MODEL.node('T26'),qdn=MODEL.node('T24'),r1=MODEL.node('B22'),r2=MODEL.node('B23');return ((qbn===r1&&qdn===r2)||(qbn===r2&&qdn===r1))&&r1!==0&&r2!==0;}},
   {t:'Yorum: Aynı yöntemle Mod-6 (0–5) sayıcı kurmak istesen 6 = 0110₂ için R0(1) ve R0(2) uçlarını hangi iki çıkışa (QC ve QB) bağlardın?'}
  ]},
 {tab:'19 7-Segment sayıcı (93+48)',cat:'dig',schem:SCHEM_SEG7,title:'74LS93 + 74LS48 + 5161AS ile Tam 7-Segment Sayıcı',
  intro:'Üç entegrenin bir arada çalıştığı tam breadboard projesi: 74LS93 0–9 arası BCD sayar → 74LS48 kod çözücü BCD sayıyı a–g segment sinyallerine çevirir → ortak katotlu 5161AS 7-segment göstergede rakam yanar.',
  setup(){
    Y16.show=true;Y16.on=true;Y16.freq=2;
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.c93=part('ic7493','f8');wire('j12','BP12','#e63946');wire('a12','TN12','#111');
    wire('e10','f8','#f4a300');wire('Y:CLK','c8','#1d4ed8');
    wire('b13','i9','#2a9d3a');wire('b11','i10','#8338ec');
    X.d48=part('ic7448','f22');wire('a22','TP22','#e63946');wire('j29','BN29','#111');
    wire('d10','g28','#e63946');wire('c13','g22','#2a9d3a');wire('c14','g23','#1d4ed8');wire('c11','g27','#8338ec');
    X.seg=part('seg7','f38');wire('j40','BN40','#111');
    wire('d25','d41','#e63946');wire('c26','c42','#f4a300');wire('b27','g41','#2a9d3a');wire('c28','h39','#1d4ed8');wire('b29','i38','#8338ec');wire('b23','b39','#e63946');wire('c24','c38','#2a9d3a');
    X.lt=null;
  },
  steps:[
   {t:'Soldan sağa: 74LS93 (sütun 8–14, BCD mod-10) → 74LS48 (sütun 22–29, BCD→7Seg) → 5161AS 7-segment (sütun 38–42, Pin 3 COM=GND). Breadboard üzerindeki 7-segmentin 0–9 saydığını izle!'},
   {t:'Sağdaki Datasheet kartında 74LS48 sekmesini seçip imleci a–g çıkış bacaklarının üzerine getir; canlı gerilimleri ve doğruluk tablosunu incele.',act(){SEL=X.d48;ICSEL=X.d48.id;renderICCard();renderProps();},check:()=>(activeICTarget()||{}).type==='ic7448'},
   {t:'Lamba Testi (~LT): 74LS48in Pin 3 (~LT, 24. sütun alt) ucunu GNDye bağla. Aktif-düşük ~LT=0 olduğu için sayıcıdan bağımsız olarak tüm 7 segment (8 rakamı) yanar.',act(){if(!X.lt)X.lt=wire('j24','BN24','#111');needBuild=true;VER++;},check:()=>{const segs=(X.seg&&X.seg.st&&X.seg.st.segs)||{};return 'abcdefg'.split('').every(k=>segs[k]&&(segs[k].ia||0)>0.002);}},
   {t:'Lamba testi kablosunu sök (kabloyu seçip Del tuşuna bas): gösterge yeniden 0–9 sayımına döner.',act(){if(X.lt){delEl(X.lt);X.lt=null;}needBuild=true;VER++;},check:()=>!X.lt}
  ]},
 {tab:'20 NE555 Lehim & Arıza',cat:'dig',y16:false,schem:SCHEM_555,
  title:'NE555 ile ≈1 Hz Yanıp Sönen LED · Lehim Kontrolü ve Arıza Bulma',
  intro:'Delikli plakette ilk lehim dersi için kurulan klasik 5 V NE555 kararsız (astable) osilatör devresi (<a href="NE555_Lehimleme_Deney_Foyu.html" target="_blank"><b>NE555_Lehimleme_Deney_Foyu.html</b></a> ile birebir eşleşir). <b>C1 = 10 µF</b> kondansatörü <b>R1 + R2 = 78 kΩ</b> üzerinden 3.33 V (2/3 V<sub>CC</sub>) eşiğine kadar şarj olur (LED yanık ≈ 0.54 s), Pin 7 üzerinden <b>R2 = 68 kΩ</b> ile 1.67 V (1/3 V<sub>CC</sub>) eşiğine kadar boşalır (LED sönük ≈ 0.47 s); toplam çevrim <b>≈ 1.01 saniyedir</b>. Klasik bipolar NE555\'te Darlington çıkış katı nedeniyle Pin 3 HIGH gerilimi 5 V beslemede ≈ 3.6 V ölçülür. Bu deneyde önce <b>enerji vermeden</b> multimetreyle lehim süreklilik/kısa devre kontrollerini yapacak, ardından 1 Hz çalışmayı, osiloskop eğrilerini, <b>22 µF</b> değişimini ve <b>3 gerçek atölye arızasını</b> bizzat bulup onaracaksın.',
  setup(){
    build555Circuit(false);
  },
  steps:[
   {t:'<b>Föy §6A · Besleme öncesi lehim kontrolü 1 (Pin 2–6 köprüsü).</b> Dikkat: 5 V DC kaynağın kırmızı (+) ucu henüz takılı değil! Lehimden sonra enerji vermeden önce multimetreyi <b>Süreklilik (🔊)</b> konumuna al (kadran <code>Ω</code> → mavi <code>SELECT</code> tuşuyla 🔊). Kırmızı probu <b>Pin 2</b> (21. sütun alt, ör. <code>i21</code>), siyah probu <b>Pin 6</b> (22. sütun üst, ör. <code>d22</code>) deliğine tak: <b>bip sesi ve &lt; 2 Ω</b> ile zamanlama köprüsünün birleştiğini doğrula.',
    act(){build555Circuit(false);MM.setDial(4);MM.S.sel=1;MM.S.jack='vo';clip('mmR','i21');clip('mmB','d22');preRun555(0.25);},
    check:()=>{const a=netOf(CLIPS.mmR.h),b=netOf(CLIPS.mmB.h),S=new Set(['B20','T21','T16']);return X.dcs&&!X.dcs.pins[0].h&&MM.mtype()==='CONT'&&a&&b&&a!==b&&S.has(a)&&S.has(b)&&lastMeter&&lastMeter.beep;}},
   {t:'<b>Föy §6A · Besleme öncesi lehim kontrolü 2 (+5 V – GND kısa devre testi).</b> Multimetre hâlâ <b>Süreklilik (🔊)</b> konumundayken kırmızı probu üst <b>+ rayına</b> (<code>TP15</code>), siyah probu üst <b>– rayına</b> (<code>TN15</code>) değdir. Komşu pedler arasında istenmeyen lehim köprüsü olmadığı için <b>bip ÖTMEMELİDİR</b>.',
    act(){if(X.dcs)X.dcs.pins[0].h=null;MM.setDial(4);MM.S.sel=1;clip('mmR','TP15');clip('mmB','TN15');preRun555(0.25);},
    check:()=>{const a=netOf(CLIPS.mmR.h),b=netOf(CLIPS.mmB.h),P=x=>x==='RT+'||x==='RB+',G=x=>x==='RT-'||x==='RB-';return X.dcs&&!X.dcs.pins[0].h&&(MM.mtype()==='CONT'||MM.mtype()==='R')&&((P(a)&&G(b))||(P(b)&&G(a)))&&lastMeter&&!lastMeter.beep;}},
   {t:'<b>Enerji ver ve ≈1 Hz yanıp sönmeyi gözle.</b> Ön kontroller geçti! Multimetre problarını park et (veya <code>V⎓</code> konumuna al) ve 5 V DC güç kaynağının boşta duran kırmızı (+) fişini üst <b>+ rayına</b> (<code>TP3</code>) tak. LED yaklaşık <b>saniyede bir</b> yanıp sönmeye başlar; sağdaki <b>NE555 Datasheet</b> kartından bacak gerilimlerinin canlı değişimini izle.',
    act(){build555Circuit(true);clip('mmR');clip('mmB');MM.setDial(2);preRun555(1.6);X.seenHi=true;X.seenLo=true;},
    check:()=>{const ia=(X.led&&X.led.st.ia)||0;if(ia>0.002)X.seenHi=true;if(X.ic&&X.ic.st.powered&&ia<0.0003)X.seenLo=true;return !!(X.ic&&X.ic.st.powered&&X.seenHi&&X.seenLo);}},
   {t:'<b>Multimetreyle Pin 3 çıkış frekansını ölç.</b> Multimetreyi <b>Hz</b> kademesine al; kırmızı probu <b>Pin 3 (OUT)</b> ucuna (<code>i22</code>), siyah probu <b>GND</b> rayına (<code>BN22</code>) bağla. Teorik değer <code>f = 1.44 / ((10k + 2·68k)·10µF) ≈ 0.99 Hz</code> okunur.',
    act(){if(!X.dcs||!X.dcs.pins[0].h)build555Circuit(true);MM.setDial(6);MM.S.sel=0;clip('mmR','i22');clip('mmB','BN22');preRun555(5.2);},
    check:()=>MM.mtype()==='HZ'&&inR(mval(),0.80,1.20)},
   {t:'<b>Föy §2 · Osiloskopta kare dalga ve C1 şarj–boşalma eğrisi.</b> Osiloskop <b>CH1</b> ucunu <b>Pin 3</b> çıkışına (<code>h22</code>), <b>CH2</b> ucunu <b>C1+ / Pin 2–6</b> zamanlama düğümüne (<code>a17</code>), toprak klipslerini – rayına (<code>BN18</code>, <code>TN16</code>) tak; CH2\'yi aç ve zaman tabanını <code>200 ms/div</code> yap. Aynı ekranda CH1\'de <b>≈ 3.6 V kare dalgayı</b> (bipolar Darlington düşümü), CH2\'de <b>1.67 V ile 3.33 V</b> arasında gidip gelen kondansatör eğrisini gözle!',
    act(){build555Circuit(true);setup555Scope(0.2);preRun555(3.2);},
    check:()=>Scope.S.ch[0].on&&Scope.S.ch[1].on&&inR(sM(0,'period'),0.85,1.20)&&inR(sM(1,'vmin'),1.45,1.90)&&inR(sM(1,'vmax'),3.10,3.55)},
   {t:'<b>Föy §6B · Tahmin ve deney: 10 µF yerine 22 µF tak!</b> Önce tahmin et: <code>C1</code> kondansatörünü 10 µF yerine <b>22 µF</b> yaparsan bir yanıp-sönme çevrimi kaç saniye sürer? Şimdi <code>C1</code> kondansatörüne (17–18 üst) tıklayıp değerini <b>22 μF</b> seç (osiloskop zaman tabanını <code>500 ms/div</code> yap). Çevrim yaklaşık <b>2.23 saniyeye</b> (<code>≈ 0.45 Hz</code>) çıkar!',
    act(){if(!X.c1||!X.dcs||!X.dcs.pins[0].h)build555Circuit(true);X.c1.props.C=22e-6;setup555Scope(0.5);preRun555(6.6);},
    check:()=>X.c1&&X.c1.props.C>=20e-6&&inR(sM(0,'period'),1.90,2.60)},
   {t:'<b>Föy §7 · Arıza Bulma Tatbikatı 1 (Teşhis: LED hiç yanmıyor).</b> "▶ Göster"e basarak 1. atölye lehim arızasını yükle: mor <b>Pin 4 (~RESET)</b> köprüsü kopmuş ve Pin 4 lehim yüzünde GND hattına değmiş! Multimetre <code>V⎓</code> ile Pin 4 (<code>i23</code>) gerilimini ölçtüğünde +5 V yerine <b>0 V (&lt; 0.7 V)</b> görürsün; aktif-düşük RESET ucu entegreyi kilitleyip LED\'i karanlıkta bırakır.',
    act(){build555Circuit(true);if(X.wRst){delEl(X.wRst);X.wRst=null;}X.wFault1=wire('h23','BN23','#64748b');MM.setDial(2);clip('mmR','i23');clip('mmB','BN22');preRun555(0.5);X.f1Loaded=true;},
    check:()=>X.f1Loaded&&MM.mtype()==='VDC'&&inR(mval(),-0.1,0.7)},
   {t:'<b>Arıza 1 Onarımı.</b> Pin 4\'teki hatalı lehim köprüsünü (<code>h23–BN23</code> gri kablo) seçip <code>Del</code> ile sil ve <b>Pin 4</b> (<code>j23</code>) ile <b>+5 V rayı</b> (<code>BP23</code>) arasına mor üst köprüyü bağla. Pin 4 yeniden <b>5.0 V</b> olduğu anda kilit kalkar ve LED 1 Hz yanıp sönmeye döner!',
    act(){if(X.wFault1){delEl(X.wFault1);X.wFault1=null;}if(!X.wRst||!ELS.includes(X.wRst))X.wRst=wire('j23','BP23','#8338ec');MM.setDial(2);clip('mmR','i23');clip('mmB','BN22');preRun555(1.5);},
    check:()=>{const n4=MODEL.node('B22'),nv=MODEL.node('RB+')||MODEL.node('RT+');return n4&&nv&&n4===nv&&inR(mval(),4.7,5.2);}},
   {t:'<b>Föy §7 · Arıza Bulma Tatbikatı 2 (Teşhis: LED sürekli yanık kalıyor!).</b> "▶ Göster"e basarak 2. lehim arızasını yükle: <code>C1+</code> ile <b>Pin 6 (THRES, 22 üst)</b> arasındaki mavi lehim yolu kopuk! LED hiç sönmez; çünkü C1 kondansatörü 3.33 V eşiğini aşıp <b>≈ 4.8–5.0 V\'a kadar dolar</b> ama Pin 6 bağlantısı kopuk olduğu için NE555 deşarja geçemez. Multimetreyle <code>C1+</code> (<code>a17</code>) üzerinde &gt; 4.3 V çakılı kaldığını doğrula.',
    act(){build555Circuit(true);if(X.wP6){delEl(X.wP6);X.wP6=null;}MM.setDial(2);clip('mmR','a17');clip('mmB','TN16');preRun555(3.2);X.f2Loaded=true;},
    check:()=>X.f2Loaded&&MM.mtype()==='VDC'&&inR(mval(),4.2,5.2)&&(X.led&&X.led.st.ia>0.002)},
   {t:'<b>Arıza 2 Onarımı.</b> Eksik lehim köprüsünü tamamla: <b>17. sütun üst</b> (<code>b17</code>, C1+ düğümü) ile <b>22. sütun üst</b> (<code>b22</code>, Pin 6 THRES) arasına kablo çek. Bağlantı kurulur kurulmaz Pin 6 yüksek gerilimi algılar, C1 1.67 V–3.33 V aralığına iner ve LED yeniden yanıp söner!',
    act(){if(!X.wP6||!ELS.includes(X.wP6))X.wP6=wire('b17','b22','#1d4ed8');setup555Scope(0.2);preRun555(3.0);},
    check:()=>{const n17=MODEL.node('T16'),n22=MODEL.node('T21');return n17&&n22&&n17===n22&&X.ic&&X.ic.st.powered;}},
   {t:'<b>Föy §7 · Arıza Bulma Tatbikatı 3 (Teşhis: Osilatör çalışıyor ama LED karanlık!).</b> "▶ Göster"e basarak 3. montaj arızasını yükle: osiloskopta Pin 3 (CH1) kusursuz kare dalga üretiyor ve C1 (CH2) 1.67–3.33 V salınıyor ama <b>LED ters lehimlenmiş</b> (anot GND tarafında, katot R3 tarafında)!',
    act(){build555Circuit(true);if(X.led){delEl(X.led);X.led=part('led','h27',{rot:2});}setup555Scope(0.2);preRun555(2.6);X.f3Loaded=true;},
    check:()=>{if(!X.f3Loaded||!X.led)return false;const h=pinHoles(X.led);return netOf(h[0])==='B26'&&netOf(h[1])==='B25'&&inR(sM(0,'period'),0.85,1.20);}},
   {t:'<b>Arıza 3 Onarımı.</b> Ters takılan LED\'i seç, <b>Döndür (R)</b> ile 180° çevirip <b>anodunu 26. sütun alta</b> (<code>h26</code>, R3 çıkışı), <b>katodunu 27. sütun alta</b> (<code>h27</code>, GND) yerleştir. Polarite düzeldiği anda LED 1 Hz ritmiyle parlamaya başlar!',
    act(){if(X.led){delEl(X.led);X.led=part('led','h26');}setup555Scope(0.2);preRun555(2.6);},
    check:()=>{if(!X.led||!X.ic||!X.ic.st.powered)return false;const h=pinHoles(X.led);return netOf(h[0])==='B25'&&netOf(h[1])==='B26'&&inR(sM(0,'period'),0.85,1.20);}}
  ]},
 {tab:'21 SR mandal (74279/7400)',cat:'dig',schem:SCHEM_SR,title:'S̄-R̄ Mandal: 74LS279 Entegresi ve NAND Kapılarıyla Kurulum',
  intro:'Mandal (latch) saat girişi olmayan 1 bitlik bellektir. 74LS279 içinde hazır dört S̄-R̄ mandal vardır; girişler aktif-düşüktür: S̄=0 kurar (Q=1), R̄=0 sıfırlar (Q=0), ikisi de 1 iken son değer saklanır. Aynı devre iki NAND kapısının çapraz bağlanmasıyla da kurulur (sağdaki 74LS00). Solda 74LS279 (A=S̄, B=R̄, L0=Q), sağda NAND mandal (C=S̄, D=R̄, L1=Q, L2=Q̄).',
  setup(){
    Y16.show=true;Y16.on=true;Object.assign(Y16.sw,[1,1,1,0,0,0,0,0]);
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.ic=part('ic74279','f10');wire('a10','TP10','#e63946');wire('j17','BN17','#111');wire('j12','BP12','#e63946');
    wire('Y:A','i11','#f4a300');wire('Y:B','i10','#1d4ed8');wire('i13','Y:L0','#2a9d3a');
    X.nd=part('ic7400','f30');wire('a30','TP30','#e63946');wire('j36','BN36','#111');
    wire('g32','g33','#8338ec');wire('h35','h31','#8338ec');
    wire('Y:C','i30','#f4a300');wire('Y:D','i34','#1d4ed8');wire('j32','Y:L1','#2a9d3a');wire('j35','Y:L2','#e63946');
  },
  steps:[
   {t:'74LS279: A (S̄) ve B (R̄) şu an 1 → mandal eski değeri (0) saklıyor, L0 sönük. A anahtarını 0 yap: S̄ aktif olur, Q=1 ve L0 yanar (KUR).',act(){Y16.sw[0]=0;VER++;},check:()=>Y16.sw[0]===0&&yLedOn(0)},
   {t:'A\'yı yeniden 1 yap: giriş kalktığı hâlde L0 yanık kalır. Mandal bilgiyi hatırlıyor (SAKLA).',act(){Y16.sw[0]=1;VER++;},check:()=>Y16.sw[0]===1&&yLedOn(0)},
   {t:'B (R̄) anahtarını 0 yap: Q=0 olur, L0 söner (SIFIRLA). Sonra B\'yi 1 yap: L0 sönük kalır.',act(){Y16.sw[1]=0;VER++;setTimeout(()=>{Y16.sw[1]=1;VER++;},500);},check:()=>!yLedOn(0)&&Y16.sw[0]===1},
   {t:'Şimdi sağdaki NAND mandal: D (R̄)=1 yap. C (S̄)=1, D=1 → saklama durumu; L1 (Q) sönük, L2 (Q̄) yanık. C\'yi 0 yap: Q=1, Q̄=0 (L1 yanar, L2 söner).',act(){Y16.sw[3]=1;Y16.sw[2]=0;VER++;},check:()=>Y16.sw[3]===1&&yLedOn(1)&&!yLedOn(2)},
   {t:'C\'yi 1 yap (değer saklanır), sonra D\'yi 0 yap: Q=0, Q̄=1. Çapraz bağlı iki NAND, 74LS279\'daki mandalın aynısıdır.',act(){Y16.sw[2]=1;Y16.sw[3]=0;VER++;},check:()=>Y16.sw[2]===1&&Y16.sw[3]===0&&!yLedOn(1)&&yLedOn(2)},
   {t:'Yasak durum: C=0 ve D=0 yap. Q ve Q̄ ikisi birden 1 olur (L1 ve L2 yanar); Q̄ artık Q\'nun tersi değildir. İki giriş aynı anda 1\'e dönerse sonucun ne olacağı belirsizdir; bu yüzden S̄=R̄=0 kullanılmaz.',act(){Y16.sw[2]=0;Y16.sw[3]=0;VER++;},check:()=>yLedOn(1)&&yLedOn(2)}
  ]},
 {tab:'22 D mandal (7475)',cat:'dig',schem:SCHEM_DL,title:'74LS75 D Mandal: Seviye Tetikleme ve 74LS74 ile Farkı',
  intro:'D mandalda (74LS75) yetki girişi C=1 iken çıkış girişi anında izler (geçirgen); C=0 olduğu anda son değer saklanır. 74LS74 D flip-flop ise yalnızca saatin yükselen kenarında veri alır. Devrede A=1D (ve 74LS74 1D), B=2D, C=yetki (1-2C); L0=1Q, L1=2Q (mandal), L2=74LS74 1Q, saat PULSE düğmesi. DİKKAT: 74LS75\'te Pin 5 = VCC, Pin 12 = GND.',
  setup(){
    Y16.show=true;Y16.on=true;Object.assign(Y16.sw,[0,0,1,0,0,0,0,0]);
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.ic=part('ic7475','f12');wire('j16','BP16','#e63946');wire('a16','TN16','#111');
    wire('Y:A','i13','#f4a300');wire('Y:B','i14','#1d4ed8');wire('Y:C','d15','#8338ec');
    wire('b12','Y:L0','#2a9d3a');wire('b13','Y:L1','#2a9d3a');
    X.ff=part('ic7474','f30');wire('a30','TP30','#e63946');wire('j36','BN36','#111');wire('j30','BP30','#e63946');wire('j33','BP33','#e63946');
    wire('h13','h31','#f4a300');wire('Y:PLSP','i32','#1d4ed8');wire('i34','Y:L2','#e63946');
  },
  steps:[
   {t:'C (yetki)=1: 74LS75 geçirgen. A anahtarını 1 yap: L0 hemen yanar (Q=D). Saat palsi gelmediği için 74LS74\'ün L2 LED\'i değişmez.',act(){Y16.sw[0]=1;VER++;},check:()=>Y16.sw[0]===1&&yLedOn(0)&&!yLedOn(2)},
   {t:'A\'yı 0 yap: L0 hemen söner. C=1 olduğu sürece mandal çıkışı girişi takip eder.',act(){Y16.sw[0]=0;VER++;},check:()=>Y16.sw[0]===0&&!yLedOn(0)},
   {t:'C\'yi 0 yap (SAKLA). Şimdi A\'yı 1 yap: L0 değişmez, mandal kilitli.',act(){Y16.sw[2]=0;Y16.sw[0]=1;VER++;},check:()=>Y16.sw[2]===0&&Y16.sw[0]===1&&!yLedOn(0)},
   {t:'C\'yi tekrar 1 yap: mandal açılır ve L0 o anki A değerini (1) gösterir.',act(){Y16.sw[2]=1;VER++;},check:()=>Y16.sw[2]===1&&yLedOn(0)},
   {t:'Kenar tetikleme: PULSE düğmesine bas. 74LS74 yükselen kenarda A=1\'i alır ve L2 yanar. Düğmeyi basılı tutup A\'yı değiştirsen de L2 bir sonraki kenara kadar değişmez.',act(){Y16.pulse=1;VER++;setTimeout(()=>{Y16.pulse=0;VER++;},220);},check:()=>yLedOn(2)},
   {t:'İki bit birlikte: B=1 yap (L1 yanar), sonra C=0 yapıp A ve B\'yi değiştir. L0 ve L1 birlikte saklanır; 74LS75 böylece 4 bitlik bir tutucu (kayıtçı) olarak kullanılır.',act(){Y16.sw[1]=1;VER++;},check:()=>Y16.sw[1]===1&&yLedOn(1)}
  ]},
 {tab:'23 JK 3-bit asenkron',cat:'dig',schem:SCHEM_A3,title:'J-K Flip-Floplarla 3-Bit Asenkron (Dalgalı) Yukarı / Aşağı Sayıcı',
  intro:'İki adet 74LS76 (düşen kenar tetiklemeli J-K) kullanılır. J=K=1 olduğundan her FF saatinin düşen kenarında terslenir (toggle). FF0 osilatörden saat alır; her FF\'nin saati bir öncekinin Q çıkışından gelir. Q, 1→0 düşerken sonraki FF terslenir: yukarı sayma (0→7). Saat Q̄\'dan alınırsa aşağı sayar. A anahtarı tüm CLR̄ uçlarına bağlıdır (A=0: sıfırla). DİKKAT: 74LS76\'da Pin 5 = VCC, Pin 13 = GND.',
  setup(){
    Y16.show=true;Y16.on=true;Y16.freq=2;Object.assign(Y16.sw,[1,0,0,0,0,0,0,0]);
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.a=part('ic7476','f10');wire('j14','BP14','#e63946');wire('a13','TN13','#111');
    X.b=part('ic7476','f24');wire('j28','BP28','#e63946');wire('a27','TN27','#111');
    wire('j13','BP13','#e63946');wire('a10','TP10','#e63946');wire('a14','TP14','#e63946');wire('a17','TP17','#e63946');wire('j27','BP27','#e63946');wire('a24','TP24','#e63946');
    wire('Y:A','i12','#f4a300');wire('h12','h17','#f4a300');wire('g17','g26','#f4a300');
    wire('Y:CLK','i10','#1d4ed8');
    X.r1=wire('b11','i15','#8338ec');X.r2=wire('b15','i24','#8338ec');
    wire('c11','Y:L0','#2a9d3a');wire('c15','Y:L1','#2a9d3a');wire('c25','Y:L2','#2a9d3a');
  },
  steps:[
   {t:'Sol 74LS76 = FF0 ve FF1, sağdaki 74LS76\'nın ilk yarısı = FF2. OSC (2 Hz) ile L0 (Q0), L1 (Q1), L2 (Q2) ikilik olarak 0→7 sayar. L0 her saatte, L1 her 2 saatte, L2 her 4 saatte değişir (frekans bölme: f/2, f/4, f/8).'},
   {t:'A (CLR̄) anahtarını 0 yap: üç FF anında sıfırlanır, LED\'ler söner ve saat gelse de sayma durur.',act(){Y16.sw[0]=0;VER++;},check:()=>Y16.sw[0]===0&&!yLedOn(0)&&!yLedOn(1)&&!yLedOn(2)},
   {t:'A\'yı 1 yap: sayıcı 000\'dan yeniden saymaya başlar.',act(){Y16.sw[0]=1;VER++;},check:()=>Y16.sw[0]===1},
   {t:'Aşağı sayıcıya çevir: FF1 ve FF2\'nin saat kablolarını Q yerine Q̄ çıkışlarından al (Q̄0 → CLK1, Q̄1 → CLK2). Sayıcı 7→0 yönünde saymaya başlar.',act(){if(X.r1)delEl(X.r1);if(X.r2)delEl(X.r2);X.r1=wire('b12','i15','#e63946');X.r2=wire('b16','i24','#e63946');needBuild=true;VER++;},check:()=>!!(X.r1&&X.r1.pins[0].h&&X.r1.pins[0].h[0]===11)},
   {t:'Yorum: Asenkron sayıcıda her FF bir öncekini bekler; 3 FF\'lik gecikme birikir (dalgalı sayıcı). Bit sayısı arttıkça bu gecikme, yüksek frekansta ara (yanlış) sayılar görülmesine yol açar. Çözüm: 25. deneydeki senkron sayıcı.'}
  ]},
 {tab:'24 JK 4-bit asenkron',cat:'dig',schem:SCHEM_A4,title:'J-K Flip-Floplarla 4-Bit Asenkron Sayıcı (0–15)',
  intro:'İki 74LS76 içindeki dört J-K FF ardışık bağlanır: FF0 saati OSC\'den, FF1–FF3 saati bir önceki Q\'dan. J=K=1 (toggle). Q0–Q3 hem L0–L3\'e hem Hex göstergenin A1–D1 girişlerine bağlıdır; gösterge 0–F sayar. A anahtarı CLR̄ (A=0: sıfırla).',
  setup(){
    Y16.show=true;Y16.on=true;Y16.freq=2;Object.assign(Y16.sw,[1,0,0,0,0,0,0,0]);
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.a=part('ic7476','f10');wire('j14','BP14','#e63946');wire('a13','TN13','#111');
    X.b=part('ic7476','f24');wire('j28','BP28','#e63946');wire('a27','TN27','#111');
    wire('j13','BP13','#e63946');wire('a10','TP10','#e63946');wire('a14','TP14','#e63946');wire('a17','TP17','#e63946');
    wire('j27','BP27','#e63946');wire('a24','TP24','#e63946');wire('a28','TP28','#e63946');wire('a31','TP31','#e63946');
    wire('Y:A','i12','#f4a300');wire('h12','h17','#f4a300');wire('g17','g26','#f4a300');wire('h26','h31','#f4a300');
    wire('Y:CLK','i10','#1d4ed8');
    wire('b11','i15','#8338ec');wire('b15','i24','#8338ec');wire('b25','i29','#8338ec');
    wire('c11','Y:L0','#2a9d3a');wire('c15','Y:L1','#2a9d3a');wire('c25','Y:L2','#2a9d3a');wire('c29','Y:L3','#2a9d3a');
    wire('d11','Y:H1A','#64748b');wire('d15','Y:H1B','#64748b');wire('d25','Y:H1C','#64748b');wire('d29','Y:H1D','#64748b');
  },
  steps:[
   {t:'Hex gösterge ve L0–L3 birlikte 0, 1, 2 … F sayar; F\'den (1111) sonra 0\'a döner (mod-16). Q3 frekansı saatin 1/16\'sıdır.'},
   {t:'Saati hızlandır: Y-0016 frekans kutusundan OSC\'yi 10 Hz yap.',act(){Y16.freq=10;needBuild=true;VER++;},check:()=>Y16.freq>=5},
   {t:'A (CLR̄)=0 yap: sayıcı 0\'da kalır. Sonra A=1 yap, sayma yeniden başlar.',act(){Y16.sw[0]=0;VER++;setTimeout(()=>{Y16.sw[0]=1;VER++;},800);},check:()=>Y16.sw[0]===1},
   {t:'Yorum: Sağdaki Datasheet kartında 74LS76 bacaklarının canlı değerlerine bak. FF1\'in saat girişi (Pin 6) ile FF0\'ın Q çıkışının (Pin 15) aynı olduğunu gör: dalgalı sayıcının zinciri budur.'}
  ]},
 {tab:'25 JK 3-bit senkron',cat:'dig',schem:SCHEM_S3,title:'J-K Flip-Floplarla 3-Bit Senkron Sayıcı',
  intro:'Senkron sayıcıda tüm FF\'ler aynı saati alır, hepsi aynı anda değişir. Hangisinin terslendiğini J-K girişleri belirler: FF0 J=K=1 (her saatte), FF1 J=K=Q0, FF2 J=K=Q0·Q1 (74LS08 AND kapısı). Böylece bir bit, kendinden önceki bütün bitler 1 iken terslenir. A anahtarı CLR̄.',
  setup(){
    Y16.show=true;Y16.on=true;Y16.freq=2;Object.assign(Y16.sw,[1,0,0,0,0,0,0,0]);
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.a=part('ic7476','f6');wire('j10','BP10','#e63946');wire('a9','TN9','#111');
    X.b=part('ic7476','f22');wire('j26','BP26','#e63946');wire('a25','TN25','#111');
    X.g=part('ic7408','f40');wire('a40','TP40','#e63946');wire('j46','BN46','#111');
    wire('j9','BP9','#e63946');wire('a6','TP6','#e63946');
    wire('b7','b10','#8338ec');wire('c10','c13','#8338ec');
    wire('d7','i40','#2a9d3a');wire('d11','i41','#1d4ed8');
    wire('j42','j25','#8338ec');wire('i25','b22','#8338ec');
    wire('Y:CLK','i6','#1d4ed8');wire('h6','h11','#1d4ed8');wire('g11','g22','#1d4ed8');
    wire('Y:A','i8','#f4a300');wire('h8','h13','#f4a300');wire('g13','g24','#f4a300');
    wire('a7','Y:L0','#2a9d3a');wire('a11','Y:L1','#2a9d3a');wire('a23','Y:L2','#2a9d3a');
  },
  steps:[
   {t:'Soldan sağa: 74LS76 (FF0, FF1), 74LS76 (FF2), 74LS08 (AND). Mavi kablolar ortak saat hattıdır: üç FF de aynı düşen kenarda tetiklenir. L0–L2 0→7 sayar.'},
   {t:'FF1\'in J ve K uçları Q0\'a bağlı (mor kablolar): Q0=1 iken FF1 terslenir, Q0=0 iken durur. FF2\'nin J=K girişi ise AND çıkışıdır (Q0·Q1). Sağdaki Datasheet\'te 74LS08 Pin 3\'ün yalnızca 011 durumunda 1 olduğunu izle.',act(){SEL=X.g;ICSEL=X.g.id;renderICCard();renderProps();},check:()=>(activeICTarget()||{}).type==='ic7408'},
   {t:'A (CLR̄)=0 yapıp sayıcıyı sıfırla, ardından A=1 yap.',act(){Y16.sw[0]=0;VER++;setTimeout(()=>{Y16.sw[0]=1;VER++;},800);},check:()=>Y16.sw[0]===1},
   {t:'Yorum: Asenkron sayıcıyla farkı nedir? Burada bütün bitler aynı saat kenarında değişir; dalgalanma gecikmesi birikmez, ara (yanlış) sayılar oluşmaz. Bedeli: ek AND kapıları.'}
  ]},
 {tab:'26 JK 4-bit senkron',cat:'dig',schem:SCHEM_S4,title:'J-K Flip-Floplarla 4-Bit Senkron Sayıcı (0–15)',
  intro:'25. deneydeki senkron sayıcıya dördüncü FF eklenir: FF3 J=K=Q0·Q1·Q2. Bunun için 74LS08\'in ikinci kapısı ilk kapının çıkışını (Q0·Q1) Q2 ile çarpar. Dört FF aynı saati alır; Hex gösterge 0–F sayar. A anahtarı CLR̄.',
  setup(){
    Y16.show=true;Y16.on=true;Y16.freq=2;Object.assign(Y16.sw,[1,0,0,0,0,0,0,0]);
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.a=part('ic7476','f6');wire('j10','BP10','#e63946');wire('a9','TN9','#111');
    X.b=part('ic7476','f22');wire('j26','BP26','#e63946');wire('a25','TN25','#111');
    X.g=part('ic7408','f40');wire('a40','TP40','#e63946');wire('j46','BN46','#111');
    wire('j9','BP9','#e63946');wire('a6','TP6','#e63946');
    wire('b7','b10','#8338ec');wire('c10','c13','#8338ec');
    wire('d7','i40','#2a9d3a');wire('d11','i41','#1d4ed8');
    wire('j42','j25','#8338ec');wire('i25','b22','#8338ec');
    wire('g42','g43','#8338ec');wire('d23','i44','#2a9d3a');wire('h45','d29','#8338ec');wire('c29','c26','#8338ec');
    wire('Y:CLK','i6','#1d4ed8');wire('h6','h11','#1d4ed8');wire('g11','g22','#1d4ed8');wire('h22','h27','#1d4ed8');
    wire('Y:A','i8','#f4a300');wire('h8','h13','#f4a300');wire('g13','g24','#f4a300');wire('h24','h29','#f4a300');
    wire('a7','Y:L0','#2a9d3a');wire('a11','Y:L1','#2a9d3a');wire('a23','Y:L2','#2a9d3a');wire('a27','Y:L3','#2a9d3a');
    wire('c7','Y:H1A','#64748b');wire('c11','Y:H1B','#64748b');wire('c23','Y:H1C','#64748b');wire('b27','Y:H1D','#64748b');
  },
  steps:[
   {t:'Hex gösterge 0→F sayar. Her bit, kendinden önceki bütün bitler 1 iken bir sonraki saatte terslenir: 0111 → 1000 geçişinde dört bit aynı anda değişir.'},
   {t:'Saati 10 Hz\'e çıkar ve sayımın düzgün sürdüğünü izle.',act(){Y16.freq=10;needBuild=true;VER++;},check:()=>Y16.freq>=5},
   {t:'A (CLR̄)=0 yapıp sıfırla, sonra A=1 yap.',act(){Y16.sw[0]=0;VER++;setTimeout(()=>{Y16.sw[0]=1;VER++;},800);},check:()=>Y16.sw[0]===1},
   {t:'Yorum: Mod-10 (BCD) senkron sayıcı yapmak için 1001\'den sonra 0000\'a dönülmelidir. Bunun için hangi FF\'lerin J-K girişlerini değiştirmek gerekir? (İpucu: FF1 J = Q0·Q̄3, FF3 J = Q0·Q1·Q2, K3 = Q0.)'}
  ]},
 {tab:'27 SR mandal (NOR 7402)',cat:'dig',schem:SCHEM_SR_NOR,title:'74LS02 (NOR) ile Aktif-HIGH S-R Mandal',
  intro:'Çapraz bağlı iki NOR kapısıyla kurulan S-R mandal aktif-yüksek (HIGH) çalışır: S=1 kurar (Q=1), R=1 sıfırlar (Q=0), S=R=0 iken son değer saklanır, S=R=1 yasak durumdur (Q=Q̄=0). Devrede 74LS02 kullanılmıştır (DİKKAT: çıkışlar soldadır — Pin 1=1Y, Pin 4=2Y). A=S, B=R; L0=Q, L1=Q̄.',
  setup(){
    Y16.show=true;Y16.on=true;Object.assign(Y16.sw,[0,1,0,0,0,0,0,0]);
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.ic=part('ic7402','f20');wire('a20','TP20','#e63946');wire('j26','BN26','#111');
    wire('g20','g24','#8338ec');wire('h23','h22','#8338ec');
    wire('Y:A','i25','#f4a300');wire('Y:B','i21','#1d4ed8');
    wire('j20','Y:L0','#2a9d3a');wire('j23','Y:L1','#e63946');
  },
  steps:[
   {t:'Şu an R (B)=1, S (A)=0: mandal sıfırlanmış durumda (Q=0, Q̄=1 → L0 sönük, L1 yanık). B\'yi 0 yap: S=0, R=0 saklama durumuna geçer, Q=0 korunur.',act(){Y16.sw[1]=0;VER++;},check:()=>Y16.sw[0]===0&&Y16.sw[1]===0&&!yLedOn(0)&&yLedOn(1)},
   {t:'SET (Kur): A (S)=1 yap. Q=1, Q̄=0 olur (L0 yanar, L1 söner).',act(){Y16.sw[0]=1;VER++;},check:()=>Y16.sw[0]===1&&Y16.sw[1]===0&&yLedOn(0)&&!yLedOn(1)},
   {t:'SAKLA: A (S)=0 yap. Giriş 0\'a indiği hâlde L0 yanık kalır; mandal 1 bilgisini saklıyor.',act(){Y16.sw[0]=0;VER++;},check:()=>Y16.sw[0]===0&&Y16.sw[1]===0&&yLedOn(0)&&!yLedOn(1)},
   {t:'RESET (Sıfırla): B (R)=1 yap. Q=0, Q̄=1 olur (L0 söner, L1 yanar).',act(){Y16.sw[1]=1;VER++;},check:()=>Y16.sw[0]===0&&Y16.sw[1]===1&&!yLedOn(0)&&yLedOn(1)},
   {t:'YASAK DURUM: A=1 ve B=1 yap. İki çıkış da 0 olur (L0 ve L1 ikisi de söner). İkisi birden 0\'a çekilirse sonraki durum belirsizleşir.',act(){Y16.sw[0]=1;Y16.sw[1]=1;VER++;},check:()=>Y16.sw[0]===1&&Y16.sw[1]===1&&!yLedOn(0)&&!yLedOn(1)}
  ]},
 {tab:'28 Enable SR mandal (7400)',cat:'dig',schem:SCHEM_SR_EN,title:'74LS00 (4× NAND) ile Enable (Yetki) Girişli S-R Mandal',
  intro:'Tek bir 74LS00 içindeki dört NAND kapısıyla yetki (EN) girişli S-R mandal kurulmuştur. Girişteki iki NAND kapısı S ve R\'yi EN ile kapılar; çıkıştaki iki NAND çapraz bağlı mandaldır. EN=1 iken S=1 kurar, R=1 sıfırlar; EN=0 iken S ve R değişse bile çıkış kilitli kalır. A=S, B=R, C=EN; L0=Q, L1=Q̄.',
  setup(){
    Y16.show=true;Y16.on=true;Object.assign(Y16.sw,[0,1,1,0,0,0,0,0]);
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.ic=part('ic7400','f20');wire('a20','TP20','#e63946');wire('j26','BN26','#111');
    wire('Y:A','i20','#f4a300');wire('Y:B','i23','#1d4ed8');
    wire('Y:C','i21','#8338ec');wire('h21','h24','#8338ec');
    wire('g22','d21','#f4a300');wire('g25','d25','#1d4ed8');
    wire('c23','c24','#8338ec');wire('b26','b22','#8338ec');
    wire('a23','Y:L0','#2a9d3a');wire('a26','Y:L1','#e63946');
  },
  steps:[
   {t:'EN (C)=1 ve R (B)=1 ile mandal sıfırda (Q=0, Q̄=1). Şimdi B=0, A (S)=1 yap: EN=1 olduğundan Q=1 olur (L0 yanar, L1 söner).',act(){Y16.sw[1]=0;Y16.sw[0]=1;VER++;},check:()=>Y16.sw[2]===1&&Y16.sw[0]===1&&yLedOn(0)&&!yLedOn(1)},
   {t:'KİLİTLE (EN=0): C=0 yap, ardından A=0 ve B (R)=1 yap. R=1 olmasına rağmen EN=0 olduğu için L0 yanık kalır!',act(){Y16.sw[2]=0;Y16.sw[0]=0;Y16.sw[1]=1;VER++;},check:()=>Y16.sw[2]===0&&Y16.sw[1]===1&&yLedOn(0)},
   {t:'YETKİYİ AÇ (EN=1): C=1 yap. B (R)=1 hemen etki eder ve çıkış sıfırlanır (Q=0, Q̄=1).',act(){Y16.sw[2]=1;VER++;},check:()=>Y16.sw[2]===1&&Y16.sw[1]===1&&!yLedOn(0)&&yLedOn(1)},
   {t:'SAKLA: B=0 yap (EN=1, S=0, R=0). Çıkış değişmez, Q=0 korunur.',act(){Y16.sw[1]=0;VER++;},check:()=>Y16.sw[2]===1&&Y16.sw[0]===0&&Y16.sw[1]===0&&!yLedOn(0)&&yLedOn(1)},
   {t:'YASAK DURUM: EN=1 iken A=1 ve B=1 yap. Q ve Q̄ ikisi de 1 olur (L0 ve L1 birlikte yanar).',act(){Y16.sw[0]=1;Y16.sw[1]=1;VER++;},check:()=>Y16.sw[2]===1&&Y16.sw[0]===1&&Y16.sw[1]===1&&yLedOn(0)&&yLedOn(1)}
  ]},
 {tab:'29 J-K flip-flop (7476)',cat:'dig',schem:SCHEM_JK,title:'74LS76 J-K Flip-Flop · Düşen Kenar Tetikleme ve Toggle',
  intro:'74LS76 düşen saat kenarında (↓, 1→0 geçişi) tetiklenen ikili J-K flip-floptur. ~PRE ve ~CLR +5 V\'a bağlanarak pasif tutulmuştur. J=0,K=0 tutar; J=0,K=1 sıfırlar; J=1,K=0 kurar; J=1,K=1 her düşen saat kenarında çıkışı tersler (toggle). A=J, B=K, PULSE=CLK; L0=Q, L1=Q̄. DİKKAT: Pin 5=VCC, Pin 13=GND.',
  setup(){
    Y16.show=true;Y16.on=true;Object.assign(Y16.sw,[1,0,0,0,0,0,0,0]);
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.ic=part('ic7476','f20');wire('j24','BP24','#e63946');wire('a23','TN23','#111');
    wire('j21','BP21','#e63946');wire('j22','BP22','#e63946');
    wire('Y:PLSP','i20','#1d4ed8');wire('Y:A','i23','#f4a300');wire('Y:B','c20','#8338ec');
    wire('a21','Y:L0','#2a9d3a');wire('a22','Y:L1','#e63946');
  },
  steps:[
   {t:'SET (J=1, K=0): A=1, B=0 hazır. PULSE düğmesine basıp bırak: düğme bırakılırken oluşan düşen kenarda Q=1 olur (L0 yanar, L1 söner).',act(){Y16.sw[0]=1;Y16.sw[1]=0;Y16.pulse=1;VER++;setTimeout(()=>{Y16.pulse=0;VER++;},220);},check:()=>yLedOn(0)&&!yLedOn(1)},
   {t:'TUT (J=0, K=0): A=0, B=0 yap ve PULSE\'a basıp bırak. Saat geldiği hâlde Q=1 değişmez.',act(){Y16.sw[0]=0;Y16.sw[1]=0;Y16.pulse=1;VER++;setTimeout(()=>{Y16.pulse=0;VER++;},220);},check:()=>Y16.sw[0]===0&&Y16.sw[1]===0&&yLedOn(0)},
   {t:'RESET (J=0, K=1): B=1 yap ve PULSE\'a basıp bırak. Düşen kenarda Q=0 olur (L0 söner, L1 yanar).',act(){Y16.sw[0]=0;Y16.sw[1]=1;Y16.pulse=1;VER++;setTimeout(()=>{Y16.pulse=0;VER++;},220);},check:()=>Y16.sw[1]===1&&!yLedOn(0)&&yLedOn(1)},
   {t:'TOGGLE (J=1, K=1): A=1, B=1 yap ve PULSE\'a basıp bırak: Q terslenir (0→1). Bir kez daha basarsan 1→0 olur; sayıcıların temel çalışma ilkesi budur.',act(){Y16.sw[0]=1;Y16.sw[1]=1;Y16.pulse=1;VER++;setTimeout(()=>{Y16.pulse=0;VER++;},220);},check:()=>Y16.sw[0]===1&&Y16.sw[1]===1&&yLedOn(0)}
  ]},
 {tab:'30 PRE/CLR J-K FF (7476)',cat:'dig',schem:SCHEM_JK_PC,title:'74LS76 · Preset (~PRE) ve Clear (~CLR) Girişli J-K Flip-Flop',
  intro:'74LS76 üzerindeki ~PRE (Pin 2) ve ~CLR (Pin 3) aktif-düşük (0 iken etkin) asenkron girişlerdir: saat palsi beklemeden çıkışı anında kurar veya sıfırlar ve J, K, CLK girişlerine önceliklidir. Normal çalışma için ~PRE=1 ve ~CLR=1 tutulur. A=J, B=K, C=~PRE, D=~CLR, PULSE=CLK; L0=Q, L1=Q̄.',
  setup(){
    Y16.show=true;Y16.on=true;Object.assign(Y16.sw,[0,0,1,1,0,0,0,0]);
    wire('Y:P5_1','TP2','#e63946');wire('Y:GND_1','TN2','#111');wire('TP1','BP1','#e63946');wire('TN1','BN1','#111');
    X.ic=part('ic7476','f20');wire('j24','BP24','#e63946');wire('a23','TN23','#111');
    wire('Y:PLSP','i20','#1d4ed8');wire('Y:C','i21','#e63946');wire('Y:D','i22','#111');
    wire('Y:A','i23','#f4a300');wire('Y:B','c20','#8338ec');
    wire('a21','Y:L0','#2a9d3a');wire('a22','Y:L1','#e63946');
  },
  steps:[
   {t:'ASENKRON PRESET: C (~PRE)=0 yap. PULSE\'a basmadan anında Q=1 olur (L0 yanar, L1 söner).',act(){Y16.sw[2]=0;VER++;},check:()=>Y16.sw[2]===0&&Y16.sw[3]===1&&yLedOn(0)&&!yLedOn(1)},
   {t:'C (~PRE)=1 yap (pasif): Q=1 korunur.',act(){Y16.sw[2]=1;VER++;},check:()=>Y16.sw[2]===1&&Y16.sw[3]===1&&yLedOn(0)},
   {t:'ASENKRON CLEAR: D (~CLR)=0 yap. Saat beklemeden anında Q=0 olur (L0 söner, L1 yanar).',act(){Y16.sw[3]=0;VER++;},check:()=>Y16.sw[2]===1&&Y16.sw[3]===0&&!yLedOn(0)&&yLedOn(1)},
   {t:'SENKRON TOGGLE: C (~PRE)=1, D (~CLR)=1 yapıp A (J)=1, B (K)=1 yap ve PULSE\'a basıp bırak. Düşen kenarda Q terslenir (0→1).',act(){Y16.sw[2]=1;Y16.sw[3]=1;Y16.sw[0]=1;Y16.sw[1]=1;Y16.pulse=1;VER++;setTimeout(()=>{Y16.pulse=0;VER++;},220);},check:()=>Y16.sw[2]===1&&Y16.sw[3]===1&&Y16.sw[0]===1&&Y16.sw[1]===1&&yLedOn(0)},
   {t:'ÖNCELİK TESTİ: C (~PRE)=1, J=1, K=1 iken D (~CLR)=0 yap ve PULSE\'a bas. Saat palsi gelse de ~CLR=0 baskındır ve Q=0\'da kilitli kalır.',act(){Y16.sw[2]=1;Y16.sw[3]=0;Y16.sw[0]=1;Y16.sw[1]=1;Y16.pulse=1;VER++;setTimeout(()=>{Y16.pulse=0;VER++;},220);},check:()=>Y16.sw[2]===1&&Y16.sw[3]===0&&!yLedOn(0)&&yLedOn(1)}
  ]}
];
function build555Circuit(powered){
  clearBoard();Object.keys(X).forEach(k=>{if(!k.startsWith('f'))delete X[k];});
  X.dcs=addEl('dcs',{body:[14,148],pins:[powered?H('TP3'):null,H('TN3')],props:{V:5,I:0.5}});
  wire('TP2','BP2','#e63946');wire('TN1','BN1','#111');
  X.ic=part('ic555','f20');ICSEL=X.ic.id;
  X.wGnd=wire('j20','BN20','#111');X.wVcc=wire('a20','TP20','#e63946');
  X.wRst=wire('j23','BP23','#8338ec');
  X.c2=part('ccap','b23',{props:{C:10e-9}});wire('a25','TN25','#111');
  X.c3=part('ccap','b28',{props:{C:100e-9}});wire('a28','TP28','#e63946');wire('a30','TN30','#111');
  wire('TP9','a9','#e63946');X.r1=part('res','b9',{props:{R:10000}});
  X.r2=part('res','c13',{props:{R:68000}});
  X.wDis=wire('a13','a21','#1d4ed8');
  X.wP6=wire('b17','b22','#1d4ed8');X.wP2=wire('e17','g21','#1d4ed8');
  X.c1=part('ecap','d17',{props:{C:10e-6}});wire('e18','TN18','#111');
  X.r3=part('res','g22',{props:{R:470}});
  X.led=part('led','h26');X.wLedG=wire('j27','BN27','#111');
  needBuild=true;VER++;renderICCard();
}
function setup555Scope(td){
  clip('s1T','h22');clip('s1G','BN18');clip('s2T','a17');clip('s2G','TN16');
  Scope.S.ch[0].on=true;Scope.S.ch[1].on=true;
  const vi=Scope.VD.indexOf(1);
  [0,1].forEach(i=>{Scope.S.ch[i].fine=false;Scope.S.ch[i].vi=vi;Scope.S.ch[i].pos=-2;Scope.S.ch[i].coup='DC';});
  const ti=Scope.TD.indexOf(td);if(ti>=0)Scope.S.ti=ti;
  Scope.S.trig.src=0;Scope.S.trig.slope='rise';
  Scope.S.trig.level=1.8*(Scope.S.ch[0].probe/Scope.S.phys[0]);
}
function preRun555(sec){
  build();
  const nSteps=Math.min(240000,Math.round(sec/sim.dt));
  for(let k=0;k<nSteps;k++){sim.step();record();}
  RING.ver++;lastMeter=meterReading();MM.render(lastMeter);needBuild=false;VER++;
}
const yLedOn=k=>{const n=MODEL.y16L&&MODEL.y16L[k];return n!==undefined&&n<sim.x.length&&sim.x[n]>=2.0;};
const icOut=(el,pin)=>{if(!el||!el.st||!el.st.n)return null;const nd=el.st.n[pin],g=el.st.n[IC_LIB.SPECS[el.type].gnd];if(nd===undefined||g===undefined)return null;return (sim.x[nd]-sim.x[g])>=2.0?1:0;};
function setMosVar(v){
  ELS.filter(e=>e.tag==='mv').forEach(e=>delEl(e));
  const T=el=>{el.tag='mv';return el;};
  ['g1R','g1B','s1T','s1G','s2T','s2G','mmR','mmB'].forEach(k=>clip(k));
  cfgGen(0,{on:false,duty:50});X.sw=X.btn=X.pot=X.rg=X.led=null;
  /* kaynak kablosu (S → – rayı): 'G' varyantında MOSFET devreden çıkarılır */
  if(v==='G'){if(X.ws){delEl(X.ws);X.ws=null;}}
  else if(!X.ws||!ELS.includes(X.ws))X.ws=wire('j17','BN17','#111');
  const ledLoad=()=>{T(wire('TP8','a8'));T(part('res','b8',{props:{R:1000}}));X.led=T(part('led','c12'));T(wire('e13','f16','#1d4ed8'));};
  const coilLoad=()=>{T(wire('TP8','a8'));T(part('res','b8',{props:{R:100}}));T(part('ind','c12',{props:{L:10e-3}}));T(wire('e16','f16','#1d4ed8'));};
  const bigLoad=()=>{T(wire('TP8','a8'));T(part('res','b8',{props:{R:6,W:50}}));T(wire('e12','f16','#1d4ed8'));};
  const gateSw=()=>{T(wire('TP9','f9'));T(part('res','j9',{props:{R:10000}}));X.sw=T(part('sw','h13'));};
  const genGate=(f,rg)=>{T(part('res','j15',{props:{R:10000}}));T(wire('h19','BN19','#111'));
    X.rg=T(part('res','h11',{props:{R:rg}}));
    cfgGen(0,{on:true,wave:'square',freq:f,amp:10,off:5,duty:50});clip('g1R','i11');clip('g1B','BN12');
    clip('s1T','h15');clip('s1G','BN10');clip('s2T','i16');clip('s2G','BN14');Scope.S.ch[1].on=true;};
  if(v==='A'){ledLoad();gateSw();T(wire('i15','f22','#1d4ed8'));X.btn=T(part('btn','g22'));T(wire('h24','BN24','#111'));}
  if(v==='B'){ledLoad();T(wire('TP9','f9'));X.pot=T(part('pot','g9',{props:{R:10000,pos:0.85}}));T(wire('h11','BN11','#111'));T(wire('i10','i15','#1d4ed8'));
    MM.setDial(2);MM.S.jack='vo';clip('mmR','j15');clip('mmB','BN13');}
  if(v==='G'){ /* MOSFET tek başına: kapı boşaltıldı, multimetre diyot konumunda (kırmızı S, siyah D) */
    const M=ELS.find(e=>e.type==='mos');if(M){['cgs','cgd','cds','body'].forEach(k=>{if(M.st[k]){M.st[k].v=0;M.st[k].v2=0;M.st[k].i=0;if(M.st[k].vd!==undefined)M.st[k].vd=0;}});M.st.vgs=0;}
    MM.setDial(4);MM.S.sel=2;MM.S.jack='vo';clip('mmR','i17');clip('mmB','i16');}
  if(v==='H'){bigLoad();gateSw();X.sw.props.on=true;MM.setDial(3);MM.S.jack='vo';clip('mmR','i16');clip('mmB','i17');}
  if(v==='C'||v==='D'||v==='E'){coilLoad();genGate(1000,100);
    if(v==='D')T(part('schottky','d16',{rot:2}));
    if(v==='E'){T(part('schottky','d16'));T(part('zener','a24',{rot:2,props:{Vz:24}}));T(wire('e24','a12','#1d4ed8'));}}
  if(v==='I'){ledLoad();T(part('res','TP16',{rot:1,props:{R:1000}}));T(wire('e16','h16','#1d4ed8'));genGate(1000,100);}
  if(v==='F'){ledLoad();genGate(50000,100);}
  needBuild=true;VER++;
}
function setVariant(v){
  ELS.filter(e=>e.tag==='v').forEach(e=>delEl(e));
  const T=el=>{el.tag='v';return el;};
  if(v!=='E'){T(part('res','d5',{props:{R:1000}}));}
  if(v==='A'){T(part('diode','b9'));T(wire('a13','BN13','#111'));}
  if(v==='B'){T(part('diode','b13',{rot:2}));T(wire('a13','BN13','#111'));}
  if(v==='C'){T(part('diode','b9'));T(addEl('dcs',{body:[10,140],pins:[H('c13'),H('BN16')],props:{V:3,I:0.5}}));}
  if(v==='D'){cfgGen(0,{amp:16});T(part('zener','b13',{rot:2,props:{Vz:5.1}}));T(part('zener','c13',{props:{Vz:5.1}}));T(wire('a17','BN17','#111'));}
  else cfgGen(0,{amp:10});
  if(v==='E'){T(part('diode','d5'));T(part('res','b9',{props:{R:1000}}));T(wire('a13','BN13','#111'));}
  needBuild=true;VER++;
}

/* ---------- Deney arayüzü ---------- */
const G2={mode:'exp',exp:0,step:0,done:{}};
/* Deney sırası konu sırasına göre: yeni konum → kaynaktaki (eski) sıra numarası */
const EXP_ORDER=[1,2,3,4,5,6,9,10,11,12,13,7,8,14,15,16,21,27,28,22,17,29,30,18,19,23,24,25,26,20];
const EXP_O2N={};
{const src=EXPS.slice();EXPS.length=0;EXP_ORDER.forEach((o,k)=>{const e=src[o-1];e.old=o;EXP_O2N[o]=k+1;e.tab=e.tab.replace(/^\d+\s*/,(k+1)+' ');EXPS.push(e);});}
const TABS=[...EXPS.map((e,i)=>({tab:e.tab,i,cat:e.cat||'pwr'})),{tab:'Serbest kurma',i:'free',cat:'free'}];
const chips=$('#chips');
/* ---------- Deney seçme çubuğu: alan sekmeleri, alt gruplar, arama, ilerleme ---------- */
const NAVMETA={ /* yeni deney no: [kısa ad, alt bilgi] */
  1:['Buton + LED','9 V pil · buton'],2:['Pot + LED','10 kΩ pot'],3:['Yarım dalga','trafo · 1 diyot'],4:['Orta uçlu tam dalga','2 diyot'],
  5:['Köprü doğrultmaç','4 diyot'],6:['Kırpıcılar','diyot'],7:['Zener regülatör','zener'],8:['Zener eşik göstergesi','zener + LED'],
  9:['7805 regülatör','sabit 5 V'],10:['LM317 regülatör','ayarlı'],11:['MOSFET','IRFZ44N'],12:['DC kıyıcı','MOSFET · R yük'],13:['Buck kıyıcı','LC filtre'],
  14:['Temel kapılar','7408 · 7400'],15:['Evrensel NAND','7400'],16:['Yarım toplayıcı','7486 · 7408'],
  17:['SR mandal (NAND)','74279 · 7400'],18:['SR mandal (NOR)','7402'],19:['Enable SR mandal','7400'],
  20:['D mandal','7475 · 7474'],21:['D flip-flop','7474'],22:['J-K flip-flop','7476'],23:['PRE/CLR J-K FF','7476'],
  24:['4-bit sayıcı','7493'],25:['7-segment sayıcı','7493 · 7448'],26:['3-bit asenkron','7476'],27:['4-bit asenkron','7476'],
  28:['3-bit senkron','7476 · 7408'],29:['4-bit senkron','7476 · 7408'],30:['NE555 lehim & arıza','555']};
const NAVAREAS=[
  {k:'pwr',ico:'⚡',lbl:'Güç Elektroniği',groups:[['Temel devreler',[1,2]],['Diyot devreleri',[3,4,5,6]],['Regülatörler',[7,8,9,10]],['MOSFET & kıyıcılar',[11,12,13]]]},
  {k:'dig',ico:'🔲',lbl:'Sayısal Elektronik',groups:[['Lojik kapılar',[14,15,16]],['Mandal & flip-flop',[17,18,19,20,21,22,23]],['Sayıcılar',[24,25,26,27,28,29]],['Zamanlayıcı',[30]]]}];
const NAV={area:'pwr',q:'',done:new Set()};
try{
  if(localStorage.getItem('simDoneExps2')!==null)JSON.parse(localStorage.getItem('simDoneExps2')).forEach(n=>NAV.done.add(+n));
  else{JSON.parse(localStorage.getItem('simDoneExps')||'[]').forEach(n=>{if(EXP_O2N[+n])NAV.done.add(EXP_O2N[+n]);});if(NAV.done.size)localStorage.setItem('simDoneExps2',JSON.stringify([...NAV.done]));}
}catch(e){}
const FREEIDX=TABS.length-1;
const navArea=idx=>TABS[idx].cat==='pwr'?'pwr':'dig';
const navNorm=t=>(t||'').toLocaleLowerCase('tr').replace(/[̄]/g,'');
chips.innerHTML=`<div class="navtop">
   <div class="navareas" role="tablist">${NAVAREAS.map(a=>{const ns=a.groups.flatMap(g=>g[1]);return `<button class="navarea" role="tab" data-area="${a.k}"><span class="ai">${a.ico}</span><span class="al">${a.lbl}</span><span class="ar">${Math.min(...ns)}–${Math.max(...ns)}</span><span class="ap" data-prog="${a.k}"></span></button>`;}).join('')}</div>
   <label class="navsearch"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="navQ" type="search" placeholder="Ara: 7476, sayıcı, zener…" autocomplete="off"></label>
   <button class="navfree" data-i="${FREEIDX}">✎ Serbest kurma</button>
   <div class="navpos"><button class="navstep" id="navPrev" title="Önceki deney">◀</button><span id="navPosT"></span><button class="navstep" id="navNext" title="Sonraki deney">▶</button></div>
 </div>
 <div class="navgroups" id="navGroups"></div>`;
function navRender(){
  const q=navNorm(NAV.q.trim()),cur=G2.mode==='free'?FREEIDX:G2.exp;
  const card=n=>{const idx=n-1,m=NAVMETA[n]||[EXPS[idx].tab,''];
    return `<button class="navexp${idx===cur?' on':''}${NAV.done.has(n)?' done':''}" data-i="${idx}" title="${EXPS[idx].title.replace(/"/g,'&quot;')}"><span class="nn">${n}</span><span class="nt"><b>${m[0]}</b>${m[1]?`<small>${m[1]}</small>`:''}</span>${NAV.done.has(n)?'<span class="nd" title="Tamamlandı">✓</span>':''}</button>`;};
  const match=n=>{if(!q)return true;const m=NAVMETA[n]||[];return navNorm([n,m[0],m[1],EXPS[n-1].tab,EXPS[n-1].title].join(' ')).includes(q);};
  let h='';
  (q?NAVAREAS:NAVAREAS.filter(a=>a.k===NAV.area)).forEach(a=>a.groups.forEach(([gl,ns])=>{
    const vis=ns.filter(match);if(!vis.length)return;
    h+=`<div class="navgrp"><div class="ngl">${q?a.ico+' ':''}${gl}</div><div class="ngi">${vis.map(card).join('')}</div></div>`;}));
  if(!h)h=`<div class="navempty">“${NAV.q.replace(/</g,'&lt;')}” ile eşleşen deney yok.</div>`;
  $('#navGroups').innerHTML=h;
  $('#navGroups').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>openTab(+b.dataset.i));
  chips.querySelectorAll('.navarea').forEach(b=>{const on=!q&&b.dataset.area===NAV.area;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);});
  NAVAREAS.forEach(a=>{const ns=a.groups.flatMap(g=>g[1]),d=ns.filter(n=>NAV.done.has(n)).length;chips.querySelector(`[data-prog="${a.k}"]`).textContent=d?`✓ ${d}/${ns.length}`:'';});
  chips.querySelector('.navfree').classList.toggle('on',cur===FREEIDX);
  $('#navPosT').innerHTML=cur===FREEIDX?'Serbest kurma':`Deney <b>${cur+1}</b> / ${EXPS.length}`;
  $('#navPrev').disabled=cur===0;$('#navNext').disabled=cur===FREEIDX;
  const onb=$('#navGroups .navexp.on');if(onb&&onb.scrollIntoView&&matchMedia('(max-width:760px)').matches)onb.scrollIntoView({block:'nearest',inline:'center'});
}
function navMarkDone(){
  if(G2.mode!=='exp')return;const E=EXPS[G2.exp],n=G2.exp+1;
  if(NAV.done.has(n)||!E.steps.every((s,i)=>!s.check||G2.done[i]))return;
  NAV.done.add(n);try{localStorage.setItem('simDoneExps2',JSON.stringify([...NAV.done]));}catch(e){}
  navRender();say(`Deney ${n} tamamlandı ✓`,'ok');
}
chips.querySelectorAll('.navarea').forEach(b=>b.onclick=()=>{NAV.area=b.dataset.area;NAV.q='';$('#navQ').value='';navRender();});
chips.querySelector('.navfree').onclick=()=>openTab(FREEIDX);
$('#navPrev').onclick=()=>{const c=G2.mode==='free'?FREEIDX:G2.exp;if(c>0)openTab(c-1);};
$('#navNext').onclick=()=>{const c=G2.mode==='free'?FREEIDX:G2.exp;if(c<FREEIDX)openTab(c+1);};
$('#navQ').oninput=e=>{NAV.q=e.target.value;navRender();};
$('#navQ').onkeydown=e=>{if(e.key==='Enter'){const b=$('#navGroups .navexp');if(b)b.click();}else if(e.key==='Escape'){e.target.value='';NAV.q='';navRender();}};
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')){e.preventDefault();$('#navQ').focus();}});
function openTab(idx){
  const t=TABS[idx];freshAll();Object.keys(X).forEach(k=>delete X[k]);
  if(t.i==='free'){
    G2.mode='free';renderFree();
    say('Serbest kurma: sağdaki Bileşenler panelinden direnç, LED ya da 14/16 bacaklı entegre sürükle. Sayısal devre için "Y-0016 Mini"yi açabilirsin.');
  }else{
    G2.mode='exp';G2.exp=t.i;G2.step=0;G2.done={};
    Y16.show=EXPS[t.i].y16!==undefined?EXPS[t.i].y16:(EXPS[t.i].cat==='dig');
    EXPS[t.i].setup();build();VER++;renderLesson();say('');
  }
  if(t.i!=='free')NAV.area=navArea(idx);
  if(NAV.q){NAV.q='';$('#navQ').value='';}
  navRender();renderTools();renderICCard();histReset();
}
function goStep(n){G2.step=n;renderLesson();}
function renderLesson(){
  const E=EXPS[G2.exp],st=E.steps[G2.step],last=G2.step===E.steps.length-1;
  $('#lessonCard').innerHTML=`<div class="stepno">Deney ${G2.exp+1} · Adım ${G2.step+1}/${E.steps.length}</div><h2>${E.title}</h2>
   <details${G2.step===0?' open':''}><summary>Teori</summary><p class="intro">${E.intro}</p></details>
   <p>${st.t}</p><div id="chk" class="chk"></div>
   <div class="row"><button class="b" id="pv" ${G2.step===0?'disabled':''}>◀ Önceki</button>${st.act?'<button class="b" id="dm">▶ Göster</button>':''}<button class="b pri" id="nx">${last?(G2.exp<EXPS.length-1?'Sonraki deney ▶':'Serbest kurmaya geç ▶'):'Sonraki ▶'}</button></div>
   <div class="steps">${E.steps.map((s,i)=>`<span class="dot${i===G2.step?' cur':''}${G2.done[i]?' ok':''}" data-s="${i}" title="Adım ${i+1}">${i+1}</span>`).join('')}</div>`;
  $('#pv').onclick=()=>goStep(G2.step-1);
  if(st.act)$('#dm').onclick=()=>{st.act();needBuild=true;VER++;say('Adım uygulandı. Sonucu cihazlarda gözle.','ok');};
  $('#nx').onclick=()=>{if(!last)goStep(G2.step+1);else openTab(G2.exp<EXPS.length-1?G2.exp+1:TABS.length-1);};
  $('#lessonCard').querySelectorAll('[data-s]').forEach(d=>d.onclick=()=>goStep(+d.dataset.s));
  renderSchemBar();
  checkStep();
}
/* ---------- Breadboard Altı Devre Şeması Kartı (#schemBar) ---------- */
let SCHEM_COLLAPSED=false;
function buildFreeSchematicSVG(){
  const parts=ELS.filter(e=>e.type!=='wire');
  if(!parts.length)return '';
  const cols=Math.min(4,Math.max(1,parts.length)),cw=132,ch=68,gap=14,pad=14;
  const rows=Math.ceil(parts.length/cols),W=pad*2+cols*cw+(cols-1)*gap,H=pad*2+rows*ch+(rows-1)*gap+18;
  let s='';
  parts.forEach((e,i)=>{
    const c=i%cols,r=Math.floor(i/cols),x=pad+c*(cw+gap),y=pad+r*(ch+gap);
    const tp=TYPES[e.type]||{name:e.type};
    const lbl=e.type.startsWith('ic')&&IC_LIB.SPECS[e.type]?IC_LIB.SPECS[e.type].code:(tp.name||e.type);
    let val='';
    if(e.props){
      if(e.props.R!==undefined)val=e.props.R>=1e3?(e.props.R/1e3)+' kΩ':e.props.R+' Ω';
      else if(e.props.C!==undefined)val=e.props.C>=1e-6?Math.round(e.props.C*1e6)+' µF':Math.round(e.props.C*1e9)+' nF';
      else if(e.props.L!==undefined)val=(e.props.L*1e3)+' mH';
      else if(e.props.V!==undefined)val=e.props.V+' V';
      else if(e.props.Vz!==undefined)val='Vz '+e.props.Vz+' V';
    }
    const hs=pinHoles(e)||[];
    const nets=[...new Set(hs.map(h=>{const n=MODEL&&MODEL.node?MODEL.node(h):null;return n===0?'GND':(n!=null?'N'+n:'');}).filter(Boolean))];
    const netTxt=nets.length?nets.slice(0,4).join(' · ')+(nets.length>4?'…':''):'bağlı değil';
    s+=`<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="7" class="sc" style="fill:${e.type.startsWith('ic')?'#eef6fc':'#fff'}"/>`;
    s+=SCH.t(x+cw/2,y+22,lbl,'middle','sp');
    if(val)s+=SCH.t(x+cw/2,y+39,val,'middle','sv');
    s+=SCH.t(x+cw/2,y+56,netTxt,'middle','sv');
  });
  const wCount=ELS.filter(e=>e.type==='wire').length;
  s+=SCH.t(W/2,H-6,`Breadboard canlı özet: ${parts.length} eleman · ${wCount} kablo`,'middle','sv');
  return SCH.svg(W,H,s);
}
function renderSchemBar(){
  const box=$('#schemBar');if(!box)return;
  let title='',sub='',svg='';
  if(G2.mode==='exp'){
    const E=EXPS[G2.exp];if(!E||!E.schem){box.hidden=true;return;}
    title='📐 Devre Şeması';sub=`Deney ${G2.exp+1} · ${E.title}`;svg=E.schem;
  }else{
    title='📐 Canlı Devre Özeti (Serbest Kurma)';sub='Breadboard üzerindeki elemanlar ve elektriksel düğümler';
    svg=buildFreeSchematicSVG()||'<div style="padding:10px;color:#52606d;font-size:.84rem">Breadboard\'a eleman ve kablo ekledikçe canlı devre şeması burada otomatik oluşur.</div>';
  }
  box.hidden=false;
  box.classList.toggle('collapsed',SCHEM_COLLAPSED);
  box.innerHTML=`<div class="schem-bar-head"><div><span class="stitle">${title}</span><span class="ssub">${sub}</span></div><button class="b sm" id="btnToggleSchem">${SCHEM_COLLAPSED?'Şemayı Göster':'Gizle'}</button></div><div class="schem-bar-body">${svg}</div>`;
  const bt=$('#btnToggleSchem');
  if(bt)bt.onclick=()=>{SCHEM_COLLAPSED=!SCHEM_COLLAPSED;renderSchemBar();};
}
function checkStep(){
  if(G2.mode!=='exp')return;const st=EXPS[G2.exp].steps[G2.step],c=$('#chk');if(!c)return;
  if(!st.check){c.innerHTML='';return;}
  let ok=false;try{ok=!!st.check();}catch(e){ok=false;}
  if(ok&&!G2.done[G2.step]){G2.done[G2.step]=true;SFX.ok();const d=$(`#lessonCard [data-s="${G2.step}"]`);if(d)d.classList.add('ok');navMarkDone();}
  c.innerHTML=G2.done[G2.step]?'<span class="okc">✔ Bu adım tamamlandı</span>':'<span class="wait">○ Bekleniyor: adımı kendin yap ya da "▶ Göster"e bas</span>';
}
function probeHint(k){
  const m=/^s([12])T$/.exec(k);
  if(m){const i=+m[1];if(!CLIPS['s'+i+'G'].h){say(`CH${i} probu takıldı ama toprak klipsi takılı değil! Osiloskop ölçümü toprağa göre yapar; pil gibi yalıtılmış bir devrede referans yoksa anlamlı bir şey göremezsin. Toprak klipsini devrenin eksi (–) noktasına tak.`,'warn');return;}
    if(!Scope.S.ch[i-1].on){say(`CH${i} probu takıldı ama osiloskopta CH${i} kapalı: CH${i} tuşuna bas.`,'warn');return;}
    say(`CH${i} probu ${holeName(CLIPS[k].h)} noktasında. İz ekranın dışında kalabilir (ör. 9 V, 1 V/div'de ekranın üst kenarına yapışır): AUTO'ya bas ya da V/div ve dikey konumu ayarla.`,'ok');return;}
  const g=/^s([12])G$/.exec(k);
  if(g&&CLIPS['s'+g[1]+'T'].h)say(`CH${g[1]} toprak klipsi takıldı. Şimdi ölçüm bu noktaya göre yapılıyor; görüntü için AUTO'ya bas.`,'ok');
}
/* ---------- Ölçüm izleme paneli ---------- */
const MMNAME={OFF:'Kapalı (OFF)',VAC:'AC gerilim (V~)',VDC:'DC gerilim (V⎓)',MV:'DC milivolt',R:'Direnç (Ω)',CONT:'Süreklilik',DIODE:'Diyot testi',CAP:'Kapasite',HZ:'Frekans (Hz)',HFE:'hFE',I_UA:'Akım μA',I_MA:'Akım mA',I_A:'Akım A',NCV:'NCV'};
const where=k=>CLIPS[k].h?holeName(CLIPS[k].h):'<span class="off">takılı değil</span>';
const scopeConn=i=>!!CLIPS['s'+(i+1)+'T'].h;
function miniTrace(){
  const S=Scope.S,fr=S.frame,on=[0,1].filter(i=>S.ch[i].on&&scopeConn(i));
  if(!on.length)return '<div class="mempty">Prob takılı değil</div>';
  if(!fr)return '<div class="mempty">Görüntü yok</div>';
  let mn=1e18,mx=-1e18;on.forEach(i=>{const b=fr.buf[i];for(let k=0;k<b.length;k+=3){if(b[k]<mn)mn=b[k];if(b[k]>mx)mx=b[k];}});
  if(mn>0)mn=Math.min(0,mn);if(mx<0)mx=Math.max(0,mx);if(mx-mn<1e-6){mx+=0.5;mn-=0.5;}
  const pad=(mx-mn)*0.08;mx+=pad;mn-=pad;
  const W=300,Hh=86,y=v=>(Hh-(v-mn)/(mx-mn)*Hh).toFixed(1);
  let s=`<svg viewBox="0 0 ${W} ${Hh}" class="mini"><rect width="${W}" height="${Hh}" fill="#04080b"/>`;
  for(let k=1;k<6;k++)s+=`<line x1="${k*W/6}" y1="0" x2="${k*W/6}" y2="${Hh}" stroke="#5f6f7a" stroke-dasharray="2 3"/>`;
  s+=`<line x1="0" y1="${y(0)}" x2="${W}" y2="${y(0)}" stroke="#7CFC9A" stroke-width="1.3"/>`;
  on.forEach(i=>{const b=fr.buf[i],N=b.length;let d='';for(let k=0;k<N;k+=3)d+=(k?'L':'M')+(k/(N-1)*W).toFixed(1)+' '+y(b[k]);s+=`<path d="${d}" fill="none" stroke="${Scope.COL[i]}" stroke-width="1.6"/>`;});
  s+=`<text x="4" y="11" font-size="9" fill="#9fb3c8">${Scope.siFmt(mx,'V')}</text><text x="4" y="${Hh-4}" font-size="9" fill="#9fb3c8">${Scope.siFmt(mn,'V')}</text><text x="${W-4}" y="${Hh-4}" font-size="9" fill="#9fb3c8" text-anchor="end">${Scope.siFmt(Scope.TD[S.ti]*12,'s')} pencere</text></svg>`;
  return s;
}
function renderMonitor(){
  const c=$('#monCard');if(!c||c.dataset.closed==='1')return;
  const S=Scope.S,m=MM.mtype(),R=lastMeter,anySc=scopeConn(0)||scopeConn(1);
  const mmVal=!R||R.off?'—':`${R.num} ${R.unit}`;
  let h=`<div class="mhead"><span class="stepno">Ölçüm izleme</span><span class="mstat">${anySc?S.status:'—'}</span></div>`;
  h+=`<div class="mblk"><div class="mt">Multimetre · ${MMNAME[m]||m}</div><div class="mbig">${mmVal}</div><div class="msub">Kırmızı (${MM.S.jack==='10A'?'10A':'VΩmA'}): ${where('mmR')} · Siyah: ${where('mmB')}${!MM.S.fuseMA||!MM.S.fuseA?' · <b class="off">sigorta atık</b>':''}</div></div>`;
  h+=`<div class="mblk"><div class="mt">Osiloskop${anySc?` · ${Scope.siFmt(Scope.TD[S.ti],'s')}/div · tetik CH${S.trig.src+1}`:' · beklemede'}</div>${miniTrace()}`;
  [0,1].forEach(i=>{const ch=S.ch[i],conn=scopeConn(i),M=(ch.on&&conn)?Scope.measure(i):null,col=Scope.COL[i];
    h+=`<div class="mch"><span class="dotc" style="background:${col}"></span><b>CH${i+1}</b> ${ch.on?'':'<span class="off">kapalı</span>'} <span class="msub">uç: ${where('s'+(i+1)+'T')} · toprak: ${where('s'+(i+1)+'G')}</span>`;
    if(M)h+=`<div class="mgrid"><span>Vmax <b>${Scope.mfmt(M,'vmax')}</b></span><span>Vmin <b>${Scope.mfmt(M,'vmin')}</b></span><span>Vpp <b>${Scope.mfmt(M,'vpp')}</b></span><span>Vort <b>${Scope.mfmt(M,'vavg')}</b></span><span>Frekans <b>${Scope.mfmt(M,'freq')}</b></span><span>+Duty <b>${Scope.mfmt(M,'pduty')}</b></span></div>`;
    h+='</div>';});
  h+='</div>';
  h+=`<div class="mblk"><div class="mt">Jeneratör · yük ${GEN.G.load}</div>`;
  [0,1].forEach(i=>{const g=GEN.CH[i],W={sine:'Sinüs',square:'Kare',pulse:'Darbe',ramp:'Rampa',arb:'Arb',noise:'Gürültü',dc:'DC'}[g.wave];
    h+=`<div class="mch"><b>CH${i+1}</b> <span class="${g.on?'onb':'off'}">${g.on?'AÇIK':'KAPALI'}</span> <span class="msub">${W}${g.wave==='dc'||g.wave==='noise'?'':' · '+Scope.siFmt(g.freq,'Hz')} · ${Scope.siFmt(g.amp,'Vpp')} · ofs ${Scope.siFmt(g.off,'V')}${g.wave==='square'||g.wave==='pulse'?' · %'+g.duty.toFixed(0):''}</span><div class="msub">Kırmızı: ${where('g'+(i+1)+'R')} · Siyah: ${where('g'+(i+1)+'B')}</div></div>`;});
  h+='</div>';
  c.innerHTML=h;
}
function renderFree(){
  $('#lessonCard').innerHTML=`<div class="stepno">Serbest kurma</div><h2>Kendi devreni kur</h2>
   <p>1) Sağdaki <b>Bileşenler</b> panelinden direnç/LED/MOSFET ya da <b>74LSxx / NE555 / 7-Segment</b> entegresini 63 sütunluk geniş breadboard'a sürükle (entegreler orta kanala oturur; R ile 180° çevir, Del ile sil).</p>
   <p>2) Üst araç çubuğundan <b>Y-0016 Mini</b>'yi açarak +5 V, GND, A–H ikili anahtarlar, OSC saat / PULSE düğmesi, L0–L7 LED ve Hex göstergeleri "Kablo" ile devreye bağla. Sağdaki <b>Datasheet</b> kartından entegre bacak şemasını ve canlı gerilimleri izle.</p>
   <p style="font-size:.88rem;color:var(--sub)">İpucu: Bir deliğin ya da datasheet bacağının üzerine gelince bağlı delikler yeşil yanar. TTL entegrelerde (özellikle 74LS93 Pin 5/10 ve 74LS76 Pin 5/13) VCC/GND bağlantısını unutma.</p>`;
  renderSchemBar();
}

/* ---------- Başlat ---------- */
buildStatic();
board.innerHTML=`<g id="bstatic">${BOARD_STATIC}</g><g id="hl"></g><g id="bdyn"></g><g id="ghost"></g>`;
Scope.init(Object.assign({root:$('#scopeRoot'),say:(m,t)=>say(m,t),info:(t,b)=>info(t,b)},scopeHost));
MM.init({svg:$('#mmSvg'),info:(t,b)=>info(t,b),say:(m,t)=>say(m,t),change:()=>{needBuild=true;}});
renderTools();renderProps();
let startTab=0;
try{
  const sp=new URLSearchParams(location.search),dn=sp.get('deney'),md=sp.get('mod');
  if(dn!==null&&+dn>=1&&+dn<=EXPS.length)startTab=+dn-1;
  else if(md==='sayisal'){const di=TABS.findIndex(t=>t.cat==='dig');if(di>=0)startTab=di;}
  else if(md==='serbest'){startTab=TABS.length-1;Y16.show=true;}
}catch(e){}
openTab(startTab);
document.addEventListener('pointerdown',e=>{const t=e.target;if(t&&t.closest&&t.closest('button,[data-btn],[data-sc],[data-si],.scb,.clickable')&&!t.closest('#tSfx,[data-dipbit],#tRot,#pRot,#tDel,#pDel'))SFX.click();});
requestAnimationFrame(loop);
