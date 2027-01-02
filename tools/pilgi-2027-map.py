#!/usr/bin/env python3
"""산업안전산업기사 필기 2027년 4과목 개편 매핑 (pilgi/data.json).

2027.1.1~2029.12.31 큐넷 출제기준: 객관식 80문항(과목별 20문항), 2시간, 4과목
  1. 산업재해 예방 및 안전보건교육
  2. 인간공학 및 위험성 평가·관리
  3. 기계·기구 및 건설공사 안전관리   ← 2026년까지 3과목(기계·기구 및 설비)+5과목(건설공사) 통합
  4. 전기 및 화학설비 안전관리

매핑은 문제 하나하나를 새로 분류하지 않고, 문제에 이미 적힌 출제 당시 과목(subject)을
공식 개편 경로로 그대로 옮긴다(과목 단위 대응, 억지 분류 없음).
  - 2024~2026(현): 1·2·4과목은 이름 그대로, 3과목=기계 부분, 5과목=건설 부분 → 2027 3과목
  - 2016~2020(구): 2024년 개편으로 이름만 바뀐 1:1 대응
      산업안전관리론 → 산업재해 예방 및 안전보건교육
      인간공학 및 시스템안전공학 → 인간공학 및 위험성 평가·관리
      기계위험방지기술 → 기계·기구 및 설비 안전관리(기계 부분)
      전기 및 화학설비위험방지기술 → 전기 및 화학설비 안전관리
      건설안전기술 → 건설공사 안전관리(건설 부분)
  - 위 표에 없는 과목이 들어오면 s2027을 붙이지 않고 미분류로 센다.

각 문항에 붙는 필드(선택 필드 — 기존 subject·정답·해설·그림은 그대로):
  s2027 : 1~4 (2027 출제기준 과목 번호)
  p2027 : "기계" | "건설" (s2027=3 통합 과목 안의 갈래)
사용법: python3 tools/pilgi-2027-map.py            (data.json 갱신)
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "pilgi" / "data.json"

SUBJECTS_2027 = {
    "title": "2027년 1월 1일 개편 기준 (4과목 · 80문항 · 2시간)",
    "applies": "2027.01.01 ~ 2029.12.31 (큐넷 출제기준)",
    "method": "객관식 4지택일",
    "questions": 80,
    "perSubject": 20,
    "minutes": 120,
    "pass": "과목당 100점 만점, 매 과목 40점 이상, 전 과목 평균 60점 이상 (국가기술자격법 시행령 제20조②)",
    "source": [
        "큐넷 산업안전산업기사 종목 정보·출제기준(2027.1.1~2029.12.31): https://www.q-net.or.kr/crf005.do?gSite=Q&id=crf00503s02&jmCd=2381",
        "큐넷 공지 2026-10-08 '2027~2028년 연도별 국가기술자격시험 변경사항 안내': https://www.q-net.or.kr/man004.do?ARTL_SEQ=5278328&BOARD_ID=Q001&gSite=Q&id=man00402",
        "국가기술자격법 시행령 제20조(검정의 합격 결정 기준): https://www.law.go.kr/LSW/lsInfoR.do?efYd=20270101&lsiSeq=292753",
    ],
    "list": [
        {"no": 1, "name": "산업재해 예방 및 안전보건교육", "n": 20},
        {"no": 2, "name": "인간공학 및 위험성 평가·관리", "n": 20},
        {"no": 3, "name": "기계·기구 및 건설공사 안전관리", "n": 20, "parts": ["기계", "건설"]},
        {"no": 4, "name": "전기 및 화학설비 안전관리", "n": 20},
    ],
    "mapping": [
        {"from": "산업재해 예방 및 안전보건교육", "to": 1, "part": None, "basis": "2024~2026 1과목 → 2027 1과목 (이름·범위 그대로)"},
        {"from": "인간공학 및 위험성 평가·관리", "to": 2, "part": None, "basis": "2024~2026 2과목 → 2027 2과목 (이름·범위 그대로)"},
        {"from": "기계·기구 및 설비 안전관리", "to": 3, "part": "기계", "basis": "2024~2026 3과목 → 2027 3과목(기계·기구 및 건설공사 안전관리) 기계 부분"},
        {"from": "전기 및 화학설비 안전관리", "to": 4, "part": None, "basis": "2024~2026 4과목 → 2027 4과목 (이름·범위 그대로)"},
        {"from": "건설공사 안전관리", "to": 3, "part": "건설", "basis": "2024~2026 5과목 → 2027 3과목 건설 부분 (기계와 한 과목으로 통합)"},
        {"from": "산업안전관리론", "to": 1, "part": None, "basis": "2016~2020 → 2024년 개편: 산업재해 예방 및 안전보건교육 → 2027 1과목"},
        {"from": "인간공학 및 시스템안전공학", "to": 2, "part": None, "basis": "2016~2020 → 2024년 개편: 인간공학 및 위험성 평가·관리 → 2027 2과목"},
        {"from": "기계위험방지기술", "to": 3, "part": "기계", "basis": "2016~2020 → 2024년 개편: 기계·기구 및 설비 안전관리 → 2027 3과목 기계 부분"},
        {"from": "전기 및 화학설비위험방지기술", "to": 4, "part": None, "basis": "2016~2020 → 2024년 개편: 전기 및 화학설비 안전관리 → 2027 4과목"},
        {"from": "건설안전기술", "to": 3, "part": "건설", "basis": "2016~2020 → 2024년 개편: 건설공사 안전관리 → 2027 3과목 건설 부분"},
    ],
    "note": "기출 원문은 출제 당시 법령 기준이고, 과목 이름·번호만 2027년 1월 개편 기준으로 옮긴 매핑이다. 통합 3과목의 문제 구성 비율(기계:건설)은 출제기준에 명시된 바 없다.",
}

RULE = {m["from"]: (m["to"], m["part"]) for m in SUBJECTS_2027["mapping"]}


def main():
    d = json.loads(DATA.read_text(encoding="utf-8"))
    qs = d["questions"]
    counts = {str(x["no"]): 0 for x in SUBJECTS_2027["list"]}
    parts3 = {"기계": 0, "건설": 0}
    unclassified = 0
    unknown_subjects = {}
    for q in qs:
        hit = RULE.get(q.get("subject"))
        if not hit:
            q.pop("s2027", None)
            q.pop("p2027", None)
            unclassified += 1
            unknown_subjects[q.get("subject")] = unknown_subjects.get(q.get("subject"), 0) + 1
            continue
        no, part = hit
        q["s2027"] = no
        if part:
            q["p2027"] = part
            parts3[part] += 1
        else:
            q.pop("p2027", None)
        counts[str(no)] += 1

    meta = dict(SUBJECTS_2027)
    meta["counts"] = dict(counts, parts3=parts3, unclassified=unclassified)
    meta["rule"] = "매핑은 출제 당시 과목(subject)을 공식 개편 경로로 1:1 대응시킨 것. 표에 없는 과목은 미분류로 두고 s2027을 붙이지 않는다."

    out = {}
    for k in ["examMinutes", "subjects"]:
        out[k] = d[k]
    out["subjects2027"] = meta
    for k, v in d.items():
        if k not in out:
            out[k] = v

    DATA.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(json.dumps({"counts": counts, "parts3": parts3, "unclassified": unclassified, "unknown_subjects": unknown_subjects}, ensure_ascii=False))


if __name__ == "__main__":
    sys.exit(main())
