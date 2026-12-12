import {
  AlertTriangle,
  BarChart3,
  Landmark,
  Menu,
  ReceiptText,
  RotateCw,
  SendHorizontal,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { answerQuestion } from "@/lib/finance/engine";
import {
  loadHistory,
  REDACTED_TEXT,
  saveHistory,
  type ChatMessage,
  type Conversation,
} from "@/lib/finance/history";
import { parseQuestion } from "@/lib/finance/intent";
import { createLocalFinanceService } from "@/lib/finance/service";

import { LogoMark, WalletIllustration } from "./Brand";
import { ReplyView } from "./ReplyView";
import { SidebarContent } from "./Sidebar";

const GREETING = "Olá! Sou o FinPilot. O que você quer entender sobre suas finanças?";

const SUGGESTIONS: { label: string; icon: LucideIcon }[] = [
  { label: "Mostrar minhas contas", icon: Landmark },
  { label: "Consultar meus saldos", icon: Wallet },
  { label: "Ver minhas últimas transações", icon: ReceiptText },
  { label: "Quanto gastei com alimentação?", icon: Utensils },
  { label: "Resumir minhas movimentações", icon: BarChart3 },
];

/** Único ponto de troca: substitua por um serviço que chame o backend futuro. */
const financeService = createLocalFinanceService({ delayMs: 450 });

function titleFrom(text: string): string {
  return text.length > 48 ? `${text.slice(0, 47)}…` : text;
}

export function ChatApp() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setConversations(loadHistory());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveHistory(conversations);
  }, [conversations, hydrated]);

  const active = useMemo(
    () => conversations.find((conversation) => conversation.id === activeId) ?? null,
    [conversations, activeId],
  );
  const messages = active?.messages ?? [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, loading]);

  const updateConversation = useCallback(
    (id: string, update: (messages: ChatMessage[]) => ChatMessage[]) => {
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === id
            ? { ...conversation, updatedAt: Date.now(), messages: update(conversation.messages) }
            : conversation,
        ),
      );
    },
    [],
  );

  const resolve = useCallback(
    async (conversationId: string, question: string, attempt: number, replaceId?: string) => {
      setLoading(true);
      const id = replaceId ?? crypto.randomUUID();
      let message: ChatMessage;
      try {
        const reply = await answerQuestion(question, financeService, { attempt });
        const stored = parseQuestion(question).intent === "sensitive" ? REDACTED_TEXT : question;
        message = { id, role: "assistant", text: stored, reply };
      } catch {
        message = { id, role: "assistant", text: question, error: true };
      }
      updateConversation(conversationId, (current) =>
        replaceId
          ? current.map((item) => (item.id === replaceId ? message : item))
          : [...current, message],
      );
      setLoading(false);
    },
    [updateConversation],
  );

  const send = useCallback(
    (raw: string) => {
      const question = raw.trim();
      if (!question || loading) return;
      // Mensagens com aparência de credencial nunca são gravadas no histórico.
      const visible = parseQuestion(question).intent === "sensitive" ? REDACTED_TEXT : question;
      const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", text: visible };
      let conversationId = activeId;
      if (conversationId && conversations.some((item) => item.id === conversationId)) {
        const id = conversationId;
        updateConversation(id, (current) => [...current, userMessage]);
      } else {
        conversationId = crypto.randomUUID();
        const created: Conversation = {
          id: conversationId,
          title: titleFrom(visible),
          updatedAt: Date.now(),
          messages: [userMessage],
        };
        setConversations((current) => [created, ...current]);
        setActiveId(conversationId);
      }
      setDraft("");
      void resolve(conversationId, question, 0);
    },
    [activeId, conversations, loading, resolve, updateConversation],
  );

  const startNew = () => {
    setActiveId(null);
    setMenuOpen(false);
    textareaRef.current?.focus();
  };

  const select = (id: string) => {
    setActiveId(id);
    setMenuOpen(false);
  };

  const clear = () => {
    setConversations([]);
    setActiveId(null);
    setMenuOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send(draft);
    }
  };

  const canSend = draft.trim().length > 0 && !loading;
  const sidebar = (
    <SidebarContent
      conversations={conversations}
      activeId={activeId}
      onNew={startNew}
      onSelect={select}
      onClear={clear}
    />
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      <aside className="hidden w-72 shrink-0 md:block">{sidebar}</aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[85%] max-w-xs border-sidebar-border bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Menu do FinPilot</SheetTitle>
          <SheetDescription className="sr-only">Nova conversa e histórico de conversas.</SheetDescription>
          {sidebar}
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="shrink-0 border-b border-border">
          <div className="flex items-center gap-2 px-3 py-2.5 sm:px-6">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menu"
              className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring md:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <LogoMark className="size-7 shrink-0 md:hidden" />
            <p className="hidden min-w-0 truncate text-sm font-medium text-foreground md:block">
              {active ? active.title : "Nova conversa"}
            </p>
            <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5">
              <span className="rounded-full bg-mint px-2.5 py-1 text-[0.7rem] font-semibold text-secondary-foreground sm:text-xs">
                Demonstração · Dados fictícios
              </span>
              <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[0.7rem] text-foreground sm:text-xs">
                <span className="sr-only">Data de referência: </span>
                25/09/2026
              </span>
            </div>
          </div>
          <p className="border-t border-border bg-muted px-3 py-1.5 text-center text-[0.7rem] text-muted-foreground sm:px-6 sm:text-xs">
            Respostas por regras locais · sem IA ou MCP ativos · nenhuma operação bancária real
          </p>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
            {messages.length === 0 ? (
              <section aria-labelledby="saudacao">
                <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-8">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-widest text-primary">FinPilot AI</p>
                    <h1 id="saudacao" className="mt-3 font-display text-4xl leading-[1.05] text-foreground sm:text-5xl">
                      {GREETING}
                    </h1>
                    <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
                      Consulte contas, saldos e gastos de uma amostra fictícia antes de comprar.
                    </p>
                  </div>
                  <WalletIllustration className="order-first h-32 w-auto sm:order-none sm:h-44" />
                </div>
                <h2 className="mt-8 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Sugestões
                </h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map(({ label, icon: Icon }) => (
                    <li key={label}>
                      <button
                        type="button"
                        onClick={() => send(label)}
                        disabled={loading}
                        className="grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 text-left text-sm font-medium text-foreground transition-colors hover:border-mint-strong hover:bg-mint-soft focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span className="flex size-9 items-center justify-center rounded-lg bg-mint text-secondary-foreground">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">{label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              <ol className="space-y-6" aria-label="Conversa">
                {messages.map((message) =>
                  message.role === "user" ? (
                    <li key={message.id} className="flex justify-end">
                      <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-brand-deep px-4 py-2.5 text-[0.95rem] text-sidebar-foreground">
                        <span className="sr-only">Você: </span>
                        {message.text}
                      </p>
                    </li>
                  ) : (
                    <li key={message.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                      <LogoMark className="mt-1 size-7 shrink-0" />
                      <div className="min-w-0">
                        {message.error ? (
                          <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
                            <p className="flex items-center gap-2 font-medium text-destructive">
                              <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                              Não foi possível consultar os dados agora.
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              Nenhum valor foi exibido. Tente novamente em instantes.
                            </p>
                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => active && void resolve(active.id, message.text, 1, message.id)}
                              className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5 text-sm font-medium text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <RotateCw className="size-4" aria-hidden="true" />
                              Tentar novamente
                            </button>
                          </div>
                        ) : (
                          message.reply && <ReplyView reply={message.reply} />
                        )}
                      </div>
                    </li>
                  ),
                )}
                {loading && (
                  <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3" role="status">
                    <LogoMark className="size-7 shrink-0" />
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="flex gap-1" aria-hidden="true">
                        <span className="size-1.5 animate-dot rounded-full bg-primary" />
                        <span className="size-1.5 animate-dot rounded-full bg-primary [animation-delay:150ms]" />
                        <span className="size-1.5 animate-dot rounded-full bg-primary [animation-delay:300ms]" />
                      </span>
                      Consultando dados locais…
                    </p>
                  </li>
                )}
              </ol>
            )}
            <div ref={endRef} />
          </div>
        </main>

        <footer className="shrink-0 border-t border-border bg-background px-3 pb-3 pt-3 sm:px-6">
          <form
            className="mx-auto w-full max-w-3xl"
            onSubmit={(event) => {
              event.preventDefault();
              send(draft);
            }}
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 rounded-2xl border border-input bg-card p-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/25">
              <label htmlFor="pergunta" className="sr-only">
                Sua pergunta
              </label>
              <textarea
                id="pergunta"
                ref={textareaRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={onKeyDown}
                rows={1}
                suppressHydrationWarning
                placeholder="Pergunte sobre suas finanças…"
                className="field-sizing-content max-h-40 min-h-10 w-full resize-none bg-transparent px-2 py-2 text-[0.95rem] text-foreground outline-hidden placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Enviar mensagem"
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SendHorizontal className="size-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1.5 text-center text-[0.7rem] text-muted-foreground">
              Enter envia · Shift+Enter quebra linha · Não digite senhas nem chaves
            </p>
          </form>
        </footer>
      </div>
    </div>
  );
}
