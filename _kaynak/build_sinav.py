import os
import sys
import argparse
import hashlib

base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sp = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, sp)

# Gözetmen PIN'i: --gozetmen-pin ile verilirse özeti _kaynak/.gozetmen_pin_hash dosyasına (git'e gönderilmez) yazılır,
# sonraki derlemelerde oradan okunur. PIN'in kendisi hiçbir dosyada saklanmaz.
_ap = argparse.ArgumentParser(description="Sınav sayfalarını derler.")
_ap.add_argument("--gozetmen-pin", default=None, help="Gözetmen ek süre PIN'i (en az 6 karakter, harf+rakam önerilir)")
_ap.add_argument("--giris-sifre", default=None, help="Öğrenci sınav giriş şifresi (en az 4 karakter)")
_args, _ = _ap.parse_known_args()
PIN_TUZ = "sayisal-sinav-2026|"
PIN_FILE = os.path.join(sp, ".gozetmen_pin_hash")
if _args.gozetmen_pin:
    if len(_args.gozetmen_pin) < 6:
        raise SystemExit("Gözetmen PIN'i en az 6 karakter olmalı.")
    with open(PIN_FILE, "w", encoding="utf-8") as f:
        f.write(hashlib.sha256((PIN_TUZ + _args.gozetmen_pin).encode("utf-8")).hexdigest())
PIN_HASH = open(PIN_FILE, encoding="utf-8").read().strip() if os.path.exists(PIN_FILE) else ""

GIRIS_TUZ = "sayisal-giris-2026|"
GIRIS_FILE = os.path.join(sp, ".sinav_giris_hash")
if _args.giris_sifre:
    if len(_args.giris_sifre) < 4:
        raise SystemExit("Sınav giriş şifresi en az 4 karakter olmalı.")
    with open(GIRIS_FILE, "w", encoding="utf-8") as f:
        f.write(hashlib.sha256((GIRIS_TUZ + _args.giris_sifre).encode("utf-8")).hexdigest())
GIRIS_HASH = open(GIRIS_FILE, encoding="utf-8").read().strip() if os.path.exists(GIRIS_FILE) else ""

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

# gizli jeneratör/osiloskop kablolarının (0,0)'a çizilmemesi ve sol KAYNAKLAR alanında tıklanabilir Kablo kutusu:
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

/* Sol boş KAYNAKLAR alanına tıklanabilir Jumper Kablo Seçim Kutusu */
const _origBuildStatic = buildStatic;
buildStatic = function buildExamStatic(){
  _origBuildStatic();
  BOARD_STATIC = BOARD_STATIC.replace('>KAYNAKLAR<', '><');
};

function drawExamWireBox(){
  const active = TOOL === 'wire';
  const curCol = WIRECOL || '#e63946';
  const strokeCol = curCol === '#ffffff' ? '#64748b' : curCol;
  const cols = [
    ['#e63946','Kırmızı'],
    ['#111','Siyah'],
    ['#1d4ed8','Mavi'],
    ['#2a9d3a','Yeşil'],
    ['#f4a300','Turuncu'],
    ['#8338ec','Mor']
  ];
  let s = `<g id="examWireBox">
    <rect x="12" y="110" width="154" height="324" rx="10" fill="#ffffff" stroke="${active?'#1d6fa5':'#cbd5e1'}" stroke-width="${active?2.4:1.4}"/>
    <text x="89" y="130" font-size="10.5" font-weight="800" fill="#1e293b" text-anchor="middle" letter-spacing=".04em">BAĞLANTI KABLOSU</text>

    <!-- Ana Tıklanabilir Kablo Kartı -->
    <g data-wbox="toggle" style="cursor:pointer">
      <rect x="20" y="138" width="138" height="122" rx="9" fill="${active?'#e3f0f9':'#f8fafc'}" stroke="${active?'#1d6fa5':'#cbd5e1'}" stroke-width="${active?2:1.2}"/>
      <!-- Metal iğne uçlu Dupont Jumper Kablo çizimi -->
      <line x1="34" y1="214" x2="48" y2="214" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
      <rect x="47" y="208" width="14" height="12" rx="2" fill="#1e293b"/>
      <path d="M61 214 C 82 214, 70 162, 92 162 C 114 162, 96 196, 117 196" fill="none" stroke="${strokeCol}" stroke-width="5.5" stroke-linecap="round"/>
      <rect x="117" y="190" width="14" height="12" rx="2" fill="#1e293b"/>
      <line x1="131" y1="196" x2="145" y2="196" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>

      <rect x="30" y="228" width="118" height="24" rx="6" fill="${active?'#1d6fa5':'#ffffff'}" stroke="#1d6fa5" stroke-width="1.3"/>
      <text x="89" y="244" font-size="10" font-weight="800" fill="${active?'#ffffff':'#1d6fa5'}" text-anchor="middle">${active?'✓ KABLO SEÇİLİ':'✎ KABLO SEÇ'}</text>
    </g>

    <text x="89" y="278" font-size="8.8" font-weight="700" fill="#64748b" text-anchor="middle">KABLO RENGİ (TIKLA &amp; ÇİZ)</text>`;

  cols.forEach(([c, name], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 20 + col * 71, y = 286 + row * 40;
    const isSel = active && WIRECOL === c;
    s += `<g data-wcol="${c}" style="cursor:pointer">
      <rect x="${x}" y="${y}" width="67" height="34" rx="7" fill="${isSel?'#eef6fc':'#f8fafc'}" stroke="${isSel?c:'#cbd5e1'}" stroke-width="${isSel?2.2:1}"/>
      <line x1="${x+8}" y1="${y+13}" x2="${x+14}" y2="${y+13}" stroke="#94a3b8" stroke-width="2"/>
      <rect x="${x+14}" y="${y+10}" width="6" height="6" rx="1" fill="#1e293b"/>
      <line x1="${x+20}" y1="${y+13}" x2="${x+47}" y2="${y+13}" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
      <rect x="${x+47}" y="${y+10}" width="6" height="6" rx="1" fill="#1e293b"/>
      <line x1="${x+53}" y1="${y+13}" x2="${x+59}" y2="${y+13}" stroke="#94a3b8" stroke-width="2"/>
      <text x="${x+33.5}" y="${y+28}" font-size="8.2" font-weight="700" fill="#334155" text-anchor="middle">${name}</text>
    </g>`;
  });

  s += `<text x="89" y="421" font-size="8" fill="#64748b" text-anchor="middle">${active?'2 deliğe sırayla tıkla (Esc: çık)':'Kabloya tıkla → deliklere bağla'}</text>
  </g>`;
  return s;
}

const _origRenderBoard = renderBoard;
renderBoard = function renderExamBoard(){
  _origRenderBoard();
  const bd = $('#bdyn');
  if(bd) bd.insertAdjacentHTML('afterbegin', drawExamWireBox());
};

const _origRenderTools = renderTools;
renderTools = function renderExamTools(){
  _origRenderTools();
  VER++;
};

board.addEventListener('pointerdown', e => {
  const wb = e.target.closest && e.target.closest('[data-wbox]');
  const wc = e.target.closest && e.target.closest('[data-wcol]');
  if(!wb && !wc) return;
  e.preventDefault();
  e.stopPropagation();
  if(wc){
    WIRECOL = wc.dataset.wcol;
    TOOL = 'wire';
  } else {
    TOOL = TOOL === 'wire' ? null : 'wire';
  }
  PLACE = null; WIRE0 = null; ghost('');
  SFX.click();
  renderTools();
  renderBoard();
  if(TOOL === 'wire') say('Kablo modu aktif: önce birinci deliğe (veya Y-0016 soketine), sonra ikinci deliğe tıklayın. (Esc: çık)', 'info');
  else say('Kablo modu kapatıldı.', 'info');
}, true);
"""

sorular_js = rd(sp + "/sinav_sorulari.js").replace(
    "if (typeof module !== 'undefined') {\n  module.exports = { SINAV_AYARLARI, TT_OPTS, SORU_BANKASI, SinavGrader };\n}",
    ""
).replace("gozetmenPinHash: '',", "gozetmenPinHash: '" + PIN_HASH + "',").replace("girisSifreHash: '',", "girisSifreHash: '" + GIRIS_HASH + "',")
sinav_app_js = rd(sp + "/sinav_app.js")
sinav_incele_js = rd(sp + "/sinav_incele.js")

exam_css = build_sim.css + r"""
  /* ---------- Sınav ve İnceleme Modu Ek Stilleri ---------- */
  body{user-select:none;-webkit-user-select:none;}
  input,textarea,select{user-select:text;-webkit-user-select:text;}
  .app{max-width:100%;width:100%;margin:0;padding:10px 14px 36px;}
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
  .ex-qgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr) minmax(0,.85fr);gap:10px;align-items:stretch;}
  .ex-pinbox,.ex-rulebox,.ex-schembox{background:#f8fafc;border:1px solid var(--line);border-radius:9px;padding:7px 10px;font-size:.82rem;}
  .ex-pinbox h4,.ex-rulebox h4,.ex-schembox h4{margin:0 0 5px;font-size:.78rem;text-transform:uppercase;color:var(--accent);letter-spacing:.03em;}
  .ex-schembox .schbox{margin:0;background:#fff;border:1px solid #e2e8f0;border-radius:7px;padding:4px 6px;display:flex;align-items:center;justify-content:center;}
  .ex-schembox .schem{max-height:178px;width:100%;height:auto;}
  .ex-pinbox table{width:100%;border-collapse:collapse;}
  .ex-pinbox td{padding:2px 5px;border-bottom:1px dashed #e2e8f0;vertical-align:top;}
  .ex-pinbox tr:last-child td{border-bottom:none;}
  .ex-pinbox td:first-child{white-space:nowrap;width:1%;padding-right:10px;}
  .ex-pinbox code{background:#e3f0f9;color:#0d3b57;font-weight:700;padding:1px 5px;border-radius:4px;font-size:.78rem;}
  .ex-rulebox ul{margin:0;padding-left:17px;}
  .ex-rulebox li{margin-bottom:3px;}

  /* Tam genişlik ızgara düzeni: sağda boş sütun kalmasını engeller */
  .row2{grid-template-columns:156px minmax(0,1fr) 220px 350px;}
  .row2.pcol{grid-template-columns:156px minmax(0,1fr) 44px 350px;}
  .row2 .side{grid-column:auto;display:flex;flex-direction:column;}
  .row2.wideb{grid-template-columns:156px minmax(0,1fr) 220px;}
  .row2.wideb.pcol{grid-template-columns:156px minmax(0,1fr) 44px;}
  .row2.wideb .parts{position:static;max-height:610px;}
  .row2.wideb .side{grid-column:1 / -1;display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));align-items:start;}
  .row2.wideb .side #fb{grid-column:1 / -1;order:-2;}
  .row2.wideb .side #icCard{grid-column:1 / -1;max-width:580px;width:100%;justify-self:center;}
  .row2.wideb .side #lessonCard{grid-column:1 / -1;}
  @media (max-width:1280px){
    .row2{grid-template-columns:152px minmax(0,1fr) 210px;}
    .row2.pcol{grid-template-columns:152px minmax(0,1fr) 44px;}
    .row2 .parts{position:static;max-height:610px;}
    .row2 .side{grid-column:1 / -1;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start;}
    .row2 .side #fb{grid-column:1 / -1;order:-2;}
    .row2 .side #icCard{grid-column:1 / -1;max-width:580px;width:100%;justify-self:center;}
    .row2 .side #lessonCard{grid-column:1 / -1;}
  }
  @media (max-width:960px){
    .ex-qgrid{grid-template-columns:1fr;}
    .row2,.row2.pcol,.row2.wideb,.row2.wideb.pcol{grid-template-columns:144px minmax(0,1fr);}
    .parts{grid-column:1 / -1;position:static;max-height:none;}
  }
  @media (max-width:720px){
    .row2,.row2.pcol,.row2.wideb,.row2.wideb.pcol{grid-template-columns:1fr;}
  }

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
  /* Süre telafisi, gözetmen ve uyarı bandı */
  .ex-bonus{font-size:.74rem;font-weight:800;color:#1f7a45;background:var(--okbg);border:1px solid #9fd5b3;border-radius:7px;padding:3px 7px;white-space:nowrap;}
  .ex-proctor{border:1px solid var(--line);background:#fff;color:var(--sub);font-size:.78rem;font-weight:700;padding:7px 10px;border-radius:9px;cursor:pointer;white-space:nowrap;}
  .ex-proctor:hover{border-color:var(--accent);color:var(--accent);}
  .ex-banner{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:120;max-width:min(720px,92vw);
    padding:11px 18px;border-radius:11px;font-weight:700;font-size:.95rem;box-shadow:0 8px 24px rgba(0,0,0,.18);text-align:center;}
  .ex-banner[hidden]{display:none;}
  .ex-banner.info{background:#eaf2f8;color:#1d4e75;border:1.5px solid #9cc3e2;}
  .ex-banner.ok{background:var(--okbg);color:var(--ok);border:1.5px solid #9fd5b3;}
  .ex-banner.warn{background:#fff6e5;color:#8a5a00;border:1.5px solid #f0c36d;}
  .ex-banner.bad{background:#fdeaea;color:#9b1c1c;border:1.5px solid #e88b8b;}
  .ev-list{max-height:220px;overflow-y:auto;font-size:.76rem;border:1px solid var(--line);border-radius:7px;margin-top:6px;}
  .ev-list div{display:grid;grid-template-columns:62px 1fr;gap:6px;padding:4px 7px;border-bottom:1px solid #eef1f5;}
  .ev-list div:last-child{border-bottom:none;}
  .ev-list .ev-t{font-family:Menlo,Consolas,monospace;color:var(--sub);}
  .ev-list .ev-kesinti,.ev-list .ev-ek_sure{background:#fff6e5;}
  .ev-list .ev-odak_kaybi,.ev-list .ev-pin_hatali,.ev-list .ev-gizli_sekme{background:#fdeaea;}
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
