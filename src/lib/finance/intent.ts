import { REFERENCE_DATE, SAMPLE_END, SAMPLE_START, type AccountId, type CategoryId } from "./data";

/** Minúsculas, sem acentos e sem pontuação: "Alimentação?" -> "alimentacao". */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9/\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type Intent =
  | "sensitive"
  | "write"
  | "simulate_error"
  | "summary"
  | "spending"
  | "balances"
  | "latest"
  | "statement"
  | "accounts"
  | "unknown";

export interface Period {
  start: string;
  end: string;
}

export interface ParsedQuestion {
  intent: Intent;
  period: Period;
  /** true quando a pessoa informou um período; false = amostra inteira. */
  periodExplicit: boolean;
  /** true quando a data escrita não existe (ex.: 31/02). */
  periodInvalid: boolean;
  accountId: AccountId | null;
  category: CategoryId | null;
  pendingOnly: boolean;
}

const MONTHS = [
  "janeiro",
  "fevereiro",
  "marco",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function iso(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function monthPeriod(year: number, month: number): Period {
  return {
    start: `${year}-${pad(month)}-01`,
    end: `${year}-${pad(month)}-${pad(daysInMonth(year, month))}`,
  };
}

interface PeriodResult {
  period: Period;
  explicit: boolean;
  invalid: boolean;
}

const DEFAULT_PERIOD: Period = { start: SAMPLE_START, end: SAMPLE_END };

function ordered(a: string, b: string): Period {
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}

export function parsePeriod(normalized: string): PeriodResult {
  const invalid: PeriodResult = { period: DEFAULT_PERIOD, explicit: true, invalid: true };
  const refYear = Number(REFERENCE_DATE.slice(0, 4));
  const refMonth = Number(REFERENCE_DATE.slice(5, 7));

  // Datas completas: 19/09, 19/09/2026 ou 2026-09-19.
  const dates: (string | null)[] = [];
  for (const match of normalized.matchAll(
    /\b(\d{4})-(\d{2})-(\d{2})\b|\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d/])/g,
  )) {
    if (match[1]) {
      dates.push(iso(Number(match[1]), Number(match[2]), Number(match[3])));
    } else {
      const rawYear = match[6];
      const year = rawYear ? (rawYear.length === 2 ? 2000 + Number(rawYear) : Number(rawYear)) : refYear;
      dates.push(iso(year, Number(match[5]), Number(match[4])));
    }
  }
  if (dates.length > 0) {
    const [first, second] = dates;
    if (!first || second === null) return invalid;
    return { period: ordered(first, second ?? first), explicit: true, invalid: false };
  }

  const yearMatch = normalized.match(/\b(19\d{2}|20\d{2})\b/);
  const dayMatch = normalized.match(
    /\bdias? (\d{1,2})(?: (?:a|ate|e|ao)(?: o)?(?: dia)? (\d{1,2}))?\b/,
  );
  const monthIndex = MONTHS.findIndex((name) => new RegExp(`\\b${name}\\b`).test(normalized));

  if (monthIndex >= 0 || dayMatch) {
    const year = yearMatch ? Number(yearMatch[1]) : refYear;
    const month = monthIndex >= 0 ? monthIndex + 1 : refMonth;
    if (!dayMatch) return { period: monthPeriod(year, month), explicit: true, invalid: false };
    const first = iso(year, month, Number(dayMatch[1]));
    const second = dayMatch[2] ? iso(year, month, Number(dayMatch[2])) : first;
    if (!first || !second) return invalid;
    return { period: ordered(first, second), explicit: true, invalid: false };
  }

  const explicit = (period: Period): PeriodResult => ({ period, explicit: true, invalid: false });
  if (/\bhoje\b/.test(normalized)) return explicit({ start: REFERENCE_DATE, end: REFERENCE_DATE });
  if (/\bontem\b/.test(normalized)) {
    const day = addDays(REFERENCE_DATE, -1);
    return explicit({ start: day, end: day });
  }
  const lastDays = normalized.match(/\bultimos (\d{1,3}) dias\b/);
  if (lastDays) {
    const amount = Number(lastDays[1]);
    if (amount < 1) return invalid;
    return explicit({ start: addDays(REFERENCE_DATE, -(amount - 1)), end: REFERENCE_DATE });
  }
  if (/\bsemana passada\b/.test(normalized)) {
    return explicit({ start: addDays(REFERENCE_DATE, -13), end: addDays(REFERENCE_DATE, -7) });
  }
  if (/\b(ultima|esta|essa|nesta|nessa|desta|dessa) semana\b/.test(normalized)) {
    return explicit({ start: addDays(REFERENCE_DATE, -6), end: REFERENCE_DATE });
  }
  if (/\bmes (passado|anterior)\b|\bultimo mes\b/.test(normalized)) {
    const month = refMonth === 1 ? 12 : refMonth - 1;
    return explicit(monthPeriod(refMonth === 1 ? refYear - 1 : refYear, month));
  }
  if (/\b(este|esse|neste|nesse|deste|desse) mes\b|\bmes atual\b/.test(normalized)) {
    return explicit(monthPeriod(refYear, refMonth));
  }
  if (yearMatch) {
    const year = Number(yearMatch[1]);
    return explicit({ start: `${year}-01-01`, end: `${year}-12-31` });
  }
  return { period: DEFAULT_PERIOD, explicit: false, invalid: false };
}

export function parseAccount(normalized: string): AccountId | null {
  if (/\b(business|empresarial|empresa)\b/.test(normalized)) return "business_credit_card";
  if (/\bcredit card\b|\bcartao de credito\b/.test(normalized)) return "credit_card";
  if (/\b(savings?|poupanca)\b/.test(normalized)) return "saving";
  if (/\b(checking|corrente)\b/.test(normalized)) return "checking";
  return null;
}

export function parseCategory(normalized: string): CategoryId | null {
  if (/\b(alimentacao|comida|mercado|restaurantes?|padaria|cafeteria)\b/.test(normalized)) return "alimentacao";
  if (/\b(transportes?|uber|metro)\b/.test(normalized)) return "transporte";
  if (/\b(lazer|cinema)\b/.test(normalized)) return "lazer";
  if (/\b(servicos?|software|assinaturas?)\b/.test(normalized)) return "servicos";
  if (/\b(renda|salario|recebi|recebimentos?|entradas?)\b/.test(normalized)) return "renda";
  if (/\btransferencias?\b/.test(normalized)) return "transferencia";
  return null;
}

const SENSITIVE =
  /\b(senha|password|token|cvv|cvc|secret|client id|client secret|api key|apikey|chave de api|chave secreta)\b|\b\d{13,19}\b/;

const WRITE =
  /\b(transferir|transfira|transfere|pagar|pague|pix|envie|enviar|mandar|mande|depositar|deposite|sacar|saque|agendar|agende|cancelar|cancele|bloquear|bloqueie|desbloquear|excluir|exclua|apagar|apague|alterar|altere|editar|edite|criar|crie|abrir|abra|fechar|feche|encerrar|encerre|investir|invista|aplicar|aplique|resgatar|resgate|contratar|contrate|emprestimo|estornar|estorne)\b/;

export function parseQuestion(question: string): ParsedQuestion {
  const normalized = normalize(question);
  const { period, explicit, invalid } = parsePeriod(normalized);
  const accountId = parseAccount(normalized);
  const category = parseCategory(normalized);
  const pendingOnly = /\b(pendentes?|pendencias?)\b/.test(normalized);
  const hasFilter = explicit || accountId !== null || category !== null || pendingOnly;

  let intent: Intent = "unknown";
  if (SENSITIVE.test(normalized)) intent = "sensitive";
  else if (/\bsimul\w* (um |uma )?(erro|falha)\b/.test(normalized)) intent = "simulate_error";
  else if (WRITE.test(normalized)) intent = "write";
  else if (/\b(resum\w*|visao geral|panorama|padroes|padrao|analis\w*)\b/.test(normalized)) intent = "summary";
  else if (/\b(gast\w*|despesas?|consum\w*|recebi|recebimentos?|renda)\b/.test(normalized)) intent = "spending";
  else if (/\b(saldos?|disponivel|disponiveis|dividas?|devo|quanto tenho)\b/.test(normalized)) intent = "balances";
  else if (
    /\b(transac\w*|extratos?|moviment\w*|lancamentos?|compras|pendentes?|pendencias?|transferencias?)\b/.test(
      normalized,
    )
  ) {
    const wantsLatest = /\b(ultim\w*|recentes?)\b/.test(normalized);
    const wantsAll = /\b(extratos?|complet\w*|todas?|todos)\b/.test(normalized);
    intent = wantsLatest && !wantsAll && !hasFilter ? "latest" : "statement";
  } else if (/\b(contas?|cartao|cartoes)\b/.test(normalized)) intent = "accounts";

  return { intent, period, periodExplicit: explicit, periodInvalid: invalid, accountId, category, pendingOnly };
}
