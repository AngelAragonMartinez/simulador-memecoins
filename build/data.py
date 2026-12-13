import json
import sys
from pathlib import Path

RAW = Path(sys.argv[1])
OUT = Path(sys.argv[2])
BASE = 1797160000

META = [
    dict(sym="BEAT", name="Heartbeat", pool="12y22NrWKkEM7evms59xr8VFcBoLu1aqspmtv77DQXv2",
         mint="3yEaii…d4pump", scale=1e8, reserveUsd=101580, fdvUsd=1144001, top10=21.82),
    dict(sym="JOB", name="DogWifJob", pool="HAUVBmNthCFmG9SRXMvZ1GAXNpU955hkPdSAsC2cx4C8",
         mint="9Pq7a…uypump", scale=1e8, reserveUsd=157916, fdvUsd=1842417, top10=11.44),
    dict(sym="BRUME", name="BRUME", pool="A98T6KbEJwYEdeQu9D5xr8nXraRRhR8PrivxSZiTssFm",
         mint="6rSz9…VHrZpump", scale=1e9, reserveUsd=26760, fdvUsd=152761, top10=32.14),
    dict(sym="FAUCAT", name="FAUCAT", pool="6uqhPBq53KRT2V4BTfTFg39SU8nw26ycEQrv9L7SB1cK",
         mint="AUNQ…DBEo", scale=1e9, reserveUsd=24549, fdvUsd=92738, top10=36.46),
]

tokens = []
all_ts = []
for m in META:
    rows = []
    for line in (RAW / (m["sym"] + ".txt")).read_text().split():
        ts, o, h, l, c, v = (int(x) for x in line.split(","))
        s = m["scale"]
        rows.append([BASE + ts, o / s, h / s, l / s, c / s, v])
    rows.sort(key=lambda r: r[0])
    assert len(rows) == 180
    for r in rows:
        assert r[3] <= min(r[1], r[4]) + 1e-12 and r[2] >= max(r[1], r[4]) - 1e-12, (m["sym"], r)
    all_ts += [r[0] for r in rows]
    t = dict(m)
    del t["scale"]
    t.update(mintRevoked=True, freezeRevoked=True, lpCanonical=True, candles=rows)
    tokens.append(t)

first, last = min(all_ts), max(all_ts)
data = dict(firstTs=first, step=60, minutes=(last - first) // 60 + 1, replayStart=60, tokens=tokens)
OUT.write_text(json.dumps(data, separators=(",", ":")))
print("ok", data["minutes"], first, last)
