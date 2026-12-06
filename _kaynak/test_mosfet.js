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

console.log(bad?'TEST BAŞARISIZ: '+bad:'tüm MOSFET testleri geçti');process.exitCode=bad?1:0;
