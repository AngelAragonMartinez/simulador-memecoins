import json
import sys
from pathlib import Path

RAW = Path(sys.argv[1])      # raw_val
ORIG = Path(sys.argv[2])     # raw (para el precio de cierre original)
OUT = Path(sys.argv[3])

META = [
    dict(sym="BEAT", name="Heartbeat", pool="12y22NrWKkEM7evms59xr8VFcBoLu1aqspmtv77DQXv2",
         mint="3yEaii…d4pump", scale=1e8, reserveUsd=101580, fdvUsd=1144001, top10=21.82),
    dict(sym="JOB", name="DogWifJob", pool="HAUVBmNthCFmG9SRXMvZ1GAXNpU955hkPdSAsC2cx4C8",
         mint="9Pq7a…uypump", scale=1e8, reserveUsd=157916, fdvUsd=1842417, top10=11.44),
]
tokens, all_ts = [], []
for m in META:
    s = m["scale"]
    orig = [l.split(",") for l in (ORIG / (m["sym"] + ".txt")).read_text().split()]
    orig_last = max(orig, key=lambda r: int(r[0]))
    p_orig_last = int(orig_last[4]) / s
    rows = []
    for line in (RAW / (m["sym"] + ".txt")).read_text().split():
        ts, o, h, l, c, v = (int(x) for x in line.split(","))
        rows.append([1797000000 + ts, o / s, h / s, l / s, c / s, v])
    rows.sort(key=lambda r: r[0])
    assert len(rows) == 300
    for a, b in zip(rows, rows[1:]):
        assert b[0] - a[0] == 60
    for r in rows:
        assert r[3] <= min(r[1], r[4]) and r[2] >= max(r[1], r[4]), (m["sym"], r)
    all_ts += [r[0] for r in rows]
    t = dict(m)
    del t["scale"]
    # liquidez al final de este tramo, estimada con el mismo modelo de producto constante
    k = (rows[-1][4] / p_orig_last) ** 0.5
    t["reserveUsd"] = round(m["reserveUsd"] * k)
    t["fdvUsd"] = round(m["fdvUsd"] * rows[-1][4] / p_orig_last)
    t.update(mintRevoked=True, freezeRevoked=True, lpCanonical=True, candles=rows)
    tokens.append(t)
first, last = min(all_ts), max(all_ts)
data = dict(firstTs=first, step=60, minutes=(last - first) // 60 + 1, replayStart=60, tokens=tokens)
OUT.write_text(json.dumps(data, separators=(",", ":")))
print("ok", data["minutes"], first, last, [(t["sym"], t["reserveUsd"], t["fdvUsd"]) for t in tokens])
