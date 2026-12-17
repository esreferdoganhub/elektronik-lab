#!/usr/bin/env python3
"""
NE555 Yanıp Sönen LED Deneyi — Vektörel (SVG) ve PNG Görsel Üreticisi
Üretilen dosyalar (kök dizinde):
  - NE555-devre-semasi.png
  - NE555-delikli-plaket.png
  - NE555-lehim-yuzu.png
Ayrıca SVG metinleri NE555_Lehimleme_Deney_Foyu.html içinde etkileşimli olarak da kullanılır.
"""
import os
import shutil
import subprocess
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif'


def make_schematic_svg(square_pad=False):
    vh = 960 if square_pad else 660
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 {vh}" width="960" height="{vh}">
  <style>
    text {{ font-family: {FONT}; fill: #172b3a; }}
    .title {{ font-size: 30px; font-weight: 800; fill: #13293d; }}
    .sub {{ font-size: 16px; fill: #52667a; }}
    .rail-v {{ stroke: #b83232; stroke-width: 3; fill: none; stroke-linecap: round; }}
    .rail-g {{ stroke: #2b7a4b; stroke-width: 3; fill: none; stroke-linecap: round; }}
    .wire {{ stroke: #172b3a; stroke-width: 2.6; fill: none; stroke-linecap: round; stroke-linejoin: round; }}
    .comp {{ stroke: #172b3a; stroke-width: 2.5; fill: #ffffff; stroke-linejoin: round; }}
    .lbl {{ font-size: 16px; font-weight: 600; fill: #172b3a; }}
    .pin {{ font-size: 15px; font-weight: 600; fill: #23394d; }}
    .ic-title {{ font-size: 32px; font-weight: 800; fill: #13293d; }}
    .note {{ font-size: 14.5px; fill: #485e73; }}
  </style>
  <rect width="960" height="{vh}" fill="#ffffff"/>

  <text x="48" y="56" class="title">NE555 ile yanıp sönen LED</text>
  <text x="48" y="84" class="sub">Elektrik şeması • 5 V DC • Yaklaşık 1 Hz (T ≈ 1,01 s)</text>

  <!-- +5 V ve GND rayları -->
  <text x="80" y="124" font-size="20" font-weight="800" fill="#b83232">+5 V</text>
  <line x1="80" y1="138" x2="880" y2="138" class="rail-v"/>

  <line x1="80" y1="546" x2="880" y2="546" class="rail-g"/>
  <text x="80" y="576" font-size="20" font-weight="800" fill="#2b7a4b">GND</text>

  <!-- NE555 Gövdesi -->
  <rect x="355" y="226" width="245" height="244" rx="14" fill="#eef6fc" stroke="#1e384d" stroke-width="2.6"/>
  <text x="478" y="358" text-anchor="middle" class="ic-title">NE555</text>

  <!-- Pin 4 RESET ve Pin 8 VCC -->
  <line x1="415" y1="138" x2="415" y2="226" class="wire"/>
  <circle cx="415" cy="138" r="4.5" fill="#b83232"/>
  <text x="415" y="252" text-anchor="middle" class="pin">4 RESET</text>

  <line x1="540" y1="138" x2="540" y2="226" class="wire"/>
  <circle cx="540" cy="138" r="4.5" fill="#b83232"/>
  <text x="540" y="252" text-anchor="middle" class="pin">8 VCC</text>

  <!-- Pin 1 GND -->
  <line x1="478" y1="470" x2="478" y2="546" class="wire"/>
  <circle cx="478" cy="546" r="4.5" fill="#2b7a4b"/>
  <text x="478" y="454" text-anchor="middle" class="pin">1 GND</text>

  <!-- Sol Kol: R1 (10 kΩ), R2 (68 kΩ), C1 (10 µF) -->
  <line x1="175" y1="138" x2="175" y2="188" class="wire"/>
  <circle cx="175" cy="138" r="4.5" fill="#b83232"/>
  <rect x="163" y="188" width="24" height="54" class="comp"/>
  <text x="198" y="221" class="lbl">R1 10 kΩ</text>
  <line x1="175" y1="242" x2="175" y2="308" class="wire"/>

  <!-- Pin 7 DISCH -->
  <line x1="175" y1="278" x2="355" y2="278" class="wire"/>
  <circle cx="175" cy="278" r="4.5" fill="#172b3a"/>
  <text x="372" y="283" class="pin">7 DISCH</text>

  <!-- R2 -->
  <rect x="163" y="308" width="24" height="54" class="comp"/>
  <text x="198" y="341" class="lbl">R2 68 kΩ</text>
  <line x1="175" y1="362" x2="175" y2="462" class="wire"/>

  <!-- Pin 2 TRIG & Pin 6 THRESH birleşimi -->
  <line x1="175" y1="400" x2="310" y2="400" class="wire"/>
  <path d="M355 374 H310 V424 H355" class="wire"/>
  <circle cx="175" cy="400" r="4.5" fill="#172b3a"/>
  <circle cx="310" cy="400" r="4.5" fill="#172b3a"/>
  <text x="372" y="379" class="pin">2 TRIG</text>
  <text x="372" y="429" class="pin">6 THRESH</text>

  <!-- C1 10 µF (Kutuplu) -->
  <line x1="157" y1="462" x2="193" y2="462" stroke="#172b3a" stroke-width="3.2"/>
  <line x1="157" y1="474" x2="193" y2="474" stroke="#172b3a" stroke-width="3.2"/>
  <text x="146" y="458" font-size="18" font-weight="700" fill="#172b3a">+</text>
  <text x="202" y="474" class="lbl">C1 10 µF</text>
  <line x1="175" y1="474" x2="175" y2="546" class="wire"/>
  <circle cx="175" cy="546" r="4.5" fill="#2b7a4b"/>

  <!-- Pin 5 CTRL ve C2 10 nF -->
  <text x="584" y="429" text-anchor="end" class="pin">5 CTRL</text>
  <path d="M600 424 H648 V488" class="wire"/>
  <line x1="632" y1="488" x2="664" y2="488" stroke="#172b3a" stroke-width="3"/>
  <line x1="632" y1="499" x2="664" y2="499" stroke="#172b3a" stroke-width="3"/>
  <text x="622" y="500" text-anchor="end" class="lbl">C2 10 nF</text>
  <line x1="648" y1="499" x2="648" y2="546" class="wire"/>
  <circle cx="648" cy="546" r="4.5" fill="#2b7a4b"/>

  <!-- Pin 3 OUT, R3 470 Ω ve LED1 -->
  <text x="584" y="303" text-anchor="end" class="pin">3 OUT</text>
  <path d="M600 298 H746 V332" class="wire"/>
  <rect x="734" y="332" width="24" height="54" class="comp"/>
  <text x="722" y="364" text-anchor="end" class="lbl">R3 470 Ω</text>
  <line x1="746" y1="386" x2="746" y2="434" class="wire"/>
  <!-- LED sembolü -->
  <polygon points="730,434 762,434 746,462" fill="#ffffff" stroke="#172b3a" stroke-width="2.6" stroke-linejoin="round"/>
  <line x1="729" y1="462" x2="763" y2="462" stroke="#172b3a" stroke-width="2.8"/>
  <path d="M766 438 L782 424 M776 424 H782 V430" class="wire" stroke-width="2"/>
  <path d="M772 450 L788 436 M782 436 H788 V442" class="wire" stroke-width="2"/>
  <text x="774" y="476" class="lbl">LED1</text>
  <line x1="746" y1="462" x2="746" y2="546" class="wire"/>
  <circle cx="746" cy="546" r="4.5" fill="#2b7a4b"/>

  <!-- Sağda C3 100 nF dekuplaj -->
  <line x1="868" y1="138" x2="868" y2="214" class="wire"/>
  <circle cx="868" cy="138" r="4.5" fill="#b83232"/>
  <line x1="852" y1="214" x2="884" y2="214" stroke="#172b3a" stroke-width="3"/>
  <line x1="852" y1="225" x2="884" y2="225" stroke="#172b3a" stroke-width="3"/>
  <text x="842" y="225" text-anchor="end" class="lbl">C3 100 nF</text>
  <line x1="868" y1="225" x2="868" y2="546" class="wire"/>
  <circle cx="868" cy="546" r="4.5" fill="#2b7a4b"/>

  <text x="48" y="620" class="note">LED1’in katodu GND’ye, C1’in artı (+) ucu 2 ve 6 numaralı pinlerin ortak noktasına gider. C3 (100 nF) entegreye yakın takılır.</text>
</svg>'''


COLS = list("ABCDEFGHIJKLMNOPQ")


def make_top_perfboard_svg():
    # Sütunlar A..Q (0..16), Satırlar 1..14
    x0, y0, pitch = 116, 162, 46
    bx, by = 74, 124
    bw = 16 * pitch + 84
    bh = 13 * pitch + 76

    def xy(code):
        c = COLS.index(code[0])
        r = int(code[1:]) - 1
        return x0 + c * pitch, y0 + r * pitch

    def path_pts(codes, cls):
        pts = [xy(c) for c in codes]
        d = "M" + " L".join(f"{x} {y}" for x, y in pts)
        return f'<path d="{d}" class="{cls}"/>'

    out = [f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 980" width="980" height="980">
  <style>
    text {{ font-family: {FONT}; fill: #172b3a; }}
    .title {{ font-size: 30px; font-weight: 800; fill: #13293d; }}
    .sub {{ font-size: 16px; fill: #52667a; }}
    .grid-lbl {{ font-size: 14px; font-weight: 600; fill: #64748b; }}
    .tr-v {{ stroke: #b83232; stroke-width: 3.2; stroke-dasharray: 7 5; fill: none; stroke-linecap: round; stroke-linejoin: round; }}
    .tr-g {{ stroke: #2b7a4b; stroke-width: 3.2; stroke-dasharray: 7 5; fill: none; stroke-linecap: round; stroke-linejoin: round; }}
    .tr-s {{ stroke: #1f6fa8; stroke-width: 3.2; stroke-dasharray: 7 5; fill: none; stroke-linecap: round; stroke-linejoin: round; }}
    .lead {{ stroke: #1e293b; stroke-width: 2.6; fill: none; stroke-linecap: round; }}
    .pad {{ fill: #ffffff; stroke: #13293d; stroke-width: 3; }}
    .pad-v {{ fill: #ffffff; stroke: #b83232; stroke-width: 3.2; }}
    .pad-g {{ fill: #ffffff; stroke: #2b7a4b; stroke-width: 3.2; }}
    .pad-j {{ fill: #ffffff; stroke: #7e22ce; stroke-width: 3.2; }}
    .part-txt {{ font-size: 14px; font-weight: 700; fill: #13293d; }}
    .pin-no {{ font-size: 13.5px; font-weight: 700; fill: #13293d; }}
  </style>
  <rect width="980" height="980" fill="#ffffff"/>
  <text x="48" y="50" class="title">NE555 delikli plaket yerleşimi</text>
  <text x="48" y="78" class="sub">Üstten görünüş • Bağımsız lehim pedli plaket • Entegre doğrudan (veya 8 pin soketle) takılır</text>

  <!-- Plaket gövdesi -->
  <rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="18" fill="#f5efe4" stroke="#c8bca8" stroke-width="2.2"/>''']

    # Sütun ve satır etiketleri
    for i, c in enumerate(COLS):
        out.append(f'  <text x="{x0 + i*pitch}" y="{by - 10}" text-anchor="middle" class="grid-lbl">{c}</text>')
    for r in range(1, 15):
        out.append(f'  <text x="{bx - 16}" y="{y0 + (r-1)*pitch + 5}" text-anchor="end" class="grid-lbl">{r}</text>')

    # Boş delikler
    for i in range(17):
        for r in range(14):
            out.append(f'  <circle cx="{x0 + i*pitch}" cy="{y0 + r*pitch}" r="3.6" fill="none" stroke="#c2b59e" stroke-width="1.4"/>')

    # Lehim yüzündeki kesikli tel bağlantıları
    out.append(path_pts(["D2", "I2", "M2", "O2", "P2"], "tr-v"))
    out.append(path_pts(["M2", "M5", "K5"], "tr-v"))
    out.append(path_pts(["H8", "H9"], "tr-v"))

    out.append(path_pts(["B14", "B3", "G3", "G5", "H5"], "tr-g"))
    out.append(path_pts(["B14", "F14", "I14", "J14", "Q14", "Q4", "O4"], "tr-g"))
    out.append(path_pts(["F9", "F14"], "tr-g"))
    out.append(path_pts(["I13", "I14"], "tr-g"))
    out.append(path_pts(["J12", "J14"], "tr-g"))

    out.append(path_pts(["K6", "N6", "P6"], "tr-s"))
    out.append(path_pts(["F6", "H6", "I6", "I10", "L10", "N10"], "tr-s"))
    out.append(path_pts(["K7", "L7", "L10"], "tr-s"))
    out.append(path_pts(["K8", "K9", "J9"], "tr-s"))
    out.append(path_pts(["H7", "G7", "G11"], "tr-s"))
    out.append(path_pts(["G13", "H13"], "tr-s"))

    # Parça bacak çizgileri (üst yüz)
    def comp_v(p1, p2, body_fill, label, sub_h=52, sub_w=34):
        x1, y1 = xy(p1)
        x2, y2 = xy(p2)
        ym = (y1 + y2) / 2
        out.append(f'  <line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" class="lead"/>')
        out.append(f'  <rect x="{x1 - sub_w/2}" y="{ym - sub_h/2}" width="{sub_w}" height="{sub_h}" rx="8" fill="{body_fill}" stroke="#1e293b" stroke-width="2"/>')
        out.append(f'  <text x="{x1}" y="{ym + 5}" text-anchor="middle" class="part-txt">{label}</text>')

    comp_v("O2", "O4", "#ede9fe", "C3", 48, 34)
    comp_v("P2", "P6", "#f5deb3", "R1", 56, 34)
    comp_v("N6", "N10", "#f5deb3", "R2", 56, 34)
    comp_v("F6", "F9", "#dbeafe", "C1", 54, 34)
    comp_v("J9", "J12", "#ede9fe", "C2", 48, 34)
    comp_v("G11", "G13", "#f5deb3", "R3", 48, 34)

    # LED (H13 - I13 yatay)
    lx1, ly1 = xy("H13")
    lx2, ly2 = xy("I13")
    lxm = (lx1 + lx2) / 2
    out.append(f'  <line x1="{lx1}" y1="{ly1}" x2="{lx2}" y2="{ly2}" class="lead"/>')
    out.append(f'  <rect x="{lxm - 17}" y="{ly1 - 14}" width="34" height="28" rx="8" fill="#fecdd3" stroke="#1e293b" stroke-width="2"/>')
    out.append(f'  <text x="{lxm}" y="{ly1 + 5}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#13293d">LED</text>')
    out.append(f'  <text x="{lx1 - 8}" y="{ly1 + 22}" text-anchor="middle" class="pin-no">A</text>')
    out.append(f'  <text x="{lx2 + 8}" y="{ly2 + 22}" text-anchor="middle" class="pin-no">K</text>')

    # C1 + işareti
    cx1, cy1 = xy("F6")
    out.append(f'  <text x="{cx1 - 8}" y="{cy1 - 12}" text-anchor="middle" font-size="17" font-weight="800" fill="#13293d">+</text>')

    # NE555 DIP-8 gövdesi (H5..H8 ve K8..K5)
    hx, hy5 = xy("H5")
    kx, hy8 = xy("K8")
    ic_x = hx + 16
    ic_w = (kx - hx) - 32
    ic_y = hy5 - 22
    ic_h = (hy8 - hy5) + 44
    ic_xm = (hx + kx) / 2
    for r_code in ["5", "6", "7", "8"]:
        pxL, pyL = xy("H" + r_code)
        pxR, pyR = xy("K" + r_code)
        out.append(f'  <line x1="{pxL}" y1="{pyL}" x2="{ic_x}" y2="{pyL}" stroke="#1e293b" stroke-width="3"/>')
        out.append(f'  <line x1="{ic_x + ic_w}" y1="{pyR}" x2="{pxR}" y2="{pyR}" stroke="#1e293b" stroke-width="3"/>')
    out.append(f'  <rect x="{ic_x}" y="{ic_y}" width="{ic_w}" height="{ic_h}" rx="10" fill="#e2effa" stroke="#1e384d" stroke-width="2.2"/>')
    out.append(f'  <path d="M{ic_xm - 13} {ic_y} A13 13 0 0 0 {ic_xm + 13} {ic_y}" fill="#f5efe4" stroke="#1e384d" stroke-width="2"/>')
    out.append(f'  <circle cx="{ic_x + 14}" cy="{ic_y + 16}" r="3.5" fill="#1e384d"/>')
    out.append(f'  <text x="{ic_xm + 12}" y="{(hy5 + hy8)/2 + 6}" text-anchor="middle" font-size="16" font-weight="800" fill="#13293d">NE555</text>')

    # Pin numaraları
    for idx, code in enumerate(["H5", "H6", "H7", "H8"], 1):
        px, py = xy(code)
        out.append(f'  <text x="{px - 14}" y="{py - 6}" text-anchor="end" class="pin-no">{idx}</text>')
    for idx, code in zip([8, 7, 6, 5], ["K5", "K6", "K7", "K8"]):
        px, py = xy(code)
        out.append(f'  <text x="{px + 14}" y="{py - 6}" text-anchor="start" class="pin-no">{idx}</text>')

    # Üst yüzden geçen mor yalıtımlı köprü (I2 -> H9)
    ix2, iy2 = xy("I2")
    hx9, hy9 = xy("H9")
    out.append(f'  <path d="M{ix2} {iy2} C{ix2 + 16} {iy2 + 34}, {ix2 + 12} {hy9 - 55}, {hx9} {hy9}" fill="none" stroke="#7e22ce" stroke-width="4" stroke-linecap="round"/>')

    # Aktif ped daireleri
    std_pads = ["O2", "O4", "P2", "P6", "N6", "N10", "F6", "F9", "J9", "J12", "G11", "G13", "H13", "I13",
                "H5", "H6", "H7", "H8", "K5", "K6", "K7", "K8"]
    for p in std_pads:
        px, py = xy(p)
        out.append(f'  <circle cx="{px}" cy="{py}" r="5.2" class="pad"/>')

    for p in ["I2", "H9"]:
        px, py = xy(p)
        out.append(f'  <circle cx="{px}" cy="{py}" r="5.5" class="pad-j"/>')

    dx, dy = xy("D2")
    out.append(f'  <circle cx="{dx}" cy="{dy}" r="5.8" class="pad-v"/>')
    out.append(f'  <text x="{dx}" y="{dy - 13}" text-anchor="middle" font-size="15" font-weight="800" fill="#b83232">+5 V</text>')

    gx, gy = xy("B14")
    out.append(f'  <circle cx="{gx}" cy="{gy}" r="5.8" class="pad-g"/>')
    out.append(f'  <text x="{gx}" y="{gy + 26}" text-anchor="middle" font-size="15" font-weight="800" fill="#2b7a4b">GND</text>')

    # Alt açıklama / lejant
    ly = by + bh + 34
    out.append(f'  <line x1="48" y1="{ly}" x2="98" y2="{ly}" class="tr-s"/>')
    out.append(f'  <text x="112" y="{ly + 5}" font-size="15.5" fill="#172b3a">Kesikli çizgi / Lehim yüzündeki tel bağlantısı (+5 V kırmızı, GND yeşil, sinyal mavi)</text>')
    out.append(f'  <line x1="48" y1="{ly + 28}" x2="98" y2="{ly + 28}" stroke="#7e22ce" stroke-width="4" stroke-linecap="round"/>')
    out.append(f'  <text x="112" y="{ly + 33}" font-size="15.5" fill="#172b3a">Mor çizgi / Üst yüzden geçen yalıtımlı tel köprü (I2–H9, Pin 4 RESET ucuna +5 V taşır)</text>')
    out.append(f'  <text x="48" y="{ly + 66}" font-size="15.5" font-weight="700" fill="#13293d">R1 10 kΩ • R2 68 kΩ • R3 470 Ω • C1 10 µF • C2 10 nF • C3 100 nF</text>')
    out.append(f'  <text x="48" y="{ly + 92}" font-size="14.5" fill="#52667a">A = LED anodu (+) • K = LED katodu (−) • Entegrenin çentiği çizimde yukarı bakar (sol üst bacak = Pin 1: H5).</text>')
    out.append('</svg>')
    return "\n".join(out)


def make_solder_side_svg():
    # Plaket sağdan sola çevrildiğinde sütun sırası: Q .. A
    RCOLS = list(reversed(COLS))
    x0, y0, pitch = 116, 162, 46
    bx, by = 74, 124
    bw = 16 * pitch + 84
    bh = 13 * pitch + 76

    def xy(code):
        c = RCOLS.index(code[0])
        r = int(code[1:]) - 1
        return x0 + c * pitch, y0 + r * pitch

    def path_pts(codes, cls):
        pts = [xy(c) for c in codes]
        d = "M" + " L".join(f"{x} {y}" for x, y in pts)
        return f'<path d="{d}" class="{cls}"/>'

    out = [f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 980" width="980" height="980">
  <style>
    text {{ font-family: {FONT}; fill: #172b3a; }}
    .title {{ font-size: 30px; font-weight: 800; fill: #13293d; }}
    .sub {{ font-size: 16px; fill: #52667a; }}
    .grid-lbl {{ font-size: 14px; font-weight: 600; fill: #64748b; }}
    .w-v {{ stroke: #b83232; stroke-width: 3.6; fill: none; stroke-linecap: round; stroke-linejoin: round; }}
    .w-g {{ stroke: #2b7a4b; stroke-width: 3.6; fill: none; stroke-linecap: round; stroke-linejoin: round; }}
    .w-s {{ stroke: #1f6fa8; stroke-width: 3.6; fill: none; stroke-linecap: round; stroke-linejoin: round; }}
    .pad {{ fill: #ffffff; stroke: #13293d; stroke-width: 3.2; }}
    .pad-v {{ fill: #ffffff; stroke: #b83232; stroke-width: 3.4; }}
    .pad-g {{ fill: #ffffff; stroke: #2b7a4b; stroke-width: 3.4; }}
    .pad-j {{ fill: #ffffff; stroke: #7e22ce; stroke-width: 3.4; }}
    .lbl {{ font-size: 13.5px; font-weight: 700; fill: #13293d; }}
  </style>
  <rect width="980" height="980" fill="#ffffff"/>
  <text x="48" y="50" class="title">NE555 delikli plaket • Lehim yüzü</text>
  <text x="48" y="78" class="sub">Plaketi sağdan sola çevirin (Q solda, A sağda). Üst kenar aynı yerde kalır; Pin 1 artık H5 (sağ iç) konumundadır.</text>

  <!-- Plaket gövdesi -->
  <rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="18" fill="#f5efe4" stroke="#c8bca8" stroke-width="2.2"/>''']

    for i, c in enumerate(RCOLS):
        out.append(f'  <text x="{x0 + i*pitch}" y="{by - 10}" text-anchor="middle" class="grid-lbl">{c}</text>')
    for r in range(1, 15):
        out.append(f'  <text x="{bx - 16}" y="{y0 + (r-1)*pitch + 5}" text-anchor="end" class="grid-lbl">{r}</text>')

    for i in range(17):
        for r in range(14):
            out.append(f'  <circle cx="{x0 + i*pitch}" cy="{y0 + r*pitch}" r="3.6" fill="none" stroke="#c2b59e" stroke-width="1.4"/>')

    # NE555 izdüşüm çerçevesi (lehim yüzünde yön şaşırmamak için hafif kesikli rehber)
    kx5, ky5 = xy("K5")
    hx8, hy8 = xy("H8")
    out.append(f'  <rect x="{kx5 - 10}" y="{ky5 - 16}" width="{(hx8 - kx5) + 20}" height="{(hy8 - ky5) + 32}" rx="8" fill="none" stroke="#cbd5e1" stroke-width="1.6" stroke-dasharray="4 4"/>')

    # +5 V hatları (Kırmızı)
    out.append(path_pts(["P2", "O2", "M2", "I2", "D2"], "w-v"))
    out.append(path_pts(["M2", "M5", "K5"], "w-v"))
    out.append(path_pts(["H8", "H9"], "w-v"))
    mx2, my2 = xy("M2")
    out.append(f'  <circle cx="{mx2}" cy="{my2}" r="4.2" fill="#b83232"/>')

    # GND hatları (Yeşil)
    out.append(path_pts(["O4", "Q4", "Q14", "J14", "I14", "F14", "B14"], "w-g"))
    out.append(path_pts(["H5", "G5", "G3", "B3", "B14"], "w-g"))
    out.append(path_pts(["J12", "J14"], "w-g"))
    out.append(path_pts(["I13", "I14"], "w-g"))
    out.append(path_pts(["F9", "F14"], "w-g"))
    for jn in ["J14", "I14", "F14"]:
        jx, jy = xy(jn)
        out.append(f'  <circle cx="{jx}" cy="{jy}" r="4.2" fill="#2b7a4b"/>')

    # Sinyal hatları (Mavi)
    out.append(path_pts(["P6", "N6", "K6"], "w-s"))
    out.append(path_pts(["N10", "L10", "I10", "I6", "H6", "F6"], "w-s"))
    out.append(path_pts(["L10", "L7", "K7"], "w-s"))
    out.append(path_pts(["K8", "K9", "J9"], "w-s"))
    out.append(path_pts(["H7", "G7", "G11"], "w-s"))
    out.append(path_pts(["G13", "H13"], "w-s"))
    lx10, ly10 = xy("L10")
    out.append(f'  <circle cx="{lx10}" cy="{ly10}" r="4.2" fill="#1f6fa8"/>')

    # Lehim pedleri ve etiketleri
    pad_labels = [
        ("P2", "R1", 0, -12), ("O2", "C3", 0, -12), ("O4", "C3", 0, -12),
        ("P6", "R1", 0, -12), ("N6", "R2", 0, -12), ("N10", "R2", 0, -12),
        ("K5", "8", -13, -7), ("K6", "7", -13, -7), ("K7", "6", -13, -7), ("K8", "5", -13, -7),
        ("H5", "1", 13, -7), ("H6", "2", 13, -7), ("H7", "3", 13, -7), ("H8", "4", 13, -7),
        ("F6", "C1 +", 0, -12), ("F9", "C1 −", 0, -12),
        ("J9", "C2", 0, -12), ("J12", "C2", 0, -12),
        ("G11", "R3", 17, 5), ("G13", "R3", 0, -12),
        ("H13", "LED A", 0, -12), ("I13", "LED K", 0, -12),
    ]
    for code, txt, dx, dy in pad_labels:
        px, py = xy(code)
        out.append(f'  <circle cx="{px}" cy="{py}" r="5.3" class="pad"/>')
        out.append(f'  <text x="{px + dx}" y="{py + dy}" text-anchor="middle" class="lbl">{txt}</text>')

    for code, dy in [("I2", -12), ("H9", 22)]:
        px, py = xy(code)
        out.append(f'  <circle cx="{px}" cy="{py}" r="5.5" class="pad-j"/>')
        out.append(f'  <text x="{px}" y="{py + dy}" text-anchor="middle" font-size="13.5" font-weight="700" fill="#7e22ce">Köprü</text>')

    dx, dy = xy("D2")
    out.append(f'  <circle cx="{dx}" cy="{dy}" r="5.8" class="pad-v"/>')
    out.append(f'  <text x="{dx}" y="{dy - 12}" text-anchor="middle" font-size="15" font-weight="800" fill="#b83232">+5 V</text>')

    gx, gy = xy("B14")
    out.append(f'  <circle cx="{gx}" cy="{gy}" r="5.8" class="pad-g"/>')
    out.append(f'  <text x="{gx}" y="{gy + 25}" text-anchor="middle" font-size="15" font-weight="800" fill="#2b7a4b">GND</text>')

    ly = by + bh + 34
    out.append(f'  <text x="48" y="{ly}" font-size="16" font-weight="800" fill="#b83232">Kırmızı +5 V</text>')
    out.append(f'  <text x="200" y="{ly}" font-size="16" font-weight="800" fill="#2b7a4b">Yeşil GND</text>')
    out.append(f'  <text x="335" y="{ly}" font-size="16" font-weight="800" fill="#1f6fa8">Mavi Sinyal bağlantıları</text>')
    out.append(f'  <text x="48" y="{ly + 28}" font-size="15" fill="#172b3a">Mor pedler, üst yüzden geçen yalıtımlı I2–H9 köprüsünün lehimlenecek iki ucudur.</text>')
    out.append(f'  <text x="48" y="{ly + 54}" font-size="15" fill="#52667a">Yalnızca parça uçlarını ve gösterilen elektriksel birleşim noktalarını lehimleyin; komşu pedler arasında köprü bırakmayın.</text>')
    out.append('</svg>')
    return "\n".join(out)


def crop_png_top(png_path, new_h):
    """Saf Python ile RGBA/RGB PNG dosyasının üstten new_h satırını kayıpsız kırpar."""
    import struct, zlib
    with open(png_path, "rb") as f:
        data = f.read()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    pos = 8
    ihdr = None
    idat_parts = []
    other_before = []
    while pos < len(data):
        ln = struct.unpack(">I", data[pos:pos+4])[0]
        ctype = data[pos+4:pos+8]
        chunk = data[pos+8:pos+8+ln]
        pos += 12 + ln
        if ctype == b"IHDR":
            ihdr = chunk
        elif ctype == b"IDAT":
            idat_parts.append(chunk)
        elif ctype == b"IEND":
            break
        elif not idat_parts:
            other_before.append((ctype, chunk))
    w, h, bd, ct, comp, filt, inter = struct.unpack(">IIBBBBB", ihdr)
    if new_h >= h or bd != 8 or inter != 0:
        return
    bpp = {2: 3, 6: 4, 0: 1, 4: 2}[ct]
    raw = zlib.decompress(b"".join(idat_parts))
    stride = 1 + w * bpp
    cropped_raw = raw[:new_h * stride]

    def mk_chunk(ct_b, payload):
        crc = zlib.crc32(ct_b + payload) & 0xffffffff
        return struct.pack(">I", len(payload)) + ct_b + payload + struct.pack(">I", crc)

    new_ihdr = struct.pack(">IIBBBBB", w, new_h, bd, ct, comp, filt, inter)
    out = [b"\x89PNG\r\n\x1a\n", mk_chunk(b"IHDR", new_ihdr)]
    for ct_b, pl in other_before:
        out.append(mk_chunk(ct_b, pl))
    out.append(mk_chunk(b"IDAT", zlib.compress(cropped_raw, 9)))
    out.append(mk_chunk(b"IEND", b""))
    with open(png_path, "wb") as f:
        f.write(b"".join(out))


def render_png(svg_text, out_png_path, size=1400, crop_h=None):
    with tempfile.TemporaryDirectory() as td:
        svg_path = os.path.join(td, "src.svg")
        with open(svg_path, "w", encoding="utf-8") as f:
            f.write(svg_text)
        subprocess.run(["qlmanage", "-t", "-s", str(size), "-o", td, svg_path],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        gen = os.path.join(td, "src.svg.png")
        shutil.copyfile(gen, out_png_path)
        if crop_h:
            crop_png_top(out_png_path, crop_h)


def main():
    items = [
        ("NE555-devre-semasi", make_schematic_svg(square_pad=True), 1400, 962),
        ("NE555-delikli-plaket", make_top_perfboard_svg(), 1400, None),
        ("NE555-lehim-yuzu", make_solder_side_svg(), 1400, None),
    ]
    for name, svg, sz, ch in items:
        png_path = os.path.join(ROOT, f"{name}.png")
        render_png(svg, png_path, sz, ch)
        print(f"ok {name}.png ({os.path.getsize(png_path)} bytes)")


if __name__ == "__main__":
    main()
