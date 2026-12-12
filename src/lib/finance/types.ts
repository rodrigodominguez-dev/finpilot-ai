/** Estrutura serializável de cada resposta do FinPilot (guardada no histórico local). */
export interface TransactionRow {
  id: string;
  date: string;
  description: string;
  account: string;
  category: string;
  amount: string;
  direction: "saida" | "entrada";
  pending: boolean;
}

export type Block =
  | { type: "text"; text: string }
  | { type: "note"; text: string }
  | { type: "accounts"; rows: { name: string; typeLabel: string; subtypeLabel: string; currency: string }[] }
  | {
      type: "balances";
      rows: {
        name: string;
        currentLabel: string;
        current: string;
        availableLabel: string;
        available: string;
        missing: boolean;
      }[];
      totals: { label: string; value: string }[];
    }
  | { type: "transactions"; rows: TransactionRow[] }
  | { type: "stats"; items: { label: string; value: string; hint?: string }[] }
  | { type: "chart"; title: string; bars: { label: string; value: string; cents: number }[] }
  | { type: "list"; title: string; items: string[] };

export interface ReplyMeta {
  source: string;
  endpoints: string[];
  period?: string;
  count?: string;
}

export type ReplyKind = "answer" | "empty" | "refusal" | "unknown";

export interface Reply {
  kind: ReplyKind;
  title: string;
  blocks: Block[];
  meta?: ReplyMeta;
}
