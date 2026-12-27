"""Derive an AB073XT policy PDF from the 62505 one by rewriting its text runs.

The document uses Helvetica base-14 with WinAnsiEncoding and no embedded
subsets, so text lives in the content streams as literal `(...)` strings and
can be rewritten in place without touching any font resource.

Administrative fields (cedula, address, phone, certificate, receipt number,
dates, coverage amounts) are intentionally left as they are: they are fixture
values shared with the source document.
"""
import re
import sys
from pathlib import Path

import pypdf

SRC = Path(sys.argv[1])  # source 62505 policy
OUT = Path(sys.argv[2])

NAME_OLD = "CRISTIAM VASQUEZ"
NAME_NEW = "EDGAR JESUS COVA MANEIRO"

# literal-string replacements; the leading space some runs carry is preserved.
# Coordinates are part of the match so the Tomador (CRISTIAM VASQUEZ / V21175861)
# and the left signature stay untouched while the Asegurado, RCV card and right
# signature change.
REPLACEMENTS = [
    # Page 1 - Asegurado (header row, y=639.688)
    (
        "BT\n68.211 639.688 Td\n/F1 6.0 Tf\n[( CRISTIAM VASQUEZ)] TJ",
        f"BT\n68.211 639.688 Td\n/F1 6.0 Tf\n[( {NAME_NEW})] TJ",
    ),
    (
        "BT\n454.174 639.688 Td\n/F1 6.0 Tf\n[( V21175861)] TJ",
        "BT\n454.174 639.688 Td\n/F1 6.0 Tf\n[( V11924923)] TJ",
    ),
    # Page 1 - RCV card (name and CI follow the Asegurado)
    (
        "BT\n175.317 148.021 Td\n/F2 6.0 Tf\n[(CRISTIAM VASQUEZ)] TJ",
        f"BT\n175.317 148.021 Td\n/F2 6.0 Tf\n[({NAME_NEW})] TJ",
    ),
    (
        "BT\n189.807 133.195 Td\n/F2 6.0 Tf\n[(V21175861)] TJ",
        "BT\n189.807 133.195 Td\n/F2 6.0 Tf\n[(V11924923)] TJ",
    ),
    # Page 4 - right signature (Asegurado); left signature is Tomador and stays CRISTIAM
    (
        "BT 384.227 205.115 Td /F1 9.8 Tf  [(CRISTIAM VASQUEZ)] TJ ET",
        f"BT 384.227 205.115 Td /F1 9.8 Tf  [({NAME_NEW})] TJ ET",
    ),
    ("( RAP86X)", "( AB073XT)"),
    ("(RAP86X)", "(AB073XT)"),
    ("( FIAT)", "( TOYOTA)"),
    ("(FIAT)", "(TOYOTA)"),
    ("( IDEA ADVENTURE / IDEA)", "( PRADO)"),
    ("(IDEA ADVENTURE / IDEA)", "(PRADO)"),
    ("( 2007)", "( 2000)"),
    ("(2007)", "(2000)"),
    ("( VERDE)", "( BLANCO)"),
    ("(VERDE)", "(BLANCO)"),
    ("( L30286202)", "( 9FH11VJ95Y9002113)"),
    ("( SEDAN)", "( SPORT WAGON)"),
    ("( 9BD1351872050373)", "( 9FH11VJ95Y9002113)"),
    ("(9BD1351872050373)", "(9FH11VJ95Y9002113)"),
    ("(62505)", "(AB073XT)"),
    # RCV card label, drawn as a hex string: "POLIZA - 062505" with the source's
    # own mojibake on the O. Only the numeric tail changes.
    ("504F4CCD5A41202D20303632353035", "504F4CCD5A41202D2041423037335854"),
    # AB073XT is a 39 EUR policy (plan 39). Product name and premium amounts
    # follow the 39 EUR production example (contract 92870):
    # " EUR.39,00 -- USD.41,73".
    ("( Particulares hasta 800kg)", "( Particulares mas de 800kg)"),
    (
        "204555522E33332C30302097205553442E33362C3936",
        "204555522E33392C30302097205553442E34312C3733",
    ),
]

writer = pypdf.PdfWriter(clone_from=SRC)
total = 0
for pi in (0, 3):
    page = writer.pages[pi]
    contents = page["/Contents"]
    items = contents if isinstance(contents, list) else [contents]
    for item in items:
        obj = item.get_object()
        text = obj.get_data().decode("latin-1")
        before = text
        for old, new in REPLACEMENTS:
            text = text.replace(old, new)
        if text != before:
            n = sum(before.count(o) for o, _ in REPLACEMENTS)
            total += n
            obj.set_data(text.encode("latin-1"))
            print(f"  pagina {pi}: {n} reemplazos")
            for old, new in REPLACEMENTS:
                c = before.count(old)
                if c:
                    print(f"      {old!r:<32} x{c} -> {new!r}")

writer.write(OUT)
print(f"\ntotal reemplazos: {total}")
print(f"escrito: {OUT} ({OUT.stat().st_size} bytes)")

# sanity: nothing from the old identity should survive in the text layer
r = pypdf.PdfReader(OUT)
leftovers = []
for pi, page in enumerate(r.pages):
    t = page.extract_text() or ""
    for needle in (
        "RAP86X",
        "9BD1351872050373",
        "L30286202",
        "Particulares hasta 800kg",
        "EUR.33,00",
        "USD.36,96",
    ):
        if needle in t:
            leftovers.append((pi, needle))
print("restos del original:", leftovers if leftovers else "ninguno")
