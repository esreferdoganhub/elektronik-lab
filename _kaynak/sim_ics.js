/* ================= Sayısal entegre kütüphanesi + canlı datasheet görüntüleyici ================= */
const IC_LIB=(function(){
'use strict';

/* ---- Ortak yardımcılar ---- */
const TTL_HI=4.2,L_TH=1.4;
const rdBit=(x,nd,gnd)=>((x[nd]-x[gnd])>=L_TH)?1:0;

/* ---- İç mantık şeması SVG üreticileri (Datasheet gövdesi için) ---- */
const G={
  and:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-11 -9H1A9 9 0 0 1 1 9H-11Z" fill="#eef6ff" stroke="#1e3a5f" stroke-width="1.5" stroke-linejoin="round"/></g>`,
  nand:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-11 -9H-1A9 9 0 0 1 -1 9H-11Z" fill="#eff6ff" stroke="#1e3a5f" stroke-width="1.5" stroke-linejoin="round"/><circle cx="10.5" cy="0" r="2.5" fill="#fff" stroke="#1e3a5f" stroke-width="1.4"/></g>`,
  or:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-12 -9Q-2 -9 10 0Q-2 9 -12 9Q-6 0 -12 -9Z" fill="#ecfdf5" stroke="#14532d" stroke-width="1.5" stroke-linejoin="round"/></g>`,
  nor:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-13 -9Q-3 -9 8 0Q-3 9 -13 9Q-7 0 -13 -9Z" fill="#ecfdf5" stroke="#14532d" stroke-width="1.5" stroke-linejoin="round"/><circle cx="10.7" cy="0" r="2.5" fill="#fff" stroke="#14532d" stroke-width="1.4"/></g>`,
  xor:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-15 -9Q-9 0 -15 9" fill="none" stroke="#4c1d95" stroke-width="1.5" stroke-linecap="round"/><path d="M-11 -9Q-1 -9 10 0Q-1 9 -11 9Q-5 0 -11 -9Z" fill="#f5f3ff" stroke="#4c1d95" stroke-width="1.5" stroke-linejoin="round"/></g>`,
  not:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 -7L6 0L-9 7Z" fill="#fffbeb" stroke="#78350f" stroke-width="1.5" stroke-linejoin="round"/><circle cx="8.6" cy="0" r="2.3" fill="#fff" stroke="#78350f" stroke-width="1.4"/></g>`
};

/* ---- 4x 2-girişli kapı şeması (74LS08 / 32 / 00 / 86 standart pin sırası) ---- */
function quadGateInner(type,px,pyBot,pyTop){
  const g=G[type];
  let s='';
  [[0,1,2],[3,4,5],[1,2,0],[4,5,3]].forEach(([ia,ib,iy],idx)=>{
    const top=idx>=2;
    const xA=px(top?13-ia:ia),xB=px(top?13-ib:ib),xY=px(top?13-iy:iy);
    const xL=Math.min(xA,xB),xR=Math.max(xA,xB),gx=(xL+xR)/2;
    if(!top){
      const y0=pyBot-14,gy=pyBot-38;
      s+=`<path d="M${xL} ${y0}V${pyBot-23}H${gx-4.5}V${gy+8}M${xR} ${y0}V${pyBot-23}H${gx+4.5}V${gy+8}" fill="none" stroke="#475569" stroke-width="1.25" stroke-linejoin="round"/>`;
      s+=`<path d="M${gx} ${gy-10}V${gy-18}H${xY}V${y0}" fill="none" stroke="#1d6fa5" stroke-width="1.35" stroke-linejoin="round"/>`;
      s+=`<g transform="translate(${gx} ${gy}) rotate(-90)">${g(0,0,0.92)}</g>`;
    }else{
      const y0=pyTop+14,gy=pyTop+38;
      s+=`<path d="M${xL} ${y0}V${pyTop+23}H${gx-4.5}V${gy-8}M${xR} ${y0}V${pyTop+23}H${gx+4.5}V${gy-8}" fill="none" stroke="#475569" stroke-width="1.25" stroke-linejoin="round"/>`;
      s+=`<path d="M${gx} ${gy+10}V${gy+18}H${xY}V${y0}" fill="none" stroke="#1d6fa5" stroke-width="1.35" stroke-linejoin="round"/>`;
      s+=`<g transform="translate(${gx} ${gy}) rotate(90)">${g(0,0,0.92)}</g>`;
    }
  });
  return s;
}
/* ---- 74LS02 NOR özel pin sırası (1=1Y,2=1A,3=1B ...) ---- */
function quadNorInner(px,pyBot,pyTop){
  let s='';
  [[1,2,0],[4,5,3],[0,1,2],[3,4,5]].forEach(([ia,ib,iy],idx)=>{
    const top=idx>=2;
    const xA=px(top?13-ia:ia),xB=px(top?13-ib:ib),xY=px(top?13-iy:iy);
    const xL=Math.min(xA,xB),xR=Math.max(xA,xB),gx=(xL+xR)/2;
    if(!top){
      const y0=pyBot-14,gy=pyBot-38;
      s+=`<path d="M${xL} ${y0}V${pyBot-23}H${gx-4.5}V${gy+8}M${xR} ${y0}V${pyBot-23}H${gx+4.5}V${gy+8}" fill="none" stroke="#475569" stroke-width="1.25" stroke-linejoin="round"/>`;
      s+=`<path d="M${gx} ${gy-10}V${gy-18}H${xY}V${y0}" fill="none" stroke="#1d6fa5" stroke-width="1.35" stroke-linejoin="round"/>`;
      s+=`<g transform="translate(${gx} ${gy}) rotate(-90)">${G.nor(0,0,0.92)}</g>`;
    }else{
      const y0=pyTop+14,gy=pyTop+38;
      s+=`<path d="M${xL} ${y0}V${pyTop+23}H${gx-4.5}V${gy-8}M${xR} ${y0}V${pyTop+23}H${gx+4.5}V${gy-8}" fill="none" stroke="#475569" stroke-width="1.25" stroke-linejoin="round"/>`;
      s+=`<path d="M${gx} ${gy+10}V${gy+18}H${xY}V${y0}" fill="none" stroke="#1d6fa5" stroke-width="1.35" stroke-linejoin="round"/>`;
      s+=`<g transform="translate(${gx} ${gy}) rotate(90)">${G.nor(0,0,0.92)}</g>`;
    }
  });
  return s;
}
/* ---- 74LS04 Hex Inverter iç şeması ---- */
function hexNotInner(px,pyBot,pyTop){
  let s='';
  [[0,1,0],[2,3,0],[4,5,0],[8,7,1],[10,9,1],[12,11,1]].forEach(([ia,iy,top])=>{
    const xA=px(top?13-ia:ia),xY=px(top?13-iy:iy),gx=(xA+xY)/2;
    if(!top){
      const y0=pyBot-14,gy=pyBot-37;
      s+=`<path d="M${xA} ${y0}V${pyBot-22}H${gx}V${gy+8}" fill="none" stroke="#475569" stroke-width="1.25" stroke-linejoin="round"/>`;
      s+=`<path d="M${gx} ${gy-9}V${gy-17}H${xY}V${y0}" fill="none" stroke="#1d6fa5" stroke-width="1.35" stroke-linejoin="round"/>`;
      s+=`<g transform="translate(${gx} ${gy}) rotate(-90)">${G.not(0,0,0.88)}</g>`;
    }else{
      const y0=pyTop+14,gy=pyTop+37;
      s+=`<path d="M${xA} ${y0}V${pyTop+22}H${gx}V${gy-8}" fill="none" stroke="#475569" stroke-width="1.25" stroke-linejoin="round"/>`;
      s+=`<path d="M${gx} ${gy+9}V${gy+17}H${xY}V${y0}" fill="none" stroke="#1d6fa5" stroke-width="1.35" stroke-linejoin="round"/>`;
      s+=`<g transform="translate(${gx} ${gy}) rotate(90)">${G.not(0,0,0.88)}</g>`;
    }
  });
  return s;
}

const P=(n,name,dir,desc)=>({n,name,dir,desc});

const SPECS={
 ic7408:{
   code:'74LS08',short:'4× AND',name:'74LS08 · 4× 2 Girişli AND Kapısı',pkg:'DIP-14',np:14,vcc:14,gnd:7,
   supply:'4.75 – 5.25 V (TTL)',
   summary:'İçinde birbirinden bağımsız dört adet 2 girişli VE (AND) kapısı bulunur. Tüm girişler 1 olduğunda çıkış 1 (HIGH) olur.',
   pins:[
     P(1,'1A','in','1. kapı A girişi'),P(2,'1B','in','1. kapı B girişi'),P(3,'1Y','out','1. kapı çıkışı (1A·1B)'),
     P(4,'2A','in','2. kapı A girişi'),P(5,'2B','in','2. kapı B girişi'),P(6,'2Y','out','2. kapı çıkışı (2A·2B)'),
     P(7,'GND','gnd','Toprak (0 V)'),
     P(8,'3Y','out','3. kapı çıkışı (3A·3B)'),P(9,'3A','in','3. kapı A girişi'),P(10,'3B','in','3. kapı B girişi'),
     P(11,'4Y','out','4. kapı çıkışı (4A·4B)'),P(12,'4A','in','4. kapı A girişi'),P(13,'4B','in','4. kapı B girişi'),
     P(14,'VCC','vcc','Besleme (+5 V)')
   ],
   truth:{h:['A','B','Y = A·B'],r:[['0','0','0'],['0','1','0'],['1','0','0'],['1','1','1']],note:'TTL girişi boş bırakılırsa 1 okunur.'},
   inner:(px,pb,pt)=>quadGateInner('and',px,pb,pt),
   eval(x,vcc,gnd,st){
     const b=n=>rdBit(x,n,gnd);
     st.outs={p3:b(st.n[1])&b(st.n[2]),p6:b(st.n[4])&b(st.n[5]),p8:b(st.n[9])&b(st.n[10]),p11:b(st.n[12])&b(st.n[13])};
   }
 },
 ic7432:{
   code:'74LS32',short:'4× OR',name:'74LS32 · 4× 2 Girişli OR Kapısı',pkg:'DIP-14',np:14,vcc:14,gnd:7,
   supply:'4.75 – 5.25 V (TTL)',
   summary:'Dört adet bağımsız 2 girişli VEYA (OR) kapısı içerir. Girişlerden en az biri 1 ise çıkış 1 olur.',
   pins:[
     P(1,'1A','in','1. kapı A girişi'),P(2,'1B','in','1. kapı B girişi'),P(3,'1Y','out','1. kapı çıkışı (1A+1B)'),
     P(4,'2A','in','2. kapı A girişi'),P(5,'2B','in','2. kapı B girişi'),P(6,'2Y','out','2. kapı çıkışı (2A+2B)'),
     P(7,'GND','gnd','Toprak (0 V)'),
     P(8,'3Y','out','3. kapı çıkışı (3A+3B)'),P(9,'3A','in','3. kapı A girişi'),P(10,'3B','in','3. kapı B girişi'),
     P(11,'4Y','out','4. kapı çıkışı (4A+4B)'),P(12,'4A','in','4. kapı A girişi'),P(13,'4B','in','4. kapı B girişi'),
     P(14,'VCC','vcc','Besleme (+5 V)')
   ],
   truth:{h:['A','B','Y = A+B'],r:[['0','0','0'],['0','1','1'],['1','0','1'],['1','1','1']],note:'TTL girişi boş kalırsa 1 sayılır; 0 için GND/0 verin.'},
   inner:(px,pb,pt)=>quadGateInner('or',px,pb,pt),
   eval(x,vcc,gnd,st){
     const b=n=>rdBit(x,n,gnd);
     st.outs={p3:b(st.n[1])|b(st.n[2]),p6:b(st.n[4])|b(st.n[5]),p8:b(st.n[9])|b(st.n[10]),p11:b(st.n[12])|b(st.n[13])};
   }
 },
 ic7400:{
   code:'74LS00',short:'4× NAND',name:'74LS00 · 4× 2 Girişli NAND Kapısı',pkg:'DIP-14',np:14,vcc:14,gnd:7,
   supply:'4.75 – 5.25 V (TTL)',
   summary:'Dört adet VE-DEĞİL (NAND) kapısı içerir. Evrensel kapıdır: yalnızca NAND kullanarak NOT, AND, OR ve mandal kurulabilir.',
   pins:[
     P(1,'1A','in','1. kapı A girişi'),P(2,'1B','in','1. kapı B girişi'),P(3,'1Y','out','1. kapı çıkışı (1A·1B)′'),
     P(4,'2A','in','2. kapı A girişi'),P(5,'2B','in','2. kapı B girişi'),P(6,'2Y','out','2. kapı çıkışı (2A·2B)′'),
     P(7,'GND','gnd','Toprak (0 V)'),
     P(8,'3Y','out','3. kapı çıkışı (3A·3B)′'),P(9,'3A','in','3. kapı A girişi'),P(10,'3B','in','3. kapı B girişi'),
     P(11,'4Y','out','4. kapı çıkışı (4A·4B)′'),P(12,'4A','in','4. kapı A girişi'),P(13,'4B','in','4. kapı B girişi'),
     P(14,'VCC','vcc','Besleme (+5 V)')
   ],
   truth:{h:['A','B','Y = (A·B)′'],r:[['0','0','1'],['0','1','1'],['1','0','1'],['1','1','0']],note:'Girişleri birleştirilirse NOT kapısı olur.'},
   inner:(px,pb,pt)=>quadGateInner('nand',px,pb,pt),
   eval(x,vcc,gnd,st){
     const b=n=>rdBit(x,n,gnd);
     st.outs={p3:!(b(st.n[1])&b(st.n[2]))?1:0,p6:!(b(st.n[4])&b(st.n[5]))?1:0,p8:!(b(st.n[9])&b(st.n[10]))?1:0,p11:!(b(st.n[12])&b(st.n[13]))?1:0};
   }
 },
 ic7402:{
   code:'74LS02',short:'4× NOR',name:'74LS02 · 4× 2 Girişli NOR Kapısı',pkg:'DIP-14',np:14,vcc:14,gnd:7,
   supply:'4.75 – 5.25 V (TTL)',
   summary:'Dört adet VEYA-DEĞİL (NOR) kapısı içerir. Dikkat: 74LS00/08\'den farklı olarak her kapının çıkışı soldadır (Pin 1, 4, 10, 13)!',
   pins:[
     P(1,'1Y','out','1. kapı çıkışı (1A+1B)′'),P(2,'1A','in','1. kapı A girişi'),P(3,'1B','in','1. kapı B girişi'),
     P(4,'2Y','out','2. kapı çıkışı (2A+2B)′'),P(5,'2A','in','2. kapı A girişi'),P(6,'2B','in','2. kapı B girişi'),
     P(7,'GND','gnd','Toprak (0 V)'),
     P(8,'3A','in','3. kapı A girişi'),P(9,'3B','in','3. kapı B girişi'),P(10,'3Y','out','3. kapı çıkışı (3A+3B)′'),
     P(11,'4A','in','4. kapı A girişi'),P(12,'4B','in','4. kapı B girişi'),P(13,'4Y','out','4. kapı çıkışı (4A+4B)′'),
     P(14,'VCC','vcc','Besleme (+5 V)')
   ],
   truth:{h:['A','B','Y = (A+B)′'],r:[['0','0','1'],['0','1','0'],['1','0','0'],['1','1','0']],note:'74LS02 pin sırası terstir: çıkışlar 1, 4, 10, 13.'},
   inner:(px,pb,pt)=>quadNorInner(px,pb,pt),
   eval(x,vcc,gnd,st){
     const b=n=>rdBit(x,n,gnd);
     st.outs={p1:!(b(st.n[2])|b(st.n[3]))?1:0,p4:!(b(st.n[5])|b(st.n[6]))?1:0,p10:!(b(st.n[8])|b(st.n[9]))?1:0,p13:!(b(st.n[11])|b(st.n[12]))?1:0};
   }
 },
 ic7404:{
   code:'74LS04',short:'6× NOT',name:'74LS04 · 6× Tersleyici (NOT) Kapısı',pkg:'DIP-14',np:14,vcc:14,gnd:7,
   supply:'4.75 – 5.25 V (TTL)',
   summary:'Altı adet bağımsız DEĞİL (Inverter) kapısı içerir. Giriş 0 iken çıkış 1, giriş 1 iken çıkış 0 olur.',
   pins:[
     P(1,'1A','in','1. kapı girişi'),P(2,'1Y','out','1. kapı çıkışı (1A′)'),
     P(3,'2A','in','2. kapı girişi'),P(4,'2Y','out','2. kapı çıkışı (2A′)'),
     P(5,'3A','in','3. kapı girişi'),P(6,'3Y','out','3. kapı çıkışı (3A′)'),
     P(7,'GND','gnd','Toprak (0 V)'),
     P(8,'4Y','out','4. kapı çıkışı (4A′)'),P(9,'4A','in','4. kapı girişi'),
     P(10,'5Y','out','5. kapı çıkışı (5A′)'),P(11,'5A','in','5. kapı girişi'),
     P(12,'6Y','out','6. kapı çıkışı (6A′)'),P(13,'6A','in','6. kapı girişi'),
     P(14,'VCC','vcc','Besleme (+5 V)')
   ],
   truth:{h:['A','Y = A′'],r:[['0','1'],['1','0']],note:'6 bağımsız tersleyici.'},
   inner:(px,pb,pt)=>hexNotInner(px,pb,pt),
   eval(x,vcc,gnd,st){
     const b=n=>rdBit(x,n,gnd);
     st.outs={p2:b(st.n[1])^1,p4:b(st.n[3])^1,p6:b(st.n[5])^1,p8:b(st.n[9])^1,p10:b(st.n[11])^1,p12:b(st.n[13])^1};
   }
 },
 ic7486:{
   code:'74LS86',short:'4× XOR',name:'74LS86 · 4× 2 Girişli XOR Kapısı',pkg:'DIP-14',np:14,vcc:14,gnd:7,
   supply:'4.75 – 5.25 V (TTL)',
   summary:'Dört adet ÖZEL-VEYA (XOR) kapısı içerir. Girişler birbirinden farklı olduğunda çıkış 1 olur; toplayıcı devrelerin temelidir.',
   pins:[
     P(1,'1A','in','1. kapı A girişi'),P(2,'1B','in','1. kapı B girişi'),P(3,'1Y','out','1. kapı çıkışı (1A⊕1B)'),
     P(4,'2A','in','2. kapı A girişi'),P(5,'2B','in','2. kapı B girişi'),P(6,'2Y','out','2. kapı çıkışı (2A⊕2B)'),
     P(7,'GND','gnd','Toprak (0 V)'),
     P(8,'3Y','out','3. kapı çıkışı (3A⊕3B)'),P(9,'3A','in','3. kapı A girişi'),P(10,'3B','in','3. kapı B girişi'),
     P(11,'4Y','out','4. kapı çıkışı (4A⊕4B)'),P(12,'4A','in','4. kapı A girişi'),P(13,'4B','in','4. kapı B girişi'),
     P(14,'VCC','vcc','Besleme (+5 V)')
   ],
   truth:{h:['A','B','Y = A⊕B'],r:[['0','0','0'],['0','1','1'],['1','0','1'],['1','1','0']],note:'Yarım toplayıcıda SUM çıkışını üretir.'},
   inner:(px,pb,pt)=>quadGateInner('xor',px,pb,pt),
   eval(x,vcc,gnd,st){
     const b=n=>rdBit(x,n,gnd);
     st.outs={p3:b(st.n[1])^b(st.n[2]),p6:b(st.n[4])^b(st.n[5]),p8:b(st.n[9])^b(st.n[10]),p11:b(st.n[12])^b(st.n[13])};
   }
 },
 ic7474:{
   code:'74LS74',short:'2× D-FF',name:'74LS74 · İkili D Tipi Flip-Flop',pkg:'DIP-14',np:14,vcc:14,gnd:7,
   supply:'4.75 – 5.25 V (TTL)',
   summary:'Yükselen saat kenarında (↑) tetiklenen iki adet bağımsız D Flip-Flop içerir. ~PRE ve ~CLR aktif-düşük (0 iken etkin) asenkron uçlardır.',
   pins:[
     P(1,'~1CLR','in','FF1 asenkron sıfırlama (aktif 0)'),P(2,'1D','in','FF1 veri girişi'),P(3,'1CLK','in','FF1 saat girişi (↑ yükselen kenar)'),
     P(4,'~1PRE','in','FF1 asenkron kurma (aktif 0)'),P(5,'1Q','out','FF1 çıkışı Q'),P(6,'~1Q','out','FF1 tümleyen çıkışı Q′'),
     P(7,'GND','gnd','Toprak (0 V)'),
     P(8,'~2Q','out','FF2 tümleyen çıkışı Q′'),P(9,'2Q','out','FF2 çıkışı Q'),P(10,'~2PRE','in','FF2 asenkron kurma (aktif 0)'),
     P(11,'2CLK','in','FF2 saat girişi (↑ yükselen kenar)'),P(12,'2D','in','FF2 veri girişi'),P(13,'~2CLR','in','FF2 asenkron sıfırlama (aktif 0)'),
     P(14,'VCC','vcc','Besleme (+5 V)')
   ],
   truth:{h:['~PRE','~CLR','CLK','D','Q','~Q'],r:[['0','1','X','X','1','0'],['1','0','X','X','0','1'],['1','1','↑','0','0','1'],['1','1','↑','1','1','0'],['1','1','0/1','X','Q₀','~Q₀']],note:'Normal sayma/saklama için ~PRE ve ~CLR pinleri +5V (veya boş) bırakılır.'},
   inner(px,pb,pt){
     const yT=pt+22,yB=pb-22,hh=yB-yT,ym=(yT+yB)/2;
     const ff=(x0,x1,lbl)=>{
       const w=x1-x0,cx=(x0+x1)/2;
       return `<rect x="${x0}" y="${yT}" width="${w}" height="${hh}" rx="5" fill="#eef6ff" stroke="#1d6fa5" stroke-width="1.4"/>
        <text x="${cx}" y="${ym-5}" font-size="9.5" font-weight="800" fill="#1e3a5f" text-anchor="middle">${lbl}</text>
        <text x="${cx}" y="${ym+7}" font-size="8" fill="#475569" text-anchor="middle">D ↑ · Q / Q′</text>
        <path d="M${cx-6} ${yB}l6-6 6 6" fill="none" stroke="#1e3a5f" stroke-width="1.3"/>
        <circle cx="${x0+10}" cy="${yT}" r="2.2" fill="#fff" stroke="#1d6fa5" stroke-width="1.2"/>
        <circle cx="${x1-10}" cy="${yT}" r="2.2" fill="#fff" stroke="#1d6fa5" stroke-width="1.2"/>`;
     };
     return ff(px(0.15),px(2.65),'FF-1')+ff(px(3.35),px(5.85),'FF-2');
   },
   eval(x,vcc,gnd,st,first){
     const b=n=>rdBit(x,n,gnd);
     if(st.q1===undefined){st.q1=0;st.q2=0;}
     if(first){st.outs={p5:st.q1,p6:st.q1^1,p9:st.q2,p8:st.q2^1};return;}
     const runFF=(k,clr,d,clk,pre)=>{
       const prev=st['c'+k];st['c'+k]=clk;
       let q=st['q'+k],qn=q^1;
       if(!pre&&!clr){q=1;qn=1;}
       else if(!pre){q=1;qn=0;}
       else if(!clr){q=0;qn=1;}
       else{if(prev===0&&clk===1)q=d;qn=q^1;}
       st['q'+k]=q;return [q,qn];
     };
     const [q1,qn1]=runFF(1,b(st.n[1]),b(st.n[2]),b(st.n[3]),b(st.n[4]));
     const [q2,qn2]=runFF(2,b(st.n[13]),b(st.n[12]),b(st.n[11]),b(st.n[10]));
     st.outs={p5:q1,p6:qn1,p9:q2,p8:qn2};
   }
 },
 ic7493:{
   code:'74LS93',short:'4-Bit Sayıcı',name:'74LS93 · 4-Bit İkili Dalgalı Sayıcı',pkg:'DIP-14',np:14,vcc:5,gnd:10,
   supply:'4.75 – 5.25 V (TTL) · DİKKAT: Pin 5 = VCC, Pin 10 = GND!',
   summary:'1 bit (CKA→QA) ve 3 bit (CKB→QB,QC,QD) iki bağımsız sayıcı bölümü içerir. 4 bitlik (0–15) sayıcı için QA (Pin 12) ile CKB (Pin 1) kabloyla birleştirilir.',
   pins:[
     P(1,'CKB','in','3-bit bölüm saat girişi (↓ düşen kenar)'),P(2,'R0(1)','in','Sıfırlama girişi 1 (R0(1)·R0(2)=1 → sıfırla)'),
     P(3,'R0(2)','in','Sıfırlama girişi 2 (normal sayma için GND\'ye bağla!)'),P(4,'NC','nc','Bağlı değil'),
     P(5,'VCC','vcc','Besleme (+5 V) — DİKKAT ortada!'),P(6,'NC','nc','Bağlı değil'),P(7,'NC','nc','Bağlı değil'),
     P(8,'QC','out','Çıkış bit 2 (ağırlık 4)'),P(9,'QB','out','Çıkış bit 1 (ağırlık 2)'),
     P(10,'GND','gnd','Toprak (0 V) — DİKKAT Pin 10!'),P(11,'QD','out','Çıkış bit 3 (MSB, ağırlık 8)'),
     P(12,'QA','out','Çıkış bit 0 (LSB, ağırlık 1)'),P(13,'NC','nc','Bağlı değil'),P(14,'CKA','in','1-bit bölüm saat girişi (↓ düşen kenar)')
   ],
   truth:{h:['R0(1)','R0(2)','Sayma'],r:[['1','1','QD QC QB QA = 0 0 0 0 (Sıfırla)'],['0','X','CKA/CKB ↓ ile sayar'],['X','0','CKA/CKB ↓ ile sayar']],note:'Boş kalan R0 pini TTL\'de 1 okunur! Sayıcı çalışmıyorsa R0(1) ve R0(2)\'nin GND\'de olduğunu kontrol edin. BCD için QB ve QD → R0(1), R0(2).'},
   inner(px,pb,pt){
     const yT=pt+20,yB=pb-28,hh=yB-yT,ym=(yT+yB)/2;
     const x1=px(0.1),x2=px(2.15),x3=px(2.5),x4=px(5.85);
     return `<rect x="${x1}" y="${yT}" width="${x2-x1}" height="${hh}" rx="5" fill="#eef6ff" stroke="#1d6fa5" stroke-width="1.4"/>
      <text x="${(x1+x2)/2}" y="${ym-4}" font-size="10" font-weight="800" fill="#1e3a5f" text-anchor="middle">÷2</text>
      <text x="${(x1+x2)/2}" y="${ym+9}" font-size="7.5" fill="#475569" text-anchor="middle">CKA ○▷ QA</text>
      <rect x="${x3}" y="${yT}" width="${x4-x3}" height="${hh}" rx="5" fill="#ecfdf5" stroke="#15803d" stroke-width="1.4"/>
      <text x="${(x3+x4)/2}" y="${ym-6}" font-size="9.5" font-weight="800" fill="#14532d" text-anchor="middle">÷8 Sayıcı</text>
      <text x="${(x3+x4)/2}" y="${ym+6}" font-size="7.5" fill="#475569" text-anchor="middle">CKB ○▷ QB·QC·QD</text>
      <text x="${(x1+x4)/2}" y="${pb-17}" font-size="7.8" font-weight="700" fill="#9b1c1c" text-anchor="middle">R0(1)·R0(2)=1 → Sıfırla · Pin 5: VCC · Pin 10: GND</text>`;
   },
   eval(x,vcc,gnd,st,first){
     const b=n=>rdBit(x,n,gnd);
     if(st.a===undefined){st.a=0;st.b=0;}
     if(first){st.outs={p12:st.a,p9:st.b&1,p8:(st.b>>1)&1,p11:(st.b>>2)&1};return;}
     const cka=b(st.n[14]),ckb=b(st.n[1]),r1=b(st.n[2]),r2=b(st.n[3]);
     const pa=st.ca,pb=st.cb;st.ca=cka;st.cb=ckb;
     if(r1&&r2){st.a=0;st.b=0;}
     else{
       if(pa===1&&cka===0)st.a^=1;
       if(pb===1&&ckb===0)st.b=(st.b+1)&7;
     }
     st.outs={p12:st.a,p9:st.b&1,p8:(st.b>>1)&1,p11:(st.b>>2)&1};
   }
 },
 ic7476:{
   code:'74LS76',short:'2× JK-FF',name:'74LS76 · İkili J-K Flip-Flop',pkg:'DIP-16',np:16,vcc:5,gnd:13,
   supply:'4.75 – 5.25 V (TTL) · DİKKAT: Pin 5 = VCC, Pin 13 = GND!',
   summary:'Düşen saat kenarında (↓) tetiklenen iki adet J-K Flip-Flop içerir. J=K=1 iken her düşen kenarda çıkış terslenir (toggle / frekans bölücü).',
   pins:[
     P(1,'1CLK','in','FF1 saat (↓ düşen kenar)'),P(2,'~1PRE','in','FF1 asenkron kurma (aktif 0)'),P(3,'~1CLR','in','FF1 asenkron sıfırlama (aktif 0)'),
     P(4,'1J','in','FF1 J girişi'),P(5,'VCC','vcc','Besleme (+5 V) — Pin 5!'),P(6,'2CLK','in','FF2 saat (↓ düşen kenar)'),
     P(7,'~2PRE','in','FF2 asenkron kurma (aktif 0)'),P(8,'~2CLR','in','FF2 asenkron sıfırlama (aktif 0)'),
     P(9,'2J','in','FF2 J girişi'),P(10,'~2Q','out','FF2 tümleyen çıkışı Q′'),P(11,'2Q','out','FF2 çıkışı Q'),
     P(12,'2K','in','FF2 K girişi'),P(13,'GND','gnd','Toprak (0 V) — Pin 13!'),P(14,'~1Q','out','FF1 tümleyen çıkışı Q′'),
     P(15,'1Q','out','FF1 çıkışı Q'),P(16,'1K','in','FF1 K girişi')
   ],
   truth:{h:['J','K','CLK','Q₊'],r:[['0','0','↓','Q₀ (Tut)'],['0','1','↓','0 (Reset)'],['1','0','↓','1 (Set)'],['1','1','↓','Q₀′ (Toggle)']],note:'~PRE ve ~CLR aktif-düşüktür (normal çalışmada +5V veya boş).'},
   inner(px,pb,pt){
     const yT=pt+20,yB=pb-28,hh=yB-yT,ym=(yT+yB)/2;
     const jk=(x0,x1,lbl)=>`<rect x="${x0}" y="${yT}" width="${x1-x0}" height="${hh}" rx="5" fill="#f5f3ff" stroke="#6d28d9" stroke-width="1.4"/>
      <text x="${(x0+x1)/2}" y="${ym-4}" font-size="9.5" font-weight="800" fill="#4c1d95" text-anchor="middle">${lbl}</text>
      <text x="${(x0+x1)/2}" y="${ym+8}" font-size="7.8" fill="#475569" text-anchor="middle">J · K · ○▷ CLK</text>`;
     return jk(px(0.1),px(3.35),'FF-1 (J-K)')+jk(px(3.75),px(7.0),'FF-2 (J-K)')+
      `<text x="${px(3.5)}" y="${pb-17}" font-size="7.8" font-weight="700" fill="#9b1c1c" text-anchor="middle">Düşen kenar (↓) · Pin 5: VCC · Pin 13: GND</text>`;
   },
   eval(x,vcc,gnd,st,first){
     const b=n=>rdBit(x,n,gnd);
     if(st.q1===undefined){st.q1=0;st.q2=0;}
     if(first){st.outs={p15:st.q1,p14:st.q1^1,p11:st.q2,p10:st.q2^1};return;}
     const runJK=(k,clk,pre,clr,j,kk)=>{
       const prev=st['c'+k];st['c'+k]=clk;
       let q=st['q'+k],qn=q^1;
       if(!pre&&!clr){q=1;qn=1;}
       else if(!pre){q=1;qn=0;}
       else if(!clr){q=0;qn=1;}
       else if(prev===1&&clk===0){
         if(j&&kk)q^=1;else if(j)q=1;else if(kk)q=0;
         qn=q^1;
       }
       st['q'+k]=q;return [q,qn];
     };
     const [q1,qn1]=runJK(1,b(st.n[1]),b(st.n[2]),b(st.n[3]),b(st.n[4]),b(st.n[16]));
     const [q2,qn2]=runJK(2,b(st.n[6]),b(st.n[7]),b(st.n[8]),b(st.n[9]),b(st.n[12]));
     st.outs={p15:q1,p14:qn1,p11:q2,p10:qn2};
   }
 },
 ic74279:{
   code:'74LS279',short:'4× S̄R̄ Mandal',name:'74LS279 · 4× S̄-R̄ Mandal (Latch)',pkg:'DIP-16',np:16,vcc:16,gnd:8,
   supply:'4.75 – 5.25 V (TTL)',
   summary:'Dört adet S̄-R̄ mandal içerir. Girişler aktif-düşüktür: S̄=0 çıkışı 1 yapar (kurma), R̄=0 çıkışı 0 yapar (sıfırlama), ikisi de 1 iken Q eski değerini saklar. 1. ve 3. mandalın iki S̄ girişi vardır (S̄1·S̄2: biri 0 olunca kurar).',
   pins:[
     P(1,'1R̄','in','1. mandal sıfırlama (aktif 0)'),P(2,'1S̄1','in','1. mandal kurma girişi 1 (aktif 0)'),P(3,'1S̄2','in','1. mandal kurma girişi 2 (aktif 0)'),
     P(4,'1Q','out','1. mandal çıkışı'),P(5,'2R̄','in','2. mandal sıfırlama (aktif 0)'),P(6,'2S̄','in','2. mandal kurma (aktif 0)'),
     P(7,'2Q','out','2. mandal çıkışı'),P(8,'GND','gnd','Toprak (0 V)'),
     P(9,'3Q','out','3. mandal çıkışı'),P(10,'3R̄','in','3. mandal sıfırlama (aktif 0)'),P(11,'3S̄1','in','3. mandal kurma girişi 1 (aktif 0)'),
     P(12,'3S̄2','in','3. mandal kurma girişi 2 (aktif 0)'),P(13,'4Q','out','4. mandal çıkışı'),P(14,'4R̄','in','4. mandal sıfırlama (aktif 0)'),
     P(15,'4S̄','in','4. mandal kurma (aktif 0)'),P(16,'VCC','vcc','Besleme (+5 V)')
   ],
   truth:{h:['S̄','R̄','Q'],r:[['0','1','1 (Kur)'],['1','0','0 (Sıfırla)'],['1','1','Q₀ (Sakla)'],['0','0','1 (yasak durum: ikisi bırakılınca belirsiz)']],note:'Boş bırakılan TTL girişi 1 okunur. Saat girişi yoktur: çıkış girişlere anında tepki verir (seviye ile çalışır).'},
   inner(px,pb,pt){
     const yT=pt+20,yB=pb-22,hh=yB-yT,ym=(yT+yB)/2;
     const bx=(x0,x1,l)=>`<rect x="${x0}" y="${yT}" width="${x1-x0}" height="${hh}" rx="5" fill="#fff7ed" stroke="#c2410c" stroke-width="1.3"/>
      <text x="${(x0+x1)/2}" y="${ym-3}" font-size="8.6" font-weight="800" fill="#7c2d12" text-anchor="middle">${l}</text>
      <text x="${(x0+x1)/2}" y="${ym+9}" font-size="7.4" fill="#475569" text-anchor="middle">S̄ R̄ → Q</text>`;
     return bx(px(0.05),px(1.85),'Mandal 1')+bx(px(2.15),px(3.85),'Mandal 2')+bx(px(4.15),px(5.85),'Mandal 3')+bx(px(6.1),px(6.95),'4');
   },
   eval(x,vcc,gnd,st,first){
     const b=n=>rdBit(x,n,gnd);
     if(st.q===undefined)st.q=[0,0,0,0];
     const L=[[1,[2,3],4],[5,[6],7],[10,[11,12],9],[14,[15],13]];
     const o={};
     L.forEach(([r,ss,q],k)=>{
       if(!first){const s=ss.every(n=>b(st.n[n]))?1:0,rr=b(st.n[r]);
         if(!s)st.q[k]=1;else if(!rr)st.q[k]=0;}
       o['p'+q]=st.q[k];
     });
     st.outs=o;
   }
 },
 ic7475:{
   code:'74LS75',short:'4-Bit D Mandal',name:'74LS75 · 4-Bit D Mandal (Seviye Tetiklemeli)',pkg:'DIP-16',np:16,vcc:5,gnd:12,
   supply:'4.75 – 5.25 V (TTL) · DİKKAT: Pin 5 = VCC, Pin 12 = GND!',
   summary:'Dört adet D mandal içerir. Yetki (C / EN) girişi 1 iken mandal geçirgendir: Q, D\'yi anında izler. C 0\'a düştüğü anda D\'nin son değeri saklanır. 1-2C (Pin 13) ilk iki, 3-4C (Pin 4) son iki mandalı yönetir.',
   pins:[
     P(1,'1Q̄','out','1. mandal tümleyen çıkışı'),P(2,'1D','in','1. mandal veri girişi'),P(3,'2D','in','2. mandal veri girişi'),
     P(4,'3-4C','in','3. ve 4. mandal yetki (1: geçirgen, 0: sakla)'),P(5,'VCC','vcc','Besleme (+5 V) — Pin 5!'),
     P(6,'3D','in','3. mandal veri girişi'),P(7,'4D','in','4. mandal veri girişi'),P(8,'4Q̄','out','4. mandal tümleyen çıkışı'),
     P(9,'4Q','out','4. mandal çıkışı'),P(10,'3Q̄','out','3. mandal tümleyen çıkışı'),P(11,'3Q','out','3. mandal çıkışı'),
     P(12,'GND','gnd','Toprak (0 V) — Pin 12!'),P(13,'1-2C','in','1. ve 2. mandal yetki (1: geçirgen, 0: sakla)'),
     P(14,'2Q̄','out','2. mandal tümleyen çıkışı'),P(15,'2Q','out','2. mandal çıkışı'),P(16,'1Q','out','1. mandal çıkışı')
   ],
   truth:{h:['C (EN)','D','Q','Q̄'],r:[['1','0','0','1'],['1','1','1','0'],['0','X','Q₀ (sakla)','Q̄₀']],note:'Kenar tetiklemeli 74LS74\'ten farkı: C=1 olduğu sürece çıkış girişi izler (geçirgen). Boş bırakılan C girişi 1 okunur, yani mandal hep geçirgen kalır.'},
   inner(px,pb,pt){
     const yT=pt+20,yB=pb-28,hh=yB-yT,ym=(yT+yB)/2;
     const bx=(x0,x1,l)=>`<rect x="${x0}" y="${yT}" width="${x1-x0}" height="${hh}" rx="5" fill="#ecfeff" stroke="#0e7490" stroke-width="1.3"/>
      <text x="${(x0+x1)/2}" y="${ym-3}" font-size="9" font-weight="800" fill="#164e63" text-anchor="middle">${l}</text>
      <text x="${(x0+x1)/2}" y="${ym+9}" font-size="7.4" fill="#475569" text-anchor="middle">C=1: Q=D · C=0: sakla</text>`;
     return bx(px(0.1),px(3.35),'D mandal 1–2')+bx(px(3.65),px(6.9),'D mandal 3–4')+
      `<text x="${px(3.5)}" y="${pb-17}" font-size="7.8" font-weight="700" fill="#9b1c1c" text-anchor="middle">Seviye tetiklemeli · Pin 5: VCC · Pin 12: GND</text>`;
   },
   eval(x,vcc,gnd,st,first){
     const b=n=>rdBit(x,n,gnd);
     if(st.q===undefined)st.q=[0,0,0,0];
     const L=[[2,13,16,1],[3,13,15,14],[6,4,11,10],[7,4,9,8]];
     const o={};
     L.forEach(([d,c,q,qn],k)=>{
       if(!first&&b(st.n[c]))st.q[k]=b(st.n[d]);
       o['p'+q]=st.q[k];o['p'+qn]=st.q[k]^1;
     });
     st.outs=o;
   }
 },
 ic7448:{
   code:'74LS48',short:'BCD→7Seg',name:'74LS48 · BCD–7 Segment Kod Çözücü',pkg:'DIP-16',np:16,vcc:16,gnd:8,
   supply:'4.75 – 5.25 V (TTL) · Ortak Katot 7-Segment içindir',
   summary:'4 bitlik BCD girişini (D, C, B, A) ortak katotlu 7-segment ekranın a–g segment sinyallerine (aktif HIGH) dönüştürür.',
   pins:[
     P(1,'B','in','BCD giriş biti B (2¹)'),P(2,'C','in','BCD giriş biti C (2²)'),P(3,'~LT','in','Lamba testi (aktif 0)'),
     P(4,'~BI','in','Söndürme girişi (aktif 0)'),P(5,'~RBI','in','Sıfır bastırma (boşta 1)'),P(6,'D','in','BCD giriş biti D (MSB, 2³)'),
     P(7,'A','in','BCD giriş biti A (LSB, 2⁰)'),P(8,'GND','gnd','Toprak (0 V)'),
     P(9,'e','out','Segment e çıkışı'),P(10,'d','out','Segment d çıkışı'),P(11,'c','out','Segment c çıkışı'),
     P(12,'b','out','Segment b çıkışı'),P(13,'a','out','Segment a çıkışı'),P(14,'g','out','Segment g çıkışı'),
     P(15,'f','out','Segment f çıkışı'),P(16,'VCC','vcc','Besleme (+5 V)')
   ],
   truth:{h:['D C B A','Rakam','Aktif Segmentler'],r:[['0 0 0 0','0','a b c d e f'],['0 0 0 1','1','b c'],['0 0 1 0','2','a b d e g'],['0 0 1 1','3','a b c d g'],['0 1 0 0','4','b c f g'],['0 1 0 1','5','a c d f g'],['0 1 1 0','6','a c d e f g'],['0 1 1 1','7','a b c'],['1 0 0 0','8','a b c d e f g'],['1 0 0 1','9','a b c d f g']],note:'Pin sırasına dikkat: A=7, B=1, C=2, D=6. Çıkışlar a..g ortak katot (COM=GND) ekrana gider.'},
   inner(px,pb,pt){
     const yT=pt+20,yB=pb-20,hh=yB-yT,ym=(yT+yB)/2;
     const xL=px(0.2),xR=px(6.8),sx=px(5.9),sy=ym;
     return `<rect x="${xL}" y="${yT}" width="${xR-xL-40}" height="${hh}" rx="5" fill="#eef6ff" stroke="#1d6fa5" stroke-width="1.4"/>
      <text x="${(xL+xR-40)/2}" y="${ym-4}" font-size="9.5" font-weight="800" fill="#1e3a5f" text-anchor="middle">BCD (A,B,C,D) → 7-SEG</text>
      <text x="${(xL+xR-40)/2}" y="${ym+9}" font-size="7.8" fill="#475569" text-anchor="middle">Aktif HIGH (a..g) · ~LT / ~BI</text>
      <rect x="${sx-14}" y="${sy-18}" width="28" height="36" rx="3" fill="#0f172a" stroke="#334155"/>
      <g fill="none" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round"><path d="M${sx-6} ${sy-12}h12M${sx+7} ${sy-11}v9M${sx+7} ${sy+2}v9M${sx-6} ${sy+12}h12M${sx-7} ${sy+2}v9M${sx-7} ${sy-11}v9M${sx-6} ${sy}h12"/></g>`;
   },
   eval(x,vcc,gnd,st){
     const b=n=>rdBit(x,n,gnd);
     const val=b(st.n[7])|(b(st.n[1])<<1)|(b(st.n[2])<<2)|(b(st.n[6])<<3);
     const lt=b(st.n[3]),bi=b(st.n[4]),rbi=b(st.n[5]);
     const MAP=[[1,1,1,1,1,1,0],[0,1,1,0,0,0,0],[1,1,0,1,1,0,1],[1,1,1,1,0,0,1],[0,1,1,0,0,1,1],
       [1,0,1,1,0,1,1],[1,0,1,1,1,1,1],[1,1,1,0,0,0,0],[1,1,1,1,1,1,1],[1,1,1,1,0,1,1],
       [0,0,0,1,1,0,1],[0,0,1,1,0,0,1],[0,1,0,0,0,1,1],[1,0,0,1,0,1,1],[0,0,0,1,1,1,1],[0,0,0,0,0,0,0]];
     let seg;
     if(!bi)seg=[0,0,0,0,0,0,0];
     else if(!lt)seg=[1,1,1,1,1,1,1];
     else if(val===0&&!rbi)seg=[0,0,0,0,0,0,0];
     else seg=MAP[val];
     st.outs={p13:seg[0],p12:seg[1],p11:seg[2],p10:seg[3],p9:seg[4],p15:seg[5],p14:seg[6]};
   }
 },
 ic555:{
   code:'NE555',short:'Zamanlayıcı',name:'NE555 · Hassas Zamanlayıcı (Timer)',pkg:'DIP-8',np:8,vcc:8,gnd:1,
   supply:'4.5 – 16 V',
   summary:'Kararsız (astable osilatör) veya tek kararlı (monostable darbe) devrelerde kullanılan klasik 8 bacaklı entegre. İçinde 3 adet 5 kΩ direnç bölücüsü (1/3 Vcc ve 2/3 Vcc eşikleri) vardır.',
   pins:[
     P(1,'GND','gnd','Toprak (0 V)'),P(2,'TRIG','analog','Tetikleme (< 1/3 Vcc ise OUT = HIGH)'),
     P(3,'OUT','out','Çıkış (kare dalga / darbe)'),P(4,'~RESET','analog','Aktif-düşük sıfırlama (+Vcc\'ye bağla)'),
     P(5,'CTRL','analog','Kontrol gerilimi (2/3 Vcc, genelde 10 nF ile GND)'),P(6,'THRES','analog','Eşik (> 2/3 Vcc ise OUT = LOW)'),
     P(7,'DISCH','analog','Deşarj (OUT LOW iken GND\'ye çeker)'),P(8,'VCC','vcc','Besleme (+4.5 V … +16 V)')
   ],
   truth:{h:['Koşul','OUT (Pin 3)','DISCH (Pin 7)'],r:[['~RESET < 0.7 V','LOW','GND\'ye iletir'],['TRIG < 1/3 Vcc','HIGH','Açık devre (Hi-Z)'],['THRES > 2/3 Vcc','LOW','GND\'ye iletir'],['Arada (1/3..2/3)','Önceki durum','Önceki durum']],note:'Astable frekans: f = 1.44 / ((R1 + 2·R2)·C).'},
   inner(px,pb,pt){
     const xL=px(0.1),xR=px(2.9),yT=pt+20,yB=pb-20,ym=(yT+yB)/2;
     const rx=xL+28,bx=rx+42,bw=xR-bx-6;
     return `<rect x="${xL}" y="${yT}" width="${xR-xL}" height="${yB-yT}" rx="5" fill="#fffbeb" stroke="#d97706" stroke-width="1.4"/>
      <path d="M${rx} ${yT+6}v8l-4 2 8 3-8 3 8 3-4 2v8l-4 2 8 3-8 3 8 3-4 2v8l-4 2 8 3-8 3 8 3-4 2v6" fill="none" stroke="#92400e" stroke-width="1.2"/>
      <text x="${rx-13}" y="${ym-10}" font-size="7" font-weight="700" fill="#92400e">5k</text>
      <text x="${rx-13}" y="${ym+3}" font-size="7" font-weight="700" fill="#92400e">5k</text>
      <text x="${rx-13}" y="${ym+16}" font-size="7" font-weight="700" fill="#92400e">5k</text>
      <polygon points="${rx+12},${ym-22} ${rx+12},${ym-8} ${rx+28},${ym-15}" fill="#fde68a" stroke="#92400e" stroke-width="1.1"/>
      <polygon points="${rx+12},${ym+8} ${rx+12},${ym+22} ${rx+28},${ym+15}" fill="#fde68a" stroke="#92400e" stroke-width="1.1"/>
      <rect x="${bx}" y="${ym-18}" width="${bw}" height="36" rx="4" fill="#fef3c7" stroke="#b45309" stroke-width="1.2"/>
      <text x="${bx+bw/2}" y="${ym-2}" font-size="8.5" font-weight="800" fill="#78350f" text-anchor="middle">SR FF</text>
      <text x="${bx+bw/2}" y="${ym+10}" font-size="7.2" fill="#92400e" text-anchor="middle">OUT · DISCH</text>`;
   }
 },
 dip4:{
   code:'DIP-4 SW',short:'4× Anahtar',name:'4\'lü DIP Anahtar (DIP-8)',pkg:'DIP-8',np:8,vcc:0,gnd:0,
   supply:'Pasif mekanik anahtarlar',
   summary:'Birbirinden bağımsız 4 adet sürgülü anahtar. Her sütunda alt ve üst bacakları (1–8, 2–7, 3–6, 4–5) birbirine bağlar veya ayırır.',
   pins:[
     P(1,'SW1-A','analog','Anahtar 1 alt uç'),P(2,'SW2-A','analog','Anahtar 2 alt uç'),
     P(3,'SW3-A','analog','Anahtar 3 alt uç'),P(4,'SW4-A','analog','Anahtar 4 alt uç'),
     P(5,'SW4-B','analog','Anahtar 4 üst uç'),P(6,'SW3-B','analog','Anahtar 3 üst uç'),
     P(7,'SW2-B','analog','Anahtar 2 üst uç'),P(8,'SW1-B','analog','Anahtar 1 üst uç')
   ],
   truth:{h:['Anahtar','Bağlantı'],r:[['ON (Yukarı)','Alt ve üst uç kısa devre (iletir)'],['OFF (Aşağı)','Açık devre']],note:'Breadboard\'da anahtara doğrudan tıklayarak ON/OFF yapabilirsiniz.'},
   inner(px,pb,pt){
     let s='';
     for(let k=0;k<4;k++){const x=px(k);s+=`<line x1="${x}" y1="${pb}" x2="${x}" y2="${pt}" stroke="#94a3b8" stroke-dasharray="3 2" stroke-width="1.2"/><rect x="${x-8}" y="${(pb+pt)/2-10}" width="16" height="20" rx="2" fill="#dc2626" opacity=".18" stroke="#dc2626"/>`;}
     return s;
   }
 },
 seg7:{
   code:'5161AS',short:'7-Segment',name:'7-Segment Gösterge (Ortak Katot)',pkg:'DIP-10',np:10,vcc:0,gnd:3,
   supply:'Ortak Katot (Pin 3 ve 8 → GND), segment başı ~1.9 V',
   summary:'Ortak katotlu (CC) 7-segment LED gösterge. Pin 3 veya Pin 8 GND\'ye bağlanır; a–g uçlarına +5V (220–330 Ω direnç veya 74LS48 ile) uygulandığında ilgili segment yanar.',
   pins:[
     P(1,'e','analog','Sol-alt dikey segment (e)'),P(2,'d','analog','Alt yatay segment (d)'),
     P(3,'COM','gnd','Ortak Katot (− / GND)'),P(4,'c','analog','Sağ-alt dikey segment (c)'),
     P(5,'dp','analog','Ondalık nokta (dp)'),P(6,'b','analog','Sağ-üst dikey segment (b)'),
     P(7,'a','analog','Üst yatay segment (a)'),P(8,'COM','gnd','Ortak Katot (− / GND)'),
     P(9,'f','analog','Sol-üst dikey segment (f)'),P(10,'g','analog','Orta yatay segment (g)')
   ],
   truth:{h:['Segment','Pin','Konum'],r:[['a, b, c','7, 6, 4','Üst, sağ-üst, sağ-alt'],['d, e, f, g','2, 1, 9, 10','Alt, sol-alt, sol-üst, orta'],['COM','3 ve 8','Ortak Katot (− / GND)']],note:'74LS48 çıkışları doğrudan a–g bacaklarına bağlanabilir.'},
   inner(px,pb,pt){
     const cx=(px(0)+px(4))/2,cy=(pb+pt)/2;
     return `<rect x="${cx-24}" y="${cy-30}" width="48" height="60" rx="4" fill="#18181b"/><g fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"><path d="M${cx-10} ${cy-20}h20M${cx+12} ${cy-18}v16M${cx+12} ${cy+2}v16M${cx-10} ${cy+20}h20M${cx-12} ${cy+2}v16M${cx-12} ${cy-18}v16M${cx-10} ${cy}h20"/></g>`;
   }
 }
};

/* ---- Breadboard delikleri + canlı datasheet çizimi ---- */
function datasheetSVG(spec,el,pinNets,simX,holes,hoverPin){
  const K=spec.np/2;
  const W=340,H=216,xL=42,xR=W-42,step=K>1?(xR-xL)/(K-1):0;
  const px=i=>K>1?xL+i*step:W/2;
  const pyTop=44,pyBot=H-44;
  const xBox=xL-22,wBox=xR-xL+44;
  const vccN=(pinNets&&spec.vcc)?pinNets[spec.vcc]:null,gndN=(pinNets&&spec.gnd)?pinNets[spec.gnd]:null;
  const gV=(gndN!==null&&gndN!==undefined&&simX&&gndN<simX.length)?simX[gndN]:null;
  const pinState=p=>{
    if(!el||!pinNets)return {txt:'',col:'#94a3b8',bg:'#f1f5f9',v:null};
    const nd=pinNets[p.n];
    if(nd===null||nd===undefined||nd>=simX.length)return {txt:'boş',col:'#94a3b8',bg:'#f8fafc',v:null};
    const va=simX[nd],v=(gV!==null)?(va-gV):va;
    if(p.dir==='vcc')return {txt:v.toFixed(1)+'V',col:'#b91c1c',bg:'#fee2e2',v};
    if(p.dir==='gnd')return {txt:va.toFixed(1)+'V',col:'#1e293b',bg:'#e2e8f0',v:va};
    if(p.dir==='nc')return {txt:'NC',col:'#94a3b8',bg:'#f8fafc',v:null};
    const hi=v>=1.4;
    return {txt:(hi?'1':'0')+' · '+v.toFixed(1)+'V',col:hi?'#15803d':'#1d4ed8',bg:hi?'#dcfce7':'#dbeafe',v};
  };
  let s=`<svg viewBox="0 0 ${W} ${H}" class="ds-svg" xmlns="http://www.w3.org/2000/svg">`;
  // İç kılıf
  s+=`<rect x="${xBox}" y="${pyTop}" width="${wBox}" height="${pyBot-pyTop}" rx="5" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>`;
  s+=`<path d="M${xBox} ${H/2-11} A11 11 0 0 1 ${xBox} ${H/2+11}" fill="#e2e8f0" stroke="#334155" stroke-width="1.2"/>`;
  if(spec.inner)s+=spec.inner(px,pyBot,pyTop);
  // Pinler: alt (1..K) soldan sağa, üst (K+1..np) sağdan sola
  spec.pins.forEach((p,idx)=>{
    const bot=idx<K,col=bot?idx:(spec.np-1-idx),x=px(col),y=bot?pyBot:pyTop,dy=bot?1:-1;
    const st=pinState(p);
    const hl=hoverPin===p.n;
    const hCode=holes&&holes[idx]?holes[idx]:null;
    const pinCol=p.dir==='vcc'?'#dc2626':p.dir==='gnd'?'#111827':p.dir==='out'?'#1d6fa5':'#475569';
    s+=`<g class="dspin${hl?' hl':''}" data-dpin="${p.n}" data-idx="${idx}" style="cursor:pointer">`;
    s+=`<rect x="${x-14}" y="${bot?y:1}" width="28" height="${bot?H-y-1:y-1}" fill="transparent"/>`;
    s+=`<rect x="${x-5.5}" y="${bot?y:y-10}" width="11" height="10" rx="1.5" fill="${hl?'#f59e0b':st.bg}" stroke="${hl?'#b45309':'#64748b'}" stroke-width="1.1"/>`;
    s+=`<circle cx="${x}" cy="${y+dy*16}" r="4.2" fill="${st.v===null?'#cbd5e1':st.col}"/>`;
    s+=`<text x="${x}" y="${bot?y-7:y+11}" font-size="8.2" font-weight="700" fill="${pinCol}" text-anchor="middle">${p.name}</text>`;
    s+=`<text x="${x}" y="${bot?y+8.5:y-2.5}" font-size="7.5" font-weight="700" fill="#1e293b" text-anchor="middle">${p.n}</text>`;
    if(st.txt){
      s+=`<text x="${x}" y="${bot?y+28:y-24}" font-size="6.8" font-weight="700" fill="${st.col}" text-anchor="middle">${st.txt.split(' · ')[0]}</text>`;
    }
    s+=`</g>`;
  });
  s+=`</svg>`;
  return s;
}

return {SPECS,datasheetSVG};
})();
