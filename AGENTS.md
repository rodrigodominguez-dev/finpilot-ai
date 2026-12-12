<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Finance logic lives in `src/lib/finance/` as pure, framework-free modules (data, money, analytics, intent, engine); UI in `src/components/finpilot/` only renders `Reply` blocks. Why: rules stay testable and the UI never computes money.
- All data access goes through the `FinanceService` interface in `src/lib/finance/service.ts`; components never import `data.ts`. Why: the local sample must be swappable for a backend (`/accounts/get`, `/transactions/get`) in one place.
- Money is integer cents; format only with `formatUSD`. Why: avoids float rounding errors.
- Any change to a finance rule updates `src/test/finance.test.ts` (`bunx vitest run`). Why: totals are the project's acceptance criteria.
- No network calls, secrets or auth in this project. Why: closed frontend-only educational scope.
