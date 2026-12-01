"""Optik formun üzerine dolu yuvarlaklar çizer (sınav .tex dosyalarında).

    python3 optik_kodla.py [--kitapcik-her-zaman] dosya.tex [dosya.tex ...]

Cevap anahtarı dosyanın kendi anahtar tablosundan ("1 B & 2 D & ..."),
kitapçık harfi \\newcommand{\\grup}{X} satırından okunur. Cevaplar yalnızca
cevaplı sürümde (\\ifcevap) çizilir; kitapçık yuvarlağı cevaplı sürümde,
--kitapcik-her-zaman verilirse öğrenci sürümünde de doludur.

Blok, optik formu ekleyen satırın hemen arkasına OPTIK-BASLA / OPTIK-BITIR
işaretleri arasında yazılır; betik tekrar çalıştırıldığında blok yenilenir.
"""
import re
import sys
from pathlib import Path

FORM = r"\noindent\includegraphics[width=\linewidth]{sekiller/optik_form.png}"

# optik_form.png (1217 piksel genişlik) üzerindeki yuvarlak merkezleri, piksel
X_KITAPCIK = {"A": 329.5, "B": 398.0, "C": 466.5, "D": 535.0}
Y_KITAPCIK = 369.5
X_SOL = {"A": 241.0, "B": 309.5, "C": 378.0, "D": 446.5}
X_SAG = {"A": 651.0, "B": 719.5, "C": 788.0, "D": 856.5}
Y_SATIR = [482.0, 553.0, 623.5, 694.5, 765.5, 836.0, 907.0, 978.0, 1049.0, 1119.5, 1190.5, 1261.5, 1332.5]
# soru sayısı -> (görüntü yüksekliği, sol sütundaki satır sayısı)
FORMLAR = {20: (1250, 10), 25: (1463, 13)}


def anahtar_oku(src):
    i = src.index("\\ifcevap", src.index(FORM))
    tablo = src[i:src.index("\\end{tabular}", i)]
    cift = re.findall(r"(\d+) ([A-D])\s*(?:&|\\\\)", tablo)
    anahtar = {int(n): h for n, h in cift}
    assert sorted(anahtar) == list(range(1, len(anahtar) + 1)), anahtar
    return "".join(anahtar[n] for n in sorted(anahtar))


def blok(anahtar, grup, kitapcik_her_zaman):
    yuk, sol = FORMLAR[len(anahtar)]
    # piksel merkezi (+0.5); tikz başlangıcı görüntünün sağ alt köşesi
    yuv = lambda x, y: f"\\fill ({x + 0.5 - 1217:g},{yuk - y - 0.5:g}) circle (25);"
    kit = yuv(X_KITAPCIK[grup], Y_KITAPCIK)
    cev = []
    for n, h in enumerate(anahtar, 1):
        if n <= sol:
            cev.append(yuv(X_SOL[h], Y_SATIR[n - 1]))
        else:
            cev.append(yuv(X_SAG[h], Y_SATIR[n - sol - 1]))
    satirlar = ["% OPTIK-BASLA: optik_kodla.py üretir, elle düzenlemeyin",
                "\\begin{tikzpicture}[overlay,x=0.000821693\\linewidth,y=0.000821693\\linewidth]"]
    if kitapcik_her_zaman:
        satirlar += [kit, "\\ifcevap"]
    else:
        satirlar += ["\\ifcevap", kit]
    satirlar += cev + ["\\fi", "\\end{tikzpicture}", "% OPTIK-BITIR"]
    return "\n".join(satirlar) + "\n"


def kodla(yol, kitapcik_her_zaman):
    src = yol.read_text()
    src = re.sub(r"% OPTIK-BASLA.*?% OPTIK-BITIR\n", "", src, flags=re.S)
    src = src.replace(FORM + "%\n", FORM + "\n")
    if "\\usepackage{tikz}" not in src:
        src = src.replace("\\usepackage{graphicx}\n", "\\usepackage{graphicx}\n\\usepackage{tikz}\n", 1)
    grup = re.search(r"\\newcommand\{\\grup\}\{([A-D])\}", src).group(1)
    anahtar = anahtar_oku(src)
    i = src.index(FORM) + len(FORM)
    src = src[:i] + "%\n" + blok(anahtar, grup, kitapcik_her_zaman) + src[i + 1:]
    yol.write_text(src)
    print(f"{yol}: kitapçık {grup}, anahtar {anahtar}")


if __name__ == "__main__":
    args = sys.argv[1:]
    her_zaman = "--kitapcik-her-zaman" in args
    for a in args:
        if a != "--kitapcik-her-zaman":
            kodla(Path(a), her_zaman)
