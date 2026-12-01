"""Sayısal Tasarım sınavı şekilleri + zaman diyagramı cevaplarının hesabı.
Kullanım: python3 sekil_uret.py sekiller  (PDF için: cairosvg ile svg2pdf)"""
import os, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
FONT = 'font-family="DejaVu Sans, Helvetica, Arial, sans-serif"'


def svg(name, w, h, body):
    with open(os.path.join(OUT, name + ".svg"), "w") as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">\n'
                f'<rect width="{w}" height="{h}" fill="white"/>\n{body}\n</svg>\n')


def text(x, y, s, size=14, anchor="middle", weight="normal", fill="black", style=""):
    return (f'<text x="{x}" y="{y}" {FONT} font-size="{size}" text-anchor="{anchor}" '
            f'font-weight="{weight}" fill="{fill}" {style}>{s}</text>')


def line(x1, y1, x2, y2, w=2, color="black", extra=""):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="{w}" stroke-linecap="round" {extra}/>'


def poly(pts, w=2, color="black"):
    p = " ".join(f"{x:.2f},{y:.2f}" for x, y in pts)
    return f'<polyline points="{p}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linejoin="round"/>'


def ust_cizgi(x, y, s, size=14):
    """Üstü çizili etiket (S̅ gibi)."""
    w = 0.62 * size * len(s)
    return text(x, y, s, size, "end", "bold") + line(x - w, y - size * 0.85, x, y - size * 0.85, 1.4)


# ================================================================ kapı sembolleri
def and_gate(x, y, h=50):
    """Sol kenar x, orta y. Çıkış ucu (x+h+? ) döner."""
    r = h / 2
    d = f"M{x},{y-r} H{x+r} A{r},{r} 0 0 1 {x+r},{y+r} H{x} Z"
    return f'<path d="{d}" fill="white" stroke="black" stroke-width="2"/>', (x + 2 * r, y)


def or_gate(x, y, h=50, bubble=False):
    r = h / 2
    d = (f"M{x},{y-r} Q{x+h*0.55},{y-r} {x+h*1.05},{y} Q{x+h*0.55},{y+r} {x},{y+r} "
         f"Q{x+h*0.25},{y} {x},{y-r} Z")
    out = f'<path d="{d}" fill="white" stroke="black" stroke-width="2"/>'
    xo = x + h * 1.05
    if bubble:
        out += f'<circle cx="{xo+5}" cy="{y}" r="5" fill="white" stroke="black" stroke-width="2"/>'
        xo += 10
    return out, (xo, y)


# ================================================================ kombinasyonel devre
b = []
xA = 70
yA, yB, yC = 40, 80, 150
b.append(text(30, yA + 5, "A", 16, weight="bold") + text(30, yB + 5, "B", 16, weight="bold") + text(30, yC + 5, "C", 16, weight="bold"))
g1, (x1o, y1o) = and_gate(120, 60)
b.append(g1)
b.append(line(42, yA, 120, yA) + line(42, yB, 120, yB))
b.append(text((x1o + 205) / 2, y1o - 8, "X", 14, weight="bold"))
g2, (x2o, y2o) = or_gate(225, 105, 56, bubble=True)
b.append(g2)
b.append(line(x1o, y1o, 190, y1o) + line(190, y1o, 190, 90) + line(190, 90, 232, 90))
b.append(line(42, yC, 190, yC) + line(190, yC, 190, 120) + line(190, 120, 232, 120))
b.append(line(x2o, y2o, 345, y2o) + text(360, y2o + 5, "Y", 16, weight="bold"))
svg("kombinasyonel", 380, 175, "\n".join(b))


# ================================================================ zaman diyagramları
def deger(sinyal, t):
    """sinyal: [(baslangic, deger), ...] artan sırada."""
    v = sinyal[0][1]
    for t0, d in sinyal:
        if t0 <= t:
            v = d
    return v


def diyagram(name, satirlar, T, isaretler, px=46, lab_w=70, h=24, gap=22, kenar_ok=None):
    """satirlar: [(etiket, sinyal, ustcizgi?)], isaretler: [(ad, t)]"""
    top = 30
    W = lab_w + T * px + 20
    H = top + len(satirlar) * (h + gap) + 6
    b = []
    for i in range(int(T) + 1):
        x = lab_w + i * px
        b.append(line(x, top - 6, x, H - 8, 0.6, "#bbb", 'stroke-dasharray="2,3"'))
    for ad, t in isaretler:
        x = lab_w + t * px
        b.append(line(x, top - 8, x, H - 4, 1.6, "#c00", 'stroke-dasharray="5,3"'))
        b.append(text(x, top - 12, ad, 14, weight="bold", fill="#c00"))
    for k, (etk, sig, ust) in enumerate(satirlar):
        y0 = top + k * (h + gap) + h  # 0 seviyesi
        pts = []
        v = sig[0][1]
        pts.append((lab_w, y0 - v * h))
        for t0, d in sig[1:]:
            x = lab_w + t0 * px
            pts += [(x, y0 - v * h), (x, y0 - d * h)]
            v = d
        pts.append((lab_w + T * px, y0 - v * h))
        b.append(poly(pts, 2.4, "#0a3d8f"))
        if ust:
            b.append(ust_cizgi(lab_w - 12, y0 - h / 2 + 5, etk, 15))
        else:
            b.append(text(lab_w - 12, y0 - h / 2 + 5, etk, 15, "end", "bold"))
    if kenar_ok:
        y0 = top + h
        for t0 in kenar_ok:
            x = lab_w + t0 * px
            b.append(f'<polygon points="{x-5},{y0-h/2+5} {x+5},{y0-h/2+5} {x},{y0-h/2-4}" fill="#0a3d8f"/>')
    svg(name, W, H, "\n".join(b))


def ornekle(sig, ts):
    return [deger(sig, t) for t in ts]


# --- XOR kapısı: 6 aralık
A = [(0, 0), (1, 1), (3, 0), (4, 1), (5, 0)]
B = [(0, 0), (2, 1), (4, 1), (5, 0)]
ts = [0.5, 1.5, 2.5, 3.5, 4.5, 5.5]
diyagram("zaman_kapi", [("A", A, False), ("B", B, False)], 6,
         [(f"t{i+1}", t) for i, t in enumerate(ts)], px=52)
a, bb = ornekle(A, ts), ornekle(B, ts)
print("XOR :", [x ^ y for x, y in zip(a, bb)])
print("XNOR:", [1 - (x ^ y) for x, y in zip(a, bb)])
print("AND :", [x & y for x, y in zip(a, bb)])
print("OR  :", [x | y for x, y in zip(a, bb)])
print("NAND:", [1 - (x & y) for x, y in zip(a, bb)])

# --- NAND S̅R̅ mandal: 8 birim, başlangıç Q = 0
Sn = [(0, 1), (1, 0), (2, 1), (6, 0), (7, 1)]
Rn = [(0, 1), (3, 0), (4, 1)]
ts = [0.5, 2.5, 4.5, 7.5]
diyagram("zaman_sr", [("S", Sn, True), ("R", Rn, True)], 8, [(f"t{i+1}", t) for i, t in enumerate(ts)])
q, qs = 0, {}
for k in range(8):
    s, r = deger(Sn, k + 0.5), deger(Rn, k + 0.5)
    if s == 0 and r == 1: q = 1
    elif s == 1 and r == 0: q = 0
    qs[k + 0.5] = q
print("SR Q:", [qs[t] for t in ts])

# --- D mandal (EN): 12 birim, başlangıç Q = 0
EN = [(0, 0), (1, 1), (3, 0), (6, 1), (7, 0), (9, 1), (11, 0)]
D = [(0, 1), (2, 0), (4, 1), (8, 0), (10, 1)]
ts = [1.5, 4.5, 8.5, 11.5]
diyagram("zaman_dmandal", [("EN", EN, False), ("D", D, False)], 12, [(f"t{i+1}", t) for i, t in enumerate(ts)], px=36)
q, qs = 0, {}
for k in range(12):
    if deger(EN, k + 0.5): q = deger(D, k + 0.5)
    qs[k + 0.5] = q
print("D mandal Q:", [qs[t] for t in ts], " D:", ornekle(D, ts))

# --- NOR SR mandal: 8 birim, başlangıç Q = 0
S = [(0, 0), (1, 1), (2, 0), (6, 1), (7, 0)]
R = [(0, 0), (3, 1), (5, 0)]
ts = [2.5, 4.5, 6.5, 7.5]
diyagram("zaman_sr_nor", [("S", S, False), ("R", R, False)], 8, [(f"t{i+1}", t) for i, t in enumerate(ts)])
q, qs = 0, {}
for k in range(8):
    s_, r_ = deger(S, k + 0.5), deger(R, k + 0.5)
    if s_ == 1 and r_ == 0: q = 1
    elif s_ == 0 and r_ == 1: q = 0
    qs[k + 0.5] = q
print("NOR SR Q:", [qs[t] for t in ts], " S:", ornekle(S, ts))

# --- D mandal (2): 10 birim, başlangıç Q = 0
EN2 = [(0, 1), (2, 0), (4, 1), (5, 0), (8, 1)]
D2 = [(0, 0), (1, 1), (3, 0), (5, 1), (6, 0), (8, 1), (9, 0)]
ts = [1.5, 3.5, 5.5, 8.5]
diyagram("zaman_dmandal2", [("EN", EN2, False), ("D", D2, False)], 10, [(f"t{i+1}", t) for i, t in enumerate(ts)], px=40)
q, qs = 0, {}
for k in range(10):
    if deger(EN2, k + 0.5): q = deger(D2, k + 0.5)
    qs[k + 0.5] = q
print("D mandal 2 Q:", [qs[t] for t in ts], " D:", ornekle(D2, ts))
print("ok")
