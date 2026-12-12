import { describe, expect, it } from "vitest";

import { computeBalanceTotals, derivePatterns, latestTransactions, summarize } from "@/lib/finance/analytics";
import { ACCOUNTS, TRANSACTIONS } from "@/lib/finance/data";
import { answerQuestion } from "@/lib/finance/engine";
import { normalize, parseQuestion } from "@/lib/finance/intent";
import { formatOptionalUSD, formatUSD } from "@/lib/finance/money";
import { createLocalFinanceService, FinanceServiceError } from "@/lib/finance/service";
import type { Block, Reply } from "@/lib/finance/types";

const service = createLocalFinanceService();
const ask = (question: string) => answerQuestion(question, service);

function block<T extends Block["type"]>(reply: Reply, type: T): Extract<Block, { type: T }> {
  const found = reply.blocks.find((item) => item.type === type);
  if (!found) throw new Error(`Bloco ${type} ausente`);
  return found as Extract<Block, { type: T }>;
}

const allText = (reply: Reply) => JSON.stringify(reply);

describe("formato monetário", () => {
  it("formata centavos como US$ 110,00", () => {
    expect(formatUSD(11000)).toBe("US$ 110,00");
    expect(formatUSD(543000)).toBe("US$ 5.430,00");
    expect(formatUSD(1250)).toBe("US$ 12,50");
  });

  it("mostra Não informado para valor ausente", () => {
    expect(formatOptionalUSD(null)).toBe("Não informado");
  });
});

describe("totais de saldos", () => {
  it("mantém disponível 300 e dívida 5430 separados", () => {
    expect(computeBalanceTotals(ACCOUNTS)).toEqual({ availableCents: 30000, debtCents: 543000 });
  });

  it("responde saldos com totais e crédito disponível ausente", async () => {
    const reply = await ask("Consultar meus saldos");
    const balances = block(reply, "balances");
    expect(balances.totals).toEqual([
      { label: "Total disponível em contas", value: "US$ 300,00" },
      { label: "Total de dívida em cartões", value: "US$ 5.430,00" },
    ]);
    expect(balances.rows.map((row) => [row.name, row.current, row.available])).toEqual([
      ["Plaid Checking", "US$ 110,00", "US$ 100,00"],
      ["Plaid Saving", "US$ 210,00", "US$ 200,00"],
      ["Plaid Credit Card", "US$ 410,00", "Não informado"],
      ["Plaid Business Credit Card", "US$ 5.020,00", "US$ 4.980,00"],
    ]);
    expect(reply.meta?.endpoints).toEqual(["/accounts/get"]);
  });
});

describe("extrato e consumo", () => {
  it("só o dia 19 é pendente", () => {
    expect(TRANSACTIONS.filter((tx) => tx.pending).map((tx) => tx.date)).toEqual(["2026-09-19"]);
  });

  it("separa consumo, pendências, entradas e transferências", () => {
    const summary = summarize(TRANSACTIONS);
    expect(summary.count).toBe(12);
    expect(summary.consumption).toEqual({ cents: 17800, count: 8 });
    expect(summary.pending).toEqual({ cents: 1600, count: 1 });
    expect(summary.income).toEqual({ cents: 120000, count: 1 });
    expect(summary.transfers).toEqual({ outCents: 10000, inCents: 10000, count: 2 });
    expect(summary.byCategory).toEqual([
      { category: "alimentacao", cents: 8000, count: 4 },
      { category: "servicos", cents: 4900, count: 1 },
      { category: "transporte", cents: 2500, count: 2 },
      { category: "lazer", cents: 2400, count: 1 },
    ]);
  });

  it("lista as cinco últimas em ordem", async () => {
    expect(latestTransactions(TRANSACTIONS, 5).map((tx) => tx.description)).toEqual([
      "Padaria",
      "Mercado",
      "Uber",
      "Salário",
      "Cafeteria",
    ]);
    const reply = await ask("Ver minhas últimas transações");
    expect(block(reply, "transactions").rows).toHaveLength(5);
    expect(reply.meta).toMatchObject({
      endpoints: ["/transactions/get"],
      period: "31/08/2026 a 25/09/2026",
      count: "5 de 12 lançamentos",
    });
  });

  it("gasto com alimentação: 80 confirmados e 16 pendentes na amostra", async () => {
    const reply = await ask("Quanto gastei com alimentação?");
    const stats = block(reply, "stats").items;
    expect(stats[0]?.value).toBe("US$ 80,00");
    expect(stats[1]?.value).toBe("US$ 16,00");
    expect(reply.meta?.count).toBe("5 lançamentos");
  });

  it("gasto com alimentação em setembro: 60 confirmados", async () => {
    const reply = await ask("quanto gastei com alimentacao em setembro");
    expect(block(reply, "stats").items[0]?.value).toBe("US$ 60,00");
    expect(reply.meta?.period).toBe("01/09/2026 a 30/09/2026");
  });

  it("tolera acentos e maiúsculas", () => {
    expect(normalize("Alimentação?")).toBe("alimentacao");
    expect(parseQuestion("QUANTO GASTEI COM ALIMENTACAO").category).toBe("alimentacao");
    expect(parseQuestion("ultimas transacoes").intent).toBe("latest");
  });

  it("resumo traz gráfico e três padrões derivados", async () => {
    const reply = await ask("Resumir minhas movimentações");
    expect(block(reply, "chart").bars.map((bar) => bar.value)).toEqual([
      "US$ 80,00",
      "US$ 49,00",
      "US$ 25,00",
      "US$ 24,00",
    ]);
    const patterns = block(reply, "list").items;
    expect(patterns).toHaveLength(3);
    expect(patterns).toEqual(derivePatterns(TRANSACTIONS, ACCOUNTS));
    expect(patterns[0]).toContain("US$ 80,00 (44,9%");
    expect(patterns[1]).toContain("Software, US$ 49,00 em 17/09/2026");
    expect(patterns[2]).toContain("Plaid Checking, com US$ 82,00 (46,1%");
    expect(reply.meta?.count).toBe("12 lançamentos");
  });

  it("filtra extrato por conta e mês", async () => {
    const reply = await ask("Extrato de setembro da conta Checking");
    const rows = block(reply, "transactions").rows;
    expect(rows).toHaveLength(6);
    expect(rows.every((row) => row.account === "Plaid Checking")).toBe(true);
    const august = await ask("extrato de agosto");
    expect(block(august, "transactions").rows.map((row) => row.date)).toEqual(["31/08/2026"]);
  });

  it("filtra por intervalo de datas", async () => {
    const reply = await ask("transações de 16/09 a 18/09");
    expect(block(reply, "transactions").rows.map((row) => row.description)).toEqual([
      "Transferência",
      "Transferência",
      "Software",
      "Metrô",
    ]);
  });

  it("datas fora do intervalo retornam vazio", async () => {
    for (const question of ["extrato de janeiro", "transações em 2025", "quanto gastei em 01/10/2026"]) {
      const reply = await ask(question);
      expect(reply.kind).toBe("empty");
      expect(reply.meta?.count).toBe("0 lançamentos");
      expect(allText(reply)).not.toMatch(/US\$/);
    }
  });
});

describe("limites do assistente", () => {
  it("recusa operações de escrita", async () => {
    for (const question of ["Transferir 50 para a poupança", "Pague minha fatura", "fazer um pix"]) {
      expect((await ask(question)).kind).toBe("refusal");
    }
  });

  it("recusa intenções desconhecidas sem inventar valores", async () => {
    const reply = await ask("Qual a previsão do tempo?");
    expect(reply.kind).toBe("unknown");
    expect(allText(reply)).not.toMatch(/US\$/);
  });

  it("não processa mensagens com credenciais", async () => {
    expect((await ask("minha senha é 1234")).kind).toBe("refusal");
  });

  it("falha simulada lança erro e se recupera na nova tentativa", async () => {
    await expect(ask("simular erro")).rejects.toBeInstanceOf(FinanceServiceError);
    expect((await answerQuestion("simular erro", service, { attempt: 1 })).kind).toBe("answer");
  });
});
