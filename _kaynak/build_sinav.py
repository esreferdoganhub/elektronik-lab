import os
import sys

base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sp = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, sp)

import cihazlar
import build_sim

rd = lambda p: open(p, encoding="utf-8").read()

core = cihazlar.scope_js()
solver = rd(sp + "/sim_solver.js").replace("if(typeof module!=='undefined')module.exports=Solver;", "")
GEN = cihazlar.gen_js()
MMJ = cihazlar.mm_js()
ics_js = rd(sp + "/sim_ics.js")
app_js = rd(sp + "/sim_app.js")

# sim_app2.js'den yalnızca düzenleyici ve ana döngü çekirdeğini al (hazır deneyler, şemalar ve EXPS hariç!)
app2_full = rd(sp + "/sim_app2.js")
marker = "/* ---------- Deney yardımcıları ---------- */"
if marker not in app2_full:
    raise RuntimeError("sim_app2.js icinde beklenen bolum isaretcisi bulunamadi!")
app2_editor = app2_full.split(marker, 1)[0]

# renderICCard'ın sınavda ezilebilmesi için function bildirimi let'e dönüştürülmezse bile JS'de function ezilebilir,
# ayrıca gizli jeneratör/osiloskop kablolarının (0,0)'a çizilmemesi için drawOverlay sadece görünür cihazları çizsin:
overlay_patch = r"""
drawOverlay = function drawExamOverlay(){
  overlay.style.opacity=CABLEMODE==='trans'?'0.22':'1';
  if(CABLEMODE==='hide'){if(overlay.innerHTML)overlay.innerHTML='';return;}
  const b=bench.getBoundingClientRect();
  overlay.setAttribute('width',b.width);overlay.setAttribute('height',b.height);
  overlay.setAttribute('viewBox',`0 0 ${b.width} ${b.height}`);
  let s='';
  const mmWrap=document.getElementById('mmInst');
  if(mmWrap && mmWrap.offsetParent!==null){
    const jr=MM.jackEl(MM.S.jack),jc=MM.jackEl('COM');
    if(jr&&jc){s+=cable(centerOf(jc),clipPt('mmB',-40),'#1b1b1b',4,true)+cable(centerOf(jr),clipPt('mmR',-40),'#c81e1e',4,true);}
  }
  overlay.innerHTML=s;
};
"""

sorular_js = rd(sp + "/sinav_sorulari.js").replace(
    "if (typeof module !== 'undefined') {\n  module.exports = { SINAV_AYARLARI, TT_OPTS, SORU_BANKASI, SinavGrader };\n}",
    ""
)
sinav_app_js = rd(sp + "/sinav_app.js")
sinav_incele_js = rd(sp + "/sinav_incele.js")

exam_css = build_sim.css + r"""
  /* ---------- Sınav ve İnceleme Modu Ek Stilleri ---------- */
  body{user-select:none;-webkit-user-select:none;}
  input,textarea,select{user-select:text;-webkit-user-select:text;}
  .app{max-width:1820px;padding:10px 14px 36px;}
  .ex-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;
    background:#fff;border:1px solid var(--line);border-radius:12px;padding:8px 14px;margin-bottom:10px;
    box-shadow:0 2px 6px rgba(16,42,67,.06);position:sticky;top:6px;z-index:30;}
  .ex-stu{display:flex;align-items:center;gap:10px;}
  .ex-stu b{display:block;font-size:.95rem;color:var(--ink);line-height:1.15;}
  .ex-stu small{font-size:.78rem;color:var(--sub);font-family:Menlo,Consolas,monospace;}
  .ex-grp{background:linear-gradient(135deg,#1d6fa5,#0d3b57);color:#fff;font-weight:800;font-size:.76rem;
    padding:5px 10px;border-radius:8px;letter-spacing:.04em;white-space:nowrap;}
  .ex-qtabs{display:flex;gap:8px;flex-wrap:wrap;}
  .ex-qtab{display:flex;flex-direction:column;align-items:flex-start;border:1.5px solid var(--line);background:#f8fafc;
    padding:5px 12px;border-radius:10px;cursor:pointer;text-align:left;transition:all .14s;}
  .ex-qtab:hover{border-color:#8fc6ea;background:#f0f7fc;}
  .ex-qtab .qn{font-size:.74rem;font-weight:800;color:var(--accent);text-transform:uppercase;}
  .ex-qtab .qt{font-size:.86rem;font-weight:700;color:var(--ink);}
  .ex-qtab .qs{font-size:.7rem;color:var(--sub);}
  .ex-qtab.on{background:var(--accent);border-color:var(--accent);box-shadow:0 3px 10px rgba(29,111,165,.25);}
  .ex-qtab.on .qn,.ex-qtab.on .qt{color:#fff;}
  .ex-qtab.on .qs{color:#d7ecfa;}
  .ex-actions{display:flex;align-items:center;gap:8px;}
  .ex-timer{font-family:Menlo,Consolas,monospace;font-size:1.15rem;font-weight:800;background:#eef5fb;color:#0d3b57;
    padding:6px 12px;border-radius:9px;border:1.5px solid #bcd8ee;white-space:nowrap;}
  .ex-timer.warn{background:#fff6e5;color:#8a5a00;border-color:#f0c36d;}
  .ex-timer.danger{background:#fdeaea;color:#9b1c1c;border-color:#e88b8b;animation:bl .9s steps(2,start) infinite;}
  .ex-submit{background:#1f7a45;color:#fff;border:none;font-weight:700;font-size:.88rem;padding:8px 14px;
    border-radius:9px;cursor:pointer;box-shadow:0 2px 6px rgba(31,122,69,.25);}
  .ex-submit:hover{background:#176136;}
  .ex-submit:disabled{opacity:.5;cursor:default;}

  .ex-qbox{background:#fff;border:1px solid var(--line);border-left:5px solid var(--accent);border-radius:12px;
    padding:10px 14px;margin-bottom:10px;}
  .ex-qhead{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;}
  .ex-qhead h2{margin:3px 0 4px;font-size:1.08rem;color:var(--ink);}
  .ex-badge{display:inline-block;background:#e3f0f9;color:var(--accent);font-size:.72rem;font-weight:800;
    padding:2px 8px;border-radius:6px;letter-spacing:.04em;}
  .ex-rubric-hint{font-size:.75rem;color:var(--sub);margin-left:8px;font-weight:600;}
  .ex-qdesc{margin:4px 0 8px;font-size:.9rem;color:var(--ink);}
  .ex-qgrid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:10px;}
  .ex-pinbox,.ex-rulebox{background:#f8fafc;border:1px solid var(--line);border-radius:9px;padding:7px 10px;font-size:.82rem;}
  .ex-pinbox h4,.ex-rulebox h4{margin:0 0 5px;font-size:.78rem;text-transform:uppercase;color:var(--accent);letter-spacing:.03em;}
  .ex-pinbox table{width:100%;border-collapse:collapse;}
  .ex-pinbox td{padding:2px 5px;border-bottom:1px dashed #e2e8f0;vertical-align:top;}
  .ex-pinbox tr:last-child td{border-bottom:none;}
  .ex-pinbox td:first-child{white-space:nowrap;width:1%;padding-right:10px;}
  .ex-pinbox code{background:#e3f0f9;color:#0d3b57;font-weight:700;padding:1px 5px;border-radius:4px;font-size:.78rem;}
  .ex-rulebox ul{margin:0;padding-left:17px;}
  .ex-rulebox li{margin-bottom:3px;}

  .row2{grid-template-columns:160px minmax(0,1fr) 226px 365px;}
  .row2.pcol{grid-template-columns:160px minmax(0,1fr) 44px 365px;}

  .tt-wrap{overflow-x:auto;}
  .ex-tt{width:100%;border-collapse:collapse;font-size:.8rem;}
  .ex-tt th,.ex-tt td{border:1px solid var(--line);padding:4px 5px;text-align:center;}
  .ex-tt th{background:#f1f5f9;font-weight:700;color:var(--ink);}
  .ex-tt th.ans-col{background:#e3f0f9;color:#0d3b57;}
  .ex-tt td.in-cell{font-family:Menlo,Consolas,monospace;font-weight:600;background:#fcfdfe;}
  .tt-sel{width:100%;padding:3px 4px;border:1px solid #cbd5e1;border-radius:5px;font-size:.78rem;background:#fff;font-weight:600;cursor:pointer;}
  .tt-sel.filled{border-color:var(--accent);background:#f0f8ff;color:#0d3b57;}

  /* Modal (Giriş & Teslim) */
  .ex-modal{position:fixed;inset:0;background:rgba(15,23,42,.68);backdrop-filter:blur(4px);z-index:100;
    display:grid;place-items:center;padding:16px;}
  .ex-modal[hidden]{display:none;}
  .ex-modal-card{background:#fff;border-radius:16px;padding:24px 26px;max-width:440px;width:100%;
    box-shadow:0 20px 50px rgba(0,0,0,.3);text-align:center;}
  .ex-modal-card h2{margin:4px 0 8px;color:var(--ink);font-size:1.25rem;}
  .ex-form{text-align:left;display:flex;flex-direction:column;gap:10px;}
  .ex-form label{font-size:.84rem;font-weight:700;color:var(--ink);display:flex;flex-direction:column;gap:4px;}
  .ex-form input[type=text],.ex-form input[type=password]{padding:9px 11px;border:1.5px solid var(--line);border-radius:9px;font-size:.94rem;font-family:inherit;}
  .ex-form input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px #e3f0f9;}
  .ex-grp-pick{display:grid;grid-template-columns:1fr 1fr;gap:8px;}
  .grp-btn{padding:9px;border:1.5px solid var(--line);background:#f8fafc;border-radius:9px;font-weight:700;cursor:pointer;font-size:.9rem;}
  .grp-btn.on{background:var(--accent);color:#fff;border-color:var(--accent);}
  .ex-btn-pri{background:var(--accent);color:#fff;border:none;padding:11px 16px;border-radius:10px;font-size:.95rem;font-weight:700;cursor:pointer;}
  .ex-btn-pri:hover{background:#165985;}
  .ex-err{background:var(--badbg);color:var(--bad);padding:8px 10px;border-radius:8px;font-size:.82rem;font-weight:600;}
  .ex-ok-icon{width:54px;height:54px;border-radius:50%;background:var(--okbg);color:var(--ok);font-size:1.8rem;
    font-weight:800;display:grid;place-items:center;margin:0 auto 10px;}
  .ex-receipt{background:#f1f5f9;border:1px dashed #94a3b8;border-radius:9px;padding:9px 12px;margin:10px 0;font-family:Menlo,Consolas,monospace;font-size:.9rem;}

  /* İnceleme (Hoca) Ekranı */
  .rev-brand{display:flex;align-items:center;gap:8px;}
  .rev-search-wrap{display:flex;flex:1;gap:8px;min-width:280px;max-width:860px;}
  .rev-search-wrap input[type=search]{flex:1.2;padding:7px 11px;border:1.5px solid #8fc6ea;border-radius:9px;font-size:.88rem;}
  .rev-search-wrap select{padding:7px 9px;border:1px solid var(--line);border-radius:9px;font-size:.84rem;background:#fff;max-width:340px;}
  .rub-list{display:flex;flex-direction:column;gap:4px;margin-top:6px;}
  .rub-item{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:5px 8px;border-radius:7px;font-size:.78rem;line-height:1.3;}
  .rub-item.ok{background:var(--okbg);color:#14532d;}
  .rub-item.bad{background:var(--badbg);color:#7f1d1d;}
  .rub-item b{white-space:nowrap;font-family:Menlo,Consolas,monospace;}
  @media (max-width:960px){.ex-qgrid{grid-template-columns:1fr;}}
"""

def build_page(title, extra_js, out_rel_path):
    html = f"""<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{title}</title>
<style>{exam_css}</style>
</head>
<body>
<div class="app">
  <header class="ex-topbar" id="examTopBar"></header>
  <section class="ex-qbox" id="examQuestionBox"></section>

  <!-- Çekirdek motorun beklediği jeneratör/osiloskop SVG kökleri gizli tutulur -->
  <div hidden aria-hidden="true">
    <svg id="genSvg" viewBox="0 0 900 605" xmlns="http://www.w3.org/2000/svg"><g id="genG"></g><g id="genBench"></g></svg>
    <svg id="scopeSvg" viewBox="0 0 960 500" xmlns="http://www.w3.org/2000/svg"><g id="scopeRoot"></g></svg>
    <div id="monCard" data-closed="1"></div>
  </div>

  <div id="bench">
    <div class="row2">
      <div class="inst" id="mmInst"><div class="ilabel">Multimetre · UT136B+</div>
        <svg id="mmSvg" viewBox="22 0 336 612" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="lcdbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdeee8"/><stop offset="1" stop-color="#b3e0d9"/></linearGradient></defs>
          <g id="meterG" transform="translate(30 5)"></g>
        </svg></div>
      <div class="boardWrap"><div id="tools"></div><svg id="board" viewBox="0 0 1230 606" xmlns="http://www.w3.org/2000/svg"></svg></div>
      <aside class="parts" id="parts"></aside>
      <aside class="side">
        <div class="card" id="lessonCard"></div>
        <div id="fb">Y-0016 Mini panelinden +5 V, GND, giriş anahtarları ve LED bağlantılarını kurunuz.</div>
        <div class="card" id="icCard"></div>
        <div class="card" id="propCard"></div>
        <div class="card" id="infoCard"></div>
        <div class="card" id="simCard"></div>
      </aside>
    </div>
    <svg id="overlay" xmlns="http://www.w3.org/2000/svg"></svg>
    <div id="dragImg"></div>
  </div>
</div>

<div class="ex-modal" id="examModal"></div>

<script>
{core}
{solver}
{GEN}
{MMJ}
{ics_js}
{app_js}
{app2_editor}
{overlay_patch}
{sorular_js}
{extra_js}
</script>
</body>
</html>
"""
    out_path = os.path.join(base, out_rel_path)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(html)
    print("ok", out_rel_path, len(html))

if __name__ == "__main__":
    build_page("Sayısal Tasarım Uygulama Sınavı", sinav_app_js, "sinav/sayisal-tasarim.html")
    build_page("Sınav Değerlendirme ve Canlı Board · Öğretim Elemanı", sinav_incele_js, "sinav/incele.html")
