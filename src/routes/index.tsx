import { createFileRoute } from "@tanstack/react-router";

import { ChatApp } from "@/components/finpilot/ChatApp";

const TITLE = "FinPilot AI — Consulte suas finanças em português";
const DESCRIPTION =
  "Demonstração educacional: pergunte sobre contas, saldos e gastos de uma amostra fictícia, respondida por regras locais.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return <ChatApp />;
}
