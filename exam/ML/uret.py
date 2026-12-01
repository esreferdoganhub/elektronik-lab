"""Markdown soru dosyalarından LaTeX sınavları üretir (Türkçe ve İngilizce).

    python3 uret.py      ->  sinav_TR.tex, sinav_EN.tex
    xelatex sinav_TR.tex
    xelatex -jobname=sinav_TR_cevapli "\\def\\cevapmodu{}\\input{sinav_TR}"

Soru metinleri .md dosyalarından olduğu gibi alınır; yalnızca LaTeX'e çevrilir.
"""
import re
from pathlib import Path

DIR = Path(__file__).parent

DILLER = {
    "TR": {
        "kaynak": "MLDL_Test_25_Soru_4Sik.md",
        "babel": "turkish,shorthands=off",
        "okul": "AOSB Teknik Bilimler Meslek Yüksekokulu \\,--\\, Alan Dışı Seçmeli Ders",
        "ders": "Makine Öğrenimi ve Derin Öğrenmenin Temelleri Sınavı",
        "yonerge": "Sınav 25 sorudan oluşmaktadır; her soru 4 puandır, süre 50 dakikadır. Hesap gerektiren soru yoktur. "
                   "Her sorunun yalnızca bir doğru cevabı vardır. Cevaplarınızı 2. sayfadaki optik forma, "
                   "ilgili harfin yuvarlağını tamamen doldurarak işaretleyiniz. Optik formdaki kitapçık alanı A olarak işaretlenmiştir.",
        "sayfa": "Sayfa",
        "anahtar": "Cevap Anahtarı ve Gerekçeler",
        "soru": "Soru",
        "cevap": "Cevap",
    },
    "EN": {
        "kaynak": "MLDL_Test_25_Question_EN_4Opt.md",
        "babel": "english",
        "okul": "AOSB Vocational School of Technical Sciences \\,--\\, Non-Departmental Elective Course",
        "ders": "Fundamentals of Machine Learning and Deep Learning -- Exam",
        "yonerge": "The exam consists of 25 questions; each question is worth 4 points and the duration is 50 minutes. "
                   "No question requires calculation. Each question has exactly one correct answer. Mark your answers "
                   "on the optical form on page 2 by filling the circle completely. Booklet (Kitapçık) is pre-marked A.",
        "sayfa": "Page",
        "anahtar": "Answer Key and Explanations",
        "soru": "Question",
        "cevap": "Answer",
    },
}

OZEL = {"\\": "\\textbackslash{}", "&": "\\&", "%": "\\%", "$": "\\$", "#": "\\#", "_": "\\_",
        "{": "\\{", "}": "\\}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}"}


def kacis(s):
    return "".join(OZEL.get(ch, ch) for ch in s)


def satir_ici(s):
    """`kod`, **kalın** ve e^(−z) dönüşümleri; geri kalan metin kaçışlanır."""
    out = []
    for i, parca in enumerate(s.split("`")):
        if i % 2:
            kod = kacis(parca)
            for ch in ",.=":
                kod = kod.replace(ch, ch + "\\allowbreak{}")
            out.append("\\kd{" + kod + "}")
        else:
            t = kacis(parca)
            t = re.sub(r"\*\*(.+?)\*\*", r"\\textbf{\1}", t)
            t = re.sub(r'"([^"]+)"', "“\\1”", t)
            for i, alt in enumerate("₀₁₂₃₄₅₆₇₈₉"):
                t = t.replace(alt, "\\textsubscript{%d}" % i)
            t = t.replace("e\\textasciicircum{}(−z)", "e\\textsuperscript{−z}")
            t = t.replace("→", "\\ensuremath{\\rightarrow}").replace("ȳ", "\\ensuremath{\\bar{y}}").replace("x\u0304", "\\ensuremath{\\bar{x}}")
            out.append(t)
    return "".join(out)


def ayristir(md):
    govde, anahtar = re.split(r"\n---\n---\n", md)
    giris = govde.split("\n---\n")[0]
    sorular = []
    for blok in re.split(r"\n(?=\*\*\d+\.\*\* )", govde.split("\n---\n", 1)[1].strip()):
        m = re.match(r"\*\*(\d+)\.\*\* (.*)", blok, re.S)
        no, metin = int(m.group(1)), m.group(2)
        ogeler, siklar, kod = [], [], None
        satirlar = metin.split("\n")
        i = 0
        while i < len(satirlar):
            sat = satirlar[i]
            if sat.startswith("```"):
                j = i + 1
                while not satirlar[j].startswith("```"):
                    j += 1
                ogeler.append(("kod", "\n".join(satirlar[i + 1:j])))
                i = j + 1
                continue
            if re.match(r"^[A-D]\) ", sat):
                siklar.append(sat[3:])
            elif re.match(r"^(I|II|III|IV|V)\. ", sat):
                ogeler.append(("roma", sat.split(". ", 1)[1]))
            elif sat.startswith("- "):
                ogeler.append(("madde", sat[2:]))
            elif sat.strip():
                ogeler.append(("metin", sat))
            i += 1
        assert len(siklar) == 4, (no, siklar)
        sorular.append((no, ogeler, siklar))
    cevaplar = re.findall(r"^\| (\d+) \| ([A-D]) \| (.*) \|$", anahtar, re.M)
    assert len(sorular) == 25 and len(cevaplar) == 25
    return giris, sorular, cevaplar


def soru_tex(no, ogeler, siklar):
    out = [f"\\begin{{soru}}\\label{{q{no}}}"]
    k = 0
    while k < len(ogeler):
        tur, deger = ogeler[k]
        if tur in ("roma", "madde"):
            grup = []
            while k < len(ogeler) and ogeler[k][0] == tur:
                grup.append(ogeler[k][1])
                k += 1
            ortam = "romalar" if tur == "roma" else "maddeler"
            out.append(f"\\begin{{{ortam}}}\n" + "\n".join("  \\item " + satir_ici(g) for g in grup) + f"\n\\end{{{ortam}}}")
            continue
        if tur == "kod":
            out.append("\\begin{kod}\n" + deger + "\n\\end{kod}")
        else:
            out.append(satir_ici(deger))
        k += 1
    duz = [re.sub(r"[`*]", "", s) for s in siklar]
    if max(len(s) for s in duz) <= 34:
        out.append("\\kisasiklar" + "".join("{" + satir_ici(s) + "}" for s in siklar))
    else:
        out.append("\\siklar" + "".join("\n  {" + satir_ici(s) + "}" for s in siklar))
    out.append("\\end{soru}\n")
    return "\n".join(out)


ONSOZ = r"""\documentclass[9pt,a4paper]{extarticle}
\usepackage{fontspec}
\setmainfont{STIXGeneral.otf}[Path=/System/Library/Fonts/Supplemental/, BoldFont=STIXGeneralBol.otf,
  ItalicFont=STIXGeneralItalic.otf, BoldItalicFont=STIXGeneralBolIta.otf]
\setmonofont{Menlo}[Scale=0.88]
\usepackage[%(babel)s]{babel}
\usepackage[a4paper,margin=1.0cm,top=0.9cm,bottom=1.2cm]{geometry}
\usepackage{multicol}
\usepackage{enumitem}
\usepackage{array,tabularx}
\usepackage{fancyhdr}
\usepackage{fancyvrb}
\usepackage{graphicx}
\usepackage{tikz}

\setlength{\columnsep}{0.6cm}
\setlength{\columnseprule}{0.4pt}
\setlength{\parindent}{0pt}
\linespread{0.93}

\pagestyle{fancy}
\fancyhf{}
\renewcommand{\headrulewidth}{0pt}
\cfoot{\footnotesize %(sayfa)s \thepage}

%% OTOMATİK ÜRETİLDİ: uret.py (kaynak: %(kaynak)s) -- doğrudan düzenlemeyin
%% Cevaplı sürüm: xelatex -jobname=%(ad)s_cevapli "\def\cevapmodu{}\input{%(ad)s}"
\newif\ifcevap
\ifdefined\cevapmodu \cevaptrue \fi

\newcounter{soruno}
\newenvironment{soru}
  {\refstepcounter{soruno}\par\noindent\begin{minipage}{\linewidth}%%
   \textbf{\thesoruno.}\ }
  {\end{minipage}\par\vspace{0.3em}}

\newcommand{\siklar}[4]{%%
  \begin{enumerate}[label=\textbf{\Alph*)},leftmargin=1.8em,itemsep=0pt,topsep=2pt,parsep=0pt]
    \item #1 \item #2 \item #3 \item #4
  \end{enumerate}}
\newcommand{\kisasiklar}[4]{%%
  \par\vspace{2pt}\noindent
  \begin{tabularx}{\linewidth}{@{\hspace{0.4em}}l@{\ }X@{\ }l@{\ }X@{}}
    \textbf{A)} & #1 & \textbf{B)} & #2\\
    \textbf{C)} & #3 & \textbf{D)} & #4
  \end{tabularx}}
\newlist{romalar}{enumerate}{1}
\setlist[romalar]{label=\Roman*.,leftmargin=2.2em,itemsep=0pt,topsep=2pt,parsep=0pt}
\newlist{maddeler}{itemize}{1}
\setlist[maddeler]{label=--,leftmargin=1.4em,itemsep=0pt,topsep=2pt,parsep=0pt}
\newcommand{\kd}[1]{\texttt{#1}}
\DefineVerbatimEnvironment{kod}{Verbatim}{fontsize=\scriptsize,frame=leftline,framesep=4pt,xleftmargin=2pt}


\begin{document}
"""


def kodlama_alani(cevaplar):
    """Optik form; kitapçık alanındaki A yuvarlağı dolu, cevaplı sürümde cevaplar da dolu.

    Yuvarlak koordinatları ../optik_kodla.py'dan alınır (25 soruluk form, 1217x1463 px)."""
    import sys
    sys.path.insert(0, str(DIR.parent))
    from optik_kodla import X_KITAPCIK, Y_KITAPCIK, X_SOL, X_SAG, Y_SATIR, FORMLAR
    yuk, sol = FORMLAR[25]
    yuv = lambda x, y: f"\\fill ({x + 0.5:g}/1217,{yuk - y - 0.5:g}/{yuk}) ellipse [x radius=25/1217, y radius=25/{yuk}];\n"
    out = (
        "\\vfill\n\\noindent\\begin{tikzpicture}\n"
        "\\node[anchor=south west,inner sep=0] (f) {\\includegraphics[width=\\linewidth]{sekiller/optik_form.png}};\n"
        "\\begin{scope}[x={(f.south east)},y={(f.north west)}]\n"
        + yuv(X_KITAPCIK["A"], Y_KITAPCIK) + "\\ifcevap\n"
    )
    for n, c, _ in cevaplar:
        n = int(n)
        out += yuv(X_SOL[c], Y_SATIR[n - 1]) if n <= sol else yuv(X_SAG[c], Y_SATIR[n - sol - 1])
    return out + "\\fi\n\\end{scope}\n\\end{tikzpicture}\n"


def uret(dil):
    L = DILLER[dil]
    ad = f"sinav_{dil}"
    giris, sorular, cevaplar = ayristir((DIR / L["kaynak"]).read_text())
    tex = ONSOZ % {**L, "ad": ad}
    tex += (
        "\\begin{center}\n"
        f"  {{\\bfseries {L['okul']}}}\\\\[1pt]\n"
        f"  {{\\large\\bfseries {L['ders']}}}\n"
        "\\end{center}\n\\vspace{-0.5em}\n"
        f"{{\\small\\noindent {L['yonerge']}}}\n\\vspace{{0.2em}}\n\\hrule\n\\vspace{{0.6em}}\n\n"
        "\\begin{multicols*}{2}\n\\raggedcolumns\n\n"
    )
    tex += "\n".join(soru_tex(*s) for s in sorular)
    tex += "\n" + kodlama_alani(cevaplar) + "\n\\end{multicols*}\n\n"
    # cevap anahtarı
    tex += "\\ifcevap\n\\newpage\n\\cfoot{}\n"
    tex += f"\\begin{{center}}{{\\large\\bfseries {L['anahtar']}}}\\end{{center}}\n\\vspace{{0.4em}}\n"
    tex += "\\begin{center}\\renewcommand{\\arraystretch}{1.3}\n\\begin{tabular}{|*{13}{c|}}\\hline\n"
    tex += " & ".join(f"{n} {c}" for n, c, _ in cevaplar[:13]) + "\\\\\\hline\n"
    tex += " & ".join(f"{n} {c}" for n, c, _ in cevaplar[13:]) + " & \\\\\\hline\n\\end{tabular}\\end{center}\n"
    tex += "\\vspace{0.6em}\n\\small\n\\begin{enumerate}[leftmargin=2em,itemsep=3pt]\n"
    tex += "".join(f"  \\item \\textbf{{{c}}} -- {satir_ici(g)}\n" for _, c, g in cevaplar)
    tex += "\\end{enumerate}\n\\fi\n\n\\end{document}\n"
    (DIR / f"{ad}.tex").write_text(tex)
    dag = {h: sum(c == h for _, c, _ in cevaplar) for h in "ABCD"}
    print(ad, "anahtar:", "".join(c for _, c, _ in cevaplar), dag)


if __name__ == "__main__":
    for d in DILLER:
        uret(d)
