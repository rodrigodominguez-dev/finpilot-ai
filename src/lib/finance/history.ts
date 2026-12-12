import type { Reply } from "./types";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  /** Texto da pessoa (role user) ou pergunta que originou a resposta. */
  text: string;
  reply?: Reply;
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

const STORAGE_KEY = "finpilot.historico.v1";
export const REDACTED_TEXT = "[conteúdo sensível não registrado]";

/** Lê o histórico salvo neste navegador. Chamar somente no cliente. */
export function loadHistory(): Conversation[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Conversation =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as Conversation).id === "string" &&
        typeof (item as Conversation).title === "string" &&
        Array.isArray((item as Conversation).messages),
    );
  } catch {
    return [];
  }
}

export function saveHistory(conversations: Conversation[]): void {
  try {
    if (conversations.length === 0) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  } catch {
    // Armazenamento indisponível: a conversa continua apenas em memória.
  }
}
