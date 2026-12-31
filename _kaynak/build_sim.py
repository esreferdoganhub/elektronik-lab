import re, os
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sp = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(p, encoding="utf-8").read()
import sys
sys.path.insert(0, sp)
import cihazlar
core = cihazlar.scope_js()
solver = rd(sp + "/sim_solver.js").replace("if(typeof module!=='undefined')module.exports=Solver;", "")
GEN = cihazlar.gen_js()
MMJ = cihazlar.mm_js()

css = r"""
  :root{--bg:#eef1f5;--panel:#fff;--ink:#1f2933;--sub:#52606d;--accent:#1d6fa5;--accent2:#c0392b;--line:#d9e2ec;
    --ok:#1f7a45;--okbg:#eaf7ec;--warn:#8a5a00;--warnbg:#fff6e5;--bad:#9b1c1c;--badbg:#fdeaea;--info:#1d4e75;--infobg:#eaf2f8;}
  *{box-sizing:border-box;}
  body{margin:0;background:var(--bg);color:var(--ink);font-family:"Segoe UI","Helvetica Neue",Arial,sans-serif;line-height:1.5;}
  .app{max-width:1760px;margin:0 auto;padding:16px 16px 50px;}
  header.cover{background:linear-gradient(135deg,#1d6fa5,#0d3b57);color:#fff;border-radius:14px;padding:16px 24px;margin-bottom:12px;}
  header.cover h1{margin:0 0 2px;font-size:1.4rem;}header.cover p{margin:0;opacity:.9;font-size:.9rem;}
  nav#chips{background:var(--panel);border:1px solid var(--line);border-radius:14px;margin-bottom:12px;box-shadow:0 1px 3px rgba(16,42,67,.06);}
  nav#chips button{font-family:inherit;cursor:pointer;}
  nav#chips button:focus-visible,nav#chips input:focus-visible{outline:2px solid var(--accent);outline-offset:2px;}
  .navtop{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--line);}
  .navareas{display:flex;gap:4px;background:#eef1f5;padding:4px;border-radius:11px;}
  .navarea{display:flex;align-items:center;gap:7px;border:none;background:transparent;padding:7px 14px;border-radius:8px;font-size:.92rem;color:var(--sub);font-weight:600;transition:background .15s,color .15s;}
  .navarea:hover{color:var(--ink);background:#e2e8ef;}
  .navarea.on{background:#fff;color:var(--accent);box-shadow:0 1px 3px rgba(16,42,67,.15);}
  .navarea .ar{font-size:.72rem;font-weight:600;color:#7b8794;background:#e4e9ef;border-radius:6px;padding:1px 6px;}
  .navarea.on .ar{background:#e3f0f9;color:var(--accent);}
  .navarea .ap{font-size:.72rem;color:var(--ok);font-weight:700;}
  .navarea .ap:empty{display:none;}
  .navsearch{position:relative;flex:1 1 170px;max-width:340px;}
  .navsearch input{width:100%;border:1px solid var(--line);border-radius:9px;padding:8px 10px 8px 32px;font-size:.9rem;background:#f8fafc;font-family:inherit;}
  .navsearch input:focus{background:#fff;border-color:#8fc6ea;outline:none;box-shadow:0 0 0 3px #e3f0f9;}
  .navsearch svg{position:absolute;left:10px;top:50%;transform:translateY(-50%);width:15px;height:15px;stroke:#9aa5b1;fill:none;stroke-width:2.4;pointer-events:none;}
  .navpos{display:flex;align-items:center;gap:6px;font-size:.86rem;color:var(--sub);white-space:nowrap;}
  .navpos b{color:var(--ink);}
  .navstep{width:30px;height:30px;border:1px solid var(--line);background:#fff;border-radius:8px;color:var(--accent);font-size:.8rem;}
  .navstep:hover:not(:disabled){background:#e3f0f9;border-color:#8fc6ea;}
  .navstep:disabled{opacity:.35;cursor:default;}
  .navfree{margin-left:auto;white-space:nowrap;border:1.5px dashed #8fc6ea;background:#f3f9fd;color:var(--accent);padding:7px 14px;border-radius:9px;font-size:.88rem;font-weight:600;}
  .navfree:hover{background:#e3f0f9;}
  .navfree.on{background:var(--accent);color:#fff;border-style:solid;border-color:var(--accent);}
  .navgroups{display:flex;flex-wrap:wrap;gap:12px 22px;padding:10px 12px 12px;}
  .navgrp{min-width:0;}
  .ngl{font-size:.76rem;font-weight:700;color:#7b8794;margin:0 0 5px 2px;}
  .ngi{display:flex;flex-wrap:wrap;gap:6px;}
  .navexp{position:relative;display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:#fff;padding:5px 12px 5px 5px;border-radius:10px;text-align:left;transition:border-color .12s,box-shadow .12s,background .12s;}
  .navexp:hover{border-color:#8fc6ea;box-shadow:0 2px 6px rgba(29,111,165,.12);}
  .navexp .nn{flex:none;min-width:26px;height:26px;padding:0 4px;display:grid;place-items:center;border-radius:7px;background:#eef1f5;color:#486581;font-size:.8rem;font-weight:700;}
  .navexp .nt{display:flex;flex-direction:column;line-height:1.15;}
  .navexp .nt b{font-size:.86rem;font-weight:600;color:var(--ink);white-space:nowrap;}
  .navexp .nt small{font-size:.7rem;color:#8795a1;white-space:nowrap;}
  .navexp .nd{position:absolute;top:-6px;right:-6px;width:17px;height:17px;border-radius:50%;background:var(--ok);color:#fff;font-size:.65rem;display:grid;place-items:center;box-shadow:0 0 0 2px #fff;}
  .navexp.done .nn{background:var(--okbg);color:var(--ok);}
  .navexp.on{background:var(--accent);border-color:var(--accent);box-shadow:0 3px 10px rgba(29,111,165,.3);}
  .navexp.on .nn{background:rgba(255,255,255,.2);color:#fff;}
  .navexp.on .nt b{color:#fff;}.navexp.on .nt small{color:#cfe4f3;}
  .navempty{font-size:.88rem;color:var(--sub);padding:6px 2px;}
  @media (max-width:760px){
    .navtop{gap:8px;}.navareas{width:100%;}.navarea{flex:1;justify-content:center;padding:7px 6px;}
    .navarea .al{font-size:.84rem;white-space:nowrap;}.navarea .ar{display:none;}.navsearch{max-width:none;flex-basis:100%;order:3;}
    .navfree{margin-left:0;}.navpos{margin-left:auto;}
    .navgroups{flex-wrap:nowrap;overflow-x:auto;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;}
    .navgrp{flex:none;scroll-snap-align:start;}.ngi{flex-wrap:nowrap;}
  }
  #bench{position:relative;}
  .row1{display:grid;grid-template-columns:minmax(0,.84fr) minmax(0,1fr);gap:12px;margin-bottom:12px;}
  .row2{display:grid;grid-template-columns:168px minmax(0,1fr) 232px 330px;gap:12px;align-items:start;}
  .row2.pcol{grid-template-columns:168px minmax(0,1fr) 44px 330px;}
  .row2.wideb{grid-template-columns:168px minmax(0,1fr) 220px;}
  .row2.wideb.pcol{grid-template-columns:168px minmax(0,1fr) 44px;}
  .row2.wideb .side{grid-column:1 / -1;display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));align-items:start;}
  .parts{background:#eef1f5;border:1px solid var(--line);border-radius:12px;overflow:hidden;display:flex;flex-direction:column;max-height:calc(100vh - 24px);position:sticky;top:12px;}
  .parts .phead{display:flex;align-items:stretch;border-bottom:1px solid var(--line);background:#f7f8fa;}
  .parts .psel{flex:1;padding:6px 10px;min-width:0;}
  .parts .psel span{display:block;font-size:.7rem;color:var(--sub);}
  .parts .psel select{width:100%;border:none;background:transparent;font-size:.95rem;font-weight:600;color:var(--ink);padding:0;cursor:pointer;}
  .parts .ptog{width:40px;border:none;border-left:1px solid var(--line);background:#f7f8fa;cursor:pointer;font-size:1.1rem;color:#334e68;}
  .parts .ptog:hover{background:#e9eef4;}
  .parts .psearch{position:relative;margin:10px;}
  .parts .psearch input{width:100%;border:1px solid var(--line);border-radius:6px;padding:7px 30px 7px 10px;font-size:.9rem;background:#fff;}
  .parts .psearch svg{position:absolute;right:9px;top:8px;width:16px;height:16px;stroke:#9aa5b1;fill:none;stroke-width:2.2;}
  .parts .plist{overflow-y:auto;padding:0 10px 12px;}
  .parts h4{margin:10px 2px 6px;font-size:.95rem;font-weight:600;color:#1d8fd1;border-bottom:1px solid #d5dde6;padding-bottom:3px;}
  .parts .pgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;}
  .parts .pc{background:#fff;border:1px solid transparent;border-radius:8px;padding:6px 2px 5px;text-align:center;cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none;transition:border-color .12s,box-shadow .12s;}
  .parts .pc:hover{border-color:#8fc6ea;box-shadow:0 2px 6px rgba(29,111,165,.12);}
  .parts .pc.on{border-color:#1d8fd1;box-shadow:0 0 0 2px #cfe7f7;}
  .parts .pc.on span{color:#1d8fd1;}
  .parts .pc svg{width:44px;height:44px;display:block;margin:0 auto 2px;pointer-events:none;}
  .parts .pc span{font-size:.68rem;line-height:1.15;color:#333;display:block;min-height:2.3em;pointer-events:none;}
  .parts .phint{font-size:.72rem;color:var(--sub);margin:8px 2px 0;}
  .parts .pempty{font-size:.8rem;color:var(--sub);padding:10px 2px;}
  .row2.pcol .parts .psel,.row2.pcol .parts .psearch,.row2.pcol .parts .plist{display:none;}
  .row2.pcol .parts .ptog{width:100%;border-left:none;height:44px;}
  .row2.pcol .parts .pvert{display:block;}
  .parts .pvert{display:none;writing-mode:vertical-rl;transform:rotate(180deg);font-size:.8rem;font-weight:600;color:#334e68;margin:10px auto;cursor:pointer;}
  #dragImg{position:fixed;left:0;top:0;width:52px;height:52px;pointer-events:none;z-index:50;display:none;opacity:.85;filter:drop-shadow(0 4px 8px rgba(0,0,0,.25));}
  .inst,.boardWrap{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:6px;}
  .ilabel{font-size:.74rem;color:var(--sub);text-transform:uppercase;letter-spacing:.05em;margin:2px 6px 4px;}
  .inst svg,#board{width:100%;height:auto;display:block;user-select:none;touch-action:none;}
  #overlay{position:absolute;left:0;top:0;pointer-events:none;z-index:5;}
  #tools{display:flex;flex-wrap:wrap;gap:4px;padding:4px 4px 8px;align-items:center;}
  .tb{border:1px solid var(--line);background:#f8fafc;border-radius:6px;padding:4px 8px;font-size:.78rem;cursor:pointer;}
  .tb:hover{border-color:var(--accent);} .tb.on{background:var(--accent);color:#fff;border-color:var(--accent);} .tb:disabled{opacity:.4;cursor:default;}
  #tools select{font-size:.78rem;padding:3px;border-radius:6px;border:1px solid var(--line);}
  .sep{width:1px;height:20px;background:var(--line);margin:0 4px;}
  .side{display:flex;flex-direction:column;gap:10px;}
  .card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 14px;}
  .card h2{margin:0 0 4px;font-size:1.02rem;color:var(--accent);}
  .card .stepno{font-size:.74rem;color:var(--sub);text-transform:uppercase;letter-spacing:.04em;}
  .card p{margin:6px 0;font-size:.9rem;}
  .card details{font-size:.85rem;margin:4px 0;} .card details summary{cursor:pointer;color:var(--accent);}
  .schbox{background:#fff;border:1px solid var(--line);border-radius:8px;padding:6px;margin:6px 0;} .schem{display:block;width:100%;max-width:420px;height:auto;margin:0 auto;}
  .schem-bar{margin-top:8px;background:#f8fafc;border:1px solid var(--line);border-radius:10px;padding:8px 10px;}
  .schem-bar-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;}
  .schem-bar-head .stitle{font-size:.76rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--accent);}
  .schem-bar-head .ssub{font-size:.78rem;color:var(--sub);font-weight:600;margin-left:6px;text-transform:none;letter-spacing:0;}
  .schem-bar-body{background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:8px;display:flex;justify-content:center;align-items:center;overflow-x:auto;}
  .schem-bar-body .schem{max-width:560px;max-height:230px;width:100%;height:auto;}
  .schem-bar.collapsed .schem-bar-body{display:none;} .schem-bar.collapsed .schem-bar-head{margin-bottom:0;}
  .schem .sw{fill:none;stroke:#1f2933;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round;} .schem .sa{stroke-width:1.3;}
  .schem .sf{fill:#1f2933;stroke:#1f2933;stroke-width:1.5;stroke-linejoin:round;} .schem .sc{fill:#fff;stroke:#1f2933;stroke-width:1.8;} .schem .sd{fill:#1f2933;}
  .schem text{font:600 12px "Segoe UI",Arial,sans-serif;fill:#1f2933;} .schem .sv{font-weight:400;fill:#52606d;font-size:11px;} .schem .sp{font-size:13px;font-weight:700;} .schem .ss{font-size:9px;baseline-shift:sub;}
  .card .intro{background:#f4f8fc;border-radius:8px;padding:6px 8px;font-size:.84rem;}
  .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center;}
  button.b{border:1px solid var(--line);background:#fff;color:var(--ink);padding:6px 11px;border-radius:8px;cursor:pointer;font-size:.86rem;}
  button.b:hover{border-color:var(--accent);} button.b.pri{background:var(--accent);color:#fff;border-color:var(--accent);}
  button.b.sm{padding:4px 9px;font-size:.8rem;} button.b:disabled{opacity:.45;cursor:default;}
  .steps{display:flex;gap:5px;margin-top:8px;flex-wrap:wrap;}
  .steps .dot{width:22px;height:22px;border-radius:50%;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;font-size:.72rem;cursor:pointer;background:#fff;}
  .steps .dot.cur{border-color:var(--accent);color:var(--accent);font-weight:700;} .steps .dot.ok{background:var(--okbg);border-color:var(--ok);color:var(--ok);}
  .chk{font-size:.84rem;margin-top:4px;} .okc{color:var(--ok);font-weight:600;} .wait{color:var(--sub);}
  #fb{border-radius:10px;padding:9px 12px;font-size:.88rem;border-left:5px solid var(--info);background:var(--infobg);color:var(--info);min-height:40px;}
  #fb.ok{border-color:var(--ok);background:var(--okbg);color:var(--ok);} #fb.warn{border-color:#e0a11a;background:var(--warnbg);color:var(--warn);} #fb.bad{border-color:var(--accent2);background:var(--badbg);color:var(--bad);}
  .props label{display:block;font-size:.85rem;margin:5px 0;} .props select,.props input[type=range]{margin-left:6px;vertical-align:middle;}
  .props .vin{display:inline-flex;gap:4px;align-items:center;margin-left:6px;vertical-align:middle;} .props .vin select{margin-left:0;max-width:7.5em;}
  .props .vtxt{width:6.5em;padding:2px 5px;font:inherit;font-family:Menlo,Consolas,monospace;font-size:.82rem;border:1px solid var(--line);border-radius:5px;}
  .vpop{position:fixed;z-index:60;width:258px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px 10px 7px;
    box-shadow:0 10px 30px rgba(15,30,50,.22),0 2px 6px rgba(15,30,50,.12);font-size:.84rem;color:var(--ink);animation:vpIn .26s cubic-bezier(.34,1.56,.64,1) both;}
  .vpop.out{animation:vpOut .16s ease-in both;pointer-events:none;}
  .vpop .vparr{position:absolute;left:var(--ax);bottom:-7px;width:12px;height:12px;margin-left:-6px;background:var(--panel);border-right:1px solid var(--line);border-bottom:1px solid var(--line);transform:rotate(45deg);}
  .vpop.below .vparr{bottom:auto;top:-7px;transform:rotate(225deg);}
  .vpop .vph{display:flex;justify-content:space-between;align-items:center;font-weight:700;color:var(--accent);margin-bottom:6px;}
  .vpop .vpx{border:0;background:none;color:var(--sub);cursor:pointer;font-size:.85rem;padding:0 2px;border-radius:4px;} .vpop .vpx:hover{background:var(--line);}
  .vpop .vpr{display:flex;gap:6px;align-items:center;} .vpop .vpl{color:var(--sub);font-size:.8rem;}
  .vpop .vpi{flex:1;min-width:0;padding:5px 8px;font-family:Menlo,Consolas,monospace;font-size:.95rem;border:1.5px solid var(--accent);border-radius:7px;outline:none;transition:border-color .15s,background .15s,box-shadow .15s;}
  .vpop .vpi:focus{box-shadow:0 0 0 3px rgba(29,111,165,.18);}
  .vpop .vpok{border:0;background:var(--accent);color:#fff;border-radius:7px;width:32px;height:30px;cursor:pointer;font-size:1rem;transition:transform .12s;} .vpop .vpok:active{transform:scale(.9);}
  .vpop .vpc{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px;}
  .vpop .vpc button{border:1px solid var(--line);background:#f6f8fb;border-radius:999px;padding:2px 8px;font-size:.74rem;cursor:pointer;color:var(--ink);transition:background .12s,transform .12s;}
  .vpop .vpc button:hover{background:#e3edf6;transform:translateY(-1px);} .vpop .vpc button.on{background:var(--accent);border-color:var(--accent);color:#fff;}
  .vpop .vpe{color:var(--bad);font-size:.76rem;margin-top:5px;min-height:0;} .vpop .vpe:empty{display:none;}
  .vpop .vpt{color:var(--sub);font-size:.68rem;margin-top:6px;}
  .vpop.bad .vpi{border-color:var(--accent2);background:var(--badbg);}
  .vpop.shake{animation:vpShake .32s ease;}
  .vpop.done .vpi{border-color:var(--ok);background:var(--okbg);} .vpop.done .vpok{background:var(--ok);}
  .vpop .vpi.tick{animation:vpTick .18s ease;}
  .vpop .vps{margin-top:8px;} .vpop .vps>.vpl{display:block;margin-bottom:3px;}
  .vpop .vps .vpc{margin-top:0;}
  .vpop .vsw{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:4px;vertical-align:-1px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.25);}
  .vpop .vpc button.on .vsw{box-shadow:0 0 0 2px #fff,inset 0 0 0 1px rgba(0,0,0,.25);}
  .vpop .vprg{display:flex;align-items:center;gap:8px;flex-wrap:wrap;} .vpop .vprg>.vpl{display:inline;margin:0;} .vpop .vprg input{flex:1;min-width:100px;accent-color:var(--accent);} .vpop .vprg b{font-family:Menlo,Consolas,monospace;font-size:.8rem;min-width:4.2em;text-align:right;}
  .vpop .vtg{display:inline-flex;align-items:center;gap:8px;border:0;background:none;padding:0;cursor:pointer;font:inherit;color:var(--ink);}
  .vpop .vtg i{position:relative;width:34px;height:19px;border-radius:999px;background:#c9d2dc;transition:background .2s;flex:none;}
  .vpop .vtg i::after{content:'';position:absolute;left:2px;top:2px;width:15px;height:15px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .22s cubic-bezier(.34,1.56,.64,1);}
  .vpop .vtg.on i{background:var(--ok);} .vpop .vtg.on i::after{transform:translateX(15px);}
  .vpop .vpinfo{margin-top:7px;color:var(--sub);font-size:.78rem;line-height:1.45;}
  .vpop .vplive{margin-top:7px;padding:4px 7px;border-radius:6px;background:#eef5fb;color:var(--info);font-family:Menlo,Consolas,monospace;font-size:.74rem;}
  .vpop .vplive[hidden]{display:none;}
  .vpop .vpburn{margin:2px 0 4px;padding:5px 7px;border-radius:6px;background:var(--badbg);color:var(--bad);font-size:.8rem;}
  .vpop .vpburn button{margin-left:6px;border:0;border-radius:6px;background:var(--accent2);color:#fff;padding:2px 9px;cursor:pointer;}
  .vpop .pulse{animation:vpPulse .3s ease;}
  @keyframes vpPulse{40%{transform:scale(1.12);}}
  @keyframes vpIn{from{opacity:0;transform:scale(.6) translateY(6px);}to{opacity:1;transform:none;}}
  @keyframes vpOut{to{opacity:0;transform:scale(.85) translateY(4px);}}
  @keyframes vpShake{0%,100%{transform:none;}20%{transform:translateX(-6px);}40%{transform:translateX(5px);}60%{transform:translateX(-3px);}80%{transform:translateX(2px);}}
  @keyframes vpTick{50%{transform:scale(1.05);}}
  @media (prefers-reduced-motion:reduce){.vpop,.vpop.out,.vpop.shake,.vpop .vpi.tick,.vpop .pulse{animation-duration:1ms;} .vpop .vtg i,.vpop .vtg i::after{transition:none;}}
  .props .vtxt.bad{border-color:var(--accent2);background:var(--badbg);} .props .verr{font-size:.78rem;color:var(--bad);margin:2px 0 4px;}
  .simline{font-size:.82rem;color:var(--sub);margin-top:4px;}
  .cablab{font-size:.78rem;color:var(--sub);margin-right:2px;} .seg{display:inline-flex;gap:2px;}
  #monCard .mhead{display:flex;justify-content:space-between;align-items:center;}
  #monCard .mstat{font-size:.72rem;font-weight:700;background:#e8f7ee;color:#1f7a45;border-radius:6px;padding:1px 6px;}
  #monCard .mblk{border-top:1px solid var(--line);padding-top:8px;margin-top:8px;}
  #monCard .mt{font-size:.78rem;font-weight:700;color:var(--accent);margin-bottom:3px;}
  #monCard .mbig{font-family:Menlo,Consolas,monospace;font-size:1.5rem;font-weight:700;background:#c4ebe4;color:#12302c;border-radius:6px;padding:2px 10px;display:inline-block;margin:2px 0;}
  #monCard .msub{font-size:.76rem;color:var(--sub);}
  #monCard .off{color:#c0392b;font-weight:600;} #monCard .onb{color:#1f7a45;font-weight:700;}
  #monCard .mini{width:100%;height:auto;border-radius:6px;display:block;margin:4px 0;}
  #monCard .mempty{font-size:.8rem;color:var(--sub);background:#f2f4f7;border-radius:6px;padding:14px;text-align:center;margin:4px 0;}
  #monCard .mch{font-size:.82rem;margin:5px 0;}
  #monCard .dotc{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px;}
  #monCard .mgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:1px 8px;font-size:.76rem;color:var(--sub);margin-top:2px;}
  #monCard .mgrid b{color:var(--ink);font-family:Menlo,Consolas,monospace;font-weight:600;}
  #infoCard h2{font-size:.95rem;} #infoCard p{font-size:.84rem;}
  .el.sel{filter:drop-shadow(0 0 3px #1d6fa5);}
  .halo{display:none;}
  [data-btn],[data-row],[data-chsel]{cursor:pointer;} [data-btn]{transition:transform .08s,filter .08s;} [data-btn].pressed{transform:translate(0,2.5px);filter:brightness(.78);}
  .blink{animation:bl 1s steps(2,start) infinite;} @keyframes bl{50%{opacity:0}}
  .knobwrap{cursor:grab;} .scb{cursor:pointer;transition:transform .08s,filter .08s;} .scb.scp{transform:translate(0,2px);filter:brightness(.8);} .scknob{cursor:grab;}
  .meter-label{font:700 12px "Segoe UI",Arial,sans-serif;fill:#e8e8e8;}
  .clickable{cursor:pointer;} .knob{cursor:grab;} .beepicon{animation:bp .25s infinite alternate;} @keyframes bp{to{opacity:.25}}
  .ds-head{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}
  .ds-badge{font-size:.73rem;font-weight:700;padding:2px 8px;border-radius:10px;}
  .ds-badge.ok{background:var(--okbg);color:var(--ok);} .ds-badge.warn{background:var(--warnbg);color:var(--warn);}
  .ds-badge.bad{background:var(--badbg);color:var(--bad);} .ds-badge.wait{background:#f1f5f9;color:var(--sub);}
  .ds-tabs{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0;}
  .ds-tab{border:1px solid var(--line);background:#f8fafc;padding:3px 9px;border-radius:12px;font-size:.76rem;font-weight:600;cursor:pointer;color:var(--ink);}
  .ds-tab.on{background:var(--accent);color:#fff;border-color:var(--accent);}
  .ds-wrap{background:#f8fafc;border:1px solid var(--line);border-radius:8px;padding:4px;margin:6px 0;}
  .ds-svg{width:100%;height:auto;display:block;}
  .ds-pininfo{background:#f1f5f9;border-radius:6px;padding:6px 8px;font-size:.8rem;color:var(--ink);margin-bottom:6px;min-height:34px;line-height:1.35;}
  .ds-tt{width:100%;border-collapse:collapse;font-size:.76rem;margin-top:4px;}
  .ds-tt th,.ds-tt td{border:1px solid var(--line);padding:3px 5px;text-align:center;}
  .ds-tt th{background:#f1f5f9;font-weight:700;}
  .ds-note{font-size:.76rem;color:var(--sub);margin-top:5px;}
  .dip-bits{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:4px;}
  @media (max-width:1440px){.row2{grid-template-columns:168px minmax(0,1fr) 224px;} .row2.pcol{grid-template-columns:168px minmax(0,1fr) 44px;} .side{grid-column:1 / -1;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start;}}
  @media (max-width:1000px){.row2,.row2.pcol,.row2.wideb,.row2.wideb.pcol{grid-template-columns:150px minmax(0,1fr);} .parts{grid-column:1 / -1;position:static;max-height:none;}}
  @media (max-width:800px){.row1{grid-template-columns:1fr;} .row2,.row2.pcol,.row2.wideb,.row2.wideb.pcol{grid-template-columns:1fr;} .parts{position:static;max-height:none;}}
"""

html = f"""<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Deney Simülatörü</title>
<link rel="canonical" href="https://lab.academictranslate.com/Deney_Simulatoru.html">
<meta name="description" content="Breadboard deney simülatörü: devreyi kurun, gerçek devre çözücüyle multimetre ve osiloskopla ölçün. Doğrultmaçtan buck dönüştürücüye adım adım deneyler.">
<style>{css}</style>
<script src="site-nav.js"></script>
</head>
<body>
<div class="app">
  <header class="cover">
    <h1>Elektronik Deney Simülatörü – Breadboard + Multimetre + Jeneratör + Osiloskop</h1>
    <p>Gerçek devre çözücüyle (düğüm analizi, Newton-Raphson, zaman adımı) çalışır. Elemanları breadboard'a yerleştir, probları ve klipsleri deliklere tak, cihazlarla ölç. Gerçekteki gibi: LED, direnç ve sigorta yanabilir; toprak klipsleri şebeke toprağına bağlıdır.</p>
  </header>
  <nav id="chips"></nav>
  <div id="bench">
    <div class="row1">
      <div class="inst"><div class="ilabel">Fonksiyon jeneratörü · UNI-T UTG932E</div>
        <svg id="genSvg" viewBox="0 0 900 605" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="redglow"><stop offset="0" stop-color="#ff2b2b" stop-opacity=".95"/><stop offset="1" stop-color="#ff2b2b" stop-opacity="0"/></radialGradient>
            <radialGradient id="knobg" cx="45%" cy="40%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfcdc6"/></radialGradient>
            <radialGradient id="knobin" cx="45%" cy="40%"><stop offset="0" stop-color="#9aa0a8"/><stop offset="1" stop-color="#d7d9dc"/></radialGradient>
          </defs>
          <g id="genG" transform="translate(12 10) scale(1.14)"></g><g id="genBench"></g>
        </svg></div>
      <div class="inst"><div class="ilabel">Osiloskop · RIGOL DS1202Z-E</div>
        <svg id="scopeSvg" viewBox="0 0 960 500" xmlns="http://www.w3.org/2000/svg"><g id="scopeRoot"></g></svg></div>
    </div>
    <div class="row2">
      <div class="inst"><div class="ilabel">Multimetre · UT136B+</div>
        <svg id="mmSvg" viewBox="22 0 336 612" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="lcdbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdeee8"/><stop offset="1" stop-color="#b3e0d9"/></linearGradient></defs>
          <g id="meterG" transform="translate(30 5)"></g>
        </svg></div>
      <div class="boardWrap"><div id="tools"></div><svg id="board" viewBox="0 0 1230 444" xmlns="http://www.w3.org/2000/svg"></svg><div id="schemBar" class="schem-bar" hidden></div></div>
      <aside class="parts" id="parts"></aside>
      <aside class="side">
        <div class="card" id="lessonCard"></div>
        <div id="fb"></div>
        <div class="card" id="icCard"></div>
        <div class="card" id="monCard"></div>
        <div class="card" id="propCard"></div>
        <div class="card" id="infoCard"></div>
        <div class="card" id="simCard"></div>
      </aside>
    </div>
    <svg id="overlay" xmlns="http://www.w3.org/2000/svg"></svg>
    <div id="dragImg"></div>
  </div>
</div>
<script>
{core}
{solver}
{GEN}
{MMJ}
{rd(sp + "/sim_ics.js")}
{rd(sp + "/sim_app.js")}
{rd(sp + "/sim_app2.js")}
</script>
</body>
</html>
"""
open(base + "/Deney_Simulatoru.html", "w", encoding="utf-8").write(html)
print("ok", len(html))
