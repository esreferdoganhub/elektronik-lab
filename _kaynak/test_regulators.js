/* 7805 ve LM317 çalışma noktaları: node test_regulators.js */
const S=require('./sim_solver.js');
let bad=0;
function ok(cond,text){console.log((cond?'✓':'✗')+' '+text);if(!cond)bad++;}
function run(n,els){const sim=new S.Sim();sim.setup(n,els,1e-4);for(let k=0;k<40;k++)sim.step();return {x:sim.x,fails:sim.fails};}
function fixed(vin,load){const st={},a=run(2,[S.Vsrc(1,0,()=>vin,.05),S.RegLin(1,2,0,()=>5,2,1,st),S.R(2,0,load)]);return {v:a.x[2],st,fails:a.fails};}
function adjustable(vin,r2,load){const st={},a=run(3,[S.Vsrc(1,0,()=>vin,.05),S.RegLin(1,2,3,()=>1.25,2.2,1.5,st),S.R(2,3,240),S.R(3,0,r2),S.R(2,0,load)]);return {out:a.x[2],adj:a.x[3],st,fails:a.fails};}

let a=fixed(12,220);ok(a.v>4.8&&a.v<5.2&&a.st.mode==='cv'&&a.fails===0,'7805: 12 V giriş, 220 Ω yük → ≈5 V');
a=fixed(15,220);ok(a.v>4.8&&a.v<5.2,'7805: 15 V girişte çıkış hâlâ ≈5 V');
a=fixed(6,220);ok(a.v>3.7&&a.v<4.3,'7805: 6 V girişte dropout → ≈4 V');
a=fixed(12,3);ok(a.v>2.8&&a.v<3.2&&a.st.mode==='cc','7805: ağır yükte ≈1 A akım sınırı');
let b=adjustable(12,720,1000);ok(b.out>4.8&&b.out<5.2&&b.out-b.adj>1.15&&b.out-b.adj<1.35,'LM317: 240 Ω / 720 Ω → ≈5 V ve OUT−ADJ ≈1.25 V');
b=adjustable(12,1200,1000);ok(b.out>7.2&&b.out<7.8,'LM317: R2=1.2 kΩ → ≈7.5 V');
b=adjustable(8,1200,1000);ok(b.out>5.4&&b.out<6.1&&b.st.dropout,'LM317: 8 V girişte dropout → ≈5.8 V');
console.log(bad?'TEST BAŞARISIZ: '+bad:'tüm regülatör testleri geçti');process.exitCode=bad?1:0;
