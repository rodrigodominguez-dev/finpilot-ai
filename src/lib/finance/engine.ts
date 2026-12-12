import {
  classify,
  computeBalanceTotals,
  derivePatterns,
  formatDateBR,
  latestTransactions,
  sortByDateDesc,
  summarize,
  type Summary,
} from "./analytics";
import {
  CATEGORY_LABELS,
  REFERENCE_DATE,
  SAMPLE_END,
  SAMPLE_START,
  type Account,
  type Transaction,
} from "./data";
import { parseQuestion, type ParsedQuestion, type Period } from "./intent";
import { formatOptionalUSD, formatUSD } from "./money";
import {
  DATA_SOURCE_LABEL,
  ENDPOINT_ACCOUNTS,
  ENDPOINT_TRANSACTIONS,
  FinanceServiceError,
  type FinanceService,
} from "./service";
import type { Block, Reply, ReplyMeta, TransactionRow } from "./types";

export const CAPABILITIES = [
  "Mostrar minhas contas",
  "Consultar meus saldos",
  "Ver minhas últimas transações",
  "Extrato de setembro da conta Checking",
  "Quanto gastei com alimentação?",
  "Resumir minhas movimentações",
];

const SAMPLE_RANGE = `${formatDateBR(SAMPLE_START)} a ${formatDateBR(SAMPLE_END)}`;

function periodLabel(period: Period): string {
  return period.start === period.end
    ? formatDateBR(period.start)
    : `${formatDateBR(period.start)} a ${formatDateBR(period.end)}`;
}

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

const entries = (count: number) => plural(count, "lançamento", "lançamentos");

function toRow(tx: Transaction, accounts: readonly Account[]): TransactionRow {
  return {
    id: tx.id,
    date: formatDateBR(tx.date),
    description: tx.description,
    account: accounts.find((account) => account.id === tx.accountId)?.name ?? tx.accountId,
    category: CATEGORY_LABELS[tx.category],
    amount: formatUSD(Math.abs(tx.amountCents)),
    direction: tx.amountCents < 0 ? "entrada" : "saida",
    pending: tx.pending,
  };
}

function transactionsMeta(period: Period, count: string): ReplyMeta {
  return {
    source: DATA_SOURCE_LABEL,
    endpoints: [ENDPOINT_TRANSACTIONS],
    period: periodLabel(period),
    count,
  };
}

function filterLabel(parsed: ParsedQuestion, accounts: readonly Account[]): string {
  const parts: string[] = [];
  if (parsed.accountId) {
    parts.push(`conta ${accounts.find((account) => account.id === parsed.accountId)?.name ?? ""}`);
  }
  if (parsed.category) parts.push(`categoria ${CATEGORY_LABELS[parsed.category]}`);
  if (parsed.pendingOnly) parts.push("somente pendentes");
  return parts.length > 0 ? ` (${parts.join(", ")})` : "";
}

function emptyReply(parsed: ParsedQuestion, accounts: readonly Account[]): Reply {
  return {
    kind: "empty",
    title: "Nenhum dado encontrado",
    blocks: [
      {
        type: "text",
        text: `Não há lançamentos em ${periodLabel(parsed.period)}${filterLabel(parsed, accounts)}.`,
      },
      {
        type: "note",
        text: `A amostra fictícia cobre apenas ${SAMPLE_RANGE}. Nenhum valor foi estimado.`,
      },
    ],
    meta: transactionsMeta(parsed.period, "0 lançamentos"),
  };
}

function summaryStats(summary: Summary): Block {
  const items: { label: string; value: string; hint?: string }[] = [
    {
      label: "Saídas confirmadas (consumo)",
      value: formatUSD(summary.consumption.cents),
      hint: entries(summary.consumption.count),
    },
    {
      label: "Saídas pendentes",
      value: formatUSD(summary.pending.cents),
      hint: `${entries(summary.pending.count)} · fora do consumo confirmado`,
    },
    {
      label: "Entradas",
      value: formatUSD(summary.income.cents),
      hint: entries(summary.income.count),
    },
    {
      label: "Transferências internas",
      value: `${formatUSD(summary.transfers.outCents)} saída · ${formatUSD(summary.transfers.inCents)} entrada`,
      hint: `${entries(summary.transfers.count)} · fora do consumo`,
    },
  ];
  return { type: "stats", items };
}

const PARTIAL_NOTE =
  "Extrato sintético e parcial: nenhum saldo é calculado a partir destes lançamentos. Valor positivo é saída; negativo é entrada.";

async function loadTransactions(parsed: ParsedQuestion, service: FinanceService) {
  const [accounts, all] = await Promise.all([
    service.getAccounts(),
    service.getTransactions({
      startDate: parsed.period.start,
      endDate: parsed.period.end,
      ...(parsed.accountId ? { accountIds: [parsed.accountId] } : {}),
    }),
  ]);
  return { accounts, transactions: sortByDateDesc(all) };
}

async function accountsReply(service: FinanceService): Promise<Reply> {
  const accounts = await service.getAccounts();
  return {
    kind: "answer",
    title: "Suas contas",
    blocks: [
      {
        type: "text",
        text: `Encontrei ${plural(accounts.length, "conta", "contas")} na amostra, todas em dólar americano (USD).`,
      },
      {
        type: "accounts",
        rows: accounts.map((account) => ({
          name: account.name,
          typeLabel: account.type === "depository" ? "Depósito" : "Crédito",
          subtypeLabel: account.subtypeLabel,
          currency: account.currency,
        })),
      },
    ],
    meta: {
      source: DATA_SOURCE_LABEL,
      endpoints: [ENDPOINT_ACCOUNTS],
      period: `Posição em ${formatDateBR(REFERENCE_DATE)}`,
      count: plural(accounts.length, "conta", "contas"),
    },
  };
}

async function balancesReply(parsed: ParsedQuestion, service: FinanceService): Promise<Reply> {
  const all = await service.getAccounts();
  const accounts = parsed.accountId ? all.filter((account) => account.id === parsed.accountId) : all;
  const totals = computeBalanceTotals(all);
  const blocks: Block[] = [
    {
      type: "balances",
      rows: accounts.map((account) => ({
        name: account.name,
        currentLabel: account.type === "depository" ? "Saldo" : "Dívida",
        current: formatUSD(account.currentCents),
        availableLabel: account.type === "depository" ? "Disponível" : "Crédito disponível",
        available: formatOptionalUSD(account.availableCents),
        missing: account.availableCents === null,
      })),
      totals: parsed.accountId
        ? []
        : [
            { label: "Total disponível em contas", value: formatUSD(totals.availableCents) },
            { label: "Total de dívida em cartões", value: formatUSD(totals.debtCents) },
          ],
    },
    {
      type: "note",
      text: "Os totais ficam separados e não são somados entre si. O crédito disponível dos cartões não entra no total disponível. Saldos vêm do cadastro de contas da amostra, nunca do extrato parcial.",
    },
  ];
  return {
    kind: "answer",
    title: "Seus saldos",
    blocks,
    meta: {
      source: DATA_SOURCE_LABEL,
      endpoints: [ENDPOINT_ACCOUNTS],
      period: `Posição em ${formatDateBR(REFERENCE_DATE)}`,
      count: plural(accounts.length, "conta", "contas"),
    },
  };
}

async function latestReply(parsed: ParsedQuestion, service: FinanceService): Promise<Reply> {
  const { accounts, transactions } = await loadTransactions(parsed, service);
  const latest = latestTransactions(transactions, 5);
  return {
    kind: "answer",
    title: "Últimas transações",
    blocks: [
      {
        type: "text",
        text: `Estas são as ${latest.length} transações mais recentes, da mais nova para a mais antiga.`,
      },
      { type: "transactions", rows: latest.map((tx) => toRow(tx, accounts)) },
      { type: "note", text: PARTIAL_NOTE },
    ],
    meta: transactionsMeta(parsed.period, `${latest.length} de ${entries(transactions.length)}`),
  };
}

async function statementReply(parsed: ParsedQuestion, service: FinanceService): Promise<Reply> {
  const { accounts, transactions } = await loadTransactions(parsed, service);
  const filtered = transactions.filter(
    (tx) =>
      (!parsed.category || tx.category === parsed.category) && (!parsed.pendingOnly || tx.pending),
  );
  if (filtered.length === 0) return emptyReply(parsed, accounts);
  return {
    kind: "answer",
    title: "Extrato",
    blocks: [
      {
        type: "text",
        text: `${entries(filtered.length)} em ${periodLabel(parsed.period)}${filterLabel(parsed, accounts)}.`,
      },
      { type: "transactions", rows: filtered.map((tx) => toRow(tx, accounts)) },
      summaryStats(summarize(filtered)),
      { type: "note", text: PARTIAL_NOTE },
    ],
    meta: transactionsMeta(parsed.period, entries(filtered.length)),
  };
}

async function spendingReply(parsed: ParsedQuestion, service: FinanceService): Promise<Reply> {
  const { accounts, transactions } = await loadTransactions(parsed, service);
  const scope = filterLabel({ ...parsed, category: null }, accounts);
  const period = periodLabel(parsed.period);

  if (parsed.category === null) {
    const summary = summarize(transactions);
    if (transactions.length === 0) return emptyReply(parsed, accounts);
    return {
      kind: "answer",
      title: "Gastos por categoria",
      blocks: [
        {
          type: "text",
          text: `Consumo confirmado de ${formatUSD(summary.consumption.cents)} em ${entries(summary.consumption.count)}, no período ${period}${scope}.`,
        },
        {
          type: "chart",
          title: "Consumo confirmado por categoria",
          bars: summary.byCategory.map((item) => ({
            label: CATEGORY_LABELS[item.category],
            value: formatUSD(item.cents),
            cents: item.cents,
          })),
        },
        summaryStats(summary),
        { type: "note", text: PARTIAL_NOTE },
      ],
      meta: transactionsMeta(parsed.period, entries(transactions.length)),
    };
  }

  const inCategory = transactions.filter((tx) => tx.category === parsed.category);
  if (inCategory.length === 0) return emptyReply(parsed, accounts);
  const label = CATEGORY_LABELS[parsed.category];
  const summary = summarize(inCategory);
  const rows = inCategory.map((tx) => toRow(tx, accounts));
  const meta = transactionsMeta(parsed.period, entries(inCategory.length));

  if (parsed.category === "renda") {
    return {
      kind: "answer",
      title: "Entradas de renda",
      blocks: [
        {
          type: "text",
          text: `Você recebeu ${formatUSD(summary.income.cents)} de renda em ${entries(summary.income.count)}, no período ${period}${scope}.`,
        },
        { type: "transactions", rows },
        { type: "note", text: PARTIAL_NOTE },
      ],
      meta,
    };
  }

  if (parsed.category === "transferencia") {
    return {
      kind: "answer",
      title: "Transferências internas",
      blocks: [
        {
          type: "text",
          text: `Transferências internas não contam como consumo. No período ${period}${scope}: ${formatUSD(summary.transfers.outCents)} de saída e ${formatUSD(summary.transfers.inCents)} de entrada, em ${entries(summary.transfers.count)}.`,
        },
        { type: "transactions", rows },
        { type: "note", text: PARTIAL_NOTE },
      ],
      meta,
    };
  }

  const stats: { label: string; value: string; hint?: string }[] = [
    {
      label: `${label} · confirmado`,
      value: formatUSD(summary.consumption.cents),
      hint: entries(summary.consumption.count),
    },
    {
      label: `${label} · pendente`,
      value: formatUSD(summary.pending.cents),
      hint: `${entries(summary.pending.count)} · não somado ao confirmado`,
    },
  ];
  return {
    kind: "answer",
    title: `Gasto com ${label.toLowerCase()}`,
    blocks: [
      {
        type: "text",
        text: `Você gastou ${formatUSD(summary.consumption.cents)} com ${label.toLowerCase()} em ${entries(summary.consumption.count)} ${summary.consumption.count === 1 ? "confirmado" : "confirmados"}, no período ${period}${scope}.`,
      },
      { type: "stats", items: stats },
      { type: "transactions", rows },
      { type: "note", text: PARTIAL_NOTE },
    ],
    meta,
  };
}

async function summaryReply(parsed: ParsedQuestion, service: FinanceService): Promise<Reply> {
  const { accounts, transactions } = await loadTransactions(parsed, service);
  if (transactions.length === 0) return emptyReply(parsed, accounts);
  const summary = summarize(transactions);
  const patterns = derivePatterns(transactions, accounts);
  const blocks: Block[] = [
    {
      type: "text",
      text: `Resumo de ${entries(summary.count)} em ${periodLabel(parsed.period)}${filterLabel(parsed, accounts)}.`,
    },
    summaryStats(summary),
  ];
  if (summary.byCategory.length > 0) {
    blocks.push({
      type: "chart",
      title: "Consumo confirmado por categoria",
      bars: summary.byCategory.map((item) => ({
        label: CATEGORY_LABELS[item.category],
        value: formatUSD(item.cents),
        cents: item.cents,
      })),
    });
  }
  if (patterns.length > 0) {
    blocks.push({ type: "list", title: "Padrões derivados dos dados", items: patterns });
  }
  blocks.push({ type: "note", text: PARTIAL_NOTE });
  return {
    kind: "answer",
    title: "Resumo das movimentações",
    blocks,
    meta: transactionsMeta(parsed.period, entries(summary.count)),
  };
}

export interface AnswerOptions {
  /** 0 na primeira tentativa; usado apenas pela falha simulada de demonstração. */
  attempt?: number;
}

/** Responde por regras locais. Nenhum modelo de IA ou MCP é chamado. */
export async function answerQuestion(
  question: string,
  service: FinanceService,
  options: AnswerOptions = {},
): Promise<Reply> {
  const parsed = parseQuestion(question);

  switch (parsed.intent) {
    case "sensitive":
      return {
        kind: "refusal",
        title: "Não envie dados sensíveis",
        blocks: [
          {
            type: "text",
            text: "Sua mensagem parecia conter senha, chave ou número de cartão, então ela não foi registrada no histórico. O FinPilot não pede nem guarda credenciais.",
          },
        ],
      };
    case "write":
      return {
        kind: "refusal",
        title: "Operação não permitida",
        blocks: [
          {
            type: "text",
            text: "Não posso fazer isso. O FinPilot é somente consulta nesta demonstração: nenhuma operação bancária real (transferência, pagamento, Pix ou alteração de conta) é executada.",
          },
          { type: "list", title: "Você pode consultar", items: CAPABILITIES },
        ],
      };
    case "simulate_error":
      if ((options.attempt ?? 0) === 0) {
        await service.getAccounts();
        throw new FinanceServiceError("Falha simulada para demonstração.");
      }
      return {
        kind: "answer",
        title: "Serviço local restabelecido",
        blocks: [
          {
            type: "text",
            text: "A falha era apenas simulada para demonstrar o tratamento de erro. Na nova tentativa o serviço local respondeu normalmente.",
          },
        ],
      };
    case "unknown":
      return {
        kind: "unknown",
        title: "Não entendi essa pergunta",
        blocks: [
          {
            type: "text",
            text: "Respondo apenas por regras locais sobre contas, saldos e transações da amostra, sem inventar valores.",
          },
          { type: "list", title: "Tente perguntar", items: CAPABILITIES },
        ],
      };
    default:
      break;
  }

  if (parsed.periodInvalid) {
    return {
      kind: "empty",
      title: "Data não reconhecida",
      blocks: [
        {
          type: "text",
          text: `Não consegui interpretar a data informada. Use, por exemplo, "setembro", "19/09/2026" ou "de 16/09 a 20/09". A amostra cobre ${SAMPLE_RANGE}.`,
        },
      ],
    };
  }

  switch (parsed.intent) {
    case "accounts":
      return accountsReply(service);
    case "balances":
      return balancesReply(parsed, service);
    case "latest":
      return latestReply(parsed, service);
    case "statement":
      return statementReply(parsed, service);
    case "spending":
      return spendingReply(parsed, service);
    default:
      return summaryReply(parsed, service);
  }
}

export { classify };
