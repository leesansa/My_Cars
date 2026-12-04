"""세차장 엑셀(docs/세차정보_*.xls) → src/server/external/car-washes.json (지도 세차장 탭)

실행: pip install xlrd  →  python scripts/wash-data.py
엑셀을 새로 받으면 다시 실행해 JSON 을 커밋한다. 배포 코드가 아니다.

JSON 한 줄 = [id(상세 페이지 uuid), 이름, 주소, 전화, 위도, 경도, 자동세차 요금, 손세차 요금, 셀프세차 요금] (요금이 없으면 null)
요금은 「업체별 비교 요금」 시트(종류 · 기준이 붙은 값)를 쓰고, 없으면 업체 시트의 기본요금을 세차 유형이 하나일 때만 그 종류로 넣는다.
"""
import json
import pathlib
import re

import xlrd

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = [ROOT / 'docs' / '세차정보_수도권.xls', ROOT / 'docs' / '세차정보_지방.xls']
OUT = ROOT / 'src' / 'server' / 'external' / 'car-washes.json'
KINDS = {'자동세차': 0, '손세차': 1, '셀프세차': 2}  # 개러지(시간 요금) 등은 비교하지 않는다
SHOP_HEADER = ['시도', '시군구', '업체명', '주소', '전화번호', '세차 유형', '기본요금(원)', '위도', '경도', '상세 페이지']
PRICE_HEADER = ['시도', '시군구', '업체명', '가격 비교 기준', '비교 요금(원)', '주소', '가격 정보 상태', '상세 페이지']


def shop_id(url: str) -> str:
    m = re.search(r'/detail/([0-9a-f-]+)', url)
    if not m:
        raise ValueError(f'상세 페이지 주소에서 id 를 못 찾음: {url}')
    return m.group(1)


def kind_of(text: str):
    return next((i for k, i in KINDS.items() if k in text), None)


shops: dict[str, list] = {}
typed: dict[str, list] = {}
for f in FILES:
    book = xlrd.open_workbook(f)
    for sh in book.sheets():
        header = sh.row_values(0)
        for r in range(1, sh.nrows):
            v = sh.row_values(r)
            if header == SHOP_HEADER:
                if v[7] == '' or v[8] == '':
                    continue
                sid = shop_id(v[9])
                prices = [None, None, None]
                kinds = [k.strip() for k in str(v[5]).split(',') if k.strip()]
                if v[6] != '' and len(kinds) == 1 and kind_of(kinds[0]) is not None:
                    prices[kind_of(kinds[0])] = int(v[6])
                shops[sid] = [sid, v[2].strip(), v[3].strip(), v[4].strip() or None, round(float(v[7]), 6), round(float(v[8]), 6), *prices]
            elif header == PRICE_HEADER:
                k = kind_of(v[3])
                if k is not None and v[4] != '':
                    typed.setdefault(shop_id(v[7]), [None, None, None])[k] = int(v[4])

matched = 0
for sid, prices in typed.items():
    if sid in shops:
        matched += 1
        for i, p in enumerate(prices):
            if p is not None:
                shops[sid][6 + i] = p

rows = sorted(shops.values(), key=lambda s: s[0])
OUT.write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
priced = sum(1 for s in rows if any(p is not None for p in s[6:]))
print(f'세차장 {len(rows)}곳 · 요금 있음 {priced}곳 (비교 요금 시트 {len(typed)}곳 중 {matched}곳 연결) → {OUT.relative_to(ROOT)} {OUT.stat().st_size // 1024}KB')
