/* IRFZ44N modeli: eşik, boşta kapı, bobin yükünde çığ kırılması ve kenetleme. node test_mosfet.js */
const S=require('./sim_solver.js');
let bad=0;
function ok(cond,text){console.log((cond?'✓':'✗')+' '+text);if(!cond)bad++;}
const P=S.P.irfz44n;

/* Düğümler: 1 = +12 V, 2 = LED anodu, 3 = savak (D), 4 = kapı (G); kaynak (S) = 0 */
function ledLoad(vg){
  const st={},led={};
  const els=[S.Vsrc(1,0,()=>12,.05),S.R(1,2,1000),S.Diode(2,3,S.P.led('red'),led),S.Vsrc(4,0,()=>vg,50),...S.MosPkg(4,3,0,P,st)];
  const sim=new S.Sim();sim.setup(4,els,1e-4);for(let k=0;k<60;k++)sim.step();
  return {id:(sim.x[1]-sim.x[2])/1000,vds:sim.x[3],fails:sim.fails};
}
let a=ledLoad(2.5);ok(a.id<1e-4&&a.vds>9,'Vgs = 2.5 V: eşiğin altında, LED sönük (Id < 0.1 mA)');
a=ledLoad(2.95);ok(a.id<1e-4,'Vgs = 2.95 V: hâlâ kesimde');
a=ledLoad(3.2);ok(a.id>9e-3,'Vgs = 3.2 V: eşik (≈3 V) aşıldı, LED yanar (modelde geçiş keskin)');
a=ledLoad(10);ok(a.id>9e-3&&a.vds<0.05&&a.fails===0,'Vgs = 10 V: tam iletim, Vds < 50 mV, Id ≈ 10 mA');

/* Boşta kapı: 10 kΩ ile 12 V'a bağlı kapı 1 ms sonra serbest bırakılıyor; MOSFET açık kalmalı */
{const st={},led={};let t=0;
 const els=[S.Vsrc(1,0,()=>12,.05),S.R(1,2,1000),S.Diode(2,3,S.P.led('red'),led),S.Rdyn(1,4,()=>t<1e-3?1e4:1e13),...S.MosPkg(4,3,0,P,st)];
 const sim=new S.Sim();sim.setup(4,els,1e-4);
 while(sim.t<0.2){t=sim.t;sim.step();}
 ok(sim.x[4]>11.5&&(sim.x[1]-sim.x[2])/1000>9e-3,'Kapı boşta (200 ms): yükünü tutuyor, Vgs = '+sim.x[4].toFixed(2)+' V, LED yanık');
 }

/* Bobin yükü: 12 V → 100 Ω → 10 mH (Rdc 3 Ω) → savak; kapıya 1 kHz 0–10 V kare dalga (50 Ω) */
function inductive(extra){
  const st={},L={};
  const sq=t=>((t*1000)%1)<0.5?10:0;
  const els=[S.Vsrc(1,0,()=>12,.05),S.R(1,2,100),S.Ind(2,3,10e-3,3,L),S.Vsrc(4,0,sq,50),...S.MosPkg(4,3,0,P,st),...extra()];
  const sim=new S.Sim();sim.setup(6,els,5e-6);let vmax=-1e9;
  while(sim.t<4e-3){sim.step();if(sim.t>1e-3)vmax=Math.max(vmax,sim.x[3]);}
  return {vmax,fails:sim.fails};
}
let b=inductive(()=>[]);
ok(b.vmax>54&&b.vmax<70,'Korumasız bobin yükü: kapanmada savak çığ kırılmasında sınırlanır, tepe = '+b.vmax.toFixed(1)+' V');
b=inductive(()=>[S.Diode(3,2,S.P.d1n5819,{})]);
ok(b.vmax>12&&b.vmax<15,'Serbest geçiş diyodu (1N5819): tepe = '+b.vmax.toFixed(1)+' V');
b=inductive(()=>[S.Diode(3,5,S.P.d1n5819,{}),S.Diode(2,5,S.P.zener(24),{})]);
ok(b.vmax>33&&b.vmax<40,'Diyot + 24 V zener kenetlemesi: tepe = '+b.vmax.toFixed(1)+' V');


/* ---- Föy Deney 1: gövde diyodu, multimetre diyot konumu (3 V, 2 kΩ) ---- */
function bodyDiode(forward){
  const st={};const els=[S.Vsrc(1,0,()=>3,2000),...S.MosPkg(4,2,3,P,st)]; // düğüm 1 = kırmızı prob, 2 = Drain, 3 = Source, 4 = Gate (boşta)
  // kırmızı prob Source'ta (ileri yön) ya da Drain'de (ters yön); siyah prob öbür uçta
  const a=forward?3:2,b=forward?2:3;
  const e2=[S.Vsrc(1,0,()=>3,2000),S.R(1,a,1e-3),S.R(b,0,1e-3),...S.MosPkg(4,2,3,P,{})];
  const sim=new S.Sim();sim.setup(4,e2,1e-4);for(let k=0;k<80;k++)sim.step();return sim.x[1];
}
{const vf=bodyDiode(true),vr=bodyDiode(false);
 ok(vf>0.4&&vf<0.7,'Gövde diyodu ileri yön (kırmızı S, siyah D): '+vf.toFixed(3)+' V');
 ok(vr>2.0,'Gövde diyodu ters yön: OL (ölçülen '+vr.toFixed(2)+' V > 2 V)');}

/* ---- Föy Deney 2b: 6 Ω yük, R_DS(on) ---- */
{const st={};const els=[S.Vsrc(1,0,()=>12,.05),S.R(1,3,6),S.Vsrc(4,0,()=>12,50),...S.MosPkg(4,3,0,P,st)];
 const sim=new S.Sim();sim.setup(4,els,1e-4);for(let k=0;k<60;k++)sim.step();
 const id=(12-sim.x[3])/6,rds=sim.x[3]/id*1e3;
 ok(sim.x[3]>0.020&&sim.x[3]<0.035&&rds>12&&rds<15,'6 Ω yük, V_GS=12 V: V_DS = '+(sim.x[3]*1e3).toFixed(1)+' mV, R_DS(on) = '+rds.toFixed(1)+' mΩ');
 const e10=[S.Vsrc(1,0,()=>12,.05),S.R(1,3,6),S.Vsrc(4,0,()=>10,50),...S.MosPkg(4,3,0,P,{})];
 const s2=new S.Sim();s2.setup(4,e10,1e-4);for(let k=0;k<60;k++)s2.step();
 const r10=s2.x[3]/((12-s2.x[3])/6)*1e3;
 ok(r10>16.5&&r10<18.5,'V_GS=10 V: R_DS(on) = '+r10.toFixed(1)+' mΩ (datasheet en çok 17,5 mΩ)');}

/* ---- Föy Deney 4: kapı gerilimi yükselme süresi ≈ 2,2·(R_G+50 Ω)·C_iss ---- */
function gateRise(rg,f){
  const st={};const sq=t=>((t*f)%1)<0.5?10:0;
  const els=[S.Vsrc(1,0,()=>12,.05),S.R(1,2,1000),S.Diode(2,3,S.P.led('red'),{}),S.Vsrc(4,0,sq,50),S.R(4,5,rg),S.R(5,0,1e4),...S.MosPkg(5,3,0,P,st)];
  const dt=1/(f*400),T=1/f,sim=new S.Sim();sim.setup(5,els,dt);const N=Math.round(8*T/dt),v=[];
  for(let k=0;k<N;k++){sim.step();v.push(sim.x[5]);}
  const per=Math.round(T/dt),g=v.slice(-2*per),mn=Math.min(...g),mx=Math.max(...g),lo=mn+0.1*(mx-mn),hi=mn+0.9*(mx-mn);
  for(let i=1;i<g.length;i++){if(g[i-1]<lo&&g[i]>=lo){let j=i;while(j<g.length&&g[j]<hi)j++;return (j-i)*dt;}}return null;
}
{const th=rg=>2.2*(rg+50)*1470e-12;
 const r1=gateRise(100,50000),r2=gateRise(1000,50000),r3=gateRise(4700,20000);
 ok(r1/th(100)>0.8&&r1/th(100)<1.3,'R_G=100 Ω, 50 kHz: kapı yükselmesi '+(r1*1e6).toFixed(2)+' µs (formül '+(th(100)*1e6).toFixed(2)+' µs)');
 ok(r2/th(1000)>0.8&&r2/th(1000)<1.3,'R_G=1 kΩ, 50 kHz: '+(r2*1e6).toFixed(2)+' µs (formül '+(th(1000)*1e6).toFixed(2)+' µs)');
 ok(r3/th(4700)>0.5&&r3/th(4700)<1.1,'R_G=4,7 kΩ, 20 kHz: '+(r3*1e6).toFixed(2)+' µs (formül '+(th(4700)*1e6).toFixed(2)+' µs)');
 ok(r2>r1*4&&r3>r2*2,'R_G büyüdükçe süre büyür (100 Ω < 1 kΩ < 4,7 kΩ)');}

/* ---- Föy Deney 3: PWM, drain ortalaması ≈ (1−D)·12 V ---- */
function pwmAvg(D){
  const st={};const f=1000,sq=t=>((t*f)%1)<D?10:0;
  const els=[S.Vsrc(1,0,()=>12,.05),S.R(1,2,1000),S.Diode(2,3,S.P.led('red'),{}),S.R(1,3,1000),S.Vsrc(4,0,sq,50),S.R(4,5,100),S.R(5,0,1e4),...S.MosPkg(5,3,0,P,st)];
  const dt=1/(f*200),sim=new S.Sim();sim.setup(5,els,dt);let s=0,c=0;
  for(let k=0;k<Math.round(8/f/dt);k++){sim.step();if(sim.t>3/f){s+=sim.x[3];c++;}}return s/c;
}
for(const [D,ex] of [[0.1,10.8],[0.5,6],[0.9,1.2]]){const a=pwmAvg(D);ok(Math.abs(a-ex)<0.9,'PWM D=%'+D*100+': drain ortalaması '+a.toFixed(2)+' V (beklenen ≈'+ex+' V)');}

console.log(bad?'TEST BAŞARISIZ: '+bad:'tüm MOSFET testleri geçti');process.exitCode=bad?1:0;
