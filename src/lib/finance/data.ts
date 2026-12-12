/**
 * Amostra fictícia baseada nos quatro exemplos de contas do guia DIO.
 * Não há conexão com Plaid, Pluggy ou qualquer instituição: são dados estáticos.
 * Todos os valores estão em centavos de USD.
 */
export type AccountId = "checking" | "saving" | "credit_card" | "business_credit_card";
export type AccountType = "depository" | "credit";

export interface Account {
  id: AccountId;
  name: string;
  type: AccountType;
  subtypeLabel: string;
  currency: "USD";
  /** Conta de depósito: saldo atual. Cartão de crédito: dívida atual. */
  currentCents: number;
  /** Depósito: disponível. Cartão: crédito disponível. null = não informado. */
  availableCents: number | null;
}

export type CategoryId =
  | "alimentacao"
  | "transporte"
  | "lazer"
  | "servicos"
  | "renda"
  | "transferencia";

export interface Transaction {
  id: string;
  /** Data ISO (AAAA-MM-DD). */
  date: string;
  description: string;
  /** Positivo = saída de dinheiro. Negativo = entrada. */
  amountCents: number;
  accountId: AccountId;
  category: CategoryId;
  pending: boolean;
}

/** Data de referência fixa da demonstração. */
export const REFERENCE_DATE = "2026-09-25";
export const SAMPLE_START = "2026-08-31";
export const SAMPLE_END = "2026-09-25";

export const ACCOUNTS: readonly Account[] = [
  {
    id: "checking",
    name: "Plaid Checking",
    type: "depository",
    subtypeLabel: "Conta corrente",
    currency: "USD",
    currentCents: 11000,
    availableCents: 10000,
  },
  {
    id: "saving",
    name: "Plaid Saving",
    type: "depository",
    subtypeLabel: "Poupança",
    currency: "USD",
    currentCents: 21000,
    availableCents: 20000,
  },
  {
    id: "credit_card",
    name: "Plaid Credit Card",
    type: "credit",
    subtypeLabel: "Cartão de crédito",
    currency: "USD",
    currentCents: 41000,
    availableCents: null,
  },
  {
    id: "business_credit_card",
    name: "Plaid Business Credit Card",
    type: "credit",
    subtypeLabel: "Cartão de crédito empresarial",
    currency: "USD",
    currentCents: 502000,
    availableCents: 498000,
  },
];

/** Extrato sintético e parcial: nunca é usado para derivar saldos. */
export const TRANSACTIONS: readonly Transaction[] = [
  { id: "t01", date: "2026-09-25", description: "Padaria", amountCents: 1250, accountId: "checking", category: "alimentacao", pending: false },
  { id: "t02", date: "2026-09-24", description: "Mercado", amountCents: 4250, accountId: "checking", category: "alimentacao", pending: false },
  { id: "t03", date: "2026-09-23", description: "Uber", amountCents: 1800, accountId: "credit_card", category: "transporte", pending: false },
  { id: "t04", date: "2026-09-22", description: "Salário", amountCents: -120000, accountId: "checking", category: "renda", pending: false },
  { id: "t05", date: "2026-09-21", description: "Cafeteria", amountCents: 500, accountId: "credit_card", category: "alimentacao", pending: false },
  { id: "t06", date: "2026-09-20", description: "Cinema", amountCents: 2400, accountId: "credit_card", category: "lazer", pending: false },
  { id: "t07", date: "2026-09-19", description: "Restaurante", amountCents: 1600, accountId: "checking", category: "alimentacao", pending: true },
  { id: "t08", date: "2026-09-18", description: "Transferência", amountCents: 10000, accountId: "checking", category: "transferencia", pending: false },
  { id: "t09", date: "2026-09-18", description: "Transferência", amountCents: -10000, accountId: "saving", category: "transferencia", pending: false },
  { id: "t10", date: "2026-09-17", description: "Software", amountCents: 4900, accountId: "business_credit_card", category: "servicos", pending: false },
  { id: "t11", date: "2026-09-16", description: "Metrô", amountCents: 700, accountId: "checking", category: "transporte", pending: false },
  { id: "t12", date: "2026-08-31", description: "Mercado", amountCents: 2000, accountId: "checking", category: "alimentacao", pending: false },
];

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  alimentacao: "Alimentação",
  transporte: "Transporte",
  lazer: "Lazer",
  servicos: "Serviços",
  renda: "Renda",
  transferencia: "Transferência interna",
};
