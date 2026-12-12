"""FinPilot AI • MCP STDIO somente leitura, Python 3.11+, sem credenciais."""
import json
import sys
from collections import Counter
from datetime import date

# Valores em centavos de dólar. Os saldos são fotografias independentes.
ACCOUNTS = [
    dict(id="checking", name="Plaid Checking", balance=11000, available=10000),
    dict(id="saving", name="Plaid Saving", balance=21000, available=20000),
    dict(id="card", name="Plaid Credit Card", debt=41000, credit_available=None),
    dict(id="business", name="Plaid Business Credit Card", debt=502000, credit_available=498000),
]
ROWS = [
    ("2026-09-25", "checking", "Padaria", "alimentação", 1250),
    ("2026-09-24", "checking", "Mercado", "alimentação", 4250),
    ("2026-09-23", "card", "Uber", "transporte", 1800),
    ("2026-09-22", "checking", "Salário", "renda", -120000),
    ("2026-09-21", "card", "Cafeteria", "alimentação", 500),
    ("2026-09-20", "card", "Cinema", "lazer", 2400),
    ("2026-09-19", "checking", "Restaurante", "alimentação", 1600),
    ("2026-09-18", "checking", "Transferência", "transferência", 10000),
    ("2026-09-18", "saving", "Transferência", "transferência", -10000),
    ("2026-09-17", "business", "Software", "serviços", 4900),
    ("2026-09-16", "checking", "Metrô", "transporte", 700),
    ("2026-08-31", "checking", "Mercado", "alimentação", 2000),
]
FILTERS = {"account": {"type": "string", "enum": [a["id"] for a in ACCOUNTS]},
           "start": {"type": "string", "format": "date"},
           "end": {"type": "string", "format": "date"}}
TOOLS = [{"name": key, "description": desc + " Dados fictícios, centavos USD.",
          "inputSchema": {"type": "object", "additionalProperties": False,
                          "properties": {} if key == "contas" else FILTERS},
          "annotations": {"readOnlyHint": True}}
         for key, desc in [
             ("contas", "Saldos de depósito, dívidas e crédito separados."),
             ("extrato", "Valores positivos são saídas. Datas inclusivas."),
             ("resumo", "Consumo confirmado por categoria sem transferências.")]]


def query(name, args):
    tool = next((t for t in TOOLS if t["name"] == name), None)
    if not tool or not isinstance(args, dict) or args.keys() - tool["inputSchema"]["properties"].keys():
        raise ValueError("Ferramenta ou parâmetros inválidos")
    data = {"source": "Amostra fictícia local", "unit": "USD cents", "as_of": "2026-09-25"}
    if name == "contas":
        return dict(data, accounts=ACCOUNTS, available=sum(a.get("available", 0) for a in ACCOUNTS),
                    debt=sum(a.get("debt", 0) for a in ACCOUNTS))
    if "account" in args and args["account"] not in FILTERS["account"]["enum"]:
        raise ValueError("Conta desconhecida")
    lo, hi = [date.fromisoformat(args.get(k, default)).isoformat()
              for k, default in [("start", "0001-01-01"), ("end", "9999-12-31")]]
    if lo > hi:
        raise ValueError("Período inválido")
    records, totals, pending = [], Counter(), 0
    for day, account, label, category, amount in ROWS:
        if not lo <= day <= hi or account != args.get("account", account):
            continue
        waiting = day == "2026-09-19"
        records.append(dict(date=day, account=account, label=label, category=category,
                            amount=amount, pending=waiting))
        if waiting:
            pending += amount
        elif amount > 0 and category != "transferência":
            totals[category] += amount
    data.update(count=len(records), filters=args)
    if name == "extrato":
        return dict(data, transactions=records)
    return dict(data, consumption=sum(totals.values()), categories=dict(totals), pending=pending)


def serve():
    ready = False
    for raw in sys.stdin.buffer:
        reply = {"jsonrpc": "2.0", "id": None}
        try:
            req = json.loads(raw)
            if not isinstance(req, dict) or req.get("jsonrpc") != "2.0" or not isinstance(req.get("method"), str):
                raise ValueError
            method = req["method"]
            if "id" not in req:
                if method == "notifications/initialized":
                    ready = True
                continue
            reply["id"] = req["id"]
            if method == "initialize":
                ready = False
                result = {"protocolVersion": "2025-06-18", "capabilities": {"tools": {}},
                          "serverInfo": {"name": "finpilot-local", "version": "1.0.0"}}
            elif method == "ping":
                result = {}
            elif not ready:
                reply["error"] = {"code": -32002, "message": "Inicialize a sessão"}
            elif method == "tools/list":
                result = {"tools": TOOLS}
            elif method == "tools/call":
                params = req.get("params", {})
                value = query(params.get("name"), params.get("arguments", {}))
                result = {"content": [{"type": "text", "text": json.dumps(value, ensure_ascii=False)}]}
            else:
                reply["error"] = {"code": -32601, "message": "Método desconhecido"}
            if "error" not in reply:
                reply["result"] = result
        except json.JSONDecodeError:
            reply["error"] = {"code": -32700, "message": "JSON inválido"}
        except (TypeError, ValueError, AttributeError):
            reply["error"] = {"code": -32602, "message": "Confira a ferramenta, a conta e as datas"}
        print(json.dumps(reply), flush=True)


if __name__ == "__main__":
    serve()
