import { ArrowDownLeft, ArrowUpRight, Ban, CircleHelp, Clock, SearchX } from "lucide-react";

import type { Block, Reply } from "@/lib/finance/types";
import { cn } from "@/lib/utils";

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "text":
      return <p className="text-[0.95rem] leading-relaxed text-foreground">{block.text}</p>;
    case "note":
      return (
        <p className="rounded-lg bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          {block.text}
        </p>
      );
    case "accounts":
      return (
        <ul className="grid gap-2 sm:grid-cols-2">
          {block.rows.map((row) => (
            <li key={row.name} className="min-w-0 rounded-xl border border-border p-3">
              <p className="truncate font-medium text-foreground">{row.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {row.typeLabel} · {row.subtypeLabel}
              </p>
              <p className="mt-2 font-mono text-xs text-primary">Moeda: {row.currency}</p>
            </li>
          ))}
        </ul>
      );
    case "balances":
      return (
        <div className="space-y-3">
          <ul className="divide-y divide-border rounded-xl border border-border">
            {block.rows.map((row) => (
              <li key={row.name} className="grid gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-6">
                <p className="min-w-0 truncate font-medium text-foreground">{row.name}</p>
                <div className="flex items-baseline justify-between gap-3 sm:block sm:text-right">
                  <p className="text-xs text-muted-foreground">{row.currentLabel}</p>
                  <p className="font-medium tabular-nums text-foreground">{row.current}</p>
                </div>
                <div className="flex items-baseline justify-between gap-3 sm:block sm:min-w-32 sm:text-right">
                  <p className="text-xs text-muted-foreground">{row.availableLabel}</p>
                  <p
                    className={cn(
                      "tabular-nums",
                      row.missing ? "text-sm italic text-muted-foreground" : "font-medium text-foreground",
                    )}
                  >
                    {row.available}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          {block.totals.length > 0 && (
            <dl className="grid gap-2 sm:grid-cols-2">
              {block.totals.map((total) => (
                <div key={total.label} className="rounded-xl bg-mint-soft p-3">
                  <dt className="text-xs text-secondary-foreground">{total.label}</dt>
                  <dd className="mt-1 font-display text-2xl tabular-nums text-foreground">{total.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      );
    case "transactions":
      return (
        <ol className="divide-y divide-border rounded-xl border border-border">
          {block.rows.map((row) => (
            <li key={row.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full",
                  row.direction === "entrada" ? "bg-mint text-secondary-foreground" : "bg-muted text-muted-foreground",
                )}
                aria-hidden="true"
              >
                {row.direction === "entrada" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-foreground">
                  <span className="truncate">{row.description}</span>
                  {row.pending && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-warning-foreground">
                      <Clock className="size-3" aria-hidden="true" />
                      Pendente
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {row.date} · {row.account} · {row.category}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-medium tabular-nums text-foreground">
                  {row.direction === "entrada" ? "+ " : "− "}
                  {row.amount}
                </p>
                <p className="text-xs text-muted-foreground">{row.direction === "entrada" ? "Entrada" : "Saída"}</p>
              </div>
            </li>
          ))}
        </ol>
      );
    case "stats":
      return (
        <dl className="grid gap-2 sm:grid-cols-2">
          {block.items.map((item) => (
            <div key={item.label} className="min-w-0 rounded-xl border border-border p-3">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="mt-1 font-medium tabular-nums text-foreground">{item.value}</dd>
              {item.hint && <dd className="mt-0.5 text-xs text-muted-foreground">{item.hint}</dd>}
            </div>
          ))}
        </dl>
      );
    case "chart": {
      const max = Math.max(...block.bars.map((bar) => bar.cents), 1);
      return (
        <figure className="rounded-xl border border-border p-3">
          <figcaption className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {block.title}
          </figcaption>
          <ul className="mt-3 space-y-3">
            {block.bars.map((bar) => (
              <li key={bar.label}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate text-foreground">{bar.label}</span>
                  <span className="shrink-0 font-medium tabular-nums text-foreground">{bar.value}</span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-mint-soft" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(bar.cents / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </figure>
      );
    }
    case "list":
      return (
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{block.title}</p>
          <ul className="mt-2 space-y-1.5">
            {block.items.map((item) => (
              <li key={item} className="flex gap-2 text-sm leading-relaxed text-foreground">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-mint-strong" aria-hidden="true" />
                <span className="min-w-0">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      );
  }
}

const KIND_ICON = {
  refusal: Ban,
  unknown: CircleHelp,
  empty: SearchX,
} as const;

export function ReplyView({ reply }: { reply: Reply }) {
  const Icon = reply.kind === "answer" ? null : KIND_ICON[reply.kind];
  return (
    <div className="space-y-3">
      <h2 className="flex items-center gap-2 font-display text-2xl leading-tight text-foreground">
        {Icon && <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
        {reply.title}
      </h2>
      {reply.blocks.map((block, index) => (
        <BlockView key={index} block={block} />
      ))}
      {reply.meta && (
        <dl className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3 font-mono text-[0.7rem] text-muted-foreground">
          <div className="flex gap-1">
            <dt>Origem:</dt>
            <dd>{reply.meta.source}</dd>
          </div>
          <div className="flex gap-1">
            <dt>Endpoint futuro:</dt>
            <dd className="text-primary">{reply.meta.endpoints.join(", ")}</dd>
          </div>
          {reply.meta.period && (
            <div className="flex gap-1">
              <dt>Período:</dt>
              <dd>{reply.meta.period}</dd>
            </div>
          )}
          {reply.meta.count && (
            <div className="flex gap-1">
              <dt>Quantidade:</dt>
              <dd>{reply.meta.count}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}
