/* ================= Düzenleyici, döngü, deneyler ================= */
let DRAG=null,PLACE=null,WIRE0=null,WIRECOL='#e63946',TOOL=null;
function bpt(e){const pt=board.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(board.getScreenCTM().inverse());}
function holeAt(x,y,tol=9){const c=Math.round((x-X0)/P),r=Math.round((y-Y0)/P);if(!validHole(c,r))return null;if(Math.hypot(hx(c)-x,hy(r)-y)>tol)return null;return [c,r];}
const elById=id=>ELS.find(e=>e.id===+id);
function select(el){SEL=el;VER++;renderProps();if(el)info(TYPES[el.type].name+valueText(el),TYPES[el.type].info);}
function valueText(el){const p=el.props;switch(el.type){case 'res':return ' · '+fmtSI(p.R,'Ω');case 'led':return ' · '+LEDCOL[p.color][1];case 'zener':return ' · '+p.Vz+' V';case 'ccap':case 'ecap':return ' · '+fmtSI(p.C,'F');case 'ind':return ' · '+fmtSI(p.L,'H');case 'pot':return ' · '+fmtSI(p.R,'Ω');case 'dcs':return ' · '+p.V.toFixed(1)+' V';case 'r7805':return ' · sabit 5 V';case 'lm317':return ' · ayarlı';default:return '';}}
function hlNet(h){
  const g=$('#hl');if(!g)return;if(!h){g.innerHTML='';return;}
  const n=netOf(h);let s='';for(let c=0;c<NC;c++)ROWS.forEach(r=>{if(netOf([c,r])===n)s+=`<circle cx="${hx(c)}" cy="${hy(r)}" r="5" fill="#2bdc4a" opacity=".45"/>`;});
  g.innerHTML=s;
}
function ghost(svg){const g=$('#ghost');if(g)g.innerHTML=svg||'';}
board.addEventListener('pointerdown',e=>{
  const p=bpt(e),t=e.target;
  const act=t.closest('[data-act]');
  if(act){const el=elById(act.dataset.id),a=act.dataset.act;
    if(a==='btn'){el.pressed=true;needBuild=true;VER++;DRAG={kind:'btn',el};board.setPointerCapture(e.pointerId);return;}
    if(a==='pot'){DRAG={kind:'pot',el,y0:p.y,x0:p.x,pos0:el.props.pos};board.setPointerCapture(e.pointerId);select(el);return;}
    if(a==='btnlock'){el.props.latch=!el.props.latch;el.pressed=el.props.latch;needBuild=true;VER++;renderProps();say(el.props.latch?'Buton basılı kilitlendi: devre kapalı kalır, bu sırada cihazlarda rahatça ayar yapabilirsin. Kilidi açmak için kilit simgesine tekrar tıkla.':'Buton kilidi açıldı: artık sadece basılı tutarken kapanır.',el.props.latch?'ok':'info');return;}
    if(a==='sw'){el.props.on=!el.props.on;needBuild=true;VER++;return;}
    if(a==='dcs+'||a==='dcs-'){const d=e.shiftKey?0.1:0.5;el.props.V=Math.max(0,Math.min(30,+(el.props.V+(a==='dcs+'?d:-d)).toFixed(2)));needBuild=true;VER++;renderProps();return;}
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
  if(PLACE){if(h){const el=addEl(PLACE.type,{at:h,rot:PLACE.rot});needBuild=true;select(el);say(`${TYPES[PLACE.type].name} yerleştirildi. Yeni bir tane için tekrar tıkla; bitirmek için Esc.`,'ok');}return;}
  if(TOOL==='wire'){if(!h)return;if(!WIRE0){WIRE0=h;say('Kablonun ikinci ucu için bir deliğe tıkla (Esc: iptal).');}else{if(h[0]!==WIRE0[0]||h[1]!==WIRE0[1]){addEl('wire',{pins:[WIRE0,h],props:{color:WIRECOL}});needBuild=true;say(`Kablo eklendi: ${holeName(WIRE0)} → ${holeName(h)}`,'ok');}WIRE0=null;ghost('');}return;}
  select(null);
});
board.addEventListener('pointermove',e=>{
  const p=bpt(e);
  if(DRAG){
    const d=DRAG;
    if(d.kind==='clip'){CLIPS[d.k].h=null;CLIPS[d.k].px=p.x;CLIPS[d.k].py=p.y;d.moved=true;VER++;hlNet(holeAt(p.x,p.y,12));return;}
    if(d.kind==='pin'){const pp=d.el.pins[d.i];pp.h=null;pp.x=p.x;pp.y=p.y;VER++;hlNet(holeAt(p.x,p.y,12));return;}
    if(d.kind==='move'){const c=Math.round((p.x-X0)/P),r=Math.round((p.y-Y0)/P),na=[c-d.off[0],r-d.off[1]];if(na[0]!==d.el.at[0]||na[1]!==d.el.at[1]){d.el.at=na;d.moved=true;VER++;}return;}
    if(d.kind==='body'){if(Math.hypot(p.x-d.dx-d.el.body[0],p.y-d.dy-d.el.body[1])>2)d.moved=true;else return;d.el.body=[Math.max(0,Math.min(780,p.x-d.dx)),Math.max(100,Math.min(380,p.y-d.dy))];VER++;return;}
    if(d.kind==='pot'){const np=Math.max(0,Math.min(1,d.pos0+((p.x-d.x0)-(p.y-d.y0))/160));if(Math.abs(np-d.el.props.pos)>0.002){d.el.props.pos=np;needBuild=true;VER++;}return;}
    return;
  }
  const h=holeAt(p.x,p.y,8);hlNet(h);
  if(PLACE&&h){const tmp={id:0,type:PLACE.type,props:Object.assign({},TYPES[PLACE.type].props),rot:PLACE.rot,at:h,st:{}};ghost(`<g opacity=".55" pointer-events="none">${drawEl(tmp)}</g>`);}
  else if(TOOL==='wire'&&WIRE0){ghost(`<line x1="${hx(WIRE0[0])}" y1="${hy(WIRE0[1])}" x2="${p.x}" y2="${p.y}" stroke="${WIRECOL}" stroke-width="4" stroke-linecap="round" opacity=".7" pointer-events="none"/>`);}
  const t=e.target;
  const eg=t.closest&&t.closest('[data-el]'),cl=t.closest&&t.closest('[data-clip]');
  if(cl){if(hoverKey!==cl.dataset.clip){hoverKey=cl.dataset.clip;info(...CLIPINFO[hoverKey]);}}
  else if(eg){const el=elById(eg.dataset.el);if(el&&hoverKey!=='e'+el.id){hoverKey='e'+el.id;info(TYPES[el.type].name+valueText(el),TYPES[el.type].info+(el.burnt?' <b style="color:#c0392b">Bu eleman yanmış: seçip "Yenile" de.</b>':''));}}
  else if(h){const k='h'+h;if(hoverKey!==k){hoverKey=k;const n=netOf(h);info('Delik '+holeName(h),n.startsWith('R')?'Güç rayı: bu satırdaki tüm delikler birbirine bağlıdır (yeşil).':(n[0]==='T'?`${h[0]+1}. sütunun a–e delikleri birbirine bağlıdır (yeşil). Orta kanal üst ve alt yarıyı ayırır.`:`${h[0]+1}. sütunun f–j delikleri birbirine bağlıdır (yeşil).`));}}
});
let hoverKey=null;
board.addEventListener('pointerup',e=>{
  const d=DRAG;DRAG=null;if(!d)return;const p=bpt(e);
  if(d.kind==='btn'){if(!d.el.props.latch){d.el.pressed=false;needBuild=true;VER++;}return;}
  if(d.kind==='clip'){const h=holeAt(p.x,p.y,12);if(h)CLIPS[d.k].h=h;else parkClip(d.k);VER++;needBuild=true;if(h){say(`${CLIPINFO[d.k][0]} → ${holeName(h)}`,'ok');probeHint(d.k);}hlNet(null);return;}
  if(d.kind==='pin'){const h=holeAt(p.x,p.y,12);const pp=d.el.pins[d.i];if(h)pp.h=h;VER++;needBuild=true;hlNet(null);return;}
  if((d.kind==='move'||d.kind==='body'||d.kind==='tap')&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<6){
    if(d.moved){if(d.orig)d.el.at=d.orig;if(d.body0)d.el.body=d.body0;VER++;}
    openPop(d.el,e.clientX,e.clientY);return;}
  if(d.kind==='move'){if(d.moved){const ok=pinHoles(d.el).every(h=>netOf(h));if(!ok)say('Bazı bacaklar deliğe oturmadı (kırmızı nokta): elemanı biraz kaydır.','warn');needBuild=true;VER++;}return;}
  if(d.kind==='body'||d.kind==='pot'){needBuild=true;VER++;return;}
});
board.addEventListener('dblclick',e=>{const a=e.target.closest('[data-act="btn"]');if(a){const el=elById(a.dataset.id);el.props.latch=!el.props.latch;el.pressed=el.props.latch;needBuild=true;VER++;say(el.props.latch?'Buton basılı kilitlendi (tekrar çift tıkla: bırak).':'Buton serbest bırakıldı.');}});
board.addEventListener('pointerleave',()=>{hlNet(null);});
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;
  const mod=e.metaKey||e.ctrlKey,k=e.key.toLowerCase();
  if(mod&&k==='z'){e.preventDefault();if(e.shiftKey)redo();else undo();return;}
  if(mod&&k==='y'){e.preventDefault();redo();return;}
  if(e.key==='Escape'){PLACE=null;WIRE0=null;TOOL=null;ghost('');renderTools();}
  if((e.key==='Delete'||e.key==='Backspace')&&SEL&&GEN.G.entry===null){delEl(SEL);needBuild=true;e.preventDefault();}
  if((e.key==='r'||e.key==='R')){if(PLACE){PLACE.rot=(PLACE.rot+1)&3;}else if(SEL&&TYPES[SEL.type].rigid){SEL.rot=(SEL.rot+1)&3;needBuild=true;VER++;}}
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
const PCATS=[['Genel',['res','ccap','ecap','diode','zener','ind']],['Giriş',['btn','pot','sw']],['Çıkış',['led']],['Yarı iletken',['schottky','mos']],['Regülatörler',['r7805','lm317']],['Güç kaynakları',['bat','dcs','trafo']]];
const PNAME={res:'Direnç',ccap:'Kondansatör',ecap:'Polarize Kondansatör',diode:'Diyot',zener:'Zener Diyot',ind:'İndüktör',btn:'Basmalı Buton',pot:'Potansiyometre',sw:'Sürgülü Anahtar',led:'LED',schottky:'Schottky Diyot',mos:'MOSFET (N)',r7805:'7805 · 5 V Regülatör',lm317:'LM317 · Ayarlı Regülatör',bat:'9 V Pil',dcs:'Ayarlı DC Kaynak',trafo:'Trafo 12-0-12 V'};
function partIcon(t){
  const leg=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#9a9fa6" stroke-width="2.4" stroke-linecap="round"/>`;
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
let PCAT='all',PQ='',PCOL=false;try{PCOL=localStorage.getItem('simPartsCol')==='1';}catch(e){}
const norm=s=>s.toLocaleLowerCase('tr').replace(/[ıi̇]/g,'i');
function renderParts(){
  const el=$('#parts');if(!el)return;
  $('.row2').classList.toggle('pcol',PCOL);
  if(!el.dataset.built){
    el.dataset.built='1';
    el.innerHTML=`<div class="phead"><div class="psel"><span>Bileşenler</span><select id="pCat"><option value="all">Tümü</option>${PCATS.map(c=>`<option value="${c[0]}">${c[0]}</option>`).join('')}</select></div><button class="ptog" id="pTog" title="Paneli daralt/genişlet"></button></div>
     <div class="pvert" id="pVert">Bileşenler</div>
     <div class="psearch"><input id="pSearch" placeholder="Ara" autocomplete="off"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg></div>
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
  h+=h?`<p class="phint">Kartı breadboard'a sürükleyip bırak ya da karta tıklayıp sonra bir deliğe tıkla. R: döndür, Esc: bitir.</p>`:`<div class="pempty">"${PQ}" ile eşleşen bileşen yok.</div>`;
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
  else{PLACE=PLACE&&PLACE.type===t?null:{type:t,rot:0};say(PLACE?`${PNAME[t]}: breadboard'da bir deliğe tıklayarak yerleştir (R: döndür, Esc: bitir).`:'');}
  renderTools();
}
let NEWDRAG=null;
const dragImg=$('#dragImg');
function overBoard(e){const r=board.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}
document.addEventListener('pointermove',e=>{
  if(!NEWDRAG)return;const d=NEWDRAG;
  if(!d.moved&&Math.hypot(e.clientX-d.x0,e.clientY-d.y0)>6){d.moved=true;dragImg.innerHTML=`<svg viewBox="0 0 60 60">${partIcon(d.t)}</svg>`;dragImg.style.display='block';}
  if(!d.moved)return;
  const ob=overBoard(e);dragImg.style.transform=`translate(${e.clientX-26}px,${e.clientY-26}px)`;dragImg.style.opacity=ob&&TYPES[d.t].rigid?'0':'.85';
  if(ob&&TYPES[d.t].rigid){const p=bpt(e),h=holeAt(p.x,p.y,10);if(h){const tmp={id:0,type:d.t,props:Object.assign({},TYPES[d.t].props),rot:PLACE&&PLACE.type===d.t?PLACE.rot:0,at:h,st:{}};ghost(`<g opacity=".6" pointer-events="none">${drawEl(tmp)}</g>`);hlNet(h);}else{ghost('');}}
  else ghost('');
});
document.addEventListener('pointerup',e=>{
  if(!NEWDRAG)return;const d=NEWDRAG;NEWDRAG=null;dragImg.style.display='none';ghost('');hlNet(null);
  if(!d.moved){clickPart(d.t);return;}
  if(!overBoard(e)){say('Bileşeni breadboard\'ın üzerine bırakmalısın.','warn');return;}
  const p=bpt(e);
  if(TYPES[d.t].rigid){const h=holeAt(p.x,p.y,10);if(!h){say('Bir deliğin üzerine bırak (delikler bırakınca yeşil yanar).','warn');return;}const el=addEl(d.t,{at:h,rot:0});needBuild=true;select(el);PLACE=null;TOOL=null;renderTools();say(`${PNAME[d.t]} ${holeName(h)} deliğine yerleştirildi. R ile döndürebilir, sürükleyerek taşıyabilirsin.`,'ok');}
  else{PLACE=null;addFlex(d.t,[p.x-20,p.y-20]);renderTools();}
});

/* ---------- Araç çubuğu ve özellikler ---------- */
const PALETTE=['res','led','diode','schottky','zener','ccap','ecap','ind','pot','btn','sw','mos','bat','dcs','trafo'];
function renderTools(){
  renderParts();
  $('#tools').innerHTML=`<button class="tb${TOOL==='wire'?' on':''}" id="tWire">✎ Kablo</button><select id="tCol">${WIRECOLS.map(c=>`<option value="${c}" ${c===WIRECOL?'selected':''} style="background:${c}">${{'#e63946':'kırmızı','#1d4ed8':'mavi','#111':'siyah','#2a9d3a':'yeşil','#f4a300':'turuncu','#ffffff':'beyaz','#8338ec':'mor'}[c]}</option>`).join('')}</select>
   <button class="tb" id="tUndo" title="Geri al (Cmd/Ctrl+Z)">↶ Geri al</button><button class="tb" id="tRedo" title="İleri al (Cmd/Ctrl+Shift+Z veya Ctrl+Y)">↷ İleri al</button>
   <button class="tb" id="tRot">⟳ Döndür (R)</button><button class="tb" id="tDel">🗑 Sil (Del)</button><button class="tb" id="tClr">Tahtayı temizle</button>
   <span class="sep"></span><span class="cablab">Cihaz kabloları:</span><span class="seg">${[['normal','Normal'],['trans','Şeffaf'],['hide','Gizli']].map(([k,t])=>`<button class="tb${CABLEMODE===k?' on':''}" data-cab="${k}" title="${k==='hide'?'Kablolar görünmez ama bağlantı ve ölçüm sürer':k==='trans'?'Kablolar soluk görünür':'Kablolar normal görünür'}">${t}</button>`).join('')}</span>`;
  $('#tools').querySelectorAll('[data-cab]').forEach(b=>b.onclick=()=>{CABLEMODE=b.dataset.cab;try{localStorage.setItem('simCableMode',CABLEMODE);}catch(e){}VER++;renderTools();say({normal:'Cihaz kabloları normal görünümde.',trans:'Cihaz kabloları şeffaf: altlarındaki elemanlar görünür. Bağlantılar ve ölçümler aynen sürüyor.',hide:'Cihaz kabloları gizlendi: bağlantılar ve ölçümler aynen sürüyor. Prob ve klips uçları breadboard\'da görünmeye devam eder; değerleri sağdaki "Ölçüm izleme" panelinden takip edebilirsin.'}[CABLEMODE]);});
  $('#tUndo').onclick=undo;$('#tRedo').onclick=redo;renderHistBtns();
  $('#tWire').onclick=()=>{TOOL=TOOL==='wire'?null:'wire';PLACE=null;WIRE0=null;ghost('');renderTools();if(TOOL)say('Kablo: önce bir deliğe, sonra diğer deliğe tıkla. Renk listeden seçilir. Esc: çık.');};
  $('#tCol').onchange=()=>{WIRECOL=$('#tCol').value;};
  $('#tRot').onclick=()=>{if(SEL&&TYPES[SEL.type].rigid){SEL.rot=(SEL.rot+1)&3;needBuild=true;VER++;}else if(PLACE)PLACE.rot=(PLACE.rot+1)&3;};
  $('#tDel').onclick=()=>{if(SEL){delEl(SEL);needBuild=true;}};
  $('#tClr').onclick=()=>{if(confirm('Breadboard\'daki tüm elemanlar ve kablolar silinsin mi?')){clearBoard();needBuild=true;}};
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
  if(el.type==='dcs')f=`<label>Gerilim ${vin(el,'V','V',V.lo,V.hi)}</label><label>Ayar <input type="range" min="0" max="30" step="0.1" value="${p.V}" data-p="V"> <b>${p.V.toFixed(1)} V</b></label><label>Akım sınırı <select data-p="I">${opt([0.1,0.5,1,3],p.I,v=>v+' A')}</select></label>`;
  if(el.type==='trafo')f=`<label>Sekonder <select data-p="Vrms">${opt([6,9,12,24],p.Vrms,v=>v+'-0-'+v+' V')}</select></label>`;
  if(el.type==='wire')f=`<label>Renk <select data-p="color" data-s="1">${WIRECOLS.map(c=>`<option value="${c}" ${c===p.color?'selected':''}>${c}</option>`).join('')}</select></label>`;
  c.innerHTML=`<div class="stepno">Seçili eleman</div><h2>${T.name}${el.burnt?' <span style="color:#c0392b">(yanmış)</span>':''}</h2><div class="props">${f}<div class="verr" id="pErr" hidden></div></div>
   <div class="row">${T.rigid?'<button class="b sm" id="pRot">⟳ Döndür</button>':''}<button class="b sm" id="pDel">🗑 Sil</button>${el.burnt?'<button class="b sm pri" id="pFix">Yenile</button>':''}</div>`;
  c.querySelectorAll('[data-p]').forEach(inp=>{inp.oninput=inp.onchange=()=>{const k=inp.dataset.p;let v=inp.type==='checkbox'?inp.checked:(inp.dataset.s?inp.value:+inp.value);el.props[k]=v;if(k==='latch')el.pressed=v;needBuild=true;VER++;if(inp.type!=='range')renderProps();else{const b=inp.parentNode.querySelector('b');if(b)b.textContent=(+v).toFixed(1)+' V';const t=c.querySelector('.vtxt[data-v="'+k+'"]');if(t)t.value=fmtV(+v,'V');}};});
  c.querySelectorAll('.vtxt').forEach(inp=>{
    const k=inp.dataset.v,u=inp.dataset.u,err=$('#pErr');
    const apply=()=>{const m=setVal(el,inp.value);if(m){inp.classList.add('bad');err.hidden=false;err.textContent=m;return;}renderProps();};
    inp.onchange=apply;
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply();}else if(e.key==='Escape'){inp.value=fmtV(el.props[k],u);inp.classList.remove('bad');err.hidden=true;inp.blur();}};
    inp.oninput=()=>{if(inp.classList.contains('bad')){inp.classList.remove('bad');err.hidden=true;}};
  });
  if($('#pRot'))$('#pRot').onclick=()=>{el.rot=(el.rot+1)&3;needBuild=true;VER++;};
  $('#pDel').onclick=()=>{delEl(el);needBuild=true;};
  if($('#pFix'))$('#pFix').onclick=()=>{el.burnt=false;el._f=0;el.st={};needBuild=true;VER++;renderProps();say('Eleman yenilendi.','ok');};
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
    case 'diode':F.push({t:'info',lines:['1N4007 · 1 A, 1000 V','İleri düşüm ≈ 0.7 V · gümüş halka katot']});break;
    case 'schottky':F.push({t:'info',lines:['1N5819 · 1 A, 40 V','İleri düşüm ≈ 0.3–0.4 V · çok hızlı']});break;
    case 'mos':F.push({t:'info',lines:['IRFZ44N · N kanal, Vth ≈ 3 V','Bacaklar: G (kapı) · D (savak) · S (kaynak)']});break;
    case 'r7805':F.push({t:'info',lines:['Sabit 5 V · dropout ≈ 2 V · akım sınırı ≈ 1 A','Ön yüz: IN · GND · OUT']});break;
    case 'lm317':F.push({t:'info',lines:['Ayarlı · dropout ≈ 2.2 V · akım sınırı ≈ 1.5 A','Ön yüz: ADJ · OUT · IN']});break;
    case 'bat':F.push({t:'info',lines:['9 V · iç direnç ≈ 1.5 Ω']});break;
  }
  return F;
}
/* Canlı ölçüm: uçlar arası gerilim ve (biliniyorsa) akım */
function liveText(el){
  if(el.burnt)return 'Eleman yanmış: devrede değil.';
  if(!MODEL.node||el.type==='wire')return '';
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
function resetSim(){ELS.forEach(e=>{const keep=e.st&&e.st.body?{}:{};e.st=keep;});RING.n=0;RING.head=0;MRING.n=0;MRING.head=0;sim.t=0;needBuild=true;Scope.S.frame=null;}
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
  if(now-lastMeterT>300){lastMeterT=now;lastMeter=meterReading();MM.render(lastMeter);updateSimCard();checkStep();renderMonitor();}
  if(shortWarn&&shortWarn!==loop.lastShort){say('⚠ '+shortWarn,'bad');}loop.lastShort=shortWarn;
  requestAnimationFrame(loop);
}

/* ---------- Deney yardımcıları ---------- */
const mval=()=>lastMeter&&lastMeter.val!=null&&lastMeter.num!=='OL'?lastMeter.val:null;
const inR=(v,a,b)=>v!==null&&v!==undefined&&v>=a&&v<=b;
function cfgGen(i,o){Object.assign(GEN.CH[i],o);GEN.mark();}
function freshAll(){closePop(true);clearBoard();GEN.reset();Scope.reset();MM.S.dial=2;MM.S.sel=0;MM.S.jack='vo';MM.S.hold=false;MM.S.fuseMA=true;MM.S.fuseA=true;PLACE=null;TOOL=null;WIRE0=null;ghost('');resetSim();renderTools();}
const sM=(ch,k)=>{const M=Scope.measure(ch);return M?M[k]:null;};
function sAuto(){if(RING.n<4000||sim.t<0.06)setTimeout(sAuto,250);else Scope.press('auto');}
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
const EXPS=[
 {tab:'1 Buton + LED',title:'Butonla LED yakma',intro:'9 V pil, buton, 680 Ω akım sınırlama direnci ve kırmızı LED seri bağlı. Ohm kanunu: I = (9 − V_LED) / R ≈ (9 − 1.95) / 680 ≈ 10 mA.',
  setup(){X.bat=addEl('bat',{body:[20,150],pins:[H('TP3'),H('TN3')]});wire('TP6','a7');X.btn=part('btn','c7');X.r=part('res','d9',{props:{R:680}});X.led=part('led','b13');X.w=wire('a14','TN14','#111');},
  steps:[
   {t:'Devreyi incele: pil (+) → kırmızı kablo → buton (7–9) → direnç (9–13) → LED (13–14) → siyah kablo → pil (−). Bir deliğin üzerine gelince o deliğe bağlı tüm delikler yeşil yanar.'},
   {t:'Butona bas ve basılı tut: devre kapanır, LED yanar. Ölçüm yaparken butonu basılı tutmak için butonun sağ üstündeki kilit simgesine tıkla (kalıcı bas); kilit kırmızı olur ve buton bırakılana kadar basılı kalır.',act(){X.btn.props.latch=true;X.btn.pressed=true;needBuild=true;VER++;},check:()=>(X.led.st.ia||0)>0.005},
   {t:'LED gerilimi: multimetreyi V⎓ konumuna al. Kırmızı probu LED anoduna (13. sütun), siyah probu katoda (14. sütun) değdir. Buton basılıyken ≈ 1.9–2.0 V okunur.',act(){X.btn.props.latch=true;X.btn.pressed=true;MM.setDial(2);MM.S.jack='vo';clip('mmR','e13');clip('mmB','e14');},check:()=>MM.mtype()==='VDC'&&inR(mval(),1.7,2.3)},
   {t:'Direnç gerilimi: probları direncin uçlarına (9. ve 13. sütun) taşı. ≈ 7 V okunur. Kirchhoff: V_pil ≈ V_R + V_LED.',act(){X.btn.props.latch=true;X.btn.pressed=true;MM.setDial(2);clip('mmR','e9');clip('mmB','e13');},check:()=>MM.mtype()==='VDC'&&inR(mval(),6.5,7.6)},
   {t:'Akım ölçümü (seri): LED katodundaki siyah kabloyu (14 → – rayı) sök. Multimetreyi mA⎓ konumuna al; kırmızı probu 14. sütuna, siyah probu – rayına bağla. Multimetre devreyi tamamlar: ≈ 10 mA.',act(){X.btn.props.latch=true;X.btn.pressed=true;if(X.w){delEl(X.w);X.w=null;}MM.setDial(9);MM.S.jack='vo';clip('mmR','e14');clip('mmB','TN16');needBuild=true;},check:()=>MM.mtype()==='I_MA'&&inR(mval(),0.008,0.0125)},
   {t:'Kendin dene: direnci seçip 330 Ω yap: akım ≈ 21 mA\'e çıkar, LED parlar. Direnci silip LED\'i doğrudan pile bağlarsan LED yanar (gerçekte de!). Yanan elemanı seçip "Yenile" diyebilirsin.'}
  ]},
 {tab:'2 Pot + LED',title:'Potansiyometre ile LED parlaklığı',intro:'10 kΩ potansiyometre ayarlı direnç (reosta) olarak kullanılıyor: uç (7) ile orta uç (8) arası direnç düğmeyle 0–10 kΩ değişir. 330 Ω koruma direnci, pot sıfıra gelince LED\'i korur.',
  setup(){X.bat=addEl('bat',{body:[20,150],pins:[H('TP3'),H('TN3')]});X.w1=wire('TP6','a7');X.pot=part('pot','c7',{props:{R:10000,pos:0.5}});part('res','e8',{props:{R:330}});X.led=part('led','b12');X.w=wire('a13','TN13','#111');X.mn=1;X.mx=0;},
  steps:[
   {t:'Devre: pil (+) → pot ucu (7) → pot sürgüsü (8) → 330 Ω → LED → pil (−). Potun 3. ucu (9) boşta: pot reosta olarak çalışıyor.'},
   {t:'Pot düğmesini fareyle sürükleyerek çevir (sağa/yukarı: artır). LED parlaklığı değişir. Hem çok parlak hem çok sönük konuma getir.',act(){X.pot.props.pos=0.02;needBuild=true;VER++;},check:()=>{const i=X.led.st.ia||0;X.mn=Math.min(X.mn,i);X.mx=Math.max(X.mx,i);return X.mx>0.012&&X.mn<0.004;}},
   {t:'Akımı ölç: LED katodundaki siyah kabloyu (13 → – rayı) sök, multimetreyi mA⎓ konumunda seri bağla (kırmızı: 13. sütun, siyah: – rayı). Potu çevirdikçe akım 0.7 mA ile 21 mA arasında değişir.',act(){if(X.w){delEl(X.w);X.w=null;}MM.setDial(9);MM.S.jack='vo';clip('mmR','e13');clip('mmB','TN15');needBuild=true;},check:()=>MM.mtype()==='I_MA'&&inR(mval(),0.0003,0.03)},
   {t:'Potu sıfır konumuna getir: I ≈ (9 − 1.95) / 330 ≈ 21 mA. Koruma direnci olmasaydı akım sadece LED\'in iç direnciyle sınırlanırdı ve LED yanardı.',act(){X.pot.props.pos=0;needBuild=true;VER++;},check:()=>inR(mval(),0.018,0.024)},
   {t:'Pot direncini ölç: pilin bağlantı kablosunu (+ ray → 7) sök, multimetreyi Ω konumuna al, probları potun 7. ve 8. sütununa değdir. Düğmeyi çevirince değer değişir. Direnç her zaman ENERJİSİZ devrede ölçülür.',act(){if(X.w1){delEl(X.w1);X.w1=null;}MM.setDial(4);MM.S.sel=0;clip('mmR','e7');clip('mmB','d8');X.pot.props.pos=0.5;needBuild=true;VER++;},check:()=>MM.mtype()==='R'&&lastMeter&&lastMeter.num!=='OL'}
  ]},
 {tab:'3 Yarım dalga',title:'Yarım dalga doğrultmaç',intro:'Trafonun 12 V rms çıkışı (tepe ≈ 17 V) bir 1N4007 diyot ve 1 kΩ yükle doğrultuluyor. Diyot sadece pozitif yarım periyotta iletir. Ortalama: V_dc ≈ V_p / π. Filtre kondansatörü dalgalanmayı azaltır: ΔV ≈ I / (f·C).',
  setup(){addEl('trafo',{body:[10,150],pins:[H('a7'),H('BN4'),null]});part('diode','c7');part('res','d11',{props:{R:1000}});wire('e15','BN15','#111');clip('s1T','e7');clip('s1G','BN6');clip('s2T','e11');clip('s2G','BN8');Scope.S.ch[1].on=true;},
  steps:[
   {t:'Trafonun A ucu 7. sütunda, orta ucu (CT) – rayında. Diyot 7→11, yük direnci 11→15. Osiloskop CH1 trafo çıkışını, CH2 yük gerilimini ölçüyor; toprak klipsleri – rayında.'},
   {t:'Osiloskopta AUTO\'ya bas. CH1\'de sinüs, CH2\'de sadece pozitif yarım dalgalar görünür.',act(){sAuto();},check:()=>Scope.S.status==="T'D"},
   {t:'CH2 tepe değeri: Measure ile Vmax\'ı ölç. ≈ 17 − 0.8 ≈ 16.2 V (diyot düşümü). Negatif yarım periyotta çıkış 0 V.',act(){Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vavg','freq','period'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(1,'vmax'),15,17)},
   {t:'Multimetreyi V⎓ konumunda çıkışa bağla (kırmızı: 11. sütun = diyot katodu, siyah: – rayı). Ortalama gerilim ≈ V_p/π ≈ 5.1 V okunur.',act(){MM.setDial(2);MM.S.jack='vo';clip('mmR','b11');clip('mmB','BN12');},check:()=>MM.mtype()==='VDC'&&inR(mval(),4.5,5.8)},
   {t:'Filtre: 100 μF elektrolitik kondansatörü çıkışa bağla (+ ucu 11. sütun, – ucu kabloyla – rayına). Çıkış düzleşir; ortalama ≈ 15 V, dalgalanma ≈ 3 V (osiloskopta gör).',act(){if(!X.cap){X.cap=part('ecap','a11',{props:{C:100e-6,Vmax:25}});X.cw=wire('b12','BN13','#111');}needBuild=true;},check:()=>inR(mval(),12,16.5)},
   {t:'Kondansatörü seçip 1000 μF yap: dalgalanma ≈ 0.3 V\'a düşer. Osiloskopta CH2\'yi AC kuplaja alırsan dalgalanmayı büyütüp görebilirsin.',act(){if(X.cap){X.cap.props.C=1000e-6;needBuild=true;VER++;}},check:()=>X.cap&&X.cap.props.C>=470e-6&&inR(mval(),15,16.8)}
  ]},
 {tab:'4 Orta uçlu tam dalga',title:'Orta uçlu tam dalga doğrultmaç',intro:'Orta uçlu trafonun iki yarısı ters fazlıdır. D1 pozitif, D2 negatif yarım periyotta iletir; yük her iki yarım periyotta da aynı yönde akım alır. Çıkış frekansı 100 Hz, V_dc ≈ 2·V_p/π.',
  setup(){addEl('trafo',{body:[10,150],pins:[H('a7'),H('BN4'),H('f7')]});part('diode','c7');part('diode','h7');wire('e11','f11','#1d4ed8');part('res','b11',{props:{R:1000}});wire('a15','BN15','#111');clip('s1T','e7');clip('s1G','BN6');clip('s2T','d11');clip('s2G','BN9');Scope.S.ch[1].on=true;},
  steps:[
   {t:'A ucu üst yarıda (7), B ucu alt yarıda (7), orta uç – rayında. D1 (üst) ve D2 (alt) katotları 11. sütunda birleşiyor (mavi kablo). Yük 11→15.'},
   {t:'Osiloskopta AUTO: CH2\'de her iki yarım periyot da pozitif. Tepe ≈ 16.2 V.',act(){sAuto();},check:()=>Scope.S.status==="T'D"},
   {t:'Çıkış frekansını ölç: Measure → Freq (CH2). Giriş 50 Hz, çıkış 100 Hz.',act(){Scope.S.sel=1;Scope.S.meas=['freq','period','vmax','vavg'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(1,'freq'),90,110)},
   {t:'Multimetre V⎓ ile ortalama (kırmızı: 11. sütun, siyah: – rayı): ≈ 2·V_p/π ≈ 10.3 V (yarım dalganın iki katı).',act(){MM.setDial(2);MM.S.jack='vo';clip('mmR','a11');clip('mmB','BN13');},check:()=>MM.mtype()==='VDC'&&inR(mval(),9.3,11.3)},
   {t:'100 μF filtre ekle: dalgalanma frekansı 100 Hz olduğu için yarım dalgaya göre yarı yarıya azalır (≈1.5 V).',act(){if(!X.cap){X.cap=part('ecap','i11',{props:{C:100e-6,Vmax:25}});wire('j12','BN17','#111');}needBuild=true;},check:()=>inR(mval(),13,16.8)}
  ]},
 {tab:'5 Köprü doğrultmaç',title:'Köprü (tam dalga) doğrultmaç',intro:'Dört diyotlu köprü orta uç gerektirmez. Her yarım periyotta iki diyot iletir, bu yüzden düşüm ≈ 2 × 0.8 V. DİKKAT: osiloskop toprağı şebeke toprağıdır; köprüde yanlış noktaya takılan toprak klipsi bir diyotu kısa devre eder!',
  setup(){addEl('trafo',{body:[10,150],pins:[H('a7'),H('f7'),null]});part('diode','c7');part('diode','h7');wire('e11','f11','#1d4ed8');part('diode','b3');part('diode','i3');wire('e3','f3','#111');wire('j3','BN3','#111');part('res','a11',{props:{R:1000}});wire('c15','BN15','#111');clip('s1T','d11');clip('s1G','BN6');},
  steps:[
   {t:'Trafonun A ucu üst yarıda (7), orta ucu (CT) alt yarıda (7): 12 V rms. D1 (A→+) ve D2 (CT→+) katotları 11. sütunda (+ çıkış). D3 (–→A) ve D4 (–→CT) anotları 3. sütunda (– çıkış, – rayına bağlı). Trafonun B ucu boşta.'},
   {t:'Osiloskopta AUTO: tam dalga doğrultulmuş çıkış. Tepe ≈ 17 − 1.6 ≈ 15.4 V.',act(){sAuto();Scope.S.meas=['vmax','vavg','freq'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(0,'vmax'),14.3,16.3)},
   {t:'Multimetre V⎓ (kırmızı: 11. sütun = + çıkış, siyah: – rayı): ortalama ≈ 9.6 V (iki diyot düşümü yüzünden orta uçludan biraz düşük).',act(){MM.setDial(2);MM.S.jack='vo';clip('mmR','b11');clip('mmB','BN13');},check:()=>MM.mtype()==='VDC'&&inR(mval(),8.6,10.6)},
   {t:'HATALI ÖLÇÜM DENEMESİ: CH2\'yi açıp ucunu A\'ya (7 üst), toprak klipsini trafonun diğer ucuna (7 alt) takıyoruz. Toprak klipsi – rayıyla aynı şebeke toprağına bağlı olduğu için bu uç toprağa kısa devre olur: D4 kısa devre edilir, her yarım periyotta trafo çok büyük akım verir ve bir diyot yanar!',act(){Scope.S.ch[1].on=true;clip('s2T','d7');clip('s2G','g7');},check:()=>true},
   {t:'Doğrusu: CH2 toprak klipsini çıkar (park yerine geri sürükle) ve yanan diyotu seçip "Yenile" de. Köprüde trafo uçlarını ölçmek için iki kanalla fark ölçümü (CH1 − CH2) ya da yalıtımlı (diferansiyel) prob kullanılır.',act(){clip('s2G',null);clip('s2T',null);Scope.S.ch[1].on=false;ELS.forEach(e=>{if(e.burnt){e.burnt=false;e._f=0;e.st={};}});needBuild=true;VER++;},check:()=>!CLIPS.s2G.h}
  ]},
 {tab:'6 Kırpıcılar',title:'Diyotlu kırpıcı devreler',intro:'Jeneratörden 1 kHz sinüs; 1 kΩ seri direnç ve diyot(lar). Diyot iletime geçtiğinde çıkış o seviyede "kırpılır". Paralel kırpıcıda kırpma seviyesi ≈ 0.7 V (+ polarma), zenerli çift kırpıcıda ±(Vz + 0.7).',
  setup(){cfgGen(0,{on:true,wave:'sine',freq:1000,amp:10,off:0});clip('g1R','c5');clip('g1B','BN3');clip('s1T','e5');clip('s1G','BN6');clip('s2T','e9');clip('s2G','BN8');Scope.S.ch[1].on=true;setVariant('A');},
  steps:[
   {t:'Paralel pozitif kırpıcı: 1 kΩ (5→9) ve diyot (anot 9, katot 13 → – rayı). Pozitif yarım periyotta diyot iletir: çıkış +0.7 V\'ta kırpılır. AUTO\'ya bas.',act(){setVariant('A');sAuto();Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vpp'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(1,'vmax'),0.5,0.95)},
   {t:'Paralel negatif kırpıcı: diyot ters çevrildi (anot – rayında). Bu kez negatif tepeler −0.7 V\'ta kırpılır.',act(){setVariant('B');Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vpp'];},check:()=>inR(sM(1,'vmin'),-0.95,-0.5)},
   {t:'Polarmalı kırpıcı: diyot katodu – rayı yerine 3 V DC kaynağa bağlandı. Kırpma seviyesi = 3 + 0.7 ≈ 3.7 V. DC kaynağın gerilimini değiştir (V+/V−) ve kırpma seviyesinin değiştiğini gör.',act(){setVariant('C');Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vpp'];},check:()=>inR(sM(1,'vmax'),3.3,4.1)},
   {t:'Zenerli çift kırpıcı: sırt sırta iki 5.1 V zener. Jeneratör genliği 16 Vpp. Çıkış ±(5.1 + 0.7) ≈ ±5.8 V\'ta iki yönden kırpılır.',act(){setVariant('D');sAuto();Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vpp'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(1,'vmax'),5.3,6.3)&&inR(sM(1,'vmin'),-6.3,-5.3)},
   {t:'Seri kırpıcı: diyot jeneratör ile çıkış arasında seri, 1 kΩ yük – rayına. Sadece pozitif yarım periyotlar geçer (≈ yarım dalga doğrultmaç); tepe ≈ 5 − 0.7 V.',act(){setVariant('E');sAuto();Scope.S.sel=1;Scope.S.meas=['vmax','vmin','vpp'];Scope.S.left=0;Scope.S.menu='meas';},check:()=>inR(sM(1,'vmin'),-0.3,0.1)&&inR(sM(1,'vmax'),3.8,4.8)}
  ]},
 {tab:'7 DC kıyıcı',title:'DC kıyıcı (R yüklü)',intro:'MOSFET bir anahtar gibi açılıp kapanarak 12 V\'u yüke parça parça uygular. Görev oranı D = t_on / T ise yükteki ortalama gerilim V_ort = D · V_s. MOSFET\'in kapısını jeneratör sürer (0–10 V PWM).',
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
 {tab:'8 Buck kıyıcı',title:'LC filtreli kıyıcı (buck)',intro:'Kıyıcının çıkışına bobin ve kondansatör eklenince darbeli gerilim düz DC\'ye dönüşür (buck dönüştürücü). Anahtar kapalıyken bobin enerji depolar; açıkken Schottky diyot üzerinden akım devam eder (serbest geçiş). İdeal: V_çıkış = D · V_giriş.',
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
  ]}
];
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
const TABS=[...EXPS.map((e,i)=>({tab:e.tab,i})),{tab:'Serbest kurma',i:'free'}];
const chips=$('#chips');
TABS.forEach((t,idx)=>{const b=document.createElement('button');b.textContent=t.tab;b.dataset.i=idx;b.onclick=()=>openTab(idx);chips.appendChild(b);});
function openTab(idx){
  chips.querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.i===idx));
  const t=TABS[idx];freshAll();Object.keys(X).forEach(k=>delete X[k]);
  if(t.i==='free'){G2.mode='free';renderFree();say('Serbest kurma: sağdaki Bileşenler panelinden bir kartı breadboard\'a sürükle.');}
  else{G2.mode='exp';G2.exp=t.i;G2.step=0;G2.done={};EXPS[t.i].setup();needBuild=true;VER++;renderLesson();say('');}
  histReset();
}
function goStep(n){G2.step=n;renderLesson();}
function renderLesson(){
  const E=EXPS[G2.exp],st=E.steps[G2.step],last=G2.step===E.steps.length-1;
  $('#lessonCard').innerHTML=`<div class="stepno">Deney ${G2.exp+1} · Adım ${G2.step+1}/${E.steps.length}</div><h2>${E.title}</h2>
   <details${G2.step===0?' open':''}><summary>Teori</summary>${E.schem?`<div class="schbox">${E.schem}</div>`:''}<p class="intro">${E.intro}</p></details>
   <p>${st.t}</p><div id="chk" class="chk"></div>
   <div class="row"><button class="b" id="pv" ${G2.step===0?'disabled':''}>◀ Önceki</button>${st.act?'<button class="b" id="dm">▶ Göster</button>':''}<button class="b pri" id="nx">${last?(G2.exp<EXPS.length-1?'Sonraki deney ▶':'Serbest kurmaya geç ▶'):'Sonraki ▶'}</button></div>
   <div class="steps">${E.steps.map((s,i)=>`<span class="dot${i===G2.step?' cur':''}${G2.done[i]?' ok':''}" data-s="${i}" title="Adım ${i+1}">${i+1}</span>`).join('')}</div>`;
  $('#pv').onclick=()=>goStep(G2.step-1);
  if(st.act)$('#dm').onclick=()=>{st.act();needBuild=true;VER++;say('Adım uygulandı. Sonucu cihazlarda gözle.','ok');};
  $('#nx').onclick=()=>{if(!last)goStep(G2.step+1);else openTab(G2.exp<EXPS.length-1?G2.exp+1:TABS.length-1);};
  $('#lessonCard').querySelectorAll('[data-s]').forEach(d=>d.onclick=()=>goStep(+d.dataset.s));
  checkStep();
}
function checkStep(){
  if(G2.mode!=='exp')return;const st=EXPS[G2.exp].steps[G2.step],c=$('#chk');if(!c)return;
  if(!st.check){c.innerHTML='';return;}
  let ok=false;try{ok=!!st.check();}catch(e){ok=false;}
  if(ok&&!G2.done[G2.step]){G2.done[G2.step]=true;const d=$(`#lessonCard [data-s="${G2.step}"]`);if(d)d.classList.add('ok');}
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
function miniTrace(){
  const S=Scope.S,fr=S.frame,on=[0,1].filter(i=>S.ch[i].on);
  if(!fr||!on.length)return '<div class="mempty">Görüntü yok</div>';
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
  const S=Scope.S,m=MM.mtype(),R=lastMeter;
  const mmVal=!R||R.off?'—':`${R.num} ${R.unit}`;
  let h=`<div class="mhead"><span class="stepno">Ölçüm izleme</span><span class="mstat">${S.status}</span></div>`;
  h+=`<div class="mblk"><div class="mt">Multimetre · ${MMNAME[m]||m}</div><div class="mbig">${mmVal}</div><div class="msub">Kırmızı (${MM.S.jack==='10A'?'10A':'VΩmA'}): ${where('mmR')} · Siyah: ${where('mmB')}${!MM.S.fuseMA||!MM.S.fuseA?' · <b class="off">sigorta atık</b>':''}</div></div>`;
  h+=`<div class="mblk"><div class="mt">Osiloskop · ${Scope.siFmt(Scope.TD[S.ti],'s')}/div · tetik CH${S.trig.src+1}</div>${miniTrace()}`;
  [0,1].forEach(i=>{const ch=S.ch[i],M=ch.on?Scope.measure(i):null,col=Scope.COL[i];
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
   <p>1) Sağdaki <b>Bileşenler</b> panelinden bir kartı breadboard'a sürükleyip bırak ya da karta tıklayıp sonra bir deliğe tıkla (R ile döndür, Esc ile bitir). Kategori listesi ve arama kutusuyla elemanı hızla bul. 2) "Kablo" ile iki delik arasına atlama kablosu çek. 3) Pil/DC kaynak/trafo uçlarını, cihaz problarını ve klipslerini sürükleyip deliklere tak.</p>
   <p style="font-size:.88rem;color:var(--sub)">İpucu: Bir deliğin üzerine gelince o deliğe bağlı tüm delikler yeşil yanar. Elemanı seçip Del ile silebilirsin. Gerçekteki gibi: seri direnç olmadan LED yanar, aşırı güçte direnç yanar, akım konumunda gerilim ölçersen sigorta atar.</p>`;
}

/* ---------- Başlat ---------- */
buildStatic();
board.innerHTML=`<g id="bstatic">${BOARD_STATIC}</g><g id="hl"></g><g id="bdyn"></g><g id="ghost"></g>`;
Scope.init(Object.assign({root:$('#scopeRoot'),say:(m,t)=>say(m,t),info:(t,b)=>info(t,b)},scopeHost));
MM.init({svg:$('#mmSvg'),info:(t,b)=>info(t,b),say:(m,t)=>say(m,t),change:()=>{needBuild=true;}});
renderTools();renderProps();
openTab(0);
requestAnimationFrame(loop);
