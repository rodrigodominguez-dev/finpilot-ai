import {
  ACCOUNTS,
  TRANSACTIONS,
  type Account,
  type AccountId,
  type Transaction,
} from "./data";

/**
 * Contrato do serviço financeiro. A implementação local abaixo pode ser trocada
 * por um backend que chame /accounts/get e /transactions/get sem alterar a interface.
 */
export interface TransactionsQuery {
  /** Datas ISO inclusivas, como start_date/end_date de /transactions/get. */
  startDate: string;
  endDate: string;
  accountIds?: readonly AccountId[];
}

export interface FinanceService {
  getAccounts(): Promise<readonly Account[]>;
  getTransactions(query: TransactionsQuery): Promise<readonly Transaction[]>;
}

export const DATA_SOURCE_LABEL = "Amostra local fictícia (exemplos do guia DIO)";
export const ENDPOINT_ACCOUNTS = "/accounts/get";
export const ENDPOINT_TRANSACTIONS = "/transactions/get";

export class FinanceServiceError extends Error {
  constructor(message = "Serviço financeiro indisponível.") {
    super(message);
    this.name = "FinanceServiceError";
  }
}

function wait(ms: number): Promise<void> {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

export function createLocalFinanceService(options: { delayMs?: number } = {}): FinanceService {
  const delayMs = options.delayMs ?? 0;
  return {
    async getAccounts() {
      await wait(delayMs);
      return ACCOUNTS;
    },
    async getTransactions(query) {
      await wait(delayMs);
      return TRANSACTIONS.filter(
        (tx) =>
          tx.date >= query.startDate &&
          tx.date <= query.endDate &&
          (!query.accountIds || query.accountIds.includes(tx.accountId)),
      );
    },
  };
}
