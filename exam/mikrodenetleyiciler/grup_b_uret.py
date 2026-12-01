"""sinav_A.tex'ten B grubunu (sinav_B.tex) üretir.

Sorular ortak şekil/başlık bloklarıyla birlikte yer değiştirir, şıklar her soruda
doğru cevap istenen harfe gelecek şekilde karıştırılır. A'da değişiklik yaptıktan
sonra yeniden çalıştırın:  python3 grup_b_uret.py
"""
import random
import re
from pathlib import Path

DIR = Path(__file__).parent
N = 25
A_KEY = "BDACCADBBDCAACDBDCABACBDC"     # A grubunun cevap anahtarı (1..25)

# Ortak başlıklı bloklar: ilk soru -> bloktaki sorular (sırası korunur)
BLOKLAR = {13: [13, 14, 15, 16], 24: [24, 25]}

# B grubunda blokların sırası (A'daki soru numaralarıyla; blok ilk sorusuyla yazılır)
B_ORDER = [4, 1, 13, 24, 20, 3, 22, 18, 10, 11, 5, 7, 12, 8, 17, 6, 23, 21, 19, 9, 2]
# B grubunun cevap anahtarı: C 7 kez, diğerleri 6 kez
B_KEY = "DDBCABADCADCCDABCBBCACDBA"
SEED = 31102026


def arg_sonu(s, i):
    """s[i] == '{' iken eşleşen '}' indeksini döndürür (\\{ ve \\} sayılmaz)."""
    d = 0
    for j in range(i, len(s)):
        if s[j] in "{}" and s[j - 1] == "\\":
            continue
        if s[j] == "{":
            d += 1
        elif s[j] == "}":
            d -= 1
            if d == 0:
                return j
    raise ValueError("kapanmayan parantez")


def siklari_bul(blok):
    m = list(re.finditer(r"\\(siklar|ikisatir)\s*\{", blok))[-1]
    bas = m.start()
    args, i = [], m.end() - 1
    for _ in range(4):
        while blok[i] != "{":
            i += 1
        j = arg_sonu(blok, i)
        args.append(blok[i + 1:j])
        i = j + 1
    return bas, i, m.group(1), args


def main():
    src = (DIR / "sinav_A.tex").read_text()
    giris = "\\begin{multicols*}{2}\n\\raggedcolumns\n"
    bas = src.index(giris) + len(giris)
    son = src.index("\\vfill\n\\noindent\\includegraphics[width=\\linewidth]{sekiller/optik_form.png}")
    govde = src[bas:son]

    sorular = re.findall(r"\\begin\{soru\}.*?\\end\{soru\}\n", govde, re.S)
    assert len(sorular) == N
    # blok başlığı: önceki sorunun bitişinden bloğun ilk sorusuna kadar olan kısım
    on = {}
    for k in BLOKLAR:
        bas_k = govde.index(sorular[k - 2]) + len(sorular[k - 2]) if k > 1 else 0
        on[k] = govde[bas_k:govde.index(sorular[k - 1])]

    sira = []
    for b in B_ORDER:
        sira += BLOKLAR.get(b, [b])
    assert sorted(sira) == list(range(1, N + 1)), sira
    assert sorted(B_KEY.count(h) for h in "ABCD") == [6, 6, 6, 7]

    rnd = random.Random(SEED)
    parcalar = []
    for yeni_no, eski in enumerate(sira, 1):
        blok = sorular[eski - 1]
        b0, b1, tur, args = siklari_bul(blok)
        k = "ABCD".index(A_KEY[eski - 1])
        dogru = args[k]
        digerleri = args[:k] + args[k + 1:]
        rnd.shuffle(digerleri)
        hedef = "ABCD".index(B_KEY[yeni_no - 1])
        yeni = digerleri[:hedef] + [dogru] + digerleri[hedef:]
        ayr = "\n" + " " * (len(tur) + 1)
        blok = blok[:b0] + f"\\{tur}" + ayr.join("{" + a + "}" for a in yeni) + blok[b1:]
        if eski in on:
            parcalar.append(on[eski])
        parcalar.append(blok + "\n")

    out = src[:bas] + "".join(parcalar) + src[son:]
    out = out.replace("\\newcommand{\\grup}{A}", "\\newcommand{\\grup}{B}")
    out = out.replace("sinav_A_cevapli", "sinav_B_cevapli").replace("\\input{sinav_A}", "\\input{sinav_B}")

    # cevap anahtarı tablosu (13 sütun, 2 satır)
    satir1 = " & ".join(f"{i} {B_KEY[i-1]}" for i in range(1, 14)) + "\\\\\\hline"
    satir2 = " & ".join(f"{i} {B_KEY[i-1]}" for i in range(14, N + 1)) + " & \\\\\\hline"
    out = re.sub(r"\\begin\{tabular\}\{\|\*\{13\}\{c\|\}\}\\hline\n.*?\n.*?\n\\end\{tabular\}",
                 lambda m: "\\begin{tabular}{|*{13}{c|}}\\hline\n" + satir1 + "\n" + satir2 + "\n\\end{tabular}",
                 out, flags=re.S)
    # çözümler yeni sıraya
    e_bas = "\\begin{enumerate}[leftmargin=2em,itemsep=2pt]\n"
    e0 = out.index(e_bas) + len(e_bas)
    e1 = out.index("\\end{enumerate}\n\\fi")
    itemler = re.findall(r"  \\item .*\n", out[e0:e1])
    assert len(itemler) == N
    out = out[:e0] + "".join(itemler[e - 1] for e in sira) + out[e1:]
    out = "% OTOMATİK ÜRETİLDİ: grup_b_uret.py (kaynak: sinav_A.tex) -- doğrudan düzenlemeyin\n" + out

    (DIR / "sinav_B.tex").write_text(out)
    print("B sırası (A no):", sira)
    print("B anahtarı      :", B_KEY)

    import subprocess, sys
    subprocess.run([sys.executable, str(DIR.parent / "optik_kodla.py"), str(DIR / "sinav_A.tex"), str(DIR / "sinav_B.tex")], check=True)


if __name__ == "__main__":
    main()
