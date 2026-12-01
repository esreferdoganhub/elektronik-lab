"""Elektronik Devre Tasarımı sınavı şekilleri (Grob's Basic Electronics şekillerinden).
Kullanım: python3 sekil_uret.py sekiller  (PDF için: cairosvg ile svg2pdf)"""
import math, os, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
FONT = 'font-family="DejaVu Sans, Helvetica, Arial, sans-serif"'
ALT = "<tspan font-size='11' dy='4'>{}</tspan><tspan dy='-4'>&#8203;</tspan>"


def svg(name, w, h, body, sol=34, sag=30):
    """Büyütülmüş etiketler kenarda kesilmesin diye solda ve sağda pay bırakır."""
    w += sol + sag
    with open(os.path.join(OUT, name + ".svg"), "w") as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">\n'
                f'<rect width="{w}" height="{h}" fill="white"/>\n<g transform="translate({sol},0)">\n{body}\n</g>\n</svg>\n')


def alt(s):
    """'R1' -> R ve alt simge 1."""
    return s[0] + ALT.format(s[1:])


def text(x, y, s, size=13, anchor="start", weight="normal", gen=None):
    """Alt simgeli tspan'lar cairosvg'de yalnızca sola hizalı metinde doğru durur;
    ortalı/sağa hizalı metinde x'i genişlik tahminiyle kaydırırız (gen: görünen karakter sayısı)."""
    size = round(size * 1.25, 1)
    if anchor != "start":
        n = gen if gen is not None else len(s)
        w = 0.6 * size * n
        x = x - (w if anchor == "end" else w / 2)
    return (f'<text x="{x:.1f}" y="{y}" {FONT} font-size="{size}" '
            f'font-weight="{weight}" fill="black">{s}</text>')


def etk(x, y, ad, deger="", size=12, anchor="start"):
    """'R1 = 120 Ω' biçiminde etiket."""
    s = alt(ad) + (f" = {deger}" if deger else "")
    gorunen = len(ad) + (3 + len(deger) if deger else 0)
    return text(x, y, s, size, anchor, gen=gorunen)


def line(x1, y1, x2, y2, w=2):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="black" stroke-width="{w}" stroke-linecap="round"/>'


def poly(pts, w=2):
    p = " ".join(f"{x:.2f},{y:.2f}" for x, y in pts)
    return f'<polyline points="{p}" fill="none" stroke="black" stroke-width="{w}" stroke-linejoin="round"/>'


def dot(x, y):
    return f'<circle cx="{x}" cy="{y}" r="3.2" fill="black"/>'


def ok(x1, y1, x2, y2):
    a = math.atan2(y2 - y1, x2 - x1)
    h1 = (x2 - 8 * math.cos(a - 0.4), y2 - 8 * math.sin(a - 0.4))
    h2 = (x2 - 8 * math.cos(a + 0.4), y2 - 8 * math.sin(a + 0.4))
    return line(x1, y1, x2, y2, 1.5) + f'<polygon points="{x2},{y2} {h1[0]:.1f},{h1[1]:.1f} {h2[0]:.1f},{h2[1]:.1f}" fill="black"/>'


def r_h(x1, x2, y, n=5, a=6):
    s, e = x1 + (x2 - x1) * 0.2, x2 - (x2 - x1) * 0.2
    st = (e - s) / (2 * n)
    pts = [(x1, y), (s, y)] + [(s + st * (i + 0.5), y + (-a if i % 2 == 0 else a)) for i in range(2 * n)]
    return poly(pts + [(e, y), (x2, y)])


def r_v(x, y1, y2, n=5, a=6):
    s, e = y1 + (y2 - y1) * 0.2, y2 - (y2 - y1) * 0.2
    st = (e - s) / (2 * n)
    pts = [(x, y1), (x, s)] + [(x + (a if i % 2 == 0 else -a), s + st * (i + 0.5)) for i in range(2 * n)]
    return poly(pts + [(x, e), (x, y2)])


def pil(x, ytop, ybot, etiket, gen):
    yc = (ytop + ybot) / 2
    out = line(x, ytop, x, yc - 4) + line(x, yc + 4, x, ybot)
    out += line(x - 15, yc - 4, x + 15, yc - 4, 2.4) + line(x - 8, yc + 4, x + 8, yc + 4, 3.6)
    out += text(x + 10, yc - 10, "+", 13, weight="bold") + text(x + 10, yc + 24, "−", 13, weight="bold")
    out += text(x - 22, yc + 5, etiket, 13, "end", gen=gen)
    return out


def kaynak(ad, deger):
    return alt(ad) + f" = {deger}", len(ad) + 3 + len(deger)


# ================================================================ Ohm kanunu (Şekil 3-13 ve 3-14)
def ohm_sekli(name, v, r, i):
    L, R, T, B = 80, 210, 30, 130
    b = [pil(L, T, B, v, len(v)), line(L, T, R, T), r_v(R, T, B), line(R, B, L, B)]
    b.append(text(R + 14, (T + B) / 2 + 5, r, 14))
    b.append(ok(118, T - 12, 160, T - 12) + text(166, T - 8, i, 13))
    svg(name, 280, 145, "\n".join(b))


ohm_sekli("sekil_3_13", "V", "R", "I = ?")
ohm_sekli("sekil_3_14", "V = ?", "R", "I")


# ================================================================ seri devreler (Şekil 4-25, 4-26, 4-31)
def seri(name, vt, ust=None, sag=(), alt_=None, W=330, H=175):
    """ust/alt_: (ad, deger, ek_etiket); sag: [(ad, deger, ek_etiket)]"""
    L, R, T, B = 100, W - 105, 32, H - 32
    et, g = kaynak("VT", vt)
    b = [pil(L, T, B, et, g)]
    xc = (L + R) / 2
    for y, el, dy_ad, dy_ek in ((T, ust, -11, 22), (B, alt_, 22, -11)):
        if el:
            ad, dg, ek = el
            b.append(line(L, y, xc - 38, y) + r_h(xc - 38, xc + 38, y) + line(xc + 38, y, R, y))
            b.append(etk(xc, y + dy_ad, ad, dg, 12, "middle"))
            if ek:
                b.append(text(xc, y + dy_ek, ek[0], 12, "middle", gen=ek[1]))
        else:
            b.append(line(L, y, R, y))
    ys = [T + (B - T) * (i + 1) / (len(sag) + 1) for i in range(len(sag))]
    h = min(62, (B - T) / (len(sag) + 1) * 0.95)
    y0 = T
    for (ad, dg, ek), yc in zip(sag, ys):
        b.append(line(R, y0, R, yc - h / 2) + r_v(R, yc - h / 2, yc + h / 2))
        b.append(etk(R + 12, yc + 5, ad, dg, 12))
        if ek:
            b.append(text(R - 12, yc + 5, ek[0], 12, "end", gen=ek[1]))
        y0 = yc + h / 2
    b.append(line(R, y0, R, B))
    svg(name, W, H, "\n".join(b))


def gerilim(ad, deger):
    return alt(ad) + f" = {deger}", len(ad) + 3 + len(deger)


seri("sekil_4_25", "9 V", sag=[("R1", "120 Ω", None), ("R2", "180 Ω", None)], W=320, H=230)
seri("sekil_4_26", "24 V", ust=("R1", "1 kΩ", None), sag=[("R2", "1,2 kΩ", None)], alt_=("R3", "1,8 kΩ", None))
seri("sekil_4_31", "36 V", ust=("R1", "", gerilim("V1", "9 V")), sag=[("R2", "", gerilim("V2", "?"))],
     alt_=("R3", "", gerilim("V3", "16 V")), H=185)


# ================================================================ paralel devreler (Şekil 5-22, 5-24, 5-26)
def paralel(name, va, kollar, akimlar=None, it=None):
    n = len(kollar)
    dx = 80 if n == 4 else 92
    L, T = 100, 25
    B = 135
    R = L + dx * n
    et, g = kaynak("VA", va)
    b = [pil(L, T, B, et, g), line(L, T, R, T), line(L, B, R, B)]
    for i, (ad, dg) in enumerate(kollar):
        x = L + dx * (i + 1)
        b.append(r_v(x, T, B) + dot(x, T) + dot(x, B))
        b.append(etk(x + 11, (T + B) / 2 - 3 if dg else (T + B) / 2 + 5, ad, "", 12))
        if dg:
            b.append(text(x + 11, (T + B) / 2 + 13, f"= {dg}", 12))
        if akimlar:
            b.append(ok(x - 12, B - 34, x - 12, B - 12) + text(x - 10, B + 20, akimlar[i][0], 11, "middle", gen=akimlar[i][1]))
    hh = B + 14
    if it:
        b.append(ok(L - 12, B - 12, L - 12, B - 34) + text(L - 12, B + 20, it[0], 11, "end", gen=it[1]))
    if akimlar or it:
        hh = B + 30
    svg(name, R + 75, hh, "\n".join(b))


paralel("sekil_5_22", "18 V", [("R1", "30 Ω"), ("R2", "20 Ω"), ("R3", "60 Ω")])
paralel("sekil_5_24", "24 V", [("R1", "1 kΩ"), ("R2", "1,2 kΩ"), ("R3", "1,5 kΩ")])
paralel("sekil_5_26", "120 V", [("R1", ""), ("R2", ""), ("R3", ""), ("R4", "")],
        akimlar=[gerilim("I1", "8 mA"), gerilim("I2", "12 mA"), gerilim("I3", "?"), gerilim("I4", "60 mA")],
        it=gerilim("IT", "160 mA"))


# ================================================================ seri-paralel (Şekil 6-20, 6-27)
def seri_paralel(name, vt, r1, r2, r3, r4=None):
    L, XA, XR3, T, B = 100, 245, 335, 32, 172
    et, g = kaynak("VT", vt)
    b = [pil(L, T, B, et, g)]
    b.append(line(L, T, 130, T) + r_h(130, 210, T) + line(210, T, XR3, T) + etk(170, T - 12, "R1", r1, 12, "middle"))
    b.append(dot(XA, T) + text(XA - 4, T - 10, "A", 13, weight="bold"))
    if r4:
        b.append(line(L, B, 130, B) + r_h(130, 210, B) + line(210, B, XR3, B) + etk(170, B + 22, "R4", r4, 12, "middle"))
    else:
        b.append(line(L, B, XR3, B))
    b.append(dot(XA, B) + text(XA - 4, B + 20, "B", 13, weight="bold"))
    b.append(r_v(XA, T, B) + etk(XA - 12, (T + B) / 2 - 3, "R2", "", 12, "end") + text(XA - 12, (T + B) / 2 + 13, f"= {r2}", 12, "end"))
    b.append(r_v(XR3, T, B) + etk(XR3 + 11, (T + B) / 2 + 5, "R3", r3, 12))
    svg(name, 440, B + 30, "\n".join(b))


seri_paralel("sekil_6_20", "18 V", "150 Ω", "300 Ω", "600 Ω", "100 Ω")
seri_paralel("sekil_6_27", "25 V", "100 Ω", "600 Ω", "200 Ω")


# ================================================================ gerilim bölücüler (Şekil 7-10, 7-11)
def bolucu(name, vt, direncler):
    L, R, T = 100, 220, 20
    h = 52
    B = T + h * len(direncler) + 12
    et, g = kaynak("VT", vt)
    b = [pil(L, T, B, et, g), line(L, T, R, T), line(L, B, R, B)]
    y = T + 6
    b.append(line(R, T, R, y))
    for ad, dg in direncler:
        b.append(r_v(R, y, y + h))
        b.append(text(R + 12, y + h / 2 + 5, dg, 12))
        y += h
    b.append(line(R, y, R, B))
    svg(name, 350, B + 12, "\n".join(b))


bolucu("sekil_7_10", "18 V", [("R1", alt("R1") + " = 1 kΩ"), ("R2", alt("R2") + " = 1,5 kΩ"), ("R3", alt("R3") + " = 2 kΩ")])
bolucu("sekil_7_11", "25 V", [("R1", alt("R1")), ("R2", alt("R2") + " = 3" + alt("R1")), ("R3", alt("R3") + " = 2" + alt("R2"))])


# ================================================================ akım bölücüler (Şekil 7-18, 7-19, 7-24)
def akim_bolucu(name, it, direncler):
    n = len(direncler)
    dx = 150 if n == 2 else 95
    x0 = 60
    xs = [x0 + dx * i for i in range(n)]
    xm = (xs[0] + xs[-1]) / 2 if n == 2 else xs[1]
    T, B = 48, 148
    b = [line(xs[0], T, xs[-1], T), line(xs[0], B, xs[-1], B)]
    b.append(line(xm, 6, xm, T) + dot(xm, T) + line(xm, B, xm, B + 24) + dot(xm, B))
    b.append(ok(xm, 10, xm, 34) + text(xm + 8, 26, *gerilim_t("IT", it)))
    for x, (ad, dg) in zip(xs, direncler):
        b.append(r_v(x, T, B))
        b.append(etk(x + 11, (T + B) / 2 + 5, ad, dg, 12))
    svg(name, xs[-1] + 95, B + 28, "\n".join(b))


def gerilim_t(ad, deger):
    return (alt(ad) + f" = {deger}", 12)


akim_bolucu("sekil_7_18", "24 mA", [("R1", "1,2 kΩ"), ("R2", "2,4 kΩ")])
akim_bolucu("sekil_7_19", "12 A", [("R1", "60 Ω"), ("R2", "20 Ω")])
akim_bolucu("sekil_7_24", "9 A", [("R1", "10 Ω"), ("R2", "15 Ω"), ("R3", "12 Ω")])
print("ok")
