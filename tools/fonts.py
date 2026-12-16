"""제목 글꼴을 페이지에 나오는 글자만 받게 한다. (글꼴 약 1.3MB → 0.3MB)

문구를 바꾸면 다시 실행한다: python tools/fonts.py
build_products.py를 실행하면 끝에 자동으로 실행된다.
빠진 한글이 있으면 그 글자만 Pretendard로 보인다.
"""
import glob
import html
import os
import re
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = "https://fonts.googleapis.com/css2?family="
LATIN = "".join(chr(i) for i in range(33, 127)) + "°±·×–—‘’“”…"


def pages():
    return [os.path.join(ROOT, "index.html")] + sorted(glob.glob(os.path.join(ROOT, "products", "*.html")))


def run():
    texts = {}
    chars = set()
    for path in pages():
        with open(path, encoding="utf-8") as f:
            texts[path] = f.read()
        body = re.sub(r"<(script|style)[\s\S]*?</\1>|<!--[\s\S]*?-->", " ", texts[path])
        chars |= {c for c in html.unescape(re.sub(r"<[^>]+>", " ", body)) if "가" <= c <= "힣"}
    # 예약·문의 창의 제목은 js/booking.js에 있다
    with open(os.path.join(ROOT, "js", "booking.js"), encoding="utf-8") as f:
        chars |= {c for c in "".join(re.findall(r"'[^'\n]*'", f.read())) if "가" <= c <= "힣"}
    hangul = "".join(sorted(chars))

    def link(family, text):
        return f'<link rel="stylesheet" href="{API}{family}&display=swap&text={urllib.parse.quote(text, safe="")}">'

    new = {
        "Newsreader": link("Newsreader:ital,opsz,wght@0,6..72,300..600;1,6..72,500", LATIN),
        "Hahmlet": link("Hahmlet:wght@400..600", hangul),
    }
    for path, s in texts.items():
        for name, tag in new.items():
            s, n = re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/css2\?family=' + name + r'[^>]*>', lambda _: tag, s)
            assert n == 1, (path, name, n)
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            f.write(s)
    print("fonts: 한글", len(hangul), "자")


if __name__ == "__main__":
    run()
