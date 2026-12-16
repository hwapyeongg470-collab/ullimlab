# -*- coding: utf-8 -*-
"""상세페이지 4개(products/*.html)를 만든다.

문구는 copy_v2.md PART 2를 그대로 옮긴 것이다. 문구를 바꿀 때는
copy_v2.md를 먼저 고치고, 아래 PRODUCTS의 같은 줄을 맞춘 뒤 다시 실행한다.

    python tools/build_products.py
"""
import html
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SWATCH = {
    "charcoal": ("Charcoal", "#45454b"),
    "sand": ("Sand", "#c4b79e"),
    "orange": ("Orange", "#e9561f"),
    "white": ("White", "#e4e2dc"),
    "walnut": ("Walnut", "#5e3e28"),
    "black": ("Black", "#1f1f22"),
}

COMMON = {
    "hint": "끌어서 360도 돌려 봅니다.",
    "zoom_hint": "번호를 누르면 확대합니다.",
    "zoom_all": "전체 보기",
    "rot_left": "왼쪽으로 돌리기",
    "rot_right": "오른쪽으로 돌리기",
    "buy": "구매하기",
    "book": "쇼룸 청음 예약하기",
    "note": "30일 반품 · 1년 무상 A/S · 마포 쇼룸 청음 30분",
    "reviews_note": "아래 후기는 포트폴리오용 예시 후기입니다.",
    "others": "다른 제품 보기",
}

PRODUCTS = {
    "one": {
        "name": "ULLIM ONE",
        "seo_title": "ULLIM ONE · 자취방 블루투스 스피커 · 울림랩",
        "seo_desc": "지름 9.2cm로 42Hz까지 내는 블루투스 스피커. 볼륨 12로 6평 원룸을 채웁니다. 24시간 재생.",
        "title": "지름 9.2cm로<br>42Hz까지 냅니다.",
        "sub": "볼륨 12로 6평 원룸을 채우는 블루투스 스피커입니다.",
        "stats": [("9.2", "cm", False, "지름"), ("42", "Hz", False, "이 지름에서 내는 저음"), ("24", "시간", False, "한 번 충전으로 재생")],
        "scene": "원룸에서는 밤에 볼륨을 올리지 못합니다.",
        "answer": "ONE은 볼륨 12에서 6평을 채우도록 만들었습니다. 볼륨을 올리지 않고 방을 채웁니다.",
        "view_title": "세 가지 색으로 돌려 봅니다.",
        "colors": ["charcoal", "sand", "orange"],
        "structure": [
            ("시제품 412개", "첫 제품을 만들기까지 시제품 412개를 버렸습니다. ONE이 그 끝에 나온 제품입니다.", 52, 76, None),
            ("지름 9.2cm", "지름 9.2cm 안에 50mm 드라이버 1개와 패시브 라디에이터 2개를 넣었습니다. (예시)", 62, 48, "dim"),
            ("윗면 링", "누르면 재생하고 멈춥니다. 돌리면 볼륨을 바꿉니다. (예시)", 57, 20, (1.8, 50, 26)),
        ],
        "scenes": [
            ("원룸", "책상 위에 두고 6평을 채웁니다."),
            ("호텔 객실", "객실마다 한 대씩 둡니다. 체크아웃 때 앱에서 한 번에 끕니다."),
            ("선물", "집들이 선물로 보냅니다. 색은 세 가지 중에서 고릅니다."),
        ],
        "specs": [
            ("지름", "9.2cm"), ("높이", "14.2cm (예시)"), ("무게", "680g (예시)"), ("저음", "42Hz까지"),
            ("배터리", "24시간"), ("연결", "블루투스 5.3 (예시)"), ("방수", "IPX4 (예시)"),
            ("색상", "Charcoal, Sand, Orange"), ("A/S", "구매 후 1년 무상"),
        ],
        "connect": "블루투스로 휴대폰과 연결합니다. 울림랩 앱으로 여러 대를 함께 켜고 끕니다.",
        "box": "본체, USB-C 케이블, 설명서 (예시)",
        "reviews": [
            ("“오피스텔이라 늘 볼륨 10 아래로 들었어요. ONE은 같은 볼륨에서 방이 채워져요.”", "직장인 (예시 후기)"),
            ("“집들이 선물로 Sand를 보냈어요. 받은 친구가 Orange를 한 대 더 샀어요.”", "선물 구매 · 30대 (예시 후기)"),
        ],
        "price": "219,000원 (예시)",
    },
    "halo": {
        "name": "ULLIM HALO",
        "seo_title": "ULLIM HALO · 무드등 스피커 · 울림랩",
        "seo_desc": "조명과 소리를 한 기기에 넣은 무드등 스피커. 침대 옆 조명 자리, 카페 테이블에 둡니다.",
        "title": "조명 자리에<br>스피커를 둡니다.",
        "sub": "조명과 소리를 한 기기에 넣은 무드등 스피커입니다.",
        "stats": [("1", "대", False, "조명과 스피커를 한 기기에 넣었습니다"), ("1", "개", False, "앱 하나로 조명과 음악을 함께 켭니다"), ("12", "시간", True, "한 번 충전으로 재생")],
        "scene": "침대 옆에 조명과 스피커를 따로 두면 기기 두 대와 콘센트 두 개가 필요합니다.",
        "answer": "HALO는 한 대로 둘 다 합니다. 침대 옆 조명 자리에 놓습니다.",
        "view_title": "두 가지 색으로 돌려 봅니다.",
        "colors": ["charcoal", "white"],
        "structure": [
            ("윗부분", "조명입니다. 앱에서 켜고 끕니다.", 61, 26, (1.4, 50, 38)),
            ("아랫부분", "스피커입니다. 조명과 같은 앱에서 음악을 켭니다.", 60, 62, (1.35, 50, 55)),
            ("조명 밝기·색", "밝기 5단계, 색온도 2,700K~4,000K (예시)", 61, 41, (1.8, 50, 36)),
        ],
        "scenes": [
            ("침실", "침대 옆 조명 자리에 놓습니다."),
            ("카페", "테이블마다 한 대씩 놓고, 앱 하나로 조명과 음악을 함께 켭니다."),
            ("선물", "결혼·생일 선물로 보냅니다. 색은 두 가지 중에서 고릅니다."),
        ],
        "specs": [
            ("크기", "지름 11cm, 높이 17cm (예시)"), ("무게", "820g (예시)"), ("배터리", "12시간 (예시)"),
            ("연결", "블루투스 5.3 (예시)"), ("조명", "밝기 5단계, 2,700K~4,000K (예시)"),
            ("색상", "Charcoal, White"), ("A/S", "구매 후 1년 무상"),
        ],
        "connect": "블루투스로 휴대폰과 연결합니다. 매장에서는 여러 대를 앱 하나로 한 번에 켜고 끕니다.",
        "box": "본체, USB-C 케이블, 설명서 (예시)",
        "reviews": [
            ("“매장에 HALO를 놓고 조명과 음악을 한 앱에서 끄고 켭니다.”", "카페 대표 · 기업 납품 (예시 후기)"),
            ("“침대 옆 스탠드를 치우고 HALO 하나만 뒀어요.”", "신혼집 · 30대 (예시 후기)"),
        ],
        "price": "249,000원 (예시)",
    },
    "studio": {
        "name": "ULLIM STUDIO",
        "seo_title": "ULLIM STUDIO · 앰프 없이 쓰는 북쉘프 스피커 · 울림랩",
        "seo_desc": "앰프 내장 입문용 북쉘프 스피커. TV에 케이블 하나로 연결합니다. 마포 쇼룸 청음 30분.",
        "title": "케이블 하나로<br>TV에 연결합니다.",
        "sub": "앰프 없이 쓰는 북쉘프 스피커입니다.",
        "stats": [("0", "대", False, "따로 사는 앰프"), ("1", "개", False, "TV와 잇는 케이블"), ("30", "분", False, "마포 쇼룸에서 직접 들어 보는 시간")],
        "scene": "북쉘프 스피커는 앰프와 케이블을 따로 사야 해서 구매를 미룹니다.",
        "answer": "STUDIO는 앰프가 스피커 안에 들어 있습니다. TV에 케이블 하나를 꽂으면 끝납니다.",
        "view_title": "두 가지 마감으로 돌려 봅니다.",
        "colors": ["walnut", "black"],
        "structure": [
            ("위쪽 드라이버", "고음을 냅니다.", 61, 39, (1.8, 61.5, 40)),
            ("아래쪽 드라이버", "저음을 냅니다.", 61, 61, (1.7, 61.5, 59)),
            ("내장 앰프", "스피커 안에 넣었습니다. 따로 사지 않습니다.", 76, 50, (1.3, 66, 52)),
        ],
        "scenes": [
            ("거실", "TV 양옆에 한 대씩 두고 케이블 하나로 연결합니다."),
            ("책장", "책장 위에 두고 음악을 듣습니다."),
            ("브랜드 쇼룸", "매장 양쪽 벽에 설치해 매장 음악을 틉니다."),
        ],
        "specs": [
            ("크기", "한 대 15 × 25 × 20cm (예시)"), ("무게", "한 대 4.2kg (예시)"), ("앰프", "내장"),
            ("드라이버", "2개: 고음 25mm, 저음 102mm (예시)"), ("출력", "한 대 30W (예시)"),
            ("입력", "HDMI ARC, 광, 블루투스 5.3 (예시)"), ("판매 단위", "한 쌍 (예시)"),
            ("마감", "Walnut, Black"), ("A/S", "구매 후 1년 무상"),
        ],
        "connect": "TV에 HDMI 케이블 하나로 연결합니다. (예시)",
        "box": "스피커 2대, HDMI 케이블, 스피커 연결 케이블, 설명서 (예시)",
        "reviews": [
            ("“앰프를 따로 사야 하는 줄 알고 3년을 미뤘어요. TV에 케이블 하나 꽂고 끝났습니다.”", "30대 (예시 후기)"),
            ("“쇼룸에서 30분 들어 보고 Walnut으로 골랐어요.”", "오디오 입문 · 30대 (예시 후기)"),
        ],
        "price": "590,000원 · 한 쌍 (예시)",
    },
    "buds": {
        "name": "ULLIM BUDS",
        "seo_title": "ULLIM BUDS · 노이즈캔슬링 이어폰 · 울림랩",
        "seo_desc": "스피커의 드라이버 구조를 귀 안에 넣은 노이즈캔슬링 이어폰. 케이스 포함 32시간 재생.",
        "title": "지하철 40분을<br>음악으로 채웁니다.",
        "sub": "스피커의 드라이버 구조를 귀 안에 넣은 노이즈캔슬링 이어폰입니다.",
        "stats": [("32", "시간", False, "케이스 충전 포함 재생"), ("8", "시간", True, "이어폰 한 번 충전으로 재생"), ("35", "dB", True, "노이즈캔슬링으로 줄이는 소음")],
        "scene": "지하철 안에서는 볼륨을 올려야 음악이 들립니다.",
        "answer": "BUDS는 노이즈캔슬링으로 주변 소리를 줄입니다. 볼륨을 올리지 않고 듣습니다.",
        "view_title": "두 가지 색으로 돌려 봅니다.",
        "colors": ["charcoal", "sand"],
        "structure": [
            ("드라이버", "울림랩 스피커의 드라이버 구조를 귀 안에 넣었습니다.", 64, 67, (1.8, 66, 69)),
            ("노이즈캔슬링", "안팎 마이크로 주변 소리를 줄입니다. (예시)", 80, 73, (1.8, 73, 71)),
            ("케이스", "이어폰을 넣으면 충전합니다. 케이스까지 32시간 재생합니다.", 58, 30, (1.4, 50, 38)),
        ],
        "scenes": [
            ("지하철", "출퇴근 40분 동안 주변 소리를 줄이고 듣습니다."),
            ("사무실", "통화할 때도 주변 소리를 줄입니다. (예시)"),
            ("선물", "생일 선물로 보냅니다. 색은 두 가지 중에서 고릅니다."),
        ],
        "specs": [
            ("배터리", "케이스 포함 32시간"), ("이어폰 단독 재생", "8시간 (예시)"), ("노이즈캔슬링", "최대 35dB (예시)"),
            ("연결", "블루투스 5.3 (예시)"), ("방수", "IPX4 (예시)"), ("무게", "한쪽 5g (예시)"),
            ("색상", "Charcoal, Sand"), ("A/S", "구매 후 1년 무상"),
        ],
        "connect": "케이스를 열면 휴대폰과 자동으로 연결합니다. (예시)",
        "box": "이어폰, 충전 케이스, USB-C 케이블, 이어팁 3쌍, 설명서 (예시)",
        "reviews": [
            ("“지하철에서 볼륨을 절반으로 줄였어요.”", "출퇴근 직장인 (예시 후기)"),
            ("“집에서는 ONE, 밖에서는 BUDS로 같은 음악을 들어요.”", "20대 (예시 후기)"),
        ],
        "price": "189,000원 (예시)",
    },
}

ORDER = ["one", "halo", "studio", "buds"]
CURRENT = ' aria-current="page"'
EX_SPAN = '<span class="ex">(예시)</span>'
ICON_ARROW = '<svg class="icon"><use href="#i-arrow"/></svg>'


def ex(text):
    """'(예시)'를 작은 회색 표시로 바꾼다. '(예시 후기)'는 그대로 둔다."""
    t = html.escape(text, quote=False).replace("&lt;br&gt;", "<br>")
    return re.sub(r"\s?\(예시\)", ' <span class="ex">(예시)</span>', t)


def img(key, color, w=1600):
    return f"../제품이미지/webp/ullim_{key}_{color}-{w}.webp"


def srcset(key, color, sizes):
    """WebP 960/1600 두 크기. 화면 폭에 맞는 파일을 브라우저가 고른다."""
    return (f'src="{img(key, color)}" srcset="{img(key, color, 960)} 960w, {img(key, color)} 1600w" '
            f'sizes="{sizes}"')


# 6. 이렇게 씁니다: 장소 사진이 있는 장면 → (파일, 좁은 화면에서 제품이 가운데 오는 가로 위치 %)
# 사진은 tools/places.js로 만든다. 여기에 없는 장면은 제품 사진을 쓴다.
PLACE = {
    ("one", "원룸"): ("one_room", 85), ("one", "호텔 객실"): ("one_hotel", 79),
    ("halo", "침실"): ("halo_bedroom", 79), ("halo", "카페"): ("halo_cafe", 94),
    ("studio", "거실"): ("studio_living", 100), ("studio", "브랜드 쇼룸"): ("studio_shop", 100),
    ("studio", "책장"): ("studio_shelf", 100), ("buds", "지하철"): ("buds_subway", 73), ("buds", "사무실"): ("buds_office", 93),
}
DIM = '\n          <i class="anno__dim"></i>'   # 지름을 재는 선 (ONE)
HALF = "(min-width: 769px) 55vw, 100vw"


# 3. 고민 → 답 화면의 그림. 제품이 하는 일을 보여 준다 (움직임은 js/flow.js)
ART = {
    "one": '<div class="rings">' + '<i class="ring"></i>' * 7 + "</div>{img}",      # 소리가 방 끝까지 퍼진다
    "halo": '<div class="glow"></div>{img}',                                        # 조명이 켜진다
    "studio": '<div class="half half--l">{img}</div><div class="half half--r">{img}</div><i class="cable"></i>',  # 케이블 하나가 두 대를 잇는다
    "buds": "<canvas></canvas>{img}",                                               # 주변 소리가 가라앉는다
}


def zoom(z):
    """구조 번호를 눌렀을 때: None = 전체 사진 그대로, "dim" = 폭을 재는 선, (배율, 가운데로 올 x%, y%) = 확대."""
    if z is None:
        return ""
    if z == "dim":
        return " data-dim"
    return f' data-z="{z[0]}" data-fx="{z[1]}" data-fy="{z[2]}"'


def swatches(key, p, group):
    out = []
    for i, c in enumerate(p["colors"]):
        name, hexv = SWATCH[c]
        out.append(
            f'<button class="swatch" type="button" data-color="{c}" data-name="{name}" '
            f'aria-pressed="{"true" if i == 0 else "false"}" aria-label="{name}">'
            f'<span style="background:{hexv}"></span></button>'
        )
    first = SWATCH[p["colors"][0]][0]
    return (f'<div class="color-pick"><div class="swatches" role="group" aria-label="색상">{"".join(out)}</div>'
            f'<span class="color-name" data-color-name aria-live="polite">{first}</span></div>')


def page(key):
    p = PRODUCTS[key]
    c0 = p["colors"][0]
    nav = "\n".join(
        f'      <a href="{k}.html"{CURRENT if k == key else ""}>{PRODUCTS[k]["name"]}</a>' for k in ORDER
    )
    menu = "\n".join(f'    <li><a href="{k}.html">{PRODUCTS[k]["name"]}</a></li>' for k in ORDER)
    stats = "\n".join(
        f'        <li class="stat reveal"><p class="stat__num">{n}<span class="stat__unit">{u}</span>'
        f'{EX_SPAN if e else ""}</p><p class="stat__desc">{ex(d)}</p></li>'
        for n, u, e, d in p["stats"]
    )
    # 5. 구조: 사진 위 점 → 라벨. 위에서 아래 순서로 번호를 매긴다.
    parts = sorted(p["structure"], key=lambda t: t[3])
    points = "\n".join(
        f'          <span class="anno__pt" data-pick="{i}" style="--x:{x}%;--y:{y}%"><i>{i}</i></span>'
        for i, (_, _, x, y, _) in enumerate(parts, 1)
    )
    labels = "\n".join(
        f'          <li><span class="anno__no" aria-hidden="true">{i}</span><div><h3 class="h3"><button class="anno__btn" type="button" aria-pressed="false" data-pick="{i}"{zoom(z)}>{ex(a)}</button></h3><p>{ex(b)}</p></div></li>'
        for i, (a, b, _, _, z) in enumerate(parts, 1)
    )
    # 6. 이렇게 씁니다: 이름을 앞에 둔 큰 문장
    n = len(p["colors"])

    def pics(i):
        """문장에 맞는 사진. 선물(색을 고르는 문장)은 모든 색, 나머지는 차례로 한 색씩."""
        place = PLACE.get((key, p["scenes"][i][0]))
        if place:
            f, x = place
            u = f"../제품이미지/webp/place_{f}"
            return (f'<div class="pan__pic pan__pic--place" style="--fx:{x}%{"; --fade:88%" if f == "buds_office" else ""}" aria-hidden="true"><img src="{u}-1600.webp" srcset="{u}-960.webp 960w, {u}-1600.webp 1600w" '
                    f'sizes="(min-aspect-ratio: 4/3) 112vw, 130svh" alt="" width="1600" height="900" loading="lazy" decoding="async"></div>')
        cs = p["colors"] if p["scenes"][i][0] == "선물" else [p["colors"][i % n]]
        size = "(min-width: 769px) 60vw, 100vw" if len(cs) == 1 else "(min-width: 769px) 30vw, 60vw"
        return f'<div class="pan__pic" data-n="{len(cs)}" aria-hidden="true">' + "".join(
            f'<img {srcset(key, c, size)} alt="" width="1600" height="1200" loading="lazy" decoding="async">' for c in cs) + "</div>"

    scenes = "\n".join(
        f'        <li class="pan{" pan--place" if (key, a) in PLACE else ""}">{pics(i)}<p class="pan__txt"><strong>{ex(a)}</strong> <span>{ex(b)}</span></p></li>'
        for i, (a, b) in enumerate(p["scenes"])
    )
    art = ART[key].format(img=f'<img {srcset(key, c0, "(min-width: 769px) 80vw, 130vw")} alt="" width="1600" height="1200" loading="lazy" decoding="async">')
    specs = "\n".join(f'        <div><dt>{ex(a)}</dt><dd>{ex(b)}</dd></div>' for a, b in p["specs"])
    reviews = "\n".join(
        f'        <figure class="review"><blockquote>{ex(q)}</blockquote><figcaption class="small">{ex(w)}</figcaption></figure>'
        for q, w in p["reviews"]
    )
    others = "\n".join(
        f'        <li><a href="{k}.html"><span class="others__pic"><img {srcset(k, PRODUCTS[k]["colors"][0], "(min-width: 769px) 33vw, 40vw")} alt="" width="1600" height="1200" loading="lazy" decoding="async"></span>'
        f'<span class="others__txt"><span class="others__name">{PRODUCTS[k]["name"]}{ICON_ARROW}</span><span class="others__price small">{ex(PRODUCTS[k]["price"])}</span></span></a></li>'
        for k in ORDER if k != key
    )
    alt = f'{p["name"]} {SWATCH[c0][0]}'

    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{p["seo_title"]}</title>
  <meta name="description" content="{p["seo_desc"]}">
  <meta name="theme-color" content="#121214">
  <link rel="canonical" href="https://hwapyeongg470-collab.github.io/ullimlab/products/{key}.html">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="ULLIM LAB">
  <meta property="og:locale" content="ko_KR">
  <meta property="og:title" content="{p["seo_title"]}">
  <meta property="og:description" content="{p["seo_desc"]}">
  <meta property="og:url" content="https://hwapyeongg470-collab.github.io/ullimlab/products/{key}.html">
  <meta property="og:image" content="https://hwapyeongg470-collab.github.io/ullimlab/%EC%A0%9C%ED%92%88%EC%9D%B4%EB%AF%B8%EC%A7%80/og/{key}.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="../로고/web/symbol.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,200..800;1,6..72,200..800&display=swap">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@100..900&display=swap">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
  <link rel="stylesheet" href="../css/style.css">
  <link rel="preload" as="image" fetchpriority="high" href="{img(key, c0)}" imagesrcset="{img(key, c0, 960)} 960w, {img(key, c0)} 1600w" imagesizes="{HALF}">
  <script>document.documentElement.classList.add('js');if(matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 540px)').matches)document.documentElement.classList.add('flow');addEventListener('pagereveal',function(e){{var v=e.viewTransition,c=document.documentElement.classList;if(!v)return;c.add('is-vt','vt-in');var f=function(){{c.remove('vt-in')}};v.finished.then(f,f)}});</script>
  <link rel="expect" href="#hero" blocking="render">
</head>
<!-- 이 파일은 tools/build_products.py로 만든다. 직접 고치지 말고 스크립트를 고친 뒤 다시 실행한다. -->
<body data-product="{key}" data-color="{c0}">

<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-arrow" viewBox="0 0 20 20"><path d="M3 10h13M11 5l5 5-5 5"/></symbol>
  <symbol id="i-menu" viewBox="0 0 20 20"><path d="M2 6h16M2 14h16"/></symbol>
  <symbol id="i-close" viewBox="0 0 20 20"><path d="M4 4l12 12M16 4L4 16"/></symbol>
</svg>

<a class="skip" href="#main">본문으로 건너뛰기</a>

<header class="header" id="header">
  <div class="wrap">
    <a class="logo" href="../index.html" aria-label="ULLIM LAB 홈"></a>
    <nav class="nav" aria-label="제품">
{nav}
    </nav>
    <button class="header__cta" type="button" data-notice="book">{COMMON["book"]}</button>
    <button class="menu-btn" type="button" aria-label="메뉴 열기" aria-expanded="false" aria-controls="menu" data-menu-open>
      <svg class="icon"><use href="#i-menu"/></svg>
    </button>
  </div>
</header>

<div class="menu" id="menu" aria-hidden="true">
  <div class="menu__top">
    <a class="logo" href="../index.html" aria-label="ULLIM LAB 홈"></a>
    <button class="menu-btn" type="button" aria-label="메뉴 닫기" data-menu-close>
      <svg class="icon"><use href="#i-close"/></svg>
    </button>
  </div>
  <ul class="menu__list">
{menu}
  </ul>
  <div class="menu__cta">
    <button class="btn btn--primary" type="button" data-notice="book">{COMMON["book"]}</button>
  </div>
</div>

<main id="main" tabindex="-1">

  <!-- 1. Hero : 버튼 없음 -->
  <section class="p-hero" id="hero">
    <div class="p-hero__stage">
      <img {srcset(key, c0, HALF)} data-color-img alt="{alt}" width="1600" height="1200" fetchpriority="high">
    </div>
    <div class="p-hero__text">
      <p class="p-hero__name">{p["name"]}</p>
      <h1 class="p-hero__title">{ex(p["title"])}</h1>
      <p class="p-hero__sub">{ex(p["sub"])}</p>
    </div>
  </section>

  <!-- 2. 숫자 -->
  <section class="section nums" aria-label="숫자">
    <div class="wrap">
      <ul class="stats stats--lead">
{stats}
      </ul>
    </div>
  </section>

  <!-- 3. 고민 -->
  <section class="sig" data-sig="{key}" aria-label="고민">
    <div class="sig__pin">
      <div class="sig__art" aria-hidden="true">{art}</div>
      <div class="wrap sig__text">
        <p class="worry__scene" data-fill>{ex(p["scene"])}</p>
        <p class="worry__answer" data-answer>{ex(p["answer"])}</p>
      </div>
    </div>
  </section>

  <!-- 4. 360도 / 색상 : 모든 화면에서 3D. 못 띄우면 사진 -->
  <section class="section view" id="view" aria-labelledby="view-title">
    <div class="wrap">
      <h2 class="h2 reveal" id="view-title">{ex(p["view_title"])}</h2>
      <div class="viewer" data-viewer>
        <img class="viewer__img" {srcset(key, c0, "100vw")} data-color-img alt="{alt}" width="1600" height="1200" loading="lazy" decoding="async">
        <canvas class="viewer__canvas" tabindex="0" aria-label="{p["name"]} 360도" aria-describedby="view-hint"></canvas>
      </div>
      <div class="viewer-bar">
        <div class="viewer-hint">
          <p class="small" id="view-hint">{COMMON["hint"]}</p>
          <div class="viewer-rot" data-rotate hidden>
            <button class="viewer-rot__btn" type="button" data-rotate-dir="-1" aria-label="{COMMON["rot_left"]}" title="{COMMON["rot_left"]}"><svg class="icon" style="transform:scaleX(-1)"><use href="#i-arrow"/></svg></button>
            <button class="viewer-rot__btn" type="button" data-rotate-dir="1" aria-label="{COMMON["rot_right"]}" title="{COMMON["rot_right"]}"><svg class="icon"><use href="#i-arrow"/></svg></button>
          </div>
        </div>
        {swatches(key, p, "view")}
      </div>
    </div>
  </section>

  <!-- 5. 구조 : 홈 Inside와 같은 점·선 라벨 -->
  <section class="section" aria-labelledby="s-structure">
    <div class="wrap">
      <div class="section-head reveal"><h2 class="h2" id="s-structure">구조</h2></div>
      <figure class="anno reveal" data-anno>
        <div class="anno__stage">
          <div class="anno__media">
            <div class="anno__img"><div class="anno__zoom"><img {srcset(key, c0, "(min-width: 1000px) 90vw, 180vw")} data-color-img alt="{alt}" width="1600" height="1200" loading="lazy" decoding="async"></div></div>
            <div class="anno__pts anno__zoom" aria-hidden="true">
{points}{DIM if any(t[4] == "dim" for t in parts) else ""}
            </div>
          </div>
          <div class="anno__bar"><p class="small" data-zoom-hint>{COMMON["zoom_hint"]}</p><button class="anno__all" type="button" data-zoom-all hidden>{COMMON["zoom_all"]}</button></div>
        </div>
        <ol class="anno__list">
{labels}
        </ol>
        <svg class="anno__lines" aria-hidden="true"></svg>
      </figure>
    </div>
  </section>

  <!-- 6. 이렇게 씁니다 -->
  <section class="pans" aria-labelledby="s-scene">
    <div class="pans__pin">
      <div class="wrap pans__head"><h2 class="h2" id="s-scene">이렇게 씁니다</h2></div>
      <ul class="pans__track" data-track>
{scenes}
      </ul>
    </div>
  </section>

  <!-- 7. 스펙 -->
  <section class="section paper paper--in" id="specs" data-nolag aria-labelledby="s-spec">
    <div class="wrap split">
      <div class="section-head reveal"><h2 class="h2" id="s-spec">스펙</h2></div>
      <dl class="specs">
{specs}
      </dl>
    </div>
  </section>

  <!-- 8. 연결·구성품 -->
  <section class="section section--follow paper" aria-labelledby="s-box">
    <div class="wrap split">
      <div class="section-head reveal"><h2 class="h2" id="s-box">연결·구성품</h2></div>
      <div class="facts">
        <div><h3 class="h3">연결</h3><p>{ex(p["connect"])}</p></div>
        <div><h3 class="h3">구성품</h3><p>{ex(p["box"])}</p></div>
      </div>
    </div>
  </section>

  <!-- 9. 후기 -->
  <section class="section talk" aria-labelledby="s-review">
    <div class="wrap">
      <div class="section-head reveal">
        <h2 class="h2" id="s-review">후기</h2>
        <p class="reviews-note small">{COMMON["reviews_note"]}</p>
      </div>
      <div class="reviews reviews--lead">
{reviews}
      </div>
    </div>
  </section>

  <!-- 10. 구매 -->
  <section class="section" id="buy" data-nolag aria-labelledby="s-buy">
    <div class="wrap">
      <h2 class="sr-only" id="s-buy">구매</h2>
      <div class="buy">
        <div class="buy__media" data-unveil><img {srcset(key, c0, HALF)} data-color-img alt="{alt}" width="1600" height="1200" loading="lazy" decoding="async"></div>
        <div class="buy__info">
          <p class="buy__name">{p["name"]}</p>
          <p class="buy__price">{ex(p["price"])}</p>
          {swatches(key, p, "buy")}
          <div class="buy__btns">
            <button class="btn btn--primary" type="button" data-notice="buy">{COMMON["buy"]}</button>
            <button class="btn btn--ghost" type="button" data-notice="book">{COMMON["book"]}</button>
          </div>
          <p class="buy__note small">{COMMON["note"]}</p>
        </div>
      </div>
    </div>
  </section>

  <!-- 다른 제품 -->
  <section class="section" aria-labelledby="s-others">
    <div class="wrap">
      <div class="section-head"><h2 class="h2" id="s-others">{COMMON["others"]}</h2></div>
      <ul class="others">
{others}
      </ul>
    </div>
  </section>

</main>

<aside class="buybar" aria-label="구매 바로가기" data-buybar>
  <div class="buybar__in">
    <p class="buybar__txt"><span class="buybar__name">{p["name"]}</span><span class="buybar__price">{ex(p["price"])}</span></p>
    <button class="btn btn--primary" type="button" data-notice="buy">{COMMON["buy"]}</button>
  </div>
</aside>

<footer class="footer">
  <div class="wrap">
    <span class="logo" role="img" aria-label="ULLIM LAB"></span>
    <nav class="footer__nav" aria-label="바닥글">
      <ul>
        <li><a href="one.html">ULLIM ONE</a></li>
        <li><a href="halo.html">ULLIM HALO</a></li>
        <li><a href="studio.html">ULLIM STUDIO</a></li>
        <li><a href="buds.html">ULLIM BUDS</a></li>
      </ul>
      <ul>
        <li><a href="../index.html#cases">울림랩을 둔 공간</a></li>
        <li><a href="../index.html#process">문의부터 설치까지 4단계</a></li>
        <li><a href="../index.html#faq">문의 전에 많이 묻는 질문</a></li>
        <li><button type="button" data-notice="book">{COMMON["book"]}</button></li>
      </ul>
    </nav>
    <p class="small">울림랩 ULLIM LAB · 서울 마포구 · 이 사이트는 웹사이트 제작 포트폴리오를 위한 가상 브랜드입니다.</p>
    <p class="small footer__by">기획·제작: <a href="https://www.instagram.com/danmyeon.studio/" target="_blank" rel="noopener">단면 스튜디오<span class="sr-only"> (새 창)</span></a></p>
  </div>
</footer>

<dialog class="notice" id="notice" closedby="any" aria-labelledby="notice-text">
  <button class="notice__close" type="button" aria-label="닫기" data-notice-close>
    <svg class="icon"><use href="#i-close"/></svg>
  </button>
  <p id="notice-text">포트폴리오용 가상 브랜드입니다.</p>
  <p class="sub small" id="notice-sub" hidden>실제 결제는 진행되지 않습니다.</p>
</dialog>

<script src="../js/booking.js"></script>
<script src="../js/main.js"></script>
<script src="../js/models.js"></script>
<script src="../js/viewer.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js" integrity="sha384-HOvlOYPIs/zjoIkWUGXkVmXsjr8GuZLV+Q+rcPwmJOVZVpvTSXQChiN4t9Euv9Vc" crossorigin="anonymous"></script>
<script defer src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js" integrity="sha384-P8VzCVnT9NBUkMrpcIZrJbA7EBjJvh/fJS6PmP+4nLIM284DtsImIv8D0fFjIkeh" crossorigin="anonymous"></script>
<script defer src="../js/flow.js"></script>
</body>
</html>
'''


if __name__ == "__main__":
    os.makedirs(os.path.join(ROOT, "products"), exist_ok=True)
    for k in ORDER:
        path = os.path.join(ROOT, "products", f"{k}.html")
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            f.write(page(k))
        print("wrote", os.path.relpath(path, ROOT))
    import fonts   # 제목 글꼴을 쓰는 글자만 받게 다시 맞춘다
    fonts.run()
