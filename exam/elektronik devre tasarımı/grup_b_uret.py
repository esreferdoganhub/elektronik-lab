"""sinav_A.tex'ten B grubunu (sinav_B.tex) üretir.

Sorular ortak şekil/başlık bloklarıyla birlikte yer değiştirir, şıklar her soruda
doğru cevap istenen harfe gelecek şekilde karıştırılır. A'da değişiklik yaptıktan
sonra yeniden çalıştırın:  python3 grup_b_uret.py
"""
import random
import re
from pathlib import Path

DIR = Path(__file__).parent
N = 20
A_KEY = "BDACBCADDBACDCABBDCA"          # A grubunun cevap anahtarı (1..20)

# Ortak başlıklı bloklar: ilk soru -> bloktaki sorular (bu sınavda yok; her soru bağımsız)
BLOKLAR = {}

# B grubunda blokların sırası (A'daki soru numaralarıyla; blok ilk sorusuyla yazılır)
B_ORDER = [2, 13, 6, 19, 1, 7, 11, 9, 3, 10, 17, 18, 14, 12, 16, 8, 5, 20, 15, 4]
# B grubunun cevap anahtarı: her harf 5 kez
B_KEY = "CAABDBABCDBCADBADCCD"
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
    son = src.index("\\columnbreak\n\\vspace*{\\fill}\n\\noindent\\includegraphics[width=\\linewidth]{sekiller/optik_form.png}")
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
    assert sorted(B_KEY.count(h) for h in "ABCD") == [5, 5, 5, 5]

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

    # cevap anahtarı tablosu (10 sütun, 2 satır)
    satir1 = " & ".join(f"{i} {B_KEY[i-1]}" for i in range(1, 11)) + "\\\\\\hline"
    satir2 = " & ".join(f"{i} {B_KEY[i-1]}" for i in range(11, N + 1)) + "\\\\\\hline"
    out = re.sub(r"\\begin\{tabular\}\{\|\*\{10\}\{c\|\}\}\\hline\n.*?\n.*?\n\\end\{tabular\}",
                 lambda m: "\\begin{tabular}{|*{10}{c|}}\\hline\n" + satir1 + "\n" + satir2 + "\n\\end{tabular}",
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
    subprocess.run([sys.executable, str(DIR.parent / "optik_kodla.py"), "--kitapcik-her-zaman", str(DIR / "sinav_A.tex"), str(DIR / "sinav_B.tex")], check=True)


if __name__ == "__main__":
    main()
