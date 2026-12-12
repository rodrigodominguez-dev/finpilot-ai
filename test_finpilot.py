"""Testes ponta a ponta pelo transporte STDIO, sem rede."""
import json
import subprocess
import sys
from pathlib import Path

messages = [
    ("initialize", {"protocolVersion": "2025-06-18", "capabilities": {},
                    "clientInfo": {"name": "teste", "version": "1"}}),
    ("notifications/initialized", {}),
    ("tools/list", {}),
]
for name, args in [
    ("contas", {}), ("extrato", {}), ("resumo", {}),
    ("resumo", {"start": "2026-09-01", "end": "2026-09-25"}),
    ("resumo", {"account": "checking"}), ("resumo", {"start": "2027-01-01"}),
    ("resumo", {"account": "inexistente"}), ("pagar", {}),
    ("resumo", {"start": "2026-09-31"}), ("extrato", {"account": "saving"}),
]:
    messages.append(("tools/call", {"name": name, "arguments": args}))
lines = []
for i, (method, params) in enumerate(messages):
    request = dict(jsonrpc="2.0", method=method, params=params)
    if i != 1:
        request["id"] = i
    lines.append(json.dumps(request))

run = subprocess.run([sys.executable, str(Path(__file__).with_name("finpilot_mcp.py"))],
                     input="\n".join(lines)+"\n", text=True, capture_output=True,
                     encoding="utf-8", check=True, timeout=8)
responses = {r["id"]: r for r in map(json.loads, run.stdout.splitlines())}
assert set(responses) == set(range(len(messages))) - {1}
assert responses[0]["result"]["protocolVersion"] == "2025-06-18"
assert len(responses[2]["result"]["tools"]) == 3


def value(i):
    return json.loads(responses[i]["result"]["content"][0]["text"])


assert (value(3)["available"], value(3)["debt"]) == (30000, 543000)
assert len(value(4)["transactions"]) == 12
assert value(5)["consumption"] == 17800
assert value(5)["pending"] == 1600
assert value(6)["categories"]["alimentação"] == 6000
assert value(6)["consumption"] == 15800
assert value(7)["consumption"] == 8200
assert value(8)["count"] == 0
for i in (9, 10, 11):
    assert responses[i]["error"]["code"] == -32602
assert value(12)["transactions"][0]["amount"] == -10000
print("OK: inicialização, catálogo e 10 chamadas de ferramentas.")
print(json.dumps(value(5), ensure_ascii=False))
