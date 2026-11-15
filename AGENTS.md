<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep temporary promotional pricing in a shared client-safe booking utility and recompute it server-side, so displayed and charged totals cannot diverge.
- Aggregate deposit and expense analytics in the client-safe cashflow utility from paginated, authenticated branch/date-scoped ledger reads; keep funding deposits separate from sales revenue to avoid inflated revenue.
- Transactions and reconciliation read each booking with its embedded ledger relation and paginate until an empty page; fail on read errors so incomplete requests never become false missing-ledger findings.

- Import the logo and promotional poster as bundled PNG assets so deployments do not depend on Lovable-only asset URLs.
- GTA VI bookings reuse the regular console rows (shared availability) and are priced only from the client-safe `src/lib/booking/gta.ts`, recomputed server-side; Day/Night Passes are issued passes whose play day and window are read from the pass name ("· From YYYY-MM-DD"), and Night Pass sessions are capped at midnight because bookings cannot cross it.
- Keep the root `dom-guard` import and `translate="no"` on <html>: browser auto-translate/extensions move React text nodes and otherwise crash pages with removeChild NotFoundError.
