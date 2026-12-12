import { MessageSquare, Plus, Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { Conversation } from "@/lib/finance/history";
import { cn } from "@/lib/utils";

import { LogoMark } from "./Brand";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onNew: () => void;
  onSelect: (id: string) => void;
  onClear: () => void;
}

export function SidebarContent({ conversations, activeId, onNew, onSelect, onClear }: SidebarProps) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 px-5 pt-5">
        <LogoMark className="size-9 shrink-0" />
        <div className="min-w-0">
          <p className="font-display text-2xl leading-none">FinPilot AI</p>
          <p className="mt-1 text-xs text-sidebar-foreground/70">Consulta financeira</p>
        </div>
      </div>

      <div className="px-4 pt-6">
        <button
          type="button"
          onClick={onNew}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-sidebar-primary px-4 py-2.5 text-sm font-semibold text-sidebar-primary-foreground transition-colors hover:bg-sidebar-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring"
        >
          <Plus className="size-4" aria-hidden="true" />
          Nova conversa
        </button>
      </div>

      <nav aria-label="Histórico de conversas" className="mt-6 flex min-h-0 flex-1 flex-col px-4">
        <h2 className="px-1 text-[0.7rem] font-semibold uppercase tracking-widest text-sidebar-foreground/60">
          Histórico
        </h2>
        {conversations.length === 0 ? (
          <p className="mt-3 px-1 text-sm text-sidebar-foreground/70">
            Nenhuma conversa ainda. O histórico fica salvo apenas neste navegador.
          </p>
        ) : (
          <ul className="mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto pb-2">
            {conversations.map((conversation) => (
              <li key={conversation.id}>
                <button
                  type="button"
                  onClick={() => onSelect(conversation.id)}
                  aria-current={conversation.id === activeId ? "true" : undefined}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-sidebar-ring",
                    conversation.id === activeId && "bg-sidebar-accent text-sidebar-accent-foreground",
                  )}
                >
                  <MessageSquare className="size-4 shrink-0 text-sidebar-primary" aria-hidden="true" />
                  <span className="min-w-0 truncate">{conversation.title}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <div className="space-y-3 border-t border-sidebar-border px-4 py-4">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              type="button"
              disabled={conversations.length === 0}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-sidebar-ring disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Limpar histórico
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Limpar todo o histórico?</AlertDialogTitle>
              <AlertDialogDescription>
                As conversas salvas neste navegador serão apagadas. Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={onClear}>Limpar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <p className="px-1 text-xs leading-relaxed text-sidebar-foreground/70">
          Regras locais · sem IA ou MCP ativos.
          <br />
          Projeto educacional DIO · Rodrigo Dominguez · ADS/UCB
        </p>
      </div>
    </div>
  );
}
