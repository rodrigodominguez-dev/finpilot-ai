import { CATEGORY_LABELS, type Account, type CategoryId, type Transaction } from "./data";
import { formatUSD } from "./money";

export interface BalanceTotals {
  /** Soma do disponível das contas de depósito (não inclui crédito disponível). */
  availableCents: number;
  /** Soma da dívida atual dos cartões de crédito. */
  debtCents: number;
}

export function computeBalanceTotals(accounts: readonly Account[]): BalanceTotals {
  let availableCents = 0;
  let debtCents = 0;
  for (const account of accounts) {
    if (account.type === "depository") availableCents += account.availableCents ?? 0;
    else debtCents += account.currentCents;
  }
  return { availableCents, debtCents };
}

export type TransactionKind = "pendente" | "transferencia" | "entrada" | "consumo";

/** Pendências ficam separadas; transferências internas ficam fora do consumo. */
export function classify(tx: Transaction): TransactionKind {
  if (tx.pending) return "pendente";
  if (tx.category === "transferencia") return "transferencia";
  return tx.amountCents < 0 ? "entrada" : "consumo";
}

export interface Group {
  cents: number;
  count: number;
}

export interface CategoryTotal extends Group {
  category: CategoryId;
}

export interface Summary {
  count: number;
  consumption: Group;
  pending: Group;
  income: Group;
  transfers: { outCents: number; inCents: number; count: number };
  byCategory: CategoryTotal[];
}

export function summarize(transactions: readonly Transaction[]): Summary {
  const summary: Summary = {
    count: transactions.length,
    consumption: { cents: 0, count: 0 },
    pending: { cents: 0, count: 0 },
    income: { cents: 0, count: 0 },
    transfers: { outCents: 0, inCents: 0, count: 0 },
    byCategory: [],
  };
  const categories = new Map<CategoryId, Group>();
  for (const tx of transactions) {
    const kind = classify(tx);
    if (kind === "pendente") {
      summary.pending.cents += tx.amountCents;
      summary.pending.count += 1;
    } else if (kind === "transferencia") {
      if (tx.amountCents >= 0) summary.transfers.outCents += tx.amountCents;
      else summary.transfers.inCents += -tx.amountCents;
      summary.transfers.count += 1;
    } else if (kind === "entrada") {
      summary.income.cents += -tx.amountCents;
      summary.income.count += 1;
    } else {
      summary.consumption.cents += tx.amountCents;
      summary.consumption.count += 1;
      const group = categories.get(tx.category) ?? { cents: 0, count: 0 };
      group.cents += tx.amountCents;
      group.count += 1;
      categories.set(tx.category, group);
    }
  }
  summary.byCategory = [...categories.entries()]
    .map(([category, group]) => ({ category, ...group }))
    .sort((a, b) => b.cents - a.cents);
  return summary;
}

/** Mais recentes primeiro; empates mantêm a ordem do extrato. */
export function sortByDateDesc(transactions: readonly Transaction[]): Transaction[] {
  return transactions
    .map((tx, index) => ({ tx, index }))
    .sort((a, b) => (a.tx.date === b.tx.date ? a.index - b.index : a.tx.date < b.tx.date ? 1 : -1))
    .map((entry) => entry.tx);
}

export function latestTransactions(transactions: readonly Transaction[], limit: number): Transaction[] {
  return sortByDateDesc(transactions).slice(0, limit);
}

export function formatDateBR(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day ?? ""}/${month ?? ""}/${year ?? ""}`;
}

function percent(part: number, total: number): string {
  return `${((part / total) * 100).toFixed(1).replace(".", ",")}%`;
}

/** Três padrões calculados somente a partir das saídas confirmadas informadas. */
export function derivePatterns(
  transactions: readonly Transaction[],
  accounts: readonly Account[],
): string[] {
  const confirmed = transactions.filter((tx) => classify(tx) === "consumo");
  const total = confirmed.reduce((sum, tx) => sum + tx.amountCents, 0);
  if (confirmed.length === 0 || total === 0) return [];
  const patterns: string[] = [];

  const top = summarize(transactions).byCategory[0];
  if (top) {
    patterns.push(
      `Maior categoria de consumo: ${CATEGORY_LABELS[top.category]}, com ${formatUSD(top.cents)} (${percent(top.cents, total)} do consumo confirmado) em ${top.count} ${top.count === 1 ? "lançamento" : "lançamentos"}.`,
    );
  }

  const largest = confirmed.reduce<Transaction | undefined>(
    (best, tx) => (best === undefined || tx.amountCents > best.amountCents ? tx : best),
    undefined,
  );
  if (largest) {
    const largestAccount = accounts.find((item) => item.id === largest.accountId);
    patterns.push(
      `Maior saída individual: ${largest.description}, ${formatUSD(largest.amountCents)} em ${formatDateBR(largest.date)}${largestAccount ? ` (${largestAccount.name})` : ""}.`,
    );
  }

  const perAccount = new Map<string, number>();
  for (const tx of confirmed) {
    perAccount.set(tx.accountId, (perAccount.get(tx.accountId) ?? 0) + tx.amountCents);
  }
  const topAccount = [...perAccount.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topAccount) {
    const account = accounts.find((item) => item.id === topAccount[0]);
    patterns.push(
      `Conta com mais consumo: ${account?.name ?? topAccount[0]}, com ${formatUSD(topAccount[1])} (${percent(topAccount[1], total)} do consumo confirmado).`,
    );
  }
  return patterns;
}
