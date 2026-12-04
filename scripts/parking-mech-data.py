"""기계식주차장 목록(docs/한국교통안전공단_전국 기계식주차장 설치 현황_*.csv) → src/server/external/parking-mech.json (지도 주차장 탭)

실행: python scripts/parking-mech-data.py   (표준 라이브러리만 씀)
CSV 를 새로 받으면 다시 실행해 JSON 을 커밋한다. 배포 코드가 아니다.
출처: 공공데이터포털 15088705 (한국교통안전공단, 2021-09 기준, 이용허락 제한 없음)

JSON = {"kinds": [종류 이름…], "rows": [[주소 키, "종류 번호,종류 번호"], …]}
주소 키는 도로명 · 지번 주소 둘 다 넣는다. 만드는 규칙은 src/lib/map/parking.ts 의 addressKey 와 같아야 한다.
"""
import csv
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = sorted((ROOT / 'docs').glob('한국교통안전공단_전국 기계식주차장 설치 현황_*.csv'))[-1]
OUT = ROOT / 'src' / 'server' / 'external' / 'parking-mech.json'
HEADER = ['건물명', '도로명주소', '지번주소', '종류', '대수', '최종검사일자', '검사결과', '관리인배치여부', '기타']


def address_key(a: str) -> str:
    """괄호 · '지하' 를 빼고 시도(첫 낱말)를 떼어 낸다: '서울특별시 강남구 강남대로 432 (역삼동)' → '강남구 강남대로 432'"""
    words = [w for w in re.sub(r'\(.*?\)', ' ', a).split() if w != '지하']
    return ' '.join(words[1:]) if len(words) > 2 else ''


rows = list(csv.reader(SRC.read_text(encoding='cp949').splitlines()))
if rows[0] != HEADER:
    raise ValueError(f'열 구성이 바뀜: {rows[0]}')

kinds: list[str] = []
by_key: dict[str, set[int]] = {}
for r in rows[1:]:
    kind = r[3].strip()
    if kind not in kinds:
        kinds.append(kind)
    for a in (r[1], r[2]):
        k = address_key(a)
        if k:
            by_key.setdefault(k, set()).add(kinds.index(kind))

out = {'kinds': kinds, 'rows': [[k, ','.join(map(str, sorted(v)))] for k, v in sorted(by_key.items())]}
OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(f'{SRC.name}: {len(rows) - 1}줄 → 주소 키 {len(by_key)}개 · 종류 {len(kinds)}가지 → {OUT.relative_to(ROOT)} {OUT.stat().st_size // 1024}KB')
