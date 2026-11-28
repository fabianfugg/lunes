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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Use a shared shell and leaf content routes with a shared loader-backed Query snapshot; this keeps the single-business demo consistent across screens.
- Every business has an owner account; reads go through requireSupabaseAuth server functions and writes through the browser RLS client, all scoped to the owner's business. Why: closes the open demo access.
- App pages live under src/routes/_authenticated/ (drop at /drop, / redirects there); sign-in is /auth. Why: one managed gate.
- Every new account gets its own empty business (DB trigger); the demo business stays unowned and is never auto-assigned. Why: demo data must not leak to any account.
- Generation creates the offer. Launch approves it without sending messages. Individual outbound calls require an authenticated owner, explicit customer consent, valid configuration and an atomic reservation; never trigger bulk campaigns from launch.
- Persist menu storage paths rather than signed URLs; private image access is renewed when the page opens.
- Classify Auth failures in the browser-safe auth-errors module before displaying them; never label transport, confirmation, rate-limit, or internal failures as invalid credentials. Why: preserve actionable diagnostics without exposing raw service errors.

- Public offer access is limited to signed, expiring capabilities for approved drops. Never return customer lists, owner data or dashboard snapshots to anonymous visitors. Public guests always get fresh customer records; close the offer to revoke links. Do not expose signing secrets or use external QR services.
